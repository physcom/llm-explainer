"""X25519 + ML-KEM-768: one secret from two methods.

The shares and the 64-byte secret use the byte order of the TLS group
X25519MLKEM768 (RFC 10024): the ML-KEM part comes first. The last step here is a
plain HKDF for the demonstration. It is NOT the TLS 1.3 key schedule: do not use
this code as a protocol.
"""
import hashlib

from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.asymmetric import mlkem, x25519
from cryptography.hazmat.primitives.kdf.hkdf import HKDF


def derive(secret: bytes, transcript: bytes) -> bytes:
    info = b"demo hybrid, not TLS" + hashlib.sha256(transcript).digest()
    return HKDF(algorithm=hashes.SHA256(), length=32, salt=None, info=info).derive(secret)


def run():
    # client
    dk = mlkem.MLKEM768PrivateKey.generate()
    x_c = x25519.X25519PrivateKey.generate()
    client_share = dk.public_key().public_bytes_raw() + x_c.public_key().public_bytes_raw()

    # server: split the client share, then answer
    ek = mlkem.MLKEM768PublicKey.from_public_bytes(client_share[:1184])
    peer = x25519.X25519PublicKey.from_public_bytes(client_share[1184:])
    x_s = x25519.X25519PrivateKey.generate()
    kem_secret_s, ct = ek.encapsulate()
    server_share = ct + x_s.public_key().public_bytes_raw()
    secret_s = kem_secret_s + x_s.exchange(peer)

    # client: finish
    kem_secret_c = dk.decapsulate(server_share[:1088])
    x_part = x_c.exchange(x25519.X25519PublicKey.from_public_bytes(server_share[1088:]))
    secret_c = kem_secret_c + x_part

    transcript = client_share + server_share
    key_c, key_s = derive(secret_c, transcript), derive(secret_s, transcript)
    # an attacker who knows only one of the two parts must guess the other (here: zeros)
    only_x = derive(bytes(32) + x_part, transcript)
    only_kem = derive(kem_secret_c + bytes(32), transcript)
    return {"client_share": len(client_share), "server_share": len(server_share), "secret": len(secret_c),
            "same": key_c == key_s, "x_only_works": only_x == key_c, "kem_only_works": only_kem == key_c}


def main():
    r = run()
    print(f"client share : {r['client_share']} bytes = 1184 ML-KEM key + 32 X25519")
    print(f"server share : {r['server_share']} bytes = 1088 ML-KEM ciphertext + 32 X25519")
    print(f"joined secret: {r['secret']} bytes = 32 ML-KEM + 32 X25519")
    print("client and server derive the same key :", r["same"])
    print("key from the X25519 part alone        :", "works" if r["x_only_works"] else "fails")
    print("key from the ML-KEM part alone        :", "works" if r["kem_only_works"] else "fails")
    extra = r["client_share"] + r["server_share"] - 64
    print(f"extra bytes in the handshake compared with X25519 alone: {extra}")


if __name__ == "__main__":
    main()
