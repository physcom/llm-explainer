"""Episode 20 - Loss, evals and context (part 4, Math by hand)."""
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
    lk, kl, ov, cc = _load("ep20_likelihood"), _load("ep20_kl"), _load("ep20_overlap"), _load("ep20_context_cost")
    s, odd, u, k = lk.score(lk.SENTENCE), lk.score(lk.ODD), lk.underflow(), lk.uniform()
    fw, rv = kl.best_student("forward"), kl.best_student("reverse")
    t = {x["name"]: x for x in ov.table()}
    runs = {st: cc.simulate(100, st) for st in ("plain", "cache", "compaction")}
    F = {
        "prod": s["product"], "logsum": s["logsum"], "nll": s["nll"], "ce": s["ce"], "ppl": s["ppl"],
        "ppl_odd": odd["ppl"], "uf_n": u["n"], "uf_p": u["p"], "uf_logsum": u["logsum"], "uf_exp": round(u["logsum"] / 2.302585092994046),
        "uni_k": k["k"], "uni_ce": k["ce"],
        "kl_f": kl.kl(kl.P, kl.Q), "kl_b": kl.kl(kl.Q, kl.P), "h": kl.entropy(kl.P), "ce_pq": kl.cross_entropy(kl.P, kl.Q),
        "fw_mu": fw["mu"], "fw_sd": fw["sd"], "rv_mu": rv["mu"], "rv_sd": rv["sd"],
        "bp_short": t["too short"]["bp"], "bleu_copy": t["near copy"]["bleu"], "r1_copy": t["near copy"]["rouge1"],
        "bleu_para": t["correct paraphrase"]["bleu"], "r1_para": t["correct paraphrase"]["rouge1"],
        "tok50": cc.total_plain(50), "tok100": cc.total_plain(100), "ratio": cc.total_plain(100) / cc.total_plain(50),
        "cost_plain": runs["plain"]["cost"], "cost_cache": runs["cache"]["cost"], "cost_comp": runs["compaction"]["cost"],
        "tok_comp": runs["compaction"]["tokens"], "n_sum": runs["compaction"]["summaries"],
        "thr": cc.THRESHOLD, "summary": cc.SUMMARY, "S": cc.S, "U": cc.U, "A": cc.A,
    }
    # the values that the narration says; if an example changes, these asserts show which lines to re-record
    assert f"{F['prod']:.4f}" == "0.0115" and f"{F['logsum']:.2f}" == "-4.46" and f"{F['ce']:.2f}" == "0.74"
    assert f"{F['ppl']:.1f}" == "2.1" and f"{F['ppl_odd']:.1f}" == "3.6" and F["uf_exp"] == -523
    assert f"{F['kl_f']:.2f}" == "0.16" and f"{F['kl_b']:.2f}" == "0.21"
    assert F["fw_sd"] > 6 and F["rv_sd"] < 4
    assert f"{F['bp_short']:.2f}" == "0.61" and f"{F['bleu_copy']:.2f}" == "0.54" and F["r1_copy"] == (5, 6)
    assert F["bleu_para"] == 0.0 and F["r1_para"] == (1, 6)
    assert F["tok50"] == 770_000 and F["tok100"] == 2_790_000 and f"{F['ratio']:.1f}" == "3.6"
    assert f"{F['cost_plain']:.2f}" == "11.16" and f"{F['cost_cache']:.2f}" == "0.81" and f"{F['cost_comp']:.2f}" == "0.57"
    assert F["tok_comp"] == 1_158_000 and F["n_sum"] == 3
    return F


F = _facts()
D = lambda v: f"${v:.2f}"                     # noqa: E731  US dollars

EPISODE = {
    "id": "ep20",
    "n": 20,
    "level": "Math by hand",
    "title": "Loss, evals and context",
    "blurb": "The formulas behind the numbers that you read every day: log-likelihood, cross-entropy and perplexity, "
             "KL divergence in both directions, BLEU and ROUGE, and the square-law cost of a long chat.",
}

CHAPTERS = [
    ("nll", "The likelihood of a text"),
    ("perplexity", "Perplexity"),
    ("kl", "KL divergence"),
    ("overlap", "BLEU and ROUGE"),
    ("context", "The cost of a long chat"),
]

SEGMENTS = [
    ("nll", "n1", "Episode nineteen opened the transformer block. Now we calculate, by hand, the numbers that measure a model."),
    ("nll", "n2", "A model gives a probability to each next token. The probability of a whole text is their product."),
    ("nll", "n3", f"Our toy model reads “the cat sat on the mat”. The product of its six probabilities is {F['prod']:.4f}."),
    ("nll", "n4", f"For {F['uf_n']:,} tokens at {F['uf_p']} each, the product is too small for a 64-bit number. It becomes zero."),
    ("nll", "n5", f"So we add logs: the log of a product is the sum of the logs. Here, the sum is minus {abs(F['logsum']):.2f}."),
    ("nll", "n6", f"Minus this sum is the negative log-likelihood. Divide it by the six tokens, "
                  f"and you get the cross-entropy of episode six: {F['ce']:.2f}."),

    ("perplexity", "p1", f"Perplexity is e to the power of the cross-entropy. "
                         f"A model with equal probability on {F['uni_k']} tokens has a perplexity of exactly {F['uni_k']}."),
    ("perplexity", "p2", f"So perplexity counts equal choices. Our toy model gets {F['ppl']:.1f}: about two choices for each word."),
    ("perplexity", "p3", f"With the words in the wrong order, it goes up to {F['ppl_odd']:.1f}. The model does not expect this text."),
    ("perplexity", "p4", "Compare perplexity only on the same text, with the same tokenizer. "
                         "Another tokenizer makes a different number of tokens."),

    ("kl", "k1", "Now compare two models. A teacher P and a student Q give probabilities for the same four tokens."),
    ("kl", "k2", "For each token, KL multiplies P by the log of P over Q. Then it adds the results."),
    ("kl", "k3", f"Here the sum is {F['kl_f']:.2f}. In the other order, it is {F['kl_b']:.2f}. So the order matters."),
    ("kl", "k4", "Cross-entropy is the entropy of P plus this KL. "
                 "So distillation with cross-entropy makes the forward KL small."),
    ("kl", "k5", "Now the teacher has two peaks, and the student can make only one. "
                 "Forward KL spreads the student over both peaks."),
    ("kl", "k6", "Reverse KL puts the student on one peak. The penalty of episode nine uses this direction."),

    ("overlap", "o1", "Translations and summaries have no single correct text. "
                      "BLEU and ROUGE count the words that an answer shares with a reference."),
    ("overlap", "o2", "BLEU measures precision: the part of the n-grams of the answer that are also in the reference."),
    ("overlap", "o3", "An answer that repeats “the” six times gets 6 out of 6. "
                      "So BLEU clips each count to the count in the reference: 2 out of 6."),
    ("overlap", "o4", f"A short answer gets a perfect precision. A brevity penalty brings its BLEU down to {F['bp_short']:.2f}."),
    ("overlap", "o5", "ROUGE measures recall: the part of the reference that the answer contains."),
    ("overlap", "o6", f"A correct paraphrase, “a kitten rested upon the rug”, shares one word. "
                      f"BLEU is zero, and ROUGE is {F['r1_para'][0] / F['r1_para'][1]:.2f}."),
    ("overlap", "o7", "Overlap scores reward the same words, not a correct answer. "
                      "For open answers, use the judges of episode twelve."),

    ("context", "c1", "Last, a long chat. The API keeps no memory, so each turn sends the whole history again."),
    ("context", "c2", "Thus the total input grows with the square of the number of turns."),
    ("context", "c3", f"With our assumptions, 50 turns send {F['tok50']:,} input tokens. "
                      f"100 turns send {F['tok100'] / 1e6:.2f} million: {F['ratio']:.1f} times more."),
    ("context", "c4", f"The prompt cache of episode ten does not cut the tokens, but it cuts their price. "
                      f"The cost falls from {D(F['cost_plain'])} to {D(F['cost_cache'])}."),
    ("context", "c5", f"Compaction cuts the tokens. Near {F['thr']:,} tokens, a summary of {F['summary']:,} tokens "
                      f"replaces the old messages."),
    ("context", "c6", f"The tokens fall to {F['tok_comp'] / 1e6:.2f} million, and the cost to {D(F['cost_comp'])}. "
                      f"But a summary can lose a fact, so test it with evals."),
    ("context", "c7", "Next: a model that uses only part of its weights for each token, and many GPUs that share one model."),
]

# TTS only: the subtitles keep the written form.
SPOKEN = [
    ("NLL", "N L L"),
    ("KL", "K L"),
    ("BLEU", "blue"),
    ("ROUGE", "roozh"),
    ("n-grams", "en grams"),
    ("n-gram", "en gram"),
    ("P", "pee"),
    ("Q", "cue"),
    ("log-likelihood", "log likelihood"),
    ("64-bit", "64 bit"),
    ("evals", "ee vals"),
    ("tokenizer", "token-izer"),
]

EXAMPLES = [
    {
        "title": "Likelihood, NLL, cross-entropy and perplexity",
        "file": "ep20_likelihood.py",
        "ran": True,
        "about": "A toy word bigram model (counted from eight short sentences, add-0.1 smoothing) scores two sentences: "
                 "one probability for each word, their product, the sum of their logs, the NLL, the cross-entropy for "
                 "each token, and the perplexity. Then 1,000 probabilities of 0.3 show the underflow of a product in "
                 "64-bit floats, and a uniform model over 50 tokens shows that its perplexity is exactly 50.",
    },
    {
        "title": "KL divergence in both directions",
        "file": "ep20_kl.py",
        "ran": True,
        "about": "A teacher and a student over four tokens: every term of the KL sum, both directions, and a check that "
                 "cross-entropy = entropy + KL. Then a toy teacher with two peaks and a student with one peak: a grid "
                 "search finds the best student for forward KL (it covers both peaks) and for reverse KL (one peak).",
    },
    {
        "title": "BLEU and ROUGE from scratch",
        "file": "ep20_overlap.py",
        "ran": True,
        "about": "Sentence-level BLEU (clipped 1- to 4-gram precision, geometric mean, brevity penalty, no smoothing) "
                 "and ROUGE-1 and ROUGE-2 recall, for four candidates against one reference: a near copy, a word "
                 "repeated six times, a short candidate, and a correct paraphrase.",
    },
    {
        "title": "The input cost of a long chat",
        "file": "ep20_context_cost.py",
        "ran": True,
        "about": "A stateless chat sends the whole history in each turn. The file checks the closed form of the total "
                 "against a turn-by-turn count, then prices 100 turns three ways: no cache, prompt caching, and "
                 "prompt caching with compaction into a summary. Message sizes and the threshold are assumptions; the "
                 "prices are the Anthropic list prices of episode 10 (imported from ep10_cache_route.py).",
    },
]

SOURCES = [
    {"label": "Topic map: the byhand.ai library (eval formulas, token and context workbooks)",
     "text": "Tom Yeh, AI by Hand library. Used only as a list of topics; no number or text comes from it.",
     "url": "https://www.byhand.ai/p/library"},
    {"label": "Entropy and cross-entropy",
     "text": "Shannon 1948, A Mathematical Theory of Communication. Bell System Technical Journal 27.",
     "url": "https://doi.org/10.1002/j.1538-7305.1948.tb01338.x"},
    {"label": "KL divergence",
     "text": "Kullback and Leibler 1951, On Information and Sufficiency. Annals of Mathematical Statistics 22(1).",
     "url": "https://doi.org/10.1214/aoms/1177729694"},
    {"label": "Distillation: train a student on the soft probabilities of a teacher",
     "text": "Hinton, Vinyals, Dean 2015, Distilling the Knowledge in a Neural Network.",
     "url": "https://arxiv.org/abs/1503.02531"},
    {"label": "Forward and reverse KL: mean-seeking and mode-seeking",
     "text": "Bishop 2006, Pattern Recognition and Machine Learning, section 10.1.2 (figure 10.3).",
     "url": None},
    {"label": "BLEU",
     "text": "Papineni, Roukos, Ward, Zhu 2002, BLEU: a Method for Automatic Evaluation of Machine Translation. ACL.",
     "url": "https://aclanthology.org/P02-1040/"},
    {"label": "ROUGE",
     "text": "Lin 2004, ROUGE: A Package for Automatic Evaluation of Summaries. ACL workshop.",
     "url": "https://aclanthology.org/W04-1013/"},
    {"label": "Perplexity of language models",
     "text": "Jelinek, Mercer, Bahl, Baker 1977, Perplexity: a measure of the difficulty of speech recognition tasks. "
             "JASA 62(S1).",
     "url": "https://doi.org/10.1121/1.2016299"},
    {"label": "Prompt caching prices (read 2026-11-22, as in episode 10)",
     "text": "Anthropic, Claude pricing and prompt caching documentation.",
     "url": "https://platform.claude.com/docs/en/about-claude/pricing"},
    {"label": "Numbers on screen",
     "text": "Every number comes from the four example files. The bigram model, the teacher and student "
             "distributions, the sentences and the chat sizes are toys or assumptions, chosen to show each formula.",
     "url": None},
]


# Every number that the scenes show. Nothing on screen is typed by hand.
def nums() -> dict:
    lk, kl, ov, cc = _load("ep20_likelihood"), _load("ep20_kl"), _load("ep20_overlap"), _load("ep20_context_cost")

    def sent(s):
        x = lk.score(s)
        return {"rows": [{"prev": q["prev"], "word": q["word"], "p": r(q["p"], 4), "logp": r(q["logp"], 3)} for q in x["rows"]],
                "product": r(x["product"], 6), "logsum": r(x["logsum"], 3), "nll": r(x["nll"], 3), "ce": r(x["ce"], 3),
                "ppl": r(x["ppl"], 3)}

    fw, rv = kl.best_student("forward"), kl.best_student("reverse")
    runs = {st: cc.simulate(100, st) for st in ("plain", "cache", "compaction")}
    return {
        "F": {k: (r(v, 4) if isinstance(v, float) else list(v) if isinstance(v, tuple) else v) for k, v in F.items()},
        "sent": sent(lk.SENTENCE), "odd": sent(lk.ODD), "sentence": lk.SENTENCE, "odd_text": lk.ODD,
        "vocab": len(lk.VOCAB), "corpus_words": len(lk.CORPUS),
        "kl": {"terms": [{k: (r(v, 3 if k == "log" else 4) if isinstance(v, float) else v) for k, v in t.items()}
                         for t in kl.terms(kl.P, kl.Q)],
               "x": [int(v) for v in kl.X], "teacher": r(list(kl.TEACHER2), 5),
               "fw": {"mu": fw["mu"], "sd": fw["sd"], "q": r(list(fw["q"]), 5)},
               "rv": {"mu": rv["mu"], "sd": rv["sd"], "q": r(list(rv["q"]), 5)}},
        "overlap": {"ref": ov.REFERENCE,
                    "rows": [{"name": x["name"], "text": x["text"], "p_un": list(x["p_unclipped"]),
                              "p": [list(p) for p in x["p"]], "bp": r(x["bp"], 3), "bleu": r(x["bleu"], 3),
                              "rouge1": list(x["rouge1"]), "rouge2": list(x["rouge2"])} for x in ov.table()]},
        "chat": {"per_turn": {k: v["per_turn"] for k, v in runs.items()},
                 "cost": {k: r(v["cost"], 2) for k, v in runs.items()},
                 "tokens": {k: v["tokens"] for k, v in runs.items()},
                 "summary_cost": r(runs["compaction"]["summary_cost"], 2),
                 "price": cc.PRICE[cc.MODEL], "model": cc.MODEL, "turns": 100},
    }
