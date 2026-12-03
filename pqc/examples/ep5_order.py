"""Factoring becomes order finding. Here the order is found the classical way: one multiplication at a time."""
from math import gcd


def powers(a: int, n: int, count: int) -> list[int]:
    """a^0, a^1, ... a^(count-1), all modulo n."""
    out, v = [], 1
    for _ in range(count):
        out.append(v)
        v = v * a % n
    return out


def order(a: int, n: int) -> int:
    """The smallest r > 0 with a^r = 1 (mod n). Needs gcd(a, n) = 1."""
    assert gcd(a, n) == 1
    v, r = a % n, 1
    while v != 1:
        v, r = v * a % n, r + 1
    return r


def factors_from_order(a: int, n: int, r: int):
    """Shor's classical last step. Returns None when this base is unlucky."""
    if r % 2:
        return None
    half = pow(a, r // 2, n)
    if half == n - 1:
        return None
    return gcd(half - 1, n), gcd(half + 1, n)


SMALL = [(15, 7), (21, 2)]
LARGER = [(101, 103), (1009, 1013), (3001, 3011)]   # two primes each


def main() -> None:
    for n, a in SMALL:
        r = order(a, n)
        half = pow(a, r // 2, n)
        print(f"N = {n}, a = {a}")
        print(f"  a^x mod N: {powers(a, n, 2 * r + 1)}")
        print(f"  order r = {r}")
        print(f"  a^(r/2) mod N = {half}")
        p, q = factors_from_order(a, n, r)
        print(f"  gcd({half}-1, {n}) = {p},  gcd({half}+1, {n}) = {q}  ->  {p} x {q} = {p * q}")
    print()
    print("The same search for larger N (base a = 2):")
    for p, q in LARGER:
        n = p * q
        r = order(2, n)
        print(f"  N = {n:>9,} ({n.bit_length():2d} bits)   order r = {r:>9,}   multiplications = {r - 1:>9,}")
    print("The work follows r. For N = p x q, r can be about N / 2. A 2048-bit N is out of reach this way.")
    print("(Better classical factoring methods exist; none of them is polynomial.)")


if __name__ == "__main__":
    main()
