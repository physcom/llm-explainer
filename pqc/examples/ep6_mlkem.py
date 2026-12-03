"""A real ML-KEM round trip with the `cryptography` package (FIPS 203).

Sizes, the shared secret, a tampered ciphertext, and timings on this machine.
Keys are random, and timings depend on the computer.
"""
import statistics
import time

from cryptography.hazmat.primitives.asymmetric import mlkem, x25519


def round_trip(cls):
    dk = cls.generate()                          # decapsulation key (private)
    ek = dk.public_key()                         # encapsulation key (public)
    secret_b, ct = ek.encapsulate()              # the sender: (shared secret, ciphertext)
    secret_a = dk.decapsulate(ct)                # the owner of dk
    bad = bytearray(ct)
    bad[10] ^= 1                                 # flip one bit
    secret_bad = dk.decapsulate(bytes(bad))      # no exception: "implicit rejection"
    return {"ek": len(ek.public_bytes_raw()), "ct": len(ct), "secret": len(secret_a),
            "seed": len(dk.private_bytes_raw()), "same": secret_a == secret_b,
            "tampered_same": secret_bad == secret_b, "tampered_len": len(secret_bad)}


def median_us(fn, runs=300):
    out = []
    for _ in range(runs):
        t = time.perf_counter()
        fn()
        out.append((time.perf_counter() - t) * 1e6)
    return statistics.median(out)


def main():
    for name, cls in (("ML-KEM-768", mlkem.MLKEM768PrivateKey), ("ML-KEM-1024", mlkem.MLKEM1024PrivateKey)):
        r = round_trip(cls)
        print(name)
        print(f"   encapsulation key {r['ek']} bytes, ciphertext {r['ct']} bytes, shared secret {r['secret']} bytes")
        print(f"   this library stores the private key as a {r['seed']}-byte seed")
        print("   both sides have the same secret :", r["same"])
        print("   after one flipped bit, same secret?", r["tampered_same"],
              f"(no error, {r['tampered_len']} different bytes)")
        dk = cls.generate()
        ek = dk.public_key()
        _, ct = ek.encapsulate()
        print(f"   median time: keygen {median_us(cls.generate):.0f} us, "
              f"encapsulate {median_us(ek.encapsulate):.0f} us, "
              f"decapsulate {median_us(lambda: dk.decapsulate(ct)):.0f} us")

    a, b = x25519.X25519PrivateKey.generate(), x25519.X25519PrivateKey.generate()
    pa, pb = a.public_key(), b.public_key()
    assert a.exchange(pb) == b.exchange(pa)
    print("X25519, for comparison")
    print(f"   public share {len(pa.public_bytes_raw())} bytes each way")
    print(f"   median time: keygen {median_us(x25519.X25519PrivateKey.generate):.0f} us, "
          f"exchange {median_us(lambda: a.exchange(pb)):.0f} us")


if __name__ == "__main__":
    main()
