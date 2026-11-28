"""Episode 21 - data parallelism and tensor parallelism, checked with NumPy on two simulated GPUs.

Data parallel: each GPU has the whole model and half of the batch; an all-reduce averages the gradients.
Tensor parallel (Megatron-LM, Shoeybi et al. 2019):
  column split  Y = X [W_a | W_b] = [X W_a | X W_b]        -> join the columns (all-gather)
  row split     Y = [X_a | X_b] [W_a ; W_b] = X_a W_a + X_b W_b   -> add the partial results (all-reduce)
  MLP: first matrix by columns, ReLU on each GPU, second matrix by rows -> one all-reduce in the forward pass.
"""
import numpy as np

rng = np.random.default_rng(21)
GPUS = 2


def data_parallel(n=64, d=6):
    """Mean-squared-error gradient of a linear model: full batch vs the average of two half batches."""
    X, y, w = rng.normal(size=(n, d)), rng.normal(size=n), rng.normal(size=d)
    grad = lambda Xb, yb: 2 * Xb.T @ (Xb @ w - yb) / len(yb)
    full = grad(X, y)
    parts = [grad(Xb, yb) for Xb, yb in zip(np.array_split(X, GPUS), np.array_split(y, GPUS))]
    reduced = sum(parts) / GPUS                                   # all-reduce (mean)
    return {"full": full, "parts": parts, "reduced": reduced, "diff": float(np.abs(full - reduced).max())}


def column_split(X, W):
    Wa, Wb = np.array_split(W, GPUS, axis=1)
    return np.concatenate([X @ Wa, X @ Wb], axis=1)              # all-gather


def row_split(X, W):
    Xa, Xb = np.array_split(X, GPUS, axis=1)
    Wa, Wb = np.array_split(W, GPUS, axis=0)
    return Xa @ Wa + Xb @ Wb                                      # all-reduce (sum)


def megatron_mlp(X, W1, W2):
    W1s, W2s = np.array_split(W1, GPUS, axis=1), np.array_split(W2, GPUS, axis=0)
    partial = [np.maximum(X @ a, 0) @ b for a, b in zip(W1s, W2s)]  # no talk between GPUs until here
    return sum(partial)                                            # the one all-reduce


def tensor_parallel(tokens=4, d=8, hidden=16):
    X = rng.normal(size=(tokens, d))
    W = rng.normal(size=(d, d))
    W1, W2 = rng.normal(size=(d, hidden)), rng.normal(size=(hidden, d))
    full = X @ W
    mlp_full = np.maximum(X @ W1, 0) @ W2
    return {
        "col": float(np.abs(column_split(X, W) - full).max()),
        "row": float(np.abs(row_split(X, W) - full).max()),
        "mlp": float(np.abs(megatron_mlp(X, W1, W2) - mlp_full).max()),
        "shape": [tokens, d, hidden],
    }


if __name__ == "__main__":
    np.set_printoptions(precision=4, suppress=True)
    dp = data_parallel()
    print("data parallel: 64 examples, 2 GPUs with 32 each")
    print("   gradient, full batch   :", dp["full"])
    print("   gradient, GPU 1        :", dp["parts"][0])
    print("   gradient, GPU 2        :", dp["parts"][1])
    print("   all-reduce (mean)      :", dp["reduced"])
    print(f"   largest difference     : {dp['diff']:.1e}")
    tp = tensor_parallel()
    print("\ntensor parallel on 2 GPUs (X: 4 x 8, W: 8 x 8, MLP 8 -> 16 -> 8)")
    print(f"   column split vs X @ W        : largest difference {tp['col']:.1e}")
    print(f"   row split vs X @ W           : largest difference {tp['row']:.1e}")
    print(f"   Megatron MLP vs one GPU      : largest difference {tp['mlp']:.1e}  (one all-reduce)")
