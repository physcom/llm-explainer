"""What Grover means for AES keys: arithmetic only, no quantum computer.

Counts are Grover steps (one step runs the cipher inside a quantum circuit). Each step costs far more
than one AES call on a normal computer, so these counts favour the attacker. The depth limits (how many
steps one machine can run in a row) are assumptions for this table, not measured values.
"""
import math

KEYS = [(128, 1), (192, 3), (256, 5)]          # (key bits, NIST security category, from NIST IR 8547)
DEPTH_LIMITS = [40, 64]                        # assumed: at most 2^d Grover steps in a row


def grover_steps_log2(bits):
    return math.log2(math.pi / 4) + bits / 2


def machines_log2(bits, depth):
    """Machines needed so that each one needs at most 2^depth steps. Each searches 1/P of the keys:
    (pi/4) * sqrt(2^bits / P) <= 2^depth   ->   P >= (pi/4)^2 * 2^(bits - 2 * depth)."""
    return max(0.0, 2 * math.log2(math.pi / 4) + bits - 2 * depth)


if __name__ == "__main__":
    print("AES key   category   normal tries (average)   Grover steps, one machine")
    for bits, cat in KEYS:
        print(f"{bits:7d}   {cat:8d}   2^{bits - 1:<22d} 2^{grover_steps_log2(bits):.1f}")
    print()
    print("Many machines: each one gets a part of the keys. P machines are only sqrt(P) times faster.")
    for p in (1, 16, 1024, 2 ** 20):
        print(f"  {p:>9,} machines -> {math.isqrt(p):>6,} times faster")
    print()
    print("Machines needed when one machine can do at most 2^d steps in a row (assumed limits):")
    print("AES key" + "".join(f"        d = {d}" for d in DEPTH_LIMITS))
    for bits, _ in KEYS:
        cells = []
        for d in DEPTH_LIMITS:
            m = machines_log2(bits, d)
            cells.append("one" if m == 0 else f"2^{m:.0f}")
        print(f"{bits:7d}" + "".join(f"{c:>15s}" for c in cells))
    print()
    print("Total Grover work of all machines for AES-128 with d = 40: "
          f"2^{machines_log2(128, 40) + 40:.0f} steps, not 2^64.")
