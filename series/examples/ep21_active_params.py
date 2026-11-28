"""Episode 21 - total versus active parameters of Mixtral 8x7B, counted from its configuration.

Config (Jiang et al. 2024, Table 1; params.json of the release): dim 4096, 32 layers, head_dim 128, 32 query heads,
8 key/value heads, expert hidden size 14336, vocabulary 32000, 8 experts, top-2 routing. Each expert is a SwiGLU
feed-forward network with three matrices (w1, w2, w3). Embedding and output head are separate (not tied).
FLOPs per token: about 2 for each weight that does a multiply (episode 13); the input embedding is a lookup.
"""
DIM, LAYERS, HEAD_DIM, HEADS, KV_HEADS = 4096, 32, 128, 32, 8
HIDDEN, VOCAB, EXPERTS, TOP_K = 14336, 32000, 8, 2
BYTES = 2                                     # bf16
GPU_GB = 80                                   # one H100


def count():
    attn = DIM * HEADS * HEAD_DIM * 2 + DIM * KV_HEADS * HEAD_DIM * 2     # wq, wo + wk, wv
    expert = 3 * DIM * HIDDEN                                            # w1, w2, w3 (SwiGLU)
    router = DIM * EXPERTS
    norms = 2 * DIM
    embed = head = VOCAB * DIM
    final_norm = DIM
    total = LAYERS * (attn + EXPERTS * expert + router + norms) + embed + head + final_norm
    active = LAYERS * (attn + TOP_K * expert + router + norms) + embed + head + final_norm
    flops = 2 * (active - embed)                                         # the lookup does no multiply
    return {"attn": attn, "expert": expert, "router": router, "norms": norms, "embed": embed, "head": head,
            "total": total, "active": active, "flops": flops, "dense_flops": 2 * (total - embed),
            "mem_gb": total * BYTES / 1e9, "active_gb": active * BYTES / 1e9}


if __name__ == "__main__":
    c = count()
    print("one layer")
    print(f"   attention (q, k, v, o)  : {c['attn']:>15,}")
    print(f"   one expert (w1, w2, w3) : {c['expert']:>15,}")
    print(f"   router                  : {c['router']:>15,}")
    print(f"   two norms               : {c['norms']:>15,}")
    print(f"embedding + output head    : {c['embed'] + c['head']:>15,}")
    print()
    print(f"total  = 32 x (attention + 8 experts + router + norms) + embed + head + norm = {c['total']:,}"
          f"  ({c['total'] / 1e9:.1f} B)")
    print(f"active = 32 x (attention + 2 experts + router + norms) + embed + head + norm = {c['active']:,}"
          f"  ({c['active'] / 1e9:.1f} B)")
    print(f"total / active = {c['total'] / c['active']:.2f}")
    print()
    print(f"compute per token : 2 x (active - embedding) = {c['flops'] / 1e9:.1f} billion FLOPs"
          f"   (all 8 experts would need {c['dense_flops'] / 1e9:.1f})")
    print(f"memory for weights: total x {BYTES} bytes = {c['mem_gb']:.1f} GB   (one GPU has {GPU_GB} GB)")
