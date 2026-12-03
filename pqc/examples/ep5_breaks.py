"""What a large, error-corrected quantum computer breaks, what it only weakens, and how the cost grows."""
from math import log, log10

TABLE = [
    # algorithm,           hard problem,             quantum attack, effect
    ("RSA",                "factoring",              "Shor",         "broken"),
    ("Diffie-Hellman",     "discrete logarithm",     "Shor",         "broken"),
    ("ECDH, X25519",       "elliptic curve dlog",    "Shor",         "broken"),
    ("ECDSA, Ed25519",     "elliptic curve dlog",    "Shor",         "broken"),
    ("AES-128/192/256",    "key search",             "Grover",       "weakened"),
    ("SHA-256",            "preimage search",        "Grover",       "weakened"),
]
SIZES = [512, 1024, 2048, 3072, 4096]


def classical_log10(bits: int) -> float:
    """Growth of the number field sieve, the best known classical factoring method (heuristic, o(1) left out)."""
    ln_n = bits * log(2)
    return (64 / 9) ** (1 / 3) * ln_n ** (1 / 3) * log(ln_n) ** (2 / 3) / log(10)


def shor_log10(bits: int) -> float:
    """Growth of Shor with schoolbook arithmetic: about bits^3 gates."""
    return 3 * log10(bits)


def main() -> None:
    print(f"{'algorithm':18} {'hard problem':22} {'attack':7} effect")
    for row in TABLE:
        print(f"{row[0]:18} {row[1]:22} {row[2]:7} {row[3]}")
    print()
    print("Growth only. Constants, memory and error correction are ignored: these are NOT running times.")
    print(f"{'RSA bits':>8}   {'classical (sieve)':>18}   {'Shor (bits^3)':>14}")
    for b in SIZES:
        print(f"{b:8d}   {'10^' + format(classical_log10(b), '.1f'):>18}   {'10^' + format(shor_log10(b), '.1f'):>14}")
    grow_c = classical_log10(4096) - classical_log10(2048)
    grow_s = 2 ** 3
    print(f"From 2048 to 4096 bits: classical work x 10^{grow_c:.0f}, Shor work x {grow_s}.")


if __name__ == "__main__":
    main()
