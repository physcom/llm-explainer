# Episode 2 notes (Two keys: RSA and ECC)

## Facts read for this episode that are not in facts.md (read 2026-12-03)

- NIST SP 800-57 Part 1 Rev. 5, table 2 (https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-57pt1r5.pdf):
  strength 112 = RSA 2048, curve f = 224-255; 128 = 3072, 256-383; 192 = 7680, 384-511; 256 = 15360, 512+.
  Footnote: the estimates change significantly when quantum computing becomes a practical consideration.
- RSA-250 (829 bits) factored 28 February 2020 (Boudot, Gaudry, Guillevic, Heninger, Thome, Zimmermann), number field
  sieve. Source: web search result summaries of https://members.loria.fr/PZimmermann/records/factor.html and the UC San
  Diego release; the pages themselves were not opened. The paper at eprint.iacr.org/2020/697 (abstract read) reports
  RSA-240 (795 bits) and says its last page reports RSA-250; its PDF was refused to automated clients.
- RFC 8017 (PKCS #1 v2.2), RFC 6090 (cites Koblitz 1987 and Miller 1985), RFC 7748 (X25519): headers and references read.
- Diffie-Hellman 1976 (IEEE IT-22(6)) and RSA 1978 (CACM): confirmed by web search, papers not re-read.

## Checks

- `nums()` asserts every number that the narration says.
- ep2_real_keys.py uses random keys; its printed output (sizes and True/False) is the same on every run.

## Known flaws

- The voice is not auditioned.
- The smooth curve in chapter `curve` is y^2 = x^3 - 2x + 2 over ordinary numbers (labelled as an illustration); the toy
  group is a different curve, y^2 = x^3 + 2x + 2 mod 17.
- The trial-division table shows how a naive method grows. It says nothing about real attacks (the page says so).
- The 2020 factoring record is the one cited; a newer record was not searched for beyond that.
- The growth bars use a log scale (labelled).
