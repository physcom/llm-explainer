"""Project 1: hybrid file encryption with X25519 + ML-KEM-768 + AES-256-GCM.

A learning project, not a reviewed file format: do not protect real data with it.
The files live in a temporary directory that is removed at the end.
Needs liboqs and liboqs-python (see LAB.md) and the `cryptography` package.
"""
import contextlib
import io
import os
import tempfile
from pathlib import Path

from cryptography.exceptions import InvalidTag
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.asymmetric.x25519 import X25519PrivateKey, X25519PublicKey
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.hkdf import HKDF

with contextlib.redirect_stdout(io.StringIO()):
    import oqs

KEM = "ML-KEM-768"
MAGIC = b"PQLAB1"
CT_LEN, X_LEN, NONCE_LEN = 1088, 32, 12


def new_recipient():
    classic = X25519PrivateKey.generate()
    with oqs.KeyEncapsulation(KEM) as k:
        pq_public = k.generate_keypair()
        pq_secret = k.export_secret_key()
    return {"x": classic, "pq": pq_secret}, {"x": classic.public_key().public_bytes_raw(), "pq": pq_public}


def file_key(ss_pq, ss_x, context):
    """Both shared secrets go in. An attacker must break BOTH to learn the key."""
    return HKDF(hashes.SHA256(), length=32, salt=None, info=MAGIC + context).derive(ss_pq + ss_x)


def encrypt(data: bytes, public) -> bytes:
    eph = X25519PrivateKey.generate()
    eph_pub = eph.public_key().public_bytes_raw()
    ss_x = eph.exchange(X25519PublicKey.from_public_bytes(public["x"]))
    with oqs.KeyEncapsulation(KEM) as k:
        ct, ss_pq = k.encap_secret(public["pq"])
    nonce = os.urandom(NONCE_LEN)
    header = MAGIC + eph_pub + ct + nonce
    key = file_key(ss_pq, ss_x, eph_pub + ct + public["x"])
    return header + AESGCM(key).encrypt(nonce, data, header)      # the header is authenticated too


def decrypt(blob: bytes, private) -> bytes:
    n = len(MAGIC)
    eph_pub = blob[n:n + X_LEN]
    ct = blob[n + X_LEN:n + X_LEN + CT_LEN]
    end = n + X_LEN + CT_LEN + NONCE_LEN
    header, nonce, body = blob[:end], blob[end - NONCE_LEN:end], blob[end:]
    ss_x = private["x"].exchange(X25519PublicKey.from_public_bytes(eph_pub))
    with oqs.KeyEncapsulation(KEM, secret_key=private["pq"]) as k:
        ss_pq = k.decap_secret(ct)
    key = file_key(ss_pq, ss_x, eph_pub + ct + private["x"].public_key().public_bytes_raw())
    return AESGCM(key).decrypt(nonce, body, header)


def attempt(blob, private):
    try:
        decrypt(blob, private)
        return "decrypted"
    except InvalidTag:
        return "rejected (InvalidTag)"


def flip(blob: bytes, i: int) -> bytes:
    return blob[:i] + bytes([blob[i] ^ 1]) + blob[i + 1:]


private, public = new_recipient()
stranger, _ = new_recipient()
with tempfile.TemporaryDirectory() as tmp:
    plain = Path(tmp) / "report.txt"
    plain.write_bytes(b"quarterly numbers, keep private until 2040\n" * 24)
    sealed = Path(tmp) / "report.txt.pqlab"
    sealed.write_bytes(encrypt(plain.read_bytes(), public))
    blob = sealed.read_bytes()
    print(f"plain file    {plain.stat().st_size:5d} B")
    print(f"sealed file   {len(blob):5d} B  (+{len(blob) - plain.stat().st_size} B)")
    print(f"  magic {len(MAGIC)} + X25519 share {X_LEN} + ML-KEM ciphertext {CT_LEN} + nonce {NONCE_LEN} + GCM tag 16")
    print("round trip equal:", decrypt(blob, private) == plain.read_bytes())
    print()
    print("one bit flipped in the X25519 share    ->", attempt(flip(blob, len(MAGIC)), private))
    print("one bit flipped in the ML-KEM part     ->", attempt(flip(blob, len(MAGIC) + X_LEN + 10), private))
    print("one bit flipped in the encrypted data  ->", attempt(flip(blob, len(blob) - 40), private))
    print("wrong recipient                        ->", attempt(blob, stranger))
print("\nNot covered: who owns the public key (episode 3), key storage, large files, format versions.")
