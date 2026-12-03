"""A toy of "Fiat-Shamir with aborts", the idea inside ML-DSA (FIPS 204). TOY: integers, not secure.

Real ML-DSA uses vectors of polynomials with 256 coefficients and a much larger challenge.
Here the vectors hold 4 integers and the challenge is one number from 1 to 60.
"""
import hashlib

import numpy as np

Q = 8380417                       # the ML-DSA modulus
N = 4
GAMMA1, GAMMA2 = 1000, 4096       # range of the mask y; half of the rounding step
CMAX, ETA = 60, 2
BETA = CMAX * ETA                 # the largest change that c*s can make

rng = np.random.default_rng(7)
A = rng.integers(0, Q, (N, N))                      # public matrix
s1 = np.array([2, -1, 1, -2])                       # secret, small
s2 = np.array([1, 0, -2, 1])                        # secret error, small
t = (A @ s1 + s2) % Q                               # public key: (A, t)


def split(r):
    """Cut each number mod Q into a coarse part and a small rest (FIPS 204, Decompose)."""
    r = r % Q
    low = r % (2 * GAMMA2)
    low = np.where(low > GAMMA2, low - 2 * GAMMA2, low)
    edge = (r - low) == Q - 1
    high = np.where(edge, 0, (r - low) // (2 * GAMMA2))
    return high, np.where(edge, low - 1, low)


def challenge(msg, w_high):
    h = hashlib.sha256(msg + w_high.astype("<i8").tobytes()).digest()
    return 1 + int.from_bytes(h, "big") % CMAX


def sign(msg, rng):
    log = []
    while True:
        y = rng.integers(-GAMMA1 + 1, GAMMA1 + 1, N)  # fresh random mask
        w = (A @ y) % Q
        c = challenge(msg, split(w)[0])
        z = y + c * s1                                # response
        if np.abs(z).max() >= GAMMA1 - BETA:
            log.append(("rejected: z too large", int(np.abs(z).max())))
        elif np.abs(split(w - c * s2)[1]).max() >= GAMMA2 - BETA:
            log.append(("rejected: low part too large", int(np.abs(split(w - c * s2)[1]).max())))
        else:
            log.append(("accepted", int(np.abs(z).max())))
            return z, c, log


def verify(msg, z, c):
    if np.abs(z).max() >= GAMMA1 - BETA:
        return False
    return challenge(msg, split(A @ z - c * t)[0]) == c     # A z - c t = w - c s2


def leak(check, count=20000):
    """Try to get s1 back from many signatures: average z*c, divide by the average of c*c."""
    r = np.random.default_rng(99)
    zc, cc = np.zeros(N), 0.0
    for i in range(count):
        msg = f"message {i}".encode()
        if check:
            z, c, _ = sign(msg, r)
        else:                                          # a broken signer: no rejection
            y = r.integers(-GAMMA1 + 1, GAMMA1 + 1, N)
            c = challenge(msg, split(A @ y)[0])
            z = y + c * s1
        zc += z * c
        cc += c * c
    return zc / cc


def run():
    msg = b"pay 10 coins to Bo"
    r = np.random.default_rng(1)
    for seed in range(200):                            # pick a demo run that shows a rejection first
        r = np.random.default_rng(seed)
        z, c, log = sign(msg, r)
        if len(log) == 3 and log[0][0] == "rejected: z too large":
            break
    attempts = [len(sign(f"m{i}".encode(), np.random.default_rng(i))[2]) for i in range(4000)]
    return {
        "q": Q, "gamma1": GAMMA1, "limit": GAMMA1 - BETA, "beta": BETA, "cmax": CMAX,
        "s1": s1.tolist(), "s2": s2.tolist(), "t": t.tolist(), "z": z.tolist(), "c": c,
        "log": [list(x) for x in log], "ok": bool(verify(msg, z, c)),
        "tampered": bool(verify(b"pay 99 coins to Bo", z, c)),
        "mean_attempts": float(np.mean(attempts)),
        "leak_open": leak(check=False).round(2).tolist(),
        "leak_safe": leak(check=True).round(2).tolist(),
    }


if __name__ == "__main__":
    d = run()
    print("TOY: 4 integers, not secure. q =", f"{d['q']:,}")
    print("secret s1 =", d["s1"], "  secret s2 =", d["s2"])
    print("public t = A s1 + s2 mod q =", d["t"])
    print(f"\nsign 'pay 10 coins to Bo'   (z must stay below {d['limit']})")
    for i, (what, size) in enumerate(d["log"], 1):
        print(f"  attempt {i}: {what:28s} largest = {size}")
    print("  signature: z =", d["z"], " c =", d["c"])
    print("verify:", d["ok"], "  changed message:", d["tampered"])
    print(f"mean attempts over 4000 signatures: {d['mean_attempts']:.2f}")
    print("\nleak test with 20,000 signatures: estimate of s1 = mean(z*c) / mean(c*c)")
    print("  broken signer (no rejection):", d["leak_open"], " -> rounds to", [int(round(v)) for v in d["leak_open"]])
    print("  signer with rejection:       ", d["leak_safe"], " -> rounds to", [int(round(v)) for v in d["leak_safe"]])
    print("  real s1:                     ", d["s1"])
