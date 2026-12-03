"""Episode 6 - ML-KEM (Post-quantum part): learning with errors, modules, the KEM, and the TLS hybrid."""
import importlib.util
import sys
from functools import lru_cache

from common import EXAMPLES as EXAMPLES_DIR


@lru_cache(maxsize=None)
def _load(name: str):
    """Import an example file (examples/ is not a package)."""
    if str(EXAMPLES_DIR) not in sys.path:
        sys.path.insert(0, str(EXAMPLES_DIR))
    spec = importlib.util.spec_from_file_location(name, EXAMPLES_DIR / f"{name}.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


# FIPS 203, Table 1 (decapsulation failure rate of ML-KEM-768 = 2 to this power)
FAIL_EXP_768 = -164.8


@lru_cache(maxsize=None)
def _facts() -> dict:
    no, toy, ring = _load("ep6_noise"), _load("ep6_toy_lwe"), _load("ep6_ring")
    A, s, e, clean, noisy = no.make()
    hits, trials = no.count()
    x = toy.demo()
    rates = {b: toy.failure_rate(b) for b in toy.BOUNDS}
    sets = {name: dict(zip(("k", "du", "dv"), p)) for name, p in ring.SETS.items()}
    for name, p in sets.items():
        p["ek"], p["dk"], p["ct"] = ring.sizes(p["k"], p["du"], p["dv"])
        assert (p["ek"], p["dk"], p["ct"]) == ring.TABLE3[name]
    hy = _load("ep6_hybrid").run()
    kem = _load("ep6_mlkem")
    from cryptography.hazmat.primitives.asymmetric import mlkem
    rt = kem.round_trip(mlkem.MLKEM768PrivateKey)
    return {
        "noise": {"q": no.Q, "n": no.N, "b": no.B, "A": A.tolist(), "s": s.tolist(), "e": e.tolist(),
                  "clean": clean.tolist(), "noisy": noisy.tolist(), "got_clean": no.solve_mod(A, clean),
                  "got_noisy": no.solve_mod(A, noisy), "hits": hits, "trials": trials},
        "toy": {"q": toy.Q, "half": toy.HALF, "s": x["s"].tolist(), "e": x["e"].tolist(), "A": x["A"].tolist(),
                "b": x["b"].tolist(), "r": x["r"].tolist(), "bit": x["bit"], "u": x["u"].tolist(), "v": x["v"],
                "noise": x["noise"], "us": x["us"], "d": x["d"], "out": x["out"],
                "bsum": int(x["r"] @ x["b"]) % toy.Q,
                "rates": [[b, round(rates[b] * 100, 1)] for b in toy.BOUNDS]},
        "ring": {"q": ring.Q, "n": ring.N, "a": ring.A_TOY, "b": ring.B_TOY,
                 "c": ring.centered(ring.mul(ring.A_TOY, ring.B_TOY)), "poly": ring.N * 12 // 8, "sets": sets},
        "kem": {**rt, "x25519": 32, "fail_exp": FAIL_EXP_768},
        "hybrid": hy,
    }


F = _facts()
NO, TOY, RING, KEM, HY = F["noise"], F["toy"], F["ring"], F["kem"], F["hybrid"]
S768 = RING["sets"]["ML-KEM-768"]
RATE = dict(TOY["rates"])

EPISODE = {
    "id": "ep6",
    "n": 6,
    "level": "Post-quantum",
    "title": "ML-KEM",
    "blurb": "A hard problem made of linear equations with small errors, a toy that encrypts one bit, the module "
             "structure of ML-KEM (FIPS 203), a real key exchange, and the hybrid that TLS uses.",
}

CHAPTERS = [
    ("noise", "Equations with noise"),
    ("toy", "A toy: one bit"),
    ("module", "Modules"),
    ("kem", "Key encapsulation"),
    ("hybrid", "The hybrid"),
]

SEGMENTS = [
    ("noise", "n1", "A large quantum computer with the Shor algorithm can break RSA and ECC."),
    ("noise", "n2", "So we need another hard problem: linear equations with small random errors."),
    ("noise", "n3", f"Start with no errors: {NO['n']} equations in {NO['n']} secret numbers, modulo {NO['q']}. "
                    "Gaussian elimination finds the secret at once."),
    ("noise", "n4", f"Now add a small error to each right side. Each error is from minus {NO['b']} to {NO['b']}."),
    ("noise", "n5", "The same method multiplies the errors by large numbers. "
                    f"Now none of the {NO['n']} values is correct."),
    ("noise", "n6", "This problem has a name: learning with errors. "
                    "For large sizes, we know no fast method, classical or quantum."),

    ("toy", "t1", "Here is a toy for one bit. It is far too small to be secure."),
    ("toy", "t2", "The private key is the vector s. The public key is a matrix A and the noisy results b."),
    ("toy", "t3", "To encrypt, pick a random set of rows. Add these rows of A, and call the sum u."),
    ("toy", "t4", "Add the same rows of b to get v. For a one, also add half of q."),
    ("toy", "t5", "The owner of s calculates v minus u times s. Only the small errors and the message remain."),
    ("toy", "t6", f"Near 0 means zero, and near half of q means one. Here, {TOY['d']} means one."),
    ("toy", "t8", f"The noise stops an attacker, but it must stay small. "
                  f"In this toy, an error range of 16 gives {RATE[16]:.0f} percent wrong bits."),

    ("module", "m1", "A secure version needs hundreds of secret numbers, and a plain matrix is then large."),
    ("module", "m2", f"So ML-KEM groups them into polynomials with {RING['n']} coefficients, modulo {RING['q']}."),
    ("module", "m3", "These polynomials follow one extra rule. In a small case with 4 coefficients, "
                     "x to the power 4 equals minus 1."),
    ("module", "m4", "A high power wraps around and changes its sign. The NTT makes these products fast."),
    ("module", "m5", "A vector of k polynomials lives in a module: hence, module lattice."),
    ("module", "m6", f"With k equal to {S768['k']}, ML-KEM-768 has {S768['k'] * RING['n']} small secret coefficients."),
    ("module", "m7", f"The public key holds {S768['k']} polynomials and a 32 byte seed for the matrix. "
                     f"That makes {S768['ek']} bytes."),

    ("kem", "k1", "ML-KEM is a key encapsulation mechanism: it creates a shared secret."),
    ("kem", "k2", "Alice generates two keys. The encapsulation key goes to Bob. The decapsulation key stays private."),
    ("kem", "k3", f"Bob encapsulates with the public key. The result is a ciphertext and a {KEM['secret']} byte secret."),
    ("kem", "k4", "Alice decapsulates the ciphertext and gets the same secret. "
                  "Then AES-GCM from episode one protects the data."),
    ("kem", "k5", "Change one bit of the ciphertext, and no error appears. "
                  "Alice gets a different secret that looks random."),
    ("kem", "k6", "Inside, decapsulation encrypts the result again and compares. "
                  "This idea is the Fujisaki-Okamoto transform."),
    ("kem", "k8", f"NIST recommends ML-KEM-768 as the default. Its ciphertext has {KEM['ct']} bytes, "
                  f"and an X25519 share has {KEM['x25519']}."),

    ("hybrid", "y1", "Lattice cryptography has a shorter history than elliptic curves, so TLS can use both."),
    ("hybrid", "y2", f"In the TLS group X25519MLKEM768, the client sends an ML-KEM key and an X25519 share: "
                     f"{HY['client_share']} bytes."),
    ("hybrid", "y3", f"The server returns an ML-KEM ciphertext and its X25519 share: {HY['server_share']} bytes."),
    ("hybrid", "y4", f"Each side joins the two secrets, with the ML-KEM part first. "
                     f"TLS derives its keys from these {HY['secret']} bytes."),
    ("hybrid", "y5", "An attacker must break both parts. So traffic from today stays safe if one part holds."),
    ("hybrid", "y6", "But ML-KEM only agrees on a key. It does not sign, so it cannot prove who you talk to."),
    ("hybrid", "y7", "Next episode: the signatures ML-DSA and SLH-DSA."),
]

# TTS only: the subtitles keep the written form.
SPOKEN = [
    ("Fujisaki-Okamoto", "Foo jee sah kee, Oh kah moh toe"),
    ("matrix A", "matrix ay"),
    ("rows of A", "rows of ay"),
    ("NTT", "N T T"),
    ("3329", "thirty three twenty nine"),
    ("1184", "eleven hundred eighty four"),
    ("1216", "twelve hundred sixteen"),
    ("1120", "eleven hundred twenty"),
    ("1088", "ten hundred eighty eight"),
]

EXAMPLES = [
    {
        "title": "Equations with and without noise",
        "file": "ep6_noise.py",
        "ran": True,
        "about": "4 linear equations in 4 secret numbers modulo 97. Gaussian elimination recovers the secret from exact "
                 "equations. With an error from -2 to 2 on each right side, it returns unrelated values. Then the same "
                 "test on many random systems. Toy numbers, not secure.",
    },
    {
        "title": "Toy encryption of one bit from learning with errors",
        "file": "ep6_toy_lwe.py",
        "ran": True,
        "about": "A Regev-style scheme with 3 secret values: key generation, one encryption, one decryption, and the "
                 "share of wrong bits when the error range grows. TOY, NOT SECURE, and not ML-KEM.",
    },
    {
        "title": "The ring and the sizes of ML-KEM",
        "file": "ep6_ring.py",
        "ran": True,
        "about": "One multiplication with the wrap-around rule (4 coefficients instead of 256), and the key and "
                 "ciphertext sizes of the three parameter sets from their formulas, checked against FIPS 203 Table 3.",
    },
    {
        "title": "A real ML-KEM round trip",
        "file": "ep6_mlkem.py",
        "ran": True,
        "about": "ML-KEM-768 and ML-KEM-1024 with the `cryptography` package: sizes, the shared secret, one flipped "
                 "ciphertext bit, and median times on the build machine, next to X25519. Times depend on the computer.",
    },
    {
        "title": "Hybrid: X25519 + ML-KEM-768",
        "file": "ep6_hybrid.py",
        "ran": True,
        "about": "Both shares and the joined 64-byte secret in the byte order of the TLS group X25519MLKEM768 "
                 "(ML-KEM first). The key derivation after that is a simple HKDF, not the TLS 1.3 key schedule.",
    },
]

SOURCES = [
    {"label": "ML-KEM standard: the problem, the algorithms, sizes and failure rates",
     "text": "NIST FIPS 203, Module-Lattice-Based Key-Encapsulation Mechanism Standard, 13 August 2024.",
     "url": "https://csrc.nist.gov/pubs/fips/203/final"},
    {"label": "Learning with errors",
     "text": "Oded Regev, On lattices, learning with errors, random linear codes, and cryptography. STOC 2005; "
             "Journal of the ACM 2009. The one-bit toy follows the idea of that scheme.",
     "url": "https://doi.org/10.1145/1568318.1568324"},
    {"label": "The transform from encryption to a KEM",
     "text": "Fujisaki and Okamoto, Journal of Cryptology 2013; Hofheinz, Hoevelmanns, Kiltz, TCC 2017.",
     "url": "https://eprint.iacr.org/2017/604"},
    {"label": "Hybrid key agreement in TLS 1.3",
     "text": "RFC 10024, August 2026: X25519MLKEM768 share sizes, order and shared secret.",
     "url": "https://www.rfc-editor.org/info/rfc10024"},
    {"label": "ML-KEM-768 as the default; transition dates",
     "text": "NIST IR 8547, Transition to Post-Quantum Cryptography Standards, October 2026.",
     "url": "https://csrc.nist.gov/pubs/ir/8547/final"},
    {"label": "Practise lattices",
     "text": "CryptoHack, challenge category Lattices (only the category list was read for this series).",
     "url": "https://cryptohack.org/challenges/"},
    {"label": "Numbers on screen",
     "text": "The toy numbers come from the examples on this page and are far too small for security. Sizes follow "
             "FIPS 203. Times are measurements on the build machine only.",
     "url": None},
]


# Every number that the scenes show. Nothing on screen is typed by hand.
def nums() -> dict:
    # the narration says these facts: check them
    assert NO["n"] == 4 and NO["q"] == 97 and NO["b"] == 2
    assert NO["got_clean"] == NO["s"]
    assert not any(a == b for a, b in zip(NO["got_noisy"], NO["s"]))
    assert NO["hits"] < NO["trials"] * 0.01
    assert TOY["bit"] == 1 and TOY["out"] == 1 and abs(TOY["d"] - TOY["half"]) < TOY["q"] / 4
    assert (TOY["bsum"] + TOY["half"]) % TOY["q"] == TOY["v"]
    assert 13.5 <= RATE[16] < 14.5
    assert RING["c"] == [-2, 1, 0, 0] and S768["k"] == 3 and S768["ek"] == 1184
    assert KEM["same"] and not KEM["tampered_same"] and KEM["secret"] == 32
    assert KEM["ek"] == 1184 and KEM["ct"] == 1088
    assert HY["client_share"] == 1216 and HY["server_share"] == 1120 and HY["secret"] == 64
    assert HY["same"] and not HY["x_only_works"] and not HY["kem_only_works"]
    return F
