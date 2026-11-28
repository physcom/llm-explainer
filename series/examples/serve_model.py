"""Shared model of one LLM server, for episodes 13-17 (the Serving part). It is a SIMULATION, not a measurement.

Part 1, the cost of one engine step, follows the roofline model. A step reads the weights once and the
KV cache of every token in the batch, and it does about 2 x params FLOPs for each token. Its time is the larger of
(bytes / memory bandwidth) and (FLOPs / peak compute), plus a fixed overhead for each step.

Part 2 is a step-by-step scheduler, in the style of the vLLM V1 scheduler:
- each step has a token budget; running requests that decode take 1 token each, first;
- the rest of the budget goes to prefill. With chunked prefill, a long prompt can split over several steps.
  Without it, a step does either prefill or decode, and prefill goes first (the old default);
- the KV cache has a fixed size in blocks of 16 tokens. When a running request needs a new block and no block
  is free, the scheduler preempts the newest request: its blocks are freed, and it starts again later (recompute);
- optional prefix caching: blocks of a shared prompt start stay in memory and other requests reuse them.
  (A simplification: the model does not charge memory for the shared blocks, and it never evicts them.)

Numbers: Llama 3 8B and the H100 bandwidth come from examples/ep10_kv_cache.py (episode 10), so all episodes agree.
Peak compute: NVIDIA H100 SXM data sheet, BF16 Tensor Core, 1,979 TFLOPS "with sparsity", so 989.4 TFLOPS dense.
STEP_OVERHEAD and MEM_UTIL are assumptions. Real servers reach a smaller part of the peak than this model.
This file is a library. Do not edit it in one episode only: other episodes import it.
"""
import math
from dataclasses import dataclass, field

import numpy as np

from ep10_kv_cache import CONFIG, GPU_BANDWIDTH, GPU_MEMORY, GPU_NAME, kv_bytes_per_token, weight_bytes

GPU_FLOPS = 989.4e12            # FLOP/s, H100 SXM, BF16 dense (data sheet: 1,979 TFLOPS with sparsity)
RIDGE = GPU_FLOPS / GPU_BANDWIDTH   # FLOPs per byte where the two roofs meet
STEP_OVERHEAD = 1e-3            # 1 ms for each engine step: scheduling, kernel launches, sampling (an assumption)
MEM_UTIL = 0.90                 # part of GPU memory that the server may use (vLLM --gpu-memory-utilization default)
BLOCK = 16                      # tokens in one KV block (vLLM default)
HIDDEN = CONFIG["q_heads"] * CONFIG["head_dim"]   # 4096


def kv_capacity_tokens(cfg=CONFIG, bits=16, mem=GPU_MEMORY, util=MEM_UTIL, kv_bytes=None):
    """Tokens of KV cache that fit next to the weights."""
    per_tok = kv_bytes or kv_bytes_per_token(cfg)
    return int((mem * util - weight_bytes(cfg, bits)) // per_tok)


def step_cost(prefill_tokens=0, decode_seqs=0, decode_ctx=0, prefill_ctx=0, cfg=CONFIG, bits=16,
              flops=GPU_FLOPS, bw=GPU_BANDWIDTH, overhead=STEP_OVERHEAD, kv_bytes=None):
    """Time of one engine step (seconds) and which roof limits it.

    prefill_tokens : prompt tokens that this step processes (all requests together)
    decode_seqs    : requests that write one token in this step
    decode_ctx     : sum of the context lengths of those requests (their KV cache is read)
    prefill_ctx    : sum over prefill chunks of chunk tokens x (tokens before the chunk + half the chunk), for causal attention
    """
    per_tok = kv_bytes or kv_bytes_per_token(cfg)
    tokens = prefill_tokens + decode_seqs
    layers = cfg["layers"]
    f = 2 * cfg["params"] * tokens                              # matrix multiplies with the weights
    f += 4 * layers * HIDDEN * (decode_ctx + prefill_ctx)       # attention: scores and weighted sum
    b = weight_bytes(cfg, bits)                                 # every step reads all weights once
    b += per_tok * (decode_ctx + tokens)                        # read the cache, write new keys and values
    t_mem, t_cmp = b / bw, f / flops
    return {"time": max(t_mem, t_cmp) + overhead, "t_mem": t_mem, "t_compute": t_cmp,
            "flops": f, "bytes": b, "intensity": f / b, "bound": "compute" if t_cmp > t_mem else "memory"}


# ---------------------------------------------------------------- part 2: the scheduler simulation
@dataclass
class Request:
    rid: int
    arrival: float
    prompt: int
    output: int
    prefix: int = 0              # tokens at the start of the prompt that other requests share (for prefix caching)
    done_prompt: int = 0         # prompt tokens already processed
    made: int = 0                # output tokens written
    first: float | None = None   # time of the first output token
    token_times: list = field(default_factory=list)
    finish: float | None = None
    preempted: int = 0
    cached: int = 0              # prompt tokens found in the prefix cache


@dataclass
class Config:
    token_budget: int = 8192     # vLLM max_num_batched_tokens
    max_seqs: int = 256          # vLLM max_num_seqs
    chunked: bool = True         # chunked prefill (default in vLLM V1 and SGLang)
    prefix_cache: bool = False
    kv_tokens: int | None = None # KV capacity in tokens (default: what fits on the GPU)
    bits: int = 16
    spec: dict | None = None     # speculative decoding: {"k": draft tokens, "alpha": acceptance rate, "draft_cost": part}


def poisson_workload(rate, n, prompt=512, output=128, seed=13, heavy=False, prefix=0):
    """n requests with Poisson arrivals at `rate` per second. heavy=True draws lengths from a log-normal
    distribution with the same mean (a heavy tail, as in real chat traffic)."""
    rng = np.random.default_rng(seed)
    t = np.cumsum(rng.exponential(1 / rate, n))
    if heavy:
        sig = 1.0
        ps = np.maximum(16, rng.lognormal(math.log(prompt) - sig ** 2 / 2, sig, n)).astype(int)
        os_ = np.maximum(4, rng.lognormal(math.log(output) - sig ** 2 / 2, sig, n)).astype(int)
    else:
        ps, os_ = np.full(n, prompt), np.full(n, output)
    return [Request(i, float(t[i]), int(ps[i]), int(os_[i]), prefix=min(prefix, int(ps[i]) - 1)) for i in range(n)]


def _blocks(tokens):
    return -(-tokens // BLOCK)


def simulate(requests, cfg: Config = Config(), concurrency=None, closed_n=None, prompt=512, output=128, seed=13,
             max_time=3600.0):
    """Run the scheduler until every request ends. Returns a result dict (see summarize()).

    Open loop: pass `requests` (with arrival times).
    Closed loop (like a load tester with N users): pass concurrency=N and closed_n=total requests;
    each user sends a new request when the last one ends.
    """
    kv_cap = cfg.kv_tokens or kv_capacity_tokens(bits=cfg.bits)
    free_blocks = kv_cap // BLOCK
    rng = np.random.default_rng(seed)
    if concurrency:
        reqs = [Request(i, 0.0, prompt, output) for i in range(concurrency)]
        pending = list(reqs)
        sent = concurrency
    else:
        reqs = sorted(requests, key=lambda r: r.arrival)
        pending = list(reqs)
        sent = len(reqs)
    waiting, running, done = [], [], []
    cache = set()                 # prefix blocks in the prefix cache (shared start of the prompt)
    t, steps = 0.0, 0
    trace = []                    # (time, running, waiting, kv_used_fraction, step_time, bound)
    pi = 0
    preemptions = 0
    while True:
        while pi < len(pending) and pending[pi].arrival <= t:
            waiting.append(pending[pi]); pi += 1
        if not waiting and not running:
            if pi >= len(pending):
                break
            t = pending[pi].arrival
            continue
        # --- decide what this step does
        budget = cfg.token_budget
        prefill = []                                   # (request, chunk tokens)

        def admit(budget, whole):
            """Move waiting requests into the batch while blocks, budget and seats allow."""
            nonlocal free_blocks
            while waiting and budget > 0 and len(running) < cfg.max_seqs:
                r = waiting[0]
                hit = 0
                if cfg.prefix_cache and r.prefix and (r.prefix // BLOCK) in cache:
                    hit = (r.prefix // BLOCK) * BLOCK
                new_blocks = _blocks(r.prompt + 1) - hit // BLOCK
                if new_blocks > free_blocks:
                    break                              # no room in the KV cache: wait
                left = r.prompt - hit
                if whole and left > budget and prefill:
                    break                              # no chunking: a prompt never splits
                c = left if whole else min(budget, left)
                waiting.pop(0)
                r.cached = hit; r.done_prompt = hit
                free_blocks -= new_blocks
                running.append(r)
                prefill.append((r, c)); budget -= c
                if cfg.prefix_cache and r.prefix:
                    cache.add(r.prefix // BLOCK)
            return budget

        if not cfg.chunked:
            admit(budget, whole=True)                  # old default: new prompts first, as a prefill-only step
        plan_dec = [] if prefill else [r for r in running if r.done_prompt >= r.prompt]
        # KV blocks for decode growth: a request needs a new block when its length is on a block border
        need = {r.rid for r in plan_dec if (r.prompt + r.made) % BLOCK == 0}
        while len(need) > free_blocks and running:
            victim = running.pop()                      # preempt the newest request (recompute later)
            free_blocks += _blocks(victim.prompt + max(victim.made, 1)) - victim.cached // BLOCK
            victim.done_prompt, victim.made, victim.first, victim.token_times = 0, 0, None, []
            victim.preempted += 1; victim.cached = 0
            preemptions += 1
            waiting.insert(0, victim)
            plan_dec = [r for r in plan_dec if r is not victim]
            need.discard(victim.rid)
        free_blocks -= len(need)
        if cfg.chunked:
            budget -= len(plan_dec)
            for r in [r for r in running if r.done_prompt < r.prompt]:   # prompts that started in an earlier step
                if budget <= 0:
                    break
                c = min(budget, r.prompt - r.done_prompt)
                prefill.append((r, c)); budget -= c
            admit(budget, whole=False)
        if not plan_dec and not prefill:
            if pi < len(pending):                       # nothing can run: jump to the next arrival
                t = max(t, pending[pi].arrival)
                continue
            break
        # --- cost of the step
        p_tok = sum(c for _, c in prefill)
        p_ctx = sum(c * (r.done_prompt + c / 2) for r, c in prefill)   # causal: token i attends to the tokens up to i
        d_ctx = sum(r.prompt + r.made for r in plan_dec)
        sc = step_cost(p_tok, len(plan_dec), d_ctx, p_ctx, bits=cfg.bits)
        dt = sc["time"]
        gain = {}
        if cfg.spec and plan_dec:
            k, a = cfg.spec["k"], cfg.spec["alpha"]
            ver = step_cost(p_tok + len(plan_dec) * (k + 1), 0, 0, p_ctx + d_ctx * (k + 1), bits=cfg.bits)
            ver_mem = ver["t_mem"] + d_ctx * kv_bytes_per_token() / GPU_BANDWIDTH
            dec_only = step_cost(0, len(plan_dec), d_ctx, bits=cfg.bits)["time"]
            draft = cfg.spec.get("draft_cost", 0.1) * k * dec_only     # the draft model runs for the decodes only
            dt = max(ver_mem, ver["t_compute"]) + STEP_OVERHEAD + draft
            for r in plan_dec:                          # accepted tokens + 1 from the large model
                n = 1
                while n <= k and rng.random() < a:
                    n += 1
                gain[r.rid] = n
        t += dt
        steps += 1
        for r, c in prefill:
            r.done_prompt += c
            if r.done_prompt >= r.prompt and r.first is None:   # last chunk of the prompt also writes token 1
                r.first = t; r.made = 1; r.token_times.append(t)
        for r in plan_dec:
            n = min(gain.get(r.rid, 1), r.output - r.made)
            for j in range(n):
                r.token_times.append(t)
            r.made += n
            nb = _blocks(r.prompt + r.made) - _blocks(r.prompt + r.made - n)
            free_blocks -= max(0, nb - (1 if r.rid in need else 0))
        still = []
        for r in running:
            if r.first is not None and r.made >= r.output:
                r.finish = t
                free_blocks += _blocks(r.prompt + max(r.made, 1)) - r.cached // BLOCK
                done.append(r)
                if concurrency and sent < closed_n:
                    nr = Request(sent, t, prompt, output); sent += 1
                    pending.append(nr)
            else:
                still.append(r)
        running = still
        used = 1 - free_blocks / (kv_cap // BLOCK)
        trace.append((t, len(running), len(waiting), used, dt, sc["bound"]))
        if t > max_time:
            break
    return {"done": done, "trace": trace, "steps": steps, "time": t, "preemptions": preemptions,
            "kv_tokens": kv_cap, "unfinished": len(waiting) + len(running) + (len(pending) - pi)}


def pct(values, q):
    return float(np.percentile(values, q)) if len(values) else float("nan")


def summarize(res, warmup=0.0):
    """Latency metrics, in the definitions of the vLLM metrics and NVIDIA benchmarking docs.
    TTFT = first token time - arrival. ITL = time between two output tokens of one request.
    Requests that arrive before `warmup` seconds are left out."""
    rs = [r for r in res["done"] if r.arrival >= warmup]
    ttft = [r.first - r.arrival for r in rs]
    itl = [b - a for r in rs for a, b in zip(r.token_times, r.token_times[1:])]
    e2e = [r.finish - r.arrival for r in rs]
    out_tokens = sum(r.made for r in res["done"])
    t0 = min((r.arrival for r in res["done"]), default=0.0)
    span = max(res["time"] - t0, 1e-9)
    q = [w for (_, _, w, _, _, _) in res["trace"]]
    return {
        "n": len(rs),
        "ttft_p50": pct(ttft, 50), "ttft_p95": pct(ttft, 95), "ttft_p99": pct(ttft, 99),
        "ttft_mean": float(np.mean(ttft)) if ttft else float("nan"),
        "itl_p50": pct(itl, 50), "itl_p95": pct(itl, 95), "itl_p99": pct(itl, 99),
        "itl_mean": float(np.mean(itl)) if itl else float("nan"),
        "e2e_p50": pct(e2e, 50), "e2e_p99": pct(e2e, 99),
        "throughput": out_tokens / span,           # output tokens per second
        "req_per_s": len(res["done"]) / span,
        "queue_max": max(q) if q else 0, "queue_mean": float(np.mean(q)) if q else 0.0,
        "preemptions": res["preemptions"], "unfinished": res["unfinished"],
        "kv_peak": max((u for (_, _, _, u, _, _) in res["trace"]), default=0.0),
    }


if __name__ == "__main__":
    print(f"MODEL OF ONE SERVER (a simulation): Llama 3 8B, 16-bit, {GPU_NAME}")
    print(f"bandwidth {GPU_BANDWIDTH / 1e12:.2f} TB/s, compute {GPU_FLOPS / 1e12:.1f} TFLOP/s, "
          f"ridge point {RIDGE:.0f} FLOPs per byte")
    print(f"KV capacity: {kv_capacity_tokens():,} tokens ({MEM_UTIL:.0%} of {GPU_MEMORY / 1e9:.0f} GB, minus "
          f"{weight_bytes() / 1e9:.0f} GB of weights)")
    for b in (1, 8, 64, 256):
        s = step_cost(0, b, b * 1024)
        print(f"decode step, batch {b:>3}, 1,024-token contexts: {s['time'] * 1e3:6.2f} ms, {s['bound']}-bound, "
              f"intensity {s['intensity']:.0f}")
    s = step_cost(2048, 0, 0, 2048 * 2048 // 2)
    print(f"prefill step, 2,048 prompt tokens         : {s['time'] * 1e3:6.2f} ms, {s['bound']}-bound, "
          f"intensity {s['intensity']:.0f}")
    print()
    print("open-loop test: 600 requests, 512 prompt + 128 output tokens, Poisson arrivals")
    print(f"{'rate/s':>7} {'TTFT p50':>9} {'TTFT p99':>9} {'ITL p50':>8} {'ITL p99':>8} {'tok/s':>7} {'queue max':>9}")
    for rate in (5, 20, 40, 60):
        m = summarize(simulate(poisson_workload(rate, 600)))
        print(f"{rate:>7} {m['ttft_p50'] * 1e3:8.0f}ms {m['ttft_p99'] * 1e3:8.0f}ms {m['itl_p50'] * 1e3:7.1f}ms "
              f"{m['itl_p99'] * 1e3:7.1f}ms {m['throughput']:7.0f} {m['queue_max']:9d}")
