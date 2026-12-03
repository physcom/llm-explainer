/* Episode 4 - Qubits and Grover. Contract: OUTLINE.md. N = episodes/ep4.py nums(). */
SCENES_BY_EP.ep4 = (() => {
  const Q = C.purple, OK = C.green, BAD = C.red, HI = C.yellow, B0 = C.blue;
  const hide = els => gsap.set(els, { autoAlpha: 0 });
  const ae = a => [a.line, a.tip];
  /* "^128" in a text becomes a real superscript (the Unicode superscript digits have uneven shapes) */
  const pow = e => { e.innerHTML = e.textContent.replace(/\^(\d+)/g, '<sup style="font-size:.65em;line-height:0">$1</sup>'); return e; };
  const num = (v, d = 2) => (v < -1e-9 ? "−" : "") + Math.abs(v).toFixed(d);
  const pct = p => `${(p * 100).toFixed(0)} %`;
  function title(sc, text, key) {
    const e = H(sc, text, { y: 78, size: 56, font: "serif", weight: 600 });
    write(e, at(key, 0.1), 1.0);
    return e;
  }
  const L = (sc, text, x, y, size, color, o = {}) => H(sc, text, Object.assign({ x, y, size: size || 26, color: color || C.fg }, o));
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
  const appear = (els, t, d = 0.4) => fadeIn(els, t, d, { dy: 0 });

  /* signed amplitude bars around a baseline; set(values, t) moves them */
  function bars(sc, o) {
    const n = o.labels.length, x0 = o.cx - (n * o.step) / 2 + o.step / 2;
    const geo = v => ({ y: v >= 0 ? o.base - v * o.scale : o.base, height: Math.max(2, Math.abs(v) * o.scale) });
    const base = line(sc, x0 - o.step / 2, o.base, x0 + (n - 0.5) * o.step, o.base, C.grid, 2.5);
    const cur = o.values.slice();
    const fmt = o.fmt || (v => num(v));
    const rects = [], vals = [], labs = [];
    const valY = v => (v >= 0 ? o.base - v * o.scale - 20 : o.base - v * o.scale + 20);
    o.values.forEach((v, i) => {
      const x = x0 + i * o.step, g = geo(v);
      const col = (o.colors && o.colors[i]) || o.color || Q;
      const r = S(sc.svg, "rect", { x: x - o.bw / 2, y: g.y, width: o.bw, height: g.height, rx: 4 },
        { fill: hexA(col, 0.75), stroke: col, strokeWidth: 2 });
      hide(r);
      rects.push(r);
      if (o.values_text !== false) vals.push(L(sc, fmt(v), x, valY(v), o.vsize || 24, C.fg, { font: "mono" }));
      labs.push(L(sc, o.labels[i], x, o.labelY || o.base + 34, o.lsize || 24, C.dim, { font: "mono" }));
    });
    return {
      rects, vals, labs, base, x: i => x0 + i * o.step, all: [base, ...rects, ...vals, ...labs],
      show(t) {
        draw(base, t, 0.4);
        appear(rects, t + 0.1);
        appear([...vals, ...labs], t + 0.2);
      },
      set(values, t, d = 0.7) {
        values.forEach((v, i) => {
          if (Math.abs(v - cur[i]) < 1e-9) return;
          const g = geo(v);
          tl.to(rects[i], { attr: { y: g.y, height: g.height }, duration: d, ease: "power2.inOut" }, t);
          if (vals[i]) {
            tl.to(vals[i], { top: valY(v), duration: d, ease: "power2.inOut" }, t);
            swapText(vals[i], t + d / 2, fmt(v));
          }
          cur[i] = v;
        });
      },
    };
  }
  const gate = (sc, x, y, name, color = HI, w = 84) => {
    const r = rect(sc, x - w / 2, y - 42, w, 84, color, { fill: hexA(color, 0.15) });
    const t = L(sc, name, x, y, 40, color, { weight: 700 });
    return { r, t, show(at_) { show(r, at_); appear(t, at_); } , all: [r, t] };
  };

  /* ---------------------------------------------------------------- 1 the qubit */
  function qubit(sc, N) {
    const tag = chip(sc, "Part 2 · Quantum", Q, { x: 800, y: 300, size: 28 });
    const big = L(sc, "A different kind of computer", 800, 420, 66, C.fg, { font: "serif", weight: 600 });
    fadeIn(tag, at("q1", 0.3), 0.4);
    write(big, frac("q1", 0.35), 1.4);
    fadeOut([tag, big], at("q2", 0), 0.4);

    title(sc, "The qubit", "q2");
    const bitBox = rect(sc, 170, 250, 330, 220, B0);
    const bitH = L(sc, "bit", 335, 285, 30, B0, { weight: 700 });
    const bitV = L(sc, "0  or  1", 335, 385, 60, C.fg, { font: "mono" });
    show(bitBox, at("q2", 0.3)); appear([bitH, bitV], at("q2", 0.4));
    const qH = L(sc, "qubit: two amplitudes", 1130, 175, 30, Q, { weight: 700 });
    appear(qH, frac("q2", 0.3));
    const B = bars(sc, { cx: 1130, base: 520, scale: 270, step: 220, bw: 100, labels: ["for 0", "for 1"], values: N.demo, vsize: 30, lsize: 28 });
    B.show(frac("q2", 0.4));
    const ex = L(sc, "an example state", 1130, 600, 22, C.dim);
    appear(ex, frac("q2", 0.6));

    const f = L(sc, "state  =  a·|0⟩  +  b·|1⟩", 800, 680, 44, HI, { font: "serif" });
    const sp = chip(sc, "superposition", Q, { x: 800, y: 760, size: 30 });
    fadeIn(f, at("q3", 0.4), 0.5);
    fadeIn(sp, frac("q3", 0.7), 0.4);

    // q4: measurement gives one bit
    fadeOut([f, sp], at("q4", 0), 0.3);
    const mbox = rect(sc, 640, 640, 320, 100, HI);
    const mt = L(sc, "measure → one bit", 800, 690, 30, HI, { weight: 600 });
    const hid = L(sc, "you cannot read a and b directly", 800, 780, 28, C.dim);
    show(mbox, at("q4", 0.3)); appear(mt, at("q4", 0.4)); appear(hid, at("q4", 0.9));

    // q5: probabilities
    fadeOut([mbox, mt, hid, bitBox, bitH, bitV], at("q5", 0), 0.4);
    const p0 = L(sc, `chance of 0  =  a²  =  ${N.demo_p[0].toFixed(2)}`, 420, 300, 34, C.fg, { font: "mono" });
    const p1 = L(sc, `chance of 1  =  b²  =  ${N.demo_p[1].toFixed(2)}`, 420, 380, 34, C.fg, { font: "mono" });
    const sum = L(sc, `${N.demo_p[0].toFixed(2)} + ${N.demo_p[1].toFixed(2)} = 1`, 420, 480, 40, HI, { font: "mono", weight: 600 });
    fadeIn(p0, at("q5", 0.2), 0.4);
    fadeIn(p1, frac("q5", 0.35), 0.4);
    fadeIn(sum, frac("q5", 0.7), 0.4);

    // q6: after the measurement
    const saw = chip(sc, "the measurement gave 0", OK, { x: 420, y: 620, size: 30 });
    fadeIn(saw, at("q6", 0.5), 0.4);
    B.set([1, 0], frac("q6", 0.4), 0.8);
    fadeOut(ex, frac("q6", 0.4), 0.3);
  }

  /* ---------------------------------------------------------------- 2 gates and interference */
  function gates(sc, N) {
    title(sc, "Gates and interference", "g1");
    const a = N.amp;
    const inB = bars(sc, { cx: 270, base: 520, scale: 240, step: 120, bw: 70, labels: ["0", "1"], values: [1, 0], color: B0 });
    const h = gate(sc, 520, 420, "H");
    const outB = bars(sc, { cx: 770, base: 520, scale: 240, step: 120, bw: 70, labels: ["0", "1"], values: [a, a] });
    const a1 = arrow(sc, 400, 420, 470, 420, C.dim, 4, 14), a2 = arrow(sc, 570, 420, 640, 420, C.dim, 4, 14);
    const eq = L(sc, "an equal mix", 770, 600, 26, Q);
    inB.show(at("g1", 0.3));
    drawArrow(a1, frac("g1", 0.4), 0.3); h.show(frac("g1", 0.45)); drawArrow(a2, frac("g1", 0.55), 0.3);
    outB.show(frac("g1", 0.65));
    appear(eq, frac("g1", 0.8));

    // g2: measurements
    const mh = L(sc, `${N.shots.toLocaleString("en-US")} measurements (simulated)`, 1250, 200, 28, HI, { weight: 600 });
    const cnt = bars(sc, { cx: 1250, base: 520, scale: 0.46, step: 150, bw: 90, labels: ["0", "1"], values: N.one, color: HI, fmt: v => v.toFixed(0) });
    appear(mh, at("g2", 0.2));
    cnt.show(frac("g2", 0.45));
    const first = [...inB.all, ...h.all, ...ae(a1), ...ae(a2), ...outB.all, eq, mh, ...cnt.all];
    fadeOut(first, at("g3", 0), 0.4);

    // g3: H twice
    const b0 = bars(sc, { cx: 270, base: 460, scale: 220, step: 120, bw: 70, labels: ["0", "1"], values: [1, 0], color: B0 });
    const bm = bars(sc, { cx: 800, base: 460, scale: 220, step: 120, bw: 70, labels: ["0", "1"], values: [a, a] });
    const be = bars(sc, { cx: 1330, base: 460, scale: 220, step: 120, bw: 70, labels: ["0", "1"], values: N.two[1] === 0 ? [1, 0] : [a, a], color: OK });
    const h1 = gate(sc, 535, 360, "H"), h2 = gate(sc, 1065, 360, "H");
    b0.show(at("g3", 0.5));
    h1.show(frac("g3", 0.25)); bm.show(frac("g3", 0.32));
    h2.show(frac("g3", 0.5)); be.show(frac("g3", 0.6));
    const res = chip(sc, `measured: 0 → ${N.two[0]} times, 1 → ${N.two[1]} times`, OK, { x: 800, y: 590, size: 30 });
    const coin = L(sc, "a hidden coin would give 50 % / 50 %", 800, 670, 28, C.dim);
    fadeIn(res, frac("g3", 0.75), 0.4);
    appear(coin, frac("g3", 0.45));
    fadeOut([...b0.all, ...bm.all, ...be.all, ...h1.all, ...h2.all, res, coin], at("g4", 0), 0.4);

    // g4: the two paths
    const node = (x, y, t, col) => {
      const c = S(sc.svg, "circle", { cx: x, cy: y, r: 46 }, { fill: hexA(col, 0.18), stroke: col, strokeWidth: 3 });
      hide(c);
      return [c, L(sc, t, x, y, 36, col, { font: "mono", weight: 700 })];
    };
    const XS = 230, XM = 620, XE = 1010, Y0 = 280, Y1 = 580;
    const start = node(XS, Y0, "0", B0), m0 = node(XM, Y0, "0", Q), m1 = node(XM, Y1, "1", Q);
    const e0 = node(XE, Y0, "0", OK), e1 = node(XE, Y1, "1", BAD);
    const edge = (x1, y1, x2, y2, col) => {
      const ang = Math.atan2(y2 - y1, x2 - x1);
      return line(sc, x1 + 50 * Math.cos(ang), y1 + 50 * Math.sin(ang), x2 - 50 * Math.cos(ang), y2 - 50 * Math.sin(ang), col, 3.5);
    };
    const es = [edge(XS, Y0, XM, Y0, C.dim), edge(XS, Y0, XM, Y1, C.dim), edge(XM, Y0, XE, Y0, OK),
      edge(XM, Y0, XE, Y1, C.dim), edge(XM, Y1, XE, Y0, OK), edge(XM, Y1, XE, Y1, BAD)];
    const plus = num(a), minus = num(-a);
    const labs = [L(sc, "+" + plus, 425, 250, 26, C.dim, { font: "mono" }), L(sc, "+" + plus, 370, 455, 26, C.dim, { font: "mono" }),
      L(sc, "+" + plus, 815, 250, 26, OK, { font: "mono" }), L(sc, "+" + plus, 742, 330, 26, C.fg, { font: "mono" }),
      L(sc, "+" + plus, 742, 530, 26, OK, { font: "mono" }), L(sc, minus, 815, 615, 28, BAD, { font: "mono", weight: 700 })];
    const heads = [L(sc, "start", XS, 180, 24, C.dim), L(sc, "after first H", XM, 180, 24, C.dim), L(sc, "after second H", XE, 180, 24, C.dim)];
    appear(heads, at("g4", 0.3));
    [start, m0, m1, e0, e1].forEach((n_, i) => appear(n_, at("g4", 0.3 + i * 0.2)));
    es.forEach((e, i) => { draw(e, at("g4", 0.6 + i * 0.25), 0.4); appear(labs[i], at("g4", 0.8 + i * 0.25)); });
    const sgn = v => (v < 0 ? "−" : "+") + Math.abs(v).toFixed(2);
    const s0 = L(sc, `${sgn(N.paths[0][0])}  ${sgn(N.paths[0][1])}  =  1`, 1320, Y0, 32, OK, { font: "mono", weight: 600 });
    const s1 = L(sc, `${sgn(N.paths[1][0])}  ${sgn(N.paths[1][1])}  =  0`, 1320, Y1, 32, BAD, { font: "mono", weight: 600 });
    fadeIn(s0, frac("g4", 0.55), 0.4);
    fadeIn(s1, frac("g4", 0.75), 0.4);
    const itf = chip(sc, "interference: cancel wrong answers, strengthen right ones", HI, { x: 800, y: 760, size: 32 });
    fadeIn(itf, at("g5", 0.4), 0.5);
    pulse(s1, frac("g5", 0.45), 1.1);
    pulse(s0, frac("g5", 0.75), 1.1);
  }

  /* ---------------------------------------------------------------- 3 many qubits */
  function entangle(sc, N) {
    title(sc, "Many qubits", "e1");
    const hdr = [L(sc, "qubits n", 520, 210, 28, C.dim), L(sc, "amplitudes 2ⁿ", 1000, 210, 28, C.dim)];
    appear(hdr, at("e1", 0.3));
    const rows = N.amps_n.map(([n, c], i) => {
      const y = 280 + i * 66;
      return [L(sc, String(n), 520, y, 36, C.fg, { font: "mono" }), L(sc, c, 1000, y, 36, Q, { font: "mono", weight: 600 })];
    });
    rows.forEach((r, i) => appear(r, frac("e1", 0.12 + i * 0.14)));
    const wrong = L(sc, "“all answers at once, and you read them all”", 800, 660, 34, C.dim);
    const right = chip(sc, "one measurement of n qubits → only n bits", HI, { x: 800, y: 760, size: 32 });
    appear(wrong, at("e2", 0.3));
    cross(sc, 800, 660, 340, 20, frac("e2", 0.3));
    fadeIn(right, frac("e2", 0.55), 0.4);
    fadeOut([...hdr, ...rows.flat(), wrong, right, ...sc.svg.querySelectorAll("line")], at("e3", 0), 0.4);

    // e3: the circuit (drawn after the fade so the cross lines are not touched)
    const W1 = 300, W2 = 450;
    const w1 = line(sc, 150, W1, 640, W1, C.grid, 3), w2 = line(sc, 150, W2, 640, W2, C.grid, 3);
    const in1 = L(sc, "qubit 1:  0", 110, W1 - 36, 28, C.dim, { anchor: "left" });
    const in2 = L(sc, "qubit 2:  0", 110, W2 - 36, 28, C.dim, { anchor: "left" });
    const h = gate(sc, 320, W1, "H");
    const dot = S(sc.svg, "circle", { cx: 500, cy: W1, r: 14 }, { fill: HI });
    const link = line(sc, 500, W1, 500, W2 + 34, HI, 4);
    const ring = S(sc.svg, "circle", { cx: 500, cy: W2, r: 34 }, { fill: "none", stroke: HI, strokeWidth: 4 });
    const cross_ = line(sc, 466, W2, 534, W2, HI, 4);
    hide([dot, ring]);
    const cn = L(sc, "CNOT", 500, W2 + 72, 26, HI, { weight: 600 });
    draw(w1, at("e3", 0.4), 0.5); draw(w2, at("e3", 0.5), 0.5); appear([in1, in2], at("e3", 0.5));
    const B = bars(sc, { cx: 1140, base: 520, scale: 280, step: 170, bw: 90, labels: ["00", "01", "10", "11"], values: [1, 0, 0, 0] });
    B.show(at("e3", 0.7));
    const bh = L(sc, "amplitudes of the pair", 1140, 170, 26, C.dim);
    appear(bh, at("e3", 0.7));
    h.show(frac("e3", 0.25));
    const a = N.bell[0];
    B.set([a, 0, a, 0], frac("e3", 0.32));
    appear([dot, ring, cn], frac("e3", 0.55)); draw(link, frac("e3", 0.55), 0.4); draw(cross_, frac("e3", 0.6), 0.3);
    B.set(N.bell, frac("e3", 0.72));

    // e4: measurements of the Bell pair
    const counts = N.bell_counts.map((c, i) => L(sc, `${c}×`, B.x(i), 610, 34, c ? OK : C.dim, { font: "mono", weight: 600 }));
    const ch = L(sc, `${N.shots.toLocaleString("en-US")} measurements:`, 700, 610, 28, C.dim, { anchor: "right" });
    const bell = chip(sc, "Bell pair", Q, { x: 320, y: 610, size: 30 });
    fadeIn(bell, at("e4", 1.2), 0.4);
    fadeOut(bell, frac("e4", 0.48), 0.2);
    appear(ch, frac("e4", 0.5));
    appear(counts, frac("e4", 0.55));

    const ent = chip(sc, "entanglement: the results agree · no message is sent", HI, { x: 800, y: 750, size: 32 });
    fadeIn(ent, at("e5", 0.4), 0.5);
  }

  /* ---------------------------------------------------------------- 4 the Grover search */
  function grover(sc, N) {
    title(sc, "The Grover search", "r1");
    const n = N.hist[0].length, m = N.marked, STEP = 86, X0 = 800 - (n * STEP) / 2 + STEP / 2;
    const boxes = Array.from({ length: n }, (_, i) => rect(sc, X0 + i * STEP - 37, 330, 74, 90, C.grid, { rx: 8 }));
    const q = boxes.map((_, i) => L(sc, "?", X0 + i * STEP, 375, 36, C.dim, { font: "mono" }));
    const nl = L(sc, `N = ${n} boxes, one holds the item`, 800, 250, 32, C.fg);
    appear(nl, at("r1", 0.3));
    tl.to(boxes, { autoAlpha: 1, duration: 0.3, stagger: 0.04 }, frac("r1", 0.15));
    appear(q, frac("r1", 0.3));
    const t0 = frac("r1", 0.7), dt = 0.3;
    for (let i = 0; i <= m; i++) {
      swapText(q[i], t0 + i * dt, i === m ? "★" : "✗");
      tl.to(q[i], { color: i === m ? OK : BAD, duration: 0.15 }, t0 + i * dt);
    }
    tl.to(boxes[m], { stroke: OK, fill: hexA(OK, 0.25), duration: 0.3 }, t0 + m * dt);
    const avg = chip(sc, `average: about half of the boxes (${(n + 1) / 2} of ${n})`, B0, { x: 800, y: 520, size: 30 });
    const g = chip(sc, "Grover, 1996: a quantum search", Q, { x: 800, y: 620, size: 32 });
    fadeIn(avg, at("r2", 0.2), 0.4);
    fadeIn(g, frac("r2", 0.5), 0.4);
    fadeOut([nl, ...boxes, ...q, avg, g], at("r3", 0), 0.4);

    // amplitude bars
    const labels = N.hist[0].map((_, i) => i.toString(2).padStart(4, "0"));
    const colors = labels.map((_, i) => (i === m ? OK : Q));
    const BASE = 525, SC_ = 320;
    const B = bars(sc, { cx: 800, base: BASE, scale: SC_, step: STEP, bw: 52, labels, values: N.hist[0], colors, values_text: false,
      labelY: 660, lsize: 20 });
    B.show(at("r3", 0.3));
    const av = L(sc, `each amplitude = ${num(N.hist[0][0])}`, 800, 158, 28, C.fg, { font: "mono" });
    appear(av, frac("r3", 0.6));
    const mk = L(sc, "the right state", B.x(m), 695, 20, OK, { weight: 600 });
    appear(mk, frac("r3", 0.7));

    // r4: oracle
    swapText(av, at("r4", 0.2), "oracle: flip the sign of the right state");
    B.set(N.mid[0], frac("r4", 0.6), 0.8);
    const neg = L(sc, num(N.mid[0][m]), B.x(m), BASE + 104, 24, OK, { font: "mono", weight: 700 });
    appear(neg, frac("r4", 0.75));

    // r5: reflect about the mean
    const mean = N.mid[0].reduce((s, v) => s + v, 0) / n;
    const ml = line(sc, B.x(0) - 40, BASE - mean * SC_, B.x(n - 1) + 40, BASE - mean * SC_, HI, 3, "10 8");
    const mlt = L(sc, `average ${num(mean)}`, B.x(n - 1) + 40, BASE - mean * SC_ - 28, 22, HI, { anchor: "right" });
    swapText(av, at("r5", 0.1), "reflect every amplitude about the average");
    appear([ml, mlt], at("r5", 0.4));
    fadeOut(neg, frac("r5", 0.4), 0.2);
    B.set(N.hist[1], frac("r5", 0.45), 1.0);
    fadeOut([ml, mlt], frac("r5", 0.9), 0.3);

    // r6: the chance after each step
    const names = ["start", "step 1", "step 2", "step 3", "step 4"];
    const chips = [0, 1, 2, 3, 4].map(k => chip(sc, `${names[k]}: ${pct(N.probs[k])}`, k === 4 ? BAD : (k === N.best ? OK : Q),
      { x: 300 + k * 250, y: 750, size: 28 }));
    swapText(av, at("r6", 0.1), "chance of the right state = amplitude²");
    fadeIn(chips[0], at("r6", 1.2), 0.4);
    fadeIn(chips[1], frac("r6", 0.5), 0.4);
    B.set(N.hist[2], frac("r6", 0.6), 0.7);
    fadeIn(chips[2], frac("r6", 0.68), 0.4);
    B.set(N.hist[3], frac("r6", 0.8), 0.7);
    fadeIn(chips[3], frac("r6", 0.88), 0.4);

    // r7: one step too many
    swapText(av, at("r7", 0.1), "one step too many");
    B.set(N.hist[4], at("r7", 1.0), 1.0);
    fadeIn(chips[4], frac("r7", 0.65), 0.4);

    // r8: the rule
    const f = L(sc, `best number of steps  ≈  (π/4)·√N  =  ${N.coef.toFixed(2)}·√N`, 800, 830, 40, HI, { font: "serif" });
    fadeIn(f, at("r8", 0.5), 0.5);
    swapText(av, at("r8", 0.1), `N = ${n}: the best is ${N.best} steps`);
    B.set(N.hist[N.best], at("r8", 0.2), 0.8);
  }

  /* ---------------------------------------------------------------- 5 impact on AES */
  function impact(sc, N) {
    title(sc, "What it means for AES", "i1");
    const k = N.keys[0];
    const one = chip(sc, "one box = one possible key", Q, { x: 800, y: 200, size: 32 });
    const keys = pow(L(sc, `AES-${k.bits}:  2^${k.bits} keys`, 800, 300, 48, C.fg, { weight: 600 }));
    fadeIn(one, at("i1", 0.4), 0.4);
    fadeIn(keys, frac("i1", 0.55), 0.4);

    // i2: exponents as bar lengths
    const X = 420, PX = 7;
    const bar = (y, e, col, label, t) => {
      const r = rect(sc, X, y - 30, e * PX, 60, col, { rx: 6, fill: hexA(col, 0.55) });
      const a = L(sc, label, X - 24, y, 28, C.fg, { anchor: "right" });
      const b = pow(L(sc, `about 2^${e}`, X + e * PX + 24, y, 32, col, { anchor: "left", weight: 600 }));
      show(r, t); appear([a, b], t + 0.15);
      return [r, a, b];
    };
    const n1 = bar(430, k.normal, B0, "normal tries", at("i2", 0.3));
    const n2 = bar(520, k.grover, Q, "Grover steps", frac("i2", 0.35));
    const ex = L(sc, "bar length = the exponent: it drops to half", 800, 610, 28, HI);
    appear(ex, frac("i2", 0.7));
    fadeOut([one, keys, ...n1, ...n2, ex], at("i3", 0), 0.4);

    // i3: sequential steps
    const names = ["step 1", "step 2", "step 3", "…", `step 2^${k.grover}`];
    const xs = [220, 500, 780, 1060, 1340];
    const chain = names.map((s, i) => pow(chip(sc, s, Q, { x: xs[i], y: 250, size: 30 })));
    const ars = xs.slice(1).map((x, i) => arrow(sc, xs[i] + (i === 0 ? 70 : 70), 250, x - (i === 3 ? 100 : 70), 250, C.dim, 4, 14));
    chain.forEach((c, i) => fadeIn(c, at("i3", 0.3 + i * 0.4), 0.3));
    ars.forEach((a, i) => drawArrow(a, at("i3", 0.5 + i * 0.4), 0.3));
    const seq = L(sc, "one after another, on one machine. Measure much too early → small chance of success", 800, 330, 28, C.dim);
    appear(seq, frac("i3", 0.55));

    // i4: many machines
    const mh = [L(sc, "machines", 520, 420, 26, C.dim), L(sc, "times faster", 1080, 420, 26, C.dim)];
    const rows = [[1, 1], [16, 4], [1024, N.speed]].map(([p, s], i) => {
      const y = 482 + i * 58;
      return [L(sc, p.toLocaleString("en-US"), 520, y, 34, C.fg, { font: "mono" }),
        L(sc, `${s}×`, 1080, y, 34, i === 2 ? HI : C.fg, { font: "mono", weight: 600 })];
    });
    appear(mh, at("i4", 0.3));
    rows.forEach((r, i) => appear(r, frac("i4", 0.2 + i * 0.25)));
    const rule = L(sc, "P machines → only √P times faster", 800, 680, 30, HI);
    appear(rule, frac("i4", 0.8));

    // i5: a limit on depth
    const lim = pow(chip(sc, `assumed limit: 2^40 steps per machine  →  about 2^${k.d40} machines`, BAD, { x: 800, y: 780, size: 32 }));
    fadeIn(lim, frac("i5", 0.4), 0.5);
    fadeOut([...chain, ...ars.flatMap(ae), seq, ...mh, ...rows.flat(), rule, lim], at("i6", 0), 0.4);

    // i6: the table
    const cols = [330, 640, 960, 1290];
    const th = ["key", "NIST category", "Grover steps (1 machine)", "machines, limit 2^40"].map((s, i) => pow(L(sc, s, cols[i], 240, 26, C.dim)));
    const body = N.keys.map((r, j) => {
      const y = 320 + j * 80;
      return [L(sc, `AES-${r.bits}`, cols[0], y, 36, C.fg, { weight: 700 }), L(sc, String(r.cat), cols[1], y, 36, HI, { font: "mono" }),
        pow(L(sc, `2^${r.grover}`, cols[2], y, 38, Q, { weight: 600 })), pow(L(sc, `2^${r.d40}`, cols[3], y, 38, C.fg, { weight: 600 }))];
    });
    appear(th, at("i6", 0.3));
    body.forEach((r, j) => appear(r, at("i6", 0.7 + j * 0.3)));
    const nb = chip(sc, "Grover does not simply break AES", OK, { x: 800, y: 600, size: 34 });
    fadeIn(nb, at("i6", 0.4), 0.4);

    // i7: hand-off
    const h1 = chip(sc, "Grover: halves the exponent", Q, { x: 520, y: 740, size: 32 });
    const h2 = chip(sc, "next · episode 5: Shor", BAD, { x: 1100, y: 740, size: 32 });
    fadeIn(h1, at("i7", 0.3), 0.4);
    fadeIn(h2, frac("i7", 0.4), 0.4);
  }

  return { qubit, gates, entangle, grover, impact };
})();
