/* Episode 3 - Signatures, PKI and TLS. Contract: OUTLINE.md. N = episodes/ep3.py nums(). */
SCENES_BY_EP.ep3 = (() => {
  const PUB = C.blue, PRV = C.yellow, OK = C.green, BAD = C.red, PQ = C.teal, QC = C.purple;
  const hide = els => gsap.set(els, { autoAlpha: 0 });
  const ae = a => [a.line, a.tip];
  const comma = v => Math.round(v).toLocaleString("en-US");
  function title(sc, text, key) {
    const e = H(sc, text, { y: 78, size: 54, font: "serif", weight: 600 });
    write(e, at(key, 0.1), 1.0);
    return e;
  }
  function L(sc, text, x, y, size, color, o = {}) { return H(sc, text, Object.assign({ x, y, size: size || 24, color: color || C.fg }, o)); }
  function rect(sc, x, y, w, h, color, o = {}) {
    const r = S(sc.svg, "rect", { x, y, width: w, height: h, rx: o.rx ?? 12 },
      { fill: o.fill ?? hexA(color, 0.08), stroke: color, strokeWidth: o.sw ?? 2.5, strokeDasharray: o.dash || "" });
    hide(r);
    return r;
  }
  function line(sc, x1, y1, x2, y2, color, w = 2, dash = "") {
    const l = S(sc.svg, "line", { x1, y1, x2, y2 }, { stroke: color, strokeWidth: w, strokeDasharray: dash, strokeLinecap: "round" });
    hide(l);
    return l;
  }
  const toyNote = (sc, key) => { const c = chip(sc, "toy numbers · not secure", C.orange, { x: 1390, y: 150, size: 20 }); fadeIn(c, at(key, 0.3), 0.4); return c; };

  /* ---------------------------------------------------------------- 1 fingerprints */
  function hash(sc, N) {
    const h = N.hash;
    title(sc, "Fingerprints", "k1");
    // k1: who is on the other side?
    const you = box(sc, 300, 420, 220, 130, PUB, "you", { size: 34 });
    const them = box(sc, 1300, 420, 220, 130, C.dim, "?", { size: 60 });
    const wire = line(sc, 412, 420, 1188, 420, OK, 5);
    const key = chip(sc, "shared key agreed (episode 2)", OK, { x: 800, y: 370, size: 24 });
    const q = L(sc, "Who is on the other side?", 800, 620, 40, PRV, { font: "serif" });
    fadeIn(you.els, at("k1", 0.3), 0.4); fadeIn(them.els, at("k1", 0.5), 0.4);
    draw(wire, at("k1", 0.8), 0.8); fadeIn(key, at("k1", 1.4), 0.4);
    fadeIn(q, frac("k1", 0.6), 0.5);
    fadeOut([...you.els, ...them.els, wire, key, q], at("k2", 0), 0.4);
    // k2: two tools
    const t1 = box(sc, 520, 380, 460, 160, PRV, "1 · hash function", { size: 36, sub: "a fingerprint of a message" });
    const t2 = box(sc, 1080, 380, 460, 160, PUB, "2 · digital signature", { size: 36, sub: "who made it" });
    fadeIn(t1.els, frac("k2", 0.45), 0.5); fadeIn(t2.els, frac("k2", 0.2), 0.5);
    tl.to(t2.els, { opacity: 0.35, duration: 0.4 }, frac("k2", 0.7));
    fadeOut([...t1.els, ...t2.els], at("k3", 0), 0.4);
    // k3: any message -> 32 bytes
    const small = box(sc, 300, 270, 300, 80, C.dim, "a short message", { size: 26 });
    const big = box(sc, 300, 430, 300, 150, C.dim, "a very long file", { size: 26 });
    const fn = box(sc, 800, 360, 260, 150, PRV, "SHA-256", { size: 38 });
    const out = box(sc, 1300, 360, 320, 110, OK, `${h.size} bytes`, { size: 36, sub: "always" });
    const a1 = arrow(sc, 455, 270, 665, 335, C.dim, 4), a2 = arrow(sc, 455, 430, 665, 385, C.dim, 4), a3 = arrow(sc, 935, 360, 1135, 360, OK, 5);
    fadeIn(small.els, at("k3", 0.2), 0.4); fadeIn(big.els, at("k3", 0.5), 0.4); fadeIn(fn.els, at("k3", 0.8), 0.4);
    drawArrow(a1, at("k3", 1.1), 0.4); drawArrow(a2, at("k3", 1.3), 0.4);
    drawArrow(a3, frac("k3", 0.6), 0.5); fadeIn(out.els, frac("k3", 0.7), 0.4);
    fadeOut([...small.els, ...big.els, ...fn.els, ...out.els, ...ae(a1), ...ae(a2), ...ae(a3)], at("k4", 0), 0.4);
    // k4: two messages, one bit apart
    const msg = (text, y) => L(sc, text, 800, y, 40, C.fg, { font: "mono", weight: 600 });
    const m1 = msg(h.a, 220), m2 = msg(h.b, 345);
    const hx = s => `${s.slice(0, 32)} ${s.slice(32)}`;
    const d1 = L(sc, hx(h.ha), 800, 270, 22, OK, { font: "mono" });
    const d2 = L(sc, hx(h.hb), 800, 395, 22, BAD, { font: "mono" });
    fadeIn(m1, at("k4", 0.2), 0.4); fadeIn(m2, frac("k4", 0.3), 0.4);
    const one = chip(sc, `input bits that differ: ${h.in_bits}`, PRV, { x: 800, y: 152, size: 24 });
    fadeIn(one, frac("k4", 0.65), 0.4);
    fadeIn(d1, frac("k4", 0.8), 0.4); fadeIn(d2, frac("k4", 0.9), 0.4);
    // k5: 256 output bits, the differing ones light up
    const CW = 17, x0 = 800 - (64 * CW) / 2, y0 = 470;
    const cells = h.diff.map((d, i) => rect(sc, x0 + (i % 64) * CW, y0 + Math.floor(i / 64) * 30, CW - 4, 24, C.grid, { rx: 3, sw: 0, fill: hexA(C.grid, 0.55) }));
    tl.to(cells, { autoAlpha: 1, duration: 0.2, stagger: 0.002 }, at("k5", 0.1));
    const changed = cells.filter((_, i) => h.diff[i]);
    tl.to(changed, { fill: BAD, duration: 0.15, stagger: 0.008 }, at("k5", 0.9));
    const cnt = L(sc, "0", 800, 640, 40, BAD, { weight: 700 });
    show(cnt, at("k5", 0.9), 0.2);
    counter(cnt, at("k5", 0.9), 0, h.out_bits, 1.4, v => `${v.toFixed(0)} of 256 output bits changed`);
    const mean = chip(sc, `2,000 random one-bit flips: mean ${h.mean} (min ${h.low}, max ${h.high})`, C.dim, { x: 800, y: 740, size: 26 });
    fadeIn(mean, frac("k5", 0.6), 0.4);
    fadeOut([m1, m2, d1, d2, one, cnt, mean, ...cells], at("k6", 0), 0.4);
    // k6: three properties
    const props = [["hard to reverse", "fingerprint  ↛  message", PRV], ["no known collision", "two messages, one value: none found", PRV],
      ["so it stands for the message", "sign 32 bytes, not the whole file", OK]];
    props.forEach(([a, b, c], i) => {
      const bx = box(sc, 800, 260 + i * 170, 760, 130, c, a, { size: 34, sub: b, subSize: 22 });
      fadeIn(bx.els, frac("k6", [0.05, 0.35, 0.75][i]), 0.4);
    });
  }

  /* ---------------------------------------------------------------- 2 digital signatures */
  function sign(sc, N) {
    const t = N.toy;
    title(sc, "Digital signatures", "s1");
    // s1: the picture
    const msg = box(sc, 170, 300, 220, 100, C.dim, "message", { size: 28 });
    const sg = box(sc, 520, 300, 240, 100, PRV, "sign", { size: 32, sub: "private key d" });
    const sig = box(sc, 870, 300, 220, 100, C.fg, "signature", { size: 28 });
    const vf = box(sc, 1230, 300, 260, 100, PUB, "verify", { size: 32, sub: "public key (n, e)" });
    const res = L(sc, "yes / no", 1490, 300, 30, OK, { weight: 700 });
    const ar = [arrow(sc, 282, 300, 395, 300, C.dim, 4), arrow(sc, 645, 300, 755, 300, C.dim, 4), arrow(sc, 985, 300, 1095, 300, C.dim, 4), arrow(sc, 1362, 300, 1428, 300, C.dim, 4, 12)];
    const skip = S(sc.svg, "path", { d: "M170,352 C170,460 1230,460 1230,356" }, { fill: "none", stroke: C.dim, strokeWidth: 3, strokeDasharray: "8 6" });
    hide(skip);
    const skipL = L(sc, "the verifier also gets the message", 700, 452, 20, C.dim);
    fadeIn(msg.els, at("s1", 0.3), 0.4); fadeIn(sg.els, frac("s1", 0.35), 0.4); drawArrow(ar[0], frac("s1", 0.3), 0.3);
    drawArrow(ar[1], frac("s1", 0.5), 0.3); fadeIn(sig.els, frac("s1", 0.55), 0.4);
    fadeIn(vf.els, frac("s1", 0.68), 0.4); drawArrow(ar[2], frac("s1", 0.65), 0.3); show(skip, frac("s1", 0.75)); fadeIn(skipL, frac("s1", 0.75), 0.4);
    drawArrow(ar[3], frac("s1", 0.85), 0.3); fadeIn(res, frac("s1", 0.9), 0.3);
    const flow = [...msg.els, ...sg.els, ...sig.els, ...vf.els, res, skip, skipL, ...ar.flatMap(ae)];
    fadeOut(flow, at("s2", 0), 0.4);

    // s2-s5: the toy numbers
    const note = toyNote(sc, "s2");
    const keys = L(sc, `public: n = ${t.n} (= ${t.p} × ${t.q}), e = ${t.e}   private: d = ${t.d}`, 800, 190, 26, C.dim, { font: "mono" });
    fadeIn(keys, at("s2", 0.3), 0.4);
    const row = (y, label, formula, value, color) => {
      const a = L(sc, label, 180, y, 28, color, { anchor: "left", weight: 600 });
      const b = L(sc, formula, 480, y, 30, C.fg, { anchor: "left", font: "mono" });
      const v = chip(sc, value, color, { x: 1310, y, size: 36, font: "mono" });
      return { a, b, v, all: [a, b, v] };
    };
    const r1 = row(320, "hash", `h = SHA-256(message) mod ${t.n}`, `${t.h}`, C.fg);
    const r2 = row(430, "sign", `s = h^${t.d} mod ${t.n}`, `${t.s}`, PRV);
    const r3 = row(540, "verify", `s^${t.e} mod ${t.n}`, `${t.back}`, PUB);
    const m = L(sc, `message: "${t.msg}"`, 800, 240, 26, C.fg, { font: "mono" });
    fadeIn(m, at("s2", 0.5), 0.4);
    fadeIn([r1.a, r1.b], frac("s2", 0.35), 0.4); fadeIn(r1.v, frac("s2", 0.8), 0.4);
    fadeIn([r2.a, r2.b], at("s3", 0.2), 0.4); fadeIn(r2.v, frac("s3", 0.6), 0.4);
    fadeIn([r3.a, r3.b], at("s4", 0.2), 0.4); fadeIn(r3.v, frac("s4", 0.5), 0.4);
    const same = L(sc, `${t.back}  =  h  →  valid ✓`, 800, 650, 40, OK, { weight: 700 });
    fadeIn(same, frac("s4", 0.75), 0.4);
    // s5: changed message
    fadeOut(same, at("s5", 0), 0.3);
    swapText(m, at("s5", 0.3), `message: "${t.bad}"`);
    tl.to(m, { color: BAD, duration: 0.3 }, at("s5", 0.3));
    swapText(r1.v, frac("s5", 0.45), `${t.h_bad}`);
    tl.to(r1.v, { borderColor: BAD, backgroundColor: hexA(BAD, 0.18), duration: 0.3 }, frac("s5", 0.45));
    const bad = L(sc, `${t.back}  ≠  ${t.h_bad}  →  rejected ✗`, 800, 650, 40, BAD, { weight: 700 });
    fadeIn(bad, frac("s5", 0.75), 0.4);
    fadeOut([note, keys, m, bad, ...r1.all, ...r2.all, ...r3.all], at("s6", 0), 0.4);

    // s6: real schemes
    const a = box(sc, 450, 300, 600, 150, C.dim, "real RSA", { size: 34, sub: "padding + keys of thousands of bits", subSize: 22 });
    const b = box(sc, 1150, 300, 600, 150, PUB, "Ed25519", { size: 34, sub: `elliptic curve · signature ${N.ed.sig} bytes · public key ${N.ed.pub}`, subSize: 22 });
    fadeIn(a.els, at("s6", 0.2), 0.4); fadeIn(b.els, frac("s6", 0.45), 0.4);
    const hx = N.ed.hex;
    const s1 = L(sc, hx.slice(0, 64), 800, 490, 24, OK, { font: "mono" });
    const s2 = L(sc, hx.slice(64), 800, 530, 24, OK, { font: "mono" });
    fadeIn([s1, s2], frac("s6", 0.75), 0.4);
    fadeOut([...a.els, ...b.els, s1, s2], at("s7", 0), 0.4);
    // s7: what a valid signature proves
    const p1 = box(sc, 450, 400, 600, 190, OK, "not changed", { size: 34, sub: "this exact message", subSize: 24 });
    const p2 = box(sc, 1150, 400, 600, 190, OK, "made by the key holder", { size: 34, sub: "the holder of the private key", subSize: 24 });
    fadeIn(p1.els, frac("s7", 0.55), 0.4); fadeIn(p2.els, frac("s7", 0.15), 0.4);
    const but = L(sc, "It does not say who that holder is.", 800, 620, 32, PRV, { font: "serif" });
    fadeIn(but, frac("s7", 0.85), 0.4);
  }

  /* ---------------------------------------------------------------- 3 certificates and PKI */
  function pki(sc, N) {
    title(sc, "Certificates and PKI", "p1");
    // p1: the attacker in the middle
    const you = box(sc, 240, 380, 240, 120, PUB, "you", { size: 34 });
    const bad = box(sc, 800, 380, 300, 120, BAD, "attacker", { size: 34, sub: "in the middle" });
    const bank = box(sc, 1360, 380, 240, 120, C.dim, "your bank", { size: 32 });
    const a1 = arrow(sc, 645, 380, 365, 380, BAD, 4), a2 = line(sc, 952, 380, 1238, 380, C.grid, 4, "10 8");
    const lie = chip(sc, "“I am your bank. Here is my public key.”", BAD, { x: 800, y: 560, size: 28 });
    fadeIn(you.els, at("p1", 0.2), 0.4); fadeIn(bank.els, at("p1", 0.3), 0.4);
    fadeIn(bad.els, frac("p1", 0.35), 0.4); show(a2, frac("p1", 0.4)); drawArrow(a1, frac("p1", 0.55), 0.6); fadeIn(lie, frac("p1", 0.65), 0.4);
    fadeOut([...you.els, ...bad.els, ...bank.els, ...ae(a1), a2, lie], at("p2", 0), 0.4);

    // p2: one certificate
    const leaf = N.certs[2];
    const card = rect(sc, 400, 190, 800, 470, C.fg);
    const head = L(sc, "certificate", 800, 232, 32, C.dim, { weight: 700 });
    const fields = [["name", leaf.subject], ["public key", "ECDSA P-256"], ["end date", leaf.until], ["issuer", leaf.issuer]];
    const f = fields.map(([k, v], i) => [L(sc, k, 450, 305 + i * 62, 28, C.dim, { anchor: "left" }), L(sc, v, 680, 305 + i * 62, 28, C.fg, { anchor: "left", font: "mono" })]);
    const sl = line(sc, 440, 550, 1160, 550, C.grid, 2);
    const sig = chip(sc, "signature of the issuer over all fields", PRV, { x: 800, y: 604, size: 26 });
    show(card, at("p2", 0.1), 0.4); fadeIn(head, at("p2", 0.2), 0.4);
    f.forEach((r, i) => fadeIn(r, at("p2", 0.4 + i * 0.35), 0.4));
    draw(sl, frac("p2", 0.65), 0.4); fadeIn(sig, frac("p2", 0.72), 0.4);
    const certAll = [card, head, ...f.flat(), sl, sig];
    fadeOut(certAll, at("p3", 0), 0.4);

    // p3: the chain
    const ys = [220, 420, 620], cols = [OK, PUB, C.fg], role = ["root authority", "intermediate authority", "server"];
    const boxes = N.certs.map((c, i) => box(sc, 560, ys[i], 640, 120, cols[i], c.subject, { size: 30, sub: `${role[i]} · valid to ${c.until}`, subSize: 21 }));
    const down = [arrow(sc, 560, 283, 560, 357, PRV, 5), arrow(sc, 560, 483, 560, 557, PRV, 5)];
    const dl = [L(sc, "signs", 590, 320, 24, PRV, { anchor: "left" }), L(sc, "signs", 590, 520, 24, PRV, { anchor: "left" })];
    const store = rect(sc, 940, 160, 480, 120, OK, { dash: "10 8" });
    const storeL = [L(sc, "your trust store", 1180, 200, 28, OK, { weight: 700 }), L(sc, "root authorities you trust", 1180, 240, 22, C.dim)];
    const sa = arrow(sc, 938, 220, 886, 220, OK, 4, 12);
    show(store, at("p3", 0.2)); fadeIn(storeL, at("p3", 0.3), 0.4);
    fadeIn(boxes[0].els, frac("p3", 0.25), 0.4); drawArrow(sa, frac("p3", 0.3), 0.3);
    drawArrow(down[0], frac("p3", 0.45), 0.4); fadeIn([...boxes[1].els, dl[0]], frac("p3", 0.5), 0.4);
    drawArrow(down[1], frac("p3", 0.72), 0.4); fadeIn([...boxes[2].els, dl[1]], frac("p3", 0.78), 0.4);
    // p4: verify upward
    const up = [[620, "verify with the intermediate key"], [420, "verify with the root key"], [325, "is this root in the trust store?"]];
    const upl = up.map(([y, s], i) => chip(sc, `${i + 1}  ${s}`, i === 2 ? OK : PUB, { x: 1180, y, size: 24 }));
    fadeIn(upl[0], at("p4", 0.4), 0.4); pulse(boxes[2].r, at("p4", 0.4), 1.04);
    fadeIn(upl[1], frac("p4", 0.35), 0.4); pulse(boxes[1].r, frac("p4", 0.35), 1.04);
    pulse(store, frac("p4", 0.75), 1.04);
    fadeIn(upl[2], frac("p4", 0.7), 0.4); pulse(boxes[0].r, frac("p4", 0.7), 1.04);
    const chainAll = [...boxes.flatMap(b => b.els), ...down.flatMap(ae), ...dl, store, ...storeL, ...ae(sa), ...upl];
    fadeOut(chainAll, at("p5", 0), 0.4);

    // p5: the six cases from the run
    const note = L(sc, "result of the Python X.509 verifier at a fixed date", 800, 170, 24, C.dim);
    fadeIn(note, at("p5", 0.2), 0.4);
    const rows = N.cases.map((c, i) => {
      const y = 245 + i * 80, good = c.result.startsWith("trusted");
      const r = rect(sc, 250, y - 32, 1100, 64, good ? OK : BAD, { rx: 10, sw: 2 });
      const a = L(sc, c.case, 290, y, 28, C.fg, { anchor: "left" });
      const b = L(sc, good ? "trusted ✓" : "REJECTED ✗", 1310, y, 28, good ? OK : BAD, { anchor: "right", weight: 700 });
      return [r, a, b];
    });
    const showRow = (i, t) => { show(rows[i][0], t, 0.3); fadeIn(rows[i].slice(1), t, 0.3); };
    showRow(0, at("p5", 0.4));
    rows.slice(1).forEach((_, i) => showRow(i + 1, frac("p5", 0.35) + i * 0.4));
    fadeOut([note, ...rows.flat()], at("p6", 0), 0.4);

    // p6: PKI
    const rv = chip(sc, "revoke: cancel a certificate before its end date", BAD, { x: 800, y: 260, size: 30 });
    fadeIn(rv, at("p6", 0.2), 0.4);
    const parts = ["authorities", "certificates", "trust stores", "revocation", "rules"];
    const ps = parts.map(p => chip(sc, p, PUB, { x: 800, y: 420, size: 30 }));
    rowLayout(ps, 800, 22);
    ps.forEach((c, i) => fadeIn(c, frac("p6", 0.35 + i * 0.07), 0.3));
    const pk = L(sc, "Public Key Infrastructure (PKI)", 800, 560, 52, C.fg, { font: "serif", weight: 600 });
    fadeIn(pk, frac("p6", 0.7), 0.5);
  }

  /* ---------------------------------------------------------------- 4 the TLS 1.3 handshake */
  function tls(sc, N) {
    const T = N.tls, CX = 260, SX = 1340;
    title(sc, "The TLS 1.3 handshake", "t1");
    const cl = box(sc, CX, 170, 240, 70, PUB, "client", { size: 30 });
    const sv = box(sc, SX, 170, 240, 70, OK, "server", { size: 30 });
    const v1 = line(sc, CX, 208, CX, 840, C.grid, 3), v2 = line(sc, SX, 208, SX, 840, C.grid, 3);
    fadeIn([...cl.els, ...sv.els], at("t1", 0.3), 0.4); draw(v1, at("t1", 0.6), 0.8); draw(v2, at("t1", 0.6), 0.8);
    const https = chip(sc, "HTTPS = HTTP inside TLS", C.dim, { x: 800, y: 500, size: 28 });
    fadeIn(https, frac("t1", 0.5), 0.4); fadeOut(https, at("t2", 0), 0.3);
    /* a message arrow with its label above; dir 1: client -> server */
    const msg = (y, dir, name, detail, color) => {
      const a = dir > 0 ? arrow(sc, CX + 10, y, SX - 10, y, color, 4) : arrow(sc, SX - 10, y, CX + 10, y, color, 4);
      const n = L(sc, name, 800, y - 26, 28, color, { weight: 700 });
      const d = detail ? L(sc, detail, 800, y + 25, 21, C.dim) : null;
      return { a, n, d, all: [...ae(a), n, d].filter(Boolean) };
    };
    const send = (m, t) => { drawArrow(m.a, t, 0.7); fadeIn([m.n, m.d].filter(Boolean), t + 0.3, 0.4, { dy: 6 }); };
    const m1 = msg(270, 1, "ClientHello  (not encrypted)", "supported groups + key shares", C.fg);
    const m2 = msg(370, -1, "ServerHello  (not encrypted)", "one selected group + the server share", C.fg);
    const m3 = msg(500, -1, "🔒 Certificate chain + CertificateVerify + Finished", "CertificateVerify = a signature over the handshake so far", PRV);
    const m4 = msg(610, 1, "🔒 Finished", "the client confirms the same handshake", PRV);
    const m5 = msg(740, 1, "🔒 application data", `cipher of this run: ${T.cipher}`, OK);
    send(m1, at("t2", 0.2));
    send(m2, at("t3", 0.2));
    const sk = [CX + 5, SX - 5].map(x => chip(sc, "shared secret", PQ, { x, y: 428, size: 21 }));
    fadeIn(sk, frac("t3", 0.65), 0.4);
    send(m3, at("t4", 0.2));
    const proof = chip(sc, "proof: I hold the private key", PRV, { x: 1340, y: 560, size: 20 });
    fadeIn(proof, frac("t4", 0.65), 0.4);
    fadeOut(proof, at("t5", 0), 0.3);
    send(m4, at("t5", 0.2));
    const dk = [CX + 5, SX - 5].map(x => chip(sc, "traffic keys", OK, { x, y: 678, size: 21 }));
    fadeIn(dk, at("t5", 0.8), 0.4);
    send(m5, frac("t5", 0.5));
    const seqAll = [...cl.els, ...sv.els, v1, v2, ...m1.all, ...m2.all, ...m3.all, ...m4.all, ...m5.all, ...sk, ...dk];
    fadeOut(seqAll, at("t6", 0), 0.5);

    // t6: the real run
    const run = L(sc, `our run: ${T.openssl} · ${T.version} · in memory, no network`, 800, 170, 24, C.dim);
    fadeIn(run, at("t6", 0.3), 0.4);
    const sup = T.supported.map((g, i) => chip(sc, g, i === 0 ? PQ : C.dim, { x: 800, y: 250, size: 24, font: "mono" }));
    rowLayout(sup, 800, 18);
    const supL = L(sc, "first groups the client supports", 800, 205, 20, C.dim);
    fadeIn(supL, at("t6", 0.4), 0.3); sup.forEach((c, i) => fadeIn(c, at("t6", 0.5 + i * 0.15), 0.3));
    const pick = chip(sc, `selected: ${T.server[0]}`, PQ, { x: 800, y: 340, size: 32, font: "mono" });
    fadeIn(pick, frac("t6", 0.4), 0.4);
    const h1 = box(sc, 560, 460, 420, 100, PUB, "X25519", { size: 34, sub: "elliptic curve (classical)" });
    const plus = L(sc, "+", 800, 460, 56, C.fg);
    const h2 = box(sc, 1040, 460, 420, 100, PQ, "ML-KEM-768", { size: 34, sub: "post-quantum (episode 6)" });
    fadeIn(h1.els, frac("t6", 0.65), 0.4); fadeIn(plus, frac("t6", 0.7), 0.3); fadeIn(h2.els, frac("t6", 0.8), 0.4);
    // t7: share sizes as bars
    fadeOut([supL, ...sup, ...h1.els, plus, ...h2.els], at("t7", 0), 0.4);
    const cs = T.shares[0][1], ss = T.server[1], xs = T.shares[1][1];
    const bars = [["hybrid, client share", cs, PQ], ["hybrid, server share", ss, PQ], ["X25519 share (classical)", xs, PUB]];
    const BX = 560, BW = 760;
    const g = bars.map(([lab, v, c], i) => {
      const y = 460 + i * 100;
      const w = Math.max(6, v / cs * BW);
      const r = rect(sc, BX, y - 28, w, 56, c, { rx: 6, fill: hexA(c, 0.35) });
      const a = L(sc, lab, BX - 20, y, 26, C.fg, { anchor: "right" });
      const b = L(sc, `${comma(v)} bytes`, BX + w + 20, y, 28, c, { anchor: "left", weight: 700, font: "mono" });
      return [r, a, b];
    });
    const showBar = (i, t) => { show(g[i][0], t, 0.4); fadeIn(g[i].slice(1), t, 0.4); };
    showBar(0, at("t7", 0.3)); showBar(1, frac("t7", 0.4)); showBar(2, frac("t7", 0.7));
    const old = L(sc, `A client limited to one classical group got ${T.old[0]} (${T.old[1]} bytes) — the connection still worked.`, 800, 780, 23, C.dim);
    fadeIn(old, frac("t7", 0.85), 0.4);
  }

  /* ---------------------------------------------------------------- 5 what a quantum computer breaks */
  function exposed(sc, N) {
    title(sc, "What a quantum computer breaks", "x1");
    // x1: the claim
    const no = chip(sc, "no large enough quantum computer exists today", C.dim, { x: 800, y: 240, size: 30 });
    fadeIn(no, at("x1", 0.3), 0.4);
    const br = ["RSA", "elliptic curves", "Diffie-Hellman"].map(s => chip(sc, s, QC, { x: 800, y: 420, size: 40 }));
    rowLayout(br, 800, 40);
    br.forEach((c, i) => fadeIn(c, frac("x1", 0.55 + i * 0.13), 0.3));
    const could = L(sc, "a large one could break:", 800, 340, 28, QC);
    fadeIn(could, frac("x1", 0.45), 0.3);
    fadeOut([no, could, ...br], at("x2", 0), 0.4);

    // x2: record now, decrypt later
    const axis = arrow(sc, 180, 360, 1420, 360, C.grid, 4);
    const now = chip(sc, "today: record the traffic", BAD, { x: 420, y: 290, size: 28 });
    const later = chip(sc, "later: a large quantum computer decrypts it", QC, { x: 1130, y: 290, size: 28 });
    const tl1 = L(sc, "time (no date is known)", 800, 400, 22, C.dim);
    drawArrow(axis, at("x2", 0.2), 0.8); fadeIn(tl1, at("x2", 0.5), 0.4);
    fadeIn(now, at("x2", 0.7), 0.4); fadeIn(later, frac("x2", 0.3), 0.4);
    const hy = box(sc, 800, 540, 900, 130, PQ, "X25519MLKEM768", { size: 36, sub: "the recorded secret also depends on ML-KEM  (both sides must support it)", subSize: 23 });
    fadeIn(hy.els, frac("x2", 0.6), 0.5);
    const timeAll = [...ae(axis), now, later, tl1, ...hy.els];
    fadeOut(timeAll, at("x3", 0), 0.4);

    // x3-x4: the table of parts
    const cols = [200, 660, 1090];
    const hd = ["part of our connection", "algorithm", "large quantum computer"].map((s, i) => L(sc, s, cols[i], 180, 24, C.dim, { anchor: "left" }));
    const hl = line(sc, 180, 208, 1420, 208, C.grid, 2);
    const data = [
      ["key exchange", "X25519 + ML-KEM-768", "hybrid: no known attack", PQ],
      ["certificate and handshake signatures", "ECDSA", "can forge them", BAD],
      ["data", "AES-256-GCM", "smaller margin", OK],
      ["hash", "SHA-384", "smaller margin", OK],
    ];
    const rows = data.map(([a, b, c, col], i) => {
      const y = 265 + i * 92;
      const r = rect(sc, 180, y - 36, 1240, 72, col, { rx: 10, sw: 1.5 });
      return { r, t: [L(sc, a, cols[0], y, 23, C.fg, { anchor: "left", weight: 600 }), L(sc, b, cols[1], y, 25, C.fg, { anchor: "left", font: "mono" }),
        L(sc, c, cols[2], y, 27, col, { anchor: "left", weight: 700 })] };
    });
    const showRow = (i, t) => { show(rows[i].r, t, 0.3); fadeIn(rows[i].t, t, 0.35); };
    fadeIn(hd, at("x3", 0.1), 0.3); draw(hl, at("x3", 0.1), 0.4);
    showRow(0, at("x3", 0.2)); showRow(1, frac("x3", 0.4));
    tl.to(rows[1].r, { strokeWidth: 5, duration: 0.3 }, frac("x3", 0.6));
    const root = N.certs[0];
    const rk = chip(sc, `root keys live long (our demo root: valid to ${root.until})`, PRV, { x: 800, y: 700, size: 26 });
    fadeIn(rk, at("x4", 0.3), 0.4);
    const mig = L(sc, "a false signature works while someone still trusts the key", 800, 770, 26, C.dim);
    fadeIn(mig, frac("x4", 0.55), 0.4);
    fadeOut([rk, mig], at("x5", 0), 0.3);
    showRow(2, at("x5", 0.3)); showRow(3, frac("x5", 0.35));
    const weak = L(sc, "Not broken. Episode 4 shows the quantum search that reduces the margin.", 800, 720, 28, OK);
    fadeIn(weak, frac("x5", 0.6), 0.4);
    const tabAll = [...hd, hl, weak, ...rows.flatMap(r => [r.r, ...r.t])];
    fadeOut(tabAll, at("x6", 0), 0.4);

    // x6: hand-off
    const hard = ["factor a large number", "discrete logarithm", "curve discrete logarithm"].map(s => chip(sc, s, C.dim, { x: 800, y: 260, size: 28 }));
    rowLayout(hard, 800, 30);
    hard.forEach((c, i) => fadeIn(c, at("x6", 0.3 + i * 0.25), 0.3));
    const next = rect(sc, 540, 400, 520, 220, QC, { dash: "12 8", sw: 3 });
    const n1 = L(sc, "next · episode 4", 800, 450, 26, QC, { font: "mono" });
    const n2 = L(sc, "Qubits and Grover", 800, 515, 44, C.fg, { font: "serif", weight: 600 });
    const n3 = L(sc, "a different kind of computer", 800, 575, 26, C.dim);
    show(next, frac("x6", 0.5), 0.4); fadeIn([n1, n2, n3], frac("x6", 0.55), 0.5, { stagger: 0.15 });
  }

  return { hash, sign, pki, tls, exposed };
})();
