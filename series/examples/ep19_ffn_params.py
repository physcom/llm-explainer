"""The SwiGLU feed-forward network by hand, and the parameter count of Llama 3 8B.

Part 1: a TOY SwiGLU network, 2 numbers -> 4 -> 2, small whole-number weights so you can check it on paper.
  gate = SiLU(W1 x), SiLU(a) = a * sigmoid(a);  up = W3 x;  out = W2 (gate * up)

Part 2: arithmetic from the published configuration of Llama 3 8B (layers, heads and head size come from
ep10_kv_cache.CONFIG; the feed-forward size and the vocabulary come from the Llama 3 paper, Table 3, and the
released config.json). The input embeddings and the output layer do not share weights in Llama 3 8B.
"""
import numpy as np

from ep10_kv_cache import CONFIG

FFN = 14_336             # feed-forward hidden size (Llama 3 8B)
VOCAB = 128_256          # vocabulary size (Llama 3)


def silu(a):
    return a / (1 + np.exp(-a))


X = np.array([1.0, 2.0])
W1 = np.array([[1, 0], [0, 1], [1, -1], [-1, 1]], float)      # gate matrix, 2 -> 4
W3 = np.array([[1, 1], [1, 0], [0, 1], [1, -1]], float)       # up matrix, 2 -> 4
W2 = np.array([[1, 0, 1, 0], [0, 1, 0, 1]], float)            # down matrix, 4 -> 2


def toy():
    a = W1 @ X
    gate = silu(a)
    up = W3 @ X
    h = gate * up
    out = W2 @ h
    return {"x": X.tolist(), "a": a.tolist(), "gate": gate.tolist(), "up": up.tolist(), "h": h.tolist(),
            "out": out.tolist()}


def count(cfg=CONFIG, ffn=FFN, vocab=VOCAB):
    d = cfg["q_heads"] * cfg["head_dim"]
    kv = cfg["kv_heads"] * cfg["head_dim"]
    attn = {"Wq": d * d, "Wk": d * kv, "Wv": d * kv, "Wo": d * d}
    mlp = {"W1 (gate)": d * ffn, "W3 (up)": d * ffn, "W2 (down)": ffn * d}
    norms = 2 * d
    layer = sum(attn.values()) + sum(mlp.values()) + norms
    emb = vocab * d
    total = emb + cfg["layers"] * layer + d + emb           # embeddings, layers, final norm, output layer
    L = cfg["layers"]
    return {
        "d": d, "kv": kv, "ffn": ffn, "vocab": vocab, "layers": L,
        "attn": attn, "mlp": mlp, "attn_layer": sum(attn.values()), "mlp_layer": sum(mlp.values()),
        "norms_layer": norms, "layer": layer, "emb": emb, "total": total,
        "share": {"ffn": L * sum(mlp.values()) / total, "attn": L * sum(attn.values()) / total,
                  "emb_out": 2 * emb / total, "norms": (L * norms + d) / total},
        "expand": ffn / d,
    }


if __name__ == "__main__":
    t = toy()
    print("Part 1: toy SwiGLU, x =", t["x"])
    print("  W1 x            =", t["a"])
    print("  gate = SiLU(W1 x) =", [round(v, 3) for v in t["gate"]])
    print("  up = W3 x       =", t["up"])
    print("  gate * up       =", [round(v, 3) for v in t["h"]])
    print("  out = W2 (gate * up) =", [round(v, 3) for v in t["out"]])

    c = count()
    print(f"\nPart 2: Llama 3 8B, d = {c['d']:,}, key/value size = {c['kv']:,}, feed-forward size = {c['ffn']:,} "
          f"({c['expand']:.1f} x d), vocabulary = {c['vocab']:,}")
    print("  one layer:")
    for k, v in {**c["attn"], **c["mlp"]}.items():
        print(f"    {k:<10} {v:>13,}")
    print(f"    {'2 norms':<10} {c['norms_layer']:>13,}")
    print(f"    {'total':<10} {c['layer']:>13,}")
    print(f"  {c['layers']} layers      {c['layers'] * c['layer']:>15,}")
    print(f"  embeddings     {c['emb']:>15,}")
    print(f"  output layer   {c['emb']:>15,}")
    print(f"  final norm     {c['d']:>15,}")
    print(f"  TOTAL          {c['total']:>15,}  ({c['total'] / 1e9:.2f} billion)")
    s = c["share"]
    print(f"  share: feed-forward {s['ffn']:.1%}, attention {s['attn']:.1%}, "
          f"embeddings + output {s['emb_out']:.1%}, norms {s['norms']:.3%}")
