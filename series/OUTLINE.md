# ML to AI Engineering — narrated series

Twelve narrated, animated HTML episodes (3Blue1Brown style): a seven-episode core course and five deep dives. Narration follows ASD-STE100 writing rules.
Voice: Windows SAPI ("Microsoft David Desktop"). One page with an episode picker; one audio file per episode.

## Outline (episodes 1-7 frozen; 8-12 added)

| # | Level | Title | Chapters (scene ids) | Runnable examples |
|---|-------|-------|----------------------|-------------------|
| 1 | Base | Learn from data | rules, model, loss, descent, rate | NumPy gradient descent; scikit-learn LinearRegression |
| 2 | Base | Generalization | split, overfit, curve, regular, cv | polynomial degree vs train/validation error; Ridge + cross-validation |
| 3 | Intermediate | Classification and metrics | classify, sigmoid, threshold, metrics, trees | LogisticRegression + confusion matrix; gradient boosting vs logistic |
| 4 | Intermediate | Neural networks | neuron, layers, nonlinear, backprop, train | NumPy MLP with backprop on two moons; scikit-learn MLPClassifier |
| 5 | Advanced | Production ML | lifecycle, pipeline, serve, monitor, ops | sklearn Pipeline + joblib; FastAPI endpoint tested with TestClient; drift check |
| 6 | Advanced | From ML to LLMs | tokens, embed, attention, predict, train | NumPy attention; character bigram model + temperature sampling |
| 7 | AI engineering | Build with LLMs | api, prompt, rag, tools, evals | TF-IDF retrieval (RAG core); eval harness; Claude API + tool-use loop (needs API key: not run) |
| 8 | Deep dive | Fine-tuning | why, sft, lora, qlora, choose | NumPy LoRA vs full fine-tuning on a toy model; memory budget table |
| 9 | Deep dive | Alignment and reasoning | imitate, reward, rlhf, verify, grpo | Bradley-Terry reward model; GRPO toy policy; rule verifier |
| 10 | Deep dive | Inference and serving | phases, kvcache, batching, speed, cost | KV cache vs none; batching + paged memory simulation; speculative sampling; quantization |
| 11 | Deep dive | Agents in depth | loop, plan, context, memory, team | ReAct loop with a stub model; plan-and-execute; memory + TF-IDF; orchestrator |
| 12 | Deep dive | Advanced RAG and evals | fail, chunk, hybrid, rerank, evals | chunk size vs recall; BM25 + dense (LSA) + RRF; reranker; recall@k / MRR / grounding checks |
| 13 | Serving | The roofline | regimes, intensity, roofline, phases, batch | Llama 3 8B arithmetic intensity + roofline points (serve_model); measured CPU roofline + fused vs unfused ops on the build machine |
| 14 | Serving | Measure and load test | metrics, tails, sweep, knee, honest | TTFT/ITL/percentiles + Prometheus histogram estimate; rate sweep + concurrency sweep with knee and preemption; uniform vs heavy-tailed lengths |
| 15 | Serving | Inside the scheduler | iteration, blocks, radix, chunked, budget | block manager with block tables, ref counts, hash prefix cache; radix tree with LRU on multi-turn chat; chunked prefill vs prefill-first + token budget sweep |
| 16 | Serving | Tuning knobs | quant, quality, spec, crossover, evict | FP16/FP8/INT4 roofline effect + quality proxy (round-to-nearest vs activation-aware scaling); spec decoding crossover vs request rate; KV eviction: sink + window |
| 17 | Serving | Scale and economics | disagg, autoscale, cost, router, publish | colocated vs disaggregated goodput under SLOs; autoscaling on queue depth vs a utilization signal; cost per million tokens + cost/latency/quality router with token budget; series wrap-up |
| 18 | Math by hand | Matrices and softmax by hand | dot, matmul, cost, softmax, gradient | matmul cell by cell vs NumPy + shape rule; 2mnk FLOPs and tiled matmul memory reads; naive vs stable softmax (overflow), log-sum-exp, sigmoid = softmax of [x, 0]; cross-entropy gradient p - y checked by finite differences |
| 19 | Math by hand | Inside the transformer block | scale, heads, rope, residual, ffn | dot-product variance vs d and softmax saturation; multi-head split/concat/output projection on a toy block; RoPE: scores depend only on the distance; residual + RMSNorm vs LayerNorm; SwiGLU FFN + parameter count of Llama 3 8B to 8.03 B |
| 20 | Math by hand | Loss, evals and context | nll, perplexity, kl, overlap, context | sentence log-likelihood, NLL, cross-entropy per token; perplexity = exp(CE); KL forward vs reverse (asymmetry, distillation); BLEU (clipped n-gram precision + brevity penalty) and ROUGE (recall); stateless chat cost grows with the square of the turns, cache and compaction |
| 21 | Math by hand | Experts and parallelism | router, balance, active, parallel, pipeline | top-k token-choice router vs expert choice with capacity; Switch load-balance loss; total vs active parameters (Mixtral 8x7B config); data + tensor parallel (column/row split equals the full product); pipeline bubble (p-1)/(m+p-1); series wrap-up |
| 22 | Math by hand | Network shapes | autoenc, towers, cross, heads, gan | encoder/decoder as shrink then expand + autoencoder reconstruction loss; two-tower retrieval with cosine scores and an in-batch contrastive (InfoNCE) loss by hand; cross attention (queries from one sequence, keys/values from another) vs self attention, shared-KV; one body with several output heads and a summed loss; GAN on a 1-D toy: discriminator and generator losses by hand |
| 23 | Math by hand | The fine-tuning ladder | ladder, probe, head, adapter, choose | a NumPy body pretrained on task A, adapted to task B: freeze all + linear probe; feature extraction + new head; unfreeze the top layers; bottleneck adapter (down, nonlinearity, up, residual, zero start) vs LoRA (ep8) in trainable parameters, accuracy and inference cost; series wrap-up |

Episodes 1-7 are the core course (frozen). Episodes 8-12 ("Deep dive", orange) were added 2026-11-21/22 from the topic map of
https://www.dailydoseofds.com (its course lessons are members-only: only freely readable pages were used, as a cross-check;
the notes are in `research/`). All narration and code are original; sources are primary papers and docs.
ep1 r1 and ep7 e6 were reworded and ep7 got a new last line e8 (teaser for the deep dives); ep1 and ep7 scenes show only the first 7 series cards.
ep12 closes the series: ep11 t7-t9 hand off to it, and ep12's last lines hold the series wrap-up and the call to action.

Episodes 13-17 ("Serving", teal) were added 2026-11-28 from the roadmap https://github.com/patchy631/time-to-first-token
("Learn LLM Inference Serving by Shipping One Service", 10 weeks, 50 sessions; README licence CC BY 4.0). The learning guide
that maps every roadmap session to an episode is `research/serving_guide.md`. ep10 already teaches the basics (KV cache,
paged attention, continuous batching, speculative decoding, quantization, caching); ep13-17 do not teach them again, they refer
to "episode ten" and go deeper. All five share one simulation, `examples/serve_model.py` (roofline step cost + a vLLM-V1-style
scheduler; Llama 3 8B and H100 constants imported from `ep10_kv_cache.py`). Nothing in it is a GPU measurement; scenes say so.
If `serve_model.py` changes, delete `build/examples/ep1[3-7]_*.json` (the example cache is keyed by each file's own hash).
ep12 e8-e10 now hand off to the Serving part; ep17 ends the series (wrap-up + call to action).

Episodes 18-23 ("Math by hand", pink) were added 2026-11-28 from the library map of https://www.byhand.ai/p/library
(Prof. Tom Yeh). Most of its lessons are paid worksheet images, so it is a topic map only; the review and the gap list are in
`research/byhand_library_review.md`. Narration and code are original; sources are primary papers. ep17 u5-u7 now hand off to
part 4 (the serving call to action stays in ep17). After a check of the MLP / Attention / Fine-Tuning lists the user
added ep22 (Network shapes) and ep23 (The fine-tuning ladder); ep19 gets fused QKV + MQA; ep21 hands off to ep22; ep23 ends the
series (wrap-up + call to action). ep12's hand-off scene shows
only cards 1-17.

ep2 is fixed: ep1's last narration line (k6) announces "a model that is good on old data but bad on new data".

## Episode contract

`episodes/epN.py` must expose:

- `EPISODE = {"id", "n", "level", "title", "blurb"}`
- `CHAPTERS = [(chapter_id, title), ...]` — one scene per chapter.
- `SEGMENTS = [(chapter_id, key, text), ...]` — `key` unique inside the episode; audio is `audio/<ep>/<key>.wav`.
- `EXAMPLES = [{"title", "file", "ran": bool, "about", "why_not_run"?}]` — files in `examples/`.
  The build runs every example with `ran: True` and puts its real stdout on the page. Never type output by hand.
- `SOURCES = [{"label", "text", "url" | None}]`
- optional `SPOKEN = [(written, spoken), ...]` — extra TTS replacements, applied before `common.SPOKEN_REPLACEMENTS`.
- optional `def nums() -> dict` — JSON-safe numbers the scenes show. Nothing on screen is typed by hand.

`web/scenes/epN.js` registers the scene builders:

```js
SCENES_BY_EP.epN = {
  chapter_id(sc, N) { /* sc = makeScene(...) result, N = nums() dict */ },
  ...
};
```

Inside a builder, the engine globals refer to the episode being shown: `tl`, `at(key, offset)`, `dur(key)`,
and the helpers `H, S, chip, arrow, rowLayout, centers, fadeIn, fadeOut, write, draw, drawArrow, pulse, cross,
axes, codeBox` (see `web/series.src.html`). Only one episode timeline exists at a time.

## Commands (run from `series/`)

```
../.venv/Scripts/python.exe ste_check.py epN        # STE rules: 0 problems required
../.venv/Scripts/python.exe make_voice.py epN       # SAPI WAVs (only changed lines)
../.venv/Scripts/python.exe build.py --release ep1 ep2 ep3 ep4 ep5 ep6 ep7 ep8 ep9 ep10 ep11 ep12  # reviewed episodes -> web/dist/series.html + local/ (offline copy)
../.venv/Scripts/python.exe build.py --eps epN      # one episode (test build)
../.venv/Scripts/python.exe tools/sheet.py epN      # contact sheet PNG for visual check
```

## Status

Published (private until shared): https://claude.ai/artifact/CkSbxPqooRw3GHvX2vQpsQ
Republish: Artifact publish `web/dist/series.html` with `files` = every `web/dist/epN.mp4`, `url` = the link above.

- [x] All 7 episodes built, reviewed (contact sheets for every narration line) and published 2026-11-21 (version 2).
      Total 207 narration lines, about 27 minutes; STE check 0 problems in every episode.
- [x] Offline copy: `series/local/index.html` + `ep1.mp4`…`ep7.mp4` + vendored `gsap.min.js` (works without internet;
      fonts fall back to system fonts). Rebuilt by every `build.py --release …`.
- [x] Episodes 8-11 built by four parallel forks, reviewed by the main session (contact sheets, STE check, numbers re-computed),
      released with `build.py --release ep1 … ep11` and published 2026-11-22 (version 3) to the link above.
      11 episodes, 327 narration lines, about 45 minutes; STE check 0 problems in every episode; the offline page loads all
      11 episodes with no scene errors (headless Edge check). Only changed files were sent (page, ep1, ep7, ep8-ep11 mp4).
      Rollback copy of version 2 (page, ep1, ep7): the session scratchpad `backup-v2/` (may be cleaned).
- [x] Episode 12 (Advanced RAG and evals) built by one fork, reviewed by the main session (contact sheets for every line, STE,
      `nums()` asserts), released with `build.py --release ep1 … ep12` and published 2026-11-22 (version 4). ep7 e8 (teaser: five
      deep dives, chips in two rows) and ep11 t7/t9 (hand-off to ep12, dashed "next" card) were reworded and re-recorded;
      the series wrap-up and the call to action moved to the end of ep12 (e8-e10). 12 episodes, 353 narration lines,
      about 49 minutes; STE 0 problems; the offline page loads all 12 episodes with no scene errors. Sent: page, ep7, ep11, ep12.
      Rollback copy of version 3 (page, ep7, ep11): the session scratchpad `backup-v3/` (may be cleaned).
- [x] Episodes 13-17 (Serving part, from github.com/patchy631/time-to-first-token) built by five parallel forks 2026-11-28, on a
      shared simulation `examples/serve_model.py` written by the main session first. Integration: serve_model fixed after the
      fork reviews (prefill attention is causal: c x (done + c/2); the spec-mode draft cost covers decodes only; no episode uses
      spec mode), example caches cleared, narration numbers re-derived and changed lines re-recorded (conclusions unchanged);
      ep11 t7/t9 and ep12 e8/e10 reworded + re-recorded (ep12 now hands off to Serving with five dashed teal cards; ep17 holds
      the series wrap-up and call to action); ep7 teaser slice(7, 12), ep11 cards slice(0, 12); page lede updated; "Serving" =
      teal in LEVEL_COLOR; "scheduling" and "autoscaling" added to TECH_ING. Released with build.py --release ep1 ... ep17 and
      published 2026-11-28 (version 5). 17 episodes, 490 narration lines, about 70 minutes; STE 0 problems; the offline page
      loads all 17 episodes and renders every line with no scene errors (headless Edge probe). Sent: page, ep11-ep17 mp4.
      Learning guide: `research/serving_guide.md` and the page `web/dist/serving-guide.html`, published separately at
      https://claude.ai/artifact/5Dh9DbYazzHjavmfweYiaF (private).
- [x] Episodes 18-23 (Math by hand, pink; topic map: byhand.ai library, review in research/byhand_library_review.md) built by
      six forks 2026-11-28 (ep18-21 first; after a check of the MLP / Attention / Fine-Tuning lists the user added ep22-23).
      Main session: SERIES, LEVEL_COLOR "Math by hand" = pink (--pink #ee82c6), lede, ep12 slice(0, 17), ep17 u5-u7 (serving
      CTA + hand-off with six dashed cards, re-recorded), ep21 q5-q6 hand-off to ep22-23 (q6 reworded "from a frozen model to
      full fine-tuning", re-recorded); ep19 got fused QKV + MHA/GQA/MQA. ep23 ends the series (wrap-up grid of all 23 cards,
      rows built from each episode's level, + "take one formula, calculate it on paper, check it with code").
      Reviewed: narration numbers re-derived, contact sheets, STE 0 problems in all 23 (669 lines, 12,496 words).
      Released with build.py --release ep1 ... ep23 and published 2026-11-28 (version 6). 23 episodes, about 97 minutes;
      offline page probe (headless Edge, every episode, middle + end of every line, 1,338 seeks): 0 errors.
      Sent: page, ep17-ep23 mp4.
- Math-by-hand lengths: ep18 4:29, ep19 4:34, ep20 4:24, ep21 4:27, ep22 4:22, ep23 4:30.
- ep18-23 known flaws: voice not auditioned (many respellings in each SPOKEN list: RoPE, SwiGLU, BLEU "blue", ROUGE "roozh",
  Mixtral, le/chat, GAN); all toys are labelled on screen; ep18 tiled-read counts are a counting model (not a GPU);
  ep19 gradient test uses a deliberately weak start (example says so, narration does not); ep20 BLEU is sentence-level
  without smoothing, chat costs rest on stated assumptions; ep21 FLOPs leave out attention, tensor parallel has no comm cost;
  ep22 two-tower trains and tests on the same 4 pairs, GAN settings were tuned after tries; ep23 is one toy network, the new
  head does not beat the probe (narration says so). tools/sheet.py can show a false "tl before initialization" now and then.
- Serving lengths: ep13 4:15, ep14 4:16, ep15 4:12, ep16 4:15, ep17 4:34 (longest in the series).
- ep13-17 known flaws: voice not auditioned; every serving number except ep13's CPU roofline is the serve_model simulation
  (ideal roofline + 1 ms step overhead, no GPU measurement; scenes say so); ep13's CPU numbers are a real measurement whose
  cache (build/examples/ep13_cpu_roofline.py.json) feeds the narration: if it is deleted, the numbers change and make_voice.py
  ep13 must run again; ep14 Prometheus estimate error is only +3% after the causal fix (narration says 241 vs 233 ms);
  ep16 quality table is a toy tuned to show the 1-2% rule, spec crossover uses an assumed 0.6 acceptance and 1B draft;
  ep17 SLOs, 50 GB/s link, $2.50/GPU-hour, CPU signal and 120 s start-up are assumptions on screen; ep17 70B backend ignores
  inter-GPU traffic; ep16 chart labels "+0.44 %"/"+1.17 %" touch the dashed 1%/2% lines (cosmetic).
- Episode lengths: ep8 4:14, ep9 4:02, ep10 4:10, ep11 4:13, ep12 4:30 (over the 4:00 target; ep12 is the longest).
- ep12 known flaws: voice not auditioned (BM25, RRF, MRR and the ordinals "eighth", "twenty fourth" are respelled for the
  voice); 21 questions on a 42-paragraph hand-written handbook, so one question is 4.8 points and the results hold for that
  corpus only; the dense search is LSA (a real SVD method, not an embedding model), the reranker counts shared words (not a
  cross-encoder), the judge is a toy built with a bias to show the swap test; hybrid does not beat plain BM25 on MRR here (the
  narration says so); the groundedness grader says "grounded: true" next to a wrong answer (the scene says so, the narration
  does not).
- ep8-ep11 known flaws: voice not auditioned (B/A/W respelled phonetically in ep8); ep9 R1 before/after and "tide answers"
  scenes are labelled illustrations; ep10 batch-throughput chart is a bandwidth upper limit, not a measurement; ep11 token
  counts use a 4-characters-per-token rule (stated on screen). Toy models are labelled as toys on screen.
- If the Anthropic price table changes, re-check `examples/ep10_cache_route.py` PRICE (read 2026-11-22: Opus 5.5 input $4,
  cache write $5, cache read $0.20 per million tokens).
- Engine notes: scene files load before the engine, but `C`, `LEVEL_COLOR`, `hexA` are defined in an early script;
  a top-level error in a scene file shows as a notice. Scenes rebuild once when the web fonts arrive late.
- Known small flaws (see fork reports): ep4 loss curve is noisy by design (mini-batches); ep3 random-forest vote dots
  are a drawing; ep7 cost example uses made-up token counts (labelled); several episodes run 1–7 s over 4:00.
