"""Episode 5 - Shor and the threat (Quantum part)."""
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


# Published estimates for RSA-2048 (research/facts.md; abstracts of the two arXiv papers).
EST = [
    {"year": 2019, "who": "Gidney and Ekerå", "qubits": "20 million", "time": "8 hours"},
    {"year": 2025, "who": "Gidney", "qubits": "less than 1 million", "time": "less than 1 week"},
]
ASSUME = "assumed: 0.1 % gate error · 1 µs surface code cycle · 10 µs reaction time · nearest-neighbour grid"

EPISODE = {
    "id": "ep5",
    "n": 5,
    "level": "Quantum",
    "title": "Shor and the threat",
    "blurb": "How a quantum computer turns factoring into the search for a period, what that breaks and what it only "
             "weakens, how large the machine must be, and why the migration cannot wait for it.",
}

CHAPTERS = [
    ("period", "One question: the period"),
    ("shor", "Shor's circuit"),
    ("broken", "What breaks, what weakens"),
    ("when", "When does it matter?"),
]

SEGMENTS = [
    ("period", "p1", "In the last episode, Grover only halved the exponent. Shor does much more damage."),
    ("period", "p2", "RSA is safe only if nobody can factor a large number N. Shor changes this problem."),
    ("period", "p3", "Take N equal to 15. Multiply by 7 again and again, and keep the remainder modulo 15."),
    ("period", "p4", "We get 1, 7, 4, 13, and then 1 again. The pattern repeats every 4 steps: the period r."),
    ("period", "p5", "Next, take 7 to the power r over 2. That is 49, or 4 modulo 15."),
    ("period", "p6", "Subtract 1 and add 1 to get 3 and 5. Their greatest common divisors with 15 are the factors."),
    ("period", "p7", "For a large N, this search is the hard part. The period can be near half of N."),

    ("shor", "s1", "Shor finds the period with qubits. One register holds a superposition of all exponents x."),
    ("shor", "s2", "The circuit writes 7 to the power x, modulo N, into a second register. The two are now entangled."),
    ("shor", "s3", "A measurement gives only one random result. So we need interference, as in episode four."),
    ("shor", "s4", "The quantum Fourier transform supplies it. Amplitudes add at some outputs and cancel at the others."),
    ("shor", "s5", "We simulate N equal to 15, with 8 qubits for x. Only four outputs remain."),
    ("shor", "s6", "Divide the output 64 by 256. You get one quarter, and 4 is the period."),
    ("shor", "s7", "The outputs 0 and 128 fail. Then you run the circuit again."),
    ("shor", "s8", "For N equal to 21, the peaks spread out. But continued fractions still find the period 6."),
    ("shor", "s9", "This simulation has no noise, and it calculates every power classically. It shows mathematics, not speed."),

    ("broken", "b1", "For Shor, the work grows as a small power of the number of bits. "
                     "The best known classical method grows much faster."),
    ("broken", "b2", "Shor also solves the discrete logarithm. So Diffie-Hellman and elliptic curves fail too."),
    ("broken", "b3", "RSA, X25519 and Ed25519 are all quantum vulnerable. A longer key helps very little."),
    ("broken", "b4", "Shor does not apply to AES or SHA-256. Only the weaker speedup of Grover applies."),
    ("broken", "b5", "NIST expects that approved symmetric algorithms with 128 bits or more reach security category 1."),
    ("broken", "b6", "But if Shor breaks the key exchange of TLS, the attacker gets the AES key."),

    ("when", "w1", "How large must the computer be? A 2019 study of RSA-2048 gave 20 million noisy qubits and 8 hours."),
    ("when", "w2", "A 2025 study gives less than a million qubits and less than a week. Both assume a 0.1 percent error rate."),
    ("when", "w3", "Error correction joins many noisy qubits into one reliable logical qubit."),
    ("when", "w4", "A machine of this size does not exist today. Nobody knows when it will exist."),
    ("when", "w5", "But an attacker can record your traffic now, and decrypt it later. This is harvest now, decrypt later."),
    ("when", "w6", "Michele Mosca gives a test. Take x, the time your data must stay secret. "
                   "Add y, the time of your migration."),
    ("when", "w7", "If the sum is more than z, the time until such a computer, you have a problem now."),
    ("when", "w8", "In its standards, NIST will deprecate these algorithms after 2030 and disallow them after 2035."),
    ("when", "w9", "We need problems that a quantum computer cannot solve fast, as far as we know. "
                   "Next: lattices and ML-KEM."),
]

# TTS only: the subtitles keep the written form.
SPOKEN = [
    ("Ed25519", "E D 2 5 5 1 9"),
    ("Diffie-Hellman", "Diffie Hellman"),
    ("Michele Mosca", "Mi kell ay Moss ka"),
    ("2019", "twenty nineteen"),
    ("2025", "twenty twenty five"),
    ("2030", "twenty thirty"),
    ("2035", "twenty thirty five"),
    ("Take x", "Take ex"),
    ("Add y", "Add why"),
    ("than z", "than zee"),
    ("period r", "period ar"),
    ("power r over", "power ar over"),
    ("exponents x", "exponents ex"),
    ("power x", "power ex"),
    ("qubits for x", "qubits for ex"),
]

EXAMPLES = [
    {
        "title": "Factoring as order finding, done classically",
        "file": "ep5_order.py",
        "ran": True,
        "about": "The powers of a modulo N repeat with a period r. From r, two greatest common divisors give the "
                 "factors of 15 and 21. Then the same search, one multiplication at a time, for larger N: the work "
                 "follows r.",
    },
    {
        "title": "Shor's circuit for N = 15 and 21, simulated",
        "file": "ep5_shor_sim.py",
        "ran": True,
        "about": "The exact output distribution of the counting register, with perfect qubits. The Fourier transform is "
                 "NumPy's FFT; continued fractions turn an output into a candidate period. The simulation takes "
                 "shortcuts: it calculates a^x mod N classically for every x and stores everything. It shows why the "
                 "method works, not how fast a quantum computer is.",
    },
    {
        "title": "What breaks, what weakens, and how the work grows",
        "file": "ep5_breaks.py",
        "ran": True,
        "about": "A table of algorithms and attacks. Then the growth of the classical number field sieve against the "
                 "cube of the key size for Shor. Constants are ignored, so these are not running times.",
    },
    {
        "title": "Mosca's test: x + y > z",
        "file": "ep5_mosca.py",
        "ran": True,
        "about": "Secrecy time plus migration time against several assumed values of z. Change the numbers to your own "
                 "data. All inputs here are made up.",
    },
]

SOURCES = [
    {"label": "Shor's algorithm: factoring and discrete logarithms",
     "text": "Peter W. Shor, Polynomial-Time Algorithms for Prime Factorization and Discrete Logarithms on a Quantum "
             "Computer (1994; journal version SIAM J. Computing 1997).",
     "url": "https://arxiv.org/abs/quant-ph/9508027"},
    {"label": "RSA-2048 with 20 million noisy qubits in 8 hours (estimate)",
     "text": "Gidney and Ekerå 2019, Quantum 5, 433.",
     "url": "https://arxiv.org/abs/1905.09749"},
    {"label": "RSA-2048 with less than a million noisy qubits in less than a week (estimate)",
     "text": "Gidney 2025. Same kind of hardware assumptions: 0.1 % gate error, 1 µs cycle, 10 µs reaction time.",
     "url": "https://arxiv.org/abs/2505.15917"},
    {"label": "Dates and security categories",
     "text": "NIST IR 8547, Transition to Post-Quantum Cryptography Standards, October 2026: quantum-vulnerable "
             "public-key algorithms deprecated after 2030 and disallowed after 2035 under NIST standards.",
     "url": "https://csrc.nist.gov/pubs/ir/8547/final"},
    {"label": "The x + y > z test",
     "text": "Michele Mosca, Cybersecurity in an era with quantum computers: will we be ready? IACR ePrint 2015/1075.",
     "url": "https://ia.cr/2015/1075"},
    {"label": "Classical factoring cost",
     "text": "The growth formula of the general number field sieve, exp((64/9)^(1/3) (ln N)^(1/3) (ln ln N)^(2/3)), "
             "is the standard heuristic; see A. K. Lenstra and H. W. Lenstra (eds.), The development of the number "
             "field sieve, 1993.",
     "url": None},
    {"label": "Practice: IBM Quantum Learning",
     "text": "A place to run quantum circuits and to study Shor. This series could not read the site, so nothing here "
             "comes from it.",
     "url": "https://learning.quantum.ibm.com"},
    {"label": "Numbers on screen",
     "text": "Order finding, Shor outputs, growth and the Mosca case come from the examples on this page. The Shor "
             "plots are an ideal classical simulation, not a run on quantum hardware.",
     "url": None},
]


# Every number that the scenes show. Nothing on screen is typed by hand.
def nums() -> dict:
    od, sim, br, mo = _load("ep5_order"), _load("ep5_shor_sim"), _load("ep5_breaks"), _load("ep5_mosca")

    small = []
    for n, a in od.SMALL:
        r = od.order(a, n)
        small.append({"n": n, "a": a, "r": r, "half": pow(a, r // 2, n), "factors": list(od.factors_from_order(a, n, r)),
                      "powers": od.powers(a, n, 12), "raw_half": a ** (r // 2)})
    larger = [{"n": p * q, "bits": (p * q).bit_length(), "r": od.order(2, p * q)} for p, q in od.LARGER]

    shor = []
    for n, a, t in sim.CASES:
        prob = sim.distribution(n, a, t)
        rows = []
        for y in sim.peaks(prob):
            frac, r, found = sim.read_output(y, n, a, t)
            rows.append({"y": y, "p": round(float(prob[y]), 4), "frac": f"{frac.numerator}/{frac.denominator}",
                         "r": r, "factors": list(found) if found else None})
        shor.append({"n": n, "a": a, "t": t, "q": 2 ** t, "prob": [round(float(p), 5) for p in prob], "peaks": rows,
                     "success": round(sim.success(prob, n, a, t), 4)})

    growth = [{"bits": b, "classical": round(br.classical_log10(b), 2), "shor": round(br.shor_log10(b), 2)}
              for b in range(512, 4097, 128)]

    # the narration says these numbers: check them
    s15, s21 = small
    assert (s15["n"], s15["a"], s15["r"], s15["raw_half"], s15["half"], s15["factors"]) == (15, 7, 4, 49, 4, [3, 5])
    assert s15["powers"][:5] == [1, 7, 4, 13, 1]
    assert (s21["n"], s21["r"]) == (21, 6)
    assert 0.45 < max(x["r"] / x["n"] for x in larger) <= 0.5       # "the period can be near half of N"
    assert shor[0]["t"] == 8 and shor[0]["q"] == 256 and [p["y"] for p in shor[0]["peaks"]] == [0, 64, 128, 192]
    assert shor[0]["peaks"][1]["frac"] == "1/4" and shor[0]["peaks"][2]["frac"] == "1/2"
    assert shor[0]["peaks"][2]["factors"] is None and shor[0]["peaks"][0]["factors"] is None
    assert shor[1]["q"] == 512 and 512 % 6 != 0 and any(p["r"] == 6 and p["factors"] for p in shor[1]["peaks"])
    assert all(g["classical"] > g["shor"] for g in growth)
    ex = mo.EXAMPLE
    assert mo.exposed(**ex)

    return {
        "small": small, "larger": larger, "shor": shor, "growth": growth,
        "table": [{"alg": a, "problem": p, "attack": k, "effect": e} for a, p, k, e in br.TABLE],
        "mosca": ex, "est": EST, "assume": ASSUME,
    }
