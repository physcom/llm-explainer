"""Textbook RSA with tiny primes, then broken by factoring. TOY NUMBERS, NOT SECURE (and no padding)."""
from math import gcd, isqrt

P, Q, E = 61, 53, 17
MESSAGE = 65


def keys(p=P, q=Q, e=E):
    n = p * q
    phi = (p - 1) * (q - 1)
    assert gcd(e, phi) == 1
    d = pow(e, -1, phi)           # e * d = 1 (mod phi)
    return n, phi, d


def factor(n):
    """Trial division by odd numbers. Returns (p, q, number of divisions)."""
    steps = 0
    for f in range(3, isqrt(n) + 1, 2):
        steps += 1
        if n % f == 0:
            return f, n // f, steps
    raise ValueError("no factor")


def next_prime(x):
    while any(x % f == 0 for f in range(2, isqrt(x) + 1)):
        x += 1
    return x


def growth():
    """Factor n = p*q for larger and larger primes."""
    rows = []
    for bits in (12, 16, 20, 24):
        p = next_prime(int(0.71 * 2 ** bits))
        q = next_prime(int(0.93 * 2 ** bits))
        found_p, found_q, steps = factor(p * q)
        assert (found_p, found_q) == (p, q)
        rows.append({"n_bits": (p * q).bit_length(), "steps": steps})
    return rows


def main():
    n, phi, d = keys()
    c = pow(MESSAGE, E, n)
    back = pow(c, d, n)
    print(f"primes p={P} q={Q}   n = p*q = {n}   phi = {phi}")
    print(f"public key  (n={n}, e={E})")
    print(f"private key d={d}   check: e*d mod phi = {E * d % phi}")
    print(f"encrypt: {MESSAGE}^{E} mod {n} = {c}")
    print(f"decrypt: {c}^{d} mod {n} = {back}")
    print(f"same message, same ciphertext (no padding): {pow(MESSAGE, E, n) == c}")

    p, q, steps = factor(n)
    stolen_d = pow(E, -1, (p - 1) * (q - 1))
    print(f"\nattacker factors {n} = {p} * {q} in {steps} divisions")
    print(f"attacker computes d={stolen_d} and reads {pow(c, stolen_d, n)}")

    print("\nbits of n   divisions to factor")
    for row in growth():
        print(f"{row['n_bits']:>9}   {row['steps']:>12,}")


if __name__ == "__main__":
    main()
