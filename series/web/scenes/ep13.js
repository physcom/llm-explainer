/* Episode 13 - The roofline. Contract: OUTLINE.md. N = episodes/ep13.py nums(). */
SCENES_BY_EP.ep13 = (() => {
  const hide = els => gsap.set(els, { autoAlpha: 0 });
  const ae = a => [a.line, a.tip];
  const lg = Math.log10;
  const COMP = C.purple, MEM = C.teal;          // compute and memory: one colour each, in every chapter
  const k = v => Math.round(v).toLocaleString("en-US");
  function title(sc, text, key) { write(H(sc, text, { y: 78, size: 56, font: "serif", weight: 600 }), at(key, 0.1), 1.0); }
  function L(sc, text, x, y, size, color, o = {}) { return H(sc, text, Object.assign({ x, y, size: size || 24, color: color || C.fg }, o)); }
  function rect(sc, x, y, w, h, color, o = {}) {
    const r = S(sc.svg, "rect", { x, y, width: w, height: h, rx: o.rx ?? 10 },
      { fill: o.fill === undefined ? hexA(color, 0.12) : o.fill, stroke: o.stroke ?? color, strokeWidth: o.sw ?? 2.5, strokeDasharray: o.dash || "" });
    hide(r);
    return r;
  }
  function line(sc, x1, y1, x2, y2, color, w = 2, dash = "", clip = "") {
    const l = S(sc.svg, "line", { x1, y1, x2, y2, "clip-path": clip }, { stroke: color, strokeWidth: w, strokeDasharray: dash, strokeLinecap: "round" });
    hide(l);
    return l;
  }
  function dot(sc, cx, cy, r, color, o = {}) {
    const c = S(sc.svg, "circle", { cx, cy, r }, o.hollow ? { fill: C.stage, stroke: color, strokeWidth: 3 } : { fill: color });
    hide(c);
    return c;
  }

  /* ---------------------------------------------------------------- the roofline plot (log-log), used by 3 chapters */
  const PEAK = N0 => N0.F.peak_tf, BW = N0 => N0.F.bw_tb;
  function roofPlot(sc, N, o = {}) {
    const ax = axes(sc, {
      x: 230, y: 175, w: 1130, h: 540, xr: [-1, 4], yr: [-1, 3.4],
      xticks: [-1, 0, 1, 2, 3, 4], yticks: [-1, 0, 1, 2, 3], grid: true, tickSize: 20,
      xfmt: v => k(Math.pow(10, v)).replace(/^0$/, "0.1"), yfmt: v => (v < 0 ? "0.1" : k(Math.pow(10, v))),
      xlabel: "arithmetic intensity: FLOPs for each byte (log scale)", ylabel: "TFLOP/s (log scale)",
    });
    const rid = lg(N.F.ridge), top = lg(PEAK(N));
    const yAt = x => Math.min(top, lg(BW(N)) + x);                 // log10(min(peak, bw x I)) in TFLOP/s
    const slant = line(sc, ax.X(-1), ax.Y(yAt(-1)), ax.X(rid), ax.Y(top), C.teal, 6, "", ax.clip);
    const flat = line(sc, ax.X(rid), ax.Y(top), ax.X(4), ax.Y(top), COMP, 6, "", ax.clip);
    const flatL = L(sc, `peak compute: ${N.F.peak_tf.toFixed(1)} TFLOP/s`, ax.X(3.2), ax.Y(top) - 34, 24, COMP, { weight: 600 });
    const slantL = L(sc, `memory: ${N.F.bw_tb.toFixed(2)} TB/s × intensity`, ax.X(0.15), ax.Y(yAt(0.15)) - 52, 24, C.teal, { weight: 600 });
    gsap.set(slantL, { rotation: -27.5 });
    const shade = S(sc.svg, "path", {
      d: `M${ax.X(-1)},${ax.Y(-1)} L${ax.X(-1)},${ax.Y(yAt(-1))} L${ax.X(rid)},${ax.Y(top)} L${ax.X(4)},${ax.Y(top)} L${ax.X(4)},${ax.Y(-1)} Z`,
      "clip-path": ax.clip,
    }, { fill: hexA(C.teal, 0.07), stroke: "none" });
    hide(shade);
    const ridV = line(sc, ax.X(rid), ax.Y(top), ax.X(rid), ax.Y(-1), C.yellow, 2.5, "8 8");
    const ridD = dot(sc, ax.X(rid), ax.Y(top), 11, C.yellow);
    const ridL = L(sc, `ridge: ${N.F.ridge.toFixed(0)} FLOPs per byte`, ax.X(rid) + 14, ax.Y(-1) - 28, 22, C.yellow, { anchor: "left", weight: 600 });
    const P = {
      ax, slant, flat, flatL, slantL, shade, ridV, ridD, ridL, yAt,
      /* a point on the roof for this intensity */
      at: I => [ax.X(lg(I)), ax.Y(yAt(lg(I)))],
      all: [...ax.all, slant, flat, flatL, slantL, shade, ridV, ridD, ridL],
    };
    if (o.quick !== undefined) {                       // the whole plot at once (for later chapters)
      ax.show(o.quick, 0.6);
      show([slant, flat, shade, ridV, ridD], o.quick + 0.3, 0.5);
      show([flatL, slantL, ridL], o.quick + 0.4, 0.5);
    }
    return P;
  }
  function pointLabel(sc, P, I, text, color, dx, dy, o = {}) {
    const [x, y] = P.at(I);
    const d = dot(sc, x, y, o.r || 13, color);
    const l = L(sc, text, x + dx, y + dy, o.size || 22, color, { anchor: o.anchor || "left", weight: 600 });
    return { d, l, x, y };
  }

  /* ---------------------------------------------------------------- 1 three regimes */
  function regimes(sc, N) {
    title(sc, "The roofline", "r1");
    // r1: one GPU, many users
    const part = chip(sc, "Part 3 · Serving", C.teal, { x: 800, y: 175, size: 28 });
    const gpu = box(sc, 1110, 470, 300, 170, C.blue, "GPU", { size: 40, sub: "one model", subSize: 24 });
    const users = [...Array(7)].map((_, i) => dot(sc, 460, 270 + i * 66, 20, C.yellow));
    const arr = users.map((_, i) => arrow(sc, 490, 270 + i * 66, 948, 470 + (i - 3) * 18, hexA(C.yellow, 0.7), 3, 14));
    const uL = L(sc, "many users at the same time", 460, 760, 26, C.yellow);
    fadeIn(part, at("r1", 0.6), 0.4);
    fadeIn(gpu.els, at("r1", 1.0), 0.5, { dy: 0 });
    users.forEach((u, i) => fadeIn(u, at("r1", 1.6 + i * 0.25), 0.3, { dy: 0 }));
    arr.forEach((a, i) => drawArrow(a, at("r1", 1.8 + i * 0.25), 0.5));
    fadeIn(uL, frac("r1", 0.7), 0.4);
    fadeOut([...gpu.els, ...users, ...arr.flatMap(ae), uL, part], at("r2", 0), 0.4);

    // r2: a preview of the plot: a point that moves
    const px = 400, py = 700, pw = 800, ph = 420;
    const base = line(sc, px, py, px + pw, py, C.grid, 3), side = line(sc, px, py, px, py - ph, C.grid, 3);
    const s1 = line(sc, px, py - 40, px + 460, py - ph + 40, MEM, 6), s2 = line(sc, px + 460, py - ph + 40, px + pw, py - ph + 40, COMP, 6);
    const mv = dot(sc, px + 70, py - 40 - 70 * (380 - 40) / 460 + 0, 14, C.yellow);
    gsap.set(mv, { attr: { cy: py - 40 - 70 * ((ph - 80) / 460) } });
    const mvL = L(sc, "every speed trick moves this point", 800, 780, 28, C.yellow);
    show([base, side], at("r2", 0.3), 0.4);
    draw(s1, at("r2", 0.6), 0.6); draw(s2, at("r2", 1.1), 0.4);
    fadeIn(mv, frac("r2", 0.35), 0.3, { dy: 0 });
    tl.to(mv, { attr: { cx: px + 400, cy: py - 40 - 400 * ((ph - 80) / 460) }, duration: 1.6, ease: "power2.inOut" }, frac("r2", 0.45));
    fadeIn(mvL, frac("r2", 0.5), 0.4);
    fadeOut([base, side, s1, s2, mv, mvL], at("r3", 0), 0.4);

    // r3: three regimes
    const X3 = [360, 800, 1240];
    const rows = N.cpu.rows;
    const bx = [
      box(sc, X3[0], 400, 360, 170, COMP, "compute", { size: 36, sub: "math on the chip", subSize: 22 }),
      box(sc, X3[1], 400, 360, 170, MEM, "memory", { size: 36, sub: "move data to the chip", subSize: 22 }),
      box(sc, X3[2], 400, 360, 170, C.orange, "overhead", { size: 36, sub: "fixed cost of each call", subSize: 22 }),
    ];
    const src = L(sc, "the three regimes (after Horace He, “Making Deep Learning Go Brrrr”)", 800, 215, 22, C.dim);
    fadeIn(src, at("r3", 0.4), 0.4);
    bx.forEach((b, i) => fadeIn(b.els, frac("r3", 0.3 + i * 0.2), 0.4));

    // r4: overhead
    const ovL = L(sc, "Python · scheduler · kernel launches", X3[2], 535, 21, C.orange);
    const r0 = rows[0];
    const ovM = L(sc, `${r0.name}: ${r0.us.toFixed(1)} µs for each call, only ${r0.gflops.toFixed(1)} GFLOP/s`, 800, 690, 28, C.fg, { font: "mono" });
    const cpuN = L(sc, "measured on the CPU of the build machine · numbers vary by machine", 800, 760, 20, C.dim);
    tl.to(bx[2].r, { strokeWidth: 7, duration: 0.3 }, at("r4", 0.3));
    fadeIn(ovL, at("r4", 0.6), 0.4);
    fadeIn([ovM, cpuN], frac("r4", 0.5), 0.4);

    // r5: memory
    const r1 = rows[1];
    tl.to(bx[2].r, { strokeWidth: 3, duration: 0.3 }, at("r5", 0));
    tl.to(bx[1].r, { strokeWidth: 7, duration: 0.3 }, at("r5", 0.3));
    const meL = L(sc, "1 add for each number read", X3[1], 535, 22, C.teal);
    swapText(ovM, at("r5", 0.5), `${r1.name}: ${r1.gbs.toFixed(1)} GB/s, only ${r1.gflops.toFixed(1)} GFLOP/s`);
    fadeIn(meL, at("r5", 0.6), 0.4);
    pulse(ovM, frac("r5", 0.6), 1.05);
    fadeOut([...bx.flatMap(b => b.els), src, ovL, meL, ovM, cpuN], at("r6", 0), 0.4);

    // r6: operator fusion
    const ops = ["× 2", "+ 1", "max(·, 0)"];
    const mem1 = box(sc, 800, 240, 1100, 70, C.teal, "memory", { size: 26 });
    const unL = L(sc, "three passes", 150, 360, 26, C.orange, { anchor: "left", weight: 600 });
    const un = ops.map((o, i) => box(sc, 560 + i * 250, 360, 190, 64, C.orange, o, { size: 24 }));
    const unA = ops.flatMap((_, i) => [arrow(sc, 520 + i * 250, 280, 520 + i * 250, 326, C.orange, 3, 12), arrow(sc, 600 + i * 250, 326, 600 + i * 250, 280, C.orange, 3, 12)]);
    const fuL = L(sc, "one fused pass", 150, 520, 26, C.green, { anchor: "left", weight: 600 });
    const fu = box(sc, 810, 520, 860, 70, C.green, "× 2  →  + 1  →  max(·, 0)", { size: 24 });
    const fuA = [arrow(sc, 420, 280, 420, 484, hexA(C.green, 0.8), 3, 12), arrow(sc, 1200, 484, 1200, 280, hexA(C.green, 0.8), 3, 12)];
    const res = L(sc, `${N.cpu.unfused_ms.toFixed(1)} ms  →  ${N.cpu.fused_ms.toFixed(1)} ms:  ${N.cpu.speedup.toFixed(1)}× faster`, 800, 680, 44, C.yellow, { font: "serif", weight: 600 });
    const resN = L(sc, "y = max(2x + 1, 0) on 16 million numbers · measured on the CPU of the build machine · the same output", 800, 760, 20, C.dim);
    fadeIn(mem1.els, at("r6", 0.3), 0.4, { dy: 0 });
    fadeIn([unL, ...un.flatMap(b => b.els)], at("r6", 0.8), 0.4, { dy: 0 });
    unA.forEach((a, i) => drawArrow(a, at("r6", 1.2 + i * 0.2), 0.3));
    fadeIn([fuL, ...fu.els], frac("r6", 0.4), 0.4, { dy: 0 });
    fuA.forEach((a, i) => drawArrow(a, frac("r6", 0.45) + i * 0.3, 0.4));
    write(res, frac("r6", 0.68), 1.0);
    fadeIn(resN, frac("r6", 0.8), 0.4);
  }

  /* ---------------------------------------------------------------- 2 arithmetic intensity */
  function intensity(sc, N) {
    title(sc, "Arithmetic intensity", "i1");
    // i1: the definition
    const f1 = L(sc, "intensity  =  FLOPs  ÷  bytes moved", 800, 330, 60, C.yellow, { font: "serif", weight: 600 });
    const f2 = L(sc, "FLOP = one multiply or one add", 800, 440, 30, C.fg);
    const f3 = L(sc, "low intensity → waits for memory  ·  high intensity → waits for compute", 800, 530, 26, C.dim);
    write(f1, at("i1", 0.4), 1.2);
    fadeIn(f2, frac("i1", 0.5), 0.4);
    fadeIn(f3, frac("i1", 0.75), 0.4);
    fadeOut([f1, f2, f3], at("i3", 0), 0.4);

    // i3: weights x one token
    const G = 7, CS = 46, gx = 860, gy = 220;
    const cells = [];
    for (let i = 0; i < G; i++) for (let j = 0; j < G; j++) cells.push(rect(sc, gx + j * CS, gy + i * CS, CS - 6, CS - 6, C.blue, { rx: 5, sw: 1.5 }));
    const wL = L(sc, `weights of Llama 3 8B: ${N.weights_gb.toFixed(1)} GB (2 bytes each)`, gx + G * CS / 2, gy + G * CS + 40, 24, C.blue);
    const tok = [...Array(G)].map((_, i) => rect(sc, 640, gy + i * CS, CS - 6, CS - 6, C.yellow, { rx: 5, sw: 1.5 }));
    const tL = L(sc, "1 token", 660, gy - 34, 24, C.yellow, { weight: 600 });
    const xL = L(sc, "×", 760, gy + G * CS / 2, 48, C.dim);
    const per = L(sc, "each weight: 1 multiply + 1 add = 2 FLOPs", 800, 700, 30, C.fg);
    fadeIn(cells, at("i3", 0.3), 0.4, { dy: 0, stagger: 0.008 });
    fadeIn(wL, frac("i3", 0.3), 0.4);
    fadeIn([...tok, tL, xL], frac("i3", 0.55), 0.4, { dy: 0 });
    fadeIn(per, frac("i3", 0.72), 0.4);

    // i4: a batch of B tokens
    const more = [1, 2, 3].map(c => [...Array(G)].map((_, i) => rect(sc, 640 - c * CS, gy + i * CS, CS - 6, CS - 6, C.yellow, { rx: 5, sw: 1.5 })));
    fadeOut(per, at("i4", 0), 0.3);
    const eq1 = L(sc, "1 token:  2 FLOPs ÷ 2 bytes  =  intensity 1", 800, 690, 32, C.fg, { font: "mono" });
    const eq2 = L(sc, "B tokens, one read:  intensity  =  B", 800, 760, 40, C.yellow, { font: "serif", weight: 600 });
    fadeIn(eq1, at("i4", 0.3), 0.4);
    more.forEach((col, c) => fadeIn(col, frac("i4", 0.45) + c * 0.3, 0.3, { dx: -10, dy: 0 }));
    swapText(tL, frac("i4", 0.45), "B tokens");
    tl.to(tL, { x: -100, duration: 0.6 }, frac("i4", 0.45));
    fadeIn(eq2, frac("i4", 0.6), 0.5);
    fadeOut([...cells, wL, ...tok, ...more.flat(), tL, xL, eq1, eq2], at("i5", 0), 0.4);

    // i5: the CPU measurement as bars
    const rows = N.cpu.rows, maxG = Math.max(...rows.map(r => r.gflops));
    const RC = { overhead: C.orange, memory: MEM, compute: COMP };
    const bx0 = 560, bw = 760, by0 = 220, bh = 52, gap = 22;
    const hd = L(sc, "measured GFLOP/s on the CPU of the build machine (NumPy, float32) · numbers vary by machine", 800, 175, 21, C.dim);
    const bars = rows.map((r, i) => {
      const y = by0 + i * (bh + gap);
      const nm = L(sc, r.name, bx0 - 20, y + bh / 2, 24, C.fg, { anchor: "right" });
      const it = L(sc, `intensity ${r.intensity < 1 ? r.intensity.toFixed(2) : r.intensity.toFixed(0)}`, bx0 - 20, y + bh / 2 + 24, 17, C.dim, { anchor: "right", font: "mono" });
      gsap.set(nm, { yPercent: -80 });
      const bar = rect(sc, bx0, y, Math.max(3, bw * r.gflops / maxG), bh, RC[r.regime], { fill: hexA(RC[r.regime], 0.75), sw: 0, rx: 6 });
      const v = L(sc, r.gflops.toFixed(1), bx0 + Math.max(3, bw * r.gflops / maxG) + 14, y + bh / 2, 22, C.fg, { anchor: "left", font: "mono" });
      return { nm, it, bar, v, r };
    });
    fadeIn(hd, at("i5", 0.3), 0.4);
    bars.forEach((b, i) => {
      fadeIn([b.nm, b.it], at("i5", 0.6 + i * 0.25), 0.3, { dy: 0 });
      gsap.set(b.bar, { transformOrigin: "0% 50%", scaleX: 0 });
      tl.to(b.bar, { autoAlpha: 1, scaleX: 1, duration: 0.6, ease: "power2.out" }, at("i5", 0.7 + i * 0.25));
      fadeIn(b.v, at("i5", 1.1 + i * 0.25), 0.3, { dy: 0 });
    });
    const lgd = ["overhead", "memory", "compute"].map((r, i) => chip(sc, r, RC[r], { x: 620 + i * 180, y: 700, size: 22 }));
    fadeIn(lgd, frac("i5", 0.4), 0.4);
    const mvb = bars.find(b => b.r.name.startsWith("matrix-vector")), big = bars[bars.length - 1];
    pulse(mvb.v, frac("i5", 0.45), 1.4);
    pulse(big.v, frac("i5", 0.8), 1.4);
    const ratio = L(sc, `${(big.r.gflops / mvb.r.gflops).toFixed(0)}× more FLOPs per second with high intensity`, 800, 790, 30, C.yellow, { weight: 600 });
    fadeIn(ratio, frac("i5", 0.85), 0.4);
  }

  /* ---------------------------------------------------------------- 3 the roofline */
  function roofline(sc, N) {
    title(sc, "The roofline", "o1");
    const P = roofPlot(sc, N);
    const ax = P.ax;
    const note = L(sc, `${N.gpu} · roofs from the data sheet`, 1360, 135, 20, C.dim, { anchor: "right" });
    ax.show(at("o1", 0.5), 1.0);
    fadeIn(note, frac("o1", 0.6), 0.4);
    draw(P.flat, at("o2", 0.4), 0.9);
    fadeIn(P.flatL, frac("o2", 0.45), 0.5);
    draw(P.slant, at("o3", 0.3), 1.2);
    fadeIn(P.slantL, frac("o3", 0.45), 0.5, { dy: 0 });
    show(P.shade, at("o4", 0.3), 0.8);
    const can = L(sc, "a step can only be in the shaded area", ax.X(1.0), ax.Y(-0.05), 26, C.fg);
    fadeIn(can, at("o4", 0.8), 0.4);
    draw(P.ridV, frac("o4", 0.55), 0.6);
    fadeIn(P.ridD, frac("o4", 0.55), 0.3, { dy: 0 });
    pulse(P.ridD, frac("o4", 0.6), 1.6);
    fadeIn(P.ridL, frac("o4", 0.62), 0.4);
    fadeOut(can, at("o5", 0), 0.3);
    const lm = chip(sc, "memory-bound", MEM, { x: ax.X(1.1), y: ax.Y(0.2), size: 28 });
    const rc = chip(sc, "compute-bound", COMP, { x: ax.X(3.25), y: ax.Y(0.2), size: 28 });
    const hint = L(sc, "more bandwidth: the slanted roof goes up", ax.X(1.1), ax.Y(-0.3), 21, MEM);
    fadeIn([lm, hint], at("o5", 0.4), 0.4);
    tl.to(P.slant, { strokeWidth: 11, duration: 0.4, yoyo: true, repeat: 1 }, at("o5", 1.0));
    fadeIn(rc, frac("o5", 0.7), 0.4);
    tl.to(P.flat, { strokeWidth: 11, duration: 0.4, yoyo: true, repeat: 1 }, frac("o5", 0.75));
  }

  /* ---------------------------------------------------------------- 4 prefill and decode on the plot */
  function phases(sc, N) {
    title(sc, "Prefill and decode on the plot", "f1");
    const P = roofPlot(sc, N, { quick: at("f1", 0.4) });
    const ax = P.ax;
    const ep10 = L(sc, "episode 10: prefill reads the prompt, decode writes one token for each step", 900, 135, 22, C.dim);
    fadeIn(ep10, at("f1", 0.6), 0.4);
    const d1 = N.points[0], pf = N.points[3];
    const a = pointLabel(sc, P, d1.intensity, `decode, 1 request: ${N.F.d1_pct.toFixed(1)}% of peak`, C.yellow, 30, 34);
    fadeIn(a.d, at("f2", 0.4), 0.3, { dy: 0 });
    pulse(a.d, at("f2", 0.8), 1.6);
    fadeIn(a.l, at("f2", 0.8), 0.4);
    const iL = L(sc, `intensity ≈ ${d1.intensity.toFixed(0)}`, a.x + 30, a.y + 64, 20, C.yellow, { anchor: "left", font: "mono" });
    fadeIn(iL, frac("f2", 0.4), 0.4);
    const b = pointLabel(sc, P, pf.intensity, `prefill, 2,048 tokens: intensity ≈ ${k(pf.intensity)}`, COMP, -60, 48);
    fadeIn(b.d, at("f3", 0.5), 0.3, { dy: 0 });
    pulse(b.d, at("f3", 0.9), 1.6);
    fadeIn(b.l, at("f3", 0.9), 0.4);
    const g1 = chip(sc, "prefill needs compute", COMP, { x: ax.X(0.15), y: ax.Y(2.95), size: 26 });
    const g2 = chip(sc, "decode needs memory bandwidth", C.yellow, { x: ax.X(0.35), y: ax.Y(2.45), size: 26 });
    fadeIn(g1, at("f4", 0.5), 0.4);
    fadeIn(g2, frac("f4", 0.45), 0.4);
    fadeOut(ep10, at("f5", 0), 0.3);
    const m = chip(sc, "a model, not a GPU measurement", C.orange, { x: 800, y: 135, size: 26 });
    const mN = L(sc, "real servers reach less than the roofs", ax.X(lg(N.F.ridge)) + 14, ax.Y(1.5), 20, C.dim, { anchor: "left" });
    fadeIn(m, at("f5", 0.3), 0.4);
    fadeIn(mN, frac("f5", 0.5), 0.4);
  }

  /* ---------------------------------------------------------------- 5 batch size and context */
  function batch(sc, N) {
    title(sc, "Batch size and context", "b1");
    const P = roofPlot(sc, N, { quick: at("b1", 0.4) });
    const ax = P.ax;
    const LX = ax.X(-0.85);                                    // legend column: the empty area above the slanted roof
    const legend = (text, y, color) => L(sc, text, LX, ax.Y(y), 22, color, { anchor: "left", weight: 600 });
    // b1: decode moves right with the batch (context 1,024)
    const p1 = N.points[0], p64 = N.points[1];
    const [x1, y1] = P.at(p1.intensity), [x64, y64] = P.at(p64.intensity);
    const mv = dot(sc, x1, y1, 14, C.yellow);
    const mvL = legend("decode, 1 request (context 1,024)", 3.0, C.yellow);
    fadeIn([mv, mvL], at("b1", 0.8), 0.4, { dy: 0 });
    tl.to(mv, { attr: { cx: x64, cy: y64 }, duration: 1.6, ease: "power2.inOut" }, frac("b1", 0.45));
    swapText(mvL, frac("b1", 0.5), "decode, 64 requests (context 1,024)");
    const arr = arrow(sc, x1 + 20, y1 + 46, x64 - 10, y64 + 46, C.yellow, 3, 14);
    drawArrow(arr, frac("b1", 0.45), 1.6);
    fadeOut([mv, mvL, ...ae(arr)], at("b2", 0), 0.4);

    // b2: the weights alone reach the ridge
    function series(curve, color) {
      return curve.map(I => { const [x, y] = P.at(I); return dot(sc, x, y, 9, color); });
    }
    const s0 = series(N.ctx_curves["0"], C.green);
    s0.forEach((d, i) => fadeIn(d, at("b2", 0.5 + i * 0.18), 0.25, { dy: 0 }));
    const s0L = legend("weights only, no KV cache: batch 1, 2, 4 … 2,048", 3.0, C.green);
    fadeIn(s0L, at("b2", 0.6), 0.4);
    const rb = L(sc, `ridge at a batch of ${N.F.ridge_batch}`, ax.X(lg(N.F.ridge)) + 14, ax.Y(1.6), 22, C.yellow, { anchor: "left", weight: 600 });
    fadeIn(rb, frac("b2", 0.45), 0.4);
    const kvN = chip(sc, `+ each request reads its own KV cache: ${k(N.kv_bytes)} bytes for each token`, C.orange, { x: 860, y: 135, size: 22 });
    fadeIn(kvN, frac("b2", 0.68), 0.4);

    // b3: with context, decode stops below the ridge
    tl.to(s0, { autoAlpha: 0.2, duration: 0.4 }, at("b3", 0));
    fadeOut([s0L, rb], at("b3", 0), 0.3);
    const s1 = series(N.ctx_curves["1024"], C.yellow);
    const s4 = series(N.ctx_curves["4096"], C.red);
    const l1L = legend(`context 1,024: limit ≈ ${N.F.lim_1024.toFixed(0)}`, 3.0, C.yellow);
    const l4L = legend(`context 4,096: limit ≈ ${N.F.lim_4096.toFixed(0)}`, 2.6, C.red);
    const bN = L(sc, "dots: batch 1, 2, 4 … 2,048", LX, ax.Y(2.25), 20, C.dim, { anchor: "left" });
    const l1x = lg(N.F.lim_1024), l4x = lg(N.F.lim_4096);
    const v1 = line(sc, ax.X(l1x), ax.Y(-1), ax.X(l1x), ax.Y(P.yAt(l1x)), C.yellow, 2.5, "6 6");
    const v4 = line(sc, ax.X(l4x), ax.Y(-1), ax.X(l4x), ax.Y(P.yAt(l4x)), C.red, 2.5, "6 6");
    const n1 = L(sc, N.F.lim_1024.toFixed(0), ax.X(l1x) + 8, ax.Y(-0.75), 20, C.yellow, { anchor: "left", font: "mono" });
    const n4 = L(sc, N.F.lim_4096.toFixed(0), ax.X(l4x) + 8, ax.Y(-0.75), 20, C.red, { anchor: "left", font: "mono" });
    fadeIn([l1L, bN], at("b3", 0.3), 0.4);
    s1.forEach((d, i) => fadeIn(d, at("b3", 0.4 + i * 0.12), 0.25, { dy: 0 }));
    draw(v1, frac("b3", 0.3), 0.5);
    fadeIn(n1, frac("b3", 0.35), 0.4);
    fadeIn(l4L, frac("b3", 0.55), 0.4);
    s4.forEach((d, i) => fadeIn(d, frac("b3", 0.55) + i * 0.1, 0.25, { dy: 0 }));
    draw(v4, frac("b3", 0.75), 0.5);
    fadeIn(n4, frac("b3", 0.77), 0.4);

    // b4: long contexts stay memory-bound
    fadeOut([v1, v4, n1, n4], at("b4", 0), 0.3);
    const mb = chip(sc, "long context: memory-bound at every batch size", MEM, { x: ax.X(1.1), y: ax.Y(-0.25), size: 26 });
    const fb = chip(sc, "to go faster, move fewer bytes", C.yellow, { x: ax.X(1.1), y: ax.Y(-0.68), size: 28 });
    fadeIn(mb, at("b4", 0.4), 0.4);
    fadeIn(fb, frac("b4", 0.6), 0.4);

    // b5: the moves of the next episodes
    const gone = [mb, fb, kvN, l1L, l4L, bN, ...s0, ...s1, ...s4];
    fadeOut(gone, at("b5", 0), 0.4);
    const [xa, ya] = P.at(N.points[0].intensity), [xb, yb] = P.at(N.points[2].intensity);
    const st = dot(sc, xa, ya, 14, C.yellow);
    const big = arrow(sc, xa + 30, ya + 40, xb - 10, yb + 40, C.yellow, 5, 20);
    const moves = [["batches: more tokens for each read of the weights", C.green],
                   ["quantization: fewer bytes for each weight", C.purple],
                   ["speculative decoding: check several tokens in one read", C.orange]];
    const mc = moves.map(([t, col], i) => legend(t, 3.0 - i * 0.38, col));
    fadeIn(st, at("b5", 0.3), 0.3, { dy: 0 });
    drawArrow(big, at("b5", 0.6), 1.2);
    mc.forEach((c, i) => fadeIn(c, frac("b5", 0.12 + i * 0.2), 0.4, { dx: -10, dy: 0 }));
    const ne = L(sc, "each move pushes decode to the right", LX, ax.Y(1.9), 20, C.dim, { anchor: "left" });
    fadeIn(ne, frac("b5", 0.75), 0.4);

    // b6: measure first (clear the whole stage)
    fadeOut([...P.all, st, ...ae(big), ...mc, ne], at("b6", 0), 0.5);
    const nx = L(sc, "Next: measure and load test", 800, 330, 54, C.fg, { font: "serif", weight: 600 });
    const cs = ["time to first token (TTFT)", "inter-token latency", "load tests"].map(t => chip(sc, t, C.teal, { y: 470, size: 30 }));
    const why = L(sc, "measure first, then optimize", 800, 590, 28, C.dim);
    write(nx, at("b6", 0.5), 1.0);
    rowLayout(cs, 800, 24);
    cs.forEach((c, i) => fadeIn(c, frac("b6", 0.45) + i * 0.4, 0.4));
    fadeIn(why, at("b6", 0.9), 0.4);
  }

  return { regimes, intensity, roofline, phases, batch };
})();
