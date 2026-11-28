/* Episode 23 - The fine-tuning ladder (last episode). Contract: OUTLINE.md. N = episodes/ep23.py nums(). */
SCENES_BY_EP.ep23 = (() => {
  const PK = C.pink || "#ee82c6", FRZ = C.blue, OK = C.green, BAD = C.red;
  const hide = els => gsap.set(els, { autoAlpha: 0 });
  const ae = a => [a.line, a.tip];
  const neg = v => (v < 0 ? `−${Math.abs(v)}` : `${v}`);
  const pc = v => `${(v * 100).toFixed(1)} %`;
  const kfmt = v => Math.round(v).toLocaleString("en-US");
  const ROW = (N, kind) => N.rows.find(x => x.kind === kind);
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
  /* a column (vertical) or a row of number cells; top-left (x, y) */
  function cells(sc, vals, x, y, cs, color, o = {}) {
    const vert = o.vert !== false;
    const out = vals.map((v, i) => {
      const cx = x + (vert ? 0 : i * cs), cy = y + (vert ? i * cs : 0);
      const r = rect(sc, cx + 3, cy + 3, cs - 6, cs - 6, color, { rx: 6, sw: 2, fill: hexA(color, 0.1) });
      const t = L(sc, neg(v), cx + cs / 2, cy + cs / 2, o.size || 26, C.fg, { font: "mono", weight: 600 });
      return { r, t };
    });
    return { cells: out, rects: out.map(c => c.r), texts: out.map(c => c.t), all: out.flatMap(c => [c.r, c.t]) };
  }
  function matrix(sc, M, x, y, cs, color, o = {}) {
    const out = M.map((row, i) => row.map((v, j) => {
      const r = rect(sc, x + j * cs + 3, y + i * cs + 3, cs - 6, cs - 6, color, { rx: 6, sw: 2, fill: hexA(color, 0.1) });
      const t = L(sc, neg(v), x + j * cs + cs / 2, y + i * cs + cs / 2, o.size || 24, C.fg, { font: "mono", weight: 600 });
      return { r, t };
    }));
    const flat = out.flat();
    return { cells: out, rects: flat.map(c => c.r), texts: flat.map(c => c.t), all: flat.flatMap(c => [c.r, c.t]) };
  }
  const showCells = (g, t, d = 0.4) => { show(g.rects, t, d); fadeIn(g.texts, t + 0.1, d, { dy: 0, stagger: 0.03 }); };

  /* ---------------------------------------------------------------- the network: input -> layer 1 -> layer 2 -> head */
  const NY = 290, BX = { inp: 250, l1: 545, l2: 905, head: 1255 };
  function net(sc, o = {}) {
    const mk = (x, w, h, ttl, sub, st) => {
      const r = rect(sc, x - w / 2, NY - h / 2, w, h, C.grid, { fill: hexA(C.grid, 0.12) });
      const t = L(sc, ttl, x, NY - (sub ? 16 : 0), 26, C.fg, { weight: 600 });
      const s = sub ? L(sc, sub, x, NY + 22, 20, C.dim, { font: "mono" }) : null;
      const stt = st && o.status !== false ? L(sc, st, x, NY + h / 2 + 28, 21, C.dim, { weight: 600 }) : null;
      return { r, t, s, st: stt, x, w, els: [r, t, s, stt].filter(Boolean) };
    };
    const B = {
      inp: mk(BX.inp, 140, 150, "input", "8 numbers", null),
      l1: mk(BX.l1, 190, 200, "layer 1", "32 · ReLU", "—"),
      l2: mk(BX.l2, 190, 200, "layer 2", "32 · ReLU", "—"),
      head: mk(BX.head, 240, 150, "head", o.head || "linear 32 → 3", "—"),
    };
    const ar = [
      arrow(sc, BX.inp + 72, NY, BX.l1 - 98, NY, C.dim, 3, 12),
      arrow(sc, BX.l1 + 98, NY, BX.l2 - 98, NY, C.dim, 3, 12),
      arrow(sc, BX.l2 + 98, NY, BX.head - 123, NY, C.dim, 3, 12),
    ];
    const all = [...Object.values(B).flatMap(b => b.els), ...ar.flatMap(ae)];
    const showNet = (t) => {
      ["inp", "l1", "l2", "head"].forEach((k, i) => {
        show(B[k].r, t + i * 0.15, 0.4);
        fadeIn(B[k].els.slice(1), t + i * 0.15 + 0.05, 0.4, { dy: 6 });
      });
      ar.forEach((a, i) => drawArrow(a, t + 0.2 + i * 0.15, 0.3));
    };
    return { B, ar, all, showNet };
  }
  /* state: "frozen" (blue) or "trains" (pink); at time t, or now (t = null) */
  function setState(b, state, t) {
    const col = state === "frozen" ? FRZ : PK;
    const vars = { stroke: col, fill: hexA(col, state === "frozen" ? 0.08 : 0.16), duration: 0.4 };
    if (t === null) gsap.set(b.r, vars); else tl.to(b.r, vars, t);
    if (b.st) {
      if (t === null) { b.st.textContent = state; b.st.style.color = col; }
      else { swapText(b.st, t, state); tl.to(b.st, { color: col, duration: 0.3 }, t); }
    }
  }

  /* ---------------------------------------------------------------- the scoreboard: one row per rung */
  const ORDER = ["probe", "head", "top", "full", "adapter", "lora"];
  const COLX = { name: 290, tr: 820, b: 1040, a: 1260 }, BY0 = 500, BDY = 52;
  function board(sc, N, kinds) {
    const hdr = [L(sc, "rung", COLX.name, BY0, 21, C.dim, { anchor: "left" }), L(sc, "trainable weights", COLX.tr, BY0, 21, C.dim),
      L(sc, "task B", COLX.b, BY0, 21, C.dim), L(sc, "task A", COLX.a, BY0, 21, C.dim)];
    const ln = line(sc, COLX.name - 20, BY0 + 22, COLX.a + 170, BY0 + 22, C.grid, 2);
    const rows = {};
    kinds.forEach((k, i) => {
      const R = ROW(N, k), y = BY0 + 50 + i * BDY;
      const mod = k === "adapter" || k === "lora";
      const aVal = mod ? R.acc_a_removed : R.acc_a;
      const aCol = Math.abs(aVal - N.a0) < 1e-9 ? OK : BAD;
      const els = [
        L(sc, R.name, COLX.name, y, 25, C.fg, { anchor: "left", weight: 600 }),
        L(sc, kfmt(R.trainable), COLX.tr, y, 25, C.fg, { font: "mono" }),
        L(sc, pc(R.acc_b), COLX.b, y, 25, PK, { font: "mono", weight: 600 }),
        L(sc, pc(aVal), COLX.a, y, 25, aCol, { font: "mono", weight: 600 }),
      ];
      if (mod) els.push(L(sc, `${k === "lora" ? "LoRA" : "adapter"} removed`, COLX.a + 92, y, 17, C.dim, { anchor: "left" }));
      rows[k] = els;
    });
    return { hdr, ln, rows, all: [...hdr, ln, ...Object.values(rows).flat()] };
  }
  function showBoard(bd, t) { fadeIn(bd.hdr, t, 0.3, { dy: 0 }); draw(bd.ln, t, 0.4); }
  function showRow(bd, k, t, d = 0.4) { fadeIn(bd.rows[k], t, d, { dy: 6, stagger: 0.08 }); }
  const rungChip = (sc, txt, key) => { const c = chip(sc, txt, PK, { x: 800, y: 150, size: 22 }); fadeIn(c, at(key, 0.5), 0.4); return c; };

  /* ---------------------------------------------------------------- 1 the ladder */
  function ladder(sc, N) {
    // l1: the last episode of part 4
    const big = L(sc, "The fine-tuning ladder", 800, 380, 66, C.fg, { font: "serif", weight: 600 });
    const part = chip(sc, "Part 4 · Math by hand", PK, { x: 800, y: 260, size: 28 });
    const last = L(sc, "one trained network, one new task", 800, 500, 30, C.dim);
    fadeIn(part, at("l1", 0.3), 0.4);
    write(big, at("l1", 0.6), 1.2);
    fadeIn(last, frac("l1", 0.6), 0.5);
    fadeOut([big, part, last], at("l2", 0), 0.4);

    // l2: the pretrained body; fine-tuning = more gradient descent
    title(sc, "The ladder", "l2");
    const G = net(sc, { head: "task A · 32 → 4", status: false });
    G.showNet(at("l2", 0.3));
    const brk = S(sc.svg, "path", { d: `M${BX.l1 - 95},180 L${BX.l1 - 95},168 L${BX.l2 + 95},168 L${BX.l2 + 95},180` },
      { fill: "none", stroke: OK, strokeWidth: 3 });
    hide(brk);
    const brkL = L(sc, "the pretrained body", (BX.l1 + BX.l2) / 2, 140, 24, OK, { weight: 600 });
    draw(brk, frac("l2", 0.25), 0.5);
    fadeIn(brkL, frac("l2", 0.3), 0.4, { dy: 0 });
    const upd = L(sc, "fine-tuning:   w  ←  w − η · ∂loss/∂w      (episode 1)", 800, 520, 30, C.yellow, { font: "serif" });
    fadeIn(upd, frac("l2", 0.6), 0.5);

    // l3: task A
    const ta = chip(sc, `task A · 4 classes · ${kfmt(N.n_a)} examples · ${(N.a0 * 100).toFixed(1)} %`, OK, { x: 800, y: 620, size: 26 });
    fadeIn(ta, frac("l3", 0.4), 0.4);
    // l4: task B, few examples
    const tb = chip(sc, `task B · ${N.k_b} new classes · only ${N.n_b} examples`, PK, { x: 800, y: 700, size: 26 });
    fadeIn(tb, at("l4", 0.3), 0.4);
    const sq = [];
    for (let i = 0; i < N.n_b; i++) {
      const s = rect(sc, 800 - (N.n_b * 15) / 2 + i * 15, 760, 11, 11, PK, { rx: 2, sw: 0, fill: hexA(PK, 0.8) });
      sq.push(s);
    }
    tl.to(sq, { autoAlpha: 1, duration: 0.05, stagger: 0.025 }, frac("l4", 0.45));
    const sqL = L(sc, "60 labels", 800, 800, 20, C.dim);
    fadeIn(sqL, frac("l4", 0.8), 0.3, { dy: 0 });
    fadeOut([...G.all, brk, brkL, upd, ta, tb, ...sq, sqL], at("l5", 0), 0.4);

    // l5: the ladder, from cheap to expensive
    const lx1 = 560, lx2 = 760, yb = 800, yt = 200;
    const rails = [line(sc, lx1, yb + 30, lx1, yt - 30, C.dim, 6), line(sc, lx2, yb + 30, lx2, yt - 30, C.dim, 6)];
    draw(rails[0], at("l5", 0.1), 0.6); draw(rails[1], at("l5", 0.2), 0.6);
    const names = ["1  linear probe", "2  new head", "3  unfreeze the top", "4  adapter · LoRA", "5  full fine-tuning"];
    names.forEach((nm, i) => {
      const y = yb - i * ((yb - yt) / 4);
      const rg = line(sc, lx1, y, lx2, y, PK, 6);
      const lb = L(sc, nm, lx2 + 40, y, 30, C.fg, { anchor: "left", weight: 600 });
      draw(rg, frac("l5", 0.12 + i * 0.07), 0.3);
      fadeIn(lb, frac("l5", 0.14 + i * 0.07), 0.3, { dx: -10, dy: 0 });
    });
    const bot = L(sc, "the body stays frozen", lx1 - 40, yb, 24, FRZ, { anchor: "right" });
    const top = L(sc, "every weight trains", lx1 - 40, yt, 24, PK, { anchor: "right" });
    const cost = arrow(sc, 1260, yb - 10, 1260, yt + 10, C.yellow, 4, 16);
    const costL = L(sc, "more weights train", 1260, yb + 34, 22, C.yellow);
    fadeIn(bot, frac("l5", 0.55), 0.4, { dy: 0 });
    drawArrow(cost, frac("l5", 0.6), 0.8);
    fadeIn(costL, frac("l5", 0.6), 0.4, { dy: 0 });
    fadeIn(top, frac("l5", 0.8), 0.4, { dy: 0 });
  }

  /* ---------------------------------------------------------------- 2 the linear probe */
  function probe(sc, N) {
    title(sc, "The linear probe", "p1");
    rungChip(sc, "rung 1", "p1");
    const G = net(sc, { head: "linear 32 → 3" });
    G.showNet(at("p1", 0.3));
    setState(G.B.l1, "trains", null); setState(G.B.l2, "trains", null); setState(G.B.head, "trains", null);
    setState(G.B.l1, "frozen", frac("p1", 0.35));
    setState(G.B.l2, "frozen", frac("p1", 0.4));
    tl.to(G.B.head.r, { strokeWidth: 5, duration: 0.3, yoyo: true, repeat: 1 }, frac("p1", 0.7));

    // p2: the classifier of episode 3, 99 weights
    const fm = L(sc, "p = softmax(W h + b),   W: 3 × 32,   b: 3 numbers", 800, 470, 28, C.yellow, { font: "serif" });
    const cnt = L(sc, `3 × 32 + 3  =  ${ROW(N, "probe").trainable} weights train`, 800, 530, 30, PK, { weight: 600 });
    fadeIn(fm, at("p2", 0.3), 0.5);
    fadeIn(cnt, frac("p2", 0.6), 0.5);
    fadeOut([fm, cnt], at("p3", 0), 0.3);

    // p3: the scoreboard starts
    const bd = board(sc, N, ["probe"]);
    showBoard(bd, at("p3", 0.2));
    showRow(bd, "probe", frac("p3", 0.2));
    const same = L(sc, "the body did not change", COLX.a, BY0 + 95, 18, OK);
    fadeIn(same, frac("p3", 0.7), 0.3, { dy: 0 });

    // p4: a probe also measures the body
    const ms = chip(sc, "probe score = what the frozen features already hold", C.yellow, { x: 800, y: 700, size: 26 });
    fadeIn(ms, at("p4", 0.3), 0.4);
  }

  /* ---------------------------------------------------------------- 3 a new head, then unfreeze the top, then everything */
  function headChap(sc, N) {
    title(sc, "A new head, an unfrozen top", "h1");
    const rc = rungChip(sc, "rung 2", "h1");
    const G = net(sc, { head: "32 → 16 → 3" });
    G.showNet(at("h1", 0.3));
    setState(G.B.l1, "frozen", null); setState(G.B.l2, "frozen", null); setState(G.B.head, "trains", null);
    const bd = board(sc, N, ORDER.slice(0, 4));
    showBoard(bd, at("h1", 0.3));
    showRow(bd, "probe", at("h1", 0.4), 0.3);

    // h2: more weights, no gain
    showRow(bd, "head", at("h2", 0.3));
    const why = L(sc, "a head mixes the features; it cannot make new ones", 800, 800, 26, C.yellow);
    fadeIn(why, frac("h2", 0.55), 0.4, { dy: 0 });
    fadeOut(why, at("h3", 0), 0.3);

    // h3: unfreeze the top layer, linear head again
    swapText(rc, at("h3", 0.1), "rung 3");
    swapText(G.B.head.s, at("h3", 0.2), "linear 32 → 3");
    setState(G.B.l2, "trains", frac("h3", 0.4));
    // h4
    showRow(bd, "top", at("h4", 0.2));
    // h5: task A falls
    const aCell = bd.rows.top[3];
    pulse(aCell, frac("h5", 0.3), 1.3, 0.6);
    const fall = L(sc, "the top layer serves task A too: it forgets part of it", 800, 800, 26, BAD);
    fadeIn(fall, frac("h5", 0.35), 0.4, { dy: 0 });
    fadeOut(fall, at("h6", 0), 0.3);
    // h6: full fine-tuning
    swapText(rc, at("h6", 0.1), "the top rung");
    setState(G.B.l1, "trains", at("h6", 0.3));
    showRow(bd, "full", frac("h6", 0.35));
    pulse(bd.rows.full[3], frac("h6", 0.8), 1.3, 0.6);
  }

  /* ---------------------------------------------------------------- 4 the adapter */
  function adapter(sc, N) {
    title(sc, "The adapter", "a1");
    const rc = rungChip(sc, "rung 4", "a1");
    fadeOut(rc, at("a2", 0), 0.3);
    // a1: the block sits between two frozen layers
    const G = net(sc, { head: "linear 32 → 3" });
    G.showNet(at("a1", 0.3));
    setState(G.B.l1, "frozen", null); setState(G.B.l2, "frozen", null); setState(G.B.head, "trains", null);
    const ax = (BX.l1 + BX.l2) / 2;
    const ad = rect(sc, ax - 44, NY - 55, 88, 110, PK, { fill: hexA(PK, 0.25), sw: 3 });
    const adL = L(sc, "adapter", ax, NY - 80, 22, PK, { weight: 700 });
    show(ad, frac("a1", 0.45), 0.4);
    fadeIn(adL, frac("a1", 0.5), 0.4, { dy: 0 });
    tl.to(ae(G.ar[1]), { autoAlpha: 0.25, duration: 0.3 }, frac("a1", 0.45));
    fadeOut([...G.all, ad, adL], at("a2", 0), 0.4);

    // a2: the shape of the block
    const fy = 300;
    const fb = [
      box(sc, 200, fy, 160, 100, C.dim, "h", { sub: "32 numbers", size: 30 }),
      box(sc, 470, fy, 180, 100, PK, "down", { sub: "32 → 4", size: 28 }),
      box(sc, 720, fy, 150, 100, C.yellow, "ReLU", { sub: "4", size: 28 }),
      box(sc, 970, fy, 180, 100, PK, "up", { sub: "4 → 32", size: 28 }),
    ];
    const plus = L(sc, "+", 1200, fy, 60, OK, { weight: 700 });
    const outB = box(sc, 1400, fy, 160, 100, OK, "output", { sub: "32 numbers", size: 26 });
    const fa = [arrow(sc, 280, fy, 380, fy, C.dim, 3, 12), arrow(sc, 560, fy, 645, fy, C.dim, 3, 12),
      arrow(sc, 795, fy, 880, fy, C.dim, 3, 12), arrow(sc, 1060, fy, 1170, fy, C.dim, 3, 12), arrow(sc, 1230, fy, 1320, fy, C.dim, 3, 12)];
    const skip = S(sc.svg, "path", { d: `M200,${fy - 50} C200,${fy - 160} 1200,${fy - 160} 1200,${fy - 32}` },
      { fill: "none", stroke: OK, strokeWidth: 3, strokeDasharray: "8 6" });
    hide(skip);
    const skipL = L(sc, "the input goes around the block and adds", 700, fy - 140, 22, OK);
    fb.forEach((b, i) => fadeIn(b.els, frac("a2", 0.05 + i * 0.12), 0.4, { dy: 0 }));
    fa.slice(0, 3).forEach((a, i) => drawArrow(a, frac("a2", 0.1 + i * 0.12), 0.3));
    draw(skip, frac("a2", 0.62), 0.7);
    fadeIn(skipL, frac("a2", 0.7), 0.4, { dy: 0 });
    drawArrow(fa[3], frac("a2", 0.6), 0.3);
    fadeIn(plus, frac("a2", 0.7), 0.3, { dy: 0 });
    drawArrow(fa[4], frac("a2", 0.8), 0.3);
    fadeIn(outB.els, frac("a2", 0.85), 0.4, { dy: 0 });
    const fm = L(sc, "out  =  h  +  up · ReLU(down · h)", 800, 450, 30, C.yellow, { font: "serif" });
    fadeIn(fm, frac("a2", 0.9), 0.4);
    const flowAll = [...fb.flatMap(b => b.els), plus, ...outB.els, ...fa.flatMap(ae), skip, skipL];
    tl.to(flowAll, { autoAlpha: 0.0, duration: 0.4 }, at("a3", 0));
    tl.to(fm, { y: -285, duration: 0.5 }, at("a3", 0));     // the formula moves up under the title

    // a3-a5: one pass by hand, 4 numbers, bottleneck 2
    const Hd = N.hand, cs = 64, y0 = 290, X = 60;
    const gh = cells(sc, Hd.h, X + 120, y0, cs, C.dim);
    const lh = L(sc, "h", X + 152, y0 - 30, 28, C.fg, { font: "serif", weight: 600 });
    const gd = matrix(sc, Hd.down, X + 260, y0 + cs, cs, PK);
    const ld = L(sc, "down", X + 260 + 2 * cs, y0 + cs - 30, 24, PK, { weight: 600 });
    const gq = cells(sc, Hd.q, X + 560, y0 + cs, cs, PK);
    const lq = L(sc, "down · h", X + 592, y0 + cs - 30, 20, C.dim);
    const gg = cells(sc, Hd.g, X + 690, y0 + cs, cs, C.yellow);
    const lg = L(sc, "ReLU", X + 722, y0 + cs - 30, 22, C.yellow, { weight: 600 });
    const zeros = Hd.up.map(r => r.map(() => 0));
    const gu = matrix(sc, zeros, X + 830, y0, cs, PK);
    const lu = L(sc, "up", X + 830 + cs, y0 - 30, 24, PK, { weight: 600 });
    const gc = cells(sc, [0, 0, 0, 0], X + 1000, y0, cs, OK);
    const lc = L(sc, "change", X + 1032, y0 - 30, 20, C.dim);
    const gp = L(sc, "+", X + 1110, y0 + 2 * cs, 40, OK, { weight: 700 });
    const gh2 = cells(sc, Hd.h, X + 1150, y0, cs, C.dim);
    const lh2 = L(sc, "h", X + 1182, y0 - 30, 24, C.fg, { font: "serif", weight: 600 });
    const geq = L(sc, "=", X + 1260, y0 + 2 * cs, 40, C.fg);
    const go = cells(sc, Hd.h, X + 1300, y0, cs, OK);
    const lo = L(sc, "output", X + 1332, y0 - 30, 22, OK, { weight: 600 });
    // a3: h, down, then down · h and ReLU
    showCells(gh, at("a3", 0.2)); fadeIn(lh, at("a3", 0.2), 0.3, { dy: 0 });
    showCells(gd, frac("a3", 0.35)); fadeIn(ld, frac("a3", 0.35), 0.3, { dy: 0 });
    const t1 = L(sc, `1·${neg(Hd.h[0])} + 0·${neg(Hd.h[1])} + 1·${neg(Hd.h[2])} + 0·${neg(Hd.h[3])} = ${neg(Hd.q[0])}`, 800, 640, 24, C.dim, { font: "mono" });
    const t2 = L(sc, `0·${neg(Hd.h[0])} + 1·${neg(Hd.h[1])} + 0·${neg(Hd.h[2])} − 1·${neg(Hd.h[3])} = ${neg(Hd.q[1])}`, 800, 680, 24, C.dim, { font: "mono" });
    fadeIn(t1, frac("a3", 0.5), 0.3, { dy: 0 });
    fadeIn(t2, frac("a3", 0.6), 0.3, { dy: 0 });
    showCells(gq, frac("a3", 0.55)); fadeIn(lq, frac("a3", 0.55), 0.3, { dy: 0 });
    showCells(gg, frac("a3", 0.85)); fadeIn(lg, frac("a3", 0.85), 0.3, { dy: 0 });
    tl.to(gg.cells[1].r, { stroke: BAD, duration: 0.3 }, frac("a3", 0.9));
    fadeOut([t1, t2], at("a4", 0), 0.3);
    // a4: up starts at zero, so the output is h
    showCells(gu, at("a4", 0.2)); fadeIn(lu, at("a4", 0.2), 0.3, { dy: 0 });
    showCells(gc, frac("a4", 0.35)); fadeIn(lc, frac("a4", 0.35), 0.3, { dy: 0 });
    fadeIn([gp, geq], frac("a4", 0.45), 0.3, { dy: 0 });
    showCells(gh2, frac("a4", 0.45)); fadeIn(lh2, frac("a4", 0.45), 0.3, { dy: 0 });
    showCells(go, frac("a4", 0.6)); fadeIn(lo, frac("a4", 0.6), 0.3, { dy: 0 });
    const st = L(sc, "up = 0  →  change = 0  →  output = h: the model starts exactly as before", 800, 650, 24, OK);
    fadeIn(st, frac("a4", 0.7), 0.4, { dy: 0 });
    fadeOut(st, at("a5", 0), 0.3);
    // a5: after training
    gu.cells.forEach((row, i) => row.forEach((c, j) => {
      swapText(c.t, at("a5", 0.3) + (i * 2 + j) * 0.06, neg(Hd.up[i][j]));
      tl.to(c.r, { fill: hexA(PK, 0.3), duration: 0.3 }, at("a5", 0.3));
    }));
    const lu2 = L(sc, "(after training)", X + 830 + cs, y0 + 4 * cs + 24, 18, C.dim);
    fadeIn(lu2, at("a5", 0.3), 0.3, { dy: 0 });
    gc.cells.forEach((c, i) => swapText(c.t, frac("a5", 0.35) + i * 0.1, neg(Hd.change[i])));
    go.cells.forEach((c, i) => swapText(c.t, frac("a5", 0.65) + i * 0.1, neg(Hd.out[i])));
    tl.to(gc.rects, { fill: hexA(OK, 0.3), duration: 0.3 }, frac("a5", 0.35));
    tl.to(go.rects, { fill: hexA(OK, 0.3), duration: 0.3 }, frac("a5", 0.65));
    const handAll = [gh, gd, gq, gg, gu, gc, gh2, go].flatMap(g => g.all).concat([lh, lh2, ld, lq, lg, lu, lu2, lc, gp, geq, lo, fm]);
    fadeOut(handAll, at("a6", 0), 0.4);

    // a6: the scoreboard with the adapter
    const bd = board(sc, N, ORDER.slice(0, 5));
    const bot = L(sc, `bottleneck ${N.bottleneck}:  down 4 × 32  +  up 32 × 4  (+ biases)  +  the head`, 800, 420, 24, C.dim);
    fadeIn(bot, at("a6", 0.3), 0.4, { dy: 0 });
    showBoard(bd, at("a6", 0.3));
    ORDER.slice(0, 4).forEach((k, i) => showRow(bd, k, at("a6", 0.4) + i * 0.08, 0.3));
    showRow(bd, "adapter", frac("a6", 0.55));
    // a7: remove the adapter, task A is back
    pulse(bd.rows.adapter[3], frac("a7", 0.15), 1.3, 0.6);
    fadeOut(bot, at("a7", 0), 0.3);
    const base = chip(sc, "one frozen base", FRZ, { x: 560, y: 420, size: 24 });
    const per = ["adapter for task B", "adapter for task C", "adapter for task D"].map(s => chip(sc, s, PK, { x: 800, y: 420, size: 20 }));
    rowLayout([base, ...per], 800, 20);
    fadeIn(base, frac("a7", 0.5), 0.3);
    per.forEach((c, i) => fadeIn(c, frac("a7", 0.58 + i * 0.1), 0.3));
  }

  /* ---------------------------------------------------------------- 5 choose a rung, and the end of the series */
  function choose(sc, N) {
    const ttl = title(sc, "Choose a rung", "c1");
    // c1-c2: the full table, with the inference cost
    const cols = { name: 160, tr: 610, b: 820, a: 1030, f: 1310 }, ty = 190, dy = 62;
    const hd = [["rung", cols.name, "left"], ["trainable", cols.tr], ["task B", cols.b], ["task A kept", cols.a], ["extra FLOPs at inference", cols.f]]
      .map(([t, x, an]) => L(sc, t, x, ty, 22, C.dim, { anchor: an || "middle" }));
    const hl = line(sc, cols.name - 20, ty + 24, cols.f + 170, ty + 24, C.grid, 2);
    const base = ROW(N, "probe").flops;
    const rows = ORDER.map((k, i) => {
      const R = ROW(N, k), y = ty + 60 + i * dy;
      const mod = k === "adapter" || k === "lora";
      const aVal = mod ? R.acc_a_removed : R.acc_a, kept = Math.abs(aVal - N.a0) < 1e-9;
      const ex = (R.flops - base) / base * 100;
      return {
        k, y,
        main: [L(sc, R.name, cols.name, y, 26, C.fg, { anchor: "left", weight: 600 }), L(sc, kfmt(R.trainable), cols.tr, y, 26, C.fg, { font: "mono" }),
          L(sc, pc(R.acc_b), cols.b, y, 26, PK, { font: "mono", weight: 600 }),
          L(sc, kept ? (mod ? "yes, remove it" : "yes") : `no · ${pc(aVal)}`, cols.a, y, 24, kept ? OK : BAD, { weight: 600 })],
        fl: L(sc, k === "lora" ? "+0 % (merged)" : `+${ex.toFixed(0)} %`, cols.f, y, 26, ex > 0.5 ? C.yellow : C.dim, { font: "mono", weight: 600 }),
      };
    });
    fadeIn(hd.slice(0, 4), at("c1", 0.3), 0.3, { dy: 0 });
    draw(hl, at("c1", 0.3), 0.5);
    rows.slice(0, 5).forEach((r, i) => fadeIn(r.main, at("c1", 0.4) + i * 0.08, 0.3, { dy: 0 }));
    fadeIn(rows[5].main, frac("c1", 0.45), 0.4, { dy: 6, stagger: 0.08 });
    const hiL = rect(sc, cols.name - 24, rows[5].y - 26, cols.f + 190 - cols.name, 52, PK, { fill: hexA(PK, 0.08), sw: 2 });
    show(hiL, frac("c1", 0.45), 0.4);
    // c2: FLOPs
    fadeIn(hd[4], at("c2", 0.2), 0.3, { dy: 0 });
    rows.forEach((r, i) => fadeIn(r.fl, at("c2", 0.3) + i * 0.1, 0.3, { dy: 0 }));
    tl.to(hiL, { attr: { y: rows[4].y - 26 }, stroke: C.yellow, duration: 0.5 }, frac("c2", 0.35));
    tl.to(hiL, { attr: { y: rows[5].y - 26 }, stroke: OK, duration: 0.5 }, frac("c2", 0.75));
    const small = L(sc, `a toy network is small; at a real width, one adapter is about ${N.real_pct} % of one weight matrix`, 800, ty + 60 + 6 * dy, 19, C.dim);
    fadeIn(small, frac("c2", 0.5), 0.4, { dy: 0 });
    const tab = [...hd, hl, ...rows.flatMap(r => [...r.main, r.fl]), hiL, small];
    // c3-c4: the rule
    tl.to(tab, { autoAlpha: 0.0, duration: 0.4 }, at("c3", 0));
    const lx1 = 260, lx2 = 420, yb = 760, yt = 240;
    const rails = [line(sc, lx1, yb + 30, lx1, yt - 30, C.dim, 6), line(sc, lx2, yb + 30, lx2, yt - 30, C.dim, 6)];
    const rungs = [0, 1, 2, 3, 4].map(i => line(sc, lx1, yb - i * 130, lx2, yb - i * 130, PK, 6));
    draw(rails[0], at("c3", 0.2), 0.4); draw(rails[1], at("c3", 0.25), 0.4);
    rungs.forEach((g, i) => draw(g, at("c3", 0.3) + i * 0.08, 0.25));
    const climber = S(sc.svg, "circle", { cx: (lx1 + lx2) / 2, cy: yb, r: 16 }, { fill: C.yellow });
    hide(climber);
    show(climber, frac("c3", 0.3), 0.3);
    tl.to(climber, { attr: { cy: yb - 130 }, duration: 0.5 }, frac("c3", 0.6));
    const ev = L(sc, "evals say so  →  climb one rung", 700, 400, 30, C.yellow, { anchor: "left", weight: 600 });
    const st = L(sc, "start at the bottom", 700, 320, 30, C.fg, { anchor: "left" });
    fadeIn(st, frac("c3", 0.15), 0.4, { dy: 0 });
    fadeIn(ev, frac("c3", 0.55), 0.4, { dy: 0 });
    const r1 = chip(sc, "many tasks on one base  →  adapters or LoRA", PK, { x: 1000, y: 540, size: 26 });
    const r2 = chip(sc, "a very different task, much data  →  full fine-tuning", C.orange, { x: 1000, y: 630, size: 26 });
    fadeIn(r1, at("c4", 0.2), 0.4);
    fadeIn(r2, frac("c4", 0.5), 0.4);
    const ruleAll = [...rails, ...rungs, climber, ev, st, r1, r2, ttl];
    fadeOut(ruleAll, at("c5", 0), 0.5);

    // c5-c6: the whole series, one row per part
    const end1 = H(sc, "The series", { y: 78, size: 56, font: "serif", weight: 600 });
    gsap.set(end1, { autoAlpha: 0 });
    fadeIn(end1, at("c5", 0.4), 0.6);
    const ser = DATA.series;
    const partOf = lv => (["Deep dive", "Serving", "Math by hand"].includes(lv) ? lv : "core");
    const rowsDef = [];
    ser.forEach((s, i) => {
      const p = partOf(s.level);
      if (!rowsDef.length || rowsDef[rowsDef.length - 1].p !== p) rowsDef.push({ p, a: i, b: i + 1 });
      else rowsDef[rowsDef.length - 1].b = i + 1;
    });
    const partName = { core: ["Part 1 · the core course", C.dim], "Deep dive": ["Part 2 · deep dives", LEVEL_COLOR["Deep dive"]],
      Serving: ["Part 3 · serving", LEVEL_COLOR.Serving], "Math by hand": ["Part 4 · math by hand", PK] };
    const RY = [215, 365, 515, 665], CW = 196, CH = 96, SP = 214;
    const cards = [], plabs = [];
    rowsDef.forEach(({ p, a, b }, r) => {
      const n = b - a;
      for (let i = a; i < b; i++) {
        const s = ser[i], x = 800 + (i - a - (n - 1) / 2) * SP, y = RY[r] ?? RY[RY.length - 1], col = LEVEL_COLOR[s.level] || C.grid;
        const rr = rect(sc, x - CW / 2, y - CH / 2, CW, CH, col, { fill: hexA(col, 0.08), rx: 12, sw: 2.5 });
        const nn = H(sc, `Episode ${s.n}`, { x, y: y - 28, size: 16, color: C.dim, font: "mono" });
        const tt = H(sc, s.title.replace(/-/g, "‑"), { x, y: y + 12, size: 19, weight: 600, wrap: 180 });
        cards.push({ rr, nn, tt, col, row: r });
      }
      const [nm, col] = partName[p] || [p, C.dim];
      plabs.push(L(sc, nm, 800, (RY[r] ?? RY[RY.length - 1]) - CH / 2 - 22, 19, col, { weight: 600 }));
    });
    const showCard = (i, t) => { if (!cards[i]) return; show(cards[i].rr, t, 0.4); fadeIn([cards[i].nn, cards[i].tt], t + 0.05, 0.4, { dy: 8 }); };
    fadeIn(plabs[0], frac("c5", 0.3), 0.4, { dy: 0 });
    const n0 = rowsDef[0].b;
    for (let i = 0; i < n0; i++) showCard(i, frac("c5", 0.35 + i * (0.55 / n0)));
    rowsDef.slice(1).forEach((rd, n) => {
      const t = frac("c6", 0.05 + n * 0.27);
      fadeIn(plabs[n + 1], t, 0.4, { dy: 0 });
      for (let i = rd.a; i < rd.b; i++) showCard(i, t + 0.1 + (i - rd.a) * 0.1);
    });
    const last = cards[cards.length - 1];
    if (last) tl.to(last.rr, { fill: hexA(last.col, 0.25), strokeWidth: 4, duration: 0.5 }, frac("c6", 0.95));
    // c7: the call to action
    const steps = ["take one formula", "calculate it on paper", "check it with code"];
    const cta = steps.map((s, i) => chip(sc, `${i + 1}  ${s}`, [PK, C.yellow, OK][i], { x: 800, y: 808, size: 28 }));
    rowLayout(cta, 800, 30);
    cta.forEach((c, i) => fadeIn(c, frac("c7", [0.05, 0.35, 0.65][i]), 0.4));
  }

  return { ladder, probe, head: headChap, adapter, choose };
})();
