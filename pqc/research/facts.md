# Verified facts (read 2026-12-03)

Use these for any date, size or status. Do not take such values from memory. If an episode needs a fact that is not here,
read the primary source and add it here with its URL. Full texts of the PDFs: `../build/sources/*.txt` (not in git;
FIPS203, FIPS204, FIPS205, IR8547, CSWP39, SP1800-38B). Tables in those text files can have shifted columns.

## FIPS standards (published 13 August 2024)

- FIPS 203 ML-KEM: https://csrc.nist.gov/pubs/fips/203/final
- FIPS 204 ML-DSA: https://csrc.nist.gov/pubs/fips/204/final
- FIPS 205 SLH-DSA: https://csrc.nist.gov/pubs/fips/205/final

ML-KEM: n = 256, q = 3329. Sizes in bytes:

| set | k | encapsulation key | decapsulation key | ciphertext | shared secret | category |
|-----|---|-------------------|-------------------|------------|---------------|----------|
| ML-KEM-512  | 2 | 800  | 1632 | 768  | 32 | 1 |
| ML-KEM-768  | 3 | 1184 | 2400 | 1088 | 32 | 3 |
| ML-KEM-1024 | 4 | 1568 | 3168 | 1568 | 32 | 5 |

ML-DSA: q = 8380417, matrix (k, l). Sizes in bytes:

| set | (k, l) | private key | public key | signature | category |
|-----|--------|-------------|------------|-----------|----------|
| ML-DSA-44 | (4, 4) | 2560 | 1312 | 2420 | 2 |
| ML-DSA-65 | (6, 5) | 4032 | 1952 | 3309 | 3 |
| ML-DSA-87 | (8, 7) | 4896 | 2592 | 4627 | 5 |

SLH-DSA (SHA2 or SHAKE): 12 parameter sets. `s` = small signature, `f` = fast signature generation.

| set | public key | signature | category |
|-----|------------|-----------|----------|
| 128s | 32 | 7856  | 1 |
| 128f | 32 | 17088 | 1 |
| 192s | 48 | 16224 | 3 |
| 192f | 48 | 35664 | 3 |
| 256s | 64 | 29792 | 5 |
| 256f | 64 | 49856 | 5 |

## NIST status (https://csrc.nist.gov/projects/post-quantum-cryptography)

- NIST says ML-KEM, ML-DSA and SLH-DSA "can and should be put into use now".
- FN-DSA (Falcon, planned FIPS 206): selected, standard not published on any page read.
- HQC: selected 11 March 2025 as an extra KEM, standard not published yet (IR 8545 gives the reasons).
- 14 May 2026: IR 8610 moved nine candidates to round 3 of the additional signatures process.

## NIST IR 8547, final, October 2026 (https://csrc.nist.gov/pubs/ir/8547/final)

- Quantum-vulnerable public-key cryptography (signatures and key establishment: RSA, ECDSA, EdDSA, finite-field DH,
  ECDH): **deprecated after 2030, disallowed after 2035** under NIST standards and guidelines.
- National Security Memorandum 10: 2035 is the target to complete the US federal migration.
- Executive Order 14412 + OMB M-26-15: federal high value assets and high impact systems must use PQC for key
  establishment by **31 December 2030** and for signatures by **31 December 2031**; mitigate as much risk as feasible by
  31 December 2030; TLS 1.3 support no later than 2 January 2030. These bind US federal agencies, not everyone.
- ML-KEM-768 is the recommended default parameter set.
- Symmetric: all NIST-approved symmetric primitives with at least 128 bits of classical security are believed to meet at
  least category 1. AES-128 = category 1, AES-192 = 3, AES-256 = 5.
- Hybrid key establishment can be FIPS 140 validated if at least one input comes from an approved scheme.
- "Harvest now, decrypt later" is why key establishment (TLS, IKE) moves first.

## Hybrid TLS: RFC 10024, Proposed Standard, August 2026 (https://datatracker.ietf.org/doc/rfc10024/)

| group | code point | client share | server share | shared secret |
|-------|------------|--------------|--------------|---------------|
| X25519MLKEM768 (Recommended: Y) | 0x11EC (4588) | 1216 = 1184 + 32 | 1120 = 1088 + 32 | 64 |
| SecP256r1MLKEM768 | 0x11EB | 1249 | 1153 | 64 |
| SecP384r1MLKEM1024 | 0x11ED | 1665 | 1665 | 80 |

TLS 1.3 itself: RFC 9846 (July 2026, Proposed Standard), which obsoletes RFC 8446. https://www.rfc-editor.org/info/rfc9846

## Quantum resource estimates for RSA-2048

- Gidney, arXiv:2505.15917 (May 2025): less than a million noisy qubits, less than a week. Assumes a square grid with
  nearest-neighbour links, 0.1% gate error, 1 microsecond surface code cycle, 10 microsecond reaction time.
- Gidney and Ekera, arXiv:1905.09749 (2019, Quantum 5, 433): 20 million noisy qubits, 8 hours, similar assumptions.
- These are estimates for a machine that does not exist yet. Do not state a year for "Q-day".

## Migration

- NIST CSWP 39upd1, final, 29 June 2026: "Cryptographic (crypto) agility refers to the capabilities needed to replace and
  adapt cryptographic algorithms in protocols, applications, software, hardware, firmware, and infrastructures while
  preserving security and ongoing operations."
  https://csrc.nist.gov/pubs/cswp/39/upd1/considerations-for-achieving-crypto-agility/final
- NIST SP 1800-38 (NCCoE, preliminary draft, December 2023), volume B "Quantum Readiness: Cryptographic Discovery",
  volume C "testing draft standards for interoperability and performance".
  https://csrc.nist.gov/pubs/sp/1800/38/iprd-(1)
- The NCCoE site https://pages.nist.gov/nccoe-migration-post-quantum-cryptography/ returned an empty body and
  www.nccoe.nist.gov refused the project page (403). Link it for the learner; do not claim what it says.

## Open Quantum Safe

- liboqs: https://github.com/open-quantum-safe/liboqs. Latest full release 0.16.0 (9 July 2026); 0.17.0-rc1 is a
  pre-release (1 December 2026). The README says: "WE DO NOT CURRENTLY RECOMMEND RELYING ON THIS LIBRARY IN A PRODUCTION
  ENVIRONMENT OR TO PROTECT ANY SENSITIVE DATA." Not commercially supported.
- liboqs-python: https://github.com/open-quantum-safe/liboqs-python. Finds liboqs through `OQS_INSTALL_PATH`; if none is
  found it downloads and builds one on first import.
- oqs-provider: https://github.com/open-quantum-safe/oqs-provider. OpenSSL 3 provider, same production warning. Use of the
  standardised families through it is "strongly discouraged"; from OpenSSL 3.5, algorithms that OpenSSL implements itself
  are not offered by the provider.

## This build machine

- Windows 11, Python 3.12.12, Python `ssl` = OpenSSL 3.5.5, `cryptography` 51.0.0 (has `mlkem`, `mldsa`),
  `liboqs-python` 0.16.0.2, liboqs 0.16.0 built with MinGW gcc 11.3 into `../vendor/liboqs` (not in git).
- An offline probe (`ssl.MemoryBIO`, no network) shows that the default TLS ClientHello of this Python is 1519 bytes and
  contains the group id 0x11EC (X25519MLKEM768).

## Not readable

- https://learning.quantum.ibm.com (DNS failure) and https://quantum.cloud.ibm.com/learning (403). Link it as the
  learner's practice site; take quantum facts from papers and textbooks.

## Library API notes (checked on this machine)

- liboqs 0.16.0 enables 38 KEM and 221 signature mechanisms in this build. KEM names: `ML-KEM-512/768/1024`,
  `HQC-1/3/5`. Signature names: `ML-DSA-44/65/87`, SLH-DSA as `SLH_DSA_PURE_SHA2_128S`, `..._128F`, `..._SHAKE_128S`
  and so on. `kem.encap_secret(pk)` returns `(ciphertext, shared_secret)`.
- `import oqs` may print a "faulthandler is disabled" line: check that it does not appear in example output.
- `cryptography` 51: `mlkem` and `mldsa` exist (no SLH-DSA module: use `oqs` for SLH-DSA).
  `public_key.encapsulate()` returns `(shared_secret, ciphertext)`, the other order than liboqs.
- To run an `oqs` example by hand, set `OQS_INSTALL_PATH` to the absolute path of `pqc/vendor/liboqs` first.
  Without it liboqs-python tries to download and build liboqs.
- liboqs README lists other language wrappers: C++, Go, Java, Rust (and Python through liboqs-python).
