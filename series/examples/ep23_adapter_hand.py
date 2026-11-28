"""One bottleneck adapter, by hand (Houlsby et al. 2019).

An adapter sits after a frozen layer. It makes the vector smaller (down matrix), applies ReLU, makes it large again
(up matrix), and adds the result to its input:  out = h + up @ relu(down @ h).
The up matrix starts at zero, so at the start the adapter adds zero and the model is exactly the pretrained model.
Biases are left out here to keep the numbers small. The trained up matrix is made up for the example.
"""
import numpy as np

H = np.array([2.0, -1.0, 1.0, 0.0])                 # the output of the frozen layer for one example
DOWN = np.array([[1.0, 0.0, 1.0, 0.0],              # 4 -> 2: the bottleneck
                 [0.0, 1.0, 0.0, -1.0]])
UP_TRAINED = np.array([[0.5, 0.0],                  # 2 -> 4: after some training (made-up values)
                       [0.0, 0.0],
                       [-1.0, 0.0],
                       [0.0, 1.0]])


def adapter(h, down, up):
    q = down @ h
    g = np.maximum(q, 0)
    change = up @ g
    return {"q": q, "g": g, "change": change, "out": h + change}


def share(d, r):
    """Weights of one adapter (down + up) and their share of one d x d weight matrix."""
    return 2 * d * r, d * d, 2 * d * r / (d * d)


if __name__ == "__main__":
    z = adapter(H, DOWN, np.zeros((4, 2)))
    t = adapter(H, DOWN, UP_TRAINED)
    print("h            =", H)
    print("down @ h     =", z["q"])
    print("ReLU         =", z["g"])
    print()
    print("at the start: up = 0")
    print("  change     =", z["change"])
    print("  output     =", z["out"], "  (the same as h)")
    assert np.array_equal(z["out"], H)
    print("after training:")
    print("  change     =", t["change"])
    print("  output     =", t["out"])
    print()
    a, f, s = share(4096, 64)
    print(f"a real size: d = 4,096, bottleneck 64: {a:,} weights = {s*100:.1f} % of one {f:,}-weight matrix")
