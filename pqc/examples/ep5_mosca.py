"""Mosca's test: you have a problem now if x + y > z.

x = years the data must stay secret, y = years the migration takes, z = years until a quantum computer that breaks the
keys. Nobody knows z, so test several values. All the numbers below are made-up planning inputs, not forecasts.
"""

DATA = [
    # what,                  x (secret), y (migration)
    ("web session cookie",   0,          3),
    ("payment records",      7,          4),
    ("health records",       25,         5),
]
Z_SCENARIOS = [8, 12, 20]
EXAMPLE = {"x": 10, "y": 5, "z": 12}     # the case drawn in the video


def exposed(x: float, y: float, z: float) -> bool:
    return x + y > z


def main() -> None:
    print("Scenarios for z (years from now). They are assumptions, not predictions.")
    print(f"{'data':20} {'x':>3} {'y':>3}   " + "".join(f"z={z:<6}" for z in Z_SCENARIOS))
    for name, x, y in DATA:
        cells = "".join(f"{'AT RISK' if exposed(x, y, z) else 'ok':8}" for z in Z_SCENARIOS)
        print(f"{name:20} {x:3d} {y:3d}   {cells}")
    x, y, z = EXAMPLE["x"], EXAMPLE["y"], EXAMPLE["z"]
    print()
    print(f"x = {x}, y = {y}, z = {z}:  x + y = {x + y}  >  z = {z}  ->  {'AT RISK' if exposed(x, y, z) else 'ok'}")
    print(f"Data recorded in the last year before the migration ends stays sensitive for {x + y - z} years after the "
          "machine arrives.")


if __name__ == "__main__":
    main()
