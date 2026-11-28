/* Episode 22 - Network shapes. Contract: OUTLINE.md. N = episodes/ep22.py nums(). */
SCENES_BY_EP.ep22 = (() => {
  const hide = els => gsap.set(els, { autoAlpha: 0 });
  const ae = a => [a.line, a.tip];
  const PK = C.pink || "#ee82c6";
  const fx = (v, n = 2) => (typeof v === "number" ? (v < 0 ? "−" : "") + Math.abs(v).toFixed(n) : String(v));
  function title(sc, text, key) {
    const e = H(sc, text, { y: 78, size: 56, font: "serif", weight: 600 });
    write(e, at(key, 0.1), 1.0);
    return e;
  }
  function L(sc, text, x, y, size, color, o = {}) { return H(sc, text, Object.assign({ x, y, size: size || 24, color: color || C.fg }, o)); }
  function rect(sc, x, y, w, h, color, o = {}) {
    const r = S(sc.svg, "rect", { x, y, width: w, height: h, rx: o.rx ?? 8 },
      { fill: o.fill === undefined ? hexA(color, 0.12) : o.fill, stroke: o.stroke ?? color, strokeWidth: o.sw ?? 2.5, strokeDasharray: o.dash || "" });
    hide(r);
    return r;
  }
  function line(sc, x1, y1, x2, y2, color, w = 2, dash = "") {
    const l = S(sc.svg, "line", { x1, y1, x2, y2 }, { stroke: color, strokeWidth: w, strokeDasharray: dash, strokeLinecap: "round" });
    hide(l);
    return l;
  }
  function circ(sc, cx, cy, r, color, o = {}) {
    const c = S(sc.svg, "circle", { cx, cy, r }, { fill: o.fill ?? hexA(color, 0.2), stroke: color, strokeWidth: o.sw ?? 2.5 });
    hide(c);
    return c;
  }
  /* a grid of numbers: top-left (x0, y0), square cells of size cs */
  function grid(sc, M, x0, y0, cs, color, o = {}) {
    const ch = o.ch || cs, size = o.size || Math.round(Math.min(cs, ch) * 0.36);
    const cells = M.map((row, i) => row.map((v, j) => {
      const x = x0 + j * cs, y = y0 + i * ch;
      const r = rect(sc, x + 3, y + 3, cs - 6, ch - 6, color, { rx: 6, sw: 2, fill: hexA(color, o.fill ?? 0.08) });
      const t = o.empty ? null : L(sc, (o.txt || fx)(v), x + cs / 2, y + ch / 2, size, o.color || C.fg, { font: "mono", weight: 600 });
      return { r, t, cx: x + cs / 2, cy: y + ch / 2 };
    }));
    const flat = cells.flat();
    return {
      cells, x0, y0, cs, ch, w: M[0].length * cs, h: M.length * ch,
      rects: flat.map(c => c.r), texts: flat.map(c => c.t).filter(Boolean),
      all: [...flat.map(c => c.r), ...flat.map(c => c.t).filter(Boolean)],
    };
  }
  function showGrid(g, t, d = 0.4) {
    show(g.rects, t, d);
    if (g.texts.length) fadeIn(g.texts, t + 0.1, d, { dy: 0, stagger: 0.02 });
  }

  /* ---------------------------------------------------------------- 1 encoder, decoder, autoencoder */
  function autoenc(sc, N) {
    const A = N.ae;
    // a1: the episode opens
    const big = L(sc, "Network shapes", 800, 360, 66, C.fg, { font: "serif", weight: 600 });
    const part = chip(sc, "Part 4 · Math by hand", PK, { x: 800, y: 250, size: 28 });
    const shapes = ["autoencoder", "two towers", "cross attention", "one body, many heads", "GAN"]
      .map(t => chip(sc, t, PK, { y: 520, size: 28 }));
    rowLayout(shapes, 800, 22);
    const sub = L(sc, "each shape is a few matrix products", 800, 630, 28, C.dim);
    fadeIn(part, at("a1", 0.2), 0.4);
    write(big, at("a1", 0.5), 1.1);
    shapes.forEach((c, i) => fadeIn(c, frac("a1", 0.45 + i * 0.09), 0.4));
    fadeIn(sub, frac("a1", 0.88), 0.4);
    fadeOut([big, part, ...shapes, sub], at("a2", 0), 0.4);

    // a2: shrink, then expand
    const ttl = title(sc, "Encoder, decoder, autoencoder", "a2");
    const cols = [{ x: 500, n: 4 }, { x: 800, n: 2 }, { x: 1100, n: 4 }];
    const yy = (n, i) => 420 + (i - (n - 1) / 2) * 82;
    const enc = S(sc.svg, "polygon", { points: `500,${yy(4, 0) - 40} 800,${yy(2, 0) - 40} 800,${yy(2, 1) + 40} 500,${yy(4, 3) + 40}` },
      { fill: hexA(C.blue, 0.1), stroke: "none" });
    const dec = S(sc.svg, "polygon", { points: `800,${yy(2, 0) - 40} 1100,${yy(4, 0) - 40} 1100,${yy(4, 3) + 40} 800,${yy(2, 1) + 40}` },
      { fill: hexA(C.green, 0.1), stroke: "none" });
    hide([enc, dec]);
    const links = [];
    [[0, 1], [1, 2]].forEach(([a, b]) => {
      for (let i = 0; i < cols[a].n; i++) for (let j = 0; j < cols[b].n; j++)
        links.push(line(sc, cols[a].x, yy(cols[a].n, i), cols[b].x, yy(cols[b].n, j), C.grid, 1.5));
    });
    const nodes = cols.map((c, k) => Array.from({ length: c.n }, (_, i) =>
      circ(sc, c.x, yy(c.n, i), 22, [C.blue, PK, C.green][k], { fill: C.stage })));
    const lEnc = L(sc, "encoder: 4 → 2", 650, 640, 28, C.blue, { weight: 600 });
    const lDec = L(sc, "decoder: 2 → 4", 950, 640, 28, C.green, { weight: 600 });
    const lCode = L(sc, "code", 800, 300, 26, PK, { weight: 600 });
    show([enc, ...links.slice(0, 8)], at("a2", 0.3), 0.5);
    show(nodes[0], at("a2", 0.2), 0.4);
    show(nodes[1], at("a2", 0.6), 0.4);
    fadeIn([lEnc, lCode], at("a2", 0.7), 0.4, { dy: 0 });
    show([dec, ...links.slice(8)], frac("a2", 0.55), 0.5);
    show(nodes[2], frac("a2", 0.6), 0.4);
    fadeIn(lDec, frac("a2", 0.65), 0.4, { dy: 0 });
    const diag = [enc, dec, ...links, ...nodes.flat(), lEnc, lDec, lCode];

    // a3: one point, by hand
    tl.to(diag, { autoAlpha: 0, duration: 0.4 }, at("a3", 0));
    const cs = 92, y0 = 220;
    const gx = grid(sc, [A.x], 150, y0, cs, C.blue, { size: 26 });
    const gz = grid(sc, [A.z], 640, y0, cs, PK, { size: 26 });
    const gr = grid(sc, [A.xr], 1000, y0, cs, C.green, { size: 26 });
    const tx = L(sc, "x  (4 numbers)", 150 + gx.w / 2, y0 - 26, 22, C.blue);
    const tz = L(sc, "code  (2)", 640 + gz.w / 2, y0 - 26, 22, PK);
    const tr = L(sc, "rebuilt  (4)", 1000 + gr.w / 2, y0 - 26, 22, C.green);
    const a1 = arrow(sc, 528, y0 + cs / 2, 626, y0 + cs / 2, C.blue, 4, 14);
    const a2 = arrow(sc, 832, y0 + cs / 2, 986, y0 + cs / 2, C.green, 4, 14);
    const la1 = L(sc, "× We", 577, y0 + cs / 2 - 28, 20, C.blue, { font: "mono" });
    const la2 = L(sc, "× Wd", 909, y0 + cs / 2 - 28, 20, C.green, { font: "mono" });
    showGrid(gx, at("a3", 0.2));
    fadeIn(tx, at("a3", 0.2), 0.3, { dy: 0 });
    drawArrow(a1, frac("a3", 0.3), 0.4);
    fadeIn(la1, frac("a3", 0.3), 0.3, { dy: 0 });
    showGrid(gz, frac("a3", 0.4));
    fadeIn(tz, frac("a3", 0.4), 0.3, { dy: 0 });
    drawArrow(a2, frac("a3", 0.65), 0.4);
    fadeIn(la2, frac("a3", 0.65), 0.3, { dy: 0 });
    showGrid(gr, frac("a3", 0.75));
    fadeIn(tr, frac("a3", 0.75), 0.3, { dy: 0 });

    // a4: the reconstruction loss
    const gd = grid(sc, [A.d], 1000, 400, cs, C.orange, { size: 24, txt: v => fx(v, 3) });
    const gq = grid(sc, [A.sq], 1000, 520, cs, C.yellow, { size: 22, txt: v => fx(v, 4) });
    const ld = L(sc, "rebuilt − x", 980, 400 + cs / 2, 24, C.orange, { anchor: "right" });
    const lq = L(sc, "squared", 980, 520 + cs / 2, 24, C.yellow, { anchor: "right" });
    const lm = L(sc, `mean of the 4 squares = ${fx(A.loss, 4)}`, 1000 + gr.w / 2, 680, 30, C.yellow, { weight: 600 });
    const fm = L(sc, "loss = mean of (rebuilt − x)²", 420, 520, 32, C.fg, { font: "serif" });
    fadeIn(fm, at("a4", 0.2), 0.4);
    showGrid(gd, at("a4", 0.5));
    fadeIn(ld, at("a4", 0.5), 0.3, { dy: 0 });
    showGrid(gq, frac("a4", 0.5));
    fadeIn(lq, frac("a4", 0.5), 0.3, { dy: 0 });
    fadeIn(lm, frac("a4", 0.78), 0.4);
    const p4 = [...gx.all, ...gz.all, ...gr.all, tx, tz, tr, ...ae(a1), ...ae(a2), la1, la2, ...gd.all, ...gq.all, ld, lq, lm, fm];
    fadeOut(p4, at("a5", 0), 0.4);

    // a5: code of 2 vs code of 1 (mean over all points)
    const note = L(sc, "200 points · 4 numbers each · made from only 2 hidden directions", 800, 200, 24, C.dim);
    const bars = [["before training", A.start, C.dim], ["code of 1, trained", A.loss1, C.red], ["code of 2, trained", A.loss2, C.green]];
    const bx = 560, bw = 660, vmax = Math.max(...bars.map(b => b[1]));
    const bEls = bars.map(([name, v, col], i) => {
      const y = 320 + i * 130;
      const lab = L(sc, name, bx - 24, y, 26, C.fg, { anchor: "right" });
      const w = Math.max(4, v / vmax * bw);
      const r = S(sc.svg, "rect", { x: bx, y: y - 30, width: w, height: 60, rx: 6 }, { fill: hexA(col, 0.6), stroke: col, strokeWidth: 2 });
      gsap.set(r, { autoAlpha: 0, scaleX: 0, transformOrigin: "left center" });
      const val = L(sc, `mean loss ${fx(v, v < 0.01 ? 4 : 2)}`, bx + w + 18, y, 26, col, { anchor: "left", font: "mono", weight: 600 });
      return { lab, r, val, i };
    });
    fadeIn(note, at("a5", 0.1), 0.4);
    const tB = [at("a5", 0.2), frac("a5", 0.62), frac("a5", 0.3)];
    bEls.forEach(b => {
      fadeIn(b.lab, tB[b.i], 0.3, { dy: 0 });
      tl.to(b.r, { autoAlpha: 1, scaleX: 1, duration: 0.6 }, tB[b.i]);
      fadeIn(b.val, tB[b.i] + 0.4, 0.3, { dy: 0 });
    });
    const ratio = L(sc, `code of 1 ÷ code of 2 ≈ ${Math.round(A.loss1 / A.loss2 / 100) * 100}×`, 800, 720, 30, C.yellow, { weight: 600 });
    fadeIn(ratio, frac("a5", 0.85), 0.4);
    fadeOut([note, ratio, ...bEls.flatMap(b => [b.lab, b.r, b.val])], at("a6", 0), 0.4);

    // a6: each half alone
    const bE = box(sc, 470, 430, 560, 220, C.blue, "encoder alone", { size: 32, sub: "data → a short vector (an embedding)", subSize: 24 });
    const bD = box(sc, 1130, 430, 560, 220, C.green, "decoder alone", { size: 32, sub: "a code → new data", subSize: 24 });
    const keep = L(sc, "the code keeps only what the data needs", 800, 640, 30, PK, { weight: 600 });
    fadeIn(keep, at("a6", 0.2), 0.4);
    fadeIn(bE.els, frac("a6", 0.4), 0.5, { dy: 0 });
    fadeIn(bD.els, frac("a6", 0.68), 0.5, { dy: 0 });
  }

  /* ---------------------------------------------------------------- 2 two towers */
  function towers(sc, N) {
    const T = N.tt;
    const ttl = title(sc, "Two towers", "t1");
    // t1: the two towers
    const q = chip(sc, `“${T.pairs[0][0]}”`, C.blue, { x: 360, y: 230, size: 28 });
    const d = chip(sc, `“${T.pairs[0][1]}”`, C.yellow, { x: 1240, y: 230, size: 28 });
    const bq = box(sc, 360, 400, 360, 130, C.blue, "query tower", { size: 30, sub: "words × Wq, length 1", subSize: 20 });
    const bd = box(sc, 1240, 400, 360, 130, C.yellow, "document tower", { size: 30, sub: "words × Wd, length 1", subSize: 20 });
    const vq = chip(sc, "q", C.blue, { x: 360, y: 570, size: 32, font: "mono" });
    const vd = chip(sc, "d", C.yellow, { x: 1240, y: 570, size: 32, font: "mono" });
    const arr = [arrow(sc, 360, 258, 360, 330, C.blue, 3, 12), arrow(sc, 360, 468, 360, 545, C.blue, 3, 12),
      arrow(sc, 1240, 258, 1240, 330, C.yellow, 3, 12), arrow(sc, 1240, 468, 1240, 545, C.yellow, 3, 12)];
    fadeIn(q, at("t1", 0.2), 0.4);
    drawArrow(arr[0], at("t1", 0.5), 0.3);
    fadeIn(bq.els, at("t1", 0.7), 0.4, { dy: 0 });
    drawArrow(arr[1], frac("t1", 0.3), 0.3);
    fadeIn(vq, frac("t1", 0.35), 0.3);
    fadeIn(d, frac("t1", 0.4), 0.4);
    drawArrow(arr[2], frac("t1", 0.45), 0.3);
    fadeIn(bd.els, frac("t1", 0.5), 0.4, { dy: 0 });
    drawArrow(arr[3], frac("t1", 0.6), 0.3);
    fadeIn(vd, frac("t1", 0.65), 0.3);
    // t2: the score
    const sc1 = L(sc, "score = q · d = cos θ", 800, 570, 36, C.fg, { font: "serif", weight: 600 });
    const lk = [arrow(sc, 410, 570, 650, 570, C.dim, 2.5, 12), arrow(sc, 1190, 570, 950, 570, C.dim, 2.5, 12)];
    const no = L(sc, "words in common between each query and its document: 0, 0, 0, 0", 800, 700, 24, C.orange);
    fadeIn(sc1, at("t2", 0.2), 0.4);
    lk.forEach(a => drawArrow(a, at("t2", 0.1), 0.4));
    fadeIn(no, frac("t2", 0.55), 0.4);
    fadeOut([q, d, ...bq.els, ...bd.els, vq, vd, ...arr.flatMap(ae), sc1, ...lk.flatMap(ae), no], at("t3", 0), 0.4);

    // t3: the batch score matrix (before training)
    const cs = 96, gx0 = 470, gy0 = 236;
    const g = grid(sc, T.S0, gx0, gy0, cs, C.blue, { size: 26 });
    const rl = T.pairs.map((p, i) => L(sc, p[0], gx0 - 16, gy0 + i * cs + cs / 2, 22, C.blue, { anchor: "right" }));
    const cl = T.pairs.map((p, j) => L(sc, `doc ${j + 1}`, gx0 + j * cs + cs / 2, gy0 - 22, 20, C.yellow));
    const legend = [L(sc, T.pairs.slice(0, 2).map((p, j) => `doc ${j + 1}: ${p[1]}`).join("   ·   "), gx0 + 2 * cs, 676, 19, C.dim),
      L(sc, T.pairs.slice(2).map((p, j) => `doc ${j + 3}: ${p[1]}`).join("   ·   "), gx0 + 2 * cs, 704, 19, C.dim)];
    const diagR = [0, 1, 2, 3].map(i => rect(sc, gx0 + i * cs + 2, gy0 + i * cs + 2, cs - 4, cs - 4, C.green, { fill: "none", sw: 4 }));
    const dl = L(sc, "diagonal = the correct pair", gx0 + 2 * cs, gy0 + 4 * cs + 22, 20, C.green);
    const wrongL = L(sc, "the rest of the row: wrong answers", gx0 + 2 * cs, 744, 20, C.red);
    const tag = L(sc, "before training", gx0 + 2 * cs, 158, 22, C.dim);
    showGrid(g, at("t3", 0.2));
    fadeIn([...rl, ...cl, tag], at("t3", 0.3), 0.4, { dy: 0 });
    fadeIn(legend, at("t3", 0.6), 0.4, { dy: 0 });
    show(diagR, frac("t3", 0.45), 0.4);
    fadeIn(dl, frac("t3", 0.5), 0.3, { dy: 0 });
    fadeIn(wrongL, frac("t3", 0.75), 0.3, { dy: 0 });

    // t4: row 1 by hand
    const rx0 = 1070, rc = 112;
    const rowG = [T.row0.cos, T.row0.lg, T.row0.p].map((v, k) =>
      grid(sc, [v], rx0, 230 + k * 110, rc, [C.blue, C.dim, C.yellow][k], { ch: 80, size: 24, txt: x => fx(x, [2, 1, 3][k]) }));
    const rlab = ["cos", `÷ ${T.tau}`, "softmax"].map((t, k) => L(sc, t, rx0 - 14, 270 + k * 110, 22, C.fg, { anchor: "right" }));
    const rT = L(sc, "row 1", rx0 + 2 * rc, 190, 22, C.blue, { weight: 600 });
    const rowHi = rect(sc, gx0 - 2, gy0 - 2, 4 * cs + 4, cs + 4, C.yellow, { fill: "none", sw: 4 });
    const pHi = rect(sc, rx0, 230 + 220, rc, 80, C.green, { fill: "none", sw: 4 });
    const lossT = L(sc, `loss = −ln ${fx(T.row0.p[0], 3)} = ${fx(T.row0.loss, 2)}`, rx0 + 2 * rc, 600, 30, C.yellow, { font: "mono", weight: 600 });
    show(rowHi, at("t4", 0.1), 0.3);
    fadeIn(rT, at("t4", 0.1), 0.3, { dy: 0 });
    rowG.forEach((gg, k) => { showGrid(gg, frac("t4", 0.1 + k * 0.2)); fadeIn(rlab[k], frac("t4", 0.1 + k * 0.2), 0.3, { dy: 0 }); });
    show(pHi, frac("t4", 0.72), 0.3);
    fadeIn(lossT, frac("t4", 0.78), 0.4);

    // t5: after 25 steps
    const t5 = frac("t5", 0.5);
    swapText(tag, t5, `after ${T.steps} steps`);
    g.cells.forEach((row, i) => row.forEach((c, j) => swapText(c.t, t5, fx(T.S1[i][j], 2))));
    [T.row1.cos, T.row1.lg, T.row1.p].forEach((v, k) => rowG[k].cells[0].forEach((c, j) => swapText(c.t, t5, fx(v[j], [2, 1, 3][k]))));
    swapText(lossT, t5, `loss = −ln ${fx(T.row1.p[0], 3)} = ${fx(T.row1.loss, 2)}`);
    pulse([...g.texts, ...rowG.flatMap(x => x.texts)], t5, 1.08, 0.4);
    pulse(lossT, t5 + 0.1, 1.12, 0.5);
    const mean = L(sc, `mean loss over the 4 rows: ${fx(T.mean0, 2)} → ${fx(T.mean1, 3)}`, rx0 + 2 * rc, 670, 22, C.dim);
    fadeIn(mean, frac("t5", 0.75), 0.4);
    const p3 = [...g.all, ...rl, ...cl, ...legend, ...diagR, dl, wrongL, tag, ...rowG.flatMap(x => x.all), ...rlab, rT, rowHi, pHi, lossT, mean];
    fadeOut(p3, at("t6", 0), 0.4);

    // t6: documents once, queries at search time
    const lt = L(sc, "before any search", 450, 200, 28, C.yellow, { weight: 600 });
    const rtT = L(sc, "at search time", 1150, 200, 28, C.blue, { weight: 600 });
    const docs = box(sc, 450, 300, 380, 80, C.yellow, "all documents", { size: 26 });
    const dt = box(sc, 450, 440, 380, 80, C.yellow, "document tower", { size: 26 });
    const idx = box(sc, 450, 580, 380, 80, C.yellow, "stored vectors", { size: 26 });
    const qq = box(sc, 1150, 300, 380, 80, C.blue, "one query", { size: 26 });
    const qt = box(sc, 1150, 440, 380, 80, C.blue, "query tower", { size: 26 });
    const top = box(sc, 1150, 580, 380, 80, C.green, "dot products → top documents", { size: 24 });
    const ar6 = [arrow(sc, 450, 340, 450, 400, C.yellow, 3, 12), arrow(sc, 450, 480, 450, 540, C.yellow, 3, 12),
      arrow(sc, 1150, 340, 1150, 400, C.blue, 3, 12), arrow(sc, 1150, 480, 1150, 540, C.blue, 3, 12),
      arrow(sc, 640, 580, 960, 580, C.dim, 3, 12)];
    const lsa = L(sc, "episode 12: LSA, not a trained tower", 800, 740, 24, C.dim);
    fadeIn(lt, at("t6", 0.1), 0.3, { dy: 0 });
    [docs, dt, idx].forEach((b, i) => fadeIn(b.els, at("t6", 0.2) + i * 0.35, 0.4, { dy: 0 }));
    drawArrow(ar6[0], at("t6", 0.4), 0.3); drawArrow(ar6[1], at("t6", 0.75), 0.3);
    fadeIn(rtT, frac("t6", 0.45), 0.3, { dy: 0 });
    [qq, qt, top].forEach((b, i) => fadeIn(b.els, frac("t6", 0.48) + i * 0.3, 0.4, { dy: 0 }));
    drawArrow(ar6[2], frac("t6", 0.5), 0.3); drawArrow(ar6[3], frac("t6", 0.55), 0.3); drawArrow(ar6[4], frac("t6", 0.62), 0.4);
    fadeIn(lsa, frac("t6", 0.8), 0.4);
  }

  /* ---------------------------------------------------------------- 3 cross attention */
  function cross(sc, N) {
    const A = N.ca;
    const ttl = title(sc, "Cross attention", "c1");
    // left panel: self attention
    const sx0 = 260, cs = 110, gy0 = 380;
    const selfT = L(sc, "self attention", 410, 175, 30, C.purple, { weight: 600 });
    const selfS = L(sc, "Q, K and V: the decoder tokens", 410, 215, 20, C.dim);
    const sCols = A.target.map((t, j) => chip(sc, t, C.purple, { x: sx0 + j * cs + cs / 2, y: 320, size: 26 }));
    const sRows = A.target.map((t, i) => chip(sc, t, C.purple, { x: sx0 - 50, y: gy0 + i * cs + cs / 2, size: 26 }));
    const sg = grid(sc, A.self.P.map((r, i) => r.map((v, j) => (j > i ? "—" : v))), sx0, gy0, cs, C.purple, { size: 28 });
    const sNote = L(sc, "2 × 2 · with a mask", sx0 + cs, gy0 + 2 * cs + 34, 22, C.purple);
    fadeIn([selfT, selfS], at("c1", 0.2), 0.4, { dy: 0 });
    fadeIn([...sCols, ...sRows], at("c1", 0.5), 0.4, { dy: 0 });
    showGrid(sg, frac("c1", 0.45));
    fadeIn(sNote, frac("c1", 0.7), 0.3, { dy: 0 });

    // c2: right panel: cross attention
    const cx0 = 960;
    const crT = L(sc, "cross attention", 1125, 175, 30, PK, { weight: 600 });
    const crS = L(sc, "Q: the decoder · K and V: the encoder", 1125, 215, 20, C.dim);
    const cCols = A.source.map((t, j) => chip(sc, t, C.yellow, { x: cx0 + j * cs + cs / 2, y: 320, size: 26 }));
    const cRows = A.target.map((t, i) => chip(sc, t, C.purple, { x: cx0 - 50, y: gy0 + i * cs + cs / 2, size: 26 }));
    const cg = grid(sc, A.cross.P, cx0, gy0, cs, PK, { size: 28 });
    cg.texts.forEach(t => hide(t));
    const kvL = L(sc, "K, V from the encoder", cx0 + 1.5 * cs, 268, 18, C.yellow);
    const qL = L(sc, "Q from the decoder", cx0 - 50, gy0 - 30, 18, C.purple);
    fadeIn([crT, crS], at("c2", 0.2), 0.4, { dy: 0 });
    fadeIn(cRows, frac("c2", 0.3), 0.4, { dy: 0 });
    fadeIn(qL, frac("c2", 0.3), 0.3, { dy: 0 });
    fadeIn(cCols, frac("c2", 0.6), 0.4, { dy: 0 });
    fadeIn(kvL, frac("c2", 0.6), 0.3, { dy: 0 });
    show(cg.rects, frac("c2", 0.7), 0.4);

    // c3: the translation story
    const story = L(sc, "translation: encoder reads “the black cat” · decoder has written “le chat” · next word?", 800, 760, 24, C.fg);
    fadeIn(story, at("c3", 0.3), 0.4);

    // c4: the 2 x 3 weights, the best match in each row
    fadeIn(cg.texts, at("c4", 0.2), 0.4, { dy: 0, stagger: 0.05 });
    const cNote = L(sc, "2 × 3 · no mask", cx0 + 1.5 * cs, gy0 + 2 * cs + 34, 22, PK);
    fadeIn(cNote, frac("c4", 0.3), 0.3, { dy: 0 });
    const best = A.cross.P.map((row, i) => {
      const j = row.indexOf(Math.max(...row));
      return rect(sc, cx0 + j * cs + 2, gy0 + i * cs + 2, cs - 4, cs - 4, C.green, { fill: "none", sw: 5 });
    });
    show(best[0], frac("c4", 0.55), 0.3);
    show(best[1], frac("c4", 0.78), 0.3);
    const p1 = [selfT, selfS, ...sCols, ...sRows, ...sg.all, sNote, crT, crS, ...cCols, ...cRows, ...cg.all, kvL, qL, story, cNote, ...best];
    fadeOut(p1, at("c5", 0), 0.4);

    // c5: the source keys and values, once
    const steps = A.steps, ns = A.source.length;
    const r1 = L(sc, `again at every decoder step: ${A.again} projections`, 420, 300, 26, C.red, { anchor: "left" });
    const r2 = L(sc, `once, then kept: ${A.once} projections`, 420, 520, 26, C.green, { anchor: "left", weight: 600 });
    const again = [], once = [];
    for (let s = 0; s < steps; s++) for (let j = 0; j < ns; j++)
      again.push(rect(sc, 420 + (s * (ns + 1) + j) * 62, 350, 52, 52, C.red, { rx: 6 }));
    for (let j = 0; j < ns; j++) once.push(rect(sc, 420 + j * 62, 570, 52, 52, C.green, { rx: 6 }));
    const stepL = Array.from({ length: steps }, (_, s) => L(sc, `step ${s + 1}`, 420 + (s * (ns + 1) + 1) * 62 + 26, 432, 18, C.dim));
    fadeIn(r1, at("c5", 0.2), 0.4, { dy: 0 });
    show(again, at("c5", 0.3), 0.6);
    fadeIn(stepL, at("c5", 0.4), 0.4, { dy: 0 });
    fadeIn(r2, frac("c5", 0.55), 0.4, { dy: 0 });
    show(once, frac("c5", 0.6), 0.4);
    fadeOut([r1, r2, ...again, ...once, ...stepL], at("c6", 0), 0.4);

    // c6: one shared matrix for keys and values
    const z4 = [0, 1, 2, 3].map(() => [0, 0, 0, 0]);
    const k6 = 58;
    const gk = grid(sc, z4, 260, 300, k6, C.yellow, { empty: true });
    const gv = grid(sc, z4, 540, 300, k6, C.teal, { empty: true });
    const gkv = grid(sc, z4, 1060, 300, k6, PK, { empty: true });
    const lk = L(sc, "Wk", 260 + 2 * k6, 270, 26, C.yellow, { font: "serif", weight: 600 });
    const lv = L(sc, "Wv", 540 + 2 * k6, 270, 26, C.teal, { font: "serif", weight: 600 });
    const lkv = L(sc, "Wkv", 1060 + 2 * k6, 270, 26, PK, { font: "serif", weight: 600 });
    const n1 = L(sc, `${A.sep} numbers`, 515, 570, 30, C.fg, { font: "mono", weight: 600 });
    const n2 = L(sc, `${A.shared} numbers`, 1060 + 2 * k6, 570, 30, PK, { font: "mono", weight: 600 });
    const ar = arrow(sc, 820, 416, 1030, 416, C.dim, 3, 14);
    const kvN = L(sc, "K = V = encoder outputs × Wkv", 1060 + 2 * k6, 640, 22, C.dim);
    show([...gk.rects, ...gv.rects], at("c6", 0.2), 0.4);
    fadeIn([lk, lv, n1], at("c6", 0.3), 0.4, { dy: 0 });
    drawArrow(ar, frac("c6", 0.35), 0.4);
    show(gkv.rects, frac("c6", 0.45), 0.4);
    fadeIn([lkv, kvN], frac("c6", 0.45), 0.4, { dy: 0 });
    fadeIn(n2, frac("c6", 0.75), 0.4);
  }

  /* ---------------------------------------------------------------- 4 one body, many heads */
  function heads(sc, N) {
    const D = N.hd;
    const ttl = title(sc, "One body, many heads", "h1");
    const bIn = box(sc, 230, 300, 220, 100, C.blue, "point (x, y)", { size: 24 });
    const bBody = box(sc, 600, 300, 300, 140, C.purple, "body", { size: 30, sub: "8 features", subSize: 22 });
    const bC = box(sc, 1030, 220, 300, 100, C.yellow, "class head", { size: 26 });
    const bV = box(sc, 1030, 380, 300, 100, C.teal, "value head", { size: 26 });
    const oC = L(sc, "p: inside the circle?", 1210, 220, 22, C.yellow, { anchor: "left" });
    const oV = L(sc, "v: squared distance", 1210, 380, 22, C.teal, { anchor: "left" });
    const ar = [arrow(sc, 342, 300, 448, 300, C.dim, 3, 12), arrow(sc, 752, 280, 878, 228, C.dim, 3, 12),
      arrow(sc, 752, 320, 878, 372, C.dim, 3, 12)];
    fadeIn(bIn.els, at("h1", 0.2), 0.4, { dy: 0 });
    drawArrow(ar[0], at("h1", 0.4), 0.3);
    fadeIn(bBody.els, at("h1", 0.6), 0.4, { dy: 0 });
    drawArrow(ar[1], frac("h1", 0.5), 0.3);
    drawArrow(ar[2], frac("h1", 0.55), 0.3);
    fadeIn(bC.els, frac("h1", 0.55), 0.4, { dy: 0 });
    fadeIn(bV.els, frac("h1", 0.62), 0.4, { dy: 0 });

    // h2: the toy, one point
    fadeIn([oC, oV], at("h2", 0.3), 0.4, { dy: 0 });
    const pt = L(sc, `point (${fx(D.x[0], 1)}, ${fx(D.x[1], 1)}) · inside the circle · squared distance ${fx(D.yv, 2)}`, 800, 520, 24, C.dim);
    const fx0 = 380, fc = 74;
    const gh = grid(sc, [D.h], fx0, 560, fc, C.purple, { size: 22 });
    const lh = L(sc, "features h", fx0 - 16, 560 + fc / 2, 22, C.purple, { anchor: "right" });
    fadeIn(pt, frac("h2", 0.3), 0.4);
    showGrid(gh, frac("h2", 0.45));
    fadeIn(lh, frac("h2", 0.45), 0.3, { dy: 0 });

    // h3: two losses, one sum
    const lc = L(sc, `class: p = ${fx(D.p, 3)}, y = 1  →  −ln p = ${fx(D.lc, 3)}`, 800, 700, 26, C.yellow, { font: "mono" });
    const lv = L(sc, `value: v = ${fx(D.v, 3)}, target ${fx(D.yv, 2)}  →  (v − ${fx(D.yv, 2)})² = ${fx(D.lv, 3)}`, 800, 745, 26, C.teal, { font: "mono" });
    const lt = L(sc, `total loss = ${fx(D.lc, 3)} + ${fx(D.lv, 3)} = ${fx(D.lc + D.lv, 3)}`, 800, 800, 28, C.fg, { font: "mono", weight: 600 });
    fadeIn(lc, at("h3", 0.2), 0.4);
    fadeIn(lv, frac("h3", 0.45), 0.4);
    fadeIn(lt, frac("h3", 0.75), 0.4);
    fadeOut([pt, lc, lv, lt], at("h4", 0), 0.4);

    // h4: two gradients meet in the body and add
    tl.to([...gh.all, lh], { y: "-=60", duration: 0.5 }, at("h4", 0));
    const rows = [[D.gc, C.yellow, "from the class head"], [D.gv, C.teal, "from the value head"], [D.gs, C.purple, "sum: what the body gets"]];
    const gg = rows.map(([v, col], k) => grid(sc, [v], fx0, 590 + k * 82, fc, col, { ch: 70, size: 22 }));
    const gl = rows.map(([, col, t], k) => L(sc, t, fx0 - 16, 590 + k * 82 + 35, 20, col, { anchor: "right" }));
    const plus = L(sc, "+", fx0 + 8 * fc + 30, 590 + 82 + 35 - 41, 34, C.fg, { weight: 700 });
    const back = arrow(sc, 600, 470, 600, 382, C.purple, 4, 14);
    showGrid(gg[0], at("h4", 0.3));
    fadeIn(gl[0], at("h4", 0.3), 0.3, { dy: 0 });
    showGrid(gg[1], frac("h4", 0.3));
    fadeIn([gl[1], plus], frac("h4", 0.3), 0.3, { dy: 0 });
    showGrid(gg[2], frac("h4", 0.5));
    fadeIn(gl[2], frac("h4", 0.5), 0.3, { dy: 0 });
    drawArrow(back, frac("h4", 0.65), 0.4);
    const chk = L(sc, `check with tiny changes: largest difference ${D.err.toExponential(0)}`, fx0 + 8 * fc + 40, 590 + 2 * 82 + 35, 18, C.dim, { anchor: "left" });
    fadeIn(chk, frac("h4", 0.75), 0.4, { dy: 0 });
    fadeOut([...gh.all, lh, ...gg.flatMap(g => g.all), ...gl, plus, ...ae(back), chk], at("h5", 0), 0.4);

    // h5: the result, and the LLM head
    const acc = chip(sc, `new points: the class head is correct ${fx(D.acc, 1)} % of the time`, C.green, { x: 800, y: 560, size: 28 });
    const err = L(sc, `value head: average error ${fx(D.mae, 2)}`, 800, 625, 22, C.dim);
    const llm = chip(sc, "an LLM: the body is the transformer blocks · the output layer is a head: one score for each token", PK, { x: 800, y: 740, size: 22 });
    fadeIn([acc, err], at("h5", 0.2), 0.4);
    fadeIn(llm, frac("h5", 0.6), 0.4);
  }

  /* ---------------------------------------------------------------- 5 a GAN */
  function gan(sc, N) {
    const G = N.gan, E = G.early, Z = G.late;
    const FK = C.orange, RL = C.blue;
    const ttl = title(sc, "A GAN", "g1");
    const z = chip(sc, "noise z", C.dim, { x: 200, y: 260, size: 26 });
    const g = box(sc, 470, 260, 280, 100, FK, "generator G", { size: 26 });
    const fk = chip(sc, "fake x", FK, { x: 760, y: 260, size: 26 });
    const dd = box(sc, 1100, 260, 300, 100, C.purple, "discriminator D", { size: 26 });
    const rl = chip(sc, "real x", RL, { x: 1100, y: 140, size: 26 });
    const out = chip(sc, "P(real)", C.purple, { x: 1400, y: 260, size: 26 });
    const ar = [arrow(sc, 270, 260, 326, 260, C.dim, 3, 12), arrow(sc, 612, 260, 700, 260, FK, 3, 12),
      arrow(sc, 820, 260, 946, 260, FK, 3, 12), arrow(sc, 1100, 164, 1100, 206, RL, 3, 12), arrow(sc, 1252, 260, 1340, 260, C.purple, 3, 12)];
    const gm = L(sc, "G(z) = e^s · z + b", 470, 336, 20, C.dim, { font: "mono" });
    fadeIn(z, at("g1", 0.2), 0.3);
    drawArrow(ar[0], at("g1", 0.4), 0.3);
    fadeIn(g.els, frac("g1", 0.3), 0.4, { dy: 0 });
    fadeIn(gm, frac("g1", 0.4), 0.3, { dy: 0 });
    drawArrow(ar[1], frac("g1", 0.6), 0.3);
    fadeIn(fk, frac("g1", 0.65), 0.3);
    // g2: the discriminator, the real data near 4
    drawArrow(ar[2], at("g2", 0.1), 0.3);
    fadeIn(dd.els, at("g2", 0.3), 0.4, { dy: 0 });
    fadeIn(rl, frac("g2", 0.3), 0.3);
    drawArrow(ar[3], frac("g2", 0.35), 0.3);
    drawArrow(ar[4], frac("g2", 0.45), 0.3);
    fadeIn(out, frac("g2", 0.5), 0.3);
    const NX = v => 200 + (v + 3) / 10 * 1200, ny = 470;
    const nl = line(sc, NX(-3), ny, NX(7), ny, C.grid, 2.5);
    const ticks = [];
    for (let v = -2; v <= 6; v += 2) { ticks.push(line(sc, NX(v), ny - 8, NX(v), ny + 8, C.grid, 2)); ticks.push(L(sc, `${v}`.replace("-", "−"), NX(v), ny + 30, 18, C.dim)); }
    const rd = E.real.map(v => circ(sc, NX(v), ny - 22, 11, RL, { fill: RL }));
    const fd = E.fake.map(v => circ(sc, NX(v), ny - 22, 11, FK, { fill: FK }));
    const lr = L(sc, "real samples", NX(4.2), ny - 62, 20, RL);
    const lf = L(sc, "fake samples (start)", NX(-0.3), ny - 62, 20, FK);
    show([nl, ...ticks.filter(t => t.tagName === "line")], frac("g2", 0.55), 0.4);
    fadeIn(ticks.filter(t => t.tagName !== "line"), frac("g2", 0.55), 0.3, { dy: 0 });
    show(rd, frac("g2", 0.75), 0.4);
    fadeIn(lr, frac("g2", 0.75), 0.3, { dy: 0 });
    show(fd, frac("g2", 0.85), 0.4);
    fadeIn(lf, frac("g2", 0.85), 0.3, { dy: 0 });

    // g3: one small batch: D of each sample, the discriminator loss
    const f3 = a => a.map(v => fx(v, 3)).join("  ");
    const f1 = a => a.map(v => fx(v, 1)).join("  ");
    const tr = L(sc, `real: ${f1(E.real)}   →   D = ${f3(E.Dr)}`, 800, 580, 24, RL, { font: "mono" });
    const tf = L(sc, `fake: ${f1(E.fake)}   →   D = ${f3(E.Df)}`, 800, 625, 24, FK, { font: "mono" });
    const dlF = L(sc, "discriminator loss = −mean ln D(real) − mean ln (1 − D(fake))", 800, 700, 24, C.purple);
    const dlV = L(sc, `= ${fx(E.dl, 3)}`, 800, 745, 30, C.purple, { font: "mono", weight: 600 });
    fadeIn(tr, at("g3", 0.1), 0.4);
    fadeIn(tf, at("g3", 0.5), 0.4);
    fadeIn(dlF, frac("g3", 0.3), 0.4);
    fadeIn(dlV, frac("g3", 0.8), 0.4);
    // g4: the generator loss
    tl.to([dlF, dlV], { x: -330, duration: 0.5 }, at("g4", 0));
    const glF = L(sc, "generator loss = −mean ln D(fake)", 1130, 700, 24, FK);
    const glV = L(sc, `= ${fx(E.gl, 3)}`, 1130, 745, 30, FK, { font: "mono", weight: 600 });
    const caught = L(sc, "D(fake) is almost 0: D catches the fakes", 800, 820, 22, C.dim);
    fadeIn(glF, at("g4", 0.3), 0.4);
    fadeIn(glV, frac("g4", 0.45), 0.4);
    fadeIn(caught, frac("g4", 0.7), 0.4);
    const p3 = [z, ...g.els, fk, ...dd.els, rl, out, ...ar.flatMap(ae), gm, nl, ...ticks, ...rd, ...fd, lr, lf, tr, tf, dlF, dlV, glF, glV, caught];
    fadeOut(p3, at("g5", 0), 0.4);

    // g5: training in turns: the fake mean and spread
    const H5 = G.hist, smax = H5[H5.length - 1].step;
    const ax = axes(sc, { x: 260, y: 190, w: 1100, h: 440, xr: [0, smax], yr: [0, 5], xticks: [0, 2000, 4000, 6000, 8000],
      yticks: [0, 1, 2, 3, 4, 5], xfmt: v => v.toLocaleString("en-US"), xlabel: "training steps", grid: true, tickSize: 18 });
    const path = key => S(sc.svg, "path", { d: pathD(H5.map(h => [ax.X(h.step), ax.Y(h[key])])), "clip-path": ax.clip },
      { fill: "none", stroke: key === "mean" ? FK : C.green, strokeWidth: 4, strokeLinejoin: "round" });
    const pm = path("mean"), ps = path("sd");
    hide([pm, ps]);
    const rm = line(sc, ax.X(0), ax.Y(G.real_mean), ax.X(smax), ax.Y(G.real_mean), RL, 2.5, "9 8");
    const rs = line(sc, ax.X(0), ax.Y(G.real_sd), ax.X(smax), ax.Y(G.real_sd), RL, 2.5, "9 8");
    const lm = L(sc, "fake mean", ax.X(smax) + 14, ax.Y(H5[H5.length - 1].mean) - 18, 20, FK, { anchor: "left", weight: 600 });
    const ls = L(sc, "fake spread", ax.X(smax) + 14, ax.Y(H5[H5.length - 1].sd) + 22, 20, C.green, { anchor: "left", weight: 600 });
    const lrm = L(sc, `real: mean ${G.real_mean} · spread ${G.real_sd}`, ax.X(smax * 0.55), ax.Y(G.real_mean) - 24, 20, RL);
    const toy = L(sc, "a toy: G is a line, D sees x and x²; 5 D steps for each G step", 800, 760, 20, C.dim);
    ax.show(at("g5", 0.1), 0.6);
    show([rm, rs], at("g5", 0.4), 0.4);
    fadeIn(lrm, at("g5", 0.5), 0.3, { dy: 0 });
    draw(pm, frac("g5", 0.22), 1.4);
    fadeIn(lm, frac("g5", 0.5), 0.3, { dy: 0 });
    draw(ps, frac("g5", 0.5), 1.6);
    fadeIn(ls, frac("g5", 0.85), 0.3, { dy: 0 });
    fadeIn(toy, frac("g5", 0.6), 0.4);

    // g6: the end: D cannot tell
    const er = L(sc, `real: D = ${f3(Z.Dr)}     fake: D = ${f3(Z.Df)}`, 800, 812, 22, C.purple, { font: "mono" });
    const fin = chip(sc, `discriminator loss ${fx(G.dl1, 3)}  ≈  2 ln 2 = ${fx(G.ln2x2, 3)}`, C.purple, { x: 800, y: 140, size: 26 });
    fadeOut(toy, at("g6", 0), 0.3);
    fadeIn(er, at("g6", 0.3), 0.4);
    fadeIn(fin, frac("g6", 0.5), 0.4);
    fadeOut([...ax.all, pm, ps, rm, rs, lm, ls, lrm, er, fin], at("g7", 0), 0.4);

    // g7: one episode is left
    const nx = DATA.series.find(s => s.id === "ep23") || { n: 23, title: "The fine-tuning ladder" };
    const nxt = L(sc, `Next · Episode ${nx.n} · ${nx.title}`, 800, 380, 44, PK, { weight: 600 });
    const items = ["frozen layers", "new heads", "adapters"].map((t, i) => chip(sc, t, [C.blue, C.yellow, C.green][i], { y: 500, size: 28 }));
    rowLayout(items, 800, 26);
    const last = L(sc, "the last episode", 800, 300, 24, C.dim);
    fadeOut(ttl, at("g7", 0), 0.4);
    fadeIn([last, nxt], at("g7", 0.3), 0.5);
    items.forEach((c, i) => fadeIn(c, frac("g7", 0.45 + i * 0.15), 0.4, { dy: 0 }));
  }

  return { autoenc, towers, cross, heads, gan };
})();
