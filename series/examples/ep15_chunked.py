"""Chunked prefill vs prefill-first scheduling, and the token budget. A SIMULATION with examples/serve_model.py
(roofline step cost for Llama 3 8B on one H100, vLLM-V1-style scheduler). Not a GPU measurement.

Part 1, one stall: 32 requests decode; then one 16,384-token prompt arrives.
  prefill-first: the next step does the whole prompt, and every running request waits for it.
  chunked: the prompt goes in chunks of the token budget, next to the decodes of every step.
Part 2, a busy server: Poisson arrivals, prompt and output lengths with a heavy tail (made-up workload, seeded).
Part 3, the token budget (vLLM max_num_batched_tokens) with chunked prefill, on the same workload.
"""
from serve_model import Config, Request, poisson_workload, simulate, summarize

RATE = 6                 # requests per second
N = 400                  # requests
PROMPT, OUTPUT = 4096, 256   # mean lengths (log-normal)
BUDGET = 2048            # token budget for parts 1 and 2
WARMUP = 5.0             # seconds; requests that arrive earlier are not counted
BUDGETS = [256, 512, 1024, 2048, 4096, 8192]


def stall(chunked, budget=BUDGET, long_prompt=16_384, at=0.5):
    """Inter-token times of request 0 (one of 32 short chats) around the arrival of one long prompt."""
    reqs = [Request(i, 0.0, 512, 400) for i in range(32)]
    reqs.append(Request(99, at, long_prompt, 16))
    res = simulate(reqs, Config(chunked=chunked, token_budget=budget))
    r0 = next(r for r in res["done"] if r.rid == 0)
    times = r0.token_times
    gaps = [(round(b, 4), round((b - a) * 1e3, 2)) for a, b in zip(times, times[1:]) if 0.3 <= b <= 1.2]
    return {"gaps": gaps, "max_gap_ms": max(g for _, g in gaps), "normal_ms": sorted(g for _, g in gaps)[len(gaps) // 2],
            "n_long_gaps": sum(g > 20 for _, g in gaps)}


def busy(chunked, budget=BUDGET):
    w = poisson_workload(RATE, N, prompt=PROMPT, output=OUTPUT, heavy=True, seed=15)
    return summarize(simulate(w, Config(chunked=chunked, token_budget=budget)), warmup=WARMUP)


def budget_sweep():
    return [{"budget": b, **busy(True, b)} for b in BUDGETS]


def ms(v):
    return f"{v * 1e3:7.0f} ms"


if __name__ == "__main__":
    print("SIMULATION (serve_model.py): Llama 3 8B, 16-bit, one H100 SXM, roofline step cost")
    print()
    print(f"part 1: 32 chats decode, then one 16,384-token prompt arrives at 0.5 s (token budget {BUDGET})")
    for ch in (False, True):
        s = stall(ch)
        name = "chunked prefill" if ch else "prefill-first  "
        print(f"  {name}: longest gap between two tokens of a chat {s['max_gap_ms']:6.1f} ms "
              f"(normal {s['normal_ms']:.1f} ms)")
    print()
    print(f"part 2: {RATE} requests/s, {N} requests, mean prompt {PROMPT}, mean output {OUTPUT} tokens (heavy tail)")
    print(f"  {'':<16}{'TTFT p50':>10}{'TTFT p99':>10}{'ITL p50':>10}{'ITL p99':>10}{'tokens/s':>10}")
    for ch in (False, True):
        m = busy(ch)
        name = "chunked prefill" if ch else "prefill-first"
        print(f"  {name:<16}{ms(m['ttft_p50'])}{ms(m['ttft_p99'])}{m['itl_p50'] * 1e3:7.1f} ms{m['itl_p99'] * 1e3:7.1f} ms"
              f"{m['throughput']:10.0f}")
    print()
    print("part 3: token budget sweep, chunked prefill, same workload")
    print(f"  {'budget':>8}{'TTFT p50':>10}{'TTFT p99':>10}{'ITL p50':>10}{'ITL p99':>10}")
    for m in budget_sweep():
        print(f"  {m['budget']:>8}{ms(m['ttft_p50'])}{ms(m['ttft_p99'])}{m['itl_p50'] * 1e3:7.1f} ms{m['itl_p99'] * 1e3:7.1f} ms")
