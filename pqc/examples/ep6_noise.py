"""Linear equations with and without noise (toy numbers, not secure).

Gaussian elimination recovers the secret from exact equations. With one small
error on each right side, the same method returns an unrelated answer.
"""
import numpy as np

Q = 97          # a small prime modulus
N = 4           # number of secret values
B = 2           # each error is between -B and +B
SEED = 13


def solve_mod(A, b, q=Q):
    """Gaussian elimination modulo a prime q. Returns x with A x = b (mod q), or None."""
    n = len(b)
    M = [[int(v) % q for v in row] + [int(b[i]) % q] for i, row in enumerate(A)]
    for col in range(n):
        pivot = next((r for r in range(col, n) if M[r][col]), None)
        if pivot is None:
            return None
        M[col], M[pivot] = M[pivot], M[col]
        inv = pow(M[col][col], -1, q)
        M[col] = [v * inv % q for v in M[col]]
        for r in range(n):
            if r != col and M[r][col]:
                f = M[r][col]
                M[r] = [(a - f * p) % q for a, p in zip(M[r], M[col])]
    return [M[r][n] for r in range(n)]


def make(seed=SEED):
    rng = np.random.default_rng(seed)
    A = rng.integers(0, Q, (N, N))
    s = rng.integers(0, Q, N)
    e = rng.integers(-B, B + 1, N)
    clean = (A @ s) % Q
    noisy = (A @ s + e) % Q
    return A, s, e, clean, noisy


def count(runs=2000):
    """In how many random noisy systems does elimination still return the secret?"""
    hits = trials = 0
    for seed in range(runs):
        A, s, _, _, noisy = make(seed)
        got = solve_mod(A, noisy)
        if got is None:
            continue
        trials += 1
        hits += got == s.tolist()
    return hits, trials


def main():
    A, s, e, clean, noisy = make()
    print(f"modulus q = {Q}, {N} equations, {N} secret values")
    print("A =")
    for row in A:
        print("   ", " ".join(f"{v:3d}" for v in row))
    print("secret s      :", s.tolist())
    print()
    print("exact   b = A s     :", clean.tolist())
    print("elimination gives   :", solve_mod(A, clean))
    print()
    print("errors  e           :", e.tolist())
    print("noisy   b = A s + e :", noisy.tolist())
    got = solve_mod(A, noisy)
    print("elimination gives   :", got)
    print("correct values      :", sum(int(a == b) for a, b in zip(got, s)), "of", N)
    hits, trials = count()
    print(f"\n{trials} random noisy systems: elimination found the secret {hits} times")
    print("A real parameter set has hundreds of unknowns, not 4.")


if __name__ == "__main__":
    main()
