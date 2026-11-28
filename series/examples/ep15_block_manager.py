"""A small KV block manager in the style of vLLM V1: block tables, a free list, reference counts and
automatic prefix caching by block hash. Pure Python. It stores no keys or values: it only decides WHERE they go.

The prompts are made-up words; one word = one token. The block size is 4 tokens so that the tables fit on one
screen (vLLM uses 16). The rules are the ones of the vLLM design docs:
- A request has a block table: logical block i (tokens i*B .. i*B+B-1) -> one physical block in GPU memory.
- Only a FULL block gets a hash. The hash covers the block's tokens AND the hash of the block before it,
  so two blocks match only when the whole text before them matches too.
- A new request first looks up the hashes of its full prompt blocks. A hit reuses the physical block
  (reference count + 1) and skips the prefill work for those tokens.
- The last prompt token is always computed, because its output is the first new token. So a lookup checks only
  the full blocks before the last token.
- When a request ends, each of its blocks loses one reference. A block with 0 references goes to the END of the
  free list but keeps its hash, so a later request can still hit it. A new allocation takes the block at the
  FRONT of the free list (the least recently freed one) and only then forgets its old hash.
"""
from collections import deque

BLOCK = 4
NUM_BLOCKS = 16


class BlockManager:
    def __init__(self, num_blocks=NUM_BLOCKS, block=BLOCK, prefix_cache=True):
        self.block = block
        self.prefix_cache = prefix_cache
        self.free = deque(range(num_blocks))      # free physical blocks, least recently freed first
        self.ref = [0] * num_blocks               # reference count of each physical block
        self.hash_of = {}                         # physical block -> hash (full blocks only)
        self.cached = {}                          # hash -> physical block
        self.tables = {}                          # request id -> block table (list of physical blocks)
        self.tokens = {}                          # request id -> tokens
        self.hits = {}                            # request id -> prompt tokens found in the cache

    # --------------------------------------------------------------- helpers
    def _take_free(self):
        if not self.free:
            raise MemoryError("no free block: the scheduler must preempt a request")
        b = self.free.popleft()
        if b in self.hash_of:                     # evict: the block gets new contents
            del self.cached[self.hash_of.pop(b)]
        return b

    def _hash(self, parent, chunk):
        return hash((parent, tuple(chunk)))

    def _register(self, rid, i):
        """Block i of request rid is now full: give it a hash."""
        if not self.prefix_cache:
            return
        toks = self.tokens[rid]
        parent = self.hash_of.get(self.tables[rid][i - 1]) if i else None
        h = self._hash(parent, toks[i * self.block:(i + 1) * self.block])
        b = self.tables[rid][i]
        if h not in self.cached:
            self.cached[h] = b
            self.hash_of[b] = h

    # --------------------------------------------------------------- the API that the scheduler calls
    def allocate(self, rid, prompt):
        """Blocks for a new request. Returns the number of prompt tokens that need no prefill."""
        B = self.block
        table, parent, hit = [], None, 0
        n_full = (len(prompt) - 1) // B          # the last prompt token is always computed (it gives the next token)
        i = 0
        if self.prefix_cache:
            while i < n_full:                     # follow the hash chain as long as it hits
                h = self._hash(parent, prompt[i * B:(i + 1) * B])
                b = self.cached.get(h)
                if b is None:
                    break
                if self.ref[b] == 0:
                    self.free.remove(b)           # a freed block comes back to life
                self.ref[b] += 1
                table.append(b)
                parent, hit, i = h, hit + B, i + 1
        need = -(-len(prompt) // B) - i
        if need > len(self.free):
            for b in table:                       # undo the hits
                self.ref[b] -= 1
                if self.ref[b] == 0:
                    self.free.append(b)
            raise MemoryError("not enough free blocks")
        self.tables[rid], self.tokens[rid] = table, list(prompt)
        for j in range(i, i + need):
            b = self._take_free()
            self.ref[b] = 1
            table.append(b)
            if (j + 1) * B <= len(prompt):
                self._register(rid, j)
        self.hits[rid] = hit
        return hit

    def append(self, rid, token):
        """The request wrote one new token: it needs a new block when the last block is full."""
        toks, table = self.tokens[rid], self.tables[rid]
        if len(toks) % self.block == 0:
            b = self._take_free()
            self.ref[b] = 1
            table.append(b)
        toks.append(token)
        if len(toks) % self.block == 0:
            self._register(rid, len(toks) // self.block - 1)

    def free_request(self, rid):
        for b in reversed(self.tables.pop(rid)):  # the last block first, so the start of a prompt stays longest
            self.ref[b] -= 1
            if self.ref[b] == 0:
                self.free.append(b)
        del self.tokens[rid]

    def lookup(self, rid, pos):
        """Where are the keys and values of token `pos` of request `rid`? (physical block, offset in the block)"""
        return self.tables[rid][pos // self.block], pos % self.block


SYSTEM = "You are a support agent . Answer in one line .".split()
QUESTIONS = {
    "A": "Where is my order ?".split(),
    "B": "How do I return shoes ?".split(),
    "C": "Can I pay by card ?".split(),
}
REPLY_A = "It ships today .".split()


def run(prefix_cache=True):
    """The story on screen: A, B and C share a system prompt; A writes a reply and ends; D asks A's question again."""
    bm = BlockManager(prefix_cache=prefix_cache)
    steps = []

    def snap(event):
        steps.append({"event": event,
                      "tables": {r: list(t) for r, t in bm.tables.items()},
                      "ref": list(bm.ref),
                      "free": list(bm.free),
                      "hashed": sorted(bm.hash_of)})

    prompts = {r: SYSTEM + q for r, q in QUESTIONS.items()}
    computed = 0
    for r in ("A", "B", "C"):
        hit = bm.allocate(r, prompts[r])
        computed += len(prompts[r]) - hit
        snap(f"allocate {r}: {len(prompts[r])} prompt tokens, {hit} found in the cache")
    for w in REPLY_A:
        bm.append("A", w)
    snap(f"A writes {len(REPLY_A)} tokens")
    where = bm.lookup("A", 13)
    bm.free_request("A")
    snap("A ends: its blocks lose one reference")
    hit = bm.allocate("D", SYSTEM + QUESTIONS["A"])
    computed += len(prompts["A"]) - hit
    snap(f"allocate D (the question of A again): {hit} tokens found in the cache")
    total = sum(len(p) for p in prompts.values()) + len(prompts["A"])
    return {"steps": steps, "computed": computed, "total": total, "lookup13": where, "hits": dict(bm.hits),
            "system_len": len(SYSTEM), "prompts": {r: len(p) for r, p in prompts.items()}}


if __name__ == "__main__":
    print(f"BLOCK MANAGER (a small model of vLLM's): {NUM_BLOCKS} physical blocks of {BLOCK} tokens")
    print(f"system prompt: {len(SYSTEM)} tokens = {len(SYSTEM) // BLOCK} full blocks + {len(SYSTEM) % BLOCK} tokens")
    res = run()
    for s in res["steps"]:
        print()
        print(s["event"])
        for r, t in s["tables"].items():
            print(f"  block table {r}: logical 0..{len(t) - 1} -> physical {t}")
        used = {b: c for b, c in enumerate(s["ref"]) if c}
        print(f"  reference counts: {used}")
        print(f"  free list (front first): {s['free'][:8]}{' ...' if len(s['free']) > 8 else ''}")
    b, off = res["lookup13"]
    print()
    print(f"lookup: token 13 of A is in logical block {13 // BLOCK} -> physical block {b}, slot {off}")
    no = run(prefix_cache=False)
    print(f"prompt tokens that need prefill: {res['computed']} of {res['total']} with prefix caching, "
          f"{no['computed']} of {no['total']} without")
