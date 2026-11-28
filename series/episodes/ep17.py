"""Episode 17 - Scale and economics (Serving part, last episode of the series)."""
import importlib.util
import math
import sys
from functools import lru_cache

from common import EXAMPLES as EXAMPLES_DIR


def r(v, n=3):
    if isinstance(v, (list, tuple)):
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
def _disagg():
    return _load("ep17_disagg").sweep()


@lru_cache(maxsize=None)
def _autoscale():
    a = _load("ep17_autoscale")
    cal, cap, knee = a.calibrate()
    runs = {p: a.run(p, cal, cap, knee) for p in a.TARGET}
    return cal, cap, knee, runs, {p: a.score(v) for p, v in runs.items()}


@lru_cache(maxsize=None)
def _cost():
    c = _load("ep17_cost_router")
    single, (knee_rate, knee_tps) = c.throughputs()
    return single, knee_rate, knee_tps, c.serve()


@lru_cache(maxsize=None)
def _facts() -> dict:
    """The numbers that the narration says. They come from the example files, never from typing."""
    d, a, c = _load("ep17_disagg"), _load("ep17_autoscale"), _load("ep17_cost_router")
    dg = _disagg()
    cal, cap, knee, runs, sc = _autoscale()
    single, knee_rate, knee_tps, srv = _cost()
    best_tight = max((n for n in dg if n != "colocated"), key=lambda n: dg[n]["goodput"]["tight"])
    low = next(x for x in cal if x["busy"] >= 0.95)
    st = srv["stats"]
    return {
        "loose_ms": d.SLO_TPOT["loose"] * 1e3, "tight_ms": d.SLO_TPOT["tight"] * 1e3, "ttft_ms": d.SLO_TTFT * 1e3,
        "co_loose": dg["colocated"]["goodput"]["loose"], "co_tight": dg["colocated"]["goodput"]["tight"],
        "split_loose": dg["2 prefill + 2 decode"]["goodput"]["loose"],
        "split_tight": dg["2 prefill + 2 decode"]["goodput"]["tight"], "best_tight": best_tight,
        "cpu_pct": 100 / a.CPU_CORES, "busy_pct": low["busy"] * 100, "busy_rate": low["rate"],
        "busy_cap_pct": low["rate"] / cap * 100, "cap": cap,
        "cpu_miss": sc["cpu"]["miss_min"], "util_h": sc["gpu_util"]["gpu_hours"], "util_max": sc["gpu_util"]["replicas_max"],
        "queue_h": sc["queue"]["gpu_hours"], "queue_miss": sc["queue"]["miss_min"],
        "price": c.PRICE_GPU_HOUR, "single_tps": single, "knee_tps": knee_tps, "knee_rate": knee_rate,
        "cost_single": c.cost_per_million(single, 1.0), "cost_knee": c.cost_per_million(knee_tps, 1.0),
        "cost_knee10": c.cost_per_million(knee_tps, 0.10),
        "large_x": st["large"]["usd_per_m"] / st["small"]["usd_per_m"],
        "route_pct": (1 - srv["routed"] / srv["all_large"]) * 100, "n_req": len(c.REQUESTS),
    }


F = _facts()


def money(v):
    return f"${v:.2f}" if v >= 0.995 else f"{v * 100:.0f} cents" if v >= 0.095 else f"{v * 100:.1f} cents"


EPISODE = {
    "id": "ep17",
    "n": 17,
    "level": "Serving",
    "title": "Scale and economics",
    "blurb": "Many GPUs and a bill. Split prefill from decode, autoscale on the queue, compute the cost of a "
             "million tokens, route each request, and publish a benchmark that others can repeat.",
}

CHAPTERS = [
    ("disagg", "Split prefill and decode"),
    ("autoscale", "Autoscale on the queue"),
    ("cost", "The cost of a token"),
    ("router", "Route and budget"),
    ("publish", "Publish the benchmark"),
]

SEGMENTS = [
    ("disagg", "d1", "Now we add GPUs, and we pay for each hour of each GPU."),
    ("disagg", "d2", "In episode thirteen, prefill was compute-bound and decode was memory-bound. "
                     "On one GPU, they share each step."),
    ("disagg", "d3", "A long prompt makes its step slow. Every request that decodes in the same step must wait."),
    ("disagg", "d4", "Disaggregation puts prefill and decode on different GPUs. "
                     "After prefill, the KV cache moves over the network to a decode GPU."),
    ("disagg", "d5", "Goodput counts the requests per second that meet two SLOs: "
                     "time to first token, and time per output token."),
    ("disagg", "d6", f"We simulate four GPUs. At {F['loose_ms']:.0f} ms per token, colocated GPUs win: "
                     f"{F['co_loose']} against {F['split_loose']} requests per second."),
    ("disagg", "d7", f"At a tight {F['tight_ms']:.0f} ms, two prefill and two decode GPUs win: "
                     f"{F['split_tight']} against {F['co_tight']}. Your SLOs decide."),

    ("autoscale", "a1", "Traffic changes during the day. Kubernetes can add replicas, but it needs a signal."),
    ("autoscale", "a2", f"A GPU server works on the GPU. We assume CPU use near "
                        f"{F['cpu_pct']:.0f} percent, so a CPU rule never adds a replica."),
    ("autoscale", "a3", f"GPU busy time is not better. One replica is busy {F['busy_pct']:.0f} percent of the time "
                        f"at only {F['busy_cap_pct']:.0f} percent of its capacity."),
    ("autoscale", "a4", "The queue is the useful signal. vLLM counts the requests that wait, and KEDA can scale on that number."),
    ("autoscale", "a5", f"In a 30-minute ramp, the CPU rule keeps one replica. It misses the SLO for "
                        f"{F['cpu_miss']:.0f} minutes."),
    ("autoscale", "a6", f"The busy-time rule starts {F['util_max']} replicas at once: {F['util_h']:.1f} GPU-hours. "
                        f"The queue rule uses {F['queue_h']:.1f}, and misses the SLO for {F['queue_miss']:.0f} minutes."),

    ("cost", "c1", "Now the price of one token: the price of one GPU-hour, divided by the tokens of that hour."),
    ("cost", "c2", f"That is tokens per second, times 3,600, times utilization. "
                   f"We assume ${F['price']:.2f} per GPU-hour."),
    ("cost", "c3", f"One user alone gets {F['single_tps']:.0f} tokens per second. "
                   f"At the knee, the same GPU writes {F['knee_tps']:,.0f}."),
    ("cost", "c4", f"At full utilization, one million tokens costs {money(F['cost_single'])} for one user, "
                   f"and {money(F['cost_knee'])} at the knee."),
    ("cost", "c5", f"At 10 percent utilization, the cost at the knee rises to {money(F['cost_knee10'])}. "
                   f"Utilization changes the cost more than the price per hour."),
    ("cost", "c6", "Character.AI reports a 33 times lower serving cost, "
                   "from int8 numbers, fewer KV heads, and KV caches that layers share."),

    ("router", "r1", "Now, a router that looks at cost, speed and quality."),
    ("router", "r2", f"The small backend is Llama 3 8B on one GPU. The large one, Llama 3 70B on four GPUs, "
                     f"costs {F['large_x']:.0f} times more."),
    ("router", "r3", "For each request, the router picks the cheapest backend that is good enough and fast enough."),
    ("router", "r4", "A token budget layer caps each reply and counts the tokens of each customer. "
                     "When the budget is empty, it rejects the request."),
    ("router", "r5", f"On {F['n_req']} toy requests, the cost falls {F['route_pct']:.0f} percent. "
                     f"The log keeps the backend, the tokens and the cost of each request."),

    ("publish", "u1", "Last, publish numbers that other people can test again."),
    ("publish", "u2", "Sweep the request rate. Give the exact token lengths, and use a real mix of lengths."),
    ("publish", "u3", "Give p50, p95 and p99. Keep the two latencies separate, and do not report the point where the server preempts."),
    ("publish", "u4", "Count tokens with one tokenizer, and give the exact versions and commands."),
    ("publish", "u5", "This is the end of the series. You went from a line and a loss to classifiers, networks, and production."),
    ("publish", "u6", "You looked inside an LLM and built with one. You went deeper, and then you served one model at scale."),
    ("publish", "u7", "Now rent one GPU and serve one small model. Measure, change one knob, measure again, and publish the numbers."),
]

# TTS only: the subtitles keep the written form.
SPOKEN = [
    ("Character.AI", "Character A I"),
    ("Disaggregation", "Dis aggregation"),
    ("SLOs", "S L Os"),
    ("SLO", "S L O"),
    ("KEDA", "Keda"),
    ("vLLM", "V L L M"),
    ("KV", "K V"),
    ("int8", "int 8"),
    ("p50", "P 50"),
    ("p95", "P 95"),
    ("p99", "P 99"),
    ("70B", "70 B"),
    ("ms", "milliseconds"),
    ("Llama", "Lama"),
]

EXAMPLES = [
    {
        "title": "Colocated versus disaggregated serving",
        "file": "ep17_disagg.py",
        "ran": True,
        "about": "A simulation with the shared server model (serve_model.py): four GPUs, either colocated (each GPU does "
                 "prefill and decode, with chunked prefill) or split into prefill GPUs and decode GPUs. After prefill, the "
                 "KV cache moves over an assumed 50 GB/s link. Goodput is the highest request rate at which 90 % of the "
                 "requests meet both a time-to-first-token and a time-per-token SLO; it is computed for a loose and a tight "
                 "SLO. The workload and the SLOs are our assumptions.",
    },
    {
        "title": "Autoscale on queue depth",
        "file": "ep17_autoscale.py",
        "ran": True,
        "about": "First, one replica is simulated at many request rates: busy time, time to first token, capacity. Then a "
                 "30-minute traffic ramp runs on a fluid queue model with three autoscalers that use the Kubernetes HPA "
                 "rule on one signal each: CPU use (an assumption: near 1 core of 16), GPU busy time, and requests that "
                 "wait. A new replica is ready after an assumed 120 seconds.",
    },
    {
        "title": "Cost per million tokens, a router and a token budget",
        "file": "ep17_cost_router.py",
        "ran": True,
        "about": "The cost formula with simulated throughput (one user alone, and at the knee) and an assumed price of "
                 "$2.50 per GPU-hour, at four utilizations. Then two self-hosted backends from the roofline model "
                 "(Llama 3 8B on 1 GPU, Llama 3 70B on 4 GPUs) and a toy router: the cheapest backend that is good enough "
                 "and fast enough. Token budget middleware caps each reply, cuts or rejects requests when a tenant's daily "
                 "budget is empty, and logs the path and the cost.",
    },
    {
        "title": "Shared server model (used by episodes 13 to 17)",
        "file": "serve_model.py",
        "ran": True,
        "about": "The roofline step cost and a step-by-step scheduler in the style of vLLM V1: token budget, chunked prefill, "
                 "KV blocks of 16 tokens, preemption, optional prefix caching. Llama 3 8B and H100 numbers come from "
                 "episode 10. A model, not a measurement.",
    },
]

SOURCES = [
    {"label": "Topic map: weeks 8, 9 and 10, and the pre-publish checklist",
     "text": "patchy631, time-to-first-token: Learn LLM Inference Serving by Shipping One Service (CC BY 4.0). "
             "Paraphrased; its figures are the sources' own claims.",
     "url": "https://github.com/patchy631/time-to-first-token"},
    {"label": "Disaggregated prefill and decode, goodput under TTFT and TPOT SLOs",
     "text": "Zhong et al. 2024, DistServe, OSDI 2024. The paper reports up to 7.4 times more requests, or 12.6 times "
             "tighter SLOs, than colocated systems of that time. Our simulation does not reproduce this.",
     "url": "https://www.usenix.org/conference/osdi24/presentation/zhong-yinmin"},
    {"label": "Phase splitting across GPU types",
     "text": "Patel et al. 2024, Splitwise, ISCA 2024. Reports 1.4 times more throughput at 20 % lower cost.",
     "url": "https://arxiv.org/abs/2311.18677"},
    {"label": "KV-cache-centric disaggregated serving in production",
     "text": "Qin et al. 2025, Mooncake (Kimi), FAST 2025.",
     "url": "https://arxiv.org/abs/2407.00079"},
    {"label": "vLLM disaggregated prefilling",
     "text": "vLLM docs, Disaggregated Prefilling (experimental).",
     "url": "https://docs.vllm.ai/en/latest/features/disagg_prefill/"},
    {"label": "Kubernetes deployment",
     "text": "vLLM production-stack (Helm charts, router, observability).",
     "url": "https://github.com/vllm-project/production-stack"},
    {"label": "Autoscale on num_requests_waiting with KEDA, not on CPU",
     "text": "Red Hat Developer, How to set up KServe autoscaling for vLLM with KEDA (2025).",
     "url": "https://developers.redhat.com/articles/2025/09/23/how-set-kserve-autoscaling-vllm-keda"},
    {"label": "HPA rule: desired replicas = ceil(current replicas x current metric / target)",
     "text": "Kubernetes docs, Horizontal Pod Autoscaling.",
     "url": "https://kubernetes.io/docs/tasks/run-application/horizontal-pod-autoscale/"},
    {"label": "Cost per million tokens from the GPU-hour price, throughput and utilization",
     "text": "Tensor Economics, LLM Inference Economics from First Principles.",
     "url": "https://www.tensoreconomics.com/p/llm-inference-economics-from-first"},
    {"label": "33 times lower serving cost (int8 weights, activations and KV cache; multi-query attention; KV shared across layers)",
     "text": "Character.AI, Optimizing AI Inference at Character.AI. The figure is the company's own claim.",
     "url": "https://blog.character.ai/optimizing-ai-inference-at-character-ai-2/"},
    {"label": "Llama 3 70B configuration: 80 layers, model dimension 8192, 64 heads, 8 key/value heads",
     "text": "Dubey et al. 2024, The Llama 3 Herd of Models, Table 3.",
     "url": "https://arxiv.org/abs/2407.21783"},
    {"label": "Overview of the levers in this part",
     "text": "NVIDIA Technical Blog, Mastering LLM Techniques: Inference Optimization.",
     "url": "https://developer.nvidia.com/blog/mastering-llm-techniques-inference-optimization/"},
    {"label": "Numbers on screen",
     "text": "Every number comes from running the example files during the build. They are simulations with the "
             "shared roofline model, not GPU measurements. The workloads, SLOs, link speed, start-up time, CPU signal, "
             "GPU price and the router requests are our assumptions.",
     "url": None},
]


# Every number that the scenes show. Nothing on screen is typed by hand.
def nums() -> dict:
    d, a, c = _load("ep17_disagg"), _load("ep17_autoscale"), _load("ep17_cost_router")
    dg = _disagg()
    cal, cap, knee, runs, sc = _autoscale()
    single, knee_rate, knee_tps, srv = _cost()
    # one point every 30 s for the ramp plot
    ramp = {p: [{"m": r(x["t"] / 60, 2), "rate": r(x["rate"], 1), "ready": x["ready"], "queue": r(x["queue"], 0),
                 "ttft": r(min(x["ttft"], 9999), 3)} for x in v[::30]] for p, v in runs.items()}
    return {
        **{k: (r(v, 3) if isinstance(v, float) else v) for k, v in F.items()},
        "disagg": {
            "gpus": d.GPUS, "prompt": d.PROMPT, "output": d.OUTPUT, "attain": d.ATTAIN,
            "link_gb": d.LINK / 1e9, "move_ms": r(d.kv_transfer_s() * 1e3, 1),
            "kv_mb": r(d.PROMPT * _load("serve_model").kv_bytes_per_token() / 1e6, 0),
            "setups": [{"name": n, "loose": v["goodput"]["loose"], "tight": v["goodput"]["tight"]} for n, v in dg.items()],
        },
        "auto": {
            "cal": [{"rate": x["rate"], "busy": r(x["busy"], 3), "ttft": r(x["ttft_p50"], 4)} for x in cal],
            "cap": r(cap, 1), "knee": knee, "delay": a.START_DELAY, "period": a.PERIOD,
            "min_r": a.MIN_R, "max_r": a.MAX_R, "slo": a.SLO_TTFT, "targets": a.TARGET,
            "ramp": ramp, "score": {p: {k: r(v, 3) for k, v in s.items()} for p, s in sc.items()},
        },
        "cost": {
            "price": c.PRICE_GPU_HOUR, "single": r(single, 0), "knee_tps": r(knee_tps, 0), "knee_rate": knee_rate,
            "table": [{"util": u, "single": r(c.cost_per_million(single, u), 6), "knee": r(c.cost_per_million(knee_tps, u), 6)}
                      for u in c.UTILS],
            "prompt": c.PROMPT, "output": c.OUTPUT,
        },
        "router": {
            "backends": [{"name": n, "model": b["model"], "gpus": b["gpus"], "ms": r(b["step_ms"], 1),
                          "usd_m": r(b["usd_per_m"], 3), "tps": r(b["tps"], 0)} for n, b in srv["stats"].items()],
            "log": [{"tenant": x["tenant"], "text": x["text"], "backend": x["backend"], "tokens": x["tokens"],
                     "latency": r(x["latency"], 1), "budget": x.get("budget_s"), "cost": r(x["cost"], 7),
                     "hard": x.get("hard"), "note": x["note"]} for x in srv["log"]],
            "all_large": r(srv["all_large"], 6), "routed": r(srv["routed"], 6),
            "cap": c.MAX_TOKENS, "budgets": c.TENANT_BUDGET,
        },
        "series": 17,
    }
