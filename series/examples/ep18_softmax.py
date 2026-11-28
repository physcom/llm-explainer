"""Softmax by hand: the formula, shift invariance, overflow, the stable form, sigmoid, log-sum-exp,
and the gradient of the cross-entropy loss (p - y), checked by finite differences."""
import numpy as np

SCORES = np.array([2.0, 1.0, 0.1])
BIG = SCORES + 998.0             # 1000, 999, 998.1: the same gaps, much larger numbers
CORRECT = 1                      # the correct token is the second one
X_SIG = 1.5


def softmax_naive(z):
    e = np.exp(z)
    return e / e.sum()


def softmax(z):
    e = np.exp(z - z.max())       # the largest power is e^0 = 1: no overflow
    return e / e.sum()


def logsumexp(z):
    m = z.max()
    return m + np.log(np.exp(z - m).sum())


def loss(z, y):
    """Cross-entropy: -log p[y] = logsumexp(z) - z[y]."""
    return logsumexp(z) - z[y]


def grad(z, y):
    g = softmax(z)
    g[y] -= 1.0                   # p - y, with y as a one-hot vector
    return g


def numeric_grad(z, y, h=1e-5):
    g = np.zeros_like(z)
    for i in range(len(z)):
        up, dn = z.copy(), z.copy()
        up[i] += h
        dn[i] -= h
        g[i] = (loss(up, y) - loss(dn, y)) / (2 * h)
    return g


def run():
    p = softmax(SCORES)
    e = np.exp(SCORES)
    with np.errstate(over="ignore", invalid="ignore"):
        naive_big = softmax_naive(BIG)
        e_big = np.exp(BIG)
    stable_big = softmax(BIG)
    sig = 1 / (1 + np.exp(-X_SIG))
    sm2 = softmax(np.array([X_SIG, 0.0]))[0]
    g = grad(SCORES, CORRECT)
    gn = numeric_grad(SCORES, CORRECT)
    err = float(np.abs(g - gn).max())
    z1 = SCORES - 1.0 * g             # one step of gradient descent, learning rate 1
    p1 = softmax(z1)
    return {
        "scores": SCORES, "exp": e, "sum": e.sum(), "p": p,
        "shift_p": softmax(SCORES + 100.0),
        "big": BIG, "exp_big": e_big, "naive_big": naive_big, "stable_big": stable_big,
        "x_sig": X_SIG, "sigmoid": sig, "softmax2": sm2,
        "lse": logsumexp(SCORES), "correct": CORRECT, "loss": loss(SCORES, CORRECT),
        "neglogp": -np.log(p[CORRECT]),
        "grad": g, "numeric": gn, "err": err,
        "z1": z1, "p1": p1, "loss1": loss(z1, CORRECT),
    }


if __name__ == "__main__":
    R = run()
    f = lambda v: "[" + ", ".join(f"{x:.3f}" for x in v) + "]"
    print(f"scores           {f(R['scores'])}")
    print(f"e^score          {f(R['exp'])}   sum {R['sum']:.3f}")
    print(f"softmax          {f(R['p'])}   sum {R['p'].sum():.3f}")
    print(f"scores + 100     {f(R['shift_p'])}   (the same weights)")
    print()
    print(f"scores           {f(R['big'])}")
    print(f"e^score          {R['exp_big'].tolist()}   (too large for float64)")
    print(f"naive softmax    {R['naive_big'].tolist()}")
    print(f"stable softmax   {f(R['stable_big'])}   (subtract the largest score first)")
    print()
    print(f"sigmoid({R['x_sig']})     {R['sigmoid']:.4f}")
    print(f"softmax([{R['x_sig']}, 0])  {R['softmax2']:.4f}   (the first weight)")
    print()
    print(f"log-sum-exp      {R['lse']:.3f}")
    print(f"loss = lse - z[{R['correct']}] {R['loss']:.3f}   -log p[{R['correct']}] = {R['neglogp']:.3f}")
    print(f"gradient p - y   {f(R['grad'])}")
    print(f"finite diff      {f(R['numeric'])}   largest difference {R['err']:.1e}")
    print(f"after one step   p = {f(R['p1'])}   loss {R['loss1']:.3f}")
