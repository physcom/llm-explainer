# Episode 5 notes: Shor and the threat

## Sources

| Fact | Source | How checked (2026-12-03) |
|------|--------|--------------------------|
| Shor: factoring and discrete logarithm in polynomial time | https://arxiv.org/abs/quant-ph/9508027 | title, authors and abstract confirmed by web search; paper not read in full |
| RSA-2048: 20 million noisy qubits, 8 h | https://arxiv.org/abs/1905.09749 | `facts.md` (abstract read) |
| RSA-2048: < 1 million noisy qubits, < 1 week | https://arxiv.org/abs/2505.15917 | `facts.md` (abstract read) |
| deprecated after 2030, disallowed after 2035; category 1 for >= 128-bit symmetric | NIST IR 8547 | `facts.md` |
| x + y > z | Mosca, IACR ePrint 2015/1075, https://ia.cr/2015/1075 | record confirmed by web search; paper not read in full. Not in `facts.md` |
| number field sieve growth formula | standard textbook heuristic | from knowledge, no page read; used only for the growth chart, labelled "growth only" |

## Simulation shortcuts (also on screen / in the example)

- a^x mod N is a classical table for all x; no reversible modular exponentiation circuit.
- The inverse QFT is NumPy's FFT, applied per value of the work register; the full distribution is stored.
- Ideal qubits: no noise, no error correction.
- The narration says "quantum Fourier transform"; the circuit box says QFT⁻¹ (the inverse, as in the usual circuit).
- N = 15 and 21 with a chosen so that the base works. A random base can be unlucky (odd r, or a^(r/2) = -1).

## Other simplifications

- "Solves the problem itself" (p1 card) means: the cost becomes polynomial, on a large fault-tolerant machine.
- w3 picture of 49 physical qubits is an illustration, not a code distance.
- Mosca case (x = 10, y = 5, z = 12) and the table rows are made-up planning inputs.
- The "RSA-2048: this search never ends in practice" chip is about the naive one-multiplication-at-a-time search, not
  about the best classical factoring method (the episode compares with the number field sieve in b1).
