/* Episode 5 - Shor and the threat. Contract: OUTLINE.md. N = episodes/ep5.py nums(). */
SCENES_BY_EP.ep5 = (() => {
  const hide = els => gsap.set(els, { autoAlpha: 0 });
  const ae = a => [a.line, a.tip];
  const fm = v => Math.round(v).toLocaleString("en-US");
  const pct = v => `${(v * 100).toFixed(1)} %`;
  function title(sc, text, key) {
    const e = H(sc, text, { y: 78, size: 54, font: "serif", weight: 600 });
    write(e, at(key, 0.1), 1.0);
    return e;
  }
  const L = (sc, text, x, y, size, color, o = {}) => H(sc, text, Object.assign({ x, y, size: size || 24, color: color || C.fg }, o));
  function rect(sc, x, y, w, h, color, o = {}) {
    const r = S(sc.svg, "rect", { x, y, width: w, height: h, rx: o.rx ?? 12 },
      { fill: o.fill === undefined ? hexA(color, 0.1) : o.fill, stroke: color, strokeWidth: o.sw ?? 2.5, strokeDasharray: o.dash || "" });
    hide(r);
    return r;
  }
  function line(sc, x1, y1, x2, y2, color, w = 2, dash = "") {
    const l = S(sc.svg, "line", { x1, y1, x2, y2 }, { stroke: color, strokeWidth: w, strokeDasharray: dash, strokeLinecap: "round" });
    hide(l);
    return l;
  }
  const inn = (els, t, d = 0.45, o = {}) => fadeIn(els, t, d, Object.assign({ dy: 8 }, o));
  const out = (els, t, d = 0.35) => fadeOut(els, t, d);

  /* ================================================================ 1 the period */
  function period(sc, N) {
    const s = N.small[0];
    title(sc, "One question: the period", "p1");

    // p1: Grover vs Shor
    const g = [rect(sc, 190, 300, 540, 220, C.purple), L(sc, "Grover (last episode)", 460, 360, 30, C.purple, { weight: 700 }),
      L(sc, "halves the exponent", 460, 440, 34)];
    const h = [rect(sc, 870, 300, 540, 220, C.red), L(sc, "Shor", 1140, 360, 30, C.red, { weight: 700 }),
      L(sc, "solves the problem itself", 1140, 440, 34)];
    show(g[0], at("p1", 0.2)); inn(g.slice(1), at("p1", 0.3));
    show(h[0], frac("p1", 0.55)); inn(h.slice(1), frac("p1", 0.6));
    out([...g, ...h], at("p2", 0));

    // p2: factoring
    const eq = L(sc, "N  =  p × q", 800, 290, 64, C.fg, { font: "serif", weight: 600 });
    const a1 = arrow(sc, 560, 400, 1040, 400, C.green, 4);
    const a1t = L(sc, "multiply p and q: easy", 800, 370, 24, C.green);
    const a2 = arrow(sc, 1040, 470, 560, 470, C.red, 4);
    const a2t = L(sc, "find p and q from N: hard, classically", 800, 505, 24, C.red);
    const sw = chip(sc, "Shor:  factoring  →  find a period", C.yellow, { x: 800, y: 650, size: 32 });
    inn(eq, at("p2", 0.1));
    drawArrow(a1, at("p2", 0.8), 0.5); inn(a1t, at("p2", 0.9));
    drawArrow(a2, frac("p2", 0.4), 0.5); inn(a2t, frac("p2", 0.45));
    inn(sw, frac("p2", 0.72));
    out([eq, a1t, a2t, sw, ...ae(a1), ...ae(a2)], at("p3", 0));

    // p3, p4: the powers
    const X0 = 230, W = 100, Y = 250;
    const head = L(sc, `N = ${s.n},  base a = ${s.a}`, 800, 165, 32, C.yellow, { weight: 600 });
    const lx = L(sc, "x", X0 - 24, Y - 30, 24, C.dim, { anchor: "right", font: "mono" });
    const lv = L(sc, `${s.a}ˣ mod ${s.n}`, X0 - 24, Y + 40, 24, C.dim, { anchor: "right", font: "mono" });
    inn(head, at("p3", 0.1)); inn([lx, lv], at("p3", 0.4));
    const cells = s.powers.map((v, i) => {
      const x = X0 + i * W;
      const r = rect(sc, x + 4, Y, W - 8, 80, v === 1 ? C.yellow : C.blue, { rx: 8 });
      const t = L(sc, String(v), x + W / 2, Y + 40, 34, C.fg, { font: "mono", weight: 600 });
      const i_ = L(sc, String(i), x + W / 2, Y - 30, 22, C.dim, { font: "mono" });
      return [r, t, i_];
    });
    const showCell = (i, t) => { show(cells[i][0], t, 0.25); inn(cells[i].slice(1), t, 0.25, { dy: 5 }); };
    for (let i = 0; i < 4; i++) showCell(i, frac("p3", 0.2 + i * 0.17));
    const times = L(sc, `each step: × ${s.a}, keep the remainder after division by ${s.n}`, 800, 375, 24, C.dim);
    inn(times, frac("p3", 0.45));
    showCell(4, frac("p4", 0.3));
    for (let i = 5; i < s.powers.length; i++) showCell(i, frac("p4", 0.45) + (i - 5) * 0.12);
    out(times, frac("p4", 0.5));
    const br = [];
    for (let k = 0; k * s.r < s.powers.length; k++) {
      const x1 = X0 + k * s.r * W + 8, x2 = X0 + (k + 1) * s.r * W - 8;
      const p = S(sc.svg, "path", { d: `M${x1},345 L${x1},358 L${x2},358 L${x2},345` }, { fill: "none", stroke: C.yellow, strokeWidth: 3 });
      hide(p);
      draw(p, frac("p4", 0.55) + k * 0.3, 0.4);
      br.push(p);
    }
    const per = L(sc, `the pattern repeats: period r = ${s.r}`, 800, 396, 30, C.yellow, { weight: 700 });
    inn(per, frac("p4", 0.75));

    // p5, p6: from the period to the factors
    const e1 = L(sc, `a^(r/2) = ${s.a}^${s.r / 2} = ${s.raw_half}`, 800, 485, 36, C.fg, { font: "mono" });
    const e2 = L(sc, `${s.raw_half} mod ${s.n} = ${s.half}`, 800, 545, 36, C.teal, { font: "mono", weight: 600 });
    inn(e1, frac("p5", 0.25)); inn(e2, frac("p5", 0.7));
    const c1 = L(sc, `${s.half} − 1 = ${s.half - 1}`, 560, 625, 34, C.fg, { font: "mono" });
    const c2 = L(sc, `${s.half} + 1 = ${s.half + 1}`, 1040, 625, 34, C.fg, { font: "mono" });
    inn(c1, at("p6", 0.3)); inn(c2, frac("p6", 0.2));
    const d1 = L(sc, `gcd(${s.half - 1}, ${s.n}) = ${s.factors[0]}`, 560, 695, 34, C.green, { font: "mono", weight: 600 });
    const d2 = L(sc, `gcd(${s.half + 1}, ${s.n}) = ${s.factors[1]}`, 1040, 695, 34, C.green, { font: "mono", weight: 600 });
    inn(d1, frac("p6", 0.55)); inn(d2, frac("p6", 0.65));
    const f = chip(sc, `${s.factors[0]} × ${s.factors[1]} = ${s.n}`, C.green, { x: 800, y: 790, size: 36 });
    inn(f, frac("p6", 0.88));
    out([head, lx, lv, per, e1, e2, c1, c2, d1, d2, f, ...br, ...cells.flat()], at("p7", 0));

    // p7: the hard part
    const col = [380, 640, 940, 1230];
    const hd = ["N = p × q", "bits", "period r (a = 2)", "r / N"].map((t, i) => L(sc, t, col[i], 250, 24, C.dim));
    const hl = line(sc, 270, 285, 1330, 285, C.grid, 2);
    inn(hd, at("p7", 0.3)); draw(hl, at("p7", 0.3), 0.4);
    N.larger.forEach((r, i) => {
      const y = 345 + i * 80;
      const row = [fm(r.n), String(r.bits), fm(r.r), (r.r / r.n).toFixed(2)]
        .map((t, j) => L(sc, t, col[j], y, 34, j === 2 ? C.yellow : C.fg, { font: "mono", weight: j === 2 ? 600 : 400 }));
      inn(row, frac("p7", 0.2 + i * 0.14));
    });
    const m = L(sc, "found one multiplication at a time", 800, 600, 26, C.dim);
    const big = chip(sc, "RSA-2048: N has 2,048 bits — this search never ends in practice", C.red, { x: 800, y: 700, size: 28 });
    inn(m, frac("p7", 0.55)); inn(big, frac("p7", 0.65));
  }

  /* ================================================================ 2 the circuit */
  function shorScene(sc, N) {
    const A = N.shor[0], B = N.shor[1], s = N.small[0];
    title(sc, "Shor's circuit", "s1");
    const Y1 = 240, Y2 = 390;
    const w1 = line(sc, 360, Y1, 1330, Y1, C.dim, 4), w2 = line(sc, 360, Y2, 1330, Y2, C.dim, 4);
    const r1 = L(sc, "x register (8 qubits)", 340, Y1, 24, C.fg, { anchor: "right" });
    const r2 = L(sc, "work register", 340, Y2, 24, C.fg, { anchor: "right" });
    draw(w1, at("s1", 0.2), 0.6); draw(w2, at("s1", 0.35), 0.6); inn([r1, r2], at("s1", 0.3));
    const gate = (cx, cy, w, h, label, color) => {
      const r = rect(sc, cx - w / 2, cy - h / 2, w, h, color, { fill: C.stage, sw: 3 });
      const t = L(sc, label, cx, cy, 28, color, { weight: 700 });
      return [r, t];
    };
    const gH = gate(450, Y1, 90, 86, "H", C.blue);
    const gU = gate(700, (Y1 + Y2) / 2, 250, Y2 - Y1 + 96, `${s.a}ˣ mod ${s.n}`, C.teal);
    const gQ = gate(990, Y1, 170, 86, "QFT⁻¹", C.yellow);
    const gM = gate(1220, Y1, 140, 86, "measure", C.red);
    const showGate = (g, t) => { show(g[0], t, 0.35); inn(g[1], t + 0.05, 0.35, { dy: 4 }); };
    showGate(gH, frac("s1", 0.4));
    const f1 = L(sc, "state:  Σₓ |x⟩                (all x, 0 … 255, at once as amplitudes)", 800, 530, 30, C.blue, { font: "mono" });
    inn(f1, frac("s1", 0.6));
    out(f1, at("s2", 0.2));
    showGate(gU, at("s2", 0.4));
    const f2 = L(sc, `state:  Σₓ |x⟩ |${s.a}ˣ mod ${s.n}⟩`, 800, 530, 34, C.teal, { font: "mono" });
    inn(f2, frac("s2", 0.35));
    const ent = chip(sc, "the two registers are entangled", C.teal, { x: 800, y: 610, size: 28 });
    inn(ent, frac("s2", 0.75));
    out([ent], at("s3", 0));
    showGate(gM, at("s3", 0.3));
    const shot = L(sc, `measure now  →  one random x and one value ${s.a}ˣ mod ${s.n}`, 800, 620, 30, C.red);
    const shot2 = L(sc, "one sample cannot show the period", 800, 675, 26, C.dim);
    inn(shot, frac("s3", 0.1)); inn(shot2, frac("s3", 0.6));
    out([f2, shot, shot2], at("s4", 0));
    showGate(gQ, at("s4", 0.2));

    // s4: phasors. The x values of one branch are 0, 4, 8, 12; phase = x * y / 256 turns.
    const phasor = (cx, cy, y, color, label, sum) => {
      const els = [];
      const circ = S(sc.svg, "circle", { cx, cy, r: 92 }, { fill: "none", stroke: C.faint, strokeWidth: 2 });
      hide(circ); els.push(circ);
      [0, 4, 8, 12].forEach((x, i) => {
        const ang = -2 * Math.PI * x * y / A.q, len = 90 - (y === 64 ? i * 18 : 0);
        const a = arrow(sc, cx, cy, cx + len * Math.cos(ang), cy - len * Math.sin(ang), color, y === 64 ? 6 - i : 4, 14);
        els.push(...ae(a));
      });
      els.push(L(sc, label, cx, cy - 122, 24, color, { weight: 600 }));
      els.push(L(sc, sum, cx, cy + 124, 24, color));
      return els;
    };
    const pa = phasor(480, 660, 64, C.green, "output y = 64", "four arrows agree: add");
    const pb = phasor(1100, 660, 16, C.red, "output y = 16", "four directions: cancel");
    const pn = L(sc, "one branch: x = 0, 4, 8, 12", 790, 660, 22, C.dim);
    inn(pa, frac("s4", 0.35)); inn(pn, frac("s4", 0.35)); inn(pb, frac("s4", 0.65));

    const circuit = [w1, w2, r1, r2, ...gH, ...gU, ...gQ, ...gM];
    out([...circuit, ...pa, ...pb, pn], at("s5", 0));

    // s5-s7: the distribution for N = 15
    const ax = axes(sc, { x: 220, y: 250, w: 1160, h: 380, xr: [-8, A.q], yr: [0, 0.3], xticks: [0, 64, 128, 192, 256],
      yticks: [0, 0.1, 0.2, 0.3], yfmt: v => `${Math.round(v * 100)} %`, xlabel: "measured output y of the x register", grid: true });
    const cap = L(sc, `N = ${A.n}, a = ${A.a}: chance of each output (ideal simulation)`, 800, 165, 28, C.fg);
    ax.show(at("s5", 0.1), 0.6); inn(cap, at("s5", 0.2));
    const bars = A.peaks.map((p, i) => {
      const r = rect(sc, ax.X(p.y) - 7, ax.Y(p.p), 14, ax.Y(0) - ax.Y(p.p), C.yellow, { rx: 2, sw: 0, fill: C.yellow });
      const t = L(sc, String(p.y), ax.X(p.y), ax.Y(p.p) - 24, 28, C.yellow, { font: "mono", weight: 700 });
      show(r, frac("s5", 0.62) + i * 0.3, 0.3); inn(t, frac("s5", 0.62) + i * 0.3, 0.3);
      return [r, t];
    });
    const k = A.peaks[1];
    const ok = chip(sc, `64 / ${A.q} = ${k.frac}  →  r = ${k.r}  →  ${k.factors[0]} × ${k.factors[1]} ✓`, C.green, { x: 800, y: 775, size: 30 });
    inn(ok, frac("s6", 0.45));
    tl.to(bars[1][0], { fill: C.green, duration: 0.3 }, at("s6", 0.4));
    out(ok, at("s7", 0));
    [[0, "0: nothing"], [2, `128: ${A.peaks[2].frac}, fails`]].forEach(([i, text], n) => {
      tl.to(bars[i][0], { fill: C.red, duration: 0.3 }, at("s7", 0.4 + n * 0.8));
      const t = L(sc, text, ax.X(A.peaks[i].y) + (i === 0 ? 60 : 0), ax.Y(A.peaks[i].p) - 68, 24, C.red, { weight: 600 });
      inn(t, at("s7", 0.4 + n * 0.8));
      bars[i].push(t);
    });
    const again = chip(sc, `chance of factors in one run: ${Math.round(A.success * 100)} %  →  run again`, C.yellow, { x: 800, y: 775, size: 28 });
    inn(again, frac("s7", 0.55));
    out([...ax.all, cap, again, ...bars.flat()], at("s8", 0));

    // s8: N = 21
    const cap2 = L(sc, `N = ${B.n}, a = ${B.a}: ${B.q} outputs, and 6 does not divide ${B.q}`, 800, 150, 28, C.fg);
    inn(cap2, at("s8", 0.1));
    const a2 = axes(sc, { x: 220, y: 220, w: 1160, h: 220, xr: [-8, B.q], yr: [0, 0.18], xticks: [0, 85, 171, 256, 341, 427, 512],
      yticks: [0, 0.1], yfmt: v => `${Math.round(v * 100)} %` });
    a2.show(at("s8", 0.2), 0.5);
    const b2 = [];
    B.prob.forEach((p, y) => {
      if (p < 0.0005) return;
      b2.push(rect(sc, a2.X(y) - 2.5, a2.Y(p), 5, a2.Y(0) - a2.Y(p), C.yellow, { rx: 0, sw: 0, fill: C.yellow }));
    });
    show(b2, at("s8", 0.8), 0.5);
    const zl = L(sc, "zoom: outputs 80 … 90", 220, 535, 24, C.dim, { anchor: "left" });
    const z = axes(sc, { x: 220, y: 570, w: 620, h: 190, xr: [79, 91], yr: [0, 0.13], xticks: [80, 82, 84, 86, 88, 90],
      yticks: [0, 0.1], yfmt: v => `${Math.round(v * 100)} %` });
    z.show(frac("s8", 0.25), 0.5); inn(zl, frac("s8", 0.25));
    const zb = [];
    for (let y = 80; y <= 90; y++) {
      const p = B.prob[y];
      zb.push(rect(sc, z.X(y) - 15, z.Y(p), 30, Math.max(1, z.Y(0) - z.Y(p)), y === 85 ? C.green : C.yellow,
        { rx: 2, sw: 0, fill: y === 85 ? C.green : C.yellow }));
    }
    show(zb, frac("s8", 0.35), 0.4);
    const pk = B.peaks[1];
    const t1 = L(sc, `${pk.y} / ${B.q}  ≈  ${pk.frac}`, 1140, 600, 36, C.fg, { font: "mono" });
    const t2 = L(sc, `continued fractions  →  r = ${pk.r} ✓`, 1140, 665, 30, C.green, { weight: 600 });
    const t3 = L(sc, `one run succeeds: ${pct(B.success)}`, 1140, 725, 24, C.dim);
    inn(t1, frac("s8", 0.55)); inn(t2, frac("s8", 0.72)); inn(t3, frac("s8", 0.85));
    out([cap2, zl, t1, t2, t3, ...a2.all, ...z.all, ...b2, ...zb], at("s9", 0));

    // s9: the shortcuts
    const bx = rect(sc, 300, 200, 1000, 500, C.orange);
    const hh = L(sc, "What this classical simulation does not show", 800, 265, 34, C.orange, { weight: 700 });
    show(bx, at("s9", 0.1)); inn(hh, at("s9", 0.2));
    const items = ["no noise, no errors, no error correction", `${s.a}ˣ mod N: calculated classically for every x`,
      "no gate circuit for the modular arithmetic", "the whole state is stored: it doubles with each qubit"];
    items.forEach((t, i) => inn(L(sc, "• " + t, 380, 355 + i * 66, 30, C.fg, { anchor: "left" }), frac("s9", 0.15 + i * 0.13)));
    inn(chip(sc, "it shows the mathematics, not the speed", C.yellow, { x: 800, y: 650, size: 30 }), frac("s9", 0.75));
  }

  /* ================================================================ 3 what breaks */
  function broken(sc, N) {
    title(sc, "What breaks, what weakens", "b1");
    const ax = axes(sc, { x: 260, y: 220, w: 960, h: 480, xr: [512, 4096], yr: [0, 50], xticks: [512, 1024, 2048, 3072, 4096],
      yticks: [0, 10, 20, 30, 40, 50], yfmt: v => `10^${v}`, xlabel: "RSA key size (bits)", ylabel: "work (log scale)", grid: true });
    ax.show(at("b1", 0.1), 0.7);
    const series = (key, color) => {
      const p = S(sc.svg, "path", { d: pathD(N.growth.map(g => [ax.X(g.bits), ax.Y(g[key])])) },
        { fill: "none", stroke: color, strokeWidth: 5, strokeLinecap: "round" });
      hide(p);
      return p;
    };
    const ps = series("shor", C.yellow), pc = series("classical", C.red);
    const last = N.growth[N.growth.length - 1];
    const ls = L(sc, "Shor: bits³", 1250, ax.Y(last.shor), 28, C.yellow, { anchor: "left", weight: 600 });
    const lc = L(sc, "number field sieve", 1250, ax.Y(last.classical), 28, C.red, { anchor: "left", weight: 600 });
    draw(ps, frac("b1", 0.2), 1.0); inn(ls, frac("b1", 0.35));
    draw(pc, frac("b1", 0.6), 1.2); inn(lc, frac("b1", 0.75));
    const warn = L(sc, "growth only: constants and error correction ignored — not running times", 800, 815, 24, C.dim);
    inn(warn, frac("b1", 0.4));
    out([...ax.all, ps, pc, ls, lc, warn], at("b2", 0));

    // b2-b5: two columns
    const col = (x, color, head, sub) => {
      const r = rect(sc, x, 160, 640, 520, color, { fill: hexA(color, 0.06) });
      const t = L(sc, head, x + 320, 205, 36, color, { weight: 700 });
      const u = L(sc, sub, x + 320, 252, 22, C.dim);
      return [r, t, u];
    };
    const lft = col(120, C.red, "broken", "Shor's algorithm");
    const rgt = col(840, C.orange, "weakened only", "Grover's algorithm");
    show(lft[0], at("b2", 0.1)); inn(lft.slice(1), at("b2", 0.2));
    const brokenRows = N.table.filter(r => r.effect === "broken");
    const weakRows = N.table.filter(r => r.effect !== "broken");
    const row = (r, x, y) => [L(sc, r.alg, x, y, 30, C.fg, { anchor: "left", weight: 600 }), L(sc, r.problem, x, y + 36, 22, C.dim, { anchor: "left" })];
    const when = [at("b2", 0.3), frac("b2", 0.55), frac("b2", 0.75), frac("b3", 0.5)];       // RSA, DH, ECDH, ECDSA
    const bl = brokenRows.map((r, i) => { const els = row(r, 170, 310 + i * 90); inn(els, when[i]); return els; });
    const longer = chip(sc, "a longer key helps very little", C.red, { x: 440, y: 740, size: 28 });
    inn(longer, frac("b3", 0.7));
    show(rgt[0], at("b4", 0.1)); inn(rgt.slice(1), at("b4", 0.2));
    const wl = weakRows.map((r, i) => { const els = row(r, 890, 310 + i * 90); inn(els, frac("b4", 0.2 + i * 0.2)); return els; });
    const n1 = L(sc, "NIST IR 8547: approved symmetric algorithms", 1160, 540, 22, C.dim);
    const n2 = L(sc, "with ≥ 128 bits are believed to reach", 1160, 574, 22, C.dim);
    const n3 = L(sc, "security category 1 or higher", 1160, 622, 30, C.green, { weight: 600 });
    inn([n1, n2], at("b5", 0.3)); inn(n3, frac("b5", 0.65));
    out([...lft, ...rgt, ...bl.flat(), ...wl.flat(), longer, n1, n2, n3], at("b6", 0));

    // b6: TLS
    const k = box(sc, 330, 380, 380, 150, C.blue, "key exchange", { sub: "X25519 (elliptic curve)", size: 32 });
    const key = box(sc, 800, 380, 260, 150, C.yellow, "AES key", { sub: "shared secret", size: 32 });
    const data = box(sc, 1270, 380, 380, 150, C.green, "your data", { sub: "encrypted with AES", size: 32 });
    const q1 = arrow(sc, 525, 380, 662, 380, C.dim, 4), q2 = arrow(sc, 935, 380, 1075, 380, C.dim, 4);
    [k, key, data].forEach((b, i) => { show(b.els[0], at("b6", 0.1 + i * 0.1)); inn(b.els.slice(1), at("b6", 0.15 + i * 0.1)); });
    drawArrow(q1, at("b6", 0.4), 0.4); drawArrow(q2, at("b6", 0.5), 0.4);
    const step = (text, x, t) => inn(L(sc, text, x, 520, 28, C.red, { weight: 700 }), t);
    cross(sc, 330, 380, 90, 50, frac("b6", 0.35));
    step("1. Shor breaks this", 330, frac("b6", 0.4));
    tl.to(key.r, { stroke: C.red, fill: hexA(C.red, 0.18), duration: 0.4 }, frac("b6", 0.65));
    step("2. attacker has the key", 800, frac("b6", 0.65));
    tl.to(data.r, { stroke: C.red, fill: hexA(C.red, 0.18), duration: 0.4 }, frac("b6", 0.85));
    step("3. the data is readable", 1270, frac("b6", 0.85));
    inn(chip(sc, "strong AES does not help if the key leaks", C.orange, { x: 800, y: 660, size: 30 }), frac("b6", 0.9));
  }

  /* ================================================================ 4 when */
  function whenScene(sc, N) {
    title(sc, "When does it matter?", "w1");
    const card = (i, x, color) => {
      const e = N.est[i];
      const r = rect(sc, x - 300, 190, 600, 330, color);
      const t = [L(sc, `${e.year} estimate · ${e.who}`, x, 240, 26, C.dim), L(sc, e.qubits, x, 330, 52, color, { weight: 700 }),
        L(sc, "noisy qubits", x, 385, 26, C.fg), L(sc, e.time, x, 460, 36, C.fg, { weight: 600 })];
      return { r, t, all: [r, ...t] };
    };
    const c1 = card(0, 450, C.blue), c2 = card(1, 1150, C.yellow);
    const sub = L(sc, "to factor one RSA-2048 number", 800, 155, 26, C.dim);
    inn(sub, at("w1", 0.2));
    show(c1.r, frac("w1", 0.35)); inn(c1.t, frac("w1", 0.45), 0.45, { stagger: 0.25 });
    show(c2.r, at("w2", 0.1)); inn(c2.t, at("w2", 0.3), 0.45, { stagger: 0.25 });
    const as = L(sc, N.assume, 800, 580, 22, C.dim);
    inn(as, frac("w2", 0.6));
    const est = chip(sc, "estimates for a machine on paper", C.orange, { x: 800, y: 660, size: 28 });
    inn(est, frac("w2", 0.8));
    out([sub, ...c1.all, ...c2.all, as, est], at("w3", 0));

    // w3: physical to logical (illustration)
    const dots_ = [];
    for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) {
      const d = S(sc.svg, "circle", { cx: 360 + i * 46, cy: 250 + j * 46, r: 13 }, { fill: (i * 3 + j * 5) % 11 === 0 ? C.red : C.blue });
      hide(d); dots_.push(d);
    }
    tl.to(dots_, { autoAlpha: 1, duration: 0.2, stagger: 0.012 }, at("w3", 0.1));
    const ar = arrow(sc, 690, 388, 920, 388, C.yellow, 5, 20);
    const al = L(sc, "error correction", 805, 350, 26, C.yellow);
    drawArrow(ar, frac("w3", 0.35), 0.5); inn(al, frac("w3", 0.35));
    const big = S(sc.svg, "circle", { cx: 1080, cy: 388, r: 80 }, { fill: hexA(C.green, 0.35), stroke: C.green, strokeWidth: 5 });
    hide(big);
    show(big, frac("w3", 0.6), 0.5);
    const p1 = L(sc, "many physical qubits (noisy)", 498, 600, 28, C.blue);
    const p2 = L(sc, "one logical qubit (reliable)", 1080, 600, 28, C.green);
    const p3 = L(sc, "illustration: the real number depends on the code and the error rate", 800, 665, 22, C.dim);
    inn(p1, at("w3", 0.4)); inn(p2, frac("w3", 0.65)); inn(p3, frac("w3", 0.7));
    const none = chip(sc, "no machine of this size exists today · no known date", C.red, { x: 800, y: 760, size: 30 });
    inn(none, frac("w4", 0.15));
    out([...dots_, ...ae(ar), al, big, p1, p2, p3, none], at("w5", 0));

    // w5: harvest now, decrypt later
    const h1 = box(sc, 330, 380, 360, 160, C.red, "record", { sub: "encrypted traffic, today", size: 34 });
    const h2 = box(sc, 800, 380, 300, 160, C.dim, "store", { sub: "cheap, for years", size: 34, color: C.fg });
    const h3 = box(sc, 1270, 380, 360, 160, C.red, "decrypt", { sub: "when the machine exists", size: 34 });
    const a1 = arrow(sc, 515, 380, 645, 380, C.dim, 4), a2 = arrow(sc, 955, 380, 1085, 380, C.dim, 4);
    [h1, h2, h3].forEach((b, i) => { const t = frac("w5", 0.1 + i * 0.23); show(b.els[0], t); inn(b.els.slice(1), t); });
    drawArrow(a1, frac("w5", 0.25), 0.4); drawArrow(a2, frac("w5", 0.48), 0.4);
    const hn = chip(sc, "harvest now, decrypt later", C.red, { x: 800, y: 580, size: 40 });
    inn(hn, frac("w5", 0.72));
    out([...h1.els, ...h2.els, ...h3.els, ...ae(a1), ...ae(a2), hn], at("w6", 0));

    // w6, w7: Mosca's test
    const m = N.mosca, X0 = 300, U = 62;                        // 62 px for one year
    const test = L(sc, "Mosca's test:   x + y > z  ?", 800, 190, 44, C.yellow, { font: "serif", weight: 600 });
    inn(test, at("w6", 0.3));
    const bar = (from, len, y, color, label) => {
      const r = rect(sc, X0 + from * U, y, len * U, 74, color, { fill: hexA(color, 0.25), rx: 6 });
      const t = L(sc, label, X0 + (from + len / 2) * U, y + 37, 24, C.fg, { weight: 600 });
      return [r, t];
    };
    const bx = bar(0, m.x, 300, C.blue, `x: stay secret, ${m.x} years`);
    const by = bar(m.x, m.y, 300, C.orange, `y: migrate, ${m.y} y`);
    const bz = bar(0, m.z, 440, C.purple, `z: until the quantum computer, ${m.z} years`);
    const show2 = (g, t) => { show(g[0], t); inn(g[1], t + 0.05, 0.35, { dy: 0 }); };
    show2(bx, frac("w6", 0.42)); show2(by, frac("w6", 0.78));
    show2(bz, frac("w7", 0.3));
    const ex = rect(sc, X0 + m.z * U, 386, (m.x + m.y - m.z) * U, 140, C.red, { fill: hexA(C.red, 0.18), dash: "8 6", rx: 4 });
    const exl = L(sc, `exposed: ${m.x + m.y - m.z} years`, X0 + (m.z + (m.x + m.y - m.z) / 2) * U, 560, 26, C.red, { weight: 700 });
    show(ex, frac("w7", 0.6)); inn(exl, frac("w7", 0.65));
    const res = chip(sc, `${m.x} + ${m.y} = ${m.x + m.y}  >  ${m.z}  →  a problem now`, C.red, { x: 800, y: 660, size: 34 });
    inn(res, frac("w7", 0.75));
    const note = L(sc, "example numbers, not a forecast — nobody knows z: test several values", 800, 750, 24, C.dim);
    inn(note, frac("w7", 0.85));
    out([test, ...bx, ...by, ...bz, ex, exl, res, note], at("w8", 0));

    // w8: the NIST dates
    const tlx = y => 280 + (y - 2026) * 115;
    const base = line(sc, tlx(2026) - 40, 400, tlx(2035) + 90, 400, C.grid, 6);
    draw(base, at("w8", 0.1), 0.6);
    const mark = (year, color, head, sub, t) => {
      const c = S(sc.svg, "circle", { cx: tlx(year), cy: 400, r: 16 }, { fill: color });
      hide(c);
      show(c, t);
      const els = [c, L(sc, String(year), tlx(year), 455, 34, color, { font: "mono", weight: 700 }),
        L(sc, head, tlx(year), 320, 32, color, { weight: 700 })];
      if (sub) els.push(L(sc, sub, tlx(year), 360, 22, C.dim));
      inn(els.slice(1), t);
      return els;
    };
    const m0 = mark(2026, C.dim, "now", "", at("w8", 0.3));
    const m1 = mark(2030, C.orange, "deprecated after", "use with care: some risk", frac("w8", 0.5));
    const m2 = mark(2035, C.red, "disallowed after", "no longer allowed", frac("w8", 0.75));
    const src = L(sc, "NIST IR 8547 (2026): RSA, Diffie-Hellman, ECDH, ECDSA, EdDSA in NIST standards and guidelines", 800, 560, 24, C.dim);
    const src2 = L(sc, "some US federal systems have earlier deadlines", 800, 602, 22, C.dim);
    inn([src, src2], frac("w8", 0.4));
    out([base, ...m0, ...m1, ...m2, src, src2], at("w9", 0));

    // w9: hand-off
    const need = L(sc, "We need problems that stay hard", 800, 300, 48, C.fg, { font: "serif", weight: 600 });
    const need2 = L(sc, "even for a quantum computer, as far as we know", 800, 375, 32, C.dim);
    const nx = chip(sc, "Next: lattices and ML-KEM", C.teal, { x: 800, y: 540, size: 44 });
    inn(need, at("w9", 0.1)); inn(need2, frac("w9", 0.25)); inn(nx, frac("w9", 0.65));
  }

  return { period, shor: shorScene, broken, when: whenScene };
})();
