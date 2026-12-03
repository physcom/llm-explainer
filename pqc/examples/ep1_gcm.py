"""CTR hides data but does not detect changes. AES-GCM adds an authentication tag that does."""
from cryptography.exceptions import InvalidTag
from cryptography.hazmat.primitives.ciphers import Cipher, algorithms, modes
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

KEY = bytes(range(32))          # AES-256. Fixed so the output repeats; use AESGCM.generate_key(256)
NONCE = bytes(range(12))        # 96 bits. Fixed here only; NEVER use one nonce twice with one key
MSG = b"PAY 100 TO BOB"
HEADER = b"to: bank.example"    # stays readable, but the tag protects it


def flip(data: bytes, i: int, mask: int) -> bytes:
    out = bytearray(data)
    out[i] ^= mask
    return bytes(out)


def ctr(data: bytes) -> bytes:
    enc = Cipher(algorithms.AES(KEY), modes.CTR(NONCE + b"\x00\x00\x00\x01")).encryptor()
    return enc.update(data) + enc.finalize()


def gcm_open(box: bytes, header: bytes) -> str:
    try:
        return "accepted: " + AESGCM(KEY).decrypt(NONCE, box, header).decode()
    except InvalidTag:
        return "REJECTED (InvalidTag), no plaintext"


def run() -> dict:
    pos = MSG.index(b"1")
    mask = ord("1") ^ ord("9")          # one bit
    c = ctr(MSG)
    bad = flip(c, pos, mask)
    box = AESGCM(KEY).encrypt(NONCE, MSG, HEADER)          # ciphertext + 16-byte tag
    return {"pos": pos, "mask": mask, "ctr": c, "ctr_bad": bad, "ctr_plain": ctr(bad),
            "box": box, "tag": box[-16:], "ok": gcm_open(box, HEADER),
            "flipped": gcm_open(flip(box, pos, mask), HEADER),
            "header": gcm_open(box, HEADER.replace(b"bank", b"evil"))}


def main() -> None:
    r = run()
    print("CTR mode, no tag")
    print(f"  sent        {r['ctr'].hex()}")
    print(f"  Eve flips   bit mask {r['mask']:08b} in byte {r['pos']}")
    print(f"  received    {r['ctr_bad'].hex()}")
    print(f"  decrypts to {r['ctr_plain'].decode()!r}   (no error)")
    print()
    print("AES-GCM")
    print(f"  nonce {len(NONCE) * 8} bits, ciphertext {len(MSG)} bytes, tag {len(r['tag']) * 8} bits")
    print(f"  tag                 {r['tag'].hex()}")
    print(f"  not changed         {r['ok']}")
    print(f"  same bit flipped    {r['flipped']}")
    print(f"  header changed      {r['header']}")


if __name__ == "__main__":
    main()
