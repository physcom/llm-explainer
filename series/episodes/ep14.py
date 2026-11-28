"""Episode 14 - Measure and load test (Serving)."""
import importlib.util
import sys
from functools import lru_cache

import numpy as np

from common import EXAMPLES as EXAMPLES_DIR


def r(v, n=3):
    if isinstance(v, (list, tuple, np.ndarray)):
        return [r(x, n) for x in v]
    return round(float(v), n)


@lru_cache(maxsize=None)
def _load(name: str):
    """Import an example file (examples/ is not a package)."""
    if str(EXAMPLES_DIR) not in sys.path:
        sys.path.insert(0, str(EXAMPLES_DIR))
    spec = importlib.util.spec_from_file_location(name, EXAMPLES_DIR / f"{name}.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


@lru_cache(maxsize=None)
def _metrics():
    me = _load("ep14_metrics")
    res, reqs = me.run()
    ttft, itl, e2e = me.latencies(reqs)
    est = {q: me.histogram_quantile(q / 100, ttft) for q in me.QS}
    true = {q: float(np.percentile(ttft, q)) for q in me.QS}
    return {"me": me, "res": res, "reqs": reqs, "ttft": ttft, "itl": itl, "e2e": e2e, "est": est, "true": true,
            "one": me.one_request(reqs), "defs": me.itl_definitions(reqs), "tok": me.tokenizers()}


@lru_cache(maxsize=None)
def _sweep():
    sw = _load("ep14_sweep")
    rr, ur = sw.rate_sweep(), sw.user_sweep()
    return {"sw": sw, "rates": rr, "users": ur, "rate_knee": sw.rate_knee(rr), "user_knee": sw.user_knee(ur),
            "preempt": sw.first_preemption(ur)}


@lru_cache(maxsize=None)
def _lengths():
    return _load("ep14_lengths").compare()


def _facts() -> dict:
    m, s, ln = _metrics(), _sweep(), _lengths()
    rk = s["rate_knee"]
    rows = {x["rate"]: x for x in s["rates"]}
    urows = {x["users"]: x for x in s["users"]}
    return {
        "rate": m["me"].RATE, "n": len(m["reqs"]),
        "ttft_mean": m["ttft"].mean() * 1e3, "ttft_p99": m["true"][99] * 1e3, "est_p99": m["est"][99] * 1e3,
        "rate_knee": rk, "knee_tps": rows[rk]["tps"], "knee_p99": rows[rk]["ttft_p99"] * 1e3,
        "top_rate": 100, "top_p99": rows[100]["ttft_p99"] * 1e3,
        "rate_prompt": s["sw"].RATE_PROMPT, "rate_output": s["sw"].RATE_OUTPUT,
        "user_knee": s["user_knee"], "preempt": s["preempt"], "preempt_n": urows[s["preempt"]]["preemptions"],
        "len_u": ln["uniform"]["ttft_p99"] * 1e3, "len_h": ln["heavy"]["ttft_p99"] * 1e3,
        "itl_lo": min(m["defs"].values()) * 1e3, "itl_hi": max(m["defs"].values()) * 1e3,
        "tok_a": m["tok"]["a"], "tok_b": m["tok"]["b"],
    }


F = _facts()

EPISODE = {
    "id": "ep14",
    "n": 14,
    "level": "Serving",
    "title": "Measure and load test",
    "blurb": "Build the lens before you tune. TTFT, inter-token latency, percentiles, and a load sweep that finds the "
             "knee before the server falls over.",
}

CHAPTERS = [
    ("metrics", "The numbers that matter"),
    ("tails", "Percentiles and the tail"),
    ("sweep", "Sweep the load"),
    ("knee", "The knee"),
    ("honest", "An honest benchmark"),
]

SEGMENTS = [
    ("metrics", "m1", "Episode thirteen said: measure before you optimize. So first, we build the lens."),
    ("metrics", "m2", "Our server is a simulation of one H100 that runs Llama 3 8B, not a measurement."),
    ("metrics", "m3", "TTFT is the time to first token: from the arrival of the request to the first output token."),
    ("metrics", "m4", "Inter-token latency, or ITL, is the time between two output tokens of one request."),
    ("metrics", "m5", "End-to-end latency is TTFT plus one ITL for each further token. Prefill sets the first part, and decode sets the rest."),
    ("metrics", "m6", "Throughput counts output tokens per second for all users. Queue depth counts the requests that wait for a slot."),
    ("metrics", "m7", "vLLM sends these numbers to Prometheus, and Grafana draws them. Define each panel, or delete it."),

    ("tails", "t1", f"Here are {F['n']:,} requests at {F['rate']} per second, with real-life lengths. Most are short, and a few are very long."),
    ("tails", "t2", f"The mean TTFT is {F['ttft_mean']:.0f} milliseconds. But one request in 100 waits {F['ttft_p99']:.0f} milliseconds or more."),
    ("tails", "t3", "A mean hides the slow tail. So report percentiles: p50 is the middle, and p95 and p99 show the tail."),
    ("tails", "t4", "Prometheus does not keep each value. It counts the values in buckets, and it estimates percentiles from these counts."),
    ("tails", "t5", f"Inside a bucket, it draws a straight line. So it says {F['est_p99']:.0f} milliseconds for p99, not {F['ttft_p99']:.0f}."),
    ("tails", "t6", "So put bucket edges near the latency limits that you promise to your users."),

    ("sweep", "s1", "One load level tells you little. So sweep the load, from low to past the limit of the server."),
    ("sweep", "s2", "An open-loop test sends requests at random times, at a set rate. It does not wait for the answers."),
    ("sweep", "s3", "A closed-loop test has a set number of users. Each user sends a new request when its last request ends."),
    ("sweep", "s4", f"Fix the lengths, because they set the size of the KV cache. Here: {F['rate_prompt']} prompt and {F['rate_output']} output tokens."),
    ("sweep", "s5", f"Up to {F['rate_knee']} requests per second, throughput rises with the load, and TTFT stays low."),

    ("knee", "k1", f"Above {F['rate_knee']}, throughput stops near {round(F['knee_tps'], -2):,.0f} tokens per second. "
                   f"But p99 TTFT climbs to {F['top_p99']:,.0f} milliseconds."),
    ("knee", "k2", "This point is the knee. It is the most useful point on the curve, so report it."),
    ("knee", "k3", f"Now the closed-loop sweep. Throughput rises up to {F['user_knee']} users. After that, more users only wait longer."),
    ("knee", "k4", f"At {F['preempt']} users, the KV cache is full. So the scheduler preempts requests and runs them again later."),
    ("knee", "k5", "Watch the queue and the KV cache use. Report the knee, not the collapse at the preemption point."),

    ("honest", "h1", "Next, the traffic. These two tests have the same mean lengths, but one has a heavy tail."),
    ("honest", "h2", f"With the heavy tail, p99 TTFT is {F['len_h']:.0f} milliseconds, not {F['len_u']:.0f}. Uniform lengths hide this tail."),
    ("honest", "h3", f"Tools can disagree. On one run, three definitions of ITL give {F['itl_lo']:.1f} to {F['itl_hi']:.1f} milliseconds."),
    ("honest", "h4", f"Tokenizers differ too: one toy text gives {F['tok_a']} tokens or {F['tok_b']}. So count tokens with one tokenizer."),
    ("honest", "h5", "Pin the engine versions, and publish the exact commands. Then a critic can run your test again."),
    ("honest", "h6", "Now we can see the server. Next, we look inside the scheduler: what the engine does at each step."),
]

# TTS only: the subtitles keep the written form.
SPOKEN = [
    ("TTFT", "T T F T"),
    ("ITL", "I T L"),
    ("p50", "P 50"),
    ("p95", "P 95"),
    ("p99", "P 99"),
    ("vLLM", "V L L M"),
    ("KV", "K V"),
    ("H100", "H 100"),
    ("Llama", "Lama"),
    ("Grafana", "Grafahna"),
]

EXAMPLES = [
    {
        "title": "TTFT, ITL and percentiles from one run",
        "file": "ep14_metrics.py",
        "ran": True,
        "about": "One run of the shared server simulation (serve_model.py: Llama 3 8B on one H100, not a real GPU) at 60 "
                 "requests per second with heavy-tailed lengths. It prints the mean, p50, p95 and p99 of TTFT, inter-token "
                 "latency and end-to-end latency, and rebuilds one request's end-to-end time from TTFT and its gaps. Then it "
                 "estimates TTFT percentiles from bucket counts, the way Prometheus histogram_quantile does, and compares them "
                 "with the exact values. Last, three definitions of 'ITL' on the same run, and two toy tokenizers on one text.",
    },
    {
        "title": "Rate sweep and concurrency sweep",
        "file": "ep14_sweep.py",
        "ran": True,
        "about": "An open-loop sweep (Poisson arrivals, 10 to 120 requests per second, 512 + 128 tokens) and a closed-loop "
                 "sweep (1 to 1,024 users, 512 + 512 tokens) on the simulated server. For each load it prints throughput, "
                 "TTFT and ITL percentiles, the largest waiting queue, the KV cache use and the preemptions, and it finds "
                 "the knee of each curve with a stated rule.",
    },
    {
        "title": "Uniform against heavy-tailed lengths",
        "file": "ep14_lengths.py",
        "ran": True,
        "about": "Two runs at the same rate and the same mean lengths. In one, every request has 512 + 128 tokens. In the "
                 "other, lengths come from a log-normal distribution, so a few requests are very long. The table shows "
                 "how much the p99 latencies change.",
    },
]

SOURCES = [
    {"label": "Topic map: weeks 3 and 5, the pre-publish checklist and the decision points",
     "text": "patchy631, Learn LLM Inference Serving by Shipping One Service (time-to-first-token), README, CC BY 4.0.",
     "url": "https://github.com/patchy631/time-to-first-token"},
    {"label": "What the vLLM metrics measure (running and waiting requests, latency histograms)",
     "text": "vLLM documentation, Metrics design.",
     "url": "https://docs.vllm.ai/en/latest/design/v1/metrics/"},
    {"label": "Prometheus and Grafana for a vLLM server",
     "text": "vLLM documentation, Prometheus and Grafana example.",
     "url": "https://docs.vllm.ai/en/latest/examples/online_serving/prometheus_grafana/"},
    {"label": "TTFT, time per output token, latency and throughput",
     "text": "Databricks, LLM Inference Performance Engineering: Best Practices.",
     "url": "https://www.databricks.com/blog/llm-inference-performance-engineering-best-practices"},
    {"label": "Benchmark metrics and how tools define them (some include TTFT in ITL)",
     "text": "NVIDIA Technical Blog, LLM Inference Benchmarking: Fundamental Concepts.",
     "url": "https://developer.nvidia.com/blog/llm-inference-benchmarking-fundamental-concepts/"},
    {"label": "Sweep the request rate; leave out the saturation point",
     "text": "Modal, LLM Engine Almanac: How to benchmark LLM engines.",
     "url": "https://modal.com/llm-almanac/how-to-benchmark"},
    {"label": "Rate sweeps from a synchronous baseline to saturation",
     "text": "vLLM project, GuideLLM.",
     "url": "https://github.com/vllm-project/guidellm"},
    {"label": "vllm bench serve",
     "text": "vLLM documentation, Benchmark CLI.",
     "url": "https://docs.vllm.ai/en/latest/benchmarking/cli/"},
    {"label": "Concurrency sweeps",
     "text": "NVIDIA Triton, perf_analyzer and genai-perf.",
     "url": "https://github.com/triton-inference-server/perf_analyzer"},
    {"label": "histogram_quantile: linear interpolation inside a bucket",
     "text": "Prometheus documentation, Query functions, histogram_quantile().",
     "url": "https://prometheus.io/docs/prometheus/latest/querying/functions/#histogram_quantile"},
    {"label": "Numbers on screen",
     "text": "Every number comes from running the example files during the build. The server is a simulation "
             "(examples/serve_model.py: roofline step cost and a vLLM-V1-style scheduler; Llama 3 8B, H100 data sheet), "
             "not a measurement of a GPU. The bucket edges, the request lengths and the two tokenizers are examples that "
             "we chose for the lesson.",
     "url": None},
]


def nums() -> dict:
    m, s, ln = _metrics(), _sweep(), _lengths()
    me = m["me"]
    ttft = m["ttft"]
    # TTFT histogram for the scene: log-spaced bins from 5 ms to 1 s
    edges = np.geomspace(0.005, 1.0, 24)
    counts, _ = np.histogram(np.clip(ttft, edges[0], edges[-1] * 0.999), bins=edges)
    o = m["one"]
    wl = _load("serve_model").poisson_workload
    sample_u = [q.output for q in wl(60, 24)]
    sample_h = [q.output for q in wl(60, 24, heavy=True)]
    return {
        "F": {k: (r(v, 2) if isinstance(v, float) else v) for k, v in F.items()},
        "hist": {"edges_ms": r(edges * 1e3, 2), "counts": [int(c) for c in counts]},
        "ttft": {"mean": r(ttft.mean() * 1e3, 1), **{f"p{q}": r(m["true"][q] * 1e3, 1) for q in me.QS}},
        "itl": {"mean": r(m["itl"].mean() * 1e3, 1), **{f"p{q}": r(np.percentile(m["itl"], q) * 1e3, 1) for q in me.QS}},
        "e2e": {"mean": r(m["e2e"].mean() * 1e3, 0), **{f"p{q}": r(np.percentile(m["e2e"], q) * 1e3, 0) for q in me.QS}},
        "one": {"prompt": o["prompt"], "output": o["output"], "ttft": r(o["ttft"] * 1e3, 1),
                "itl": r(o["itl_mean"] * 1e3, 2), "e2e": r(o["e2e"] * 1e3, 0)},
        "buckets": {"edges_ms": [e * 1e3 for e in me.BUCKETS], "counts": me.bucket_counts(ttft)},
        "est": {f"p{q}": r(m["est"][q] * 1e3, 1) for q in me.QS},
        "defs": {k: r(v * 1e3, 2) for k, v in m["defs"].items()},
        "tok": m["tok"], "text": me.TEXT,
        "run": {k: r(v, 2) for k, v in _load("serve_model").summarize(m["res"], warmup=me.WARMUP).items()
                if k in ("throughput", "queue_max", "kv_peak")},
        "rates": [{k: (r(v, 4) if isinstance(v, float) else v) for k, v in x.items()} for x in s["rates"]],
        "users": [{k: (r(v, 4) if isinstance(v, float) else v) for k, v in x.items()} for x in s["users"]],
        "rate_knee": s["rate_knee"], "user_knee": s["user_knee"], "preempt": s["preempt"],
        "rate_len": [s["sw"].RATE_PROMPT, s["sw"].RATE_OUTPUT], "user_len": [s["sw"].USER_PROMPT, s["sw"].USER_OUTPUT],
        "lengths": {k: {kk: r(vv, 4) for kk, vv in v.items()} for k, v in ln.items()},
        "sample_u": sample_u, "sample_h": sample_h,
    }
