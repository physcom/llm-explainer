"""Colocated versus disaggregated serving, on the same number of GPUs. A SIMULATION, not a measurement.

Colocated: every GPU does prefill and decode for its own requests (examples/serve_model.py, chunked prefill on).
Disaggregated: some GPUs do only prefill, the others do only decode. After prefill, the KV cache of the prompt
moves over the network to a decode GPU. The decode GPUs run continuous batching with the same step cost model.

Goodput (DistServe, OSDI 2024): the highest request rate at which at least 90 % of the requests meet BOTH
service-level objectives (SLOs): time to first token (TTFT) and time per output token (TPOT = mean gap between the
output tokens of one request). Throughput alone ignores the users; goodput counts only the requests that were good.

Assumptions (all of them are ours, not from a source):
- the workload: Poisson arrivals, 2,048 prompt tokens and 256 output tokens for each request;
- two sets of SLOs: TTFT at most 300 ms, and TPOT at most 20 ms (loose) or at most 10 ms (tight);
- the link between GPUs moves 50 GB/s (about one 400 Gb/s network port); the transfer cannot overlap the next step.
"""
import numpy as np

from serve_model import (BLOCK, CONFIG, Config, GPU_NAME, Request, kv_bytes_per_token, kv_capacity_tokens,
                         poisson_workload, simulate, step_cost)

PROMPT, OUTPUT = 2048, 256
SLO_TTFT = 0.300
SLO_TPOT = {"loose": 0.020, "tight": 0.010}
ATTAIN = 0.90                   # part of the requests that must meet both SLOs
LINK = 50e9                     # bytes per second between a prefill GPU and a decode GPU (an assumption)
GPUS = 4
N_REQ = 500                     # requests in each test
RATES = list(range(5, 81, 5))   # request rates for the whole cluster, per second


def kv_transfer_s(prompt=PROMPT):
    return prompt * kv_bytes_per_token() / LINK


def split(reqs, n):
    """Round-robin load balancer: request i goes to server i mod n."""
    parts = [[] for _ in range(n)]
    for i, r in enumerate(reqs):
        parts[i % n].append(r)
    return parts


def decode_pool(arrivals, max_seqs=256):
    """Decode-only continuous batching on one GPU. arrivals: list of (time ready, prompt, tokens left, request).
    Returns the times of the output tokens for each request (index into arrivals)."""
    kv_cap = kv_capacity_tokens()
    order = sorted(range(len(arrivals)), key=lambda i: arrivals[i][0])
    times = {i: [] for i in order}
    run, wait = [], []
    t, k = 0.0, 0
    while k < len(order) or run or wait:
        while k < len(order) and arrivals[order[k]][0] <= t:
            wait.append(order[k]); k += 1
        used = sum(arrivals[i][1] + len(times[i]) for i in run)
        while wait and len(run) < max_seqs and used + arrivals[wait[0]][1] + arrivals[wait[0]][2] <= kv_cap:
            i = wait.pop(0); run.append(i); used += arrivals[i][1]
        if not run:
            t = arrivals[order[k]][0]
            continue
        ctx = sum(arrivals[i][1] + 1 + len(times[i]) for i in run)
        t += step_cost(0, len(run), ctx)["time"]
        still = []
        for i in run:
            times[i].append(t)
            if len(times[i]) < arrivals[i][2]:
                still.append(i)
        run = still
    return times


def colocated(rate, gpus=GPUS, seed=17):
    reqs = poisson_workload(rate, N_REQ, PROMPT, OUTPUT, seed=seed)
    rows = []
    for part in split(reqs, gpus):
        for r in simulate(part, Config(chunked=True))["done"]:
            rows.append((r.first - r.arrival, (r.finish - r.first) / (r.made - 1)))
    return rows


def disaggregated(rate, n_prefill, gpus=GPUS, seed=17):
    reqs = poisson_workload(rate, N_REQ, PROMPT, OUTPUT, seed=seed)
    # prefill GPUs: each request ends after its first token (output = 1)
    firsts = {}
    for part in split(reqs, n_prefill):
        copy = [Request(r.rid, r.arrival, r.prompt, 1) for r in part]
        for r in simulate(copy, Config(chunked=True))["done"]:
            firsts[r.rid] = r.first
    # decode GPUs: the KV cache arrives after the transfer
    rows = []
    move = kv_transfer_s()
    for part in split(reqs, gpus - n_prefill):
        arr = [(firsts[r.rid] + move, r.prompt, r.output - 1, r) for r in part]
        times = decode_pool(arr)
        for i, (_, _, _, r) in enumerate(arr):
            ts = [firsts[r.rid]] + times[i]
            rows.append((firsts[r.rid] - r.arrival, (ts[-1] - ts[0]) / (len(ts) - 1)))
    return rows


def attainment(rows, tpot):
    return sum(1 for a, b in rows if a <= SLO_TTFT and b <= tpot) / len(rows)


def p90(rows, j):
    return float(np.percentile([r[j] for r in rows], 90))


def setups(gpus=GPUS):
    s = [("colocated", None)]
    s += [(f"{p} prefill + {gpus - p} decode", p) for p in range(1, gpus)]
    return s


def sweep():
    """For each setup and rate: the per-request (TTFT, TPOT) pairs, then goodput for each set of SLOs."""
    out = {}
    for name, p in setups():
        runs = {rate: (colocated(rate) if p is None else disaggregated(rate, p)) for rate in RATES}
        rows = [{"rate": rate, "ttft_p90": p90(res, 0), "tpot_p90": p90(res, 1),
                 **{f"attain_{k}": attainment(res, v) for k, v in SLO_TPOT.items()}} for rate, res in runs.items()]
        good = {k: max([r["rate"] for r in rows if r[f"attain_{k}"] >= ATTAIN], default=0) for k in SLO_TPOT}
        out[name] = {"rows": rows, "goodput": good}
    return out


if __name__ == "__main__":
    print(f"SIMULATION: Llama 3 8B, {GPU_NAME}, {GPUS} GPUs in each setup, round-robin load balancer")
    print(f"workload: {PROMPT:,} prompt + {OUTPUT} output tokens, Poisson arrivals, {N_REQ} requests for each rate")
    print(f"SLOs: TTFT <= {SLO_TTFT * 1e3:.0f} ms and TPOT <= " + " or ".join(f"{v * 1e3:.0f} ms ({k})" for k, v in SLO_TPOT.items())
          + f", for at least {ATTAIN:.0%} of requests")
    print(f"KV cache of one prompt: {PROMPT * kv_bytes_per_token() / 1e6:.0f} MB, "
          f"transfer at {LINK / 1e9:.0f} GB/s: {kv_transfer_s() * 1e3:.1f} ms (an assumed link)")
    res = sweep()
    print()
    print(f"{'rate/s':>7} " + " ".join(f"{n:>22}" for n in res))
    for i, rate in enumerate(RATES):
        cells = [f"{res[n]['rows'][i]['ttft_p90'] * 1e3:6.0f} ms {res[n]['rows'][i]['tpot_p90'] * 1e3:5.1f} ms" for n in res]
        print(f"{rate:>7} " + " ".join(f"{c:>22}" for c in cells))
    print("(each cell: TTFT p90 and TPOT p90)")
    print()
    print("goodput (requests/s for the 4 GPUs):")
    print(f"{'':24s}" + "".join(f"{k + ' SLO':>12}" for k in SLO_TPOT))
    for n, v in res.items():
        print(f"{n:24s}" + "".join(f"{v['goodput'][k]:>12}" for k in SLO_TPOT))
