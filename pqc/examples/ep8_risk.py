"""Quantum risk and priority for a list of assets (made-up data, and a scoring rule of our own).

Mosca's inequality: you have a problem if x + y > z.
  x = years the data must stay secret (or the signature must stay trusted)
  y = years you need to migrate this system
  z = years until a quantum computer can break the algorithm. NOBODY KNOWS z. It is an assumption that you choose.
The score (late years x criticality x exposure) is only an example of a rule. It is not a standard.
"""

# name, use, vulnerable algorithm (None = symmetric only), x, y, criticality 1-3, exposure 1-3
ASSETS = [
    ("patient records upload", "key exchange", "ECDH", 25, 2, 3, 3),
    ("firmware update signature", "signature", "RSA", 15, 4, 3, 2),
    ("partner VPN", "key exchange", "DH", 9, 3, 2, 2),
    ("public web shop (TLS)", "key exchange", "ECDH", 5, 1, 2, 3),
    ("payment signatures", "signature", "ECDSA", 7, 3, 3, 2),
    ("login access tokens", "signature", "RSA", 0, 1, 2, 3),
    ("internal admin SSH", "key exchange", "ECDH", 1, 1, 2, 1),
    ("backup archive (AES-256)", "encryption", None, 20, 2, 3, 1),
]
Z_ASSUMED = 10          # an assumption for this run, not a forecast
P1_SCORE = 40           # our own threshold


def assess(z: float = Z_ASSUMED) -> list[dict]:
    rows = []
    for name, use, algorithm, x, y, criticality, exposure in ASSETS:
        late = max(0, x + y - z) if algorithm else 0
        score = late * criticality * exposure
        if algorithm is None:
            priority = "keep"
        elif score >= P1_SCORE:
            priority = "P1"
        elif late > 0:
            priority = "P2"
        else:
            priority = "P3"
        rows.append({"name": name, "use": use, "algorithm": algorithm or "AES-256", "x": x, "y": y,
                     "criticality": criticality, "exposure": exposure, "late": late, "score": score,
                     "priority": priority})
    order = {"P1": 0, "P2": 1, "P3": 2, "keep": 3}
    return sorted(rows, key=lambda r: (order[r["priority"]], -r["score"]))


def late_count(z: float) -> int:
    return sum(r["late"] > 0 for r in assess(z))


if __name__ == "__main__":
    print(f"assumed z = {Z_ASSUMED} years (an assumption, not a forecast)\n")
    print(f"{'asset':26} {'use':12} {'x':>3} {'y':>3} {'late':>4} {'crit':>4} {'expo':>4} {'score':>5}  priority")
    for r in assess():
        print(f"{r['name']:26} {r['use']:12} {r['x']:>3} {r['y']:>3} {r['late']:>4} {r['criticality']:>4} "
              f"{r['exposure']:>4} {r['score']:>5}  {r['priority']}")
    print("\nHow much does the guess for z matter?")
    for z in (5, 10, 15, 25):
        print(f"  z = {z:>2} years: {late_count(z)} of {sum(a[2] is not None for a in ASSETS)} "
              f"public-key assets already have x + y > z")
