"""SHA-256: a small change in the message changes about half of the output bits."""
import hashlib
import random

A = b"Pay Bob 10 euros"
B = b"Pay Bob 90 euros"


def sha(data: bytes) -> bytes:
    return hashlib.sha256(data).digest()


def bits_different(x: bytes, y: bytes) -> int:
    return bin(int.from_bytes(x, "big") ^ int.from_bytes(y, "big")).count("1")


def trials(n: int = 2000, seed: int = 3) -> tuple[float, int, int]:
    """Flip one random input bit n times; count how many output bits change."""
    rng = random.Random(seed)
    counts = []
    for _ in range(n):
        msg = bytearray(rng.randbytes(32))
        before = sha(bytes(msg))
        msg[rng.randrange(32)] ^= 1 << rng.randrange(8)
        counts.append(bits_different(before, sha(bytes(msg))))
    return sum(counts) / n, min(counts), max(counts)


if __name__ == "__main__":
    for m in (A, B):
        print(f"{m.decode():18} -> {sha(m).hex()}")
    print(f"input bits that differ:  {bits_different(A, B)}")
    print(f"output bits that differ: {bits_different(sha(A), sha(B))} of 256")
    mean, low, high = trials()
    print(f"\n2000 random one-bit flips: mean {mean:.1f} output bits change (min {low}, max {high})")
    print(f"length of a hash of 1 MB: {len(sha(bytes(1_000_000)))} bytes")
