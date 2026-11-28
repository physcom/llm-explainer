"""Episode 21 - a mixture-of-experts layer by hand: a top-2 token-choice router, then expert choice with capacity.

Small numbers on purpose, so that every step can be done on paper. NumPy only.
Router as in Shazeer et al. 2017 / Mixtral (softmax over the experts, keep the top k, renormalize the k gates).
Expert choice as in Zhou et al. 2022 (each expert takes its top-c tokens; c = tokens x k / experts).
"""
import numpy as np

E, K = 4, 2                                   # experts, experts per token

# one token vector (d = 4) and the router matrix (d x E): small, hand-written numbers
X_TOKEN = np.array([1.0, -0.5, 0.5, 2.0])
W_ROUTER = np.array([
    [0.6, -0.2, 0.3, 0.1],
    [-0.4, 0.5, 0.2, -0.3],
    [0.2, 0.1, -0.5, 0.4],
    [0.5, 0.0, 0.4, -0.2],
])
# each expert is a small linear map (d x d) here, so its output is easy to check
RNG = np.random.default_rng(21)
EXPERTS = [np.round(RNG.normal(0, 0.5, (4, 4)), 1) for _ in range(E)]


def softmax(z, axis=-1):
    z = z - z.max(axis=axis, keepdims=True)
    e = np.exp(z)
    return e / e.sum(axis=axis, keepdims=True)


def route_one(x=X_TOKEN, w=W_ROUTER, k=K):
    """Router steps for one token: logits, probabilities, top-k, gates, output."""
    logits = x @ w
    probs = softmax(logits)
    top = [int(i) for i in np.argsort(-probs)[:k]]
    gates = probs[top] / probs[top].sum()
    outs = {i: x @ EXPERTS[i] for i in top}
    y = sum(g * outs[i] for g, i in zip(gates, top))
    # the same gates come from a softmax over the top-k logits only (the Mixtral form)
    assert np.allclose(gates, softmax(logits[top]))
    return {"logits": logits, "probs": probs, "top": top, "gates": gates, "y": y, "outs": outs}


# eight tokens for the capacity test: router scores (tokens x experts), from a fixed seed.
# The router is a little biased toward expert 1 (index 0), as a router often is early in training.
T = 8
CAPACITY = T * K // E                         # 8 tokens x 2 / 4 experts = 4 slots for each expert
_r = np.random.default_rng(7)
LOGITS8 = np.round(_r.normal(0, 1.0, (T, E)) + np.array([1.2, 0.0, 0.0, 0.0]), 1)
SCORES8 = softmax(LOGITS8)


def token_choice(scores=SCORES8, k=K, cap=CAPACITY):
    """Each token picks its top-k experts. Slots fill in token order; a full expert drops the assignment."""
    want = [[int(e) for e in np.argsort(-scores[t])[:k]] for t in range(len(scores))]
    load = [0] * scores.shape[1]
    kept, dropped = [], []
    for t, es in enumerate(want):
        for e in es:
            if load[e] < cap:
                load[e] += 1
                kept.append((t, e))
            else:
                dropped.append((t, e))
    asked = [sum(e in es for es in want) for e in range(scores.shape[1])]
    return {"want": want, "asked": asked, "load": load, "kept": kept, "dropped": dropped}


def expert_choice(scores=SCORES8, cap=CAPACITY):
    """Each expert picks its top-c tokens by score. Every expert is exactly full."""
    picks = [[int(t) for t in np.argsort(-scores[:, e])[:cap]] for e in range(scores.shape[1])]
    per_token = [sum(t in p for p in picks) for t in range(len(scores))]
    return {"picks": picks, "per_token": per_token}


if __name__ == "__main__":
    np.set_printoptions(precision=3, suppress=True)
    r = route_one()
    print("1) top-2 router for one token")
    print("   token x          :", X_TOKEN)
    print("   logits = x @ W   :", r["logits"])
    print("   softmax          :", r["probs"], " sum =", round(float(r["probs"].sum()), 6))
    print("   top-2 experts    :", [i + 1 for i in r["top"]], " probs", r["probs"][r["top"]])
    print("   gates (renormal.):", r["gates"], " sum =", round(float(r["gates"].sum()), 6))
    for g, i in zip(r["gates"], r["top"]):
        print(f"   expert {i + 1} output :", r["outs"][i], f" x gate {g:.3f}")
    print("   layer output y   :", r["y"])
    print("   experts that did no work:", [i + 1 for i in range(E) if i not in r["top"]])

    print(f"\n2) eight tokens, four experts, top-2, capacity = 8 x 2 / 4 = {CAPACITY}")
    print("   router probabilities (rows: tokens, columns: experts 1-4)")
    for t in range(T):
        print(f"   token {t + 1}:", SCORES8[t])
    tc = token_choice()
    print("\n   token choice: each token picks 2 experts")
    print("   assignments asked for, per expert:", tc["asked"])
    print("   kept (capacity 4), per expert    :", tc["load"])
    print("   dropped (token, expert)           :", [(t + 1, e + 1) for t, e in tc["dropped"]])
    ec = expert_choice()
    print("\n   expert choice: each expert picks its 4 best tokens")
    for e, p in enumerate(ec["picks"]):
        print(f"   expert {e + 1} takes tokens", sorted(t + 1 for t in p))
    print("   experts per token:", ec["per_token"])
    print("   tokens with no expert:", [t + 1 for t, n in enumerate(ec["per_token"]) if n == 0])
