"""Unit economics and a router with a token budget. Arithmetic and a TOY policy; no GPU, no network.

Part 1: cost per million output tokens = price per GPU-hour / (tokens per second x 3600 x utilization) x 1,000,000.
        The tokens per second come from examples/serve_model.py (Llama 3 8B, one H100): one user alone, and the busiest
        load before a queue forms (the knee). The price is an ASSUMPTION: $2.50 per GPU-hour. Prices change.
Part 2: two self-hosted backends, small (Llama 3 8B on 1 GPU) and large (Llama 3 70B on 4 GPUs). Their speed comes from
        the same roofline step model at a batch of 64; for 70B we multiply bandwidth and compute by 4 and ignore the
        cost of talking between the GPUs (so the 70B numbers are too good). Llama 3 70B: 80 layers, model dimension 8192,
        64 attention heads, 8 key/value heads (Llama 3 paper, Table 3).
Part 3: a router (cost, latency, quality) and token budget middleware on 8 made-up requests. The "hard" labels and the
        rule that only the large model can answer hard requests are part of the TOY.
"""
import math

from serve_model import (CONFIG, GPU_BANDWIDTH, GPU_FLOPS, poisson_workload, simulate, step_cost, summarize)

PRICE_GPU_HOUR = 2.50           # US dollars per GPU-hour (an assumption; check a provider)
PROMPT, OUTPUT = 512, 128
UTILS = [1.0, 0.5, 0.25, 0.10]  # share of the hours paid that serve real traffic

# ---------------------------------------------------------------- part 1: cost per million tokens


def cost_per_million(tokens_per_s, util, price=PRICE_GPU_HOUR, gpus=1):
    return gpus * price / (tokens_per_s * 3600 * util) * 1e6


def throughputs():
    """Output tokens per second for one user alone and at the knee (serve_model, open loop)."""
    one = summarize(simulate(poisson_workload(0.5, 60, PROMPT, OUTPUT, seed=17)))
    single_user = 1 / one["itl_p50"]             # one request decoding alone
    best = None
    for rate in range(10, 121, 10):
        m = summarize(simulate(poisson_workload(rate, 800, PROMPT, OUTPUT, seed=17)))
        if m["queue_max"] == 0:
            best = (rate, m["throughput"])
    return single_user, best


# ---------------------------------------------------------------- part 2: two backends
LLAMA_70B = {"layers": 80, "q_heads": 64, "kv_heads": 8, "head_dim": 8192 // 64, "params": 70.6e9, "bytes": 2}
BATCH, CTX = 64, 1024
BACKENDS = {
    "small": {"model": "Llama 3 8B", "cfg": CONFIG, "gpus": 1, "hard_ok": False},
    "large": {"model": "Llama 3 70B", "cfg": LLAMA_70B, "gpus": 4, "hard_ok": True},
}


def backend_stats(util=0.5):
    out = {}
    for name, b in BACKENDS.items():
        g = b["gpus"]
        kv = 2 * b["cfg"]["layers"] * b["cfg"]["kv_heads"] * b["cfg"]["head_dim"] * 2
        step = step_cost(0, BATCH, BATCH * CTX, cfg=b["cfg"], flops=GPU_FLOPS * g, bw=GPU_BANDWIDTH * g,
                         kv_bytes=kv)["time"]
        pre = step_cost(PROMPT, 0, 0, PROMPT * PROMPT // 2, cfg=b["cfg"], flops=GPU_FLOPS * g, bw=GPU_BANDWIDTH * g,
                        kv_bytes=kv)["time"]
        tps = BATCH / step
        out[name] = {**b, "step_ms": step * 1e3, "prefill_ms": pre * 1e3, "tps": tps,
                     "usd_per_m": cost_per_million(tps, util, gpus=g)}
    return out


# ---------------------------------------------------------------- part 3: router + token budget
REQUESTS = [  # (tenant, text, hard, max_tokens asked, latency budget in seconds)
    ("free", "Translate 'good morning' into French.", False, 50, 2.0),
    ("pro", "Summarize this contract and list each clause that changes refunds.", True, 600, 15.0),
    ("free", "Is this review positive? 'Great bike, fast delivery.'", False, 20, 2.0),
    ("pro", "Find the bug in this function and explain the failing test.", True, 400, 4.0),
    ("free", "Write a 2,000-word story about a robot.", False, 4000, 60.0),
    ("pro", "Extract the order id from: 'My order A-1042 is late.'", False, 20, 1.0),
    ("free", "Plan a database migration with zero downtime.", True, 800, 30.0),
    ("free", "Fix the spelling: 'recieve the pakage'.", False, 30, 2.0),
]
MAX_TOKENS = 1024                            # cap for every request
TENANT_BUDGET = {"free": 1500, "pro": 50000}  # output tokens per tenant per day


def predict_latency(b, tokens):
    return (b["prefill_ms"] + tokens * b["step_ms"]) / 1e3


def route(hard, tokens, budget_s, stats):
    """Cheapest backend that is good enough (quality) and fast enough (latency).
    If none is fast enough, the fastest backend that is good enough."""
    good = [n for n, b in stats.items() if b["hard_ok"] or not hard]
    fast = [n for n in good if predict_latency(stats[n], tokens) <= budget_s]
    if fast:
        return min(fast, key=lambda n: stats[n]["usd_per_m"]), "cheapest that passes"
    return min(good, key=lambda n: predict_latency(stats[n], tokens)), "none in budget: fastest"


def serve(requests=REQUESTS, util=0.5):
    stats = backend_stats(util)
    used = {t: 0 for t in TENANT_BUDGET}
    log = []
    for tenant, text, hard, asked, budget_s in requests:
        tokens = min(asked, MAX_TOKENS)
        left = TENANT_BUDGET[tenant] - used[tenant]
        if left <= 0:
            log.append({"tenant": tenant, "text": text, "backend": "-", "tokens": 0, "cost": 0.0, "latency": 0.0,
                        "note": "rejected: daily token budget is empty (HTTP 429)"})
            continue
        note = "capped at 1,024" if tokens < asked else ""
        if tokens > left:
            tokens, note = left, f"cut to the {left} tokens left today"
        name, why = route(hard, tokens, budget_s, stats)
        b = stats[name]
        used[tenant] += tokens
        log.append({"tenant": tenant, "text": text, "hard": hard, "backend": name, "tokens": tokens, "asked": asked,
                    "cost": tokens * b["usd_per_m"] / 1e6, "latency": predict_latency(b, tokens),
                    "budget_s": budget_s, "note": (why + ("; " + note if note else ""))})
    all_large = sum(x["tokens"] for x in log) * stats["large"]["usd_per_m"] / 1e6   # the same tokens, all on large
    routed = sum(x["cost"] for x in log)
    return {"stats": stats, "log": log, "all_large": all_large, "routed": routed, "used": used}


if __name__ == "__main__":
    single, (knee_rate, knee_tps) = throughputs()
    print(f"PART 1  cost per million output tokens (SIMULATED throughput, ASSUMED ${PRICE_GPU_HOUR:.2f} per GPU-hour)")
    print(f"Llama 3 8B on one H100, {PROMPT} prompt + {OUTPUT} output tokens")
    print(f"one user alone        : {single:7.0f} output tokens/s")
    print(f"knee ({knee_rate} requests/s): {knee_tps:7.0f} output tokens/s ({knee_tps / single:.0f} times more)")
    print(f"{'utilization':>12} {'one user':>12} {'at the knee':>12}")
    for u in UTILS:
        print(f"{u:>12.0%} {'$' + format(cost_per_million(single, u), '.2f'):>12} "
              f"{'$' + format(cost_per_million(knee_tps, u), '.3f'):>12}")
    print()
    d = serve()
    print(f"PART 2  two backends (roofline model, batch {BATCH}, contexts of {CTX:,} tokens, utilization 50 %)")
    for n, b in d["stats"].items():
        print(f"  {n:5s} {b['model']:11s} on {b['gpus']} GPU: prefill {b['prefill_ms']:5.1f} ms, "
              f"{b['step_ms']:5.1f} ms per token, {b['tps']:6.0f} tokens/s, ${b['usd_per_m']:.3f} per million tokens")
    print()
    print(f"PART 3  router + token budget (TOY: made-up requests; max_tokens cap {MAX_TOKENS:,}; daily budgets "
          f"{TENANT_BUDGET})")
    for x in d["log"]:
        if x["backend"] == "-":
            print(f"  {x['tenant']:4s} REJECT                         {x['text'][:44]:44s} {x['note']}")
            continue
        print(f"  {x['tenant']:4s} {x['backend']:5s} {x['tokens']:>5} tok {x['latency']:5.1f}s/{x['budget_s']:<4.0f}s "
              f"${x['cost']:.6f}  {x['text'][:44]:44s} {x['note']}")
    print(f"cost, the same tokens all on the large backend: ${d['all_large']:.6f}")
    print(f"cost, routed                                 : ${d['routed']:.6f}  ({(1 - d['routed'] / d['all_large']) * 100:.0f} % less)")
    print(f"tokens used today: {d['used']}")
