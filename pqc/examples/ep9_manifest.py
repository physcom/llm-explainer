"""Project 2: a signed release manifest with ML-DSA-65.

Hash each file, sign the list of hashes, and verify later. A learning project.
The files live in a temporary directory that is removed at the end.
Needs liboqs and liboqs-python (see LAB.md).
"""
import contextlib
import hashlib
import io
import json
import tempfile
from pathlib import Path

with contextlib.redirect_stdout(io.StringIO()):
    import oqs

ALG = "ML-DSA-65"


def manifest_of(folder: Path) -> bytes:
    files = {p.name: hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(folder.iterdir())}
    return json.dumps(files, sort_keys=True, indent=1).encode()


def verify(folder: Path, manifest: bytes, signature: bytes, public_key: bytes) -> str:
    with oqs.Signature(ALG) as v:
        if not v.verify(manifest, signature, public_key):     # first the signature, then trust the list
            return "FAIL: the signature does not match the manifest"
    listed, found = json.loads(manifest), json.loads(manifest_of(folder))
    bad = sorted(n for n in listed.keys() | found.keys() if listed.get(n) != found.get(n))
    return "OK" if not bad else "FAIL: changed or unlisted: " + ", ".join(bad)


with tempfile.TemporaryDirectory() as tmp:
    folder = Path(tmp)
    (folder / "app.py").write_text("print('hello')\n")
    (folder / "config.toml").write_text("debug = false\n")
    (folder / "README.md").write_text("# demo\n")

    with oqs.Signature(ALG) as signer:
        public_key = signer.generate_keypair()
        manifest = manifest_of(folder)
        signature = signer.sign(manifest)
    print(f"3 files, manifest {len(manifest)} B, {ALG} signature {len(signature)} B, public key {len(public_key)} B\n")
    print("untouched release        ->", verify(folder, manifest, signature, public_key))

    (folder / "config.toml").write_text("debug = true\n")
    print("one file changed         ->", verify(folder, manifest, signature, public_key))
    print("manifest changed to fit  ->", verify(folder, manifest_of(folder), signature, public_key))

    (folder / "config.toml").write_text("debug = false\n")
    (folder / "extra.sh").write_text("echo surprise\n")
    print("one file added           ->", verify(folder, manifest, signature, public_key))
print("\nThe verifier must get the public key from a place that the attacker cannot change.")
