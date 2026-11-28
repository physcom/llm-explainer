"""Likelihood, negative log-likelihood, cross-entropy and perplexity, by hand.

The model is a TOY: a word bigram model (the next word depends only on the word before it), counted from
eight short sentences, with add-0.1 smoothing so that no probability is zero. A real LLM conditions on all
earlier tokens, but it gives the same kind of number: one probability for each token of the text.
All logs are natural logs (base e), so perplexity = e ** cross-entropy.
"""
import math
from collections import Counter

CORPUS = """
the cat sat on the mat . the dog sat on the rug . the cat sat on the bed .
the dog ran to the mat . a cat sat on a mat . the cat ran to the dog .
the dog sat on the mat . the cat slept on the rug .
""".split()

ALPHA = 0.1                                   # add-alpha smoothing
VOCAB = sorted(set(CORPUS))
START = "."                                    # each sentence starts after a full stop
BIGRAMS = Counter(zip([START] + CORPUS, CORPUS))
UNIGRAMS = Counter([START] + CORPUS[:-1])


def prob(prev: str, word: str) -> float:
    """P(word | prev) with add-alpha smoothing over the vocabulary."""
    return (BIGRAMS[(prev, word)] + ALPHA) / (UNIGRAMS[prev] + ALPHA * len(VOCAB))


def score(sentence: str) -> dict:
    words = sentence.split()
    rows, prev = [], START
    for w in words:
        p = prob(prev, w)
        rows.append({"prev": prev, "word": w, "p": p, "logp": math.log(p)})
        prev = w
    product = math.prod(r["p"] for r in rows)
    logsum = sum(r["logp"] for r in rows)
    nll = -logsum
    ce = nll / len(rows)
    return {"rows": rows, "product": product, "logsum": logsum, "nll": nll, "ce": ce, "ppl": math.exp(ce)}


def underflow(n=1000, p=0.3) -> dict:
    """The product of n probabilities of p underflows a 64-bit float; the sum of logs does not."""
    prod = 1.0
    for _ in range(n):
        prod *= p
    return {"n": n, "p": p, "product": prod, "logsum": n * math.log(p)}


def uniform(k=50) -> dict:
    """A model that gives 1/k to each of k tokens: cross-entropy ln k, perplexity exactly k."""
    ce = -math.log(1 / k)
    return {"k": k, "ce": ce, "ppl": math.exp(ce)}


SENTENCE = "the cat sat on the mat"
ODD = "the mat sat on the cat"

if __name__ == "__main__":
    print(f"toy word bigram model: {len(CORPUS)} words of text, vocabulary {len(VOCAB)}, add-{ALPHA} smoothing")
    for s in (SENTENCE, ODD):
        r = score(s)
        print(f"\nsentence: {s!r}")
        print("  previous  word      P(word | previous)   ln P")
        for x in r["rows"]:
            print(f"  {x['prev']:<9} {x['word']:<9} {x['p']:>10.4f}        {x['logp']:>7.3f}")
        print(f"  product of probabilities : {r['product']:.6f}")
        print(f"  sum of ln P              : {r['logsum']:.3f}")
        print(f"  NLL = - sum              : {r['nll']:.3f}")
        print(f"  cross-entropy = NLL / {len(r['rows'])} : {r['ce']:.3f} per token")
        print(f"  perplexity = e ** CE     : {r['ppl']:.2f}")
        assert abs(math.log(r["product"]) - r["logsum"]) < 1e-9          # log of a product = sum of logs
    u = underflow()
    print(f"\n{u['n']} tokens, each with probability {u['p']}:")
    print(f"  product in 64-bit floats : {u['product']}   (underflow: the true value is about 10 ** {u['logsum'] / math.log(10):.0f})")
    print(f"  sum of ln P              : {u['logsum']:.1f}   (no problem)")
    assert u["product"] == 0.0
    k = uniform()
    print(f"\nuniform over {k['k']} tokens: cross-entropy ln {k['k']} = {k['ce']:.3f}, perplexity = {k['ppl']:.2f}")
    assert abs(k["ppl"] - k["k"]) < 1e-9
