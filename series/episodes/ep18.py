"""Episode 18 - Matrices and softmax by hand (Math by hand part, opens part 4)."""
import importlib.util
import math
import sys
from functools import lru_cache

import numpy as np

from common import EXAMPLES as EXAMPLES_DIR


def r(v, n=3):
    if isinstance(v, (list, tuple, np.ndarray)):
        return [r(x, n) for x in v]
    v = float(v)
    if math.isnan(v):
        return "nan"
    if math.isinf(v):
        return "inf"
    return round(v, n)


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
    mm = _load("ep18_matmul")
    tg = _load("ep18_tiling").run()
    sm = _load("ep18_softmax").run()
    t32 = next(x for x in tg["tiled"] if x["tile"] == 32)
    return {
        "dot": int(mm.dot(mm.a, mm.b)),
        "same": int(mm.dot(mm.u, mm.SAME)), "right": int(mm.dot(mm.u, mm.RIGHT)), "opp": int(mm.dot(mm.u, mm.OPPOSITE)),
        "big_flops_b": mm.flops(512, 4096, 4096) / 1e9,
        "tn": tg["n"], "naive_m": tg["naive_reads"] / 1e6, "naive_int": tg["naive_intensity"],
        "t32_ratio": t32["ratio"], "t32_int": t32["intensity"],
        "p": [float(x) for x in sm["p"]], "exp": [float(x) for x in sm["exp"]], "sum": float(sm["sum"]),
        "lse": float(sm["lse"]), "loss": float(sm["loss"]), "grad": [float(x) for x in sm["grad"]],
        "err": sm["err"], "p1c": float(sm["p1"][sm["correct"]]), "loss1": float(sm["loss1"]),
    }


F = _facts()
P2 = [f"{x:.2f}" for x in F["p"]]
G2 = [f"{abs(x):.2f}" for x in F["grad"]]

EPISODE = {
    "id": "ep18",
    "n": 18,
    "level": "Math by hand",
    "title": "Matrices and softmax by hand",
    "blurb": "Part 4 starts: the math under the models, small enough to do on paper. The dot product, the matrix "
             "product and its cost, tiles, a softmax that does not overflow, and the gradient p minus y.",
}

CHAPTERS = [
    ("dot", "The dot product"),
    ("matmul", "The matrix product"),
    ("cost", "The cost and tiles"),
    ("softmax", "Softmax by hand"),
    ("gradient", "The gradient p − y"),
]

SEGMENTS = [
    ("dot", "d1", "This is part four: the math by hand. Each small operation of a model fits on paper."),
    ("dot", "d2", "The first operation is the dot product: multiply two vectors number by number, then add."),
    ("dot", "d3", f"Here, 2 times 1, plus 1 times 4, plus 3 times minus 1, gives {F['dot']}."),
    ("dot", "d4", "A neuron in episode four is a dot product of inputs and weights. So is an attention score in episode six."),
    ("dot", "d5", "The sign shows the direction. The same direction gives a positive result, and a right angle gives zero. "
                  "Opposite vectors give a negative result."),

    ("matmul", "m1", "A matrix product is many dot products. "
                     "Each cell of the result is one row of the first matrix times one column of the second."),
    ("matmul", "m2", "Here, a 2 by 3 matrix times a 3 by 2 matrix gives a 2 by 2 result."),
    ("matmul", "m3", "The shape rule: the inner sizes must be equal. The outer sizes give the shape of the result."),
    ("matmul", "m4", "A linear layer is one matrix product. With 4 tokens in the rows of X, X times W gives all 4 outputs at once."),
    ("matmul", "m5", "Our code with two loops gives the same numbers as NumPy."),

    ("cost", "c1", "An m by k matrix times a k by n matrix has m times n cells. "
                   "Each cell needs about 2 k FLOPs, so the product needs 2 m n k."),
    ("cost", "c3", f"For 512 tokens and a weight matrix of 4,096 by 4,096, that is {F['big_flops_b']:.1f} billion FLOPs."),
    ("cost", "c4", f"A simple loop also reads a full row and a full column from memory for each cell. "
                   f"For {F['tn']} by {F['tn']} matrices, that is {F['naive_m']:.1f} million numbers."),
    ("cost", "c5", f"A tiled product loads small blocks into fast memory and uses each block many times. "
                   f"Tiles of 32 cut the reads {F['t32_ratio']:.0f} times."),
    ("cost", "c6", f"The intensity goes from {F['naive_int']:.2f} to {F['t32_int']:.0f} FLOPs for each byte, "
                   f"so the point moves right on the roofline. That is why GPU kernels use tiles."),

    ("softmax", "s1", "Now softmax by hand: e to the power of each score, divided by the sum of these powers."),
    ("softmax", "s2", f"For the scores 2, 1 and 0.1, the powers are {F['exp'][0]:.2f}, {F['exp'][1]:.2f} and {F['exp'][2]:.2f}. "
                      f"The weights are {P2[0]}, {P2[1]} and {P2[2]}."),
    ("softmax", "s3", "Add the same number to every score, and the weights do not change. The common factor cancels in the fraction."),
    ("softmax", "s4", "This fixes a real problem. For the scores 1,000, 999 and 998.1, e to the 1,000 is too large for the computer. "
                      "The naive code gives “not a number”."),
    ("softmax", "s5", "Thus, the code subtracts the largest score first. The largest power is then 1, and the weights are correct again."),
    ("softmax", "s6", "With only two scores, x and zero, softmax gives 1 divided by 1 plus e to the minus x. "
                      "That is the sigmoid from episode three."),

    ("gradient", "g1", "Training needs the gradient of the loss: minus the log of the probability of the correct token."),
    ("gradient", "g2", f"In scores, the loss is the log of the sum of the powers, minus the correct score. "
                       f"Here, {F['lse']:.2f} minus 1 gives {F['loss']:.2f}."),
    ("gradient", "g3", "Its gradient for each score is the probability, minus one for the correct token. In short: p minus y."),
    ("gradient", "g4", f"Here, the correct token is the second one. The gradient is {G2[0]}, minus {G2[1]}, and {G2[2]}."),
    ("gradient", "g5", "As in episode four, we check it with tiny changes to each score. "
                       "The difference is less than one in ten billion."),
    ("gradient", "g6", f"One step of gradient descent raises the correct probability from {P2[1]} to {F['p1c']:.2f}. "
                       f"The loss falls from {F['loss']:.2f} to {F['loss1']:.2f}."),
    ("gradient", "g7", "Next, we use these operations inside one transformer block: "
                       "scaled attention, many heads, and the feed-forward network."),
]

# TTS only: the subtitles keep the written form.
SPOKEN = [
    ("2 k FLOPs", "2 kay flops"),
    ("FLOPs", "flops"),
    ("NumPy", "num pie"),
    ("GPU kernels", "G P U kernels"),
    ("log-sum-exp", "log sum exp"),
    ("2 m n k", "2 em en kay"),
    ("m by k", "em by kay"),
    ("k by n", "kay by en"),
    ("m times n", "em times en"),
    ("p minus y", "pee minus why"),
    ("X times W", "ex times double you"),
    ("rows of X", "rows of ex"),
    ("x and zero", "ex and zero"),
    ("minus x", "minus ex"),
    ("e to the", "ee to the"),
    ("4,096", "forty ninety six"),
    ("1,000", "one thousand"),
]

EXAMPLES = [
    {
        "title": "Dot products and matrix products, cell by cell",
        "file": "ep18_matmul.py",
        "ran": True,
        "about": "A dot product with a plain loop, three directions (same way, right angle, opposite), a 2 x 3 times "
                 "3 x 2 product calculated one cell at a time and compared with NumPy, the shape rule as an assert, "
                 "a linear layer on 4 tokens as one product, and the FLOP count 2 m n k.",
    },
    {
        "title": "Naive and tiled matrix products: reads from slow memory",
        "file": "ep18_tiling.py",
        "ran": True,
        "about": "A counting model, not a GPU measurement. The naive product reads one row and one column for each "
                 "cell. The tiled product loads two T x T tiles at a time into a small fast memory and uses them for "
                 "T x T x T multiply-adds. Both give the same matrix as NumPy; the tiled one reads T times fewer numbers.",
    },
    {
        "title": "Softmax, log-sum-exp and the gradient p − y",
        "file": "ep18_softmax.py",
        "ran": True,
        "about": "Softmax by the formula, the same weights after a shift, the naive softmax that overflows to "
                 "“not a number”, the stable softmax that subtracts the largest score, sigmoid as softmax of [x, 0], "
                 "the cross-entropy loss as log-sum-exp minus the correct score, its gradient p − y checked by "
                 "central finite differences, and one step of gradient descent.",
    },
]

SOURCES = [
    {"label": "Topic map: the byhand.ai library (matrix multiplication, activation, calculating AI by hand)",
     "text": "Tom Yeh, AI by Hand library. Used as a list of topics only; no number, text or drawing comes from it.",
     "url": "https://www.byhand.ai/p/library"},
    {"label": "Matrix products, shapes and FLOP counts",
     "text": "Golub and Van Loan 2013, Matrix Computations, 4th edition, chapter 1.",
     "url": None},
    {"label": "Tiled (blocked) matrix products and data reuse",
     "text": "Lam, Rothberg, Wolf 1991, The Cache Performance and Optimizations of Blocked Algorithms. ASPLOS IV.",
     "url": "https://doi.org/10.1145/106972.106981"},
    {"label": "Tiles on a GPU: shared memory and the CUDA matrix product example",
     "text": "NVIDIA CUDA C++ Programming Guide, section Shared Memory.",
     "url": "https://docs.nvidia.com/cuda/cuda-c-programming-guide/"},
    {"label": "Softmax, log-sum-exp and the stable form",
     "text": "Goodfellow, Bengio, Courville 2016, Deep Learning, section 4.1 (Overflow and Underflow) and 6.2.2.3.",
     "url": "https://www.deeplearningbook.org/contents/numerical.html"},
    {"label": "The gradient of softmax with cross-entropy is p − y",
     "text": "Bridle 1990, Probabilistic Interpretation of Feedforward Classification Network Outputs. "
             "Also Goodfellow et al. 2016, section 6.2.2.3.",
     "url": None},
    {"label": "Numbers on screen",
     "text": "Every number comes from the three examples on this page. The memory reads are a counting model "
             "(slow memory and a small fast memory), not a GPU measurement.",
     "url": None},
]


# Every number that the scenes show. Nothing on screen is typed by hand.
def nums() -> dict:
    mm = _load("ep18_matmul")
    tg = _load("ep18_tiling").run()
    sm = _load("ep18_softmax").run()

    # the narration says these numbers: check them
    assert F["dot"] == 3 and F["same"] == 10 and F["right"] == 0 and F["opp"] < 0
    C = mm.matmul(mm.A, mm.B)
    assert np.array_equal(C, mm.A @ mm.B) and C.shape == (2, 2)
    Y = mm.matmul(mm.X, mm.W)
    assert np.array_equal(Y, mm.X @ mm.W) and mm.X.shape[0] == 4
    assert f"{F['big_flops_b']:.1f}" == "17.2"
    assert F["tn"] == 256 and f"{F['naive_m']:.1f}" == "33.6"
    assert F["t32_ratio"] == 32 and F["naive_int"] == 0.25 and F["t32_int"] == 8
    assert P2 == ["0.66", "0.24", "0.10"]
    assert np.allclose(sm["shift_p"], sm["p"]) and np.allclose(sm["stable_big"], sm["p"])
    assert np.all(np.isnan(sm["naive_big"])) and np.all(np.isinf(sm["exp_big"]))
    assert abs(sm["sigmoid"] - sm["softmax2"]) < 1e-12
    assert abs(sm["loss"] - sm["neglogp"]) < 1e-12
    assert sm["correct"] == 1 and G2 == ["0.66", "0.76", "0.10"] and F["grad"][1] < 0
    assert F["err"] < 1e-10                                   # "less than one in ten billion"
    assert F["p1c"] > F["p"][1] and F["loss1"] < F["loss"]

    shifted = sm["scores"] - sm["scores"].max()
    e100 = np.exp(sm["scores"] + 100.0)                       # the real powers after the shift: e^100 times the old ones
    assert np.allclose(e100 / np.exp(100.0), sm["exp"]) and np.allclose(e100 / e100.sum(), sm["p"])
    return {
        "F": {k: (r(v, 4) if isinstance(v, (float, list)) else v) for k, v in F.items()},
        "a": mm.a.tolist(), "b": mm.b.tolist(), "prod": [int(x * y) for x, y in zip(mm.a, mm.b)],
        "u": mm.u.tolist(), "vecs": [{"v": v.tolist(), "d": int(mm.dot(mm.u, v)), "name": n}
                                     for n, v in (("same way", mm.SAME), ("right angle", mm.RIGHT), ("opposite", mm.OPPOSITE))],
        "A": mm.A.tolist(), "B": mm.B.tolist(), "C": C.tolist(),
        "terms": [[mm.cell_terms(mm.A, mm.B, i, j) for j in range(2)] for i in range(2)],
        "X": mm.X.tolist(), "W": mm.W.tolist(), "Y": Y.tolist(),
        "small_flops": mm.flops(2, 3, 2),
        "tiles": {"n": tg["n"], "naive_reads": tg["naive_reads"], "naive_int": tg["naive_intensity"],
                  "rows": [{k: (r(v, 3) if isinstance(v, float) else v) for k, v in x.items()} for x in tg["tiled"]]},
        "sm": {
            "scores": r(sm["scores"], 2), "exp": r(sm["exp"], 4), "sum": r(sm["sum"], 4), "p": r(sm["p"], 4),
            "exp100": [float(f"{x:.4e}") for x in np.exp(sm["scores"] + 100.0)],
            "sum100": float(f"{np.exp(sm['scores'] + 100.0).sum():.4e}"),
            "big": r(sm["big"], 1), "exp_big": r(sm["exp_big"]), "naive_big": r(sm["naive_big"]),
            "shifted": r(shifted, 2), "exp_shifted": r(np.exp(shifted), 4), "stable_big": r(sm["stable_big"], 4),
            "x_sig": sm["x_sig"], "sigmoid": r(sm["sigmoid"], 4), "softmax2": r(sm["softmax2"], 4),
            "lse": r(sm["lse"], 4), "loss": r(sm["loss"], 4), "correct": sm["correct"],
            "grad": r(sm["grad"], 4), "numeric": r(sm["numeric"], 4), "err": float(f"{sm['err']:.1e}"),
            "p1": r(sm["p1"], 4), "loss1": r(sm["loss1"], 4),
        },
    }
