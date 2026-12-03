/* Episode 8 - Get ready to migrate. Contract: ../../OUTLINE.md. N = episodes/ep8.py nums(). */
SCENES_BY_EP.ep8 = (() => {
  const ACC = C.orange, OK = C.green, BAD = C.red, INFO = C.blue, NEW = C.teal;
  const hide = els => gsap.set(els, { autoAlpha: 0 });
  const ae = a => [a.line, a.tip];
  const kfmt = v => Math.round(v).toLocaleString("en-US");
  function title(sc, text, key) {
    const e = H(sc, text, { y: 78, size: 54, font: "serif", weight: 600 });
    write(e, at(key, 0.1), 1.0);
    return e;
  }
  const L = (sc, text, x, y, size, color, o = {}) => H(sc, text, Object.assign({ x, y, size: size || 24, color: color || C.fg }, o));
  const LL = (sc, text, x, y, size, color, o = {}) => L(sc, text, x, y, size, color, Object.assign({ anchor: "left" }, o));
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
  /* a card: rect + title + optional dim lines; centred on (cx, cy) */
  function card(sc, cx, cy, w, h, color, head, subs = [], o = {}) {
    const r = rect(sc, cx - w / 2, cy - h / 2, w, h, color, o);
    const n = subs.length;
    const t = L(sc, head, cx, cy - (n ? (n * 30) / 2 : 0), o.size || 28, o.color || color, { weight: 700 });
    const s = subs.map((x, i) => L(sc, x, cx, cy - (n * 30) / 2 + 40 + i * 30, o.subSize || 21, C.dim));
    return { r, t, s, els: [r, t, ...s], all: [r, t, ...s] };
  }
  const showCard = (c, t) => { show(c.r, t, 0.4); fadeIn([c.t, ...c.s], t + 0.05, 0.4, { dy: 8 }); };

  /* ---------------------------------------------------------------- 1 discovery */
  function discover(sc, N) {
    title(sc, "Discover your cryptography", "d1");
    // d1: where is it?
    const q = L(sc, "Where is it all?", 800, 440, 60, ACC, { font: "serif", weight: 600 });
    const spots = [["web server settings", 420, 300], ["certificates", 800, 255], ["login tokens", 1180, 300],
      ["VPN", 320, 450], ["SSH keys", 1280, 450], ["backups", 420, 600], ["libraries and binaries", 800, 650], ["application code", 1180, 600]];
    const sp = spots.map(([t, x, y]) => chip(sc, t, C.dim, { x, y, size: 26 }));
    sp.forEach((c, i) => fadeIn(c, at("d1", 0.8) + i * 0.18, 0.4));
    fadeIn(q, frac("d1", 0.55), 0.5);
    fadeOut([q, ...sp], at("d2", 0), 0.4);

    // d2: three places to look (SP 1800-38B)
    const three = [
      card(sc, 340, 400, 420, 190, INFO, "code", ["source, dependencies,", "build pipeline"]),
      card(sc, 800, 400, 420, 190, NEW, "live systems", ["binaries, libraries,", "key stores, certificates"]),
      card(sc, 1260, 400, 420, 190, ACC, "network", ["TLS, SSH, IPsec", "traffic and servers"]),
    ];
    const defn = L(sc, "discovery = a list of every use of cryptography", 800, 220, 32, C.yellow, { font: "serif" });
    const src = L(sc, "NIST SP 1800-38B (preliminary draft): Cryptographic Discovery", 800, 560, 20, C.dim);
    fadeIn(defn, at("d2", 0.3), 0.5);
    three.forEach((c, i) => showCard(c, frac("d2", 0.4 + i * 0.17)));
    fadeIn(src, frac("d2", 0.5), 0.4, { dy: 0 });
    fadeOut([defn, src, ...three.flatMap(c => c.all)], at("d4", 0), 0.4);

    // d4: the sample repository
    const files = N.files, FX = 70, FY = 200, FD = 47;
    const head = LL(sc, `sample repository · ${N.n_files} files`, FX, 160, 24, ACC, { weight: 700 });
    const fl = files.map((f, i) => LL(sc, f, FX + 14, FY + 14 + i * FD, 23, C.fg, { font: "mono" }));
    const fr = files.map((f, i) => rect(sc, FX, FY - 6 + i * FD, 350, 40, C.grid, { rx: 8, sw: 1.5 }));
    fadeIn(head, at("d4", 0.2), 0.4, { dy: 0 });
    fr.forEach((r, i) => show(r, at("d4", 0.4) + i * 0.12, 0.3));
    fl.forEach((t, i) => fadeIn(t, at("d4", 0.45) + i * 0.12, 0.3, { dx: -10, dy: 0 }));
    const planted = card(sc, 1000, 430, 560, 200, ACC, `${N.truth} uses planted`, ["the script knows the correct answer,", "so it can count what the scan misses"], { size: 40 });
    showCard(planted, frac("d4", 0.45));
    fadeOut(planted.all, at("d5", 0), 0.3);

    // d5-d7: the inventory, grouped by the method that found each use
    const TX = { loc: 510, alg: 840, use: 1000, how: 1205 }, TY = 190, DY = 42;
    const hdr = [["location", TX.loc], ["algorithm", TX.alg], ["use", TX.use], ["found by", TX.how]].map(([t, x]) => LL(sc, t, x, TY - 30, 19, C.dim));
    const hl = line(sc, TX.loc - 10, TY - 12, 1540, TY - 12, C.grid, 2);
    const order = ["text rule", "PEM parser", "OID bytes"];
    const colOf = { "text rule": INFO, "PEM parser": NEW, "OID bytes": C.purple };
    const items = [...N.items].sort((a, b) => order.indexOf(a.method) - order.indexOf(b.method));
    const rows = items.map((it, i) => {
      const y = TY + 10 + i * DY, vul = it.quantum.startsWith("broken");
      const alg = it.algorithm + (it.keyBits && it.algorithm === "RSA" ? ` ${it.keyBits}` : "");
      return {
        it, vul,
        els: [LL(sc, it.location, TX.loc, y, 20, C.fg, { font: "mono" }), LL(sc, alg, TX.alg, y, 20, vul ? ACC : C.dim, { weight: 700 }),
          LL(sc, it.use, TX.use, y, 20, C.dim), LL(sc, it.method, TX.how, y, 20, colOf[it.method], { weight: 600 })],
      };
    });
    const byM = m => rows.filter(r => r.it.method === m);
    const mark = (m, t) => {
      const locs = new Set(byM(m).map(r => r.it.location));
      files.forEach((f, i) => { if (locs.has(f)) tl.to(fr[i], { stroke: colOf[m], fill: hexA(colOf[m], 0.18), duration: 0.3 }, t); });
    };
    fadeIn(hdr, at("d5", 0.1), 0.3, { dy: 0 });
    draw(hl, at("d5", 0.1), 0.4);
    byM("text rule").forEach((r, i) => fadeIn(r.els, at("d5", 0.3) + i * 0.1, 0.3, { dy: 6 }));
    mark("text rule", at("d5", 0.6));
    byM("PEM parser").forEach((r, i) => fadeIn(r.els, frac("d5", 0.55) + i * 0.25, 0.3, { dy: 6 }));
    mark("PEM parser", frac("d5", 0.6));
    byM("OID bytes").forEach((r, i) => fadeIn(r.els, frac("d6", 0.55) + i * 0.1, 0.3, { dy: 6 }));
    mark("OID bytes", frac("d6", 0.6));
    const oid = chip(sc, `RSA identifier in bytes:  ${N.oid}`, C.purple, { x: 1020, y: 790, size: 22, font: "mono" });
    fadeIn(oid, frac("d6", 0.3), 0.4);
    fadeOut(oid, at("d7", 0), 0.3);

    const sum = L(sc, `found ${N.found} of ${N.truth}`, 760, 770, 36, OK, { weight: 700 });
    const miss = chip(sc, `missed: ${N.missed[0][0]} (${N.missed[0][1]}) · the name comes from an environment variable`, BAD, { x: 800, y: 842, size: 22 });
    fadeIn(sum, at("d7", 0.4), 0.4);
    const mi = files.indexOf(N.missed[0][0]);
    tl.to(fr[mi], { stroke: BAD, fill: hexA(BAD, 0.25), strokeWidth: 3.5, duration: 0.3 }, frac("d7", 0.35));
    fadeIn(miss, frac("d7", 0.4), 0.4);
    const vulN = rows.filter(r => r.vul).length;
    const vtxt = L(sc, `${vulN} of ${N.found} are public-key: Shor breaks them`, 1160, 770, 24, ACC);
    fadeIn(vtxt, frac("d7", 0.65), 0.4, { dy: 0 });

    const table = [...hdr, hl, ...rows.flatMap(r => r.els), head, ...fl, ...fr, sum, miss, vtxt];
    fadeOut(table, at("d8", 0), 0.4);

    // d8: combine methods
    const m = [
      card(sc, 340, 390, 400, 170, INFO, "scan code", ["finds names in text"]),
      card(sc, 800, 390, 400, 170, NEW, "scan files", ["keys, certificates, binaries"]),
      card(sc, 1260, 390, 400, 170, ACC, "watch the network", ["TLS · SSH · IPsec", "captures or active scans"]),
    ];
    const comb = L(sc, "each method sees what the others miss", 800, 570, 30, C.yellow, { font: "serif" });
    m.forEach((c, i) => showCard(c, at("d8", 0.1 + i * 0.25)));
    tl.to(m[2].r, { strokeWidth: 5, duration: 0.3 }, frac("d8", 0.6));
    fadeIn(comb, frac("d8", 0.5), 0.4);
    fadeOut([comb, ...m.flatMap(c => c.all)], at("d9", 0), 0.4);

    // d9: one CBOM entry
    const e = N.entry;
    const lines = ["{", ...Object.entries(e).map(([k, v], i, a) => `  "${k}": ${JSON.stringify(v)}${i < a.length - 1 ? "," : ""}`), "}"];
    const cb = codeBox(sc, lines, { x: 180, y: 220, size: 28, w: 640 });
    fadeIn(cb.el, at("d9", 0.2), 0.5);
    const cl = L(sc, "CBOM", 1180, 270, 64, ACC, { weight: 700 });
    const cl2 = L(sc, "cryptography bill of materials", 1180, 330, 28, C.dim);
    fadeIn([cl, cl2], at("d9", 0.4), 0.5);
    const qs = [["where?", 1, INFO], ["which algorithm?", 2, ACC], ["for what use?", 3, NEW]].map(([t, row, col], i) => {
      const c = chip(sc, t, col, { x: 1180, y: 440 + i * 90, size: 30 });
      fadeIn(c, frac("d9", 0.55 + i * 0.13), 0.4);
      tl.to(cb.rows[row], { backgroundColor: hexA(col, 0.25), duration: 0.3 }, frac("d9", 0.55 + i * 0.13));
      return c;
    });
    const note = L(sc, "simplified: not the full CycloneDX CBOM schema", 500, 700, 20, C.dim);
    fadeIn(note, frac("d9", 0.6), 0.4, { dy: 0 });
  }

  /* ---------------------------------------------------------------- 2 readiness assessment */
  function assess(sc, N) {
    title(sc, "Assess and prioritize", "a1");
    // a1: four readiness steps
    const steps = [["1", "roadmap", INFO], ["2", "inventory", NEW], ["3", "ask vendors", ACC], ["4", "supply chain", C.purple]];
    const st = steps.map(([n, t, col], i) => card(sc, 245 + i * 370, 420, 320, 170, col, n, [t], { size: 52, subSize: 30 }));
    st.forEach((c, i) => showCard(c, frac("a1", [0.18, 0.3, 0.55, 0.78][i])));
    const who = L(sc, "CISA · NSA · NIST quantum-readiness factsheet (as cited in SP 1800-38B)", 800, 580, 22, C.dim);
    fadeIn(who, at("a1", 0.5), 0.4, { dy: 0 });
    fadeOut([who, ...st.flatMap(c => c.all)], at("a2", 0), 0.4);

    // a2-a4: Mosca's inequality as bars
    const X0 = 220, PX = 42, ZV = N.z;                    // pixels per year
    const bar = (y, from, yrs, col, label) => {
      const r = rect(sc, X0 + from * PX, y, yrs * PX, 60, col, { fill: hexA(col, 0.3), rx: 6 });
      const t = L(sc, label, X0 + (from + yrs / 2) * PX, y + 30, 26, C.fg, { weight: 600 });
      return [r, t];
    };
    const ex = 16, ey = 6;                                 // drawing only: an example shape, no unit labels
    const bx = bar(300, 0, ex, INFO, "x · stay secret");
    const by = bar(300, ex, ey, NEW, "y · migrate");
    const bz = bar(420, 0, 13, C.grid, "z · until the machine exists");
    const m1 = L(sc, "Mosca", 800, 190, 34, C.yellow, { font: "serif", weight: 600 });
    fadeIn(m1, at("a2", 0.2), 0.4);
    fadeIn(bx, frac("a2", 0.4), 0.5, { dy: 0 });
    fadeIn(by, frac("a2", 0.72), 0.5, { dy: 0 });
    fadeIn(bz, at("a3", 0.3), 0.5, { dy: 0 });
    const zl = line(sc, X0 + 13 * PX, 280, X0 + 13 * PX, 500, C.fg, 3, "7 6");
    show(zl, frac("a3", 0.55), 0.4);
    const gap = rect(sc, X0 + 13 * PX, 296, (ex + ey - 13) * PX, 68, BAD, { fill: hexA(BAD, 0.2), sw: 3.5 });
    show(gap, frac("a3", 0.7), 0.4);
    const ineq = L(sc, "x + y > z   →   you have a problem", 800, 590, 46, BAD, { font: "serif", weight: 600 });
    fadeIn(ineq, frac("a3", 0.65), 0.5);
    const assume = chip(sc, `we assume z = ${ZV} years · an assumption, not a forecast`, C.yellow, { x: 800, y: 700, size: 28 });
    fadeIn(assume, at("a4", 0.3), 0.5);
    fadeOut([m1, ...bx, ...by, ...bz, zl, gap, ineq, assume], at("a5", 0), 0.4);

    // a5-a9: the assets on a years axis
    const AX = 640, YP = 24, AY = 215, AD = 66;           // axis start, pixels per year, first row, row step
    const names = N.assets.filter(a => a.priority !== "keep");
    const hdr = [LL(sc, "asset (made up)", 70, 160, 20, C.dim), LL(sc, "use", 405, 160, 20, C.dim),
      LL(sc, "x + y, in years", AX, 125, 20, C.dim), L(sc, "late", 1375, 160, 20, C.dim)];
    const ticks = [0, 5, 10, 15, 20, 25].flatMap(v => [line(sc, AX + v * YP, AY - 30, AX + v * YP, AY + names.length * AD - 30, C.faint, 1.5),
      L(sc, String(v), AX + v * YP, AY + names.length * AD - 10, 18, C.dim)]);
    const rows = names.map((a, i) => {
      const y = AY + i * AD;
      const nm = LL(sc, a.name, 70, y, 23, C.fg, { weight: 600 });
      const use = LL(sc, a.use, 405, y, 20, C.dim);
      const rx = rect(sc, AX, y - 18, Math.max(a.x * YP, 2), 36, INFO, { fill: hexA(INFO, 0.35), rx: 4, sw: 1.5 });
      const ry = rect(sc, AX + a.x * YP, y - 18, a.y * YP, 36, NEW, { fill: hexA(NEW, 0.35), rx: 4, sw: 1.5 });
      const late = a.x + a.y - ZV;
      const red = rect(sc, AX + Math.min(ZV, a.x + a.y) * YP, y - 22, Math.max(0, late) * YP, 44, BAD, { fill: hexA(BAD, 0.4), rx: 4, sw: 2.5 });
      const lt = L(sc, String(a.late), 1375, y, 26, a.late ? BAD : OK, { font: "mono", weight: 700 });
      return { a, y, nm, use, rx, ry, red, lt, base: [nm, use], bars: [rx, ry] };
    });
    const zx = AX + ZV * YP;
    const zline = line(sc, zx, AY - 34, zx, AY + names.length * AD - 30, C.yellow, 4, "8 6");
    const zlab = L(sc, `z = ${ZV}`, zx, AY - 55, 24, C.yellow, { weight: 700 });
    const key = [chip(sc, "x", INFO, { x: 1330, y: 112, size: 18 }), chip(sc, "y", NEW, { x: 1390, y: 112, size: 18 }), chip(sc, "past z", BAD, { x: 1485, y: 112, size: 18 })];
    fadeIn(hdr, at("a5", 0.1), 0.3, { dy: 0 });
    fadeIn(key, at("a5", 0.2), 0.3, { dy: 0 });
    show(ticks.filter(e => e.tagName === "line"), at("a5", 0.2), 0.4);
    fadeIn(ticks.filter(e => e.tagName !== "line"), at("a5", 0.2), 0.4, { dy: 0 });
    show(zline, at("a5", 0.4), 0.4);
    fadeIn(zlab, at("a5", 0.4), 0.4, { dy: 0 });
    const row = n => rows.find(r => r.a.name === n);
    const showRow = (r, t) => { fadeIn(r.base, t, 0.3, { dx: -8, dy: 0 }); show(r.bars, t + 0.15, 0.4); };
    const showLate = (r, t) => { if (r.a.late) show(r.red, t, 0.4); fadeIn(r.lt, t + 0.15, 0.3, { dy: 0 }); };
    const med = row("patient records upload"), fw = row("firmware update signature"), tok = row("login access tokens");
    showRow(med, at("a5", 0.5)); showLate(med, frac("a5", 0.45));
    const hn = chip(sc, "record now, decrypt later", BAD, { x: 1000, y: 772, size: 28 });
    fadeIn(hn, frac("a5", 0.65), 0.4);
    fadeOut(hn, at("a6", 0), 0.3);
    showRow(fw, at("a6", 0.8)); showLate(fw, frac("a6", 0.7));
    const sg = chip(sc, "signature: x = how long it must stay trusted", INFO, { x: 1000, y: 772, size: 28 });
    fadeIn(sg, frac("a6", 0.2), 0.4);
    fadeOut(sg, at("a7", 0), 0.3);
    showRow(tok, at("a7", 0.2)); showLate(tok, frac("a7", 0.55));
    const rest = rows.filter(r => ![med, fw, tok].includes(r));
    rest.forEach((r, i) => { showRow(r, frac("a7", 0.65) + i * 0.1); showLate(r, at("a8", 0.2) + i * 0.1); });

    // a8: score and priority
    const sh = [L(sc, "score", 1450, 160, 20, C.dim), L(sc, "group", 1535, 160, 20, C.dim)];
    const pc = { P1: BAD, P2: ACC, P3: C.dim };
    const sc2 = rows.map(r => [L(sc, String(r.a.score), 1450, r.y, 24, C.fg, { font: "mono" }), L(sc, r.a.priority, 1535, r.y, 26, pc[r.a.priority], { weight: 700 })]);
    const rule = L(sc, `score = late × importance × exposure (our example) · P1 if score ≥ ${N.p1_score}`, 800, 772, 24, C.yellow);
    fadeIn(rule, at("a8", 0.3), 0.4);
    fadeIn(sh, frac("a8", 0.3), 0.3, { dy: 0 });
    sc2.forEach((e, i) => fadeIn(e, frac("a8", 0.4) + i * 0.12, 0.3, { dy: 0 }));
    const kp = N.assets.find(a => a.priority === "keep");
    const keep = L(sc, `${kp.name}: no public key, keep`, 800, 825, 22, OK);
    fadeIn(keep, frac("a8", 0.85), 0.4, { dy: 0 });

    // a9: move z
    fadeOut([rule, keep, ...sc2.flat(), ...sh], at("a9", 0), 0.3);
    const counts = N.zs.map(z => L(sc, `z = ${z} years: ${N.late_count[String(z)]} of ${N.n_pk} public-key assets late`, 800, 790, 32, C.yellow, { weight: 600 }));
    const moveZ = (z, t) => {
      const x = AX + z * YP;
      tl.to(zline, { attr: { x1: x, x2: x }, duration: 0.7 }, t);
      tl.to(zlab, { left: x, duration: 0.7 }, t);
      swapText(zlab, t + 0.35, `z = ${z}`);
      rows.forEach(r => {
        const late = N.late_by_z[String(z)][r.a.name];
        tl.set(r.red, { autoAlpha: 1 }, t);
        tl.to(r.red, { attr: { x: AX + Math.min(z, r.a.x + r.a.y) * YP, width: late * YP }, strokeOpacity: late ? 1 : 0, duration: 0.7 }, t);
        fadeIn(r.lt, t, 0.1, { dy: 0 });
        swapText(r.lt, t + 0.35, String(late));
        tl.to(r.lt, { color: late ? BAD : OK, duration: 0.2 }, t + 0.35);
      });
    };
    const z1 = N.zs[0], z2 = N.zs[N.zs.length - 1];
    const i1 = 0, i2 = N.zs.length - 1;
    moveZ(z1, at("a9", 0.4));
    fadeIn(counts[i1], at("a9", 0.9), 0.4);
    fadeOut(counts[i1], frac("a9", 0.56), 0.2);
    moveZ(z2, frac("a9", 0.55));
    fadeIn(counts[i2], frac("a9", 0.66), 0.4);
  }

  /* ---------------------------------------------------------------- 3 crypto-agility */
  function agility(sc, N) {
    title(sc, "Crypto-agility", "g1");
    // g1: the NIST definition
    const quote = L(sc, "“Cryptographic (crypto) agility refers to the capabilities needed to replace and adapt cryptographic algorithms in protocols, applications, software, hardware, firmware, and infrastructures while preserving security and ongoing operations.”",
      800, 400, 38, C.fg, { font: "serif", wrap: 1180 });
    const qs = L(sc, "NIST CSWP 39upd1 (June 2026)", 800, 590, 24, C.dim);
    const nl = chip(sc, "this migration will not be the last one", ACC, { x: 800, y: 210, size: 28 });
    fadeIn(nl, at("g1", 0.3), 0.4);
    fadeIn(quote, frac("g1", 0.35), 0.7);
    fadeIn(qs, frac("g1", 0.45), 0.4, { dy: 0 });
    fadeOut([nl, quote, qs], at("g2", 0), 0.4);

    // g2: application -> interface <- policy -> registry
    const app = card(sc, 250, 330, 300, 150, INFO, "application", ["sign(policy, message)"]);
    const api = card(sc, 700, 330, 300, 150, ACC, "crypto interface", ["picks by identifier"]);
    const pol = card(sc, 700, 190, 300, 80, C.yellow, "policy (config)", [], { size: 26 });
    const algs = Object.keys(N.sizes);
    const reg = algs.map((a, i) => chip(sc, a, NEW, { x: 1250, y: 210 + i * 80, size: 24, font: "mono" }));
    const a1 = arrow(sc, 402, 330, 546, 330, C.dim, 4, 14);
    const a2 = arrow(sc, 700, 231, 700, 253, C.yellow, 4, 10);
    const a3 = algs.map((a, i) => arrow(sc, 852, 330, 1100, 210 + i * 80, C.faint, 3, 10));
    showCard(app, at("g2", 0.2));
    drawArrow(a1, frac("g2", 0.2), 0.4);
    showCard(api, frac("g2", 0.3));
    reg.forEach((c, i) => { fadeIn(c, frac("g2", 0.4) + i * 0.1, 0.3, { dy: 0 }); drawArrow(a3[i], frac("g2", 0.4) + i * 0.1, 0.4); });
    showCard(pol, frac("g2", 0.65));
    drawArrow(a2, frac("g2", 0.75), 0.3);
    const never = L(sc, "no algorithm name in the application", 250, 440, 21, INFO);
    fadeIn(never, frac("g2", 0.8), 0.4, { dy: 0 });

    // g4: three policies (the picture above stays), g5: the old document
    const cols = [330, 800, 1270];
    const pcards = N.policies.map((p, i) => {
      const x = cols[i], r = rect(sc, x - 215, 560, 430, 150, [INFO, C.yellow, NEW][i]);
      const t = L(sc, p.name, x, 590, 28, [INFO, C.yellow, NEW][i], { weight: 700 });
      const s = L(sc, `signs with ${p.sign_with}`, x, 635, 22, C.fg, { font: "mono" });
      const ac = L(sc, `accepts ${p.accept.join(", ")}`, x, 678, 17, C.dim, { font: "mono" });
      return { r, els: [r, t, s, ac], inner: [t, s, ac] };
    });
    pcards.forEach((c, i) => {
      const t = frac("g4", [0.12, 0.42, 0.78][i]);
      show(c.r, t, 0.4); fadeIn(c.inner, t + 0.05, 0.4, { dy: 8 });
      const k = algs.indexOf(N.policies[i].sign_with);
      tl.to(reg[k], { backgroundColor: hexA([INFO, C.yellow, NEW][i], 0.55), duration: 0.3 }, t);
      tl.to(ae(a3[k])[0], { stroke: [INFO, C.yellow, NEW][i], duration: 0.3 }, t);
      tl.to(ae(a3[k])[1], { fill: [INFO, C.yellow, NEW][i], duration: 0.3 }, t);
    });
    const oldL = L(sc, "an old ed25519 document under each policy:", 800, 750, 22, C.dim);
    const verdict = N.steps.map((s, i) => chip(sc, s.old === "ok" ? "ok" : "REJECTED", s.old === "ok" ? OK : BAD, { x: cols[i], y: 805, size: 28 }));
    fadeIn(oldL, at("g5", 0.2), 0.4, { dy: 0 });
    verdict.forEach((c, i) => fadeIn(c, at("g5", 0.4) + i * 0.4, 0.3));
    pulse(verdict[2], frac("g5", 0.6), 1.2, 0.6);

    const top = [...app.all, ...api.all, ...pol.all, ...reg, ...ae(a1), ...ae(a2), ...a3.flatMap(ae), never];
    fadeOut([...top, ...pcards.flatMap(c => c.els), oldL, ...verdict], at("g6", 0), 0.4);

    // g6: the envelope; the identifier is inside the signed bytes
    const env = (y, alg, algCol) => {
      const parts = [[330, 420, "alg", alg, algCol], [760, 300, "msg", "invoice", INFO], [1180, 440, "sig", "signature", NEW]];
      return parts.map(([x, w, k, v, col]) => card(sc, x, y, w, 100, col, v, [k], { size: 26, subSize: 18 }));
    };
    const e1 = env(300, "ed25519+ml-dsa-65", C.yellow);
    const br = S(sc.svg, "path", { d: "M130,365 L130,385 L910,385 L910,365" }, { fill: "none", stroke: OK, strokeWidth: 3 });
    hide(br);
    const brl = L(sc, "the signature covers the identifier and the message", 520, 415, 24, OK);
    e1.forEach((c, i) => showCard(c, at("g6", 0.2) + i * 0.15));
    draw(br, frac("g6", 0.2), 0.5);
    fadeIn(brl, frac("g6", 0.25), 0.4, { dy: 0 });
    const atk = L(sc, "attacker: drop the ML-DSA half, relabel", 800, 500, 28, BAD, { weight: 600 });
    fadeIn(atk, frac("g6", 0.45), 0.4);
    const e2 = env(600, "ed25519", BAD);
    e2.forEach((c, i) => showCard(c, frac("g6", 0.55) + i * 0.12));
    const rej = chip(sc, N.downgrade, BAD, { x: 800, y: 730, size: 28, font: "mono" });
    fadeIn(rej, frac("g6", 0.82), 0.4);
    fadeOut([...e1.flatMap(c => c.all), ...e2.flatMap(c => c.all), br, brl, atk, rej], at("g7", 0), 0.4);

    // g7: signature sizes against the old field
    const names = Object.entries(N.sizes).sort((a, b) => a[1] - b[1]);
    const BX = 520, PB = 880 / Math.max(...names.map(n => n[1]));
    const head = L(sc, "signature size in bytes", 800, 190, 28, C.dim);
    fadeIn(head, at("g7", 0.2), 0.4, { dy: 0 });
    names.forEach(([n, v], i) => {
      const y = 280 + i * 105, fits = N.fits[n];
      const lb = L(sc, n, BX - 24, y, 26, C.fg, { anchor: "right", font: "mono" });
      const b = rect(sc, BX, y - 28, 2, 56, fits ? OK : BAD, { fill: hexA(fits ? OK : BAD, 0.35), rx: 5 });
      const vt = L(sc, kfmt(v), fits && v > 200 ? BX + N.old_field * PB + 16 : BX + v * PB + 18, y, 26, fits ? OK : BAD, { anchor: "left", weight: 700, font: "mono" });
      fadeIn(lb, at("g7", 0.3) + i * 0.15, 0.3, { dy: 0 });
      show(b, at("g7", 0.35) + i * 0.15, 0.1);
      tl.to(b, { attr: { width: Math.max(4, v * PB) }, duration: 0.8 }, at("g7", 0.4) + i * 0.15);
      fadeIn(vt, at("g7", 1.0) + i * 0.15, 0.3, { dy: 0 });
      sc["bar" + i] = [lb, b, vt];
    });
    const fx = BX + N.old_field * PB;
    const fld = line(sc, fx, 235, fx, 660, C.yellow, 4, "8 6");
    const fl = L(sc, `old field: ${N.old_field} bytes`, fx + 14, 678, 26, C.yellow, { anchor: "left", weight: 600 });
    show(fld, frac("g7", 0.6), 0.4);
    fadeIn(fl, frac("g7", 0.65), 0.4, { dy: 0 });
    const barsAll = names.flatMap((_, i) => sc["bar" + i]);
    fadeOut([head, ...barsAll, fld, fl], at("g8", 0), 0.4);

    // g8: the crypto gateway
    const leg = card(sc, 270, 420, 340, 200, C.dim, "legacy system", ["old cryptography", "cannot change"], { color: C.fg });
    const gw = card(sc, 800, 420, 340, 200, ACC, "crypto gateway", ["new policy,", "new algorithms"]);
    const net = card(sc, 1330, 420, 340, 200, INFO, "network", ["peers and clients"]);
    const w1 = arrow(sc, 442, 420, 626, 420, C.dim, 5, 16), w2 = arrow(sc, 972, 420, 1156, 420, OK, 7, 18);
    const t1 = L(sc, "old", 534, 385, 24, C.dim), t2 = L(sc, "post-quantum", 1064, 385, 24, OK, { weight: 700 });
    showCard(leg, at("g8", 0.2));
    showCard(gw, frac("g8", 0.4));
    showCard(net, frac("g8", 0.55));
    drawArrow(w1, frac("g8", 0.5), 0.4); fadeIn(t1, frac("g8", 0.55), 0.3, { dy: 0 });
    drawArrow(w2, frac("g8", 0.7), 0.4); fadeIn(t2, frac("g8", 0.75), 0.3, { dy: 0 });
    const warn = L(sc, "keep the short old link inside a protected zone, and plan to replace the system", 800, 620, 24, C.dim);
    fadeIn(warn, frac("g8", 0.8), 0.4, { dy: 0 });
  }

  /* ---------------------------------------------------------------- 4 migration strategy */
  function strategy(sc, N) {
    title(sc, "Migration strategy", "s1");
    // s1-s3: the order of work
    const rowsDef = [
      ["1", "key establishment", "recorded traffic is exposed later", BAD],
      ["2", "signatures that live long", "firmware keys, root certificates", ACC],
      ["3", "everything else", "short-lived signatures and the rest", C.dim],
    ];
    const rows = rowsDef.map(([n, a, b, col], i) => {
      const y = 230 + i * 140;
      const r = rect(sc, 120, y - 55, 900, 110, col === C.dim ? C.grid : col);
      const nn = L(sc, n, 180, y, 52, col, { weight: 700 });
      const ta = LL(sc, a, 250, y - 18, 32, C.fg, { weight: 700 });
      const tb = LL(sc, b, 250, y + 24, 22, C.dim);
      return { r, els: [nn, ta, tb], all: [r, nn, ta, tb] };
    });
    const showRow = (i, t) => { show(rows[i].r, t, 0.4); fadeIn(rows[i].els, t + 0.05, 0.4, { dy: 8 }); };
    showRow(0, frac("s1", 0.3));
    const hn = chip(sc, "harvest now, decrypt later", BAD, { x: 1290, y: 230, size: 26 });
    fadeIn(hn, frac("s1", 0.65), 0.4);
    fadeOut(hn, at("s2", 0), 0.3);
    const hy = card(sc, 1305, 300, 470, 230, NEW, "X25519MLKEM768", ["hybrid TLS 1.3 group (RFC 10024)", "X25519 + ML-KEM-768", "ML-KEM-768: NIST default"], { size: 32 });
    showCard(hy, at("s2", 0.3));
    showRow(1, at("s3", 0.2));
    showRow(2, frac("s3", 0.4));
    fadeOut(hy.all, at("s3", 0), 0.3);
    const acts = ["upgrade it", "add a gateway", "replace it"].map((t, i) => chip(sc, t, [OK, ACC, BAD][i], { x: 1290, y: 270 + i * 100, size: 30 }));
    const actl = L(sc, "for each asset:", 1290, 190, 24, C.dim);
    fadeIn(actl, frac("s3", 0.45), 0.4, { dy: 0 });
    acts.forEach((c, i) => fadeIn(c, frac("s3", [0.55, 0.68, 0.84][i]), 0.4));
    fadeOut([...rows.flatMap(r => r.all), actl, ...acts], at("s4", 0), 0.4);

    // s4-s6: the published dates
    const X = y => 100 + (y - 2026) * 128, AY = 420;             // x of 1 January of year y
    const axis = line(sc, X(2026), AY, X(2037) - 20, AY, C.grid, 4);
    const yrs = [];
    for (let y = 2026; y <= 2036; y++) {
      yrs.push(line(sc, X(y), AY - 10, X(y), AY + 10, C.grid, 3));
      yrs.push(L(sc, String(y), X(y) + 64, AY + 34, 22, C.dim, { font: "mono" }));
    }
    draw(axis, at("s4", 0.1), 0.8);
    show(yrs.filter(e => e.tagName === "line"), at("s4", 0.5), 0.4);
    fadeIn(yrs.filter(e => e.tagName !== "line"), at("s4", 0.5), 0.4, { dy: 0 });
    const nl = L(sc, "NIST IR 8547 · quantum-vulnerable public-key cryptography, in NIST standards", 800, 175, 26, C.fg, { weight: 600 });
    fadeIn(nl, at("s4", 0.4), 0.4);
    const dep = rect(sc, X(2031), AY - 100, X(2036) - X(2031), 70, ACC, { fill: hexA(ACC, 0.22) });
    const depT = L(sc, "deprecated after 2030", (X(2031) + X(2036)) / 2, AY - 65, 28, ACC, { weight: 700 });
    const dis = rect(sc, X(2036), AY - 100, X(2037) - X(2036) + 20, 70, BAD, { fill: hexA(BAD, 0.3) });
    const disT = L(sc, "disallowed after 2035", X(2037) + 20, AY - 135, 28, BAD, { weight: 700, anchor: "right" });
    show(dep, frac("s4", 0.35), 0.4); fadeIn(depT, frac("s4", 0.4), 0.4, { dy: 0 });
    show(dis, frac("s4", 0.72), 0.4); fadeIn(disT, frac("s4", 0.75), 0.4, { dy: 0 });
    // federal deadlines
    const fed = L(sc, "US federal high value assets and high impact systems (EO 14412, OMB M-26-15)", 800, 715, 26, INFO, { weight: 600 });
    const m1x = X(2031), m2x = X(2032);
    const f1 = line(sc, m1x, AY + 52, m1x, 595, INFO, 4), f2 = line(sc, m2x, AY + 52, m2x, 515, C.purple, 4);
    const c1 = chip(sc, "key establishment: by 31 Dec 2030", INFO, { x: m1x - 110, y: 620, size: 26 });
    const c2 = chip(sc, "signatures: by 31 Dec 2031", C.purple, { x: m2x + 150, y: 540, size: 26 });
    fadeIn(fed, at("s5", 0.3), 0.4);
    show(f1, frac("s5", 0.55), 0.3); fadeIn(c1, frac("s5", 0.6), 0.4);
    show(f2, frac("s5", 0.8), 0.3); fadeIn(c2, frac("s5", 0.82), 0.4);
    // s6
    const bind = chip(sc, "these two dates bind US federal agencies, not everyone · check your own rules", C.yellow, { x: 800, y: 815, size: 28 });
    fadeIn(bind, at("s6", 0.3), 0.4);
    fadeOut([axis, ...yrs, nl, dep, depT, dis, disT, fed, f1, f2, c1, c2, bind], at("s7", 0), 0.4);

    // s7: test, then the loop
    const test = chip(sc, "test first: large keys and signatures can break old devices and protocols", BAD, { x: 800, y: 190, size: 28 });
    fadeIn(test, at("s7", 0.3), 0.4);
    const loop = [["discover", 800, 330, INFO], ["assess", 1100, 510, NEW], ["migrate", 800, 690, ACC], ["monitor", 500, 510, C.purple]];
    const nodes = loop.map(([t, x, y, col]) => chip(sc, t, col, { x, y, size: 36 }));
    const la = [arrow(sc, 895, 355, 1060, 465, C.dim, 4, 14), arrow(sc, 1060, 555, 895, 665, C.dim, 4, 14),
      arrow(sc, 705, 665, 540, 555, C.dim, 4, 14), arrow(sc, 540, 465, 705, 355, C.dim, 4, 14)];
    nodes.forEach((c, i) => { const t = frac("s7", 0.55 + i * 0.11); fadeIn(c, t, 0.3); drawArrow(la[i], t + 0.2, 0.3); });
    fadeOut([test, ...nodes, ...la.flatMap(ae)], at("s8", 0), 0.4);

    // s8: next episode
    const nx = (DATA.series.find(s => s.n === 9) || { n: 9, title: "Build with Open Quantum Safe" });
    const nr = rect(sc, 450, 300, 700, 260, OK, { rx: 18, sw: 3, dash: "12 9" });
    const n1 = L(sc, `Next · Episode ${nx.n}`, 800, 370, 28, C.dim, { font: "mono" });
    const n2 = L(sc, nx.title, 800, 440, 46, OK, { font: "serif", weight: 600 });
    const n3 = L(sc, "run the algorithms yourself", 800, 510, 28, C.fg);
    show(nr, at("s8", 0.3), 0.4);
    fadeIn([n1, n2, n3], at("s8", 0.4), 0.5, { stagger: 0.25 });
  }

  return { discover, assess, agility, strategy };
})();
