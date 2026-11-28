"""The fine-tuning ladder on a toy network: NumPy only.

A small body (8 inputs -> 32 -> 32, ReLU) learns task A (4 classes) from 4,000 examples.
Task B uses the same kind of input but has 3 new classes and only 60 labelled examples.
Task B depends partly on features that task A also needs, and partly on features that task A does not need.

Each rung of the ladder adapts the same pretrained body to task B, with more trainable weights at each step:
  1. linear probe      : the body is frozen; train one linear layer (32 -> 3) on its features
  2. new head          : the body is frozen; train a small network (32 -> 16 -> 3)
  3. unfreeze the top  : the first layer is frozen; train the top layer and a linear head
  4. adapter           : the body is frozen; add a bottleneck block between the two layers (32 -> 4 -> 32, ReLU,
                         added to its input; the up matrix starts at zero) and train it with a linear head
  5. LoRA              : the body is frozen; train a rank-4 update B @ A of the top layer and a linear head
  6. full fine-tuning  : train every weight and a linear head
Every rung trains with the same optimizer (Adam), the same number of steps and the same start for the head.
The results are means over 5 draws of the 60 task-B examples. Task A is measured with its own head on the body
after the change. For the adapter and LoRA, the frozen base is unchanged: remove the module and task A is exact.
This is a toy, not a benchmark: one small network, made-up tasks.
"""
import numpy as np

D_IN, H = 8, 32
N_A, N_B, N_TEST = 4000, 60, 4000
K_A, K_B = 4, 3
BOTTLENECK, RANK, ALPHA = 4, 4, 8
HEAD_HIDDEN = 16
PRE_STEPS, STEPS, LR = 600, 300, 0.01
DRAWS = 5


# ---------------------------------------------------------------- the two tasks
def make_world(seed=23):
    rng = np.random.default_rng(seed)
    M = rng.normal(size=(24, D_IN))                     # 24 hidden "true" features of the input
    GA = rng.normal(size=(K_A, 16))                     # task A uses features 0-15
    GB = rng.normal(size=(K_B, 16))                     # task B uses features 8-23: half are shared with task A
    return M, GA, GB


def sample(world, n, task, rng):
    M, GA, GB = world
    X = rng.normal(size=(n, D_IN))
    Z = np.maximum(X @ M.T, 0)
    y = np.argmax(Z[:, :16] @ GA.T, 1) if task == "A" else np.argmax(Z[:, 8:] @ GB.T, 1)
    return X, y


# ---------------------------------------------------------------- the network
def init_body(rng):
    return {"W1": rng.normal(0, np.sqrt(2 / D_IN), (H, D_IN)), "b1": np.zeros(H),
            "W2": rng.normal(0, np.sqrt(2 / H), (H, H)), "b2": np.zeros(H)}


def init_linear(rng, k):
    return {"Wh": rng.normal(0, np.sqrt(1 / H), (k, H)), "bh": np.zeros(k)}


def init_mlp_head(rng, k):
    return {"Wm1": rng.normal(0, np.sqrt(2 / H), (HEAD_HIDDEN, H)), "bm1": np.zeros(HEAD_HIDDEN),
            "Wm2": rng.normal(0, np.sqrt(1 / HEAD_HIDDEN), (k, HEAD_HIDDEN)), "bm2": np.zeros(k)}


def init_adapter(rng):
    return {"Dd": rng.normal(0, np.sqrt(2 / H), (BOTTLENECK, H)), "bd": np.zeros(BOTTLENECK),
            "Uu": np.zeros((H, BOTTLENECK)), "bu": np.zeros(H)}          # the up matrix starts at zero


def init_lora(rng):
    return {"La": rng.normal(0, np.sqrt(1 / H), (RANK, H)), "Lb": np.zeros((H, RANK))}  # B starts at zero (ep8)


def relu(v):
    return np.maximum(v, 0)


def forward(P, X):
    c = {"X": X}
    c["a1"] = X @ P["W1"].T + P["b1"]
    c["h1"] = relu(c["a1"])
    h1 = c["h1"]
    if "Dd" in P:                                        # the adapter sits between the two frozen layers
        c["q"] = h1 @ P["Dd"].T + P["bd"]
        c["g"] = relu(c["q"])
        h1 = h1 + c["g"] @ P["Uu"].T + P["bu"]
    c["h1a"] = h1
    W2 = P["W2"] + (ALPHA / RANK) * P["Lb"] @ P["La"] if "La" in P else P["W2"]
    c["W2e"] = W2
    c["a2"] = h1 @ W2.T + P["b2"]
    c["h2"] = relu(c["a2"])
    h = c["h2"]
    c["hf"] = h
    if "Wm1" in P:
        c["m"] = relu(h @ P["Wm1"].T + P["bm1"])
        c["logits"] = c["m"] @ P["Wm2"].T + P["bm2"]
    else:
        c["logits"] = h @ P["Wh"].T + P["bh"]
    return c


def softmax(z):
    z = z - z.max(1, keepdims=True)
    e = np.exp(z)
    return e / e.sum(1, keepdims=True)


def backward(P, c, y):
    """Gradients of the mean cross-entropy for every parameter in P."""
    n = len(y)
    G = {}
    d = softmax(c["logits"])
    d[np.arange(n), y] -= 1
    d /= n                                               # p - y, as in episode 18
    h = c["hf"]
    if "Wm1" in P:
        G["Wm2"], G["bm2"] = d.T @ c["m"], d.sum(0)
        dm = (d @ P["Wm2"]) * (c["m"] > 0)
        G["Wm1"], G["bm1"] = dm.T @ h, dm.sum(0)
        dh = dm @ P["Wm1"]
    else:
        G["Wh"], G["bh"] = d.T @ h, d.sum(0)
        dh = d @ P["Wh"]
    da2 = dh * (c["a2"] > 0)
    dW2e = da2.T @ c["h1a"]
    G["W2"], G["b2"] = dW2e, da2.sum(0)
    if "La" in P:
        s = ALPHA / RANK
        G["Lb"] = s * dW2e @ P["La"].T
        G["La"] = s * P["Lb"].T @ dW2e
    dh1 = da2 @ c["W2e"]
    if "Dd" in P:
        G["Uu"], G["bu"] = dh1.T @ c["g"], dh1.sum(0)
        dq = (dh1 @ P["Uu"]) * (c["q"] > 0)
        G["Dd"], G["bd"] = dq.T @ c["h1"], dq.sum(0)
        dh1 = dh1 + dq @ P["Dd"]
    da1 = dh1 * (c["a1"] > 0)
    G["W1"], G["b1"] = da1.T @ c["X"], da1.sum(0)
    return G


def train(P, trainable, X, y, steps, lr, rng=None, batch=None):
    m = {k: np.zeros_like(P[k]) for k in trainable}
    v = {k: np.zeros_like(P[k]) for k in trainable}
    for t in range(1, steps + 1):
        if batch:
            idx = rng.choice(len(y), batch, replace=False)
            Xb, yb = X[idx], y[idx]
        else:
            Xb, yb = X, y
        G = backward(P, forward(P, Xb), yb)
        for k in trainable:
            m[k] = 0.9 * m[k] + 0.1 * G[k]
            v[k] = 0.999 * v[k] + 0.001 * G[k] ** 2
            P[k] -= lr * (m[k] / (1 - 0.9 ** t)) / (np.sqrt(v[k] / (1 - 0.999 ** t)) + 1e-8)
    return P


def accuracy(P, X, y):
    return float(np.mean(np.argmax(forward(P, X)["logits"], 1) == y))


def task_a_accuracy(body_params, head_a, X, y):
    """Task A with its own linear head on a (maybe changed) body. Adapter and LoRA modules stay in."""
    P = {k: v for k, v in body_params.items() if k in ("W1", "b1", "W2", "b2", "La", "Lb", "Dd", "bd", "Uu", "bu")}
    P.update(head_a)
    return accuracy(P, X, y)


# ---------------------------------------------------------------- the ladder
RUNGS = [
    ("linear probe", "probe"),
    ("new head", "head"),
    ("unfreeze the top", "top"),
    ("adapter", "adapter"),
    ("LoRA", "lora"),
    ("full fine-tuning", "full"),
]


def rung_params(kind, body, rng_head):
    P = {k: v.copy() for k, v in body.items()}
    if kind == "head":
        P.update(init_mlp_head(rng_head, K_B))
        return P, ["Wm1", "bm1", "Wm2", "bm2"]
    P.update(init_linear(rng_head, K_B))
    head = ["Wh", "bh"]
    if kind == "probe":
        return P, head
    if kind == "top":
        return P, ["W2", "b2"] + head
    if kind == "adapter":
        P.update(init_adapter(rng_head))
        return P, ["Dd", "bd", "Uu", "bu"] + head
    if kind == "lora":
        P.update(init_lora(rng_head))
        return P, ["La", "Lb"] + head
    if kind == "full":
        return P, ["W1", "b1", "W2", "b2"] + head
    raise ValueError(kind)


def flops_per_example(kind):
    """Multiply-adds x 2 at inference, body + head (biases left out). A merged LoRA costs the same as the base."""
    body = 2 * (D_IN * H + H * H)
    head = 2 * HEAD_HIDDEN * H + 2 * K_B * HEAD_HIDDEN if kind == "head" else 2 * K_B * H
    extra = 2 * (2 * H * BOTTLENECK) if kind == "adapter" else 0
    return body + head + extra


def pretrain(world):
    rng = np.random.default_rng(1)
    XA, yA = sample(world, N_A, "A", rng)
    P = init_body(rng)
    P.update(init_linear(rng, K_A))
    train(P, list(P), XA, yA, PRE_STEPS, LR, rng=rng, batch=256)
    body = {k: P[k] for k in ("W1", "b1", "W2", "b2")}
    head_a = {"Wh": P["Wh"], "bh": P["bh"]}
    return body, head_a


def run():
    world = make_world()
    body, head_a = pretrain(world)
    rng_t = np.random.default_rng(7)
    XAt, yAt = sample(world, N_TEST, "A", rng_t)
    XBt, yBt = sample(world, N_TEST, "B", rng_t)
    a_before = task_a_accuracy(body, head_a, XAt, yAt)

    rows = []
    for name, kind in RUNGS:
        accB, accA, accA_removed = [], [], []
        n_train = None
        for draw in range(DRAWS):
            rng_d = np.random.default_rng(100 + draw)
            XB, yB = sample(world, N_B, "B", rng_d)
            P, trainable = rung_params(kind, body, np.random.default_rng(200 + draw))
            n_train = int(sum(P[k].size for k in trainable))
            train(P, trainable, XB, yB, STEPS, LR)
            accB.append(accuracy(P, XBt, yBt))
            accA.append(task_a_accuracy(P, head_a, XAt, yAt))
            base = {k: P[k] for k in ("W1", "b1", "W2", "b2")}   # the module removed: only the base weights
            accA_removed.append(task_a_accuracy(base, head_a, XAt, yAt))
        rows.append({"name": name, "kind": kind, "trainable": n_train,
                     "acc_b": float(np.mean(accB)), "acc_b_min": float(np.min(accB)), "acc_b_max": float(np.max(accB)),
                     "acc_a": float(np.mean(accA)), "acc_a_removed": float(np.mean(accA_removed)),
                     "flops": flops_per_example(kind)})
    return {"a_before": a_before, "rows": rows, "n_body": int(sum(v.size for v in body.values()))}


def grad_check(seed=3):
    """Largest relative error between backward() and central finite differences, over every kind of parameter."""
    rng = np.random.default_rng(seed)
    X, y = rng.normal(size=(6, D_IN)), rng.integers(0, K_B, 6)
    worst = 0.0
    for kind in ("head", "adapter", "lora", "full"):
        P, trainable = rung_params(kind, init_body(rng), rng)
        for k in ("Uu", "Lb"):                           # non-zero so that every gradient path is used
            if k in P:
                P[k] = rng.normal(0, 0.3, P[k].shape)
        G = backward(P, forward(P, X), y)
        for k in trainable:
            for idx in [tuple(rng.integers(0, s) for s in P[k].shape) for _ in range(4)]:
                old = P[k][idx]
                P[k][idx] = old + 1e-5
                lp = -np.mean(np.log(softmax(forward(P, X)["logits"])[np.arange(6), y]))
                P[k][idx] = old - 1e-5
                lm = -np.mean(np.log(softmax(forward(P, X)["logits"])[np.arange(6), y]))
                P[k][idx] = old
                num = (lp - lm) / 2e-5
                worst = max(worst, abs(num - G[k][idx]) / max(1e-6, abs(num) + abs(G[k][idx])))
    return worst


if __name__ == "__main__":
    import time
    t0 = time.time()
    gc = grad_check()
    assert gc < 1e-5, gc
    print(f"gradient check (backprop vs finite differences): largest relative error {gc:.1e}")
    res = run()
    print(f"body: {res['n_body']:,} weights, pretrained on task A ({N_A:,} examples)")
    print(f"task A accuracy before: {res['a_before']*100:.1f} %")
    print(f"task B: {N_B} labelled examples, {DRAWS} draws, {STEPS} Adam steps, test on {N_TEST:,} new points\n")
    print(f"{'rung':<18} {'trainable':>9} {'task B':>8} {'(min-max)':>14} {'task A':>8} {'A, module out':>14} {'FLOPs':>6}")
    for r in res["rows"]:
        print(f"{r['name']:<18} {r['trainable']:>9,} {r['acc_b']*100:>7.1f}% "
              f"({r['acc_b_min']*100:4.1f}-{r['acc_b_max']*100:4.1f}) {r['acc_a']*100:>7.1f}% "
              f"{r['acc_a_removed']*100:>13.1f}% {r['flops']:>6,}")
    print(f"\nwithout the module, task A is the pretrained model again: "
          f"{all(abs(r['acc_a_removed'] - res['a_before']) < 1e-12 for r in res['rows'] if r['kind'] in ('probe', 'head', 'adapter', 'lora'))}")
