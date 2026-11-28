"""Episode 19 - Inside the transformer block (Math by hand, part 4)."""
import importlib.util
import sys
from functools import lru_cache

from common import EXAMPLES as EXAMPLES_DIR


def r(v, n=3):
    if isinstance(v, (list, tuple)):
        return [r(x, n) for x in v]
    return round(float(v), n)


@lru_cache(maxsize=None)
def _load(name: str):
    """Import an example file (examples/ is not a package)."""
    if str(EXAMPLES_DIR) not in sys.path:
        sys.path.insert(0, str(EXAMPLES_DIR))
    spec = importlib.util.spec_from_file_location(name, EXAMPLES_DIR / f"{name}.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


@lru_cache(maxsize=None)
def _facts() -> dict:
    am, rp = _load("ep19_attention_math"), _load("ep19_rope")
    rn, fp = _load("ep19_residual_norm"), _load("ep19_ffn_params")
    sc, blk = am.scale_facts(), am.toy_block()
    hand, rf = rp.by_hand(), rp.facts()
    c = fp.count()
    F = {
        "sp128": sc["spread"][128],
        "top_raw": sc["sat"]["raw"]["top"] * 100, "top_sc": sc["sat"]["scaled"]["top"] * 100,
        "tiny_raw": sc["sat"]["raw"]["tiny"] * 100,
        "n_keys": am.N_KEYS, "mults": blk["mults"],
        "rope_s": rf["rope"][0], "fast_deg": rf["fast_deg"], "slow_m": rf["slow_turn_tokens"] / 1e6,
        "g_plain": rn.grad_at_input(False), "g_res": rn.grad_at_input(True),
        "attn_m": c["attn_layer"] / 1e6, "mlp_m": c["mlp_layer"] / 1e6,
        "layers_b": c["layers"] * c["layer"] / 1e9, "emb_b": 2 * c["emb"] / 1e9, "total_b": c["total"] / 1e9,
        "ffn_pct": c["share"]["ffn"] * 100, "attn_pct": c["share"]["attn"] * 100,
        "ffn": c["ffn"], "d": c["d"], "heads": fp.CONFIG["q_heads"], "head_dim": fp.CONFIG["head_dim"],
        "kv_heads": fp.CONFIG["kv_heads"], "fused_err": blk["fused_err"],
        "wqkv": blk["wqkv_shape"], "qkv": blk["qkv_shape"],
    }
    assert F["fused_err"] < 1e-12 and F["wqkv"] == [8, 24] and F["qkv"] == [4, 24]
    assert F["heads"] == 32 and F["kv_heads"] == 8 and F["head_dim"] == 128
    # The narration rounds these values. If an example changes, these asserts fail before a wrong line is recorded.
    assert round(F["sp128"]) == 11
    assert round(F["top_raw"]) == 89 and round(F["top_sc"]) == 25
    assert F["mults"] == 128
    assert abs(hand["s1"] - hand["s2"]) < 1e-9 and abs(hand["s1"] - 0.5) < 1e-9
    assert max(rf["rope"]) - min(rf["rope"]) < 1e-9 and max(rf["added"]) - min(rf["added"]) > 1
    assert round(F["fast_deg"]) == 57 and round(F["slow_m"], 1) == 2.6
    assert round(F["g_plain"] * 1e6) == 6 and round(F["g_res"], 1) == 1.4
    assert round(F["attn_m"]) == 42 and round(F["mlp_m"]) == 176
    assert round(F["layers_b"], 2) == 6.98 and round(F["emb_b"], 2) == 1.05 and round(F["total_b"], 2) == 8.03
    assert round(F["ffn_pct"]) == 70 and round(F["attn_pct"]) == 17
    assert F["ffn"] == 14336 and F["d"] == 4096
    return F


F = _facts()

EPISODE = {
    "id": "ep19",
    "n": 19,
    "level": "Math by hand",
    "title": "Inside the transformer block",
    "blurb": "Open one transformer block and calculate each part: the square-root scale, many heads, rotary "
             "positions, the residual stream with RMSNorm, and the SwiGLU feed-forward network. Then count the "
             "8.03 billion parameters of Llama 3 8B.",
}

CHAPTERS = [
    ("scale", "Why divide by the square root"),
    ("heads", "Many heads"),
    ("rope", "Rotary positions"),
    ("residual", "Residual stream and norm"),
    ("ffn", "Feed-forward and the parameter count"),
]

SEGMENTS = [
    ("scale", "s1", "Now we use the math of episode eighteen to open one transformer block."),
    ("scale", "s2", "Episode six showed the score: the query times the key. "
                    "A real block divides it by the square root of the key size."),
    ("scale", "s3", "Why? A dot product adds one product for each number. "
                    "With random numbers, its spread grows with the square root of the size."),
    ("scale", "s4", f"Llama 3 8B has keys of 128 numbers. "
                    f"Thus a typical score is about plus or minus {F['sp128']:.0f}, not 1."),
    ("scale", "s5", f"Softmax changes large scores into extreme weights. "
                    f"Over {F['n_keys']} keys, the top key gets {F['top_raw']:.0f} percent."),
    ("scale", "s6", f"The other keys get almost no gradient. "
                    f"Divided, the top key gets {F['top_sc']:.0f} percent, and every key can learn."),

    ("heads", "h1", "One set of weights shows only one relation between tokens. Thus a block uses many heads."),
    ("heads", "h2", f"Our toy block has vectors of 8 numbers. "
                    f"Real code joins Wq, Wk and Wv into one matrix of {F['wqkv'][0]} by {F['wqkv'][1]}."),
    ("heads", "hf", "One product gives Q, K and V together. The block then cuts each into 2 heads of 4."),
    ("heads", "h3", "Each head calculates its own scores and weights. "
                    "The two heads look at the same tokens in different ways."),
    ("heads", "h4", "Then the block joins the heads again, and an output matrix mixes them."),
    ("heads", "h5", f"Llama 3 8B has {F['heads']} query heads, but only {F['kv_heads']} key and value heads: "
                    f"grouped-query attention, from episode ten."),
    ("heads", "h6", "Multi-head attention has one key and value head for each query head. "
                    "Multi-query attention has one for all."),

    ("rope", "p1", "Attention alone does not know the token order. "
                   "Episode six added a position vector to each token."),
    ("rope", "p2", "Llama uses RoPE, the rotary position embedding. "
                   "It cuts the query and the key into pairs, and it turns each pair."),
    ("rope", "p3", "The angle is the position times a step, here 30 degrees. "
                   "A query at position 3 turns 90 degrees, and a key at position 1 turns 30."),
    ("rope", "p4", "The score depends only on the angle between them: 60 degrees. "
                   "At positions 10 and 8, the angle is 60 again, so the score is the same."),
    ("rope", "p5", "So only the distance counts. With added position vectors, the place in the text also counts."),
    ("rope", "p6", f"Each pair turns at its own speed: from {F['fast_deg']:.0f} degrees for each token, "
                   f"to one turn in {F['slow_m']:.1f} million tokens."),

    ("residual", "r1", "Now look at the whole block. Each part adds its output to its input: the residual connection."),
    ("residual", "r2", "This sum is the residual stream. Each part reads it and adds a small change."),
    ("residual", "r3", f"The gradient goes back through the addition without a change. "
                       f"In our toy stack of 32 ReLU layers without shortcuts, "
                       f"it falls to {F['g_plain'] * 1e6:.0f} millionths."),
    ("residual", "r4", f"With shortcuts, it stays near {F['g_res']:.1f}."),
    ("residual", "r5", "Before each part, a norm puts the numbers on one scale. "
                       "LayerNorm subtracts the mean and divides by the standard deviation."),
    ("residual", "r6", "RMSNorm only divides by the root mean square. It is simpler, and Llama uses it."),

    ("ffn", "f1", "The second part is the feed-forward network from episode four, for each token alone."),
    ("ffn", "f2", f"It makes each vector larger, then smaller again: "
                  f"in Llama 3 8B, from 4,096 numbers to {F['ffn']:,} and back."),
    ("ffn", "f3", "Llama uses SwiGLU. SiLU of one matrix product makes a gate. "
                  "The gate multiplies a second product, number by number."),
    ("ffn", "f4", f"Now count Llama 3 8B. Each layer has {F['attn_m']:.0f} million parameters in attention "
                  f"and {F['mlp_m']:.0f} million in the feed-forward network."),
    ("ffn", "f5", f"The 32 layers hold {F['layers_b']:.2f} billion, and the embeddings and output layer add "
                  f"{F['emb_b']:.2f} billion. The total is {F['total_b']:.2f} billion."),
    ("ffn", "f6", f"So {F['ffn_pct']:.0f} percent of the parameters are in the feed-forward networks, "
                  f"and only {F['attn_pct']:.0f} percent in attention."),
    ("ffn", "f7", "Next: loss, perplexity, eval formulas, and the cost of a long context."),
]

# TTS only: the subtitles keep the written form.
SPOKEN = [
    ("Llama", "Lama"),
    ("RoPE", "rope"),
    ("SwiGLU", "swiggloo"),
    ("SiLU", "sigh loo"),
    ("ReLU", "ray loo"),
    ("RMSNorm", "R M S norm"),
    ("LayerNorm", "layer norm"),
    ("Softmax", "Soft max"),
    ("softmax", "soft max"),
    ("4,096", "forty ninety six"),
    ("14,336", "fourteen thousand three hundred thirty six"),
    ("feed-forward", "feed forward"),
    ("Wq", "W Q"),
    ("Wk", "W K"),
    ("Wv", "W V"),
    ("grouped-query", "grouped query"),
    ("multi-head", "multi head"),
    ("Multi-query", "Multi query"),
    ("eval", "eevall"),
]

EXAMPLES = [
    {
        "title": "Why divide by the square root, and many heads",
        "file": "ep19_attention_math.py",
        "ran": True,
        "about": "Part 1 measures the spread of the dot product of two random vectors for sizes 1 to 128: it is the "
                 "square root of the size. Then it compares softmax over 16 keys with raw and with divided scores. "
                 "Part 2 is a toy block (4 tokens, vectors of 8, 2 heads of 4, random weights, causal mask): it splits "
                 "Q, K and V into heads, runs attention in each head, joins the heads and applies the output matrix. "
                 "An assert checks that the join is the same as a sum over the heads.",
    },
    {
        "title": "Rotary position embedding (RoPE)",
        "file": "ep19_rope.py",
        "ran": True,
        "about": "First one pair of numbers by hand, with a step of 30 degrees. Then a head of 128 numbers with the "
                 "Llama 3 base of 500,000: the RoPE score is the same at positions (3, 1), (10, 8) and (500, 498). "
                 "With sine/cosine position vectors added to the token vectors, the score changes from place to place.",
    },
    {
        "title": "The residual connection, LayerNorm and RMSNorm",
        "file": "ep19_residual_norm.py",
        "ran": True,
        "about": "A toy stack of 32 ReLU layers of size 64 (random weights, start spread 1/sqrt(d)). One gradient of "
                 "size 1 goes back from the last layer, with and without shortcuts. Other start values change the plain "
                 "result, but the stack with shortcuts keeps the gradient. Then LayerNorm and RMSNorm on [2, 4, 6, 8], "
                 "by hand.",
    },
    {
        "title": "SwiGLU by hand, and the 8.03 billion parameters of Llama 3 8B",
        "file": "ep19_ffn_params.py",
        "ran": True,
        "about": "A toy SwiGLU network, 2 -> 4 -> 2, with whole-number weights that you can check on paper. Then the "
                 "parameter count of Llama 3 8B from its configuration: attention, feed-forward, norms, embeddings and "
                 "the output layer. Arithmetic, not a download of the weights.",
    },
]

SOURCES = [
    {"label": "Topic map: the Attention, Activation and Drawings series of the AI by Hand library",
     "text": "Tom Yeh, AI by Hand library (byhand.ai). Used only as a list of topics; no number or drawing comes from it.",
     "url": "https://www.byhand.ai/p/library"},
    {"label": "Scaled dot-product attention, multi-head attention, the output projection",
     "text": "Vaswani et al. 2017, Attention Is All You Need. Section 3.2 gives the 1/sqrt(d_k) reason.",
     "url": "https://arxiv.org/abs/1706.03762"},
    {"label": "Rotary position embedding (RoPE)",
     "text": "Su et al. 2021, RoFormer: Enhanced Transformer with Rotary Position Embedding.",
     "url": "https://arxiv.org/abs/2104.09864"},
    {"label": "Residual connections",
     "text": "He et al. 2016, Deep Residual Learning for Image Recognition.",
     "url": "https://arxiv.org/abs/1512.03385"},
    {"label": "LayerNorm",
     "text": "Ba, Kiros, Hinton 2016, Layer Normalization.",
     "url": "https://arxiv.org/abs/1607.06450"},
    {"label": "RMSNorm",
     "text": "Zhang and Sennrich 2019, Root Mean Square Layer Normalization.",
     "url": "https://arxiv.org/abs/1910.07467"},
    {"label": "SwiGLU and other GLU feed-forward networks",
     "text": "Shazeer 2020, GLU Variants Improve Transformer.",
     "url": "https://arxiv.org/abs/2002.05202"},
    {"label": "Llama 3 8B configuration: 32 layers, d = 4,096, 32 query heads, 8 key/value heads, FFN 14,336, "
              "vocabulary 128,256, RoPE base 500,000",
     "text": "Dubey et al. 2024, The Llama 3 Herd of Models, Table 3; released config.json.",
     "url": "https://arxiv.org/abs/2407.21783"},
    {"label": "Numbers on screen",
     "text": "Toy blocks use random weights with fixed seeds; the gradient test is a toy. "
             "The Llama 3 8B count is arithmetic from the configuration.",
     "url": None},
]


# Every number that the scenes show. Nothing on screen is typed by hand.
def nums() -> dict:
    am, rp = _load("ep19_attention_math"), _load("ep19_rope")
    rn, fp = _load("ep19_residual_norm"), _load("ep19_ffn_params")
    sc, blk = am.scale_facts(), am.toy_block()
    hand, rf = rp.by_hand(), rp.facts()
    nr, toy, c = rn.norms(rn.X), fp.toy(), fp.count()
    return {
        "F": {k: (r(v, 6) if isinstance(v, float) else v) for k, v in F.items()},
        "spread": [{"d": d, "sd": r(sc["spread"][d], 2), "root": r(d ** 0.5, 2)} for d in am.SIZES],
        "draw": {k: r(v.tolist(), 4) for k, v in am.one_draw().items()},
        "sat": {k: {kk: r(vv * 100, 1) for kk, vv in v.items()} for k, v in sc["sat"].items()},
        "block": {"wqkv": blk["wqkv_shape"], "qkv": blk["qkv_shape"], "fused_err": blk["fused_err"],
                  "x": r(blk["x"].tolist(), 1), "Q": r(blk["Q"].tolist(), 1), "weights": [r(w.tolist(), 2) for w in blk["weights"]],
                  "out0": r(blk["out"][0].tolist(), 2), "T": am.T, "D": am.D, "DH": am.DH},
        "rope": {"hand": hand, "pairs": rf["pairs"], "rope": r(rf["rope"], 2), "added": r(rf["added"], 2),
                 "dials": [{"pair": x["pair"], "deg": r(x["deg"], 4)} for x in rf["dials"]]},
        "grad": {"plain": F["g_plain"], "res": r(F["g_res"], 2), "layers": rn.LAYERS},
        "norm": {k: (r(v, 3) if not isinstance(v, list) else r(v, 2)) for k, v in nr.items()},
        "ffn": {k: r(v, 3) for k, v in toy.items()},
        "W1": fp.W1.astype(int).tolist(), "W3": fp.W3.astype(int).tolist(), "W2": fp.W2.astype(int).tolist(),
        "count": {"attn": c["attn"], "mlp": c["mlp"], "norms_layer": c["norms_layer"], "layer": c["layer"],
                  "layers": c["layers"], "emb": c["emb"], "total": c["total"], "d": c["d"], "kv": c["kv"],
                  "ffn": c["ffn"], "vocab": c["vocab"],
                  "share": {k: r(v * 100, 4) for k, v in c["share"].items()}},
    }
