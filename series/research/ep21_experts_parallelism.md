# ep21 Experts and parallelism: build notes (2026-11-28)

Topic map: byhand.ai "Calculating AI by Hand" (MoE, Switch Transformer) and "Frontier AI Drawings" (expert-choice MoE,
MLP parallelism). Those lessons are paid worksheet images; nothing was copied. Numbers come from the five examples
(`examples/ep21_*.py`); `episodes/ep21.py` asserts every number that the narration says.

## Decisions
- Router: softmax over all experts, keep top-2, renormalize (equal to softmax over the top-2 logits, the Mixtral form;
  the example asserts this). Hand-written 4-number token and 4 x 4 router so the steps fit on screen.
- Capacity: c = tokens x k / experts = 8 x 2 / 4 = 4 (capacity factor 1). Token choice fills slots in token order;
  the router scores use a fixed seed plus a +1.2 logit bias toward expert 1, so expert 1 is oversubscribed (7 asks).
- Balance loss: Switch eq. 4 without alpha; f from top-1 counts (no gradient), P differentiable. The toy trains on this
  loss only (no task loss) from a collapsed router (bias +4 on expert 1). Screen says "a toy".
- Mixtral count: attention with GQA (8 KV heads), 8 SwiGLU experts, router, 2 norms per layer, untied embedding and
  head. 46,702,792,704 total and 12,879,925,248 active, matching the paper's 46.7 B / 12.9 B. FLOPs = 2 x (active -
  input embedding), because the lookup does no multiply: 25.5 billion. Attention FLOPs that grow with context are
  left out (episode 13 / 19 territory).
- Memory: 93.4 GB at bf16 versus one 80 GB GPU; the red line on the total bar marks 40 B weights.
- Tensor parallel: column split (all-gather), row split (all-reduce), Megatron MLP (one all-reduce, forward pass).
  GPUs are NumPy arrays; no communication cost is modelled.
- Pipeline: GPipe (all forwards, then all backwards), backward = 2 x forward; simulated idle fraction equals
  (p - 1) / (m + p - 1) for m = 1 ... 32.

## Known flaws
- Voice not auditioned. Respelled: "Mixtral 8x7B" -> "Mix-trahl eight by seven B", W -> "double-you", p/m -> P/M.
- ep21 no longer ends the series (ep22, ep23 follow): q5-q6 hand off with dashed cards for ep22 and ep23. The old
  21-card wrap-up and call to action were removed (the main session kept a copy for the ep23 builder).
- q6 says ep23 goes "from full fine-tuning to LoRA"; check this against ep23 when it lands.
- Expert-choice "some tokens get 3 experts, some only 1" depends on the seed; asserted in nums().
