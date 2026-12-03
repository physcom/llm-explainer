"""Digital signatures: a toy RSA signature, then real Ed25519 and ECDSA."""
import hashlib

from cryptography.exceptions import InvalidSignature
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.asymmetric import ec, ed25519

MSG = b"Pay Bob 10 euros"
BAD = b"Pay Bob 90 euros"

# ---- toy RSA signature: textbook numbers, NOT secure (no padding, tiny key) ----
P, Q, E = 61, 53, 17
N = P * Q
D = pow(E, -1, (P - 1) * (Q - 1))


def toy_hash(msg: bytes) -> int:
    return int.from_bytes(hashlib.sha256(msg).digest(), "big") % N


def toy_sign(msg: bytes) -> int:
    return pow(toy_hash(msg), D, N)             # needs the private number D


def toy_verify(msg: bytes, sig: int) -> bool:
    return pow(sig, E, N) == toy_hash(msg)      # needs only the public (N, E)


def check(public_key, sig: bytes, msg: bytes, *args) -> str:
    try:
        public_key.verify(sig, msg, *args)
        return "valid"
    except InvalidSignature:
        return "INVALID"


if __name__ == "__main__":
    print(f"toy RSA (not secure): public n={N}, e={E}; private d={D}")
    s = toy_sign(MSG)
    print(f"  hash mod n = {toy_hash(MSG)}, signature = hash^d mod n = {s}")
    print(f"  signature^e mod n = {pow(s, E, N)}  -> {'valid' if toy_verify(MSG, s) else 'INVALID'}")
    print(f"  changed message: hash mod n = {toy_hash(BAD)} -> {'valid' if toy_verify(BAD, s) else 'INVALID'}")

    # fixed demo keys, so the output is the same on each run
    ed = ed25519.Ed25519PrivateKey.from_private_bytes(hashlib.sha256(b"demo key").digest())
    sig = ed.sign(MSG)
    pub = ed.public_key()
    print(f"\nEd25519: public key {len(pub.public_bytes_raw())} bytes, signature {len(sig)} bytes")
    print(f"  original message: {check(pub, sig, MSG)}")
    print(f"  changed message:  {check(pub, sig, BAD)}")
    print(f"  one bit of the signature flipped: {check(pub, bytes([sig[0] ^ 1]) + sig[1:], MSG)}")
    other = ed25519.Ed25519PrivateKey.from_private_bytes(hashlib.sha256(b"attacker").digest())
    print(f"  signed with another private key:  {check(pub, other.sign(MSG), MSG)}")

    key = ec.derive_private_key(int.from_bytes(hashlib.sha256(b"demo ec key").digest(), "big") >> 1, ec.SECP256R1())
    alg = ec.ECDSA(hashes.SHA256())
    s1, s2 = key.sign(MSG, alg), key.sign(MSG, alg)
    print("\nECDSA (P-256): each signature uses a fresh random number")
    print(f"  two signatures of one message are equal: {s1 == s2}")
    print(f"  both verify: {check(key.public_key(), s1, MSG, alg)}, {check(key.public_key(), s2, MSG, alg)}")
