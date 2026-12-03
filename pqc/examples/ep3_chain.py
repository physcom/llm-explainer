"""A three-level certificate chain (root -> intermediate -> server) and what a verifier rejects."""
import datetime as dt

from cryptography import x509
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.x509.oid import ExtendedKeyUsageOID, NameOID
from cryptography.x509.verification import PolicyBuilder, Store, VerificationError

START = dt.datetime(2026, 1, 1, tzinfo=dt.timezone.utc)
NOW = dt.datetime(2026, 6, 1, tzinfo=dt.timezone.utc)      # the fixed "today" of this demo


def name(cn: str) -> x509.Name:
    return x509.Name([x509.NameAttribute(NameOID.COMMON_NAME, cn)])


def usage(ca: bool) -> x509.KeyUsage:
    return x509.KeyUsage(digital_signature=True, content_commitment=False, key_encipherment=False,
                         data_encipherment=False, key_agreement=False, key_cert_sign=ca, crl_sign=ca,
                         encipher_only=False, decipher_only=False)


def make_cert(cn, key, issuer_cn, issuer_key, *, ca, days, host=None, claimed=None):
    """A certificate: a name and a public key, signed with the ISSUER's private key."""
    b = (x509.CertificateBuilder()
         .subject_name(name(cn)).issuer_name(name(issuer_cn))
         .public_key(key.public_key())
         .serial_number(x509.random_serial_number())
         .not_valid_before(START).not_valid_after(START + dt.timedelta(days=days))
         .add_extension(x509.BasicConstraints(ca=ca, path_length=None), critical=True)
         .add_extension(usage(ca), critical=True)
         .add_extension(x509.SubjectKeyIdentifier.from_public_key(key.public_key()), critical=False)
         .add_extension(x509.AuthorityKeyIdentifier.from_issuer_public_key((claimed or issuer_key).public_key()),
                        critical=False))
    if host:
        b = (b.add_extension(x509.SubjectAlternativeName([x509.DNSName(host)]), critical=False)
             .add_extension(x509.ExtendedKeyUsage([ExtendedKeyUsageOID.SERVER_AUTH]), critical=False))
    return b.sign(issuer_key, hashes.SHA256())


def build_chain(host: str = "shop.example.test"):
    root_k, inter_k, leaf_k = (ec.generate_private_key(ec.SECP256R1()) for _ in range(3))
    root = make_cert("Demo Root CA", root_k, "Demo Root CA", root_k, ca=True, days=3650)
    inter = make_cert("Demo Intermediate CA", inter_k, "Demo Root CA", root_k, ca=True, days=1825)
    leaf = make_cert(host, leaf_k, "Demo Intermediate CA", inter_k, ca=False, days=365, host=host)
    return {"root": root, "inter": inter, "leaf": leaf, "leaf_key": leaf_k, "inter_key": inter_k}


def verify(leaf, inters, root, host, when=NOW) -> str:
    verifier = PolicyBuilder().store(Store([root])).time(when).build_server_verifier(x509.DNSName(host))
    try:
        path = verifier.verify(leaf, inters)
    except VerificationError:
        return "REJECTED"
    return f"trusted, path of {len(path)} certificates"


def cases() -> list[tuple[str, str]]:
    c = build_chain()
    host = "shop.example.test"
    other = build_chain()                       # a second, unrelated hierarchy
    evil_k = ec.generate_private_key(ec.SECP256R1())
    # an attacker copies every public field (issuer name, issuer key id) but can only sign with their own key
    fake = make_cert(host, evil_k, "Demo Intermediate CA", evil_k, ca=False, days=365, host=host, claimed=c["inter_key"])
    ok = [c["inter"]]
    return [
        ("correct chain, correct name", verify(c["leaf"], ok, c["root"], host)),
        ("another host name", verify(c["leaf"], ok, c["root"], "bank.example.test")),
        ("two years later (expired)", verify(c["leaf"], ok, c["root"], host, NOW + dt.timedelta(days=730))),
        ("intermediate not sent", verify(c["leaf"], [], c["root"], host)),
        ("root not in the trust store", verify(c["leaf"], ok, other["root"], host)),
        ("forged: copied issuer, wrong signature", verify(fake, ok, c["root"], host)),
    ]


if __name__ == "__main__":
    c = build_chain()
    for k in ("leaf", "inter", "root"):
        cert = c[k]
        print(f"{cert.subject.rfc4514_string()[3:]:22} signed by {cert.issuer.rfc4514_string()[3:]:22} "
              f"(ECDSA with SHA-256), valid to {cert.not_valid_after_utc:%Y-%m-%d}")
    print()
    for label, result in cases():
        print(f"{label:40} {result}")
