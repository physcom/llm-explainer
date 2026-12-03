# Post-quantum lab: Open Quantum Safe from Python

A guide for episode 9, "Build with Open Quantum Safe". Use it to learn and to experiment only.

> liboqs says: "WE DO NOT CURRENTLY RECOMMEND RELYING ON THIS LIBRARY IN A PRODUCTION ENVIRONMENT OR TO PROTECT ANY
> SENSITIVE DATA." (https://github.com/open-quantum-safe/liboqs)

## 1. Install on Windows (MinGW)

These are the steps used for this series (liboqs 0.16.0, gcc 11.3 from MSYS2, CMake 3.28, Git Bash). Needed first: Git,
CMake, MSYS2 MinGW gcc with `mingw32-make`, Python 3.12.

```bash
export PATH="/c/msys64/mingw64/bin:$PATH"
git clone --depth 1 --branch 0.16.0 https://github.com/open-quantum-safe/liboqs.git liboqs-src
cmake -S liboqs-src -B liboqs-build -G "MinGW Makefiles" -DCMAKE_BUILD_TYPE=Release \
  -DBUILD_SHARED_LIBS=ON -DOQS_BUILD_ONLY_LIB=ON -DOQS_USE_OPENSSL=OFF -DOQS_DIST_BUILD=ON \
  -DCMAKE_INSTALL_PREFIX="$(pwd -W)/liboqs"
cmake --build liboqs-build --parallel 8
cmake --install liboqs-build
```

The result is `liboqs/bin/liboqs.dll`. The build takes several minutes.

Then the Python packages (here they were installed with `uv pip install`; the plain `pip` lines below were not run here):

```bash
python -m venv pqlab && source pqlab/Scripts/activate
pip install liboqs-python==0.16.0.2 cryptography==51.0.0
export OQS_INSTALL_PATH="$(pwd -W)/liboqs"
```

In PowerShell the last line is `$env:OQS_INSTALL_PATH = "$PWD\liboqs"` (not run here).

Set `OQS_INSTALL_PATH` before you import `oqs`. If liboqs-python finds no liboqs, it downloads and builds one on the first
import.

## 2. Install on Linux or macOS (not run here)

Follow the liboqs README. In short:

```bash
git clone --depth 1 --branch 0.16.0 https://github.com/open-quantum-safe/liboqs.git
cmake -S liboqs -B liboqs/build -DBUILD_SHARED_LIBS=ON -DOQS_BUILD_ONLY_LIB=ON -DCMAKE_INSTALL_PREFIX="$HOME/_oqs"
cmake --build liboqs/build --parallel
cmake --install liboqs/build
pip install liboqs-python==0.16.0.2 cryptography
export OQS_INSTALL_PATH="$HOME/_oqs"
```

You can need `LD_LIBRARY_PATH` (`DYLD_LIBRARY_PATH` on macOS). The default build also needs the OpenSSL development files.

## 3. Run the examples

From `pqc/examples/` (these ran here on Windows):

| File | What it shows |
|------|---------------|
| `ep9_list.py` | which mechanisms your build has, and their NIST status |
| `ep9_roundtrip.py` | ML-KEM and ML-DSA round trips; one flipped bit |
| `ep9_bench.py` | sizes and times against X25519 and Ed25519 |
| `ep9_filecrypt.py` | project 1: hybrid file encryption |
| `ep9_manifest.py` | project 2: signed release manifest |
| `ep9_notebook.py` | a lab note in Markdown from a real run |

Two things to remember:

- A changed ML-KEM ciphertext raises **no error**. You get a different secret ("implicit rejection", FIPS 203). Your
  protocol must detect it, for example with authenticated encryption or key confirmation.
- liboqs-python `encap_secret` returns `(ciphertext, secret)`. The `cryptography` package returns `(secret, ciphertext)`.

## 4. Where Open Quantum Safe fits

- For experiments with many algorithms: liboqs and its wrappers.
- oqs-provider connects liboqs to OpenSSL 3. Its README gives the same production warning, and "strongly" discourages its
  use for the standardised algorithm families. (Not built or run here.)
- For ML-KEM and ML-DSA in an application, look first at the support in your maintained crypto library. On this machine,
  `cryptography` 51 has both, and Python's TLS offers the hybrid group X25519MLKEM768 by default.

## 5. Project ideas

1. Give `ep9_filecrypt.py` a version byte and a second parameter set. Which part of your code must change? (This is
   crypto-agility, episode 8.)
2. Encrypt one file for several recipients without encrypting the file several times.
3. Add a second signature (Ed25519) to the manifest and require both.
4. Measure on a small computer, for example a single-board computer. Which signature scheme still fits your use?
5. Capture a TLS handshake of your own test server and find the key share sizes of X25519MLKEM768 (RFC 10024).
6. Write an inventory of the cryptography in one of your own projects (episode 8), then mark what is quantum-vulnerable.

Work only on systems and data that are yours or that you have permission to test.

## 6. Lab notebook template

Copy this for each experiment. Keep it with the code, under version control.

```markdown
# Lab note YYYY-MM-DD: <short title>

## Question
One question that a run can answer.

## Setup
- library versions:
- operating system, CPU:
- commit of my code:
- command that I ran:

## Prediction
What I expect, before the run.

## Results
Paste the real output. Do not retype numbers.

## What I learned
In my own words. Where was the prediction wrong?

## Open questions
The next thing to test.
```

## 7. Practice links

| Link | For |
|------|-----|
| https://cryptohack.org | classical cryptography and lattice challenges (episodes 1-3, 6) |
| https://learning.quantum.ibm.com | quantum courses (episodes 4-5); not readable when this series was made |
| https://csrc.nist.gov/projects/post-quantum-cryptography | the standards (episodes 6-7) |
| https://pages.nist.gov/nccoe-migration-post-quantum-cryptography/ | migration (episode 8); not readable when this series was made |
| https://github.com/open-quantum-safe/liboqs | the library (episode 9) |
