"""The input cost of a long chat with a stateless API, by hand.

The API keeps no state, so turn t sends the system prompt, every earlier message, and the new user message.
Input tokens in turn t:   S + (t - 1) * (U + A) + U
Total for T turns:        T * (S + U) + (U + A) * T * (T - 1) / 2      -> grows with the square of T

Three strategies, input cost only (output tokens are the same in each, except the summaries):
  plain       every input token at the normal price.
  cache       prompt caching (episode 10): the prompt of the turn before is a cache read; the new part
              (last reply + new message) is a cache write. Assumes each turn comes within the 5-minute cache lifetime.
  compaction  cache, and when the next prompt would pass THRESHOLD tokens, one extra call reads the context and
              writes a SUMMARY-token summary (output price). The summary replaces the old messages, so only
              the system prompt stays in the cache; the rest is written again.
S, U, A, THRESHOLD and SUMMARY are ASSUMPTIONS for the example, not measurements.
Prices: PRICE from ep10_cache_route.py (Anthropic list prices, read 2026-11-22).
"""
from ep10_cache_route import PRICE

MODEL = "claude-opus-5-5"
S = 3_000          # system prompt and tool definitions
U = 150            # each user message
A = 350            # each assistant reply
THRESHOLD = 20_000
SUMMARY = 1_000


def plain_tokens(t):
    return S + (t - 1) * (U + A) + U


def total_plain(T):
    return T * (S + U) + (U + A) * T * (T - 1) // 2


def simulate(T, strategy, model=MODEL):
    p = {k: v / 1e6 for k, v in PRICE[model].items()}
    per_turn, cost, history, prev_prompt, n_summaries, summary_cost = [], 0.0, 0, None, 0, 0.0
    for t in range(1, T + 1):
        if strategy == "compaction" and S + history + U > THRESHOLD:
            ctx = S + history                                           # the summary call reads the context:
            c = prev_prompt * p["cache_read"] + (ctx - prev_prompt) * p["input"] + SUMMARY * p["output"]
            cost += c                                                   # the last prompt is cached, the last reply is not
            summary_cost += c
            n_summaries += 1
            history, prev_prompt = SUMMARY, S                           # the summary replaces the old messages; S stays cached
        prompt = S + history + U
        if strategy == "plain":
            cost += prompt * p["input"]
        elif prev_prompt is None:                                       # nothing in the cache yet: write all
            cost += prompt * p["cache_write_5m"]
        else:
            cost += prev_prompt * p["cache_read"] + (prompt - prev_prompt) * p["cache_write_5m"]
        per_turn.append(prompt)
        prev_prompt = prompt                                            # this prompt is in the cache for the next turn
        history += U + A
    return {"per_turn": per_turn, "tokens": sum(per_turn), "cost": cost, "summaries": n_summaries,
            "summary_cost": summary_cost}


if __name__ == "__main__":
    print(f"assumptions: system prompt {S}, user message {U}, reply {A} tokens; model {MODEL}")
    print(f"turn t sends S + (t-1)(U+A) + U tokens: turn 1 = {plain_tokens(1)}, turn 50 = {plain_tokens(50)}, "
          f"turn 100 = {plain_tokens(100)}")
    for T in (50, 100):
        assert simulate(T, "plain")["tokens"] == total_plain(T)
        print(f"total input tokens for {T} turns: {total_plain(T):,}")
    print(f"twice the turns: {total_plain(100) / total_plain(50):.2f} times the tokens")
    print()
    print(f"100 turns, compaction at {THRESHOLD:,} tokens into a {SUMMARY:,}-token summary:")
    print("  strategy     input tokens   input cost   summaries")
    for st in ("plain", "cache", "compaction"):
        r = simulate(100, st)
        print(f"  {st:<11} {r['tokens']:>13,}   ${r['cost']:>8.2f}   {r['summaries']}")
    c = simulate(100, "compaction")
    print(f"  the summary calls cost ${c['summary_cost']:.2f} of the compaction total")
    print(f"  largest prompt: plain {max(simulate(100, 'plain')['per_turn']):,}, compaction {max(c['per_turn']):,}")
