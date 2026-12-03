"""Crypto-agility in a few lines: the application never names an algorithm, a policy does.

A registry maps an algorithm identifier to key generation, sign and verify. The envelope carries the identifier,
and the identifier is inside the signed bytes. A change of policy moves the system to ML-DSA (FIPS 204) with no
change in the application code. A teaching sketch: no key storage, no certificates, not a production design.
"""
import base64

from cryptography.exceptions import InvalidSignature
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.asymmetric import ed25519, mldsa, padding, rsa

PSS = padding.PSS(mgf=padding.MGF1(hashes.SHA256()), salt_length=32)


class One:
    """One signature algorithm behind a common interface."""

    def __init__(self, key, extra=()):
        self.key, self.public, self.extra = key, key.public_key(), extra

    def sign(self, data: bytes) -> bytes:
        return self.key.sign(data, *self.extra)

    def verify(self, signature: bytes, data: bytes) -> None:
        self.public.verify(signature, data, *self.extra)


class Both:
    """Hybrid: two signatures, and BOTH must verify. (A sketch, not a standard composite format.)"""

    def __init__(self, a: One, b: One):
        self.a, self.b = a, b

    def sign(self, data: bytes) -> bytes:
        first = self.a.sign(data)
        return len(first).to_bytes(2, "big") + first + self.b.sign(data)

    def verify(self, signature: bytes, data: bytes) -> None:
        n = int.from_bytes(signature[:2], "big")
        self.a.verify(signature[2:2 + n], data)
        self.b.verify(signature[2 + n:], data)


ed = One(ed25519.Ed25519PrivateKey.generate())
ml = One(mldsa.MLDSA65PrivateKey.generate())
REGISTRY = {
    "rsa-pss-3072": One(rsa.generate_private_key(public_exponent=65537, key_size=3072), (PSS, hashes.SHA256())),
    "ed25519": ed,
    "ml-dsa-65": ml,
    "ed25519+ml-dsa-65": Both(ed, ml),
}


# ---- application code: no algorithm name appears below this line, except in the policies ----
def sign(policy: dict, message: bytes) -> dict:
    name = policy["sign_with"]
    signature = REGISTRY[name].sign(name.encode() + b"\x00" + message)
    return {"alg": name, "msg": message, "sig": signature}


def verify(policy: dict, env: dict) -> str:
    if env["alg"] not in policy["accept"]:
        return "REJECTED: policy does not accept this algorithm"
    try:
        REGISTRY[env["alg"]].verify(env["sig"], env["alg"].encode() + b"\x00" + env["msg"])
    except (InvalidSignature, KeyError, ValueError):
        return "REJECTED: bad signature"
    return "ok"


POLICIES = [
    ("today", {"sign_with": "ed25519", "accept": ["ed25519"]}),
    ("transition", {"sign_with": "ed25519+ml-dsa-65", "accept": ["ed25519", "ed25519+ml-dsa-65"]}),
    ("after", {"sign_with": "ml-dsa-65", "accept": ["ed25519+ml-dsa-65", "ml-dsa-65"]}),
]
OLD_FIELD = 512      # bytes: a signature field that somebody sized for the old algorithms


def run() -> dict:
    sizes = {name: len(sign({"sign_with": name}, b"hello")["sig"]) for name in REGISTRY}
    old = sign(POLICIES[0][1], b"invoice 17")
    steps = []
    for label, policy in POLICIES:
        env = sign(policy, b"invoice 18")
        steps.append({"policy": label, "signs": env["alg"], "bytes": len(env["sig"]),
                      "new": verify(policy, env), "old": verify(policy, old)})
    hybrid = sign(POLICIES[1][1], b"invoice 19")
    relabel = dict(hybrid, alg="ed25519", sig=hybrid["sig"][2:66])        # attacker strips the ML-DSA half
    return {"sizes": sizes, "steps": steps, "old_field": OLD_FIELD,
            "fits": {n: s <= OLD_FIELD for n, s in sizes.items()},
            "downgrade": verify(POLICIES[1][1], relabel)}


if __name__ == "__main__":
    res = run()
    print("signature size per algorithm identifier (and: does it fit an old 512-byte field?)")
    for name, size in res["sizes"].items():
        print(f"  {name:18} {size:>5} bytes   {'fits' if res['fits'][name] else 'DOES NOT FIT'}")
    print("\nsame application code, three policies")
    for s in res["steps"]:
        print(f"  {s['policy']:10} signs with {s['signs']:18} new document: {s['new']}\n"
              f"  {'':10} old ed25519 document: {s['old']}")
    print(f"\nstrip the ML-DSA half and relabel as ed25519: {res['downgrade']}")
