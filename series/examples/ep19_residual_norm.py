"""The residual connection and the norm, by hand and with NumPy.

Part 1: a stack of 32 TOY layers, each f(x) = ReLU(W x) with random W (seed 19, start values of spread 1/sqrt(d);
a ReLU drops about half of the signal, so a plain stack shrinks at each layer. Other start values change the
plain result, but not the main point).
Without shortcuts: x <- f(x). With shortcuts (the residual connection): x <- x + f(x) / sqrt(32) (a small start
size for each branch, as GPT-2 does). Backpropagation multiplies the local slopes (Jacobians) of the layers.
We send one gradient vector back from the last layer and measure its size at the first layer.

Part 2: LayerNorm and RMSNorm on one vector of 4 numbers, by hand (no learned scale, which starts at 1).
"""
import numpy as np

D, LAYERS = 64, 32


def grad_at_input(residual, seed=19):
    rng = np.random.default_rng(seed)
    Ws = [rng.normal(0, 1, (D, D)) / np.sqrt(D) for _ in range(LAYERS)]
    x = rng.normal(0, 1, D)
    jac = []
    for W in Ws:
        z = W @ x
        a = np.maximum(z, 0)
        J = (z > 0).astype(float)[:, None] * W         # slope of ReLU(W x) with respect to x
        if residual:
            J = np.eye(D) + J / np.sqrt(LAYERS)
            x = x + a / np.sqrt(LAYERS)
        else:
            x = a
        jac.append(J)
    g = np.random.default_rng(seed + 1).normal(0, 1, D)
    g /= np.linalg.norm(g)                              # gradient of size 1 at the last layer
    for J in reversed(jac):
        g = J.T @ g
    return float(np.linalg.norm(g))


def norms(x):
    x = np.asarray(x, float)
    mean = x.mean()
    std = np.sqrt(((x - mean) ** 2).mean())
    rms = np.sqrt((x ** 2).mean())
    ln = (x - mean) / std
    rn = x / rms
    assert abs(ln.mean()) < 1e-12 and abs(np.sqrt((ln ** 2).mean()) - 1) < 1e-12
    assert abs(np.sqrt((rn ** 2).mean()) - 1) < 1e-12
    return {"x": x.tolist(), "mean": float(mean), "std": float(std), "rms": float(rms),
            "layer": ln.tolist(), "rmsn": rn.tolist()}


X = [2, 4, 6, 8]

if __name__ == "__main__":
    plain, res = grad_at_input(False), grad_at_input(True)
    print(f"Part 1: {LAYERS} toy layers of size {D}; a gradient of size 1 goes back from the last layer.")
    print(f"  without shortcuts: size at the first layer = {plain:.2e}")
    print(f"  with shortcuts   : size at the first layer = {res:.2f}")
    assert plain < 1e-4 < 0.5 < res < 2
    n = norms(X)
    print(f"\nPart 2: x = {X}")
    print(f"  LayerNorm: mean = {n['mean']:.0f}, standard deviation = {n['std']:.3f}")
    print("            (x - mean) / std =", [round(v, 2) for v in n["layer"]])
    print(f"  RMSNorm  : root mean square = sqrt(({' + '.join(str(v * v) for v in X)}) / 4) = {n['rms']:.3f}")
    print("            x / rms         =", [round(v, 2) for v in n["rmsn"]])
