"""The serving metrics from one simulated run: TTFT, inter-token latency (ITL), end-to-end latency, percentiles.

The server is a SIMULATION (examples/serve_model.py: Llama 3 8B on one H100, roofline step cost, vLLM-V1-style
scheduler). It is not a measurement of a real GPU. The traffic: Poisson arrivals at 60 requests per second, with
heavy-tailed (log-normal) prompt and output lengths, mean 512 and 128 tokens. Requests in the first 2 seconds are
left out (warm-up).

Part 2 estimates percentiles the way Prometheus does (histogram_quantile): it keeps only a count for each bucket and
draws a straight line inside the bucket. The bucket edges below are an example, not vLLM's own edges.
Part 3 computes "ITL" in two common ways from the same run: different tools use different definitions.
Part 4 counts the tokens of one text with two toy tokenizers: tokens per second depends on the tokenizer.
"""
import re

import numpy as np

from serve_model import poisson_workload, simulate, summarize

RATE, N, WARMUP = 60, 1200, 2.0
BUCKETS = [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1.0, 2.5, 5.0, 10.0]   # seconds (example edges), then +Inf
QS = (50, 95, 99)


def run(rate=RATE, n=N, heavy=True):
    res = simulate(poisson_workload(rate, n, heavy=heavy))
    reqs = [r for r in res["done"] if r.arrival >= WARMUP]
    return res, reqs


def latencies(reqs):
    ttft = np.array([r.first - r.arrival for r in reqs])
    itl = np.array([b - a for r in reqs for a, b in zip(r.token_times, r.token_times[1:])])
    e2e = np.array([r.finish - r.arrival for r in reqs])
    return ttft, itl, e2e


def histogram_quantile(q, values, edges=BUCKETS):
    """Prometheus histogram_quantile: find the bucket that holds rank q x count, then interpolate linearly
    between its lower and upper edge (the lowest bucket starts at 0)."""
    counts = [int(np.sum(values <= e)) for e in edges]          # cumulative counts, as Prometheus stores them
    total = len(values)
    rank = q * total
    for i, c in enumerate(counts):
        if c >= rank:
            lo = edges[i - 1] if i else 0.0
            below = counts[i - 1] if i else 0
            return lo + (edges[i] - lo) * (rank - below) / max(c - below, 1)
    return edges[-1]                                           # rank in the +Inf bucket: Prometheus returns the top edge


def bucket_counts(values, edges=BUCKETS):
    cum = [int(np.sum(values <= e)) for e in edges] + [len(values)]
    return [cum[0]] + [b - a for a, b in zip(cum, cum[1:])]     # count in each bucket, last one is +Inf


def one_request(reqs):
    """The request with the median end-to-end latency: e2e = TTFT + the sum of its gaps."""
    e2e = sorted(reqs, key=lambda r: r.finish - r.arrival)
    r = e2e[len(e2e) // 2]
    gaps = np.diff(r.token_times)
    return {"rid": r.rid, "prompt": r.prompt, "output": r.made, "ttft": r.first - r.arrival,
            "itl_mean": float(gaps.mean()), "e2e": r.finish - r.arrival,
            "rebuilt": (r.first - r.arrival) + float(gaps.mean()) * (r.made - 1)}


def itl_definitions(reqs):
    """Three numbers that tools call 'inter-token latency' or 'time per output token'."""
    gaps = np.concatenate([np.diff(r.token_times) for r in reqs if r.made > 1])
    tpot = [(r.finish - r.first) / (r.made - 1) for r in reqs if r.made > 1]
    per_tok = [(r.finish - r.arrival) / r.made for r in reqs]
    return {"gap_mean": float(gaps.mean()),          # mean of all gaps between tokens (TTFT not included)
            "tpot_mean": float(np.mean(tpot)),       # per request: (e2e - TTFT) / (tokens - 1), then the mean
            "e2e_per_token": float(np.mean(per_tok))}  # per request: e2e / tokens (TTFT included), then the mean


TEXT = ("Open the Orders page, select the order, and click Cancel. "
        "Refunds for cancelled orders arrive within five business days.")


def tokenizers(text=TEXT):
    """Two TOY tokenizers: A splits words and punctuation; B also cuts each word into pieces of at most 4 letters."""
    a = re.findall(r"\w+|[^\w\s]", text)
    b = [w[i:i + 4] for w in a for i in range(0, len(w), 4)]
    return {"a": len(a), "b": len(b)}


if __name__ == "__main__":
    res, reqs = run()
    ttft, itl, e2e = latencies(reqs)
    m = summarize(res, warmup=WARMUP)
    print(f"SIMULATION (serve_model, one H100, Llama 3 8B): {RATE} requests/s, heavy-tailed lengths, "
          f"{len(reqs)} requests after a {WARMUP:.0f} s warm-up")
    print(f"throughput {m['throughput']:,.0f} output tokens/s, waiting queue max {m['queue_max']}, "
          f"KV cache peak {m['kv_peak']:.0%}")
    print()
    print(f"{'metric':<10}{'mean':>9}{'p50':>9}{'p95':>9}{'p99':>9}   (milliseconds)")
    for name, v in (("TTFT", ttft), ("ITL", itl), ("e2e", e2e)):
        print(f"{name:<10}{v.mean() * 1e3:9.1f}" + "".join(f"{np.percentile(v, q) * 1e3:9.1f}" for q in QS))
    print()
    o = one_request(reqs)
    print(f"one request (median e2e): {o['prompt']} prompt tokens, {o['output']} output tokens")
    print(f"  TTFT {o['ttft'] * 1e3:.1f} ms + mean ITL {o['itl_mean'] * 1e3:.2f} ms x {o['output'] - 1} "
          f"= {o['rebuilt'] * 1e3:.1f} ms   (end-to-end: {o['e2e'] * 1e3:.1f} ms)")
    print()
    print("PROMETHEUS-STYLE ESTIMATE of TTFT percentiles from bucket counts (example bucket edges, seconds)")
    lo = ["0"] + [f"{x:g}" for x in BUCKETS]
    hi = [f"{x:g}" for x in BUCKETS] + ["+Inf"]
    print("count in each bucket:", " ".join(f"({a},{b}]:{c}" for a, b, c in zip(lo, hi, bucket_counts(ttft)) if c))
    for q in QS:
        est, true = histogram_quantile(q / 100, ttft), np.percentile(ttft, q)
        print(f"  p{q}: estimate {est * 1e3:6.1f} ms, exact {true * 1e3:6.1f} ms  ({(est - true) / true:+.0%})")
    print()
    d = itl_definitions(reqs)
    print("'ITL' FROM THE SAME RUN, THREE DEFINITIONS")
    print(f"  mean gap between tokens            : {d['gap_mean'] * 1e3:6.2f} ms")
    print(f"  mean of (e2e - TTFT) / (tokens - 1): {d['tpot_mean'] * 1e3:6.2f} ms")
    print(f"  mean of e2e / tokens (has TTFT in) : {d['e2e_per_token'] * 1e3:6.2f} ms")
    print()
    t = tokenizers()
    print(f"TOY TOKENIZERS, one text of {len(TEXT)} characters: A = {t['a']} tokens, B = {t['b']} tokens")
    print(f"  the same reply in the same time: B reports {t['b'] / t['a']:.2f} times the tokens per second of A")
