"""Episode 22 - Network shapes (Math by hand part, fifth episode)."""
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
def _runs() -> dict:
    return {"ae": _load("ep22_autoencoder").run(), "tt": _load("ep22_two_tower").run(),
            "hd": _load("ep22_heads").run(), "gan": _load("ep22_gan").run()}


@lru_cache(maxsize=None)
def _facts() -> dict:
    R = _runs()
    ae, tt, hd, gn = R["ae"], R["tt"], R["hd"], R["gan"]
    tw = _load("ep22_two_tower")
    ca = _load("ep22_cross_attention")
    rb, ra = tw.row_by_hand(tt["before"]), tw.row_by_hand(tt["after"])
    cr = ca.cross_attention()
    cnt = ca.counts()
    h = hd["hand"]
    last = gn["hist"][-1]
    return {
        "ae_point": ae["hand"]["loss"], "ae2": ae["loss2"], "ae1": ae["loss1"], "ae_ratio": ae["loss1"] / ae["loss2"],
        "tt_p0": float(rb["p"][0]), "tt_loss0": rb["loss"], "tt_p1": float(ra["p"][0]), "tt_loss1": ra["loss"],
        "tt_steps": tw.STEPS, "tau": tw.TAU,
        "ca_le": float(cr["P"][0].max()), "ca_chat": float(cr["P"][1].max()),
        "kv_sep": cnt["separate"], "kv_shared": cnt["shared"],
        "hd_lc": h["lc"], "hd_lv": h["lv"], "hd_total": h["lc"] + h["lv"], "hd_acc": hd["test_acc"] * 100,
        "g_dl0": gn["early"]["d_loss"], "g_gl0": gn["early"]["g_loss"],
        "g_dl1": last["d_loss"], "g_mean": last["mean"], "g_sd": last["sd"],
    }


F = _facts()

EPISODE = {
    "id": "ep22",
    "n": 22,
    "level": "Math by hand",
    "title": "Network shapes",
    "blurb": "Five common shapes, each calculated by hand: an autoencoder, two towers with a contrastive loss, "
             "cross attention, one body with many heads, and a GAN.",
}

CHAPTERS = [
    ("autoenc", "Encoder, decoder, autoencoder"),
    ("towers", "Two towers"),
    ("cross", "Cross attention"),
    ("heads", "One body, many heads"),
    ("gan", "A GAN"),
]

SEGMENTS = [
    ("autoenc", "a1", "Episode twenty one split one model across GPUs. Now we look at five common shapes of networks."),
    ("autoenc", "a2", "An encoder makes a vector smaller. A decoder makes it larger again."),
    ("autoenc", "a3", "An autoencoder joins them: 4 numbers go into a code of 2, and the decoder rebuilds the 4."),
    ("autoenc", "a4", f"The loss is the mean of the squared differences. For this point, it is {F['ae_point']:.4f}."),
    ("autoenc", "a5", f"Our data has only 2 hidden directions. A code of 2 gives a mean loss of {F['ae2']:.4f}. "
                      f"A code of 1 gives about {round(F['ae_ratio'], -2):.0f} times more."),
    ("autoenc", "a6", "The code keeps only what the data needs. An encoder alone gives a short vector, "
                      "and a decoder alone makes new data."),

    ("towers", "t1", "A two-tower model has one encoder for queries and one for documents. "
                     "Each gives a vector with a length of one."),
    ("towers", "t2", "The score of a pair is their dot product: the cosine. Here, no query shares a word with its document."),
    ("towers", "t3", "In a batch of pairs, each query must match its own document. The other documents are wrong answers."),
    ("towers", "t4", f"Each row of scores goes through softmax at a temperature of {F['tau']}. "
                     f"The loss is minus the log of the diagonal weight."),
    ("towers", "t5", f"Before training, row one gives its document a weight of {F['tt_p0']:.3f}, a loss of "
                     f"{F['tt_loss0']:.2f}. After {F['tt_steps']} steps, the weight is {F['tt_p1']:.3f}."),
    ("towers", "t6", "Documents go through their tower before any search, so a search runs only the query tower. "
                     "Episode twelve used LSA instead."),

    ("cross", "c1", "In self attention, the queries, keys and values come from one sequence, as in episode nineteen."),
    ("cross", "c2", "In cross attention, the queries come from one sequence, and the keys and values from another."),
    ("cross", "c3", "In translation, the decoder has written “le chat”. It looks at the encoder outputs for “the black cat”."),
    ("cross", "c4", "So the weights have 2 rows and 3 columns, and no mask. “le” looks most at “the”, “chat” at “cat”."),
    ("cross", "c5", "The source does not change, so the model calculates its keys and values once, and keeps them."),
    ("cross", "c6", f"Some models use one matrix for keys and values. It has half of the numbers: "
                    f"{F['kv_shared']}, not {F['kv_sep']}."),

    ("heads", "h1", "A network can also have one body and many heads. Each head calculates one output from the same features."),
    ("heads", "h2", "Our toy body gives 8 features. A class head tells if a point is inside a circle, "
                    "and a value head gives its squared distance."),
    ("heads", "h3", f"The total loss is the sum: {F['hd_lc']:.3f} for the class, plus {F['hd_lv']:.3f} for the value."),
    ("heads", "h4", "In backpropagation, both gradients come back to the same 8 features, and they add. "
                    "One body learns for both tasks."),
    ("heads", "h5", f"On new points, the class head is correct {F['hd_acc']:.1f} percent of the time. "
                    f"The output layer of an LLM is a head too."),

    ("gan", "g1", "A GAN has two networks that compete. A generator changes random noise into fake samples."),
    ("gan", "g2", "A discriminator, D, gives the probability that a sample is real. Our real samples are near 4."),
    ("gan", "g3", f"The discriminator loss adds minus log D on real samples and minus log of 1 minus D on fakes. "
                  f"Early on, it is {F['g_dl0']:.2f}."),
    ("gan", "g4", f"The generator loss is minus log D on its fakes: {F['g_gl0']:.2f}, because D catches the fakes easily."),
    ("gan", "g5", "They train in turns. The fake mean moves from 0 to 4, and the spread swings, then stays near 0.5."),
    ("gan", "g6", f"At the end, D gives one half to every sample. Its loss is 2 log 2, or {F['g_dl1']:.2f}: "
                  f"it cannot see a difference."),
    ("gan", "g7", "One episode is left: the fine-tuning ladder, with frozen layers, new heads and adapters."),
]

# TTS only: the subtitles keep the written form.
SPOKEN = [
    ("GANs", "gans"),
    ("GAN", "gan"),
    ("LSA", "L S A"),
    ("le", "luh"),
    ("chat", "shah"),
    ("2 log 2", "two times log two"),
    ("D", "dee"),
]

EXAMPLES = [
    {
        "title": "An autoencoder: 4 numbers, a code of 2, 4 numbers again",
        "file": "ep22_autoencoder.py",
        "ran": True,
        "about": "200 points with 4 numbers each, made from only 2 hidden directions plus a little noise. A linear "
                 "encoder and decoder train with plain gradient descent on the mean squared error. One point is "
                 "calculated step by step. A code of 2 rebuilds the data almost exactly; a code of 1 cannot.",
    },
    {
        "title": "Two towers and the in-batch contrastive loss",
        "file": "ep22_two_tower.py",
        "ran": True,
        "about": "Four queries and four documents with no word in common. Each tower is one matrix on a bag of words, "
                 "and its output has a length of one. The cosine matrix, row 1 divided by the temperature 0.1, "
                 "its softmax and its loss, before and after 25 steps of gradient descent (gradients by central "
                 "differences). A toy: it trains and tests on the same 4 pairs.",
    },
    {
        "title": "Cross attention next to self attention",
        "file": "ep22_cross_attention.py",
        "ran": True,
        "about": "A toy translation step with whole-number vectors: the decoder (“le chat”) attends to itself with a "
                 "causal mask (2 x 2 weights), then to the encoder outputs of “the black cat” (2 x 3 weights, no "
                 "mask). It also counts the numbers in separate and shared key/value projections.",
    },
    {
        "title": "One body, two heads, one summed loss",
        "file": "ep22_heads.py",
        "ran": True,
        "about": "A body of 8 tanh features feeds a class head (inside a circle or not) and a value head (squared "
                 "distance). The total loss is the sum. For one point, the file prints both losses, the gradient "
                 "that each head sends to the 8 features, their sum, and a check with tiny changes.",
    },
    {
        "title": "A 1-D GAN",
        "file": "ep22_gan.py",
        "ran": True,
        "about": "A toy GAN: the generator e^s z + b, the discriminator sigmoid(w1 u + w2 u^2 + c) with u = x / 4. "
                 "Five discriminator steps, then one generator step, with Adam. The file prints a small batch by "
                 "hand at the start and at the end, and the fake mean and spread every 1,000 steps.",
    },
]

SOURCES = [
    {"label": "Topic map: the byhand.ai library (MLP patterns, attention, fine-tuning)",
     "text": "Tom Yeh, AI by Hand library. Used only as a list of topics; no number, text or drawing comes from it.",
     "url": "https://www.byhand.ai/p/library"},
    {"label": "Autoencoders",
     "text": "Hinton and Salakhutdinov 2006, Reducing the Dimensionality of Data with Neural Networks. Science 313.",
     "url": "https://doi.org/10.1126/science.1127647"},
    {"label": "Two-tower retrieval (DSSM)",
     "text": "Huang, He, Gao, Deng, Acero, Heck 2013, Learning Deep Structured Semantic Models for Web Search "
             "using Clickthrough Data. CIKM.",
     "url": "https://doi.org/10.1145/2505515.2505665"},
    {"label": "The contrastive loss InfoNCE",
     "text": "van den Oord, Li, Vinyals 2018, Representation Learning with Contrastive Predictive Coding.",
     "url": "https://arxiv.org/abs/1807.03748"},
    {"label": "In-batch contrastive training of two encoders, with a temperature",
     "text": "Radford et al. 2021, Learning Transferable Visual Models From Natural Language Supervision (CLIP).",
     "url": "https://arxiv.org/abs/2103.00020"},
    {"label": "Cross attention in the encoder-decoder transformer",
     "text": "Vaswani et al. 2017, Attention Is All You Need, section 3.2.3.",
     "url": "https://arxiv.org/abs/1706.03762"},
    {"label": "One body, many heads: multitask learning",
     "text": "Caruana 1997, Multitask Learning. Machine Learning 28.",
     "url": "https://doi.org/10.1023/A:1007379606734"},
    {"label": "GANs",
     "text": "Goodfellow et al. 2014, Generative Adversarial Nets. NeurIPS. Algorithm 1 (k discriminator steps) and "
             "the non-saturating generator loss.",
     "url": "https://arxiv.org/abs/1406.2661"},
    {"label": "Numbers on screen",
     "text": "Every number comes from the five example files. All five models are small, seeded toys.",
     "url": None},
]


# Every number that the scenes show. Nothing on screen is typed by hand.
def nums() -> dict:
    R = _runs()
    ae, tt, hd, gn = R["ae"], R["tt"], R["hd"], R["gan"]
    tw, ca = _load("ep22_two_tower"), _load("ep22_cross_attention")
    sa, cr, cnt = ca.self_attention(), ca.cross_attention(), ca.counts()
    rb, ra = tw.row_by_hand(tt["before"]), tw.row_by_hand(tt["after"])
    h = hd["hand"]

    # the narration says these numbers: check them
    assert f"{F['ae_point']:.4f}" == "0.0004" and f"{F['ae2']:.4f}" == "0.0013"
    assert round(F["ae_ratio"], -2) == 900 and F["ae1"] > 1.0
    assert f"{F['tt_p0']:.3f}" == "0.007" and f"{F['tt_loss0']:.2f}" == "4.98" and f"{F['tt_p1']:.3f}" == "0.885"
    assert F["tt_steps"] == 25 and F["tau"] == 0.1
    assert all(n == 0 for n in tw.shared_words())
    assert list(tt["after"]["S"].argmax(axis=1)) == [0, 1, 2, 3]
    assert sa["P"].shape == (2, 2) and sa["P"][0, 1] == 0.0
    assert cr["P"].shape == (2, 3) and [ca.SOURCE[int(j)] for j in cr["P"].argmax(axis=1)] == ["the", "cat"]
    assert F["kv_shared"] == 16 and F["kv_sep"] == 32
    assert f"{F['hd_lc']:.3f}" == "0.375" and f"{F['hd_lv']:.3f}" == "0.022" and f"{F['hd_acc']:.1f}" == "97.8"
    assert np.allclose(h["g_sum"], h["g_class"] + h["g_value"]) and h["err"] < 1e-6
    assert f"{F['g_dl0']:.2f}" == "0.08" and f"{F['g_gl0']:.2f}" == "5.95"
    assert abs(gn["hist"][0]["mean"]) < 0.05 and abs(F["g_mean"] - 4.0) < 0.1 and abs(F["g_sd"] - 0.5) < 0.1
    assert f"{F['g_dl1']:.2f}" == "1.39" and abs(F["g_dl1"] - 2 * math.log(2)) < 0.02
    assert all(abs(x - 0.5) < 0.05 for x in gn["late"]["D_real"].tolist() + gn["late"]["D_fake"].tolist())

    def att(a):
        return {"Q": a["Q"].tolist(), "K": a["K"].tolist(), "V": a["V"].tolist(), "S": r(a["S"].tolist(), 2),
                "P": r(a["P"].tolist(), 2), "out": r(a["out"].tolist(), 2)}

    def batch(b):
        return {"real": r(b["real"], 2), "fake": r(b["fake"], 2), "Dr": r(b["D_real"], 3), "Df": r(b["D_fake"], 3),
                "dl": r(b["d_loss"], 3), "gl": r(b["g_loss"], 3)}

    return {
        "F": {k: r(v, 4) for k, v in F.items()},
        "ae": {"x": r(ae["hand"]["x"], 2), "z": r(ae["hand"]["z"], 2), "xr": r(ae["hand"]["xr"], 2),
               "d": r(ae["hand"]["d"], 3), "sq": r(ae["hand"]["sq"], 4), "loss": r(ae["hand"]["loss"], 4),
               "loss2": r(ae["loss2"], 4), "loss1": r(ae["loss1"], 3), "start": r(ae["start2"], 2)},
        "tt": {"pairs": [list(p) for p in tw.PAIRS], "tau": tw.TAU, "steps": tw.STEPS,
               "S0": r(tt["before"]["S"].tolist(), 2), "S1": r(tt["after"]["S"].tolist(), 2),
               "row0": {"cos": r(rb["cos"], 2), "lg": r(rb["logits"], 1), "p": r(rb["p"], 3), "loss": r(rb["loss"], 2)},
               "row1": {"cos": r(ra["cos"], 2), "lg": r(ra["logits"], 1), "p": r(ra["p"], 3), "loss": r(ra["loss"], 2)},
               "mean0": r(tt["before"]["loss"], 2), "mean1": r(tt["after"]["loss"], 3)},
        "ca": {"source": ca.SOURCE, "target": ca.TARGET, "self": att(sa), "cross": att(cr),
               "sep": cnt["separate"], "shared": cnt["shared"], "steps": cnt["steps"],
               "again": cnt["recompute_rows"], "once": cnt["once_rows"]},
        "hd": {"x": r(h["x"], 2), "h": r(h["h"], 2), "p": r(h["prob"], 3), "yc": h["yc"], "v": r(h["val"], 3),
               "yv": r(h["yv"], 2), "lc": r(h["lc"], 3), "lv": r(h["lv"], 3), "gc": r(h["g_class"], 2),
               "gv": r(h["g_value"], 2), "gs": r(h["g_sum"], 2), "err": float(f"{h['err']:.1e}"),
               "acc": r(hd["test_acc"] * 100, 1), "mae": r(hd["test_mae"], 2), "params": hd["params"]},
        "gan": {"early": batch(gn["early"]), "late": batch(gn["late"]),
                "hist": [{"step": x["step"], "mean": r(x["mean"], 3), "sd": r(x["sd"], 3)} for x in gn["hist"]],
                "real_mean": 4.0, "real_sd": 0.5, "dl1": r(F["g_dl1"], 3), "ln2x2": r(2 * math.log(2), 3)},
    }
