"""A classical simulation of Shor's order finding for N = 15 and N = 21 (an ideal, noise-free circuit).

SHORTCUTS, so that nobody reads this as a speed result:
 * a^x mod N is calculated classically for every x. A quantum computer needs a reversible circuit for it.
 * The whole state is stored: the work grows exponentially with the number of qubits.
 * The qubits are perfect: no noise, no error correction.
"""
from fractions import Fraction
from math import gcd

import numpy as np

CASES = [(15, 7, 8), (21, 2, 9)]          # (N, base a, counting qubits t)


def distribution(n: int, a: int, t: int) -> np.ndarray:
    """P(y) for the counting register after the inverse quantum Fourier transform."""
    q = 2 ** t
    values = np.array([pow(a, x, n) for x in range(q)])      # shortcut: classical table of a^x mod N
    prob = np.zeros(q)
    for v in np.unique(values):                              # one branch for each value of the work register
        amp = (values == v) / np.sqrt(q)                     # amplitudes of x in that branch
        prob += np.abs(np.fft.fft(amp) / np.sqrt(q)) ** 2    # the Fourier transform interferes them
    return prob


def read_output(y: int, n: int, a: int, t: int):
    """Classical post-processing of one measured y: continued fraction, then gcd."""
    frac = Fraction(y, 2 ** t).limit_denominator(n - 1)
    r = frac.denominator
    if y == 0 or pow(a, r, n) != 1:
        return frac, r, None
    half = pow(a, r // 2, n)
    if r % 2 or half == n - 1:
        return frac, r, None
    return frac, r, (gcd(half - 1, n), gcd(half + 1, n))


def peaks(prob: np.ndarray) -> list[int]:
    """The highest output of each group of likely outputs."""
    q = len(prob)
    return [y for y in range(q) if prob[y] > 0.05 and prob[y] >= prob[y - 1] and prob[y] >= prob[(y + 1) % q]]


def success(prob: np.ndarray, n: int, a: int, t: int) -> float:
    """Chance that one run of the circuit gives the factors."""
    return float(sum(p for y, p in enumerate(prob) if read_output(y, n, a, t)[2]))


def main() -> None:
    rng = np.random.default_rng(5)
    for n, a, t in CASES:
        prob = distribution(n, a, t)
        q = 2 ** t
        print(f"N = {n}, a = {a}, {t} counting qubits ({q} outputs). Total probability {prob.sum():.3f}")
        print("   output   chance   fraction   r   result")
        for y in peaks(prob):
            frac, r, found = read_output(y, n, a, t)
            text = f"factors {found[0]} x {found[1]}" if found else "no factors, run again"
            print(f"   {y:6d}   {prob[y] * 100:5.1f}%   {str(frac):>8}  {r:2d}   {text}")
        print(f"   outputs with a chance above 0.1%: {int((prob > 0.001).sum())}")
        print(f"   chance of factors in one run: {success(prob, n, a, t) * 100:.1f}%")
        shots = rng.choice(q, size=8, p=prob / prob.sum())
        print(f"   8 sampled measurements: {[int(s) for s in shots]}")
        print()


if __name__ == "__main__":
    main()
