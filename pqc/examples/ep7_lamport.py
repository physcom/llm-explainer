"""Lamport one-time signature (1979) with SHA-256, and why a key must sign only one message.

TOY: the secrets come from a seeded generator, so that the run repeats. A real key needs real randomness.
"""
import hashlib
import random


def H(b: bytes) -> bytes:
    return hashlib.sha256(b).digest()


def bits(msg: bytes) -> list[int]:
    d = int.from_bytes(H(msg), "big")
    return [(d >> (255 - i)) & 1 for i in range(256)]


def keygen(seed=2026):
    r = random.Random(seed)
    sk = [[r.randbytes(32), r.randbytes(32)] for _ in range(256)]   # two secrets for each digest bit
    pk = [[H(a), H(b)] for a, b in sk]                              # publish only the hashes
    return sk, pk


def sign(sk, msg):
    return [sk[i][b] for i, b in enumerate(bits(msg))]              # open one secret per bit


def verify(pk, msg, sig):
    return all(H(sig[i]) == pk[i][b] for i, b in enumerate(bits(msg)))


def run():
    sk, pk = keygen()
    msg = b"pay 10 coins to Bo"
    sig = sign(sk, msg)

    seen = [dict() for _ in range(256)]                             # what an attacker has collected
    rows, forged = [], None
    for n in range(1, 9):
        m = f"invoice {n}".encode()
        for i, (b, secret) in enumerate(zip(bits(m), sign(sk, m))):
            seen[i][b] = secret
        both = sum(len(s) == 2 for s in seen)
        rows.append({"signed": n, "both": both, "log2_tries": 256 - both})
        if n == 6:                                                  # search for a message made of open secrets
            tries = 0
            while True:
                tries += 1
                evil = f"pay 1000 coins to Mallory #{tries}".encode()
                eb = bits(evil)
                if all(b in seen[i] for i, b in enumerate(eb)):
                    fake = [seen[i][b] for i, b in enumerate(eb)]
                    forged = {"after": n, "tries": tries, "msg": evil.decode(), "ok": verify(pk, evil, fake)}
                    break

    return {
        "pk_bytes": 256 * 2 * 32, "sk_bytes": 256 * 2 * 32, "sig_bytes": 256 * 32,
        "msg": msg.decode(), "bits": bits(msg)[:8], "ok": verify(pk, msg, sig),
        "tampered": verify(pk, b"pay 99 coins to Bo", sig),
        "rows": rows, "forged": forged,
    }


if __name__ == "__main__":
    d = run()
    print(f"public key {d['pk_bytes']:,} bytes, signature {d['sig_bytes']:,} bytes")
    print("first digest bits of the message:", "".join(map(str, d["bits"])), "...")
    print("verify:", d["ok"], "  changed message:", d["tampered"])
    print("\nreuse the same key:")
    print("  messages signed | bits with BOTH secrets open | tries needed to forge, about")
    for r in d["rows"]:
        print(f"  {r['signed']:15d} | {r['both']:18d} of 256     | 2^{r['log2_tries']}")
    f = d["forged"]
    print(f"\nforgery after {f['after']} signatures: {f['tries']} tries")
    print(f"  message: {f['msg']!r}")
    print("  verify with the public key:", f["ok"])
