"""Episode 16 - Tuning knobs (Serving part): quantization, speculative decoding, KV eviction. Each knob has a crossover."""
import importlib.util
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
def _facts() -> dict:
    """Every number that the narration says. They come from the example files, never from typing."""
    qu, sp, ev = _load("ep16_quant"), _load("ep16_spec_crossover"), _load("ep16_kv_evict")
    fm = {x["name"]: x for x in qu.formats()}
    qt = qu.quality_table()
    rows = {(x["fmt"], x["how"]): x for x in qt["rows"]}
    rtn, awq = rows[("INT4", "weights, round to nearest")], rows[("INT4", "weights, activation-aware")]
    fp8 = rows[("FP8", "weights and activations")]
    big = sp.per_token_ms(384)
    table = sp.batch_at_rate()
    cross = sp.crossover()
    mem = ev.memory()
    toy = ev.toy_test()
    row128 = next(x for x in mem["rows"] if x["tokens"] == 131_072)
    return {
        "fm": fm, "qt": qt, "table": table, "mem": mem, "toy": toy,
        "tps16": fm["FP16"]["tps_b1"], "tps4": fm["INT4"]["tps_b1"], "tps8": fm["FP8"]["tps_b1"],
        "kv16": fm["FP16"]["kv_tokens"], "kv4": fm["INT4"]["kv_tokens"],
        "pre16": fm["FP16"]["prefill_ms"], "pre8": fm["FP8"]["prefill_ms"],
        "n_test": qt["n_test"], "d_in": qt["d_in"], "d_out": qt["d_out"], "salient": qt["salient"],
        "sal_x": qt["salient_scale"], "rtn": rtn["cost"] * 100, "awq": awq["cost"] * 100, "fp8": fp8["cost"] * 100,
        "share": qt["salient_share"] * 100,
        "alpha": sp.ALPHA, "K": sp.K, "E": sp.tokens_per_check(), "sp1": sp.per_token_ms(1)["speedup"],
        "cross": cross, "cross_rate": sp.rate_for_batch(cross, table),
        "big_b": big["batch"], "big_slow": 1 / big["speedup"],
        "cross7": sp.crossover(0.7), "cross5": sp.crossover(0.5),
        "kb_tok": mem["kb_per_token"], "len128": row128["tokens"], "gb128": row128["full_gb"], "cap": mem["capacity"],
        "sink": toy["sink_mass"] * 100, "err_win": toy["err_window"] * 100, "err_sink": toy["err_sink"] * 100,
        "sinks": ev.SINKS, "window": ev.WINDOW, "kept": mem["kept"],
    }


F = _facts()

EPISODE = {
    "id": "ep16",
    "n": 16,
    "level": "Serving",
    "title": "Tuning knobs",
    "blurb": "Quantization, speculative decoding and KV eviction each move a point on the roofline. "
             "Each knob helps only up to a crossover, and the quality table matters more than the speedup.",
}

CHAPTERS = [
    ("quant", "Quantization formats"),
    ("quality", "The quality table"),
    ("spec", "Speculative decoding under load"),
    ("crossover", "The crossover"),
    ("evict", "KV eviction and attention sinks"),
]

SEGMENTS = [
    ("quant", "q1", "Three knobs are next: quantization, speculative decoding and KV eviction. Each knob moves a point on the roofline."),
    ("quant", "q3", "Compare FP16 with two smaller formats. FP8 keeps weights and activations in 8 bits. INT4 keeps only the weights in 4 bits."),
    ("quant", "q4", f"Decode is memory-bound, so fewer bytes give faster steps. At batch 1, FP16 gives "
                    f"{F['tps16']:.0f} tokens per second, and INT4 gives {F['tps4']:.0f}."),
    ("quant", "q5", f"Smaller weights also free memory: the KV cache grows from {F['kv16'] / 1e3:.0f} thousand to "
                    f"{F['kv4'] / 1e3:.0f} thousand tokens."),
    ("quant", "q6", "Prefill is compute-bound. Only FP8 makes it faster, because the H100 multiplies 8-bit numbers twice as fast."),

    ("quality", "u1", "But a speedup without a quality number tells you nothing. The quality table is the real result."),
    ("quality", "u2", f"Our toy is one layer. In it, {F['salient']} of {F['d_in']} input channels are {F['sal_x']:.0f} times larger, "
                      f"as in real LLMs. We measure perplexity on {F['n_test']:,} test tokens."),
    ("quality", "u4", f"INT4 with round-to-nearest raises the perplexity by {F['rtn']:.1f} percent. "
                      f"The {F['salient']} large channels cause {F['share']:.0f} percent of the error."),
    ("quality", "u5", f"AWQ makes the weights of those channels larger and divides their inputs by the same amount. "
                      f"The cost falls to {F['awq']:.1f} percent."),
    ("quality", "u6", "The rule: if INT4 costs more than 1 to 2 percent, keep FP16 or FP8. "
                      "Use INT4 when memory is the limit."),

    ("spec", "s1", "In episode ten, a draft model wrote tokens, and the large model checked them. When does this help?"),
    ("spec", "s2", f"Assume that each draft token passes with a chance of {F['alpha']}. "
                   f"Then one check of {F['K']} draft tokens keeps {F['E']:.2f} tokens on average."),
    ("spec", "s3", f"At a small batch, the check takes about the time of one normal step. "
                   f"So at batch 1, our model is {F['sp1']:.1f} times faster."),
    ("spec", "s4", "But a check also computes the rejected tokens. At a large batch, this extra work makes the check compute-bound."),

    ("crossover", "c1", f"From a batch of {F['cross']} requests, speculative decoding is slower. "
                        f"At {F['big_b']}, it is {F['big_slow']:.1f} times slower."),
    ("crossover", "c2", f"In our server simulation, this batch occurs at about {F['cross_rate']:.0f} requests per second. "
                        f"This is the crossover."),
    ("crossover", "c3", f"The crossover moves with the acceptance rate: a batch of {F['cross7']} at {0.7}, "
                        f"but {F['cross5']} at {0.5}."),
    ("crossover", "c4", "The vLLM team reports the same shape: up to 2.8 times faster at low load, but slower at high load."),
    ("crossover", "c5", "So publish the crossover, not only the best speedup."),

    ("evict", "e1", f"The last knob is for long context. The KV cache of Llama 3 8B needs {F['kb_tok']:.0f} kilobytes "
                    f"for each token."),
    ("evict", "e2", f"At {F['len128']:,} tokens, one request needs {F['gb128']:.1f} GB. "
                    f"Past about {F['cap'] / 1e3:.0f} thousand tokens, the cache does not fit."),
    ("evict", "e3", "A window cache keeps only the recent tokens. But real models give much attention to the first token. "
                    "The StreamingLLM paper calls it an attention sink."),
    ("evict", "e4", f"In our toy head, the sink gets {F['sink']:.0f} percent of the attention. "
                    f"Without it, every output changes: the error is {F['err_win']:.0f} percent."),
    ("evict", "e5", f"Keep {F['sinks']} sink tokens and the window. The error falls to {F['err_sink']:.1f} percent, "
                    f"and the cache stays at {F['kept']:,} tokens."),
    ("evict", "e6", "Next: more GPUs. We split prefill and decode, scale on queue depth, and count the cost of each token."),
]

# TTS only: the subtitles keep the written form.
SPOKEN = [
    ("StreamingLLM", "streaming L L M"),
    ("vLLM", "V L L M"),
    ("FP8", "F P 8"),
    ("INT4", "int 4"),
    ("INT8", "int 8"),
    ("AWQ", "A W Q"),
    ("GPTQ", "G P T Q"),
    ("KV", "K V"),
    ("H100", "H 100"),
    ("Llama", "Lama"),
]

EXAMPLES = [
    {
        "title": "Quantization: speed on the roofline, cost in quality",
        "file": "ep16_quant.py",
        "ran": True,
        "about": "Part 1 uses the shared server model (a simulation of Llama 3 8B on one H100) to compare FP16, FP8 and INT4: "
                 "weight size, decode speed at batch 1 and 64, prefill time and KV cache room. Part 2 is a toy quality test: "
                 "one linear layer whose activations have 4 large channels. It measures perplexity for FP8, INT8, INT4 with "
                 "round-to-nearest, and INT4 with activation-aware scaling (the AWQ idea, with the scale picked on separate "
                 "calibration inputs).",
    },
    {
        "title": "Speculative decoding: find the crossover",
        "file": "ep16_spec_crossover.py",
        "ran": True,
        "about": "Time per output token with and without speculative decoding, at batch sizes from 1 to 384, on the roofline "
                 "model. A 1B draft model writes 4 tokens; each passes with chance 0.6 (an assumption); the large model checks "
                 "5 positions per request in one step. The file finds the batch where the gain turns into a loss, and maps "
                 "it to a request rate with the shared scheduler simulation.",
    },
    {
        "title": "KV eviction: sink tokens and a recent window",
        "file": "ep16_kv_evict.py",
        "ran": True,
        "about": "Part 1: KV cache memory of one request from 4K to 1M tokens, full cache against 4 sink tokens plus a window "
                 "of 1,020. Part 2: a toy attention head, built by hand with an attention sink on token 0 and a preference "
                 "for recent tokens, as StreamingLLM reports for real models. It compares the output of a full cache, a "
                 "window only, and sinks plus the window.",
    },
]

SOURCES = [
    {"label": "Topic map: weeks 6 and 7, and the decision points (INT4 quality rule, speculative decoding crossover)",
     "text": "patchy631, Learn LLM Inference Serving by Shipping One Service (time-to-first-token roadmap), CC BY 4.0. "
             "Paraphrased; its performance figures are the sources' own claims.",
     "url": "https://github.com/patchy631/time-to-first-token"},
    {"label": "Quantization lectures (linear quantization, AWQ, GPTQ, SmoothQuant)",
     "text": "Song Han, MIT 6.5940 EfficientML.ai, lectures 5 and 6.",
     "url": "https://hanlab.mit.edu/courses/2024-fall-65940"},
    {"label": "Activation-aware weight quantization: protect the salient channels by scaling",
     "text": "Lin et al. 2024, AWQ: Activation-aware Weight Quantization for LLM Compression and Acceleration (MLSys 2024).",
     "url": "https://arxiv.org/abs/2306.00978"},
    {"label": "GPTQ: post-training 4-bit weight quantization",
     "text": "Frantar et al. 2023, GPTQ: Accurate Post-Training Quantization for Generative Pre-trained Transformers (ICLR 2023).",
     "url": "https://arxiv.org/abs/2210.17323"},
    {"label": "Activation outliers, and moving them into the weights",
     "text": "Dettmers et al. 2022, LLM.int8(). Xiao et al. 2023, SmoothQuant (ICML 2023).",
     "url": "https://arxiv.org/abs/2211.10438"},
    {"label": "H100 SXM: FP8 Tensor Core 3,958 TFLOPS with sparsity (1,979 dense); BF16 1,979 with sparsity (989 dense)",
     "text": "NVIDIA H100 product specifications.",
     "url": "https://www.nvidia.com/en-us/data-center/h100/"},
    {"label": "Quantization formats in vLLM",
     "text": "vLLM documentation, Quantization.",
     "url": "https://docs.vllm.ai/en/latest/features/quantization/"},
    {"label": "Speculative decoding: tokens per check, and the accept/reject rule",
     "text": "Leviathan et al. 2023, Fast Inference from Transformers via Speculative Decoding (ICML 2023).",
     "url": "https://arxiv.org/abs/2211.17192"},
    {"label": "The vLLM team reports up to 2.8x at low request rate and a slowdown at high request rate",
     "text": "vLLM blog, How Speculative Decoding Boosts vLLM Performance by up to 2.8x (2024-10-17). "
             "Also: vLLM documentation, Speculative Decoding.",
     "url": "https://blog.vllm.ai/2024/10/17/spec-decode.html"},
    {"label": "Attention sinks: keep the first tokens plus a recent window",
     "text": "Xiao et al. 2024, Efficient Streaming Language Models with Attention Sinks (StreamingLLM, ICLR 2024).",
     "url": "https://arxiv.org/abs/2309.17453"},
    {"label": "Draft model shape (16 layers, 8 KV heads of size 64, 1.24 B parameters)",
     "text": "Meta, Llama 3.2 1B model card.",
     "url": "https://huggingface.co/meta-llama/Llama-3.2-1B"},
    {"label": "Numbers on screen",
     "text": "Every number comes from running the example files during the build. Speeds come from a roofline model of one "
             "H100 (examples/serve_model.py), not from a GPU. The quality test and the attention head are toys that we "
             "built; the acceptance rate 0.6 and the draft overhead are assumptions.",
     "url": None},
]


BATCHES = (1, 16, 32, 48, 64, 80, 96, 112, 128, 144, 160, 176, 192, 224, 256, 288, 320, 352, 384)


def nums() -> dict:
    fm, qt, mem, toy = F["fm"], F["qt"], F["mem"], F["toy"]
    sp = _load("ep16_spec_crossover")
    curve = [sp.per_token_ms(b) for b in BATCHES]
    return {
        "formats": [{"name": x["name"], "bits": x["bits"], "gb": r(x["weights_gb"], 1), "tps1": r(x["tps_b1"], 0),
                     "tps64": r(x["tps_b64"], 0), "pre_ms": r(x["prefill_ms"], 1), "kv": x["kv_tokens"]}
                    for x in fm.values()],
        "quality": [{"fmt": x["fmt"], "how": x["how"], "ppl": r(x["ppl"], 2), "cost": r(x["cost"] * 100, 2)} for x in qt["rows"]],
        "q": {"d_in": qt["d_in"], "d_out": qt["d_out"], "salient": qt["salient"], "sal_x": qt["salient_scale"],
              "n_test": qt["n_test"], "group": qt["group"], "share": r(qt["salient_share"] * 100, 0), "alpha": r(qt["alpha"], 2)},
        "spec": {"alpha": F["alpha"], "K": F["K"], "E": r(F["E"], 2), "sp1": r(F["sp1"], 2), "cross": F["cross"],
                 "cross_rate": r(F["cross_rate"], 0), "big_b": F["big_b"], "big_slow": r(F["big_slow"], 2),
                 "cross7": F["cross7"], "cross5": F["cross5"],
                 "x5": [r(sp.per_token_ms(b, 0.5)["speedup"], 3) for b in BATCHES],
                 "x7": [r(sp.per_token_ms(b, 0.7)["speedup"], 3) for b in BATCHES],
                 "curve": [{"b": c["batch"], "plain": r(c["plain"], 2), "spec": r(c["spec"], 2), "x": r(c["speedup"], 3),
                            "bound": c["check_bound"]} for c in curve],
                 "rates": [{"rate": t["rate"], "batch": r(t["batch"], 1)} for t in F["table"]]},
        "mem": {"kb": r(mem["kb_per_token"], 0), "cap": mem["capacity"], "cap_gb": r(mem["capacity_gb"], 0),
                "kept": mem["kept"], "rows": [{"tokens": x["tokens"], "full": r(x["full_gb"], 2), "evict": r(x["evict_gb"], 3),
                                               "fits": x["fits"]} for x in mem["rows"]]},
        "toy": {"sink": r(toy["sink_mass"] * 100, 1), "err_win": r(toy["err_window"] * 100, 1),
                "err_sink": r(toy["err_sink"] * 100, 1), "dropped": r(toy["mass_dropped"] * 100, 1),
                "last_w0": r(toy["last_w0"], 3), "bins": r(toy["bins"], 5),
                "sinks": F["sinks"], "window": F["window"], "length": _load("ep16_kv_evict").LENGTH},
    }
