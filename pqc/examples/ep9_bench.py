"""Sizes and times of KEMs and signatures on this computer.

The classical rows (X25519, Ed25519) use the `cryptography` package, the other rows use liboqs. Two libraries,
so read the times as rough sizes of magnitude, not as a fair race. Times are medians and differ on each run.
Needs liboqs and liboqs-python (see LAB.md).
"""
import contextlib
import io
import statistics
import time

from cryptography.hazmat.primitives.asymmetric import ed25519, x25519

with contextlib.redirect_stdout(io.StringIO()):
    import oqs

MESSAGE = b"x" * 1024


def ms(fn, budget=0.4, least=5, most=300):
    """Median time of fn() in milliseconds."""
    times, start = [], time.perf_counter()
    while len(times) < least or (len(times) < most and time.perf_counter() - start < budget):
        t = time.perf_counter()
        fn()
        times.append(time.perf_counter() - t)
    return statistics.median(times) * 1000


def kem_row(alg):
    with oqs.KeyEncapsulation(alg) as k:
        pk = k.generate_keypair()
        ct, _ = k.encap_secret(pk)
        keygen = ms(k.generate_keypair)
        pk = k.generate_keypair()
        encaps = ms(lambda: k.encap_secret(pk))
        ct, _ = k.encap_secret(pk)
        decaps = ms(lambda: k.decap_secret(ct))
    return alg, len(pk), len(ct), keygen, encaps, decaps


def x25519_row():
    # Used as a KEM: "encaps" makes a fresh key and does one exchange, "decaps" does one exchange.
    mine = x25519.X25519PrivateKey.generate()
    peer = mine.public_key()

    def encaps():
        eph = x25519.X25519PrivateKey.generate()
        eph.public_key().public_bytes_raw()
        eph.exchange(peer)

    other = x25519.X25519PrivateKey.generate().public_key()
    return ("X25519", len(peer.public_bytes_raw()), 32,
            ms(lambda: x25519.X25519PrivateKey.generate().public_key()), ms(encaps), ms(lambda: mine.exchange(other)))


def sig_row(label, alg):
    with oqs.Signature(alg) as s:
        keygen = ms(s.generate_keypair, least=3)
        pk = s.generate_keypair()
        sign = ms(lambda: s.sign(MESSAGE), least=3)
        signature = s.sign(MESSAGE)
        verify = ms(lambda: s.verify(MESSAGE, signature, pk), least=3)
        size = s.details["length_signature"]
    return label, len(pk), size, keygen, sign, verify


def ed25519_row():
    key = ed25519.Ed25519PrivateKey.generate()
    pk = key.public_key()
    signature = key.sign(MESSAGE)
    return ("Ed25519", len(pk.public_bytes_raw()), len(signature),
            ms(lambda: ed25519.Ed25519PrivateKey.generate().public_key()), ms(lambda: key.sign(MESSAGE)),
            ms(lambda: pk.verify(signature, MESSAGE)))


def show(title, heads, rows):
    print(f"== {title}  (sizes in bytes, times in ms)")
    print(f"{'algorithm':14s} {heads[0]:>7s} {heads[1]:>6s} {'keygen':>9s} {heads[2]:>9s} {heads[3]:>9s}")
    for name, a, b, t1, t2, t3 in rows:
        print(f"{name:14s} {a:7d} {b:6d} {t1:9.3f} {t2:9.3f} {t3:9.3f}")


show("key establishment", ("public", "ct", "encaps", "decaps"),
     [x25519_row(), kem_row("ML-KEM-768"), kem_row("HQC-3")])
print()
show("signatures (max. signature size)", ("public", "sig", "sign", "verify"),
     [ed25519_row(), sig_row("ML-DSA-65", "ML-DSA-65"), sig_row("Falcon-512", "Falcon-512"),
      sig_row("SLH-DSA-128f", "SLH_DSA_PURE_SHA2_128F"), sig_row("SLH-DSA-128s", "SLH_DSA_PURE_SHA2_128S")])
print("\nHQC and Falcon: selected by NIST, no final standard yet. Falcon-512 is category 1, HQC-3 and ML-DSA-65")
print("are category 3, SLH-DSA-128 is category 1.")
