"""Episode 22 - one body, two heads, one summed loss.

A TOY: points (x, y) in a square. The class head says if a point is inside a circle of radius 1.2
(a probability, binary cross-entropy loss). The value head estimates the squared distance from the
centre, x^2 + y^2 (a number, squared-error loss). Both heads read the same 8 body features.
Total loss = class loss + value loss. In backpropagation, the gradient of each head reaches the
body features, and the two gradients add. A central-difference check confirms the sum.
"""
import numpy as np

H = 8
R2 = 1.2 ** 2
STEPS = 3000
LR = 0.1


def make_data(n=400, seed=22):
    rng = np.random.default_rng(seed)
    P = rng.uniform(-2.0, 2.0, size=(n, 2))
    r2 = (P ** 2).sum(axis=1)
    return P, (r2 < R2).astype(float), r2


def init(seed=5):
    rng = np.random.default_rng(seed)
    return {"W1": rng.normal(0, 0.8, (2, H)), "b1": np.zeros(H),
            "wc": rng.normal(0, 0.5, H), "bc": 0.0,          # class head
            "wv": rng.normal(0, 0.5, H), "bv": 0.0}          # value head


def sigmoid(z):
    return 1.0 / (1.0 + np.exp(-z))


def forward(p, X):
    h = np.tanh(X @ p["W1"] + p["b1"])                       # the body: 8 features
    prob = sigmoid(h @ p["wc"] + p["bc"])                    # class head
    val = h @ p["wv"] + p["bv"]                              # value head
    return h, prob, val


def losses(prob, val, yc, yv):
    eps = 1e-12
    lc = -(yc * np.log(prob + eps) + (1 - yc) * np.log(1 - prob + eps))
    lv = (val - yv) ** 2
    return lc, lv


def train(p, X, yc, yv):
    n = len(X)
    for _ in range(STEPS):
        h, prob, val = forward(p, X)
        gc = (prob - yc) / n                                 # d class loss / d class score (p - y, episode 18)
        gv = 2 * (val - yv) / n                              # d value loss / d value
        gh = np.outer(gc, p["wc"]) + np.outer(gv, p["wv"])   # the two head gradients meet in the body and add
        gz = gh * (1 - h ** 2)
        p["wc"] -= LR * h.T @ gc; p["bc"] -= LR * gc.sum()
        p["wv"] -= LR * h.T @ gv; p["bv"] -= LR * gv.sum()
        p["W1"] -= LR * X.T @ gz; p["b1"] -= LR * gz.sum(axis=0)
    return p


def one_point(p, x, yc, yv):
    """Every number for one point: the features, both heads, both losses, and the body gradient of each head."""
    h, prob, val = forward(p, x[None, :])
    h, prob, val = h[0], float(prob[0]), float(val[0])
    lc, lv = losses(prob, val, yc, yv)
    g_class = (prob - yc) * p["wc"]                          # d class loss / d features
    g_value = 2 * (val - yv) * p["wv"]                       # d value loss / d features
    # check the sum with tiny changes of each feature
    def total(hh):
        pr = sigmoid(hh @ p["wc"] + p["bc"]); vv = hh @ p["wv"] + p["bv"]
        a, b = losses(pr, vv, yc, yv)
        return float(a + b)
    eps = 1e-6
    num = np.array([(total(h + eps * e) - total(h - eps * e)) / (2 * eps) for e in np.eye(H)])
    return {"x": x, "h": h, "prob": prob, "yc": yc, "val": val, "yv": float(yv), "lc": float(lc), "lv": float(lv),
            "g_class": g_class, "g_value": g_value, "g_sum": g_class + g_value, "err": float(np.abs(num - g_class - g_value).max())}


def run():
    X, yc, yv = make_data()
    p = train(init(), X, yc, yv)
    h, prob, val = forward(p, X)
    acc = float(((prob > 0.5) == (yc > 0.5)).mean())
    mae = float(np.abs(val - yv).mean())
    Xt, yct, yvt = make_data(400, seed=99)                  # new points
    _, pt, vt = forward(p, Xt)
    pt_acc = float(((pt > 0.5) == (yct > 0.5)).mean())
    pt_mae = float(np.abs(vt - yvt).mean())
    x0 = np.array([0.6, -0.8])                               # one point, inside the circle
    hand = one_point(p, x0, 1.0, float((x0 ** 2).sum()))
    params = {"body": 2 * H + H, "heads": 2 * (H + 1)}
    return {"acc": acc, "mae": mae, "test_acc": pt_acc, "test_mae": pt_mae, "hand": hand, "params": params}


if __name__ == "__main__":
    np.set_printoptions(precision=2, suppress=True)
    out = run()
    h = out["hand"]
    print(f"one point {h['x']}: inside the circle (y = 1), squared distance {h['yv']:.2f}")
    print("body features h     :", h["h"])
    print(f"class head: p = {h['prob']:.3f}   loss = -ln p = {h['lc']:.3f}")
    print(f"value head: v = {h['val']:.3f}   loss = (v - {h['yv']:.2f})^2 = {h['lv']:.4f}")
    print(f"total loss = {h['lc']:.3f} + {h['lv']:.4f} = {h['lc'] + h['lv']:.3f}")
    print("gradient from the class head:", h["g_class"])
    print("gradient from the value head:", h["g_value"])
    print("sum (what the body gets)    :", h["g_sum"])
    print(f"check with tiny changes: largest difference {h['err']:.1e}")
    print(f"\nnew points: class accuracy {out['test_acc']:.1%}, value error {out['test_mae']:.2f} on average")
    print(f"parameters: body {out['params']['body']}, two heads {out['params']['heads']}")
    assert h["err"] < 1e-6 and out["test_acc"] > 0.9
