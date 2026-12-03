"""A TLS handshake in memory (no network). Read the plaintext hello messages and see which key groups they use."""
import datetime as dt
import ssl
import struct
import tempfile
from pathlib import Path

from cryptography import x509
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.x509.oid import ExtendedKeyUsageOID, NameOID

HOST = "shop.example.test"
GROUPS = {0x11EC: "X25519MLKEM768", 0x11EB: "SecP256r1MLKEM768", 0x11ED: "SecP384r1MLKEM1024",
          0x001D: "x25519", 0x001E: "x448", 0x0017: "secp256r1", 0x0018: "secp384r1", 0x0019: "secp521r1",
          0x0100: "ffdhe2048", 0x0101: "ffdhe3072", 0x0200: "MLKEM512", 0x0201: "MLKEM768", 0x0202: "MLKEM1024"}


def self_signed(folder: Path):
    """One self-signed ECDSA certificate for the demo server (ep3_chain.py shows a full chain)."""
    key = ec.generate_private_key(ec.SECP256R1())
    who = x509.Name([x509.NameAttribute(NameOID.COMMON_NAME, HOST)])
    now = dt.datetime.now(dt.timezone.utc)
    cert = (x509.CertificateBuilder().subject_name(who).issuer_name(who).public_key(key.public_key())
            .serial_number(x509.random_serial_number())
            .not_valid_before(now - dt.timedelta(days=1)).not_valid_after(now + dt.timedelta(days=30))
            .add_extension(x509.SubjectAlternativeName([x509.DNSName(HOST)]), critical=False)
            .add_extension(x509.ExtendedKeyUsage([ExtendedKeyUsageOID.SERVER_AUTH]), critical=False)
            .sign(key, hashes.SHA256()))
    cert_file, key_file = folder / "cert.pem", folder / "key.pem"
    cert_file.write_bytes(cert.public_bytes(serialization.Encoding.PEM))
    key_file.write_bytes(key.private_bytes(serialization.Encoding.PEM, serialization.PrivateFormat.PKCS8,
                                           serialization.NoEncryption()))
    return cert_file, key_file


def extensions(record: bytes) -> dict[int, bytes]:
    """The extensions of a ClientHello or ServerHello record (TLS record header 5 bytes + handshake header 4)."""
    kind, p = record[5], 9 + 2 + 32                   # message type; skip version and random
    p += 1 + record[p]                                # session id
    if kind == 1:                                     # ClientHello: cipher suite list, compression list
        p += 2 + struct.unpack_from("!H", record, p)[0]
        p += 1 + record[p]
    else:                                             # ServerHello: one cipher suite, one compression byte
        p += 3
    end = p + 2 + struct.unpack_from("!H", record, p)[0]
    p, found = p + 2, {}
    while p < end:
        ext, size = struct.unpack_from("!HH", record, p)
        found[ext] = record[p + 4:p + 4 + size]
        p += 4 + size
    return found


def shares(data: bytes) -> list[tuple[str, int]]:
    out, p = [], 0
    while p < len(data):
        group, size = struct.unpack_from("!HH", data, p)
        if group in GROUPS:                           # skip random "GREASE" values
            out.append((GROUPS[group], size))
        p += 4 + size
    return out


def handshake(client_curve: str | None = None) -> dict:
    """Run client and server in this process. client_curve limits the client to one classical group."""
    with tempfile.TemporaryDirectory() as tmp:
        cert_file, key_file = self_signed(Path(tmp))
        server = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
        server.load_cert_chain(cert_file, key_file)
        client = ssl.create_default_context(cafile=cert_file)
        if client_curve:
            client.set_ecdh_curve(client_curve)
        c_in, c_out, s_in, s_out = (ssl.MemoryBIO() for _ in range(4))
        c = client.wrap_bio(c_in, c_out, server_hostname=HOST)
        s = server.wrap_bio(s_in, s_out, server_side=True)
        wire = {"client": b"", "server": b""}
        done = set()
        for _ in range(10):
            for side, obj, out, peer_in in (("client", c, c_out, s_in), ("server", s, s_out, c_in)):
                try:
                    obj.do_handshake()
                    done.add(side)
                except ssl.SSLWantReadError:
                    pass
                data = out.read()
                wire[side] += data
                peer_in.write(data)
            if len(done) == 2:
                break
        c.write(b"GET /basket")
        s_in.write(c_out.read())
        got = s.read()

        hello = wire["client"]
        hello = hello[:5 + struct.unpack_from("!H", hello, 3)[0]]
        ch, sh = extensions(hello), extensions(wire["server"])
        supported = [GROUPS.get(g) for g in struct.unpack(f"!{(len(ch[10]) - 2) // 2}H", ch[10][2:])]
        return {
            "hello_bytes": len(hello),
            "supported": [g for g in supported if g],
            "client_shares": shares(ch[51][2:]),
            "server_share": shares(sh[51])[0],
            "version": c.version(),
            "cipher": c.cipher()[0],
            "peer": c.getpeercert()["subject"][0][0][1],
            "app_data": got.decode(),
        }


if __name__ == "__main__":
    print(ssl.OPENSSL_VERSION)
    r = handshake()
    print(f"\nClientHello (not encrypted): {r['hello_bytes']} bytes")
    print("  groups the client supports:", ", ".join(r["supported"][:4]), "...")
    for g, size in r["client_shares"]:
        print(f"  key share sent: {g:16} {size:5} bytes")
    g, size = r["server_share"]
    print(f"ServerHello (not encrypted):\n  key share back:  {g:16} {size:5} bytes")
    print(f"\n{r['version']}, {r['cipher']}")
    print(f"server certificate checked for: {r['peer']} (signature: ECDSA, classical)")
    print(f"server decrypted: {r['app_data']!r}")
    old = handshake(client_curve="prime256v1")
    g, size = old["server_share"]
    print(f"\na client limited to one classical group gets: {g}, server share {size} bytes, still {old['version']}")
