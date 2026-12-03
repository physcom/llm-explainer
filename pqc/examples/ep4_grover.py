"""Grover search on a simulated state vector with 2, 3 and 4 qubits.

One step = oracle (flip the sign of the marked state) + diffusion (reflect every amplitude about the mean).
A simulation of an ideal, error-free machine. It is slower than a plain loop over the boxes: it only
shows how the amplitudes move.
"""
import numpy as np


def grover(n_qubits, marked, steps):
    """Return the amplitudes after 0, 1, ... `steps` Grover steps, and after each oracle."""
    N = 2 ** n_qubits
    state = np.full(N, 1 / np.sqrt(N))             # H on every qubit: an equal mix of all N states
    history, after_oracle = [state.copy()], []
    for _ in range(steps):
        state[marked] *= -1                        # oracle: it can check an answer, nothing more
        after_oracle.append(state.copy())
        state = 2 * state.mean() - state           # diffusion: reflect about the mean
        history.append(state.copy())
    return history, after_oracle


def best_steps(N):
    """The step count nearest to the first peak of sin^2((2k+1) * angle)."""
    angle = np.arcsin(1 / np.sqrt(N))
    return int(round(np.pi / (4 * angle) - 0.5))


MARKED = {2: 2, 3: 5, 4: 11}

if __name__ == "__main__":
    for n, marked in MARKED.items():
        N = 2 ** n
        hist, _ = grover(n, marked, best_steps(N) + 2)
        angle = np.arcsin(1 / np.sqrt(N))
        print(f"{n} qubits, N = {N}, marked state {marked:0{n}b}, best number of steps: {best_steps(N)}"
              f"   (pi/4 * sqrt(N) = {np.pi / 4 * np.sqrt(N):.2f})")
        for k, s in enumerate(hist):
            p = s[marked] ** 2
            assert abs(p - np.sin((2 * k + 1) * angle) ** 2) < 1e-9      # simulation = formula
            mark = "  <- best" if k == best_steps(N) else ""
            print(f"  step {k}: chance of the marked state {p:6.1%}  {'#' * int(round(p * 30))}{mark}")
        print()
    print("Too many steps turn the state past the answer, and the chance falls again.")
    print()
    print("normal search (average tries) against Grover steps, larger N:")
    for n in (10, 20, 40):
        N = 2 ** n
        print(f"  N = 2^{n:<3d} normal ~ {(N + 1) / 2:>16,.0f}    Grover ~ {np.pi / 4 * np.sqrt(N):>12,.0f}")
