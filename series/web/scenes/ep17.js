/* Episode 17 - Scale and economics. Contract: OUTLINE.md. N = episodes/ep17.py nums(). */
SCENES_BY_EP.ep17 = (() => {
  const PF = C.blue, DC = C.yellow, OK = C.green, BAD = C.red, SV = C.teal;
  const k = v => Math.round(v).toLocaleString("en-US");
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
    const l = S(sc.svg, "line", { x1, y1, x2, y2 }, { stroke: color, strokeWidth: w, strokeDasharray: dash, strokeLinecap: "round" });
    hide(l);
    return l;
  }
  function poly(sc, pts, color, o = {}) {
    const p = S(sc.svg, "path", { d: pathD(pts), "clip-path": o.clip || "" },
      { fill: "none", stroke: color, strokeWidth: o.w || 4, strokeLinejoin: "round", strokeLinecap: "round", strokeDasharray: o.dash || "" });
    hide(p);
    return p;
  }
  /* a GPU card: a rounded box with a label */
  function gpu(sc, cx, cy, color, label, o = {}) {
    const w = o.w || 150, h = o.h || 96;
    const r = rect(sc, cx - w / 2, cy - h / 2, w, h, color, { fill: hexA(color, 0.14), sw: 3 });
    const t = L(sc, label, cx, cy - (o.sub ? 14 : 0), o.size || 24, color, { weight: 700 });
    const els = [r, t];
    if (o.sub) els.push(L(sc, o.sub, cx, cy + 20, 18, C.dim));
    return els;
  }
  const money = v => (v >= 0.995 ? "$" + v.toFixed(2) : v >= 0.095 ? (v * 100).toFixed(0) + "¢" : (v * 100).toFixed(1) + "¢");
  const sim = (sc, text, y = 860) => L(sc, text, 800, y, 19, C.dim);

  /* ---------------------------------------------------------------- 1 split prefill and decode */
  function disagg(sc, N) {
    const D = N.disagg;
    const ttl = title(sc, "Scale and economics", "d1");

    // d1: four GPUs and a meter that counts dollars
    const gx = [440, 640, 840, 1040];
    const g1 = gx.map((x, i) => gpu(sc, x, 400, SV, `GPU ${i + 1}`));
    const meterL = L(sc, "you pay for every hour of every GPU", 740, 540, 26, C.dim);
    const meter = L(sc, "$0.00", 1290, 390, 44, C.yellow, { font: "mono", weight: 600 });
    const meterS = L(sc, `per hour, at an assumed $${N.price.toFixed(2)} per GPU-hour`, 740, 580, 20, C.dim);
    g1.forEach((g, i) => fadeIn(g, at("d1", 0.4 + i * 0.3), 0.4));
    fadeIn([meter, meterL, meterS], frac("d1", 0.55), 0.4);
    counter(meter, frac("d1", 0.55), 0, 4 * N.price, dur("d1") * 0.45, v => "$" + v.toFixed(2));
    fadeOut([...g1.flat(), meter, meterL, meterS], at("d2", 0), 0.4);

    // d2: the two phases on the roofline
    const pc = chip(sc, "prefill: compute-bound", PF, { x: 540, y: 220, size: 32 });
    const dcp = chip(sc, "decode: memory-bound", DC, { x: 1060, y: 220, size: 32 });
    const e13 = L(sc, "episode 13: the roofline", 800, 290, 22, C.dim);
    fadeIn([pc, dcp], at("d2", 0.4), 0.5, { stagger: 0.4 });
    fadeIn(e13, frac("d2", 0.3), 0.4);
    // one GPU lane: steps over time
    const lx = 160, ly = 420, lh = 90;
    const laneL = L(sc, "one GPU, its steps over time", lx, ly - 34, 22, C.dim, { anchor: "left" });
    const steps = [];
    let x = lx;
    const plan = [["d", 52], ["d", 52], ["d", 52], ["p", 330], ["d", 52], ["d", 52], ["d", 52], ["d", 52]];
    plan.forEach(([t, w]) => {
      if (t === "p") {
        steps.push(cell(sc, x, ly, w - 40, lh, hexA(PF, 0.75)));
        steps.push(cell(sc, x + w - 40, ly, 36, lh, hexA(DC, 0.75)));
      } else steps.push(cell(sc, x, ly, w - 4, lh, hexA(DC, 0.75)));
      x += w + 4;
    });
    const lane = [laneL, ...steps];
    fadeIn(laneL, frac("d2", 0.55), 0.4);
    steps.forEach((s, i) => show(s, frac("d2", 0.58) + i * 0.18, 0.2));
    const keyP = chip(sc, "prefill", PF, { x: 1330, y: 400, size: 22 });
    const keyD = chip(sc, "decode", DC, { x: 1330, y: 460, size: 22 });
    fadeIn([keyP, keyD], frac("d2", 0.75), 0.4);

    // d3: the long step delays every decode
    const px0 = lx + 3 * 56, px1 = px0 + 330;
    const br = S(sc.svg, "path", { d: `M${px0},${ly + lh + 18} L${px0},${ly + lh + 30} L${px1},${ly + lh + 30} L${px1},${ly + lh + 18}` },
      { fill: "none", stroke: BAD, strokeWidth: 3 });
    hide(br);
    const wait = L(sc, "a long prompt: one slow step", (px0 + px1) / 2, ly + lh + 64, 24, BAD, { weight: 600 });
    const wait2 = L(sc, "every request that decodes in it waits: time per token jumps", 800, ly + lh + 150, 26, C.fg);
    draw(br, at("d3", 0.3), 0.6);
    fadeIn(wait, at("d3", 0.6), 0.4);
    fadeIn(wait2, frac("d3", 0.5), 0.5);
    pulse(steps[3], frac("d3", 0.3), 1.05, 0.6);
    fadeOut([pc, dcp, e13, ...lane, keyP, keyD, br, wait, wait2], at("d4", 0), 0.4);

    // d4: two pools and the KV transfer
    const pp = [430, 610].map((x, i) => gpu(sc, x, 420, PF, `prefill ${i + 1}`, { w: 160 }));
    const dp = [990, 1170].map((x, i) => gpu(sc, x, 420, DC, `decode ${i + 1}`, { w: 160 }));
    const ppL = L(sc, "prefill pool: compute-heavy", 520, 310, 26, PF, { weight: 600 });
    const dpL = L(sc, "decode pool: memory-heavy", 1080, 310, 26, DC, { weight: 600 });
    const kvA = arrow(sc, 700, 420, 900, 420, C.fg, 4, 18);
    const kvL = L(sc, "KV cache", 800, 380, 24, C.fg, { weight: 600 });
    const kvS = L(sc, `${k(D.kv_mb)} MB for a ${k(D.prompt)}-token prompt · ${D.move_ms} ms at ${D.link_gb} GB/s (an assumed link)`, 800, 560, 22, C.dim);
    fadeIn([ppL, ...pp.flat()], at("d4", 0.4), 0.5);
    fadeIn([dpL, ...dp.flat()], frac("d4", 0.3), 0.5);
    drawArrow(kvA, frac("d4", 0.55), 0.7);
    fadeIn(kvL, frac("d4", 0.6), 0.4);
    fadeIn(kvS, frac("d4", 0.75), 0.4);
    const d4all = [ppL, dpL, ...pp.flat(), ...dp.flat(), ...ae(kvA), kvL, kvS];
    fadeOut(d4all, at("d5", 0), 0.4);

    // d5: goodput = requests that pass both gates
    const g1c = chip(sc, `time to first token ≤ ${N.ttft_ms} ms`, PF, { x: 560, y: 300, size: 30 });
    const g2c = chip(sc, `time per output token ≤ ${N.loose_ms} or ${N.tight_ms} ms`, DC, { x: 1080, y: 300, size: 30 });
    const gdef = L(sc, `goodput = the highest request rate at which ${Math.round(D.attain * 100)} % of requests pass both SLOs`, 800, 430, 30, C.fg, { weight: 600 });
    const gsub = L(sc, "throughput counts every request · goodput counts only the good ones (DistServe, OSDI 2024)", 800, 500, 22, C.dim);
    fadeIn(g1c, at("d5", 0.4), 0.4);
    fadeIn(g2c, frac("d5", 0.45), 0.4);
    fadeIn(gdef, frac("d5", 0.15), 0.5);
    fadeIn(gsub, frac("d5", 0.7), 0.4);
    fadeOut([g1c, g2c, gdef, gsub], at("d6", 0), 0.4);

    // d6, d7: goodput bars
    const st = D.setups;
    const ax = axes(sc, { x: 260, y: 200, w: 1100, h: 460, xr: [0, st.length], yr: [0, 70], yticks: [0, 20, 40, 60], grid: true,
      ylabel: `goodput, requests per second (${D.gpus} GPUs)` });
    ax.show(at("d6", 0.3), 0.7);
    const bw = 90;
    const bars = st.map((s, i) => {
      const cx = ax.X(i + 0.5);
      const col = s.name === "colocated" ? SV : C.purple;
      const lb = L(sc, s.name, cx, 700, 22, s.name === "colocated" ? SV : C.fg, { weight: 600 });
      const mk = (v, dx, alpha, tag) => {
        const h = ax.Y(0) - ax.Y(v);
        const b = cell(sc, cx + dx - bw / 2, ax.Y(v), bw, h, hexA(col, alpha), { stroke: col, sw: 2 });
        const n = L(sc, String(v), cx + dx, ax.Y(v) - 22, 24, C.fg, { weight: 700, font: "mono" });
        const t = L(sc, tag, cx + dx, ax.Y(0) - 18, 16, C.bg || C.stage, { weight: 600 });
        return [b, n, t];
      };
      return { lb, loose: mk(s.loose, -bw / 2 - 4, 0.75, `${N.loose_ms} ms`), tight: mk(s.tight, bw / 2 + 4, 0.35, `${N.tight_ms} ms`) };
    });
    bars.forEach((b, i) => {
      fadeIn(b.lb, frac("d6", 0.25), 0.4);
      fadeIn(b.loose, frac("d6", 0.35) + i * 0.2, 0.4, { dy: 10 });
      fadeIn(b.tight, frac("d7", 0.1) + i * 0.2, 0.4, { dy: 10 });
    });
    const kL = L(sc, `■ loose: ${N.loose_ms} ms per token`, 1180, 210, 20, C.dim, { anchor: "left" });
    const kT = L(sc, `□ tight: ${N.tight_ms} ms per token`, 1180, 240, 20, C.dim, { anchor: "left" });
    fadeIn(kL, frac("d6", 0.3), 0.4);
    fadeIn(kT, frac("d7", 0.1), 0.4);
    const co = bars[0], sp = bars[2];
    pulse(co.loose[1], frac("d6", 0.75), 1.3, 0.6);
    pulse(sp.tight[1], frac("d7", 0.5), 1.3, 0.6);
    const win = L(sc, "your SLOs decide · the split ratio matters too", 800, 790, 28, C.yellow, { weight: 600 });
    fadeIn(win, frac("d7", 0.75), 0.5);
    const note = sim(sc, `a simulation (serve_model.py), not a measurement · ${k(D.prompt)} prompt + ${D.output} output tokens, Poisson arrivals · DistServe reports larger gains`);
    fadeIn(note, frac("d6", 0.4), 0.4);
  }

  /* ---------------------------------------------------------------- 2 autoscale on the queue */
  function autoscale(sc, N) {
    const A = N.auto;
    title(sc, "Autoscale on the queue", "a1");
    const R = A.ramp, P = ["cpu", "gpu_util", "queue"];
    const PC = { cpu: BAD, gpu_util: C.orange, queue: SV };
    const PN = { cpu: "CPU use", gpu_util: "GPU busy time", queue: "requests that wait" };

    // a1: the traffic ramp
    const ax = axes(sc, { x: 180, y: 190, w: 820, h: 420, xr: [0, 30], yr: [0, 800], xticks: [0, 5, 10, 15, 20, 25, 30],
      yticks: [0, 200, 400, 600, 800], grid: true, xlabel: "minute", ylabel: "requests per second" });
    ax.show(at("a1", 0.3), 0.7);
    const rp = poly(sc, R.queue.map(p => [ax.X(p.m), ax.Y(p.rate)]), C.fg, { w: 4 });
    draw(rp, frac("a1", 0.4), 1.5);
    const rpL = L(sc, "traffic", ax.X(18.5), ax.Y(560) + 28, 22, C.fg, { weight: 600 });
    fadeIn(rpL, frac("a1", 0.7), 0.4);

    // right panel: signals
    const RX = 1080;
    // a2: CPU signal
    const cpuL = L(sc, `CPU use: near ${N.cpu_pct.toFixed(0)} % at every load`, RX, 230, 24, BAD, { anchor: "left", weight: 600 });
    const cpuS = L(sc, "our assumption: the engine keeps 1 of 16 cores busy", RX, 266, 18, C.dim, { anchor: "left" });
    const cpuT = L(sc, `target ${A.targets.cpu * 100} % → never reached → 1 replica`, RX, 300, 20, C.fg, { anchor: "left" });
    fadeIn([cpuL, cpuS], at("a2", 0.4), 0.4);
    fadeIn(cpuT, frac("a2", 0.65), 0.4);

    // a3: busy-time curve of one replica
    const bx = axes(sc, { x: RX + 40, y: 400, w: 380, h: 170, xr: [0, 130], yr: [0, 1], xticks: [0, 40, 80, 120], yticks: [0, 0.5, 1],
      yfmt: v => (v * 100) + "%", tickSize: 15, labelSize: 18, xlabel: "requests per second, one replica", ylabel: "GPU busy time" });
    bx.show(at("a3", 0.3), 0.6);
    const bp = poly(sc, [[bx.X(0), bx.Y(0)], ...A.cal.map(c => [bx.X(c.rate), bx.Y(c.busy)])], C.orange, { w: 3.5 });
    draw(bp, frac("a3", 0.3), 1.0);
    const capL = line(sc, bx.X(A.cap), bx.Y(0), bx.X(A.cap), bx.Y(1.05), C.dim, 2, "6 6");
    const capT = L(sc, `capacity ${k(A.cap)}/s`, bx.X(A.cap), bx.Y(1.05) - 16, 16, C.dim);
    show(capL, frac("a3", 0.55), 0.3);
    fadeIn(capT, frac("a3", 0.55), 0.3);
    const bL = L(sc, `${N.busy_pct.toFixed(0)} % busy at ${N.busy_rate}/s`, bx.X(N.busy_rate) + 14, bx.Y(N.busy_pct / 100) + 28, 17, C.orange, { anchor: "left", weight: 600 });
    fadeIn(bL, frac("a3", 0.7), 0.4);
    fadeOut([cpuL, cpuS, cpuT, ...bx.all, bp, capL, capT, bL], at("a4", 0), 0.4);

    // a4: the queue signal and the HPA rule
    const q1 = chip(sc, "vllm:num_requests_waiting", SV, { x: RX + 230, y: 250, size: 22, font: "mono" });
    const q2 = chip(sc, "KEDA", SV, { x: RX + 230, y: 350, size: 26 });
    const q3 = L(sc, "desired replicas =", RX + 230, 440, 22, C.fg);
    const q4 = L(sc, "ceil(replicas × signal ÷ target)", RX + 230, 474, 22, C.fg, { font: "mono" });
    const q5 = L(sc, `target: ${A.targets.queue} waiting per replica · new replica ready after ${A.delay} s (assumed)`, RX + 230, 530, 17, C.dim, { wrap: 440 });
    const qa = arrow(sc, RX + 230, 272, RX + 230, 326, C.dim, 3, 12);
    fadeIn(q1, at("a4", 0.3), 0.4);
    drawArrow(qa, frac("a4", 0.4), 0.4);
    fadeIn(q2, frac("a4", 0.5), 0.4);
    fadeIn([q3, q4, q5], frac("a4", 0.7), 0.4);
    fadeOut([q1, q2, q3, q4, q5, ...ae(qa)], at("a5", 0), 0.4);

    // a5, a6: replicas under each rule (right axis on the same plot: 1 replica = 60 requests/s of the left axis)
    const sc2 = 60;
    const rAxis = S(sc.svg, "line", { x1: ax.x + ax.w, y1: ax.y + ax.h, x2: ax.x + ax.w, y2: ax.y }, { stroke: C.grid, strokeWidth: 2.5 });
    hide(rAxis);
    const rTicks = [0, 5, 10].map(v => L(sc, String(v), ax.x + ax.w + 26, ax.Y(v * sc2), 18, C.dim));
    const rLab = L(sc, "replicas", ax.x + ax.w + 10, ax.y - 38, 22, C.dim, { anchor: "left" });
    show(rAxis, at("a5", 0.2), 0.3);
    fadeIn([...rTicks, rLab], at("a5", 0.2), 0.3);
    tl.to(rp, { opacity: 0.35, duration: 0.4 }, at("a5", 0.1));
    const step = (arr, dy) => {
      const pts = [];
      arr.forEach((p, i) => { if (i) pts.push([ax.X(p.m), ax.Y(arr[i - 1].ready * sc2) + dy]); pts.push([ax.X(p.m), ax.Y(p.ready * sc2) + dy]); });
      return pts;
    };
    const lines = {};
    P.forEach(p => { lines[p] = poly(sc, step(R[p], p === "gpu_util" ? -7 : 0), PC[p], { w: 4, dash: p === "gpu_util" ? "10 7" : "" }); });
    draw(lines.cpu, at("a5", 0.6), 1.2);
    draw(lines.gpu_util, at("a6", 0.3), 1.2);
    draw(lines.queue, frac("a6", 0.45), 1.6);

    // score table
    const S_ = A.score;
    const ty = [250, 330, 410, 490];
    const hdr = [L(sc, "signal", RX, ty[0], 20, C.dim, { anchor: "left" }), L(sc, "GPU-hours", RX + 250, ty[0], 20, C.dim),
      L(sc, "minutes over SLO", RX + 400, ty[0], 20, C.dim)];
    const rowsT = P.map((p, i) => [
      L(sc, PN[p], RX, ty[i + 1], 22, PC[p], { anchor: "left", weight: 600 }),
      L(sc, S_[p].gpu_hours.toFixed(1), RX + 250, ty[i + 1], 26, C.fg, { font: "mono", weight: 600 }),
      L(sc, S_[p].miss_min.toFixed(0), RX + 400, ty[i + 1], 26, S_[p].miss_min > 5 ? BAD : C.fg, { font: "mono", weight: 600 }),
    ]);
    fadeIn(hdr, at("a5", 0.3), 0.4);
    fadeIn(rowsT[0], frac("a5", 0.6), 0.4);
    fadeIn(rowsT[1], frac("a6", 0.2), 0.4);
    fadeIn(rowsT[2], frac("a6", 0.6), 0.4);
    const slo = L(sc, `SLO: time to first token ≤ ${A.slo * 1000} ms · ${A.min_r} to ${A.max_r} replicas`, RX, 560, 18, C.dim, { anchor: "left" });
    fadeIn(slo, at("a5", 0.4), 0.4);
    const note = sim(sc, "a simulation: one replica from serve_model.py, then a fluid queue model of the ramp · HPA rule, one decision every 30 s", 800);
    fadeIn(note, at("a1", 1.0), 0.4);
  }

  /* ---------------------------------------------------------------- 3 the cost of a token */
  function cost(sc, N) {
    const K = N.cost;
    title(sc, "The cost of a token", "c1");
    // c1, c2: the formula
    const f1 = L(sc, "$ per million tokens  =", 520, 230, 36, C.fg, { weight: 600 });
    const num = L(sc, "price of one GPU-hour", 1040, 195, 32, C.yellow, { weight: 600 });
    const bar = line(sc, 800, 232, 1280, 232, C.fg, 3);
    const den = L(sc, "tokens per second × 3,600 × utilization", 1040, 272, 30, SV, { weight: 600 });
    const mil = L(sc, "× 1,000,000", 1400, 232, 28, C.dim);
    fadeIn(f1, at("c1", 0.5), 0.4);
    fadeIn(num, frac("c1", 0.45), 0.4);
    show(bar, frac("c1", 0.6), 0.3);
    fadeIn(den, at("c2", 0.3), 0.5);
    fadeIn(mil, frac("c2", 0.4), 0.4);
    const pr = chip(sc, `assumed: $${K.price.toFixed(2)} per GPU-hour · prices change`, C.yellow, { x: 800, y: 350, size: 24 });
    fadeIn(pr, frac("c2", 0.7), 0.4);

    // c3: throughput bars, one user vs the knee
    const by = [470, 540], bx0 = 420, bwMax = 900;
    const tps = [K.single, K.knee_tps];
    const labs = ["one user alone", `at the knee (${K.knee_rate} requests/s)`];
    const bars = tps.map((v, i) => {
      const b = cell(sc, bx0, by[i] - 22, Math.max(4, bwMax * v / K.knee_tps), 44, hexA(SV, 0.6), { stroke: SV, sw: 2 });
      const l = L(sc, labs[i], bx0 - 16, by[i], 22, C.fg, { anchor: "right" });
      const n = L(sc, `${k(v)} tokens/s`, bx0 + Math.max(4, bwMax * v / K.knee_tps) + 16, by[i], 24, C.fg, { anchor: "left", font: "mono", weight: 600 });
      return [b, l, n];
    });
    bars.forEach((b, i) => {
      fadeIn([b[1], b[2]], frac("c3", 0.15 + i * 0.45), 0.4);
      gsap.set(b[0], { scaleX: 0, transformOrigin: "0% 50%" });
      tl.to(b[0], { autoAlpha: 1, scaleX: 1, duration: 0.8, ease: "power2.out" }, frac("c3", 0.15 + i * 0.45));
    });
    const sim1 = sim(sc, `simulated with serve_model.py: Llama 3 8B, one H100, ${K.prompt} prompt + ${K.output} output tokens`);
    fadeIn(sim1, frac("c3", 0.2), 0.4);
    fadeOut([...bars.flat()], at("c4", 0), 0.4);

    // c4, c5: cost table
    const cx = [560, 860, 1160], ry0 = 450, rh = 56;
    const hdr = [L(sc, "utilization", cx[0], ry0, 22, C.dim), L(sc, "one user", cx[1], ry0, 22, C.dim), L(sc, "at the knee", cx[2], ry0, 22, C.dim)];
    const rows = K.table.map((t, i) => [
      L(sc, `${Math.round(t.util * 100)} %`, cx[0], ry0 + (i + 1) * rh, 26, C.fg, { font: "mono" }),
      L(sc, money(t.single), cx[1], ry0 + (i + 1) * rh, 28, C.fg, { font: "mono", weight: 600 }),
      L(sc, money(t.knee), cx[2], ry0 + (i + 1) * rh, 28, SV, { font: "mono", weight: 600 }),
    ]);
    fadeIn(hdr, at("c4", 0.2), 0.4);
    fadeIn(rows[0], at("c4", 0.5), 0.4);
    pulse(rows[0][1], frac("c4", 0.5), 1.2, 0.5);
    pulse(rows[0][2], frac("c4", 0.8), 1.2, 0.5);
    rows.slice(1).forEach((r, i) => fadeIn(r, at("c5", 0.2) + i * 0.5, 0.4));
    const last = rows[rows.length - 1];
    const hl = rect(sc, cx[2] - 90, ry0 + rows.length * rh - 24, 180, 48, C.yellow, { fill: "none", sw: 3 });
    show(hl, frac("c5", 0.35), 0.3);
    const msg = L(sc, "idle hours cost the same as busy hours", 800, 760, 26, C.yellow, { weight: 600 });
    fadeIn(msg, frac("c5", 0.6), 0.4);
    fadeOut([...hdr, ...rows.flat(), hl, msg, f1, num, bar, den, mil, pr, sim1], at("c6", 0), 0.4);

    // c6: Character.AI levers
    const ch = ["int8 weights, activations, KV cache", "fewer KV heads (multi-query attention)", "KV caches shared across layers"]
      .map((t, i) => chip(sc, t, [C.blue, C.green, C.purple][i], { x: 800, y: 260 + i * 100, size: 30 }));
    ch.forEach((c, i) => fadeIn(c, frac("c6", 0.35 + i * 0.15), 0.4));
    const big = L(sc, "33 × lower serving cost", 800, 610, 52, C.yellow, { font: "serif", weight: 600 });
    const bsub = L(sc, "the company's own claim (Character.AI blog) · int8: episodes 10 and 16 · fewer KV heads: episode 10", 800, 680, 22, C.dim);
    fadeIn([big, bsub], frac("c6", 0.12), 0.5);
  }

  /* ---------------------------------------------------------------- 4 route and budget */
  function router(sc, N) {
    const RT = N.router;
    title(sc, "Route and budget", "r1");
    const b = Object.fromEntries(RT.backends.map(x => [x.name, x]));
    // r1: router box and three facts
    const rB = box(sc, 430, 320, 220, 110, SV, "router");
    const facts = ["cost", "speed", "quality"].map((t, i) => chip(sc, t, [C.yellow, C.blue, C.green][i], { x: 330 + i * 100, y: 430, size: 20 }));
    rowLayout(facts, 430, 12);
    fadeIn(rB.els, at("r1", 0.4), 0.4);
    fadeIn(facts, frac("r1", 0.5), 0.4, { stagger: 0.15 });
    // r2: two backends
    const sm = box(sc, 1170, 250, 520, 110, C.green, `small · ${b.small.model}`, { sub: `${b.small.gpus} GPU · $${b.small.usd_m.toFixed(2)} per million tokens · ${b.small.ms} ms per token`, size: 26, subSize: 18 });
    const lg = box(sc, 1170, 420, 520, 110, C.purple, `large · ${b.large.model}`, { sub: `${b.large.gpus} GPUs · $${b.large.usd_m.toFixed(2)} per million tokens · ${b.large.ms} ms per token`, size: 26, subSize: 18 });
    const a1 = arrow(sc, 545, 305, 915, 255, C.dim, 3, 14), a2 = arrow(sc, 545, 335, 915, 415, C.dim, 3, 14);
    fadeIn(sm.els, at("r2", 0.3), 0.4);
    fadeIn(lg.els, frac("r2", 0.45), 0.4);
    drawArrow(a1, at("r2", 0.5), 0.5);
    drawArrow(a2, frac("r2", 0.5), 0.5);
    const xm = L(sc, `${N.large_x.toFixed(0)} × the cost`, 1170, 495, 22, C.purple, { weight: 600 });
    fadeIn(xm, frac("r2", 0.8), 0.4);
    const rm = sim(sc, "speed and cost from the roofline model at a batch of 64, 50 % utilization · 70B ignores the cost of GPU-to-GPU traffic");
    fadeIn(rm, frac("r2", 0.3), 0.4);
    // r3: the rule
    const rule = L(sc, "the cheapest backend that is good enough and fast enough", 800, 600, 30, C.fg, { weight: 600 });
    fadeIn(rule, at("r3", 0.3), 0.5);
    // r4: budget layer
    const mw = rect(sc, 120, 210, 160, 220, C.orange, { fill: hexA(C.orange, 0.12), sw: 3 });
    const mwL = L(sc, "token budget", 200, 300, 22, C.orange, { weight: 700, wrap: 140 });
    const mwS = L(sc, `cap ${k(RT.cap)} · daily: free ${k(RT.budgets.free)}`, 200, 380, 15, C.dim, { wrap: 140 });
    tl.to(rB.els, { x: 60, duration: 0.5 }, at("r4", 0));
    tl.to(facts, { x: 60, duration: 0.5 }, at("r4", 0));
    show(mw, at("r4", 0.4), 0.4);
    fadeIn([mwL, mwS], at("r4", 0.5), 0.4);
    const rj = L(sc, "budget empty → HTTP 429", 200, 470, 20, BAD, { weight: 600 });
    fadeIn(rj, frac("r4", 0.7), 0.4);
    const top = [rB.els, facts, sm.els, lg.els, ae(a1), ae(a2), xm, rule, mw, mwL, mwS, rj].flat();
    fadeOut([...top, rm], at("r5", 0), 0.4);
    // r5: the log
    const lx = [100, 190, 300, 400, 560, 690];
    const ly0 = 200, lrh = 50;
    const hdr = ["tenant", "backend", "tokens", "time / budget", "cost", "request and note"].map((t, i) =>
      L(sc, t, lx[i], ly0, 18, C.dim, { anchor: "left" }));
    const logRows = RT.log.map((x, i) => {
      const y = ly0 + (i + 1) * lrh, rej = x.backend === "-";
      const col = rej ? BAD : x.backend === "small" ? C.green : C.purple;
      const txt = x.text.length > 46 ? x.text.slice(0, 45) + "…" : x.text;
      const nt = x.note.replace("cheapest that passes", "cheapest that passes").replace("; ", " · ");
      return [
        L(sc, x.tenant, lx[0], y, 20, C.fg, { anchor: "left", font: "mono" }),
        L(sc, rej ? "reject" : x.backend, lx[1], y, 20, col, { anchor: "left", font: "mono", weight: 600 }),
        L(sc, rej ? "—" : k(x.tokens), lx[2], y, 20, C.fg, { anchor: "left", font: "mono" }),
        L(sc, rej ? "—" : `${x.latency.toFixed(1)} s / ${x.budget.toFixed(0)} s`, lx[3], y, 20, !rej && x.latency > x.budget ? BAD : C.fg, { anchor: "left", font: "mono" }),
        L(sc, rej ? "—" : "$" + x.cost.toFixed(5), lx[4], y, 20, C.fg, { anchor: "left", font: "mono" }),
        L(sc, `${txt}  ·  ${nt}`, lx[5], y, 17, rej || nt.includes("cut") || nt.includes("none") ? C.yellow : C.dim, { anchor: "left" }),
      ];
    });
    fadeIn(hdr, at("r5", 0.2), 0.3);
    logRows.forEach((r, i) => fadeIn(r, at("r5", 0.4) + i * 0.3, 0.3, { dy: 6 }));
    const tot = L(sc, `the same tokens on the large backend: $${RT.all_large.toFixed(5)} · routed: $${RT.routed.toFixed(5)} (${N.route_pct.toFixed(0)} % less)`,
      800, ly0 + 9 * lrh + 20, 24, SV, { weight: 600 });
    fadeIn(tot, frac("r5", 0.55), 0.5);
    const tn = sim(sc, "a toy: made-up requests, and only the large backend can answer the hard ones");
    fadeIn(tn, frac("r5", 0.3), 0.4);
  }

  /* ---------------------------------------------------------------- 5 publish, and the end of the series */
  function publish(sc, N) {
    const ttl = title(sc, "Publish the benchmark", "u1");
    const items = [
      ["sweep the request rate", "u2", 0.1], ["give the exact token lengths", "u2", 0.4], ["use a real mix of lengths", "u2", 0.7],
      ["report p50, p95 and p99", "u3", 0.05], ["keep TTFT and time per token separate", "u3", 0.3],
      ["leave out the preemption point", "u3", 0.6], ["count tokens with one tokenizer", "u4", 0.05],
      ["pin versions, publish exact commands", "u4", 0.45],
    ];
    const cols = [190, 860];
    const rowsE = items.map(([t, key, f], i) => {
      const x = cols[i < 4 ? 0 : 1], y = 220 + (i % 4) * 90;
      const bx = rect(sc, x, y - 20, 40, 40, SV, { rx: 6, fill: "none", sw: 3 });
      const tk = H(sc, "✓", { x: x + 20, y, size: 32, color: OK, weight: 700 });
      const tx = L(sc, t, x + 64, y, 28, C.fg, { anchor: "left" });
      show(bx, frac(key, f), 0.2);
      fadeIn(tx, frac(key, f), 0.4, { dx: -10, dy: 0 });
      fadeIn(tk, frac(key, f) + 0.3, 0.3, { dy: 0 });
      return [bx, tk, tx];
    });
    const lead = L(sc, "so that other people can run the same test", 800, 610, 26, C.dim);
    fadeIn(lead, at("u1", 0.8), 0.4);
    fadeOut([ttl, lead, ...rowsE.flat()], at("u5", 0), 0.4);

    // u5, u6: the whole series
    const end1 = H(sc, "The series", { y: 78, size: 56, font: "serif", weight: 600 });
    gsap.set(end1, { autoAlpha: 0 });
    fadeIn(end1, at("u5", 0.3), 0.6);
    const ser = DATA.series;
    const per = [6, 6, 5];
    const pos = i => {
      const row = i < 6 ? 0 : i < 12 ? 1 : 2, col = i - [0, 6, 12][row];
      return { x: 800 + (col - (per[row] - 1) / 2) * 236, y: 210 + row * 150 };
    };
    const cards = ser.map((s, i) => {
      const { x, y } = pos(i), col = LEVEL_COLOR[s.level] || C.grid;
      const r2 = rect(sc, x - 108, y - 58, 216, 116, col, { fill: hexA(col, 0.08), rx: 12, sw: 2.5 });
      const n = H(sc, `Episode ${s.n}`, { x, y: y - 34, size: 17, color: C.dim, font: "mono" });
      const t = H(sc, s.title, { x, y: y + 12, size: 21, weight: 600, wrap: 196 });
      return { r2, n, t, col, x, y };
    });
    const showCard = (i, t) => { if (!cards[i]) return; show(cards[i].r2, t, 0.4); fadeIn([cards[i].n, cards[i].t], t + 0.05, 0.4, { dy: 8 }); };
    [0, 1, 2, 3, 4].forEach((i, j) => showCard(i, frac("u5", [0.35, 0.47, 0.6, 0.72, 0.84][j])));
    showCard(5, at("u6", 0.2));
    showCard(6, frac("u6", 0.22));
    [7, 8, 9, 10, 11].forEach((i, j) => showCard(i, frac("u6", 0.4 + j * 0.05)));
    [12, 13, 14, 15, 16].forEach((i, j) => showCard(i, frac("u6", 0.68 + j * 0.05)));
    if (cards[16]) tl.to(cards[16].r2, { fill: hexA(cards[16].col, 0.25), strokeWidth: 4, duration: 0.5 }, frac("u6", 0.95));
    const brk = (a, b, y, col, txt, key, f) => {
      if (!cards[a] || !cards[b]) return;
      const x1 = cards[a].x - 108, x2 = cards[b].x + 108;
      const p = S(sc.svg, "path", { d: `M${x1},${y - 10} L${x1},${y} L${x2},${y} L${x2},${y - 10}` }, { fill: "none", stroke: col, strokeWidth: 3 });
      hide(p);
      const l = L(sc, txt, (x1 + x2) / 2, y + 28, 20, col, { weight: 600 });
      draw(p, frac(key, f), 0.6);
      fadeIn(l, frac(key, f + 0.05), 0.4, { dy: 0 });
      return [p, l];
    };
    brk(12, 16, 584, LEVEL_COLOR.Serving, "serving: five episodes", "u6", 0.8);

    // u7: the call to action
    const steps = ["rent one GPU", "serve one small model", "measure", "change one knob", "measure again", "publish the numbers"];
    const cta = steps.map((s, i) => chip(sc, `${i + 1}  ${s}`, [C.yellow, C.green, C.blue, C.orange, C.blue, SV][i], { x: 800, y: i < 3 ? 690 : 770, size: 26 }));
    rowLayout(cta.slice(0, 3), 800, 30);
    rowLayout(cta.slice(3), 800, 30);
    const tt = [0.05, 0.22, 0.4, 0.52, 0.66, 0.8];
    cta.forEach((c, i) => fadeIn(c, frac("u7", tt[i]), 0.4));
  }

  return { disagg, autoscale, cost, router, publish };
})();
