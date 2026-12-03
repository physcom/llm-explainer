# Episode 9 notes (Build with Open Quantum Safe)

## Claims and where they come from

| Claim | Source |
|-------|--------|
| liboqs is a C library; production warning (quoted); wrappers | liboqs README and releases (facts.md) |
| oqs-provider: OpenSSL 3 provider; "strongly discouraged" for standardised families | oqs-provider README (facts.md) |
| 38 KEM and 221 signature names; family counts | `examples/ep9_list.py` on liboqs 0.16.0, this build |
| Implicit rejection | FIPS 203 text (decapsulation, Algorithm 18); run in `ep9_roundtrip.py` |
| Sizes of ML-KEM-768, ML-DSA-65, SLH-DSA-128s | examples; match FIPS 203/204/205 tables in facts.md |
| Times | `ep9_bench.py`, one run, this machine |
| HQC and Falcon: selected, no final standard | facts.md (NIST project page) |
| Hybrid key stays secure if one part holds | IR 8547 section 3.2 (the combiner in project 1 is our own) |

## How numbers reach the screen

`episodes/ep9.py` parses the cached example outputs (`build/examples/ep9_*.py.json`) and asserts every statement that the
narration makes. If a cache file is deleted, the examples run again: times and random hex values change, the assertions
still check the narration (ML-KEM under 1 ms per step, HQC-3 slower and larger than ML-KEM-768, SLH-DSA-128s signing more
than 5x slower than 128f). The build needs liboqs in `vendor/liboqs`.

## Not verified

- `LAB.md` Linux/macOS and PowerShell commands were not run. The on-screen build commands are the ones used here, with
  shorter folder names, `<dir>` for the install folder and without `-DOQS_DIST_BUILD=ON` (ON is the default:
  `CMakeLists.txt` line 23 of liboqs 0.16.0). The on-screen `pip install` line is the plain-pip form of what was done
  with `uv pip install`.
- oqs-provider was not built or run.
- The voice was not auditioned.
