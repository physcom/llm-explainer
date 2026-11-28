"""Episode 21 - the Switch Transformer load-balance loss, by hand and in a toy training run.

loss = N * sum_i f_i * P_i      (Fedus et al. 2021, eq. 4; the paper multiplies it by a small alpha)
  f_i = fraction of tokens whose top-1 expert is i  (a count: no gradient flows through it)
  P_i = mean router probability for expert i        (differentiable)
Equal load gives f_i = P_i = 1/N, so the loss is 1.0. A router that sends everything to one expert gives about N.

The toy trains ONLY the balance loss (no task loss), so it shows what this loss alone pushes the router to do.
"""
import numpy as np

N, D, T = 4, 8, 256                           # experts, token width, tokens in the batch
STEPS, LR = 50, 0.5


def softmax(z):
    z = z - z.max(axis=1, keepdims=True)
    e = np.exp(z)
    return e / e.sum(axis=1, keepdims=True)


def balance(p):
    """f, P and the loss for router probabilities p (tokens x experts)."""
    f = np.bincount(p.argmax(1), minlength=p.shape[1]) / len(p)
    P = p.mean(0)
    return f, P, p.shape[1] * float(f @ P)


rng = np.random.default_rng(3)
X = rng.normal(0, 1, (T, D))
W0 = rng.normal(0, 0.1, (D, N))
B0 = np.array([4.0, 0.0, 0.0, 0.0])           # a collapsed router: a large bias toward expert 1


def train(steps=STEPS, lr=LR):
    w, b = W0.copy(), B0.copy()
    hist = []
    for s in range(steps + 1):
        p = softmax(X @ w + b)
        f, P, loss = balance(p)
        hist.append({"step": s, "loss": loss, "counts": np.bincount(p.argmax(1), minlength=N).tolist()})
        if s == steps:
            break
        # d loss / d logits, with f held constant (it is a count)
        g_p = np.tile(N * f / T, (T, 1))                       # d loss / d p[t, j] = N f_j / T
        g_z = p * (g_p - (g_p * p).sum(1, keepdims=True))      # through the softmax
        w -= lr * X.T @ g_z
        b -= lr * g_z.sum(0)
    return hist


if __name__ == "__main__":
    np.set_printoptions(precision=3, suppress=True)
    f = P = np.full(N, 1 / N)
    print("equal load        : f =", f, " P =", P, f" loss = {N * float(f @ P):.3f}")
    p0 = softmax(X @ W0 + B0)
    f, P, l = balance(p0)
    print("collapsed router  : f =", f, " P =", P, f" loss = {l:.3f}")
    print(f"   by hand: {N} x ({' + '.join(f'{a:.3f} x {b:.3f}' for a, b in zip(f, P))}) = {l:.3f}")
    h = train()
    print(f"\ntrain the router on the balance loss only ({STEPS} steps, learning rate {LR}):")
    for x in h:
        if x["step"] in (0, 5, 10, 25, 50):
            print(f"   step {x['step']:3d}: loss {x['loss']:.3f}  tokens per expert {x['counts']}")
