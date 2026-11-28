# byhand.ai library review (2026-11-28)

Source: https://www.byhand.ai/p/library (Prof. Tom Yeh, "AI by Hand").
Every index page and every page marked "(free)" that holds content was read. Most lessons are worksheet images or
Excel/video. More than half of the sub-pages are for paid members only. As with dailydoseofds (ep8-12), this library is
used as a **topic map only**. Narration, numbers and code must be original, with primary papers as sources.

## Inventory (14 library entries)

| Entry | Size | Free part | Main math |
|---|---|---|---|
| Models / MLP | 12 patterns | all 12 | perceptron, wide/deep, encoder/decoder, autoencoder, expand-shrink, GAN, two-tower, heads |
| Models / Attention | 11 diagrams | 1-5 | QKV projection, K^T Q score, self vs cross, shared KV, MHA, fused QKV, MQA, GQA |
| Models / Fine-tuning | 9 | 1, 2, 9 | weight update, freezing, linear probe, feature+head, adapters, LoRA, full vs LoRA |
| Sheets / RNN in Excel | 1 | paid | RNN to small LM, recurrent attention, SSM |
| Math / Activation | 12 | softmax, sigmoid, tanh, ReLU | + leaky ReLU, ELU, SiLU, GELU, log-sum-exp, softplus, GLU, SwiGLU |
| Math / Matrix multiplication | 16 chapters | 1-2 | calculate, complexity, shape, identity, scale, shift, combine rows/cols, (non)commutative, associative, distributive, chain, transpose, inverse, linear equations, tiled algorithm |
| Math / Calculating AI by hand | 28 | 1-7 | matmul, MLP, backprop, SVM, batch norm, dropout, RNN; paid: LSTM, deep RNN, self-attention, transformer, AE, VAE, SAE, GAN, sampling, ResNet, U-Net, DFT, GCN, CLIP, vector DB, MoE, switch transformer, Mamba S6, DiT, BitNet, RLHF |
| Videos / Seminars 2026 | 13 | 4 | attention, eval formulas (PPL, NLL, CE, KL, acc, P/R/F1, ROUGE, BLEU, BERTScore; paid), PPO-DPO-GRPO-rubrics (paid), TPU, model reviews |
| Videos / Seminars 2025 | 6 | ? | DeepSeek, LLaMA 1-4, scaling in JAX, GPU by hand, agent hallucination, gated attention |
| Videos / Counting AI by hand | 3 | all | FLOP count of a transformer block (n, d, h, L), agent tokens, loop engineering |
| Videos / Deep learning 2026 | 5 (+7 soon) | ? | linear algebra, NN, MLP, SVM, autoencoder |
| Drawings / Frontier AI | 13 | 1-3 | expert-choice MoE, MHA/MQA/GQA/MoE-A, softmax sinks; paid: MXFP4/FP8, LoRA, QLoRA/DoRA/NF4, KV cache, batching, parallelism (data/context/row/column/pipeline), RoPE vs PE, RMS/layer/batch norm + tensor parallel, Qwen 3 |
| Workbooks / Token problems | 20 | 1-5 | token ratio, headroom, pricing, system-prompt tax, budget, speed |
| Workbooks / Context problems | 20 | ? | window budget, growth per turn, truncation vs compaction, compaction threshold, quadratic cost of a stateless chat |

## Coverage against the 17 episodes

Already covered (no action): neuron, ReLU, sigmoid, MLP, backprop + gradient check (ep4); softmax, QKV, mask,
cross-entropy, temperature (ep6); LoRA, QLoRA (ep8); reward model, PPO + KL penalty, DPO, GRPO (ep9); KV cache, GQA
KV bytes, batching, quantization (ep10); roofline + FLOPs (ep13); FP8/INT4 (ep16); attention sinks (ep16); token
pricing (ep7, ep10, ep17); context budget, trim or summarize (ep11); precision/recall, recall@k, MRR (ep3, ep12).

Gaps found by the review, and where they went (status after version 6):
1. **Inside the transformer block** → ep19 (sqrt(d) scale, multi-head + fused QKV + MQA/GQA, RoPE, residual, LayerNorm vs
   RMSNorm, SwiGLU FFN, parameter count to 8.03 B). **Not covered: GELU** (ep19 teaches SiLU/SwiGLU only).
2. **Matrix and softmax math** → ep18 (dot, matmul + shape rule, 2mnk, tiling, softmax shift / overflow, sigmoid = softmax
   of [x, 0], CE gradient p - y).
3. **Counting a transformer** → ep19 f4-f6 (where the parameters sit). **Not covered:** attention FLOPs that grow with the
   context, and 6N FLOPs per token for training.
4. **Mixture of experts** → ep21 (router top-k, expert choice + capacity, Switch balance loss, Mixtral total vs active).
5. **Loss and eval formulas** → ep20 (NLL, perplexity, KL both ways + distillation, BLEU/ROUGE); InfoNCE → ep22 towers.
6. **Context arithmetic** → ep20 context (quadratic total, prompt cache, compaction).
7. **Parallelism** → ep21 (data, tensor column/row, pipeline bubble). **Not covered:** context/sequence parallelism.

Skipped on purpose (off the series path from ML to LLM engineering; offer on request): SVM, batch norm, dropout, RNN/LSTM /
deep RNN, Mamba S6, CNN/U-Net/ResNet-as-CNN, VAE/SAE, diffusion/DiT, GCN, DFT, CLIP, BitNet, Switch-as-architecture beyond
the balance loss. (GAN was skipped at first, then covered in ep22 at the user's request.)

## Final mapping of the three lists the user checked (after ep22-23 were added)

| byhand list item | Episode |
|---|---|
| MLP: Perceptron, Binary classifier | ep4 (neuron, sigmoid output), ep3 |
| MLP: Wide, Deep | partly: ep4 shows layers and why depth needs an activation; no wide-vs-deep comparison |
| MLP: Expand then shrink | ep19 ffn (4,096 → 14,336 → 4,096) |
| MLP: Shrink then expand, Encoder, Decoder, Autoencoder | ep22 autoenc (also ep8 LoRA, ep23 adapter bottleneck) |
| MLP: Two-tower | ep22 towers (cosine + in-batch contrastive loss) |
| MLP: GAN | ep22 gan |
| MLP: Heads | ep22 heads (one body, two heads, summed loss); ep19 attention heads |
| Attention: QKV projection, Attention computation, Self attention | ep6, ep18 (dot/softmax), ep19 scale |
| Attention: Cross attention, Self vs cross, Shared KV | ep22 cross |
| Attention: Multi-head, Fused QKV, Single vs multi-head | ep19 heads |
| Attention: Multi-query, Grouped-query | ep19 h5-h6, ep10 k5 |
| Fine-tuning: Weight update, Pretrain vs fine-tune | ep1, ep6, ep8, ep23 ladder |
| Fine-tuning: Full fine-tuning, LoRA, Full vs LoRA | ep8, ep23 |
| Fine-tuning: Freezing layers, Linear probe, Feature extraction + head | ep23 probe, head |
| Fine-tuning: Adapter layers | ep23 adapter |

## Mapping of the other eleven lists

Legend: covered (episode) · partly · **not covered** · skipped (off the series path).

| List | Covered | Partly | Not covered / skipped |
|---|---|---|---|
| Math / Activation (12) | softmax (ep6, ep18), sigmoid (ep3, ep18), ReLU (ep4), SiLU + GLU + SwiGLU (ep19), log-sum-exp (ep18) | — | **not covered: tanh, leaky ReLU, ELU, GELU, softplus** |
| Math / Matrix multiplication (16) | calculate, shape, complexity, tiled algorithm (ep18) | combine rows/columns (ep18 linear layer on a batch), chain (ep4 backprop) | **not covered: identity, scale, shift, not commutative, associative, distributive, transpose, inverse, linear equations** |
| Math / Calculating AI by hand (28) | matmul (ep18), MLP + backprop (ep4), self attention + transformer (ep6, ep19), autoencoder (ep22), GAN (ep22), sampling a sentence (ep6), vector database (ep7, ep12), MoE + Switch (ep21), RLHF (ep9) | ResNet (ep19 residual, not a CNN) | skipped: SVM, batch norm, dropout, RNN, LSTM, deep RNN, VAE, SAE, U-Net, DFT, GCN, CLIP, Mamba S6, DiT, BitNet |
| Sheets / RNN in Excel (1, paid) | — | — | skipped: RNN / SSM |
| Videos / Seminars 2026 (13) | attention (ep6, ep19), eval formulas: PPL, NLL, CE, KL (ep20), accuracy + P/R/F1 (ep3), ROUGE + BLEU (ep20); PPO, DPO, GRPO (ep9); small-model tool use (ep7, ep11) | rubric rewards (ep9 verifier is rule-based) | **not covered: BERTScore**; skipped: model reviews (Gemma 4, Qwen 3.6, Kimi 3, mHC, TPU, lab history) |
| Videos / Seminars 2025 (6) | GPU by hand (ep13 roofline) | scaling LLMs (ep21 parallelism) | skipped: DeepSeek / LLaMA reviews; **not covered: gated attention**, agent hallucination (ep11 only in general) |
| Videos / Counting AI by hand (3) | transformer ops and FLOPs (ep13, ep18, ep19), agent tokens (ep7, ep11, ep20) | — | loop engineering (not released when read) |
| Videos / Deep learning 2026 (5 + 7 soon) | linear algebra (ep18), neural network + MLP (ep4), autoencoder (ep22), GAN (ep22), transformer (ep6, ep19) | ResNet (ep19 residual) | skipped: SVM, RNN, CNN, U-Net, ViT |
| Drawings / Frontier AI (13) | expert-choice MoE (ep21), MHA/MQA/GQA (ep19, ep10), FP8/FP4 (ep16), LoRA / fine-tune / pre-train (ep8, ep23), QLoRA (ep8), KV cache + prefill + decode (ep10, ep13), request vs token-level batching (ep10, ep15), data / row / column / pipeline parallelism (ep21), RoPE vs PE (ep19), RMS / layer norm (ep19) | attention sinks (ep16, for eviction only) | **not covered: off-by-one softmax and the learned softmax bias, MXFP4, DoRA, BitFit, NF4 vs INT4, MRL, EmbeddingGemma, context parallelism, batch / group norm, tensor parallel of norms**; skipped: Qwen 3 review |
| Workbooks / Token problems (20) | tokenization + subwords (ep6), pricing per million + input vs output + cost per call (ep7, ep10, ep17), headroom (ep11, ep20), speed: two speeds / output bound (ep13, ep14) | system-prompt tax (ep10 cache, ep20 S term) | **not covered: tokens per word by language** |
| Workbooks / Context problems (20) | window as a budget, what fills it (ep11), growth per turn, stateless API, quadratic cost, compaction + its cost + threshold, cost forecast (ep20), retrieval footprint + chunks (ep12) | truncation (ep11 "trim", no numbers), verbatim tail (ep20 scene note only) | — |
