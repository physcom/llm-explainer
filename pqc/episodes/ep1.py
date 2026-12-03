"""Episode 1 - One key: AES (Classical part; the first episode, it also opens the series)."""
import importlib.util
import sys
from functools import lru_cache

from common import EXAMPLES as EXAMPLES_DIR


@lru_cache(maxsize=None)
def _load(name: str):
    """Import an example file (examples/ is not a package)."""
    if str(EXAMPLES_DIR) not in sys.path:
        sys.path.insert(0, str(EXAMPLES_DIR))
    spec = importlib.util.spec_from_file_location(name, EXAMPLES_DIR / f"{name}.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


@lru_cache(maxsize=None)
def _run(name: str) -> dict:
    return _load(name).run()


@lru_cache(maxsize=None)
def _facts() -> dict:
    aes, gcm = _run("ep1_aes_round"), _run("ep1_gcm")
    g = _load("ep1_gcm")
    after = aes["one"]["bytes_after_round"]
    return {
        "avg_bits": round(aes["avg_bits"]), "r1": after[1], "r2": after[2],
        "paid": g.MSG.decode().split()[1], "got": gcm["ctr_plain"].decode().split()[1],
    }


F = _facts()

EPISODE = {
    "id": "ep1",
    "n": 1,
    "level": "Classical",
    "title": "One key: AES",
    "blurb": "Symmetric encryption from the ground up: XOR and the one-time pad, the four steps of an AES round checked "
             "against the standard, why ECB leaks patterns, CTR, and AES-GCM that detects every change.",
}

CHAPTERS = [
    ("keys", "One secret key"),
    ("xor", "XOR and the pad"),
    ("aes", "Inside AES"),
    ("modes", "Modes: ECB and CTR"),
    ("gcm", "AES-GCM"),
]

SEGMENTS = [
    ("keys", "k1", "Each time you open a secure web page, cryptography protects your data. "
                   "This series shows how it works, and why it must change."),
    ("keys", "k2", "Nine episodes: the classical tools, the quantum threat, the new NIST standards, the migration, "
                   "and practice."),
    ("keys", "k3", "We start with symmetric encryption. Alice and Bob share one secret key. "
                   "The key turns plaintext into ciphertext, and back."),
    ("keys", "k4", "Eve can see the ciphertext on the network. But Eve does not have the key."),
    ("keys", "k5", "A good cipher stays safe when Eve knows the method. Only the key is secret. "
                   "This is the principle of Kerckhoffs."),

    ("xor", "x1", "The smallest tool is XOR. Equal bits give 0, and different bits give 1. "
                  "Apply the same key two times, and the message comes back."),
    ("xor", "x2", "Use a random key as long as the message, one time only. This is the one-time pad. "
                  "Shannon proved that it gives perfect secrecy."),
    ("xor", "x3", "Now use the same pad for two messages. XOR the two ciphertexts, and the key disappears."),
    ("xor", "x4", "Eve guesses one word of the first message. That guess shows a word of the second message. "
                  "Never use a pad two times."),
    ("xor", "x5", "A pad as long as all your data is not practical. So we need a block cipher, "
                  "with one short key for much data."),

    ("aes", "a1", "AES is the standard block cipher, in FIPS 197 from 2001. "
                  "Daemen and Rijmen designed it with the name Rijndael."),
    ("aes", "a2", "AES works on 16 bytes in a grid of 4 by 4, the state. The key has 128, 192 or 256 bits, "
                  "for 10, 12 or 14 rounds."),
    ("aes", "a3", "First, XOR the state with a round key. Then SubBytes replaces each byte with a byte "
                  "from a fixed table."),
    ("aes", "a4", "ShiftRows moves the bytes in the rows. The first row stays. "
                  "The other rows move left by one, two and three places."),
    ("aes", "a5", f"MixColumns mixes the four bytes of each column. One changed byte becomes {F['r1']} changed bytes "
                  f"after one round, and {F['r2']} after two."),
    ("aes", "a6", "Each round ends with a new round key. The last round has no MixColumns. "
                  "Our Python code gives the same result as the test vector in the standard."),
    ("aes", "a7", f"Change one input bit, and about half of the output bits change. "
                  f"In our test, the average is {F['avg_bits']} of 128 bits."),

    ("modes", "m1", "AES encrypts only 16 bytes. A long message needs a mode of operation. "
                    "The simple mode, ECB, encrypts each block alone."),
    ("modes", "m2", "Equal plaintext blocks give equal ciphertext blocks. In our toy picture, "
                    "you can still see the shape of a key."),
    ("modes", "m3", "CTR mode encrypts a counter, with a new value for each block. "
                    "Then it XORs the result with the plaintext."),
    ("modes", "m4", "Now the shape is gone. But a counter value must never repeat under one key, "
                    "or you get a pad that you used two times."),

    ("gcm", "g1", "CTR hides the data, but it does not detect a change. Flip one bit of the ciphertext, "
                  "and the same bit flips in the plaintext."),
    ("gcm", "g2", f"In our example, one flipped bit turns a payment of {F['paid']} into {F['got']}. "
                  f"The receiver sees no error."),
    ("gcm", "g3", "AES-GCM is CTR mode plus an authentication tag. Only a holder of the key can make a correct tag."),
    ("gcm", "g4", "The receiver checks the tag. If the data or its header changed, the check fails, "
                  "and no plaintext comes out."),
    ("gcm", "g5", "Use a new nonce for each message under one key. A repeated nonce can destroy the security of GCM."),
    ("gcm", "g6", "A quantum computer gives AES less margin, but AES stays in use. Episode four shows why."),
    ("gcm", "g7", "But Alice and Bob need the same key. How do they agree on it over a public network? "
                  "Next: RSA and elliptic curves."),
]

# TTS only: the subtitles keep the written form.
SPOKEN = [
    ("XORs", "ex ors"),
    ("Kerckhoffs", "Kirk hoffs"),
    ("Daemen", "Dah men"),
    ("Rijmen", "Ray men"),
    ("Rijndael", "Rain doll"),
    ("SubBytes", "Sub Bytes"),
    ("ShiftRows", "Shift Rows"),
    ("MixColumns", "Mix Columns"),
    ("AES-GCM", "A E S G C M"),
    ("nonce", "nonss"),
]

EXAMPLES = [
    {
        "title": "XOR, the one-time pad, and a pad used two times",
        "file": "ep1_xor.py",
        "ran": True,
        "about": "XOR on one byte, a one-time pad on a 14-byte message, a second key that \"explains\" the same "
                 "ciphertext as a different message, and the leak when two messages share one pad. The key is seeded "
                 "so the page shows the same bytes each time; a real pad needs true randomness.",
    },
    {
        "title": "An AES round step by step, checked against FIPS 197",
        "file": "ep1_aes_round.py",
        "ran": True,
        "about": "AES written from the description in the standard: S-box, ShiftRows, MixColumns, key schedule and all "
                 "rounds. It prints round 1 of the FIPS 197 Appendix B example, compares the ciphertext with the "
                 "standard and with the `cryptography` library, and counts how far one flipped input bit spreads. "
                 "For study only: use a library for real data.",
    },
    {
        "title": "ECB keeps the pattern, CTR hides it",
        "file": "ep1_ecb_ctr.py",
        "ran": True,
        "about": "A toy picture where each character is one 16-byte block, encrypted with AES-128 in ECB and in CTR "
                 "mode. Last, a check of what leaks when two messages use the same counter blocks.",
    },
    {
        "title": "A flipped bit: CTR accepts it, AES-GCM rejects it",
        "file": "ep1_gcm.py",
        "ran": True,
        "about": "An attacker who guesses where the amount is can change it in CTR mode without the key. AES-256-GCM "
                 "rejects the changed ciphertext and a changed header. Key and nonce are fixed only to repeat the "
                 "output; in real code generate the key and never reuse a nonce.",
    },
]

SOURCES = [
    {"label": "AES: block size, rounds, the four steps, the Appendix B test example",
     "text": "NIST FIPS 197, Advanced Encryption Standard (published 2001, updated 2023).",
     "url": "https://nvlpubs.nist.gov/nistpubs/FIPS/NIST.FIPS.197-upd1.pdf"},
    {"label": "ECB and CTR modes; counter blocks must not repeat",
     "text": "NIST SP 800-38A, Recommendation for Block Cipher Modes of Operation (2001).",
     "url": "https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication800-38a.pdf"},
    {"label": "GCM: authentication tag, additional data, 96-bit IV, unique nonces",
     "text": "NIST SP 800-38D, Galois/Counter Mode (2007).",
     "url": "https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication800-38d.pdf"},
    {"label": "Perfect secrecy of the one-time pad",
     "text": "C. E. Shannon, Communication Theory of Secrecy Systems, Bell System Technical Journal, 1949.",
     "url": None},
    {"label": "Only the key needs to be secret",
     "text": "A. Kerckhoffs, La cryptographie militaire, 1883.",
     "url": None},
    {"label": "AES and quantum computers",
     "text": "NIST IR 8547 (2026): AES-128 is the reference for security category 1, AES-192 for 3, AES-256 for 5.",
     "url": "https://csrc.nist.gov/pubs/ir/8547/final"},
    {"label": "Practice",
     "text": "CryptoHack: the Introduction and Symmetric Cryptography courses, and the Symmetric Ciphers challenges.",
     "url": "https://cryptohack.org"},
    {"label": "Numbers on screen",
     "text": "Bytes, bit counts and messages come from the four examples on this page. The picture and the payment "
             "message are toys made for this lesson.",
     "url": None},
]


# Every number that the scenes show. Nothing on screen is typed by hand.
def nums() -> dict:
    xm, am, em, gm = (_load(n) for n in ("ep1_xor", "ep1_aes_round", "ep1_ecb_ctr", "ep1_gcm"))
    x, a, e, g = (_run(n) for n in ("ep1_xor", "ep1_aes_round", "ep1_ecb_ctr", "ep1_gcm"))
    states = {f"{rnd}.{step}": s.hex() for rnd, step, s in a["trace"]}

    # the narration says these things: check them
    assert a["out"] == am.CIPHERTEXT == am.library(am.PLAIN, am.KEY)
    assert F["r1"] == 4 and F["r2"] == 16 and F["avg_bits"] == 64
    assert len(am.KEY) == 16 and len(am.PLAIN) == 16
    assert [len(am.round_keys(bytes(n))) - 1 for n in (16, 24, 32)] == [10, 12, 14]
    assert (10, "MixColumns") not in {(rnd, step) for rnd, step, _ in a["trace"]}
    assert x["found"] == b"DEFEND" and x["fake_plain"] == xm.OTHER
    assert e["distinct"] == {"plain": 2, "ecb": 2, "ctr": e["n"]} and e["reuse_leaks"]
    assert F["paid"] == "100" and F["got"] == "900" and bin(g["mask"]).count("1") == 1
    assert g["ok"].startswith("accepted") and g["flipped"].startswith("REJECTED") and g["header"].startswith("REJECTED")

    flipped = bytearray(am.PLAIN)
    flipped[0] ^= 0x80
    other: list = []
    am.encrypt(bytes(flipped), am.KEY, other)
    diff_pos = [[i for i in range(16) if s1[i] != s2[i]]
                for (rnd, step, s1), (_, _, s2) in zip(a["trace"], other) if step == "AddRoundKey" and rnd <= 2]
    assert [len(d) for d in diff_pos] == [1, F["r1"], F["r2"]]

    ecb_ids: dict = {}
    w = len(em.PICTURE[0])
    m, k = xm.M1[0], x["key"][0]
    return {
        "xor": {"m": f"{m:08b}", "k": f"{k:08b}", "c": f"{m ^ k:08b}", "ch": chr(m),
                "m1": xm.M1.decode(), "m2": xm.M2.decode(), "other": xm.OTHER.decode(),
                "key": x["key"].hex(), "c1": x["c1"].hex(), "c2": x["c2"].hex(), "fake_key": x["fake_key"].hex(),
                "leak": x["leak"].hex(), "crib": x["crib"].decode(), "found": x["found"].decode()},
        "aes": {"states": states, "rk": [k_.hex() for k_ in a["round_keys"]], "plain": am.PLAIN.hex(),
                "key": am.KEY.hex(), "out": a["out"].hex(), "expected": am.CIPHERTEXT.hex(),
                "sbox_in": states["0.AddRoundKey"][:2], "sbox_out": states["1.SubBytes"][:2],
                "diff_pos": diff_pos, "flips": a["one"]["flips"], "bits": a["one"]["bits"],
                "avg": F["avg_bits"], "checked": a["checked"],
                "rounds": [[8 * n, len(am.round_keys(bytes(n))) - 1] for n in (16, 24, 32)]},
        "pic": {"rows": em.PICTURE, "w": w, "h": len(em.PICTURE),
                "ecb": [ecb_ids.setdefault(b, len(ecb_ids)) for b in e["ecb"]],
                "ecb_hex": [b.hex()[:8] for b in ecb_ids], "ctr": [b[0] for b in e["ctr"]],
                "distinct": e["distinct"], "n": e["n"]},
        "gcm": {"msg": gm.MSG.decode(), "header": gm.HEADER.decode(), "pos": g["pos"], "mask": f"{g['mask']:08b}",
                "ctr": g["ctr"].hex(), "bad": g["ctr_bad"].hex(), "bad_plain": g["ctr_plain"].decode(),
                "tag": g["tag"].hex(), "cipher": g["box"][:-16].hex(), "nonce_bits": 8 * len(gm.NONCE),
                "tag_bits": 8 * len(g["tag"]), "paid": F["paid"], "got": F["got"]},
    }
