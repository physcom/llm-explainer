"""Toy Diffie-Hellman key exchange. TOY NUMBERS, NOT SECURE."""

P, G = 23, 5                      # public: a prime and a base
A_SECRET, B_SECRET, M_SECRET = 6, 15, 13   # private: Alice, Bob, and Mallory


def public(secret, p=P, g=G):
    return pow(g, secret, p)      # g^secret mod p


def shared(other_public, secret, p=P):
    return pow(other_public, secret, p)


def discrete_log(target, p=P, g=G):
    """Try every exponent. Returns (exponent, steps)."""
    value = 1
    for x in range(1, p):
        value = value * g % p
        if value == target:
            return x, x
    raise ValueError("no exponent")


def generator(p):
    """Smallest base whose powers visit every number 1 .. p-1."""
    factors = [f for f in range(2, int(p ** 0.5) + 1) if (p - 1) % f == 0]
    divisors = factors + [(p - 1) // f for f in factors]
    return next(g for g in range(2, p) if all(pow(g, d, p) != 1 for d in divisors))


def main():
    A, B = public(A_SECRET), public(B_SECRET)
    print(f"public: p={P} g={G}")
    print(f"Alice keeps a={A_SECRET}, sends A = {G}^{A_SECRET} mod {P} = {A}")
    print(f"Bob   keeps b={B_SECRET}, sends B = {G}^{B_SECRET} mod {P} = {B}")
    print(f"Alice computes B^a mod p = {shared(B, A_SECRET)}")
    print(f"Bob   computes A^b mod p = {shared(A, B_SECRET)}")

    x, steps = discrete_log(A)
    print(f"\neavesdropper: tries exponents, finds a={x} after {steps} steps")

    # the same search with larger primes (one fixed secret each)
    print("\n   prime p      steps to find the secret")
    for p, secret in [(1_009, 700), (100_003, 70_000), (10_000_019, 7_000_000)]:
        g = generator(p)
        found, steps = discrete_log(pow(g, secret, p), p, g)
        assert found == secret
        print(f"{p:>10,}   {steps:>10,}")

    # Mallory stands in the middle: no step proves who sent a public value
    M = public(M_SECRET)
    print(f"\nman in the middle: Mallory swaps both public values for M={M}")
    print(f"Alice's key = {shared(M, A_SECRET)}   Mallory computes {shared(A, M_SECRET)}")
    print(f"Bob's key   = {shared(M, B_SECRET)}   Mallory computes {shared(B, M_SECRET)}")


if __name__ == "__main__":
    main()
