/* Episode 16 - Tuning knobs. Contract: OUTLINE.md. N = episodes/ep16.py nums(). */
SCENES_BY_EP.ep16 = (() => {
  const k = v => Math.round(v).toLocaleString("en-US");
  const hide = els => gsap.set(els, { autoAlpha: 0 });
  const ae = a => [a.line, a.tip];
  function title(sc, text, key) { write(H(sc, text, { y: 78, size: 56, font: "serif", weight: 600 }), at(key, 0.1), 1.0); }
  /* a text line. anchor: "left" | "right" | centre (default) */
  function L(sc, text, x, y, size, color, o = {}) { return H(sc, text, Object.assign({ x, y, size: size || 24, color: color || C.fg }, o)); }
  function rect(sc, x, y, w, h, color, o = {}) {
    const r = S(sc.svg, "rect", { x, y, width: w, height: h, rx: o.rx ?? 12 },
      { fill: o.fill === undefined ? hexA(color, 0.08) : o.fill, stroke: color, strokeWidth: o.sw || 2.5, strokeDasharray: o.dash || "" });
    hide(r);
    return r;
  }
  function cell(sc, x, y, w, h, fill, o = {}) {
    const r = S(sc.svg, "rect", { x, y, width: Math.max(0, w), height: h, rx: o.rx ?? 4 },
      { fill, stroke: o.stroke || "none", strokeWidth: o.sw || 0, strokeDasharray: o.dash || "" });
    hide(r);
    return r;
  }
  function line(sc, x1, y1, x2, y2, color, w = 2, dash = "") {
    const l = S(sc.svg, "line", { x1, y1, x2, y2 }, { stroke: color, strokeWidth: w, strokeDasharray: dash });
    hide(l);
    return l;
  }
  function dot(sc, cx, cy, r, color) { const c = S(sc.svg, "circle", { cx, cy, r }, { fill: color }); hide(c); return c; }
  function poly(sc, ax, xs, ys, color, w = 4, dash = "") {
    const p = S(sc.svg, "path", { d: pathD(xs.map((x, i) => [ax.X(x), ax.Y(ys[i])])), "clip-path": ax.clip },
      { fill: "none", stroke: color, strokeWidth: w, strokeLinecap: "round", strokeLinejoin: "round", strokeDasharray: dash });
    hide(p);
    return p;
  }
  const FMT_COL = { FP16: C.blue, FP8: C.teal, INT4: C.yellow, INT8: C.purple };

  /* ---------------------------------------------------------------- 1 quantization formats */
  function quant(sc, N) {
    title(sc, "Tuning knobs", "q1");
    // q1: three knobs, and the roofline they move on
    const knobs = [["quantization", C.yellow], ["speculative decoding", C.blue], ["KV eviction", C.teal]]
      .map(([t, c]) => chip(sc, t, c, { y: 190, size: 30 }));
    rowLayout(knobs, 800, 40);
    const ax = axes(sc, { x: 520, y: 300, w: 560, h: 380, xr: [0, 10], yr: [0, 10], labelSize: 20,
      xlabel: "arithmetic intensity (FLOPs per byte)", ylabel: "FLOPs per second" });
    const roof = S(sc.svg, "path", { d: `M${ax.X(0)},${ax.Y(0)} L${ax.X(5)},${ax.Y(8)} L${ax.X(10)},${ax.Y(8)}` },
      { fill: "none", stroke: C.fg, strokeWidth: 4, strokeLinejoin: "round" });
    hide(roof);
    const p0 = dot(sc, ax.X(1), ax.Y(1.6), 13, C.orange);
    const p0L = L(sc, "decode step", ax.X(1) + 22, ax.Y(1.6) + 28, 20, C.orange, { anchor: "left" });
    const ghost = dot(sc, ax.X(2.6), ax.Y(4.16), 13, hexA(C.yellow, 0.9));
    const mv = arrow(sc, ax.X(1) + 18, ax.Y(1.6) - 12, ax.X(2.6) - 16, ax.Y(4.16) + 12, C.yellow, 4, 14);
    const mvL = L(sc, "a knob moves the point", ax.X(2.6) + 30, ax.Y(4.16) - 6, 22, C.yellow, { anchor: "left" });
    const fromEp = L(sc, "the roofline from episode 13", 800, 820, 22, C.dim);
    fadeIn(knobs, at("q1", 0.9), 0.4, { stagger: 0.25 });
    ax.show(frac("q1", 0.45), 0.6);
    draw(roof, frac("q1", 0.5), 0.8);
    fadeIn([p0, p0L, fromEp], frac("q1", 0.6), 0.4, { dy: 0 });
    drawArrow(mv, frac("q1", 0.78), 0.5);
    fadeIn([ghost, mvL], frac("q1", 0.84), 0.4, { dy: 0 });
    fadeOut([...ax.all, roof, p0, p0L, ghost, ...ae(mv), mvL, fromEp], at("q3", 0), 0.4);
    tl.to(knobs, { autoAlpha: 0.35, duration: 0.4 }, at("q3", 0));
    tl.to(knobs[0], { autoAlpha: 1, duration: 0.4 }, at("q3", 0.1));

    // q3: three formats
    const desc = {
      FP16: ["16-bit weights", "16-bit math", "the baseline"],
      FP8: ["8-bit weights", "8-bit activations", "W8A8"],
      INT4: ["4-bit weights", "16-bit math", "AWQ, GPTQ"],
    };
    const cards = N.formats.map((f, i) => {
      const cx = 400 + i * 400, col = FMT_COL[f.name];
      const b = box(sc, cx, 330, 330, 150, col, f.name, { size: 36 });
      b.t.style.top = "290px";
      const d = desc[f.name].map((t, j) => L(sc, t, cx, 330 + j * 30, 20, j === 2 ? C.dim : C.fg));
      return [...b.els, ...d];
    });
    cards.forEach((els, i) => fadeIn(els, i === 0 ? at("q3", 0.3) : frac("q3", i === 1 ? 0.3 : 0.65), 0.45, { dy: 0 }));

    // q4-q6: the table on the roofline model
    const Y0 = 500, RH = 80;
    const colX = { name: 130, gb: 290, tps: 560, kv: 960, pre: 1320 };
    const heads = [L(sc, "weights", colX.gb, Y0 - 34, 20, C.dim, { anchor: "left" }),
      L(sc, "decode, batch 1", colX.tps, Y0 - 34, 20, C.dim, { anchor: "left" }),
      L(sc, "KV cache room", colX.kv, Y0 - 34, 20, C.dim, { anchor: "left" }),
      L(sc, "prefill, 2,048 tokens", colX.pre, Y0 - 34, 20, C.dim, { anchor: "left" })];
    const maxT = Math.max(...N.formats.map(f => f.tps1)), maxKV = Math.max(...N.formats.map(f => f.kv));
    const rows = N.formats.map((f, i) => {
      const y = Y0 + i * RH, col = FMT_COL[f.name];
      const nm = L(sc, f.name, colX.name, y + 22, 28, col, { weight: 700, anchor: "left" });
      const gb = L(sc, `${f.gb.toFixed(0)} GB`, colX.gb, y + 22, 26, C.fg, { anchor: "left", font: "mono" });
      const tb = cell(sc, colX.tps, y + 4, 200 * f.tps1 / maxT, 36, hexA(col, 0.85), { rx: 6 });
      const tt = L(sc, `${k(f.tps1)} tok/s`, colX.tps + 200 * f.tps1 / maxT + 14, y + 22, 24, C.fg, { anchor: "left", font: "mono" });
      const kb = cell(sc, colX.kv, y + 4, 150 * f.kv / maxKV, 36, hexA(col, 0.55), { rx: 6 });
      const kt = L(sc, `${Math.round(f.kv / 1000)}K`, colX.kv + 150 * f.kv / maxKV + 14, y + 22, 24, C.fg, { anchor: "left", font: "mono" });
      const pt = L(sc, `${f.pre_ms.toFixed(1)} ms`, colX.pre, y + 22, 26, f.name === "FP8" ? C.teal : C.fg, { anchor: "left", font: "mono", weight: f.name === "FP8" ? 700 : 400 });
      return { base: [nm, gb], tps: [tb, tt], kv: [kb, kt], pre: [pt] };
    });
    const memB = chip(sc, "decode: memory-bound", C.orange, { x: colX.tps + 150, y: Y0 + 3 * RH + 30, size: 20 });
    const cmpB = chip(sc, "prefill: compute-bound", C.purple, { x: colX.pre + 110, y: Y0 + 3 * RH + 30, size: 20 });
    const note = L(sc, "a simulation: roofline model of Llama 3 8B on one H100 · the KV cache stays 16-bit", 800, 862, 18, C.dim);
    fadeIn([heads[0], ...rows.flatMap(r => r.base), note], at("q4", 0.2), 0.4, { dy: 0 });
    fadeIn([heads[1], memB], at("q4", 0.6), 0.4, { dy: 0 });
    rows.forEach((r, i) => fadeIn(r.tps, frac("q4", 0.55) + i * 0.4, 0.4, { dx: -10, dy: 0 }));
    fadeIn(heads[2], at("q5", 0.2), 0.4, { dy: 0 });
    rows.forEach((r, i) => fadeIn(r.kv, frac("q5", 0.35) + i * 0.35, 0.4, { dx: -10, dy: 0 }));
    fadeIn([heads[3], cmpB], at("q6", 0.1), 0.4, { dy: 0 });
    rows.forEach((r, i) => fadeIn(r.pre, at("q6", 0.6) + i * 0.3, 0.4, { dy: 0 }));
    pulse(rows[1].pre[0], frac("q6", 0.6), 1.2, 0.6);
  }

  /* ---------------------------------------------------------------- 2 the quality table */
  function quality(sc, N) {
    title(sc, "The quality table", "u1");
    const Q = N.q;
    // u1: speed alone is not a result
    const sp = chip(sc, "speedup only", C.dim, { x: 560, y: 260, size: 34 });
    const qt = chip(sc, "speedup + quality table", C.green, { x: 1040, y: 260, size: 34 });
    fadeIn(sp, at("u1", 0.5), 0.4);
    const cr = cross(sc, 560, 260, 120, 26, frac("u1", 0.35));
    fadeIn(qt, frac("u1", 0.6), 0.4);
    fadeOut([sp, qt, ...cr], at("u2", 0), 0.4);

    // u2: the toy layer
    const BX = 150, BY = 330, BW = 520, BH = 200, n = Q.d_in;
    const bars = [], heights = [];
    const sal = [37, 101, 170, 222];                       // drawing positions only; the toy picks its own channels
    for (let i = 0; i < n; i++) {
      const big = sal.includes(i);
      const h = big ? BH * 0.95 : BH * (0.08 + 0.07 * Math.abs(Math.sin(i * 12.9898) * 1.7 % 1));
      heights.push(h);
      bars.push(cell(sc, BX + i * BW / n, BY + BH - h, BW / n - 0.6, h, big ? C.orange : hexA(C.blue, 0.7), { rx: 0 }));
    }
    const bl = L(sc, `${Q.d_in} input channels (activation size)`, BX + BW / 2, BY + BH + 30, 20, C.dim);
    const sl = L(sc, `${Q.salient} channels are ${Q.sal_x.toFixed(0)}× larger`, BX + BW / 2, BY - 24, 22, C.orange);
    const lay = box(sc, 900, BY + BH / 2, 230, 120, C.purple, "one layer", { sub: `${Q.d_in} × ${Q.d_out} weights`, size: 28 });
    const outB = box(sc, 1280, BY + BH / 2, 250, 120, C.green, `${Q.d_out} scores`, { sub: "next-token softmax", size: 28 });
    const a1 = arrow(sc, BX + BW + 20, BY + BH / 2, 780, BY + BH / 2, C.dim, 4, 14);
    const a2 = arrow(sc, 1020, BY + BH / 2, 1150, BY + BH / 2, C.dim, 4, 14);
    const tst = L(sc, `quality proxy: perplexity on ${k(Q.n_test)} test tokens, drawn from the FP16 layer · lower is better`, 800, 620, 22, C.dim);
    const toyN = L(sc, "a toy: one random layer, not a real LLM", 800, 660, 20, C.dim);
    fadeIn(bars, at("u2", 0.3), 0.6, { dy: 0 });
    fadeIn(bl, at("u2", 0.6), 0.4);
    fadeIn(sl, frac("u2", 0.22), 0.4);
    drawArrow(a1, frac("u2", 0.35), 0.4); fadeIn(lay.els, frac("u2", 0.38), 0.4, { dy: 0 });
    drawArrow(a2, frac("u2", 0.5), 0.4); fadeIn(outB.els, frac("u2", 0.53), 0.4, { dy: 0 });
    fadeIn([tst, toyN], frac("u2", 0.7), 0.4);
    fadeOut([...bars, bl, sl, ...lay.els, ...outB.els, ...ae(a1), ...ae(a2), tst, toyN], at("u4", 0), 0.4);

    // u4-u6: the table and the cost bars
    const TY = 250, RH = 84, CX0 = 940, CW = 170;     // CW px per 1 percent
    const hd = [L(sc, "format", 110, TY - 40, 20, C.dim, { anchor: "left" }), L(sc, "perplexity", 760, TY - 40, 20, C.dim, { anchor: "right" }),
      L(sc, "quality cost (perplexity rise)", CX0, TY - 40, 20, C.dim, { anchor: "left" })];
    const cx = v => CX0 + Math.max(0, v) * CW;
    const g1 = line(sc, cx(1), TY - 14, cx(1), TY + 5 * RH - 20, C.dim, 2, "6 6");
    const g2 = line(sc, cx(2), TY - 14, cx(2), TY + 5 * RH - 20, C.red, 2.5, "6 6");
    const g1L = L(sc, "1 %", cx(1), TY + 5 * RH, 18, C.dim), g2L = L(sc, "2 %", cx(2), TY + 5 * RH, 18, C.red);
    const base = line(sc, CX0, TY - 14, CX0, TY + 5 * RH - 20, C.grid, 2.5);
    const rows = N.quality.map((q, i) => {
      const y = TY + i * RH, bad = q.cost > 2, awq = q.how.includes("aware");
      const col = awq ? C.green : bad ? C.red : (FMT_COL[q.fmt] || C.fg);
      const f = L(sc, q.fmt, 110, y + 18, 28, FMT_COL[q.fmt] || C.fg, { anchor: "left", weight: 700 });
      const h = L(sc, q.how, 230, y + 18, 22, awq ? C.green : C.fg, { anchor: "left" });
      const p = L(sc, q.ppl.toFixed(2), 760, y + 18, 26, C.fg, { anchor: "right", font: "mono" });
      const b = cell(sc, CX0, y, Math.max(3, q.cost * CW), 36, hexA(col, 0.85), { rx: 6 });
      const v = L(sc, `${q.cost >= 0 ? "+" : ""}${q.cost.toFixed(2)} %`, cx(q.cost) + 14, y + 18, 24, col, { anchor: "left", font: "mono", weight: 600 });
      return [f, h, p, b, v];
    });
    const share = L(sc, `the ${Q.salient} large channels cause ${Q.share.toFixed(0)} % of the INT4 error`, 800, TY + 5 * RH + 50, 24, C.orange);
    const awqF = L(sc, `AWQ idea: W·s and x / s give the same product · s = mean|x|^${Q.alpha.toFixed(2)}, picked on calibration inputs`, 800, TY + 5 * RH + 50, 22, C.green);
    const rule = L(sc, "rule: INT4 costs more than 1-2 % → keep FP16 or FP8 · INT4 is a lever for memory pressure", 800, 820, 26, C.fg, { weight: 500 });
    const toyT = L(sc, `toy layer · groups of ${Q.group} weights share one scale`, 800, 866, 18, C.dim);
    fadeIn([...hd, base, g1, g2, g1L, g2L, toyT], at("u4", 0.2), 0.4, { dy: 0 });
    rows.slice(0, 4).forEach((els, i) => fadeIn(els, at("u4", 0.4) + i * 0.45, 0.35, { dx: -10, dy: 0 }));
    pulse(rows[3][4], frac("u4", 0.45), 1.2, 0.5);
    fadeIn(share, frac("u4", 0.6), 0.4);
    fadeOut(share, at("u5", 0), 0.3);
    fadeIn(rows[4], at("u5", 0.5), 0.4, { dx: -10, dy: 0 });
    fadeIn(awqF, frac("u5", 0.3), 0.4);
    pulse(rows[4][4], frac("u5", 0.75), 1.2, 0.5);
    fadeIn(rule, at("u6", 0.3), 0.5);
    pulse(g2, frac("u6", 0.3), 1.0, 0.4);
  }

  /* ---------------------------------------------------------------- 3 speculative decoding under load */
  function spec(sc, N) {
    title(sc, "Speculative decoding under load", "s1");
    const P = N.spec;
    // s1-s2: draft, check, tokens kept
    const drafts = Array.from({ length: P.K }, (_, i) => chip(sc, `d${i + 1}`, C.blue, { x: 300 + i * 100, y: 250, size: 30, font: "mono" }));
    const dl = L(sc, "draft model writes", 400 + (P.K - 4) * 50, 195, 22, C.blue);
    const big = box(sc, 1100, 250, 380, 110, C.purple, "large model", { sub: `checks all ${P.K} in one step`, size: 30 });
    const a = arrow(sc, 720, 250, 900, 250, C.dim, 4, 14);
    const ep10 = L(sc, "episode 10: the accept/reject rule keeps the output distribution", 800, 340, 20, C.dim);
    fadeIn(dl, at("s1", 0.5), 0.4);
    drafts.forEach((d, i) => fadeIn(d, at("s1", 0.8 + i * 0.3), 0.3, { dx: -10, dy: 0 }));
    drawArrow(a, frac("s1", 0.45), 0.4);
    fadeIn(big.els, frac("s1", 0.5), 0.4, { dy: 0 });
    fadeIn(ep10, frac("s1", 0.7), 0.4);
    const ch = drafts.map((d, i) => L(sc, `${P.alpha}`, 300 + i * 100, 305, 20, C.green, { font: "mono" }));
    const formula = L(sc, `tokens kept per check = (1 − ${P.alpha}^${P.K + 1}) / (1 − ${P.alpha}) = ${P.E.toFixed(2)}`, 800, 420, 34, C.yellow, { font: "mono", weight: 500 });
    const asm = L(sc, `assumption: each draft token passes with chance ${P.alpha}`, 800, 470, 22, C.dim);
    fadeOut(ep10, at("s2", 0), 0.3);
    fadeIn(ch, at("s2", 0.5), 0.4, { stagger: 0.15 });
    fadeIn(asm, at("s2", 0.8), 0.4);
    fadeIn(formula, frac("s2", 0.55), 0.5);
    fadeOut([...drafts, dl, ...big.els, ...ae(a), ...ch, asm], at("s3", 0), 0.4);
    tl.to(formula, { y: -260, scale: 0.7, duration: 0.6 }, at("s3", 0));

    // s3-s4: time per output token vs batch
    const cv = P.curve, B = cv.map(c => c.b);
    const ax = axes(sc, { x: 230, y: 250, w: 1100, h: 480, xr: [0, 400], yr: [0, 22], grid: true,
      xticks: [0, 100, 200, 300, 400], yticks: [0, 5, 10, 15, 20], yfmt: v => `${v}`,
      xlabel: "requests in the batch", ylabel: "ms per output token (lower is better)" });
    const pl = poly(sc, ax, B, cv.map(c => c.plain), C.fg, 4);
    const sp = poly(sc, ax, B, cv.map(c => c.spec), C.blue, 5);
    const lp = L(sc, "plain decode", ax.X(384) + 16, ax.Y(cv[cv.length - 1].plain), 22, C.fg, { anchor: "left" });
    const ls = L(sc, "speculative", ax.X(384) + 16, ax.Y(cv[cv.length - 1].spec), 22, C.blue, { anchor: "left" });
    // the first segment only (small batch), then the rest
    const first = cv.filter(c => c.b <= 80);
    const pl1 = poly(sc, ax, first.map(c => c.b), first.map(c => c.plain), C.fg, 4);
    const sp1 = poly(sc, ax, first.map(c => c.b), first.map(c => c.spec), C.blue, 5);
    const d1 = dot(sc, ax.X(1), ax.Y(cv[0].plain), 9, C.fg), d2 = dot(sc, ax.X(1), ax.Y(cv[0].spec), 9, C.blue);
    const v1 = L(sc, `batch 1: ${cv[0].plain.toFixed(2)} → ${cv[0].spec.toFixed(2)} ms = ${P.sp1.toFixed(2)}× faster (draft time included)`, ax.X(20), ax.Y(cv[0].spec) + 50, 24, C.blue, { anchor: "left" });
    ax.show(at("s3", 0.3), 0.6);
    draw(pl1, at("s3", 1.0), 0.8); draw(sp1, at("s3", 1.0), 0.8);
    fadeIn([d1, d2], frac("s3", 0.55), 0.3, { dy: 0 });
    fadeIn(v1, frac("s3", 0.6), 0.4);
    const cb = cv.find(c => c.bound === "compute");
    const zone = cell(sc, ax.X(cb.b), ax.y, ax.X(400) - ax.X(cb.b), ax.h, hexA(C.purple, 0.08), { rx: 0 });
    const zl = L(sc, "check step is compute-bound", (ax.X(cb.b) + ax.X(400)) / 2, ax.y + 30, 22, C.purple);
    fadeOut([pl1, sp1], at("s4", 0.6), 0.1);
    draw(pl, at("s4", 0.5), 1.6); draw(sp, at("s4", 0.5), 1.6);
    fadeIn([lp, ls], frac("s4", 0.5), 0.4, { dy: 0 });
    fadeIn([zone, zl], frac("s4", 0.6), 0.5, { dy: 0 });
    const simN = L(sc, `a simulation: roofline model, Llama 3 8B + a 1B draft model, ${P.K} draft tokens, context 640`, 800, 860, 18, C.dim);
    fadeIn(simN, at("s3", 1.0), 0.4);
  }

  /* ---------------------------------------------------------------- 4 the crossover */
  function crossover(sc, N) {
    title(sc, "The crossover", "c1");
    const P = N.spec, cv = P.curve, B = cv.map(c => c.b);
    const ax = axes(sc, { x: 230, y: 200, w: 1100, h: 380, xr: [0, 400], yr: [0.6, 1.8], grid: true,
      xticks: [0, 100, 200, 300, 400], yticks: [0.6, 0.8, 1.0, 1.2, 1.4, 1.6, 1.8], yfmt: v => `${v.toFixed(1)}×`,
      xlabel: "requests in the batch", ylabel: "speedup of speculative decoding" });
    const one = S(sc.svg, "line", { x1: ax.X(0), y1: ax.Y(1), x2: ax.X(400), y2: ax.Y(1) }, { stroke: C.red, strokeWidth: 2.5, strokeDasharray: "8 6" });
    hide(one);
    const oneL = L(sc, "1× = no gain", ax.X(0) + 10, ax.Y(1) + 22, 20, C.red, { anchor: "left" });
    const cur = poly(sc, ax, B, cv.map(c => c.x), C.blue, 5);
    const cvL = L(sc, `chance ${P.alpha}`, ax.X(30), ax.Y(cv[1].x) - 28, 22, C.blue, { anchor: "left", weight: 600 });
    const xd = dot(sc, ax.X(P.cross), ax.Y(1), 11, C.yellow);
    const xv = line(sc, ax.X(P.cross), ax.Y(1), ax.X(P.cross), ax.y + ax.h, C.yellow, 2.5, "4 6");
    const xl = L(sc, `crossover: batch ${P.cross}`, ax.X(P.cross) + 12, ax.Y(0.64), 24, C.yellow, { anchor: "left", weight: 600 });
    const last = cv[cv.length - 1];
    const sd = dot(sc, ax.X(last.b), ax.Y(last.x), 9, C.red);
    const sl = L(sc, `${P.big_slow.toFixed(1)}× slower`, ax.X(last.b) + 18, ax.Y(last.x), 22, C.red, { anchor: "left" });
    ax.show(at("c1", 0.2), 0.6);
    fadeIn([one, oneL], at("c1", 0.6), 0.4, { dy: 0 });
    draw(cur, at("c1", 0.9), 1.4);
    fadeIn(cvL, at("c1", 1.2), 0.4, { dy: 0 });
    fadeIn([xd, xv, xl], frac("c1", 0.45), 0.4, { dy: 0 });
    fadeIn([sd, sl], frac("c1", 0.75), 0.4, { dy: 0 });

    // c2: map the batch to a request rate
    const rateY = ax.y + ax.h + 150;
    const rl = L(sc, "requests per second that give this batch (server simulation):", ax.x - 10, rateY - 34, 18, C.dim, { anchor: "left" });
    const rts = P.rates.filter(r => r.batch <= 400 && r.rate <= 70).map(r => L(sc, `${r.rate}`, ax.X(r.batch), rateY, 18, C.dim, { font: "mono" }));
    const rx = L(sc, `≈ ${P.cross_rate.toFixed(0)} requests/s`, ax.X(P.cross), rateY + 34, 26, C.yellow, { weight: 700 });
    fadeIn([rl, ...rts], at("c2", 0.3), 0.4, { dy: 0, stagger: 0.05 });
    fadeIn(rx, frac("c2", 0.4), 0.4);
    pulse(rx, frac("c2", 0.75), 1.15, 0.5);

    // c3: other acceptance rates
    const c7 = poly(sc, ax, B, P.x7, C.green, 3.5, "10 6");
    const c5 = poly(sc, ax, B, P.x5, C.orange, 3.5, "10 6");
    const l7 = L(sc, `chance 0.7 · crossover at batch ${P.cross7}`, ax.X(240), ax.Y(1.72), 22, C.green, { anchor: "left" });
    const l5 = L(sc, `chance 0.5 · crossover at batch ${P.cross5}`, ax.X(240), ax.Y(1.6), 22, C.orange, { anchor: "left" });
    draw(c7, at("c3", 0.5), 1.0); fadeIn(l7, frac("c3", 0.35), 0.4, { dy: 0 });
    draw(c5, frac("c3", 0.55), 1.0); fadeIn(l5, frac("c3", 0.7), 0.4, { dy: 0 });

    // c4-c5: the source reports the same shape; publish the crossover
    const src = L(sc, "the vLLM blog (2024) reports up to 2.8× at low request rate, and a slowdown at high request rate", 800, 850, 22, C.fg);
    fadeIn(src, at("c4", 0.3), 0.5);
    const pub = chip(sc, "publish the crossover", C.yellow, { x: 800, y: 840, size: 36 });
    fadeOut([src, rl, ...rts], at("c5", 0), 0.3);
    fadeIn(pub, at("c5", 0.3), 0.5);
    pulse(pub, frac("c5", 0.6), 1.1, 0.5);
  }

  /* ---------------------------------------------------------------- 5 KV eviction and attention sinks */
  function evict(sc, N) {
    title(sc, "KV eviction and attention sinks", "e1");
    const M = N.mem, T = N.toy;
    // e1-e2: memory of one request
    const X0 = 330, MW = 1050, maxGB = 140;
    const gx = v => X0 + v / maxGB * MW;
    const hd = L(sc, `KV cache of one request · ${M.kb.toFixed(0)} kB per token (Llama 3 8B, 16-bit)`, 800, 170, 24, C.dim);
    const rows = M.rows.map((r, i) => {
      const y = 220 + i * 70, col = r.fits ? C.teal : C.red;
      return [L(sc, `${k(r.tokens)} tokens`, X0 - 20, y + 20, 22, C.fg, { anchor: "right", font: "mono" }),
        cell(sc, X0, y, Math.max(3, r.full / maxGB * MW), 40, hexA(col, 0.8), { rx: 6 }),
        L(sc, `${r.full.toFixed(1)} GB`, gx(r.full) + 14, y + 20, 22, col, { anchor: "left", font: "mono" })];
    });
    const capX = gx(M.cap_gb);
    const cap = line(sc, capX, 205, capX, 220 + M.rows.length * 70, C.yellow, 3, "8 6");
    const capL = L(sc, `room on the H100: ${M.cap_gb.toFixed(0)} GB = ${Math.round(M.cap / 1000)}K tokens`, capX + 12, 200, 20, C.yellow, { anchor: "left" });
    fadeIn(hd, at("e1", 0.6), 0.4);
    rows.slice(0, 2).forEach((els, i) => fadeIn(els, frac("e1", 0.4) + i * 0.4, 0.4, { dx: -10, dy: 0 }));
    rows.slice(2).forEach((els, i) => fadeIn(els, at("e2", 0.2) + i * 0.6, 0.4, { dx: -10, dy: 0 }));
    pulse(rows[2][2], frac("e2", 0.3), 1.2, 0.5);
    fadeIn([cap, capL], frac("e2", 0.55), 0.4, { dy: 0 });
    fadeOut([hd, ...rows.flat(), cap, capL], at("e3", 0), 0.4);

    // e3: a token strip, window cache vs sink, and the attention of the last query
    const SX = 160, SW = 1280, nT = 40, cw = SW / nT;
    const strip = [];
    for (let i = 0; i < nT; i++) strip.push(cell(sc, SX + i * cw + 2, 200, cw - 4, 40, i === 0 ? C.orange : hexA(C.blue, 0.5), { rx: 4 }));
    const sL = L(sc, "token 0", SX + cw / 2, 270, 18, C.orange);
    const wl = 10;
    const win = rect(sc, SX + (nT - wl) * cw - 3, 192, wl * cw + 6, 56, C.teal, { fill: "none", sw: 3 });
    const winL = L(sc, "window cache: recent tokens only", SX + (nT - wl / 2) * cw, 270, 18, C.teal);
    const drop = strip.slice(0, nT - wl);
    fadeIn(strip, at("e3", 0.3), 0.4, { stagger: 0.01, dy: 0 });
    fadeIn([win, winL], at("e3", 1.0), 0.4, { dy: 0 });
    tl.to(drop, { autoAlpha: 0.15, duration: 0.5 }, frac("e3", 0.3));
    fadeIn(sL, frac("e3", 0.3), 0.3, { dy: 0 });
    // attention of the last query (toy)
    const ax = axes(sc, { x: 220, y: 380, w: 1160, h: 280, xr: [0, 64], yr: [0, 1], xticks: [], yticks: [0, 0.5, 1], yfmt: v => `${v * 100}%`,
      xlabel: `token position (the last query looks back over ${k(T.length)} tokens; 63 groups after token 0)`, ylabel: "attention (toy head)" });
    const bw = ax.w / 64;
    const sinkBar = cell(sc, ax.X(0) + 2, ax.Y(T.last_w0), bw - 4, ax.Y(0) - ax.Y(T.last_w0), C.orange, { rx: 2 });
    const bins = T.bins.map((v, i) => cell(sc, ax.X(i + 1) + 2, ax.Y(v), bw - 4, Math.max(1, ax.Y(0) - ax.Y(v)), hexA(C.blue, 0.85), { rx: 2 }));
    const sinkL = L(sc, "the sink", ax.X(0) + 30, ax.Y(T.last_w0) + 4, 22, C.orange, { anchor: "left", weight: 600 });
    const recL = L(sc, "recent tokens", ax.X(58), ax.Y(0.12), 20, C.blue);
    ax.show(frac("e3", 0.5), 0.5);
    fadeIn(bins, frac("e3", 0.6), 0.5, { dy: 0 });
    fadeIn([sinkBar, sinkL], frac("e3", 0.85), 0.4, { dy: 0 });
    fadeIn(recL, frac("e3", 0.7), 0.4, { dy: 0 });

    // e4-e5: the toy numbers
    const n1 = L(sc, `sink share of attention: ${T.sink.toFixed(1)} % (average, last 256 queries)`, 800, 765, 26, C.orange);
    const e1 = L(sc, `window only: output error ${T.err_win.toFixed(0)} %`, 520, 820, 30, C.red, { weight: 600 });
    const e2 = L(sc, `${T.sinks} sinks + window: ${T.err_sink.toFixed(1)} %`, 1100, 820, 30, C.green, { weight: 600 });
    const toyN = L(sc, "a toy head built by hand with a sink, as StreamingLLM reports for real models · not trained", 800, 866, 18, C.dim);
    fadeIn([n1, toyN], at("e4", 0.4), 0.4);
    fadeIn(e1, frac("e4", 0.6), 0.4);
    // e5: keep the sink
    const keep = rect(sc, SX - 3, 192, cw + 6, 56, C.green, { fill: "none", sw: 3 });
    tl.to(strip[0], { autoAlpha: 1, duration: 0.3 }, at("e5", 0.2));
    fadeIn(keep, at("e5", 0.3), 0.4, { dy: 0 });
    fadeIn(e2, at("e5", 0.8), 0.4);
    const flat = L(sc, `cache: ${T.sinks} + ${k(T.window)} = ${k(M.kept)} tokens, at any length (${(M.rows[0].evict * 1000).toFixed(0)} MB)`, 800, 320, 24, C.teal, { weight: 600 });
    fadeIn(flat, frac("e5", 0.55), 0.4);

    // e6: next episode
    const nx = DATA.series.find(s => s.id === "ep17") || { n: 17, title: "Scale and economics" };
    const fadeAll = [...strip, sL, win, winL, keep, ...ax.all, sinkBar, ...bins, sinkL, recL, n1, e1, e2, toyN, flat];
    fadeOut(fadeAll, at("e6", 0), 0.5);
    const nxt = L(sc, `Next · Episode ${nx.n} · ${nx.title}`, 800, 330, 44, LEVEL_COLOR["Serving"], { weight: 600 });
    const items = ["more GPUs", "split prefill and decode", "scale on queue depth", "cost per token"]
      .map((t, i) => chip(sc, t, [C.blue, C.purple, C.orange, C.yellow][i], { y: 480, size: 26 }));
    rowLayout(items, 800, 26);
    fadeIn(nxt, at("e6", 0.4), 0.5);
    items.forEach((c, i) => fadeIn(c, frac("e6", 0.25 + i * 0.17), 0.4, { dy: 0 }));
  }

  return { quant, quality, spec, crossover, evict };
})();
