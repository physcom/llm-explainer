"""KV eviction for long context: memory, and why a sliding window must keep the first tokens (episode 16).

Part 1 is arithmetic (Llama 3 8B, 16-bit KV cache, one H100 SXM, from serve_model.py / episode 10):
the full cache grows with every token; a cache with a few sink tokens + a recent window stays flat.

Part 2 is a TOY attention head, built by hand. It is NOT a trained model. We give it the two properties that
Xiao et al. (StreamingLLM, ICLR 2024) report for real LLMs:
- every query gives a large score to the first token (an "attention sink"); the sink's value vector is near zero;
- apart from the sink, queries look mostly at recent tokens.
Then we compare the attention output of three caches for the last QUERIES positions:
full cache, sliding window only (the sink falls out), and SINKS sink tokens + the same window.
"""
import numpy as np

import serve_model as sm

D = 64
LENGTH = 4096          # tokens in the toy text
WINDOW = 1020          # recent tokens that a window cache keeps
SINKS = 4              # first tokens that the sink cache also keeps (the StreamingLLM default)
QUERIES = 256          # the last positions that we test
SINK_SCORE = 6.0       # extra score that every query gives to token 0 (a toy choice)
RECENCY = 1 / 300      # score falls by 1 for every 300 tokens of distance (a toy choice)


# ---------------------------------------------------------------- part 1: memory
def memory(lengths=(4_096, 32_768, 131_072, 524_288, 1_048_576)):
    per_tok = sm.kv_bytes_per_token()
    cap = sm.kv_capacity_tokens()
    rows = []
    for n in lengths:
        rows.append({"tokens": n, "full_gb": n * per_tok / 1e9, "evict_gb": min(n, SINKS + WINDOW) * per_tok / 1e9,
                     "fits": n <= cap})
    return {"rows": rows, "kb_per_token": per_tok / 1e3, "capacity": cap,
            "capacity_gb": cap * per_tok / 1e9, "kept": SINKS + WINDOW}


# ---------------------------------------------------------------- part 2: the toy attention head
def make_head(seed=16):
    rng = np.random.default_rng(seed)
    K = rng.normal(0, 1, (LENGTH, D)) / np.sqrt(D) * 2
    V = rng.normal(0, 1, (LENGTH, D))
    V[0] *= 0.05                                   # the sink carries almost no information
    Q = rng.normal(0, 1, (LENGTH, D)) / np.sqrt(D) * 2
    return Q, K, V


def scores(Q, K, i, idx):
    s = K[idx] @ Q[i]
    s = s - RECENCY * (i - idx) * (idx != 0)       # recent tokens score higher (the sink at any distance)
    s = s + SINK_SCORE * (idx == 0)                # every query gives token 0 a large score
    return s


def attend(Q, K, V, i, idx):
    s = scores(Q, K, i, idx)
    w = np.exp(s - s.max()); w /= w.sum()
    return w @ V[idx], w


def toy_test():
    Q, K, V = make_head()
    sink_mass, err_win, err_sink, mass_dropped = [], [], [], []
    for i in range(LENGTH - QUERIES, LENGTH):
        full = np.arange(i + 1)
        o_full, w_full = attend(Q, K, V, i, full)
        win = np.arange(i + 1 - WINDOW, i + 1)
        sink = np.concatenate([np.arange(SINKS), win])
        o_win, _ = attend(Q, K, V, i, win)
        o_sink, _ = attend(Q, K, V, i, sink)
        n = np.linalg.norm(o_full)
        sink_mass.append(w_full[0])
        mass_dropped.append(1 - w_full[sink].sum())
        err_win.append(np.linalg.norm(o_win - o_full) / n)
        err_sink.append(np.linalg.norm(o_sink - o_full) / n)
    # the attention of the last query, for the picture: 64 bins over the positions
    i = LENGTH - 1
    _, w = attend(Q, K, V, i, np.arange(i + 1))
    bins = np.add.reduceat(w[1:], np.linspace(0, LENGTH - 1, 64, dtype=int)[:-1])   # tokens 1..end in 63 bins
    return {"sink_mass": float(np.mean(sink_mass)), "err_window": float(np.mean(err_win)),
            "err_sink": float(np.mean(err_sink)), "mass_dropped": float(np.mean(mass_dropped)),
            "last_w0": float(w[0]), "bins": [float(b) for b in bins]}


if __name__ == "__main__":
    m = memory()
    print(f"PART 1  KV cache memory for ONE request (Llama 3 8B, 16-bit cache, {m['kb_per_token']:.0f} kB per token)")
    print(f"the H100 has room for {m['capacity']:,} cache tokens ({m['capacity_gb']:.0f} GB) next to the weights")
    print(f"{'tokens':>10} {'full cache':>11} {'sinks + window':>15}")
    for r in m["rows"]:
        print(f"{r['tokens']:>10,} {r['full_gb']:8.1f} GB {r['evict_gb']:12.2f} GB{'' if r['fits'] else '   full cache does not fit'}")
    print(f"sinks + window keeps {SINKS} + {WINDOW} = {m['kept']:,} tokens, at any length")
    print()
    t = toy_test()
    print(f"PART 2  TOY attention head (built by hand, not trained): {LENGTH:,} tokens, last {QUERIES} queries tested")
    print(f"attention on token 0 (the sink), average      : {t['sink_mass'] * 100:5.1f} %")
    print(f"attention outside sinks + window (dropped)    : {t['mass_dropped'] * 100:5.1f} %")
    print(f"output error, window of {WINDOW} only            : {t['err_window'] * 100:5.1f} %")
    print(f"output error, {SINKS} sinks + window of {WINDOW}     : {t['err_sink'] * 100:5.1f} %")
    print("without the sink, softmax must give its share to the other tokens, so every output changes")
