"""Shared helpers for the series "Cryptography to Post-Quantum".

Each episode is a module in episodes/ with EPISODE, CHAPTERS, SEGMENTS,
EXAMPLES and SOURCES. SEGMENTS entries are (chapter_id, key, text).
The engine is a copy of ../series (the ML series); the two are independent.
"""
import importlib
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent
AUDIO = ROOT / "audio"
WEB = ROOT / "web"
BUILD = ROOT / "build"
EXAMPLES = ROOT / "examples"

# The outline (see OUTLINE.md). Episodes without a module show as "in production".
SERIES = [
    ("ep1", "Classical", "One key: AES"),
    ("ep2", "Classical", "Two keys: RSA and ECC"),
    ("ep3", "Classical", "Signatures, PKI and TLS"),
    ("ep4", "Quantum", "Qubits and Grover"),
    ("ep5", "Quantum", "Shor and the threat"),
    ("ep6", "Post-quantum", "ML-KEM"),
    ("ep7", "Post-quantum", "ML-DSA and SLH-DSA"),
    ("ep8", "Migration", "Get ready to migrate"),
    ("ep9", "Hands-on", "Build with Open Quantum Safe"),
]
ORDER = [e for e, _, _ in SERIES]

# Replacements for the TTS voice only. Subtitles keep the exact text.
# Applied in order, as whole-word replacements. Put longer patterns first.
SPOKEN_REPLACEMENTS = [
    ("X25519MLKEM768", "X 2 5 5 1 9, M L kem 7 68"),
    ("ML-KEM-768", "M L kem 7 68"),
    ("ML-KEM", "M L kem"),
    ("ML-DSA-65", "M L D S A 65"),
    ("ML-DSA", "M L D S A"),
    ("SLH-DSA", "S L H D S A"),
    ("FN-DSA", "F N D S A"),
    ("ECDSA", "E C D S A"),
    ("ECDH", "E C D H"),
    ("ECC", "E C C"),
    ("RSA-2048", "R S A 20 48"),
    ("RSA", "R S A"),
    ("AES-128", "A E S 128"),
    ("AES-256", "A E S 256"),
    ("AES", "A E S"),
    ("GCM", "G C M"),
    ("ECB", "E C B"),
    ("CTR", "C T R"),
    ("PKI", "P K I"),
    ("TLS", "T L S"),
    ("HTTPS", "H T T P S"),
    ("XOR", "ex or"),
    ("PQC", "P Q C"),
    ("NCCoE", "N C C O E"),
    ("NIST", "nist"),
    ("FIPS", "fips"),
    ("SHA-256", "sha 2 56"),
    ("liboqs", "lib O Q S"),
    ("OQS", "O Q S"),
    ("X25519", "X 2 5 5 1 9"),
    ("CBOM", "C bomb"),
    ("QFT", "Q F T"),
    ("LWE", "L W E"),
    ("KEM", "kem"),
    ("API", "A P I"),
    ("e.g.", "for example"),
]


def spoken(text: str, extra: list[tuple[str, str]] | None = None) -> str:
    """TTS form of a narration line. `extra` (an episode's SPOKEN list) is applied first."""
    s = text
    for a, b in list(extra or []) + SPOKEN_REPLACEMENTS:
        s = re.sub(rf"(?<![A-Za-z0-9]){re.escape(a)}(?![A-Za-z0-9])", b, s)
    return s


def load(ep_id: str):
    return importlib.import_module(f"episodes.{ep_id}")


def available() -> list[str]:
    return [e for e in ORDER if (ROOT / "episodes" / f"{e}.py").exists()]
