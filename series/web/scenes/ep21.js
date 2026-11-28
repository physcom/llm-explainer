/* Episode 21 - Experts and parallelism. Contract: OUTLINE.md. N = episodes/ep21.py nums(). */
SCENES_BY_EP.ep21 = (() => {
  const PK = C.pink, G1 = C.blue, G2 = C.yellow, OK = C.green, BAD = C.red;
  const k = v => Math.round(v).toLocaleString("en-US");
  const ex1 = v => (v === 0 ? "0 (exact)" : v.toExponential(1));
  const f2 = v => (v < 0 ? "−" : "") + Math.abs(v).toFixed(2);
  const hide = els => gsap.set(els, { autoAlpha: 0 });
  const ae = a => [a.line, a.tip];
  function title(sc, text, key) {
    const e = H(sc, text, { y: 78, size: 56, font: "serif", weight: 600 });
    write(e, at(key, 0.1), 1.0);
    return e;
  }
  function L(sc, text, x, y, size, color, o = {}) { return H(sc, text, Object.assign({ x, y, size: size || 24, color: color || C.fg }, o)); }
  function rect(sc, x, y, w, h, color, o = {}) {
    const r = S(sc.svg, "rect", { x, y, width: w, height: h, rx: o.rx ?? 12 },
      { fill: o.fill === undefined ? hexA(color, 0.08) : o.fill, stroke: color, strokeWidth: o.sw ?? 2.5, strokeDasharray: o.dash || "" });
    hide(r);
    return r;
  }
  function line(sc, x1, y1, x2, y2, color, w = 2, dash = "") {
    const l = S(sc.svg, "line", { x1, y1, x2, y2 }, { stroke: color, strokeWidth: w, strokeDasharray: dash, strokeLinecap: "round" });
    hide(l);
    return l;
  }
  /* a grid of numbers (or empty cells); top-left (x, y). fill(i, j) gives the cell colour. */
  function grid(sc, x, y, rows, cols, cw, ch, o = {}) {
    const cells = [], texts = [];
    for (let i = 0; i < rows; i++) {
      cells.push([]); texts.push([]);
      for (let j = 0; j < cols; j++) {
        const fill = o.fill ? o.fill(i, j) : hexA(C.grid, 0.25);
        cells[i].push(rect(sc, x + j * cw, y + i * ch, cw - 4, ch - 4, o.stroke ? o.stroke(i, j) : C.grid,
          { fill, rx: 5, sw: o.sw ?? 1.5 }));
        if (o.vals) texts[i].push(L(sc, o.vals(i, j), x + j * cw + (cw - 4) / 2, y + i * ch + (ch - 4) / 2, o.size || 20,
          o.color ? o.color(i, j) : C.fg, { font: "mono" }));
      }
    }
    return { cells, texts, all: [...cells.flat(), ...texts.flat()], cx: j => x + j * cw + (cw - 4) / 2, cy: i => y + i * ch + (ch - 4) / 2 };
  }

  /* ---------------------------------------------------------------- 1 the router by hand */
  function router(sc, N) {
    const R = N.router;
    const ttl = title(sc, "Experts and parallelism", "r1");
    const part = L(sc, "Part 4 · Math by hand", 800, 140, 24, PK, { weight: 600 });
    fadeIn(part, at("r1", 0.9), 0.5);
    const c1 = chip(sc, "1  a larger model: mixture of experts", PK, { x: 800, y: 380, size: 34 });
    const c2 = chip(sc, "2  split it over many GPUs", G1, { x: 800, y: 480, size: 34 });
    fadeIn(c1, frac("r1", 0.35), 0.5);
    fadeIn(c2, frac("r1", 0.7), 0.5);
    fadeOut([c1, c2, part], at("r2", 0), 0.4);

    // r2: the block; its one feed-forward network becomes four experts
    const att = box(sc, 800, 250, 380, 80, C.purple, "attention", { size: 28 });
    const ffn = box(sc, 800, 420, 380, 80, C.green, "feed-forward network", { size: 28 });
    const a1 = arrow(sc, 800, 292, 800, 376, C.dim, 3, 12);
    const e19 = L(sc, "episode 19: one block", 800, 520, 22, C.dim);
    fadeIn([...att.els, ...ae(a1), ...ffn.els], at("r2", 0.2), 0.5, { stagger: 0.1 });
    fadeIn(e19, at("r2", 0.6), 0.4);
    fadeOut([...ffn.els, e19], frac("r2", 0.45), 0.4);
    const ex0 = [0, 1, 2, 3].map(i => box(sc, 500 + i * 200, 420, 170, 80, PK, `expert ${i + 1}`, { size: 24 }));
    ex0.forEach((b, i) => fadeIn(b.els, frac("r2", 0.5) + i * 0.15, 0.4));
    const moe = L(sc, "mixture of experts: many small feed-forward networks", 800, 530, 24, PK, { weight: 600 });
    fadeIn(moe, frac("r2", 0.7), 0.4);
    // r3: the router in front of the experts
    const rt = box(sc, 800, 610, 300, 70, PK, "router", { size: 26 });
    fadeIn(rt.els, at("r3", 0.3), 0.5);
    const not17 = L(sc, "inside the model · not the router between models of episode 17", 800, 700, 22, C.dim);
    fadeIn(not17, frac("r3", 0.55), 0.4);
    fadeOut([...att.els, ...ae(a1), ...ex0.flatMap(b => b.els), moe, ...rt.els, not17], at("r4", 0), 0.3);

    // r4: x · W = scores, softmax
    const CW = 82, CH = 56;
    const xr = grid(sc, 90, 300, 1, 4, CW, CH, { vals: (i, j) => f2(R.x[j]), fill: () => hexA(C.fg, 0.06) });
    const xl = L(sc, "token x", 90 + 2 * CW - 2, 268, 22, C.dim);
    const tim = L(sc, "×", 440, 326, 40, C.dim);
    const wg = grid(sc, 480, 218, 4, 4, CW, CH, { vals: (i, j) => f2(R.w[i][j]), fill: () => hexA(PK, 0.1) });
    const wl = L(sc, "router matrix W (4 × 4 experts)", 480 + 2 * CW - 2, 190, 22, PK);
    const eq = L(sc, "=", 840, 326, 40, C.dim);
    const lg = grid(sc, 880, 300, 1, 4, CW, CH, { vals: (i, j) => f2(R.logits[j]), fill: () => hexA(C.fg, 0.06) });
    const ll = L(sc, "one score for each expert", 880 + 2 * CW - 2, 268, 22, C.dim);
    const eh = [0, 1, 2, 3].map(j => L(sc, `e${j + 1}`, lg.cx(j), 378, 20, C.dim, { font: "mono" }));
    fadeIn([...xr.all, xl], at("r4", 0.35), 0.4);
    fadeIn([tim, ...wg.all, wl], at("r4", 0.7), 0.4);
    fadeIn([eq, ...lg.all, ll, ...eh], frac("r4", 0.35), 0.4);
    pulse(xr.cells[0][0], frac("r4", 0.3), 1.1, 0.4);
    // softmax bars under the scores
    const base = 660, BH = 230;
    const sm = L(sc, "softmax", 1228, 455, 26, C.fg, { weight: 600, anchor: "right" });
    const smA = arrow(sc, 1240, 400, 1240, 520, C.dim, 3, 12);
    const bars = R.probs.map((p, j) => {
      const bw = CW - 18, bx = lg.cx(j) - bw / 2;
      const b = rect(sc, bx, base - p * BH, bw, p * BH, PK, { fill: hexA(PK, 0.55), rx: 4, sw: 0 });
      const t = L(sc, p.toFixed(3), lg.cx(j), base - p * BH - 20, 20, C.fg, { font: "mono" });
      return { b, t };
    });
    const bl = line(sc, 870, base, 1210, base, C.grid, 2);
    const sum1 = L(sc, `sum = ${R.probs.reduce((a, b) => a + b, 0).toFixed(3)}`, 1040, base + 30, 20, C.dim, { font: "mono" });
    fadeIn([sm, ...ae(smA)], frac("r4", 0.7), 0.4);
    show(bl, frac("r4", 0.72), 0.3);
    bars.forEach((x, j) => fadeIn([x.b, x.t], frac("r4", 0.75) + j * 0.12, 0.4, { dy: 0 }));
    fadeIn(sum1, frac("r4", 0.92), 0.3, { dy: 0 });

    // r5: keep the top 2, renormalize
    const [t0, t1] = R.top;
    const others = [0, 1, 2, 3].filter(j => !R.top.includes(j));
    tl.to(others.flatMap(j => [bars[j].b, bars[j].t]), { autoAlpha: 0.25, duration: 0.4 }, at("r5", 0.3));
    pulse([bars[t0].b, bars[t1].b], at("r5", 0.4), 1.08, 0.5);
    fadeOut(sum1, at("r5", 0.2), 0.3);
    const pt = R.probs[t0] + R.probs[t1];
    const gt1 = L(sc, `gate ${t0 + 1} = ${R.probs[t0].toFixed(3)} / (${R.probs[t0].toFixed(3)} + ${R.probs[t1].toFixed(3)}) = ${R.gates[0].toFixed(2)}`,
      90, 520, 24, C.fg, { font: "mono", anchor: "left" });
    const gt2 = L(sc, `gate ${t1 + 1} = ${R.probs[t1].toFixed(3)} / ${pt.toFixed(3)} = ${R.gates[1].toFixed(2)}`,
      90, 570, 24, C.fg, { font: "mono", anchor: "left" });
    fadeIn(gt1, frac("r5", 0.45), 0.5);
    fadeIn(gt2, frac("r5", 0.7), 0.5);

    // r6: the weighted sum of the two expert outputs
    const ys = [210, 330, 450, 570];
    const exb = [0, 1, 2, 3].map(j => box(sc, 1420, ys[j] + 40, 200, 84, R.top.includes(j) ? PK : C.grid, `expert ${j + 1}`,
      { size: 24, sub: R.top.includes(j) ? `gate ${R.gates[R.top.indexOf(j)].toFixed(2)}` : "no work", color: R.top.includes(j) ? PK : C.dim }));
    exb.forEach((b, j) => fadeIn(b.els, at("r6", 0.2) + j * 0.12, 0.4, { dx: 20, dy: 0 }));
    const o1 = R.outs[0].map(f2).join("  "), o2 = R.outs[1].map(f2).join("  ");
    const yl = [
      L(sc, `y = ${R.gates[0].toFixed(2)} × expert ${t0 + 1}(x) + ${R.gates[1].toFixed(2)} × expert ${t1 + 1}(x)`, 90, 650, 24, PK, { anchor: "left", font: "mono" }),
      L(sc, `  = ${R.gates[0].toFixed(2)} × [${o1}]`, 90, 700, 22, C.fg, { anchor: "left", font: "mono" }),
      L(sc, `  + ${R.gates[1].toFixed(2)} × [${o2}]`, 90, 742, 22, C.fg, { anchor: "left", font: "mono" }),
      L(sc, `  = [${R.y.map(f2).join("  ")}]`, 90, 790, 24, C.green, { anchor: "left", font: "mono", weight: 600 }),
    ];
    yl.forEach((e, i) => fadeIn(e, frac("r6", 0.15 + i * 0.12), 0.4));
    others.forEach(j => tl.to(exb[j].r, { autoAlpha: 0.35, duration: 0.4 }, frac("r6", 0.7)));
  }

  /* ---------------------------------------------------------------- 2 capacity and balance */
  function balance(sc, N) {
    const Q = N.cap8, B = N.bal;
    const ttl = title(sc, "Capacity and balance", "b1");
    const T = Q.scores.length, E = Q.scores[0].length, cap = N.cap;
    const GX = 230, GY = 200, CW = 100, CH = 52;
    const g = grid(sc, GX, GY, T, E, CW, CH, {
      vals: (i, j) => Q.scores[i][j].toFixed(2), fill: (i, j) => hexA(PK, 0.08 + Q.scores[i][j] * 0.7), size: 20,
    });
    const colH = [0, 1, 2, 3].map(j => L(sc, `expert ${j + 1}`, g.cx(j), GY - 24, 18, PK));
    const rowH = Q.scores.map((_, i) => L(sc, `token ${i + 1}`, GX - 70, g.cy(i), 18, C.dim));
    const gl = L(sc, "router probabilities", GX + 2 * CW - 2, GY + T * CH + 24, 20, C.dim);
    fadeIn([...colH, ...rowH], at("b1", 0.3), 0.4);
    g.cells.forEach((row, i) => fadeIn([...row, ...g.texts[i]], at("b1", 0.4) + i * 0.08, 0.3, { dy: 0 }));
    fadeIn(gl, at("b1", 1.0), 0.4);
    // bins: four slots for each expert
    const BX = [920, 1080, 1240, 1400], SW = 124, SH = 52, SY = 600;
    const slotY = s => SY - (s + 1) * (SH + 8);
    const bins = BX.map((x, e) => {
      const slots = [0, 1, 2, 3].map(s => rect(sc, x - SW / 2, slotY(s), SW, SH, C.grid, { fill: "none", rx: 6, sw: 2, dash: "6 5" }));
      const lab = L(sc, `expert ${e + 1}`, x, SY + 26, 20, PK);
      return { slots, lab };
    });
    const capC = chip(sc, `capacity = ${T} tokens × 2 / ${E} experts = ${cap}`, PK, { x: 1160, y: 196, size: 26 });
    bins.forEach((b, e) => { b.slots.forEach((s, i) => show(s, frac("b1", 0.45) + e * 0.08 + i * 0.03, 0.3)); fadeIn(b.lab, frac("b1", 0.45) + e * 0.08, 0.3); });
    fadeIn(capC, frac("b1", 0.75), 0.5);

    // b2: token choice
    const tcHd = L(sc, "token choice: each token picks its 2 best experts", 1160, 250, 22, C.fg, { weight: 600 });
    fadeIn(tcHd, at("b2", 0.1), 0.4);
    const outl = [];
    Q.want.forEach((es, t) => es.forEach(e => {
      const o = rect(sc, GX + e * CW - 2, GY + t * CH - 2, CW, CH, PK, { fill: "none", rx: 6, sw: 3.5 });
      outl.push(o);
      show(o, frac("b2", 0.12) + t * 0.18, 0.2);
    }));
    const fills = [], cnt = [0, 0, 0, 0];
    Q.kept.forEach(([t, e], n) => {
      const s = cnt[e]++;
      const f = rect(sc, BX[e] - SW / 2, slotY(s), SW, SH, PK, { fill: hexA(PK, 0.35), rx: 6, sw: 2 });
      const tx = L(sc, `token ${t + 1}`, BX[e], slotY(s) + SH / 2, 18, C.fg);
      fills.push(f, tx);
      fadeIn([f, tx], frac("b2", 0.3) + n * 0.1, 0.25, { dy: -10 });
    });
    const ask = L(sc, `asked by ${Q.asked[0]} tokens`, BX[0], slotY(3) - 26, 20, BAD, { weight: 600 });
    fadeIn(ask, frac("b2", 0.7), 0.4);
    // b3: the drops
    const drops = Q.dropped.map(([t, e], i) => {
      const n = Q.dropped.slice(0, i).filter(d => d[1] === e).length;
      const d = L(sc, `✗ token ${t + 1}`, BX[e] + (e === 0 ? -150 : 0), (e === 0 ? 300 + n * 34 : slotY(3) - 26), 20, BAD, { weight: 600 });
      fadeIn(d, at("b3", 0.2) + i * 0.3, 0.3, { dy: 0 });
      return d;
    });
    fadeOut(ask, at("b3", 0.1), 0.3);
    const lost = N.lost[0] - 1;
    const lostR = rect(sc, GX - 140, GY + lost * CH - 4, E * CW + 144, CH + 4, BAD, { fill: hexA(BAD, 0.1), rx: 8, sw: 3 });
    const lostL = L(sc, "no expert", GX + E * CW + 70, g.cy(lost), 22, BAD, { weight: 600 });
    show(lostR, frac("b3", 0.55), 0.3);
    fadeIn(lostL, frac("b3", 0.6), 0.3, { dy: 0 });
    fadeOut([tcHd, ...outl, ...fills, ...drops, lostR, lostL], at("b4", 0), 0.4);

    // b4: expert choice
    const ecHd = L(sc, "expert choice: each expert picks its 4 best tokens", 1160, 250, 22, C.fg, { weight: 600 });
    fadeIn(ecHd, at("b4", 0.3), 0.4);
    const outl2 = [], fills2 = [];
    Q.picks.forEach((ts, e) => {
      ts.forEach((t, n) => {
        const o = rect(sc, GX + e * CW - 2, GY + t * CH - 2, CW, CH, C.teal, { fill: "none", rx: 6, sw: 3.5 });
        outl2.push(o);
        show(o, frac("b4", 0.1) + e * 0.12 + n * 0.03, 0.2);
      });
      [...ts].sort((a, b) => a - b).forEach((t, s) => {
        const f = rect(sc, BX[e] - SW / 2, slotY(s), SW, SH, C.teal, { fill: hexA(C.teal, 0.3), rx: 6, sw: 2 });
        const tx = L(sc, `token ${t + 1}`, BX[e], slotY(s) + SH / 2, 18, C.fg);
        fills2.push(f, tx);
        fadeIn([f, tx], frac("b4", 0.2) + e * 0.12 + s * 0.03, 0.25, { dy: -10 });
      });
    });
    const ptH = L(sc, "experts", GX + E * CW + 60, GY - 24, 18, C.teal);
    const pt = Q.per_token.map((n, i) => L(sc, String(n), GX + E * CW + 60, g.cy(i), 24,
      n === N.ec_max || n === N.ec_min ? C.teal : C.fg, { font: "mono", weight: n === N.ec_max || n === N.ec_min ? 700 : 400 }));
    fadeIn([ptH, ...pt], frac("b4", 0.6), 0.4, { dy: 0 });
    const full = L(sc, "every expert: exactly 4", 1160, 680, 22, C.teal);
    fadeIn(full, frac("b4", 0.45), 0.4);
    fadeOut([ecHd, ...outl2, ...fills2, ptH, ...pt, full, capC, ...g.all, ...colH, ...rowH, gl,
      ...bins.flatMap(b => [...b.slots, b.lab])], at("b5", 0), 0.4);

    // b5: a collapsed router
    const ax = axes(sc, { x: 170, y: 250, w: 520, h: 400, xr: [0, 4], yr: [0, 256], yticks: [0, 64, 128, 192, 256] });
    const axL = L(sc, "tokens per expert (256 tokens, top-1)", 430, 720, 20, C.dim);
    fadeIn(axL, frac("b5", 0.4), 0.4, { dy: 0 });
    ax.show(at("b5", 0.3), 0.6);
    const h0 = B.hist[0].counts;
    const bw = 90;
    const bx = e => ax.X(e + 0.5) - bw / 2;
    const bars = h0.map((c, e) => {
      const r = rect(sc, bx(e), ax.Y(c), bw, ax.Y(0) - ax.Y(c), PK, { fill: hexA(PK, 0.55), rx: 4, sw: 0 });
      return r;
    });
    const bt = h0.map((c, e) => L(sc, String(c), ax.X(e + 0.5), ax.Y(c) - 22, 20, C.fg, { font: "mono" }));
    const bLab = [0, 1, 2, 3].map(e => L(sc, `expert ${e + 1}`, ax.X(e + 0.5), 684, 18, PK));
    bars.forEach(b => show(b, frac("b5", 0.35), 0.5));
    fadeIn([...bt, ...bLab], frac("b5", 0.4), 0.4, { dy: 0 });
    const coll = L(sc, "collapsed: one expert gets every token", 430, 770, 22, BAD, { weight: 600 });
    fadeIn(coll, frac("b5", 0.45), 0.4);
    const sw = chip(sc, "Switch Transformer: a balance loss", PK, { x: 1120, y: 250, size: 28 });
    fadeIn(sw, frac("b5", 0.7), 0.5);
    // b6: the formula
    const fm = L(sc, "loss = N × Σ fᵢ × Pᵢ", 1120, 345, 44, C.fg, { font: "serif", weight: 600 });
    const d1 = L(sc, "fᵢ = share of tokens whose best expert is i", 1120, 410, 22, C.dim);
    const d2 = L(sc, "Pᵢ = mean router probability of expert i", 1120, 445, 22, C.dim);
    const d3 = L(sc, "N = number of experts", 1120, 480, 22, C.dim);
    write(fm, at("b6", 0.2), 1.2);
    fadeIn(d1, frac("b6", 0.25), 0.4);
    fadeIn(d2, frac("b6", 0.45), 0.4);
    fadeIn(d3, frac("b6", 0.75), 0.4);
    // b7: the numbers, then training
    const e1 = L(sc, `equal load:  4 × 4 × (0.25 × 0.25) = 1.00`, 1120, 560, 24, OK, { font: "mono" });
    const e2 = L(sc, `collapsed:   4 × (${B.f0[0].toFixed(2)} × ${B.P0[0].toFixed(3)}) = ${B.l0.toFixed(2)}`, 1120, 605, 24, BAD, { font: "mono" });
    fadeIn(e1, at("b7", 0.2), 0.4);
    fadeIn(e2, frac("b7", 0.25), 0.4);
    const stepL = L(sc, "step 0", 900, 690, 26, C.dim, { font: "mono", anchor: "left" });
    const lossL = L(sc, `loss ${B.l0.toFixed(2)}`, 1130, 690, 30, PK, { font: "mono", weight: 600, anchor: "left" });
    fadeIn([stepL, lossL], frac("b7", 0.45), 0.4);
    const sel = [10, 25, B.hist.length - 1].map(s => B.hist[s]);
    const t0 = frac("b7", 0.5), span = dur("b7") * 0.4;
    sel.forEach((h, n) => {
      const t = t0 + (n + 1) * span / 3 - span / 3 + 0.2;
      h.counts.forEach((c, e) => {
        tl.to(bars[e], { attr: { y: ax.Y(c), height: ax.Y(0) - ax.Y(c) }, duration: 0.6, ease: "power2.inOut" }, t);
        tl.to(bt[e], { top: ax.Y(c) - 22, duration: 0.6, ease: "power2.inOut" }, t);
        swapText(bt[e], t, String(c));
      });
      swapText(stepL, t, `step ${h.step}`);
      swapText(lossL, t, `loss ${h.loss.toFixed(2)}`);
    });
    fadeOut(coll, t0, 0.3);
    const fin = L(sc, `balanced after ${B.hist.length - 1} steps (balance loss only, a toy)`, 430, 770, 22, OK, { weight: 600 });
    fadeIn(fin, t0 + span, 0.4);
  }

  /* ---------------------------------------------------------------- 3 total and active parameters */
  function active(sc, N) {
    const Cn = N.count, cfg = N.cfg;
    const ttl = title(sc, "Total and active parameters", "a1");
    const mx = chip(sc, "Mixtral 8x7B · 32 layers · 8 experts · top-2", PK, { x: 800, y: 170, size: 28 });
    fadeIn(mx, at("a1", 0.3), 0.5);
    const att = box(sc, 250, 330, 200, 90, C.purple, "attention", { size: 24 });
    const rt = box(sc, 480, 330, 150, 90, PK, "router", { size: 24 });
    const lit = [1, 4];
    const exs = [...Array(8)].map((_, i) => box(sc, 650 + i * 100, 330, 84, 90, lit.includes(i) ? PK : C.grid, `e${i + 1}`,
      { size: 22, color: lit.includes(i) ? PK : C.dim, fill: lit.includes(i) ? 0.3 : 0.05 }));
    const x32 = L(sc, "× 32 layers", 1480, 330, 26, C.dim);
    fadeIn([...att.els, ...rt.els], at("a1", 0.6), 0.4);
    exs.forEach((b, i) => fadeIn(b.els, frac("a1", 0.3) + i * 0.06, 0.3));
    fadeIn(x32, frac("a1", 0.6), 0.4);
    const use2 = L(sc, "each token uses 2 of the 8", 1000, 410, 22, PK);
    fadeIn(use2, frac("a1", 0.75), 0.4);
    fadeOut([...att.els, ...rt.els, ...exs.flatMap(b => b.els), x32, use2], at("a2", 0), 0.4);

    // a2: the count
    const rows = [
      ["attention (q, k, v, o; 8 key/value heads)", Cn.attn],
      [`one expert: 3 matrices, ${k(cfg.dim)} × ${k(cfg.hidden)}`, Cn.expert],
      ["router", Cn.router],
      ["two norms", Cn.norms],
      [`embedding + output head (${k(cfg.vocab)} tokens)`, Cn.embed + Cn.head],
    ];
    const TL = rows.map(([lab, v], i) => [
      L(sc, lab, 260, 250 + i * 46, 24, i === 1 ? PK : C.fg, { anchor: "left" }),
      L(sc, k(v), 1340, 250 + i * 46, 24, i === 1 ? PK : C.fg, { anchor: "right", font: "mono" }),
    ]);
    const perL = L(sc, "per layer", 1340, 214, 18, C.dim, { anchor: "right" });
    fadeIn(perL, at("a2", 0.1), 0.3);
    TL.forEach((r, i) => fadeIn(r, at("a2", 0.15) + i * 0.25, 0.4, { dy: 0 }));
    pulse(TL[1], frac("a2", 0.4), 1.05, 0.5);
    const totF = L(sc, "total = 32 × (attention + 8 experts + router + norms) + embedding + head", 260, 500, 22, C.dim, { anchor: "left" });
    fadeIn(totF, frac("a2", 0.6), 0.4);

    // bars: total and active, on one scale
    const X0 = 260, WB = 1080, sc1 = WB / Cn.total;
    const totR = rect(sc, X0, 560, WB, 56, PK, { fill: hexA(PK, 0.12), rx: 6, sw: 2 });
    const totV = L(sc, `${(Cn.total / 1e9).toFixed(1)} B total`, X0 + WB + 20, 588, 26, C.fg, { anchor: "left", weight: 600 });
    show(totR, frac("a2", 0.75), 0.5);
    fadeIn(totV, frac("a2", 0.8), 0.4, { dy: 0 });
    // a3: active
    const actF = L(sc, "active = 32 × (attention + 2 experts + router + norms) + embedding + head", 260, 660, 22, C.dim, { anchor: "left" });
    const actR = rect(sc, X0, 690, Cn.active * sc1, 56, PK, { fill: hexA(PK, 0.6), rx: 6, sw: 0 });
    const actV = L(sc, `${(Cn.active / 1e9).toFixed(1)} B active`, X0 + Cn.active * sc1 + 20, 718, 26, PK, { anchor: "left", weight: 600 });
    fadeIn(actF, at("a3", 0.2), 0.4);
    show(actR, frac("a3", 0.4), 0.5);
    fadeIn(actV, frac("a3", 0.5), 0.4, { dy: 0 });
    // a4: compute follows active
    const cmp = chip(sc, `compute: 2 × active weights ≈ ${(Cn.flops / 1e9).toFixed(1)} billion FLOPs per token`, G1, { x: 800, y: 810, size: 26 });
    const dense = L(sc, `(all 8 experts: ${(Cn.dense_flops / 1e9).toFixed(1)})`, 800, 855, 20, C.dim);
    fadeIn(cmp, frac("a4", 0.35), 0.5);
    fadeIn(dense, frac("a4", 0.7), 0.4);
    pulse(actR, frac("a4", 0.35), 1.02, 0.5);
    // a5: memory follows total; one GPU holds 80 GB = 40 B weights at 2 bytes
    fadeOut([cmp, dense], at("a5", 0), 0.3);
    const memC = chip(sc, `memory: every weight × 2 bytes = ${Cn.mem_gb.toFixed(1)} GB`, BAD, { x: 800, y: 810, size: 26 });
    fadeIn(memC, at("a5", 0.3), 0.5);
    const gx = X0 + (N.gpu_gb / 2) * 1e9 * sc1;
    const gl = line(sc, gx, 540, gx, 636, BAD, 4, "8 6");
    const glL = L(sc, `one GPU: ${N.gpu_gb} GB`, gx, 516, 22, BAD, { weight: 600 });
    draw(gl, frac("a5", 0.55), 0.5);
    fadeIn(glL, frac("a5", 0.6), 0.4, { dy: 0 });
    const over = rect(sc, gx, 560, X0 + WB - gx, 56, BAD, { fill: hexA(BAD, 0.3), rx: 0, sw: 0 });
    show(over, frac("a5", 0.7), 0.5);
  }

  /* ---------------------------------------------------------------- 4 data and tensor parallelism */
  function parallel(sc, N) {
    const D = N.dp, TP = N.tp;
    const ttl = title(sc, "Data and tensor parallelism", "p1");
    // p1: two GPUs, a full copy of the model on each, half of the batch each
    const gp = [500, 1100].map((x, i) => {
      const g = box(sc, x, 470, 400, 220, i ? G2 : G1, `GPU ${i + 1}`, { size: 26, fill: 0.05 });
      gsap.set(g.t, { top: 395 });
      const m = box(sc, x, 495, 260, 80, PK, "full model", { size: 24, fill: 0.2 });
      return [...g.els, ...m.els];
    });
    const dpL = L(sc, "data parallelism", 800, 170, 30, C.fg, { weight: 600 });
    fadeIn(dpL, at("p1", 0.3), 0.4);
    gp.forEach((g, i) => fadeIn(g, frac("p1", 0.4) + i * 0.3, 0.5));
    const ex = [...Array(8)].map((_, i) => rect(sc, 640 + i * 42, 230, 34, 34, C.fg, { fill: hexA(C.fg, 0.2), rx: 4, sw: 1.5 }));
    const exL = L(sc, "one batch", 800, 290, 20, C.dim);
    ex.forEach((r, i) => show(r, frac("p1", 0.6) + i * 0.04, 0.2));
    fadeIn(exL, frac("p1", 0.6), 0.3);
    ex.forEach((r, i) => {
      const half = i < 4 ? 0 : 1, dx = (half ? 1100 : 500) - 80 + (i % 4) * 42 - (640 + i * 42);
      tl.to(r, { x: dx, y: 70, duration: 0.8, ease: "power2.inOut" }, frac("p1", 0.85));
      tl.to(r, { fill: hexA(half ? G2 : G1, 0.6), duration: 0.4 }, frac("p1", 0.9));
    });
    fadeOut(exL, frac("p1", 0.85), 0.3);
    // p2: gradients and the all-reduce
    const vec = v => "[" + v.map(f2).join("  ") + "]";
    const gr = D.parts.map((p, i) => L(sc, `g${i + 1} = ${vec(p)}`, i ? 1100 : 500, 620, 20, i ? G2 : G1, { font: "mono" }));
    gr.forEach((g, i) => fadeIn(g, at("p2", 0.4) + i * 0.3, 0.4));
    const ar = L(sc, "all-reduce:  (g1 + g2) / 2", 800, 690, 24, C.fg, { font: "mono", weight: 600 });
    const res = L(sc, `= ${vec(D.full)}`, 800, 735, 22, OK, { font: "mono" });
    const chk = L(sc, `= the gradient of the full batch · largest difference ${ex1(D.diff)}`, 800, 780, 20, C.dim);
    fadeIn(ar, frac("p2", 0.4), 0.4);
    fadeIn(res, frac("p2", 0.55), 0.4);
    fadeIn(chk, frac("p2", 0.75), 0.4);
    // p3: every GPU still holds the whole model
    fadeOut([gr[0], gr[1], ar, res, chk, ...ex], at("p3", 0), 0.4);
    const crs = gp.map(g => g[2]);   // the "full model" rects
    crs.forEach(r => tl.to(r, { stroke: BAD, fill: hexA(BAD, 0.2), duration: 0.4 }, at("p3", 0.4)));
    const whole = L(sc, "each GPU: the whole model", 800, 660, 24, BAD, { weight: 600 });
    fadeIn(whole, at("p3", 0.5), 0.4);
    const tpC = chip(sc, "tensor parallelism: split each weight matrix", PK, { x: 800, y: 760, size: 30 });
    fadeIn(tpC, frac("p3", 0.55), 0.5);
    fadeOut([dpL, ...gp.flat(), whole, tpC], at("p4", 0), 0.4);

    // p4 / p5: X · W with a split
    const CS = 30;
    const mk = (x, y, r, c, col) => grid(sc, x, y, r, c, CS, CS, { fill: (i, j) => col(i, j), stroke: () => "none", sw: 0 });
    const colG = j => (j < 4 ? G1 : G2);
    function matmul(mode) {
      const xg = mk(110, 330, 4, 8, (i, j) => mode === "row" ? hexA(colG(j), 0.6) : hexA(C.fg, 0.25));
      const wg = mk(420, 270, 8, 8, (i, j) => hexA(mode === "col" ? colG(j) : colG(i), 0.6));
      const yg = mk(740, 330, 4, 8, (i, j) => mode === "col" ? hexA(colG(j), 0.6) : hexA(C.fg, 0.45));
      const lab = [L(sc, "X", 230, 300, 26, C.fg, { font: "serif" }), L(sc, "W", 540, 240, 26, C.fg, { font: "serif" }),
        L(sc, "Y = X W", 860, 300, 26, C.fg, { font: "serif" }), L(sc, "×", 385, 390, 36, C.dim), L(sc, "=", 705, 390, 36, C.dim)];
      return { els: [...xg.all, ...wg.all, ...yg.all, ...lab], xg, wg, yg, lab };
    }
    const M1 = matmul("col");
    fadeIn(M1.lab, at("p4", 0.4), 0.4);
    show([...M1.xg.all, ...M1.wg.all], at("p4", 0.5), 0.5);
    show(M1.yg.all, frac("p4", 0.45), 0.5);
    const t4 = [
      L(sc, "split W by columns", 1080, 300, 28, C.fg, { anchor: "left", weight: 600 }),
      L(sc, "GPU 1:  X · W[:, 1-4] → Y[:, 1-4]", 1080, 360, 22, G1, { anchor: "left", font: "mono" }),
      L(sc, "GPU 2:  X · W[:, 5-8] → Y[:, 5-8]", 1080, 400, 22, G2, { anchor: "left", font: "mono" }),
      L(sc, "join the columns (all-gather)", 1080, 460, 22, C.fg, { anchor: "left" }),
      L(sc, `largest difference from X W: ${ex1(TP.col)}`, 1080, 510, 20, OK, { anchor: "left" }),
    ];
    t4.forEach((e, i) => fadeIn(e, frac("p4", [0.05, 0.3, 0.4, 0.7, 0.85][i]), 0.4));
    fadeOut([...M1.els, ...t4], at("p5", 0), 0.4);
    const M2 = matmul("row");
    fadeIn(M2.lab, at("p5", 0.3), 0.4);
    show([...M2.xg.all, ...M2.wg.all], at("p5", 0.4), 0.5);
    show(M2.yg.all, frac("p5", 0.6), 0.5);
    const t5 = [
      L(sc, "split W by rows, X by columns", 1080, 300, 28, C.fg, { anchor: "left", weight: 600 }),
      L(sc, "GPU 1:  X[:, 1-4] · W[1-4, :] = Y1", 1080, 360, 22, G1, { anchor: "left", font: "mono" }),
      L(sc, "GPU 2:  X[:, 5-8] · W[5-8, :] = Y2", 1080, 400, 22, G2, { anchor: "left", font: "mono" }),
      L(sc, "Y = Y1 + Y2 (all-reduce: a sum)", 1080, 460, 22, C.fg, { anchor: "left" }),
      L(sc, `largest difference from X W: ${ex1(TP.row)}`, 1080, 510, 20, OK, { anchor: "left" }),
    ];
    t5.forEach((e, i) => fadeIn(e, frac("p5", [0.05, 0.35, 0.45, 0.75, 0.88][i]), 0.4));
    fadeOut([...M2.els, ...t5], at("p6", 0), 0.4);
    // p6: the Megatron-LM MLP: columns, then rows, one all-reduce
    const lanes = [400, 580];
    const xB = box(sc, 170, 490, 110, 80, C.fg, "X", { size: 30, font: "serif", fill: 0.1 });
    const st = lanes.map((y, i) => {
      const col = i ? G2 : G1;
      const a = box(sc, 470, y, 250, 76, col, `X · W1[:, half ${i + 1}]`, { size: 22, font: "mono" });
      const b = box(sc, 720, y, 140, 76, col, "ReLU", { size: 22 });
      const c = box(sc, 970, y, 250, 76, col, `· W2[half ${i + 1}, :]`, { size: 22, font: "mono" });
      const ar1 = arrow(sc, 225, 490, 340, y, C.dim, 3, 12), ar2 = arrow(sc, 597, y, 648, y, C.dim, 3, 12), ar3 = arrow(sc, 792, y, 842, y, C.dim, 3, 12);
      const ar4 = arrow(sc, 1097, y, 1200, 490, C.dim, 3, 12);
      const g = L(sc, `GPU ${i + 1}`, 470, y - 58, 20, col, { weight: 600 });
      return { els: [...a.els, ...b.els, ...c.els, ...ae(ar1), ...ae(ar2), ...ae(ar3), g], tail: ae(ar4) };
    });
    const red = box(sc, 1290, 490, 170, 90, OK, "all-reduce", { size: 22, sub: "a sum", fill: 0.15 });
    const yB = box(sc, 1480, 490, 100, 80, C.fg, "Y", { size: 30, font: "serif", fill: 0.1 });
    const ar5 = arrow(sc, 1377, 490, 1428, 490, C.dim, 3, 12);
    fadeIn(xB.els, at("p6", 0.3), 0.4);
    st.forEach((s, i) => fadeIn(s.els, at("p6", 0.6) + i * 0.3, 0.5));
    const meg = L(sc, "Megatron-LM: first matrix by columns, second by rows", 800, 230, 26, C.fg, { weight: 600 });
    fadeIn(meg, at("p6", 0.2), 0.4);
    fadeIn([...st[0].tail, ...st[1].tail, ...red.els, ...ae(ar5), ...yB.els], frac("p6", 0.6), 0.5);
    const one = L(sc, `one all-reduce in the forward pass · largest difference from one GPU: ${ex1(TP.mlp)}`, 800, 730, 22, OK);
    fadeIn(one, frac("p6", 0.75), 0.4);
  }

  /* ---------------------------------------------------------------- 5 the pipeline bubble + the hand-off to ep22 */
  function pipeline(sc, N) {
    const P = N.pipe;
    const ttl = title(sc, "The pipeline bubble", "q1");
    const LX = 330, LW = 1150, LY = 200, LH = 64, GAP = 86;
    const lab = [0, 1, 2, 3].map(s => L(sc, `GPU ${s + 1} · layers ${s * 8 + 1}-${s * 8 + 8}`, LX - 20, LY + s * GAP + LH / 2, 20, C.dim, { anchor: "right" }));
    fadeIn(lab, at("q1", 0.3), 0.4, { stagger: 0.1 });
    function chart(S, total, laneFill) {
      const u = LW / total;
      const lanes = [0, 1, 2, 3].map(s => rect(sc, LX, LY + s * GAP, LW, LH, C.grid, { fill: laneFill, rx: 4, sw: 1 }));
      const cells = S.map((st, s) => st.map(c => {
        const col = c.k === "F" ? G1 : G2;
        const r = rect(sc, LX + c.a * u + 1, LY + s * GAP + 1, (c.b - c.a) * u - 2, LH - 2, col, { fill: hexA(col, 0.7), rx: 3, sw: 0 });
        const t = L(sc, `${c.k}${c.j + 1}`, LX + (c.a + c.b) / 2 * u, LY + s * GAP + LH / 2, 18, C.stage, { weight: 700 });
        return { r, t, c, s };
      }));
      return { lanes, cells: cells.flat() };
    }
    // q1: one batch moves from GPU to GPU
    const A = chart(P.s1, P.t1, hexA(C.fg, 0.04));
    const key = [chip(sc, "F = forward", G1, { x: 640, y: 560, size: 20 }), chip(sc, "B = backward", G2, { x: 820, y: 560, size: 20 }),
      chip(sc, "idle", BAD, { x: 980, y: 560, size: 20 })];
    gsap.set(key[2], { background: hexA(BAD, 0.12) });
    const lanesT = A.lanes;
    show(lanesT, at("q1", 0.4), 0.3);
    const fw = A.cells.filter(x => x.c.k === "F"), bw = A.cells.filter(x => x.c.k === "B");
    fw.forEach((x, i) => fadeIn([x.r, x.t], frac("q1", 0.45) + i * 0.4, 0.3, { dx: -12, dy: 0 }));
    fadeIn(key.slice(0, 2), frac("q1", 0.5), 0.4);
    // q2: the backward pass, then the bubble
    bw.forEach((x, i) => fadeIn([x.r, x.t], at("q2", 0.1) + i * 0.3, 0.3, { dx: 12, dy: 0 }));
    lanesT.forEach(l => tl.to(l, { fill: hexA(BAD, 0.22), duration: 0.5 }, frac("q2", 0.55)));
    fadeIn(key[2], frac("q2", 0.55), 0.4);
    const bub = L(sc, `bubble: ${P.rows[0].sim.toFixed(0)} % idle`, 800, 630, 30, BAD, { weight: 600 });
    fadeIn(bub, frac("q2", 0.65), 0.4);
    // q3: micro-batches and the formula
    const fm = chip(sc, "bubble = (p − 1) / (m + p − 1)", PK, { x: 800, y: 630, size: 32 });
    fadeOut([bub, ...A.cells.flatMap(x => [x.r, x.t])], at("q3", 0), 0.4);
    fadeIn(fm, at("q3", 0.3), 0.5);
    const Bc = chart(P.s4, P.t4, hexA(BAD, 0.22));
    show(Bc.lanes, at("q3", 0.1), 0.01);
    tl.to(A.lanes, { autoAlpha: 0, duration: 0.01 }, at("q3", 0.1));
    Bc.cells.forEach((x, i) => fadeIn([x.r, x.t], frac("q3", 0.35) + (x.c.a / P.t4) * dur("q3") * 0.45, 0.25, { dy: 0 }));
    const m4 = P.rows.find(r => r.m === 4);
    const pm = L(sc, `p = 4 stages, m = 4 micro-batches: 3 / 7 = ${m4.sim.toFixed(1)} % idle`, 800, 700, 24, C.fg);
    fadeIn(pm, frac("q3", 0.85), 0.4);
    // q4: the table
    fadeOut(pm, at("q4", 0), 0.3);
    const chips = P.rows.filter(r => [1, 4, 16, 32].includes(r.m)).map(r =>
      chip(sc, `m = ${r.m}: ${r.sim.toFixed(1)} %`, r.m === 1 ? BAD : r.m === 16 ? OK : C.grid, { x: 800, y: 720, size: 26 }));
    rowLayout(chips, 800, 24);
    chips.forEach((c, i) => fadeIn(c, frac("q4", 0.1 + i * 0.15), 0.4));
    const chk = L(sc, "the simulated schedule matches the formula for every m", 800, 790, 20, C.dim);
    fadeIn(chk, frac("q4", 0.75), 0.4);
    const allQ = [ttl, ...lab, ...Bc.lanes, ...Bc.cells.flatMap(x => [x.r, x.t]), ...key, fm, ...chips, chk];
    fadeOut(allQ, at("q5", 0), 0.5);

    // q5, q6: two episodes are left (dashed "next" cards, as in the episode 17 hand-off)
    const MH = LEVEL_COLOR["Math by hand"] || PK;
    const nx = DATA.series.filter(s => s.id === "ep22" || s.id === "ep23");
    const head = H(sc, "Two episodes are left", { y: 230, size: 52, font: "serif", weight: 600 });
    gsap.set(head, { autoAlpha: 0 });
    fadeIn(head, at("q5", 0.4), 0.6);
    const part = L(sc, "Part 4 · Math by hand", 800, 310, 28, MH, { weight: 600 });
    fadeIn(part, at("q5", 0.8), 0.5);
    const cards = nx.map((s, i) => {
      const x = 800 + (i - (nx.length - 1) / 2) * 390, y = 500;
      const r2 = rect(sc, x - 175, y - 80, 350, 160, MH, { fill: hexA(MH, 0.05), rx: 12, sw: 2.5, dash: "9 7" });
      const n = H(sc, `Episode ${s.n} · next`, { x, y: y - 44, size: 19, color: C.dim, font: "mono" });
      const t = H(sc, s.title, { x, y: y + 14, size: 28, weight: 600, wrap: 330 });
      return { r2, n, t };
    });
    const sub = [L(sc, "encoders, decoders, two towers and more", 800 - 195, 630, 20, C.dim, { wrap: 330 }),
      L(sc, "from a frozen model to full fine-tuning", 800 + 195, 630, 20, C.dim, { wrap: 330 })];
    cards.forEach((c, i) => { show(c.r2, frac("q5", 0.4 + i * 0.12), 0.4); fadeIn([c.n, c.t], frac("q5", 0.43 + i * 0.12), 0.4, { dy: 8 }); });
    if (cards[0]) tl.to(cards[0].r2, { fill: hexA(MH, 0.22), strokeWidth: 4, duration: 0.5 }, frac("q5", 0.75));
    fadeIn(sub[0], frac("q5", 0.8), 0.4, { dy: 0 });
    if (cards[1]) tl.to(cards[1].r2, { fill: hexA(MH, 0.14), duration: 0.5 }, frac("q6", 0.3));
    fadeIn(sub[1], frac("q6", 0.45), 0.4, { dy: 0 });
  }

  return { router, balance, active, parallel, pipeline };
})();
