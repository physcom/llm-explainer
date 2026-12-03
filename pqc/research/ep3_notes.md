# Episode 3 notes (Signatures, PKI and TLS)

Built 2026-12-03. 32 narration lines, 516 words, 4:15. STE check: 0 problems.

## Where the numbers come from

| Number | Source |
|--------|--------|
| 1 differing input bit, 124 of 256 output bits, mean 128.2 over 2,000 flips (seed 3) | `examples/ep3_hash.py` |
| n = 3233, e = 17, d = 2753, h = 280, s = 2201, h(changed) = 800 | `examples/ep3_sign.py` (toy RSA) |
| Ed25519: 64 byte signature, 32 byte public key | `examples/ep3_sign.py`, asserted in `nums()` |
| 1 trusted case, 5 rejected cases | `examples/ep3_chain.py`, asserted in `nums()` |
| X25519MLKEM768 selected; shares 1,216 / 1,120 / 32 bytes | `examples/ep3_tls.py`, asserted in `nums()`; matches RFC 10024 in `facts.md` |

## What the examples do not show

- The TLS example uses one self-signed certificate; the three-level chain is a separate example.
- Both TLS sides are the same OpenSSL (3.5.5). It says nothing about how many servers on the internet offer the hybrid.
- The X.509 verifier of `cryptography` does not check revocation.
- With an older OpenSSL (before 3.5), the TLS example selects a classical group, and the narration would not match.

## Not read for this episode

FIPS 180-4, FIPS 186-5, RFC 8032, RFC 5280, RFC 8446: cited as the defining standards from general knowledge; the pages
were not fetched in this session. RFC 10024 and IR 8547 facts come from `facts.md`.
