"""Cryptographic discovery on a small sample repository (a toy scanner, not a product).

The script creates the repository in a temporary directory, so we know every use of cryptography in it (the "truth").
Three methods look for them: text rules, a parser for PEM certificates and keys, and a search for the byte form of
an algorithm identifier (OID) in binary files. The result is a small inventory in a CBOM-like JSON form
(simplified: this is not the CycloneDX CBOM schema).
"""
import datetime as dt
import json
import re
import tempfile
from pathlib import Path

from cryptography import x509
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import ec, ed25519, rsa
from cryptography.x509.oid import NameOID

RSA_OID = bytes.fromhex("06092a864886f70d010101")          # DER bytes of 1.2.840.113549.1.1.1 (rsaEncryption)
PUBLIC_KEY = {"RSA", "ECDH", "ECDSA", "Ed25519", "DH"}      # Shor's algorithm breaks all of these

TEXT_FILES = {
    "web/nginx.conf": "ssl_protocols TLSv1.2 TLSv1.3;\nssl_certificate server.crt;\n"
                      "ssl_ciphers ECDHE-RSA-AES128-GCM-SHA256;\n",
    "auth/token.py": 'token = jwt.encode(claims, private_key, algorithm="RS256")\n',
    "payments/Sign.java": 'Signature s = Signature.getInstance("SHA256withECDSA");\n',
    "backup/encrypt.py": "key = AESGCM.generate_key(bit_length=256)\nbox = AESGCM(key)\n",
    "ops/sshd_config": "KexAlgorithms curve25519-sha256\nHostKeyAlgorithms ssh-ed25519\n",
    "ops/vpn.conf": "ike = aes256-sha256-modp2048\n",
    "chat/channel.py": 'name = os.environ["SIGN_ALG"]      # the algorithm name arrives at run time\n'
                       "signature = registry[name].sign(message)\n",
}

RULES = [  # (pattern, algorithm, use)
    (r"ECDHE|curve25519", "ECDH", "key exchange"),
    (r"modp(2048|3072)", "DH", "key exchange"),
    (r"ECDHE-RSA|RS256", "RSA", "signature"),
    (r"withECDSA", "ECDSA", "signature"),
    (r"ssh-ed25519", "Ed25519", "signature"),
    (r"AES128|aes128", "AES-128", "encryption"),
    (r"aes256|AESGCM\.generate_key\(bit_length=256\)", "AES-256", "encryption"),
]

# What we really put into the repository: (file, algorithm)
TRUTH = {
    ("web/nginx.conf", "ECDH"), ("web/nginx.conf", "RSA"), ("web/nginx.conf", "AES-128"), ("web/server.crt", "RSA"),
    ("auth/token.py", "RSA"), ("payments/Sign.java", "ECDSA"), ("backup/encrypt.py", "AES-256"),
    ("ops/sshd_config", "ECDH"), ("ops/sshd_config", "Ed25519"), ("ops/vpn.conf", "DH"), ("ops/vpn.conf", "AES-256"),
    ("ops/deploy_key.pem", "Ed25519"), ("vendor/agent.bin", "RSA"), ("chat/channel.py", "ECDSA"),
}


def make_repo(root: Path) -> None:
    for name, text in TEXT_FILES.items():
        path = root / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text, encoding="utf-8")
    key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    who = x509.Name([x509.NameAttribute(NameOID.COMMON_NAME, "shop.example")])
    start = dt.datetime(2026, 1, 1)
    cert = (x509.CertificateBuilder().subject_name(who).issuer_name(who).public_key(key.public_key())
            .serial_number(1).not_valid_before(start).not_valid_after(start + dt.timedelta(days=398))
            .sign(key, hashes.SHA256()))
    (root / "web/server.crt").write_bytes(cert.public_bytes(serialization.Encoding.PEM))
    deploy = ed25519.Ed25519PrivateKey.generate()
    (root / "ops/deploy_key.pem").write_bytes(deploy.private_bytes(
        serialization.Encoding.PEM, serialization.PrivateFormat.PKCS8, serialization.NoEncryption()))
    (root / "vendor").mkdir(exist_ok=True)
    (root / "vendor/agent.bin").write_bytes(b"\x7fELF\x00" + bytes(200) + RSA_OID + bytes(64))


def describe(key) -> tuple[str, int]:
    if isinstance(key, (rsa.RSAPublicKey, rsa.RSAPrivateKey)):
        return "RSA", key.key_size
    if isinstance(key, (ec.EllipticCurvePublicKey, ec.EllipticCurvePrivateKey)):
        return "ECDSA", key.curve.key_size
    if isinstance(key, (ed25519.Ed25519PublicKey, ed25519.Ed25519PrivateKey)):
        return "Ed25519", 256
    return type(key).__name__, 0


def scan(root: Path) -> list[dict]:
    found = {}

    def add(file, algorithm, use, method, bits=None):
        found.setdefault((file, algorithm), {
            "location": file, "algorithm": algorithm, "use": use, "method": method, "keyBits": bits,
            "quantum": "broken by Shor" if algorithm in PUBLIC_KEY else "only weakened (Grover)"})

    for path in sorted(p for p in root.rglob("*") if p.is_file()):
        name, data = path.relative_to(root).as_posix(), path.read_bytes()
        if b"-----BEGIN CERTIFICATE-----" in data:
            cert = x509.load_pem_x509_certificate(data)
            algorithm, bits = describe(cert.public_key())
            add(name, algorithm, "certificate", "PEM parser", bits)
        elif b"PRIVATE KEY-----" in data:
            algorithm, bits = describe(serialization.load_pem_private_key(data, password=None))
            add(name, algorithm, "private key", "PEM parser", bits)
        elif b"\x00" in data:                                     # binary file: no readable names, look for the OID
            if RSA_OID in data:
                add(name, "RSA", "unknown", "OID bytes")
        else:
            for pattern, algorithm, use in RULES:
                if re.search(pattern, data.decode("utf-8")):
                    add(name, algorithm, use, "text rule")
    return list(found.values())


def run() -> dict:
    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp)
        make_repo(root)
        files = sum(p.is_file() for p in root.rglob("*"))
        items = scan(root)
    seen = {(i["location"], i["algorithm"]) for i in items}
    methods = {m: sum(i["method"] == m for i in items) for m in ("text rule", "PEM parser", "OID bytes")}
    return {"files": files, "items": items, "methods": methods, "truth": len(TRUTH), "found": len(seen & TRUTH),
            "false_alarms": len(seen - TRUTH), "missed": sorted(TRUTH - seen),
            "vulnerable": sum(i["algorithm"] in PUBLIC_KEY for i in items)}


if __name__ == "__main__":
    res = run()
    print(f"{'location':20} {'algorithm':9} {'bits':>5}  {'use':12} {'found by':11} quantum")
    for i in res["items"]:
        print(f"{i['location']:20} {i['algorithm']:9} {i['keyBits'] or '-':>5}  {i['use']:12} {i['method']:11} {i['quantum']}")
    print(f"\nfiles scanned: {res['files']}   uses found: {res['found']} of {res['truth']}   "
          f"false alarms: {res['false_alarms']}")
    print(f"found by: " + ", ".join(f"{k} {v}" for k, v in res["methods"].items()))
    print(f"quantum-vulnerable (public-key) findings: {res['vulnerable']} of {len(res['items'])}")
    for file, algorithm in res["missed"]:
        print(f"MISSED: {file} ({algorithm}): the name is not in the file. Watch the system while it runs.")
    print("\none inventory entry (CBOM-like, simplified):")
    print(json.dumps(next(i for i in res["items"] if i["location"] == "web/server.crt"), indent=2))
