"""Real signature schemes on this machine: sizes and times.

Ed25519 and RSA come from `cryptography`. ML-DSA and SLH-DSA come from liboqs through `oqs`.
To run it by hand, set OQS_INSTALL_PATH to the folder of your liboqs build.
The times change from run to run and from machine to machine. liboqs is for experiments, not for production.
"""
import contextlib
import io
import statistics
import time

from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.asymmetric import ed25519, padding, rsa

with contextlib.redirect_stdout(io.StringIO()):       # the import prints a status line
    import oqs

MSG = b"firmware image 1.4.2" * 50


def ms(fn, n):
    times = []
    for _ in range(n):
        t0 = time.perf_counter()
        out = fn()
        times.append((time.perf_counter() - t0) * 1000)
    return statistics.median(times), out


def ed():
    kg, sk = ms(ed25519.Ed25519PrivateKey.generate, 21)
    sg, sig = ms(lambda: sk.sign(MSG), 21)
    pk = sk.public_key()
    vf, _ = ms(lambda: pk.verify(sig, MSG), 21)
    return len(pk.public_bytes_raw()), len(sig), kg, sg, vf


def rsa_pss(bits):
    kg, sk = ms(lambda: rsa.generate_private_key(public_exponent=65537, key_size=bits), 3)
    pad = padding.PSS(mgf=padding.MGF1(hashes.SHA256()), salt_length=32)
    sg, sig = ms(lambda: sk.sign(MSG, pad, hashes.SHA256()), 21)
    pk = sk.public_key()
    vf, _ = ms(lambda: pk.verify(sig, MSG, pad, hashes.SHA256()), 21)
    return (pk.key_size + 7) // 8, len(sig), kg, sg, vf      # public key = the modulus (plus a tiny exponent)


def pq(name, n):
    with oqs.Signature(name) as signer:
        kg, pk = ms(signer.generate_keypair, n)
        sg, sig = ms(lambda: signer.sign(MSG), n)
    with oqs.Signature(name) as checker:
        vf, ok = ms(lambda: checker.verify(MSG, sig, pk), n)
        assert ok and not checker.verify(MSG + b"!", sig, pk)
    return len(pk), len(sig), kg, sg, vf


def main():
    rows = [
        ("Ed25519", ed()),
        ("RSA-2048", rsa_pss(2048)),
        ("RSA-3072", rsa_pss(3072)),
        ("ML-DSA-44", pq("ML-DSA-44", 41)),
        ("ML-DSA-65", pq("ML-DSA-65", 41)),
        ("ML-DSA-87", pq("ML-DSA-87", 41)),
        ("SLH-DSA-128s", pq("SLH_DSA_PURE_SHA2_128S", 3)),
        ("SLH-DSA-128f", pq("SLH_DSA_PURE_SHA2_128F", 5)),
        ("Falcon-512", pq("Falcon-512", 21)),    # the base of FN-DSA, which is not a FIPS standard yet
    ]
    print("scheme        | public key | signature | keygen ms |  sign ms | verify ms")
    for name, (pk, sig, kg, sg, vf) in rows:
        print(f"{name:13s} | {pk:8,d} B | {sig:7,d} B | {kg:9.3f} | {sg:8.3f} | {vf:9.3f}")
    print("\nmedian times on the build machine; one thread; message of 1,000 bytes")
    print("Falcon-512 signatures differ a little in length; the final FN-DSA standard may differ")


if __name__ == "__main__":
    main()
