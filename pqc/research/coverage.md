# Coverage map: every item of the request -> episode

Request (2026-12-03): five learning goals, each with a link. This table is the contract; no item may be dropped without a
reason written here.

| # | Item in the request | Episode | Chapter(s) |
|---|---------------------|---------|------------|
| 1 | symmetric encryption | 1 | keys, xor |
| 1 | AES | 1 | aes, modes, gcm |
| 1 | asymmetric encryption | 2 | exchange |
| 1 | RSA | 2 | rsa |
| 1 | ECC | 2 | curve, sizes |
| 1 | digital signatures | 3 | hash, sign |
| 1 | PKI | 3 | pki |
| 1 | TLS | 3 | tls |
| 2 | qubits | 4 | qubit, gates |
| 2 | superposition | 4 | qubit, gates |
| 2 | Grover's algorithm | 4 | grover, impact |
| 2 | Shor's algorithm | 5 | period, shor |
| 2 | why quantum threatens traditional cryptography | 5 | broken, when |
| 3 | post-quantum cryptography, NIST PQC standards | 6, 7 | all |
| 3 | ML-KEM (FIPS 203) | 6 | all |
| 3 | ML-DSA (FIPS 204) | 7 | mldsa |
| 3 | SLH-DSA (FIPS 205) | 7 | lamport, merkle, slhdsa |
| 4 | cryptographic asset discovery | 8 | discover |
| 4 | quantum readiness assessment | 8 | assess |
| 4 | crypto-agility | 8 | agility |
| 4 | PQC migration strategies | 8 | strategy |
| 5 | Open Quantum Safe, liboqs | 9 | oqs |
| 5 | experiment with quantum-resistant algorithms | 9 | kem, measure (also 6, 7) |
| 5 | build practical projects | 9 | project |
| 5 | document everything you learn | 9 | notes |

## The five links: where to practise

| Link | After episode | What to do there | Read for this series? |
|------|---------------|------------------|-----------------------|
| https://cryptohack.org | 1, 2, 3, 6 | Courses: Introduction, Modular Arithmetic, Symmetric Cryptography, Public-Key Cryptography, Elliptic Curves. Challenge categories: Symmetric Ciphers, RSA, Diffie-Hellman, Elliptic Curves, Hash Functions, Crypto on the Web, Lattices (after 6). | yes (course and category lists only) |
| https://learning.quantum.ibm.com | 4, 5 | Courses on quantum information and algorithms. | no: DNS failure / 403 |
| https://csrc.nist.gov/projects/post-quantum-cryptography | 6, 7 | FIPS 203, 204, 205; IR 8547. | yes |
| https://pages.nist.gov/nccoe-migration-post-quantum-cryptography/ | 8 | The NCCoE migration project. | no: empty page / 403; SP 1800-38B read from csrc.nist.gov link |
| https://github.com/open-quantum-safe/liboqs | 9 | Build it, run the examples. | yes |

CryptoHack categories not taught here: Isogenies, Zero-Knowledge Proofs, Miscellaneous, CTF Archive, General,
Mathematics (beyond the modular arithmetic of episode 2). Reason: not in the request.
