"""A Merkle tree: one 32-byte public key for many one-time keys.

TOY: each leaf stands for one one-time public key (here only a label). SLH-DSA adds addresses, seeds and masks.
"""
import hashlib


def H(*parts: bytes) -> bytes:
    return hashlib.sha256(b"".join(parts)).digest()


def build(leaves):
    levels = [[H(x) for x in leaves]]
    while len(levels[-1]) > 1:
        row = levels[-1]
        levels.append([H(row[i], row[i + 1]) for i in range(0, len(row), 2)])
    return levels


def path(levels, i):
    """The sibling of each node on the way from leaf i to the root."""
    out = []
    for row in levels[:-1]:
        out.append(row[i ^ 1])
        i //= 2
    return out


def root_from(leaf, i, auth):
    node = H(leaf)
    for sib in auth:
        node = H(node, sib) if i % 2 == 0 else H(sib, node)
        i //= 2
    return node


def run():
    leaves = [f"one-time public key {i}".encode() for i in range(8)]
    levels = build(leaves)
    root = levels[-1][0]
    i = 5
    auth = path(levels, i)
    sib, j = [], i
    for _ in levels[:-1]:
        sib.append(j ^ 1)
        j //= 2
    table = [{"h": h, "sigs": 2 ** h, "path_bytes": 32 * h} for h in (3, 10, 20, 63)]
    # FIPS 205 table 2: total height h, layers d, height of one tree h/d
    slh = [{"set": "128s", "h": 63, "d": 7}, {"set": "128f", "h": 66, "d": 22}]
    for s in slh:
        s["tree_h"] = s["h"] // s["d"]
        s["leaves_per_sig"] = s["d"] * 2 ** s["tree_h"]
    return {
        "levels": [[x.hex()[:6] for x in row] for row in levels],
        "leaf": i, "siblings": sib, "path": [a.hex()[:6] for a in auth],
        "ok": root_from(leaves[i], i, auth) == root,
        "tampered": root_from(b"another key", i, auth) == root,
        "table": table, "slh": slh,
    }


if __name__ == "__main__":
    d = run()
    for k, row in enumerate(reversed(d["levels"])):
        print(("root   " if k == 0 else "leaves " if k == len(d["levels"]) - 1 else "       ") + "  ".join(row))
    print(f"\nauthentication path of leaf {d['leaf']}: {d['path']}")
    print("root from leaf + path equals the public key:", d["ok"])
    print("same path with another key:", d["tampered"])
    print("\none tree:   height | signatures          | path bytes | leaves to hash at key generation")
    for r in d["table"]:
        print(f"            {r['h']:6d} | {r['sigs']:19,d} | {r['path_bytes']:10,d} | {r['sigs']:,}")
    print("\nSLH-DSA: a tree of trees (hypertree), from FIPS 205 table 2")
    for s in d["slh"]:
        print(f"  {s['set']}: total height {s['h']} = {s['d']} layers x height {s['tree_h']}"
              f" -> {s['leaves_per_sig']:,} leaf keys to compute for one signature")
