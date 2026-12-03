"""Episode 2 - Two keys: RSA and ECC (Classical part)."""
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


EPISODE = {
    "id": "ep2",
    "n": 2,
    "level": "Classical",
    "title": "Two keys: RSA and ECC",
    "blurb": "How two people who never met agree on a secret: modular arithmetic, Diffie-Hellman, RSA, elliptic curves, "
             "real key sizes, and the hard problems under all of them. All small numbers are toys.",
}

CHAPTERS = [
    ("exchange", "Agree on a secret"),
    ("rsa", "RSA"),
    ("curve", "Elliptic curves"),
    ("sizes", "Real key sizes"),
    ("hard", "The hard problems"),
]

SEGMENTS = [
    ("exchange", "x1", "In the last episode, AES used one secret key. But how do two people agree on that key?"),
    ("exchange", "x2", "Alice and Bob never met, and Eve reads every message. "
                       "Public key cryptography solves this: each person has a public key and a private key."),
    ("exchange", "x3", "The tool is arithmetic mod 23: a clock where 0 comes after 22."),
    ("exchange", "x4", "Diffie and Hellman published this exchange in 1976. Everyone knows a prime, 23, and a base, 5."),
    ("exchange", "x5", "Alice keeps 6 secret, and sends 5 to the power 6, mod 23: that is 8. Bob keeps 15, and sends 19."),
    ("exchange", "x6", "Alice raises 19 to the power 6. Bob raises 8 to the power 15. Both get 2."),
    ("exchange", "x7", "Eve must solve a discrete logarithm. With thousands of bits, no known classical method is fast enough."),

    ("rsa", "r1", "RSA is different. Everyone can encrypt with the public key, but only the private key decrypts."),
    ("rsa", "r2", "Pick two secret primes, here 61 and 53. Their product, 3233, is public, with an exponent e of 17."),
    ("rsa", "r3", "The private key d is the inverse of e, modulo 60 times 52. Here, d is 2753."),
    ("rsa", "r4", "To encrypt 65, raise it to the power 17, mod 3233, and get 2790. The power d brings 65 back."),
    ("rsa", "r5", "An attacker who finds the two primes can compute d. For 3233, our code needs 26 divisions."),
    ("rsa", "r6", "This textbook form is not safe, because equal messages give equal results. "
                  "Real RSA adds random padding, named OAEP."),

    ("curve", "c1", "Elliptic curves give smaller keys. A curve holds the points of a cubic equation."),
    ("curve", "c2", "We can add two points. Draw a line through them, find the third point on the curve, and mirror it."),
    ("curve", "c3", "In cryptography, the numbers are modulo a prime. "
                    "The smooth line becomes separate dots, but the formulas still work."),
    ("curve", "c4", "On our toy curve, add the point G again and again. The walk visits all 18 dots, then zero."),
    ("curve", "c5", "Alice picks the secret 3 and publishes 3 G. Bob picks 9 and publishes 9 G."),
    ("curve", "c6", "Each side multiplies the other public point by its own secret. Both get the point 13, 7."),
    ("curve", "c7", "Double and add computes 13 G with only 5 operations. On a large curve, the way back is hard."),

    ("sizes", "s1", "Real keys are large. NIST rates RSA with 3072 bits at 128-bit strength. "
                    "A curve needs only 256 bits."),
    ("sizes", "s2", "In bytes, an RSA modulus of that size has 384. An X25519 public key has only 32."),
    ("sizes", "s3", "Why? Clever methods can factor large numbers. Good curves have no known shortcut of that kind."),
    ("sizes", "s4", "Public key math is slow, so it only agrees on a key. In our code, X25519 gives both sides one AES key."),

    ("hard", "h1", "RSA rests on factors. Diffie-Hellman and curves rest on the discrete logarithm. Each is easy one way only."),
    ("hard", "h2", "Small numbers fall fast: a 48-bit product needs about 6 million divisions. "
                   "In 2020, researchers factored an 829-bit number."),
    ("hard", "h3", "Nobody can prove these problems hard. Episode five shows a quantum attack on all of them."),
    ("hard", "h4", "One gap remains today. A key exchange does not prove who is there, so Mallory can stand in the middle."),
    ("hard", "h5", "Next: signatures, certificates and TLS, which prove identity."),
]

# TTS only: the subtitles keep the written form.
SPOKEN = [
    ("OAEP", "O A E P"),
    ("3 G", "3, G"),
    ("9 G", "9, G"),
    ("13 G", "13, G"),
]

EXAMPLES = [
    {
        "title": "Toy Diffie-Hellman, an eavesdropper and a man in the middle",
        "file": "ep2_diffie_hellman.py",
        "ran": True,
        "about": "The exchange with p = 23 and g = 5. Eve tries every exponent, then the same search runs with larger "
                 "primes. Last, Mallory swaps both public values and holds one key with each side. "
                 "Toy numbers, not secure.",
    },
    {
        "title": "Textbook RSA, then broken by factoring",
        "file": "ep2_toy_rsa.py",
        "ran": True,
        "about": "RSA with the primes 61 and 53: key pair, encryption, decryption, and an attacker who factors n by trial "
                 "division. The last table shows the cost of this naive method as n grows. Real attacks use much better "
                 "methods. Toy numbers, no padding, not secure.",
    },
    {
        "title": "Point addition on a very small curve",
        "file": "ep2_toy_curve.py",
        "ran": True,
        "about": "The curve y² = x³ + 2x + 2 (mod 17) with G = (5, 1): all multiples of G, a key exchange (elliptic curve "
                 "Diffie-Hellman), an attacker who walks the multiples, and double-and-add. Toy curve, not secure.",
    },
    {
        "title": "Real key sizes and real key agreement",
        "file": "ep2_real_keys.py",
        "ran": True,
        "about": "The cryptography library: public key sizes for RSA-3072, P-256 and X25519, an X25519 exchange that "
                 "derives an AES key with HKDF, and RSA-OAEP around a 32-byte key. Keys are random on each run.",
    },
]

SOURCES = [
    {"label": "Diffie-Hellman key exchange",
     "text": "Diffie and Hellman 1976, New Directions in Cryptography, IEEE Trans. Information Theory IT-22(6).",
     "url": "https://ee.stanford.edu/~hellman/publications/24.pdf"},
    {"label": "RSA",
     "text": "Rivest, Shamir, Adleman 1978, A Method for Obtaining Digital Signatures and Public-Key Cryptosystems, "
             "Communications of the ACM. Today's form with OAEP padding: RFC 8017 (PKCS #1 v2.2).",
     "url": "https://www.rfc-editor.org/rfc/rfc8017"},
    {"label": "Elliptic curve cryptography",
     "text": "Miller 1985 (CRYPTO '85) and Koblitz 1987 (Mathematics of Computation 48); the formulas are in RFC 6090.",
     "url": "https://www.rfc-editor.org/rfc/rfc6090"},
    {"label": "Curve25519 and X25519",
     "text": "RFC 7748, Elliptic Curves for Security, 2016.",
     "url": "https://www.rfc-editor.org/rfc/rfc7748"},
    {"label": "Comparable security strengths",
     "text": "NIST SP 800-57 Part 1 Rev. 5, table 2: 128-bit strength is RSA 3072 bits or a curve of 256 to 383 bits. "
             "The table says that quantum computing changes these estimates.",
     "url": "https://doi.org/10.6028/NIST.SP.800-57pt1r5"},
    {"label": "Factoring record cited here",
     "text": "RSA-250 (829 bits), February 2020: Boudot, Gaudry, Guillevic, Heninger, Thomé, Zimmermann, with the number "
             "field sieve. A later record may exist.",
     "url": "https://members.loria.fr/PZimmermann/records/factor.html"},
    {"label": "Quantum status of these schemes",
     "text": "NIST IR 8547 (2026): quantum-vulnerable public-key cryptography is deprecated after 2030 and disallowed "
             "after 2035 under NIST standards. Episode 8 covers the migration.",
     "url": "https://csrc.nist.gov/pubs/ir/8547/final"},
    {"label": "Practice",
     "text": "CryptoHack courses Modular Arithmetic, Public-Key Cryptography and Elliptic Curves; challenge categories "
             "RSA, Diffie-Hellman and Elliptic Curves.",
     "url": "https://cryptohack.org"},
    {"label": "Numbers on screen",
     "text": "Toy values come from the examples on this page. Mod 23, mod 3233 and the curve mod 17 are far too small "
             "to protect anything. The smooth curve drawing is an illustration over ordinary numbers.",
     "url": None},
]


# Every number that the scenes show. Nothing on screen is typed by hand, except the published values in "published".
@lru_cache(maxsize=None)
def nums() -> dict:
    dh = _load("ep2_diffie_hellman")
    rs = _load("ep2_toy_rsa")
    cv = _load("ep2_toy_curve")
    real = _load("ep2_real_keys")

    A, B = dh.public(dh.A_SECRET), dh.public(dh.B_SECRET)
    s = dh.shared(B, dh.A_SECRET)
    M = dh.public(dh.M_SECRET)
    searches = []
    for p, secret in [(1_009, 700), (100_003, 70_000), (10_000_019, 7_000_000)]:
        g = dh.generator(p)
        searches.append({"p": p, "steps": dh.discrete_log(pow(g, secret, p), p, g)[1]})

    n, phi, d = rs.keys()
    c = pow(rs.MESSAGE, rs.E, n)
    p, q, steps = rs.factor(n)
    growth = rs.growth()

    walk = cv.multiples()
    pub_a = cv.multiply(cv.A_SECRET, cv.G)[0]
    pub_b = cv.multiply(cv.B_SECRET, cv.G)[0]
    key = cv.multiply(cv.A_SECRET, pub_b)[0]
    ops13 = cv.multiply(13, cv.G)[1]
    sizes = real.sizes()

    # the narration says these numbers: check them
    assert (dh.P, dh.G, dh.A_SECRET, dh.B_SECRET, A, B, s) == (23, 5, 6, 15, 8, 19, 2)
    assert dh.shared(A, dh.B_SECRET) == s
    assert (rs.P, rs.Q, rs.E, rs.MESSAGE, n, phi, d, c) == (61, 53, 17, 65, 3233, 3120, 2753, 2790)
    assert pow(c, d, n) == 65 and steps == 26 and (rs.P - 1, rs.Q - 1) == (60, 52)
    assert len(cv.points()) == 18 == len(walk) and (cv.A_SECRET, cv.B_SECRET) == (3, 9)
    assert key == (13, 7) == cv.multiply(cv.B_SECRET, pub_a)[0] and ops13 == 5
    assert sizes["rsa_bits"] == 3072 and sizes["rsa_modulus"] == 384 and sizes["x25519"] == 32
    assert growth[-1]["n_bits"] == 48 and 5.5e6 < growth[-1]["steps"] < 6.5e6

    return {
        "dh": {"p": dh.P, "g": dh.G, "a": dh.A_SECRET, "b": dh.B_SECRET, "A": A, "B": B, "s": s,
               "searches": searches, "M": M,
               "ka": dh.shared(M, dh.A_SECRET), "kb": dh.shared(M, dh.B_SECRET)},
        "rsa": {"p": rs.P, "q": rs.Q, "e": rs.E, "n": n, "phi": phi, "d": d, "m": rs.MESSAGE, "c": c,
                "steps": steps, "found": [p, q], "growth": growth},
        "curve": {"p": cv.P, "a": cv.A, "b": cv.B, "walk": [list(pt) for pt in walk],
                  "sa": cv.A_SECRET, "sb": cv.B_SECRET, "pubA": list(pub_a), "pubB": list(pub_b),
                  "key": list(key), "ops13": ops13},
        "sizes": sizes,
        # published values, with their sources in SOURCES
        "published": {
            "strength": [[112, 2048, "224–255"], [128, 3072, "256–383"], [192, 7680, "384–511"], [256, 15360, "512+"]],
            "record_bits": 829, "record_year": 2020,
        },
    }
