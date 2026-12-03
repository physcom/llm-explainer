# Episode 4 notes - Qubits and Grover

## What is claimed, and where it comes from

- State vector, H, CNOT, measurement rule (chance = amplitude squared): standard textbook (Nielsen and Chuang).
  Real amplitudes only; the episode does not mention that amplitudes are complex numbers in general.
- Grover search: arXiv:quant-ph/9605043. Success after k steps = sin^2((2k+1) asin(1/sqrt(N))); the example asserts
  that the simulation equals this formula.
- Optimality: BBBV, arXiv:quant-ph/9701001. Parallel speedup only sqrt(P): Zalka, arXiv:quant-ph/9711070.
- AES categories 1 / 3 / 5: NIST IR 8547 (research/facts.md).
- "A quantum computer does not simply break AES": follows from IR 8547 (symmetric primitives with >= 128 bits are
  believed to meet at least category 1).

The titles of the four arXiv links were checked against arxiv.org on 2026-12-03. The paper texts were not re-read.

## Assumptions

- Depth limits 2^40 and 2^64 Grover steps per machine are assumptions (labelled on screen and in the example). The
  NIST call for proposals uses a depth limit on logical gates, not on steps; no NIST value is quoted.
- Grover step counts leave out the cost of the AES circuit and of error correction (the example docstring says so).

## Simplifications

- The oracle is shown as "checks each state and flips the sign of the right one". In a real circuit it is a reversible
  version of the check, applied once to the whole superposition.
- Later Grover steps animate directly from one step to the next; the oracle flip is shown only in step one.
- IBM Quantum Learning was not readable; it is linked as practice only.
