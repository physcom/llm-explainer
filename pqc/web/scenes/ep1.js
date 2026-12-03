/* Episode 1 - One key: AES. Contract: OUTLINE.md. N = episodes/ep1.py nums(). */
SCENES_BY_EP.ep1 = (() => {
  const K = C.yellow, PT = C.blue, CT = C.purple, OK = C.green, BAD = C.red;
  const hide = els => gsap.set(els, { autoAlpha: 0 });
  const ae = a => [a.line, a.tip];
  const hx = s => s.match(/../g);
  const chars = s => [...s].map(c => (c === " " ? "␣" : c));
  function title(sc, text, key, off = 0.35) {   // after the old title has gone
    const e = H(sc, text, { y: 70, size: 52, font: "serif", weight: 600 });
    write(e, at(key, off), 0.9);
    return e;
  }
  function L(sc, text, x, y, size, color, o = {}) { return H(sc, text, Object.assign({ x, y, size: size || 24, color: color || C.fg }, o)); }
  const M = (sc, text, x, y, size, color, o = {}) => L(sc, text, x, y, size, color, Object.assign({ font: "mono" }, o));
  function rect(sc, x, y, w, h, color, o = {}) {
    const r = S(sc.svg, "rect", { x, y, width: w, height: h, rx: o.rx ?? 10 },
      { fill: o.fill === undefined ? hexA(color, 0.1) : o.fill, stroke: color, strokeWidth: o.sw ?? 2.5, strokeDasharray: o.dash || "" });
    hide(r);
    return r;
  }
  function line(sc, x1, y1, x2, y2, color, w = 2, dash = "") {
    const l = S(sc.svg, "line", { x1, y1, x2, y2 }, { stroke: color, strokeWidth: w, strokeDasharray: dash, strokeLinecap: "round" });
    hide(l);
    return l;
  }
  /* a labelled box centred on (cx, cy) */
  function node(sc, cx, cy, w, h, color, label, sub, o = {}) {
    const r = rect(sc, cx - w / 2, cy - h / 2, w, h, color);
    const t = L(sc, label, cx, sub ? cy - 15 : cy, o.size || 28, o.color || C.fg, { weight: 600 });
    const s = sub ? L(sc, sub, cx, cy + 20, o.subSize || 20, C.dim) : null;
    return { r, t, s, els: [r, t, s].filter(Boolean) };
  }
  const showNode = (n, t) => { show(n.r, t, 0.4); fadeIn(n.els.slice(1), t + 0.05, 0.4, { dy: 6 }); };
  /* a row of cells with one value each; top-left (x, y) */
  function row(sc, vals, x, y, cw, ch, color, o = {}) {
    const cells = vals.map((v, i) => {
      const r = rect(sc, x + i * cw + 3, y, cw - 6, ch, color, { rx: 6, sw: 2 });
      const t = M(sc, v, x + i * cw + cw / 2, y + ch / 2, o.size || 24, o.color || C.fg, { weight: 600 });
      return { r, t };
    });
    const lab = o.label ? L(sc, o.label, x - 24, y + ch / 2, o.labelSize || 24, o.labelColor || color, { anchor: "right", weight: 600 }) : null;
    return { cells, lab, rects: cells.map(c => c.r), texts: cells.map(c => c.t), all: [...cells.flatMap(c => [c.r, c.t]), ...(lab ? [lab] : [])] };
  }
  function showRowAt(rw, t, stagger = 0.035) {
    if (rw.lab) fadeIn(rw.lab, t, 0.3, { dy: 0 });
    show(rw.rects, t, 0.3);
    fadeIn(rw.texts, t + 0.1, 0.3, { dy: 6, stagger });
  }
  /* the AES state: 16 bytes, column by column, as a 4 x 4 grid; top-left (x, y) */
  function state(sc, hex, x, y, cs, color, o = {}) {
    const cells = hx(hex).map((v, i) => {
      const c = Math.floor(i / 4), r = i % 4;
      const rc = rect(sc, x + c * cs + 3, y + r * cs + 3, cs - 6, cs - 6, color, { rx: 6, sw: 2 });
      const t = M(sc, o.blank ? "" : v, x + c * cs + cs / 2, y + r * cs + cs / 2, o.size || Math.round(cs * 0.36), C.fg, { weight: 600 });
      return { r: rc, t, c, row: r };
    });
    const lab = o.label ? L(sc, o.label, x + 2 * cs, y + 4 * cs + 32, o.labelSize || 23, o.labelColor || C.dim) : null;
    return { cells, lab, all: [...cells.flatMap(c => [c.r, c.t]), ...(lab ? [lab] : [])] };
  }
  function showState(g, t, d = 0.4) {
    show(g.cells.map(c => c.r), t, d);
    fadeIn(g.cells.map(c => c.t), t + 0.1, d, { dy: 0, stagger: 0.025 });
    if (g.lab) fadeIn(g.lab, t + 0.2, d, { dy: 0 });
  }

  /* ---------------------------------------------------------------- 1 one secret key */
  function keys(sc, N) {
    // k1: the series
    const lockB = rect(sc, 740, 250, 120, 95, K, { rx: 14, sw: 5 });
    const sh = S(sc.svg, "path", { d: "M765,250 L765,215 A35,35 0 0 1 835,215 L835,250" }, { fill: "none", stroke: K, strokeWidth: 10 });
    hide(sh);
    const hole = S(sc.svg, "circle", { cx: 800, cy: 297, r: 12 }, { fill: K });
    hide(hole);
    const big = L(sc, "Cryptography to post-quantum", 800, 470, 66, C.fg, { font: "serif", weight: 600 });
    const sub = L(sc, "how it works, and why it must change", 800, 560, 32, C.dim);
    draw(sh, at("k1", 0.3), 0.7);
    show([lockB, hole], at("k1", 0.5), 0.5);
    write(big, at("k1", 0.7), 1.3);
    fadeIn(sub, frac("k1", 0.6), 0.5);
    fadeOut([lockB, sh, hole, big, sub], at("k2", -0.1), 0.4);

    // k2: the nine episodes
    const head = L(sc, `${DATA.series.length} episodes`, 800, 90, 44, C.fg, { font: "serif", weight: 600 });
    fadeIn(head, at("k2", 0.2), 0.4);
    const cards = [];
    DATA.series.forEach((s, i) => {
      const x = 380 + (i % 3) * 420, y = 255 + Math.floor(i / 3) * 190;
      const col = LEVEL_COLOR[s.level] || C.grid;
      const r = rect(sc, x - 195, y - 75, 390, 150, col, { rx: 14 });
      const a = M(sc, `Episode ${s.n}`, x, y - 44, 19, C.dim);
      const b = L(sc, s.level, x, y - 10, 21, col, { weight: 700 });
      const c = L(sc, s.title, x, y + 33, 25, C.fg, { weight: 600 });
      const els = [r, a, b, c];
      fadeIn(els, at("k2", 0.5) + i * (dur("k2") - 1.5) / 9, 0.4, { dy: 10 });
      cards.push(...els);
    });
    fadeOut([head, ...cards], at("k3", -0.15), 0.4);

    // k3: Alice, Bob and one key
    title(sc, "One secret key", "k3");
    const Y = 330;
    const alice = node(sc, 160, Y, 190, 100, PT, "Alice", "sender");
    const enc = node(sc, 450, Y, 200, 100, K, "encrypt", "with key K");
    const dec = node(sc, 1150, Y, 200, 100, K, "decrypt", "with key K");
    const bob = node(sc, 1440, Y, 190, 100, PT, "Bob", "receiver");
    showNode(alice, at("k3", 0.4));
    showNode(bob, at("k3", 0.6));
    const key1 = chip(sc, "secret key K", K, { x: 160, y: 470, size: 24 });
    const key2 = chip(sc, "secret key K", K, { x: 1440, y: 470, size: 24 });
    fadeIn([key1, key2], frac("k3", 0.3), 0.4);
    const a1 = arrow(sc, 257, Y, 348, Y, C.dim, 3, 12), a2 = arrow(sc, 552, Y, 1048, Y, CT, 4, 16), a3 = arrow(sc, 1252, Y, 1343, Y, C.dim, 3, 12);
    const p1 = M(sc, N.gcm.msg, 250, 215, 26, PT, { weight: 600 });
    const p2 = M(sc, N.gcm.msg, 1350, 215, 26, PT, { weight: 600 });
    const p1l = L(sc, "plaintext", 250, 178, 20, C.dim), p2l = L(sc, "plaintext", 1350, 178, 20, C.dim);
    fadeIn([p1, p1l], frac("k3", 0.45), 0.4);
    showNode(enc, frac("k3", 0.55));
    drawArrow(a1, frac("k3", 0.55), 0.3);
    const ctl = L(sc, "ciphertext (AES)", 800, 262, 22, CT, { weight: 600 });
    const ct = M(sc, hx(N.gcm.cipher).join(" "), 800, 298, 18, CT);
    drawArrow(a2, frac("k3", 0.65), 0.6);
    fadeIn([ctl, ct], frac("k3", 0.7), 0.4, { dy: 0 });
    showNode(dec, frac("k3", 0.8));
    drawArrow(a3, frac("k3", 0.82), 0.3);
    fadeIn([p2, p2l], frac("k3", 0.88), 0.4);

    // k4: Eve
    const eve = node(sc, 800, 540, 220, 105, BAD, "Eve", "sees the network");
    const tap = arrow(sc, 800, 335, 800, 483, BAD, 3, 12);
    showNode(eve, at("k4", 0.3));
    drawArrow(tap, at("k4", 0.4), 0.5);
    const noKey = chip(sc, "no key", BAD, { x: 1010, y: 540, size: 26 });
    fadeIn(noKey, frac("k4", 0.6), 0.4);

    // k5: Kerckhoffs
    const m = chip(sc, "the method: public", OK, { x: 560, y: 700, size: 34 });
    const s2 = chip(sc, "the key: secret", K, { x: 1060, y: 700, size: 34 });
    const kk = L(sc, "the principle of Kerckhoffs (1883)", 800, 790, 28, C.dim);
    fadeIn(m, at("k5", 0.5), 0.4);
    fadeIn(s2, frac("k5", 0.5), 0.4);
    fadeIn(kk, frac("k5", 0.75), 0.4);
  }

  /* ---------------------------------------------------------------- 2 XOR and the pad */
  function xor(sc, N) {
    const X = N.xor, n = X.m1.length;
    // x1: the truth table and one byte
    const t1 = title(sc, "XOR  ( ⊕ )", "x1");
    const tx = [200, 300, 430];
    const g1 = [L(sc, "a", tx[0], 220, 28, C.dim), L(sc, "b", tx[1], 220, 28, C.dim), L(sc, "a ⊕ b", tx[2], 220, 28, K, { weight: 700 })];
    const ln = line(sc, 160, 250, 490, 250, C.grid, 2);
    const rows = [[0, 0], [0, 1], [1, 0], [1, 1]].map(([a, b], i) => {
      const y = 296 + i * 70;
      return [M(sc, String(a), tx[0], y, 34), M(sc, String(b), tx[1], y, 34), M(sc, String(a ^ b), tx[2], y, 34, K, { weight: 700 })];
    });
    fadeIn(g1, at("x1", 0.5), 0.4);
    draw(ln, at("x1", 0.6), 0.3);
    rows.forEach((rw, i) => fadeIn(rw, frac("x1", 0.12) + i * 0.3, 0.3, { dy: 6 }));
    [0, 3].forEach(i => pulse(rows[i][2], frac("x1", 0.34), 1.5, 0.6));
    [1, 2].forEach(i => pulse(rows[i][2], frac("x1", 0.46), 1.5, 0.6));

    const byte = [];
    const bl = (label, val, y, color, extra) => {
      const a = L(sc, label, 900, y, 27, C.dim, { anchor: "right" });
      const b = M(sc, val, 940, y, 44, color, { anchor: "left", weight: 600 });
      const els = [a, b];
      if (extra) els.push(L(sc, extra, 1240, y, 28, color, { anchor: "left" }));
      byte.push(...els);
      return els;
    };
    const r1 = bl("message", X.m, 296, PT, `“${X.ch}”`);
    const r2 = bl("⊕ key", X.k, 366, K);
    const ln1 = line(sc, 930, 405, 1200, 405, C.grid, 2);
    const r3 = bl("ciphertext", X.c, 442, CT);
    const r4 = bl("⊕ key again", X.k, 520, K);
    const ln2 = line(sc, 930, 559, 1200, 559, C.grid, 2);
    const r5 = bl("message", X.m, 596, PT, `“${X.ch}”`);
    fadeIn(r1, frac("x1", 0.52), 0.3);
    fadeIn(r2, frac("x1", 0.58), 0.3);
    draw(ln1, frac("x1", 0.62), 0.3);
    fadeIn(r3, frac("x1", 0.66), 0.3);
    fadeIn(r4, frac("x1", 0.76), 0.3);
    draw(ln2, frac("x1", 0.82), 0.3);
    fadeIn(r5, frac("x1", 0.87), 0.4);
    fadeOut([t1, ...g1, ln, ...rows.flat(), ...byte, ln1, ln2], at("x2", -0.1), 0.35);

    // x2: the one-time pad, and why it is perfect
    const X0 = 380, CW = 78, CH = 62;
    const t2 = title(sc, "The one-time pad", "x2");
    const pm = row(sc, chars(X.m1), X0, 160, CW, CH, PT, { label: "message" });
    const pk = row(sc, hx(X.key), X0, 245, CW, CH, K, { label: "⊕ pad" });
    const pc = row(sc, hx(X.c1), X0, 330, CW, CH, CT, { label: "ciphertext" });
    showRowAt(pm, at("x2", 0.4));
    showRowAt(pk, frac("x2", 0.18));
    showRowAt(pc, frac("x2", 0.34));
    const once = chip(sc, "random · as long as the message · one time only", K, { x: 800, y: 460, size: 24 });
    fadeIn(once, frac("x2", 0.45), 0.4);
    const alt = L(sc, "the same ciphertext, with another pad:", 800, 540, 27, C.dim);
    const ak = row(sc, hx(X.fake_key), X0, 580, CW, CH, C.grid, { label: "another pad", labelColor: C.dim });
    const am = row(sc, chars(X.other), X0, 665, CW, CH, OK, { label: "message?" });
    fadeIn(alt, frac("x2", 0.62), 0.4);
    showRowAt(ak, frac("x2", 0.67));
    showRowAt(am, frac("x2", 0.76));
    const perf = L(sc, "Every message of this length fits. Eve learns only the length.", 800, 790, 30, OK, { weight: 600 });
    fadeIn(perf, frac("x2", 0.87), 0.4);
    const g2 = [t2, ...pm.all, ...pk.all, ...pc.all, once, alt, ...ak.all, ...am.all, perf];
    fadeOut(g2, at("x3", -0.1), 0.35);

    // x3: two messages, one pad
    const t3 = title(sc, "A pad used two times", "x3");
    const c1 = row(sc, hx(X.c1), X0, 180, CW, CH, CT, { label: "c1 = m1 ⊕ pad", labelSize: 22 });
    const c2 = row(sc, hx(X.c2), X0, 265, CW, CH, CT, { label: "c2 = m2 ⊕ pad", labelSize: 22 });
    const sum = line(sc, X0, 355, X0 + n * CW, 355, C.grid, 3);
    const lk = row(sc, hx(X.leak), X0, 380, CW, CH, BAD, { label: "c1 ⊕ c2", labelSize: 24 });
    showRowAt(c1, at("x3", 0.4));
    showRowAt(c2, frac("x3", 0.22));
    draw(sum, frac("x3", 0.45), 0.4);
    showRowAt(lk, frac("x3", 0.52));
    const eq = M(sc, "(m1 ⊕ pad) ⊕ (m2 ⊕ pad)  =  m1 ⊕ m2", 800, 482, 30, C.fg);
    fadeIn(eq, frac("x3", 0.75), 0.4);

    // x4: the guess
    const cn = X.crib.length;
    const cr = row(sc, chars(X.crib), X0, 540, CW, CH, PT, { label: "Eve guesses", labelColor: PT });
    const fd = row(sc, chars(X.found), X0, 640, CW, CH, BAD, { label: "Eve reads", color: BAD });
    const xo = L(sc, "(c1 ⊕ c2) ⊕ guess", X0 + cn * CW + 24, 621, 24, C.dim, { anchor: "left", font: "mono" });
    showRowAt(cr, at("x4", 0.2), 0.08);
    fadeIn(xo, frac("x4", 0.3), 0.4, { dy: 0 });
    showRowAt(fd, frac("x4", 0.42), 0.12);
    const never = chip(sc, "never use a pad two times", BAD, { x: 800, y: 780, size: 32 });
    fadeIn(never, frac("x4", 0.78), 0.4);
    const g3 = [t3, ...c1.all, ...c2.all, sum, ...lk.all, eq, ...cr.all, ...fd.all, xo, never];
    fadeOut(g3, at("x5", -0.1), 0.35);

    // x5: not practical -> block cipher
    const t5 = title(sc, "From a pad to a block cipher", "x5");
    const d = rect(sc, 200, 200, 1200, 70, PT), dl = L(sc, "your data: a very long message", 800, 235, 28, PT, { weight: 600 });
    const p = rect(sc, 200, 295, 1200, 70, BAD, { dash: "10 8" }), pl = L(sc, "a pad that is just as long, shared in secret first", 800, 330, 28, BAD, { weight: 600 });
    show(d, at("x5", 0.3), 0.4); fadeIn(dl, at("x5", 0.4), 0.3);
    show(p, frac("x5", 0.15), 0.4); fadeIn(pl, frac("x5", 0.18), 0.3);
    cross(sc, 1455, 330, 24, 24, frac("x5", 0.3));
    const kn = node(sc, 330, 580, 240, 110, K, "short key", "128 to 256 bits");
    const bc = node(sc, 750, 580, 280, 140, K, "block cipher", "the same key, many blocks");
    showNode(kn, frac("x5", 0.45));
    drawArrow(arrow(sc, 452, 580, 608, 580, C.dim, 3, 12), frac("x5", 0.55), 0.4);
    showNode(bc, frac("x5", 0.58));
    for (let i = 0; i < 4; i++) {
      const y = 490 + i * 60;
      drawArrow(arrow(sc, 893, 580, 1060, y, C.dim, 2.5, 11), frac("x5", 0.68) + i * 0.15, 0.3);
      const b = rect(sc, 1065, y - 24, 330, 48, CT);
      const t = L(sc, `encrypted block ${i + 1}`, 1230, y, 23, C.fg);
      show(b, frac("x5", 0.72) + i * 0.15, 0.3);
      fadeIn(t, frac("x5", 0.72) + i * 0.15, 0.3);
    }
    const more = L(sc, "…", 1230, 735, 40, C.dim);
    fadeIn(more, frac("x5", 0.9), 0.3);
  }

  /* ---------------------------------------------------------------- 3 inside AES */
  function aes(sc, N) {
    const A = N.aes, ST = A.states;
    // a1: the standard
    const big = L(sc, "AES", 800, 320, 150, K, { font: "serif", weight: 600 });
    const f = chip(sc, "FIPS 197 · published 2001", C.dim, { x: 800, y: 500, size: 34 });
    const r = L(sc, "designed by Daemen and Rijmen as “Rijndael”", 800, 600, 34, C.fg);
    write(big, at("a1", 0.2), 0.8);
    fadeIn(f, frac("a1", 0.25), 0.4);
    fadeIn(r, frac("a1", 0.55), 0.5);
    fadeOut([big, f, r], at("a2", -0.1), 0.35);

    // a2: the state and the key sizes
    const t2 = title(sc, "The state", "a2");
    const g = state(sc, A.plain, 220, 190, 110, PT, { label: "16 bytes = 128 bits (FIPS 197 example input)" });
    showState(g, at("a2", 0.4));
    const hdr = [L(sc, "key", 1000, 250, 28, C.dim), L(sc, "rounds", 1280, 250, 28, C.dim)];
    const hl = line(sc, 890, 285, 1390, 285, C.grid, 2);
    const tb = A.rounds.map(([bits, nr], i) => {
      const y = 340 + i * 90;
      return [L(sc, `AES-${bits}`, 1000, y, 40, K, { weight: 700 }), M(sc, String(nr), 1280, y, 44, C.fg, { weight: 600 })];
    });
    fadeIn(hdr, frac("a2", 0.45), 0.4);
    draw(hl, frac("a2", 0.47), 0.3);
    tb.forEach((rw, i) => fadeIn(rw, frac("a2", 0.55) + i * 0.5, 0.4));
    fadeOut([t2, ...g.all, ...hdr, hl, ...tb.flat()], at("a3", -0.1), 0.35);

    // a3: AddRoundKey, then SubBytes
    const t3 = title(sc, "AddRoundKey, then SubBytes", "a3");
    const CS = 72, Y = 230;
    const s0 = state(sc, A.plain, 55, Y, CS, PT, { label: "state" });
    const k0 = state(sc, A.rk[0], 425, Y, CS, K, { label: "round key 0" });
    const s1 = state(sc, ST["0.AddRoundKey"], 795, Y, CS, C.teal, { label: "after XOR" });
    const s2 = state(sc, ST["1.SubBytes"], 1255, Y, CS, CT, { label: "after SubBytes" });
    const o1 = L(sc, "⊕", 384, Y + 2 * CS, 54, K), o2 = L(sc, "=", 754, Y + 2 * CS, 54, C.fg);
    showState(s0, at("a3", 0.3));
    fadeIn(o1, frac("a3", 0.1), 0.3);
    showState(k0, frac("a3", 0.13));
    fadeIn(o2, frac("a3", 0.26), 0.3);
    showState(s1, frac("a3", 0.28));
    const ar = arrow(sc, 1096, Y + 2 * CS, 1245, Y + 2 * CS, CT, 4, 15);
    const arl = L(sc, "S-box", 1170, Y + 2 * CS - 34, 26, CT, { weight: 600 });
    drawArrow(ar, frac("a3", 0.48), 0.4);
    fadeIn(arl, frac("a3", 0.5), 0.3);
    showState(s2, frac("a3", 0.56));
    tl.to([s1.cells[0].r, s2.cells[0].r], { stroke: C.fg, strokeWidth: 6, duration: 0.3 }, frac("a3", 0.72));
    const ex = M(sc, `byte ${A.sbox_in}  →  table entry ${A.sbox_out}`, 800, 650, 34, C.fg);
    const nl = L(sc, "a fixed table of 256 entries: the only step of a round that is not linear", 800, 720, 28, C.dim);
    fadeIn(ex, frac("a3", 0.74), 0.4);
    fadeIn(nl, frac("a3", 0.82), 0.4);
    fadeOut([t3, ...s0.all, ...k0.all, ...s1.all, ...s2.all, o1, o2, ...ae(ar), arl, ex, nl], at("a4", -0.1), 0.35);

    // a4: ShiftRows
    const t4 = title(sc, "ShiftRows", "a4");
    const SZ = 120, GX = 640, GY = 200;
    const sr = state(sc, ST["1.SubBytes"], GX, GY, SZ, CT);
    showState(sr, at("a4", 0.3));
    const labs = ["stays", "← 1 place", "← 2 places", "← 3 places"].map((s, i) =>
      L(sc, s, GX - 40, GY + i * SZ + SZ / 2, 30, i ? K : C.dim, { anchor: "right", weight: 600 }));
    const tRow = [frac("a4", 0.35), frac("a4", 0.55), frac("a4", 0.66), frac("a4", 0.77)];
    fadeIn(labs[0], tRow[0], 0.3, { dy: 0 });
    for (let rr = 1; rr < 4; rr++) {
      fadeIn(labs[rr], tRow[rr], 0.3, { dy: 0 });
      sr.cells.filter(c => c.row === rr).forEach(c => {
        const nc = (c.c - rr + 4) % 4, dx = (nc - c.c) * SZ;
        const wraps = nc > c.c;
        if (wraps) tl.to([c.r, c.t], { opacity: 0.25, duration: 0.2 }, tRow[rr]);
        tl.to([c.r, c.t], { x: dx, duration: 0.8, ease: "power2.inOut" }, tRow[rr] + 0.1);
        if (wraps) tl.to([c.r, c.t], { opacity: 1, duration: 0.2 }, tRow[rr] + 0.8);
      });
    }
    const wr = L(sc, "bytes that leave on the left come back on the right", 880, 760, 28, C.dim);
    fadeIn(wr, frac("a4", 0.85), 0.4);
    fadeOut([t4, ...sr.all, ...labs, wr], at("a5", -0.1), 0.35);

    // a5: MixColumns and diffusion
    const t5 = title(sc, "MixColumns", "a5");
    const m0 = state(sc, ST["1.ShiftRows"], 380, 150, 76, CT, { label: "before" });
    const m1 = state(sc, ST["1.MixColumns"], 920, 150, 76, C.teal, { label: "after" });
    showState(m0, at("a5", 0.3));
    tl.to(m0.cells.filter(c => c.c === 0).map(c => c.r), { fill: hexA(K, 0.45), stroke: K, duration: 0.3 }, at("a5", 1.2));
    const am = arrow(sc, 700, 302, 905, 302, K, 4, 15), aml = L(sc, "each column", 802, 268, 26, K, { weight: 600 });
    drawArrow(am, at("a5", 1.5), 0.4);
    fadeIn(aml, at("a5", 1.5), 0.3);
    showState(m1, at("a5", 1.9));
    tl.to(m1.cells.filter(c => c.c === 0).map(c => c.r), { fill: hexA(K, 0.45), stroke: K, duration: 0.3 }, at("a5", 2.4));
    const xs = [300, 680, 1060];
    const names = ["input: one byte changed", "after round 1", "after round 2"];
    const when = [frac("a5", 0.35), frac("a5", 0.6), frac("a5", 0.84)];
    const dif = A.diff_pos.map((pos, i) => {
      const gg = state(sc, A.plain, xs[i], 540, 60, C.grid, { blank: true });
      const lab = L(sc, names[i], xs[i] + 120, 815, 25, C.dim);
      const cnt = L(sc, `${pos.length} of 16 differ`, xs[i] + 120, 853, 27, BAD, { weight: 700 });
      showState(gg, when[i] - 0.3, 0.3);
      tl.to(pos.map(p => gg.cells[p].r), { fill: hexA(BAD, 0.75), stroke: BAD, duration: 0.25, stagger: 0.04 }, when[i]);
      fadeIn([lab, cnt], when[i], 0.3);
      return [...gg.all, lab, cnt];
    });
    const d1 = arrow(sc, 560, 660, 660, 660, C.dim, 3, 12), d2 = arrow(sc, 940, 660, 1040, 660, C.dim, 3, 12);
    drawArrow(d1, when[1] - 0.4, 0.3);
    drawArrow(d2, when[2] - 0.4, 0.3);
    fadeOut([t5, ...m0.all, ...m1.all, ...ae(am), aml, ...dif.flat(), ...ae(d1), ...ae(d2)], at("a6", -0.1), 0.35);

    // a6: the whole cipher
    const [, nr] = A.rounds[0];
    const t6 = title(sc, "AES-128, all rounds", "a6");
    const col = (x, ttl, steps, color, t) => {
      const h = L(sc, ttl, x, 165, 28, color, { weight: 700 });
      const els = [h];
      fadeIn(h, t, 0.3);
      steps.forEach((s, i) => {
        const nn = node(sc, x, 232 + i * 74, 290, 58, color, s, null, { size: 26 });
        showNode(nn, t + 0.1 + i * 0.12);
        els.push(...nn.els);
      });
      return els;
    };
    const c0 = col(280, "start", ["AddRoundKey"], K, at("a6", 0.3));
    const cm = col(800, `rounds 1 to ${nr - 1}`, ["SubBytes", "ShiftRows", "MixColumns", "AddRoundKey"], C.teal, at("a6", 0.7));
    const cl = col(1320, `round ${nr}`, ["SubBytes", "ShiftRows", "AddRoundKey"], CT, frac("a6", 0.26));
    const a01 = arrow(sc, 432, 232, 648, 232, C.dim, 3, 13), a12 = arrow(sc, 952, 232, 1168, 232, C.dim, 3, 13);
    drawArrow(a01, at("a6", 0.8), 0.3);
    drawArrow(a12, frac("a6", 0.28), 0.3);
    const noMix = L(sc, "no MixColumns", 1320, 460, 24, BAD, { weight: 600 });
    fadeIn(noMix, frac("a6", 0.38), 0.4);
    const ks = L(sc, `one key  →  key schedule  →  ${A.rk.length} round keys`, 800, 540, 30, K);
    fadeIn(ks, at("a6", 1.4), 0.4);
    const o1l = L(sc, "our code", 430, 640, 28, C.dim, { anchor: "right" }), o1v = M(sc, A.out, 460, 640, 34, CT, { anchor: "left", weight: 600 });
    const o2l = L(sc, "FIPS 197", 430, 705, 28, C.dim, { anchor: "right" }), o2v = M(sc, A.expected, 460, 705, 34, C.fg, { anchor: "left", weight: 600 });
    fadeIn([o1l, o1v], frac("a6", 0.5), 0.4);
    fadeIn([o2l, o2v], frac("a6", 0.68), 0.4);
    const ok = chip(sc, A.out === A.expected ? "✓ match" : "✗ differ", A.out === A.expected ? OK : BAD, { x: 1290, y: 672, size: 30 });
    fadeIn(ok, frac("a6", 0.8), 0.4);
    const lib = L(sc, `and ${A.checked} random blocks give the same result as the cryptography library`, 800, 790, 25, C.dim);
    fadeIn(lib, frac("a6", 0.88), 0.4);
    fadeOut([t6, ...c0, ...cm, ...cl, ...ae(a01), ...ae(a12), noMix, ks, o1l, o1v, o2l, o2v, ok, lib], at("a7", -0.1), 0.35);

    // a7: the avalanche
    title(sc, "One input bit changes", "a7");
    const BW = 56, bx = 800 - 8 * BW, by = 160;
    const sq = A.flips.map((f2, i) => rect(sc, bx + (i % 16) * BW + 3, by + Math.floor(i / 16) * BW + 3, BW - 6, BW - 6, C.grid, { rx: 6, sw: 2 }));
    show(sq, at("a7", 0.3), 0.4);
    const on = sq.filter((_, i) => A.flips[i]);
    tl.to(on, { fill: hexA(BAD, 0.8), stroke: BAD, duration: 0.2, stagger: 1.4 / on.length }, frac("a7", 0.22));
    const one = L(sc, `this flip: ${A.bits} of 128 ciphertext bits changed`, 800, 665, 30, BAD, { weight: 600 });
    const avg = L(sc, `average over all 128 single-bit flips: ${A.avg} of 128`, 800, 735, 38, C.fg, { weight: 700 });
    fadeIn(one, frac("a7", 0.45), 0.4);
    fadeIn(avg, frac("a7", 0.65), 0.4);
  }

  /* ---------------------------------------------------------------- 4 modes */
  function modes(sc, N) {
    const P = N.pic;
    // m1: ECB, one block at a time
    const t1 = title(sc, "A mode of operation", "m1");
    const g1 = [t1];
    const xs = [250, 525, 800, 1075, 1350];
    const msg = L(sc, "a long message, cut into blocks of 16 bytes", 800, 170, 28, C.dim);
    fadeIn(msg, frac("m1", 0.2), 0.4);
    g1.push(msg);
    xs.forEach((x, i) => {
      const p = node(sc, x, 260, 220, 80, PT, `block ${i + 1}`, null, { size: 26 });
      const e = node(sc, x, 440, 170, 90, K, "AES", "key K");
      const c = node(sc, x, 620, 220, 80, CT, `cipher ${i + 1}`, null, { size: 26 });
      showNode(p, frac("m1", 0.25) + i * 0.12);
      const u = arrow(sc, x, 302, x, 392, C.dim, 3, 12), d = arrow(sc, x, 488, x, 577, C.dim, 3, 12);
      drawArrow(u, frac("m1", 0.65) + i * 0.1, 0.3);
      showNode(e, frac("m1", 0.68) + i * 0.1);
      drawArrow(d, frac("m1", 0.75) + i * 0.1, 0.3);
      showNode(c, frac("m1", 0.8) + i * 0.1);
      g1.push(...p.els, ...e.els, ...c.els, ...ae(u), ...ae(d));
    });
    const ecbl = L(sc, "ECB: each block alone", 800, 740, 36, K, { weight: 700 });
    fadeIn(ecbl, frac("m1", 0.8), 0.4);
    g1.push(ecbl);
    fadeOut(g1, at("m2", -0.1), 0.35);

    const PX = 32, PW = P.w * PX, PH = P.h * PX;
    function picture(x, y, fillOf) {
      return P.rows.join("").split("").map((ch, i) => {
        const r = S(sc.svg, "rect", { x: x + (i % P.w) * PX + 1, y: y + Math.floor(i / P.w) * PX + 1, width: PX - 2, height: PX - 2, rx: 3 },
          { fill: fillOf(ch, i) });
        hide(r);
        return r;
      });
    }
    const plainFill = ch => (ch === "#" ? PT : hexA(C.grid, 0.45));

    // m2: the pattern stays
    const t2 = title(sc, "ECB keeps the pattern", "m2");
    const pl = picture(120, 220, plainFill);
    const ec = picture(840, 220, (_, i) => (P.ecb[i] ? CT : hexA(CT, 0.18)));
    const l1 = L(sc, "plaintext (toy picture)", 120 + PW / 2, 180, 28, PT, { weight: 600 });
    const l2 = L(sc, "ECB ciphertext", 840 + PW / 2, 180, 28, CT, { weight: 600 });
    fadeIn(l1, at("m2", 0.3), 0.4);
    show(pl, at("m2", 0.4), 0.5);
    fadeIn(l2, frac("m2", 0.4), 0.4);
    tl.to(ec, { autoAlpha: 1, duration: 0.15, stagger: 1.6 / ec.length }, frac("m2", 0.45));
    const d1 = L(sc, `${P.distinct.plain} different blocks`, 120 + PW / 2, 220 + PH + 40, 28, C.dim);
    const d2 = L(sc, `${P.distinct.ecb} different blocks`, 840 + PW / 2, 220 + PH + 40, 28, BAD, { weight: 600 });
    fadeIn([d1, d2], frac("m2", 0.7), 0.4);
    const hexes = M(sc, `every ■ block encrypts to ${P.ecb_hex[1]}…  ·  every empty block to ${P.ecb_hex[0]}…`, 800, 640, 26, C.fg);
    const note = L(sc, "each square stands for one block of 16 bytes", 800, 700, 24, C.dim);
    fadeIn(hexes, frac("m2", 0.75), 0.4);
    fadeIn(note, frac("m2", 0.8), 0.4);
    fadeOut([t2, ...pl, ...ec, l1, l2, d1, d2, hexes, note], at("m3", -0.1), 0.35);

    // m3: CTR
    const t3 = title(sc, "CTR mode", "m3");
    const g3 = [t3];
    [380, 800, 1220].forEach((x, i) => {
      const c = node(sc, x, 180, 320, 66, C.teal, `nonce ‖ counter ${i + 1}`, null, { size: 25 });
      const e = node(sc, x, 320, 190, 90, K, "AES", "key K");
      const ks = node(sc, x, 455, 260, 62, K, `keystream ${i + 1}`, null, { size: 24 });
      const op = L(sc, "⊕", x, 575, 58, C.fg);
      const pt = L(sc, `plaintext ${i + 1}`, x - 55, 575, 24, PT, { anchor: "right", weight: 600 });
      const ci = node(sc, x, 700, 260, 66, CT, `cipher ${i + 1}`, null, { size: 26 });
      const a1 = arrow(sc, x, 215, x, 272, C.dim, 3, 11), a2 = arrow(sc, x, 368, x, 421, C.dim, 3, 11),
        a3 = arrow(sc, x, 488, x, 545, C.dim, 3, 11), a4 = arrow(sc, x - 48, 575, x - 24, 575, PT, 3, 10),
        a5 = arrow(sc, x, 606, x, 664, C.dim, 3, 11);
      const o = i * 0.18;
      showNode(c, frac("m3", 0.1) + o);
      drawArrow(a1, frac("m3", 0.22) + o, 0.25);
      showNode(e, frac("m3", 0.26) + o);
      drawArrow(a2, frac("m3", 0.34) + o, 0.25);
      showNode(ks, frac("m3", 0.38) + o);
      drawArrow(a3, frac("m3", 0.6) + o, 0.25);
      fadeIn([pt, op], frac("m3", 0.64) + o, 0.3);
      drawArrow(a4, frac("m3", 0.66) + o, 0.2);
      drawArrow(a5, frac("m3", 0.74) + o, 0.25);
      showNode(ci, frac("m3", 0.78) + o);
      g3.push(...c.els, ...e.els, ...ks.els, op, pt, ...ci.els, ...ae(a1), ...ae(a2), ...ae(a3), ...ae(a4), ...ae(a5));
    });
    const dec = L(sc, "to decrypt: make the same keystream, and XOR again", 800, 815, 26, C.dim);
    fadeIn(dec, frac("m3", 0.88), 0.4);
    g3.push(dec);
    fadeOut(g3, at("m4", -0.1), 0.35);

    // m4: the shape is gone, but never repeat a counter
    title(sc, "The shape is gone", "m4");
    const pl2 = picture(120, 220, plainFill);
    const ct = picture(840, 220, (_, i) => hexA(C.yellow, 0.08 + 0.92 * P.ctr[i] / 255));
    const m1l = L(sc, "plaintext (toy picture)", 120 + PW / 2, 180, 28, PT, { weight: 600 });
    const m2l = L(sc, "CTR ciphertext", 840 + PW / 2, 180, 28, K, { weight: 600 });
    fadeIn([m1l, m2l], at("m4", 0.3), 0.4);
    show(pl2, at("m4", 0.3), 0.4);
    tl.to(ct, { autoAlpha: 1, duration: 0.15, stagger: 1.2 / ct.length }, at("m4", 0.5));
    const dd = L(sc, `${P.distinct.ctr} different blocks out of ${P.n}`, 840 + PW / 2, 220 + PH + 40, 28, OK, { weight: 600 });
    fadeIn(dd, frac("m4", 0.2), 0.4);
    const warn = chip(sc, "never repeat a counter value under one key", BAD, { x: 800, y: 650, size: 32 });
    const leak = M(sc, "same counter twice:   c1 ⊕ c2 = p1 ⊕ p2", 800, 750, 32, BAD);
    fadeIn(warn, frac("m4", 0.4), 0.4);
    fadeIn(leak, frac("m4", 0.7), 0.4);
  }

  /* ---------------------------------------------------------------- 5 AES-GCM */
  function gcm(sc, N) {
    const G = N.gcm, n = G.msg.length, X0 = 380, CW = 78, CH = 62;
    // g1: CTR does not detect a change
    const t1 = title(sc, "Hidden is not protected", "g1");
    const pm = row(sc, chars(G.msg), X0, 160, CW, CH, PT, { label: "message" });
    const sent = row(sc, hx(G.ctr), X0, 260, CW, CH, CT, { label: "CTR sends" });
    const bad = row(sc, hx(G.bad), X0, 420, CW, CH, CT, { label: "Bob receives" });
    showRowAt(pm, at("g1", 0.3));
    showRowAt(sent, frac("g1", 0.2));
    const fx = X0 + G.pos * CW + CW / 2;
    const flip = arrow(sc, fx, 330, fx, 413, BAD, 4, 14);
    const fl = L(sc, `Eve flips one bit:  ⊕ ${G.mask}`, fx + 20, 370, 26, BAD, { anchor: "left", weight: 600 });
    drawArrow(flip, frac("g1", 0.55), 0.4);
    fadeIn(fl, frac("g1", 0.57), 0.3, { dy: 0 });
    showRowAt(bad, frac("g1", 0.65));
    tl.to(bad.rects[G.pos], { stroke: BAD, fill: hexA(BAD, 0.4), strokeWidth: 4, duration: 0.3 }, frac("g1", 0.85));
    // g2: the result
    const got = row(sc, chars(G.bad_plain), X0, 520, CW, CH, PT, { label: "Bob decrypts" });
    showRowAt(got, at("g2", 0.4));
    tl.to([got.rects[G.pos], pm.rects[G.pos]], { stroke: BAD, fill: hexA(BAD, 0.4), strokeWidth: 4, duration: 0.3 }, frac("g2", 0.35));
    const pay = L(sc, `${G.paid}  →  ${G.got}`, 800, 670, 64, BAD, { font: "mono", weight: 700 });
    const noerr = L(sc, "no key needed, and no error appears", 800, 750, 30, C.dim);
    fadeIn(pay, frac("g2", 0.5), 0.4);
    fadeIn(noerr, frac("g2", 0.75), 0.4);
    fadeOut([t1, ...pm.all, ...sent.all, ...bad.all, ...got.all, ...ae(flip), fl, pay, noerr], at("g3", -0.1), 0.35);

    // g3: AES-GCM
    const t3 = title(sc, "AES-GCM", "g3");
    const hd = node(sc, 250, 250, 380, 100, C.teal, "header", `“${G.header}” (stays readable)`);
    const pt = node(sc, 250, 420, 380, 100, PT, "plaintext", `“${G.msg}”`);
    const box = node(sc, 760, 340, 300, 190, K, "AES-GCM", `key K + ${G.nonce_bits}-bit nonce`, { size: 34 });
    const o1 = node(sc, 1300, 210, 420, 90, C.teal, "header", "not encrypted");
    const o2 = node(sc, 1300, 340, 420, 90, CT, "ciphertext", `CTR mode · ${G.msg.length} bytes`);
    const o3 = node(sc, 1300, 470, 420, 90, OK, "tag", `${G.tag_bits} bits`);
    showNode(hd, at("g3", 0.3));
    showNode(pt, at("g3", 0.5));
    const i1 = arrow(sc, 443, 250, 607, 310, C.dim, 3, 12), i2 = arrow(sc, 443, 420, 607, 370, C.dim, 3, 12);
    drawArrow(i1, at("g3", 0.8), 0.3);
    drawArrow(i2, at("g3", 0.8), 0.3);
    showNode(box, at("g3", 1.0));
    const j1 = arrow(sc, 912, 300, 1087, 215, C.dim, 3, 12), j2 = arrow(sc, 912, 340, 1087, 340, C.dim, 3, 12), j3 = arrow(sc, 912, 380, 1087, 465, C.dim, 3, 12);
    drawArrow(j2, frac("g3", 0.3), 0.3);
    showNode(o2, frac("g3", 0.32));
    drawArrow(j1, frac("g3", 0.38), 0.3);
    showNode(o1, frac("g3", 0.4));
    drawArrow(j3, frac("g3", 0.46), 0.3);
    showNode(o3, frac("g3", 0.48));
    const tg = M(sc, `tag = ${G.tag}`, 800, 600, 32, OK);
    const only = L(sc, "without the key, nobody can make a correct tag (except by a very lucky guess)", 800, 660, 27, C.dim);
    fadeIn(tg, frac("g3", 0.55), 0.4);
    fadeIn(only, frac("g3", 0.7), 0.4);
    const top = [...hd.els, ...pt.els, ...box.els, ...o1.els, ...o2.els, ...o3.els, ...ae(i1), ...ae(i2), ...ae(j1), ...ae(j2), ...ae(j3), tg, only];
    fadeOut(top, at("g4", -0.1), 0.35);

    // g4: the receiver checks
    const rc = node(sc, 800, 220, 560, 110, K, "receiver: check the tag first", "header + ciphertext + tag + key", { size: 32 });
    showNode(rc, at("g4", 0.2));
    const k1 = arrow(sc, 660, 280, 430, 418, OK, 4, 15), k2 = arrow(sc, 940, 280, 1170, 418, BAD, 4, 15);
    drawArrow(k1, frac("g4", 0.2), 0.4);
    const good = node(sc, 400, 480, 520, 120, OK, "nothing changed", `plaintext: “${G.msg}”`, { size: 32, subSize: 24 });
    showNode(good, frac("g4", 0.25));
    drawArrow(k2, frac("g4", 0.45), 0.4);
    const rej = node(sc, 1200, 480, 520, 120, BAD, "one bit or the header changed", "REJECTED · no plaintext", { size: 30, subSize: 26 });
    showNode(rej, frac("g4", 0.52));
    const res = L(sc, "both cases ran in the example below: InvalidTag", 800, 650, 28, C.dim);
    fadeIn(res, frac("g4", 0.8), 0.4);
    fadeOut([t3, ...rc.els, ...good.els, ...rej.els, ...ae(k1), ...ae(k2), res], at("g5", -0.1), 0.35);

    // g5: the nonce
    const t5 = title(sc, "A new nonce each time", "g5");
    const lines = [["message 1", "nonce …001", OK, "✓"], ["message 2", "nonce …002", OK, "✓"], ["message 3", "nonce …002", BAD, "✗ repeated"]];
    const g5 = [t5];
    lines.forEach(([m, nn, col, mark], i) => {
      const y = 260 + i * 130, t = i < 2 ? frac("g5", 0.1) + i * 0.5 : frac("g5", 0.55);
      const a = chip(sc, m, PT, { x: 420, y, size: 32 });
      const b = chip(sc, nn, col, { x: 780, y, size: 32, font: "mono" });
      const c = L(sc, mark, 1060, y, 36, col, { anchor: "left", weight: 700 });
      fadeIn([a, b, c], t, 0.4);
      g5.push(a, b, c);
    });
    const destroy = L(sc, "a repeated nonce can destroy the security of GCM", 800, 700, 34, BAD, { weight: 600 });
    const src = L(sc, "NIST SP 800-38D: uniqueness of (key, nonce) is a requirement", 800, 765, 24, C.dim);
    fadeIn([destroy, src], frac("g5", 0.65), 0.4);
    g5.push(destroy, src);
    fadeOut(g5, at("g6", -0.1), 0.35);

    // g6: quantum margin (categories: NIST IR 8547)
    const t6 = title(sc, "And a quantum computer?", "g6");
    const hdr = [L(sc, "cipher", 560, 220, 28, C.dim), L(sc, "NIST security category", 1030, 220, 28, C.dim)];
    const hl = line(sc, 420, 255, 1220, 255, C.grid, 2);
    const cat = [["AES-128", "1"], ["AES-192", "3"], ["AES-256", "5"]].map(([a, c], i) => {
      const y = 310 + i * 80;
      return [L(sc, a, 560, y, 40, K, { weight: 700 }), M(sc, c, 1030, y, 40, C.fg, { weight: 600 })];
    });
    fadeIn(hdr, at("g6", 0.3), 0.4);
    draw(hl, at("g6", 0.4), 0.3);
    cat.forEach((rw, i) => fadeIn(rw, at("g6", 0.5) + i * 0.3, 0.4));
    const stays = chip(sc, "less margin, but AES stays in use", OK, { x: 800, y: 620, size: 36 });
    const four = L(sc, "episode 4: the search algorithm of Grover", 800, 720, 28, C.dim);
    fadeIn(stays, frac("g6", 0.35), 0.4);
    fadeIn(four, frac("g6", 0.7), 0.4);
    fadeOut([t6, ...hdr, hl, ...cat.flat(), stays, four], at("g7", -0.1), 0.35);

    // g7: the hand-off
    title(sc, "How to share the key?", "g7");
    const al = node(sc, 260, 340, 240, 120, PT, "Alice", "needs key K");
    const bo = node(sc, 1340, 340, 240, 120, PT, "Bob", "needs key K");
    const net = line(sc, 382, 340, 1218, 340, C.dim, 4, "14 10");
    const q = chip(sc, "K = ?", K, { x: 800, y: 215, size: 48 });
    const pub = L(sc, "a public network", 800, 305, 28, C.dim);
    const eve = node(sc, 800, 490, 220, 90, BAD, "Eve", "listens");
    const tap = line(sc, 800, 342, 800, 445, BAD, 3);
    showNode(al, at("g7", 0.2));
    showNode(bo, at("g7", 0.3));
    show(net, at("g7", 0.5), 0.4);
    fadeIn(pub, frac("g7", 0.3), 0.4);
    show(tap, frac("g7", 0.35), 0.3);
    showNode(eve, frac("g7", 0.35));
    fadeIn(q, frac("g7", 0.45), 0.4);
    const nx = DATA.series[1];
    const nr = rect(sc, 540, 620, 520, 170, LEVEL_COLOR[nx.level] || C.blue, { rx: 16, dash: "12 8" });
    const n1 = M(sc, `Next · Episode ${nx.n}`, 800, 668, 24, C.dim);
    const n2 = L(sc, nx.title, 800, 730, 40, C.fg, { weight: 700 });
    show(nr, frac("g7", 0.72), 0.4);
    fadeIn([n1, n2], frac("g7", 0.75), 0.4);
  }

  return { keys, xor, aes, modes, gcm };
})();
