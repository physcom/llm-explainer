"""Point addition on a very small elliptic curve: y^2 = x^3 + 2x + 2 (mod 17). TOY CURVE, NOT SECURE."""

P, A, B = 17, 2, 2
G = (5, 1)                        # the base point
O = None                          # the "point at infinity": the zero of this addition
A_SECRET, B_SECRET = 3, 9


def on_curve(pt):
    x, y = pt
    return (y * y - (x ** 3 + A * x + B)) % P == 0


def add(p1, p2):
    if p1 is O:
        return p2
    if p2 is O:
        return p1
    (x1, y1), (x2, y2) = p1, p2
    if x1 == x2 and (y1 + y2) % P == 0:
        return O
    if p1 == p2:
        slope = (3 * x1 * x1 + A) * pow(2 * y1, -1, P)     # tangent line
    else:
        slope = (y2 - y1) * pow(x2 - x1, -1, P)            # line through both
    x3 = (slope * slope - x1 - x2) % P
    y3 = (slope * (x1 - x3) - y1) % P                      # third point, mirrored
    return (x3, y3)


def multiply(k, pt):
    """Double-and-add. Returns (k * pt, number of point operations)."""
    result, ops = O, 0
    for bit in bin(k)[2:]:
        if result is not O:
            result, ops = add(result, result), ops + 1     # double
        if bit == "1":
            if result is not O:
                ops += 1
            result = add(result, pt)                       # add
    return result, ops


def points():
    return [(x, y) for x in range(P) for y in range(P) if on_curve((x, y))]


def multiples():
    """G, 2G, 3G, ... until the walk returns to zero."""
    walk, pt = [], G
    while pt is not O:
        walk.append(pt)
        pt = add(pt, G)
    return walk


def brute_force(public):
    """Add G again and again until the public point appears."""
    pt, k = G, 1
    while pt != public:
        pt, k = add(pt, G), k + 1
    return k


def main():
    walk = multiples()
    print(f"curve points: {len(points())} plus the point at infinity; G={G} has order {len(walk) + 1}")
    print("  ".join(f"{k}G={pt}" for k, pt in enumerate(walk[:4], 1)))

    pub_a, _ = multiply(A_SECRET, G)
    pub_b, _ = multiply(B_SECRET, G)
    key_a, _ = multiply(A_SECRET, pub_b)
    key_b, _ = multiply(B_SECRET, pub_a)
    print(f"\nAlice: secret a={A_SECRET}, public aG={pub_a}")
    print(f"Bob:   secret b={B_SECRET}, public bG={pub_b}")
    print(f"Alice computes a(bG)={key_a}   Bob computes b(aG)={key_b}")
    print(f"attacker walks G, 2G, ... and finds a={brute_force(pub_a)}")

    _, ops = multiply(13, G)
    print(f"\n13G needs {ops} point operations (double-and-add), not 12 additions")
    big = 2 ** 256 - 1
    print(f"a 256-bit secret needs at most {2 * (big.bit_length() - 1)} point operations")
    print("a generic attack on a 256-bit group needs about 2^128 operations")


if __name__ == "__main__":
    main()
