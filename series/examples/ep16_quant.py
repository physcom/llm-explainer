"""Quantization: what each format saves on the roofline, and what it costs in quality (episode 16).

Part 1 is arithmetic from the shared server model (serve_model.py, a SIMULATION, not a measurement):
Llama 3 8B on one H100. Weights in 16, 8 or 4 bits; the KV cache stays 16-bit.
FP8 (W8A8) also multiplies with 8-bit numbers, so its compute roof doubles
(H100 SXM data sheet: FP8 Tensor Core 3,958 TFLOPS with sparsity, so 1,979 TFLOPS dense).
INT4 here is weight-only (as AWQ and GPTQ checkpoints): the weights are 4-bit in memory, the math is 16-bit.

Part 2 is a TOY quality test. One linear layer maps a 256-number activation to 512 "next-token" scores.
A few input channels have much larger activations than the others, as LLM activations do (LLM.int8(), SmoothQuant).
Quality proxy: perplexity on 4,000 test tokens. Each test token is drawn from the 16-bit layer's own softmax,
so the 16-bit layer is the reference; "quality cost" = how much the perplexity rises, in percent.
- round-to-nearest (RTN): one scale for each group of 128 weights, no other change;
- activation-aware scaling (the AWQ idea): multiply the weights of each input channel by s = mean|x| ^ a
  before rounding and divide the activation by s. The value a is picked on separate calibration inputs.
"""
import numpy as np

import serve_model as sm

D_IN, D_OUT = 256, 512
SALIENT = 4               # input channels with large activations
SALIENT_SCALE = 20.0      # how much larger they are (a toy choice)
LOGIT_STD = 2.0           # spread of the scores (a toy choice; it sets how sure the toy "model" is)
GROUP = 128               # weights that share one scale (a common INT4 group size)
N_CAL, N_TEST = 512, 4000


# ---------------------------------------------------------------- part 1: the roofline effect
def formats():
    rows = []
    for name, bits, flops in (("FP16", 16, sm.GPU_FLOPS), ("FP8", 8, 2 * sm.GPU_FLOPS), ("INT4", 4, sm.GPU_FLOPS)):
        dec1 = sm.step_cost(0, 1, 1024, bits=bits, flops=flops)
        dec64 = sm.step_cost(0, 64, 64 * 1024, bits=bits, flops=flops)
        pre = sm.step_cost(2048, 0, 0, 2048 * 2048 // 2, bits=bits, flops=flops)
        rows.append({
            "name": name, "bits": bits,
            "weights_gb": sm.weight_bytes(bits=bits) / 1e9,
            "decode_ms_b1": dec1["time"] * 1e3, "tps_b1": 1 / dec1["time"],
            "decode_ms_b64": dec64["time"] * 1e3, "tps_b64": 64 / dec64["time"],
            "prefill_ms": pre["time"] * 1e3, "prefill_bound": pre["bound"],
            "kv_tokens": sm.kv_capacity_tokens(bits=bits),
        })
    return rows


# ---------------------------------------------------------------- part 2: the toy quality test
def make_data(seed=16):
    rng = np.random.default_rng(seed)
    W = rng.normal(0, 1, (D_IN, D_OUT))
    scale = np.ones(D_IN)
    salient = rng.choice(D_IN, SALIENT, replace=False)
    scale[salient] = SALIENT_SCALE

    def acts(n):
        return rng.normal(0, 1, (n, D_IN)) * scale

    X_cal, X = acts(N_CAL), acts(N_TEST)
    W = W / np.std(X @ W) * LOGIT_STD
    p = softmax(X @ W)
    tokens = np.array([rng.choice(D_OUT, p=row) for row in p])      # the test tokens
    return W, X_cal, X, tokens, salient


def log_softmax(z):
    z = z - z.max(axis=1, keepdims=True)
    return z - np.log(np.exp(z).sum(axis=1, keepdims=True))


def softmax(z):
    return np.exp(log_softmax(z))


def q_int(W, bits=4, group=GROUP):
    """Symmetric integer quantization along the input axis, one scale for each group of `group` weights."""
    qmax = 2 ** (bits - 1) - 1
    w = W.T.reshape(W.shape[1], -1, group)                    # (out, groups, group)
    s = np.abs(w).max(axis=-1, keepdims=True) / qmax
    return (np.clip(np.round(w / s), -qmax, qmax) * s).reshape(W.shape[1], -1).T


def q_fp8(x):
    """Round to the nearest FP8 E4M3 number (3 mantissa bits, largest value 448), with one scale per tensor."""
    x = np.asarray(x, float)
    s = np.abs(x).max() / 448.0
    y = x / s
    e = np.floor(np.log2(np.maximum(np.abs(y), 2.0 ** -6)))
    step = 2.0 ** (e - 3)
    return np.clip(np.round(y / step) * step, -448, 448) * s


def awq_scale(W, X_cal, bits=4):
    """Pick a in s = mean|x|^a on calibration inputs (the AWQ grid search, simplified)."""
    mean_abs = np.abs(X_cal).mean(axis=0)
    ref = X_cal @ W
    best = None
    for a in np.linspace(0, 1, 21):
        s = mean_abs ** a
        s = s / np.sqrt(s.max() * s.min())
        err = np.mean((X_cal @ (q_int(W * s[:, None], bits) / s[:, None]) - ref) ** 2)
        if best is None or err < best[0]:
            best = (err, a, s)
    return best[1], best[2]


def perplexity(logits, tokens):
    return float(np.exp(-log_softmax(logits)[np.arange(len(tokens)), tokens].mean()))


def quality_table(seed=16):
    W, X_cal, X, tokens, salient = make_data(seed)
    a, s = awq_scale(W, X_cal)
    base = perplexity(X @ W, tokens)
    variants = [
        ("FP16", "baseline", X, W),
        ("FP8", "weights and activations", q_fp8(X), q_fp8(W)),
        ("INT8", "weights, round to nearest", X, q_int(W, 8)),
        ("INT4", "weights, round to nearest", X, q_int(W, 4)),
        ("INT4", "weights, activation-aware", X, q_int(W * s[:, None], 4) / s[:, None]),
    ]
    rows = []
    for f, h, Xq, Wq in variants:
        ppl = perplexity(Xq @ Wq, tokens)
        err = np.linalg.norm(Xq @ Wq - X @ W) / np.linalg.norm(X @ W)
        rows.append((f, h, {"ppl": ppl, "cost": ppl / base - 1, "err": float(err)}))
    # where the error comes from: the share of the RTN output error that the salient channels cause
    dW = q_int(W, 4) - W
    e_all = X @ dW
    keep = np.zeros(D_IN, bool); keep[salient] = True
    e_sal = X[:, keep] @ dW[keep]
    share = float(np.sum(e_sal ** 2) / np.sum(e_all ** 2))
    return {"rows": [{"fmt": f, "how": h, **q} for f, h, q in rows], "alpha": float(a),
            "salient": SALIENT, "salient_scale": SALIENT_SCALE, "salient_share": share,
            "n_test": N_TEST, "d_in": D_IN, "d_out": D_OUT, "group": GROUP}


if __name__ == "__main__":
    print("PART 1  formats on the roofline model (a simulation: Llama 3 8B, one H100, KV cache in 16-bit)")
    print(f"{'format':<6} {'weights':>8} {'decode b=1':>11} {'tokens/s b=1':>13} {'tokens/s b=64':>14} "
          f"{'prefill 2k':>11} {'KV cache':>14}")
    for r in formats():
        print(f"{r['name']:<6} {r['weights_gb']:6.0f} GB {r['decode_ms_b1']:8.2f} ms {r['tps_b1']:13.0f} "
              f"{r['tps_b64']:14.0f} {r['prefill_ms']:8.1f} ms {r['kv_tokens']:>9,} tokens")
    print("decode is memory-bound: fewer bytes per weight -> faster steps and more room for the KV cache.")
    print("prefill is compute-bound: only FP8, which also multiplies in 8 bits, makes it faster.")
    print()
    t = quality_table()
    print(f"PART 2  TOY quality test: one {t['d_in']} x {t['d_out']} layer, {t['salient']} input channels "
          f"{t['salient_scale']:.0f} times larger, {t['n_test']:,} test inputs, groups of {t['group']}")
    print(f"{'format':<6} {'how':<28} {'perplexity':>11} {'quality cost':>13} {'output error':>13}")
    for r in t["rows"]:
        print(f"{r['fmt']:<6} {r['how']:<28} {r['ppl']:11.2f} {r['cost'] * 100:+12.2f}% {r['err'] * 100:12.2f}%")
    print(f"the {t['salient']} large channels cause {t['salient_share'] * 100:.0f} % of the INT4 round-to-nearest output error")
    print(f"activation-aware scaling: s = mean|x| ^ {t['alpha']:.2f}, picked on separate calibration inputs")
    print("decision rule (roadmap, week 6): if INT4 costs more than 1-2 % on your quality proxy, keep FP16 or FP8")
