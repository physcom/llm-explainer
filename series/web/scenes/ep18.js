/* Episode 18 - Matrices and softmax by hand. Contract: OUTLINE.md. N = episodes/ep18.py nums(). */
SCENES_BY_EP.ep18 = (() => {
  const hide = els => gsap.set(els, { autoAlpha: 0 });
  const ae = a => [a.line, a.tip];
  const PK = C.pink || "#ee82c6";
  const neg = v => (v < 0 ? `−${Math.abs(v)}` : `${v}`);                   // a real minus sign
  const f2 = v => (typeof v === "number" ? (v < 0 ? "−" : "") + Math.abs(v).toFixed(2) : v);
  const f3 = v => (typeof v === "number" ? (v < 0 ? "−" : "") + Math.abs(v).toFixed(3) : v);
  function title(sc, text, key) { write(H(sc, text, { y: 78, size: 56, font: "serif", weight: 600 }), at(key, 0.1), 1.0); }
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
  function dot(sc, cx, cy, r, color) {
    const c = S(sc.svg, "circle", { cx, cy, r }, { fill: color });
    hide(c);
    return c;
  }
  /* a grid of numbers: top-left (x0, y0), square cells of size cs. txt(v) formats a value; empty = no text */
  function grid(sc, M, x0, y0, cs, color, o = {}) {
    const rows = M.length, cols = M[0].length, size = o.size || Math.round(cs * 0.42);
    const cells = M.map((row, i) => row.map((v, j) => {
      const x = x0 + j * cs, y = y0 + i * cs;
      const r = rect(sc, x + 3, y + 3, cs - 6, cs - 6, color, { rx: 6, sw: 2, fill: hexA(color, o.fill ?? 0.08) });
      const t = o.empty ? null : L(sc, (o.txt || neg)(v), x + cs / 2, y + cs / 2, size, o.color || C.fg, { font: "mono", weight: 600 });
      return { r, t, cx: x + cs / 2, cy: y + cs / 2 };
    }));
    const flat = cells.flat();
    return {
      cells, x0, y0, cs, w: cols * cs, h: rows * cs, rows, cols,
      rects: flat.map(c => c.r), texts: flat.map(c => c.t).filter(Boolean),
      all: [...flat.map(c => c.r), ...flat.map(c => c.t).filter(Boolean)],
    };
  }
  function showGrid(g, t, d = 0.4) {
    show(g.rects, t, d);
    if (g.texts.length) fadeIn(g.texts, t + 0.1, d, { dy: 0, stagger: 0.03 });
  }

  /* ---------------------------------------------------------------- 1 the dot product */
  function dotChap(sc, N) {
    // d1: part 4 opens
    const big = L(sc, "Matrices and softmax by hand", 800, 360, 64, C.fg, { font: "serif", weight: 600 });
    const part = chip(sc, "Part 4 · Math by hand", PK, { x: 800, y: 250, size: 28 });
    const ops = ["dot product", "matrix product", "softmax", "gradient"].map(t => chip(sc, t, PK, { y: 520, size: 30 }));
    const pap = L(sc, "each operation fits on paper", 800, 630, 28, C.dim);
    fadeIn(part, at("d1", 0.3), 0.4);
    write(big, at("d1", 0.6), 1.2);
    rowLayout(ops, 800, 26);
    ops.forEach((c, i) => fadeIn(c, frac("d1", 0.45) + i * 0.3, 0.4));
    fadeIn(pap, frac("d1", 0.75), 0.4);
    fadeOut([big, part, ...ops, pap], at("d2", 0), 0.4);

    // d2: two vectors
    title(sc, "The dot product", "d2");
    const cs = 110, x0 = 800 - 1.5 * cs;
    const ga = grid(sc, [N.a], x0, 230, cs, C.blue, { size: 44 });
    const gb = grid(sc, [N.b], x0, 370, cs, C.yellow, { size: 44 });
    const la = L(sc, "a", x0 - 60, 285, 44, C.blue, { font: "serif", weight: 600 });
    const lb = L(sc, "b", x0 - 60, 425, 44, C.yellow, { font: "serif", weight: 600 });
    const fm = L(sc, "a · b  =  a₁b₁ + a₂b₂ + a₃b₃", 800, 190, 30, C.dim, { font: "serif" });
    showGrid(ga, at("d2", 0.4));
    fadeIn(la, at("d2", 0.4), 0.4, { dy: 0 });
    showGrid(gb, at("d2", 0.9));
    fadeIn(lb, at("d2", 0.9), 0.4, { dy: 0 });
    fadeIn(fm, frac("d2", 0.55), 0.5);

    // d3: products, then the sum
    const gp = grid(sc, [N.prod], x0, 530, cs, C.green, { size: 44 });
    const pl = gp.cells[0].map(c => L(sc, "", c.cx, c.cy - 70, 22, C.dim, { font: "mono" }));
    pl.forEach((p, j) => { p.textContent = `${neg(N.a[j])} × ${neg(N.b[j])}`; });
    const plus = [L(sc, N.prod.map((v, j) => (j ? (v < 0 ? " − " : " + ") : "") + (j ? Math.abs(v) : neg(v))).join(""), 800, 710, 36, C.dim, { font: "mono" })];
    const sum = L(sc, `= ${N.F.dot}`, x0 + 3 * cs + 90, 585, 60, C.yellow, { font: "serif", weight: 700 });
    [0, 1, 2].forEach(j => {
      const t = frac("d3", 0.05 + j * 0.25);
      show(gp.cells[0][j].r, t, 0.3);
      fadeIn(pl[j], t, 0.3, { dy: 0 });
      fadeIn(gp.cells[0][j].t, t + 0.25, 0.3, { dy: -8 });
      tl.to([ga.cells[0][j].r, gb.cells[0][j].r], { strokeWidth: 6, duration: 0.2, yoyo: true, repeat: 1 }, t);
    });
    fadeIn(plus, frac("d3", 0.72), 0.3, { dy: 0 });
    write(sum, frac("d3", 0.8), 0.6);
    fadeOut([...ga.all, ...gb.all, ...gp.all, ...pl, ...plus, sum, la, lb, fm], at("d4", 0), 0.4);

    // d4: you saw it before
    const bN = box(sc, 470, 400, 560, 230, C.green, "a neuron · episode 4", { size: 30, sub: "inputs · weights  →  weighted sum", subSize: 24 });
    const bA = box(sc, 1130, 400, 560, 230, C.purple, "an attention score · episode 6", { size: 30, sub: "query · key  →  score", subSize: 24 });
    const same = L(sc, "both are one dot product", 800, 620, 30, C.yellow);
    fadeIn(bN.els, at("d4", 0.3), 0.5, { dy: 0 });
    fadeIn(bA.els, frac("d4", 0.5), 0.5, { dy: 0 });
    fadeIn(same, frac("d4", 0.8), 0.4);
    fadeOut([...bN.els, ...bA.els, same], at("d5", 0), 0.4);

    // d5: the sign shows the direction
    const ox = 560, oy = 470, U = 62;
    const P = (v) => [ox + v[0] * U, oy - v[1] * U];
    const gl = [];
    for (let k = -4; k <= 4; k++) {
      gl.push(line(sc, ox + k * U, oy - 4.5 * U, ox + k * U, oy + 4.5 * U, k ? C.faint : C.grid, k ? 1.5 : 2.5));
      gl.push(line(sc, ox - 4.5 * U, oy + k * U, ox + 4.5 * U, oy + k * U, k ? C.faint : C.grid, k ? 1.5 : 2.5));
    }
    show(gl, at("d5", 0.1), 0.5);
    const [ux, uy] = P(N.u);
    const au = arrow(sc, ox, oy, ux, uy, C.yellow, 5, 18);
    const lu = L(sc, `u = (${N.u.join(", ")})`, ux - 18, uy + 6, 24, C.yellow, { anchor: "right", weight: 600 });
    drawArrow(au, at("d5", 0.3), 0.5);
    fadeIn(lu, at("d5", 0.6), 0.3, { dy: 0 });
    const cols = [C.green, C.blue, C.red];
    const lx = 1040;
    const rows = N.vecs.map((v, i) => {
      const [x, y] = P(v.v);
      const a = arrow(sc, ox, oy, x, y, cols[i], 5, 18);
      const t = L(sc, `v = (${v.v.map(neg).join(", ")})`, x + (v.v[0] < 0 ? -16 : 16), y + (v.v[1] < 0 ? 22 : -4), 22, cols[i],
        { anchor: v.v[0] < 0 ? "right" : "left" });
      const r = L(sc, `${v.name}:  u · v = ${neg(v.d)}`, lx, 300 + i * 110, 32, cols[i], { anchor: "left", weight: 600, font: "mono" });
      const tt = frac("d5", [0.12, 0.42, 0.72][i]);
      drawArrow(a, tt, 0.5);
      fadeIn([t, r], tt + 0.3, 0.4, { dy: 0 });
      return [...ae(a), t, r];
    });
    const sg = L(sc, "positive · zero · negative", lx, 640, 26, C.dim, { anchor: "left" });
    fadeIn(sg, frac("d5", 0.88), 0.4);
    hide(rows.flat().filter(Boolean));
  }

  /* ---------------------------------------------------------------- 2 the matrix product */
  function matmul(sc, N) {
    title(sc, "The matrix product", "m1");
    const cs = 84;
    const gA = grid(sc, N.A, 450, 450, cs, C.blue);
    const gB = grid(sc, N.B, 870, 170, cs, C.yellow);
    const gC = grid(sc, N.C, 870, 450, cs, C.green);
    gC.texts.forEach(t => hide(t));
    const lA = L(sc, "A", 450 + gA.w / 2, 420, 36, C.blue, { font: "serif", weight: 600 });
    const lB = L(sc, "B", 830, 170 + gB.h / 2, 36, C.yellow, { font: "serif", weight: 600 });
    const lC = L(sc, "C = A B", 870 + gC.w + 30, 450 + gC.h / 2, 32, C.green, { anchor: "left", font: "serif", weight: 600 });
    const rule = L(sc, "C[i, j]  =  row i of A  ·  column j of B", 800, 690, 34, C.fg, { font: "serif" });
    show(gA.rects, at("m1", 0.3)); fadeIn(gA.texts, at("m1", 0.4), 0.4, { dy: 0 });
    show(gB.rects, at("m1", 0.8)); fadeIn(gB.texts, at("m1", 0.9), 0.4, { dy: 0 });
    show(gC.rects, frac("m1", 0.35));
    fadeIn([lA, lB, lC], frac("m1", 0.35), 0.4, { dy: 0 });
    fadeIn(rule, frac("m1", 0.55), 0.5);

    // m2 + m3: four cells, one at a time
    const hr = rect(sc, 450, 450, gA.w, cs, C.yellow, { fill: "none", sw: 5, rx: 10 });
    const hc = rect(sc, 870, 170, cs, gB.h, C.yellow, { fill: "none", sw: 5, rx: 10 });
    const hx = rect(sc, 870, 450, cs, cs, C.yellow, { fill: "none", sw: 5, rx: 10 });
    const terms = L(sc, "", 800, 760, 32, C.yellow, { font: "mono" });
    const t0 = at("m2", 0.2), step = (end("m3") - 0.4 - t0) / 4;
    fadeOut(rule, t0, 0.3);
    show([hr, hc, hx], t0, 0.3);
    show(terms, t0, 0.3);
    [[0, 0], [0, 1], [1, 0], [1, 1]].forEach(([i, j], k) => {
      const t = t0 + k * step;
      if (k) tl.to(hr, { attr: { y: 450 + i * cs }, duration: 0.3 }, t);
      if (k) tl.to(hc, { attr: { x: 870 + j * cs }, duration: 0.3 }, t);
      if (k) tl.to(hx, { attr: { x: 870 + j * cs, y: 450 + i * cs }, duration: 0.3 }, t);
      const tm = N.terms[i][j];
      const s = N.A[i].map((a, q) => `${neg(a)}·${neg(N.B[q][j])}`).join(" + ");
      swapText(terms, t + 0.05, `C[${i},${j}] = ${s} = ${neg(tm.reduce((p, q) => p + q, 0))}`);
      fadeIn(gC.cells[i][j].t, t + step * 0.55, 0.3, { dy: -6 });
    });
    // m3: the shape rule
    const sA = L(sc, "2 × 3", 450 + gA.w / 2, 650, 28, C.blue, { font: "mono", weight: 600 });
    const sB = L(sc, "3 × 2", 870 + gB.w + 20, 170 + gB.h / 2, 28, C.yellow, { anchor: "left", font: "mono", weight: 600 });
    const sC = L(sc, "2 × 2", 870 + gC.w / 2, 650, 28, C.green, { font: "mono", weight: 600 });
    fadeIn([sA, sB, sC], at("m3", 0.2), 0.4, { dy: 0 });
    const rr = chip(sc, "(2 × 3)(3 × 2) → 2 × 2 :  inner sizes equal, outer sizes give the shape", PK, { x: 1330, y: 420, size: 22 });
    rr.style.whiteSpace = "normal"; rr.style.width = "360px"; rr.style.textAlign = "center";
    fadeIn(rr, frac("m3", 0.35), 0.4);
    fadeOut([...gA.all, ...gB.all, ...gC.all, ...gC.texts, lA, lB, lC, hr, hc, hx, terms, sA, sB, sC, rr], at("m4", 0), 0.4);

    // m4: a linear layer on 4 tokens
    const c2 = 72;
    const gX = grid(sc, N.X, 430, 380, c2, C.blue, { size: 28 });
    const gW = grid(sc, N.W, 820, 150, c2, C.yellow, { size: 28 });
    const gY = grid(sc, N.Y, 820, 380, c2, C.green, { size: 28 });
    gY.texts.forEach(t => hide(t));
    const tk = N.X.map((_, i) => L(sc, `token ${i + 1}`, 410, 380 + i * c2 + c2 / 2, 22, C.dim, { anchor: "right" }));
    const lX = L(sc, "X", 430 + gX.w / 2, 350, 32, C.blue, { font: "serif", weight: 600 });
    const lW = L(sc, "W", 790, 150 + gW.h / 2, 32, C.yellow, { font: "serif", weight: 600 });
    const lY = L(sc, "X W", 820 + gY.w + 24, 380 + gY.h / 2, 30, C.green, { anchor: "left", font: "serif", weight: 600 });
    const cap = L(sc, "(4 × 3)(3 × 2) → 4 × 2 : all 4 tokens in one product", 800, 720, 28, C.fg);
    showGrid(gX, at("m4", 0.3));
    fadeIn(tk, at("m4", 0.5), 0.4, { dy: 0, stagger: 0.08 });
    fadeIn(lX, at("m4", 0.4), 0.3, { dy: 0 });
    showGrid(gW, frac("m4", 0.3));
    fadeIn(lW, frac("m4", 0.3), 0.3, { dy: 0 });
    show(gY.rects, frac("m4", 0.45));
    fadeIn([...gY.texts, lY], frac("m4", 0.62), 0.4, { dy: -6 });
    fadeIn(cap, frac("m4", 0.7), 0.4);

    // m5: two loops = NumPy
    const cb = codeBox(sc, [
      "def matmul(A, B):",
      "    for i in range(m):",
      "        for j in range(n):",
      "            C[i, j] = A[i] @ B[:, j]",
      "    return C",
    ], { x: 1070, y: 260, size: 20 });
    const ok = chip(sc, "by hand = NumPy  ✓", C.green, { x: 1315, y: 520, size: 28 });
    fadeIn(cb.el, at("m5", 0.2), 0.4, { dx: 10, dy: 0 });
    fadeIn(ok, frac("m5", 0.55), 0.4);
  }

  /* ---------------------------------------------------------------- 3 the cost and tiles */
  function cost(sc, N) {
    title(sc, "The cost and tiles", "c1");
    const e1 = L(sc, "(m × k)(k × n)  →  m × n cells", 800, 220, 38, C.fg, { font: "serif" });
    const e2 = L(sc, "each cell: k multiplies + about k adds  ≈  2k FLOPs", 800, 310, 30, C.dim);
    const e3 = L(sc, "FLOPs  ≈  2 · m · n · k", 800, 410, 54, C.yellow, { font: "serif", weight: 600 });
    const e4 = L(sc, `check: (2 × 3)(3 × 2) → 2 · 2 · 2 · 3 = ${N.small_flops} FLOPs`, 800, 490, 24, C.dim, { font: "mono" });
    write(e1, at("c1", 0.3), 1.0);
    fadeIn(e2, frac("c1", 0.5), 0.4);
    write(e3, frac("c1", 0.75), 0.8);
    fadeIn(e4, frac("c1", 0.9), 0.4);
    // c3: a real layer
    const e5 = L(sc, "512 tokens · (4,096 × 4,096) weights", 800, 600, 32, C.fg);
    const e6 = L(sc, "", 800, 690, 56, PK, { font: "serif", weight: 700 });
    fadeIn(e5, at("c3", 0.3), 0.4);
    show(e6, frac("c3", 0.5), 0.2);
    counter(e6, frac("c3", 0.5), 0, N.F.big_flops_b, 1.2, v => `${v.toFixed(1)} billion FLOPs`);
    fadeOut([e1, e2, e3, e4, e5, e6], at("c4", 0), 0.4);

    // c4: naive reads. Three 8 x 8 grids stand for 256 x 256 matrices (one cell = one 32 x 32 tile)
    const G = 8, cs = 34, ax0 = 120, ay0 = 470, bx0 = 440, by0 = 160, cx0 = 440, cy0 = 470;
    const blank = [...Array(G)].map(() => [...Array(G)].map(() => 0));
    const gA = grid(sc, blank, ax0, ay0, cs, C.blue, { empty: true, fill: 0.05 });
    const gB = grid(sc, blank, bx0, by0, cs, C.yellow, { empty: true, fill: 0.05 });
    const gC = grid(sc, blank, cx0, cy0, cs, C.green, { empty: true, fill: 0.05 });
    const lA = L(sc, "A", ax0 + G * cs / 2, ay0 - 30, 30, C.blue, { font: "serif", weight: 600 });
    const lB = L(sc, "B", bx0 - 34, by0 + G * cs / 2, 30, C.yellow, { font: "serif", weight: 600 });
    const lC = L(sc, `C · ${N.tiles.n} × ${N.tiles.n}`, cx0 + G * cs / 2, cy0 + G * cs + 30, 24, C.green, { weight: 600 });
    show([...gA.rects, ...gB.rects, ...gC.rects], at("c4", 0.2), 0.5);
    fadeIn([lA, lB, lC], at("c4", 0.4), 0.4, { dy: 0 });
    const row = rect(sc, ax0, ay0 + 2 * cs + cs / 4, G * cs, cs / 2, C.yellow, { fill: hexA(C.yellow, 0.5), sw: 0, rx: 3 });
    const col = rect(sc, bx0 + 5 * cs + cs / 4, by0, cs / 2, G * cs, C.yellow, { fill: hexA(C.yellow, 0.5), sw: 0, rx: 3 });
    const one = rect(sc, cx0 + 5 * cs + cs / 4, cy0 + 2 * cs + cs / 4, cs / 2, cs / 2, C.yellow, { fill: C.yellow, sw: 0, rx: 2 });
    show([row, col, one], frac("c4", 0.25), 0.4);
    const nl = L(sc, "one cell: a full row + a full column", 280, 790, 22, C.yellow);
    fadeIn(nl, frac("c4", 0.3), 0.4);

    // the bars: numbers read from slow memory
    const BX = 1110, BW = 430, BY = 250, BH = 44, GAP = 20;
    const maxR = N.tiles.naive_reads;
    const hd = L(sc, `numbers read from slow memory (${N.tiles.n} × ${N.tiles.n})`, 1260, 190, 22, C.dim);
    const mk = (name, v, i, color) => {
      const y = BY + i * (BH + GAP);
      const lb = L(sc, name, BX - 14, y + BH / 2, 22, C.fg, { anchor: "right", font: "mono" });
      const b = rect(sc, BX, y, Math.max(4, BW * v / maxR), BH, color, { fill: hexA(color, 0.7), sw: 0, rx: 4 });
      const vl = L(sc, `${(v / 1e6).toFixed(v < 1e7 ? 2 : 1)} M`, BX + Math.max(4, BW * v / maxR) + 10, y + BH / 2, 22, color, { anchor: "left", font: "mono", weight: 600 });
      if (v === maxR) { vl.style.left = (BX + BW - 10) + "px"; gsap.set(vl, { xPercent: -100 }); vl.style.color = C.stage; }
      return { lb, b, vl };
    };
    const nb = mk("naive", maxR, 0, C.orange);
    fadeIn(hd, frac("c4", 0.5), 0.4);
    fadeIn(nb.lb, frac("c4", 0.6), 0.3, { dy: 0 });
    show(nb.b, frac("c4", 0.6), 0.3);
    tl.from(nb.b, { attr: { width: 4 }, duration: 0.8 }, frac("c4", 0.6));
    fadeIn(nb.vl, frac("c4", 0.75), 0.3, { dy: 0 });
    const ni = L(sc, `intensity ${N.tiles.naive_int.toFixed(2)} FLOPs per byte`, 1260, 690, 26, C.orange, { weight: 600 });
    fadeIn(ni, frac("c4", 0.85), 0.4);

    // c5: tiles. One tile of C; the k loop walks along A and down B.
    fadeOut([row, col, one, nl], at("c5", 0), 0.3);
    const tA = rect(sc, ax0, ay0 + 2 * cs, cs, cs, PK, { fill: hexA(PK, 0.55), sw: 3, rx: 4 });
    const tB = rect(sc, bx0 + 5 * cs, by0, cs, cs, PK, { fill: hexA(PK, 0.55), sw: 3, rx: 4 });
    const tC = rect(sc, cx0 + 5 * cs, cy0 + 2 * cs, cs, cs, PK, { fill: hexA(PK, 0.35), sw: 3, rx: 4 });
    const fm = box(sc, 280, 820, 440, 60, PK, "fast memory: 3 tiles of 32 × 32", { size: 22 });
    show([tA, tB, tC], at("c5", 0.3), 0.3);
    fadeIn(fm.els, at("c5", 0.5), 0.4, { dy: 0 });
    const walk = (frac("c5", 0.55) - at("c5", 0.6)) / (G - 1);
    for (let k = 1; k < G; k++) {
      tl.to(tA, { attr: { x: ax0 + k * cs }, duration: 0.15 }, at("c5", 0.6) + k * walk);
      tl.to(tB, { attr: { y: by0 + k * cs }, duration: 0.15 }, at("c5", 0.6) + k * walk);
    }
    const tb = N.tiles.rows.map((r, i) => mk(`tile ${r.tile}`, r.reads, i + 1, r.tile === 32 ? PK : C.teal));
    tb.forEach((b, i) => {
      const t = frac("c5", 0.6) + i * 0.3;
      fadeIn(b.lb, t, 0.3, { dy: 0 }); show(b.b, t, 0.3); fadeIn(b.vl, t + 0.1, 0.3, { dy: 0 });
    });
    const r32 = N.tiles.rows.find(r => r.tile === 32);
    const rx = L(sc, `tiles of 32: ${r32.ratio.toFixed(0)}× fewer reads`, 1260, 620, 28, PK, { weight: 700 });
    fadeIn(rx, frac("c5", 0.85), 0.4);
    fadeOut(ni, at("c5", 0), 0.3);

    // c6: intensity and the roofline
    const iv = L(sc, `intensity:  ${N.tiles.naive_int.toFixed(2)}  →  ${r32.intensity.toFixed(0)}  FLOPs per byte`, 1260, 690, 28, C.yellow, { weight: 600 });
    fadeIn(iv, at("c6", 0.2), 0.4);
    fadeOut([...gA.rects, ...gB.rects, ...gC.rects, lA, lB, lC, tA, tB, tC, ...fm.els], at("c6", 0), 0.4);
    // a small roofline sketch (shape only; log axes, after episode 13)
    const px = 140, py = 640, pw = 640, ph = 380;
    const ax1 = line(sc, px, py, px + pw, py, C.grid, 3), ax2 = line(sc, px, py, px, py - ph, C.grid, 3);
    const ridge = 420;
    const s1 = line(sc, px, py - 30, px + ridge, py - ph + 40, C.teal, 5);
    const s2 = line(sc, px + ridge, py - ph + 40, px + pw, py - ph + 40, C.purple, 5);
    const yOn = x => py - 30 - (x / ridge) * (ph - 70);
    const xl = L(sc, "intensity (log scale)", px + pw / 2, py + 34, 20, C.dim);
    const yl = L(sc, "FLOP/s", px - 10, py - ph - 24, 20, C.dim, { anchor: "left" });
    const sk = L(sc, "shape after episode 13 · not to scale", px + pw / 2, py + 70, 18, C.dim);
    show([ax1, ax2], at("c6", 0.3), 0.4);
    draw(s1, at("c6", 0.5), 0.5); draw(s2, at("c6", 0.9), 0.3);
    fadeIn([xl, yl, sk], at("c6", 0.6), 0.4, { dy: 0 });
    const x0 = 40, x1 = 200;
    const pt = dot(sc, px + x0, yOn(x0), 14, C.orange);
    const pl = L(sc, "naive", px + x0 + 22, yOn(x0) + 26, 22, C.orange, { anchor: "left", weight: 600 });
    fadeIn([pt, pl], frac("c6", 0.25), 0.3, { dy: 0 });
    tl.to(pt, { attr: { cx: px + x1, cy: yOn(x1) }, duration: 1.0, ease: "power2.inOut" }, frac("c6", 0.35));
    tl.to(pt, { fill: PK, duration: 0.4 }, frac("c6", 0.35) + 0.6);
    swapText(pl, frac("c6", 0.35) + 1.0, "tiled");
    tl.to(pl, { x: x1 - x0, y: (yOn(x1) - yOn(x0)), color: PK, duration: 0.01 }, frac("c6", 0.35) + 1.0);
    const kc = chip(sc, "GPU kernels use tiles", PK, { x: 460, y: 200, size: 28 });
    fadeIn(kc, frac("c6", 0.72), 0.4);
  }

  /* ---------------------------------------------------------------- 4 softmax by hand */
  function softmax(sc, N) {
    title(sc, "Softmax by hand", "s1");
    const S0 = N.sm;
    const fm = L(sc, "weightᵢ  =  e^scoreᵢ  ÷  Σⱼ e^scoreⱼ", 800, 200, 46, C.yellow, { font: "serif", weight: 600 });
    write(fm, at("s1", 0.4), 1.2);
    const XS = [760, 960, 1160], LX = 600, SX = 1360, RY = [330, 430, 530];
    const rl = ["score", "e^score", "weight"].map((t, i) => L(sc, t, LX, RY[i], 28, C.dim, { anchor: "right" }));
    const cells = RY.map((y, i) => XS.map(x => rect(sc, x - 80, y - 36, 160, 72, [C.blue, C.teal, C.yellow][i], { rx: 8, sw: 2, fill: hexA([C.blue, C.teal, C.yellow][i], 0.08) })));
    const vals = [S0.scores.map(v => v.toFixed(1)), S0.exp.map(f2), S0.p.map(f2)];
    const tx = RY.map((y, i) => XS.map((x, j) => L(sc, vals[i][j], x, y, 32, C.fg, { font: "mono", weight: 600 })));
    const sumL = L(sc, `sum ${S0.sum.toFixed(2)}`, SX, RY[1], 28, C.teal, { font: "mono", weight: 600 });
    const one = L(sc, "sum 1.00", SX, RY[2], 28, C.yellow, { font: "mono", weight: 600 });
    // s1: empty table
    fadeIn(rl, frac("s1", 0.6), 0.4, { dy: 0, stagger: 0.1 });
    show(cells.flat(), frac("s1", 0.65), 0.4);
    // s2: fill row by row
    fadeIn(tx[0], at("s2", 0.2), 0.4, { dy: 0, stagger: 0.12 });
    fadeIn(tx[1], frac("s2", 0.2), 0.4, { dy: 0, stagger: 0.25 });
    fadeIn(sumL, frac("s2", 0.55), 0.4, { dy: 0 });
    fadeIn(tx[2], frac("s2", 0.68), 0.4, { dy: 0, stagger: 0.25 });
    fadeIn(one, frac("s2", 0.92), 0.4, { dy: 0 });

    // s3: add the same number to every score
    const n3 = L(sc, "e^(score + 100)  =  e^100 · e^score  →  e^100 is on top and bottom: it cancels", 800, 650, 28, C.fg);
    tx[0].forEach((t, j) => swapText(t, at("s3", 0.3), (S0.scores[j] + 100).toFixed(1)));
    // the real powers: each one is e^100 times the old power, so the common factor shows
    const SUP = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "-": "⁻" };
    const sci = v => { const [m, e] = v.toExponential(2).split("e"); return `${m}×10${[...String(+e)].map(c => SUP[c]).join("")}`; };
    tl.to([...tx[1], sumL], { fontSize: 25, duration: 0.01 }, frac("s3", 0.2));
    tx[1].forEach((t, j) => swapText(t, frac("s3", 0.2), sci(S0.exp100[j])));
    swapText(sumL, frac("s3", 0.2), `sum ${sci(S0.sum100)}`);
    swapText(rl[0], at("s3", 0.3), "score + 100");
    tl.to(tx[0], { color: C.orange, duration: 0.3 }, at("s3", 0.3));
    fadeIn(n3, frac("s3", 0.4), 0.4);
    const ok3 = L(sc, "the same weights ✓", SX, RY[2] + 56, 22, C.green, { weight: 600 });
    fadeIn(ok3, frac("s3", 0.6), 0.3, { dy: 0 });
    tx[2].forEach((t, j) => pulse(t, frac("s3", 0.6) + j * 0.1, 1.15));

    // s4: very large scores overflow
    fadeOut([n3, ok3], at("s4", 0), 0.3);
    tx[0].forEach((t, j) => swapText(t, at("s4", 0.5), S0.big[j].toFixed(1)));
    swapText(rl[0], at("s4", 0.5), "score");
    tx[1].forEach((t, j) => swapText(t, frac("s4", 0.4), "inf"));
    swapText(sumL, frac("s4", 0.4), "sum inf");
    tl.to([...tx[1], sumL], { color: C.red, duration: 0.3 }, frac("s4", 0.4));
    tx[2].forEach((t, j) => swapText(t, frac("s4", 0.7), "nan"));
    swapText(one, frac("s4", 0.7), "");
    tl.to(tx[2], { color: C.red, duration: 0.3 }, frac("s4", 0.7));
    const n4 = L(sc, "e^1000 is too large for a 64-bit number:  inf ÷ inf  =  nan  (“not a number”)", 800, 650, 28, C.red);
    fadeIn(n4, frac("s4", 0.72), 0.4);

    // s5: subtract the largest score first
    fadeOut(n4, at("s5", 0), 0.3);
    swapText(rl[1], at("s5", 0.4), "e^(score − max)");
    tx[1].forEach((t, j) => swapText(t, frac("s5", 0.3), f2(S0.exp_shifted[j])));
    tl.to([...tx[1], sumL], { fontSize: (i, el) => (el === sumL ? 28 : 32), duration: 0.01 }, frac("s5", 0.3));
    swapText(sumL, frac("s5", 0.3), `sum ${(S0.exp_shifted.reduce((a, b) => a + b, 0)).toFixed(2)}`);
    tl.to([...tx[1], sumL], { color: C.fg, duration: 0.3 }, frac("s5", 0.3));
    tl.to(sumL, { color: C.teal, duration: 0.3 }, frac("s5", 0.3));
    tx[2].forEach((t, j) => swapText(t, frac("s5", 0.62), f2(S0.stable_big[j])));
    swapText(one, frac("s5", 0.62), "sum 1.00");
    tl.to(tx[2], { color: C.green, duration: 0.3 }, frac("s5", 0.62));
    const n5 = L(sc, `score − max = ${S0.shifted.map(v => (v < 0 ? "−" : "") + Math.abs(v).toFixed(1)).join(", ")}  →  the largest power is e⁰ = 1`, 800, 650, 28, C.green);
    fadeIn(n5, frac("s5", 0.35), 0.4);
    fadeOut([fm, ...rl, ...cells.flat(), ...tx.flat(), sumL, one, n5], at("s6", 0), 0.4);

    // s6: two scores, x and 0: the sigmoid
    const lines = [
      "softmax([x, 0])₁  =  eˣ ÷ (eˣ + e⁰)",
      "=  eˣ ÷ (eˣ + 1)",
      "=  1 ÷ (1 + e⁻ˣ)  =  sigmoid(x)",
    ];
    const ls = lines.map((t, i) => L(sc, t, 800, 270 + i * 100, 44, i === 2 ? C.yellow : C.fg, { font: "serif", weight: i === 2 ? 600 : 400 }));
    ls.forEach((l, i) => write(l, frac("s6", 0.05 + i * 0.25), 0.9));
    const ck = L(sc, `x = ${S0.x_sig}:  softmax ${S0.softmax2.toFixed(4)}  =  sigmoid ${S0.sigmoid.toFixed(4)}  ✓`, 800, 620, 30, C.green, { font: "mono" });
    const e3 = L(sc, "the sigmoid of episode 3", 800, 690, 24, C.dim);
    fadeIn([ck, e3], frac("s6", 0.8), 0.4);
  }

  /* ---------------------------------------------------------------- 5 the gradient p − y */
  function gradient(sc, N) {
    title(sc, "The gradient p − y", "g1");
    const S0 = N.sm, cor = S0.correct;
    const XS = [880, 1080, 1280], BASE = 420, HMAX = 260;
    const tok = XS.map((x, j) => L(sc, j === cor ? "token 2 · correct" : `token ${j + 1}`, x, BASE + 26, 22, j === cor ? C.green : C.dim, { weight: j === cor ? 600 : 400 }));
    const base = line(sc, XS[0] - 110, BASE, XS[2] + 110, BASE, C.grid, 2.5);
    const bars = XS.map((x, j) => rect(sc, x - 50, BASE - S0.p[j] * HMAX, 100, S0.p[j] * HMAX, j === cor ? C.green : C.blue,
      { fill: hexA(j === cor ? C.green : C.blue, 0.6), sw: 0, rx: 4 }));
    const pv = XS.map((x, j) => L(sc, `p = ${f2(S0.p[j])}`, x, BASE - S0.p[j] * HMAX - 22, 24, C.fg, { font: "mono" }));
    show(base, at("g1", 0.3), 0.3);
    bars.forEach((b, j) => { show(b, at("g1", 0.4) + j * 0.15, 0.3); });
    fadeIn([...pv, ...tok], at("g1", 0.6), 0.4, { dy: 0 });
    const LX = 80;
    const fL = [
      L(sc, "loss  =  −log p(correct)", LX, 230, 32, C.fg, { anchor: "left", font: "serif" }),
      L(sc, "=  log Σ e^score  −  score(correct)", LX, 300, 32, C.fg, { anchor: "left", font: "serif" }),
      L(sc, "log-sum-exp", LX + 70, 344, 20, C.teal, { anchor: "left" }),
      L(sc, `=  ${S0.lse.toFixed(2)}  −  1  =  ${S0.loss.toFixed(2)}`, LX, 400, 32, C.yellow, { anchor: "left", font: "serif", weight: 600 }),
    ];
    write(fL[0], frac("g1", 0.5), 0.8);
    write(fL[1], at("g2", 0.3), 1.0);
    fadeIn(fL[2], frac("g2", 0.35), 0.3, { dy: 0 });
    write(fL[3], frac("g2", 0.7), 0.8);

    // g3: the rule
    const rule = L(sc, "∂loss / ∂scoreᵢ  =  pᵢ − yᵢ", LX, 500, 40, PK, { anchor: "left", font: "serif", weight: 700 });
    const yo = L(sc, "y = 1 for the correct token, 0 for the others", LX, 556, 20, C.dim, { anchor: "left" });
    write(rule, at("g3", 0.4), 1.0);
    fadeIn(yo, frac("g3", 0.5), 0.4);

    // g4: the table
    const RX = 760, RY = [540, 610, 680];
    const rn = ["y", "p − y", "finite difference"].map((t, i) => L(sc, t, RX, RY[i], 24, [C.dim, PK, C.teal][i], { anchor: "right", weight: 600 }));
    const yv = XS.map((x, j) => L(sc, j === cor ? "1" : "0", x, RY[0], 28, C.fg, { font: "mono" }));
    const gv = XS.map((x, j) => L(sc, f3(S0.grad[j]), x, RY[1], 30, PK, { font: "mono", weight: 700 }));
    const nv = XS.map((x, j) => L(sc, f3(S0.numeric[j]), x, RY[2], 30, C.teal, { font: "mono", weight: 600 }));
    fadeIn([rn[0], ...yv], frac("g3", 0.75), 0.4, { dy: 0 });
    fadeIn(rn[1], at("g4", 0.3), 0.3, { dy: 0 });
    gv.forEach((g, j) => fadeIn(g, frac("g4", 0.4 + j * 0.18), 0.3, { dy: -6 }));

    // g5: the check
    fadeIn(rn[2], at("g5", 0.3), 0.3, { dy: 0 });
    nv.forEach((g, j) => fadeIn(g, frac("g5", 0.3 + j * 0.1), 0.3, { dy: -6 }));
    const df = L(sc, `largest difference: ${S0.err.toExponential(1)}  ✓`, 1080, 760, 28, C.green, { font: "mono", weight: 600 });
    fadeIn(df, frac("g5", 0.7), 0.4);

    // g6: one step of gradient descent
    fadeOut([df, ...rn, ...yv, ...gv, ...nv], at("g6", 0), 0.3);
    const st = L(sc, "score  −  1 × (p − y)", 1080, 560, 30, C.fg, { font: "serif" });
    const st2 = L(sc, "learning rate 1 · one step", 1080, 610, 20, C.dim);
    fadeIn([st, st2], at("g6", 0.3), 0.4);
    bars.forEach((b, j) => tl.to(b, { attr: { y: BASE - S0.p1[j] * HMAX, height: S0.p1[j] * HMAX }, duration: 1.0, ease: "power2.inOut" }, frac("g6", 0.2)));
    pv.forEach((t, j) => {
      tl.to(t, { y: (S0.p[j] - S0.p1[j]) * HMAX, duration: 1.0, ease: "power2.inOut" }, frac("g6", 0.2));
      swapText(t, frac("g6", 0.2) + 0.5, `p = ${f2(S0.p1[j])}`);
    });
    const ls = L(sc, `loss  ${S0.loss.toFixed(2)}  →  ${S0.loss1.toFixed(2)}`, 1080, 700, 40, C.green, { font: "serif", weight: 600 });
    fadeIn(ls, frac("g6", 0.6), 0.4);

    // g7: next episode
    fadeOut([...bars, ...pv, ...tok, base, ...fL, rule, yo, st, st2, ls], at("g7", 0), 0.5);
    const nx = DATA.series.find(s => s.id === "ep19") || { n: 19, title: "Inside the transformer block" };
    const nt = L(sc, `Next: ${nx.title}`, 800, 330, 54, C.fg, { font: "serif", weight: 600 });
    const cs = ["scaled attention", "many heads", "the feed-forward network"].map(t => chip(sc, t, PK, { y: 470, size: 30 }));
    const wh = L(sc, "the same dot products, matrix products and softmax", 800, 590, 26, C.dim);
    write(nt, at("g7", 0.4), 1.0);
    rowLayout(cs, 800, 24);
    cs.forEach((c, i) => fadeIn(c, frac("g7", 0.45) + i * 0.4, 0.4));
    fadeIn(wh, frac("g7", 0.8), 0.4);
  }

  return { dot: dotChap, matmul, cost, softmax, gradient };
})();
