"""Speculative decoding: the speedup at low load, the slowdown at high load, and the crossover (episode 16).

A SIMULATION on the shared roofline model (serve_model.py: Llama 3 8B, one H100), not a measurement.
Assumptions (all of them are choices, not facts about a real server):
- the draft model has the Llama 3.2 1B shape (16 layers, 8 KV heads of size 64, 1.24 B parameters);
- it writes K = 4 tokens for each request, one after the other; each draft step has 0.2 ms overhead
  (it runs inside one engine step, so it skips the scheduler);
- each draft token passes with chance ALPHA = 0.6, independent of the others;
- the large model then checks K + 1 positions for every request in ONE step (rejected tokens cost compute too);
- the average context is 640 tokens (512 prompt + half of 256 output).
Tokens kept for each check step: (1 - ALPHA^(K+1)) / (1 - ALPHA)  (Leviathan et al. 2023).
"""
import numpy as np

import serve_model as sm

DRAFT = {"layers": 16, "q_heads": 32, "kv_heads": 8, "head_dim": 64, "params": 1.24e9, "bytes": 2}
K = 4
ALPHA = 0.6
DRAFT_OVERHEAD = 0.2e-3
CTX = 640
PROMPT, OUTPUT = 512, 256


def tokens_per_check(alpha=ALPHA, k=K):
    return (1 - alpha ** (k + 1)) / (1 - alpha)


def per_token_ms(batch, alpha=ALPHA, k=K, ctx=CTX):
    """Time for one output token of one request (TPOT), without and with speculative decoding."""
    plain = sm.step_cost(0, batch, batch * ctx)
    check = sm.step_cost(batch * (k + 1), 0, batch * ctx, batch * ctx * (k + 1))
    draft = sum(sm.step_cost(0, batch, batch * (ctx + j), cfg=DRAFT, overhead=DRAFT_OVERHEAD)["time"] for j in range(k))
    spec = (check["time"] + draft) / tokens_per_check(alpha, k)
    return {"batch": batch, "plain": plain["time"] * 1e3, "spec": spec * 1e3, "speedup": plain["time"] / spec,
            "plain_bound": plain["bound"], "check_bound": check["bound"], "draft_ms": draft * 1e3,
            "check_ms": check["time"] * 1e3}


def crossover(alpha=ALPHA):
    """The smallest batch at which speculative decoding stops being faster."""
    for b in range(1, 1025):
        if per_token_ms(b, alpha)["speedup"] < 1:
            return b
    return None


def batch_at_rate(rates=(10, 20, 30, 40, 50, 60, 70, 80, 90, 100), n=600, seed=16):
    """Plain server: the average number of requests in the batch (time-weighted) at each arrival rate."""
    out = []
    for rate in rates:
        res = sm.simulate(sm.poisson_workload(rate, n, prompt=PROMPT, output=OUTPUT, seed=seed))
        tr = res["trace"]
        dt = np.array([x[4] for x in tr]); run = np.array([x[1] for x in tr])
        m = sm.summarize(res)
        out.append({"rate": rate, "batch": float((run * dt).sum() / dt.sum()), "tpot_ms": m["itl_p50"] * 1e3})
    return out


def rate_for_batch(b, table):
    xs = [r["batch"] for r in table]; ys = [r["rate"] for r in table]
    return float(np.interp(b, xs, ys))


if __name__ == "__main__":
    E = tokens_per_check()
    print(f"SIMULATION (roofline model): Llama 3 8B + a 1B draft model, K = {K}, ALPHA = {ALPHA}, context {CTX} tokens")
    print(f"tokens kept for each check step: (1 - {ALPHA}^{K + 1}) / (1 - {ALPHA}) = {E:.2f}")
    print()
    print(f"{'batch':>5} {'plain ms/token':>15} {'spec ms/token':>14} {'speedup':>8}  check step bound")
    for b in (1, 16, 64, 128, 160, 192, 256, 320, 384):
        r = per_token_ms(b)
        print(f"{b:>5} {r['plain']:15.2f} {r['spec']:14.2f} {r['speedup']:7.2f}x  {r['check_bound']}")
    bx = crossover()
    print(f"crossover: from a batch of {bx} requests, speculative decoding is slower")
    for a in (0.5, 0.7, 0.8):
        print(f"  with ALPHA = {a}: crossover at a batch of {crossover(a)}, speedup at batch 1: {per_token_ms(1, a)['speedup']:.2f}x")
    print()
    table = batch_at_rate()
    print(f"plain server simulation: {PROMPT} prompt + {OUTPUT} output tokens, Poisson arrivals")
    for r in table:
        print(f"  {r['rate']:>4} requests/s -> average batch {r['batch']:6.1f}, median time per token {r['tpot_ms']:5.2f} ms")
    print(f"the crossover batch ({bx}) appears at about {rate_for_batch(bx, table):.0f} requests per second")
    print("publish the crossover, not only the best speedup")
