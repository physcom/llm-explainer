/* Episode 9 - Build with Open Quantum Safe (last episode). Contract: OUTLINE.md. N = episodes/ep9.py nums(). */
SCENES_BY_EP.ep9 = (() => {
  const OK = C.green, BAD = C.red, PQ = C.teal, CL = C.blue, WARN = C.orange, HI = C.yellow;
  const hide = els => gsap.set(els, { autoAlpha: 0 });
  const ae = a => [a.line, a.tip];
  const fmtN = v => Math.round(v).toLocaleString("en-US");
  const ms = v => (v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2));
  function title(sc, text, key) {
    const e = H(sc, text, { y: 72, size: 54, font: "serif", weight: 600 });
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
  function hline(sc, x1, x2, y) {
    const l = S(sc.svg, "line", { x1, y1: y, x2, y2: y }, { stroke: C.grid, strokeWidth: 2 });
    hide(l);
    return l;
  }
  const pop = (els, t, d = 0.4) => fadeIn(els, t, d, { dy: 8 });

  /* ---------------------------------------------------------------- 1 Open Quantum Safe */
  function oqs(sc, N) {
    title(sc, "Open Quantum Safe", "o1");
    // o1: from the plan to practice
    const a = chip(sc, "episode 8: a migration plan", C.orange, { x: 520, y: 430, size: 32 });
    const b = chip(sc, "episode 9: practice", OK, { x: 1150, y: 430, size: 32 });
    const ar = arrow(sc, 780, 430, 980, 430, C.dim, 4, 16);
    pop(a, at("o1", 0.4));
    drawArrow(ar, frac("o1", 0.55), 0.5);
    pop(b, frac("o1", 0.7));
    fadeOut([a, b, ...ae(ar)], at("o2", 0), 0.4);

    // o2: the stack
    const X = 450, W = 620;
    const layer = (y, h, color, name, sub) => {
      const r = rect(sc, X - W / 2, y - h / 2, W, h, color, { fill: hexA(color, 0.1) });
      const t = L(sc, name, X, y - 14, 30, color, { weight: 700 });
      const s = L(sc, sub, X, y + 22, 21, C.dim);
      return [r, t, s];
    };
    const app = layer(190, 100, C.fg, "your program", "Python in this episode");
    const wrap = layer(320, 100, CL, "wrapper: liboqs-python", "other wrappers: C++, Go, Java, Rust");
    const lib = layer(450, 100, PQ, "liboqs  (written in C)", "one interface for many algorithms");
    const algs = ["ML-KEM", "ML-DSA", "SLH-DSA", "HQC", "Falcon", "many more"].map((s, i) =>
      chip(sc, s, i < 3 ? PQ : i < 5 ? HI : C.grid, { x: X, y: 560, size: 22 }));
    rowLayout(algs, X, 12);
    const down = [arrow(sc, X, 241, X, 269, C.dim, 3, 10), arrow(sc, X, 371, X, 399, C.dim, 3, 10), arrow(sc, X, 501, X, 532, C.dim, 3, 10)];
    pop(lib, frac("o2", 0.3));
    algs.forEach((c, i) => pop(c, frac("o2", 0.55) + i * 0.1));
    drawArrow(down[2], frac("o2", 0.55), 0.3);
    pop(wrap, frac("o2", 0.8));
    pop(app, frac("o2", 0.9));
    drawArrow(down[0], frac("o2", 0.92), 0.3);
    drawArrow(down[1], frac("o2", 0.88), 0.3);

    // o3: the warning
    const wr = rect(sc, 860, 150, 660, 330, BAD, { sw: 4, fill: hexA(BAD, 0.1) });
    const wh = L(sc, "From the liboqs README", 1190, 200, 24, BAD, { weight: 700 });
    const wt = L(sc, "“WE DO NOT CURRENTLY RECOMMEND RELYING ON THIS LIBRARY IN A PRODUCTION ENVIRONMENT OR TO PROTECT ANY SENSITIVE DATA.”",
      1190, 310, 30, C.fg, { wrap: 590, weight: 600 });
    const wf = L(sc, "use it to learn, test and prototype", 1190, 440, 24, HI);
    show(wr, at("o3", 0.2), 0.4);
    pop([wh, wt], at("o3", 0.4));
    pop(wf, frac("o3", 0.7));

    // o4: oqs-provider
    const pr = rect(sc, 860, 540, 300, 100, WARN);
    const prT = L(sc, "oqs-provider", 1010, 575, 28, WARN, { weight: 700 });
    const prS = L(sc, "plugin for OpenSSL 3", 1010, 612, 20, C.dim);
    const os = rect(sc, 1250, 540, 270, 100, C.fg);
    const osT = L(sc, "OpenSSL 3", 1385, 590, 28, C.fg, { weight: 700 });
    const a1 = arrow(sc, 762, 470, 856, 560, C.dim, 3, 12), a2 = arrow(sc, 1162, 590, 1246, 590, C.dim, 3, 12);
    const note = L(sc, "its notes: use for ML-KEM, ML-DSA and SLH-DSA is “strongly discouraged”", 1190, 690, 24, WARN, { wrap: 660 });
    drawArrow(a1, at("o4", 0.2), 0.4);
    show(pr, at("o4", 0.4), 0.4); pop([prT, prS], at("o4", 0.45));
    drawArrow(a2, frac("o4", 0.35), 0.4);
    show(os, frac("o4", 0.42), 0.4); pop(osT, frac("o4", 0.45));
    pop(note, frac("o4", 0.65));
    const all = [...app, ...wrap, ...lib, ...algs, ...down.flatMap(ae), wr, wh, wt, wf, pr, prT, prS, os, osT, ...ae(a1), ...ae(a2), note];
    fadeOut(all, at("o5", 0), 0.4);

    // o5: build it, count it
    const code = codeBox(sc, [
      "git clone --depth 1 --branch 0.16.0 \\",
      "    https://github.com/open-quantum-safe/liboqs.git",
      "cmake -S liboqs -B build -G \"MinGW Makefiles\" \\",
      "    -DBUILD_SHARED_LIBS=ON -DOQS_BUILD_ONLY_LIB=ON \\",
      "    -DOQS_USE_OPENSSL=OFF -DCMAKE_BUILD_TYPE=Release \\",
      "    -DCMAKE_INSTALL_PREFIX=<dir>",
      "cmake --build build --parallel 8",
      "cmake --install build",
      "pip install liboqs-python==0.16.0.2   # set OQS_INSTALL_PATH=<dir>",
    ], { x: 90, y: 150, size: 23 });
    pop(code.el, at("o5", 0.2));
    const c1 = L(sc, String(N.kem_n), 1260, 250, 110, CL, { font: "serif", weight: 600 });
    const c1s = L(sc, "KEM names", 1260, 335, 28, C.dim);
    const c2 = L(sc, String(N.sig_n), 1260, 460, 110, PQ, { font: "serif", weight: 600 });
    const c2s = L(sc, "signature names", 1260, 545, 28, C.dim);
    pop([c1, c1s], frac("o5", 0.55)); pop([c2, c2s], frac("o5", 0.75));
    const ver = L(sc, `liboqs ${N.version} · liboqs-python ${N.wrapper} · Windows, MinGW`, 800, 640, 24, C.dim);
    pop(ver, frac("o5", 0.3));
    fadeOut([code.el, c1, c1s, c2, c2s, ver], at("o6", 0), 0.4);

    // o6: families and their status
    const cols = { f: 300, n: 640, s: 780 };
    const hd = [L(sc, "family", cols.f, 190, 22, C.dim, { anchor: "left" }), L(sc, "names", cols.n, 190, 22, C.dim),
      L(sc, "status at NIST", cols.s, 190, 22, C.dim, { anchor: "left" })];
    const ln = hline(sc, 280, 1330, 218);
    pop(hd, at("o6", 0.15)); draw(ln, at("o6", 0.2), 0.4);
    N.families.forEach((f, i) => {
      const y = 266 + i * 74, std = f.status.startsWith("FIPS"), sel = f.status.startsWith("selected");
      const col = std ? PQ : sel ? HI : C.dim;
      const row = [L(sc, f.name, cols.f, y, 32, col, { anchor: "left", weight: 700 }), L(sc, String(f.n), cols.n, y, 32, C.fg, { font: "mono" }),
        L(sc, std ? `final standard: ${f.status}` : f.status, cols.s, y, 24, col, { anchor: "left" })];
      pop(row, at("o6", 0.3) + i * 0.15);
      if (std) pulse(row[0], frac("o6", 0.6) + i * 0.15, 1.15, 0.5);
    });
  }

  /* ---------------------------------------------------------------- 2 first experiments */
  function kem(sc, N) {
    const ttl = title(sc, "First experiments", "k1");
    const K = N.kem, AX = 340, BX = 1260;
    const tag = chip(sc, "ML-KEM-768", PQ, { x: 800, y: 150, size: 26 });
    pop(tag, at("k1", 0.3));
    const ar = rect(sc, AX - 260, 200, 520, 560, CL, { fill: hexA(CL, 0.05) });
    const br = rect(sc, BX - 260, 200, 520, 560, C.purple, { fill: hexA(C.purple, 0.05) });
    const an = L(sc, "Alice", AX, 240, 34, CL, { weight: 700 }), bn = L(sc, "Bob", BX, 240, 34, C.purple, { weight: 700 });
    show([ar, br], at("k1", 0.3), 0.5); pop([an, bn], at("k1", 0.4));
    const priv = chip(sc, "private key (stays here)", C.dim, { x: AX, y: 315, size: 24 });
    const pub = chip(sc, `public key · ${fmtN(K.pk)} B`, CL, { x: AX, y: 385, size: 26 });
    pop(priv, frac("k1", 0.5)); pop(pub, frac("k1", 0.65));
    const send = arrow(sc, 610, 385, 990, 385, CL, 4, 16);
    const sendL = L(sc, `public key  ${fmtN(K.pk)} B`, 800, 355, 22, CL);
    drawArrow(send, frac("k1", 0.78), 0.6); pop(sendL, frac("k1", 0.8));

    // k2: encapsulate, send, decapsulate
    const enc = chip(sc, "encapsulate", C.purple, { x: BX, y: 430, size: 24 });
    const bs = L(sc, `${K.bob}…`, BX, 540, 26, OK, { font: "mono" });
    const bsl = L(sc, `shared secret (${K.ss} B)`, BX, 500, 22, C.dim);
    pop(enc, at("k2", 0.2)); pop([bsl, bs], frac("k2", 0.18));
    const back = arrow(sc, 990, 470, 610, 470, C.purple, 4, 16);
    const backL = L(sc, `ciphertext  ${fmtN(K.ct)} B`, 800, 440, 22, C.purple);
    drawArrow(back, frac("k2", 0.3), 0.6); pop(backL, frac("k2", 0.35));
    const dec = chip(sc, "decapsulate", CL, { x: AX, y: 470, size: 24 });
    const asl = L(sc, `shared secret (${K.ss} B)`, AX, 545, 22, C.dim);
    const as = L(sc, `${K.alice}…`, AX, 585, 26, OK, { font: "mono" });
    pop(dec, frac("k2", 0.55)); pop([asl, as], frac("k2", 0.65));
    tl.to([bsl, bs], { y: 45, duration: 0.4 }, frac("k2", 0.65));
    const match = chip(sc, "secrets match", OK, { x: 800, y: 585, size: 28 });
    pop(match, frac("k2", 0.85));

    // k3: flip one bit
    fadeOut(match, at("k3", 0), 0.3);
    swapText(backL, at("k3", 0.3), "ciphertext with 1 bit flipped");
    tl.to(backL, { color: BAD, duration: 0.3 }, at("k3", 0.3));
    tl.to(back.line, { stroke: BAD, duration: 0.3 }, at("k3", 0.3));
    tl.to(back.tip, { fill: BAD, duration: 0.3 }, at("k3", 0.3));
    swapText(as, frac("k3", 0.7), `${K.bad}…`);
    tl.to(as, { color: BAD, duration: 0.3 }, frac("k3", 0.7));
    const noerr = chip(sc, "no error raised", WARN, { x: AX, y: 665, size: 24 });
    const diff = chip(sc, "secrets differ", BAD, { x: 800, y: 585, size: 28 });
    pop(noerr, frac("k3", 0.5)); pop(diff, frac("k3", 0.8));

    // k4: implicit rejection
    const ex1 = L(sc, "FIPS 203 “implicit rejection”: a bad ciphertext gives a pseudorandom secret", 800, 800, 26, HI);
    const ex2 = L(sc, "AES-GCM with that wrong key fails its tag check: now you notice", 800, 845, 26, OK);
    pop(ex1, at("k4", 0.3)); pop(ex2, frac("k4", 0.65));
    const all = [tag, ar, br, an, bn, priv, pub, ...ae(send), sendL, enc, bsl, bs, ...ae(back), backL, dec, asl, as, noerr, diff, ex1, ex2];
    fadeOut(all, at("k5", 0), 0.4);

    // k5: the signature
    const t2 = chip(sc, "ML-DSA-65", PQ, { x: 800, y: 190, size: 28 });
    pop(t2, at("k5", 0.2));
    const bm = box(sc, 330, 330, 240, 110, CL, "message", { sub: "32 bytes", size: 30 });
    const bsg = box(sc, 800, 330, 260, 110, PQ, "sign", { sub: "private key", size: 30 });
    const bo = box(sc, 1270, 330, 300, 110, PQ, "signature", { sub: `${fmtN(N.dsa.sig)} bytes`, size: 30 });
    const s1 = arrow(sc, 455, 330, 665, 330, C.dim, 4, 14), s2 = arrow(sc, 935, 330, 1115, 330, C.dim, 4, 14);
    pop(bm.els, at("k5", 0.3)); drawArrow(s1, at("k5", 0.5), 0.4); pop(bsg.els, at("k5", 0.7));
    drawArrow(s2, frac("k5", 0.2), 0.4); pop(bo.els, frac("k5", 0.25));
    const vh = L(sc, `verify with the public key (${fmtN(N.dsa.pk)} B)`, 800, 480, 26, C.dim);
    pop(vh, frac("k5", 0.45));
    N.dsa.verify.forEach((v, i) => {
      const y = 550 + i * 75, col = v.ok ? OK : BAD;
      const row = [L(sc, v.case, 420, y, 30, C.fg, { anchor: "left" }), L(sc, v.ok ? "True" : "False", 1160, y, 32, col, { font: "mono", weight: 700 })];
      pop(row, frac("k5", [0.5, 0.72, 0.85][i]));
    });
  }

  /* ---------------------------------------------------------------- 3 measure */
  function table(sc, rows, heads, y0, dy) {
    const X = [150, 520, 720, 920, 1120, 1340];
    const hd = heads.map((h, i) => L(sc, h, X[i], y0, 22, C.dim, i ? {} : { anchor: "left" }));
    const ln = hline(sc, 130, 1450, y0 + 28);
    const cells = rows.map((r, k) => {
      const y = y0 + 75 + k * dy;
      const classic = r.name === "X25519" || r.name === "Ed25519";
      const vals = [r.name, fmtN(r.pk), fmtN(r.out), ms(r.keygen), ms(r.t1), ms(r.t2)];
      return vals.map((v, i) => L(sc, v, X[i], y, i ? 28 : 28, i ? C.fg : classic ? CL : (r.name.startsWith("HQC") || r.name.startsWith("Falcon") ? HI : PQ),
        i ? { font: "mono" } : { anchor: "left", weight: 700 }));
    });
    return { hd, ln, cells, X, all: [...hd, ln, ...cells.flat()] };
  }
  function showTable(tb, t) {
    pop(tb.hd, t); draw(tb.ln, t, 0.4);
    tb.cells.forEach((row, i) => pop(row, t + 0.2 + i * 0.18));
  }
  const glow = (els, color, t) => tl.to(els, { color, scale: 1.15, duration: 0.35, transformOrigin: "50% 50%" }, t);
  const unglow = (els, t) => tl.to(els, { scale: 1, duration: 0.25 }, t);

  function measure(sc, N) {
    title(sc, "Measure", "m1");
    const K = N.bench.kems, SG = N.bench.sigs;
    const cap = L(sc, "key establishment · sizes in bytes · times: median, in milliseconds", 800, 160, 26, C.dim);
    const tb = table(sc, K, ["algorithm", "public key", "ciphertext", "keygen", "encaps", "decaps"], 240, 85);
    const foot = L(sc, "one desktop computer, one run · X25519 from `cryptography`, the others from liboqs: not a fair race", 800, 640, 22, C.dim);
    pop(cap, at("m1", 0.3)); showTable(tb, at("m1", 0.6)); pop(foot, frac("m1", 0.55));
    // m2: times
    const t12 = [0, 1].flatMap(i => tb.cells[i].slice(3));
    glow(t12, OK, at("m2", 0.4));
    unglow(t12, at("m3", 0));
    // m3: size
    const sz = [tb.cells[0][1], tb.cells[1][1]];
    glow(sz, HI, at("m3", 0.3));
    const full = 900;
    const bars = [0, 1].map(i => {
      const w = Math.max(6, full * K[i].pk / K[1].pk);
      const y = 700 + i * 60;
      const r = rect(sc, 420, y - 18, w, 36, i ? PQ : CL, { rx: 4, fill: hexA(i ? PQ : CL, 0.6), sw: 0 });
      const lb = L(sc, `${K[i].name} public key`, 400, y, 22, C.fg, { anchor: "right" });
      const v = L(sc, `${fmtN(K[i].pk)} B`, 420 + w + 14, y, 22, C.fg, { anchor: "left", font: "mono" });
      return [r, lb, v];
    });
    bars.forEach((b, i) => { show(b[0], frac("m3", 0.35 + i * 0.2), 0.4); pop(b.slice(1), frac("m3", 0.38 + i * 0.2)); });
    unglow(sz, at("m4", 0));
    fadeOut(bars.flat(), at("m4", 0), 0.3);
    // m4: HQC
    const hq = rect(sc, 130, 240 + 75 + 2 * 85 - 36, 1320, 72, HI, { fill: hexA(HI, 0.08) });
    show(hq, at("m4", 0.3), 0.4);
    const hn = L(sc, "HQC: selected by NIST in 2025 · no final standard yet", 800, 710, 28, HI);
    pop(hn, frac("m4", 0.35));
    fadeOut([...tb.all, cap, foot, hq, hn], at("m5", 0), 0.4);

    // m5: signatures
    const cap2 = L(sc, "signatures · sizes in bytes · times: median, in milliseconds · 1 KiB message", 800, 160, 26, C.dim);
    const ts = table(sc, SG, ["algorithm", "public key", "signature", "keygen", "sign", "verify"], 230, 76);
    const foot2 = L(sc, "categories differ: ML-DSA-65 is 3, Falcon-512 and SLH-DSA-128 are 1 · Falcon: no final standard yet", 800, 705, 22, C.dim);
    pop(cap2, at("m5", 0.2)); showTable(ts, at("m5", 0.4)); pop(foot2, frac("m5", 0.4));
    const s2 = [ts.cells[0][2], ts.cells[1][2]];
    glow(s2, HI, frac("m5", 0.4));
    unglow(s2, at("m6", 0));
    tl.to(s2, { color: C.fg, duration: 0.25 }, at("m6", 0));
    // m6: 128s vs 128f
    const rowY = k => 230 + 75 + k * 76;
    const band = rect(sc, 130, rowY(3) - 36, 1320, 148, PQ, { fill: hexA(PQ, 0.07) });
    show(band, at("m6", 0.2), 0.4);
    glow([ts.cells[3][2], ts.cells[4][2]], OK, frac("m6", 0.2));
    glow([ts.cells[3][4], ts.cells[4][4]], BAD, frac("m6", 0.65));
    const ratio = L(sc, `here: 128s signs about ${Math.round(SG[4].t1 / SG[3].t1)}× slower than 128f`, 800, 765, 28, HI);
    pop(ratio, frac("m6", 0.72));
    fadeOut([ratio, foot2], at("m7", 0), 0.3);
    // m7: your own case
    const q = [["how often do you sign?", PQ], ["how often do you verify?", CL], ["how many bytes do you send?", HI]]
      .map(([t, c]) => chip(sc, t, c, { x: 800, y: 760, size: 30 }));
    rowLayout(q, 800, 30);
    q.forEach((c, i) => pop(c, frac("m7", [0.2, 0.45, 0.7][i])));
  }

  /* ---------------------------------------------------------------- 4 two projects */
  function project(sc, N) {
    title(sc, "Build two projects", "p1");
    const F = N.file;
    const t1 = chip(sc, "project 1 · encrypt a file for one person", OK, { x: 800, y: 148, size: 26 });
    pop(t1, at("p1", 0.4));
    const who = box(sc, 800, 420, 560, 150, CL, "recipient public keys", { sub: "one X25519 key + one ML-KEM-768 key", size: 32, subSize: 24 });
    pop(who.els, frac("p1", 0.55));
    fadeOut(who.els, at("p2", 0), 0.3);

    const x1 = box(sc, 230, 270, 300, 100, CL, "X25519", { sub: "new key per file", size: 28 });
    const x2 = box(sc, 230, 420, 300, 100, PQ, "ML-KEM-768", { sub: "encapsulate", size: 28 });
    const s1 = chip(sc, "secret 1 · 32 B", CL, { x: 590, y: 270, size: 24 });
    const s2 = chip(sc, "secret 2 · 32 B", PQ, { x: 590, y: 420, size: 24 });
    const a1 = arrow(sc, 385, 270, 480, 270, CL, 3, 12), a2 = arrow(sc, 385, 420, 480, 420, PQ, 3, 12);
    pop(x1.els, at("p2", 0.3)); pop(x2.els, frac("p2", 0.3));
    drawArrow(a1, frac("p2", 0.6), 0.3); drawArrow(a2, frac("p2", 0.65), 0.3);
    pop(s1, frac("p2", 0.7)); pop(s2, frac("p2", 0.75));
    // p3
    const kdf = box(sc, 880, 345, 200, 120, HI, "HKDF", { sub: "SHA-256", size: 32 });
    const key = box(sc, 1170, 345, 220, 120, OK, "AES key", { sub: "256 bits", size: 30 });
    const b1 = arrow(sc, 700, 270, 780, 320, C.dim, 3, 12), b2 = arrow(sc, 700, 420, 780, 370, C.dim, 3, 12);
    const b3 = arrow(sc, 985, 345, 1055, 345, C.dim, 3, 12);
    drawArrow(b1, at("p3", 0.2), 0.4); drawArrow(b2, at("p3", 0.2), 0.4);
    pop(kdf.els, at("p3", 0.4)); drawArrow(b3, frac("p3", 0.35), 0.3); pop(key.els, frac("p3", 0.4));
    const both = L(sc, "an attacker must break both", 590, 510, 28, HI, { weight: 600 });
    pop(both, frac("p3", 0.7));
    // p4: AES-GCM and the file layout
    const gcm = box(sc, 1430, 345, 220, 120, OK, "AES-GCM", { sub: "+ your file", size: 28 });
    const b4 = arrow(sc, 1283, 345, 1317, 345, C.dim, 3, 10);
    fadeOut(both, at("p4", 0), 0.3);
    drawArrow(b4, at("p4", 0.2), 0.3); pop(gcm.els, at("p4", 0.3));
    const [mg, xl, ctl, nl, tg] = F.parts;
    const segs = [["magic", mg, C.grid, 120], ["X25519", xl, CL, 150], ["ML-KEM ciphertext", ctl, PQ, 420], ["nonce", nl, C.grid, 120],
      ["encrypted file", F.plain, OK, 420], ["tag", tg, HI, 110]];
    let x = 800 - segs.reduce((s, v) => s + v[3] + 6, 0) / 2;
    const lay = segs.map(([nm, n, col, w]) => {
      const r = rect(sc, x, 560, w, 90, col, { fill: hexA(col, 0.18), rx: 8 });
      const t = L(sc, nm, x + w / 2, 590, 20, C.fg, { weight: 600 });
      const s = L(sc, `${fmtN(n)} B`, x + w / 2, 624, 20, C.dim, { font: "mono" });
      const o = { r, t, s, x, w };
      x += w + 6;
      return o;
    });
    lay.forEach((o, i) => { show(o.r, frac("p4", 0.15) + i * 0.12, 0.3); pop([o.t, o.s], frac("p4", 0.15) + i * 0.12); });
    const hx1 = lay[0].x, hx2 = lay[3].x + lay[3].w;
    const brk = S(sc.svg, "path", { d: `M${hx1},662 L${hx1},676 L${hx2},676 L${hx2},662` }, { fill: "none", stroke: HI, strokeWidth: 3 });
    hide(brk);
    const brkL = L(sc, "header: authenticated, not encrypted", (hx1 + hx2) / 2, 705, 22, HI);
    draw(brk, frac("p4", 0.5), 0.4); pop(brkL, frac("p4", 0.52));
    const grow = chip(sc, `${fmtN(F.plain)} B  →  ${fmtN(F.sealed)} B  (+${fmtN(F.grow)} B)`, OK, { x: 800, y: 775, size: 28 });
    pop(grow, frac("p4", 0.72));
    const flow = [x1, x2, kdf, key, gcm].flatMap(b => b.els).concat([s1, s2], [a1, a2, b1, b2, b3, b4].flatMap(ae));
    const layAll = [...lay.flatMap(o => [o.r, o.t, o.s]), brk, brkL, grow];
    fadeOut(flow, at("p5", 0), 0.4);
    // p5: failures
    tl.to(layAll, { y: -340, duration: 0.5 }, at("p5", 0.1));
    F.attacks.forEach((a, i) => {
      const y = 500 + i * 70;
      const row = [L(sc, a.case, 330, y, 28, C.fg, { anchor: "left" }), L(sc, a.result, 970, y, 28, BAD, { anchor: "left", font: "mono", weight: 600 })];
      pop(row, frac("p5", 0.15 + i * 0.18));
      fadeOut(row, at("p6", 0), 0.3);
    });
    fadeOut([...layAll, t1], at("p6", 0), 0.3);

    // p6: the manifest
    const M = N.manifest;
    const t2 = chip(sc, "project 2 · signed release manifest", PQ, { x: 800, y: 148, size: 26 });
    pop(t2, at("p6", 0.2));
    const files = ["app.py", "config.toml", "README.md"].map((f, i) => chip(sc, f, CL, { x: 220, y: 240 + i * 75, size: 26, font: "mono" }));
    files.forEach((c, i) => pop(c, at("p6", 0.3) + i * 0.1));
    const man = box(sc, 650, 315, 300, 190, HI, "manifest", { sub: `3 hashes · ${M.bytes} B`, size: 32, subSize: 22 });
    const sg = box(sc, 1240, 315, 420, 190, PQ, "ML-DSA-65 signature", { sub: `${fmtN(M.sig)} bytes`, size: 30, subSize: 24 });
    const m1 = arrow(sc, 345, 315, 495, 315, C.dim, 3, 12), m2 = arrow(sc, 805, 315, 1025, 315, C.dim, 3, 12);
    const ml = L(sc, "SHA-256", 420, 288, 20, C.dim), sl = L(sc, "sign", 915, 288, 22, C.dim);
    drawArrow(m1, frac("p6", 0.2), 0.4); pop(ml, frac("p6", 0.22)); pop(man.els, frac("p6", 0.28));
    drawArrow(m2, frac("p6", 0.42), 0.4); pop(sl, frac("p6", 0.44)); pop(sg.els, frac("p6", 0.5));
    // checks: untouched in p6, the failures in p6 (second half)
    const rows = M.checks.map((c, i) => {
      const y = 500 + i * 66, ok = c.result === "OK";
      const label = c.result.startsWith("OK") ? "OK" : c.result.replace("FAIL: ", "FAIL · ");
      return [L(sc, c.case, 250, y, 28, C.fg, { anchor: "left" }), L(sc, label, 660, y, 26, ok ? OK : BAD, { anchor: "left", font: "mono", weight: 600 })];
    });
    pop(rows[0], frac("p6", 0.65));
    [1, 2, 3].forEach((i, n) => pop(rows[i], frac("p6", 0.72 + n * 0.09)));
    const manAll = [...files, ...man.els, ...sg.els, ...ae(m1), ...ae(m2), ml, sl, ...rows.flat(), t2];
    fadeOut(manAll, at("p7", 0), 0.4);

    // p7: what is missing
    const head = L(sc, "For learning only. A real system also needs:", 800, 300, 36, C.fg, { font: "serif", weight: 600 });
    pop(head, at("p7", 0.2));
    const need = [["a reviewed protocol", HI], ["safe key storage", CL], ["public keys you can trust  (episode 3)", PQ]];
    need.forEach(([t, c], i) => pop(chip(sc, t, c, { x: 800, y: 430 + i * 100, size: 32 }), frac("p7", 0.4 + i * 0.18)));
  }

  /* ---------------------------------------------------------------- 5 write it down, and the end of the series */
  function notes(sc, N) {
    const ttl = title(sc, "Write it down", "n1");
    const rule = L(sc, "a result that you cannot repeat is a result that you cannot trust", 800, 430, 36, HI, { font: "serif" });
    pop(rule, at("n1", 0.5));
    fadeOut(rule, at("n2", 0), 0.3);
    // n2: the lab note, as one page
    const lines = N.note;
    const page = codeBox(sc, lines, { x: 230, y: 135, size: 19 });
    pop(page.el, at("n2", 0.2));
    const learn = page.rows.filter((_, i) => lines[i].startsWith("## What") || lines[i].startsWith("- (write"));
    tl.to(learn, { color: HI, duration: 0.4 }, frac("n2", 0.75));
    const mine = chip(sc, "your words go here", HI, { x: 1390, y: 700, size: 26 });
    pop(mine, frac("n2", 0.78));
    fadeOut([page.el, mine, ttl], at("n3", 0), 0.4);

    // n3-n4: the series
    const end = H(sc, "The series", { y: 72, size: 54, font: "serif", weight: 600 });
    hide(end);
    fadeIn(end, at("n3", 0.4), 0.5);
    const ser = DATA.series;
    const groups = [["Classical"], ["Quantum"], ["Post-quantum"], ["Migration", "Hands-on"]];
    const RY = [200, 360, 520, 680], CW = 360, CH = 104, SP = 390;
    const cards = [];
    groups.forEach((lv, r) => {
      const mem = ser.filter(s => lv.includes(s.level));
      mem.forEach((s, i) => {
        const x = 800 + (i - (mem.length - 1) / 2) * SP, y = RY[r], col = LEVEL_COLOR[s.level] || C.grid;
        const rr = rect(sc, x - CW / 2, y - CH / 2, CW, CH, col, { fill: hexA(col, 0.1) });
        const nn = L(sc, `Episode ${s.n} · ${s.level}`, x, y - 24, 18, col, { font: "mono" });
        const tt = L(sc, s.title, x, y + 17, 23, C.fg, { weight: 600 });
        cards[s.n - 1] = { rr, els: [nn, tt], col };
      });
    });
    const showCard = (i, t) => { if (!cards[i]) return; show(cards[i].rr, t, 0.4); pop(cards[i].els, t + 0.05); };
    showCard(0, frac("n3", 0.55));
    [1, 2].forEach((i, n) => showCard(i, frac("n4", 0.05 + n * 0.08)));
    [3, 4].forEach((i, n) => showCard(i, frac("n4", 0.28 + n * 0.08)));
    [5, 6].forEach((i, n) => showCard(i, frac("n4", 0.5 + n * 0.08)));
    showCard(7, frac("n4", 0.78));
    showCard(8, frac("n4", 0.92));
    fadeOut([end, ...cards.flatMap(c => [c.rr, ...c.els])], at("n5", 0), 0.4);

    // n5: the five links
    const lh = H(sc, "Practise", { y: 72, size: 54, font: "serif", weight: 600 });
    hide(lh);
    fadeIn(lh, at("n5", 0.1), 0.4);
    const links = [
      ["cryptohack.org", "break and build classical crypto, then lattices", "episodes 1–3, 6", CL],
      ["learning.quantum.ibm.com", "qubits, Grover and Shor", "episodes 4–5", C.purple],
      ["csrc.nist.gov/projects/post-quantum-cryptography", "FIPS 203, 204, 205 and the transition plan", "episodes 6–7", PQ],
      ["pages.nist.gov/nccoe-migration-post-quantum-cryptography", "the NCCoE migration project", "episode 8", C.orange],
      ["github.com/open-quantum-safe/liboqs", "build it and run experiments", "episode 9", OK],
    ];
    const rowEls = links.map(([url, what, ep, col], i) => {
      const y = 180 + i * 108;
      const r = rect(sc, 150, y - 44, 1300, 88, col, { fill: hexA(col, 0.07) });
      const u = L(sc, url, 180, y - 15, 27, col, { anchor: "left", font: "mono" });
      const w = L(sc, what, 180, y + 22, 22, C.dim, { anchor: "left" });
      const e = L(sc, ep, 1420, y + 22, 22, C.fg, { anchor: "right" });
      show(r, at("n5", 0.2) + i * 0.25, 0.3); pop([u, w, e], at("n5", 0.25) + i * 0.25);
      return [r, u, w, e];
    });
    // n6: the call to action
    const steps = ["pick one project", "run it", "change one thing", "write what you see"];
    const cta = steps.map((s, i) => chip(sc, `${i + 1}  ${s}`, [OK, CL, HI, PQ][i], { x: 800, y: 790, size: 30 }));
    rowLayout(cta, 800, 26);
    cta.forEach((c, i) => pop(c, frac("n6", [0.1, 0.35, 0.55, 0.75][i])));
  }

  return { oqs, kem, measure, project, notes };
})();
