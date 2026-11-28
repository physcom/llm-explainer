# LLM inference serving: one learning guide

A study guide for the **Serving** part of the series (episodes 13 to 17), built on the roadmap
**[Learn LLM Inference Serving by Shipping One Service](https://github.com/patchy631/time-to-first-token)**
(patchy631/time-to-first-token: 10 weeks, 50 sessions of 30 minutes; the README states CC BY 4.0, the repository LICENSE file is Apache-2.0).
The guide puts the roadmap's topics into one order, explains the core idea of each in a few lines, and tells you which
video episode shows it with animation and runnable code. The roadmap stays the place for the full session plan and links.

Collected 2026-11-28. Published as a page (private until shared): https://claude.ai/artifact/5Dh9DbYazzHjavmfweYiaF (source: `web/dist/serving-guide.html`). Text and explanations are written for this series. Performance figures in quotes are
**the source's own claims**, not results that we reproduced. Numbers in the videos come from the code in `examples/`
and from a simulation (`examples/serve_model.py`), never from a GPU measurement.

---

## How to use this guide

1. Watch **episode 10 (Inference and serving)** first if you have not. It teaches the basics that this part builds on:
   prefill and decode, the KV cache, continuous batching, paged attention, speculative decoding, quantization, prompt caching.
2. For each topic below: read the core idea, watch the episode, then do the roadmap sessions. The *build* sessions
   need a rented GPU; the videos and their Python examples run on any laptop.
3. Keep one service. Every build session adds to the same OpenAI-compatible endpoint: deploy it, measure it, load test it,
   tune it, put a router in front of it, publish a benchmark. That single artifact is the point of the roadmap.

| Topic | Roadmap weeks | Video | Runnable examples |
|---|---|---|---|
| 0. Basics: prefill, decode, KV cache, paging, batching | (background) | Episode 10 | `ep10_kv_cache.py`, `ep10_batching_sim.py` |
| 1. The roofline: why decode waits on memory | 1 | Episode 13 · The roofline | `ep13_roofline.py`, `ep13_cpu_roofline.py` |
| 2. Measure, then load test | 3, 5 | Episode 14 · Measure and load test | `ep14_metrics.py`, `ep14_sweep.py`, `ep14_lengths.py` |
| 3. Inside the engine: vLLM and SGLang schedulers | 2, 4 | Episode 15 · Inside the scheduler | `ep15_block_manager.py`, `ep15_radix_tree.py`, `ep15_chunked.py` |
| 4. Tuning knobs and their crossovers | 6, 7 | Episode 16 · Tuning knobs | `ep16_quant.py`, `ep16_spec_crossover.py`, `ep16_kv_evict.py` |
| 5. Scale out and pay for it | 8, 9 | Episode 17 · Scale and economics | `ep17_disagg.py`, `ep17_autoscale.py`, `ep17_cost_router.py` |
| 6. Publish and keep reading | 10 | Episode 17 (last chapter) | the checklist below |

The order of the videos differs from the order of the weeks on purpose: the roadmap installs vLLM in week 2 so that you have a
service early; the videos explain the measuring lens (episode 14) before the engine internals (episode 15), because each
internal is easier to judge once you know what TTFT and inter-token latency are.

---

## 1. The roofline: the one plot behind every optimization

**Roadmap week 1. Video: episode 13.**

**Core idea.** A GPU kernel is limited by one of three things: compute (FLOPs per second), memory bandwidth
(bytes per second), or overhead (Python, scheduling, kernel launches). *Arithmetic intensity* is the number of FLOPs that a
kernel does for each byte that it moves. The *roofline* says that attainable speed = min(peak compute, bandwidth × intensity).
The two roofs meet at the *ridge point*. For an H100 SXM (989 TFLOP/s dense BF16, 3.35 TB/s), the ridge is about
**295 FLOPs per byte**.

**Why this matters for LLMs.** A matrix multiply with the weights does about 2 × batch × params FLOPs and reads
2 × params bytes (16-bit weights), so its intensity is roughly the number of tokens in the step.

- **Decode** of one request processes 1 token per step: intensity about 1, far left of the ridge, so it is *memory-bound*.
  The GPU waits for the weights to arrive.
- **Prefill** of a 2,000-token prompt processes 2,000 tokens per step: right of the ridge, so it is *compute-bound*.
- **Batching** moves decode to the right: more tokens share one read of the weights.
- The **KV cache** reads grow with context length and pull decode back to the left at long contexts.

Every later optimization is a move on this plot. Quantization cuts the bytes. Batching raises the intensity.
Speculative decoding spends spare FLOPs to save sequential weight reads. Disaggregation separates the compute-bound phase
from the memory-bound one. *Operator fusion* removes memory round trips between small elementwise operations.

**Deliverable.** Derive the arithmetic intensity of your own model by hand, for prefill and decode, and say which phase is
bandwidth-bound and why.

**Read.** Horace He, [Making Deep Learning Go Brrrr From First Principles](https://horace.io/brrr_intro.html) ·
[Stanford CS336 lecture 5: GPUs](https://www.youtube.com/watch?v=6OBtO9niT00) ([slides](https://github.com/stanford-cs336/spring2025-lectures)) ·
kipply, [Transformer Inference Arithmetic](https://kipp.ly/transformer-inference-arithmetic/) ·
buffer: [CS336 lecture 10: Inference](https://www.youtube.com/watch?v=fcgPYo3OtV0).

**Check yourself.** Why does a bigger GPU (more FLOPs) not make single-user decode faster? How many tokens per step does an
8B model need to reach the H100 ridge?

---

## 2. Measure first, then load test

**Roadmap weeks 3 and 5. Video: episode 14.**

**Core idea.** Build the lens before you tune. Without a dashboard and a reproducible load test, no later change can be
verified.

**The metrics.**

| Metric | Meaning | What moves it |
|---|---|---|
| TTFT (time to first token) | arrival → first output token | queue wait + prefill |
| ITL (inter-token latency, also TPOT) | time between two output tokens of one request | decode step time, stalls from prefill |
| End-to-end latency | ≈ TTFT + ITL × (output tokens − 1) | both |
| Throughput | output tokens per second for the whole server | batch size, step time |
| Queue depth | vLLM `num_requests_running`, `num_requests_waiting` | load vs capacity |
| KV cache usage | part of the cache blocks in use | concurrency × context length |

- Report **p50, p95, p99**, not the mean. The mean hides the tail that users feel.
- Prometheus *histograms* estimate percentiles from bucket counts (`histogram_quantile` interpolates inside a bucket),
  so the bucket edges set the error of your p99.
- Keep **TTFT and ITL separate**. One combined latency number mixes a compute-bound phase with a memory-bound one and
  hides the finding.

**Load testing.**

- **Sweep** the request rate (open loop) or the concurrency (closed loop: N users that each wait for an answer).
  One load level is an anecdote.
- Find the **knee**: the point where throughput stops rising and latency starts to climb. That is the number to report.
- Past the knee, the KV cache fills, the server **preempts** requests and `num_requests_waiting` climbs. Do not publish
  numbers measured there.
- Fix the input and output token lengths, because they set the KV cache size and so the whole result. Then also test
  realistic, **heavy-tailed** lengths: uniform lengths hide the tail that continuous batching exists to handle.
- Use two tools (for example GuideLLM and `vllm bench serve`). If they disagree, that is information.

**Deliverable.** A live Grafana dashboard (TTFT, ITL, throughput, queue depth) and a scripted sweep past 1,000 concurrent
requests with p50, p95 and p99, cross-checked by two tools.

**Read.** [vLLM metrics design](https://docs.vllm.ai/en/latest/design/v1/metrics/) ·
[vLLM Prometheus and Grafana example](https://docs.vllm.ai/en/latest/examples/online_serving/prometheus_grafana/) ·
[Databricks: LLM inference performance engineering](https://www.databricks.com/blog/llm-inference-performance-engineering-best-practices) ·
[NVIDIA: LLM inference benchmarking fundamentals](https://developer.nvidia.com/blog/llm-inference-benchmarking-fundamental-concepts/) ·
[Modal: How to benchmark LLM engines](https://modal.com/llm-almanac/how-to-benchmark) ·
[GuideLLM](https://github.com/vllm-project/guidellm) · [`vllm bench serve`](https://docs.vllm.ai/en/latest/benchmarking/cli/) ·
[genai-perf](https://github.com/triton-inference-server/perf_analyzer) ·
[Practical strategies for vLLM performance tuning](https://developers.redhat.com/articles/2026/03/03/practical-strategies-vllm-performance-tuning).

**Decision point.** If TTFT spikes and `num_requests_waiting` climbs before your target concurrency, the server is
preempting. Tune `--max-num-seqs`, `--gpu-memory-utilization` and chunked prefill before you measure again.

---

## 3. Inside the engine: vLLM and SGLang

**Roadmap weeks 2 and 4. Video: episode 15.**

**Core idea.** You do not reimplement paged attention or continuous batching; vLLM and SGLang already do. You read the
scheduler and the block manager until you can explain, from the code, why memory waste drops and why the GPU stops idling.

- **Iteration-level scheduling** (Orca). The scheduler decides at every decode step, not once per batch. A finished request
  leaves at once and a new one joins.
- **The vLLM V1 step.** Each step has a token budget (`max_num_batched_tokens`). Running decodes take one token each;
  the rest of the budget goes to prefill chunks.
- **The block manager.** The KV cache is split into fixed blocks (16 tokens by default). Each request has a *block table*
  from its logical blocks to physical blocks, like virtual memory pages. Free blocks sit in a free list; reference counts
  let two requests share a block. *Automatic prefix caching* gives each full block a hash of its tokens and of all tokens
  before it, so a new request with the same prefix finds the blocks by hash. The source reports that older systems wasted
  "60-80%" of KV memory and that paging cuts waste "under 4%".
- **RadixAttention** (SGLang). The cache is a radix tree of token sequences. A new request walks the tree to its longest
  matching prefix; least-recently-used leaves are evicted. It wins on shared system prompts, few-shot prompts and multi-turn
  chat. The source reports "up to 5x" throughput on prefix-heavy work and no noticeable cost when nothing matches.
- **Chunked prefill** (Sarathi-Serve). Without it, one long prompt fills a whole step, and every running decode stalls:
  an ITL spike. With it, the prompt splits into chunks that share each step with the decodes. It is the default in vLLM V1
  and SGLang. The token budget trades TTFT (bigger chunks finish prompts sooner) against ITL (smaller steps).

**Deliverable.** An OpenAI-compatible endpoint for a 7-8B model behind vLLM, an SGLang variant with the same model and GPU,
your notes on PagedAttention and the V1 scheduler from source, and a first prefix-reuse comparison.
The roadmap's test: write three sentences on how a request's blocks are looked up. If you cannot, read the code again.

**Read.** [PagedAttention blog](https://blog.vllm.ai/2023/06/20/vllm.html) and [paper (SOSP 2023)](https://arxiv.org/abs/2309.06180) ·
[vLLM V1 architecture](https://blog.vllm.ai/2025/01/27/v1-alpha-release.html) and
[Office Hours 22](https://www.youtube.com/watch?v=jmzIvQZCLZM) ·
[Inside vLLM: Anatomy of a High-Throughput Inference System](https://blog.vllm.ai/2025/09/05/anatomy-of-vllm.html) ·
[vLLM source](https://github.com/vllm-project/vllm) ·
[RadixAttention and SGLang](https://lmsys.org/blog/2024-01-17-sglang/) and [paper (NeurIPS 2024)](https://arxiv.org/abs/2312.07104) ·
[SGLang talk (Lianmin Zheng)](https://www.youtube.com/watch?v=Ny4xxErgFgQ) ·
[Continuous batching (Anyscale)](https://www.anyscale.com/blog/continuous-batching-llm-inference) ·
[Orca (OSDI 2022)](https://www.usenix.org/conference/osdi22/presentation/yu) ·
[Sarathi-Serve](https://arxiv.org/abs/2403.02310) ·
buffer: [SGLang v0.4 zero-overhead scheduler](https://lmsys.org/blog/2024-12-04-sglang-v0-4/).

---

## 4. Tuning knobs, each with a crossover

**Roadmap weeks 6 and 7. Video: episode 16.**

**Core idea.** Every knob helps in one regime and hurts in another. The useful result is the crossover point and the
quality table, not the best-case speedup.

**Quantization.**

- FP16 is the baseline. **FP8** stores weights (and often activations, "W8A8") in 8 bits. **INT4** weight-only
  methods (AWQ, GPTQ) store weights in 4 bits.
- On the roofline, fewer weight bytes mean a faster memory-bound decode and more room for KV cache.
- Quality: a few *outlier* channels carry large values. Plain round-to-nearest loses them. AWQ scales the salient channels
  using activation statistics; SmoothQuant moves the difficulty from activations to weights; LLM.int8() keeps outliers in
  16 bits.
- Write down which method each engine that you run implements.
- **Decision point:** if INT4 costs more than 1-2% on your quality proxy, keep FP16 or FP8 as the default and use INT4 as a
  lever for memory pressure, not as the throughput default.

**Speculative decoding** (the accept/reject rule is in episode 10).

- With acceptance rate *a* and *k* draft tokens, one verify pass yields on average (1 − a^(k+1)) / (1 − a) tokens.
- At low load, decode is memory-bound, so checking k + 1 tokens costs about one step: a gain.
- At high load, the batch is compute-bound, so verification is no longer free: the gain shrinks and can turn into a loss.
  The source (vLLM) reports "up to 2.8x" at QPS 1 but a "1.4-1.8x slowdown" at high QPS. **Publish your crossover.**

**KV eviction for long context.**

- The KV cache grows linearly with context. A plain sliding window breaks quality, because the first tokens act as
  **attention sinks**: attention puts a large share of its weight on them.
- StreamingLLM keeps a few sink tokens plus a recent window, so memory stays flat. The source reports "up to 22.2x" speedup
  over sliding-window recomputation and stable output past 4M tokens. Other policies: H2O, SnapKV.

**Deliverable.** FP8 and INT4/AWQ variants benchmarked against FP16 on throughput *and* a quality proxy; a speculative
decoding variant measured at low and high QPS; a long-context eviction configuration with memory and TTFT, negative results
included.

**Read.** [MIT 6.5940 lecture 5: Quantization I](https://www.youtube.com/watch?v=TSc_BibWRhM) and lecture 6
([course](https://hanlab.mit.edu/courses/2024-fall-65940)) ·
[Lilian Weng: inference optimization](https://lilianweng.github.io/posts/2023-01-10-inference-optimization/) ·
[vLLM quantization docs](https://docs.vllm.ai/en/latest/features/quantization/) ·
[vLLM speculative decoding docs](https://docs.vllm.ai/en/latest/features/speculative_decoding/) and
[benchmark post](https://blog.vllm.ai/2024/10/17/spec-decode.html) ·
[GPU MODE lecture 22: speculative decoding in vLLM](https://www.youtube.com/watch?v=9wNAgpX6z_4) ·
[StreamingLLM (ICLR 2024)](https://arxiv.org/abs/2309.17453) · [EAGLE](https://arxiv.org/abs/2401.15077) ·
[speculators](https://github.com/vllm-project/speculators) · buffer: [QLoRA talk](https://www.youtube.com/watch?v=fQirE9N5q_Y).

---

## 5. Scale out and pay for it

**Roadmap weeks 8 and 9. Video: episode 17.**

**Disaggregated serving.** Prefill is compute-bound and decode is memory-bound. On one GPU they interfere: a prefill step
delays every decode, so TTFT and ITL fight. *Disaggregation* runs prefill and decode on separate GPU pools and moves the KV
cache between them. The aim is *goodput*: requests per second that meet both a TTFT and an ITL target (SLO).
The sources report: DistServe "7.4x more requests or 12.6x tighter SLOs"; Splitwise (H100 for prefill, power-capped A100 for
decode) "1.4x throughput at 20% lower cost"; Mooncake, a KV-cache-centric design in production at Kimi.

**Autoscaling.** On Kubernetes, scale on **queue depth** (`num_requests_waiting`, through KEDA or a custom metric), not
on CPU. The CPU of a GPU server tells you almost nothing about GPU load, and GPU utilization saturates long before latency
goes bad. Queue depth moves first.

**Unit economics.** Cost per million tokens = hourly GPU price ÷ (tokens per second × 3,600 × utilization) × 1,000,000.
Use the throughput at your measured knee. **Utilization, not the price per hour, drives cost.** The source (Character.AI)
reports a "33x" serving cost reduction from int8 weights, activations and KV cache, multi-query attention and cross-layer KV
sharing. Each lever is one from topics 1 and 4.

**The router.** A thin service in front of two backends (cheap-small and expensive-large) picks one by a cost, latency and
quality policy, logs the chosen path and its cost to Prometheus, and enforces a per-request token budget
(cap and account tokens). It forces a dollar figure and a latency budget into code.

**Deliverable.** The service on Kubernetes, autoscaled on queue depth; a router with token budgeting; cost per request on
the dashboard next to latency.

**Decision point.** If Kubernetes eats whole sessions on cluster plumbing, use a managed cluster or single-node Docker plus
the KEDA reading. The autoscaling signal matters more than a hand-built cluster.

**Read.** [DistServe talk](https://www.youtube.com/watch?v=WwJvecXOeUA) and
[paper (OSDI 2024)](https://www.usenix.org/conference/osdi24/presentation/zhong-yinmin) ·
[Splitwise (ISCA 2024)](https://arxiv.org/abs/2311.18677) · [Mooncake (FAST 2025)](https://arxiv.org/abs/2407.00079) ·
[vLLM disaggregated prefilling](https://docs.vllm.ai/en/latest/features/disagg_prefill/) ·
[SGLang PD disaggregation](https://docs.sglang.io/docs/advanced_features/pd_disaggregation) ·
[vLLM production stack](https://github.com/vllm-project/production-stack) ·
[KServe autoscaling with KEDA](https://developers.redhat.com/articles/2025/09/23/how-set-kserve-autoscaling-vllm-keda) ·
[LLM inference economics from first principles](https://www.tensoreconomics.com/p/llm-inference-economics-from-first) ·
[DigitalOcean worked cost example](https://www.digitalocean.com/community/tutorials/llm-inference-cost) ·
[Character.AI: optimizing inference](https://blog.character.ai/optimizing-ai-inference-at-character-ai-2/) ·
[NVIDIA: Mastering LLM techniques: inference optimization](https://developer.nvidia.com/blog/mastering-llm-techniques-inference-optimization/) ·
map of the field: [PyTorch disaggregated inference](https://pytorch.org/blog/disaggregated-inference-at-scale-with-pytorch-vllm/),
[NVIDIA Dynamo](https://github.com/ai-dynamo/dynamo), [llm-d](https://llm-d.ai).

---

## 6. Publish, then keep reading

**Roadmap week 10. Video: episode 17, last chapter.**

Write up the benchmark (hardware, model, exact token lengths, the concurrency sweep, p50/p95/p99 for TTFT and ITL,
throughput) and add quantization, speculative decoding and KV eviction as labelled variants with pinned versions and exact
commands. Then put one 30-minute research session per week on the calendar: scan arXiv cs.DC and the systems conferences
(OSDI, MLSys, NeurIPS efficiency tracks), read one paper's abstract, method figure and evaluation, and follow the vLLM and
LMSYS blogs. Edge runtimes (ONNX Runtime, TensorRT-LLM, WebLLM) are optional; they share little with the datacenter stack.

### The pre-publish checklist

- [ ] Sweep the request rate. One concurrency level is an anecdote.
- [ ] Report exact input and output token lengths.
- [ ] Report p50, p95 and p99.
- [ ] Keep TTFT and inter-token latency separate.
- [ ] Do not measure at the saturation point where the server preempts. Report the knee.
- [ ] Use realistic, heavy-tailed lengths, not only uniform ones.
- [ ] Account for tokenizer differences between engines before you compare tokens per second.
- [ ] Pin engine versions and publish exact commands.

---

## Glossary

| Term | Meaning |
|---|---|
| Arithmetic intensity | FLOPs done per byte moved |
| Ridge point | intensity where the compute roof and the bandwidth roof meet |
| Prefill / decode | process the prompt in one pass / write the reply one token per step |
| KV cache | stored keys and values of earlier tokens |
| Block table | per-request map from logical KV blocks to physical blocks |
| Prefix caching | reuse the KV blocks of a shared prompt start |
| Chunked prefill | split a long prompt over several steps that also carry decodes |
| TTFT / ITL | time to first token / time between output tokens |
| Knee | load where throughput stops rising and latency climbs |
| Preemption | the server evicts a running request because the KV cache is full |
| Goodput | requests per second that meet the latency targets |
| SLO | service-level objective, a latency target such as "p99 TTFT under 1 s" |
| Disaggregation | prefill and decode on separate GPU pools |

## Credits

Topic order, session plan, links and quoted figures: [patchy631/time-to-first-token](https://github.com/patchy631/time-to-first-token).
Explanations, narration, simulations and code in this series are original. Primary sources are the papers and docs linked above.
