"""Episode 8 - Get ready to migrate: discovery, readiness assessment, crypto-agility, migration strategy."""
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
def _inv() -> dict:
    return _load("ep8_inventory").run()


@lru_cache(maxsize=None)
def _agi() -> dict:
    return _load("ep8_agility").run()


EPISODE = {
    "id": "ep8",
    "n": 8,
    "level": "Migration",
    "title": "Get ready to migrate",
    "blurb": "Find the cryptography you have, decide what moves first, build systems that can change algorithms, "
             "and plan the migration against the published dates.",
}

CHAPTERS = [
    ("discover", "Discover your cryptography"),
    ("assess", "Assess and prioritize"),
    ("agility", "Crypto-agility"),
    ("strategy", "Migration strategy"),
]


def _segments() -> list[tuple[str, str, str]]:
    inv, agi = _inv(), _agi()
    risk = _load("ep8_risk")
    n_pk = sum(a[2] is not None for a in risk.ASSETS)
    p1 = sum(r["priority"] == "P1" for r in risk.assess())
    return [
        ("discover", "d1", "In the last episode, you saw the new signature standards. Now find the old cryptography and replace it."),
        ("discover", "d2", "First comes discovery: list every use. A NIST project looks in code, live systems and networks."),
        ("discover", "d4", f"Our example repository has {inv['files']} files. "
                           f"We put {inv['truth']} uses of cryptography in it."),
        ("discover", "d5", "Text rules search for algorithm names. A parser reads certificates and key files."),
        ("discover", "d6", "Our binary file has no names. But a search for the RSA identifier bytes finds one use."),
        ("discover", "d7", f"The scan finds {inv['found']} of {inv['truth']}. It misses a name that arrives "
                           f"only while the program runs."),
        ("discover", "d8", "So combine methods, and also watch TLS, SSH and IPsec connections."),
        ("discover", "d9", "Record the result in a cryptography bill of materials, or CBOM: where, which algorithm, and why."),

        ("assess", "a1", "Next, assess readiness. Make a roadmap and an inventory. "
                         "Ask vendors about their plans, and check your supply chain."),
        ("assess", "a2", "Mosca gives a test for the order. Let x be the years that data must stay secret. "
                         "Let y be the years that you need to migrate."),
        ("assess", "a3", "Let z be the years until a quantum computer breaks the algorithm. "
                         "If x plus y is more than z, you have a problem."),
        ("assess", "a4", f"Nobody knows z. Here, we assume {risk.Z_ASSUMED} years. This is not a forecast."),
        ("assess", "a5", f"Patient records must stay secret for {risk.ASSETS[0][3]} years. "
                         f"An attacker can record them now and decrypt them later."),
        ("assess", "a6", f"A signature hides no secret. But devices must trust our firmware key for "
                         f"{risk.ASSETS[1][3]} years. It is late too."),
        ("assess", "a7", "Login tokens live only for minutes. By this test, they can wait."),
        ("assess", "a8", f"Our example score multiplies late years, importance and exposure. It puts {p1} assets first."),
        ("assess", "a9", f"With z at 5 years, {risk.late_count(5)} of {n_pk} assets are late. "
                         f"With z at 25 years, only {risk.late_count(25)} is late."),

        ("agility", "g1", "This will not be the last change. Crypto-agility means that you can replace an algorithm "
                          "and stay in operation."),
        ("agility", "g2", "The application asks for a signature, and a policy picks the algorithm."),
        ("agility", "g4", "Only the policy changes: first Ed25519, then Ed25519 with ML-DSA, and last ML-DSA alone."),
        ("agility", "g5", "The last policy rejects old Ed25519 documents. Plan for them before that step."),
        ("agility", "g6", "Each signature covers its algorithm identifier. So an attacker cannot remove one half "
                          "and change the label."),
        ("agility", "g7", f"Size matters too. Our hybrid signature has {agi['sizes']['ed25519+ml-dsa-65']:,} bytes. "
                          f"An old field of {agi['old_field']} bytes cannot hold it."),
        ("agility", "g8", "Some old systems cannot change. A crypto gateway in front of them can do the new cryptography."),

        ("strategy", "s1", "Now the strategy. Move key establishment first, because attackers can record traffic today."),
        ("strategy", "s2", "For TLS, a hybrid group joins X25519 and ML-KEM-768, the default that NIST recommends."),
        ("strategy", "s3", "Then move signatures that live long. For each asset, upgrade it, add a gateway, or replace it."),
        ("strategy", "s4", "NIST will deprecate the vulnerable public-key algorithms after 2030, and disallow them after 2035."),
        ("strategy", "s5", "US federal agencies must move important systems sooner. The dates are the end of 2030 "
                           "for key establishment, and 2031 for signatures."),
        ("strategy", "s6", "Those two dates bind US federal agencies, not everyone. Check which rules apply to you."),
        ("strategy", "s7", "Test before you switch, because large keys can break old devices. "
                           "Then repeat: discover, assess, migrate, monitor."),
        ("strategy", "s8", "A plan needs practice. Next: Open Quantum Safe, where you run these algorithms yourself."),
    ]


SEGMENTS = _segments()

# TTS only: the subtitles keep the written form.
SPOKEN = [
    ("ECDHE", "E C D H E"),
    ("Ed25519", "E D 2 5 5 1 9"),
    ("SSH", "S S H"),
    ("IPsec", "I P sec"),
    ("CISA", "sisa"),
    ("NSA", "N S A"),
    ("Mosca", "Moska"),
    ("3,375", "three thousand three hundred seventy five"),
]

EXAMPLES = [
    {
        "title": "Discovery: from files to a cryptographic inventory",
        "file": "ep8_inventory.py",
        "ran": True,
        "about": "The script creates a sample repository of 10 files in a temporary directory (configuration, code, a real "
                 "certificate and key made with cryptography, a fake binary). Text rules, a PEM parser and a byte search "
                 "for the RSA object identifier build an inventory. Because the script knows what it planted, it can say "
                 "what the scan missed. A toy scanner with a handful of rules: a real estate needs real discovery tools.",
    },
    {
        "title": "Readiness: Mosca's inequality and a priority list",
        "file": "ep8_risk.py",
        "ran": True,
        "about": "Eight made-up assets with a secrecy or trust lifetime x and a migration time y. z is an assumption, "
                 "and the output shows how the result moves with it. The score and the P1/P2/P3 groups are our own "
                 "example rule, not a standard.",
    },
    {
        "title": "Crypto-agility: change the policy, not the application",
        "file": "ep8_agility.py",
        "ran": True,
        "about": "A registry of signature algorithms (RSA-PSS, Ed25519, ML-DSA-65 and a two-signature hybrid) behind one "
                 "interface, with the algorithm identifier inside the signed bytes. Three policies move from Ed25519 to "
                 "ML-DSA; a stripped and relabelled hybrid signature fails. A teaching sketch: the hybrid format is not "
                 "a standard composite signature.",
    },
]

SOURCES = [
    {"label": "Cryptographic discovery: where to look, CBOM, risk methods, the four readiness steps",
     "text": "NIST SP 1800-38B (NCCoE), Quantum Readiness: Cryptographic Discovery. Preliminary draft, December 2023. "
             "The four steps come from the CISA, NSA and NIST quantum-readiness factsheet that it cites.",
     "url": "https://csrc.nist.gov/pubs/sp/1800/38/iprd-(1)"},
    {"label": "Mosca's inequality (x + y > z)",
     "text": "M. Mosca, Cybersecurity in an era with quantum computers: will we be ready? (IACR ePrint 2015/1075, "
             "not read for this episode). The statement used here follows section 3.4.3.1 of SP 1800-38B.",
     "url": "https://eprint.iacr.org/2015/1075"},
    {"label": "Crypto-agility: definition, interfaces, negotiation integrity, gateways, strategic plan",
     "text": "NIST CSWP 39upd1, Considerations for Achieving Crypto Agility: Strategies and Practices, June 2026.",
     "url": "https://csrc.nist.gov/pubs/cswp/39/upd1/considerations-for-achieving-crypto-agility/final"},
    {"label": "Dates: deprecated after 2030, disallowed after 2035; US federal deadlines; ML-KEM-768 default",
     "text": "NIST IR 8547, Transition to Post-Quantum Cryptography Standards, October 2026. The 31 December 2030 and "
             "2031 dates come from Executive Order 14412 and OMB M-26-15 as that report states them, and apply to US "
             "federal high value assets and high impact systems.",
     "url": "https://csrc.nist.gov/pubs/ir/8547/final"},
    {"label": "Hybrid key agreement in TLS 1.3",
     "text": "RFC 10024, X25519MLKEM768 and related groups.",
     "url": "https://datatracker.ietf.org/doc/rfc10024/"},
    {"label": "Practise: the NCCoE migration project",
     "text": "The project page linked in the request. It could not be read for this episode (empty page), so nothing "
             "here quotes it.",
     "url": "https://pages.nist.gov/nccoe-migration-post-quantum-cryptography/"},
    {"label": "Numbers on screen",
     "text": "Inventory, scores and signature sizes come from the three examples on this page. The repository, the "
             "assets and their years are made up. The assumed z is not a prediction.",
     "url": None},
]


# Every number that the scenes show. Nothing on screen is typed by hand.
def nums() -> dict:
    inv_mod, risk, agi_mod = _load("ep8_inventory"), _load("ep8_risk"), _load("ep8_agility")
    inv, agi = _inv(), _agi()
    zs = [5, risk.Z_ASSUMED, 15, 25]
    rows = risk.assess()
    by_z = {str(z): {r["name"]: r["late"] for r in risk.assess(z)} for z in zs}

    # the narration says these facts: check them
    assert inv["files"] == 10 and inv["truth"] == 14 and inv["found"] == 13 and inv["false_alarms"] == 0
    assert inv["missed"] == [("chat/channel.py", "ECDSA")]
    assert [a[0] for a in risk.ASSETS[:2]] == ["patient records upload", "firmware update signature"]
    assert by_z[str(risk.Z_ASSUMED)]["firmware update signature"] > 0
    assert by_z[str(risk.Z_ASSUMED)]["login access tokens"] == 0
    assert sum(r["priority"] == "P1" for r in rows) == 2
    assert risk.late_count(5) == 5 and risk.late_count(25) == 1
    assert [s["old"] == "ok" for s in agi["steps"]] == [True, True, False]
    assert all(s["new"] == "ok" for s in agi["steps"])
    assert agi["downgrade"].startswith("REJECTED")
    assert agi["sizes"]["ed25519+ml-dsa-65"] == 3375 and not agi["fits"]["ed25519+ml-dsa-65"]

    files = sorted({i["location"] for i in inv["items"]} | {f for f, _ in inv["missed"]})
    return {
        "files": files,
        "n_files": inv["files"], "truth": inv["truth"], "found": inv["found"], "methods": inv["methods"],
        "items": inv["items"], "missed": [list(m) for m in inv["missed"]],
        "entry": next(i for i in inv["items"] if i["location"] == "web/server.crt"),
        "oid": " ".join(f"{b:02x}" for b in inv_mod.RSA_OID),
        "z": risk.Z_ASSUMED, "zs": zs, "assets": rows, "late_by_z": by_z,
        "late_count": {str(z): risk.late_count(z) for z in zs},
        "n_pk": sum(a[2] is not None for a in risk.ASSETS), "p1_score": risk.P1_SCORE,
        "sizes": agi["sizes"], "steps": agi["steps"], "old_field": agi["old_field"], "fits": agi["fits"],
        "downgrade": agi["downgrade"],
        "policies": [{"name": n, **p} for n, p in agi_mod.POLICIES],
    }
