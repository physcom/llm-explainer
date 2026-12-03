"""Qubits on a normal computer: a state vector, the H gate, measurement, interference, a Bell pair.

This is a simulation with NumPy. It keeps all the amplitudes in memory, which a real quantum computer
never shows to you. The random seed is fixed.
"""
import numpy as np

H = np.array([[1, 1], [1, -1]]) / np.sqrt(2)          # the Hadamard gate
ZERO = np.array([1.0, 0.0])                           # the state "0": amplitude 1 for 0, 0 for 1
CNOT = np.array([[1, 0, 0, 0],                        # flips qubit 2 when qubit 1 is 1
                 [0, 1, 0, 0],                        # order of states: 00, 01, 10, 11
                 [0, 0, 0, 1],
                 [0, 0, 1, 0]], dtype=float)
SHOTS = 1000


def measure(state, shots, seed):
    """Run the circuit `shots` times and count the results. Chance = amplitude squared."""
    p = np.abs(state) ** 2
    rng = np.random.default_rng(seed)
    return rng.multinomial(shots, p / p.sum())


def run():
    one_h = H @ ZERO
    two_h = H @ one_h
    # the two paths to each result of H(H|0>): the middle value, then the second H
    paths = [[float(H[out, mid] * one_h[mid]) for mid in (0, 1)] for out in (0, 1)]
    # "hidden coin" model: a coin is 0 or 1 after the first H, then H acts on that known value
    coin = 0.5 * np.abs(H @ np.array([1.0, 0.0])) ** 2 + 0.5 * np.abs(H @ np.array([0.0, 1.0])) ** 2
    bell = CNOT @ np.kron(H @ ZERO, ZERO)
    return {
        "one_h": one_h, "two_h": two_h, "paths": paths, "coin": coin, "bell": bell,
        "counts_one": measure(one_h, SHOTS, 1), "counts_two": measure(two_h, SHOTS, 2),
        "counts_bell": measure(bell, SHOTS, 3),
    }


if __name__ == "__main__":
    r = run()
    print("H|0> amplitudes      :", np.round(r["one_h"], 3), " chances:", np.round(r["one_h"] ** 2, 3))
    print(f"measure {SHOTS} times  : 0 -> {r['counts_one'][0]}, 1 -> {r['counts_one'][1]}")
    print()
    print("H H|0> amplitudes    :", np.round(r["two_h"], 3))
    print(f"measure {SHOTS} times  : 0 -> {r['counts_two'][0]}, 1 -> {r['counts_two'][1]}")
    for out in (0, 1):
        a, b = r["paths"][out]
        print(f"  paths to {out}: {a:+.2f} and {b:+.2f}  ->  sum {a + b:+.2f}")
    print(f"a hidden coin would give: 0 -> {r['coin'][0]:.0%}, 1 -> {r['coin'][1]:.0%}")
    print()
    print("Bell pair amplitudes (00, 01, 10, 11):", np.round(r["bell"], 3))
    print(f"measure {SHOTS} times  :",
          ", ".join(f"{s} -> {c}" for s, c in zip(("00", "01", "10", "11"), r["counts_bell"])))
    print()
    print("qubits   amplitudes        memory to simulate (16 bytes each)")
    for n in (1, 2, 10, 20, 30, 50):
        size = 2 ** n * 16
        unit = next(u for u, lim in (("B", 1e3), ("kB", 1e6), ("MB", 1e9), ("GB", 1e12), ("TB", 1e15), ("PB", 1e18))
                    if size < lim)
        div = {"B": 1, "kB": 1e3, "MB": 1e6, "GB": 1e9, "TB": 1e12, "PB": 1e15}[unit]
        print(f"{n:6d}   {2 ** n:>18,}   {size / div:.0f} {unit}")
    print("One measurement of n qubits still gives only n bits.")
