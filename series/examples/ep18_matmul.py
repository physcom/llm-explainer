"""Dot products and matrix products by hand, checked with NumPy.

Each cell of C = A @ B is the dot product of one row of A and one column of B.
A linear layer on a batch of tokens is one matrix product. The cost is about 2*m*n*k FLOPs.
"""
import numpy as np

# --- the dot product
a = np.array([2, 1, 3])
b = np.array([1, 4, -1])

# direction: the same way, a right angle, the opposite way
u = np.array([1, 2])
SAME, RIGHT, OPPOSITE = np.array([2, 4]), np.array([2, -1]), np.array([-1, -2])

# --- a small matrix product: (2 x 3) @ (3 x 2) -> (2 x 2)
A = np.array([[1, 2, 0],
              [3, -1, 2]])
B = np.array([[2, 1],
              [0, 3],
              [1, -2]])

# --- a linear layer: 4 tokens with 3 numbers each, weights W (3 x 2)
X = np.array([[1, 2, 0],
              [3, -1, 2],
              [0, 1, 1],
              [2, 0, -1]])
W = B


def dot(x, y):
    """Multiply number by number, then add the products."""
    assert len(x) == len(y), "a dot product needs two vectors of the same length"
    total = 0
    for xi, yi in zip(x, y):
        total += xi * yi
    return total


def matmul(P, Q):
    """Each cell (i, j) is row i of P times column j of Q."""
    m, k = P.shape
    k2, n = Q.shape
    assert k == k2, f"shape rule: inner sizes must be equal, got {k} and {k2}"
    out = np.zeros((m, n), dtype=P.dtype)
    for i in range(m):
        for j in range(n):
            out[i, j] = dot(P[i, :], Q[:, j])
    return out


def flops(m, k, n):
    """k multiplies and k adds for each of the m*n cells (the usual count: 2*m*n*k)."""
    return 2 * m * n * k


def cell_terms(P, Q, i, j):
    """The products for one cell, for a by-hand display."""
    return [int(P[i, t] * Q[t, j]) for t in range(P.shape[1])]


if __name__ == "__main__":
    print("dot product")
    print(f"  a = {a.tolist()}, b = {b.tolist()}")
    print(f"  products = {[int(x * y) for x, y in zip(a, b)]}, sum = {dot(a, b)}   (NumPy: {int(a @ b)})")
    for name, v in (("same way", SAME), ("right angle", RIGHT), ("opposite", OPPOSITE)):
        print(f"  u = {u.tolist()} . {str(v.tolist()):<9} = {dot(u, v):>3}   ({name})")

    print("\nmatrix product, cell by cell: (2 x 3) @ (3 x 2)")
    for i in range(2):
        for j in range(2):
            t = cell_terms(A, B, i, j)
            print(f"  C[{i},{j}] = row {i} . column {j} = {' + '.join(f'({x})' for x in t)} = {sum(t)}")
    C = matmul(A, B)
    print(f"  by hand: {C.tolist()}   NumPy: {(A @ B).tolist()}   equal: {np.array_equal(C, A @ B)}")

    print("\nshape rule")
    try:
        matmul(A, A)
    except AssertionError as e:
        print(f"  (2 x 3) @ (2 x 3): {e}")
    print(f"  (2 x 3) @ (3 x 2) -> {matmul(A, B).shape}")

    print("\na linear layer: 4 tokens (rows of X) times W (3 x 2)")
    Y = matmul(X, W)
    print(f"  X @ W = {Y.tolist()}   equal to NumPy: {np.array_equal(Y, X @ W)}")
    print(f"  one product for all 4 tokens; token 0 alone gives {matmul(X[:1], W).tolist()}")

    print("\ncost: 2 * m * n * k FLOPs")
    print(f"  (2 x 3) @ (3 x 2): {flops(2, 3, 2)} FLOPs")
    print(f"  512 tokens @ (4096 x 4096) weights: {flops(512, 4096, 4096):,} FLOPs")
