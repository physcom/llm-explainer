"""Episode 22 - cross attention by hand, next to self attention, and a shared key/value projection.

A TOY translation step: the encoder has read the source "the black cat" (3 tokens). The decoder has
written "le chat" (2 tokens) so far. Vectors have 4 numbers, and the toy weights are small whole numbers.
  self attention : Q, K and V all come from the decoder tokens -> a 2 x 2 weight matrix with a causal mask
  cross attention: Q comes from the decoder, K and V from the encoder -> a 2 x 3 weight matrix, no mask
Scores are divided by the square root of the key size (2 here) before the softmax, as in episode 19.
Shared KV: one matrix Wkv makes both the keys and the values, so it has half the numbers of Wk and Wv.
"""
import numpy as np

SOURCE = ["the", "black", "cat"]
TARGET = ["le", "chat"]

E = np.array([[1, 0, 0, 1],      # encoder outputs, one row for each source token
              [0, 1, 1, 0],
              [0, 0, 2, 1]], dtype=float)
Y = np.array([[2, 0, 0, 1],      # decoder states, one row for each target token so far
              [0, 0, 2, 0]], dtype=float)
D = 4
Wq = np.eye(D)                   # toy projections: whole numbers, so the scores are easy to check by hand
Wk = np.eye(D)
Wv = np.array([[1, 0, 0, 0],
               [0, 0, 1, 0],
               [0, 1, 0, 0],
               [0, 0, 0, 1]], dtype=float)


def softmax(z):
    z = z - z.max(axis=-1, keepdims=True)
    e = np.exp(z)
    return e / e.sum(axis=-1, keepdims=True)


def attend(Q, K, V, mask=None):
    S = Q @ K.T / np.sqrt(Q.shape[1])
    if mask is not None:
        S = np.where(mask, S, -np.inf)
    P = softmax(S)
    return {"Q": Q, "K": K, "V": V, "S": S, "P": P, "out": P @ V}


def self_attention():
    mask = np.tril(np.ones((len(TARGET), len(TARGET)), dtype=bool))
    return attend(Y @ Wq, Y @ Wk, Y @ Wv, mask)


def cross_attention():
    return attend(Y @ Wq, E @ Wk, E @ Wv)


def shared_kv(Wkv=Wk):
    """One projection for both the keys and the values: K = V = E Wkv."""
    KV = E @ Wkv
    return attend(Y @ Wq, KV, KV)


def counts(steps=len(TARGET) + 1):
    """Parameters of the key and value projections, and how many source rows each method projects."""
    return {"separate": Wk.size + Wv.size, "shared": Wk.size,
            "recompute_rows": steps * len(SOURCE), "once_rows": len(SOURCE), "steps": steps}


if __name__ == "__main__":
    np.set_printoptions(precision=2, suppress=True)
    sa, ca = self_attention(), cross_attention()
    print("self attention (decoder looks at itself), weights", sa["P"].shape)
    print(sa["P"])
    print("\ncross attention: Q from the decoder", ca["Q"].shape, " K and V from the encoder", ca["K"].shape)
    print("scores Q K^T / 2:")
    print(ca["S"])
    print("weights (rows: le, chat; columns: the, black, cat):")
    print(ca["P"])
    for i, t in enumerate(TARGET):
        print(f"  {t!r} looks most at {SOURCE[int(ca['P'][i].argmax())]!r}")
    print("output = weights x V:")
    print(ca["out"])
    c = counts()
    print(f"\nkey + value projections: {c['separate']} numbers;  one shared projection: {c['shared']} numbers")
    print(f"source rows projected for {c['steps']} decoder steps: {c['recompute_rows']} if done again at each step, "
          f"{c['once_rows']} if done once")
    sk = shared_kv()
    print("shared KV output (keys = values):")
    print(sk["out"])
    assert sa["P"].shape == (2, 2) and sa["P"][0, 1] == 0.0          # the mask
    assert ca["P"].shape == (2, 3) and np.allclose(ca["P"].sum(axis=1), 1)
    assert [SOURCE[int(j)] for j in ca["P"].argmax(axis=1)] == ["the", "cat"]
    assert c["shared"] * 2 == c["separate"]
