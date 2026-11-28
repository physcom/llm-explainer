"""Autoscale on queue depth, not on CPU or GPU utilization. A SIMULATION, not a measurement.

Step 1 calibrates ONE replica (one GPU, Llama 3 8B) with examples/serve_model.py: for each request rate, the share of
time that the engine is busy (what a "GPU utilization" panel shows), the time to first token (TTFT), and the most
requests per second that the replica can finish (its capacity).

Step 2 runs a traffic ramp over 30 minutes on a fluid queue model: each second, the ready replicas finish up to
(replicas x capacity) requests, and the rest waits in the queue (vLLM: num_requests_waiting). TTFT = the TTFT of one
replica at its share of the load + the time in the queue. Three autoscalers look at one signal every 30 seconds and
use the Kubernetes HPA rule: desired replicas = ceil(replicas x signal / target), and scale down only to the
highest wish of the last 5 minutes (the HPA default stabilization window).

Assumptions (ours): 512 prompt + 128 output tokens; a new replica is ready 120 s after the decision (start the pod,
load 16 GB of weights); 1 to 10 replicas; the CPU signal: the engine keeps one of 16 host CPU cores busy, so CPU use
stays near 1/16 at every load (on a GPU server, the work is on the GPU, not the CPU).
"""
import math

import numpy as np

from serve_model import poisson_workload, simulate, summarize

PROMPT, OUTPUT = 512, 128
CAL_RATES = [1, 2, 5, 10, 20, 40, 60, 80, 90, 100, 110, 130]
START_DELAY = 120               # seconds until a new replica serves (an assumption)
PERIOD = 30                     # seconds between two autoscaler decisions (HPA default sync period is 15 s)
MIN_R, MAX_R = 1, 10
SLO_TTFT = 0.5                  # seconds
CPU_CORES = 16                  # host CPU cores; the engine keeps one busy (an assumption)
TARGET = {"cpu": 0.60, "gpu_util": 0.80, "queue": 5}   # HPA targets: 60 % CPU, 80 % busy, 5 waiting per replica
DURATION = 30 * 60
STABILIZE = 300                 # seconds: HPA scale-down stabilization window (Kubernetes default)
HEADROOM = 0.70                 # the queue autoscaler keeps each replica below 70 % of its capacity when no queue waits


def calibrate():
    rows = []
    for rate in CAL_RATES:
        res = simulate(poisson_workload(rate, 800 if rate > 5 else 200, PROMPT, OUTPUT, seed=17))
        m = summarize(res)
        busy = sum(x[4] for x in res["trace"]) / (res["time"] - res["done"][0].arrival)
        rows.append({"rate": rate, "busy": min(busy, 1.0), "ttft_p50": m["ttft_p50"], "ttft_p99": m["ttft_p99"],
                     "done_per_s": m["req_per_s"], "queue_max": m["queue_max"]})
    cap = max(r["done_per_s"] for r in rows)
    knee = max(r["rate"] for r in rows if r["queue_max"] == 0)
    return rows, cap, knee


def traffic(t):
    """Requests per second at second t: quiet, a 10-minute ramp, a peak, then a fall."""
    m = t / 60
    if m < 5:
        return 40.0
    if m < 15:
        return 40.0 + (560.0 - 40.0) * (m - 5) / 10
    if m < 22:
        return 560.0
    return max(100.0, 560.0 - (560.0 - 100.0) * (m - 22) / 4)


def run(policy, cal, cap, knee):
    rates = np.array([r["rate"] for r in cal], float)
    ttft1 = np.array([r["ttft_p50"] for r in cal])
    busy1 = np.array([r["busy"] for r in cal])
    ready, pending = MIN_R, []          # pending: times when started replicas become ready
    target_r = MIN_R
    q = 0.0
    out, history = [], []
    for t in range(DURATION):
        ready += sum(1 for p in pending if p == t)
        pending = [p for p in pending if p > t]
        lam = traffic(t)
        capacity = ready * cap
        served = min(q + lam, capacity)
        q = q + lam - served
        share = min(lam / ready, knee)                     # load on one replica (below its knee)
        ttft = float(np.interp(share, rates, ttft1)) + q / capacity
        signal = {
            "cpu": 1 / CPU_CORES,                          # the assumption in the docstring
            "gpu_util": float(np.interp(min(lam / ready, cap), rates, busy1)),
            "queue": q / ready,                             # num_requests_waiting per replica
        }[policy]
        if t % PERIOD == 0 and t > 0:
            total = ready + len(pending)
            want = math.ceil(total * signal / TARGET[policy]) if signal > 0 else MIN_R
            if policy == "queue" and q < 1:                # no queue: keep 30 % headroom over the arrival rate
                want = max(MIN_R, math.ceil(lam / (HEADROOM * cap)))
            want = max(MIN_R, min(MAX_R, want))
            history.append((t, want))
            if want < total:                               # HPA scale-down stabilization: the highest wish of 5 minutes
                want = max(w for (tt, w) in history if tt > t - STABILIZE)
            if want > total:
                pending += [t + START_DELAY] * (want - total)
            elif want < total and not pending:
                ready = want
            target_r = want
        out.append({"t": t, "rate": lam, "ready": ready, "queue": q, "ttft": ttft, "signal": signal, "target": target_r})
    return out


def score(rows):
    ttft = np.array([r["ttft"] for r in rows])
    return {"gpu_hours": sum(r["ready"] for r in rows) / 3600, "ttft_max": float(ttft.max()),
            "miss_min": float((ttft > SLO_TTFT).sum() / 60), "queue_max": max(r["queue"] for r in rows),
            "replicas_max": max(r["ready"] for r in rows)}


if __name__ == "__main__":
    cal, cap, knee = calibrate()
    print(f"STEP 1  one replica (SIMULATION: Llama 3 8B on one H100, {PROMPT} prompt + {OUTPUT} output tokens)")
    print(f"{'rate/s':>7} {'busy':>6} {'TTFT p50':>9} {'TTFT p99':>9} {'queue max':>10}")
    for r in cal:
        print(f"{r['rate']:>7} {r['busy']:6.0%} {r['ttft_p50'] * 1e3:7.0f}ms {r['ttft_p99'] * 1e3:7.0f}ms {r['queue_max']:>10}")
    low = next(r for r in cal if r["busy"] >= 0.95)
    print(f"capacity: {cap:.0f} requests/s; knee (no queue yet): {knee} requests/s")
    print(f"busy share is already {low['busy']:.0%} at {low['rate']} requests/s, {low['rate'] / cap:.0%} of capacity")
    print()
    print(f"STEP 2  traffic ramp, 30 minutes: 40 -> 560 requests/s; new replica ready after {START_DELAY} s; "
          f"{MIN_R}-{MAX_R} replicas")
    res = {p: run(p, cal, cap, knee) for p in TARGET}
    print(f"{'minute':>6} {'rate/s':>7} | " + " | ".join(f"{p + ': replicas, queue, TTFT':>32}" for p in TARGET))
    for m in range(0, 30, 2):
        cells = []
        for p in TARGET:
            r = res[p][m * 60 + 59]
            cells.append(f"{r['ready']:>3} {r['queue']:>9.0f} {r['ttft']:>9.2f}s")
        print(f"{m + 1:>6} {res['cpu'][m * 60 + 59]['rate']:>7.0f} | " + " | ".join(f"{c:>32}" for c in cells))
    print()
    print(f"{'signal':>9} {'GPU-hours':>10} {'max replicas':>13} {'max queue':>10} {'max TTFT':>9} {'minutes over SLO':>17}")
    for p in TARGET:
        s = score(res[p])
        print(f"{p:>9} {s['gpu_hours']:>10.2f} {s['replicas_max']:>13} {s['queue_max']:>10.0f} {s['ttft_max']:>8.1f}s "
              f"{s['miss_min']:>17.1f}")
    print(f"(SLO: TTFT <= {SLO_TTFT * 1e3:.0f} ms)")
