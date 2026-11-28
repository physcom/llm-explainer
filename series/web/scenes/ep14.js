/* Episode 14 - Measure and load test. Contract: OUTLINE.md. N = episodes/ep14.py nums(). */
SCENES_BY_EP.ep14 = (() => {
  const k = v => Math.round(v).toLocaleString("en-US");
  const ms = v => (v >= 100 ? k(v) : v.toFixed(v >= 10 ? 0 : 1)) + " ms";
  const hide = els => gsap.set(els, { autoAlpha: 0 });
  const ae = a => [a.line, a.tip];
  const log10 = Math.log10;
  function title(sc, text, key) { write(H(sc, text, { y: 78, size: 56, font: "serif", weight: 600 }), at(key, 0.1), 1.0); }
  function L(sc, text, x, y, size, color, o = {}) { return H(sc, text, Object.assign({ x, y, size: size || 24, color: color || C.fg }, o)); }
  function rect(sc, x, y, w, h, color, o = {}) {
    const r = S(sc.svg, "rect", { x, y, width: w, height: h, rx: o.rx ?? 12 },
      { fill: o.fill === undefined ? hexA(color, 0.08) : o.fill, stroke: color, strokeWidth: o.sw || 2.5, strokeDasharray: o.dash || "" });
    hide(r);
    return r;
  }
  function cell(sc, x, y, w, h, fill, o = {}) {
    const r = S(sc.svg, "rect", { x, y, width: w, height: h, rx: o.rx ?? 4 }, { fill, stroke: o.stroke || "none", strokeWidth: o.sw || 0 });
    hide(r);
    return r;
  }
  function line(sc, x1, y1, x2, y2, color, w = 2, dash = "") {
    const l = S(sc.svg, "line", { x1, y1, x2, y2 }, { stroke: color, strokeWidth: w, strokeDasharray: dash });
    hide(l);
    return l;
  }
  function dot(sc, cx, cy, r, color, hollow) {
    const c = S(sc.svg, "circle", { cx, cy, r }, hollow ? { fill: C.stage, stroke: color, strokeWidth: 3 } : { fill: color });
    hide(c);
    return c;
  }
  function path(sc, pts, color, w = 3, dash = "") {
    const p = S(sc.svg, "path", { d: pathD(pts) }, { fill: "none", stroke: color, strokeWidth: w, strokeDasharray: dash, strokeLinejoin: "round" });
    hide(p);
    return p;
  }
  function bracket(sc, x1, x2, y, color, up = false) {
    const d = up ? 12 : -12;
    const p = S(sc.svg, "path", { d: `M${x1},${y + d} L${x1},${y} L${x2},${y} L${x2},${y + d}` }, { fill: "none", stroke: color, strokeWidth: 3 });
    hide(p);
    return p;
  }
  function mark(sc, ok, x, y, size = 34) { return H(sc, ok ? "✓" : "✗", { x, y, size, color: ok ? C.green : C.red, weight: 700 }); }
  const SIM = "a simulation of one H100 (serve_model.py), not a measurement";
  function foot(sc, t) { const f = L(sc, SIM, 800, 866, 19, C.dim); fadeIn(f, t, 0.4, { dy: 0 }); return f; }

  /* ---------------------------------------------------------------- 1 the numbers */
  function metrics(sc, N) {
    title(sc, "Measure and load test", "m1");
    // m1: the lens
    const sub = L(sc, "build the lens before you tune", 800, 190, 28, C.dim);
    const names = [["TTFT", C.blue], ["ITL", C.yellow], ["throughput", C.green], ["queue depth", C.orange]];
    const chips = names.map(([t, c]) => chip(sc, t, c, { y: 400, size: 40 }));
    rowLayout(chips, 800, 34);
    fadeIn(sub, at("m1", 0.8), 0.5);
    chips.forEach((c, i) => fadeIn(c, frac("m1", 0.45) + i * 0.3, 0.4));
    // m2: what the server is
    const simC = chip(sc, "simulation: Llama 3 8B on one H100 · serve_model.py", C.teal, { y: 590, size: 30 });
    const simS = L(sc, "roofline step cost + a vLLM-style scheduler · not a measurement", 800, 650, 24, C.dim);
    fadeIn(simC, at("m2", 0.3), 0.5);
    fadeIn(simS, at("m2", 1.2), 0.5);
    fadeOut([sub, ...chips, simC, simS], at("m3", 0), 0.4);
    foot(sc, at("m3", 0.4));

    // m3-m5: one request on a time line (schematic)
    const Y = 420, X0 = 200, XF = 470, GAP = 112, NT = 8;
    const ticks = [...Array(NT)].map((_, i) => XF + i * GAP);
    const axis = line(sc, X0 - 40, Y, ticks[NT - 1] + 140, Y, C.grid, 3);
    const tLab = L(sc, "time →", ticks[NT - 1] + 140, Y + 26, 20, C.dim, { anchor: "right" });
    const nts = L(sc, "not to scale", 1450, 240, 20, C.dim, { anchor: "right" });
    const arr = line(sc, X0, Y - 70, X0, Y + 10, C.fg, 3);
    const arrL = L(sc, "request arrives", X0, Y - 96, 22, C.fg);
    const pre = rect(sc, X0 + 6, Y - 34, XF - X0 - 18, 34, C.blue, { rx: 6, fill: hexA(C.blue, 0.3) });
    const preL = L(sc, "wait + prefill", (X0 + XF) / 2, Y - 54, 20, C.blue);
    const toks = ticks.map(x => cell(sc, x - 13, Y - 30, 26, 26, C.yellow));
    const tokN = ticks.map((x, i) => L(sc, String(i + 1), x, Y + 26, 18, C.dim, { font: "mono" }));
    const tokL = L(sc, "output tokens", (ticks[5] + ticks[7]) / 2, Y - 64, 22, C.yellow);
    const bT = bracket(sc, X0, ticks[0], Y + 58, C.blue);
    const bTL = L(sc, "TTFT", (X0 + ticks[0]) / 2, Y + 90, 30, C.blue, { weight: 700 });
    const bI = bracket(sc, ticks[2], ticks[3], Y - 50, C.yellow, true);
    const bIL = L(sc, "ITL", (ticks[2] + ticks[3]) / 2, Y - 80, 30, C.yellow, { weight: 700 });
    const bE = bracket(sc, X0, ticks[NT - 1], Y + 140, C.green);
    const bEL = L(sc, "end-to-end = TTFT + ITL × (tokens − 1)", (X0 + ticks[NT - 1]) / 2, Y + 174, 28, C.green, { weight: 600 });
    const o = N.one;
    const eq = L(sc, `one request: ${o.prompt} prompt + ${o.output} output tokens:  ${o.ttft} ms + ${o.itl} ms × ${o.output - 1} = ${k(o.e2e)} ms`,
      800, Y + 250, 24, C.fg, { font: "mono" });
    fadeIn([axis, tLab, nts], at("m3", 0.2), 0.4, { dy: 0 });
    fadeIn([arr, arrL], at("m3", 0.4), 0.4, { dy: 0 });
    fadeIn([pre, preL], frac("m3", 0.3), 0.5, { dx: -20, dy: 0 });
    fadeIn([toks[0], tokN[0]], frac("m3", 0.62), 0.3, { dy: 0 });
    draw(bT, frac("m3", 0.66), 0.5);
    fadeIn(bTL, frac("m3", 0.7), 0.4);
    toks.slice(1).forEach((c, i) => fadeIn([c, tokN[i + 1]], at("m4", 0.3 + i * 0.28), 0.25, { dx: -10, dy: 0 }));
    fadeIn(tokL, at("m4", 0.4), 0.4);
    draw(bI, frac("m4", 0.55), 0.4);
    fadeIn(bIL, frac("m4", 0.58), 0.4);
    draw(bE, at("m5", 0.3), 0.8);
    fadeIn(bEL, at("m5", 0.9), 0.5);
    fadeIn(eq, frac("m5", 0.6), 0.5);
    const tlEls = [axis, tLab, nts, arr, arrL, pre, preL, ...toks, ...tokN, tokL, bT, bTL, bI, bIL, bE, bEL, eq];
    fadeOut(tlEls, at("m6", 0), 0.4);

    // m6: throughput and the queue
    const SX = 640, SW = 92;
    const slotL = L(sc, "batch: requests that run", SX - 70, 250, 24, C.green, { anchor: "left", weight: 600 });
    const slotM = L(sc, "vllm:num_requests_running", SX - 70, 282, 18, C.dim, { anchor: "left", font: "mono" });
    const slots = [...Array(8)].map((_, i) => rect(sc, SX - 70 + i * (SW + 12), 310, SW, 70, C.green, { rx: 8, fill: hexA(C.green, 0.25) }));
    const qL = L(sc, "queue: requests that wait for a slot", 120, 470, 24, C.orange, { anchor: "left", weight: 600 });
    const qM = L(sc, "vllm:num_requests_waiting", 120, 502, 18, C.dim, { anchor: "left", font: "mono" });
    const qs = [...Array(4)].map((_, i) => rect(sc, 120 + i * 104, 530, 92, 70, C.orange, { rx: 8, fill: hexA(C.orange, 0.2) }));
    const qa = arrow(sc, 560, 565, SX - 80, 380, C.dim, 3, 14);
    const outs = [...Array(8)].map((_, i) => cell(sc, SX - 70 + i * (SW + 12) + SW / 2 - 9, 400, 18, 18, C.yellow));
    const tpBig = L(sc, `${k(N.run.throughput)}`, 1190, 560, 64, C.green, { weight: 700, font: "mono" });
    const tpL = L(sc, "output tokens per second, all users", 1190, 620, 22, C.dim);
    const tpS = L(sc, `this run: ${N.F.rate} requests/s · largest queue ${N.run.queue_max} · KV cache peak ${Math.round(N.run.kv_peak * 100)}%`, 1190, 660, 19, C.dim);
    fadeIn([slotL, slotM], at("m6", 0.3), 0.4, { dy: 0 });
    slots.forEach((s, i) => fadeIn(s, at("m6", 0.5 + i * 0.08), 0.3, { dy: 0 }));
    outs.forEach((c, i) => {
      fadeIn(c, at("m6", 1.2 + i * 0.06), 0.2, { dy: 0 });
      tl.to(c, { y: 60, autoAlpha: 0, duration: 1.0, ease: "power1.in" }, at("m6", 1.5 + i * 0.06));
    });
    fadeIn([tpBig, tpL], frac("m6", 0.4), 0.5);
    fadeIn(tpS, frac("m6", 0.48), 0.4);
    fadeIn([qL, qM], frac("m6", 0.56), 0.4, { dy: 0 });
    qs.forEach((q, i) => fadeIn(q, frac("m6", 0.6) + i * 0.12, 0.3, { dx: -14, dy: 0 }));
    drawArrow(qa, frac("m6", 0.75), 0.5);
    fadeOut([slotL, slotM, ...slots, qL, qM, ...qs, ...ae(qa), tpBig, tpL, tpS], at("m7", 0), 0.4);

    // m7: Prometheus -> Grafana; each panel has a definition
    const p1 = chip(sc, "vLLM /metrics", C.teal, { y: 200, size: 26, font: "mono" });
    const p2 = chip(sc, "Prometheus", C.orange, { y: 200, size: 26 });
    const p3 = chip(sc, "Grafana", C.yellow, { y: 200, size: 26 });
    const pc = rowLayout([p1, p2, p3], 800, 120);
    const pa = [0, 1].map(i => arrow(sc, pc[i] + [p1, p2][i].offsetWidth / 2 + 14, 200, pc[i + 1] - [p2, p3][i].offsetWidth / 2 - 14, 200, C.dim, 3, 14));
    const R = N.rates;
    const series = [
      ["TTFT p99", "arrival → first output token", C.blue, R.map(x => log10(x.ttft_p99))],
      ["ITL p99", "gap between two tokens of one request", C.yellow, R.map(x => x.itl_p99)],
      ["throughput", "output tokens per second, all users", C.green, R.map(x => x.tps)],
      ["queue depth", "requests that wait for a slot", C.orange, R.map(x => x.waiting_max)],
    ];
    const PW = 470, PH = 210;
    const panels = series.map(([name, def, col, ys], i) => {
      const x = 130 + (i % 2) * (PW + 30), y = 300 + Math.floor(i / 2) * (PH + 30);
      const fr = rect(sc, x, y, PW, PH, C.grid, { rx: 10, fill: hexA(C.panel || C.grid, 0.25), sw: 2 });
      const nm = L(sc, name, x + 20, y + 30, 24, col, { anchor: "left", weight: 700 });
      const df = L(sc, def, x + 20, y + 62, 18, C.dim, { anchor: "left" });
      const lo = Math.min(...ys), hi = Math.max(...ys);
      const pts = ys.map((v, j) => [x + 24 + j * (PW - 48) / (ys.length - 1), y + PH - 22 - (v - lo) / (hi - lo || 1) * (PH - 110)]);
      const pl = path(sc, pts, col, 3);
      return { els: [fr, nm, df], pl };
    });
    const xn = L(sc, "lines: the rate sweep of this episode (10 to 120 requests/s)", 615, 790, 18, C.dim);
    const bad = rect(sc, 1150, 300, 330, PH, C.grid, { rx: 10, fill: hexA(C.grid, 0.15), sw: 2 });
    const badN = L(sc, "\"speed score\"", 1315, 350, 26, C.fg, { weight: 700 });
    const badD = L(sc, "no definition", 1315, 395, 20, C.dim);
    const badX = mark(sc, false, 1315, 455, 60);
    const badT = L(sc, "delete it", 1315, 560, 24, C.red, { weight: 600 });
    fadeIn([p1, p2, p3], at("m7", 0.2), 0.4, { stagger: 0.25 });
    pa.forEach((a, i) => drawArrow(a, at("m7", 0.5 + i * 0.4), 0.4));
    panels.forEach((p, i) => {
      fadeIn(p.els, frac("m7", 0.25) + i * 0.25, 0.4, { dy: 0 });
      draw(p.pl, frac("m7", 0.3) + i * 0.25, 0.8);
    });
    fadeIn(xn, frac("m7", 0.5), 0.4, { dy: 0 });
    fadeIn([bad, badN, badD], frac("m7", 0.62), 0.4, { dy: 0 });
    fadeIn([badX, badT], frac("m7", 0.75), 0.3, { dy: 0 });
  }

  /* ---------------------------------------------------------------- 2 percentiles */
  function tails(sc, N) {
    title(sc, "Percentiles and the tail", "t1");
    const lo = log10(5), hi = log10(1000);
    const maxC = Math.max(...N.hist.counts);
    const ytop = Math.ceil(maxC / 50) * 50;
    const ax = axes(sc, { x: 200, y: 230, w: 1200, h: 400, xr: [lo, hi], yr: [0, ytop],
      xticks: [5, 10, 20, 50, 100, 200, 500, 1000].map(log10), xfmt: v => String(Math.round(10 ** v)),
      yticks: [0, ytop / 2, ytop], xlabel: "TTFT in milliseconds (log scale)", ylabel: "requests" });
    const E = N.hist.edges_ms;
    const bars = N.hist.counts.map((c, i) => {
      const x1 = ax.X(log10(E[i])), x2 = ax.X(log10(E[i + 1]));
      const b = cell(sc, x1 + 1.5, ax.Y(c), Math.max(2, x2 - x1 - 3), ax.Y(0) - ax.Y(c), hexA(C.blue, 0.75), { rx: 2 });
      b._x2 = E[i + 1];
      return b;
    });
    const info = L(sc, `${k(N.F.n)} requests · ${N.F.rate} per second · heavy-tailed lengths`, 1390, 200, 22, C.dim, { anchor: "right" });
    const ft = L(sc, SIM, 800, 866, 19, C.dim);
    ax.show(at("t1", 0.4), 0.8);
    bars.forEach((b, i) => {
      gsap.set(b, { scaleY: 0, transformOrigin: "50% 100%" });
      tl.to(b, { autoAlpha: 1, scaleY: 1, duration: 0.4, ease: "power2.out" }, at("t1", 1.2 + i * 0.07));
    });
    fadeIn([info, ft], at("t1", 1.4), 0.4, { dy: 0 });

    // t2: mean and p99
    const T = N.ttft;
    function vline(v, col, label, ly) {
      const x = ax.X(log10(v));
      const l = line(sc, x, ax.Y(0), x, ly + 18, col, 3, "8 6");
      const t = L(sc, label, x, ly, 22, col, { weight: 700 });
      return [l, t];
    }
    const mean = vline(N.F.ttft_mean, C.yellow, `mean ${ms(N.F.ttft_mean)}`, 300);   // the value that the narration says
    const p99 = vline(T.p99, C.red, `p99 ${ms(T.p99)}`, 262);
    fadeIn(mean, at("t2", 0.4), 0.4, { dy: 0 });
    fadeIn(p99, frac("t2", 0.55), 0.4, { dy: 0 });
    const tail = bars.filter(b => b._x2 > T.p99);
    tl.to(tail, { fill: C.red, duration: 0.4 }, frac("t2", 0.6));
    // t3: percentiles
    const p50 = vline(T.p50, C.green, `p50 ${ms(T.p50)}`, 262);
    const p95 = vline(T.p95, C.orange, `p95 ${ms(T.p95)}`, 300);
    fadeOut(mean, frac("t3", 0.05), 0.3);
    fadeIn(p50, frac("t3", 0.4), 0.4, { dy: 0 });
    fadeIn(p95, frac("t3", 0.6), 0.4, { dy: 0 });
    const tailT = L(sc, "the tail: what slow users feel", ax.X(log10(T.p99)) + 20, 420, 22, C.red, { anchor: "left" });
    fadeIn(tailT, frac("t3", 0.75), 0.4, { dy: 0 });

    // t4: buckets
    const B = N.buckets;
    const used = B.counts.slice(0, B.edges_ms.length).map((c, i) => ({ c, lo: i ? B.edges_ms[i - 1] : 0, hi: B.edges_ms[i] }))
      .filter(b => b.lo >= 5 && b.hi <= 1000);
    const bmax = Math.max(...used.map(b => b.c));
    const bk = used.map(b => {
      const x1 = ax.X(log10(b.lo)), x2 = ax.X(log10(b.hi));
      const h = (ax.Y(0) - ax.Y(ytop)) * b.c / bmax * 0.9;
      const r = cell(sc, x1 + 2, ax.Y(0) - h, x2 - x1 - 4, h, hexA(C.teal, 0.25), { rx: 3, stroke: C.teal, sw: 2.5 });
      const t = L(sc, String(b.c), (x1 + x2) / 2, ax.Y(0) - h - 18, 22, C.teal, { weight: 700, font: "mono" });
      return { r, t, b, x1, x2, h };
    });
    const edgeL = bk.map(o => line(sc, o.x1, ax.Y(0), o.x1, ax.Y(ytop) + 10, hexA(C.teal, 0.6), 1.5, "3 5"));
    const bLab = L(sc, "Prometheus: one count for each bucket (example edges)", 210, 200, 22, C.teal, { anchor: "left", weight: 600 });
    fadeOut([...bars, info, p50[1], p95[1], tailT], at("t4", 0), 0.4);
    fadeOut([p50[0], p95[0]], at("t4", 0), 0.4);
    tl.to(p99[0], { autoAlpha: 0.0, duration: 0.3 }, at("t4", 0));
    fadeOut(p99[1], at("t4", 0), 0.3);
    fadeIn(bLab, at("t4", 0.4), 0.4, { dy: 0 });
    fadeOut([ax.labels[1], ...ax.marks.slice(16)], at("t4", 0), 0.3);    // the y scale does not apply to the bucket bars
    fadeIn(edgeL, frac("t4", 0.25), 0.4, { dy: 0 });
    bk.forEach((o, i) => fadeIn([o.r, o.t], frac("t4", 0.45) + i * 0.15, 0.35));

    // t5: the straight line inside the p99 bucket, with a zoomed view
    const est = N.est.p99, tru = T.p99;
    const hit = bk.find(o => o.b.lo <= est && est <= o.b.hi);
    const total = B.counts.reduce((a, b) => a + b, 0);
    const below = B.counts.slice(0, B.edges_ms.indexOf(hit.b.hi)).reduce((a, b) => a + b, 0);
    const rank = 0.99 * total;
    const xe = ax.X(log10(est)), xt = ax.X(log10(tru));
    const eL = line(sc, xe, ax.Y(0), xe, 560, C.orange, 4);
    const eT = L(sc, "estimate", xe + 6, 545, 18, C.orange, { anchor: "left", weight: 700 });
    const tL = line(sc, xt, ax.Y(0), xt, 560, C.red, 3, "8 6");
    const tT = L(sc, "exact", xt - 6, 545, 18, C.red, { anchor: "right", weight: 700 });
    const zoom = line(sc, (hit.x1 + hit.x2) / 2, ax.Y(0) - 12, 1240, 455, C.dim, 1.5, "4 5");
    // the zoomed bucket: linear inside, from lo to hi
    const ZX = 1060, ZW = 360, ZB = 420, ZH = 140;
    const zx = v => ZX + (v - hit.b.lo) / (hit.b.hi - hit.b.lo) * ZW;
    const zy = c => ZB - (c - below) / hit.b.c * ZH;
    const zf = rect(sc, ZX - 30, 220, ZW + 60, 235, C.grid, { rx: 10, fill: hexA(C.stage, 0.92), sw: 2 });
    const zt = L(sc, `inside the bucket ${hit.b.lo}–${hit.b.hi} ms: ${hit.b.c} requests`, ZX + ZW / 2, 242, 18, C.teal, { weight: 600 });
    const za = line(sc, ZX, ZB, ZX + ZW, ZB, C.grid, 2.5);
    const zl = [L(sc, String(hit.b.lo), ZX, ZB + 18, 16, C.dim), L(sc, String(hit.b.hi), ZX + ZW, ZB + 18, 16, C.dim)];
    const ramp = line(sc, ZX, zy(below), ZX + ZW, zy(below + hit.b.c), C.yellow, 3);
    const rampL = L(sc, "a straight line", ZX + ZW - 6, zy(below + hit.b.c) - 16, 16, C.yellow, { anchor: "right" });
    const rk = line(sc, ZX, zy(rank), zx(est), zy(rank), C.dim, 2, "5 5");
    const rkL = L(sc, "99% of requests", ZX + 6, zy(rank) - 14, 16, C.dim, { anchor: "left" });
    const ze = line(sc, zx(est), zy(rank), zx(est), ZB, C.orange, 3);
    const zeL = L(sc, `estimate ${ms(est)}`, Math.min(zx(est), zx(tru)) - 10, ZB - 46, 18, C.orange, { anchor: "right", weight: 700 });
    const zr = line(sc, zx(tru), ZB - 30, zx(tru), ZB + 8, C.red, 3, "5 4");
    const zrL = L(sc, `exact ${ms(tru)}`, Math.min(zx(est), zx(tru)) - 10, ZB - 20, 18, C.red, { anchor: "right", weight: 700 });
    const err = L(sc, `error +${Math.round((est / tru - 1) * 100)}%`, ZX + ZW / 2, 478, 20, C.orange, { weight: 700 });
    fadeIn([eL, eT, tL, tT], at("t5", 0.2), 0.4, { dy: 0 });
    draw(zoom, at("t5", 0.6), 0.4);
    fadeIn([zf, zt, za, ...zl], at("t5", 0.8), 0.4, { dy: 0 });
    draw(ramp, frac("t5", 0.3), 0.8);
    fadeIn(rampL, frac("t5", 0.35), 0.3, { dy: 0 });
    draw(rk, frac("t5", 0.45), 0.5);
    fadeIn(rkL, frac("t5", 0.45), 0.3, { dy: 0 });
    draw(ze, frac("t5", 0.55), 0.4);
    fadeIn(zeL, frac("t5", 0.58), 0.3, { dy: 0 });
    fadeIn([zr, zrL], frac("t5", 0.78), 0.3, { dy: 0 });
    fadeIn(err, frac("t5", 0.85), 0.3, { dy: 0 });
    // t6
    const tip = chip(sc, "put bucket edges near the latency limits that you promise", C.teal, { y: 790, size: 28 });
    fadeIn(tip, at("t6", 0.3), 0.5);
  }

  /* ---------------------------------------------------------------- 3 sweep the load */
  // a small fixed random generator for the drawing only (no number on screen comes from it)
  function rng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

  function sweep(sc, N) {
    title(sc, "Sweep the load", "s1");
    // s1: one point is an anecdote
    const R = N.rates;
    const ax = axes(sc, { x: 260, y: 240, w: 1000, h: 400, xr: [0, 130], yr: [0, 12000],
      xticks: [0, 20, 40, 60, 80, 100, 120], yticks: [0, 4000, 8000, 12000], yfmt: v => k(v), grid: true,
      xlabel: "request rate (requests per second)", ylabel: "throughput (output tokens/s)" });
    const one = R.find(x => x.rate === 60);
    const d1 = dot(sc, ax.X(60), ax.Y(one.tps), 11, C.blue);
    const d1L = L(sc, "one load level: one point", ax.X(60) + 24, ax.Y(one.tps) - 30, 24, C.fg, { anchor: "left" });
    const ghosts = R.map(x => dot(sc, ax.X(x.rate), ax.Y(600), 8, C.dim, true));
    const gL = L(sc, "sweep: low → past the limit", 760, ax.Y(600) - 34, 22, C.dim);
    ax.show(at("s1", 0.3), 0.8);
    fadeIn([d1, d1L], frac("s1", 0.3), 0.4, { dy: 0 });
    ghosts.forEach((g, i) => fadeIn(g, frac("s1", 0.6) + i * 0.05, 0.2, { dy: 0 }));
    fadeIn(gL, frac("s1", 0.65), 0.4, { dy: 0 });
    fadeOut([...ax.all, d1, d1L, ...ghosts, gL], at("s2", 0), 0.4);

    // s2: open loop
    const srv1 = box(sc, 1330, 300, 230, 110, C.teal, "server", { size: 28 });
    const ol = L(sc, "open loop: a set rate, random times", 120, 200, 28, C.blue, { anchor: "left", weight: 700 });
    const olT = L(sc, "GuideLLM · vllm bench serve --request-rate", 120, 236, 20, C.dim, { anchor: "left", font: "mono" });
    const r1 = rng(14);
    let t = 0; const ts = [];
    while (t < 1) { t += -Math.log(1 - r1()) / 14; if (t < 1) ts.push(t); }
    const tlx = x => 140 + x * 1000;
    const base1 = line(sc, 130, 330, 1160, 330, C.grid, 2);
    const reqs1 = ts.map(x => line(sc, tlx(x), 330, tlx(x), 288, C.blue, 4));
    const ar1 = arrow(sc, 1165, 330, 1210, 315, C.dim, 3, 12);
    const noW = L(sc, "does not wait for answers", 650, 380, 20, C.dim);
    fadeIn([ol, olT], at("s2", 0.2), 0.4, { dy: 0 });
    fadeIn([base1, ...srv1.els], at("s2", 0.5), 0.4, { dy: 0 });
    reqs1.forEach((l, i) => fadeIn(l, at("s2", 0.8) + i * (dur("s2") * 0.6) / reqs1.length, 0.15, { dy: -10 }));
    drawArrow(ar1, frac("s2", 0.5), 0.3);
    fadeIn(noW, frac("s2", 0.7), 0.4, { dy: 0 });

    // s3: closed loop
    const cl = L(sc, "closed loop: a set number of users", 120, 480, 28, C.yellow, { anchor: "left", weight: 700 });
    const clT = L(sc, "genai-perf --concurrency N", 120, 516, 20, C.dim, { anchor: "left", font: "mono" });
    const srv2 = box(sc, 1330, 640, 230, 110, C.teal, "server", { size: 28 });
    const users = [0, 1, 2, 3].map(i => {
      const x = 260 + i * 220, y = 640;
      const c = dot(sc, x, y, 30, C.yellow, true);
      const h = L(sc, "user " + (i + 1), x, y + 56, 20, C.yellow);
      return { c, h, x, y };
    });
    const loops = users.map((u, i) => {
      const p = S(sc.svg, "path", { d: `M${u.x + 34},${u.y - 12} C${u.x + 90},${u.y - 70} ${u.x + 140},${u.y - 50} ${u.x + 150},${u.y}` +
        ` C${u.x + 140},${u.y + 50} ${u.x + 90},${u.y + 70} ${u.x + 34},${u.y + 12}` }, { fill: "none", stroke: C.dim, strokeWidth: 2.5, strokeDasharray: "6 5" });
      hide(p);
      return p;
    });
    const loopL = L(sc, "send → wait for the answer → send again", 700, 760, 22, C.dim);
    fadeIn([cl, clT], at("s3", 0.2), 0.4, { dy: 0 });
    fadeIn(srv2.els, at("s3", 0.4), 0.4, { dy: 0 });
    users.forEach((u, i) => fadeIn([u.c, u.h], at("s3", 0.6 + i * 0.2), 0.3, { dy: 0 }));
    loops.forEach((p, i) => draw(p, frac("s3", 0.45) + i * 0.15, 0.6));
    fadeIn(loopL, frac("s3", 0.6), 0.4, { dy: 0 });
    const allS = [ol, olT, ...srv1.els, base1, ...reqs1, ...ae(ar1), noW, cl, clT, ...srv2.els, ...users.flatMap(u => [u.c, u.h]), ...loops, loopL];
    fadeOut(allS, at("s4", 0), 0.4);

    // s4: fixed lengths set the KV cache
    const [pl, ol2] = N.rate_len;
    const c1 = chip(sc, `${pl} prompt tokens`, C.blue, { y: 400, size: 40 });
    const c2 = chip(sc, `${ol2} output tokens`, C.yellow, { y: 400, size: 40 });
    rowLayout([c1, c2], 800, 60);
    const fx = L(sc, "fixed for every request", 800, 300, 28, C.dim);
    const kvA = arrow(sc, 800, 450, 800, 540, C.dim, 4, 16);
    const kvC = chip(sc, "the size of the KV cache → the whole result", C.teal, { y: 600, size: 32 });
    fadeIn(fx, at("s4", 0.3), 0.4);
    fadeIn([c1, c2], at("s4", 0.5), 0.4, { stagger: 0.2 });
    drawArrow(kvA, frac("s4", 0.25), 0.4);
    fadeIn(kvC, frac("s4", 0.3), 0.4);
    fadeOut([fx, c1, c2, ...ae(kvA), kvC], at("s5", 0), 0.4);

    // s5: the open-loop sweep up to the knee
    const P = ratePlots(sc, N);
    P.show(at("s5", 0.3));
    P.points(r => r.rate <= N.rate_knee, at("s5", 1.0), 0.18);
  }

  /* the two rate-sweep plots, shared by "sweep" and "knee" */
  function ratePlots(sc, N) {
    const R = N.rates;
    const A = axes(sc, { x: 170, y: 230, w: 560, h: 420, xr: [0, 130], yr: [0, 12000],
      xticks: [0, 40, 80, 120], yticks: [0, 4000, 8000, 12000], yfmt: v => k(v), grid: true,
      xlabel: "request rate (per second)", ylabel: "throughput (output tokens/s)" });
    const B = axes(sc, { x: 960, y: 230, w: 560, h: 420, xr: [0, 130], yr: [1, 4],
      xticks: [0, 40, 80, 120], yticks: [1, 2, 3, 4], yfmt: v => (10 ** v >= 1000 ? k(10 ** v / 1000) + " s" : k(10 ** v) + " ms"), grid: true,
      xlabel: "request rate (per second)", ylabel: "p99 TTFT (log scale)" });
    const da = R.map(r => dot(sc, A.X(r.rate), A.Y(r.tps), 9, C.green));
    const db = R.map(r => dot(sc, B.X(r.rate), B.Y(log10(r.ttft_p99 * 1000)), 9, C.blue));
    const la = R.map((r, i) => i ? line(sc, A.X(R[i - 1].rate), A.Y(R[i - 1].tps), A.X(r.rate), A.Y(r.tps), hexA(C.green, 0.6), 2.5) : null);
    const lb = R.map((r, i) => i ? line(sc, B.X(R[i - 1].rate), B.Y(log10(R[i - 1].ttft_p99 * 1000)), B.X(r.rate), B.Y(log10(r.ttft_p99 * 1000)), hexA(C.blue, 0.6), 2.5) : null);
    const lab = L(sc, `open loop · ${N.rate_len[0]} + ${N.rate_len[1]} tokens · 12 s for each rate`, 800, 145, 22, C.dim);
    const ft = L(sc, SIM, 800, 866, 19, C.dim);
    return {
      A, B, da, db, la, lb, lab, ft,
      all: [...A.all, ...B.all, ...da, ...db, ...la.filter(Boolean), ...lb.filter(Boolean), lab, ft],
      show(t) { A.show(t, 0.7); B.show(t + 0.2, 0.7); fadeIn([lab, ft], t + 0.4, 0.4, { dy: 0 }); },
      points(pred, t, step, instant) {
        let j = 0;
        R.forEach((r, i) => {
          if (!pred(r)) return;
          const els = [da[i], db[i], la[i], lb[i]].filter(Boolean);
          if (instant) show(els, t, 0.3); else fadeIn(els, t + j * step, 0.25, { dy: 0 });
          j++;
        });
      },
    };
  }

  /* ---------------------------------------------------------------- 4 the knee */
  function knee(sc, N) {
    title(sc, "The knee", "k1");
    const P = ratePlots(sc, N);
    const R = N.rates, kn = N.rate_knee;
    const kr = R.find(r => r.rate === kn), top = R.find(r => r.rate === N.F.top_rate);
    P.show(at("k1", 0) - 0.01);
    P.points(r => r.rate <= kn, at("k1", 0.1), 0, true);
    P.points(r => r.rate > kn, at("k1", 1.0), 0.3);
    const plat = L(sc, `≈ ${k(Math.round(kr.tps / 100) * 100)} tokens/s`, P.A.X(100), P.A.y - 16, 22, C.green, { weight: 700 });
    const climb = L(sc, `${ms(kr.ttft_p99 * 1000)} → ${ms(top.ttft_p99 * 1000)}`, P.B.X(40), P.B.Y(3.5), 24, C.blue, { weight: 700 });
    fadeIn(plat, frac("k1", 0.35), 0.4, { dy: 0 });
    fadeIn(climb, frac("k1", 0.7), 0.4, { dy: 0 });
    // k2: mark the knee
    const kl = [P.A, P.B].map(a => line(sc, a.X(kn), a.y - 6, a.X(kn), a.y + a.h, C.yellow, 3, "8 6"));
    const kc = chip(sc, `knee: ${kn} requests/s`, C.yellow, { y: 790, size: 32 });
    const kd = [P.A, P.B].map((a, i) => dot(sc, a.X(kn), i ? a.Y(log10(kr.ttft_p99 * 1000)) : a.Y(kr.tps), 16, C.yellow, true));
    fadeIn(kl, at("k2", 0.3), 0.4, { dy: 0 });
    fadeIn(kd, at("k2", 0.5), 0.3, { dy: 0 });
    pulse(kd, at("k2", 1.0), 1.4, 0.6);
    fadeIn(kc, frac("k2", 0.4), 0.4);
    fadeOut([...P.all, plat, climb, ...kl, kc, ...kd], at("k3", 0), 0.4);

    // k3-k5: the closed-loop sweep
    const U = N.users;
    const lx = n => Math.log2(n);
    const A = axes(sc, { x: 170, y: 230, w: 560, h: 420, xr: [0, 10.4], yr: [0, 16000],
      xticks: [0, 2, 4, 6, 8, 10], xfmt: v => String(2 ** v), yticks: [0, 8000, 16000], yfmt: v => k(v), grid: true,
      xlabel: "users (log scale)", ylabel: "throughput (output tokens/s)" });
    const B = axes(sc, { x: 960, y: 230, w: 560, h: 420, xr: [-0.6, 10.6], yr: [0, 100],
      xticks: [0, 2, 4, 6, 8, 10], xfmt: v => String(2 ** v), yticks: [0, 50, 100], yfmt: v => v + "%", grid: true,
      xlabel: "users (log scale)", ylabel: "KV cache use" });
    const lab = L(sc, `closed loop · ${N.user_len[0]} + ${N.user_len[1]} tokens · max_num_seqs 1024`, 800, 145, 22, C.dim);
    const ft = L(sc, SIM, 800, 866, 19, C.dim);
    const da = U.map(u => dot(sc, A.X(lx(u.users)), A.Y(u.tps), 9, u.preemptions ? C.red : C.green));
    const la = U.map((u, i) => i ? line(sc, A.X(lx(U[i - 1].users)), A.Y(U[i - 1].tps), A.X(lx(u.users)), A.Y(u.tps), hexA(C.green, 0.6), 2.5) : null).filter(Boolean);
    const bw = 30;
    const bars = U.map(u => {
      const v = Math.max(u.kv_peak * 100, 0.6);
      return cell(sc, B.X(lx(u.users)) - bw / 2, B.Y(v), bw, B.Y(0) - B.Y(v), u.preemptions ? hexA(C.red, 0.85) : hexA(C.teal, 0.8), { rx: 3 });
    });
    A.show(at("k3", 0.2), 0.7);
    B.show(at("k3", 0.4), 0.7);
    fadeIn([lab, ft], at("k3", 0.5), 0.4, { dy: 0 });
    U.forEach((u, i) => {
      if (u.users > N.user_knee) return;
      fadeIn([da[i], bars[i], ...(i ? [la[i - 1]] : [])], at("k3", 1.0) + i * 0.25, 0.25, { dy: 0 });
    });
    const ukd = dot(sc, A.X(lx(N.user_knee)), A.Y(U.find(u => u.users === N.user_knee).tps), 16, C.yellow, true);
    const ukl = L(sc, `knee: ${N.user_knee} users`, A.X(lx(N.user_knee)) - 44, A.Y(U.find(u => u.users === N.user_knee).tps) + 40, 22, C.yellow, { anchor: "right", weight: 700 });
    fadeIn([ukd, ukl], frac("k3", 0.65), 0.4, { dy: 0 });
    // k4: past the knee: the cache is full, preemption
    const pre = U.filter(u => u.users > N.user_knee);
    pre.forEach((u, j) => {
      const i = U.indexOf(u);
      fadeIn([da[i], bars[i], la[i - 1]], at("k4", 0.4) + j * 0.5, 0.3, { dy: 0 });
    });
    const full = L(sc, "full", B.X(lx(N.preempt)), B.Y(100) - 22, 22, C.red, { weight: 700 });
    const pl = pre.map((u, j) => L(sc, `${k(u.users)} users: ${k(u.preemptions)} preempted`, B.x + 24, B.Y(92 - j * 10), 20, C.red, { anchor: "left", weight: 600 }));
    const pw = L(sc, "preemption: free the cache of a request, run it again later", 800, 790, 24, C.red, { weight: 600 });
    fadeIn(full, frac("k4", 0.3), 0.3, { dy: 0 });
    fadeIn(pl, frac("k4", 0.45), 0.4, { dy: 0, stagger: 0.3 });
    fadeIn(pw, frac("k4", 0.6), 0.4, { dy: 0 });
    // k5: watch two numbers; report the knee
    fadeOut(pw, at("k5", 0), 0.3);
    const w1 = chip(sc, "watch: requests that wait", C.orange, { y: 765, size: 26 });
    const w2 = chip(sc, "watch: KV cache use", C.teal, { y: 765, size: 26 });
    rowLayout([w1, w2], 800, 40);
    fadeIn([w1, w2], at("k5", 0.3), 0.4, { stagger: 0.3 });
    const okM = mark(sc, true, A.X(lx(N.user_knee)), A.Y(U.find(u => u.users === N.user_knee).tps) + 46, 40);
    const last = U[U.length - 1];
    const noM = mark(sc, false, A.X(lx(last.users)), A.Y(last.tps) + 46, 40);
    const rk = L(sc, "report the knee, not the collapse", 800, 822, 26, C.fg, { weight: 600 });
    fadeIn([okM, rk], frac("k5", 0.5), 0.4, { dy: 0 });
    fadeIn(noM, frac("k5", 0.62), 0.4, { dy: 0 });
    fadeOut(lab, frac("k5", 0.48), 0.3);
  }

  /* ---------------------------------------------------------------- 5 honest benchmark */
  function honest(sc, N) {
    title(sc, "An honest benchmark", "h1");
    const su = N.sample_u, sh = N.sample_h, mx = Math.max(...sh, ...su);
    const BW = 26, G = 9, X0 = 120, HM = 150;
    function row(vals, y, col) {
      return vals.map((v, i) => {
        const h = Math.max(3, v / mx * HM);
        return cell(sc, X0 + i * (BW + G), y - h, BW, h, hexA(col, 0.8), { rx: 3 });
      });
    }
    const uL = L(sc, `uniform: every request ${N.rate_len[0]} + ${N.rate_len[1]} tokens`, X0, 210, 24, C.blue, { anchor: "left", weight: 600 });
    const uB = row(su, 400, C.blue);
    const hL = L(sc, "heavy tail: the same mean lengths", X0, 460, 24, C.orange, { anchor: "left", weight: 600 });
    const hB = row(sh, 650, C.orange);
    const cap = L(sc, `output tokens of the first ${su.length} requests (bar height)`, X0, 690, 18, C.dim, { anchor: "left" });
    fadeIn(uL, at("h1", 0.4), 0.4, { dy: 0 });
    uB.forEach((b, i) => fadeIn(b, at("h1", 0.6) + i * 0.03, 0.2, { dy: 0 }));
    fadeIn(hL, frac("h1", 0.5), 0.4, { dy: 0 });
    hB.forEach((b, i) => fadeIn(b, frac("h1", 0.55) + i * 0.04, 0.2, { dy: 0 }));
    fadeIn(cap, frac("h1", 0.7), 0.4, { dy: 0 });
    // h2: p99 TTFT, both runs
    const Ln = N.lengths;
    const ax = { x: 1100, y: 330, h: 300 };
    const top = Math.max(Ln.uniform.ttft_p99, Ln.heavy.ttft_p99) * 1000;
    const bar = (v, x, col) => { const h = v / top * ax.h; return cell(sc, x, ax.y + ax.h - h, 120, h, hexA(col, 0.85), { rx: 4 }); };
    const b1 = bar(Ln.uniform.ttft_p99 * 1000, 1100, C.blue), b2 = bar(Ln.heavy.ttft_p99 * 1000, 1290, C.orange);
    const v1 = L(sc, ms(Ln.uniform.ttft_p99 * 1000), 1160, ax.y + ax.h - Ln.uniform.ttft_p99 * 1000 / top * ax.h - 24, 24, C.blue, { weight: 700 });
    const v2 = L(sc, ms(Ln.heavy.ttft_p99 * 1000), 1350, ax.y - 24, 24, C.orange, { weight: 700 });
    const n1 = L(sc, "uniform", 1160, ax.y + ax.h + 28, 20, C.blue), n2 = L(sc, "heavy tail", 1350, ax.y + ax.h + 28, 20, C.orange);
    const bt = L(sc, `p99 TTFT · ${N.F.rate} requests/s`, 1255, 230, 24, C.fg, { weight: 600 });
    const base = line(sc, 1080, ax.y + ax.h, 1430, ax.y + ax.h, C.grid, 2.5);
    const ft = L(sc, SIM, 800, 866, 19, C.dim);
    fadeIn([bt, base, n1, n2, ft], at("h2", 0.2), 0.4, { dy: 0 });
    gsap.set([b1, b2], { scaleY: 0, transformOrigin: "50% 100%" });
    tl.to(b1, { autoAlpha: 1, scaleY: 1, duration: 0.5 }, frac("h2", 0.35));
    tl.to(b2, { autoAlpha: 1, scaleY: 1, duration: 0.6 }, frac("h2", 0.2));
    fadeIn(v2, frac("h2", 0.25), 0.3, { dy: 0 });
    fadeIn(v1, frac("h2", 0.4), 0.3, { dy: 0 });
    fadeOut([uL, ...uB, hL, ...hB, cap, b1, b2, v1, v2, n1, n2, bt, base], at("h3", 0), 0.4);

    // h3: three definitions of ITL, one run
    const D = N.defs;
    const defs = [["mean gap between two tokens", D.gap_mean, C.yellow],
      ["(end-to-end − TTFT) ÷ (tokens − 1)", D.tpot_mean, C.orange],
      ["end-to-end ÷ tokens  (TTFT inside)", D.e2e_per_token, C.red]];
    const dmax = Math.max(...defs.map(d => d[1]));
    const hd = L(sc, "\"ITL\" from one run, three definitions", 800, 180, 26, C.fg, { weight: 600 });
    const drows = defs.map(([name, v, col], i) => {
      const y = 250 + i * 64;
      const n = L(sc, name, 650, y, 22, col, { anchor: "right", font: "mono" });
      const b = cell(sc, 680, y - 18, v / dmax * 600, 36, hexA(col, 0.8), { rx: 4 });
      const t = L(sc, v.toFixed(2) + " ms", 690 + v / dmax * 600, y, 22, C.fg, { anchor: "left", weight: 700 });
      return [n, b, t];
    });
    fadeIn(hd, at("h3", 0.2), 0.4, { dy: 0 });
    drows.forEach((r, i) => fadeIn(r, frac("h3", 0.35) + i * 0.5, 0.4, { dx: -16, dy: 0 }));
    // h4: two toy tokenizers
    const tx = H(sc, N.text, { x: 800, y: 560, size: 24, color: C.fg, font: "mono", wrap: 1100 });
    const ta = chip(sc, `tokenizer A: ${N.tok.a} tokens`, C.teal, { y: 680, size: 28 });
    const tb = chip(sc, `tokenizer B: ${N.tok.b} tokens`, C.purple, { y: 680, size: 28 });
    rowLayout([ta, tb], 800, 50);
    const tn = L(sc, `toy tokenizers · the same reply in the same time: B reports ${(N.tok.b / N.tok.a).toFixed(2)}× the tokens per second`, 800, 760, 20, C.dim);
    fadeIn(tx, at("h4", 0.3), 0.5);
    fadeIn([ta, tb], frac("h4", 0.35), 0.4, { stagger: 0.4 });
    fadeIn(tn, frac("h4", 0.6), 0.4, { dy: 0 });
    fadeOut([hd, ...drows.flat(), tx, ta, tb, tn, ft], at("h5", 0), 0.4);

    // h5: the checklist
    const items = ["sweep the request rate", "state exact input and output lengths", "report p50, p95 and p99",
      "keep TTFT and ITL apart", "report the knee, not the collapse", "use real length mixes",
      "count tokens with one tokenizer", "pin versions, publish the commands"];
    const ch = L(sc, "before you publish a benchmark", 800, 180, 28, C.fg, { weight: 600 });
    const rows = items.map((s, i) => {
      const x = i < 4 ? 220 : 860, y = 280 + (i % 4) * 90;
      return [mark(sc, true, x, y, 34), L(sc, s, x + 36, y, 26, C.fg, { anchor: "left" })];
    });
    fadeIn(ch, at("h5", 0.1), 0.4, { dy: 0 });
    rows.forEach((r, i) => fadeIn(r, at("h5", 0.4) + i * (dur("h5") * 0.7) / items.length, 0.3, { dx: -10, dy: 0 }));
    // h6: next
    fadeOut([ch, ...rows.flat()], at("h6", 0), 0.4);
    const nx = L(sc, "next", 800, 340, 26, C.dim);
    const nc = chip(sc, "Episode 15 · Inside the scheduler", C.teal, { y: 420, size: 44 });
    const ns = L(sc, "what the engine does at each step", 800, 510, 28, C.dim);
    fadeIn(nx, frac("h6", 0.35), 0.4);
    fadeIn(nc, frac("h6", 0.45), 0.5);
    fadeIn(ns, frac("h6", 0.6), 0.4);
  }

  return { metrics, tails, sweep, knee, honest };
})();
