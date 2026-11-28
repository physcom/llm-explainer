/* Episode 19 - Inside the transformer block. Contract: OUTLINE.md. N = episodes/ep19.py nums(). */
SCENES_BY_EP.ep19 = (() => {
  const hide = els => gsap.set(els, { autoAlpha: 0 });
  const ae = a => [a.line, a.tip];
  const PK = C.pink, ATT = C.blue, FFN = C.orange, EMB = C.yellow, STR = C.teal;
  const k = v => Math.round(v).toLocaleString("en-US");
  const f2 = v => (Math.abs(v) < 0.005 ? "0" : v.toFixed(2));
  function title(sc, text, key) { write(H(sc, text, { y: 78, size: 56, font: "serif", weight: 600 }), at(key, 0.1), 1.0); }
  function L(sc, text, x, y, size, color, o = {}) { return H(sc, text, Object.assign({ x, y, size: size || 24, color: color || C.fg }, o)); }
  function rect(sc, x, y, w, h, color, o = {}) {
    const r = S(sc.svg, "rect", { x, y, width: w, height: h, rx: o.rx ?? 10 },
      { fill: o.fill === undefined ? hexA(color, 0.12) : o.fill, stroke: o.stroke ?? color, strokeWidth: o.sw ?? 2.5, strokeDasharray: o.dash || "" });
    hide(r);
    return r;
  }
  function line(sc, x1, y1, x2, y2, color, w = 2, dash = "") {
    const l = S(sc.svg, "line", { x1, y1, x2, y2 }, { stroke: color, strokeWidth: w, strokeDasharray: dash, strokeLinecap: "round" });
    hide(l);
    return l;
  }
  function path(sc, d, color, w = 3, o = {}) {
    const p = S(sc.svg, "path", { d }, { fill: o.fill || "none", stroke: color, strokeWidth: w, strokeLinecap: "round", strokeDasharray: o.dash || "" });
    hide(p);
    return p;
  }
  /* a grid of numbers: top-left (x, y), cell size cw x ch. o.fmt, o.color, o.size, o.fill(i, j, v) -> alpha, o.blank(i, j) */
  function grid(sc, M, x, y, cw, ch, o = {}) {
    const fmt = o.fmt || f2, col = o.color || C.fg;
    const cells = M.map((row, i) => row.map((v, j) => {
      const bl = o.blank && o.blank(i, j);
      const a = o.fill ? o.fill(i, j, v) : 0.06;
      const r = rect(sc, x + j * cw, y + i * ch, cw - 4, ch - 4, o.stroke || C.grid,
        { fill: bl ? "none" : hexA(o.fillColor || col, a), rx: 5, sw: 1.5, dash: bl ? "4 4" : "" });
      const t = L(sc, bl ? "–" : fmt(v), x + j * cw + (cw - 4) / 2, y + i * ch + (ch - 4) / 2, o.size || 20, bl ? C.faint : col, { font: "mono" });
      return { r, t };
    }));
    const all = cells.flat().flatMap(c => [c.r, c.t]);
    return { cells, all, x, y, w: M[0].length * cw, h: M.length * ch, rows: cells.map(rw => rw.flatMap(c => [c.r, c.t])) };
  }
  function showGrid(g, t, d = 0.8, byRow = true) {
    if (byRow) g.rows.forEach((rw, i) => show(rw, t + i * d / g.rows.length, 0.3));
    else show(g.all, t, 0.4);
  }

  /* ---------------------------------------------------------------- the block map (s1, residual chapter) */
  function blockMap(sc, cx, o = {}) {
    const yB = o.yB ?? 790, yT = o.yT ?? 170, bw = o.bw ?? 250;
    const stream = line(sc, cx, yB, cx, yT, STR, 8);
    const mk = (y, name, color) => {
      const nb = box(sc, cx + 250, y + 50, bw, 58, C.dim, "RMSNorm", { size: 22, sw: 2 });
      const pb = box(sc, cx + 250, y - 40, bw, 70, color, name, { size: 26 });
      const out = arrow(sc, cx, y + 50, cx + 125 - 2, y + 50, C.dim, 3, 12);
      const up = arrow(sc, cx + 250, y + 20, cx + 250, y - 4, C.dim, 3, 12);
      const back = arrow(sc, cx + 125, y - 40, cx + 22, y - 40, color, 3, 12);
      const plus = S(sc.svg, "circle", { cx, cy: y - 40, r: 20 }, { fill: C.stage, stroke: color, strokeWidth: 3 });
      hide(plus);
      const pl = L(sc, "+", cx, y - 42, 32, color, { weight: 700 });
      return { nb, pb, out, up, back, plus, pl, all: [...nb.els, ...pb.els, ...ae(out), ...ae(up), ...ae(back), plus, pl] };
    };
    const a = mk(o.yA ?? 560, "attention", ATT), f = mk(o.yF ?? 300, "feed-forward", FFN);
    const inL = L(sc, "token vectors in", cx, yB + 28, 22, C.dim);
    const outL = L(sc, "to the next block", cx, yT - 26, 22, C.dim);
    const reveal = (t, d = 3) => {
      draw(stream, t, d * 0.3); fadeIn([inL, outL], t, 0.4, { dy: 0 });
      [a, f].forEach((p, i) => {
        const t0 = t + d * (0.25 + i * 0.35);
        drawArrow(p.out, t0, 0.3); fadeIn(p.nb.els, t0 + 0.15, 0.3, { dy: 0 }); drawArrow(p.up, t0 + 0.3, 0.2);
        fadeIn(p.pb.els, t0 + 0.4, 0.3, { dy: 0 }); drawArrow(p.back, t0 + 0.6, 0.3); show([p.plus, p.pl], t0 + 0.8, 0.3);
      });
    };
    return { stream, a, f, inL, outL, reveal, all: [stream, inL, outL, ...a.all, ...f.all] };
  }

  /* ---------------------------------------------------------------- 1 why divide by the square root */
  function scale(sc, N) {
    const F = N.F;
    title(sc, "Inside the transformer block", "s1");
    const part = chip(sc, "Part 4 · Math by hand", PK, { x: 800, y: 160, size: 26 });
    fadeIn(part, at("s1", 0.6), 0.4);
    const bm = blockMap(sc, 640, { yT: 250, yB: 800, yF: 400, yA: 640 });
    bm.reveal(frac("s1", 0.35), 3.2);
    const today = L(sc, "today: each part, by hand", 1240, 520, 26, PK, { weight: 600 });
    fadeIn(today, frac("s1", 0.8), 0.4);
    fadeOut([part, today, ...bm.all], at("s2", 0), 0.4);

    // s2: the score, then the division
    const f1 = L(sc, "score  =  q · k", 800, 330, 56, C.fg, { font: "serif" });
    const ep6 = L(sc, "episode 6", 800, 250, 22, C.dim);
    const f1b = L(sc, "score  =  q · k  /  √d", 800, 330, 56, C.fg, { font: "serif" });
    const dL = L(sc, "d = the number of values in each key", 800, 420, 26, PK);
    fadeIn([f1, ep6], at("s2", 0.3), 0.5);
    tl.to(f1, { autoAlpha: 0, duration: 0.3 }, frac("s2", 0.45));
    show(f1b, frac("s2", 0.45), 0.3);
    fadeIn(dL, frac("s2", 0.6), 0.4);
    fadeOut([f1b, ep6, dL], at("s3", 0), 0.4);

    // s3: a dot product adds d products; spread grows with sqrt(d)
    const q = N.block.x[0].slice(0, 4), kk = N.block.x[1].slice(0, 4);     // numbers from the toy block
    const qg = grid(sc, [q], 120, 200, 86, 54, { color: ATT, fmt: v => v.toFixed(1) });
    const kg = grid(sc, [kk], 120, 270, 86, 54, { color: EMB, fmt: v => v.toFixed(1) });
    const pg = grid(sc, [q.map((v, i) => v * kk[i])], 120, 360, 86, 54, { color: C.fg });
    const qL = L(sc, "q", 90, 225, 26, ATT, { weight: 700 }), kL = L(sc, "k", 90, 295, 26, EMB, { weight: 700 });
    const pL = L(sc, "×", 90, 385, 26, C.dim);
    const sum = q.reduce((s, v, i) => s + v * kk[i], 0);
    const sumL = L(sc, `sum = ${sum.toFixed(2)}: one product for each number`, 290, 460, 22, C.dim);
    show([...qg.all, qL], at("s3", 0.5), 0.4); show([...kg.all, kL], at("s3", 0.8), 0.4);
    showGrid(pg, frac("s3", 0.3), 0.8); show(pL, frac("s3", 0.3), 0.3);
    fadeIn(sumL, frac("s3", 0.42), 0.4);
    const ax = axes(sc, { x: 640, y: 200, w: 820, h: 440, xr: [0, 132], yr: [0, 13], xticks: [1, 16, 64, 128], yticks: [0, 4, 8, 12],
      grid: true, xlabel: "key size d", ylabel: "spread of q · k (random vectors)" });
    ax.show(frac("s3", 0.45), 0.6);
    const root = curve(sc, ax, v => Math.sqrt(v), 0, 132, { color: PK, width: 3 });
    const pts = N.spread.map(p => S(sc.svg, "circle", { cx: ax.X(p.d), cy: ax.Y(p.sd), r: 9 }, { fill: C.fg }));
    hide(pts);
    pts.forEach((p, i) => show(p, frac("s3", 0.55 + i * 0.06), 0.25));
    draw(root, frac("s3", 0.8), 0.8);
    const rootL = L(sc, "√d", ax.X(100), ax.Y(Math.sqrt(100)) - 34, 30, PK, { weight: 700, font: "serif" });
    fadeIn(rootL, frac("s3", 0.88), 0.3);

    // s4: d = 128
    const p128 = N.spread[N.spread.length - 1];
    const hl = S(sc.svg, "circle", { cx: ax.X(128), cy: ax.Y(p128.sd), r: 18 }, { fill: "none", stroke: PK, strokeWidth: 4 });
    hide(hl);
    const l128 = L(sc, `d = 128 (Llama 3 8B): spread ${p128.sd.toFixed(2)}`, ax.X(128), ax.Y(4.6), 24, PK, { anchor: "right", weight: 600 });
    show(hl, at("s4", 0.4), 0.3); pulse(hl, at("s4", 0.6), 1.3);
    fadeIn(l128, frac("s4", 0.45), 0.4);
    const typ = L(sc, `scores near ±${F.sp128.toFixed(0)}, not ±1`, 290, 560, 30, C.fg, { weight: 600 });
    fadeIn(typ, frac("s4", 0.6), 0.4);
    fadeOut([...qg.all, ...kg.all, ...pg.all, qL, kL, pL, sumL, ...ax.all, root, ...pts, rootL, hl, l128, typ], at("s5", 0), 0.4);

    // s5, s6: softmax over 16 keys, raw and divided
    const bars = (data, x0, color, lab, sub) => {
      const bw = 34, gap = 6, base = 640, hmax = 330;
      const bs = data.map((v, i) => {
        const h = Math.max(1.5, v * hmax);
        const b = S(sc.svg, "rect", { x: x0 + i * (bw + gap), y: base - h, width: bw, height: h, rx: 3 }, { fill: color });
        hide(b);
        return b;
      });
      const bl = line(sc, x0 - 8, base, x0 + 16 * (bw + gap), base, C.grid, 2.5);
      const t = L(sc, lab, x0 + 8 * (bw + gap), 245, 28, color, { weight: 600 });
      const s = L(sc, sub, x0 + 8 * (bw + gap), 690, 22, C.dim);
      const mx = Math.max(...data), im = data.indexOf(mx);
      const top = L(sc, `${(mx * 100).toFixed(0)} %`, x0 + im * (bw + gap) + bw / 2, base - mx * hmax - 24, 22, color, { weight: 700 });
      return { bs, bl, t, s, top, all: [...bs, bl, t, s, top] };
    };
    const raw = bars(N.draw.raw, 130, C.red, "softmax(q · k)", "one query, 16 keys, d = 128");
    const scd = bars(N.draw.scaled, 870, C.green, "softmax(q · k / √d)", "the same query and keys");
    show([raw.bl, raw.t], at("s5", 0.2), 0.4);
    raw.bs.forEach((b, i) => show(b, at("s5", 0.6 + i * 0.05), 0.2));
    fadeIn([raw.top, raw.s], frac("s5", 0.45), 0.3);
    const avgR = L(sc, `average over many draws: top key ${N.sat.raw.top.toFixed(0)} %`, 450, 760, 24, C.red, { weight: 600 });
    fadeIn(avgR, frac("s5", 0.7), 0.4);
    const noG = L(sc, `${N.sat.raw.tiny.toFixed(0)} % of the keys get less than 0.1 %: almost no gradient`, 450, 800, 22, C.dim);
    fadeIn(noG, at("s6", 0.2), 0.4);
    show([scd.bl, scd.t], frac("s6", 0.4), 0.4);
    scd.bs.forEach((b, i) => show(b, frac("s6", 0.45) + i * 0.05, 0.2));
    fadeIn([scd.top, scd.s], frac("s6", 0.6), 0.3);
    const avgS = L(sc, `average: top key ${N.sat.scaled.top.toFixed(0)} %, every key gets some weight`, 1190, 760, 24, C.green, { weight: 600 });
    fadeIn(avgS, frac("s6", 0.7), 0.4);
  }

  /* ---------------------------------------------------------------- 2 many heads */
  function heads(sc, N) {
    const B = N.block, W = B.weights;
    title(sc, "Many heads", "h1");
    // h1: two heads, two ways to look at the same 4 tokens (the last row of each weight matrix)
    const tx = [360, 640, 920, 1200], ty = 560;
    const toks = tx.map((x, i) => box(sc, x, ty, 150, 70, C.fg, `token ${i + 1}`, { size: 24, sw: 2 }));
    fadeIn(toks.flatMap(t => t.els), at("h1", 0.3), 0.4, { stagger: 0.1 });
    const arcs = (w, col, up, t0) => w[3].map((v, j) => {
      const ly = up ? ty - 62 : ty + 62;
      if (j === 3) {                                   // token 4 also looks at itself
        const lb = L(sc, `self ${v.toFixed(2)}`, tx[3] + 120, ly, 20, col, { font: "mono", weight: 600 });
        fadeIn(lb, t0 + 0.6, 0.3, { dy: 0 });
        return [lb];
      }
      const x1 = tx[3], x2 = tx[j], hgt = 60 + (x1 - x2) * 0.33;
      const yy = up ? ty - 40 : ty + 40, cy = up ? yy - hgt : yy + hgt;
      const p = path(sc, `M${x1},${yy} Q${(x1 + x2) / 2},${cy} ${x2},${yy}`, col, 2 + v * 22);
      draw(p, t0 + j * 0.15, 0.5);
      const lb = L(sc, v.toFixed(2), x2 - 48, ly, 20, col, { font: "mono", weight: 600 });
      fadeIn(lb, t0 + j * 0.15 + 0.3, 0.3, { dy: 0 });
      return [p, lb];
    }).flat();
    const a1 = arcs(W[0], PK, true, frac("h1", 0.45)), a2 = arcs(W[1], ATT, false, frac("h1", 0.6));
    const l1 = L(sc, "head 1: what token 4 looks at", 1200, 250, 24, PK, { weight: 600 });
    const l2 = L(sc, "head 2", 1200, 800, 24, ATT, { weight: 600 });
    fadeIn(l1, frac("h1", 0.45), 0.3); fadeIn(l2, frac("h1", 0.6), 0.3);
    fadeOut([...toks.flatMap(t => t.els), ...a1, ...a2, l1, l2], at("h2", 0), 0.4);

    // h2: fused QKV: Wq, Wk and Wv slide together into one 8 x 24 matrix
    const QC = [ATT, EMB, C.green], qn = ["Wq", "Wk", "Wv"];
    const wx0 = [430, 700, 970], wx1 = [500, 700, 900], wy = 360, ws = 196;
    const wb = qn.map((n, i) => {
      const r = rect(sc, wx0[i] - ws / 2, wy - ws / 2, ws, ws, QC[i], { fill: hexA(QC[i], 0.14), rx: 4, sw: 3 });
      const t = L(sc, n, wx0[i], wy - 18, 34, QC[i], { weight: 700 });
      const u = L(sc, "8 × 8", wx0[i], wy + 26, 22, C.dim, { font: "mono" });
      fadeIn([r, t, u], at("h2", 0.3) + i * 0.25, 0.4, { dy: 0 });
      tl.to([r, t, u], { x: wx1[i] - wx0[i], duration: 0.8, ease: "power2.inOut" }, frac("h2", 0.55));
      return [r, t, u];
    });
    const fo = rect(sc, 400 - 8, wy - ws / 2 - 8, 600 + 16, ws + 16, PK, { fill: "none", sw: 4, rx: 8 });
    const foL = L(sc, `Wqkv: ${N.F.wqkv[0]} × ${N.F.wqkv[1]}, one matrix`, 700, wy + ws / 2 + 46, 28, PK, { weight: 700 });
    show(fo, frac("h2", 0.78), 0.4);
    fadeIn(foL, frac("h2", 0.8), 0.4);

    // hf: one product -> Q | K | V (4 x 24), then Q is cut into two heads of 4
    const eq = L(sc, `x (4 × 8)  ×  Wqkv (${N.F.wqkv[0]} × ${N.F.wqkv[1]})  =  QKV (${N.F.qkv[0]} × ${N.F.qkv[1]})`, 700, 640, 28, C.fg, { font: "mono" });
    fadeIn(eq, at("hf", 0.1), 0.4);
    const thirds = qn.map((n, i) => {
      const r = rect(sc, 400 + i * 200, 690, 196, 60, QC[i], { fill: hexA(QC[i], 0.3), rx: 4 });
      const t = L(sc, n.slice(1).toUpperCase(), 500 + i * 200, 720, 28, C.fg, { weight: 700 });
      show(r, at("hf", 0.6) + i * 0.15, 0.3); fadeIn(t, at("hf", 0.6) + i * 0.15, 0.3, { dy: 0 });
      return [r, t];
    });
    const chk = L(sc, `check: the same Q, K and V as three separate products (largest difference: ${N.F.fused_err === 0 ? "0" : N.F.fused_err.toExponential(1)})`, 700, 790, 22, C.dim);
    fadeIn(chk, at("hf", 1.2), 0.4);
    const tH = frac("hf", 0.5);
    fadeOut([...wb.flat(), fo, foL, eq, ...thirds.flat(), chk], tH, 0.4);
    const qg = grid(sc, B.Q, 420, 230, 92, 60, { fmt: v => v.toFixed(1), size: 21, fillColor: C.fg,
      fill: (i, j) => 0.06, color: C.fg });
    const qL = L(sc, "Q: 4 tokens × 8 numbers", 790, 190, 26, C.fg);
    showGrid(qg, tH + 0.3, 0.6);
    fadeIn(qL, tH + 0.3, 0.4);
    const cut = line(sc, 420 + 4 * 92 - 2, 215, 420 + 4 * 92 - 2, 230 + 4 * 60 + 10, C.fg, 3, "8 6");
    draw(cut, frac("hf", 0.7), 0.4);
    const h1b = rect(sc, 414, 222, 4 * 92 + 4, 4 * 60 + 6, PK, { fill: hexA(PK, 0.1), sw: 3 });
    const h2b = rect(sc, 414 + 4 * 92, 222, 4 * 92 + 4, 4 * 60 + 6, ATT, { fill: hexA(ATT, 0.1), sw: 3 });
    const h1L = L(sc, "head 1", 420 + 2 * 92, 500, 26, PK, { weight: 700 }), h2L = L(sc, "head 2", 420 + 6 * 92, 500, 26, ATT, { weight: 700 });
    show([h1b, h2b], frac("hf", 0.78), 0.4);
    fadeIn([h1L, h2L], frac("hf", 0.8), 0.4);
    const kv = L(sc, "K and V: the same cut", 790, 560, 24, C.dim);
    fadeIn(kv, frac("hf", 0.88), 0.4);
    fadeOut([...qg.all, qL, cut, h1b, h2b, h1L, h2L, kv], at("h3", 0), 0.4);

    // h3: each head: its own 4 x 4 weights (the mask leaves the upper right empty)
    const wg = W.map((w, h) => grid(sc, w, h ? 900 : 260, 250, 104, 76, {
      color: h ? ATT : PK, size: 22, fill: (i, j, v) => 0.08 + v * 0.55, fillColor: h ? ATT : PK, blank: (i, j) => j > i,
    }));
    const wl = ["head 1 weights", "head 2 weights"].map((t, h) => L(sc, t, (h ? 900 : 260) + 208, 210, 26, h ? ATT : PK, { weight: 600 }));
    const rl = [0, 1].map(h => L(sc, "row = token, column = the token it looks at", (h ? 900 : 260) + 208, 580, 18, C.dim));
    wg.forEach((g, h) => { showGrid(g, at("h3", 0.3 + h * 1.2), 1.0); fadeIn([wl[h], rl[h]], at("h3", 0.3 + h * 1.2), 0.4); });
    const same = L(sc, "each row adds to 1 · the same tokens, different weights", 800, 650, 24, C.fg);
    fadeIn(same, frac("h3", 0.7), 0.4);
    fadeOut([...wg.flatMap(g => g.all), ...wl, ...rl, same], at("h4", 0), 0.4);

    // h4: join and mix
    const bx = [
      box(sc, 230, 300, 150, 120, PK, "4 × 4", { sub: "head 1 out", size: 26 }),
      box(sc, 230, 470, 150, 120, ATT, "4 × 4", { sub: "head 2 out", size: 26 }),
      box(sc, 600, 385, 260, 120, C.fg, "4 × 8", { sub: "joined", size: 28 }),
      box(sc, 920, 385, 200, 160, C.dim, "× Wo", { sub: "8 × 8", size: 28 }),
      box(sc, 1270, 385, 260, 120, C.green, "4 × 8", { sub: "block output", size: 28 }),
    ];
    const ar = [arrow(sc, 310, 300, 466, 365, C.dim, 3, 12), arrow(sc, 310, 470, 466, 405, C.dim, 3, 12),
      arrow(sc, 734, 385, 816, 385, C.dim, 3, 12), arrow(sc, 1024, 385, 1136, 385, C.dim, 3, 12)];
    fadeIn([...bx[0].els, ...bx[1].els], at("h4", 0.2), 0.4);
    ar.slice(0, 2).forEach(a => drawArrow(a, at("h4", 0.6), 0.4));
    fadeIn(bx[2].els, at("h4", 0.9), 0.4);
    drawArrow(ar[2], frac("h4", 0.5), 0.3); fadeIn(bx[3].els, frac("h4", 0.55), 0.4);
    drawArrow(ar[3], frac("h4", 0.75), 0.3); fadeIn(bx[4].els, frac("h4", 0.8), 0.4);
    const o0 = grid(sc, [B.out0], 1270 - 4 * 64, 520, 64, 44, { color: C.green, size: 18 });
    const o0L = L(sc, "row 1 of the output", 1270, 596, 18, C.dim);
    show(o0.all, frac("h4", 0.9), 0.4); fadeIn(o0L, frac("h4", 0.9), 0.3);

    // h5, h6: key/value heads: multi-head 32, grouped-query 8 (Llama 3 8B), multi-query 1
    fadeOut([...bx.flatMap(x => x.els), ...ar.flatMap(ae), ...o0.all, o0L], at("h5", 0), 0.4);
    const nQ = N.F.heads, sq = 22, sg = 6, X0 = 330;
    const qx = i => X0 + i * (sq + sg) + sq / 2;
    const kvRow = (y, nKV, name, col, t0, tag) => {
      const per = nQ / nKV, els = [];
      for (let i = 0; i < nQ; i++) {
        const r = rect(sc, qx(i) - sq / 2, y - sq / 2, sq, sq, ATT, { fill: hexA(ATT, 0.45), rx: 3, sw: 1.5 });
        els.push(r);
      }
      const kvs = [], links = [];
      for (let g = 0; g < nKV; g++) {
        const cx = (qx(g * per) + qx(g * per + per - 1)) / 2;
        kvs.push(rect(sc, cx - sq / 2, y + 70 - sq / 2, sq, sq, EMB, { fill: hexA(EMB, 0.6), rx: 3, sw: 1.5 }));
        for (let i = g * per; i < (g + 1) * per; i++) links.push(line(sc, qx(i), y + sq / 2, cx, y + 70 - sq / 2, hexA(C.dim, 0.7), 1.5));
      }
      const nL = L(sc, name, X0 - 30, y + 35, 24, col, { anchor: "right", weight: 600 });
      const cL = L(sc, `${nKV} key/value head${nKV > 1 ? "s" : ""}`, X0 + nQ * (sq + sg) + 20, y + 35, 22, col, { anchor: "left", font: "mono" });
      show(els, t0, 0.4); show(links, t0 + 0.3, 0.4); show(kvs, t0 + 0.5, 0.4);
      fadeIn([nL, cL], t0 + 0.2, 0.4, { dy: 0 });
      const all = [...els, ...kvs, ...links, nL, cL];
      if (tag) { const tg = chip(sc, tag, PK, { x: X0 + nQ * (sq + sg) / 2, y: y - 46, size: 20 }); fadeIn(tg, t0 + 0.7, 0.4); all.push(tg); }
      return all;
    };
    const leg = L(sc, `blue: ${nQ} query heads · yellow: key/value heads`, 800, 170, 22, C.dim);
    fadeIn(leg, at("h5", 0.3), 0.4);
    kvRow(470, N.F.kv_heads, "grouped-query", PK, at("h5", 0.5), "Llama 3 8B · memory: episode 10");
    kvRow(260, nQ, "multi-head", C.fg, at("h6", 0.2));
    kvRow(680, 1, "multi-query", C.fg, frac("h6", 0.55));
  }

  /* ---------------------------------------------------------------- 3 rotary positions */
  function rope(sc, N) {
    const R = N.rope, hand = R.hand;
    title(sc, "Rotary positions", "p1");
    // p1: episode 6: token vector + position vector
    const tv = grid(sc, [N.block.x[0].slice(0, 4)], 300, 330, 80, 56, { color: C.fg, fmt: v => v.toFixed(1) });
    const ang = [1, 1 / 100];                                    // position 1, d = 4: 1 / 10000^(i/d) for i = 0, 2
    const pv = grid(sc, [[Math.sin(ang[0]), Math.cos(ang[0]), Math.sin(ang[1]), Math.cos(ang[1])]], 800, 330, 80, 56, { color: EMB, fmt: v => v.toFixed(2) });
    const plus = L(sc, "+", 740, 355, 44, C.dim);
    const tvL = L(sc, "token vector", 458, 290, 24, C.fg), pvL = L(sc, "position 1: sin, cos (episode 6)", 958, 290, 24, EMB);
    const ord = L(sc, "attention alone: no order", 800, 500, 30, C.dim);
    fadeIn(ord, at("p1", 0.3), 0.4);
    show([...tv.all, tvL], frac("p1", 0.5), 0.4); show(plus, frac("p1", 0.6), 0.3); show([...pv.all, pvL], frac("p1", 0.7), 0.4);
    const ex = L(sc, "first 4 numbers of a toy token", 458, 420, 18, C.dim);
    fadeIn(ex, frac("p1", 0.7), 0.3);
    fadeOut([...tv.all, ...pv.all, plus, tvL, pvL, ord, ex], at("p2", 0), 0.4);

    // p2: RoPE: cut q into pairs, turn each pair
    const vals = N.block.Q[0];                                   // the query of token 1 in the toy block
    const qg = grid(sc, [vals], 400, 250, 100, 60, { color: ATT, fmt: v => v.toFixed(1) });
    const qL = L(sc, "q", 370, 278, 28, ATT, { weight: 700 });
    show([...qg.all, qL], at("p2", 0.3), 0.4);
    const brs = [0, 1, 2, 3].map(i => {
      const x1 = 400 + i * 200, x2 = x1 + 196;
      const b = path(sc, `M${x1},322 L${x1},334 L${x2 - 4},334 L${x2 - 4},322`, PK, 3);
      draw(b, frac("p2", 0.45) + i * 0.15, 0.3);
      const c = S(sc.svg, "circle", { cx: x1 + 98, cy: 440, r: 52 }, { fill: "none", stroke: C.grid, strokeWidth: 2 });
      hide(c);
      const a = S(sc.svg, "line", { x1: x1 + 98, y1: 440, x2: x1 + 98 + 48, y2: 440 }, { stroke: PK, strokeWidth: 4, strokeLinecap: "round" });
      hide(a);
      show([c, a], frac("p2", 0.55) + i * 0.15, 0.3);
      tl.to(a, { rotation: -(40 + i * 25), svgOrigin: `${x1 + 98} 440`, duration: 1.2, ease: "power2.inOut" }, frac("p2", 0.7));
      return [b, c, a];
    }).flat();
    const pr = [0, 1, 2, 3].map(i => L(sc, `pair ${i + 1}`, 498 + i * 200, 525, 22, C.dim));
    fadeIn(pr, frac("p2", 0.6), 0.3);
    fadeOut([...qg.all, qL, ...brs, ...pr], at("p3", 0), 0.4);

    // p3, p4: one pair on a circle, step 30 degrees
    const cx = 520, cy = 470, rr = 230;
    const circ = S(sc.svg, "circle", { cx, cy, r: rr }, { fill: "none", stroke: C.grid, strokeWidth: 2.5 });
    const axh = line(sc, cx - rr - 20, cy, cx + rr + 20, cy, C.faint, 2), axv = line(sc, cx, cy - rr - 20, cx, cy + rr + 20, C.faint, 2);
    hide(circ);
    show([circ, axh, axv], at("p3", 0.2), 0.4);
    const vec = (col) => {
      const l = S(sc.svg, "line", { x1: cx, y1: cy, x2: cx + rr, y2: cy }, { stroke: col, strokeWidth: 6, strokeLinecap: "round" });
      const d = S(sc.svg, "circle", { cx: cx + rr, cy, r: 10 }, { fill: col });
      hide([l, d]);
      return [l, d];
    };
    const qv = vec(ATT), kv = vec(EMB);
    const rot = (els, deg, t, d = 1.2) => tl.to(els, { rotation: -deg, svgOrigin: `${cx} ${cy}`, duration: d, ease: "power2.inOut" }, t);
    show([...qv, ...kv], at("p3", 0.4), 0.3);
    const stepL = L(sc, `step: ${hand.deg}° for each position`, 1150, 230, 28, PK, { weight: 600 });
    fadeIn(stepL, at("p3", 0.4), 0.4);
    rot(qv, hand.angle_q1, frac("p3", 0.55));
    rot(kv, hand.angle_k1, frac("p3", 0.7));
    const qT = L(sc, `query at position 3 → 3 × ${hand.deg}° = ${hand.angle_q1}°`, 1150, 320, 26, ATT, { font: "mono" });
    const kT = L(sc, `key at position 1   → 1 × ${hand.deg}° = ${hand.angle_k1}°`, 1150, 370, 26, EMB, { font: "mono" });
    fadeIn(qT, frac("p3", 0.55), 0.4); fadeIn(kT, frac("p3", 0.72), 0.4);
    const arcD = (a0, a1) => {
      const r2 = 90, p = d => [cx + r2 * Math.cos(d * Math.PI / 180), cy - r2 * Math.sin(d * Math.PI / 180)];
      const [x0, y0] = p(a0), [x1, y1] = p(a1);
      return `M${x0},${y0} A${r2},${r2} 0 0 0 ${x1},${y1}`;
    };
    const arc = path(sc, arcD(hand.angle_k1, hand.angle_q1), PK, 5);
    draw(arc, at("p4", 0.3), 0.5);
    const scT = L(sc, `angle between: 60° · score = cos 60° = ${hand.s1.toFixed(2)}`, 1150, 450, 26, PK, { weight: 600 });
    fadeIn(scT, at("p4", 0.5), 0.4);
    // p4: positions 10 and 8
    tl.to(arc, { autoAlpha: 0, duration: 0.3 }, frac("p4", 0.45));
    rot(qv, hand.angle_q2, frac("p4", 0.48), 1.4);
    rot(kv, hand.angle_k2, frac("p4", 0.5), 1.4);
    swapText(qT, frac("p4", 0.5), `query at position 10 → ${hand.angle_q2}°`);
    swapText(kT, frac("p4", 0.52), `key at position 8    → ${hand.angle_k2}°`);
    const arc2 = path(sc, arcD(hand.angle_k2, hand.angle_q2), PK, 5);
    draw(arc2, frac("p4", 0.82), 0.4);
    pulse(scT, frac("p4", 0.88), 1.08);
    fadeOut([circ, axh, axv, ...qv, ...kv, arc2, stepL, qT, kT, scT], at("p5", 0), 0.4);

    // p5: table: RoPE vs added positions, 128 numbers, distance 2
    const ty0 = 270, cols = [480, 820, 1160];
    const hdr = [["positions", C.dim], ["RoPE score", PK], ["added positions", EMB]].map(([t, c], i) => L(sc, t, cols[i], ty0, 28, c, { weight: 600 }));
    const rows = R.pairs.map((pq, i) => [
      L(sc, `(${pq[0]}, ${pq[1]})`, cols[0], ty0 + 80 + i * 70, 28, C.fg, { font: "mono" }),
      L(sc, R.rope[i].toFixed(2), cols[1], ty0 + 80 + i * 70, 28, PK, { font: "mono" }),
      L(sc, R.added[i].toFixed(2), cols[2], ty0 + 80 + i * 70, 28, EMB, { font: "mono" }),
    ]);
    const sub = L(sc, "a query and a key of 128 numbers, always 2 tokens apart", 800, 200, 22, C.dim);
    fadeIn([...hdr, sub], at("p5", 0.2), 0.4);
    rows.forEach((rw, i) => fadeIn(rw.slice(0, 2), at("p5", 0.5 + i * 0.4), 0.3));
    rows.forEach((rw, i) => fadeIn(rw[2], frac("p5", 0.6) + i * 0.3, 0.3));
    const sm = L(sc, "same score: only the distance counts", cols[1], ty0 + 330, 22, PK);
    const ch = L(sc, "changes with the place", cols[2], ty0 + 330, 22, EMB);
    fadeIn(sm, frac("p5", 0.45), 0.3); fadeIn(ch, frac("p5", 0.85), 0.3);
    fadeOut([...hdr, sub, ...rows.flat(), sm, ch], at("p6", 0), 0.4);

    // p6: each pair turns at its own speed (8 positions)
    const D = R.dials, dx = 1100 / (D.length - 1);
    const dl = D.map((p, i) => {
      const x = 250 + i * dx, y = 470;
      const c = S(sc.svg, "circle", { cx: x, cy: y, r: 90 }, { fill: "none", stroke: C.grid, strokeWidth: 2.5 });
      const a = S(sc.svg, "line", { x1: x, y1: y, x2: x + 84, y2: y }, { stroke: PK, strokeWidth: 5, strokeLinecap: "round" });
      hide([c, a]);
      const n = L(sc, `pair ${p.pair}`, x, 330, 24, C.fg, { weight: 600 });
      const s = L(sc, p.deg >= 1 ? `${p.deg.toFixed(1)}° per token` : `${p.deg.toPrecision(2)}° per token`, x, 600, 20, C.dim, { font: "mono" });
      show([c, a], at("p6", 0.2 + i * 0.12), 0.3);
      fadeIn([n, s], at("p6", 0.2 + i * 0.12), 0.3);
      tl.to(a, { rotation: -p.deg * 8, svgOrigin: `${x} ${y}`, duration: dur("p6") * 0.55, ease: "none" }, frac("p6", 0.3));
      return [c, a, n, s];
    }).flat();
    const pos = L(sc, "8 positions", 800, 680, 24, C.dim);
    const pp = { v: 0 };
    tl.to(pp, { v: 8, duration: dur("p6") * 0.55, ease: "none", onUpdate: () => { pos.textContent = `position ${pp.v.toFixed(0)}`; } }, frac("p6", 0.3));
    fadeIn(pos, frac("p6", 0.3), 0.3);
    const slow = L(sc, `slowest pair: one turn in ${N.F.slow_m.toFixed(1)} million tokens · near tokens: fast pairs; far tokens: slow pairs`,
      800, 760, 22, PK);
    fadeIn(slow, frac("p6", 0.6), 0.4);
  }

  /* ---------------------------------------------------------------- 4 residual stream and norm */
  function residual(sc, N) {
    title(sc, "Residual stream and norm", "r1");
    const bm = blockMap(sc, 560, { yT: 200, yB: 800, yF: 360, yA: 620 });
    bm.reveal(at("r1", 0.3), 3.0);
    const sh = L(sc, "output = input + part(input)", 1240, 560, 26, STR, { font: "mono" });
    fadeIn(sh, frac("r1", 0.75), 0.4);
    // r2: the stream
    const st = L(sc, "residual stream", 400, 500, 30, STR, { weight: 700, anchor: "right" });
    fadeIn(st, at("r2", 0.2), 0.4);
    pulse(bm.a.plus, frac("r2", 0.55), 1.4); pulse(bm.f.plus, frac("r2", 0.7), 1.4);
    const sm = L(sc, "each part adds a small change", 1240, 610, 22, C.dim);
    fadeIn(sm, frac("r2", 0.55), 0.4);
    fadeOut([...bm.all, sh, st, sm], at("r3", 0), 0.4);

    // r3, r4: a gradient goes back through 32 layers
    const G = N.grad, nL = G.layers, x0 = 170, w = 34, gap = 6;
    const row = (y, col) => [...Array(nL)].map((_, i) => rect(sc, x0 + i * (w + gap), y - 22, w, 44, col, { fill: hexA(col, 0.12), rx: 4, sw: 1.5 }));
    const r1 = row(330, C.dim), r2 = row(620, STR);
    const lab1 = L(sc, `${nL} ReLU layers, no shortcuts`, 800, 250, 24, C.dim);
    const lab2 = L(sc, `${nL} ReLU layers with shortcuts`, 800, 530, 24, STR);
    const xe = x0 + nL * (w + gap);
    show(r1, at("r3", 0.3), 0.5); fadeIn(lab1, at("r3", 0.3), 0.4);
    const g1 = arrow(sc, xe + 60, 400, x0 - 10, 400, C.red, 6, 18);
    drawArrow(g1, frac("r3", 0.45), 1.6);
    tl.to(g1.line, { opacity: 0.3, duration: 1.2 }, frac("r3", 0.55));
    const gIn1 = L(sc, "gradient: 1", xe + 60, 440, 22, C.fg, { anchor: "right" });
    const exp = Math.floor(Math.log10(G.plain)), man = G.plain / Math.pow(10, exp);
    const sup = String(exp).split("").map(c => ({ "-": "⁻", 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹" }[c])).join("");
    const gOut1 = L(sc, `${man.toFixed(1)} × 10${sup}`, x0 - 20, 440, 28, C.red, { anchor: "left", weight: 700, font: "mono" });
    fadeIn(gIn1, frac("r3", 0.45), 0.3); fadeIn(gOut1, frac("r3", 0.85), 0.4);
    // r4
    show(r2, at("r4", 0.1), 0.4); fadeIn(lab2, at("r4", 0.1), 0.4);
    const byp = [...Array(nL)].map((_, i) => {
      const a0 = x0 + i * (w + gap) - 3, a1 = a0 + w + 6;
      return path(sc, `M${a0},${620 - 22} Q${(a0 + a1) / 2},${620 - 62} ${a1},${620 - 22}`, STR, 2.5);
    });
    show(byp, at("r4", 0.3), 0.6);
    const g2 = arrow(sc, xe + 60, 690, x0 - 10, 690, C.green, 6, 18);
    drawArrow(g2, at("r4", 0.4), 1.2);
    const gOut2 = L(sc, G.res.toFixed(2), x0 - 20, 730, 28, C.green, { anchor: "left", weight: 700, font: "mono" });
    fadeIn(gOut2, frac("r4", 0.6), 0.4);
    const toy = L(sc, "toy test: random weights, size 64", 1200, 800, 18, C.dim);
    fadeIn(toy, frac("r4", 0.6), 0.3);
    fadeOut([...r1, ...r2, lab1, lab2, ...ae(g1), ...ae(g2), gIn1, gOut1, gOut2, ...byp, toy], at("r5", 0), 0.4);

    // r5: LayerNorm by hand
    const nr = N.norm, X = nr.x, cw = 120, gx = 560;
    const xg = grid(sc, [X], gx, 200, cw, 60, { color: C.fg, fmt: v => v.toFixed(0), size: 26 });
    const xL = L(sc, "x", gx - 40, 228, 30, C.fg, { weight: 700 });
    show([...xg.all, xL], at("r5", 0.2), 0.4);
    const mL = L(sc, `mean = ${nr.mean.toFixed(0)}`, gx + 4 * cw + 40, 228, 24, EMB, { anchor: "left" });
    const dg = grid(sc, [X.map(v => v - nr.mean)], gx, 290, cw, 60, { color: EMB, fmt: v => v.toFixed(0), size: 26 });
    const dL = L(sc, "x − mean", gx - 30, 318, 22, EMB, { anchor: "right" });
    const sL = L(sc, `std = ${nr.std.toFixed(3)}`, gx + 4 * cw + 40, 318, 24, EMB, { anchor: "left" });
    const lg = grid(sc, [nr.layer], gx, 380, cw, 60, { color: ATT, size: 26 });
    const lL = L(sc, "LayerNorm", gx - 30, 408, 24, ATT, { anchor: "right", weight: 700 });
    fadeIn(mL, frac("r5", 0.45), 0.3);
    show([...dg.all, dL], frac("r5", 0.55), 0.4);
    fadeIn(sL, frac("r5", 0.72), 0.3);
    show([...lg.all, lL], frac("r5", 0.82), 0.4);

    // r6: RMSNorm by hand
    const sq = grid(sc, [X.map(v => v * v)], gx, 520, cw, 60, { color: C.dim, fmt: v => v.toFixed(0), size: 26 });
    const sqL = L(sc, "x²", gx - 30, 548, 24, C.dim, { anchor: "right" });
    const rL = L(sc, `rms = √((${X.map(v => v * v).join(" + ")}) / 4) = ${nr.rms.toFixed(3)}`, gx + 2 * cw, 625, 22, PK, { font: "mono" });
    const rg = grid(sc, [nr.rmsn], gx, 670, cw, 60, { color: PK, size: 26 });
    const rgL = L(sc, "RMSNorm", gx - 30, 698, 24, PK, { anchor: "right", weight: 700 });
    show([...sq.all, sqL], at("r6", 0.3), 0.4);
    fadeIn(rL, frac("r6", 0.3), 0.4);
    show([...rg.all, rgL], frac("r6", 0.55), 0.4);
    const ll = L(sc, "no mean: one step less · Llama uses RMSNorm", 800, 790, 24, PK, { weight: 600 });
    fadeIn(ll, frac("r6", 0.7), 0.4);
  }

  /* ---------------------------------------------------------------- 5 feed-forward and the parameter count */
  function ffn(sc, N) {
    const Cn = N.count, Fh = N.ffn;
    title(sc, "Feed-forward and the parameter count", "f1");
    // f1: each token alone
    const tx = [380, 650, 920, 1190];
    const tk = tx.map((x, i) => box(sc, x, 300, 150, 60, C.fg, `token ${i + 1}`, { size: 22, sw: 2 }));
    const fb = tx.map(x => box(sc, x, 470, 190, 80, FFN, "feed-forward", { size: 22 }));
    const ar = tx.map(x => arrow(sc, x, 332, x, 428, C.dim, 3, 12));
    fadeIn(tk.flatMap(b => b.els), at("f1", 0.2), 0.4);
    ar.forEach(a => drawArrow(a, frac("f1", 0.4), 0.3));
    fadeIn(fb.flatMap(b => b.els), frac("f1", 0.45), 0.4);
    const same = L(sc, "the same weights, one token at a time: no mixing", 800, 590, 24, C.dim);
    fadeIn(same, frac("f1", 0.6), 0.4);
    fadeOut([...tk.flatMap(b => b.els), ...fb.flatMap(b => b.els), ...ar.flatMap(ae), same], at("f2", 0), 0.4);

    // f2: larger, then smaller
    const sx = 1050 / Cn.ffn;
    const bar = (y, n, col, t) => {
      const w = n * sx, r = rect(sc, 800 - w / 2, y - 26, w, 52, col, { fill: hexA(col, 0.25) });
      const l = L(sc, k(n), 800, y, 26, C.fg, { weight: 600, font: "mono" });
      show(r, t, 0.4); fadeIn(l, t + 0.1, 0.3, { dy: 0 });
      return [r, l];
    };
    const b1 = bar(260, Cn.d, ATT, frac("f2", 0.2)), b2 = bar(420, Cn.ffn, FFN, frac("f2", 0.45)), b3 = bar(580, Cn.d, ATT, frac("f2", 0.65));
    const xL = L(sc, `× ${(Cn.ffn / Cn.d).toFixed(1)}`, 1380, 340, 26, FFN, { weight: 700 }), yL = L(sc, "back to d", 1380, 500, 22, C.dim);
    fadeIn(xL, frac("f2", 0.48), 0.3); fadeIn(yL, frac("f2", 0.68), 0.3);
    const cap = L(sc, "Llama 3 8B, numbers in each token vector", 800, 680, 22, C.dim);
    fadeIn(cap, frac("f2", 0.3), 0.3);
    fadeOut([...b1, ...b2, ...b3, xL, yL, cap], at("f3", 0), 0.4);

    // f3: SwiGLU by hand: x -> W1 x -> SiLU = gate; W3 x = up; gate * up; W2 -> out
    const col = (vals, x, color, lab, t, o = {}) => {
      const g = grid(sc, vals.map(v => [v]), x - 55, o.y ?? 300, 110, 54, { color, size: 21, fmt: o.fmt || (v => (Number.isInteger(v) ? v.toFixed(0) : v.toFixed(2))) });
      const l = L(sc, lab, x, (o.y ?? 300) - 30, 21, color, { weight: 600 });
      showGrid(g, t, 0.5); fadeIn(l, t, 0.3, { dy: 0 });
      return [...g.all, l];
    };
    const cx = [150, 340, 560, 780, 1010, 1270];
    const e1 = col(Fh.x, cx[0], C.fg, "x", at("f3", 0.2), { y: 380 });
    const e2 = col(Fh.a, cx[1], C.dim, "W1 x", at("f3", 0.8));
    const e3 = col(Fh.gate, cx[2], PK, "gate = SiLU", frac("f3", 0.3));
    const e4 = col(Fh.up, cx[3], EMB, "up = W3 x", frac("f3", 0.55));
    const e5 = col(Fh.h, cx[4], FFN, "gate × up", frac("f3", 0.72));
    const e6 = col(Fh.out, cx[5], C.green, "out = W2 (·)", frac("f3", 0.88), { y: 380 });
    const def = L(sc, "SiLU(a) = a × sigmoid(a)", cx[2], 560, 22, PK, { font: "mono" });
    fadeIn(def, frac("f3", 0.32), 0.3);
    const shapes = L(sc, "toy: 2 → 4 → 2, whole-number weights (check it on paper)", 800, 650, 22, C.dim);
    fadeIn(shapes, frac("f3", 0.4), 0.3);
    fadeOut([...e1, ...e2, ...e3, ...e4, ...e5, ...e6, def, shapes], at("f4", 0), 0.4);

    // f4: one layer, bars to scale
    const items = [...Object.entries(Cn.attn).map(([n, v]) => [n, v, ATT]), ...Object.entries(Cn.mlp).map(([n, v]) => [n, v, FFN])];
    const mx = Math.max(...items.map(i => i[1])), bw = 760 / mx;
    const rowsE = items.map(([n, v, c], i) => {
      const y = 200 + i * 62;
      const lb = L(sc, n, 360, y, 22, c, { anchor: "right", font: "mono" });
      const r = rect(sc, 380, y - 20, v * bw, 40, c, { fill: hexA(c, 0.3), rx: 4 });
      const vl = L(sc, k(v), 400 + v * bw, y, 22, C.fg, { anchor: "left", font: "mono" });
      const t = at("f4", 0.3) + i * 0.3;
      fadeIn(lb, t, 0.3, { dy: 0 }); show(r, t, 0.3); fadeIn(vl, t + 0.1, 0.3, { dy: 0 });
      return [lb, r, vl];
    });
    const sa = L(sc, `attention: ${(N.F.attn_m).toFixed(1)} million`, 1290, 260, 26, ATT, { weight: 700 });
    const sf = L(sc, `feed-forward: ${(N.F.mlp_m).toFixed(1)} million`, 760, 630, 26, FFN, { weight: 700 });
    fadeIn(sa, frac("f4", 0.5), 0.4); fadeIn(sf, frac("f4", 0.8), 0.4);
    const kvn = L(sc, `Wk and Wv are small: 8 key/value heads (episode 10), ${k(Cn.kv)} numbers`, 800, 700, 20, C.dim);
    fadeIn(kvn, frac("f4", 0.6), 0.3);
    fadeOut([...rowsE.flat(), sa, sf, kvn], at("f5", 0), 0.4);

    // f5: the whole model
    const lines = [
      [`${Cn.layers} layers × ${k(Cn.layer)}`, Cn.layers * Cn.layer, C.fg],
      [`embeddings: ${k(Cn.vocab)} tokens × ${k(Cn.d)}`, Cn.emb, EMB],
      ["output layer (not shared)", Cn.emb, EMB],
      ["final norm", Cn.d, C.dim],
    ];
    const lE = lines.map(([t, v, c], i) => {
      const y = 230 + i * 80;
      const a = L(sc, t, 260, y, 28, c, { anchor: "left" });
      const b = L(sc, k(v), 1340, y, 28, c, { anchor: "right", font: "mono" });
      const tt = i === 0 ? at("f5", 0.3) : frac("f5", 0.35 + i * 0.1);
      fadeIn([a, b], tt, 0.4, { dy: 0 });
      return [a, b];
    });
    const sep = line(sc, 260, 550, 1340, 550, C.grid, 2.5);
    show(sep, frac("f5", 0.75), 0.3);
    const tot = L(sc, "total", 260, 600, 34, PK, { anchor: "left", weight: 700 });
    const totN = L(sc, k(0), 1340, 600, 34, PK, { anchor: "right", weight: 700, font: "mono" });
    fadeIn([tot, totN], frac("f5", 0.78), 0.3, { dy: 0 });
    counter(totN, frac("f5", 0.78), 0, Cn.total, 1.4, v => k(v));
    const bil = L(sc, `= ${N.F.total_b.toFixed(2)} billion`, 1340, 660, 26, PK, { anchor: "right" });
    fadeIn(bil, frac("f5", 0.95), 0.3);
    fadeOut([...lE.flat(), sep, tot, totN, bil], at("f6", 0), 0.4);

    // f6: where the parameters sit
    const sh = Cn.share, X0 = 200, Wt = 1200, y6 = 380;
    const segs = [["feed-forward", sh.ffn, FFN], ["attention", sh.attn, ATT], ["embeddings + output", sh.emb_out, EMB]];
    let xx = X0;
    const sE = segs.map(([n, p, c], i) => {
      const w = Wt * p / 100, r = rect(sc, xx, y6 - 60, w - 3, 120, c, { fill: hexA(c, 0.35), rx: 6 });
      const pl = L(sc, `${p.toFixed(1)} %`, xx + w / 2, y6, i ? 24 : 34, C.fg, { weight: 700 });
      const nl = L(sc, n, xx + w / 2, y6 + (i === 2 ? 130 : 95), 22, c, { weight: 600 });
      const t = frac("f6", 0.1 + i * 0.25);
      show(r, t, 0.4); fadeIn([pl, nl], t + 0.1, 0.3);
      xx += w;
      return [r, pl, nl];
    });
    const nn = L(sc, `norms: ${sh.norms.toFixed(3)} %`, 800, 620, 20, C.dim);
    fadeIn(nn, frac("f6", 0.8), 0.3);

    // f7: next episode
    fadeOut([...sE.flat(), nn], at("f7", 0), 0.4);
    const nx = DATA.series.find(s => s.id === "ep20") || { n: 20, title: "Loss, evals and context" };
    const card = rect(sc, 500, 300, 600, 220, PK, { fill: hexA(PK, 0.06), dash: "10 8", sw: 3, rx: 14 });
    const cn = L(sc, `Episode ${nx.n} · next`, 800, 350, 24, C.dim, { font: "mono" });
    const ct = L(sc, nx.title, 800, 420, 40, C.fg, { weight: 600 });
    const cs = L(sc, "loss · perplexity · KL · BLEU / ROUGE · context cost", 800, 480, 22, PK);
    show(card, at("f7", 0.3), 0.4);
    fadeIn([cn, ct], at("f7", 0.5), 0.4); fadeIn(cs, frac("f7", 0.5), 0.4);
  }

  return { scale, heads, rope, residual, ffn };
})();
