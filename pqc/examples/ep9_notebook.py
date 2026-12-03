"""Write a lab notebook page in Markdown from a real run.

Records what you need to repeat an experiment: versions, machine, parameters, results, and open questions.
The file goes to a temporary directory; copy it where you keep your notes.
Needs liboqs and liboqs-python (see LAB.md).
"""
import contextlib
import datetime
import io
import os
import platform
import statistics
import tempfile
import time
from pathlib import Path

with contextlib.redirect_stdout(io.StringIO()):
    import oqs

ALG, RUNS = "ML-KEM-768", 200

with oqs.KeyEncapsulation(ALG) as k:
    public_key = k.generate_keypair()
    times, matches = [], 0
    for _ in range(RUNS):
        t = time.perf_counter()
        ct, ss = k.encap_secret(public_key)
        got = k.decap_secret(ct)
        times.append((time.perf_counter() - t) * 1000)
        matches += got == ss
    broken = k.decap_secret(bytes([ct[0] ^ 1]) + ct[1:]) != ss

page = f"""# Lab note {datetime.date.today().isoformat()}: {ALG} round trip

## Question
Do both sides get the same secret, and what happens to a changed ciphertext?

## Setup
- liboqs {oqs.oqs_version()}, liboqs-python {oqs.oqs_python_version()}
- Python {platform.python_version()} on {platform.system()} {platform.machine()}, {os.cpu_count()} logical CPUs

## Results
- {matches} of {RUNS} round trips gave equal secrets
- median time of encaps + decaps: {statistics.median(times):.3f} ms
- public key {len(public_key)} B, ciphertext {len(ct)} B, secret {len(ss)} B
- flipped bit gave another secret, with no error: {broken}

## What I learned
- (write it in your own words)

## Open questions
- (what will you test next?)
"""

with tempfile.TemporaryDirectory() as tmp:
    path = Path(tmp) / "lab-note.md"
    path.write_text(page, encoding="utf-8")
    print(path.read_text(encoding="utf-8").rstrip())
