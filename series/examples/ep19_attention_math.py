"""Two pieces of attention math, by hand and with NumPy.

Part 1: why the score is divided by the square root of the key size.
A dot product adds one product for each dimension. With random numbers of spread 1, the spread of the sum grows
with the square root of the size. Large scores make softmax give almost all of the weight to one key.

Part 2: fused QKV and multi-head attention on a TOY block: 4 tokens, vectors of 8 numbers, 2 heads of 4 numbers each,
random weights (seed 19), causal mask. Real code joins Wq, Wk and Wv into one matrix (8 x 24) and runs one
matrix product; an assert checks that this gives the same Q, K and V. The block splits Q, K and V into heads, runs attention in each head,
joins (concatenates) the heads and multiplies by the output projection Wo.
"""
import numpy as np

SIZES = [1, 4, 16, 64, 128]     # key sizes; 128 is the head size of Llama 3 8B
N_KEYS = 16                     # keys that one query looks at, in the softmax test
SAMPLES = 20000


def softmax(z, axis=-1):
    z = z - z.max(axis=axis, keepdims=True)
    e = np.exp(z)
    return e / e.sum(axis=axis, keepdims=True)


def score_spread(d, rng, samples=SAMPLES):
    """Standard deviation of q . k for random q, k with entries of spread 1."""
    q = rng.normal(0, 1, (samples, d))
    k = rng.normal(0, 1, (samples, d))
    return float((q * k).sum(axis=1).std())


def saturation(d, rng, samples=4000, n_keys=N_KEYS):
    """Mean weight of the top key, and the share of keys with less than 0.1 % of the weight."""
    q = rng.normal(0, 1, (samples, 1, d))
    K = rng.normal(0, 1, (samples, n_keys, d))
    s = (q * K).sum(axis=2)
    out = {}
    for name, z in (("raw", s), ("scaled", s / np.sqrt(d))):
        p = softmax(z)
        out[name] = {"top": float(p.max(axis=1).mean()), "tiny": float((p < 1e-3).mean())}
    return out


def one_draw(d=128, n_keys=N_KEYS, seed=7):
    """The softmax weights of one random query over 16 random keys, raw and divided by sqrt(d) (for the plot)."""
    rng = np.random.default_rng(seed)
    q, K = rng.normal(0, 1, d), rng.normal(0, 1, (n_keys, d))
    s = K @ q
    return {"raw": softmax(s), "scaled": softmax(s / np.sqrt(d))}


def scale_facts(seed=19):
    rng = np.random.default_rng(seed)
    spread = {d: score_spread(d, rng) for d in SIZES}
    scaled = {d: score_spread(d, rng) / np.sqrt(d) for d in SIZES}
    sat = saturation(128, rng)
    return {"spread": spread, "scaled": scaled, "sat": sat}


# ---------------------------------------------------------------- part 2: the toy multi-head block
T, D, HEADS = 4, 8, 2
DH = D // HEADS


def toy_block(seed=19):
    rng = np.random.default_rng(seed)
    x = np.round(rng.normal(0, 1, (T, D)), 1)                     # 4 token vectors
    Wq, Wk, Wv, Wo = (rng.normal(0, 1, (D, D)) / np.sqrt(D) for _ in range(4))
    Q, K, V = x @ Wq, x @ Wk, x @ Wv
    Wqkv = np.concatenate([Wq, Wk, Wv], axis=1)                   # fused: one matrix, D x 3D
    QKV = x @ Wqkv                                                # one matrix product
    Qf, Kf, Vf = np.split(QKV, 3, axis=1)                         # cut into Q, K and V
    fused_err = float(max(np.abs(Qf - Q).max(), np.abs(Kf - K).max(), np.abs(Vf - V).max()))
    assert fused_err < 1e-12
    mask = np.triu(np.ones((T, T), bool), 1)                      # a token must not see later tokens
    heads, weights = [], []
    for h in range(HEADS):
        sl = slice(h * DH, (h + 1) * DH)                          # head h uses its own 4 numbers
        s = Q[:, sl] @ K[:, sl].T / np.sqrt(DH)
        s[mask] = -np.inf
        w = softmax(s)
        weights.append(w)
        heads.append(w @ V[:, sl])
    cat = np.concatenate(heads, axis=1)                           # 2 parts of 4 numbers -> 8 numbers
    out = cat @ Wo
    # the same result: each head multiplies its own 4 rows of Wo, then the results add
    alt = sum(heads[h] @ Wo[h * DH:(h + 1) * DH] for h in range(HEADS))
    assert np.allclose(out, alt)
    for w in weights:
        assert np.allclose(w.sum(axis=1), 1) and np.all(w[mask] == 0)
    # cost check: 2 heads of 4 do as many score multiplications as 1 head of 8
    mults_multi = HEADS * T * T * DH
    mults_one = T * T * D
    assert mults_multi == mults_one
    return {"x": x, "Q": Q, "K": K, "weights": weights, "heads": heads, "cat": cat, "out": out,
            "mults": mults_multi, "wqkv_shape": list(Wqkv.shape), "qkv_shape": list(QKV.shape), "fused_err": fused_err}


if __name__ == "__main__":
    f = scale_facts()
    print("Part 1: spread (standard deviation) of q . k for random vectors")
    print(f"{'size d':>8} {'spread':>8} {'sqrt(d)':>8} {'spread / sqrt(d)':>17}")
    for d in SIZES:
        print(f"{d:>8} {f['spread'][d]:>8.2f} {np.sqrt(d):>8.2f} {f['scaled'][d]:>17.2f}")
    s = f["sat"]
    print(f"\nSoftmax over {N_KEYS} keys, d = 128:")
    print(f"  raw scores   : top key gets {s['raw']['top']:.0%} of the weight on average; "
          f"{s['raw']['tiny']:.0%} of the keys get less than 0.1 %")
    o = one_draw()
    print(f"  one draw: top weight {o['raw'].max():.0%} raw, {o['scaled'].max():.0%} divided")
    print(f"  score / sqrt(d): top key gets {s['scaled']['top']:.0%}; "
          f"{s['scaled']['tiny']:.0%} of the keys get less than 0.1 %")

    b = toy_block()
    np.set_printoptions(precision=2, suppress=True)
    print(f"\nPart 2: toy block, {T} tokens, vectors of {D}, {HEADS} heads of {DH}")
    print(f"fused QKV: x ({T} x {D}) @ Wqkv {tuple(b['wqkv_shape'])} -> {tuple(b['qkv_shape'])}, cut into Q, K, V; "
          f"largest difference from three products = {b['fused_err']:.1e}")
    for h, w in enumerate(b["weights"]):
        print(f"head {h + 1} weights (row = token, column = token it looks at):")
        print(w)
    print("joined heads (4 x 8) -> output projection -> output (4 x 8). First output row:")
    print(b["out"][0])
    print(f"score multiplications: 2 heads of 4 = {b['mults']}, 1 head of 8 = {T * T * D}")
    print("check: concat(heads) @ Wo == sum of head_h @ Wo rows of head h: OK")
