# Episode 1 - One key: AES. Notes

Built 2026-12-03. Files: `episodes/ep1.py`, `web/scenes/ep1.js`, `examples/ep1_{xor,aes_round,ecb_ctr,gcm}.py`.

## Read for this episode (NIST PDFs, text extracted)

- FIPS 197 (2001, updated 9 May 2023): AES-128/192/256 = 10/12/14 rounds, 128-bit block, no MixColumns in the last round,
  Appendix B cipher example. The 2023 update removed the Appendix C example vectors, so only Appendix B is used.
  https://nvlpubs.nist.gov/nistpubs/FIPS/NIST.FIPS.197-upd1.pdf
- SP 800-38A (2001): ECB gives equal ciphertext blocks for equal plaintext blocks; CTR counter blocks must not repeat.
  https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication800-38a.pdf
- SP 800-38D (2007): GCM, authentication tag, additional data, 96-bit IV recommended, a breach of IV uniqueness may
  compromise the security almost entirely.
  https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication800-38d.pdf
- AES security categories 1 / 3 / 5: `facts.md` (IR 8547).

## Checks

- `ep1_aes_round.py`: all five round 1 states equal the FIPS 197 Appendix B table (compared once by hand-typed expected
  values); the final ciphertext 3925841d02dc09fbdc118597196a0b32 equals the standard and `cryptography`; 300 random
  blocks and keys (all three key sizes) equal `cryptography`.
- Narration numbers (4 and 16 changed bytes, average 64 of 128 bits, 100 -> 900) come from the examples; `nums()` asserts
  them.

## Not verified

- Shannon 1949 (perfect secrecy) and Kerckhoffs 1883 are cited as classic papers; not read for this series.
- The voice was not auditioned (respelled: Kerckhoffs, Daemen, Rijmen, Rijndael, nonce).

## Simplifications

- The ECB picture is a toy: one character = one 16-byte block of one repeated byte.
- Keys, nonces and the pad are fixed or seeded so the output repeats; the example texts say never to do this in real use.
- The AES code is for study: not constant time.
- GCM internals (GHASH) are not explained.
