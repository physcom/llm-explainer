/* Episode 7 - ML-DSA and SLH-DSA. Contract: OUTLINE.md. N = episodes/ep7.py nums(). */
SCENES_BY_EP.ep7 = (() => {
  const PK = C.teal, SEC = C.red, PUB = C.blue, OK = C.green, HI = C.yellow, BAD = C.red;
  const hide = els => gsap.set(els, { autoAlpha: 0 });
  const num = v => Math.round(v).toLocaleString("en-US");
  const neg = v => (v < 0 ? `−${Math.abs(v)}` : `${v}`);
  const vec = a => `[ ${a.map(neg).join(",  ")} ]`;
  const ms = v => (v >= 100 ? `${v.toFixed(0)} ms` : v >= 10 ? `${v.toFixed(1)} ms` : `${v.toFixed(2)} ms`);
  const ae = a => [a.line, a.tip];
  function L(sc, text, x, y, size, color, o = {}) { return H(sc, text, Object.assign({ x, y, size: size || 24, color: color || C.fg }, o)); }
  function title(sc, text, key) {
    const e = L(sc, text, 800, 72, 52, C.fg, { font: "serif", weight: 600 });
    write(e, at(key, 0.1), 1.0);
    return e;
  }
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
  /* a card: framed box with a heading and text rows; top-left (x, y) */
  function card(sc, x, y, w, h, color, head, rows = [], o = {}) {
    const r = rect(sc, x, y, w, h, color);
    const els = [r];
    if (head) els.push(L(sc, head, x + w / 2, y + 36, o.headSize || 28, color, { weight: 700 }));
    const body = rows.map((t, i) => L(sc, t, x + w / 2, y + (head ? 88 : 44) + i * (o.dy || 44), o.size || 24, C.fg, { font: o.font }));
    return { r, els: [...els, ...body], body };
  }
  const showCard = (c, t) => { show(c.r, t, 0.4); fadeIn(c.els.slice(1), t + 0.1, 0.4, { dy: 6, stagger: 0.08 }); };
  const note = (sc, text, key, y = 862) => { const e = L(sc, text, 800, y, 20, C.dim); fadeIn(e, at(key, 0.4), 0.5, { dy: 0 }); return e; };

  /* ---------------------------------------------------------------- 1 ML-DSA */
  function mldsa(sc, N) {
    const f = N.fs;
    // m1: a key exchange does not sign
    const a = card(sc, 330, 280, 420, 200, PK, "ML-KEM", ["two sides get", "one shared key"], { size: 28 });
    const b = card(sc, 850, 280, 420, 200, HI, "signature", ["who sent this?", "was it changed?"], { size: 28 });
    showCard(a, at("m1", 0.2));
    showCard(b, frac("m1", 0.45));
    const no = L(sc, "ML-KEM does not do this", 1060, 530, 28, BAD, { weight: 600 });
    fadeIn(no, frac("m1", 0.65), 0.4);
    fadeOut([...a.els, ...b.els, no], at("m2", 0), 0.4);

    // m2: the standard
    title(sc, "ML-DSA: sign, then reject", "m2");
    const fips = card(sc, 460, 300, 680, 240, PUB, "FIPS 204 · ML-DSA",
      ["Module-Lattice-Based Digital Signature Algorithm", "hard problems: MLWE and SelfTargetMSIS"], { size: 26 });
    showCard(fips, frac("m2", 0.2));
    fadeOut(fips.els, at("m3", 0), 0.3);

    // m3: keys
    const toy = note(sc, `TOY: vectors of 4 integers, not secure. Real ML-DSA uses polynomials with 256 coefficients; q = ${num(f.q)} in both.`, "m3");
    const pubC = card(sc, 60, 170, 520, 190, PUB, "public key",
      ["matrix A (4 × 4)  and  t", `t = [ ${f.t.slice(0, 2).map(num).join(", ")},`, `      ${f.t.slice(2).map(num).join(", ")} ]`], { size: 20, font: "mono", dy: 32 });
    const secC = card(sc, 60, 390, 520, 190, SEC, "private key",
      [`s1 = ${vec(f.s1)}`, `s2 = ${vec(f.s2)}`], { size: 26, font: "mono" });
    const rel = L(sc, "t = A·s1 + s2  (mod q)", 320, 630, 32, HI, { font: "serif", weight: 600 });
    showCard(pubC, at("m3", 0.3));
    fadeIn(rel, frac("m3", 0.3), 0.5);
    showCard(secC, frac("m3", 0.65));

    // m4, m5: the signer
    const steps = [
      ["1  random mask", "pick a fresh y"],
      ["2  commit", "w = A·y,  keep HighBits(w)"],
      ["3  challenge", "c = H(message, HighBits(w))"],
      ["4  answer", "z = y + c·s1"],
    ];
    const when = [at("m4", 0.3), frac("m4", 0.4), at("m5", 0.2), frac("m5", 0.6)];
    const flow = [];
    steps.forEach(([h, t], i) => {
      const y = 170 + i * 108;
      const r = rect(sc, 660, y, 880, 82, i === 3 ? HI : PK);
      const hh = L(sc, h, 700, y + 41, 28, i === 3 ? HI : PK, { anchor: "left", weight: 700 });
      const tt = L(sc, t, 1010, y + 41, 28, C.fg, { anchor: "left", font: "mono" });
      show(r, when[i], 0.3);
      fadeIn([hh, tt], when[i] + 0.1, 0.4, { dx: -10, dy: 0 });
      flow.push(r, hh, tt);
      if (i < 3) {
        const ar = arrow(sc, 1100, y + 84, 1100, y + 108, C.dim, 3, 10);
        drawArrow(ar, when[i + 1] - 0.2, 0.3);
        flow.push(...ae(ar));
      }
    });

    // m6: the checker
    const ver = card(sc, 660, 630, 880, 190, OK, "checker (public key only)",
      ["A·z − c·t  =  A·y − c·s2", "its high part gives the same c  ✓      z is small  ✓"], { size: 26, font: "mono", dy: 48 });
    show(ver.r, at("m6", 0.2), 0.4);
    fadeIn(ver.els.slice(1, 3), at("m6", 0.3), 0.4, { dy: 6 });
    fadeIn(ver.els[3], frac("m6", 0.55), 0.4, { dy: 6 });

    // m7: rejection
    const phaseA = [...pubC.els, ...secC.els, rel, ...flow, ...ver.els];
    fadeOut(phaseA, at("m7", 0), 0.4);
    const head = L(sc, `one toy signature: z must stay below ${f.limit}`, 800, 190, 32, C.fg, { weight: 600 });
    fadeIn(head, at("m7", 0.4), 0.4);
    const X0 = 560, SC = 0.7, lim = X0 + f.limit * SC;
    const limit = line(sc, lim, 240, lim, 560, BAD, 4, "10 8");
    const limL = L(sc, `limit ${f.limit}`, lim, 590, 24, BAD);
    draw(limit, at("m7", 0.6), 0.5);
    fadeIn(limL, at("m7", 0.8), 0.3, { dy: 0 });
    const bars = [head, limit, limL];
    f.log.forEach(([what, big], i) => {
      const y = 290 + i * 100, good = what === "accepted", col = good ? OK : BAD;
      const lab = L(sc, `attempt ${i + 1}`, 330, y, 28, C.fg, { anchor: "left" });
      const bar = rect(sc, X0, y - 22, big * SC, 44, col, { rx: 6, fill: hexA(col, 0.35) });
      const val = L(sc, `largest |z| = ${big}`, X0 + 20, y, 22, C.fg, { anchor: "left", font: "mono" });
      const res = L(sc, good ? "accept ✓" : "reject ✗", 1310, y, 28, col, { weight: 700 });
      const t = frac("m7", 0.18 + i * 0.17);
      fadeIn(lab, t, 0.3, { dy: 0 });
      show(bar, t + 0.2, 0.4);
      fadeIn(val, t + 0.3, 0.3, { dy: 0 });
      fadeIn(res, t + 0.6, 0.3, { dy: 0 });
      bars.push(lab, bar, val, res);
    });
    const fsa = chip(sc, "Fiat-Shamir with aborts", HI, { x: 800, y: 690, size: 34 });
    fadeIn(fsa, frac("m7", 0.78), 0.5);
    const mean = L(sc, `mean over 4,000 toy signatures: ${f.mean_attempts.toFixed(2)} attempts. The signer also tests the high part.`, 800, 770, 22, C.dim);
    fadeIn(mean, frac("m7", 0.85), 0.4, { dy: 0 });
    fadeOut([...bars, fsa, mean], at("m8", 0), 0.4);

    // m8: the leak
    const q = L(sc, "attacker: average z·c over 20,000 signatures, divide by the average of c²", 800, 200, 30, C.fg);
    fadeIn(q, at("m8", 0.3), 0.5);
    const cols = [720, 900, 1080, 1260];
    const rows = [
      ["real secret s1", f.s1.map(neg), SEC, 320, frac("m8", 0.12)],
      ["signer without the test", f.leak_open.map(v => neg(+v.toFixed(2))), BAD, 450, frac("m8", 0.3)],
      ["signer with rejection", f.leak_safe.map(v => neg(+v.toFixed(2))), OK, 580, frac("m8", 0.68)],
    ];
    rows.forEach(([name, vals, col, y, t]) => {
      const nm = L(sc, name, 200, y, 30, col, { anchor: "left", weight: 700 });
      fadeIn(nm, t, 0.3, { dy: 0 });
      vals.forEach((v, j) => {
        const r = rect(sc, cols[j] - 72, y - 40, 144, 80, col, { rx: 8 });
        const tx = L(sc, v, cols[j], y, 34, C.fg, { font: "mono", weight: 600 });
        show(r, t + j * 0.1, 0.3);
        fadeIn(tx, t + 0.1 + j * 0.1, 0.3, { dy: 4 });
      });
    });
    const r1 = L(sc, "rounds to s1: the secret is out", 990, 515, 24, BAD);
    const r2 = L(sc, "rounds to 0, 0, 0, 0: this attack learns nothing", 990, 645, 24, OK);
    fadeIn(r1, frac("m8", 0.5), 0.4);
    fadeIn(r2, frac("m8", 0.84), 0.4);
    const lim2 = L(sc, "one simple attack on a toy: it shows why the step exists, it is not a security proof", 800, 760, 22, C.dim);
    fadeIn(lim2, frac("m8", 0.86), 0.4, { dy: 0 });
    return toy;
  }

  /* ---------------------------------------------------------------- 2 Lamport */
  function lamport(sc, N) {
    const lp = N.lp;
    title(sc, "Sign with only a hash", "l1");
    const idea = chip(sc, "Lamport one-time signature · 1979", PK, { x: 800, y: 360, size: 34 });
    const only = L(sc, "needs: one hash function (here SHA-256)", 800, 450, 28, C.dim);
    fadeIn(idea, at("l1", 0.5), 0.5);
    fadeIn(only, frac("l1", 0.55), 0.5);
    fadeOut([idea, only], at("l2", 0), 0.3);

    // l2: two secrets per bit, publish hashes
    const X = i => 430 + i * 120;
    const bitL = L(sc, "digest bit", 330, 170, 24, C.dim, { anchor: "right" });
    const s0 = L(sc, "secret for 0", 330, 245, 24, SEC, { anchor: "right" });
    const s1 = L(sc, "secret for 1", 330, 325, 24, SEC, { anchor: "right" });
    const h0 = L(sc, "hash of secret 0", 330, 455, 24, PUB, { anchor: "right" });
    const h1 = L(sc, "hash of secret 1", 330, 535, 24, PUB, { anchor: "right" });
    fadeIn([bitL, s0, s1], at("l2", 0.3), 0.4, { dy: 0 });
    fadeIn([h0, h1], frac("l2", 0.6), 0.4, { dy: 0 });
    const idx = [], sec = [[], []], pubs = [], labels = [];
    for (let i = 0; i < 8; i++) {
      const n = L(sc, `${i + 1}`, X(i), 170, 24, C.dim, { font: "mono" });
      idx.push(n);
      [0, 1].forEach(b => {
        const r = rect(sc, X(i) - 48, 215 + b * 80, 96, 60, SEC, { rx: 8 });
        const t = L(sc, "••••", X(i), 245 + b * 80, 24, C.fg, { font: "mono" });
        sec[b].push({ r, t });
        const p = rect(sc, X(i) - 48, 425 + b * 80, 96, 60, PUB, { rx: 8 });
        const pt = L(sc, "H(•)", X(i), 455 + b * 80, 22, C.fg, { font: "mono" });
        pubs.push(p, pt);
        labels.push(r, t);
      });
    }
    const dots = L(sc, "… 256 columns", 1420, 350, 26, C.dim);
    fadeIn(idx, at("l2", 0.4), 0.3, { dy: 0, stagger: 0.05 });
    tl.to(labels, { autoAlpha: 1, duration: 0.25, stagger: 0.03 }, at("l2", 0.6));
    fadeIn(dots, at("l2", 1.2), 0.4);
    tl.to(pubs, { autoAlpha: 1, duration: 0.25, stagger: 0.02 }, frac("l2", 0.6));
    const pkl = L(sc, `public key: ${num(lp.pk_bytes)} bytes`, 800, 610, 30, PUB, { weight: 600 });
    fadeIn(pkl, frac("l2", 0.82), 0.4);

    // l3: open one per bit
    const msg = L(sc, `message “${lp.msg}”  →  SHA-256  →  ${lp.bits.join(" ")} …`, 800, 690, 30, HI, { font: "mono" });
    fadeIn(msg, at("l3", 0.3), 0.5);
    lp.bits.forEach((b, i) => {
      const cell = sec[b][i];
      tl.to(cell.r, { fill: hexA(HI, 0.45), stroke: HI, strokeWidth: 4, duration: 0.25 }, frac("l3", 0.2 + i * 0.035));
    });
    const sigl = L(sc, `signature = the 256 open secrets = ${num(lp.sig_bytes)} bytes`, 800, 755, 30, HI, { weight: 600 });
    fadeIn(sigl, frac("l3", 0.42), 0.4);
    const chk = L(sc, "checker: H(open secret) equals the published hash, for all 256 bits  ✓", 800, 820, 28, OK);
    fadeIn(chk, frac("l3", 0.68), 0.5);

    // l5: reuse
    const first = [bitL, s0, s1, h0, h1, ...idx, ...labels, ...pubs, dots, pkl, msg, sigl, chk];
    fadeOut(first, at("l5", 0), 0.4);
    const warn = chip(sc, "one key = one message", BAD, { x: 800, y: 160, size: 30 });
    fadeIn(warn, at("l5", 0.3), 0.4);
    const hdr = [L(sc, "messages signed", 430, 235, 24, C.dim), L(sc, "bits with BOTH secrets open", 800, 235, 24, C.dim),
      L(sc, "tries to forge, about", 1180, 235, 24, C.dim)];
    const hl = line(sc, 300, 262, 1300, 262, C.grid, 2);
    fadeIn(hdr, at("l5", 0.5), 0.4, { dy: 0 });
    draw(hl, at("l5", 0.6), 0.4);
    const rowEls = [];
    lp.rows.forEach((r, i) => {
      const y = 300 + i * 52;
      const hot = r.signed === lp.forged.after;
      const els = [
        L(sc, `${r.signed}`, 430, y, 28, hot ? HI : C.fg, { font: "mono", weight: 600 }),
        L(sc, `${r.both} of 256`, 800, y, 28, hot ? HI : C.fg, { font: "mono" }),
        L(sc, `2^${r.log2_tries}`, 1180, y, 28, r.log2_tries >= 100 ? OK : r.log2_tries >= 40 ? HI : BAD, { font: "mono", weight: 600 }),
      ];
      fadeIn(els, frac("l5", 0.25) + i * 0.4, 0.3, { dy: 4 });
      rowEls.push(...els);
    });

    // l6: the forgery
    const fr = rect(sc, 300, 322 + (lp.forged.after - 1) * 52 - 46, 1000, 48, HI, { rx: 8 });
    show(fr, at("l6", 0.2), 0.4);
    const fg = card(sc, 260, 730, 1080, 130, BAD, null, [
      `after ${lp.forged.after} signatures, ${num(lp.forged.tries)} tries:  “${lp.forged.msg}”`,
      "verify with the real public key:  True  ✗"], { size: 26, font: "mono", dy: 44 });
    showCard(fg, frac("l6", 0.4));
    const toy = note(sc, "TOY keys from a seeded generator (so the run repeats). The attack uses only public signatures.", "l2", 874);
    return toy;
  }

  /* ---------------------------------------------------------------- 3 Merkle */
  function merkle(sc, N) {
    const m = N.mk;
    title(sc, "One root for many keys", "k1");
    const X = i => 170 + i * 180;
    const Y = [620, 480, 340, 200];
    const pos = lv => m.levels[lv].map((_, i) => {
      const span = 2 ** lv;
      return (X(i * span) + X(i * span + span - 1)) / 2;
    });
    const nodes = m.levels.map((row, lv) => row.map((hx, i) => {
      const x = pos(lv)[i], y = Y[lv];
      const r = rect(sc, x - 68, y - 28, 136, 56, lv === 3 ? PUB : PK, { rx: 10 });
      const t = L(sc, hx + "…", x, y, 24, C.fg, { font: "mono" });
      return { r, t, x, y };
    }));
    const edges = [];
    for (let lv = 1; lv < 4; lv++) {
      nodes[lv].forEach((nd, i) => {
        edges.push({ lv, l: line(sc, nd.x, nd.y + 28, nodes[lv - 1][2 * i].x, nodes[lv - 1][2 * i].y - 28, C.grid, 3) });
        edges.push({ lv, l: line(sc, nd.x, nd.y + 28, nodes[lv - 1][2 * i + 1].x, nodes[lv - 1][2 * i + 1].y - 28, C.grid, 3) });
      });
    }
    const keys = nodes[0].map((nd, i) => L(sc, `one-time key ${i}`, nd.x, 690, 20, C.dim));
    // k1: many one-time keys
    fadeIn(keys, at("k1", 0.4), 0.3, { dy: 0, stagger: 0.12 });
    const many = chip(sc, "8 one-time keys  →  how do we publish only one public key?", PK, { x: 800, y: 420, size: 30 });
    fadeIn(many, at("k1", 1.2), 0.5);
    fadeOut(many, at("k2", 0), 0.3);
    // k2: hash level by level
    nodes[0].forEach((nd, i) => { show(nd.r, at("k2", 0.2 + i * 0.07), 0.3); show(nd.t, at("k2", 0.25 + i * 0.07), 0.3); });
    [1, 2, 3].forEach(lv => {
      const t = frac("k2", 0.3 + (lv - 1) * 0.22);
      edges.filter(e => e.lv === lv).forEach(e => draw(e.l, t, 0.4));
      nodes[lv].forEach(nd => { show(nd.r, t + 0.3, 0.3); show(nd.t, t + 0.35, 0.3); });
    });
    // k3: root = public key; one leaf plus its path
    const root = nodes[3][0];
    const rootL = L(sc, "root = public key, 32 bytes", root.x + 90, root.y, 28, PUB, { anchor: "left", weight: 700 });
    fadeIn(rootL, at("k3", 0.2), 0.4);
    const leaf = nodes[0][m.leaf];
    tl.to(leaf.r, { stroke: HI, fill: hexA(HI, 0.35), strokeWidth: 5, duration: 0.3 }, frac("k3", 0.35));
    const used = L(sc, `sign with leaf ${m.leaf}`, leaf.x, 730, 24, HI, { weight: 700 });
    fadeIn(used, frac("k3", 0.35), 0.3);
    m.siblings.forEach((j, lv) => {
      tl.to(nodes[lv][j].r, { stroke: OK, fill: hexA(OK, 0.35), strokeWidth: 5, duration: 0.3 }, frac("k3", 0.6 + lv * 0.1));
    });
    const sigl = L(sc, `signature = one-time signature + 3 neighbor hashes (green)`, 800, 780, 28, OK, { weight: 600 });
    const chk = L(sc, "checker: leaf + path → root again  →  equal to the public key ✓", 800, 830, 26, C.fg);
    fadeIn(sigl, frac("k3", 0.65), 0.4);
    fadeIn(chk, frac("k3", 0.85), 0.4);

    // k5: state
    fadeOut([used, sigl, chk], at("k5", 0), 0.3);
    m.siblings.forEach((j, lv) => {
      tl.to(nodes[lv][j].r, { stroke: PK, fill: hexA(PK, 0.08), strokeWidth: 2.5, duration: 0.3 }, at("k5", 0.1));
    });
    [0, 1, 2, 3, 4, 5].forEach((i, k) => {
      tl.to(nodes[0][i].r, { stroke: BAD, fill: hexA(BAD, 0.3), strokeWidth: 4, duration: 0.2 }, at("k5", 0.5 + k * 0.2));
    });
    const st = L(sc, "used leaves (red): the signer must record them, and never go back", 800, 745, 28, BAD, { weight: 600 });
    fadeIn(st, at("k5", 0.8), 0.4);
    const sch = chip(sc, "stateful hash-based signatures: LMS and XMSS · NIST SP 800-208", HI, { x: 800, y: 815, size: 28 });
    fadeIn(sch, frac("k5", 0.5), 0.5);
    note(sc, "TOY: each leaf is a label that stands for a one-time public key.", "k2", 874);
  }

  /* ---------------------------------------------------------------- 4 SLH-DSA */
  function slhdsa(sc, N) {
    const m = N.mk, R = Object.fromEntries(N.rows.map(r => [r.name, r]));
    title(sc, "SLH-DSA: a tree of trees", "s1");
    const was = card(sc, 340, 280, 390, 170, BAD, "stateful", ["remember used leaves"]);
    const now = card(sc, 870, 280, 390, 170, OK, "stateless", ["FIPS 205 · SLH-DSA"]);
    showCard(was, at("s1", 0.3));
    const x = [];
    showCard(now, frac("s1", 0.55));
    const ar = arrow(sc, 745, 365, 855, 365, C.dim, 5, 18);
    drawArrow(ar, frac("s1", 0.4), 0.5);
    fadeOut([...was.els, ...now.els, ...ae(ar), ...x], at("s2", 0), 0.4);

    // s2: very many few-time keys
    const sq = [];
    for (let i = 0; i < 44; i++) sq.push(rect(sc, 150 + i * 30, 440, 22, 40, PK, { rx: 4 }));
    const many = L(sc, "FORS key pairs: 2⁶³, 2⁶⁴, 2⁶⁶ or 2⁶⁸ (by parameter set)", 800, 360, 32, PK, { weight: 600 });
    const seed = chip(sc, "one secret seed", SEC, { x: 800, y: 220, size: 28 });
    const sar = arrow(sc, 800, 250, 800, 325, SEC, 4, 14);
    fadeIn(many, at("s2", 0.3), 0.5);
    tl.to(sq, { autoAlpha: 1, duration: 0.15, stagger: 0.02 }, at("s2", 0.6));
    fadeIn(seed, frac("s2", 0.3), 0.4);
    drawArrow(sar, frac("s2", 0.35), 0.4);
    const pick = sq[29];
    const dig = chip(sc, "message digest", HI, { x: 800, y: 610, size: 28 });
    const dar = arrow(sc, 860, 580, 1031, 488, HI, 4, 14);
    fadeIn(dig, frac("s2", 0.62), 0.4);
    drawArrow(dar, frac("s2", 0.7), 0.5);
    tl.to(pick, { fill: hexA(HI, 0.7), stroke: HI, duration: 0.3 }, frac("s2", 0.82));
    const few = L(sc, "few-time: a rare second use of one key does little harm", 800, 700, 26, C.dim);
    fadeIn(few, frac("s2", 0.85), 0.4);
    fadeOut([many, seed, ...ae(sar), ...sq, dig, ...ae(dar), few], at("s4", 0), 0.4);

    // s4: one tree is too large
    const big = S(sc.svg, "polygon", { points: "800,190 260,560 1340,560" }, { fill: hexA(BAD, 0.07), stroke: BAD, strokeWidth: 3, strokeDasharray: "12 8" });
    hide(big);
    const bigL = L(sc, `one tree of height 63 = about 9.2 × 10¹⁸ leaves`, 800, 430, 32, BAD, { weight: 700 });
    const bigS = L(sc, "key generation must hash every leaf: too much work", 800, 610, 28, C.dim);
    show(big, at("s4", 0.3), 0.6);
    fadeIn(bigL, at("s4", 0.6), 0.5);
    fadeIn(bigS, frac("s4", 0.35), 0.4);
    const hyper = chip(sc, "instead: a tree of trees, the hypertree", OK, { x: 800, y: 710, size: 32 });
    fadeIn(hyper, frac("s4", 0.65), 0.5);
    fadeOut([big, bigL, bigS, hyper], at("s5", 0), 0.4);

    // s5: seven layers
    const tri = (cx, top, col, fill = 0.1) => {
      const p = S(sc.svg, "polygon", { points: `${cx},${top} ${cx - 36},${top + 58} ${cx + 36},${top + 58}` },
        { fill: hexA(col, fill), stroke: col, strokeWidth: 3 });
      hide(p);
      return p;
    };
    const layers = m.slh[0].d, LY = i => 150 + i * 88;
    const chosen = [560, 620, 520, 640, 500, 600, 560];
    const all = [];
    for (let i = 0; i < layers; i++) {
      const cx = chosen[i];
      const t = frac("s5", 0.08 + i * 0.07);
      const side = i === 0 ? [] : [tri(cx - 190, LY(i), C.grid), tri(cx - 100, LY(i), C.grid), tri(cx + 100, LY(i), C.grid), tri(cx + 190, LY(i), C.grid)];
      const main = tri(cx, LY(i), PK, 0.35);
      show([main, ...side], t, 0.4);
      all.push(main, ...side);
      if (i < layers - 1) {
        const a2 = arrow(sc, cx, LY(i) + 60, chosen[i + 1], LY(i + 1) - 2, HI, 3, 10);
        drawArrow(a2, t + 0.2, 0.3);
        all.push(...ae(a2));
      }
    }
    const fx = rect(sc, 530, 775, 60, 34, HI, { rx: 6, fill: hexA(HI, 0.6) });
    const fa = arrow(sc, chosen[6], LY(6) + 60, 560, 773, HI, 3, 8);
    const fl = L(sc, "FORS key → signs the message digest", 610, 793, 24, HI, { anchor: "left" });
    drawArrow(fa, frac("s5", 0.68), 0.2);
    show(fx, frac("s5", 0.7), 0.3);
    fadeIn(fl, frac("s5", 0.72), 0.4, { dy: 0 });
    const cap = [
      L(sc, `128s: ${m.slh[0].d} layers`, 920, 240, 34, PK, { anchor: "left", weight: 700 }),
      L(sc, `each small tree has height ${m.slh[0].tree_h}`, 920, 295, 26, C.fg, { anchor: "left" }),
      L(sc, `total height ${m.slh[0].d} × ${m.slh[0].tree_h} = ${m.slh[0].h}`, 920, 340, 26, C.fg, { anchor: "left" }),
      L(sc, "a tree signs the roots of the trees below", 920, 420, 26, HI, { anchor: "left" }),
      L(sc, "top root = public key", 920, 470, 26, PUB, { anchor: "left" }),
      L(sc, "(not all trees are drawn)", 920, 520, 22, C.dim, { anchor: "left" }),
    ];
    fadeIn(cap.slice(0, 3), at("s5", 0.3), 0.4, { dy: 6, stagger: 0.15 });
    fadeIn(cap.slice(3), frac("s5", 0.45), 0.4, { dy: 6, stagger: 0.2 });
    fadeOut([...all, fx, ...ae(fa), fl, ...cap], at("s6", 0), 0.4);

    // s6: s against f
    const col = (xx, s, r, color, key, t) => {
      const c = card(sc, xx, 180, 600, 470, color, `SLH-DSA-${s.set}`, [
        `${s.d} layers × height ${s.tree_h}`,
        `leaf keys per signature: ${num(s.leaves_per_sig)}`,
        `signature: ${num(r.sig)} bytes`,
        `public key: ${r.pk} bytes`,
        `sign here: ${ms(r.sign)}`,
        `verify here: ${ms(r.verify)}`], { size: 28, dy: 62 });
      showCard(c, t);
      return c;
    };
    const cs = col(150, m.slh[0], R["SLH-DSA-128s"], PK, "s6", at("s6", 0.2));
    const cf = col(850, m.slh[1], R["SLH-DSA-128f"], HI, "s6", at("s6", 0.9));
    const why = L(sc, "more layers: smaller trees to build (faster), but each layer adds a signature (larger)", 800, 710, 26, C.fg);
    fadeIn(why, frac("s6", 0.55), 0.5);
    const mach = L(sc, "times: median on the build machine, liboqs", 800, 760, 22, C.dim);
    fadeIn(mach, frac("s6", 0.6), 0.4, { dy: 0 });
    fadeOut([...cs.els, ...cf.els, why, mach], at("s7", 0), 0.4);

    // s7: only the hash
    const h = card(sc, 220, 270, 520, 260, OK, "SLH-DSA", ["assumption:", "the hash function is hard to invert", "(and related hash properties)"], { size: 26 });
    const l = card(sc, 860, 270, 520, 260, PUB, "ML-DSA", ["assumption:", "module lattice problems", "are hard"], { size: 26 });
    showCard(h, at("s7", 0.2));
    showCard(l, frac("s7", 0.45));
    const bk = chip(sc, "a different assumption: a backup choice for signatures", HI, { x: 800, y: 640, size: 30 });
    fadeIn(bk, frac("s7", 0.65), 0.5);
  }

  /* ---------------------------------------------------------------- 5 choose */
  function choose(sc, N) {
    const R = Object.fromEntries(N.rows.map(r => [r.name, r]));
    title(sc, "Sizes and choice", "c1");
    const head = [
      L(sc, "scheme", 120, 160, 22, C.dim, { anchor: "left" }), L(sc, "signature", 420, 160, 22, C.dim, { anchor: "left" }),
      L(sc, "public key", 1240, 160, 22, C.dim, { anchor: "right" }), L(sc, "sign (here)", 1480, 160, 22, C.dim, { anchor: "right" })];
    fadeIn(head, at("c1", 0.3), 0.4, { dy: 0 });
    const order = [
      ["Ed25519", C.dim, at("c1", 0.8)], ["RSA-2048", C.dim, at("c1", 1.2)], ["RSA-3072", C.dim, at("c1", 1.5)],
      ["ML-DSA-44", PUB, at("c2", 0.2)], ["ML-DSA-65", PUB, at("c2", 0.6)], ["ML-DSA-87", PUB, at("c2", 1.0)],
      ["SLH-DSA-128s", PK, at("c3", 0.2)], ["SLH-DSA-128f", PK, at("c3", 0.7)]];
    const max = R["SLH-DSA-128f"].sig, W = 560;
    const table = [...head];
    const bars = {};
    order.forEach(([name, color, t], i) => {
      const r = R[name], y = 215 + i * 70;
      const w = Math.max(3, r.sig / max * W);
      const bar = rect(sc, 420, y - 20, w, 40, color, { rx: 5, sw: 1.5, fill: hexA(color, 0.4) });
      const els = [
        L(sc, name, 120, y, 28, C.fg, { anchor: "left", weight: 600 }),
        L(sc, `${num(r.sig)} B`, 420 + w + 14, y, 24, C.fg, { anchor: "left", font: "mono" }),
        L(sc, `${num(r.pk)} B`, 1240, y, 26, C.fg, { anchor: "right", font: "mono" }),
        L(sc, ms(r.sign), 1480, y, 26, name === "SLH-DSA-128s" ? BAD : C.fg, { anchor: "right", font: "mono" })];
      fadeIn(els, t, 0.35, { dx: -8, dy: 0 });
      show(bar, t + 0.1, 0.35);
      table.push(...els, bar);
      bars[name] = { bar, els };
    });
    const hl = (name, key, off) => tl.to(bars[name].bar, { strokeWidth: 5, stroke: HI, duration: 0.3, yoyo: true, repeat: 1 }, at(key, off));
    hl("Ed25519", "c1", 4);
    hl("ML-DSA-44", "c2", 3);
    hl("SLH-DSA-128s", "c3", 5);
    const mach = L(sc, "median on one Windows build machine · cryptography (Ed25519, RSA) and liboqs · not a benchmark", 800, 810, 22, C.dim);
    fadeIn(mach, at("c1", 1.0), 0.4, { dy: 0 });
    fadeOut([...table, mach], at("c4", 0), 0.4);

    // c4: the certificate chain
    const parts = [
      ["server certificate", "1 public key + 1 signature", 220],
      ["intermediate certificate", "1 public key + 1 signature", 640],
      ["handshake signature", "1 signature", 1060]];
    const chain = [];
    parts.forEach(([h, t, x], i) => {
      const c = card(sc, x - 60, 200, 380, 150, PUB, h, [t], { headSize: 26, size: 22 });
      showCard(c, at("c4", 0.3 + i * 0.5));
      chain.push(...c.els);
    });
    const sum = L(sc, "keys and signatures only: 2 public keys + 3 signatures", 800, 420, 28, C.fg);
    fadeIn(sum, frac("c4", 0.3), 0.4);
    const SC = 900 / N.chain["SLH-DSA-128s"];
    [["Ed25519", C.dim, 500, frac("c4", 0.45)], ["ML-DSA-44", PUB, 580, frac("c4", 0.65)], ["SLH-DSA-128s", PK, 660, frac("c4", 0.85)]]
      .forEach(([name, color, y, t]) => {
        const v = N.chain[name], w = Math.max(4, v * SC);
        const nm = L(sc, name, 320, y, 28, C.fg, { anchor: "right", weight: 600 });
        const bar = rect(sc, 350, y - 24, w, 48, color, { rx: 6, fill: hexA(color, 0.45) });
        const tx = L(sc, `${num(v)} bytes`, 350 + w + 18, y, 28, C.fg, { anchor: "left", font: "mono" });
        fadeIn(nm, t, 0.3, { dy: 0 });
        show(bar, t + 0.1, 0.4);
        fadeIn(tx, t + 0.3, 0.3, { dy: 0 });
        chain.push(nm, bar, tx);
      });
    const less = L(sc, "a real chain also carries names, extensions and often more signatures", 800, 750, 22, C.dim);
    fadeIn(less, frac("c4", 0.6), 0.4, { dy: 0 });
    fadeOut([...chain, sum, less], at("c5", 0), 0.4);

    // c5: the usual choice
    const a = card(sc, 230, 220, 540, 220, PUB, "usual choice: ML-DSA", ["small enough, fast to sign", "certificates, handshakes, code"], { size: 26 });
    const b = card(sc, 830, 220, 540, 220, PK, "consider SLH-DSA", ["roots with a long life", "that sign rarely"], { size: 26 });
    showCard(a, at("c5", 0.2));
    showCard(b, frac("c5", 0.4));
    const adv = L(sc, "a common engineering choice, not a rule from the standards", 800, 480, 22, C.dim);
    fadeIn(adv, frac("c5", 0.7), 0.4, { dy: 0 });

    // c6: FN-DSA
    const fn = card(sc, 380, 530, 840, 220, HI, "FN-DSA (from Falcon) · planned FIPS 206", [
      `Falcon-512 in liboqs: signature ${num(R["Falcon-512"].sig)} B, public key ${num(R["Falcon-512"].pk)} B`,
      "selected by NIST · no final standard found (read December 2026)"], { size: 25 });
    showCard(fn, at("c6", 0.2));
    fadeOut([...a.els, ...b.els, adv, ...fn.els], at("c7", 0), 0.4);

    // c7: hand-off
    const std = ["FIPS 203 · ML-KEM", "FIPS 204 · ML-DSA", "FIPS 205 · SLH-DSA"].map((t, i) => chip(sc, t, OK, { x: 800, y: 250, size: 30 }));
    rowLayout(std, 800, 36);
    fadeIn(std, at("c7", 0.2), 0.4, { stagger: 0.2 });
    const nx = card(sc, 460, 400, 680, 220, C.orange, "next · episode 8", ["Get ready to migrate", "find the old cryptography, then replace it"], { size: 30, dy: 52 });
    showCard(nx, frac("c7", 0.45));
  }

  return { mldsa, lamport, merkle, slhdsa, choose };
})();
