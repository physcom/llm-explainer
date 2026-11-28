"""Episode 22 - a 1-D GAN, a TOY.

Real data: numbers near 4 (a normal shape, mean 4, spread 0.5).
Generator:     G(z) = e^s z + b, with noise z from a normal shape (mean 0, spread 1).
               It starts at s = 0, b = 0: fake numbers near 0, spread 1. (e^s keeps the spread positive.)
Discriminator: D(x) = sigmoid(w1 u + w2 u^2 + c) with u = x / 4, the probability that x is real.
               The u^2 term lets it see a wrong spread, not only a wrong mean.
Losses (Goodfellow et al. 2014; the generator uses the non-saturating form):
  discriminator: -mean(ln D(real)) - mean(ln(1 - D(fake)))
  generator    : -mean(ln D(fake))
They train in turns: K discriminator steps, then one generator step (Algorithm 1 of the paper), with Adam.
"""
import numpy as np

REAL_MEAN, REAL_SD = 4.0, 0.5
SCALE = 4.0
BATCH = 1024
STEPS = 8000
K = 5
LR_D, LR_G = 0.02, 0.002
EVERY = 100


def sigmoid(z):
    return 1.0 / (1.0 + np.exp(-np.clip(z, -60, 60)))


def D(x, d):
    u = x / SCALE
    return sigmoid(d["w1"] * u + d["w2"] * u * u + d["c"])


def G(z, g):
    return np.exp(g["s"]) * z + g["b"]


def d_loss(xr, xf, d):
    return float(-np.mean(np.log(D(xr, d) + 1e-12)) - np.mean(np.log(1 - D(xf, d) + 1e-12)))


def g_loss(xf, d):
    return float(-np.mean(np.log(D(xf, d) + 1e-12)))


class Adam:
    def __init__(self, b1=0.5, b2=0.999):
        self.b1, self.b2, self.m, self.v, self.t = b1, b2, {}, {}, {}

    def step(self, p, k, grad, lr):
        t = self.t[k] = self.t.get(k, 0) + 1
        self.m[k] = self.b1 * self.m.get(k, 0.0) + (1 - self.b1) * grad
        self.v[k] = self.b2 * self.v.get(k, 0.0) + (1 - self.b2) * grad * grad
        mh, vh = self.m[k] / (1 - self.b1 ** t), self.v[k] / (1 - self.b2 ** t)
        p[k] -= lr * mh / (np.sqrt(vh) + 1e-8)


def train(seed=22, keep=(200,)):
    rng = np.random.default_rng(seed)
    g = {"s": 0.0, "b": 0.0}
    d = {"w1": 0.0, "w2": 0.0, "c": 0.0}
    opt = Adam()
    hist, kept = [], {}
    for step in range(STEPS + 1):
        if step % EVERY == 0:
            z = rng.normal(0, 1, 5000)
            xf, xr = G(z, g), rng.normal(REAL_MEAN, REAL_SD, 5000)
            hist.append({"step": step, "mean": float(xf.mean()), "sd": float(xf.std()),
                         "d_real": float(D(xr, d).mean()), "d_fake": float(D(xf, d).mean()), "d_loss": d_loss(xr, xf, d)})
        if step in keep:
            kept[step] = {"g": dict(g), "d": dict(d)}
        if step == STEPS:
            break
        for _ in range(K):                                   # discriminator steps
            xr = rng.normal(REAL_MEAN, REAL_SD, BATCH)
            xf = G(rng.normal(0, 1, BATCH), g)
            er, ef = D(xr, d) - 1.0, D(xf, d)                # d loss / d logit, for real and for fake
            ur, uf = xr / SCALE, xf / SCALE
            opt.step(d, "w1", np.mean(er * ur) + np.mean(ef * uf), LR_D)
            opt.step(d, "w2", np.mean(er * ur * ur) + np.mean(ef * uf * uf), LR_D)
            opt.step(d, "c", np.mean(er) + np.mean(ef), LR_D)
        z = rng.normal(0, 1, BATCH)                          # generator step
        xf = G(z, g)
        dx = (D(xf, d) - 1.0) * (d["w1"] / SCALE + 2 * d["w2"] * xf / SCALE ** 2)   # chain rule through D
        opt.step(g, "s", float(np.mean(dx * z)) * np.exp(g["s"]), LR_G)
        opt.step(g, "b", float(np.mean(dx)), LR_G)
    return hist, kept, {"g": g, "d": d}


def one_batch(d, g, seed=4):
    """A tiny batch, every number: 3 real and 3 fake samples, D of each, and both losses."""
    rng = np.random.default_rng(seed)
    xr = np.round(rng.normal(REAL_MEAN, REAL_SD, 3), 1)
    z = np.round(rng.normal(0, 1, 3), 1)
    xf = G(z, g)
    return {"real": xr, "fake": xf, "z": z, "D_real": D(xr, d), "D_fake": D(xf, d),
            "d_loss": d_loss(xr, xf, d), "g_loss": g_loss(xf, d)}


def run():
    hist, kept, final = train()
    early = one_batch(kept[200]["d"], {"s": 0.0, "b": 0.0})   # the generator at the start, the discriminator after 200 steps
    late = one_batch(final["d"], final["g"])
    return {"hist": hist, "early": early, "late": late}


if __name__ == "__main__":
    np.set_printoptions(precision=3, suppress=True)
    out = run()
    for name, e in (("early (generator at the start, discriminator after 200 steps)", out["early"]),
                    (f"after {STEPS} steps", out["late"])):
        print(f"one small batch, {name}:")
        print("  real x :", e["real"], "  D(real):", e["D_real"])
        print("  fake x :", e["fake"], "  D(fake):", e["D_fake"])
        print(f"  discriminator loss = {e['d_loss']:.3f}    generator loss = {e['g_loss']:.3f}")
    print("\nstep   fake mean  fake spread  mean D(real)  mean D(fake)")
    for h in out["hist"]:
        if h["step"] % 1000 == 0 or h["step"] in (100, 200, 500):
            print(f"{h['step']:5d}   {h['mean']:8.2f}  {h['sd']:10.2f}  {h['d_real']:12.2f}  {h['d_fake']:12.2f}")
    last = out["hist"][-1]
    print(f"\nreal data: mean {REAL_MEAN}, spread {REAL_SD}.  final discriminator loss {last['d_loss']:.3f}"
          f"  (2 ln 2 = {2 * np.log(2):.3f} when D cannot tell)")
    assert abs(last["mean"] - REAL_MEAN) < 0.1 and abs(last["sd"] - REAL_SD) < 0.1
    assert abs(last["d_loss"] - 2 * np.log(2)) < 0.02
