"""Uniform lengths against heavy-tailed lengths, at the same rate and the same mean lengths.

The server is a SIMULATION (examples/serve_model.py: Llama 3 8B on one H100), not a measurement.
Both tests: Poisson arrivals at 60 requests per second, 1,200 requests, mean 512 prompt and 128 output tokens.
"Uniform": every request has exactly 512 + 128 tokens. "Heavy-tailed": log-normal lengths (sigma 1) with the
same mean, so most requests are short and a few are very long. Requests in the first 2 seconds are left out.
"""
import numpy as np

from serve_model import poisson_workload, simulate, summarize

RATE, N, WARMUP = 60, 1200, 2.0


def compare(rate=RATE, n=N):
    out = {}
    for name, heavy in (("uniform", False), ("heavy", True)):
        reqs = poisson_workload(rate, n, heavy=heavy)
        res = simulate(reqs)
        m = summarize(res, warmup=WARMUP)
        outs = np.array([r.output for r in reqs])
        prompts = np.array([r.prompt for r in reqs])
        out[name] = {"prompt_mean": float(prompts.mean()), "output_mean": float(outs.mean()),
                     "output_p50": float(np.percentile(outs, 50)), "output_p99": float(np.percentile(outs, 99)),
                     "output_max": int(outs.max()), "prompt_max": int(prompts.max()),
                     **{k: m[k] for k in ("ttft_p50", "ttft_p99", "ttft_mean", "itl_p50", "itl_p99",
                                          "e2e_p50", "e2e_p99", "kv_peak", "queue_max")}}
    return out


if __name__ == "__main__":
    c = compare()
    print(f"SIMULATION (serve_model, one H100, Llama 3 8B): {RATE} requests/s, {N} requests")
    print(f"{'':<22}{'uniform':>10}{'heavy':>10}")
    rows = [("prompt tokens, mean", "prompt_mean", 1, "{:10.0f}"), ("prompt tokens, max", "prompt_max", 1, "{:10d}"),
            ("output tokens, mean", "output_mean", 1, "{:10.0f}"), ("output tokens, p50", "output_p50", 1, "{:10.0f}"),
            ("output tokens, p99", "output_p99", 1, "{:10.0f}"), ("output tokens, max", "output_max", 1, "{:10d}"),
            ("TTFT p50 (ms)", "ttft_p50", 1e3, "{:10.1f}"), ("TTFT p99 (ms)", "ttft_p99", 1e3, "{:10.1f}"),
            ("ITL p50 (ms)", "itl_p50", 1e3, "{:10.1f}"), ("ITL p99 (ms)", "itl_p99", 1e3, "{:10.1f}"),
            ("e2e p50 (ms)", "e2e_p50", 1e3, "{:10.0f}"), ("e2e p99 (ms)", "e2e_p99", 1e3, "{:10.0f}"),
            ("waiting queue, max", "queue_max", 1, "{:10d}")]
    for label, k, s, f in rows:
        u, h = c["uniform"][k], c["heavy"][k]
        print(f"{label:<22}" + (f.format(u * s if s != 1 else u)) + (f.format(h * s if s != 1 else h)))
    print(f"TTFT p99 heavy / uniform: {c['heavy']['ttft_p99'] / c['uniform']['ttft_p99']:.1f} times")
