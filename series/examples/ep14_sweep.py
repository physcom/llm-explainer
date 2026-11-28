"""Two load sweeps on the simulated server: an open-loop request-rate sweep and a closed-loop concurrency sweep.

The server is a SIMULATION (examples/serve_model.py: Llama 3 8B on one H100), not a measurement.
Fixed lengths, as a benchmark should use: they set the size of the KV cache.

Open loop (like GuideLLM or `vllm bench serve` with a request rate): Poisson arrivals at a set rate for 12 seconds,
512 prompt + 128 output tokens. Throughput = output tokens written between second 2 and the last arrival.
The knee: the last rate before throughput rises by less than half of the added load.

Closed loop (like genai-perf with a concurrency): N users, each sends its next request when the last one ends,
512 prompt + 512 output tokens, max_num_seqs = 1024 for this test. The knee: the last N before a doubling of the
users adds less than 10 percent throughput. Preemption: the scheduler frees the KV cache of a request and runs it again.
"""
from serve_model import Config, poisson_workload, simulate, summarize

RATES = [10, 20, 40, 60, 70, 80, 85, 90, 95, 100, 110, 120]
SECONDS, WARMUP = 12, 2.0
RATE_PROMPT, RATE_OUTPUT = 512, 128
USERS = [1, 2, 4, 8, 16, 32, 64, 128, 256, 512, 1024]
USER_PROMPT, USER_OUTPUT = 512, 512


def rate_sweep(rates=RATES):
    rows = []
    for rate in rates:
        reqs = poisson_workload(rate, int(rate * SECONDS), prompt=RATE_PROMPT, output=RATE_OUTPUT)
        last = reqs[-1].arrival
        res = simulate(reqs)
        m = summarize(res, warmup=WARMUP)
        toks = sum(1 for r in res["done"] for x in r.token_times if WARMUP <= x < last)
        wait = [w for (t, _, w, _, _, _) in res["trace"] if t <= last]
        rows.append({"rate": rate, "tps": toks / (last - WARMUP), "offered": rate * RATE_OUTPUT,
                     "ttft_p50": m["ttft_p50"], "ttft_p99": m["ttft_p99"],
                     "itl_p50": m["itl_p50"], "itl_p99": m["itl_p99"],
                     "waiting_max": max(wait), "kv_peak": m["kv_peak"], "preemptions": m["preemptions"]})
    return rows


def rate_knee(rows):
    for a, b in zip(rows, rows[1:]):
        if (b["tps"] - a["tps"]) < 0.5 * (b["offered"] - a["offered"]):
            return a["rate"]
    return rows[-1]["rate"]


def user_sweep(users=USERS):
    rows = []
    for n in users:
        res = simulate(None, Config(max_seqs=1024), concurrency=n, closed_n=max(4 * n, 32),
                       prompt=USER_PROMPT, output=USER_OUTPUT)
        m = summarize(res)
        rows.append({"users": n, "tps": m["throughput"], "ttft_p50": m["ttft_p50"], "ttft_p99": m["ttft_p99"],
                     "itl_p50": m["itl_p50"], "itl_p99": m["itl_p99"], "waiting_max": m["queue_max"],
                     "kv_peak": m["kv_peak"], "preemptions": m["preemptions"]})
    return rows


def user_knee(rows):
    for a, b in zip(rows, rows[1:]):
        if b["tps"] < 1.10 * a["tps"]:
            return a["users"]
    return rows[-1]["users"]


def first_preemption(rows):
    return next((r["users"] for r in rows if r["preemptions"] > 0), None)


if __name__ == "__main__":
    print("SIMULATION (serve_model, one H100, Llama 3 8B), not a measurement")
    print()
    print(f"OPEN LOOP: Poisson arrivals for {SECONDS} s, {RATE_PROMPT} prompt + {RATE_OUTPUT} output tokens")
    print(f"{'rate/s':>6} {'offered':>8} {'tok/s':>7} {'TTFT p50':>9} {'TTFT p99':>9} {'ITL p99':>8} {'waiting':>8} {'KV':>5}")
    rr = rate_sweep()
    for r in rr:
        print(f"{r['rate']:>6} {r['offered']:>8,} {r['tps']:>7,.0f} {r['ttft_p50'] * 1e3:7.0f}ms {r['ttft_p99'] * 1e3:7.0f}ms "
              f"{r['itl_p99'] * 1e3:6.1f}ms {r['waiting_max']:>8} {r['kv_peak']:5.0%}")
    print(f"knee: {rate_knee(rr)} requests/s (above it, throughput rises by less than half of the added load)")
    print()
    print(f"CLOSED LOOP: N users, {USER_PROMPT} prompt + {USER_OUTPUT} output tokens, max_num_seqs 1024")
    print(f"{'users':>6} {'tok/s':>7} {'TTFT p50':>9} {'TTFT p99':>9} {'ITL p50':>8} {'waiting':>8} {'KV':>5} {'preempt':>8}")
    ur = user_sweep()
    for r in ur:
        print(f"{r['users']:>6} {r['tps']:>7,.0f} {r['ttft_p50'] * 1e3:7.0f}ms {r['ttft_p99'] * 1e3:7.0f}ms "
              f"{r['itl_p50'] * 1e3:6.1f}ms {r['waiting_max']:>8} {r['kv_peak']:5.0%} {r['preemptions']:>8}")
    print(f"knee: {user_knee(ur)} users (one more doubling adds less than 10% throughput)")
    print(f"first preemption: {first_preemption(ur)} users (the KV cache is full)")
