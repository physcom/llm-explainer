"""What is inside this liboqs build? Count the mechanisms and look at three of them.

Needs liboqs and liboqs-python. Set OQS_INSTALL_PATH to the folder where liboqs is installed (see LAB.md).
"""
import contextlib
import io

with contextlib.redirect_stdout(io.StringIO()):     # the wrapper prints a note on import
    import oqs

kems = oqs.get_enabled_kem_mechanisms()
sigs = oqs.get_enabled_sig_mechanisms()
print(f"liboqs {oqs.oqs_version()}  |  liboqs-python {oqs.oqs_python_version()}")
print(f"KEM mechanisms enabled:       {len(kems)}")
print(f"signature mechanisms enabled: {len(sigs)}")


def count(names, prefix):
    return sum(n.startswith(prefix) for n in names)


groups = [
    ("ML-KEM", count(kems, "ML-KEM"), "FIPS 203"),
    ("ML-DSA", count(sigs, "ML-DSA"), "FIPS 204"),
    ("SLH-DSA", count(sigs, "SLH_DSA"), "FIPS 205 (pure and pre-hash names)"),
    ("HQC", count(kems, "HQC"), "selected, no standard yet"),
    ("Falcon", count(sigs, "Falcon"), "selected as FN-DSA, no standard yet"),
]
print("\nfamily    names  status at NIST")
for name, n, status in groups:
    print(f"{name:8s}  {n:5d}  {status}")
rest = len(kems) + len(sigs) - sum(n for _, n, _ in groups)
print(f"{'other':8s}  {rest:5d}  not NIST FIPS standards: for research and experiments")

print()
with oqs.KeyEncapsulation("ML-KEM-768") as kem:
    d = kem.details
    print(f"{d['name']}: public {d['length_public_key']} B, secret {d['length_secret_key']} B, "
          f"ciphertext {d['length_ciphertext']} B, shared secret {d['length_shared_secret']} B, "
          f"category {d['claimed_nist_level']}")
for alg in ("ML-DSA-65", "SLH_DSA_PURE_SHA2_128S"):
    with oqs.Signature(alg) as sig:
        d = sig.details
        print(f"{alg}: public {d['length_public_key']} B, secret {d['length_secret_key']} B, "
              f"signature {d['length_signature']} B, category {d['claimed_nist_level']}")
