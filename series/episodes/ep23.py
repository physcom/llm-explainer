"""Episode 23 - The fine-tuning ladder (Math by hand part; the last episode: series wrap-up and call to action)."""
import importlib.util
import sys
from functools import lru_cache

import numpy as np

from common import EXAMPLES as EXAMPLES_DIR


def r(v, n=3):
    if isinstance(v, (list, tuple, np.ndarray)):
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
def _run() -> dict:
    return _load("ep23_ladder").run()


@lru_cache(maxsize=None)
def _facts() -> dict:
    lad = _load("ep23_ladder")
    ah = _load("ep23_adapter_hand")
    res = _run()
    R = {x["kind"]: x for x in res["rows"]}
    z = ah.adapter(ah.H, ah.DOWN, np.zeros((4, 2)))
    t = ah.adapter(ah.H, ah.DOWN, ah.UP_TRAINED)
    real = ah.share(4096, 64)
    pct = lambda v: f"{v * 100:.0f}"                      # noqa: E731
    return {
        "h": lad.H, "n_a": lad.N_A, "n_b": lad.N_B, "k_b": lad.K_B, "a0": f"{res['a_before'] * 100:.1f}",
        "head_h": lad.HEAD_HIDDEN, "bottleneck": lad.BOTTLENECK,
        "tr": {k: v["trainable"] for k, v in R.items()},
        "b": {k: pct(v["acc_b"]) for k, v in R.items()},
        "a": {k: pct(v["acc_a"]) for k, v in R.items()},
        "a_out": {k: f"{v['acc_a_removed'] * 100:.1f}" for k, v in R.items()},
        "flops_base": R["probe"]["flops"], "flops_ad": R["adapter"]["flops"],
        "flops_pct": f"{(R['adapter']['flops'] / R['probe']['flops'] - 1) * 100:.0f}",
        "hand": {"q": z["q"], "g": z["g"], "change": t["change"], "out": t["out"]},
        "real_pct": f"{real[2] * 100:.1f}",
    }


F = _facts()
TR = {k: f"{v:,}" for k, v in F["tr"].items()}
B, A = F["b"], F["a"]

EPISODE = {
    "id": "ep23",
    "n": 23,
    "level": "Math by hand",
    "title": "The fine-tuning ladder",
    "blurb": "Adapt one trained network to a new task, one rung at a time: a linear probe, a new head, an unfrozen top "
             "layer, an adapter, LoRA and full fine-tuning. Then the end of the series.",
}

CHAPTERS = [
    ("ladder", "The ladder"),
    ("probe", "The linear probe"),
    ("head", "A new head, an unfrozen top"),
    ("adapter", "The adapter"),
    ("choose", "Choose a rung"),
]

SEGMENTS = [
    ("ladder", "l1", "In the last episode, you saw the common shapes of networks. Now we adapt one trained network to a new task."),
    ("ladder", "l2", "Pretraining gives a body that makes useful features. "
                     "Fine-tuning trains it more, with gradient descent, as in episode one."),
    ("ladder", "l3", f"Our toy body has two layers of {F['h']} neurons. "
                     f"It learned task A from {F['n_a']:,} examples, and it gets {F['a0']} percent."),
    ("ladder", "l4", f"Task B uses the same inputs. But it has {F['k_b']} new classes and only {F['n_b']} examples with labels."),
    ("ladder", "l5", "The ladder goes from cheap to expensive. At the bottom, the full body stays frozen. "
                     "At the top, every weight trains."),

    ("probe", "p1", f"First rung: the linear probe. Freeze the body, and train only one linear layer on its {F['h']} features."),
    ("probe", "p2", f"The probe is the classifier from episode three, with {F['k_b']} classes. It trains only {TR['probe']} weights."),
    ("probe", "p3", f"Task B gets {B['probe']} percent. The body did not change, so task A keeps {F['a0']} percent."),
    ("probe", "p4", "A probe also measures a body. A high score shows that the features already hold the answer."),

    ("head", "h1", f"Second rung: a new head. A small network of {F['head_h']} neurons replaces the linear layer, "
                   f"and the body stays frozen."),
    ("head", "h2", f"It trains {TR['head']} weights, but task B gets only {B['head']} percent. "
                   f"A head can mix the features, but it cannot make new ones."),
    ("head", "h3", "Third rung: unfreeze the top layer. The first layer stays frozen, and the top layer trains with a linear head."),
    ("head", "h4", f"Now {TR['top']} weights train, and task B gets {B['top']} percent. The top layer can learn new features."),
    ("head", "h5", f"But task A uses the same top layer. Its accuracy falls from {F['a0']} to {A['top']} percent. "
                   f"The network forgets part of the old task."),
    ("head", "h6", f"Full fine-tuning, as in episode eight, trains all {TR['full']} weights. "
                   f"Task B gets {B['full']} percent, but task A falls to {A['full']} percent."),

    ("adapter", "a1", "Fourth rung: the adapter. It adds a small block between two frozen layers, and the old weights do not change."),
    ("adapter", "a2", "The block makes the vector smaller, applies ReLU, and makes it large again. Then it adds the result to its input."),
    ("adapter", "a3", "Here is one pass by hand. The input is 2, minus 1, 1 and 0. "
                      "The down matrix gives 3 and minus 1, and ReLU gives 3 and 0."),
    ("adapter", "a4", "The up matrix starts at zero, so the block adds zero. Thus, the model starts exactly as before."),
    ("adapter", "a5", "After training, the up matrix gives 1.5, 0, minus 3 and 0. The block adds this change to the input."),
    ("adapter", "a6", f"Our adapter has a bottleneck of {F['bottleneck']}. With the head, it trains {TR['adapter']} weights, "
                      f"and task B gets {B['adapter']} percent."),
    ("adapter", "a7", f"Remove the adapter, and task A gets {F['a_out']['adapter']} percent again. "
                      f"Each task can keep its own small adapter."),

    ("choose", "c1", f"LoRA from episode eight is a close rung. With {TR['lora']} weights, it gets {B['lora']} percent, "
                     f"and it also keeps the base."),
    ("choose", "c2", f"The difference is at inference. Here, the adapter adds {F['flops_pct']} percent more FLOPs. "
                     f"A merged LoRA adds none."),
    ("choose", "c3", "So, start at the bottom of the ladder. Climb one rung only when your evals say so."),
    ("choose", "c4", "For many tasks on one base, use adapters or LoRA. "
                     "For a very different task with much data, use full fine-tuning."),
    ("choose", "c5", "This is the end of the series. You went from a line and a loss to LLMs in production."),
    ("choose", "c6", "You went deeper, you served one model at scale, and you did the math by hand."),
    ("choose", "c7", "Now take one formula from the series. Calculate it on paper, then check it with code."),
]

# TTS only: the subtitles keep the written form.
SPOKEN = [
    ("ReLU", "ray loo"),
    ("FLOPs", "flops"),
    ("evals", "ee vals"),
    ("task A", "task ay"),
    ("1,155", "eleven hundred fifty five"),
    ("1,443", "fourteen hundred forty three"),
    ("4,000", "four thousand"),
]

EXAMPLES = [
    {
        "title": "The fine-tuning ladder on a toy network",
        "file": "ep23_ladder.py",
        "ran": True,
        "about": "A NumPy network (8 inputs, two layers of 32, ReLU) learns task A from 4,000 examples. Then each rung "
                 "adapts it to task B from 60 examples: a linear probe, a new head, the top layer unfrozen, an adapter "
                 "between the layers, LoRA on the top layer, and full fine-tuning. The output gives the trainable "
                 "weights, the accuracy on both tasks (mean of 5 draws of the 60 examples) and the FLOPs at inference. "
                 "A finite-difference check tests the backpropagation first. A toy, not a benchmark.",
    },
    {
        "title": "One adapter pass by hand",
        "file": "ep23_adapter_hand.py",
        "ran": True,
        "about": "The adapter out = h + up · ReLU(down · h) with 4 numbers and a bottleneck of 2. With the up matrix at "
                 "zero, the output is the input. With a (made-up) trained up matrix, the block adds a change. "
                 "Last, the size of one adapter at a real width.",
    },
]

SOURCES = [
    {"label": "Topic map: the byhand.ai library (Fine-Tuning series)",
     "text": "Tom Yeh, AI by Hand library. Used as a list of topics only; no number, text or drawing comes from it.",
     "url": "https://www.byhand.ai/p/library-series-models-fine-tuning"},
    {"label": "How transferable are features: lower layers are general, top layers are specific",
     "text": "Yosinski, Clune, Bengio, Lipson 2014. NeurIPS.",
     "url": "https://arxiv.org/abs/1411.1792"},
    {"label": "Linear probes measure what the features hold",
     "text": "Alain and Bengio 2016, Understanding intermediate layers using linear classifier probes.",
     "url": "https://arxiv.org/abs/1610.01644"},
    {"label": "Bottleneck adapters with a near-identity start",
     "text": "Houlsby et al. 2019, Parameter-Efficient Transfer Learning for NLP. ICML.",
     "url": "https://arxiv.org/abs/1902.00751"},
    {"label": "LoRA: a low-rank update that merges into the weights",
     "text": "Hu et al. 2021, LoRA: Low-Rank Adaptation of Large Language Models.",
     "url": "https://arxiv.org/abs/2106.09685"},
    {"label": "Full fine-tuning can distort pretrained features; probe first, then fine-tune",
     "text": "Kumar et al. 2022, Fine-Tuning can Distort Pretrained Features and Underperform Out-of-Distribution. ICLR.",
     "url": "https://arxiv.org/abs/2202.10054"},
    {"label": "Forgetting of an old task after training on a new one",
     "text": "McCloskey and Cohen 1989; Kirkpatrick et al. 2017, Overcoming catastrophic forgetting in neural networks.",
     "url": "https://arxiv.org/abs/1612.00796"},
    {"label": "Numbers on screen",
     "text": "Every number comes from the two examples on this page: one toy network and made-up tasks, means over 5 "
             "draws of the task B examples. The FLOP share of the adapter is large because the toy network is "
             "small; at a real width, one adapter is a few percent of one weight matrix.",
     "url": None},
]


# Every number that the scenes show. Nothing on screen is typed by hand.
def nums() -> dict:
    lad = _load("ep23_ladder")
    ah = _load("ep23_adapter_hand")
    res = _run()
    R = {x["kind"]: x for x in res["rows"]}

    # the narration says these numbers: check them
    assert lad.grad_check() < 1e-5
    assert F["h"] == 32 and F["n_a"] == 4000 and F["n_b"] == 60 and F["k_b"] == 3 and F["a0"] == "94.5"
    assert TR == {"probe": "99", "head": "579", "top": "1,155", "adapter": "391", "lora": "355", "full": "1,443"}
    assert B == {"probe": "72", "head": "71", "top": "78", "adapter": "79", "lora": "79", "full": "80"}
    assert A["top"] == "88" and A["full"] == "84"
    assert A["probe"] == A["head"] == "94"                # the body did not change (94.5 rounds to 94)
    for k in ("probe", "head", "adapter", "lora"):        # without the module, task A is exactly the pretrained model
        assert R[k]["acc_a_removed"] == res["a_before"]
    assert F["a_out"]["adapter"] == "94.5"
    assert R["top"]["acc_a"] < res["a_before"] and R["full"]["acc_a"] < R["top"]["acc_a"]
    assert R["head"]["acc_b"] < R["probe"]["acc_b"] + 0.01 and R["head"]["trainable"] > R["probe"]["trainable"]
    assert R["adapter"]["trainable"] < R["top"]["trainable"] / 2 and R["adapter"]["acc_b"] >= R["top"]["acc_b"]
    assert F["head_h"] == 16 and F["bottleneck"] == 4
    assert F["flops_pct"] == "19" and R["lora"]["flops"] == R["probe"]["flops"]
    hd = F["hand"]
    assert hd["q"].tolist() == [3, -1] and hd["g"].tolist() == [3, 0]
    assert hd["change"].tolist() == [1.5, 0, -3, 0] and hd["out"].tolist() == [3.5, -1, -2, 0]
    assert np.array_equal(ah.adapter(ah.H, ah.DOWN, np.zeros((4, 2)))["out"], ah.H)

    return {
        "h": F["h"], "n_a": F["n_a"], "n_b": F["n_b"], "k_b": F["k_b"], "a0": res["a_before"],
        "head_h": F["head_h"], "bottleneck": F["bottleneck"], "d_in": lad.D_IN, "draws": lad.DRAWS,
        "rows": [{k: (r(v, 4) if isinstance(v, float) else v) for k, v in x.items()} for x in res["rows"]],
        "flops_pct": float(F["flops_pct"]), "real_pct": float(F["real_pct"]),
        "hand": {"h": ah.H.tolist(), "down": ah.DOWN.tolist(), "up": ah.UP_TRAINED.tolist(),
                 "q": hd["q"].tolist(), "g": hd["g"].tolist(), "change": hd["change"].tolist(), "out": hd["out"].tolist()},
    }
