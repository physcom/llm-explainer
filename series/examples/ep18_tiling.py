"""Naive and tiled matrix products: count the numbers that come from slow memory.

Model: slow memory holds A, B and C. A small fast memory holds a few tiles.
Naive: each cell of C reads one row of A and one column of B from slow memory (2n numbers).
Tiled: each step loads one T x T tile of A and one of B, and uses them for T*T*T multiply-adds.
Both give the same C; the tiled one reads T times fewer numbers.
"""
import numpy as np

N = 256          # square matrices N x N
T = 32           # tile size
BYTES = 4        # float32


def naive(A, B):
    n = A.shape[0]
    C = np.zeros((n, n), dtype=A.dtype)
    reads = 0
    for i in range(n):
        for j in range(n):
            row, col = A[i, :], B[:, j]           # both come from slow memory
            reads += row.size + col.size
            C[i, j] = row @ col
    return C, reads


def tiled(A, B, t):
    n = A.shape[0]
    assert n % t == 0
    C = np.zeros((n, n), dtype=A.dtype)
    reads = 0
    for i in range(0, n, t):
        for j in range(0, n, t):
            acc = np.zeros((t, t), dtype=A.dtype)       # stays in fast memory
            for k in range(0, n, t):
                a = A[i:i + t, k:k + t]                  # load one tile of A
                b = B[k:k + t, j:j + t]                  # load one tile of B
                reads += a.size + b.size
                acc += a @ b                             # t*t*t multiply-adds on fast memory
            C[i:i + t, j:j + t] = acc
    return C, reads


def flops(n):
    return 2 * n ** 3


def run(n=N, sizes=(8, 16, 32, 64)):
    rng = np.random.default_rng(0)
    A = rng.standard_normal((n, n)).astype(np.float32)
    B = rng.standard_normal((n, n)).astype(np.float32)
    ref = A @ B
    Cn, rn = naive(A, B)
    assert np.allclose(Cn, ref, atol=1e-3)
    rows = []
    for t in sizes:
        Ct, rt = tiled(A, B, t)
        assert np.allclose(Ct, ref, atol=1e-3)
        rows.append({"tile": t, "reads": rt, "ratio": rn / rt, "intensity": flops(n) / (rt * BYTES),
                     "fast_kb": 3 * t * t * BYTES / 1024})
    return {"n": n, "flops": flops(n), "naive_reads": rn, "naive_intensity": flops(n) / (rn * BYTES), "tiled": rows}


if __name__ == "__main__":
    R = run()
    n = R["n"]
    print(f"C = A @ B with {n} x {n} float32 matrices: {R['flops']:,} FLOPs")
    print(f"naive : {R['naive_reads']:>12,} numbers from slow memory   intensity {R['naive_intensity']:.2f} FLOPs/byte")
    for r in R["tiled"]:
        print(f"tile {r['tile']:>2}: {r['reads']:>12,} numbers from slow memory   intensity {r['intensity']:5.2f} FLOPs/byte"
              f"   {r['ratio']:.0f}x fewer reads   fast memory {r['fast_kb']:.0f} KB")
    print("all results equal to NumPy A @ B")
