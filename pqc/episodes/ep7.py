"""Episode 7 - ML-DSA and SLH-DSA: post-quantum signatures (FIPS 204, FIPS 205)."""
import hashlib
import importlib.util
import json
import os
import subprocess
import sys
from functools import lru_cache

from common import BUILD, EXAMPLES as EXAMPLES_DIR, ROOT

EPISODE = {
    "id": "ep7",
    "n": 7,
    "level": "Post-quantum",
    "title": "ML-DSA and SLH-DSA",
    "blurb": "Two ways to sign that are designed to resist a quantum computer: lattices with rejection (ML-DSA) and "
             "hash functions only (SLH-DSA). See why the rejection step and the one-time rule matter, then compare real "
             "sizes and times.",
}

CHAPTERS = [
    ("mldsa", "ML-DSA: sign, then reject"),
    ("lamport", "Sign with only a hash"),
    ("merkle", "One root for many keys"),
    ("slhdsa", "SLH-DSA: a tree of trees"),
    ("choose", "Sizes and choice"),
]

SEGMENTS = [
    ("mldsa", "m1", "ML-KEM shares a key, but it does not sign."),
    ("mldsa", "m2", "For signatures, NIST has ML-DSA, FIPS 204. It uses lattice problems too."),
    ("mldsa", "m3", "The public key holds a matrix A and a vector t. Here, t is A times s1, plus s2. "
                    "The secrets s1 and s2 are small."),
    ("mldsa", "m4", "To sign, pick a random mask y. Compute A times y, and keep only the coarse part."),
    ("mldsa", "m5", "Hash that part with the message to get the challenge c. The answer z is y plus c times s1."),
    ("mldsa", "m6", "The checker computes A z minus c t. The result must give the same challenge, "
                    "and z must be small."),
    ("mldsa", "m7", "But some values of z leak the secret. The signer rejects them and tries again. This is Fiat-Shamir with aborts."),
    ("mldsa", "m8", "In our toy without this test, 20,000 signatures give away s1. With the test, "
                    "the same attack gets only zeros."),

    ("lamport", "l1", "The second family uses only a hash function. Lamport had the first idea."),
    ("lamport", "l2", "For each of 256 bits, make two random secrets. The public key is the list of their hashes."),
    ("lamport", "l3", "To sign, hash the message, and open one secret for each bit. The checker hashes them and compares."),
    ("lamport", "l5", "But each key can sign only one message. A second signature opens more secrets, "
                      "and an attacker collects them."),
    ("lamport", "l6", "In our run, after six signatures, the attacker forges a payment in 4,614 tries. "
                      "The public key accepts it."),

    ("merkle", "k1", "One key for one message is not practical. A Merkle tree puts many one-time keys under one hash."),
    ("merkle", "k2", "Hash each one-time public key. Then hash the pairs, level by level, up to one root."),
    ("merkle", "k3", "The root is the public key. To sign, use one leaf, and send the three neighbor hashes on its path."),
    ("merkle", "k5", "But the signer must remember each used leaf. LMS and XMSS, in NIST SP 800-208, "
                     "are such stateful schemes."),

    ("slhdsa", "s1", "SLH-DSA, FIPS 205, removes this record. The letters SL mean stateless."),
    ("slhdsa", "s2", "It has at least 2 to the power 63 few-time keys, with the name FORS. The message digest selects one."),
    ("slhdsa", "s4", "One tree of that size is too large to build. So SLH-DSA uses a tree of trees, the hypertree."),
    ("slhdsa", "s5", "The 128 s set has 7 layers. Each tree signs the roots below it, "
                     "and the lowest trees sign the FORS keys."),
    ("slhdsa", "s6", "The 128 f set has 22 layers of tiny trees. It signs much faster, but its signature is larger."),
    ("slhdsa", "s7", "SLH-DSA rests only on its hash functions. It is a backup if lattice methods fail."),

    ("choose", "c1", "Here are real runs on our machine. An Ed25519 signature takes 64 bytes."),
    ("choose", "c2", "ML-DSA-44 takes 2,420 bytes, and its public key takes 1,312 bytes. It is still fast."),
    ("choose", "c3", "SLH-DSA has a public key of only 32 bytes. But its signature takes 7,856 bytes or more, "
                     "and the small version signs slowly."),
    ("choose", "c4", "A TLS server sends certificates. In a simple chain, keys and signatures grow "
                     "from 256 to 9,884 bytes."),
    ("choose", "c5", "A usual choice is ML-DSA. For long-life roots that sign rarely, consider SLH-DSA."),
    ("choose", "c6", "NIST also selected Falcon, as FN-DSA, for smaller signatures. We found no final standard yet."),
    ("choose", "c7", "The standards exist. In the next episode, we find old cryptography and replace it."),
]

# TTS only: the subtitles keep the written form.
SPOKEN = [
    ("ML-DSA-44", "M L D S A 44"),
    ("FIPS 204", "fips 2 oh 4"),
    ("FIPS 205", "fips 2 oh 5"),
    ("SP 800-208", "S P 800, 208"),
    ("Ed25519", "E D 2 5 5 1 9"),
    ("FORS", "force"),
    ("LMS", "L M S"),
    ("XMSS", "X M S S"),
    ("SL", "S L"),
    ("s1", "S one"),
    ("s2", "S two"),
    ("A times y", "ay times Y"),
    ("A times s1", "ay times S one"),
    ("A z minus c t", "ay Z, minus C T"),
    ("matrix A", "matrix ay"),
    ("128 s", "128 S"),
    ("128 f", "128 F"),
]

EXAMPLES = [
    {
        "title": "Fiat-Shamir with aborts, as a toy",
        "file": "ep7_fiat_shamir.py",
        "ran": True,
        "about": "The shape of ML-DSA with vectors of 4 integers and a challenge from 1 to 60 (TOY, not secure): sign "
                 "with rejection, verify, a changed message, the mean number of attempts, and a leak test. The test "
                 "averages z times c over 20,000 signatures. Without the rejection step it recovers the secret s1.",
    },
    {
        "title": "A Lamport one-time signature, and what reuse does",
        "file": "ep7_lamport.py",
        "ran": True,
        "about": "Sign and verify with SHA-256 only. Then sign more messages with the same key, count the secrets that "
                 "an attacker has seen, and forge a new message after six signatures. The keys come from a seeded "
                 "generator so that the run repeats.",
    },
    {
        "title": "A Merkle tree and an authentication path",
        "file": "ep7_merkle.py",
        "ran": True,
        "about": "Eight leaves, one root, a path of three hashes, a changed leaf that fails, the growth of one tree "
                 "with its height, and the layer shape of two SLH-DSA parameter sets (FIPS 205, table 2).",
    },
    {
        "title": "Real sizes and times: Ed25519, RSA, ML-DSA, SLH-DSA, Falcon",
        "file": "ep7_sizes.py",
        "ran": True,
        "about": "cryptography for Ed25519 and RSA, liboqs (oqs) for the post-quantum schemes. Median times on the "
                 "build machine; they change from run to run. liboqs is for experiments, not for production.",
    },
]

SOURCES = [
    {"label": "FIPS 204: Module-Lattice-Based Digital Signature Standard (ML-DSA)",
     "text": "NIST, 13 August 2024. Section 3.3 explains Fiat-Shamir with aborts; table 2 gives the sizes.",
     "url": "https://csrc.nist.gov/pubs/fips/204/final"},
    {"label": "FIPS 205: Stateless Hash-Based Digital Signature Standard (SLH-DSA)",
     "text": "NIST, 13 August 2024. Section 3 gives the overview (FORS, XMSS, hypertree); table 2 the parameter sets.",
     "url": "https://csrc.nist.gov/pubs/fips/205/final"},
    {"label": "Fiat-Shamir with aborts",
     "text": "Lyubashevsky, Fiat-Shamir with Aborts: Applications to Lattice and Factoring-Based Signatures, "
             "ASIACRYPT 2009.",
     "url": "https://doi.org/10.1007/978-3-642-10366-7_35"},
    {"label": "One-time signatures from a hash function",
     "text": "Lamport, Constructing Digital Signatures from a One Way Function, SRI report CSL-98, 1979.",
     "url": "https://www.microsoft.com/en-us/research/publication/constructing-digital-signatures-one-way-function/"},
    {"label": "Merkle trees",
     "text": "Merkle, A Certified Digital Signature, CRYPTO 1989.",
     "url": "https://doi.org/10.1007/0-387-34805-0_21"},
    {"label": "Stateful hash-based signatures: LMS and XMSS",
     "text": "NIST SP 800-208, 2020.",
     "url": "https://csrc.nist.gov/pubs/sp/800/208/final"},
    {"label": "Status of FN-DSA (Falcon) and of further signature candidates",
     "text": "NIST PQC project page, read 3 December 2026. Falcon is selected; no FIPS 206 text appeared on the pages "
             "read. NIST also evaluates more signature schemes (IR 8610, May 2026).",
     "url": "https://csrc.nist.gov/projects/post-quantum-cryptography"},
    {"label": "Practice: CryptoHack",
     "text": "Challenge categories Hash Functions and Lattices (only the category list was read for this series).",
     "url": "https://cryptohack.org/challenges/"},
    {"label": "Numbers on screen",
     "text": "Toy numbers come from the first three examples on this page. Sizes and times come from the fourth, on one "
             "Windows machine. The certificate chain count is 2 public keys and 3 signatures (server certificate, "
             "intermediate certificate, handshake signature), without any other certificate data. The advice on when "
             "to use SLH-DSA is a common engineering choice, not a rule of the standard.",
     "url": None},
]


def _module(name: str):
    """Import an example file (examples/ is not a package)."""
    spec = importlib.util.spec_from_file_location(name, EXAMPLES_DIR / f"{name}.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def _cached_output(file: str) -> str:
    """The same cache that build.py uses, so the scene and the code section show the same run."""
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
            raise RuntimeError(f"example {file} failed:\n{p.stderr}")
        cached = {"hash": h, "output": p.stdout.replace("\r\n", "\n").rstrip()}
        cf.parent.mkdir(parents=True, exist_ok=True)
        cf.write_text(json.dumps(cached, indent=1, ensure_ascii=False), encoding="utf-8")
    return cached["output"]


def _size_rows() -> list[dict]:
    rows = []
    for line in _cached_output("ep7_sizes.py").splitlines()[1:]:
        cells = [c.strip() for c in line.split("|")]
        if len(cells) != 6:
            continue
        rows.append({"name": cells[0], "pk": int(cells[1].replace(",", "").split()[0]),
                     "sig": int(cells[2].replace(",", "").split()[0]),
                     "keygen": float(cells[3]), "sign": float(cells[4]), "verify": float(cells[5])})
    return rows


# Every number that the scenes show. Nothing on screen is typed by hand.
@lru_cache(maxsize=None)
def nums() -> dict:
    fs = _module("ep7_fiat_shamir").run()
    lp = _module("ep7_lamport").run()
    mk = _module("ep7_merkle").run()
    rows = _size_rows()
    R = {x["name"]: x for x in rows}
    chain = lambda n: 2 * R[n]["pk"] + 3 * R[n]["sig"]                    # noqa: E731

    # the narration says these things: check them
    assert [round(v) for v in fs["leak_open"]] == fs["s1"], fs["leak_open"]
    assert [round(v) for v in fs["leak_safe"]] == [0, 0, 0, 0], fs["leak_safe"]
    assert fs["ok"] and not fs["tampered"]
    assert lp["sig_bytes"] == 8192 and lp["forged"] == {**lp["forged"], "after": 6, "tries": 4614, "ok": True}
    assert len(mk["path"]) == 3 and mk["ok"] and not mk["tampered"]
    assert [(s["set"], s["d"]) for s in mk["slh"]] == [("128s", 7), ("128f", 22)]
    assert mk["table"][3]["h"] == 63 and f"{mk['table'][3]['sigs']:.1e}" == "9.2e+18"   # on screen
    assert R["Ed25519"]["sig"] == 64 and (R["ML-DSA-44"]["sig"], R["ML-DSA-44"]["pk"]) == (2420, 1312)
    assert R["SLH-DSA-128s"]["pk"] == 32 and (R["SLH-DSA-128s"]["sig"], R["SLH-DSA-128f"]["sig"]) == (7856, 17088)
    assert chain("Ed25519") == 256 and chain("ML-DSA-44") == 9884
    assert R["Falcon-512"]["sig"] < R["ML-DSA-44"]["sig"]
    others = [x["sign"] for x in rows if x["name"] != "SLH-DSA-128s"]
    assert R["SLH-DSA-128s"]["sign"] > 3 * max(others)                    # "the small version signs slowly"
    assert R["SLH-DSA-128f"]["sign"] < R["SLH-DSA-128s"]["sign"] / 3      # "128f signs much faster"
    assert R["ML-DSA-44"]["sign"] < 10                                    # "It is still fast"

    return {
        "fs": fs, "lp": lp, "mk": mk, "rows": rows,
        "chain": {n: chain(n) for n in ("Ed25519", "ML-DSA-44", "SLH-DSA-128s")},
    }
