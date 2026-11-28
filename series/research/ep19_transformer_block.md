# ep19 Inside the transformer block: sources and assumptions

Part 4 "Math by hand", episode 2 of 4. Topic map: the Attention (QKV projection, fused QKV, MHA, MQA, GQA),
Activation (SiLU, SwiGLU) and Frontier AI Drawings (RoPE vs PE, RMS/layer norm) series of
https://www.byhand.ai/p/library (see `byhand_library_review.md`). Those pages are mostly paid worksheet images.
No number, drawing or sentence comes from them. Narration and code are original, and every number on screen comes
from `nums()` in `episodes/ep19.py` (asserted there).

## Chapters, examples, numbers

| Chapter | Example | Numbers (asserted) |
|---|---|---|
| scale | `ep19_attention_math.py` part 1 | spread of q·k = sqrt(d): 11.33 at d = 128; softmax over 16 keys: top key 89 % raw, 25 % divided by sqrt(d); 84 % of keys < 0.1 % raw |
| heads | `ep19_attention_math.py` part 2 | fused Wqkv 8 x 24, one product -> QKV 4 x 24, cut equals x·Wq, x·Wk, x·Wv (largest difference 0); 2 heads of 4, causal mask, join + Wo equals a sum over heads; Llama 3 8B 32 query heads, 8 KV heads (GQA); MHA 32, MQA 1 |
| rope | `ep19_rope.py` | step 30 deg by hand: (3, 1) and (10, 8) both give cos 60 deg = 0.50; head 128, base 500,000: RoPE score -16.44 at (3, 1), (10, 8), (500, 498); added sin/cos positions -9.12, -1.19, -8.22; pair speeds 57.3 deg per token down to one turn in 2.56 M tokens |
| residual | `ep19_residual_norm.py` | 32 toy ReLU layers: gradient at the first layer 5.7e-6 without shortcuts, 1.39 with; LayerNorm and RMSNorm of [2, 4, 6, 8] |
| ffn | `ep19_ffn_params.py` | toy SwiGLU 2 -> 4 -> 2 by hand; Llama 3 8B: attention 41.9 M + FFN 176.2 M per layer, 32 layers 6.98 B, embeddings + output 1.05 B, total 8,030,261,248; FFN 70.2 %, attention 16.7 %, embeddings + output 13.1 % |

## Primary sources

- Vaswani et al. 2017, Attention Is All You Need (scaled dot-product attention, 1/sqrt(d_k) reason in 3.2.1, multi-head attention, output projection). https://arxiv.org/abs/1706.03762
- Shazeer 2019, Fast Transformer Decoding: One Write-Head is All You Need (multi-query attention). https://arxiv.org/abs/1911.02150
- Ainslie et al. 2023, GQA: Training Generalized Multi-Query Transformer Models. https://arxiv.org/abs/2305.13245
- Su et al. 2021, RoFormer: Enhanced Transformer with Rotary Position Embedding. https://arxiv.org/abs/2104.09864
- He et al. 2016, Deep Residual Learning for Image Recognition. https://arxiv.org/abs/1512.03385
- Ba, Kiros, Hinton 2016, Layer Normalization. https://arxiv.org/abs/1607.06450
- Zhang and Sennrich 2019, Root Mean Square Layer Normalization. https://arxiv.org/abs/1910.07467
- Shazeer 2020, GLU Variants Improve Transformer (SwiGLU). https://arxiv.org/abs/2002.05202
- Dubey et al. 2024, The Llama 3 Herd of Models, Table 3, and the released config.json (32 layers, d 4,096, 32 query
  heads, 8 KV heads, FFN 14,336, vocabulary 128,256, RoPE base 500,000, untied embeddings). https://arxiv.org/abs/2407.21783

## Assumptions and known flaws

- Layers, heads and head size come from `examples/ep10_kv_cache.CONFIG` (shared with ep10/ep13). FFN 14,336 and
  vocabulary 128,256 are new constants in `ep19_ffn_params.py`. The 8,030,261,248 total matches the published 8.03 B.
- The gradient test is a toy: ReLU layers with start spread 1/sqrt(d) and branches scaled by 1/sqrt(32). With He start
  values (spread sqrt(2/d)) the plain stack shrinks far less. The example text says so; the narration does not.
- The scale chapter's averages come from 4,000 random draws (seed 19); the bar charts show one draw (seed 7: 93 % / 20 %),
  labelled "one query"; the narration uses the averages.
- The "added positions" comparison uses random projection matrices, not a trained model; it shows only that the score
  depends on the absolute positions.
- p2 dial angles (four pairs turning) are an animation, not data. All other numbers come from `nums()`.
- The heads chapter does not repeat the KV cache memory numbers (ep10 k4-k6 cover them); the GQA row links to episode 10.
- The narration rounds the gradient to "6 millionths" (5.71e-6) and the slowest RoPE turn to "2.6 million tokens".
- Voice not auditioned; spoken forms are in ep19 SPOKEN (Llama, RoPE, SwiGLU, SiLU, ReLU, RMSNorm, Wq/Wk/Wv, ...).
