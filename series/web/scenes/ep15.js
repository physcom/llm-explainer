/* Episode 15 - Inside the scheduler. Contract: OUTLINE.md. N = episodes/ep15.py nums(). */
SCENES_BY_EP.ep15 = (() => {
  const hide = els => gsap.set(els, { autoAlpha: 0 });
  const ae = a => [a.line, a.tip];
  const REQ = { A: C.blue, B: C.green, C: C.orange, D: C.purple };
  const ms = v => `${Math.round(v)} ms`;
  function title(sc, text, key) { write(H(sc, text, { y: 78, size: 54, font: "serif", weight: 600 }), at(key, 0.1), 1.0); }
  function L(sc, text, x, y, size, color, o = {}) { return H(sc, text, Object.assign({ x, y, size: size || 24, color: color || C.fg }, o)); }
  function rect(sc, x, y, w, h, color, o = {}) {
    const r = S(sc.svg, "rect", { x, y, width: w, height: h, rx: o.rx ?? 10 },
      { fill: o.fill === undefined ? hexA(color, 0.12) : o.fill, stroke: color, strokeWidth: o.sw ?? 2.5, strokeDasharray: o.dash || "" });
    hide(r);
    return r;
  }
  function line(sc, x1, y1, x2, y2, color, w = 2, dash = "") {
    const l = S(sc.svg, "line", { x1, y1, x2, y2 }, { stroke: color, strokeWidth: w, strokeDasharray: dash });
    hide(l);
    return l;
  }

  /* ---------------------------------------------------------------- 1 one step at a time */
  function iteration(sc, N) {
    title(sc, "Inside the scheduler", "i1");

    // i1: outside view (episode 14) -> inside view
    const outside = ["TTFT", "ITL", "throughput", "queue"].map(t => chip(sc, t, C.dim, { y: 250, size: 26, font: "mono" }));
    rowLayout(outside, 800, 18);
    const outL = L(sc, "episode 14: we measured from the outside", 800, 190, 24, C.dim);
    const eng = box(sc, 800, 470, 440, 170, C.teal, "engine", { size: 40, sub: "one step = one forward pass", subSize: 22 });
    const loopA = arrow(sc, 1040, 520, 1040, 420, C.teal, 4, 16);
    const loopL = L(sc, "again and again", 1150, 470, 22, C.teal);
    fadeIn(outL, at("i1", 0.4), 0.4);
    fadeIn(outside, at("i1", 0.7), 0.4, { stagger: 0.15 });
    fadeIn(eng.els, frac("i1", 0.55), 0.5, { dy: 0 });
    drawArrow(loopA, frac("i1", 0.7), 0.5);
    fadeIn(loopL, frac("i1", 0.72), 0.4, { dy: 0 });
    fadeOut([...outside, outL, ...eng.els, ...ae(loopA), loopL], at("i2", 0), 0.4);

    // i2: decide once vs decide at every step (Orca)
    const X0 = 380, STEP = 80, NS = 12;
    const rowY = [330, 560];
    const l1 = L(sc, "decide once for each request", 120, rowY[0] - 80, 26, C.dim, { anchor: "left" });
    const l2 = L(sc, "Orca: decide again at every step", 120, rowY[1] - 80, 26, C.teal, { anchor: "left", weight: 600 });
    const lens = [9, 4, 7, 12];                   // a picture: four requests of different lengths
    const bars1 = lens.map((n, i) => rect(sc, X0, rowY[0] - 34 + i * 18, 12 * STEP - 8, 14, C.dim, { fill: hexA(C.dim, 0.15), sw: 0, rx: 4 }));
    const fill1 = lens.map((n, i) => rect(sc, X0, rowY[0] - 34 + i * 18, n * STEP - 8, 14, C.yellow, { fill: hexA(C.yellow, 0.7), sw: 0, rx: 4 }));
    const idle = L(sc, "slots stay idle until the longest request ends", X0 + 6 * STEP, rowY[0] + 70, 22, C.orange);
    const d1 = S(sc.svg, "polygon", { points: `${X0 - 30},${rowY[0] - 10} ${X0 - 18},${rowY[0] + 2} ${X0 - 30},${rowY[0] + 14} ${X0 - 42},${rowY[0] + 2}` }, { fill: C.dim });
    hide(d1);
    const fills2 = [];
    const queue = [9, 4, 7, 12, 3, 5, 6];
    // continuous: 4 slots, a waiting request takes a free slot at the next step
    const slots = [0, 0, 0, 0];
    let qi = 0;
    const slotReq = [-1, -1, -1, -1], left = [0, 0, 0, 0];
    for (let t = 0; t < NS; t++) {
      for (let s = 0; s < 4; s++) {
        if (left[s] === 0 && qi < queue.length) { slotReq[s] = qi; left[s] = queue[qi]; qi++; }
        if (left[s] > 0) {
          const col = [C.yellow, C.blue, C.green, C.orange, C.purple, C.teal, C.red][slotReq[s]];
          fills2.push(rect(sc, X0 + t * STEP, rowY[1] - 34 + s * 18, STEP - 8, 14, col, { fill: hexA(col, 0.75), sw: 0, rx: 4 }));
          left[s]--;
        }
      }
    }
    const marks2 = [...Array(NS)].map((_, t) => S(sc.svg, "polygon",
      { points: `${X0 + t * STEP + 36},${rowY[1] + 50} ${X0 + t * STEP + 46},${rowY[1] + 60} ${X0 + t * STEP + 36},${rowY[1] + 70} ${X0 + t * STEP + 26},${rowY[1] + 60}` }, { fill: C.teal }));
    hide(marks2);
    const stepL = L(sc, "◆ = the scheduler decides", X0 + 6 * STEP, rowY[1] + 105, 22, C.teal);
    const pic = L(sc, "a picture: 4 slots, made-up request lengths", 800, 820, 20, C.dim);
    fadeIn([l1, d1, ...bars1], at("i2", 0.3), 0.4, { dy: 0 });
    fadeIn(fill1, at("i2", 0.6), 0.5, { dy: 0, dx: -20 });
    fadeIn(idle, frac("i2", 0.3), 0.4);
    fadeIn(l2, frac("i2", 0.5), 0.4, { dy: 0 });
    fadeIn(fills2, frac("i2", 0.55), 0.3, { dy: 0, stagger: 0.02 });
    fadeIn(marks2, frac("i2", 0.7), 0.2, { dy: 0, stagger: 0.06 });
    fadeIn([stepL, pic], frac("i2", 0.75), 0.4);
    fadeOut([l1, l2, d1, ...bars1, ...fill1, idle, ...fills2, ...marks2, stepL, pic], at("i3", 0), 0.4);

    // i3: one step fills a token budget: decodes first, then prompt chunks
    const B = 16, CW = 70, BX = 800 - (B * CW) / 2;
    const bud = L(sc, `one step · a token budget (here ${B} tokens; vLLM: thousands)`, 800, 220, 28, C.fg, { weight: 600 });
    const frame = rect(sc, BX - 6, 300, B * CW + 4, 86, C.dim, { fill: "none", sw: 2 });
    const dec = [...Array(5)].map((_, i) => rect(sc, BX + i * CW, 306, CW - 8, 74, C.yellow, { fill: hexA(C.yellow, 0.6), sw: 0, rx: 6 }));
    const decL = L(sc, "5 active requests: 1 decode token each", BX + 2.5 * CW - 4, 430, 22, C.yellow);
    const P = 20, chunk1 = B - 5;
    const pre = [...Array(chunk1)].map((_, i) => rect(sc, BX + (5 + i) * CW, 306, CW - 8, 74, C.blue, { fill: hexA(C.blue, 0.6), sw: 0, rx: 6 }));
    const preL = L(sc, `a new prompt of ${P} tokens: the first ${chunk1} (a chunk)`, BX + (5 + chunk1 / 2) * CW - 4, 470, 22, C.blue);
    const rest = L(sc, `the other ${P - chunk1} prompt tokens wait for the next step`, 800, 590, 24, C.dim);
    const restC = [...Array(P - chunk1)].map((_, i) => rect(sc, 800 - ((P - chunk1) * 40) / 2 + i * 40, 630, 32, 32, C.blue, { fill: hexA(C.blue, 0.25), sw: 1.5, rx: 5, dash: "4 3" }));
    fadeIn(bud, at("i3", 0.3), 0.4);
    show(frame, at("i3", 0.5), 0.4);
    fadeIn(dec, frac("i3", 0.3), 0.3, { dy: 0, stagger: 0.1 });
    fadeIn(decL, frac("i3", 0.35), 0.4);
    fadeIn(pre, frac("i3", 0.62), 0.25, { dy: 0, stagger: 0.06 });
    fadeIn(preL, frac("i3", 0.65), 0.4);
    fadeIn([rest, ...restC], frac("i3", 0.82), 0.4);
  }

  /* ---------------------------------------------------------------- 2 the block manager */
  function blocks(sc, N) {
    title(sc, "The block manager", "b1");
    const NB = N.num_blocks, PX = 860, PW = 74, PG = 10, PY = [270, 380];
    const px = i => PX + (i % 8) * (PW + PG), py = i => PY[Math.floor(i / 8)];
    const memL = L(sc, `GPU memory: ${NB} physical blocks (a toy)`, PX + 4 * (PW + PG) - PG / 2, 210, 24, C.dim);
    const frames = [], nums_ = [];
    for (let i = 0; i < NB; i++) {
      frames.push(rect(sc, px(i), py(i), PW, 74, C.faint, { fill: hexA(C.fg, 0.03), sw: 2, rx: 8 }));
      nums_.push(L(sc, String(i), px(i) + PW / 2, py(i) + 37, 24, C.dim, { font: "mono" }));
    }
    fadeIn(memL, at("b1", 0.4), 0.4);
    fadeIn(frames, at("b1", 0.8), 0.3, { dy: 0, stagger: 0.03 });
    fadeIn(nums_, at("b1", 0.8), 0.3, { dy: 0, stagger: 0.03 });

    // the free list under the grid; text changes with the state
    const freeL = L(sc, "free list: " + [...Array(NB).keys()].join(" "), PX - 4, 505, 22, C.dim, { anchor: "left", font: "mono" });
    fadeIn(freeL, frac("b1", 0.6), 0.4);

    // the tables on the left
    const TX = 150, TW = 74, TY = { A: 300, B: 390, C: 480, D: 570 };
    const hdrL = L(sc, "block table: logical block → physical block", 90, 215, 24, C.fg, { anchor: "left", weight: 600 });
    const hdr = [...Array(5)].map((_, j) => L(sc, String(j), TX + j * (TW + 8) + TW / 2, 258, 20, C.dim, { font: "mono" }));
    fadeIn([hdrL, ...hdr], at("b2", 0.3), 0.4);
    const rowEls = {};
    function tableRow(rid, table, t) {
      const els = [L(sc, rid, 100, TY[rid], 32, REQ[rid], { weight: 700 })];
      table.forEach((b, j) => {
        els.push(rect(sc, TX + j * (TW + 8), TY[rid] - 30, TW, 60, REQ[rid], { rx: 8 }));
        els.push(L(sc, String(b), TX + j * (TW + 8) + TW / 2, TY[rid], 26, C.fg, { font: "mono", weight: 600 }));
      });
      fadeIn(els, t, 0.4, { dy: 0, stagger: 0.04 });
      rowEls[rid] = els;
      return els;
    }

    // a fill layer for one snapshot of the block manager
    function owners(snap) {
      const own = {};
      Object.entries(snap.tables).forEach(([rid, t]) => t.forEach(b => { (own[b] = own[b] || []).push(rid); }));
      return own;
    }
    function layer(snap, tIn, tOut, o = {}) {
      const own = owners(snap), els = [];
      for (let i = 0; i < NB; i++) {
        const who = own[i];
        let col = null;
        if (who) col = who.length > 1 ? C.teal : REQ[who[0]];
        else if (snap.hashed.includes(i)) col = C.dim;
        if (!col) continue;
        const r = rect(sc, px(i), py(i), PW, 74, col, { fill: hexA(col, who ? 0.35 : 0.12), sw: 2.5, rx: 8, dash: who ? "" : "6 4" });
        els.push(r);
        if (snap.ref[i] > 1) els.push(L(sc, `${snap.ref[i]} refs`, px(i) + PW / 2, py(i) - 14, 17, C.teal, { weight: 600 }));
        if (snap.hashed.includes(i) && o.hash !== false) els.push(L(sc, "#", px(i) + PW - 12, py(i) + 14, 18, C.yellow, { weight: 700, font: "mono" }));
      }
      fadeIn(els, tIn, 0.4, { dy: 0 });
      if (tOut !== undefined) fadeOut(els, tOut, 0.3);
      swapText(freeL, tIn, "free list: " + snap.free.join(" "));
      return els;
    }
    const S0 = N.steps;

    // b2: a block table maps logical -> physical (A, as an example)
    // b3: A takes its blocks
    const words = N.system.concat(N.questions.A);
    const wy = 700;
    const wL = L(sc, `prompt of A: ${words.length} tokens, ${N.block} tokens in each block`, 800, wy - 60, 22, C.dim);
    const wordEls = words.map(w => chip(sc, w, REQ.A, { y: wy, size: 20 }));
    const wc = rowLayout(wordEls, 800, 8);
    const brs = [];
    for (let j = 0; j * N.block < words.length; j++) {
      const a = j * N.block, b = Math.min(words.length, a + N.block) - 1;
      const x1 = wc[a] - wordEls[a].offsetWidth / 2, x2 = wc[b] + wordEls[b].offsetWidth / 2;
      const p = S(sc.svg, "path", { d: `M${x1},${wy + 30} L${x1},${wy + 42} L${x2},${wy + 42} L${x2},${wy + 30}` }, { fill: "none", stroke: REQ.A, strokeWidth: 2.5 });
      hide(p); brs.push(p);
      brs.push(L(sc, `logical ${j}`, (x1 + x2) / 2, wy + 64, 17, C.dim));
    }
    fadeIn([wL, ...wordEls], at("b2", 0.6), 0.4, { dy: 0, stagger: 0.02 });
    fadeIn(brs, frac("b2", 0.5), 0.4, { dy: 0 });
    tableRow("A", S0[0].tables.A, frac("b2", 0.65));
    const l0 = layer(S0[0], at("b3", 0.3), at("b4", 0.2), { hash: false });
    const bsz = L(sc, `block size here: ${N.block} tokens · vLLM: 16`, 800, 830, 22, C.dim);
    fadeIn(bsz, frac("b3", 0.3), 0.4);

    // b4: hashes of full blocks
    layer(S0[0], at("b4", 0.2), at("b5", 0.2));
    const hf = L(sc, "hash of block i = hash(hash of block i−1, its 4 tokens)", 800, 830, 22, C.yellow, { font: "mono" });
    fadeOut(bsz, at("b4", 0.1), 0.3);
    fadeIn(hf, frac("b4", 0.35), 0.4);
    fadeOut([wL, ...wordEls, ...brs], at("b5", 0), 0.3);

    // b5: B and C share the full blocks of the system prompt
    layer(S0[1], at("b5", 0.2), frac("b5", 0.45));
    tableRow("B", S0[1].tables.B, at("b5", 0.3));
    layer(S0[2], frac("b5", 0.45), at("b6", 0.3));
    tableRow("C", S0[2].tables.C, frac("b5", 0.45));
    const sh = L(sc, `system prompt: ${N.system.length} tokens = ${Math.floor(N.system.length / N.block)} full blocks + ${N.system.length % N.block} tokens · only full blocks get a hash`, 800, 700, 22, C.teal);
    fadeOut(hf, at("b5", 0.1), 0.3);
    fadeIn(sh, frac("b5", 0.6), 0.4);

    // b6: A writes its reply (one new block), ends; D finds blocks by hash
    const aT = S0[3].tables.A;
    const extra = [rect(sc, TX + 4 * (TW + 8), TY.A - 30, TW, 60, REQ.A, { rx: 8 }),
      L(sc, String(aT[aT.length - 1]), TX + 4 * (TW + 8) + TW / 2, TY.A, 26, C.fg, { font: "mono", weight: 600 })];
    layer(S0[3], at("b6", 0.3), frac("b6", 0.3));
    fadeIn(extra, at("b6", 0.3), 0.4, { dy: 0 });
    const wr = L(sc, `A writes ${N.reply_a.length} tokens: one new block`, 800, 700, 22, REQ.A);
    fadeOut(sh, at("b6", 0.1), 0.3);
    fadeIn(wr, at("b6", 0.4), 0.3);
    layer(S0[4], frac("b6", 0.3), frac("b6", 0.62));
    fadeOut([...rowEls.A, ...extra], frac("b6", 0.3), 0.4);
    swapText(wr, frac("b6", 0.3), "A ends: its blocks go back to the free list, with their hash (dashed)");
    tl.to(wr, { color: C.dim, duration: 0.2 }, frac("b6", 0.3));
    layer(S0[5], frac("b6", 0.62));
    tableRow("D", S0[5].tables.D, frac("b6", 0.62));
    const dHit = L(sc, `D: ${N.hits.D} prompt tokens found in the cache · the last block is computed again`, 800, 760, 22, REQ.D);
    fadeIn(dHit, frac("b6", 0.7), 0.4);
    const tot = L(sc, `prefill for A, B, C, D: ${N.computed} of ${N.total} tokens (no cache: ${N.computed_off})`, 800, 810, 22, C.fg);
    fadeIn(tot, frac("b6", 0.85), 0.4);

    // b7: lookup in three steps (token 13 of D)
    const lk = N.lookup;
    fadeOut([wr, dHit, tot], at("b7", 0), 0.3);
    const f1 = L(sc, `token ${lk.pos} of ${lk.rid}:  ${lk.pos} ÷ ${N.block} = ${lk.logical}  →  logical block ${lk.logical}`, 160, 690, 26, C.fg, { anchor: "left", font: "mono" });
    const f2 = L(sc, `block table of ${lk.rid}: logical ${lk.logical}  →  physical block ${lk.physical}`, 160, 745, 26, C.fg, { anchor: "left", font: "mono" });
    const f3 = L(sc, `remainder ${lk.slot}  →  slot ${lk.slot} of block ${lk.physical}`, 160, 800, 26, C.fg, { anchor: "left", font: "mono" });
    const dCell = rect(sc, TX + lk.logical * (TW + 8) - 5, TY.D - 35, TW + 10, 70, C.yellow, { fill: "none", sw: 4 });
    const pCell = rect(sc, px(lk.physical) - 5, py(lk.physical) - 5, PW + 10, 84, C.yellow, { fill: "none", sw: 4 });
    const slotW = (PW - 10) / N.block;
    const slot = rect(sc, px(lk.physical) + 5 + lk.slot * slotW, py(lk.physical) + 56, slotW - 2, 12, C.yellow, { fill: C.yellow, sw: 0, rx: 2 });
    fadeIn(f1, at("b7", 1.5), 0.4, { dy: 0 });
    show(dCell, frac("b7", 0.42), 0.3);
    fadeIn(f2, frac("b7", 0.42), 0.4, { dy: 0 });
    show(pCell, frac("b7", 0.66), 0.3);
    fadeIn(f3, frac("b7", 0.7), 0.4, { dy: 0 });
    show(slot, frac("b7", 0.75), 0.3);
  }

  /* ---------------------------------------------------------------- 3 RadixAttention */
  function radix(sc, N) {
    title(sc, "RadixAttention (SGLang)", "r1");
    const T = N.tiny;
    // tree layout from the depth-first edge list
    const nodes = T.edges.map((e, i) => ({ ...e, i, kids: [], parent: null, last: T.lasts[i] }));
    const stack = [];
    nodes.forEach(n => {
      while (stack.length > n.depth) stack.pop();
      n.parent = stack.length ? stack[stack.length - 1] : null;
      if (n.parent) n.parent.kids.push(n);
      stack.push(n);
    });
    const leaves = nodes.filter(n => !n.kids.length);
    const Y0 = 260, DY = 140;
    leaves.forEach((n, i) => { n.y = Y0 + i * DY; });
    const setY = n => { if (n.kids.length) { n.kids.forEach(setY); n.y = n.kids.reduce((a, k) => a + k.y, 0) / n.kids.length; } };
    nodes.filter(n => n.depth === 0).forEach(setY);
    const XS = [480, 900, 1240];
    const root = S(sc.svg, "circle", { cx: 170, cy: 0, r: 14 }, { fill: C.fg });
    nodes.forEach(n => { n.x = XS[n.depth]; n.el = chip(sc, n.text, C.teal, { x: n.x, y: n.y, size: 24, font: "mono" }); });
    const topY = nodes.filter(n => n.depth === 0)[0].y;
    root.setAttribute("cy", topY);
    hide(root);
    const rootL = L(sc, "root", 170, topY + 40, 18, C.dim);
    const edges = nodes.map(n => {
      const x1 = n.parent ? n.parent.x + n.parent.el.offsetWidth / 2 : 184, y1 = n.parent ? n.parent.y : topY;
      const x2 = n.x - n.el.offsetWidth / 2;
      const p = S(sc.svg, "path", { d: `M${x1},${y1} C${(x1 + x2) / 2},${y1} ${(x1 + x2) / 2},${n.y} ${x2},${n.y}` }, { fill: "none", stroke: C.teal, strokeWidth: 3 });
      hide(p);
      n.edge = p;
      return p;
    });
    // r1: an edge holds a run of tokens
    const e1 = L(sc, "a node = a run of tokens · a path from the root = one cached prompt start", 800, 170, 24, C.dim);
    fadeIn(e1, at("r1", 0.5), 0.4);
    show([root, rootL], frac("r1", 0.45), 0.3);
    draw(nodes[0].edge, frac("r1", 0.5), 0.5);
    fadeIn(nodes[0].el, frac("r1", 0.6), 0.4, { dy: 0 });
    pulse(nodes[0].el, frac("r1", 0.8), 1.1);

    // r2: the three prompts
    const plist = T.prompts.map((p, i) => L(sc, p, 800, 640 + i * 38, 22, C.dim, { font: "mono" }));
    fadeIn(plist, at("r2", 0.2), 0.4, { stagger: 0.3 });
    nodes.slice(1).forEach((n, i) => {
      draw(n.edge, frac("r2", 0.35) + i * 0.45, 0.4);
      fadeIn(n.el, frac("r2", 0.4) + i * 0.45, 0.3, { dy: 0 });
    });
    fadeOut(plist, at("r3", 0), 0.3);

    // r3: a new prompt follows the longest match
    const newL = L(sc, "new: " + T.new, 800, 680, 26, C.yellow, { font: "mono" });
    const path = [];
    let cur = nodes.find(n => n.depth === 0);
    const nw = T.new.split(" ");
    let pos = 0;
    while (cur) {
      const toks = cur.text.split(" ");
      if (nw.slice(pos, pos + toks.length).join(" ") !== cur.text) break;
      path.push(cur); pos += toks.length;
      cur = cur.kids.find(k => k.text.split(" ")[0] === nw[pos]);
    }
    const last = path[path.length - 1];
    const tail = chip(sc, nw.slice(pos).join(" "), C.yellow, { x: XS[last.depth + 1], y: last.y + (last.kids.length ? 0 : 0), size: 24, font: "mono" });
    // place the new branch between the existing children
    const tailY = last.kids.length ? (last.kids[0].y + last.kids[last.kids.length - 1].y) / 2 : last.y;
    tail.style.top = tailY + "px";
    tail.style.borderStyle = "dashed";
    const tx1 = last.x + last.el.offsetWidth / 2, tx2 = XS[last.depth + 1] - tail.offsetWidth / 2;
    const tEdge = S(sc.svg, "path", { d: `M${tx1},${last.y} C${(tx1 + tx2) / 2},${last.y} ${(tx1 + tx2) / 2},${tailY} ${tx2},${tailY}` }, { fill: "none", stroke: C.yellow, strokeWidth: 3, strokeDasharray: "8 6" });
    hide(tEdge);
    const mL = L(sc, `${T.match} of ${T.new_len} tokens match · only ${T.new_len - T.match} need prefill`, 800, 740, 26, C.green, { weight: 600 });
    fadeIn(newL, at("r3", 0.3), 0.4);
    path.forEach((n, i) => {
      tl.to(n.el, { borderColor: C.green, backgroundColor: hexA(C.green, 0.3), duration: 0.3 }, frac("r3", 0.3) + i * 0.6);
      tl.to(n.edge, { stroke: C.green, duration: 0.3 }, frac("r3", 0.3) + i * 0.6);
    });
    draw(tEdge, frac("r3", 0.62), 0.4);
    fadeIn(tail, frac("r3", 0.66), 0.3, { dy: 0 });
    fadeIn(mL, frac("r3", 0.7), 0.4);
    fadeOut([newL, mL, tail, tEdge], at("r4", 0), 0.3);
    path.forEach(n => {
      tl.to(n.el, { borderColor: C.teal, backgroundColor: hexA(C.teal, 0.15), duration: 0.3 }, at("r4", 0));
      tl.to(n.edge, { stroke: C.teal, duration: 0.3 }, at("r4", 0));
    });

    // r4: LRU eviction of a leaf
    const clockL = leaves.map(n => L(sc, `last used: ${n.last}`, n.x + n.el.offsetWidth / 2 + 16, n.y, 18, C.dim, { anchor: "left", font: "mono" }));
    const lru = leaves.reduce((a, b) => (b.last < a.last ? b : a));
    const ev = L(sc, "memory full → remove the least recently used leaf", 800, 700, 26, C.red);
    const evN = L(sc, "the shared start stays: other prompts still use it", 800, 750, 22, C.dim);
    fadeIn(clockL, at("r4", 0.4), 0.4, { stagger: 0.2 });
    fadeIn(ev, frac("r4", 0.45), 0.4);
    const cr = { x: lru.x, y: lru.y };
    const crossEls = cross(sc, cr.x, cr.y, 60, 20, frac("r4", 0.6));
    fadeOut([lru.el, lru.edge, clockL[leaves.indexOf(lru)]], frac("r4", 0.72), 0.5);
    fadeIn(evN, frac("r4", 0.75), 0.4);
    const treeAll = [root, rootL, e1, ...nodes.map(n => n.el), ...edges, ...clockL, ev, evN, ...crossEls];
    fadeOut(treeAll, at("r5", 0), 0.4);

    // r5-r6: reuse on the multi-turn chat workload
    const R = N.radix;
    const ax = axes(sc, { x: 330, y: 230, w: 640, h: 420, xr: [0, 3], yr: [0, 100], yticks: [0, 25, 50, 75, 100], yfmt: v => v + " %", grid: true,
      ylabel: "prompt tokens reused" });
    const bars = [["none", "no cache", C.dim], ["block", `blocks of ${R.block}`, C.blue], ["radix", "radix tree", C.teal]];
    const barEls = {};
    bars.forEach(([k, label, col], i) => {
      const v = R.shared[k], x = ax.X(i + 0.5) - 70, y = ax.Y(v);
      const r = rect(sc, x, y, 140, Math.max(2, ax.Y(0) - y), col, { fill: hexA(col, 0.6), sw: 0, rx: 4 });
      const vl = L(sc, v.toFixed(1) + " %", x + 70, y - 26, 26, col, { weight: 700 });
      const ll = L(sc, label, x + 70, ax.Y(0) + 34, 22, C.fg);
      barEls[k] = [r, vl, ll];
    });
    const wl = L(sc, `${R.chats} chats × ${R.turns} turns · one ${R.system}-token system prompt · cache limit ${R.capacity.toLocaleString("en-US")} tokens · made-up, seeded`, 800, 790, 20, C.dim);
    const side = [
      L(sc, "a different system prompt", 1260, 300, 22, C.fg, { weight: 600 }),
      L(sc, "in each chat:", 1260, 330, 22, C.fg, { weight: 600 }),
      L(sc, `tree ${R.own.radix.toFixed(1)} %, blocks ${R.own.block.toFixed(1)} %`, 1260, 370, 22, C.teal),
      L(sc, "(earlier turns only)", 1260, 400, 20, C.dim),
      L(sc, "no shared start at all:", 1260, 480, 22, C.fg, { weight: 600 }),
      L(sc, `${R.miss_hit.toFixed(1)} % reused, the same prefill`, 1260, 515, 22, C.dim),
      L(sc, "as without a cache", 1260, 545, 22, C.dim),
      L(sc, "SGLang reports up to 5× throughput", 1260, 625, 20, C.dim),
      L(sc, "on prefix-heavy work (its claim)", 1260, 652, 20, C.dim),
    ];
    ax.show(at("r5", 0.3), 0.6);
    fadeIn(wl, at("r5", 0.6), 0.4);
    fadeIn(barEls.radix, frac("r5", 0.6), 0.5, { dy: 0 });
    fadeIn(barEls.block, at("r6", 0.3), 0.5, { dy: 0 });
    fadeIn(barEls.none, frac("r6", 0.5), 0.4, { dy: 0 });
    fadeIn(side, frac("r6", 0.62), 0.4, { stagger: 0.08 });
  }

  /* ---------------------------------------------------------------- 4 chunked prefill */
  function chunked(sc, N) {
    title(sc, "Chunked prefill", "c1");
    const St = N.stall;
    // c1: a long prompt in one step
    const rows = 5, RX = 380;
    const rl = [...Array(rows)].map((_, i) => L(sc, `chat ${i + 1}`, RX - 30, 260 + i * 60, 22, C.yellow, { anchor: "right" }));
    const toks = [];
    for (let i = 0; i < rows; i++) for (let s = 0; s < 6; s++) toks.push(rect(sc, RX + s * 40, 245 + i * 60, 28, 28, C.yellow, { fill: hexA(C.yellow, 0.6), sw: 0, rx: 5 }));
    const big = rect(sc, RX + 250, 235, 560, 290, C.blue, { fill: hexA(C.blue, 0.25) });
    const bigL = L(sc, `one step: a ${St.long.toLocaleString("en-US")}-token prompt`, RX + 530, 380, 28, C.blue, { weight: 600 });
    const after = [];
    for (let i = 0; i < rows; i++) for (let s = 0; s < 3; s++) after.push(rect(sc, RX + 830 + s * 40, 245 + i * 60, 28, 28, C.yellow, { fill: hexA(C.yellow, 0.6), sw: 0, rx: 5 }));
    const waitL = L(sc, "every chat waits", RX + 530, 580, 28, C.red, { weight: 600 });
    fadeIn(rl, at("c1", 0.3), 0.4, { stagger: 0.05 });
    fadeIn(toks, at("c1", 0.5), 0.2, { dy: 0, stagger: 0.02 });
    show(big, frac("c1", 0.5), 0.4);
    fadeIn(bigL, frac("c1", 0.52), 0.4);
    fadeIn(after, frac("c1", 0.7), 0.2, { dy: 0, stagger: 0.01 });
    fadeIn(waitL, frac("c1", 0.75), 0.4);
    fadeOut([...rl, ...toks, big, bigL, ...after, waitL], at("c2", 0), 0.4);

    // c2: the gap between two tokens of one chat, over time
    const T0 = 0.4, T1 = 1.0;
    const ax = axes(sc, { x: 230, y: 200, w: 1180, h: 420, xr: [T0, T1], yr: [0, 600], xticks: [0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0],
      yticks: [0, 100, 200, 300, 400, 500, 600], xfmt: v => v.toFixed(1) + " s", grid: true,
      xlabel: "time", ylabel: "time since the last token of chat 1 (ms)" });
    function gapBars(gaps, col) {
      return gaps.filter(([t]) => t >= T0 && t <= T1).map(([t, g]) => {
        const x1 = ax.X(Math.max(T0, t - g / 1000)), x2 = ax.X(t);
        const r = rect(sc, x1, ax.Y(g), Math.max(2, x2 - x1 - 1), ax.Y(0) - ax.Y(g), col, { fill: hexA(col, 0.55), sw: 1.5, rx: 2 });
        r._g = g;
        return r;
      });
    }
    const gF = gapBars(St.first.gaps, C.orange), gC = gapBars(St.chunk.gaps, C.teal);
    const arr = ax.X(0.5);
    const arrL = line(sc, arr, ax.y - 10, arr, ax.Y(0), C.blue, 2, "6 5");
    const arrT = L(sc, "long prompt arrives", arr + 10, ax.y - 10, 20, C.blue, { anchor: "left" });
    const fL = L(sc, `prefill-first: one gap of ${ms(St.first.max_gap_ms)}`, 1400, 212, 26, C.orange, { anchor: "right", weight: 600 });
    const nL = L(sc, `normal gap: ${St.first.normal_ms.toFixed(1)} ms · ${St.chats} chats decode`, 1400, 246, 22, C.dim, { anchor: "right" });
    const sim = L(sc, "simulation: Llama 3 8B, one H100, roofline step cost (serve_model.py) · not a GPU measurement", 800, 845, 20, C.dim);
    ax.show(at("c2", 0.2), 0.6);
    fadeIn(sim, at("c2", 0.4), 0.4);
    fadeIn(gF.filter(r => r._g < 50), frac("c2", 0.2), 0.2, { dy: 0, stagger: 0.01 });
    fadeIn(nL, frac("c2", 0.25), 0.4);
    show([arrL, arrT], frac("c2", 0.45), 0.3);
    fadeIn(gF.filter(r => r._g >= 50), frac("c2", 0.7), 0.4, { dy: 0 });
    fadeIn(fL, frac("c2", 0.75), 0.4);

    // c3: chunks next to the decodes
    const sch = [];
    const nCh = Math.ceil(St.long / St.budget);
    const cx0 = 360, cw = 120;
    const hdr = L(sc, `chunked: ${nCh} steps of ${St.budget.toLocaleString("en-US")} prompt tokens + all decodes`, 800, 755, 24, C.teal, { weight: 600 });
    for (let k = 0; k < nCh; k++) {
      sch.push(rect(sc, cx0 + k * (cw + 10), 785, cw, 30, C.blue, { fill: hexA(C.blue, 0.4), sw: 0, rx: 4 }));
      sch.push(rect(sc, cx0 + k * (cw + 10), 818, cw, 10, C.yellow, { fill: hexA(C.yellow, 0.8), sw: 0, rx: 2 }));
    }
    fadeOut(sim, at("c3", 0), 0.3);
    fadeIn(hdr, at("c3", 0.4), 0.4);
    fadeIn(sch, frac("c3", 0.4), 0.3, { dy: 0, stagger: 0.05 });

    // c4: the chunked gaps
    const cL = L(sc, `chunked: longest gap ${ms(St.chunk.max_gap_ms)}`, 1400, 284, 26, C.teal, { anchor: "right", weight: 600 });
    tl.to(gF, { opacity: 0.35, duration: 0.4 }, at("c4", 0.2));
    fadeIn(gC, at("c4", 0.3), 0.3, { dy: 0, stagger: 0.01 });
    fadeIn(cL, frac("c4", 0.3), 0.4);
    const sf = L(sc, "stall-free: every chat gets a token at every step", 1400, 316, 22, C.teal, { anchor: "right" });
    fadeIn(sf, frac("c4", 0.7), 0.4);
    fadeOut([...ax.all, ...gF, ...gC, arrL, arrT, fL, nL, cL, sf, hdr, ...sch], at("c5", 0), 0.4);

    // c5: a busy server
    const B = N.busy;
    const head = L(sc, `a busy server (simulated): ${B.rate} requests/s, mean prompt ${B.prompt.toLocaleString("en-US")}, mean output ${B.output} tokens, heavy tail`, 800, 200, 24, C.dim);
    const cols = [["", 330], ["TTFT p50", 640], ["TTFT p99", 860], ["ITL p50", 1080], ["ITL p99", 1300]];
    const hd = cols.slice(1).map(([t, x]) => L(sc, t, x, 300, 26, C.dim, { font: "mono" }));
    const rowsE = [["prefill-first", B.first, C.orange], ["chunked prefill", B.chunk, C.teal]].map(([name, m, col], i) => {
      const y = 380 + i * 90;
      return [L(sc, name, 330, y, 30, col, { weight: 600 }),
        L(sc, ms(m.ttft_p50), 640, y, 30, C.fg, { font: "mono" }), L(sc, ms(m.ttft_p99), 860, y, 30, C.fg, { font: "mono" }),
        L(sc, m.itl_p50.toFixed(1) + " ms", 1080, y, 30, C.fg, { font: "mono" }), L(sc, ms(m.itl_p99), 1300, y, 34, col, { font: "mono", weight: 700 })];
    });
    const hl = rect(sc, 1200, 320, 200, 200, C.yellow, { fill: "none", sw: 3 });
    const dft = L(sc, "chunked prefill is on by default in the vLLM V1 and SGLang schedulers", 800, 640, 24, C.fg);
    fadeIn([head, ...hd], at("c5", 0.2), 0.4);
    fadeIn(rowsE[0], at("c5", 0.6), 0.4, { dy: 0 });
    fadeIn(rowsE[1], frac("c5", 0.4), 0.4, { dy: 0 });
    show(hl, frac("c5", 0.6), 0.3);
    fadeIn(dft, frac("c5", 0.75), 0.4);
  }

  /* ---------------------------------------------------------------- 5 the token budget */
  function budget(sc, N) {
    title(sc, "The token budget", "u1");
    const SW = N.sweep, n = SW.length;
    const xl = SW.map(s => s.budget.toLocaleString("en-US"));
    const mk = (x, ymax, yticks, ylabel) => axes(sc, { x, y: 250, w: 560, h: 420, xr: [-0.5, n - 0.5], yr: [0, ymax], yticks, grid: true,
      xticks: [...Array(n).keys()], xfmt: i => xl[i], tickSize: 17, xlabel: "token budget", ylabel });
    const a1 = mk(170, 250, [0, 50, 100, 150, 200, 250], "TTFT, median (ms)");
    const a2 = mk(900, 200, [0, 50, 100, 150, 200], "ITL p99 (ms)");
    const pts = (ax, key) => SW.map((s, i) => [ax.X(i), ax.Y(s[key])]);
    function plot(ax, key, col) {
      const p = S(sc.svg, "path", { d: pathD(pts(ax, key)) }, { fill: "none", stroke: col, strokeWidth: 4 });
      hide(p);
      const d = SW.map((s, i) => { const c = S(sc.svg, "circle", { cx: ax.X(i), cy: ax.Y(s[key]), r: 8 }, { fill: col }); hide(c); return c; });
      return { p, d };
    }
    const P1 = plot(a1, "ttft_p50", C.blue), P2 = plot(a2, "itl_p99", C.orange);
    const sim = L(sc, "the same simulated workload as before (serve_model.py) · chunked prefill", 800, 850, 20, C.dim);

    // u1: small steps vs large steps
    const sm = L(sc, "small budget → short steps → smooth ITL", 800, 175, 24, C.fg);
    a1.show(at("u1", 0.3), 0.6); a2.show(at("u1", 0.3), 0.6);
    fadeIn(sim, at("u1", 0.6), 0.4);
    fadeIn(sm, frac("u1", 0.3), 0.4);

    // u2: TTFT
    draw(P1.p, at("u2", 0.3), 1.2);
    fadeIn(P1.d, at("u2", 0.3), 0.3, { dy: 0, stagger: 0.18 });
    const v0 = L(sc, ms(SW[0].ttft_p50), a1.X(0) + 18, a1.Y(SW[0].ttft_p50) - 6, 22, C.blue, { anchor: "left", weight: 700 });
    const i2048 = SW.findIndex(s => s.budget === 2048);
    const v1 = L(sc, ms(SW[i2048].ttft_p50), a1.X(i2048), a1.Y(SW[i2048].ttft_p50) + 34, 22, C.blue, { weight: 700 });
    fadeIn(v0, frac("u2", 0.3), 0.4);
    fadeIn(v1, frac("u2", 0.65), 0.4);
    pulse(P1.d[0], frac("u2", 0.3), 1.6);
    pulse(P1.d[i2048], frac("u2", 0.65), 1.6);

    // u3: ITL p99
    swapText(sm, at("u3", 0), "large budget → long steps → slow tokens for active chats");
    draw(P2.p, at("u3", 0.3), 1.2);
    fadeIn(P2.d, at("u3", 0.3), 0.3, { dy: 0, stagger: 0.18 });
    const v2 = L(sc, ms(SW[n - 1].itl_p99), a2.X(n - 1) - 18, a2.Y(SW[n - 1].itl_p99) - 4, 22, C.orange, { anchor: "right", weight: 700 });
    const v3 = L(sc, SW[0].itl_p99.toFixed(1) + " ms", a2.X(0), a2.Y(SW[0].itl_p99) - 30, 20, C.orange);
    fadeIn([v2, v3], frac("u3", 0.6), 0.4);
    pulse(P2.d[n - 1], frac("u3", 0.6), 1.6);

    // u4: targets decide
    const Tg = N.targets;
    const t1 = line(sc, a1.x, a1.Y(Tg.ttft_ms), a1.x + a1.w, a1.Y(Tg.ttft_ms), C.green, 3, "10 6");
    const t2 = line(sc, a2.x, a2.Y(Tg.itl_ms), a2.x + a2.w, a2.Y(Tg.itl_ms), C.green, 3, "10 6");
    const t1L = L(sc, `target ≤ ${Tg.ttft_ms} ms`, a1.x + a1.w, a1.Y(Tg.ttft_ms) - 20, 20, C.green, { anchor: "right" });
    const t2L = L(sc, `target ≤ ${Tg.itl_ms} ms`, a2.x + a2.w, a2.Y(Tg.itl_ms) - 20, 20, C.green, { anchor: "right" });
    const ok = SW.filter(s => s.ok).map(s => s.budget.toLocaleString("en-US"));
    const okL = L(sc, `example targets · budgets that meet both: ${ok.join(", ")} · measure, do not guess`, 800, 790, 24, C.green, { weight: 600 });
    fadeOut(sm, at("u4", 0), 0.3);
    show([t1, t2], at("u4", 0.3), 0.4);
    fadeIn([t1L, t2L], at("u4", 0.5), 0.4);
    fadeIn(okL, frac("u4", 0.5), 0.4);
    fadeOut([...a1.all, ...a2.all, P1.p, ...P1.d, P2.p, ...P2.d, v0, v1, v2, v3, t1, t2, t1L, t2L, okL, sim], at("u5", 0), 0.4);

    // u5: next episode
    const nx = DATA.series.find(s => s.id === "ep16");
    const nxt = L(sc, `Next · Episode ${nx.n} · ${nx.title}`, 800, 300, 44, LEVEL_COLOR[nx.level] || C.teal, { weight: 600 });
    const knobs = ["quantization", "speculative decoding", "KV eviction"].map(t => chip(sc, t, C.teal, { y: 460, size: 32 }));
    rowLayout(knobs, 800, 30);
    const cross_ = L(sc, "each one helps up to a crossover, then hurts", 800, 590, 28, C.dim);
    fadeIn(nxt, at("u5", 0.3), 0.5);
    fadeIn(knobs, frac("u5", 0.3), 0.4, { stagger: 0.4 });
    fadeIn(cross_, frac("u5", 0.75), 0.4);
  }

  return { iteration, blocks, radix, chunked, budget };
})();
