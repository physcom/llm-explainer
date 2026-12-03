# Cryptography to Post-Quantum — narrated series

Nine narrated, animated HTML episodes (3Blue1Brown style), about 4:00-4:30 each. Narration follows ASD-STE100 writing
rules. Voice: Windows SAPI ("Microsoft David Desktop"). One page with an episode picker; one audio file per episode.
The engine is a copy of `../series` (the ML series). The two series are independent: never edit `../series` from here.

Requested 2026-12-03. The user chose: a separate series, 9 episodes. Coverage contract: `research/coverage.md`.
Verified dates, sizes and statuses: `research/facts.md`.

## Outline

| # | Level | Title | Chapters (scene ids) | Runnable examples (minimum) |
|---|-------|-------|----------------------|-----------------------------|
| 1 | Classical | One key: AES | keys, xor, aes, modes, gcm | XOR / one-time pad and key reuse leak; one AES round step by step, checked against the FIPS 197 Appendix test vector; ECB pattern leak vs CTR; AES-GCM tamper detection (`cryptography`) |
| 2 | Classical | Two keys: RSA and ECC | exchange, rsa, curve, sizes, hard | toy Diffie-Hellman; toy RSA with small primes + broken by trial factoring; point addition on a small curve + brute-force discrete log; real RSA / X25519 key sizes (`cryptography`) |
| 3 | Classical | Signatures, PKI and TLS | hash, sign, pki, tls, exposed | SHA-256 avalanche; Ed25519 / ECDSA sign and verify; build and verify a three-level certificate chain (`cryptography` x509); offline TLS handshake in memory, ClientHello parsed for its groups |
| 4 | Quantum | Qubits and Grover | qubit, gates, entangle, grover, impact | NumPy state vector: H, measurement counts, interference, Bell pair; Grover on 2-4 qubits with success per iteration; brute force vs Grover work for AES key sizes |
| 5 | Quantum | Shor and the threat | period, shor, broken, when | order finding classically; NumPy simulation of Shor for N = 15 and 21 (QFT peaks, then factors); what breaks / what weakens table; Mosca inequality calculator |
| 6 | Post-quantum | ML-KEM | noise, toy, module, kem, hybrid | Gaussian elimination solves clean equations and fails with noise; toy LWE encryption of one bit and a failure case with too much noise; real ML-KEM round trip with sizes and timings; X25519 + ML-KEM combined secret |
| 7 | Post-quantum | ML-DSA and SLH-DSA | mldsa, lamport, merkle, slhdsa, choose | toy Fiat-Shamir with aborts; Lamport one-time signature and why reuse breaks it; Merkle tree with an authentication path; real ML-DSA and SLH-DSA sizes and timings vs Ed25519 / RSA |
| 8 | Migration | Get ready to migrate | discover, assess, agility, strategy | scan a small sample repository (created by the example) into a cryptographic inventory (CBOM-like JSON); risk score and priority from data lifetime and exposure; a crypto-agile interface where a config change swaps the algorithm |
| 9 | Hands-on | Build with Open Quantum Safe | oqs, kem, measure, project, notes | liboqs-python: list mechanisms; KEM round trip and tamper test; sign / verify; benchmark table; project: hybrid file encryption (X25519 + ML-KEM + AES-GCM) and a signed manifest; generate a lab notebook in Markdown from a run; series wrap-up |

## Hand-offs (fixed)

Each episode's last narration lines (1-2) announce the next one. Episode N+1 can open with "In the last episode ...".

- 1 -> 2: both sides need the same secret key. How do they agree on it over a public network?
- 2 -> 3: key exchange does not prove who is on the other side. Next: signatures, certificates and TLS.
- 3 -> 4: all of this rests on hard problems. Next: a different kind of computer.
- 4 -> 5: Grover only halves the exponent. Shor does much more damage. Next: Shor.
- 5 -> 6: we need problems that a quantum computer cannot solve fast, as far as we know. Next: lattices and ML-KEM.
- 6 -> 7: ML-KEM agrees on keys. It does not sign. Next: ML-DSA and SLH-DSA.
- 7 -> 8: the standards exist. The hard part is to find and replace old cryptography. Next: migration.
- 8 -> 9: a plan needs practice. Next: Open Quantum Safe.
- 9 ends the series: wrap-up grid of all nine episodes, the five practice links, a call to action (document your work).

## Episode contract

`episodes/epN.py` exposes `EPISODE = {"id", "n", "level", "title", "blurb"}`, `CHAPTERS = [(id, title)]` (the ids above,
in that order), `SEGMENTS = [(chapter_id, key, text)]` (unique keys), `EXAMPLES = [{"title", "file", "ran": bool,
"about", "why_not_run"?}]`, `SOURCES = [{"label", "text", "url"|None}]`, optional `SPOKEN = [(written, spoken)]`, optional
`nums() -> dict` (JSON-safe). `web/scenes/epN.js` registers `SCENES_BY_EP.epN = { chapter_id(sc, N) {...} }`.
Look at `../series/episodes/ep23.py` and `../series/web/scenes/ep23.js` for the style.

Rules:

- About 28-32 narration lines, 500-600 words. `ste_check.py epN` must report 0 problems.
- Every number on screen or in narration comes from an example run, `nums()`, or `research/facts.md`. Never type program
  output by hand.
- Example files are `examples/epN_*.py`, run with this venv, finish in under 60 s each, print short readable output, use
  only the standard library, NumPy, `cryptography` and (ep9, optional elsewhere) `oqs`. No network.
- The build caches example output by the hash of that one file. Examples with random keys or timings print different
  values on each run, so narration must not quote such values: show them on screen from `nums()` only if `nums()` reads
  the build cache, otherwise say them qualitatively. Seed toy randomness.
- Label every toy as a toy on screen ("toy numbers, not secure"). Say what a simulation does not show.
- Do not state a year in which a quantum computer will break anything.
- Sources are primary papers and standards. Say when a linked site was not read (see facts.md).

## Commands (run from `pqc/`)

```
../.venv/Scripts/python.exe ste_check.py epN        # 0 problems required (always pass episode ids)
../.venv/Scripts/python.exe make_voice.py epN       # SAPI WAVs (only changed lines)
../.venv/Scripts/python.exe build.py --eps epN      # one episode -> web/dist/test-epN.html
../.venv/Scripts/python.exe tools/sheet.py epN      # contact sheets -> build/sheets/
../.venv/Scripts/python.exe build.py --release ep1 ep2 ep3 ep4 ep5 ep6 ep7 ep8 ep9
```

Always use the venv Python: bare `python` hangs on this machine. `liboqs` is built in `vendor/liboqs` (not in git); to
rebuild it: `git clone --depth 1 --branch 0.16.0 https://github.com/open-quantum-safe/liboqs.git vendor/liboqs-src`,
then CMake with "MinGW Makefiles", `-DBUILD_SHARED_LIBS=ON -DOQS_BUILD_ONLY_LIB=ON -DOQS_USE_OPENSSL=OFF`, install prefix
`vendor/liboqs`. `build.py` sets `OQS_INSTALL_PATH` for the examples.

## Status

Published (private until shared), version 1, 2026-12-03: https://claude.ai/artifact/9UJ2cQkNTJtEcqw1AMQ28G
Republish: Artifact publish `web/dist/series.html` with `files` = every `web/dist/epN.mp4`, `url` = the link above.

- [x] Engine copied, outline, facts, coverage map.
- [x] liboqs 0.16.0 built (MinGW) and checked from Python.
- [x] Episodes 1-9, one parallel worker each. 278 narration lines, 4,799 words, about 40 minutes; STE 0 problems.
- [x] Integration: ep9 o6 narrowed ("final FIPS standard"; SP 800-208 covers LMS/XMSS); ep3 TLS source moved to RFC 9846;
      headless Edge probe of the release page at the middle and end of every line (556 seeks): no script errors, no text off
      the stage.
- [x] Released and published.
- [x] Committed on branch `pqc-series` 2026-12-03 (not pushed). `web/dist` and `local/` are tracked, as in `../series`.

Known flaws (details in `research/epN_notes.md`, where present):

- The voice has not been listened to; many names are respelled for it.
- Every toy (AES study code, RSA, curve, LWE, signatures, Merkle tree, Shor and Grover simulations, scanner, risk score) is
  a toy and is labelled. Timings come from one run on one machine. Several scenarios use made-up inputs, labelled.
- IBM Quantum Learning and the NCCoE project page were not readable (facts.md).
- Not read, cited from the publisher's record or general knowledge: the DOI targets for SP 800-57, Regev, Lyubashevsky and
  Merkle; the paper texts behind the Grover, Shor and Mosca statements; the number field sieve growth formula (ep5 chart).
- LAB.md: the Linux, macOS, PowerShell and plain `pip` commands were not run; oqs-provider was not built.
- Several episodes run a few seconds over 4:30 (ep6 is longest, 4:35).
