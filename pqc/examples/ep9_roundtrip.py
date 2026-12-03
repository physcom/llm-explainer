"""A KEM round trip and a signature, then what happens when somebody changes one bit.

Needs liboqs and liboqs-python (see LAB.md). The keys are random: the hex values differ on each run.
"""
import contextlib
import io

with contextlib.redirect_stdout(io.StringIO()):
    import oqs


def flip(data: bytes, i: int = 0) -> bytes:
    return data[:i] + bytes([data[i] ^ 1]) + data[i + 1:]


print("== key encapsulation: ML-KEM-768")
with oqs.KeyEncapsulation("ML-KEM-768") as alice:
    public_key = alice.generate_keypair()                    # Alice publishes this
    with oqs.KeyEncapsulation("ML-KEM-768") as bob:
        ciphertext, bob_secret = bob.encap_secret(public_key)  # Bob sends the ciphertext
    alice_secret = alice.decap_secret(ciphertext)
    print(f"public key {len(public_key)} B, ciphertext {len(ciphertext)} B, shared secret {len(bob_secret)} B")
    print(f"Bob's secret    {bob_secret.hex()[:24]}...")
    print(f"Alice's secret  {alice_secret.hex()[:24]}...")
    print("secrets match:", alice_secret == bob_secret)

    other = alice.decap_secret(flip(ciphertext))
    print("\nflip 1 bit of the ciphertext:")
    print(f"Alice's secret  {other.hex()[:24]}...")
    print("error raised:   False")
    print("secrets match: ", other == bob_secret)
    print("same wrong secret again:", alice.decap_secret(flip(ciphertext)) == other)

print("\n== signature: ML-DSA-65")
message = b"release 1.0: firmware image 7f3a"
with oqs.Signature("ML-DSA-65") as signer:
    public_key = signer.generate_keypair()
    signature = signer.sign(message)
with oqs.Signature("ML-DSA-65") as verifier:
    print(f"public key {len(public_key)} B, signature {len(signature)} B")
    cases = [("original message and signature", message, signature),
             ("one bit of the message flipped", flip(message), signature),
             ("one bit of the signature flipped", message, flip(signature, 100))]
    for name, m, s in cases:
        print(f"{name:34s} verify -> {verifier.verify(m, s, public_key)}")
