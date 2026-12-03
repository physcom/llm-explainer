/* Episode 6 - ML-KEM. Contract: OUTLINE.md. N = episodes/ep6.py nums(). */
SCENES_BY_EP.ep6 = (() => {
  const PUB = C.blue, SEC = C.yellow, PQ = C.teal, BAD = C.red, OK = C.green, WARN = C.orange;
  const hide = els => gsap.set(els, { autoAlpha: 0 });
  const ae = a => [a.line, a.tip];
  const sgn = v => (v < 0 ? `−${Math.abs(v)}` : `${v}`);
  const nb = s => String(s).replace(/ /g, " ");          // keep the spaces in aligned mono text
  function title(sc, text, key) {
    const e = H(sc, text, { y: 74, size: 52, font: "serif", weight: 600 });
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
  /* a number cell; top-left (x, y) */
  function cell(sc, v, x, y, w, h, color, size = 24) {
    const r = rect(sc, x + 3, y + 3, w - 6, h - 6, color, { rx: 6, sw: 2, fill: hexA(color, 0.1) });
    const t = L(sc, sgn(v), x + w / 2, y + h / 2, size, C.fg, { font: "mono", weight: 600 });
    return { r, t, els: [r, t] };
  }
  const showAll = (els, t, d = 0.5, st = 0) => tl.to(els, { autoAlpha: 1, duration: d, stagger: st }, t);

  /* ---------------------------------------------------------------- 1 noisy equations */
  function noise(sc, N) {
    const no = N.noise;
    // n1: what breaks
    const q = L(sc, "a large quantum computer + the Shor algorithm", 800, 280, 34, C.dim);
    const a = box(sc, 620, 440, 240, 120, PUB, "RSA"), b = box(sc, 980, 440, 240, 120, PUB, "ECC");
    fadeIn(q, at("n1", 0.2), 0.5);
    showAll([...a.els, ...b.els], at("n1", 0.4));
    const x1 = cross(sc, 620, 440, 90, 46, frac("n1", 0.75)), x2 = cross(sc, 980, 440, 90, 46, frac("n1", 0.82));
    fadeOut([q, ...a.els, ...b.els, ...x1, ...x2], at("n2", 0), 0.4);

    // n2: the new problem
    const np = L(sc, "a new hard problem", 800, 340, 34, C.dim);
    const nc = chip(sc, "linear equations  +  small random errors", PQ, { x: 800, y: 460, size: 38 });
    fadeIn(np, at("n2", 0.2), 0.5);
    fadeIn(nc, frac("n2", 0.4), 0.5);
    fadeOut([np, nc], at("n3", 0), 0.35);

    // n3: exact equations
    title(sc, "Linear equations", "n3");
    const toy = chip(sc, `toy numbers · all arithmetic modulo ${no.q}`, WARN, { x: 800, y: 140, size: 22 });
    fadeIn(toy, at("n3", 0.4), 0.4);
    const SUB = ["₁", "₂", "₃", "₄"];
    const hdr = L(sc, "b = A·s", 920, 215, 24, PUB);
    const rows = no.A.map((row, i) => {
      const y = 280 + i * 68;
      const lhs = row.map((v, j) => `${String(v).padStart(2, " ")}·s${SUB[j]}`).join(" + ");
      return [L(sc, nb(lhs), 480, y, 30, C.fg, { font: "mono" }),
        L(sc, "=", 840, y, 30, C.dim, { font: "mono" }),
        L(sc, String(no.clean[i]), 920, y, 32, PUB, { font: "mono", weight: 600 })];
    });
    fadeIn(hdr, at("n3", 0.5), 0.3, { dy: 0 });
    rows.forEach((r, i) => fadeIn(r, at("n3", 0.6 + i * 0.25), 0.4, { dy: 6 }));
    const g1 = chip(sc, `Gaussian elimination  →  s = [${no.got_clean.join(", ")}]  ✓`, OK, { x: 800, y: 600, size: 30, font: "mono" });
    fadeIn(g1, frac("n3", 0.68), 0.5);

    // n4: errors
    const eh = L(sc, "error e", 1070, 215, 24, BAD), bh = L(sc, "noisy b", 1220, 215, 24, SEC);
    fadeIn(eh, at("n4", 0.2), 0.3, { dy: 0 });
    const errs = no.e.map((v, i) => L(sc, v >= 0 ? `+ ${v}` : `− ${-v}`, 1070, 280 + i * 68, 30, BAD, { font: "mono", weight: 600 }));
    fadeIn(errs, frac("n4", 0.25), 0.4, { dx: -10, dy: 0, stagger: 0.2 });
    const nbs = no.noisy.map((v, i) => L(sc, `→ ${v}`, 1220, 280 + i * 68, 32, SEC, { font: "mono", weight: 600 }));
    fadeIn(bh, frac("n4", 0.55), 0.3, { dy: 0 });
    fadeIn(nbs, frac("n4", 0.6), 0.4, { dy: 0, stagger: 0.15 });

    // n5: elimination fails
    const g2 = chip(sc, `same method on noisy b  →  [${no.got_noisy.join(", ")}]  ✗`, BAD, { x: 800, y: 680, size: 30, font: "mono" });
    fadeIn(g2, frac("n5", 0.35), 0.5);
    const real = L(sc, `the real secret: [${no.s.join(", ")}]`, 800, 748, 28, C.dim, { font: "mono" });
    fadeIn(real, frac("n5", 0.7), 0.4);

    // n6: the name
    const lwe = chip(sc, "Learning With Errors (LWE)", PQ, { x: 800, y: 825, size: 36 });
    fadeIn(lwe, at("n6", 0.4), 0.5);
    pulse(lwe, frac("n6", 0.35), 1.08, 0.6);
    const stat = L(sc, `${no.trials} random noisy toy systems: elimination found s only ${no.hits} times`, 800, 878, 22, C.dim);
    fadeIn(stat, frac("n6", 0.6), 0.4);
  }

  /* ---------------------------------------------------------------- 2 the toy */
  function toy(sc, N) {
    const T0 = N.toy, CW = 78, CH = 66, AX = 170, AY = 255, BX = 440;
    title(sc, "A toy: encrypt one bit", "t1");
    const warn = chip(sc, `TOY NUMBERS · NOT SECURE · modulo ${T0.q}`, BAD, { x: 800, y: 142, size: 24 });
    fadeIn(warn, at("t1", 0.5), 0.4);
    const intro = L(sc, "message: one bit,  0 or 1", 800, 460, 44, C.fg);
    fadeIn(intro, frac("t1", 0.2), 0.5);
    fadeOut(intro, at("t2", 0), 0.3);

    // t2: keys
    const A = T0.A.map((row, i) => row.map((v, j) => cell(sc, v, AX + j * CW, AY + i * CH, CW, CH, PUB)));
    const b = T0.b.map((v, i) => cell(sc, v, BX, AY + i * CH, CW, CH, PUB));
    const Al = L(sc, "A", AX + 1.5 * CW, 222, 28, PUB, { weight: 700 }), bl = L(sc, "b", BX + CW / 2, 222, 28, PUB, { weight: 700 });
    const sk = chip(sc, `private key  s = [${T0.s.join(", ")}]`, SEC, { x: 330, y: 842, size: 26, font: "mono" });
    fadeIn(sk, frac("t2", 0.1), 0.4);
    showAll([...A.flat().flatMap(c => c.els), Al], frac("t2", 0.4), 0.4, 0.01);
    showAll([...b.flatMap(c => c.els), bl], frac("t2", 0.65), 0.4, 0.02);
    const pk = L(sc, "public key:  A  and  b = A·s + e", 330, 190, 26, PUB);
    fadeIn(pk, frac("t2", 0.45), 0.4);

    // t3: choose rows, u
    const chosen = T0.r.map((v, i) => (v ? i : -1)).filter(i => i >= 0);
    const marks = chosen.map(i => L(sc, "▶", AX - 36, AY + i * CH + CH / 2, 26, OK));
    const frames = chosen.map(i => rect(sc, AX - 4, AY + i * CH, BX + CW - AX + 8, CH, OK, { fill: "none", sw: 3, rx: 8 }));
    fadeIn(marks, frac("t3", 0.2), 0.4, { dx: -10, dy: 0, stagger: 0.15 });
    showAll(frames, frac("t3", 0.25), 0.4, 0.15);
    const u = T0.u.map((v, j) => cell(sc, v, AX + j * CW, 680, CW, CH, OK));
    const ul = L(sc, "u", AX - 36, 680 + CH / 2, 30, OK, { weight: 700 });
    showAll([...u.flatMap(c => c.els), ul], frac("t3", 0.68), 0.4, 0.05);

    // t4: v
    const v = cell(sc, T0.v, BX, 680, CW, CH, SEC);
    const vl = L(sc, "v", BX + CW + 30, 680 + CH / 2, 30, SEC, { weight: 700 });
    showAll([...v.els, vl], frac("t4", 0.2), 0.4);
    const vf = L(sc, `v = chosen b (${T0.bsum}) + bit ${T0.bit} × ${T0.half}  =  ${T0.v}  (mod ${T0.q})`, 400, 778, 23, C.fg, { font: "mono" });
    fadeIn(vf, frac("t4", 0.55), 0.4);

    // t5: decrypt
    const d1 = L(sc, "d  =  v − u·s", 1100, 215, 40, C.fg, { font: "mono" });
    const d2 = L(sc, `=  ${T0.v} − ${T0.us}  =  ${T0.d}   (mod ${T0.q})`, 1100, 272, 34, SEC, { font: "mono" });
    const d3 = L(sc, `=  chosen errors (${sgn(T0.noise)})  +  ${T0.bit} × ${T0.half}`, 1100, 326, 30, C.dim, { font: "mono" });
    fadeIn(d1, frac("t5", 0.12), 0.4);
    fadeIn(d2, frac("t5", 0.45), 0.4);
    fadeIn(d3, frac("t5", 0.75), 0.4);

    // t6: the circle of values mod q
    const cx = 1100, cy = 580, R = 160;
    const pt = (val, r = R) => { const a = val / T0.q * 2 * Math.PI - Math.PI / 2; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; };
    const arc = (from, to, color) => {
      const [x1, y1] = pt(from), [x2, y2] = pt(to);
      const large = (to - from) / T0.q > 0.5 ? 1 : 0;
      const p = S(sc.svg, "path", { d: `M${x1},${y1} A${R},${R} 0 ${large} 1 ${x2},${y2}` },
        { fill: "none", stroke: color, strokeWidth: 22, opacity: 0.75 });
      hide(p);
      return p;
    };
    const quarter = T0.q / 4;
    const z0 = arc(-quarter, quarter, PUB), z1 = arc(quarter, T0.q - quarter, WARN);
    const l0 = L(sc, "0", cx, cy - R - 34, 30, PUB, { weight: 700 });
    const l1 = L(sc, `${T0.half}`, cx, cy + R + 38, 30, WARN, { weight: 700 });
    const n0 = L(sc, "means 0", cx, cy - R + 42, 24, PUB), n1 = L(sc, "means 1", cx, cy + R - 44, 24, WARN);
    draw(z0, at("t6", 0.1), 0.6);
    fadeIn([l0, n0], at("t6", 0.4), 0.4, { dy: 0 });
    draw(z1, frac("t6", 0.25), 0.8);
    fadeIn([l1, n1], frac("t6", 0.4), 0.4, { dy: 0 });
    const [dx, dy] = pt(T0.d);
    const dot = S(sc.svg, "circle", { cx: dx, cy: dy, r: 15 }, { fill: SEC, stroke: C.stage, strokeWidth: 4 });
    hide(dot);
    const dl = L(sc, `d = ${T0.d}  →  bit ${T0.out}  ✓`, cx + R + 60, cy + 120, 32, SEC, { anchor: "left", weight: 700 });
    showAll(dot, frac("t6", 0.72), 0.3);
    pulse(dot, frac("t6", 0.76), 1.5, 0.5);
    fadeIn(dl, frac("t6", 0.8), 0.4);

    // t8: more noise -> wrong bits
    const old = [...A.flat().flatMap(c => c.els), ...b.flatMap(c => c.els), Al, bl, pk, sk, ...marks, ...frames,
      ...u.flatMap(c => c.els), ul, ...v.els, vl, vf, d1, d2, d3, z0, z1, l0, l1, n0, n1, dot, dl];
    fadeOut(old, at("t8", 0), 0.4);
    const X0 = 380, BASE = 720, SC = 9, GAP = 190;
    const ax = line(sc, X0 - 60, BASE, X0 + 4 * GAP + 80, BASE, C.grid, 3);
    const head = L(sc, "wrong bits in the toy, 20,000 trials for each error range", 800, 235, 30, C.fg);
    fadeIn(head, frac("t8", 0.12), 0.4);
    draw(ax, frac("t8", 0.12), 0.5);
    T0.rates.forEach(([bound, pct], i) => {
      const x = X0 + i * GAP, h = Math.max(3, pct * SC), col = pct === 0 ? OK : BAD;
      const r = S(sc.svg, "rect", { x: x - 45, y: BASE, width: 90, height: 0 }, { fill: hexA(col, 0.55), stroke: col, strokeWidth: 2 });
      hide(r);
      const t = frac("t8", 0.42) + i * 0.3;
      showAll(r, t, 0.05);
      tl.to(r, { attr: { y: BASE - h, height: h }, duration: 0.6, ease: "power2.out" }, t);
      fadeIn(L(sc, `${pct.toFixed(1)} %`, x, BASE - h - 28, 28, col, { font: "mono", weight: 600 }), t + 0.4, 0.3);
      fadeIn(L(sc, `±${bound}`, x, BASE + 32, 28, C.fg, { font: "mono" }), frac("t8", 0.15), 0.3, { dy: 0 });
    });
    fadeIn(L(sc, `error range  (the sum of the errors must stay below about q/4 = ${(T0.q / 4).toFixed(0)})`, 800, BASE + 82, 24, C.dim),
      frac("t8", 0.2), 0.4);
  }

  /* ---------------------------------------------------------------- 3 modules */
  function module(sc, N) {
    const R = N.ring, S7 = R.sets["ML-KEM-768"];
    title(sc, "From numbers to polynomials", "m1");
    // m1: a large plain matrix
    const dotsG = [];
    for (let i = 0; i < 18; i++) for (let j = 0; j < 18; j++) {
      dotsG.push(rect(sc, 600 + j * 22, 220 + i * 22, 17, 17, PUB, { rx: 3, sw: 0, fill: hexA(PUB, 0.22 + 0.4 * (((i * 7 + j * 13) % 11) / 11)) }));
    }
    showAll(dotsG, at("m1", 0.2), 0.2, 0.004);
    const big = L(sc, "plain LWE: a matrix with hundreds × hundreds of numbers", 800, 680, 32, C.fg);
    fadeIn(big, frac("m1", 0.55), 0.4);
    fadeOut([...dotsG, big], at("m2", 0), 0.4);

    // m2: one polynomial
    const poly = L(sc, "", 800, 210, 44, PQ, { weight: 600 });
    poly.innerHTML = "a(x) = a<sub>0</sub> + a<sub>1</sub>x + a<sub>2</sub>x<sup>2</sup> + … + a<sub>255</sub>x<sup>255</sup>";   // fixed text
    const polyS = L(sc, `${R.n} coefficients, each modulo ${R.q}`, 800, 272, 28, C.dim);
    fadeIn(poly, at("m2", 0.3), 0.8);
    fadeIn(polyS, frac("m2", 0.55), 0.4);

    // m3: the wrap-around rule on 4 coefficients
    const rule = chip(sc, "small case: 4 coefficients,  x⁴ = −1", WARN, { x: 800, y: 355, size: 30 });
    fadeIn(rule, frac("m3", 0.3), 0.4);
    const CW = 100, CH = 78, X = 560;
    const heads = ["1", "x", "x²", "x³"].map((t, j) => L(sc, t, X + j * CW + CW / 2, 425, 28, C.dim, { font: "serif" }));
    const inA = R.a.map((v, j) => cell(sc, v, X + j * CW, 448, CW, CH, PUB, 30));
    const al = L(sc, "1 + 2x³", X - 40, 448 + CH / 2, 32, C.fg, { anchor: "right", font: "serif" });
    const times = L(sc, "×  x", X + 4 * CW + 40, 448 + CH / 2, 38, SEC, { anchor: "left", font: "serif", weight: 600 });
    showAll([...heads, al, ...inA.flatMap(c => c.els)], frac("m3", 0.5), 0.4);
    fadeIn(times, frac("m3", 0.7), 0.4);
    const step = L(sc, "x + 2x⁴  =  x + 2·(−1)  =  x − 2", 1230, 578, 32, C.fg, { font: "serif" });
    fadeIn(step, frac("m3", 0.82), 0.5);

    // m4: result cells and the wrap
    const outC = R.c.map((v, j) => cell(sc, v, X + j * CW, 640, CW, CH, j === 0 ? BAD : OK, 30));
    const ol = L(sc, "result", X - 40, 640 + CH / 2, 28, C.dim, { anchor: "right" });
    showAll([...outC.flatMap(c => c.els), ol], at("m4", 0.2), 0.4, 0.04);
    const wrap = S(sc.svg, "path", { d: `M${X + 3.5 * CW},528 C${X + 3.5 * CW},610 ${X + 0.5 * CW},560 ${X + 0.5 * CW},630` },
      { fill: "none", stroke: BAD, strokeWidth: 3 });
    hide(wrap);
    const tip = S(sc.svg, "polygon", { points: `${X + 0.5 * CW},643 ${X + 0.5 * CW - 9},627 ${X + 0.5 * CW + 9},627` }, { fill: BAD });
    hide(tip);
    draw(wrap, frac("m4", 0.15), 0.9);
    showAll(tip, frac("m4", 0.15) + 0.85, 0.2);
    const wl = L(sc, "wraps around, sign changes", X + 4 * CW + 40, 679, 26, BAD, { anchor: "left" });
    fadeIn(wl, frac("m4", 0.35), 0.4, { dy: 0 });
    const ntt = chip(sc, "NTT: a transform that multiplies these polynomials fast", PQ, { x: 800, y: 810, size: 28 });
    fadeIn(ntt, frac("m4", 0.62), 0.5);
    fadeOut([poly, polyS, rule, ...heads, al, times, step, ol, wl, ntt, wrap, tip, ...inA.flatMap(c => c.els), ...outC.flatMap(c => c.els)],
      at("m5", 0), 0.4);

    // m5: the module
    const vec = [1, 2, 3].map((i, n) => box(sc, 330, 270 + n * 96, 300, 78, PQ, `polynomial ${["s₁", "s₂", "s₃"][n]}`, { size: 28 }));
    vec.forEach((b, i) => showAll(b.els, at("m5", 0.2 + i * 0.25), 0.4));
    const vl = L(sc, "a vector of k polynomials", 330, 195, 28, C.dim);
    const mod = L(sc, "one element of a module", 330, 566, 30, PQ, { weight: 700 });
    fadeIn(vl, at("m5", 0.2), 0.4);
    fadeIn(mod, frac("m5", 0.55), 0.4);

    // m6: the three sets
    const hx = [760, 980, 1090, 1310];
    const hdr = ["parameter set", "k", "", "secret coefficients"].map((t, i) => (t ? L(sc, t, hx[i], 220, 24, C.dim) : null)).filter(Boolean);
    showAll(hdr, at("m6", 0.15), 0.4);
    Object.entries(R.sets).forEach(([name, p], i) => {
      const y = 290 + i * 80, main = name === "ML-KEM-768";
      const els = [L(sc, name, hx[0], y, 30, main ? SEC : C.fg, { weight: 600 }),
        L(sc, `${p.k}`, hx[1], y, 32, C.fg, { font: "mono" }),
        L(sc, `${p.k} × ${R.n} = ${p.k * R.n}`, hx[3], y, 30, main ? SEC : C.fg, { font: "mono" })];
      fadeIn(els, at("m6", 0.4 + (main ? 0 : 1.6 + i * 0.2)), 0.4);
    });
    const hl = rect(sc, 640, 335, 820, 70, SEC, { fill: hexA(SEC, 0.07) });
    showAll(hl, at("m6", 0.9), 0.4);

    // m7: the public key as bytes
    const t7 = L(sc, "ML-KEM-768 encapsulation (public) key", 800, 655, 28, C.dim);
    fadeIn(t7, at("m7", 0.2), 0.4);
    const W = 300, y = 690;
    const parts = [];
    for (let i = 0; i < S7.k; i++) parts.push([300 + i * (W + 8), W, PQ, `polynomial · ${R.poly} bytes`]);
    parts.push([300 + S7.k * (W + 8), 130, WARN, "seed · 32"]);
    parts.forEach(([x, w, col, text], i) => {
      const r = rect(sc, x, y, w, 76, col, { fill: hexA(col, 0.18) });
      const t = L(sc, text, x + w / 2, y + 38, 24, C.fg);
      const when = i < S7.k ? frac("m7", 0.1) + i * 0.3 : frac("m7", 0.45);
      showAll([r, t], when, 0.4);
    });
    const tot = L(sc, `${S7.k} × ${R.poly} + 32  =  ${S7.ek} bytes`, 800, 825, 40, SEC, { font: "mono", weight: 700 });
    fadeIn(tot, frac("m7", 0.72), 0.5);
  }

  /* ---------------------------------------------------------------- 4 key encapsulation */
  function kem(sc, N) {
    const K = N.kem, AX = 300, BX = 1300;
    title(sc, "Key encapsulation", "k1");
    const k1a = chip(sc, "not: encrypt your message", BAD, { x: 800, y: 380, size: 34 });
    const k1b = chip(sc, "but: create a shared secret", OK, { x: 800, y: 500, size: 34 });
    fadeIn(k1a, frac("k1", 0.3), 0.4);
    fadeIn(k1b, frac("k1", 0.65), 0.4);
    fadeOut([k1a, k1b], at("k2", 0), 0.35);

    const al = chip(sc, "Alice", SEC, { x: AX, y: 160, size: 34 }), bo = chip(sc, "Bob", PUB, { x: BX, y: 160, size: 34 });
    fadeIn([al, bo], at("k2", 0.1), 0.4);

    // k2: key generation
    const kg = box(sc, AX, 262, 300, 74, SEC, "KeyGen", { size: 30 });
    showAll(kg.els, at("k2", 0.35), 0.4);
    const dk = chip(sc, "dk · stays private", SEC, { x: AX, y: 352, size: 24 });
    const ekA = arrow(sc, AX + 170, 262, BX - 150, 262, PUB, 4, 18);
    const ekL = L(sc, `encapsulation key ek · public · ${K.ek} bytes`, 800, 232, 26, PUB);
    drawArrow(ekA, frac("k2", 0.45), 0.9);
    fadeIn(ekL, frac("k2", 0.5), 0.4, { dy: 0 });
    fadeIn(dk, frac("k2", 0.75), 0.4);

    // k3: encapsulate
    const en = box(sc, BX, 352, 300, 74, PUB, "Encaps(ek)", { size: 30 });
    showAll(en.els, at("k3", 0.2), 0.4);
    const kB = chip(sc, `secret K · ${K.secret} bytes`, OK, { x: BX, y: 560, size: 28 });
    const ctA = arrow(sc, BX - 160, 440, AX + 170, 440, PQ, 4, 18);
    const ctBad = arrow(sc, BX - 160, 440, AX + 170, 440, BAD, 5, 18);
    const ctL = L(sc, `ciphertext · ${K.ct} bytes`, 800, 412, 26, PQ);
    drawArrow(ctA, frac("k3", 0.5), 0.9);
    fadeIn(ctL, frac("k3", 0.55), 0.4, { dy: 0 });
    fadeIn(kB, frac("k3", 0.8), 0.4);

    // k4: decapsulate
    const de = box(sc, AX, 460, 300, 74, SEC, "Decaps(dk, ct)", { size: 30 });
    showAll(de.els, at("k4", 0.2), 0.4);
    const kA = chip(sc, `secret K · ${K.secret} bytes`, OK, { x: AX, y: 560, size: 28 });
    fadeIn(kA, frac("k4", 0.25), 0.4);
    const same = line(sc, AX + 190, 560, BX - 190, 560, OK, 3, "10 8");
    const sameL = L(sc, "same K  →  AES-GCM (episode 1) protects the data", 800, 530, 26, OK);
    showAll(same, frac("k4", 0.55), 0.4);
    fadeIn(sameL, frac("k4", 0.6), 0.4, { dy: 0 });

    // k5: tamper
    fadeOut([...ae(ctA), ctL], at("k5", 0.15), 0.3);
    drawArrow(ctBad, at("k5", 0.3), 0.7);
    const flip = L(sc, "one bit of the ciphertext flipped", 800, 412, 28, BAD, { weight: 700 });
    fadeIn(flip, at("k5", 0.5), 0.4, { dy: 0 });
    fadeOut([same, sameL, kA], frac("k5", 0.5), 0.3);
    const kBad = chip(sc, "K′ · looks random, ≠ K", BAD, { x: AX, y: 560, size: 28 });
    fadeIn(kBad, frac("k5", 0.62), 0.4);
    const noerr = L(sc, "no error message", 800, 530, 30, C.dim);
    fadeIn(noerr, frac("k5", 0.4), 0.4);

    // k6: re-encrypt and compare
    const FY = 700;
    const f1 = box(sc, 250, FY, 300, 96, PQ, "decrypt ct", { sub: "gives a value m", size: 28 });
    const f2 = box(sc, 640, FY, 340, 96, PQ, "encrypt m again", { sub: "randomness from m", size: 28 });
    const f3 = box(sc, 1010, FY, 260, 96, PQ, "same ct?", { size: 30 });
    const a1 = arrow(sc, 405, FY, 465, FY, C.dim, 3, 12), a2 = arrow(sc, 815, FY, 875, FY, C.dim, 3, 12);
    const yes = chip(sc, "yes → K", OK, { x: 1360, y: FY - 44, size: 28 });
    const no = chip(sc, "no → random-looking K′", BAD, { x: 1360, y: FY + 44, size: 24 });
    const a3 = arrow(sc, 1142, FY - 14, 1285, FY - 42, OK, 3, 12), a4 = arrow(sc, 1142, FY + 14, 1215, FY + 38, BAD, 3, 12);
    showAll(f1.els, at("k6", 0.2), 0.4);
    drawArrow(a1, at("k6", 0.6), 0.3);
    showAll(f2.els, at("k6", 0.7), 0.4);
    drawArrow(a2, frac("k6", 0.35), 0.3);
    showAll(f3.els, frac("k6", 0.4), 0.4);
    drawArrow(a3, frac("k6", 0.52), 0.3); fadeIn(yes, frac("k6", 0.55), 0.3);
    drawArrow(a4, frac("k6", 0.62), 0.3); fadeIn(no, frac("k6", 0.65), 0.3);
    const fo = L(sc, `the Fujisaki-Okamoto transform  ·  honest runs fail with probability 2^(${sgn(K.fail_exp)})  (FIPS 203)`, 800, 810, 24, C.dim);
    fadeIn(fo, frac("k6", 0.75), 0.4);

    // k8: sizes
    fadeOut([al, bo, ...kg.els, dk, ...ae(ekA), ekL, ...en.els, kB, ...ae(ctBad), flip, ...de.els, kBad, noerr,
      ...f1.els, ...f2.els, ...f3.els, ...ae(a1), ...ae(a2), ...ae(a3), ...ae(a4), yes, no, fo], at("k8", 0), 0.4);
    const def = chip(sc, "default parameter set: ML-KEM-768 (NIST IR 8547)", PQ, { x: 800, y: 210, size: 32 });
    fadeIn(def, at("k8", 0.4), 0.5);
    const scale = 700 / K.ek;
    [["ML-KEM-768 encapsulation key", K.ek, PQ], ["ML-KEM-768 ciphertext", K.ct, PQ], ["X25519 share", K.x25519, PUB]].forEach(([nm, v, col], i) => {
      const y = 370 + i * 130, w = Math.max(6, v * scale);
      const lb = L(sc, nm, 590, y, 28, C.fg, { anchor: "right" });
      const r = S(sc.svg, "rect", { x: 620, y: y - 30, width: 0, height: 60, rx: 6 }, { fill: hexA(col, 0.5), stroke: col, strokeWidth: 2 });
      hide(r);
      const when = frac("k8", 0.35) + i * 0.7;
      fadeIn(lb, when, 0.3, { dy: 0 });
      showAll(r, when, 0.05);
      tl.to(r, { attr: { width: w }, duration: 0.7, ease: "power2.out" }, when);
      fadeIn(L(sc, `${v} bytes`, 620 + w + 20, y, 30, col, { anchor: "left", font: "mono", weight: 600 }), when + 0.5, 0.3);
    });
    const cost = L(sc, "more bytes on the wire; times on this machine are in the code below", 800, 790, 26, C.dim);
    fadeIn(cost, frac("k8", 0.8), 0.4);
  }

  /* ---------------------------------------------------------------- 5 the hybrid */
  function hybrid(sc, N) {
    const Hy = N.hybrid;
    title(sc, "The hybrid: X25519MLKEM768", "y1");
    const c1 = box(sc, 480, 380, 520, 170, PUB, "X25519", { sub: "long history · Shor breaks it", size: 40, subSize: 26 });
    const c2 = box(sc, 1120, 380, 520, 170, PQ, "ML-KEM-768", { sub: "resists known quantum attacks · newer", size: 40, subSize: 26 });
    const both = chip(sc, "hybrid: use both", SEC, { x: 800, y: 580, size: 36 });
    showAll(c1.els, at("y1", 0.3), 0.4);
    showAll(c2.els, at("y1", 0.1), 0.4);
    fadeIn(both, frac("y1", 0.7), 0.5);
    fadeOut([...c1.els, ...c2.els, both], at("y2", 0), 0.4);

    const X = 330, W1 = 760, W2 = 150;
    function share(y, label, a, b, total) {
      const lb = L(sc, label, X - 30, y, 28, C.dim, { anchor: "right" });
      const r1 = rect(sc, X, y - 42, W1, 84, PQ, { fill: hexA(PQ, 0.18) });
      const t1 = L(sc, a, X + W1 / 2, y, 28, C.fg, { weight: 600 });
      const r2 = rect(sc, X + W1 + 8, y - 42, W2, 84, PUB, { fill: hexA(PUB, 0.18) });
      const t2 = L(sc, b, X + W1 + 8 + W2 / 2, y, 24, C.fg);
      const tot = L(sc, total, X + W1 + W2 + 36, y, 34, SEC, { anchor: "left", font: "mono", weight: 700 });
      return { lb, r1, t1, r2, t2, tot };
    }
    // y2, y3: the two shares
    const cl = share(250, "client →", "ML-KEM-768 encapsulation key · 1184", "X25519 · 32", `${Hy.client_share} B`);
    fadeIn(cl.lb, at("y2", 0.3), 0.4);
    showAll([cl.r1, cl.t1], frac("y2", 0.4), 0.4);
    showAll([cl.r2, cl.t2], frac("y2", 0.62), 0.4);
    fadeIn(cl.tot, frac("y2", 0.82), 0.4);
    const sv = share(380, "← server", "ML-KEM-768 ciphertext · 1088", "X25519 · 32", `${Hy.server_share} B`);
    fadeIn(sv.lb, at("y3", 0.2), 0.4);
    showAll([sv.r1, sv.t1], frac("y3", 0.25), 0.4);
    showAll([sv.r2, sv.t2], frac("y3", 0.55), 0.4);
    fadeIn(sv.tot, frac("y3", 0.75), 0.4);
    const note = L(sc, "bars not to scale", 1180, 445, 20, C.dim);
    fadeIn(note, frac("y3", 0.75), 0.4);

    // y4: the joined secret
    const m1 = box(sc, 520, 570, 380, 86, PQ, "ML-KEM secret · 32", { size: 28 });
    const m2 = box(sc, 910, 570, 380, 86, PUB, "X25519 secret · 32", { size: 28 });
    showAll(m1.els, at("y4", 0.3), 0.4);
    showAll(m2.els, at("y4", 0.9), 0.4);
    const ar = arrow(sc, 715, 625, 715, 680, C.dim, 4, 14);
    const ks = chip(sc, `${Hy.secret} bytes  →  TLS 1.3 key schedule  →  session keys`, SEC, { x: 715, y: 720, size: 30 });
    drawArrow(ar, frac("y4", 0.6), 0.4);
    fadeIn(ks, frac("y4", 0.68), 0.5);

    // y5: attacker must break both
    const x = cross(sc, 910, 570, 150, 32, frac("y5", 0.15));
    const xl = L(sc, "broken by a future quantum computer?", 1120, 570, 24, BAD, { anchor: "left" });
    fadeIn(xl, frac("y5", 0.2), 0.4, { dy: 0 });
    pulse(m1.t, frac("y5", 0.5), 1.15, 0.7);
    const safe = L(sc, "the other part still protects the key", 715, 815, 34, OK, { weight: 700 });
    fadeIn(safe, frac("y5", 0.6), 0.5);

    // y6: it does not sign
    fadeOut([cl, sv].flatMap(o => Object.values(o)).concat([note, ...m1.els, ...m2.els, ...ae(ar), ks, ...x, xl, safe]), at("y6", 0), 0.4);
    const yes = chip(sc, "✓  ML-KEM agrees on a key", OK, { x: 800, y: 300, size: 36 });
    const no = chip(sc, "✗  ML-KEM does not sign: who is on the other side?", BAD, { x: 800, y: 420, size: 36 });
    fadeIn(yes, at("y6", 0.3), 0.4);
    fadeIn(no, frac("y6", 0.4), 0.4);

    // y7: next
    const nx = box(sc, 800, 640, 700, 170, PQ, "ML-DSA and SLH-DSA", { sub: "next episode · quantum-resistant signatures", size: 44, subSize: 26 });
    showAll(nx.els, at("y7", 0.2), 0.5);
    pulse(nx.t, frac("y7", 0.5), 1.08, 0.7);
  }

  return { noise, toy, module, kem, hybrid };
})();
