# Episode 7 notes: ML-DSA and SLH-DSA

Built 2026-12-03. 30 lines, 521 words, 4:29. STE check: 0 problems.

## Checked against the standard texts (../build/sources)

- FIPS 204: t = A s1 + s2; Fiat-Shamir with aborts; rejection of z (and of the low part) because the answers would
  otherwise be biased toward the secret (section 3.3); MLWE and SelfTargetMSIS; polynomials of 256 coefficients,
  q = 8,380,417.
- FIPS 205: stateless; FORS few-time keys selected by the message digest; 2^63, 2^64, 2^66 or 2^68 FORS key pairs from
  one seed (section 3, footnote 3); XMSS trees in a hypertree; table 2 (128s: h 63, d 7; 128f: h 66, d 22); security
  rests on preimage resistance and related properties of the hash.
- FN-DSA: as in facts.md (selected; no FIPS 206 text on the pages read).

## Not read in this session (cited from knowledge; verify the links before relying on them)

- Lyubashevsky 2009, Lamport 1979, Merkle 1989: bibliographic data and URLs.
- NIST SP 800-208 (LMS, XMSS): title and statement that they are stateful. IR 8547 (in sources) lists LMS and XMSS under
  SP 800-208.

## Limits of what the episode shows

- The Fiat-Shamir toy uses 4 integers, a challenge of 1..60, no public-key compression and no hints. Forging it is easy.
  The narration says "toy"; the screen says "not secure".
- The leak test is one simple statistic. Zero estimates with rejection do not prove security (the screen says so).
- The Lamport forger needed 4,614 tries for the seeded keys; the expected count is about 2^12.
- The Merkle example hashes labels, not real one-time public keys.
- Times in ep7_sizes.py are one run on one Windows machine. If build/examples/ep7_sizes.py.json is deleted, they change.
  Narration quotes only sizes and qualitative speed; nums() asserts the speed statements.
- The certificate chain count (2 public keys + 3 signatures) leaves out all other certificate data.
- "Consider SLH-DSA for long-life roots" is an engineering opinion, labelled as such on screen.
- Falcon-512 sizes are liboqs 0.16.0 values; FN-DSA may differ.
- The voice was not auditioned (SPOKEN respells FORS "force", s1 "S one", Ed25519 and others).
