"""Episode 21 - Experts and parallelism (Math by hand part; ep22 and ep23 follow)."""
import importlib.util
import sys
from functools import lru_cache

from common import EXAMPLES as EXAMPLES_DIR


def r(v, n=3):
    if isinstance(v, (list, tuple)):
        return [r(x, n) for x in v]
    if hasattr(v, "tolist"):
        return r(v.tolist(), n)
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
def _all():
    mr, bl, ap = _load("ep21_moe_router"), _load("ep21_balance_loss"), _load("ep21_active_params")
    pa, pl = _load("ep21_parallel"), _load("ep21_pipeline")
    one = mr.route_one()
    tc, ec = mr.token_choice(), mr.expert_choice()
    p0 = bl.softmax(bl.X @ bl.W0 + bl.B0)
    f0, P0, l0 = bl.balance(p0)
    hist = bl.train()
    cnt = ap.count()
    dp, tp = pa.data_parallel(), pa.tensor_parallel()
    return mr, bl, ap, pa, pl, one, tc, ec, (f0, P0, l0), hist, cnt, dp, tp


@lru_cache(maxsize=None)
def _facts() -> dict:
    """The numbers that the narration says. They come from the example files, never from typing."""
    mr, bl, ap, pa, pl, one, tc, ec, (f0, P0, l0), hist, cnt, dp, tp = _all()
    top = one["top"]
    lost = [t for t in range(mr.T) if not any(k == t for k, _ in tc["kept"])]
    per = ec["per_token"]
    F = {
        "p1": float(one["probs"][top[0]]), "p2": float(one["probs"][top[1]]),
        "g1": float(one["gates"][0]), "g2": float(one["gates"][1]),
        "T": mr.T, "E": mr.E, "K": mr.K, "cap": mr.CAPACITY,
        "asked1": tc["asked"][0], "n_drop": len(tc["dropped"]), "lost": [t + 1 for t in lost],
        "ec_max": max(per), "ec_min": min(per),
        "coll": l0, "steps": bl.STEPS, "final": hist[-1]["loss"], "per_exp": bl.T // bl.N,
        "final_counts": hist[-1]["counts"],
        "layers": ap.LAYERS, "experts": ap.EXPERTS, "top_k": ap.TOP_K,
        "expert_m": cnt["expert"] / 1e6, "total_b": cnt["total"] / 1e9, "active_b": cnt["active"] / 1e9,
        "flops_b": cnt["flops"] / 1e9, "mem_gb": cnt["mem_gb"], "gpu_gb": ap.GPU_GB,
        "dp_diff": dp["diff"], "tp_mlp": tp["mlp"],
        "P": 4, "b1": pl.bubble(4, 1) * 100, "m_big": 16, "b16": pl.bubble(4, 16) * 100,
    }
    # The narration says these exact facts: check them, so a changed example cannot make the voice wrong.
    assert top == [0, 2] and round(F["p1"], 2) == 0.64 and round(F["p2"], 2) == 0.20
    assert round(F["g1"], 2) == 0.76 and round(F["g2"], 2) == 0.24
    assert (F["T"], F["E"], F["K"], F["cap"]) == (8, 4, 2, 4)
    assert F["asked1"] == 7 and F["n_drop"] == 4 and F["lost"] == [8]
    assert ec["per_token"].count(0) == 0 and (F["ec_min"], F["ec_max"]) == (1, 3)
    assert all(len(p) == mr.CAPACITY for p in ec["picks"])
    assert round(F["coll"], 1) == 3.8 and round(F["final"], 1) == 1.0 and F["steps"] == 50
    assert all(abs(c - F["per_exp"]) <= 2 for c in F["final_counts"])
    assert round(F["total_b"], 1) == 46.7 and round(F["active_b"], 1) == 12.9
    assert round(F["expert_m"]) == 176 and round(F["flops_b"], 1) == 25.5 and round(F["mem_gb"]) == 93
    assert F["dp_diff"] < 1e-12 and tp["col"] < 1e-12 and tp["row"] < 1e-12 and F["tp_mlp"] < 1e-12
    assert round(F["b1"]) == 75 and round(F["b16"]) == 16
    assert all(abs(pl.bubble(4, m) - pl.formula(4, m)) < 1e-12 for m in (1, 2, 4, 8, 16, 32))
    return F


F = _facts()

EPISODE = {
    "id": "ep21",
    "n": 21,
    "level": "Math by hand",
    "title": "Experts and parallelism",
    "blurb": "A router by hand, the capacity of an expert, the balance loss, total versus active parameters, "
             "and three ways to split a model over many GPUs.",
}

CHAPTERS = [
    ("router", "The router by hand"),
    ("balance", "Capacity and balance"),
    ("active", "Total and active parameters"),
    ("parallel", "Data and tensor parallelism"),
    ("pipeline", "The pipeline bubble"),
]

SEGMENTS = [
    ("router", "r1", "After episode twenty, this episode makes a model larger, and splits it over many GPUs."),
    ("router", "r2", "A mixture of experts replaces the feed-forward network of each block with many small networks: the experts."),
    ("router", "r3", "A router in the model picks the experts for each token. "
                     "It is not the router between models from episode seventeen."),
    ("router", "r4", "The router multiplies the token by a small matrix: one score for each expert. "
                     "Softmax changes the scores into probabilities."),
    ("router", "r5", f"The two best experts get {F['p1']:.2f} and {F['p2']:.2f}. "
                     f"Divide each by their sum, and the two gates are {F['g1']:.2f} and {F['g2']:.2f}."),
    ("router", "r6", "The output is the sum of the two expert outputs, each times its gate. "
                     "The other experts do no work for this token."),

    ("balance", "b1", f"With {F['T']} tokens, {F['E']} experts and two experts for each token, "
                      f"each expert has space for {F['cap']} tokens: its capacity."),
    ("balance", "b2", f"In token choice, each token picks its experts. "
                      f"Expert one gets requests from {F['asked1']} tokens, but it has only {F['cap']} slots."),
    ("balance", "b3", f"So {F['n_drop']} assignments fail, and token {F['lost'][0]} gets no expert at all."),
    ("balance", "b4", f"In expert choice, each expert picks its {F['cap']} best tokens. "
                      f"Then some tokens get {F['ec_max']} experts, and some get only {F['ec_min']}."),
    ("balance", "b5", "A router can also collapse: it sends almost every token to one expert. "
                      "The Switch Transformer adds a balance loss against this."),
    ("balance", "b6", "For each expert, multiply its share of the tokens by its mean probability. "
                      "Add the products, and multiply by the number of experts."),
    ("balance", "b7", f"Equal load gives 1.0, and our collapsed router gives {F['coll']:.1f}. "
                      f"After {F['steps']} steps on this loss alone, it gives {F['final']:.1f}."),

    ("active", "a1", f"Mixtral 8x7B has {F['experts']} experts in each layer, and each token uses {F['top_k']}."),
    ("active", "a2", f"From its configuration, each expert has {F['expert_m']:.0f} million parameters. "
                     f"The total is {F['total_b']:.1f} billion."),
    ("active", "a3", f"But one token uses only the attention, the router and two experts: "
                     f"{F['active_b']:.1f} billion active parameters."),
    ("active", "a4", f"Compute follows the active parameters. At two FLOPs for each weight, "
                     f"one token needs about {F['flops_b']:.1f} billion FLOPs."),
    ("active", "a5", f"Memory follows the total: {F['mem_gb']:.0f} GB at two bytes for each weight. "
                     f"One GPU has only {F['gpu_gb']} GB."),

    ("parallel", "p1", "Many GPUs can share the work. Data parallelism puts a full copy of the model on each GPU."),
    ("parallel", "p2", "Each GPU computes the gradient for its part of the batch. "
                       "An all-reduce averages them, and the result is the gradient of the full batch."),
    ("parallel", "p3", "But each GPU still holds the whole model. Tensor parallelism splits each weight matrix."),
    ("parallel", "p4", "Split W by columns: each GPU computes some columns of the output. "
                       "Join them, and you get the full product."),
    ("parallel", "p5", "Or split W by rows, and X by columns: each GPU makes a partial result. "
                       "An all-reduce adds them."),
    ("parallel", "p6", "Megatron-LM splits the first feed-forward matrix by columns and the second by rows. "
                       "Then one all-reduce is enough."),

    ("pipeline", "q1", "Pipeline parallelism gives each GPU a group of layers. Each batch moves from one GPU to the next."),
    ("pipeline", "q2", "At the start and at the end, some GPUs have no work. This idle time is the bubble."),
    ("pipeline", "q3", "With p stages and m micro-batches, the idle part is p minus 1, divided by m plus p minus 1."),
    ("pipeline", "q4", f"With {F['P']} stages and one batch, {F['b1']:.0f} percent of the time is idle. "
                       f"With {F['m_big']} micro-batches, only {F['b16']:.0f} percent."),
    ("pipeline", "q5", "Two episodes are left. Next, the common shapes of networks: encoders, decoders, two towers and more."),
    ("pipeline", "q6", "Then the last episode climbs the fine-tuning ladder, from a frozen model to full fine-tuning."),
]

# TTS only: the subtitles keep the written form.
SPOKEN = [
    ("Mixtral 8x7B", "Mix-trahl eight by seven B"),
    ("Megatron-LM", "Megatron L M"),
    ("all-reduce", "all reduce"),
    ("FLOPs", "flops"),
    ("micro-batches", "micro batches"),
    ("feed-forward", "feed forward"),
    ("m", "M"),
    ("p", "P"),
    ("W", "double-you"),
]

EXAMPLES = [
    {
        "title": "A mixture-of-experts layer by hand: top-2 router, capacity, expert choice",
        "file": "ep21_moe_router.py",
        "ran": True,
        "about": "One token with four numbers and a hand-written 4 x 4 router matrix: logits, softmax, the top-2 experts, "
                 "the renormalized gates and the gate-weighted sum of the expert outputs. Then eight tokens and four experts "
                 "with a capacity of 8 x 2 / 4 = 4: token choice (each token picks 2 experts, slots fill in token order, a full "
                 "expert drops the assignment) against expert choice (each expert picks its 4 best tokens). The router "
                 "scores come from a fixed seed, with a bias toward expert 1.",
    },
    {
        "title": "The Switch Transformer balance loss",
        "file": "ep21_balance_loss.py",
        "ran": True,
        "about": "loss = N x sum of f_i x P_i, where f_i is the fraction of tokens whose top-1 expert is i and P_i is the "
                 "mean router probability of expert i. Equal load gives 1.0. A router with a large bias toward one expert "
                 "is trained by gradient descent on this loss only (no task loss, a toy): 256 random tokens, 4 experts. "
                 "f is a count, so the gradient flows only through P.",
    },
    {
        "title": "Total and active parameters of Mixtral 8x7B",
        "file": "ep21_active_params.py",
        "ran": True,
        "about": "Counted from the published configuration: attention with 8 key/value heads, eight SwiGLU experts of "
                 "three matrices each, a router, norms, an embedding table and a separate output head. Compute uses 2 FLOPs "
                 "for each active weight that multiplies (episode 13); memory holds every weight at 2 bytes.",
    },
    {
        "title": "Data parallelism and tensor parallelism on two simulated GPUs",
        "file": "ep21_parallel.py",
        "ran": True,
        "about": "Data parallel: the gradient of a linear model on 64 examples equals the mean of the gradients of two "
                 "halves (the all-reduce). Tensor parallel: a column split, a row split and the Megatron-LM MLP split "
                 "(first matrix by columns, ReLU, second matrix by rows, one all-reduce) give the same numbers as one GPU, "
                 "up to rounding. The GPUs are NumPy arrays; there is no real communication.",
    },
    {
        "title": "The pipeline bubble",
        "file": "ep21_pipeline.py",
        "ran": True,
        "about": "A GPipe schedule with 4 stages: all forward passes of the micro-batches, then all backward passes "
                 "(a backward pass costs 2 time units, a forward pass 1). The simulated idle fraction equals "
                 "(p - 1) / (m + p - 1) for every number of micro-batches.",
    },
]

SOURCES = [
    {"label": "Topic map: Calculating AI by Hand (MoE, Switch Transformer), Frontier AI Drawings (expert-choice MoE, "
              "MLP parallelism), by Prof. Tom Yeh",
     "text": "byhand.ai library. Used only as a list of topics; most lessons are for paid members. "
             "The narration, numbers and code here are our own.",
     "url": "https://www.byhand.ai/p/library"},
    {"label": "Mixture of experts with a top-k gate",
     "text": "Shazeer et al. 2017, Outrageously Large Neural Networks: The Sparsely-Gated Mixture-of-Experts Layer.",
     "url": "https://arxiv.org/abs/1701.06538"},
    {"label": "Capacity factor and the load-balance loss N x sum f_i P_i",
     "text": "Fedus, Zoph and Shazeer 2021, Switch Transformers (JMLR 2022), section 2.2.",
     "url": "https://arxiv.org/abs/2101.03961"},
    {"label": "Expert choice routing",
     "text": "Zhou et al. 2022, Mixture-of-Experts with Expert Choice Routing (NeurIPS 2022).",
     "url": "https://arxiv.org/abs/2202.09368"},
    {"label": "Mixtral 8x7B: 8 experts, top-2, 46.7 B total and 12.9 B active parameters",
     "text": "Jiang et al. 2024, Mixtral of Experts.",
     "url": "https://arxiv.org/abs/2401.04088"},
    {"label": "Tensor parallelism: column and row splits, one all-reduce per MLP",
     "text": "Shoeybi et al. 2019, Megatron-LM: Training Multi-Billion Parameter Language Models Using Model Parallelism.",
     "url": "https://arxiv.org/abs/1909.08053"},
    {"label": "Pipeline parallelism with micro-batches; bubble (K - 1) / (M + K - 1)",
     "text": "Huang et al. 2019, GPipe: Efficient Training of Giant Neural Networks using Pipeline Parallelism.",
     "url": "https://arxiv.org/abs/1811.06965"},
    {"label": "Numbers on screen",
     "text": "Every number comes from running the example files during the build. The router, the tokens and the "
             "trained router are toys; the Mixtral count uses the published configuration. No GPU ran.",
     "url": None},
]


# Every number that the scenes show. Nothing on screen is typed by hand.
def nums() -> dict:
    mr, bl, ap, pa, pl, one, tc, ec, (f0, P0, l0), hist, cnt, dp, tp = _all()
    busy4, tot4 = pl.schedule(4, 4)
    busy1, tot1 = pl.schedule(4, 1)
    sched = lambda b: [[{"a": a, "b": e, "k": k, "j": j} for a, e, k, j in st] for st in b]
    return {
        **{k: (r(v, 4) if isinstance(v, float) else v) for k, v in F.items()},
        "router": {
            "x": r(mr.X_TOKEN, 2), "w": r(mr.W_ROUTER, 2), "logits": r(one["logits"], 2),
            "probs": r(one["probs"], 3), "top": one["top"], "gates": r(one["gates"], 3),
            "outs": [r(one["outs"][i], 2) for i in one["top"]], "y": r(one["y"], 3),
        },
        "cap8": {
            "scores": r(mr.SCORES8, 2), "want": tc["want"], "asked": tc["asked"], "load": tc["load"],
            "kept": tc["kept"], "dropped": tc["dropped"], "picks": ec["picks"], "per_token": ec["per_token"],
        },
        "bal": {
            "f0": r(f0, 3), "P0": r(P0, 3), "l0": r(l0, 3),
            "hist": [{"step": h["step"], "loss": r(h["loss"], 3), "counts": h["counts"]} for h in hist],
            "tokens": bl.T, "n": bl.N,
        },
        "count": {k: int(v) if not isinstance(v, float) else r(v, 2) for k, v in cnt.items()},
        "cfg": {"dim": ap.DIM, "hidden": ap.HIDDEN, "vocab": ap.VOCAB, "kv": ap.KV_HEADS, "heads": ap.HEADS},
        "dp": {"full": r(dp["full"], 3), "parts": [r(p, 3) for p in dp["parts"]], "diff": float(f"{dp['diff']:.1e}")},
        "tp": {k: (float(f"{v:.1e}") if isinstance(v, float) else v) for k, v in tp.items()},
        "pipe": {
            "rows": [{"m": m, "sim": r(pl.bubble(4, m) * 100, 1), "formula": r(pl.formula(4, m) * 100, 1)}
                     for m in (1, 2, 4, 8, 16, 32)],
            "s4": sched(busy4), "t4": tot4, "s1": sched(busy1), "t1": tot1, "fwd": pl.FWD, "bwd": pl.BWD,
        },
    }
