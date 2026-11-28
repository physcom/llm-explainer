"""Episode 15 - Inside the scheduler (Serving)."""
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
def _results() -> dict:
    bm, rx, ck = (_load(n) for n in ("ep15_block_manager", "ep15_radix_tree", "ep15_chunked"))
    return {
        "bm": bm.run(), "bm_off": bm.run(prefix_cache=False),
        "tiny": rx.tiny_tree(), "shared": rx.compare(True), "own": rx.compare(False),
        "miss": rx.run(rx.RadixCache(rx.CAPACITY),
                       [rx.workload(seed=s, chats=1, turns=1, shared_system=False, base=s * 100_000)[0] for s in range(50)]),
        "stall_first": ck.stall(False), "stall_chunk": ck.stall(True),
        "busy_first": ck.busy(False), "busy_chunk": ck.busy(True),
        "sweep": ck.budget_sweep(),
    }


R = _results()
_BM = _load("ep15_block_manager")
_CK = _load("ep15_chunked")
_RX = _load("ep15_radix_tree")


def _sweep(b):
    return next(m for m in R["sweep"] if m["budget"] == b)


F = {
    "block": _BM.BLOCK, "sys_len": R["bm"]["system_len"],
    "shared_blocks": R["bm"]["system_len"] // _BM.BLOCK,
    "refs": len(R["bm"]["prompts"]),
    "d_hit": R["bm"]["hits"]["D"], "d_len": R["bm"]["prompts"]["A"], "computed": R["bm"]["computed"], "total": R["bm"]["total"],
    "tiny_match": R["tiny"]["match"], "tiny_len": R["tiny"]["new_len"],
    "chats": _RX.CHATS, "turns": _RX.TURNS,
    "radix_hit": R["shared"]["radix"]["hit_rate"] * 100, "block_hit": R["shared"]["block"]["hit_rate"] * 100,
    "own_hit": R["own"]["radix"]["hit_rate"] * 100,
    "chats_n": 32, "normal_ms": R["stall_first"]["normal_ms"],
    "stall_ms": R["stall_first"]["max_gap_ms"], "chunk_ms": R["stall_chunk"]["max_gap_ms"],
    "itl99_first": R["busy_first"]["itl_p99"] * 1e3, "itl99_chunk": R["busy_chunk"]["itl_p99"] * 1e3,
    "ttft_small": _sweep(256)["ttft_p50"] * 1e3, "ttft_mid": _sweep(2048)["ttft_p50"] * 1e3,
    "itl_big": _sweep(8192)["itl_p99"] * 1e3, "itl_small": _sweep(256)["itl_p99"] * 1e3,
}

EPISODE = {
    "id": "ep15",
    "n": 15,
    "level": "Serving",
    "title": "Inside the scheduler",
    "blurb": "What the engine does at each step: a token budget, block tables with shared blocks, a radix tree of "
             "prompts, and chunked prefill that keeps every reply moving.",
}

CHAPTERS = [
    ("iteration", "One step at a time"),
    ("blocks", "The block manager"),
    ("radix", "RadixAttention"),
    ("chunked", "Chunked prefill"),
    ("budget", "The token budget"),
]

SEGMENTS = [
    ("iteration", "i1", "Episode fourteen measured the server from the outside. Now we look inside, at one step of the engine."),
    ("iteration", "i2", "In episode ten, you saw continuous batching. Its base comes from the Orca paper: "
                        "the scheduler decides again at every step."),
    ("iteration", "i3", "In vLLM, each step has a token budget. Each active request takes one decode token. "
                        "Prompts get the rest, in chunks."),

    ("blocks", "b1", "In episode ten, paged attention cut the KV cache into blocks. Now we look at the block manager."),
    ("blocks", "b2", "Each request has a block table. It maps logical block 0, 1, 2 to a physical block in GPU memory."),
    ("blocks", "b3", f"Here, a block holds {F['block']} tokens; vLLM uses 16. Request A takes its blocks from the free list."),
    ("blocks", "b4", "When a block is full, it gets a hash. The hash covers its tokens and the hash of the block before it."),
    ("blocks", "b5", f"Requests B and C start with the same system prompt. They find its {F['shared_blocks']} full blocks "
                     f"by hash, so each block has {F['refs']} references."),
    ("blocks", "b6", f"When A ends, its blocks go back to the free list, but they keep their hash. "
                     f"Then D asks the question of A again. It finds {F['d_hit']} of its {F['d_len']} prompt tokens in the cache."),
    ("blocks", "b7", "Lookup in three steps. Position divided by block size gives the logical block. "
                     "The table gives the physical block. The remainder gives the slot."),

    ("radix", "r1", "SGLang keeps the cache in a different structure: a radix tree. Each edge holds a run of tokens."),
    ("radix", "r2", "Three prompts share a start. The tree stores the start once, then one branch for each end."),
    ("radix", "r3", f"A new prompt walks down the tree and takes the longest match. Here, {F['tiny_match']} of "
                    f"{F['tiny_len']} tokens match."),
    ("radix", "r4", "When memory is full, the tree removes the leaf that it used least recently. This is LRU eviction."),
    ("radix", "r5", f"In a multi-turn chat, each turn sends the whole chat again. "
                    f"In our test, the tree reuses {F['radix_hit']:.1f} percent of the prompt tokens."),
    ("radix", "r6", f"A cache of 16-token blocks reuses {F['block_hit']:.1f} percent. It loses only the last part of a block. "
                    f"The large gain comes from reuse itself."),

    ("chunked", "c1", "Now the last part of the step: prompts. A long prompt in one step makes every active request wait."),
    ("chunked", "c2", f"Here, {F['chats_n']} chats get a token every {F['normal_ms']:.1f} milliseconds. "
                      f"Then a long prompt arrives. The next token waits {F['stall_ms']:.0f} milliseconds."),
    ("chunked", "c3", "Chunked prefill, from Sarathi-Serve, cuts the prompt into chunks. "
                      "Each step does one chunk and all the decodes."),
    ("chunked", "c4", f"Now the longest wait is {F['chunk_ms']:.0f} milliseconds, not {F['stall_ms']:.0f}. "
                      f"No reply stops: this is stall-free scheduling."),
    ("chunked", "c5", f"On a busy simulated server, the ITL p99 falls from {F['itl99_first']:.0f} to "
                      f"{F['itl99_chunk']:.0f} milliseconds."),

    ("budget", "u1", "The token budget sets the size of a step. A small budget keeps ITL low, but a prompt needs many steps."),
    ("budget", "u2", f"At 256 tokens, the median TTFT is {F['ttft_small']:.0f} milliseconds. "
                     f"At 2,048, it is {F['ttft_mid']:.0f}."),
    ("budget", "u3", f"A large budget does the opposite. At 8,192 tokens, the ITL p99 is {F['itl_big']:.0f} milliseconds."),
    ("budget", "u4", "So set the budget from your targets, and measure it with the harness from episode fourteen."),
    ("budget", "u5", "Next: three knobs for speed. Quantization, speculative decoding and KV eviction each help, "
                     "but only up to a crossover."),
]

# TTS only: the subtitles keep the written form.
SPOKEN = [
    ("vLLM", "V L L M"),
    ("SGLang", "S G Lang"),
    ("KV", "K V"),
    ("LRU", "L R U"),
    ("ITL", "I T L"),
    ("TTFT", "T T F T"),
    ("p99", "P 99"),
    ("Orca", "Orka"),
    ("Sarathi-Serve", "Sarathi Serve"),
]

EXAMPLES = [
    {
        "title": "A block manager with prefix caching",
        "file": "ep15_block_manager.py",
        "ran": True,
        "about": "A small block manager in the style of vLLM V1: block tables, a free list, reference counts and hash-based "
                 "prefix caching. Three made-up requests share a system prompt; A writes a reply and ends; D asks A's question "
                 "again and finds the freed blocks by their hash. Block size 4 so that the tables fit on screen (vLLM uses 16).",
    },
    {
        "title": "A radix tree cache vs a block-hash cache",
        "file": "ep15_radix_tree.py",
        "ran": True,
        "about": "A radix tree with LRU eviction (the idea of SGLang's RadixAttention) and a cache of 16-token blocks, both "
                 "with the same size limit, on a seeded, made-up workload of multi-turn chats. It prints the part of the "
                 "prompt tokens that each cache reuses, a cache-size sweep, and a workload with no shared prompts.",
    },
    {
        "title": "Chunked prefill and the token budget",
        "file": "ep15_chunked.py",
        "ran": True,
        "about": "A simulation with serve_model.py (roofline step cost for Llama 3 8B on one H100, a vLLM-V1-style scheduler). "
                 "It shows one stall when a 16,384-token prompt arrives, then compares prefill-first and chunked prefill on a "
                 "busy server, then sweeps the token budget. Not a GPU measurement.",
    },
    {
        "title": "The shared server model",
        "file": "serve_model.py",
        "ran": True,
        "about": "The model of one server that episodes 13 to 17 share: the cost of one engine step from the roofline, and a "
                 "step-by-step scheduler with a token budget, chunked prefill, KV blocks, preemption and prefix caching.",
    },
]

SOURCES = [
    {"label": "Topic map: weeks 2 and 4 (vLLM internals, SGLang, continuous batching, chunked prefill)",
     "text": "patchy631, time-to-first-token: Learn LLM Inference Serving by Shipping One Service (CC BY 4.0).",
     "url": "https://github.com/patchy631/time-to-first-token"},
    {"label": "Iteration-level scheduling",
     "text": "Yu et al. 2022, Orca: A Distributed Serving System for Transformer-Based Generative Models (OSDI 2022).",
     "url": "https://www.usenix.org/conference/osdi22/presentation/yu"},
    {"label": "Block tables, paged attention; the source reports 60-80% of KV memory wasted before, under 4% after",
     "text": "Kwon et al. 2023, Efficient Memory Management for Large Language Model Serving with PagedAttention (SOSP 2023). "
             "Also the vLLM announcement blog post.",
     "url": "https://arxiv.org/abs/2309.06180"},
    {"label": "The V1 scheduler: a token budget for each step, decodes and prefill chunks in one batch",
     "text": "vLLM blog, vLLM V1: A Major Upgrade to vLLM's Core Architecture (2025).",
     "url": "https://blog.vllm.ai/2025/01/27/v1-alpha-release.html"},
    {"label": "Scheduler and block manager in the code",
     "text": "vLLM blog, Inside vLLM: Anatomy of a High-Throughput Inference System (2025).",
     "url": "https://blog.vllm.ai/2025/09/05/anatomy-of-vllm.html"},
    {"label": "Automatic prefix caching: a block hash covers the block and its prefix; freed blocks keep their hash",
     "text": "vLLM docs, design: Automatic Prefix Caching.",
     "url": "https://docs.vllm.ai/en/latest/design/prefix_caching.html"},
    {"label": "RadixAttention: a radix tree of prefixes with LRU eviction; the source reports up to 5x throughput on prefix-heavy workloads",
     "text": "Zheng et al. 2024, SGLang: Efficient Execution of Structured Language Model Programs (NeurIPS 2024). "
             "Also LMSYS blog, Fast and Expressive LLM Inference with RadixAttention and SGLang (2024-01-17).",
     "url": "https://arxiv.org/abs/2312.07104"},
    {"label": "Chunked prefill and stall-free scheduling",
     "text": "Agrawal et al. 2024, Taming Throughput-Latency Tradeoff in LLM Inference with Sarathi-Serve (OSDI 2024).",
     "url": "https://arxiv.org/abs/2403.02310"},
    {"label": "Numbers on screen",
     "text": "Every number comes from running the example files during the build. The prompts, the chat workload and the "
             "request lengths are made up and seeded. The latency figures come from a roofline model of one H100, "
             "not from a measurement of a real server.",
     "url": None},
]


def nums() -> dict:
    bm, tiny = R["bm"], R["tiny"]
    steps = bm["steps"]
    d_table = steps[-1]["tables"]["D"]
    lk_pos = 13
    rc = _RX.RadixCache(10_000)
    for p in tiny["prompts"]:
        rc.insert(p.split())
    rc.match(tiny["new"].split())
    lasts = []

    def walk(n):
        for k in n.kids.values():
            lasts.append(k.last)
            walk(k)
    walk(rc.root)
    targets = {"ttft_ms": 100, "itl_ms": 50}          # example targets for the lesson (an assumption)
    sweep = [{"budget": m["budget"], "ttft_p50": r(m["ttft_p50"] * 1e3, 1), "ttft_p99": r(m["ttft_p99"] * 1e3, 0),
              "itl_p50": r(m["itl_p50"] * 1e3, 2), "itl_p99": r(m["itl_p99"] * 1e3, 1)} for m in R["sweep"]]
    for s in sweep:
        s["ok"] = s["ttft_p50"] <= targets["ttft_ms"] and s["itl_p99"] <= targets["itl_ms"]

    def busy(m):
        return {k: r(m[k] * 1e3, 1) for k in ("ttft_p50", "ttft_p99", "itl_p50", "itl_p99")} | {"tps": r(m["throughput"], 0)}

    return {
        "block": _BM.BLOCK, "num_blocks": _BM.NUM_BLOCKS,
        "system": _BM.SYSTEM, "questions": _BM.QUESTIONS, "reply_a": _BM.REPLY_A,
        "steps": steps, "hits": bm["hits"], "computed": bm["computed"], "total": bm["total"],
        "computed_off": R["bm_off"]["computed"],
        "lookup": {"rid": "D", "pos": lk_pos, "logical": lk_pos // _BM.BLOCK, "slot": lk_pos % _BM.BLOCK,
                   "physical": d_table[lk_pos // _BM.BLOCK]},
        "tiny": {**tiny, "lasts": lasts},
        "radix": {"chats": _RX.CHATS, "turns": _RX.TURNS, "system": _RX.SYSTEM_TOKENS, "capacity": _RX.CAPACITY,
                  "block": _RX.BLOCK, "requests": R["shared"]["requests"],
                  "shared": {k: r(R["shared"][k]["hit_rate"] * 100, 1) for k in ("none", "block", "radix")},
                  "own": {k: r(R["own"][k]["hit_rate"] * 100, 1) for k in ("none", "block", "radix")},
                  "prefill": {k: R["shared"][k]["prefill"] for k in ("none", "block", "radix")},
                  "miss_hit": r(R["miss"]["hit_rate"] * 100, 1)},
        "stall": {"first": R["stall_first"], "chunk": R["stall_chunk"], "budget": _CK.BUDGET, "long": 16_384, "chats": 32},
        "busy": {"first": busy(R["busy_first"]), "chunk": busy(R["busy_chunk"]),
                 "rate": _CK.RATE, "prompt": _CK.PROMPT, "output": _CK.OUTPUT, "budget": _CK.BUDGET},
        "sweep": sweep, "targets": targets,
    }
