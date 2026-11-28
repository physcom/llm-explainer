"""Episode 22 - an autoencoder by hand: 4 numbers -> a code of 2 -> 4 numbers again.

The data has 4 numbers per point, but every point is a mix of only 2 directions (plus a little noise).
A linear encoder (4 -> k) and a linear decoder (k -> 4) train with plain gradient descent on the mean
squared reconstruction error. With a code of 2 the error is tiny; with a code of 1 it is much larger.
A toy: real autoencoders add activations and many more layers.
"""
import numpy as np

U = np.array([1.0, 2.0, 0.0, -1.0])        # the two hidden directions of the data
V = np.array([0.0, 1.0, 2.0, 1.0])
N_POINTS = 200
NOISE = 0.05
STEPS = 4000
LR = 0.02
HAND = 3                                   # the point that the scene calculates by hand


def make_data(seed=0):
    rng = np.random.default_rng(seed)
    ab = rng.normal(0.0, 1.0, size=(N_POINTS, 2))
    X = ab[:, :1] * U + ab[:, 1:] * V + rng.normal(0.0, NOISE, size=(N_POINTS, 4))
    return X


def train(X, k, seed=1):
    """Linear autoencoder: code = x @ We, rebuilt = code @ Wd. Gradient descent on the mean squared error."""
    rng = np.random.default_rng(seed)
    We = rng.normal(0.0, 0.3, size=(4, k))
    Wd = rng.normal(0.0, 0.3, size=(k, 4))
    n = len(X)
    for _ in range(STEPS):
        Z = X @ We
        R = Z @ Wd
        E = R - X                                   # error, one number per cell
        g_R = 2.0 * E / (n * 4)                     # d(mean of squares) / d(rebuilt)
        g_Wd = Z.T @ g_R
        g_We = X.T @ (g_R @ Wd.T)
        We -= LR * g_We
        Wd -= LR * g_Wd
    return We, Wd


def mse(X, We, Wd):
    R = X @ We @ Wd
    return float(np.mean((R - X) ** 2))


def by_hand(x, We, Wd):
    """One point, every step: the code, the rebuilt point, the differences, their squares and the mean."""
    z = x @ We
    xr = z @ Wd
    d = xr - x
    return {"x": x, "z": z, "xr": xr, "d": d, "sq": d ** 2, "loss": float(np.mean(d ** 2))}


def run():
    X = make_data()
    We2, Wd2 = train(X, 2)
    We1, Wd1 = train(X, 1)
    x = X[HAND]
    return {"X": X, "We": We2, "Wd": Wd2, "hand": by_hand(x, We2, Wd2),
            "loss2": mse(X, We2, Wd2), "loss1": mse(X, We1, Wd1),
            "start2": mse(X, *_start(2)), "params": 4 * 2 + 2 * 4}


def _start(k, seed=1):
    rng = np.random.default_rng(seed)
    return rng.normal(0.0, 0.3, size=(4, k)), rng.normal(0.0, 0.3, size=(k, 4))


if __name__ == "__main__":
    np.set_printoptions(precision=3, suppress=True)
    out = run()
    h = out["hand"]
    print("one point x        :", h["x"])
    print("code z = x We      :", h["z"], "  (4 numbers -> 2)")
    print("rebuilt = z Wd     :", h["xr"], "  (2 numbers -> 4)")
    print("difference         :", h["d"])
    print("squared            :", h["sq"])
    print(f"loss for this point: {h['loss']:.4f}  (the mean of the 4 squares)")
    print()
    print(f"mean loss, all {N_POINTS} points, code of 2, before training: {out['start2']:.3f}")
    print(f"mean loss, all {N_POINTS} points, code of 2, after training : {out['loss2']:.4f}")
    print(f"mean loss, all {N_POINTS} points, code of 1, after training : {out['loss1']:.4f}")
    print(f"code of 1 / code of 2: {out['loss1'] / out['loss2']:.0f} times larger")
    assert out["loss2"] < 0.01 and out["loss1"] > 10 * out["loss2"]
