"""XOR, the one-time pad, and what happens when you use a pad two times."""
import random


def xor(a: bytes, b: bytes) -> bytes:
    return bytes(x ^ y for x, y in zip(a, b, strict=True))


M1 = b"ATTACK AT DAWN"
M2 = b"DEFEND AT NOON"
OTHER = b"RETREAT AT TEN"          # any other message of the same length


def run() -> dict:
    # Seeded, so the page shows the same bytes each time. A real pad needs true randomness.
    key = random.Random(1).randbytes(len(M1))
    c1, c2 = xor(M1, key), xor(M2, key)
    fake_key = xor(c1, OTHER)       # a key that "explains" c1 as OTHER
    leak = xor(c1, c2)              # the key cancels out
    crib = b"ATTACK"                # Eve guesses the start of message 1
    return {"key": key, "c1": c1, "c2": c2, "fake_key": fake_key, "fake_plain": xor(c1, fake_key),
            "leak": leak, "crib": crib, "found": xor(leak[: len(crib)], crib)}


def main() -> None:
    r = run()
    m, k = M1[0], r["key"][0]
    print("one byte")
    print(f"  message    {m:08b}  {chr(m)!r}")
    print(f"  key        {k:08b}")
    print(f"  ciphertext {m ^ k:08b}  = message XOR key")
    print(f"  XOR again  {m ^ k ^ k:08b}  {chr(m ^ k ^ k)!r}")
    print()
    print("one-time pad")
    print(f"  message     {M1.decode()}")
    print(f"  key         {r['key'].hex()}")
    print(f"  ciphertext  {r['c1'].hex()}")
    print(f"  another key {r['fake_key'].hex()}  gives: {r['fake_plain'].decode()}")
    print()
    print("the same pad for two messages (never do this)")
    print(f"  c1          {r['c1'].hex()}")
    print(f"  c2          {r['c2'].hex()}")
    print(f"  c1 XOR c2   {r['leak'].hex()}")
    print(f"  m1 XOR m2   {xor(M1, M2).hex()}  <- the same: the key is gone")
    print(f"  Eve guesses {r['crib'].decode()!r} in message 1 and reads {r['found'].decode()!r} in message 2")


if __name__ == "__main__":
    main()
