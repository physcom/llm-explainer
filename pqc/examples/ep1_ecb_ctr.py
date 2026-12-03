"""ECB keeps the pattern of the data; CTR hides it. Each "pixel" of the picture is one 16-byte block."""
from cryptography.hazmat.primitives.ciphers import Cipher, algorithms, modes

# a toy picture of a key: 20 x 8 blocks
PICTURE = [
    "....................",
    "..####..............",
    ".##..##.............",
    ".#....#############.",
    ".#....#############.",
    ".##..##.......##.##.",
    "..####........##.##.",
    "....................",
]
KEY = bytes(range(16))                       # fixed so the output repeats; never do this
NONCE = bytes.fromhex("000102030405060708090a0b00000000")   # nonce (12 bytes) + counter (4 bytes)


def aes(mode, data: bytes) -> bytes:
    enc = Cipher(algorithms.AES(KEY), mode).encryptor()
    return enc.update(data) + enc.finalize()


def blocks(data: bytes) -> list[bytes]:
    return [data[i: i + 16] for i in range(0, len(data), 16)]


def plaintext() -> bytes:
    return b"".join((b"\xff" if ch == "#" else b"\x00") * 16 for row in PICTURE for ch in row)


def run() -> dict:
    p = plaintext()
    ecb = blocks(aes(modes.ECB(), p))
    ctr = blocks(aes(modes.CTR(NONCE), p))
    # the same counter blocks for a second message: the XOR of the plaintexts leaks
    p2 = p[::-1]
    c1, c2 = aes(modes.CTR(NONCE), p), aes(modes.CTR(NONCE), p2)
    leak = bytes(a ^ b for a, b in zip(c1, c2)) == bytes(a ^ b for a, b in zip(p, p2))
    return {"ecb": ecb, "ctr": ctr, "reuse_leaks": leak,
            "distinct": {"plain": len(set(blocks(p))), "ecb": len(set(ecb)), "ctr": len(set(ctr))},
            "n": len(ecb)}


def main() -> None:
    r = run()
    w = len(PICTURE[0])
    ids = {}
    ecb = "".join(".#"[ids.setdefault(b, len(ids))] for b in r["ecb"])
    shades = " .:-=+*#%@"
    ctr = "".join(shades[b[0] * len(shades) // 256] for b in r["ctr"])
    print(f"{'plaintext':{w}}   {'ECB ciphertext':{w}}   CTR ciphertext")
    for i, row in enumerate(PICTURE):
        print(f"{row}   {ecb[i * w: (i + 1) * w]}   {ctr[i * w: (i + 1) * w]}")
    print()
    d = r["distinct"]
    print(f"blocks in the picture: {r['n']}")
    print(f"different plaintext blocks:      {d['plain']}")
    print(f"different ECB ciphertext blocks: {d['ecb']}")
    print(f"different CTR ciphertext blocks: {d['ctr']}")
    print(f"same CTR counter for two messages: c1 XOR c2 == p1 XOR p2 is {r['reuse_leaks']}")


if __name__ == "__main__":
    main()
