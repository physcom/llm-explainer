# Episode 6 (ML-KEM): notes

## Checked against sources

- FIPS 203 (text in `../build/sources/FIPS203.txt`): the LWE description and Gaussian elimination remark (section 3.2),
  the one-bit "nearly correct vs far-from-correct equation" idea (sections 3.2 and 5.2), MLWE, n = 256, q = 3329, the
  Fujisaki-Okamoto transform, implicit rejection (Algorithm 18), failure rate 2^-164.8 for ML-KEM-768 (Table 1), sizes
  (Table 3; the example recomputes them from k, du, dv and asserts equality).
- RFC 10024 (read 2026-12-03 from https://www.rfc-editor.org/rfc/rfc10024.txt): client share = ML-KEM-768
  encapsulation key then X25519 (1216), server share = ML-KEM ciphertext then X25519 (1120), shared secret = ML-KEM
  secret then X25519 secret (64). The group name does not follow the order convention of RFC 9954 for the other groups.
- IR 8547: ML-KEM-768 is the recommended default.

## For facts.md / other episodes

- RFC 10024 cites **RFC 9846 (July 2026) as the TLS 1.3 specification**. `facts.md` says RFC 8446; RFC 9846 appears to
  replace it. Check before episode 3 names the RFC.

## Limits of this episode

- The toy is Regev-style with 3 secrets and 6 equations: not secure, not ML-KEM, no compression, no polynomials.
- The noise example solves a square 4 x 4 system; it shows that exact solving fails, not that every attack fails.
- The hardness statement is "no fast method is known"; ML-KEM rests on a presumed-hard problem.
- The hybrid example uses the RFC 10024 byte order, then a simple HKDF; it is not the TLS 1.3 key schedule.
- The "attacker knows one part" check guesses zeros for the unknown part: an illustration, not a security proof.
- Timings are from the build machine. They are in the example output only; narration and scenes do not quote them.
- The Regev paper (DOI) and eprint 2017/604 were checked for title and venue only (Crossref and the eprint page),
  not read.
- The voice was not auditioned (respellings: Fujisaki-Okamoto, "matrix ay", "rows of ay", the long numbers).
