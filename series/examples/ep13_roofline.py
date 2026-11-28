"""The roofline for Llama 3 8B on one H100, derived by hand. This is ARITHMETIC from a model, not a GPU measurement.

Arithmetic intensity = FLOPs / bytes that move from memory.
Roofline: attainable FLOP/s = min(peak compute, memory bandwidth x intensity)   (Williams, Waterman, Patterson 2009).
The model of one engine step comes from serve_model.py, so episodes 13-17 use the same numbers.
"""
from serve_model import CONFIG, GPU_BANDWIDTH, GPU_FLOPS, GPU_NAME, HIDDEN, RIDGE, kv_bytes_per_token, step_cost, weight_bytes

P = CONFIG["params"]
KV = kv_bytes_per_token()


def attainable(intensity):
    """FLOP/s that the roofline allows at this intensity."""
    return min(GPU_FLOPS, GPU_BANDWIDTH * intensity)


def weights_only_intensity(batch):
    """A step that multiplies `batch` tokens with every weight: 2 FLOPs per weight per token, 2 bytes per weight."""
    return (2 * P * batch) / weight_bytes()


def decode(batch, ctx):
    """One decode step: `batch` requests, each with `ctx` tokens of context in the KV cache."""
    return step_cost(0, batch, batch * ctx)


def prefill(tokens):
    """One prefill step of a single prompt (causal attention: each token looks at the tokens before it)."""
    return step_cost(tokens, 0, 0, tokens * (tokens + 1) // 2)


def decode_limit(ctx):
    """Intensity of decode when the batch is very large: weights cost nothing per token, the KV cache does not shrink."""
    flops = 2 * P + 4 * CONFIG["layers"] * HIDDEN * ctx
    return flops / (KV * (ctx + 1))


def batch_for_ridge(ctx, max_batch=100_000):
    """Smallest decode batch whose intensity reaches the ridge point, or None."""
    for b in range(1, max_batch + 1):
        if decode(b, ctx)["intensity"] >= RIDGE:
            return b
    return None


if __name__ == "__main__":
    print(f"ROOFLINE MODEL: Llama 3 8B, 16-bit weights, {GPU_NAME} (arithmetic, not a measurement)")
    print(f"peak compute        : {GPU_FLOPS / 1e12:7.1f} TFLOP/s  (BF16 dense)")
    print(f"memory bandwidth    : {GPU_BANDWIDTH / 1e12:7.2f} TB/s")
    print(f"ridge point         : {RIDGE:7.0f} FLOPs per byte  (= peak / bandwidth)")
    print(f"weights             : {weight_bytes() / 1e9:7.1f} GB; KV cache: {KV:,} bytes per token")
    print()
    print("1. Weights only: a step with B tokens does 2 x params x B FLOPs and reads the weights once")
    for b in (1, 8, 64, 295):
        i = weights_only_intensity(b)
        print(f"   B = {b:>3}: intensity {i:6.1f}  -> attainable {attainable(i) / 1e12:6.1f} TFLOP/s "
              f"({attainable(i) / GPU_FLOPS:6.1%} of peak)")
    print()
    print("2. The two phases (the step model adds attention FLOPs and KV cache bytes)")
    rows = [("decode, 1 request, 1,024-token context", decode(1, 1024)),
            ("decode, 64 requests, 1,024 each", decode(64, 1024)),
            ("decode, 256 requests, 1,024 each", decode(256, 1024)),
            ("prefill, one 2,048-token prompt", prefill(2048))]
    for name, s in rows:
        print(f"   {name:<40} intensity {s['intensity']:7.1f}  {s['bound']:>7}-bound  step {s['time'] * 1e3:6.2f} ms  "
              f"attainable {attainable(s['intensity']) / GPU_FLOPS:6.1%} of peak")
    print()
    print("3. Batch needed for decode to reach the ridge, and the limit for a very large batch")
    for ctx in (0, 256, 1024, 4096):
        b = batch_for_ridge(ctx, 5000)
        print(f"   context {ctx:>5}: batch for the ridge = {str(b) if b else 'never':>5}   "
              f"intensity limit = {decode_limit(ctx):8.1f}")
    print()
    print("4. Decode tokens per second from the step model, context 1,024 (an upper limit)")
    for b in (1, 8, 64, 256):
        s = decode(b, 1024)
        print(f"   batch {b:>3}: {b / s['time']:8.0f} tokens/s  ({s['bound']}-bound)")
