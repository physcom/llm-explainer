# ep20 Loss, evals and context: build notes (2026-11-28)

Topic map: byhand.ai library (seminar "9 AI Eval Formulas": PPL, NLL, CE, KL, BLEU, ROUGE; workbooks "Token
Problems" and "Context Problems": stateless API, quadratic cost, compaction). Those pages are paid worksheet images:
no text or number from them is used. Formulas follow the primary sources in `episodes/ep20.py` SOURCES.

Not taught again (referred to): ep6 n3 cross-entropy, ep9 KL penalty (reverse direction: KL(policy || reference)),
ep10 c1-c3 prompt caching price, ep11 c1-c3 context budget, ep12 judges. ep18 owns softmax stability and the CE gradient.

Toys and assumptions (all on screen):
- likelihood: word bigram model, 8 sentences, add-0.1 smoothing (`ep20_likelihood.py`).
- KL: teacher/student over 4 tokens; two-peak teacher vs one-normal-shape student, grid search (`ep20_kl.py`).
- BLEU: sentence-level, n = 1..4, no smoothing (zero if any precision is zero); ROUGE-N recall (`ep20_overlap.py`).
- chat cost: S = 3,000, U = 150, A = 350 tokens, 100 turns, Opus 5.5 prices from ep10 PRICE, 5-minute cache always warm,
  only the prompt is cached (the reply is written on the next turn), compaction at 20,000 tokens into 1,000 tokens
  (summary call priced: cached prefix read + last reply at input price + summary at output price), the system prompt
  stays cached after a compaction (`ep20_context_cost.py`).
