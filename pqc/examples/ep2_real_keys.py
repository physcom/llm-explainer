"""Real key sizes and real key agreement with the `cryptography` library. Keys are random on each run."""
import os

from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import ec, padding, rsa, x25519
from cryptography.hazmat.primitives.kdf.hkdf import HKDF

RAW = (serialization.Encoding.Raw, serialization.PublicFormat.Raw)


def sizes():
    """Public key sizes in bytes."""
    rsa_key = rsa.generate_private_key(public_exponent=65537, key_size=3072)
    p256 = ec.generate_private_key(ec.SECP256R1())
    x = x25519.X25519PrivateKey.generate()
    return {
        "rsa_bits": rsa_key.key_size,
        "rsa_modulus": (rsa_key.key_size + 7) // 8,
        "p256_point": len(p256.public_key().public_bytes(serialization.Encoding.X962,
                                                         serialization.PublicFormat.UncompressedPoint)),
        "x25519": len(x.public_key().public_bytes(*RAW)),
    }


def derive(secret):
    """Turn the raw shared secret into a 256-bit AES key."""
    return HKDF(algorithm=hashes.SHA256(), length=32, salt=None, info=b"demo").derive(secret)


def main():
    s = sizes()
    print("public key sizes, both near 128-bit strength:")
    print(f"  RSA-{s['rsa_bits']} modulus      {s['rsa_modulus']} bytes")
    print(f"  P-256 point          {s['p256_point']} bytes")
    print(f"  X25519               {s['x25519']} bytes")

    # elliptic curve Diffie-Hellman on Curve25519
    alice, bob = x25519.X25519PrivateKey.generate(), x25519.X25519PrivateKey.generate()
    k1 = derive(alice.exchange(bob.public_key()))
    k2 = derive(bob.exchange(alice.public_key()))
    print(f"\nX25519: both sides hold the same {len(k1) * 8}-bit AES key: {k1 == k2}")

    # RSA encryption of a small symmetric key, with OAEP padding
    receiver = rsa.generate_private_key(public_exponent=65537, key_size=3072)
    oaep = padding.OAEP(mgf=padding.MGF1(hashes.SHA256()), algorithm=hashes.SHA256(), label=None)
    aes_key = os.urandom(32)
    c1 = receiver.public_key().encrypt(aes_key, oaep)
    c2 = receiver.public_key().encrypt(aes_key, oaep)
    print(f"RSA-OAEP: {len(aes_key)}-byte key -> {len(c1)}-byte ciphertext")
    print(f"same key twice gives different ciphertexts: {c1 != c2}")
    print(f"the private key recovers the AES key: {receiver.decrypt(c1, oaep) == aes_key}")


if __name__ == "__main__":
    main()
