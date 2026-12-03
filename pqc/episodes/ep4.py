"""Episode 4 - Qubits and Grover (Quantum part). Contract: OUTLINE.md.

Every number comes from the three examples (examples/ep4_*.py): nums() calls the same functions and asserts
the values that the narration says.
"""
import importlib.util
import math
from functools import lru_cache

from common import EXAMPLES as EXAMPLES_DIR


@lru_cache(maxsize=None)
def _load(name: str):
    """Import an example file (examples/ is not a package)."""
    spec = importlib.util.spec_from_file_location(name, EXAMPLES_DIR / f"{name}.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


@lru_cache(maxsize=None)
def _facts() -> dict:
    q = _load("ep4_qubits")
    g = _load("ep4_grover")
    k = _load("ep4_keys")
    res = q.run()
    hist, mid = g.grover(4, g.MARKED[4], 5)
    probs = [float(s[g.MARKED[4]] ** 2) for s in hist]
    hist2, _ = g.grover(2, g.MARKED[2], 1)
    return {
        "shots": q.SHOTS,
        "one": [int(v) for v in res["counts_one"]],
        "two": [int(v) for v in res["counts_two"]],
        "bell_counts": [int(v) for v in res["counts_bell"]],
        "bell": [round(float(v), 4) for v in res["bell"]],
        "paths": res["paths"],
        "amp": round(float(res["one_h"][0]), 3),
        "marked": g.MARKED[4], "best": g.best_steps(16),
        "probs": probs, "hist": hist, "mid": mid,
        "two_q": float(hist2[1][g.MARKED[2]] ** 2),
        "coef": math.pi / 4,
        "m128": k.machines_log2(128, 40),
        "m256": k.machines_log2(256, 40),
        "steps128": k.grover_steps_log2(128),
        "speed": math.isqrt(1024),
    }


F = _facts()
DEMO = [0.8, 0.6]          # an example state for the first scene: 0.8^2 + 0.6^2 = 1
PCT = [f"{p * 100:.0f}" for p in F["probs"]]

EPISODE = {
    "id": "ep4",
    "n": 4,
    "level": "Quantum",
    "title": "Qubits and Grover",
    "blurb": "Amplitudes, superposition, interference and entanglement, simulated on a normal computer. Then the "
             "Grover search, step by step, and what it means for AES keys.",
}

CHAPTERS = [
    ("qubit", "The qubit"),
    ("gates", "Gates and interference"),
    ("entangle", "Many qubits"),
    ("grover", "The Grover search"),
    ("impact", "What it means for AES"),
]

SEGMENTS = [
    ("qubit", "q1", "Signatures and certificates rest on hard problems. Now we look at a different kind of computer."),
    ("qubit", "q2", "A normal bit is 0 or 1. A qubit has two numbers, one for 0 and one for 1. "
                    "These numbers are the amplitudes."),
    ("qubit", "q3", "We write the state as a times zero plus b times one. This mix is a superposition."),
    ("qubit", "q4", "You cannot read the amplitudes. A measurement gives only one bit, 0 or 1."),
    ("qubit", "q5", "The chance of 0 is a squared, and the chance of 1 is b squared. The two chances add to one."),
    ("qubit", "q6", "After the measurement, the qubit stays in the state that you saw."),

    ("gates", "g1", "A gate changes the amplitudes. The Hadamard gate, H, turns a sure 0 into an equal mix of 0 and 1."),
    ("gates", "g2", f"We simulate {F['shots']:,} measurements with a fixed seed. We get {F['one'][0]} zeros and "
                    f"{F['one'][1]} ones."),
    ("gates", "g3", "Is this only a hidden coin? Apply H two times. A coin stays random, "
                    "but the qubit returns to 0 every time."),
    ("gates", "g4", "The reason is that amplitudes can be negative. Two paths lead to 1 with opposite signs, "
                    "and they cancel."),
    ("gates", "g5", "This effect is interference. A quantum algorithm uses it to cancel wrong answers "
                    "and to increase right ones."),

    ("entangle", "e1", "With n qubits, the state has 2 to the power n amplitudes. Ten qubits already have 1,024."),
    ("entangle", "e2", "This does not mean that you get all the answers at once. "
                       "One measurement of n qubits gives only n bits."),
    ("entangle", "e3", "Now take two qubits. Apply H to the first one, and then a CNOT gate. "
                       "CNOT flips the second qubit when the first qubit is 1."),
    ("entangle", "e4", "Only 00 and 11 remain. This is a Bell pair. Each result alone is random, "
                       "but the two bits always agree."),
    ("entangle", "e5", "We call this entanglement. It does not send a message from one qubit to the other."),

    ("grover", "r1", "Now a search problem. There are N boxes, and one box holds the item. "
                     "A normal computer opens them one by one."),
    ("grover", "r2", "On average, it opens about half of them. In 1996, Grover found a faster quantum method."),
    ("grover", "r3", "We start with an equal mix of all N states. Here N is 16, "
                     "and each state has the same small amplitude."),
    ("grover", "r4", "Step one has two parts. First, the oracle checks each state, "
                     "and it flips the sign of the right one."),
    ("grover", "r5", "Then reflect every amplitude about the average. The marked amplitude grows, "
                     "and the other amplitudes shrink."),
    ("grover", "r6", f"The chance of the right state starts at {PCT[0]} percent. "
                     f"Three steps raise it to {PCT[1]}, {PCT[2]}, and then {PCT[3]} percent."),
    ("grover", "r7", f"Do not run more steps. A fourth step drops the chance to {PCT[4]} percent."),
    ("grover", "r8", f"For a large N, the best number of steps is about {F['coef']:.2f} times the square root of N."),

    ("impact", "i1", "For a secret key, each box is one possible key. "
                     "An AES-128 key has 2 to the power 128 possible values."),
    ("impact", "i2", "A Grover search needs about 2 to the power 64 steps. In theory, the exponent drops to half."),
    ("impact", "i3", "But the steps must run one after another on one machine. "
                     "If you stop much too early, the chance of success is small."),
    ("impact", "i4", f"More machines help only a little. With 1,024 machines, the search is only "
                     f"{F['speed']} times faster."),
    ("impact", "i5", f"Suppose that one machine can run at most 2 to the power 40 steps. "
                     f"Then you need about 2 to the power {F['m128']:.0f} machines."),
    ("impact", "i6", "So a quantum computer does not simply break AES. NIST puts AES-128 in security category one, "
                     "and AES-256 in category five."),
    ("impact", "i7", "The Grover search only halves the exponent. The Shor algorithm does much more damage "
                     "to public keys. That is the next episode."),
]

# TTS only: the subtitles keep the written form.
SPOKEN = [
    ("CNOT", "see not"),
    ("Hadamard", "Hada mard"),
    ("00 and 11", "zero zero and one one"),
    ("1,024", "one thousand twenty four"),
    ("1,000", "one thousand"),
]

EXAMPLES = [
    {
        "title": "Qubits as a state vector",
        "file": "ep4_qubits.py",
        "ran": True,
        "about": "NumPy keeps the amplitudes. The H gate makes a superposition, a second H brings the 0 back by "
                 "interference, and H plus CNOT makes a Bell pair. Measurements are random draws with a fixed seed. "
                 "The table shows why a normal computer cannot simulate many qubits.",
    },
    {
        "title": "Grover search on 2, 3 and 4 qubits",
        "file": "ep4_grover.py",
        "ran": True,
        "about": "The oracle flips one sign, then every amplitude is reflected about the average. The chance of the "
                 "marked state after each step matches the formula sin²((2k+1)θ). An ideal machine with no errors.",
    },
    {
        "title": "Grover and AES key sizes",
        "file": "ep4_keys.py",
        "ran": True,
        "about": "Arithmetic only. Steps for one machine, the weak speedup from many machines, and the number of "
                 "machines when each one can run only a limited number of steps. The limits 2^40 and 2^64 are "
                 "assumptions for this table.",
    },
]

SOURCES = [
    {"label": "The search algorithm",
     "text": "L. Grover 1996, A fast quantum mechanical algorithm for database search.",
     "url": "https://arxiv.org/abs/quant-ph/9605043"},
    {"label": "No quantum search can do better than about the square root of N",
     "text": "Bennett, Bernstein, Brassard, Vazirani 1997, Strengths and Weaknesses of Quantum Computing.",
     "url": "https://arxiv.org/abs/quant-ph/9701001"},
    {"label": "Parallel machines: the speedup shrinks to the square root of the number of machines",
     "text": "C. Zalka 1999, Grover's quantum searching algorithm is optimal.",
     "url": "https://arxiv.org/abs/quant-ph/9711070"},
    {"label": "AES security categories",
     "text": "NIST IR 8547 (final, October 2026): AES-128 is category 1, AES-192 category 3, AES-256 category 5.",
     "url": "https://csrc.nist.gov/pubs/ir/8547/final"},
    {"label": "What one Grover step on AES costs as a circuit (further reading)",
     "text": "Grassl, Langenberg, Roetteler, Steinwandt 2015, Applying Grover's algorithm to AES. Its figures are not "
             "used here.",
     "url": "https://arxiv.org/abs/1512.04965"},
    {"label": "Textbook for qubits, gates and entanglement",
     "text": "Nielsen and Chuang, Quantum Computation and Quantum Information, Cambridge University Press.",
     "url": None},
    {"label": "Practice",
     "text": "IBM Quantum Learning has courses on this topic. The site could not be read when this episode was made, "
             "so no fact here comes from it.",
     "url": "https://learning.quantum.ibm.com"},
    {"label": "Numbers on screen",
     "text": "From the three examples on this page: an ideal simulation of 1 to 4 qubits and arithmetic on key "
             "sizes. No quantum hardware was used.",
     "url": None},
]


# Every number that the scenes show. Nothing on screen is typed by hand.
def nums() -> dict:
    k = _load("ep4_keys")
    # the narration says these numbers: check them
    assert abs(sum(v * v for v in DEMO) - 1) < 1e-12
    assert F["shots"] == 1000 and sum(F["one"]) == 1000
    assert F["two"] == [1000, 0]
    assert abs(F["paths"][1][0] + F["paths"][1][1]) < 1e-12 and F["paths"][1][1] < 0
    assert F["bell_counts"][1] == F["bell_counts"][2] == 0
    assert PCT[:5] == ["6", "47", "91", "96", "58"] and F["best"] == 3
    assert f"{F['coef']:.2f}" == "0.79"
    assert abs(F["two_q"] - 1) < 1e-12
    assert F["speed"] == 32
    assert round(F["steps128"]) == 64
    assert f"{F['m128']:.0f}" == "47"

    return {
        "shots": F["shots"], "one": F["one"], "two": F["two"], "bell": F["bell"], "bell_counts": F["bell_counts"],
        "paths": [[round(v, 3) for v in row] for row in F["paths"]], "amp": F["amp"],
        "marked": F["marked"], "best": F["best"],
        "demo": DEMO, "demo_p": [round(v * v, 2) for v in DEMO],
        "probs": [round(p, 4) for p in F["probs"]],
        "hist": [[round(float(v), 4) for v in s] for s in F["hist"]],
        "mid": [[round(float(v), 4) for v in s] for s in F["mid"]],
        "coef": round(F["coef"], 2), "speed": F["speed"],
        "keys": [{"bits": b, "cat": c, "normal": b - 1, "grover": round(k.grover_steps_log2(b)),
                  "d40": round(k.machines_log2(b, 40))} for b, c in k.KEYS],
        "amps_n": [[n, f"{2 ** n:,}"] for n in (1, 2, 10, 20, 50)],
    }
