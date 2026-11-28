"""KL divergence by hand: the formula, the asymmetry, and what each direction does to a student model.

Part 1: a teacher P and a student Q over four next tokens. KL(P||Q) = sum P * ln(P/Q). Both directions.
        Check: cross-entropy H(P, Q) = entropy H(P) + KL(P||Q). So training a student on the teacher's soft
        labels with cross-entropy (distillation, Hinton et al. 2015) minimizes the forward KL.
Part 2: a teacher with two peaks, a student that can make only one peak (a discrete normal shape).
        A grid search finds the best student for each direction. Forward KL(P||Q) covers both peaks;
        reverse KL(Q||P) picks one peak. The distributions are TOYS chosen to show the effect.
All logs are natural logs.
"""
import numpy as np

TOKENS = ["mat", "rug", "bed", "dog"]
P = np.array([0.60, 0.25, 0.10, 0.05])           # teacher
Q = np.array([0.40, 0.20, 0.20, 0.20])           # student


def kl(p, q):
    p, q = np.asarray(p, float), np.asarray(q, float)
    m = p > 0
    return float(np.sum(p[m] * np.log(p[m] / q[m])))


def entropy(p):
    p = np.asarray(p, float)
    m = p > 0
    return float(-np.sum(p[m] * np.log(p[m])))


def cross_entropy(p, q):
    p, q = np.asarray(p, float), np.asarray(q, float)
    m = p > 0
    return float(-np.sum(p[m] * np.log(q[m])))


def terms(p, q):
    """One row per token: P, Q, ln(P/Q), P * ln(P/Q)."""
    return [{"tok": t, "p": float(a), "q": float(b), "log": float(np.log(a / b)), "term": float(a * np.log(a / b))}
            for t, a, b in zip(TOKENS, p, q)]


# ---------------------------------------------------------------- part 2: two peaks, one-peak student
X = np.arange(40)
EPS = 1e-12


def normal(mu, sd):
    w = np.exp(-0.5 * ((X - mu) / sd) ** 2) + EPS
    return w / w.sum()


TEACHER2 = 0.5 * normal(10, 2.5) + 0.5 * normal(29, 2.5)
TEACHER2 = TEACHER2 / TEACHER2.sum()
MUS = np.arange(0, 39.01, 0.25)
SDS = np.arange(1.0, 15.01, 0.25)


def best_student(direction: str) -> dict:
    best = None
    for mu in MUS:
        for sd in SDS:
            q = normal(mu, sd)
            d = kl(TEACHER2, q) if direction == "forward" else kl(q, TEACHER2)
            if best is None or d < best["kl"]:
                best = {"mu": float(mu), "sd": float(sd), "kl": d}
    best["q"] = normal(best["mu"], best["sd"])
    return best


if __name__ == "__main__":
    print("part 1: teacher P and student Q over four next tokens")
    print("  token   P      Q      ln(P/Q)   P*ln(P/Q)")
    for r in terms(P, Q):
        print(f"  {r['tok']:<6} {r['p']:.2f}   {r['q']:.2f}   {r['log']:>7.3f}   {r['term']:>8.4f}")
    f, b = kl(P, Q), kl(Q, P)
    print(f"  KL(P||Q) forward = {f:.4f}")
    print(f"  KL(Q||P) reverse = {b:.4f}   (not the same: KL is not symmetric)")
    h, ce = entropy(P), cross_entropy(P, Q)
    print(f"  H(P) = {h:.4f},  H(P, Q) = {ce:.4f},  H(P) + KL(P||Q) = {h + f:.4f}")
    assert abs(ce - (h + f)) < 1e-12 and abs(f - b) > 0.01

    print("\npart 2: teacher with peaks at 10 and 29; the student is one normal shape (grid search)")
    fw, rv = best_student("forward"), best_student("reverse")
    print(f"  best for forward KL(P||Q): centre {fw['mu']:.2f}, width {fw['sd']:.2f}, KL {fw['kl']:.3f}  -> covers both peaks")
    print(f"  best for reverse KL(Q||P): centre {rv['mu']:.2f}, width {rv['sd']:.2f}, KL {rv['kl']:.3f}  -> one peak only")
    print(f"  student mass between the peaks (x = 16..23): forward {fw['q'][16:24].sum():.2f}, "
          f"reverse {rv['q'][16:24].sum():.2f}, teacher {TEACHER2[16:24].sum():.3f}")
    assert 15 < fw["mu"] < 24 and fw["sd"] > 6
    assert (abs(rv["mu"] - 10) < 1 or abs(rv["mu"] - 29) < 1) and rv["sd"] < 4
