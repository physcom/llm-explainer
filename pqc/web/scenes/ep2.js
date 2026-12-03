/* Episode 2 - Two keys: RSA and ECC. Contract: OUTLINE.md. N = episodes/ep2.py nums(). */
SCENES_BY_EP.ep2 = (() => {
  const PUB = C.blue, SEC = C.yellow, BAD = C.red, OK = C.green;
  const hide = els => gsap.set(els, { autoAlpha: 0 });
  const ae = a => [a.line, a.tip];
  const kfmt = v => Math.round(v).toLocaleString("en-US");
  const pt = p => `(${p[0]}, ${p[1]})`;
  const SUP = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
  const sup = n => String(n).split("").map(d => SUP[d]).join("");
  function title(sc, text, key) {
    const e = H(sc, text, { y: 74, size: 52, font: "serif", weight: 600 });
    write(e, at(key, 0.1), 1.0);
    return e;
  }
  function L(sc, text, x, y, size, color, o = {}) { return H(sc, text, Object.assign({ x, y, size: size || 26, color: color || C.fg }, o)); }
  const M = (sc, text, x, y, size, color, o = {}) => L(sc, text, x, y, size, color, Object.assign({ font: "mono" }, o));
  function rect(sc, x, y, w, h, color, o = {}) {
    const r = S(sc.svg, "rect", { x, y, width: w, height: h, rx: o.rx ?? 14 },
      { fill: o.fill ?? hexA(color, 0.09), stroke: color, strokeWidth: o.sw ?? 2.5, strokeDasharray: o.dash || "" });
    hide(r);
    return r;
  }
  function line(sc, x1, y1, x2, y2, color, w = 3, dash = "") {
    const l = S(sc.svg, "line", { x1, y1, x2, y2 }, { stroke: color, strokeWidth: w, strokeDasharray: dash, strokeLinecap: "round" });
    hide(l);
    return l;
  }
  function dot(sc, x, y, r, color) {
    const c = S(sc.svg, "circle", { cx: x, cy: y, r }, { fill: color });
    hide(c);
    return c;
  }
  const appear = (els, t, d = 0.4) => fadeIn(els, t, d, { dy: 8 });
  /* a person card: rect + name; returns { els } */
  function person(sc, name, cx, cy, color, w = 230, h = 90) {
    const r = rect(sc, cx - w / 2, cy - h / 2, w, h, color);
    const t = L(sc, name, cx, cy, 32, color, { weight: 700 });
    return { r, t, els: [r, t], cx, cy };
  }
  /* a value that travels from (x1, y) to (x2, y) */
  function send(sc, text, x1, y, x2, t, d, color) {
    const c = chip(sc, text, color, { x: x1, y, size: 24, font: "mono" });
    show(c, t, 0.25);
    tl.to(c, { left: x2, duration: d, ease: "power1.inOut" }, t + 0.3);
    return c;
  }

  /* ---------------------------------------------------------------- 1 agree on a secret */
  function exchange(sc, N) {
    const D = N.dh;
    title(sc, "Agree on a secret", "x1");
    // x1: the open problem from episode 1
    const aes = chip(sc, "AES: one secret key", SEC, { x: 800, y: 330, size: 34 });
    const q = L(sc, "How do two people agree on it over a public network?", 800, 450, 32, C.dim);
    appear(aes, at("x1", 0.2));
    appear(q, frac("x1", 0.55));
    fadeOut([aes, q], at("x2", -0.2), 0.4);

    // x2: the three people, and two keys each
    const al = person(sc, "Alice", 250, 220, PUB), bo = person(sc, "Bob", 1350, 220, PUB);
    const ev = person(sc, "Eve", 800, 760, BAD);
    const net = line(sc, 380, 220, 1220, 220, C.grid, 5);
    const netL = L(sc, "public network", 800, 190, 22, C.dim);
    const tap = line(sc, 800, 224, 800, 712, BAD, 2.5, "7 9");
    const evL = L(sc, "reads every message", 800, 836, 24, BAD);
    appear(al.els, at("x2", 0.1)); appear(bo.els, at("x2", 0.4));
    draw(net, at("x2", 0.6), 0.8); appear(netL, at("x2", 1.0));
    appear([...ev.els, evL], frac("x2", 0.22));
    show(tap, frac("x2", 0.28), 0.5);
    const keys = [250, 1350].flatMap(x => [
      chip(sc, "public key · share", PUB, { x, y: 320, size: 23 }),
      chip(sc, "private key · keep", SEC, { x, y: 382, size: 23 })]);
    appear(keys, frac("x2", 0.62));
    fadeOut(keys, at("x3", -0.2), 0.4);
    tl.to(tap, { autoAlpha: 0, duration: 0.4 }, at("x3", -0.2));     // keep the centre clear

    // x3: the clock mod 23
    const cx = 800, cy = 475, R = 175;
    const face = S(sc.svg, "circle", { cx, cy, r: R }, { fill: C.stage, stroke: C.grid, strokeWidth: 4 });
    hide(face);
    const marks = [];
    for (let i = 0; i < D.p; i++) {
      const a = -Math.PI / 2 + i * 2 * Math.PI / D.p;
      marks.push(M(sc, String(i), cx + (R - 28) * Math.cos(a), cy + (R - 28) * Math.sin(a), 19, C.dim));
    }
    const ang = i => i * 360 / D.p;
    const hand = S(sc.svg, "line", { x1: cx, y1: cy, x2: cx, y2: cy - R + 56 }, { stroke: SEC, strokeWidth: 7, strokeLinecap: "round" });
    hide(hand);
    gsap.set(hand, { svgOrigin: `${cx} ${cy}`, rotation: ang(20) });
    const clockL = L(sc, `arithmetic mod ${D.p}: ${D.p - 1} + 1 = 0`, cx, cy + R + 40, 28, SEC);
    const clockEls = [face, ...marks, hand, clockL];
    show([face, hand, ...marks], at("x3", 0.1), 0.5);
    tl.to(hand, { rotation: ang(23), duration: 1.6, ease: "power1.inOut" }, frac("x3", 0.45));
    appear(clockL, frac("x3", 0.6));
    fadeOut(clockEls, at("x4", -0.2), 0.4);

    // x4: public values
    const pubv = chip(sc, `public:  p = ${D.p}   g = ${D.g}`, PUB, { x: 800, y: 300, size: 34, font: "mono" });
    const dhl = L(sc, "Diffie–Hellman, 1976", 800, 135, 26, C.dim);
    appear(dhl, at("x4", 0.2));
    appear(pubv, frac("x4", 0.5));

    // x5: secrets and public values cross the network
    const sa = M(sc, `secret a = ${D.a}`, 250, 330, 28, SEC), sb = M(sc, `secret b = ${D.b}`, 1350, 330, 28, SEC);
    const ca = M(sc, `${D.g}${sup(D.a)} mod ${D.p} = ${D.A}`, 250, 385, 28, PUB);
    const cb = M(sc, `${D.g}${sup(D.b)} mod ${D.p} = ${D.B}`, 1350, 385, 28, PUB);
    appear(sa, at("x5", 0.2));
    appear(ca, frac("x5", 0.25));
    const mA = send(sc, `A = ${D.A}`, 420, 440, 1150, frac("x5", 0.45), 1.2, PUB);
    appear(sb, frac("x5", 0.66));
    appear(cb, frac("x5", 0.76));
    const mB = send(sc, `B = ${D.B}`, 1180, 505, 450, frac("x5", 0.86), 1.2, PUB);

    // x6: the same secret on both sides
    const ka = M(sc, `${D.B}${sup(D.a)} mod ${D.p} = ${D.s}`, 250, 590, 30, OK, { weight: 600 });
    const kb = M(sc, `${D.A}${sup(D.b)} mod ${D.p} = ${D.s}`, 1350, 590, 30, OK, { weight: 600 });
    appear(ka, at("x6", 0.2));
    appear(kb, frac("x6", 0.4));
    const same = chip(sc, `shared secret: ${D.s}`, OK, { x: 800, y: 590, size: 34 });
    appear(same, frac("x6", 0.75));
    tl.to([pubv, mA, mB, same, ka, kb], { autoAlpha: 0, duration: 0.4 }, at("x7", -0.2));

    // x7: Eve must find a discrete logarithm
    const sees = M(sc, `Eve sees: p=${D.p}  g=${D.g}  A=${D.A}  B=${D.B}`, 800, 300, 28, BAD);
    const prob = M(sc, `find a with ${D.g}ᵃ mod ${D.p} = ${D.A}`, 800, 355, 30, C.fg);
    const th = [L(sc, "prime p", 660, 425, 22, C.dim), L(sc, "tries to find the secret", 920, 425, 22, C.dim)];
    const rows = D.searches.flatMap((r, i) => {
      const y = 472 + i * 46;
      return [M(sc, kfmt(r.p), 660, y, 27, C.fg), M(sc, kfmt(r.steps), 920, y, 27, BAD)];
    });
    const big = L(sc, "p with thousands of bits: no known classical method is fast enough", 800, 640, 26, SEC);
    appear(sees, at("x7", 0.2));
    appear(prob, frac("x7", 0.18));
    appear(th, frac("x7", 0.36));
    appear(rows, frac("x7", 0.4));
    appear(big, frac("x7", 0.68));
  }

  /* ---------------------------------------------------------------- 2 RSA */
  function rsa(sc, N) {
    const R = N.rsa;
    title(sc, "RSA", "r1");
    // r1: one key encrypts, the other decrypts
    const pk = chip(sc, "public key: encrypt", PUB, { x: 520, y: 165, size: 28 });
    const sk = chip(sc, "private key: decrypt", SEC, { x: 1080, y: 165, size: 28 });
    const yr = L(sc, "Rivest · Shamir · Adleman, 1978", 800, 120, 22, C.dim);
    appear(yr, at("r1", 0.3));
    appear(pk, frac("r1", 0.3));
    appear(sk, frac("r1", 0.65));

    // r2: primes and n
    const p = chip(sc, `p = ${R.p}`, SEC, { x: 330, y: 270, size: 32, font: "mono" });
    const q = chip(sc, `q = ${R.q}`, SEC, { x: 530, y: 270, size: 32, font: "mono" });
    const n = M(sc, `n = p × q = ${R.n}`, 920, 270, 34, PUB, { weight: 600 });
    const e = M(sc, `e = ${R.e}`, 1280, 270, 34, PUB, { weight: 600 });
    const secL = L(sc, "secret primes", 430, 322, 20, SEC), pubL = L(sc, "public", 1100, 322, 20, PUB);
    appear([p, q, secL], at("r2", 0.2));
    appear(n, frac("r2", 0.4));
    appear([e, pubL], frac("r2", 0.72));

    // r3: the private exponent
    const phi = M(sc, `(p − 1)(q − 1) = ${R.p - 1} × ${R.q - 1} = ${R.phi}`, 800, 385, 30, C.fg);
    const d = M(sc, `d = e⁻¹ mod ${R.phi} = ${R.d}`, 800, 435, 34, SEC, { weight: 600 });
    const chk = M(sc, `check: ${R.e} × ${R.d} mod ${R.phi} = ${(R.e * R.d) % R.phi}`, 800, 482, 24, C.dim);
    appear(phi, frac("r3", 0.35));
    appear(d, frac("r3", 0.62));
    appear(chk, frac("r3", 0.82));
    tl.to([phi, chk], { autoAlpha: 0, duration: 0.4 }, at("r4", -0.2));
    tl.to(d, { autoAlpha: 0, duration: 0.4 }, at("r4", -0.2));

    // r4: 65 -> 2790 -> 65
    const y = 450;
    const m1 = chip(sc, String(R.m), OK, { x: 260, y, size: 40, font: "mono" });
    const c = chip(sc, String(R.c), BAD, { x: 800, y, size: 40, font: "mono" });
    const m2 = chip(sc, String(R.m), OK, { x: 1340, y, size: 40, font: "mono" });
    const a1 = arrow(sc, 330, y, 720, y, PUB, 4), a2 = arrow(sc, 880, y, 1270, y, SEC, 4);
    const f1 = M(sc, `${R.m}${sup(R.e)} mod ${R.n}`, 525, y - 34, 26, PUB);
    const f2 = M(sc, `${R.c}ᵈ mod ${R.n},  d = ${R.d}`, 1075, y - 34, 26, SEC);
    const w = [L(sc, "message", 260, y + 60, 22, C.dim), L(sc, "ciphertext", 800, y + 60, 22, C.dim), L(sc, "message again", 1340, y + 60, 22, C.dim)];
    appear([m1, w[0]], at("r4", 0.2));
    drawArrow(a1, frac("r4", 0.2), 0.6); appear(f1, frac("r4", 0.2));
    appear([c, w[1]], frac("r4", 0.55));
    drawArrow(a2, frac("r4", 0.72), 0.6); appear(f2, frac("r4", 0.72));
    appear([m2, w[2]], frac("r4", 0.9));

    // r5: the attacker factors n: trial division by 3, 5, 7, ... 53
    const att = L(sc, `attacker: which odd number divides ${R.n}?`, 800, 570, 28, BAD);
    const tries = [];
    for (let i = 0; i < R.steps; i++) {
      const col = i % 13, row = Math.floor(i / 13);
      const v = 3 + 2 * i, x = 800 + (col - 6) * 76, yy = 628 + row * 58;
      const hit = v === Math.min(...R.found);
      const r = rect(sc, x - 31, yy - 23, 62, 46, hit ? BAD : C.grid, { rx: 8, sw: hit ? 4 : 2 });
      const t = M(sc, String(v), x, yy, 24, hit ? BAD : C.dim, { weight: hit ? 700 : 400 });
      tries.push([r, t]);
    }
    appear(att, at("r5", 0.2));
    const t0 = frac("r5", 0.3), t1 = frac("r5", 0.8);
    tries.forEach((g, i) => show(g, t0 + (t1 - t0) * i / R.steps, 0.15));
    const found = M(sc, `${R.n} = ${R.found[0]} × ${R.found[1]}   after ${R.steps} divisions → d = ${R.d}`, 800, 760, 30, BAD, { weight: 600 });
    appear(found, frac("r5", 0.82));
    fadeOut([att, ...tries.flat(), found, m1, m2, c, ...w, f1, f2, p, q, n, e, secL, pubL], at("r6", -0.2), 0.4);
    tl.to([...ae(a1), ...ae(a2)], { autoAlpha: 0, duration: 0.4 }, at("r6", -0.2));

    // r6: textbook form is deterministic; padding adds randomness
    const h1 = L(sc, "textbook RSA", 450, 300, 32, BAD, { weight: 600 });
    const h2 = L(sc, "RSA with OAEP padding", 1150, 300, 32, OK, { weight: 600 });
    const same = [0, 1].map(i => M(sc, `${R.m}  →  ${R.c}`, 450, 380 + i * 62, 34, C.fg));
    const rnd = [0, 1].map(i => M(sc, `message + random bytes ${i ? "B" : "A"}  →  ciphertext ${i ? "B" : "A"}`, 1150, 380 + i * 62, 28, C.fg));
    const e1 = L(sc, "equal in → equal out: an attacker can compare", 450, 520, 25, BAD);
    const e2 = L(sc, "equal in → different out", 1150, 520, 25, OK);
    const toy = L(sc, "toy numbers, not secure", 800, 640, 24, C.dim);
    appear([h1, ...same], at("r6", 0.2));
    appear(e1, frac("r6", 0.32));
    appear([h2, ...rnd, e2], frac("r6", 0.66));
    appear(toy, frac("r6", 0.8));
  }

  /* ---------------------------------------------------------------- 3 elliptic curves */
  function curve(sc, N) {
    const E = N.curve;
    title(sc, "Elliptic curves", "c1");
    // c1, c2: a smooth curve over ordinary numbers: y^2 = x^3 - 2x + 2 (an illustration)
    const f = x => x * x * x - 2 * x + 2;
    const X = x => 560 + x * 190, Y = y => 480 - y * 105;
    let root = -2.5;
    { let lo = -3, hi = -1; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (f(m) < 0) lo = m; else hi = m; } root = hi; }
    const XMAX = 2.15, up = [], dn = [];
    for (let i = 0; i <= 240; i++) {
      const s = i / 240, x = root + (XMAX - root) * s * s, y = Math.sqrt(Math.max(0, f(x)));
      up.push([X(x), Y(y)]); dn.push([X(x), Y(-y)]);
    }
    const path = S(sc.svg, "path", { d: pathD(up.slice().reverse().concat(dn)) }, { fill: "none", stroke: PUB, strokeWidth: 4.5 });
    hide(path);
    const axis = line(sc, X(-2.4), Y(0), X(2.2), Y(0), C.faint, 2);
    const eq = M(sc, "y² = x³ + ax + b", 1200, 250, 40, C.fg, { weight: 600 });
    const small = L(sc, "smaller keys than RSA", 1200, 320, 28, SEC);
    const ill = L(sc, "illustration over ordinary numbers", 560, 850, 20, C.dim);
    draw(path, at("c1", 0.2), 1.4);
    show(axis, at("c1", 0.2));
    appear([small, ill], frac("c1", 0.3));
    appear(eq, frac("c1", 0.65));

    // c2: P + Q
    const Px = -1.5, Py = Math.sqrt(f(Px)), Qx = 0, Qy = Math.sqrt(f(Qx));
    const m = (Qy - Py) / (Qx - Px), Rx = m * m - Px - Qx, Ry = Py + m * (Rx - Px);
    const dP = dot(sc, X(Px), Y(Py), 11, SEC), dQ = dot(sc, X(Qx), Y(Qy), 11, SEC);
    const dT = dot(sc, X(Rx), Y(Ry), 10, C.dim), dS = dot(sc, X(Rx), Y(-Ry), 12, OK);
    const lP = L(sc, "P", X(Px) - 8, Y(Py) - 36, 30, SEC, { weight: 700 });
    const lQ = L(sc, "Q", X(Qx), Y(Qy) - 36, 30, SEC, { weight: 700 });
    const lS = L(sc, "P + Q", X(Rx) + 62, Y(-Ry) + 14, 30, OK, { weight: 700 });
    const thru = line(sc, X(Px - 0.5), Y(Py - 0.5 * m), X(Rx + 0.45), Y(Ry + 0.45 * m), SEC, 3);
    const mir = line(sc, X(Rx), Y(Ry), X(Rx), Y(-Ry), OK, 3, "8 8");
    const steps = ["1  draw a line through P and Q", "2  find the third point on the curve", "3  mirror it: that is P + Q"]
      .map((s, i) => L(sc, s, 1000, 430 + i * 60, 28, C.fg, { anchor: "left" }));
    appear([dP, dQ, lP, lQ], at("c2", 0.2));
    draw(thru, frac("c2", 0.28), 0.7); appear(steps[0], frac("c2", 0.28));
    appear([dT, steps[1]], frac("c2", 0.55));
    show(mir, frac("c2", 0.78), 0.4); appear([dS, lS, steps[2]], frac("c2", 0.8));
    const smooth = [path, axis, eq, small, ill, dP, dQ, dT, dS, lP, lQ, lS, thru, mir, ...steps];
    fadeOut(smooth, at("c3", -0.2), 0.4);

    // c3: the same formulas mod 17: separate dots
    const GX = 150, GY = 800, ST = 39;
    const px = x => GX + x * ST, py = y => GY - y * ST;
    const grid = [];
    for (let i = 0; i < E.p; i++) {
      grid.push(line(sc, px(i), py(0), px(i), py(E.p - 1), C.faint, 1.2), line(sc, px(0), py(i), px(E.p - 1), py(i), C.faint, 1.2));
    }
    const ticks = [0, 4, 8, 12, 16].flatMap(i => [M(sc, String(i), px(i), py(0) + 28, 20, C.dim), M(sc, String(i), px(0) - 28, py(i), 20, C.dim)]);
    const dots = E.walk.map(p => dot(sc, px(p[0]), py(p[1]), 9, PUB));
    const mod = M(sc, `y² = x³ + ${E.a}x + ${E.b}   (mod ${E.p})`, 1130, 190, 34, C.fg, { weight: 600 });
    const toy = L(sc, "toy curve, not secure", 1130, 238, 22, C.dim);
    show(grid, at("c3", 0.1), 0.5);
    appear([mod, toy, ...ticks], at("c3", 0.3));
    tl.to(dots, { autoAlpha: 1, duration: 0.2, stagger: 0.08 }, frac("c3", 0.45));

    // c4: the walk G, 2G, 3G ...
    const labels = E.walk.map((p, i) => M(sc, i === 0 ? "G" : `${i + 1}G`, px(p[0]) + 22, py(p[1]) - 17, 18, SEC));
    const hops = E.walk.slice(1).map((p, i) => line(sc, px(E.walk[i][0]), py(E.walk[i][1]), px(p[0]), py(p[1]), SEC, 2));
    const t0 = frac("c4", 0.12), step = (dur("c4") * 0.68) / E.walk.length;
    E.walk.forEach((p, i) => {
      appear(labels[i], t0 + i * step, 0.2);
      tl.to(dots[i], { fill: SEC, duration: 0.2 }, t0 + i * step);
      if (i > 0) { show(hops[i - 1], t0 + i * step - step * 0.5, 0.15); tl.to(hops[i - 1], { autoAlpha: 0.15, duration: 0.8 }, t0 + i * step + step); }
    });
    const walkT = M(sc, `G = ${pt(E.walk[0])}   2G = ${pt(E.walk[1])}   3G = ${pt(E.walk[2])} …`, 1130, 320, 26, SEC);
    const zero = M(sc, `${E.walk.length} dots, then ${E.walk.length + 1}G = zero`, 1130, 368, 26, C.fg);
    appear(walkT, frac("c4", 0.3));
    appear(zero, frac("c4", 0.82));
    tl.to([...labels, ...hops], { autoAlpha: 0, duration: 0.4 }, at("c5", -0.2));
    tl.to(dots, { fill: hexA(PUB, 0.55), duration: 0.4 }, at("c5", -0.2));
    fadeOut([walkT, zero], at("c5", -0.2), 0.4);

    // c5, c6: key exchange on the curve
    const ring = (p, color, r) => {
      const o = S(sc.svg, "circle", { cx: px(p[0]), cy: py(p[1]), r }, { fill: "none", stroke: color, strokeWidth: 4 });
      hide(o);
      return o;
    };
    const rA = ring(E.pubA, PUB, 17), rB = ring(E.pubB, OK, 17), rK = ring(E.key, SEC, 22);
    const al = L(sc, "Alice", 950, 320, 30, PUB, { weight: 700 }), bo = L(sc, "Bob", 1310, 320, 30, OK, { weight: 700 });
    const a1 = M(sc, `secret ${E.sa}`, 950, 372, 26, SEC), b1 = M(sc, `secret ${E.sb}`, 1310, 372, 26, SEC);
    const a2 = M(sc, `${E.sa}G = ${pt(E.pubA)}`, 950, 420, 28, PUB), b2 = M(sc, `${E.sb}G = ${pt(E.pubB)}`, 1310, 420, 28, OK);
    appear([al, a1], at("c5", 0.2));
    appear([a2, rA], frac("c5", 0.3));
    appear([bo, b1], frac("c5", 0.6));
    appear([b2, rB], frac("c5", 0.75));
    const a3 = M(sc, `${E.sa} × ${pt(E.pubB)}`, 950, 500, 28, C.fg), b3 = M(sc, `${E.sb} × ${pt(E.pubA)}`, 1310, 500, 28, C.fg);
    const kk = chip(sc, `both get ${pt(E.key)}`, SEC, { x: 1130, y: 575, size: 32, font: "mono" });
    appear(a3, at("c6", 0.2));
    appear(b3, frac("c6", 0.3));
    appear([kk, rK], frac("c6", 0.72));
    fadeOut([al, bo, a1, b1, a2, b2, a3, b3, kk, rA, rB, rK], at("c7", -0.2), 0.4);

    // c7: double and add: 13 = 1101 in binary
    const chain = [["G", ""], ["2G", "double"], ["3G", "add G"], ["6G", "double"], ["12G", "double"], ["13G", "add G"]];
    const hd = M(sc, "13 = 1101 in binary", 1130, 300, 28, C.dim);
    const cs = chain.map(([name, op], i) => {
      const x = i < 3 ? 950 + i * 180 : 950 + (i - 3) * 180, y = i < 3 ? 390 : 500;
      const ch = chip(sc, name, i === chain.length - 1 ? SEC : PUB, { x, y, size: 30, font: "mono" });
      const o = op ? L(sc, op, x, y + 44, 20, C.dim) : null;
      return o ? [ch, o] : [ch];
    });
    const cnt = L(sc, `${E.ops13} point operations, not 12 additions`, 1130, 600, 28, OK, { weight: 600 });
    const back = L(sc, "way back (point → secret): hard on a large curve", 1130, 680, 26, BAD);
    appear(hd, at("c7", 0.2));
    cs.forEach((g, i) => appear(g, at("c7", 0.4) + i * dur("c7") * 0.07, 0.25));
    appear(cnt, frac("c7", 0.5));
    appear(back, frac("c7", 0.66));
  }

  /* ---------------------------------------------------------------- 4 real key sizes */
  function sizes(sc, N) {
    const Z = N.sizes, P = N.published;
    title(sc, "Real key sizes", "s1");
    // s1: comparable strength (NIST SP 800-57 table 2)
    const head = [L(sc, "security strength (bits)", 430, 190, 24, C.dim), L(sc, "RSA modulus (bits)", 800, 190, 24, C.dim),
      L(sc, "curve size (bits)", 1170, 190, 24, C.dim)];
    const hl = rect(sc, 240, 250 + 62 - 29, 1120, 58, SEC, { rx: 10 });
    const rows = P.strength.map((r, i) => {
      const y = 250 + i * 62;
      return [M(sc, String(r[0]), 430, y, 32, C.fg), M(sc, kfmt(r[1]), 800, y, 32, PUB), M(sc, r[2], 1170, y, 32, OK)];
    });
    const src = L(sc, "NIST SP 800-57 Part 1, table 2 (classical attackers)", 800, 515, 21, C.dim);
    appear(head, at("s1", 0.2));
    rows.forEach((r, i) => appear(r, at("s1", 0.5) + i * 0.15));
    appear(src, at("s1", 1.2));
    show(hl, frac("s1", 0.35), 0.4);
    const table = [...head, hl, ...rows.flat(), src];
    fadeOut(table, at("s2", -0.2), 0.4);

    // s2: bytes
    const bars = [["RSA-3072 modulus", Z.rsa_modulus, PUB], ["P-256 public point", Z.p256_point, OK], ["X25519 public key", Z.x25519, SEC]];
    const BX = 520, W = 760;
    const bh = L(sc, "public key bytes, near 128-bit strength", 800, 190, 28, C.fg);
    const bs = bars.map(([name, v, col], i) => {
      const y = 290 + i * 100, w = W * v / Z.rsa_modulus;
      const r = rect(sc, BX, y - 27, w, 54, col, { rx: 6, fill: hexA(col, 0.4) });
      const t = L(sc, name, BX - 24, y, 28, C.fg, { anchor: "right" });
      const n = M(sc, `${v} bytes`, BX + w + 20, y, 28, col, { anchor: "left", weight: 600 });
      return { r, els: [t, n] };
    });
    appear(bh, at("s2", 0.1));
    bs.forEach((b, i) => {
      const t = i === 0 ? at("s2", 0.3) : i === 1 ? at("s2", 1.0) : frac("s2", 0.6);
      gsap.set(b.r, { scaleX: 0, transformOrigin: "0% 50%" });
      show(b.r, t, 0.2);
      tl.to(b.r, { scaleX: 1, duration: 0.8, ease: "power2.out" }, t);
      appear(b.els, t + 0.3);
    });
    const bars_all = [bh, ...bs.flatMap(b => [b.r, ...b.els])];
    fadeOut(bars_all, at("s3", -0.2), 0.4);

    // s3: why: a shortcut for factoring, none known for good curves
    const l1 = rect(sc, 170, 220, 590, 300, PUB), r1 = rect(sc, 840, 220, 590, 300, OK);
    const lt = [L(sc, "factor a large number", 465, 275, 32, PUB, { weight: 700 }),
      L(sc, "clever methods exist", 465, 355, 28, C.fg), L(sc, "number field sieve", 465, 405, 28, C.dim),
      L(sc, "→ keys must be thousands of bits", 465, 470, 26, SEC)];
    const rt = [L(sc, "discrete log on a good curve", 1135, 275, 32, OK, { weight: 700 }),
      L(sc, "no known shortcut of that kind", 1135, 355, 28, C.fg), L(sc, "generic attack ≈ √(group size)", 1135, 405, 28, C.dim),
      L(sc, "→ 256 bits ≈ 2¹²⁸ steps", 1135, 470, 26, SEC)];
    show(l1, at("s3", 0.1)); appear(lt, frac("s3", 0.15));
    show(r1, frac("s3", 0.55)); appear(rt, frac("s3", 0.58));
    fadeOut([l1, r1, ...lt, ...rt], at("s4", -0.2), 0.4);

    // s4: agree on a key, then AES
    const y = 400;
    const b1 = box(sc, 300, y, 340, 150, PUB, "X25519", { sub: "agree: public key math" });
    const b2 = box(sc, 800, y, 300, 150, SEC, "AES key", { sub: "256 bits, via HKDF" });
    const b3 = box(sc, 1290, y, 340, 150, OK, "AES", { sub: "encrypt the data (episode 1)" });
    const a1 = arrow(sc, 475, y, 645, y, C.dim, 4), a2 = arrow(sc, 955, y, 1115, y, C.dim, 4);
    appear(b1.els, at("s4", 0.2));
    drawArrow(a1, frac("s4", 0.35), 0.5);
    appear(b2.els, frac("s4", 0.45));
    drawArrow(a2, frac("s4", 0.7), 0.5);
    appear(b3.els, frac("s4", 0.75));
    const both = chip(sc, "Alice key = Bob key  ✓   (ran in the build)", OK, { x: 800, y: 580, size: 28 });
    appear(both, frac("s4", 0.88));
  }

  /* ---------------------------------------------------------------- 5 the hard problems */
  function hard(sc, N) {
    const R = N.rsa, P = N.published, D = N.dh;
    title(sc, "The hard problems", "h1");
    // h1: three one-way problems
    const cards = [
      ["RSA", "p, q  →  n = p × q", "n  →  p, q"],
      ["Diffie–Hellman", "a  →  gᵃ mod p", "gᵃ mod p  →  a"],
      ["Elliptic curves", "k  →  kG", "kG  →  k"],
    ].map(([name, easy, hrd], i) => {
      const x = 320 + i * 480;
      const r = rect(sc, x - 215, 170, 430, 270, PUB);
      const t = L(sc, name, x, 215, 32, C.fg, { weight: 700 });
      const e1 = L(sc, "easy", x, 272, 22, OK), e2 = M(sc, easy, x, 310, 28, OK);
      const h1 = L(sc, "hard", x, 362, 22, BAD), h2 = M(sc, hrd, x, 400, 28, BAD);
      return { r, els: [t, e1, e2, h1, h2] };
    });
    cards.forEach((c, i) => {
      const t = [at("h1", 0.2), frac("h1", 0.28), frac("h1", 0.42)][i];
      show(c.r, t); appear(c.els, t + 0.1);
    });
    const all = cards.flatMap(c => [c.r, ...c.els]);

    // h2: small numbers fall fast
    const max = R.growth[R.growth.length - 1].steps;
    const gh = L(sc, "trial division, run in the build: divisions to factor n", 800, 490, 24, C.dim);
    const gr = R.growth.map((g, i) => {
      const y = 540 + i * 50, w = Math.max(6, 560 * Math.log10(g.steps) / Math.log10(max));
      const r = rect(sc, 500, y - 17, w, 34, BAD, { rx: 5, fill: hexA(BAD, 0.4) });
      const t = M(sc, `${g.n_bits}-bit n`, 480, y, 24, C.fg, { anchor: "right" });
      const n = M(sc, kfmt(g.steps), 500 + w + 18, y, 24, BAD, { anchor: "left" });
      return [r, t, n];
    });
    const lg = L(sc, "bar length: log scale", 800, 740, 18, C.dim);
    const rec = chip(sc, `${P.record_year} record: ${P.record_bits} bits factored (number field sieve)`, SEC, { x: 800, y: 805, size: 26 });
    appear(gh, at("h2", 0.1));
    gr.forEach((g, i) => appear(g, at("h2", 0.3) + i * 0.35));
    appear(lg, at("h2", 1.2));
    appear(rec, frac("h2", 0.62));
    const growthEls = [gh, ...gr.flat(), lg, rec];
    fadeOut(growthEls, at("h3", -0.2), 0.4);

    // h3: no proof; a quantum algorithm attacks all three
    const np = L(sc, "no proof that these problems are hard", 800, 540, 34, C.fg, { weight: 600 });
    const shor = chip(sc, "a large quantum computer + Shor's algorithm  →  all three  (episode 5)", C.purple, { x: 800, y: 660, size: 30 });
    appear(np, at("h3", 0.2));
    appear(shor, frac("h3", 0.45));
    const strikes = [0, 1, 2].map(i => line(sc, 320 + i * 480 - 150, 400, 320 + i * 480 + 150, 400, C.purple, 6));
    strikes.forEach((s, i) => draw(s, frac("h3", 0.7) + i * 0.2, 0.4));
    fadeOut([...all, np, shor], at("h4", -0.2), 0.4);
    tl.to(strikes, { autoAlpha: 0, duration: 0.4 }, at("h4", -0.2));

    // h4: man in the middle
    const al = person(sc, "Alice", 280, 400, PUB), ma = person(sc, "Mallory", 800, 400, BAD), bo = person(sc, "Bob", 1320, 400, PUB);
    const w1 = line(sc, 400, 400, 680, 400, BAD, 5), w2 = line(sc, 920, 400, 1200, 400, BAD, 5);
    const gap = L(sc, "no step proves who sent a public value", 800, 220, 32, SEC);
    const k1 = chip(sc, `key ${D.ka}`, BAD, { x: 540, y: 495, size: 28, font: "mono" });
    const k2 = chip(sc, `key ${D.kb}`, BAD, { x: 1060, y: 495, size: 28, font: "mono" });
    const see = L(sc, "two different keys: Mallory reads and can change everything", 800, 600, 28, BAD);
    appear(gap, at("h4", 0.2));
    appear([...al.els, ...bo.els], at("h4", 0.5));
    appear(ma.els, frac("h4", 0.55));
    draw(w1, frac("h4", 0.62), 0.5); draw(w2, frac("h4", 0.62), 0.5);
    appear([k1, k2], frac("h4", 0.75));
    appear(see, frac("h4", 0.85));
    fadeOut([...al.els, ...ma.els, ...bo.els, gap, k1, k2, see], at("h5", -0.2), 0.4);
    tl.to([w1, w2], { autoAlpha: 0, duration: 0.4 }, at("h5", -0.2));

    // h5: next episode
    const nx = L(sc, "Next: episode 3", 800, 340, 30, C.dim);
    const nt = L(sc, "Signatures, PKI and TLS", 800, 430, 60, C.fg, { font: "serif", weight: 600 });
    const np2 = chip(sc, "prove who is on the other side", OK, { x: 800, y: 540, size: 30 });
    appear(nx, at("h5", 0.1));
    write(nt, at("h5", 0.2), 1.0);
    appear(np2, frac("h5", 0.6));
  }

  return { exchange, rsa, curve, sizes, hard };
})();
