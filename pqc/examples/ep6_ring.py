"""The polynomial ring of ML-KEM, and where its sizes come from.

ML-KEM works with polynomials modulo x^256 + 1, coefficients modulo 3329.
The multiplication below uses 4 coefficients so that you can follow it.
The size formulas are those of FIPS 203, checked against its Table 3.
"""

Q = 3329
N = 256


def mul(a, b, q=Q):
    """a * b modulo x^n + 1 (schoolbook; real code uses the NTT)."""
    n = len(a)
    out = [0] * n
    for i, x in enumerate(a):
        for j, y in enumerate(b):
            k = i + j
            if k < n:
                out[k] += x * y
            else:
                out[k - n] -= x * y          # x^n = -1: wrap around, change sign
    return [v % q for v in out]


def centered(v, q=Q):
    return [c - q if c > q // 2 else c for c in v]


# name: (k, du, dv)   from FIPS 203, Table 2
SETS = {"ML-KEM-512": (2, 10, 4), "ML-KEM-768": (3, 10, 4), "ML-KEM-1024": (4, 11, 5)}
# name: (encapsulation key, decapsulation key, ciphertext)   FIPS 203, Table 3
TABLE3 = {"ML-KEM-512": (800, 1632, 768), "ML-KEM-768": (1184, 2400, 1088), "ML-KEM-1024": (1568, 3168, 1568)}


def sizes(k, du, dv):
    poly = N * 12 // 8                      # 3329 < 2^12, so 12 bits per coefficient
    ek = k * poly + 32                      # k polynomials + a 32-byte seed for the matrix
    dk = 2 * k * poly + 96                  # secret + ek + hash of ek + rejection value
    ct = 32 * (du * k + dv)                 # compressed coefficients
    return ek, dk, ct


A_TOY = [1, 0, 0, 2]      # 1 + 2x^3
B_TOY = [0, 1, 0, 0]      # x


def main():
    c = mul(A_TOY, B_TOY)
    print("(1 + 2x^3) * x  with x^4 = -1")
    print("   coefficients mod 3329 :", c)
    print("   as small signed values:", centered(c), " = -2 + x")
    print()
    print(f"one polynomial: {N} coefficients x 12 bits = {N * 12 // 8} bytes")
    print(f"{'set':12s} {'k':>2s} {'secret coefficients':>20s} {'ek':>6s} {'dk':>6s} {'ciphertext':>11s}")
    for name, (k, du, dv) in SETS.items():
        got = sizes(k, du, dv)
        assert got == TABLE3[name], (name, got)
        print(f"{name:12s} {k:2d} {k * N:20d} {got[0]:6d} {got[1]:6d} {got[2]:11d}")
    print("the formulas match FIPS 203 Table 3")


if __name__ == "__main__":
    main()
