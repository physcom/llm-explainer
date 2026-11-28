"""Prefix reuse with a radix tree (the idea of SGLang's RadixAttention), compared with no cache and with a
block-hash cache of 16-token blocks (the idea of vLLM's automatic prefix caching). Pure Python.

The workload is MADE UP and seeded: multi-turn chats that all start with the same system prompt.
Each turn sends the whole conversation so far (system prompt + earlier turns + the new user message).
Token ids are random integers; only their equality matters here.
Both caches have the same size limit in tokens. When a cache is full, it evicts the least recently used
entries: leaves of the tree, or blocks (the tail of a chain gets old before its head, as in vLLM).
The tree matches to the exact token; the block cache matches only whole blocks.
"""
import random
from collections import OrderedDict

SYSTEM_TOKENS = 400        # shared system prompt
CHATS = 60                 # conversations
TURNS = 5                  # user turns in each conversation
USER = (15, 60)            # tokens in one user message (uniform range)
REPLY = (40, 200)          # tokens in one model reply
BLOCK = 16
CAPACITY = 40_000          # tokens that each cache may hold
SEED = 15


# ---------------------------------------------------------------- the radix tree
class Node:
    __slots__ = ("key", "kids", "parent", "last")

    def __init__(self, key=(), parent=None):
        self.key, self.kids, self.parent, self.last = key, {}, parent, 0


class RadixCache:
    """Each edge holds a run of tokens. A path from the root spells one cached prefix."""

    def __init__(self, capacity):
        self.root, self.size, self.capacity, self.clock = Node(), 0, capacity, 0

    def match(self, seq):
        """Length of the longest cached prefix of seq. Marks the path as used now."""
        self.clock += 1
        node, i = self.root, 0
        while i < len(seq) and seq[i] in node.kids:
            kid = node.kids[seq[i]]
            k = kid.key
            n = 0
            while n < len(k) and i + n < len(seq) and k[n] == seq[i + n]:
                n += 1
            kid.last = self.clock
            i += n
            if n < len(k):
                break
            node = kid
        return i

    def insert(self, seq):
        """Add seq to the tree; split an edge where a new branch starts."""
        self.clock += 1
        node, i = self.root, 0
        while i < len(seq):
            t = seq[i]
            if t not in node.kids:
                leaf = Node(tuple(seq[i:]), node)
                leaf.last = self.clock
                node.kids[t] = leaf
                self.size += len(seq) - i
                break
            kid = node.kids[t]
            k = kid.key
            n = 0
            while n < len(k) and i + n < len(seq) and k[n] == seq[i + n]:
                n += 1
            if n < len(k):                          # split the edge at n
                mid = Node(k[:n], node)
                node.kids[t] = mid
                kid.key, kid.parent = k[n:], mid
                mid.kids[k[n]] = kid
                mid.last = kid.last
                kid = mid
            kid.last = self.clock
            node, i = kid, i + n
        self.evict()

    def leaves(self):
        out, stack = [], [self.root]
        while stack:
            n = stack.pop()
            if not n.kids and n is not self.root:
                out.append(n)
            stack.extend(n.kids.values())
        return out

    def evict(self):
        while self.size > self.capacity:
            leaf = min(self.leaves(), key=lambda n: n.last)   # least recently used leaf
            over = self.size - self.capacity
            if len(leaf.key) > over:                           # cut only the tail of the leaf
                leaf.key = leaf.key[:len(leaf.key) - over]
                self.size -= over
            else:
                del leaf.parent.kids[leaf.key[0]]
                self.size -= len(leaf.key)
                p = leaf.parent
                if p is not self.root and len(p.kids) == 1:    # merge a node that has one child left
                    (only,) = p.kids.values()
                    p.key, p.kids = p.key + only.key, only.kids
                    for g in p.kids.values():
                        g.parent = p

    def count_nodes(self):
        n, stack = 0, [self.root]
        while stack:
            x = stack.pop(); n += 1; stack.extend(x.kids.values())
        return n - 1


# ---------------------------------------------------------------- the block-hash cache
class BlockCache:
    """Full blocks only. A block's key is the hash of its tokens and of the block before it."""

    def __init__(self, capacity, block=BLOCK):
        self.blocks, self.capacity, self.block = OrderedDict(), capacity // block, block

    def _keys(self, seq, n_blocks):
        keys, h = [], None
        for i in range(n_blocks):
            h = hash((h, tuple(seq[i * self.block:(i + 1) * self.block])))
            keys.append(h)
        return keys

    def match(self, seq):
        found = []
        for h in self._keys(seq, len(seq) // self.block):
            if h not in self.blocks:
                break
            found.append(h)
        for h in reversed(found):               # the tail of a chain becomes old first, the head last
            self.blocks.move_to_end(h)
        return len(found) * self.block

    def insert(self, seq):
        for h in reversed(self._keys(seq, len(seq) // self.block)):
            self.blocks[h] = True
            self.blocks.move_to_end(h)
        while len(self.blocks) > self.capacity:
            self.blocks.popitem(last=False)


# ---------------------------------------------------------------- the workload and the test
def workload(seed=SEED, chats=CHATS, turns=TURNS, shared_system=True, base=10_000_000):
    """Requests in arrival order. Turns of one chat keep their order; chats mix with each other."""
    rng = random.Random(seed)
    fresh = iter(range(base, base + 50_000_000))       # new token ids, never used before
    system = [next(fresh) for _ in range(SYSTEM_TOKENS)]
    plans = []
    for c in range(chats):
        hist = list(system) if shared_system else [next(fresh) for _ in range(SYSTEM_TOKENS)]
        msgs = []
        for _ in range(turns):
            user = [next(fresh) for _ in range(rng.randint(*USER))]
            reply = [next(fresh) for _ in range(rng.randint(*REPLY))]
            msgs.append((user, reply))
        plans.append((hist, msgs))
    order = [c for c in range(chats) for _ in range(turns)]
    rng.shuffle(order)
    pos = [0] * chats
    reqs = []
    for c in order:
        hist, msgs = plans[c]
        user, reply = msgs[pos[c]]
        pos[c] += 1
        prompt = hist + user
        reqs.append((prompt, reply))
        hist[:] = prompt + reply                # the next turn sends the whole conversation again
    return reqs


def run(cache, reqs):
    total = hit = 0
    for prompt, reply in reqs:
        h = min(cache.match(prompt), len(prompt) - 1) if cache else 0   # the last token is always computed
        total += len(prompt)
        hit += h
        if cache:
            cache.insert(prompt + reply)         # after the request, the reply is in the KV cache too
    return {"prompt_tokens": total, "hit": hit, "prefill": total - hit, "hit_rate": hit / total}


def compare(shared_system=True, capacity=CAPACITY):
    reqs = workload(shared_system=shared_system)
    out = {"none": run(None, reqs), "block": run(BlockCache(capacity), reqs)}
    rc = RadixCache(capacity)
    out["radix"] = run(rc, reqs)
    out["radix_nodes"] = rc.count_nodes()
    out["requests"] = len(reqs)
    return out


def tiny_tree():
    """A tree that fits on the screen: three short prompts with words as tokens."""
    rc = RadixCache(10_000)
    prompts = ["You are a support agent . Where is my order ?",
               "You are a support agent . Where is my refund ?",
               "You are a support agent . Can I pay by card ?"]
    for p in prompts:
        rc.insert(p.split())
    edges = []

    def walk(n, depth):
        for k in n.kids.values():
            edges.append({"depth": depth, "text": " ".join(k.key), "tokens": len(k.key)})
            walk(k, depth + 1)
    walk(rc.root, 0)
    new = "You are a support agent . Where is my parcel ?".split()
    return {"prompts": prompts, "edges": edges, "new": " ".join(new), "match": rc.match(new), "new_len": len(new)}


if __name__ == "__main__":
    t = tiny_tree()
    print("TINY TREE (words as tokens) after three prompts:")
    for e in t["edges"]:
        print("  " + "    " * e["depth"] + f"[{e['text']}]  ({e['tokens']} tokens)")
    print(f"new prompt '{t['new']}': {t['match']} of {t['new_len']} tokens match")
    print()
    print(f"MADE-UP WORKLOAD (seed {SEED}): {CHATS} chats x {TURNS} turns, {SYSTEM_TOKENS}-token system prompt, "
          f"cache limit {CAPACITY:,} tokens")
    for shared in (True, False):
        r = compare(shared_system=shared)
        name = "same system prompt" if shared else "a different system prompt in each chat"
        print(f"{name}: {r['requests']} requests, {r['none']['prompt_tokens']:,} prompt tokens")
        for k, label in (("none", "no cache"), ("block", f"block hash, {BLOCK} tokens"), ("radix", "radix tree")):
            x = r[k]
            print(f"  {label:<20}: hit {x['hit_rate'] * 100:5.1f} %, prefill {x['prefill']:>7,} tokens")
    print()
    print("cache size sweep, same system prompt (hit rate)")
    sweep = []
    for cap in (5_000, 10_000, 20_000, 40_000, 80_000):
        r = compare(capacity=cap)
        sweep.append(r)
        print(f"  limit {cap:>6,} tokens: block hash {r['block']['hit_rate'] * 100:5.1f} %, "
              f"radix tree {r['radix']['hit_rate'] * 100:5.1f} %")
    print()
    print("all prompts different (one turn each, no shared start):")
    reqs = [workload(seed=s, chats=1, turns=1, shared_system=False, base=s * 100_000)[0] for s in range(50)]
    rc = RadixCache(CAPACITY)
    x = run(rc, reqs)
    print(f"  radix tree: hit {x['hit_rate'] * 100:.1f} %, prefill {x['prefill']:,} of {x['prompt_tokens']:,} tokens "
          f"(a miss adds no prefill work, only one short lookup)")
