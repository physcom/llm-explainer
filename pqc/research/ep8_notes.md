# Episode 8 notes: Get ready to migrate

## Where each statement comes from (texts in `../build/sources/`)

| Narration / screen | Source |
|--------------------|--------|
| Discovery looks at code and the build pipeline, files on operational systems, network protocols (TLS, SSH, IPsec); passive captures and active scans | SP 1800-38B §3.2.2.1-3.2.2.3, §4.1.2-4.1.3 |
| Scan binaries too (third-party software without source) | SP 1800-38B §4.1.2 |
| CBOM extends the SBOM with a model of cryptographic assets | SP 1800-38B §3.2.2.1 |
| Four readiness steps: roadmap, inventory, vendors, supply chain | SP 1800-38B §3, which cites the CISA / NSA / NIST factsheet (factsheet itself not read) |
| x + y > z | SP 1800-38B §3.4.3.1 (Mosca's theorem as the Global Risk Institute describes it); Mosca's paper not read |
| Definition of crypto agility (quoted word for word) | CSWP 39upd1 abstract |
| Crypto API separates application from algorithm; policy set by configuration | CSWP 39upd1 §4, §4.1, §5.2 |
| Protect the integrity of algorithm choice (downgrade) | CSWP 39upd1 §3.2.3 |
| Crypto gateway for legacy systems | CSWP 39upd1 §4.6 |
| The loop of discover, assess, act is repeated | CSWP 39upd1 §5 |
| Deprecated after 2030, disallowed after 2035 | IR 8547 §4 |
| 31 December 2030 / 2031, US federal high value assets and high impact systems | IR 8547 §4 (EO 14412, OMB M-26-15; those two documents not read) |
| ML-KEM-768 is the recommended default | IR 8547 §4.1.2 |
| X25519MLKEM768 | RFC 10024 (facts.md) |

## Our own choices (not from a standard; labelled on screen or in the page text)

- The sample repository, the eight assets, their years, the score `late x importance x exposure` and the P1 threshold.
- z = 10 years is an assumption. The episode names no calendar year for a quantum computer.
- The order "key establishment, then long-lived signatures, then the rest" follows IR 8547 for the first step
  (harvest now, decrypt later); the later ordering is our reading of the data-lifetime argument.
- The hybrid signature format in `ep8_agility.py` is a sketch, not a standard composite signature.
- The note "keep the old link inside a protected zone and plan to replace the system" (gateway scene) is our advice.

## Not covered / limits

- The NCCoE project page in the request could not be read; SP 1800-38C (interoperability and performance) was not read,
  only its description in volume B.
- The inventory format is CBOM-like, not the CycloneDX CBOM schema.
- The scanner is a toy with a handful of rules and no network capture.
