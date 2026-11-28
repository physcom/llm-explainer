"""A REAL measurement on the CPU of the build machine (NumPy). The numbers change from machine to machine and from run to run.

It shows the three regimes of Horace He's "Making Deep Learning Go Brrrr":
- overhead : a tiny matrix product; the fixed cost of each call is larger than the math;
- memory   : an add and a matrix-vector product; they do few FLOPs for each byte they read;
- compute  : a large matrix product; each number that it reads takes part in many FLOPs.
Then operator fusion: three element-wise operations, one full pass each, against one pass over small
pieces that stay in the CPU cache (NumPy cannot fuse; the pieces copy the idea).
Intensity counts the bytes of the inputs and the output once (the minimum traffic), 4 bytes for each float32 number.
"""
import time

import numpy as np

rng = np.random.default_rng(13)


def best_time(fn, reps=5, inner=1):
    """Fastest of `reps` runs, divided by `inner` calls in each run."""
    fn()                                            # warm up (allocations, threads)
    best = float("inf")
    for _ in range(reps):
        t0 = time.perf_counter()
        for _ in range(inner):
            fn()
        best = min(best, (time.perf_counter() - t0) / inner)
    return best


def measure():
    rows = []

    # overhead: a matrix product of 8 x 8 numbers
    a8 = rng.standard_normal((8, 8), dtype=np.float32)
    t = best_time(lambda: a8 @ a8, reps=5, inner=20_000)
    rows.append({"name": "matmul 8 x 8", "regime": "overhead", "flops": 2 * 8 ** 3, "bytes": 3 * 8 * 8 * 4, "time": t})

    # memory: an element-wise add of two vectors of 16 million numbers
    n = 16_000_000
    x, y = rng.standard_normal(n, dtype=np.float32), rng.standard_normal(n, dtype=np.float32)
    out = np.empty_like(x)
    t = best_time(lambda: np.add(x, y, out=out), reps=5)
    rows.append({"name": "add, 16M numbers", "regime": "memory", "flops": n, "bytes": 3 * n * 4, "time": t})

    # memory: matrix-vector product (this is decode with one request)
    m = 4096
    W = rng.standard_normal((m, m), dtype=np.float32)
    v = rng.standard_normal(m, dtype=np.float32)
    t = best_time(lambda: W @ v, reps=7, inner=10)
    rows.append({"name": "matrix-vector 4096", "regime": "memory", "flops": 2 * m * m, "bytes": (m * m + 2 * m) * 4, "time": t})

    # compute: matrix products of growing size (this is prefill, or a large batch)
    for s in (256, 1024, 2048):
        A = rng.standard_normal((s, s), dtype=np.float32)
        B = rng.standard_normal((s, s), dtype=np.float32)
        t = best_time(lambda: A @ B, reps=5, inner=max(1, 2048 // s))
        rows.append({"name": f"matmul {s} x {s}", "regime": "compute", "flops": 2 * s ** 3, "bytes": 3 * s * s * 4, "time": t})

    for r in rows:
        r["intensity"] = r["flops"] / r["bytes"]
        r["gflops"] = r["flops"] / r["time"] / 1e9
        r["gbs"] = r["bytes"] / r["time"] / 1e9
    return rows


def fusion(n=16_000_000, piece=32_768):
    """y = max(2x + 1, 0). Unfused: three passes over all n numbers. Fused: one pass over pieces that fit the cache."""
    x = rng.standard_normal(n, dtype=np.float32)
    y = np.empty_like(x)

    def unfused():
        t = x * 2.0                  # pass 1: read x, write t
        t = t + 1.0                  # pass 2: read t, write t
        np.maximum(t, 0.0, out=y)    # pass 3: read t, write y

    tmp = np.empty(piece, dtype=np.float32)

    def fused():
        for i in range(0, n, piece):
            xs, ys = x[i:i + piece], y[i:i + piece]
            np.multiply(xs, 2.0, out=tmp[:len(xs)])
            np.add(tmp[:len(xs)], 1.0, out=tmp[:len(xs)])
            np.maximum(tmp[:len(xs)], 0.0, out=ys)

    unfused()
    ref = y.copy()
    fused()
    assert np.array_equal(ref, y), "the fused version must give the same numbers"
    t_u, t_f = best_time(unfused, reps=5), best_time(fused, reps=5)
    return {"n": n, "piece": piece, "unfused": t_u, "fused": t_f, "speedup": t_u / t_f,
            "bytes_unfused": 6 * n * 4, "bytes_fused": 2 * n * 4}


if __name__ == "__main__":
    print("MEASURED on the CPU of this build machine (NumPy, float32). Numbers vary by machine and by run.")
    print(f"{'operation':<20} {'regime':<9} {'intensity':>9} {'GFLOP/s':>9} {'GB/s':>7} {'time':>11}")
    rows = measure()
    for r in rows:
        print(f"{r['name']:<20} {r['regime']:<9} {r['intensity']:9.2f} {r['gflops']:9.1f} {r['gbs']:7.1f} "
              f"{r['time'] * 1e6:9.1f} us")
    mv = next(r for r in rows if r["name"].startswith("matrix-vector"))
    big = rows[-1]
    print(f"large matmul / matrix-vector: {big['gflops'] / mv['gflops']:.0f} times more FLOPs per second")
    print()
    f = fusion()
    print(f"FUSION: y = max(2x + 1, 0) on {f['n'] / 1e6:.0f}M numbers (the same output; an assert checks it)")
    print(f"  three full passes      : {f['unfused'] * 1e3:6.1f} ms  (about {f['bytes_unfused'] / 1e6:.0f} MB of memory traffic)")
    print(f"  one pass, pieces of {f['piece'] // 1024}K: {f['fused'] * 1e3:6.1f} ms  (about {f['bytes_fused'] / 1e6:.0f} MB)")
    print(f"  speedup                : {f['speedup']:.1f}x")
