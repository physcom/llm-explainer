"""AES from the FIPS 197 description, step by step. For study only: it is slow and not safe against timing attacks."""
import random

from cryptography.hazmat.primitives.ciphers import Cipher, algorithms, modes

# FIPS 197 Appendix B (the cipher example)
PLAIN = bytes.fromhex("3243f6a8885a308d313198a2e0370734")
KEY = bytes.fromhex("2b7e151628aed2a6abf7158809cf4f3c")
CIPHERTEXT = bytes.fromhex("3925841d02dc09fbdc118597196a0b32")


def xtime(a: int) -> int:           # multiply by x in GF(2^8)
    return ((a << 1) ^ (0x1B if a & 0x80 else 0)) & 0xFF


def mul(a: int, b: int) -> int:
    out = 0
    while b:
        if b & 1:
            out ^= a
        a, b = xtime(a), b >> 1
    return out


def sbox_entry(a: int) -> int:      # inverse in GF(2^8), then a fixed bit mix
    inv = next((x for x in range(256) if mul(a, x) == 1), 0)
    rot = lambda v, n: ((v << n) | (v >> (8 - n))) & 0xFF
    return inv ^ rot(inv, 1) ^ rot(inv, 2) ^ rot(inv, 3) ^ rot(inv, 4) ^ 0x63


SBOX = [sbox_entry(a) for a in range(256)]


# the state is 16 bytes, column by column: byte (row r, column c) is state[r + 4 * c]
def sub_bytes(s):
    return [SBOX[b] for b in s]


def shift_rows(s):                  # row r moves r places to the left
    return [s[r + 4 * ((c + r) % 4)] for c in range(4) for r in range(4)]


def mix_columns(s):
    out = []
    for c in range(4):
        a = s[4 * c: 4 * c + 4]
        for r in range(4):
            out.append(mul(a[r], 2) ^ mul(a[(r + 1) % 4], 3) ^ a[(r + 2) % 4] ^ a[(r + 3) % 4])
    return out


def add_round_key(s, rk):
    return [x ^ k for x, k in zip(s, rk, strict=True)]


def round_keys(key: bytes) -> list[list[int]]:
    nk = len(key) // 4              # 4, 6 or 8 words
    nr = nk + 6                     # 10, 12 or 14 rounds
    w = [list(key[4 * i: 4 * i + 4]) for i in range(nk)]
    rcon = 1
    for i in range(nk, 4 * (nr + 1)):
        t = w[i - 1]
        if i % nk == 0:
            t = [SBOX[b] for b in t[1:] + t[:1]]
            t[0] ^= rcon
            rcon = xtime(rcon)
        elif nk > 6 and i % nk == 4:
            t = [SBOX[b] for b in t]
        w.append([x ^ y for x, y in zip(w[i - nk], t)])
    return [sum(w[4 * i: 4 * i + 4], []) for i in range(nr + 1)]


def encrypt(block: bytes, key: bytes, trace: list | None = None) -> bytes:
    rks = round_keys(key)
    nr = len(rks) - 1
    note = lambda rnd, step, s: trace.append((rnd, step, bytes(s))) if trace is not None else None
    s = list(block)
    note(0, "input", s)
    s = add_round_key(s, rks[0])
    note(0, "AddRoundKey", s)
    for rnd in range(1, nr + 1):
        s = sub_bytes(s)
        note(rnd, "SubBytes", s)
        s = shift_rows(s)
        note(rnd, "ShiftRows", s)
        if rnd != nr:               # the last round has no MixColumns
            s = mix_columns(s)
            note(rnd, "MixColumns", s)
        s = add_round_key(s, rks[rnd])
        note(rnd, "AddRoundKey", s)
    return bytes(s)


def library(block: bytes, key: bytes) -> bytes:
    enc = Cipher(algorithms.AES(key), modes.ECB()).encryptor()
    return enc.update(block) + enc.finalize()


def bits_changed(a: bytes, b: bytes) -> int:
    return sum(bin(x ^ y).count("1") for x, y in zip(a, b))


def diffusion(bit: int = 0) -> dict:
    """Flip one input bit and compare the two runs, state by state."""
    other = bytearray(PLAIN)
    other[bit // 8] ^= 0x80 >> (bit % 8)
    t1, t2 = [], []
    c1, c2 = encrypt(PLAIN, KEY, t1), encrypt(bytes(other), KEY, t2)
    after = {rnd: sum(x != y for x, y in zip(a, b)) for (rnd, step, a), (_, _, b) in zip(t1, t2) if step == "AddRoundKey"}
    flips = [(x ^ y) >> (7 - i) & 1 for x, y in zip(c1, c2) for i in range(8)]
    return {"bytes_after_round": after, "bits": bits_changed(c1, c2), "flips": flips}


def run() -> dict:
    trace: list = []
    out = encrypt(PLAIN, KEY, trace)
    rng = random.Random(0)
    checked = 0
    for size in (16, 24, 32):
        for _ in range(100):
            k, p = rng.randbytes(size), rng.randbytes(16)
            assert encrypt(p, k) == library(p, k)
            checked += 1
    all_flips = [diffusion(i) for i in range(128)]
    return {"trace": trace, "out": out, "round_keys": [bytes(k) for k in round_keys(KEY)], "checked": checked,
            "one": all_flips[0], "avg_bits": sum(d["bits"] for d in all_flips) / 128}


def grid(b: bytes) -> list[str]:
    return [" ".join(f"{b[r + 4 * c]:02x}" for c in range(4)) for r in range(4)]


def main() -> None:
    res = run()
    first = {step: s for rnd, step, s in res["trace"] if rnd == 1}
    start = res["trace"][1][2]
    names = ["start", "SubBytes", "ShiftRows", "MixColumns", "AddRoundKey"]
    cols = [grid(start)] + [grid(first[n]) for n in names[1:]]
    print("round 1 of AES-128, FIPS 197 Appendix B (each state as a 4 x 4 grid)")
    print("  ".join(f"{n:11}" for n in names))
    for r in range(4):
        print("  ".join(col[r] for col in cols))
    print()
    print(f"our ciphertext     {res['out'].hex()}")
    print(f"FIPS 197 says      {CIPHERTEXT.hex()}   match: {res['out'] == CIPHERTEXT}")
    print(f"cryptography says  {library(PLAIN, KEY).hex()}   match: {res['out'] == library(PLAIN, KEY)}")
    print(f"random blocks and keys (AES-128/192/256) equal to the library: {res['checked']} of {res['checked']}")
    print()
    d = res["one"]
    print("flip the first input bit:")
    for rnd in (0, 1, 2):
        print(f"  after round {rnd}: {d['bytes_after_round'][rnd]:2} of 16 state bytes differ")
    print(f"  ciphertext: {d['bits']} of 128 bits differ")
    print(f"average over all 128 single-bit flips: {res['avg_bits']:.1f} of 128 bits")


if __name__ == "__main__":
    main()
