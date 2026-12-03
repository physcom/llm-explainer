"""Episode 9 - Build with Open Quantum Safe (the last episode: series wrap-up and call to action).

Every number that the scenes show comes from the cached output of the examples (build/examples/<file>.json), so the
stage and the code section of the page show the same run. If a cache file is missing or stale, this module runs the
example once, in the same way as build.py, and writes the same cache file.
"""
import hashlib
import json
import os
import re
import subprocess
import sys
from functools import lru_cache

from common import BUILD, EXAMPLES as EXAMPLES_DIR, ROOT


@lru_cache(maxsize=None)
def _output(file: str) -> str:
    code = (EXAMPLES_DIR / file).read_text(encoding="utf-8").rstrip() + "\n"
    h = hashlib.sha256(code.encode("utf-8")).hexdigest()
    cf = BUILD / "examples" / f"{file}.json"
    cached = json.loads(cf.read_text(encoding="utf-8")) if cf.exists() else {}
    if cached.get("hash") != h:
        env = {**os.environ, "PYTHONIOENCODING": "utf-8", "PYTHONUTF8": "1",
               "OQS_INSTALL_PATH": str(ROOT / "vendor" / "liboqs")}
        p = subprocess.run([sys.executable, str(EXAMPLES_DIR / file)], cwd=EXAMPLES_DIR, capture_output=True,
                           text=True, encoding="utf-8", env=env, timeout=600)
        if p.returncode != 0:
            sys.exit(f"example {file} failed:\n{p.stderr}")
        cached = {"hash": h, "output": p.stdout.replace("\r\n", "\n").rstrip()}
        cf.parent.mkdir(parents=True, exist_ok=True)
        cf.write_text(json.dumps(cached, indent=1, ensure_ascii=False), encoding="utf-8")
    return cached["output"]


def _find(pattern: str, text: str) -> re.Match:
    m = re.search(pattern, text, re.M)
    assert m, f"pattern not found in example output: {pattern}"
    return m


EPISODE = {
    "id": "ep9",
    "n": 9,
    "level": "Hands-on",
    "title": "Build with Open Quantum Safe",
    "blurb": "Use liboqs from Python: exchange a key, sign, break things on purpose, measure, and build two small "
             "projects. Write down what you see. Then the end of the series.",
}

CHAPTERS = [
    ("oqs", "Open Quantum Safe"),
    ("kem", "First experiments"),
    ("measure", "Measure"),
    ("project", "Build two projects"),
    ("notes", "Write it down"),
]

SEGMENTS = [
    ("oqs", "o1", "In the last episode, you made a migration plan. A plan needs practice, so now we build."),
    ("oqs", "o2", "Open Quantum Safe is an open source project. Its C library, liboqs, puts many "
                  "quantum-resistant algorithms behind one interface."),
    ("oqs", "o3", "Read this first. The project does not recommend this library to protect production data or sensitive data."),
    ("oqs", "o4", "oqs-provider adds these algorithms to OpenSSL 3. Its notes discourage it for the standard families."),
    ("oqs", "o5", "We built liboqs 0.16.0 on Windows with CMake. This build has 38 KEM names and 221 signature names."),
    ("oqs", "o6", "Many names are variants. Of these, only ML-KEM, ML-DSA and SLH-DSA are in a final FIPS standard."),

    ("kem", "k1", "First experiment: ML-KEM-768 from episode six. Alice makes a key pair. The public key has 1,184 bytes."),
    ("kem", "k2", "Bob encapsulates and sends 1,088 bytes of ciphertext. Alice decapsulates it. Their secrets match."),
    ("kem", "k3", "Now flip one bit of the ciphertext. Alice gets no error. She gets a different secret."),
    ("kem", "k4", "FIPS 203 calls this implicit rejection. Your protocol must find the mismatch, "
                  "for example with authenticated encryption."),
    ("kem", "k5", "Next, ML-DSA-65 makes a signature of 3,309 bytes. Change one bit, and the check fails."),

    ("measure", "m1", "Second experiment: measure. Here are median times on one computer. Yours will differ."),
    ("measure", "m2", "ML-KEM takes less than one millisecond for each step. X25519 is in the same range."),
    ("measure", "m3", "The price is size. The public key grows from 32 bytes to 1,184 bytes."),
    ("measure", "m4", "NIST also selected HQC. In this build, it is slower and larger than ML-KEM."),
    ("measure", "m5", "An Ed25519 signature has 64 bytes. An ML-DSA-65 signature has 3,309 bytes."),
    ("measure", "m6", "SLH-DSA 128s makes smaller signatures than 128f. But the time to sign is much longer."),
    ("measure", "m7", "So, measure your own case: how often you sign and verify, and how many bytes you send."),

    ("project", "p1", "Now build something. Project one encrypts a file for one person, with a hybrid key."),
    ("project", "p2", "The sender uses a new X25519 key and ML-KEM-768 together. Each one gives a shared secret."),
    ("project", "p3", "HKDF mixes both secrets into one AES key. An attacker must break both."),
    ("project", "p4", "AES-GCM from episode one encrypts the file and protects the header. The sealed file grows by 1,154 bytes."),
    ("project", "p5", "Test the failures too. Each flipped bit that we tried gives a rejection, and so does a wrong recipient."),
    ("project", "p6", "Project two signs a list of file hashes with ML-DSA-65. A changed file, or a changed list, fails."),
    ("project", "p7", "Both projects are for learning. Real systems need reviewed protocols, safe key storage and trusted public keys."),

    ("notes", "n1", "Last, write down everything. If you cannot repeat a result, you cannot trust it."),
    ("notes", "n2", "Our script writes a lab note with the question, the versions, the computer and the results. "
                    "Then add what you learned."),
    ("notes", "n3", "This is the end of the series. You started with one secret key in AES."),
    ("notes", "n4", "Then came public keys, the quantum threat, the new standards and a migration plan."),
    ("notes", "n5", "Practise with the five links, from CryptoHack to liboqs."),
    ("notes", "n6", "Now pick one project, run it, change one thing, and write down what you see."),
]

# TTS only: the subtitles keep the written form.
SPOKEN = [
    ("AES-GCM", "A E S G C M"),
    ("oqs-provider", "O Q S provider"),
    ("OpenSSL", "open S S L"),
    ("CMake", "C make"),
    ("HKDF", "H K D F"),
    ("HQC", "H Q C"),
    ("Ed25519", "E D 2 5 5 1 9"),
    ("128s", "128 S"),
    ("128f", "128 F"),
    ("0.16.0", "0 point 16 point 0"),
]

EXAMPLES = [
    {
        "title": "What is inside this liboqs build",
        "file": "ep9_list.py",
        "ran": True,
        "about": "Counts the KEM and signature mechanisms of liboqs 0.16.0, groups them by their NIST status, and prints "
                 "the sizes of ML-KEM-768, ML-DSA-65 and SLH-DSA-128s. Needs liboqs and liboqs-python (see the guide "
                 "pqc/LAB.md in the project).",
    },
    {
        "title": "Round trip and tamper test",
        "file": "ep9_roundtrip.py",
        "ran": True,
        "about": "ML-KEM-768: key pair, encapsulate, decapsulate; then one flipped bit in the ciphertext. ML-DSA-65: "
                 "sign and verify; then one flipped bit in the message or the signature. Keys are random on each run.",
    },
    {
        "title": "Sizes and times",
        "file": "ep9_bench.py",
        "ran": True,
        "about": "Median times on the build computer (AMD, 16 logical CPUs, Windows, liboqs built with MinGW gcc). The "
                 "classical rows use the `cryptography` package and the others use liboqs, so the times show the range, "
                 "not a fair race.",
    },
    {
        "title": "Project 1: hybrid file encryption",
        "file": "ep9_filecrypt.py",
        "ran": True,
        "about": "X25519 + ML-KEM-768, HKDF-SHA256, AES-256-GCM. A round trip and four attacks on the sealed file, in a "
                 "temporary directory. A learning format, not reviewed: do not protect real data with it.",
    },
    {
        "title": "Project 2: signed release manifest",
        "file": "ep9_manifest.py",
        "ran": True,
        "about": "SHA-256 of each file in a list, the list signed with ML-DSA-65. Changed file, changed list and added "
                 "file, all in a temporary directory.",
    },
    {
        "title": "A lab note from a real run",
        "file": "ep9_notebook.py",
        "ran": True,
        "about": "Writes a Markdown page with the question, versions, machine, results and two empty parts that you "
                 "fill in. The template and project ideas are in pqc/LAB.md.",
    },
]

SOURCES = [
    {"label": "liboqs (Open Quantum Safe)",
     "text": "README and releases, read 2026-12-03. The README says: \"We do not currently recommend relying on this "
             "library in a production environment or to protect any sensitive data\" (written there in capitals).",
     "url": "https://github.com/open-quantum-safe/liboqs"},
    {"label": "liboqs-python",
     "text": "The Python wrapper used by the examples. It finds liboqs through OQS_INSTALL_PATH.",
     "url": "https://github.com/open-quantum-safe/liboqs-python"},
    {"label": "oqs-provider",
     "text": "OpenSSL 3 provider on top of liboqs, with the same production warning; it strongly discourages its use "
             "for the standardised algorithm families.",
     "url": "https://github.com/open-quantum-safe/oqs-provider"},
    {"label": "ML-KEM, including implicit rejection",
     "text": "FIPS 203, 13 August 2024.",
     "url": "https://csrc.nist.gov/pubs/fips/203/final"},
    {"label": "ML-DSA", "text": "FIPS 204, 13 August 2024.", "url": "https://csrc.nist.gov/pubs/fips/204/final"},
    {"label": "SLH-DSA", "text": "FIPS 205, 13 August 2024.", "url": "https://csrc.nist.gov/pubs/fips/205/final"},
    {"label": "Hybrid key establishment",
     "text": "NIST IR 8547, section 3.2: the goal is a key that stays secure if at least one component stays secure. "
             "The file format of project 1 is our own and is not from a standard.",
     "url": "https://csrc.nist.gov/pubs/ir/8547/final"},
    {"label": "HKDF", "text": "Krawczyk and Eronen, RFC 5869.", "url": "https://www.rfc-editor.org/rfc/rfc5869"},
    {"label": "Status of HQC and FN-DSA (Falcon), and the NIST practice link",
     "text": "NIST PQC project page: both selected, no final standard on the pages read.",
     "url": "https://csrc.nist.gov/projects/post-quantum-cryptography"},
    {"label": "Practice: CryptoHack", "text": "Courses and challenges.", "url": "https://cryptohack.org"},
    {"label": "Practice: IBM Quantum Learning",
     "text": "Listed as a practice site. It could not be read when this series was made.",
     "url": "https://learning.quantum.ibm.com"},
    {"label": "Practice: NCCoE migration project",
     "text": "Listed as a practice site. The project page could not be read when this series was made.",
     "url": "https://pages.nist.gov/nccoe-migration-post-quantum-cryptography/"},
    {"label": "Numbers on screen",
     "text": "Counts, sizes, times and results come from the six examples on this page, from one run on one computer. "
             "Times and random values change on each run.",
     "url": None},
]


# ---------------------------------------------------------------- numbers for the scenes (parsed from the outputs)
def nums() -> dict:
    lst, rt, bench = _output("ep9_list.py"), _output("ep9_roundtrip.py"), _output("ep9_bench.py")
    fc, mf, nb = _output("ep9_filecrypt.py"), _output("ep9_manifest.py"), _output("ep9_notebook.py")

    kem_n = int(_find(r"^KEM mechanisms enabled:\s+(\d+)", lst)[1])
    sig_n = int(_find(r"^signature mechanisms enabled:\s+(\d+)", lst)[1])
    families = [{"name": m[1], "n": int(m[2]), "status": m[3].strip()}
                for m in re.finditer(r"^(ML-KEM|ML-DSA|SLH-DSA|HQC|Falcon|other)\s+(\d+)\s+(.+)$", lst, re.M)]
    ver = _find(r"^liboqs ([\d.]+)\s+\|\s+liboqs-python ([\d.]+)", lst)

    kem_pk, kem_ct, kem_ss = map(int, _find(r"^public key (\d+) B, ciphertext (\d+) B, shared secret (\d+) B", rt).groups())
    secrets = [m[1] for m in re.finditer(r"^(?:Bob|Alice)'s secret\s+([0-9a-f]+)\.\.\.", rt, re.M)]
    assert len(secrets) == 3 and secrets[0] == secrets[1] != secrets[2]
    dsa_pk, dsa_sig = map(int, _find(r"^public key (\d+) B, signature (\d+) B", rt).groups())
    verify = [{"case": m[1].strip(), "ok": m[2] == "True"}
              for m in re.finditer(r"^(.+?)\s+verify -> (True|False)$", rt, re.M)]

    rows = {}
    for m in re.finditer(r"^(\S+)\s+(\d+)\s+(\d+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)$", bench, re.M):
        rows[m[1]] = {"name": m[1], "pk": int(m[2]), "out": int(m[3]),
                      "keygen": float(m[4]), "t1": float(m[5]), "t2": float(m[6])}
    kems = [rows[n] for n in ("X25519", "ML-KEM-768", "HQC-3")]
    sigs = [rows[n] for n in ("Ed25519", "ML-DSA-65", "Falcon-512", "SLH-DSA-128f", "SLH-DSA-128s")]

    plain = int(_find(r"^plain file\s+(\d+) B", fc)[1])
    sealed, grow = map(int, _find(r"^sealed file\s+(\d+) B\s+\(\+(\d+) B\)", fc).groups())
    parts = _find(r"magic (\d+) \+ X25519 share (\d+) \+ ML-KEM ciphertext (\d+) \+ nonce (\d+) \+ GCM tag (\d+)", fc)
    attacks = [{"case": m[1].strip(), "result": m[2].strip()}
               for m in re.finditer(r"^(.+?)\s+->\s+(.+)$", fc, re.M)]
    checks = [{"case": m[1].strip(), "result": m[2].strip()} for m in re.finditer(r"^(.+?)\s+->\s+(.+)$", mf, re.M)]
    man = _find(r"manifest (\d+) B, ML-DSA-65 signature (\d+) B", mf)

    # the narration says these things: check them
    assert ver[1] == "0.16.0" and (kem_n, sig_n) == (38, 221)
    assert [f["n"] for f in families if f["name"] in ("ML-KEM", "ML-DSA")] == [3, 3]
    assert (kem_pk, kem_ct, kem_ss, dsa_sig) == (1184, 1088, 32, 3309)
    assert "secrets match: True" in rt and "error raised:   False" in rt
    assert [v["ok"] for v in verify] == [True, False, False]
    x, ml, hqc = kems
    assert max(ml["keygen"], ml["t1"], ml["t2"]) < 1.0 and max(x["keygen"], x["t1"], x["t2"]) < 1.0
    assert (x["pk"], ml["pk"]) == (32, 1184)
    assert hqc["pk"] > ml["pk"] and hqc["out"] > ml["out"] and hqc["t1"] > ml["t1"] and hqc["t2"] > ml["t2"]
    ed, dsa, _, slh_f, slh_s = sigs
    assert (ed["out"], dsa["out"]) == (64, 3309)
    assert slh_s["out"] < slh_f["out"] and slh_s["t1"] > 5 * slh_f["t1"]
    assert grow == 1154 and sealed - plain == grow and "round trip equal: True" in fc
    assert len(attacks) == 4 and all(a["result"].startswith("rejected") for a in attacks)
    assert [c["result"].split(":")[0] for c in checks] == ["OK", "FAIL", "FAIL", "FAIL"]
    assert "signature does not match" in checks[2]["result"]

    return {
        "version": ver[1], "wrapper": ver[2], "kem_n": kem_n, "sig_n": sig_n, "families": families,
        "kem": {"pk": kem_pk, "ct": kem_ct, "ss": kem_ss, "bob": secrets[0], "alice": secrets[1], "bad": secrets[2]},
        "dsa": {"pk": dsa_pk, "sig": dsa_sig, "verify": verify},
        "bench": {"kems": kems, "sigs": sigs},
        "file": {"plain": plain, "sealed": sealed, "grow": grow, "parts": [int(v) for v in parts.groups()],
                 "attacks": attacks},
        "manifest": {"bytes": int(man[1]), "sig": int(man[2]), "checks": checks},
        "note": nb.split("\n"),
    }
