"""Episode 22 - a two-tower model with the in-batch contrastive loss (InfoNCE), by hand.

Four queries and four documents. Each query and its document share no word, so a keyword search
gives a score of zero. The query tower and the document tower are each one matrix: a bag of words
times the matrix gives a vector of 3 numbers, scaled to a length of one. The score of a pair is the
cosine (the dot product of the two unit vectors). The loss of one row is the cross-entropy of a
softmax over that row (temperature 0.1): the correct document is on the diagonal, and the other
documents in the batch are the wrong answers. A toy: 4 pairs, trained on the same 4 pairs.
"""
import numpy as np

PAIRS = [
    ("cheap flight", "low cost airfare"),
    ("fix flat tire", "repair a punctured wheel"),
    ("reset password", "recover your account login"),
    ("book hotel", "reserve a room tonight"),
]
DIM = 3
TAU = 0.1
STEPS = 25
LR = 0.5


def vocab(texts):
    return sorted({w for t in texts for w in t.split()})


QV = vocab([q for q, _ in PAIRS])
DV = vocab([d for _, d in PAIRS])


def bow(text, vb):
    v = np.zeros(len(vb))
    for w in text.split():
        v[vb.index(w)] += 1.0
    return v


Bq = np.array([bow(q, QV) for q, _ in PAIRS])
Bd = np.array([bow(d, DV) for _, d in PAIRS])


def shared_words():
    return [len(set(q.split()) & set(d.split())) for q, d in PAIRS]


def unit(M):
    return M / np.linalg.norm(M, axis=1, keepdims=True)


def forward(Wq, Wd):
    Eq, Ed = unit(Bq @ Wq), unit(Bd @ Wd)
    S = Eq @ Ed.T                                   # cosine of every query with every document
    Lg = S / TAU
    Lg = Lg - Lg.max(axis=1, keepdims=True)         # the stable softmax of episode 18
    P = np.exp(Lg) / np.exp(Lg).sum(axis=1, keepdims=True)
    loss = float(-np.mean(np.log(np.diag(P))))
    return {"Eq": Eq, "Ed": Ed, "S": S, "P": P, "loss": loss}


def loss_of(Wq, Wd):
    return forward(Wq, Wd)["loss"]


def grad(Wq, Wd, eps=1e-5):
    """Central differences: slow, but short and easy to check. The matrices are tiny."""
    gs = []
    for W in (Wq, Wd):
        g = np.zeros_like(W)
        for idx in np.ndindex(W.shape):
            old = W[idx]
            W[idx] = old + eps; up = loss_of(Wq, Wd)
            W[idx] = old - eps; dn = loss_of(Wq, Wd)
            W[idx] = old
            g[idx] = (up - dn) / (2 * eps)
        gs.append(g)
    return gs


def run(seed=7):
    rng = np.random.default_rng(seed)
    Wq = rng.normal(0.0, 1.0, size=(len(QV), DIM))
    Wd = rng.normal(0.0, 1.0, size=(len(DV), DIM))
    before = forward(Wq, Wd)
    for _ in range(STEPS):
        gq, gd = grad(Wq, Wd)
        Wq -= LR * gq
        Wd -= LR * gd
    after = forward(Wq, Wd)
    return {"before": before, "after": after}


def row_by_hand(res, i=0):
    s = res["S"][i]
    lg = s / TAU
    e = np.exp(lg - lg.max())
    p = e / e.sum()
    return {"cos": s, "logits": lg, "p": p, "loss": float(-np.log(p[i]))}


if __name__ == "__main__":
    np.set_printoptions(precision=2, suppress=True)
    out = run()
    print("pairs (query -> document), words in common:", shared_words())
    for q, d in PAIRS:
        print(f"  {q:16s} -> {d}")
    for name in ("before", "after"):
        r = out[name]
        print(f"\n{name} training: cosine scores (rows = queries, columns = documents)")
        print(r["S"])
        h = row_by_hand(r)
        print("row 1 divided by the temperature 0.1:", h["logits"])
        print("row 1 softmax                       :", h["p"])
        print(f"row 1 loss = -ln({h['p'][0]:.3f}) = {h['loss']:.3f}")
        print(f"mean loss over the 4 rows: {r['loss']:.3f}")
        print("top document for each query:", [int(j) + 1 for j in r["S"].argmax(axis=1)])
    assert all(n == 0 for n in shared_words())
    assert out["after"]["loss"] < out["before"]["loss"]
    assert list(out["after"]["S"].argmax(axis=1)) == [0, 1, 2, 3]
