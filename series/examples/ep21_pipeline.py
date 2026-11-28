"""Episode 21 - the pipeline bubble, simulated and compared with the formula (GPipe, Huang et al. 2019).

p stages (one GPU each, a group of layers), m micro-batches. Each micro-batch does a forward pass through every
stage, then a backward pass in the reverse order. A stage can do one piece of work at a time.
Idle time per stage = (p - 1) x (forward + backward), so the bubble fraction is (p - 1) / (m + p - 1).
"""
FWD, BWD = 1, 2                               # time units; a backward pass costs about twice a forward pass


def schedule(p, m, fwd=FWD, bwd=BWD):
    """GPipe: all forwards, then all backwards. Returns busy intervals per stage and the total time."""
    busy = [[] for _ in range(p)]
    f_end = {}
    for j in range(m):
        for s in range(p):
            start = max(f_end.get((s - 1, j), 0), busy[s][-1][1] if busy[s] else 0)
            f_end[(s, j)] = start + fwd
            busy[s].append((start, start + fwd, "F", j))
    b_end = {}
    for j in range(m):                        # backward: from the last stage back to the first
        for s in reversed(range(p)):
            ready = b_end[(s + 1, j)] if s < p - 1 else 0
            start = max(ready, busy[s][-1][1])
            b_end[(s, j)] = start + bwd
            busy[s].append((start, start + bwd, "B", j))
    total = max(iv[1] for st in busy for iv in st)
    return busy, total


def bubble(p, m):
    busy, total = schedule(p, m)
    work = sum(b - a for st in busy for a, b, _, _ in st)
    return 1 - work / (p * total)


def formula(p, m):
    return (p - 1) / (m + p - 1)


if __name__ == "__main__":
    P = 4
    print(f"pipeline with {P} stages; forward = {FWD}, backward = {BWD} time units")
    print(" micro-batches   simulated idle   formula (p-1)/(m+p-1)")
    for m in (1, 2, 4, 8, 16, 32):
        print(f"   {m:4d}            {bubble(P, m) * 100:5.1f} %          {formula(P, m) * 100:5.1f} %")
    busy, total = schedule(P, 4)
    print(f"\nschedule, {P} stages, 4 micro-batches (F = forward, B = backward, . = idle):")
    for s, st in enumerate(busy):
        row = ["."] * total
        for a, b, kind, j in st:
            for t in range(a, b):
                row[t] = kind
        print(f"   GPU {s + 1}: " + "".join(row))
