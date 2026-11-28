"""BLEU and ROUGE from scratch, on one reference sentence.

BLEU (Papineni et al. 2002): clipped n-gram precision for n = 1..4, geometric mean, times a brevity penalty
BP = exp(1 - r/c) when the candidate (length c) is shorter than the reference (length r).
This is sentence-level BLEU without smoothing: if any n-gram precision is zero, BLEU is zero. Real BLEU adds
the counts over a whole test set first.
ROUGE-N recall (Lin 2004): the clipped n-gram overlap divided by the number of n-grams in the reference.
"""
import math
from collections import Counter

REFERENCE = "the cat sat on the mat"
CANDIDATES = [
    ("near copy", "the cat sat on a mat"),
    ("repeats one word", "the the the the the the"),
    ("too short", "the cat sat on"),
    ("correct paraphrase", "a kitten rested upon the rug"),
]


def ngrams(words, n):
    return Counter(tuple(words[i:i + n]) for i in range(len(words) - n + 1))


def precision(cand, ref, n, clip=True):
    c, r = ngrams(cand, n), ngrams(ref, n)
    total = sum(c.values())
    match = sum(min(k, r[g]) if clip else (k if g in r else 0) for g, k in c.items())
    return match, total


def bleu(cand_s, ref_s=REFERENCE, max_n=4):
    cand, ref = cand_s.split(), ref_s.split()
    ps = [precision(cand, ref, n) for n in range(1, max_n + 1)]
    bp = 1.0 if len(cand) >= len(ref) else math.exp(1 - len(ref) / len(cand))
    if any(m == 0 for m, t in ps):
        score = 0.0
    else:
        score = bp * math.exp(sum(math.log(m / t) for m, t in ps) / max_n)
    return {"p": ps, "bp": bp, "bleu": score}


def rouge_recall(cand_s, ref_s=REFERENCE, n=1):
    cand, ref = cand_s.split(), ref_s.split()
    c, r = ngrams(cand, n), ngrams(ref, n)
    match = sum(min(k, c[g]) for g, k in r.items())
    return match, sum(r.values())


def table():
    rows = []
    for name, s in CANDIDATES:
        b = bleu(s)
        un = precision(s.split(), REFERENCE.split(), 1, clip=False)
        r1, r2 = rouge_recall(s, n=1), rouge_recall(s, n=2)
        rows.append({"name": name, "text": s, "p_unclipped": un, "p": b["p"], "bp": b["bp"], "bleu": b["bleu"],
                     "rouge1": r1, "rouge2": r2})
    return rows


if __name__ == "__main__":
    print(f"reference: {REFERENCE!r}\n")
    for x in table():
        ps = "  ".join(f"p{n + 1}={m}/{t}" for n, (m, t) in enumerate(x["p"]))
        print(f"{x['name']}: {x['text']!r}")
        print(f"  unigram precision without clipping: {x['p_unclipped'][0]}/{x['p_unclipped'][1]}")
        print(f"  clipped precisions: {ps}")
        print(f"  brevity penalty {x['bp']:.3f}   BLEU {x['bleu']:.3f}")
        print(f"  ROUGE-1 recall {x['rouge1'][0]}/{x['rouge1'][1]} = {x['rouge1'][0] / x['rouge1'][1]:.3f}   "
              f"ROUGE-2 recall {x['rouge2'][0]}/{x['rouge2'][1]} = {x['rouge2'][0] / x['rouge2'][1]:.3f}\n")
    t = {x["name"]: x for x in table()}
    assert t["repeats one word"]["p_unclipped"] == (6, 6) and t["repeats one word"]["p"][0] == (2, 6)
    assert t["too short"]["p"][0] == (4, 4) and abs(t["too short"]["bleu"] - math.exp(-0.5)) < 1e-12
    assert t["correct paraphrase"]["bleu"] == 0.0 and t["correct paraphrase"]["rouge1"] == (1, 6)
