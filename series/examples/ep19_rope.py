"""Rotary position embedding (RoPE), by hand and with NumPy.

RoPE cuts the query and the key into pairs of numbers. It turns each pair by an angle: position x step.
Pair i has its own step: base ** (-2i / d). A turn keeps the length of a vector, and the dot product of two
turned vectors depends only on the difference of the two angles. Thus the score depends only on the distance.

For comparison, the second method adds a sine/cosine position vector to the token vector (as in episode 6),
then multiplies by the query and key matrices. Then the score changes with the positions, not only with the distance.
Head size 128 and base 500,000 are the Llama 3 values; the vectors are random (seed 19).
"""
import numpy as np

D = 128                  # head size of Llama 3 8B
BASE = 500_000.0         # Llama 3 RoPE base (rope_theta)


def steps(d=D, base=BASE):
    return base ** (-np.arange(0, d, 2) / d)          # one angle step for each pair


def rope(v, pos, d=D, base=BASE):
    a = pos * steps(d, base)
    c, s = np.cos(a), np.sin(a)
    x, y = v[0::2], v[1::2]
    out = np.empty_like(v)
    out[0::2] = x * c - y * s
    out[1::2] = x * s + y * c
    return out


def sincos(pos, d=D):
    i = np.arange(0, d, 2)
    a = pos / (10000 ** (i / d))
    pe = np.zeros(d)
    pe[0::2], pe[1::2] = np.sin(a), np.cos(a)
    return pe


def by_hand():
    """One pair, step 30 degrees: query [1, 0] at position 3, key [1, 0] at position 1, and the same at 10 and 8."""
    th = np.deg2rad(30)

    def turn(v, p):
        a = p * th
        return np.array([v[0] * np.cos(a) - v[1] * np.sin(a), v[0] * np.sin(a) + v[1] * np.cos(a)])
    q, k = np.array([1.0, 0.0]), np.array([1.0, 0.0])
    s1 = float(turn(q, 3) @ turn(k, 1))
    s2 = float(turn(q, 10) @ turn(k, 8))
    assert abs(s1 - np.cos(2 * th)) < 1e-12 and abs(s2 - s1) < 1e-12
    return {"deg": 30, "s1": s1, "s2": s2, "angle_q1": 90, "angle_k1": 30, "angle_q2": 300, "angle_k2": 240}


def facts(seed=19):
    rng = np.random.default_rng(seed)
    q, k = rng.normal(0, 1, D), rng.normal(0, 1, D)
    pairs = [(3, 1), (10, 8), (500, 498)]               # all at distance 2
    rope_s = [float(rope(q, m) @ rope(k, n)) for m, n in pairs]
    assert max(rope_s) - min(rope_s) < 1e-9
    assert abs(np.linalg.norm(rope(q, 37)) - np.linalg.norm(q)) < 1e-9          # a turn keeps the length
    x1, x2 = rng.normal(0, 1, D), rng.normal(0, 1, D)
    Wq, Wk = rng.normal(0, 1, (D, D)) / np.sqrt(D), rng.normal(0, 1, (D, D)) / np.sqrt(D)
    add_s = [float(((x1 + sincos(m)) @ Wq) @ ((x2 + sincos(n)) @ Wk)) for m, n in pairs]
    st = steps()
    dials = [0, 1, 8, 32, 63]                                    # some pairs, for the drawing
    return {"pairs": pairs, "rope": rope_s, "added": add_s,
            "dials": [{"pair": i + 1, "deg": float(np.rad2deg(st[i]))} for i in dials],
            "fast_deg": float(np.rad2deg(st[0])), "slow_step": float(st[-1]),
            "slow_turn_tokens": float(2 * np.pi / st[-1]), "n_pairs": len(st)}


if __name__ == "__main__":
    h = by_hand()
    print("By hand: one pair, step 30 degrees, query = key = [1, 0]")
    print(f"  q at 3 -> {h['angle_q1']} deg, k at 1 -> {h['angle_k1']} deg, score = cos(60 deg) = {h['s1']:.3f}")
    print(f"  q at 10 -> {h['angle_q2']} deg, k at 8 -> {h['angle_k2']} deg, score = cos(60 deg) = {h['s2']:.3f}")
    f = facts()
    print(f"\nHead size {D}, base {BASE:,.0f}, random q and k, distance 2 at three places:")
    print(f"{'positions':>12} {'RoPE score':>12} {'added positions':>17}")
    for (m, n), a, b in zip(f["pairs"], f["rope"], f["added"]):
        print(f"{f'({m}, {n})':>12} {a:>12.3f} {b:>17.3f}")
    print(f"\n{f['n_pairs']} pairs. Fastest pair turns {f['fast_deg']:.1f} deg per token; "
          f"slowest pair needs {f['slow_turn_tokens']:,.0f} tokens for one full turn.")
