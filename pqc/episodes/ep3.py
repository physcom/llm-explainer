"""Episode 3 - Signatures, PKI and TLS (Classical part)."""
import hashlib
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


def _toy() -> dict:
    sg = _load("ep3_sign")
    s = sg.toy_sign(sg.MSG)
    return {"p": sg.P, "q": sg.Q, "n": sg.N, "e": sg.E, "d": sg.D, "h": sg.toy_hash(sg.MSG),
            "s": s, "back": pow(s, sg.E, sg.N), "h_bad": sg.toy_hash(sg.BAD),
            "msg": sg.MSG.decode(), "bad": sg.BAD.decode()}


def _hash() -> dict:
    hh = _load("ep3_hash")
    a, b = hh.sha(hh.A), hh.sha(hh.B)
    mean, low, high = hh.trials()
    diff = [(x ^ y) >> (7 - i) & 1 for x, y in zip(a, b) for i in range(8)]
    return {"a": hh.A.decode(), "b": hh.B.decode(), "ha": a.hex(), "hb": b.hex(),
            "in_bits": hh.bits_different(hh.A, hh.B), "out_bits": hh.bits_different(a, b), "diff": diff,
            "mean": f"{mean:.1f}", "low": low, "high": high, "size": len(a)}


TOY, HS = _toy(), _hash()

EPISODE = {
    "id": "ep3",
    "n": 3,
    "level": "Classical",
    "title": "Signatures, PKI and TLS",
    "blurb": "How do you know who is on the other side? Hash functions, digital signatures, certificate chains, and the "
             "TLS 1.3 handshake, run for real in memory. Then: which parts a quantum computer could break.",
}

CHAPTERS = [
    ("hash", "Fingerprints"),
    ("sign", "Digital signatures"),
    ("pki", "Certificates and PKI"),
    ("tls", "The TLS handshake"),
    ("exposed", "What a quantum computer breaks"),
]

SEGMENTS = [
    ("hash", "k1", "In the last episode, two people agreed on a key. But who was on the other side?"),
    ("hash", "k2", "To prove who sent a message, we use two tools. The first tool is a hash function."),
    ("hash", "k3", f"A hash function turns any message into a short fingerprint. SHA-256 always gives {HS['size']} bytes."),
    ("hash", "k4", "Compare two messages: pay Bob 10 euros, or pay Bob 90 euros. Only one input bit is different."),
    ("hash", "k5", f"But {HS['out_bits']} of the 256 output bits change. In 2,000 random trials, the mean is {HS['mean']}."),
    ("hash", "k6", "A secure hash is hard to reverse. And nobody knows two messages with the same SHA-256 value."),

    ("sign", "s1", "The second tool is a key pair. The private key makes a signature, and the public key checks it."),
    ("sign", "s2", f"Here is a toy with small RSA numbers. Reduce the hash modulo {TOY['n']}, and we get {TOY['h']}."),
    ("sign", "s3", f"Raise this number to the private power d. The signature is {TOY['s']}."),
    ("sign", "s4", f"Anyone can raise the signature to the public power e. The result is {TOY['back']}, so it is valid."),
    ("sign", "s5", f"Change 10 euros to 90, and the hash gives {TOY['h_bad']}. Now the check fails."),
    ("sign", "s6", "Real RSA adds padding and uses large keys. Ed25519 uses elliptic curves, with a 64 byte signature."),
    ("sign", "s7", "A valid signature proves that the holder of the private key signed exactly this message."),

    ("pki", "p1", "But whose public key is it? An attacker can send a different key with the name of your bank."),
    ("pki", "p2", "A certificate holds a name, a public key and an end date. An authority signs all of them."),
    ("pki", "p3", "Your computer trusts a list of root authorities. A root signs an intermediate, "
                  "and the intermediate signs the server."),
    ("pki", "p4", "Verify each signature with the key one level up. The chain must end at a trusted root."),
    ("pki", "p5", "The name must match, and the date must be valid. Our verifier rejects five bad cases."),
    ("pki", "p6", "Authorities can also revoke certificates. All these parts make the public key infrastructure, or PKI."),

    ("tls", "t1", "TLS 1.3 protects HTTPS, and it starts with a handshake."),
    ("tls", "t2", "The client sends a ClientHello. It lists key exchange groups and carries key shares."),
    ("tls", "t3", "The server selects a group and returns its share. Now both sides have the same secret."),
    ("tls", "t4", "The server sends its certificate chain. It signs the handshake to prove that it holds the private key."),
    ("tls", "t5", "Both sides derive symmetric keys. Then a cipher such as AES protects the data."),
    ("tls", "t6", "Our real handshake in Python selected X25519MLKEM768. This hybrid joins an elliptic curve with ML-KEM."),
    ("tls", "t7", "The client share is 1,216 bytes, and the server share is 1,120. A classical X25519 share is 32 bytes."),

    ("exposed", "x1", "No quantum computer can do it today. But a large one could break RSA, elliptic curves and Diffie-Hellman."),
    ("exposed", "x2", "An attacker can record traffic now and decrypt it later. The hybrid key exchange protects against that."),
    ("exposed", "x3", "But our test certificate still uses ECDSA, a classical signature algorithm."),
    ("exposed", "x4", "Root keys stay valid for many years. So the change of signatures cannot wait."),
    ("exposed", "x5", "Known quantum attacks do not break AES or SHA-256. They only reduce the safety margin."),
    ("exposed", "x6", "Public key methods rest on hard math problems. In the next episode, we meet a different kind of computer."),
]

# TTS only: the subtitles keep the written form.
SPOKEN = [
    ("ClientHello", "client hello"),
    ("Ed25519", "E D 2 5 5 1 9"),
    ("ML-KEM", "M L kem"),
    ("TLS 1.3", "T L S one point three"),
    ("1,216", "twelve hundred sixteen"),
    ("1,120", "eleven hundred twenty"),
    ("2,000", "two thousand"),
    ("3233", "thirty two thirty three"),
    ("2201", "twenty two oh one"),
]

EXAMPLES = [
    {
        "title": "SHA-256: one bit in, half of the bits out",
        "file": "ep3_hash.py",
        "ran": True,
        "about": "Two messages that differ in one input bit give very different SHA-256 values. Then 2,000 random "
                 "one-bit flips (fixed seed) measure how many output bits change.",
    },
    {
        "title": "Sign and verify: toy RSA, Ed25519, ECDSA",
        "file": "ep3_sign.py",
        "ran": True,
        "about": "First a textbook RSA signature with tiny numbers and no padding (not secure; it only shows the "
                 "arithmetic). Then real Ed25519 and ECDSA signatures with the cryptography library, and the cases "
                 "that must fail. The demo keys are derived from fixed text so that the output repeats: never do "
                 "that with a real key.",
    },
    {
        "title": "A certificate chain and what a verifier rejects",
        "file": "ep3_chain.py",
        "ran": True,
        "about": "Builds a demo root, intermediate and server certificate, then asks the cryptography X.509 verifier "
                 "to check them at a fixed date. One case is correct; five must be rejected. This verifier does not "
                 "check revocation.",
    },
    {
        "title": "A real TLS 1.3 handshake in memory",
        "file": "ep3_tls.py",
        "ran": True,
        "about": "Client and server run in one Python process and exchange bytes through memory buffers, so there is "
                 "no network. The code reads the two unencrypted hello messages and lists the key exchange groups "
                 "and share sizes. The group depends on the OpenSSL version of your Python: the hybrid default "
                 "needs OpenSSL 3.5 or later.",
    },
]

SOURCES = [
    {"label": "SHA-256", "text": "NIST FIPS 180-4, Secure Hash Standard.",
     "url": "https://csrc.nist.gov/pubs/fips/180-4/upd1/final"},
    {"label": "Digital signatures: RSA, ECDSA, EdDSA", "text": "NIST FIPS 186-5, Digital Signature Standard.",
     "url": "https://csrc.nist.gov/pubs/fips/186-5/final"},
    {"label": "Ed25519", "text": "RFC 8032, Edwards-Curve Digital Signature Algorithm (EdDSA).",
     "url": "https://www.rfc-editor.org/rfc/rfc8032"},
    {"label": "Certificates, chains and revocation lists", "text": "RFC 5280, Internet X.509 PKI Certificate and CRL Profile.",
     "url": "https://www.rfc-editor.org/rfc/rfc5280"},
    {"label": "The TLS 1.3 handshake", "text": "RFC 9846, The Transport Layer Security (TLS) Protocol Version 1.3 (July 2026; it replaces RFC 8446).",
     "url": "https://www.rfc-editor.org/info/rfc9846"},
    {"label": "Hybrid key agreement X25519MLKEM768 and its share sizes",
     "text": "RFC 10024 (August 2026), Post-Quantum Traditional Hybrid Key Agreement Mechanisms for TLS 1.3.",
     "url": "https://datatracker.ietf.org/doc/rfc10024/"},
    {"label": "Which algorithms are quantum-vulnerable, and harvest now, decrypt later",
     "text": "NIST IR 8547, Transition to Post-Quantum Cryptography Standards (October 2026).",
     "url": "https://csrc.nist.gov/pubs/ir/8547/final"},
    {"label": "Practise", "text": "CryptoHack challenge categories: Hash Functions and Crypto on the Web.",
     "url": "https://cryptohack.org"},
    {"label": "Numbers on screen",
     "text": "Every number comes from the four examples on this page. The toy RSA numbers are not secure. The demo "
             "certificates are made by the examples; they are not real authorities.",
     "url": None},
]


# Every number that the scenes show. Nothing on screen is typed by hand.
def nums() -> dict:
    ch = _load("ep3_chain")
    tls = _load("ep3_tls")
    chain = ch.build_chain()
    cases = ch.cases()
    run = tls.handshake()
    old = tls.handshake(client_curve="prime256v1")

    certs = [{"subject": chain[k].subject.rfc4514_string()[3:], "issuer": chain[k].issuer.rfc4514_string()[3:],
              "until": f"{chain[k].not_valid_after_utc:%Y-%m-%d}"} for k in ("root", "inter", "leaf")]

    sg = _load("ep3_sign")
    ed = sg.ed25519.Ed25519PrivateKey.from_private_bytes(hashlib.sha256(b"demo key").digest())
    sig = ed.sign(sg.MSG)

    # the narration says these values: check them
    assert HS["size"] == 32 and HS["in_bits"] == 1 and abs(float(HS["mean"]) - 128) < 2
    assert TOY["back"] == TOY["h"] != TOY["h_bad"]
    assert len(sig) == 64
    assert [r.startswith("trusted") for _, r in cases] == [True, False, False, False, False, False]
    assert run["version"] == "TLSv1.3" and run["server_share"] == ("X25519MLKEM768", 1120)
    assert dict(run["client_shares"]) == {"X25519MLKEM768": 1216, "x25519": 32}

    return {
        "hash": HS,
        "toy": TOY,
        "ed": {"sig": len(sig), "pub": len(ed.public_key().public_bytes_raw()), "hex": sig.hex()},
        "certs": certs,
        "cases": [{"case": c, "result": r} for c, r in cases],
        "tls": {"hello": run["hello_bytes"], "shares": run["client_shares"], "server": run["server_share"],
                "version": run["version"].replace("v", " "), "cipher": run["cipher"], "openssl": tls.ssl.OPENSSL_VERSION,
                "supported": run["supported"][:4], "old": old["server_share"]},
    }
