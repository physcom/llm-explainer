"""Toy public-key encryption of ONE bit from learning with errors (Regev style).

Toy numbers, NOT SECURE: 3 secret values and 6 equations. It shows why
decryption works, and why too much noise breaks it. This is not ML-KEM.
"""
import numpy as np

Q, N, M = 97, 3, 6
HALF = Q // 2
SEED = 5
BOUNDS = (2, 4, 8, 16, 32)


def keygen(rng, bound):
    s = rng.integers(0, Q, N)
    A = rng.integers(0, Q, (M, N))
    e = rng.integers(-bound, bound + 1, M)
    b = (A @ s + e) % Q
    return s, e, A, b


def encrypt(A, b, r, bit):
    u = (r @ A) % Q                       # the sum of the chosen rows of A
    v = (r @ b + bit * HALF) % Q          # the same rows of b, plus q/2 for a one
    return u, int(v)


def decrypt(s, u, v):
    d = int((v - u @ s) % Q)              # = (sum of chosen errors) + bit * q/2
    near_zero = min(d, Q - d)
    near_half = abs(d - HALF)
    return d, int(near_half < near_zero)


def demo():
    rng = np.random.default_rng(SEED)
    s, e, A, b = keygen(rng, bound=2)
    r = np.array([1, 0, 1, 1, 0, 1])      # which rows to add (random in real use)
    bit = 1
    u, v = encrypt(A, b, r, bit)
    d, out = decrypt(s, u, v)
    return {"s": s, "e": e, "A": A, "b": b, "r": r, "bit": bit, "u": u, "v": v,
            "noise": int(r @ e), "us": int((u @ s) % Q), "d": d, "out": out}


def failure_rate(bound, trials=20000, seed=1):
    rng = np.random.default_rng(seed)
    wrong = 0
    for _ in range(trials):
        s, _, A, b = keygen(rng, bound)
        r = rng.integers(0, 2, M)
        bit = int(rng.integers(0, 2))
        wrong += decrypt(s, *encrypt(A, b, r, bit))[1] != bit
    return wrong / trials


def main():
    x = demo()
    print("TOY, NOT SECURE   q =", Q)
    print("private key s :", x["s"].tolist())
    print("errors e      :", x["e"].tolist(), "(thrown away)")
    print("public key    : A and b = A s + e")
    for row, bb in zip(x["A"], x["b"]):
        print("    ", " ".join(f"{v:3d}" for v in row), "|", f"{bb:3d}")
    print("\nencrypt bit", x["bit"], "with rows", x["r"].tolist())
    print("ciphertext u =", x["u"].tolist(), " v =", x["v"])
    print("\ndecrypt: d = v - u.s mod q =", x["d"])
    print(f"d = chosen errors ({x['noise']}) + bit * {HALF}")
    print("decrypted bit :", x["out"])
    print(f"\nerror range -> wrong bits (20,000 trials each; the safe limit is about q/4 = {Q / 4:.1f})")
    for bound in BOUNDS:
        print(f"   +/-{bound:2d}  ->  {failure_rate(bound) * 100:5.1f} %")


if __name__ == "__main__":
    main()
