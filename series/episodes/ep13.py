"""Episode 13 - The roofline (Serving part, opens part 3)."""
import hashlib
import importlib.util
import json
import os
import re
import subprocess
import sys
from functools import lru_cache

from common import BUILD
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
def _cpu_output() -> str:
    """The printed output of the CPU measurement, from the same cache that build.py fills and shows on the page.
    The measurement changes from run to run, so the narration must use the numbers of the run on the page."""
    path = EXAMPLES_DIR / "ep13_cpu_roofline.py"
    code = path.read_text(encoding="utf-8").rstrip() + "\n"
    h = hashlib.sha256(code.encode("utf-8")).hexdigest()
    cf = BUILD / "examples" / f"{path.name}.json"
    cached = json.loads(cf.read_text(encoding="utf-8")) if cf.exists() else {}
    if cached.get("hash") != h:
        env = {**os.environ, "PYTHONIOENCODING": "utf-8", "PYTHONUTF8": "1"}
        p = subprocess.run([sys.executable, str(path)], cwd=EXAMPLES_DIR, capture_output=True, text=True,
                           encoding="utf-8", env=env, timeout=600)
        if p.returncode != 0:
            sys.exit(f"example {path.name} failed:\n{p.stderr}")
        cached = {"hash": h, "output": p.stdout.replace("\r\n", "\n").rstrip()}
        cf.parent.mkdir(parents=True, exist_ok=True)
        cf.write_text(json.dumps(cached, indent=1, ensure_ascii=False), encoding="utf-8")
    return cached["output"]


@lru_cache(maxsize=None)
def _cpu() -> dict:
    out = _cpu_output()
    rows = []
    for m in re.finditer(r"^(.{20}) (overhead|memory|compute)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+) us$", out, re.M):
        rows.append({"name": m.group(1).strip(), "regime": m.group(2), "intensity": float(m.group(3)),
                     "gflops": float(m.group(4)), "gbs": float(m.group(5)), "us": float(m.group(6))})
    assert len(rows) == 6, out
    f = re.search(r"three full passes\s+:\s+([\d.]+) ms.*\n.*?:\s+([\d.]+) ms.*\n\s+speedup\s+:\s+([\d.]+)x", out)
    return {"rows": rows, "unfused_ms": float(f.group(1)), "fused_ms": float(f.group(2)), "speedup": float(f.group(3))}


@lru_cache(maxsize=None)
def _facts() -> dict:
    rf = _load("ep13_roofline")
    sm = _load("serve_model")
    d1, d64, d256 = rf.decode(1, 1024), rf.decode(64, 1024), rf.decode(256, 1024)
    pf = rf.prefill(2048)
    cpu = _cpu()
    mv = next(x for x in cpu["rows"] if x["name"].startswith("matrix-vector"))
    big = cpu["rows"][-1]
    return {
        "peak_tf": sm.GPU_FLOPS / 1e12, "bw_tb": sm.GPU_BANDWIDTH / 1e12, "ridge": sm.RIDGE,
        "d1_int": d1["intensity"], "d1_pct": rf.attainable(d1["intensity"]) / sm.GPU_FLOPS * 100,
        "d64_int": d64["intensity"], "d256_int": d256["intensity"],
        "pf_tokens": 2048, "pf_int": pf["intensity"],
        "ridge_batch": rf.batch_for_ridge(0, 5000),
        "lim_1024": rf.decode_limit(1024), "lim_4096": rf.decode_limit(4096),
        "mv_gf": mv["gflops"], "big_gf": big["gflops"], "big_n": big["name"].split()[1],
        "cpu_ratio": big["gflops"] / mv["gflops"], "fuse_x": cpu["speedup"],
    }


F = _facts()

EPISODE = {
    "id": "ep13",
    "n": 13,
    "level": "Serving",
    "title": "The roofline",
    "blurb": "Part 3 starts: serve one model to many users. One plot, the roofline, tells you if a step waits for "
             "compute or for memory. Every later optimization moves a point on it.",
}

CHAPTERS = [
    ("regimes", "Three regimes"),
    ("intensity", "Arithmetic intensity"),
    ("roofline", "The roofline"),
    ("phases", "Prefill and decode on the plot"),
    ("batch", "Batch size and context"),
]

SEGMENTS = [
    ("regimes", "r1", "This is part three: serving. One model runs on one GPU and answers many users at the same time."),
    ("regimes", "r2", "Every speed trick in this part moves a point on one plot: the roofline. This episode builds it."),
    ("regimes", "r3", "A step on a GPU spends its time in three ways. It computes, it moves data from memory, or it pays overhead."),
    ("regimes", "r4", "Overhead is a fixed cost for each call: Python code, the scheduler and kernel launches. "
                      "Very small steps spend most of their time there."),
    ("regimes", "r5", "A simple operation, such as an add, does one calculation for each number that it reads. "
                      "It waits for memory, not for compute."),
    ("regimes", "r6", f"Operator fusion does several operations in one pass, so the data moves from memory only once. "
                      f"On our CPU, this is {F['fuse_x']:.1f} times faster."),

    ("intensity", "i1", "Arithmetic intensity is the number of FLOPs for each byte that moves from memory. "
                        "A FLOP is one multiply or one add. Intensity tells you which limit applies."),
    ("intensity", "i3", "Take the weights of Llama 3 8B. Each weight has 2 bytes. "
                        "Each token does 2 FLOPs with each weight: a multiply and an add."),
    ("intensity", "i4", "So one token gives 1 FLOP for each byte. "
                        "A batch of B tokens reads the weights once, so the intensity is B."),
    ("intensity", "i5", f"Our CPU shows the difference. A matrix-vector product reached {F['mv_gf']:.0f} billion FLOPs per second. "
                        f"A large matrix product reached {F['big_gf']:.0f} billion."),

    ("roofline", "o1", "Now draw the roofline. The horizontal axis shows the intensity. "
                       "The vertical axis shows FLOPs per second."),
    ("roofline", "o2", f"The flat roof is the peak compute. "
                       f"An H100 does about {F['peak_tf']:.0f} trillion FLOPs per second with 16-bit numbers."),
    ("roofline", "o3", f"The slanted roof is the memory bandwidth, {F['bw_tb']:.2f} terabytes per second, times the intensity."),
    ("roofline", "o4", f"A step can never go above the lower roof. "
                       f"The two roofs meet at the ridge point: {F['ridge']:.0f} FLOPs for each byte."),
    ("roofline", "o5", "Left of the ridge, a step is memory-bound. More bandwidth helps, but more compute does not. "
                       "Right of the ridge, a step is compute-bound."),

    ("phases", "f1", "In episode ten, you saw the two phases of a request: prefill and decode. Now we put both on the roofline."),
    ("phases", "f2", f"Decode with one request has an intensity of about {F['d1_int']:.0f}. "
                     f"It can use only {F['d1_pct']:.1f} percent of the peak compute."),
    ("phases", "f3", f"Prefill of a prompt with {F['pf_tokens']:,} tokens has an intensity of about {F['pf_int']:,.0f}. "
                     f"It is right of the ridge, so it is compute-bound."),
    ("phases", "f4", "Thus the two phases need different things. Prefill needs compute, and decode needs memory bandwidth."),
    ("phases", "f5", "This is a model, not a measurement. Real servers stay below the roofs, but the shape stays the same."),

    ("batch", "b1", f"Batches move decode to the right. "
                    f"With 64 requests in one step, one read of the weights serves 64 tokens."),
    ("batch", "b2", f"For the weights alone, a step needs about {F['ridge_batch']} tokens to reach the ridge. "
                    f"But each request also reads its own KV cache."),
    ("batch", "b3", f"With contexts of 1,024 tokens, decode can never go above an intensity of about {F['lim_1024']:.0f}. "
                    f"With 4,096 tokens, the limit is about {F['lim_4096']:.0f}."),
    ("batch", "b4", "So decode with long contexts stays memory-bound at every batch size. "
                    "To go faster, move fewer bytes."),
    ("batch", "b5", "Batches, quantization and speculative decoding all move decode on this plot. "
                    "The next episodes show each move."),
    ("batch", "b6", "But first, you must measure. Next: time to first token, inter-token latency, and load tests."),
]

# TTS only: the subtitles keep the written form.
SPOKEN = [
    ("FLOPs", "flops"),
    ("FLOP", "flop"),
    ("KV", "K V"),
    ("H100", "H 100"),
    ("Llama", "Lama"),
    ("1,024", "ten twenty four"),
    ("4,096", "forty ninety six"),
    ("2,048", "twenty forty eight"),
    ("inter-token", "inter token"),
]

EXAMPLES = [
    {
        "title": "The roofline for Llama 3 8B on an H100",
        "file": "ep13_roofline.py",
        "ran": True,
        "about": "Arithmetic, not a measurement. It uses the step model in serve_model.py (shared by episodes 13 to 17): "
                 "the ridge point, the intensity of a weights-only step for a batch of B tokens, decode and prefill steps "
                 "with attention and KV cache bytes, the batch that decode needs to reach the ridge, and the intensity "
                 "limit of decode for a very large batch at each context length.",
    },
    {
        "title": "Three regimes and fusion, measured on a CPU",
        "file": "ep13_cpu_roofline.py",
        "ran": True,
        "about": "A real measurement with NumPy on the CPU of the build machine, so the numbers change from machine to "
                 "machine. A tiny matrix product shows overhead, an add and a matrix-vector product show the memory "
                 "limit, and large matrix products show the compute limit. Then three element-wise operations run as "
                 "three full passes and as one pass over small pieces that stay in the CPU cache. An assert checks "
                 "that both give the same numbers.",
    },
]

SOURCES = [
    {"label": "Topic map: week 1 of the roadmap (roofline first, then everything else)",
     "text": "patchy631, time-to-first-token: Learn LLM Inference Serving by Shipping One Service (CC BY 4.0). "
             "No number comes from it.",
     "url": "https://github.com/patchy631/time-to-first-token"},
    {"label": "Three regimes: compute, memory bandwidth, overhead; operator fusion",
     "text": "Horace He 2022, Making Deep Learning Go Brrrr From First Principles.",
     "url": "https://horace.io/brrr_intro.html"},
    {"label": "The roofline model",
     "text": "Williams, Waterman, Patterson 2009, Roofline: An Insightful Visual Performance Model for Multicore "
             "Architectures. Communications of the ACM 52(4).",
     "url": "https://doi.org/10.1145/1498765.1498785"},
    {"label": "GPUs, arithmetic intensity and the roofline (lecture)",
     "text": "Stanford CS336, Language Modeling from Scratch, Spring 2025, Lecture 5: GPUs (Percy Liang, Tatsunori Hashimoto).",
     "url": "https://cs336.stanford.edu/spring2025/"},
    {"label": "FLOPs and bytes of transformer inference, 2 FLOPs per parameter per token",
     "text": "kipply 2022, Transformer Inference Arithmetic.",
     "url": "https://kipp.ly/transformer-inference-arithmetic/"},
    {"label": "H100 SXM: 3.35 TB/s; BF16 Tensor Core 1,979 TFLOPS with sparsity (989.4 dense)",
     "text": "NVIDIA H100 data sheet and product specifications.",
     "url": "https://www.nvidia.com/en-us/data-center/h100/"},
    {"label": "Llama 3 8B configuration",
     "text": "Dubey et al. 2024, The Llama 3 Herd of Models, Table 3.",
     "url": "https://arxiv.org/abs/2407.21783"},
    {"label": "Numbers on screen",
     "text": "The H100 numbers are arithmetic from the step model in serve_model.py, not a GPU measurement. "
             "The CPU numbers are a real measurement on the build machine and change from machine to machine.",
     "url": None},
]


# Every number that the scenes show. Nothing on screen is typed by hand.
def nums() -> dict:
    rf = _load("ep13_roofline")
    sm = _load("serve_model")
    cpu = _cpu()
    pts = []
    for name, s, col in (("decode, 1 request", rf.decode(1, 1024), "yellow"),
                         ("decode, 64 requests", rf.decode(64, 1024), "yellow"),
                         ("decode, 256 requests", rf.decode(256, 1024), "yellow"),
                         ("prefill, 2,048 tokens", rf.prefill(2048), "blue")):
        pts.append({"name": name, "intensity": r(s["intensity"], 2), "attain_tf": r(rf.attainable(s["intensity"]) / 1e12, 2),
                    "bound": s["bound"], "ms": r(s["time"] * 1e3, 2), "col": col})
    batches = [1, 2, 4, 8, 16, 32, 64, 128, 256, 512, 1024, 2048]
    ctx_curves = {str(c): [r(rf.decode(b, c)["intensity"], 2) for b in batches] for c in (0, 1024, 4096)}
    return {
        "F": {k: (r(v, 3) if isinstance(v, float) else v) for k, v in F.items()},
        "gpu": sm.GPU_NAME,
        "weights_gb": r(sm.weight_bytes() / 1e9, 1),
        "kv_bytes": sm.kv_bytes_per_token(),
        "points": pts,
        "batches": batches, "ctx_curves": ctx_curves,
        "weights_only": [r(rf.weights_only_intensity(b), 2) for b in batches],
        "cpu": {"rows": [{k: (r(v, 2) if isinstance(v, float) else v) for k, v in x.items()} for x in cpu["rows"]],
                "unfused_ms": cpu["unfused_ms"], "fused_ms": cpu["fused_ms"], "speedup": cpu["speedup"]},
    }
