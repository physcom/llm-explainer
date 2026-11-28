/* Episode 20 - Loss, evals and context. Contract: OUTLINE.md. N = episodes/ep20.py nums(). */
SCENES_BY_EP.ep20 = (() => {
  const hide = els => gsap.set(els, { autoAlpha: 0 });
  const PINK = C.pink || "#ee82c6";
  const TEA = C.blue, STU = C.orange;                       // teacher and student: one colour each
  const k = v => Math.round(v).toLocaleString("en-US");
  const m = v => (v < 0 ? "−" + Math.abs(v) : String(v));    // a real minus sign
  const f = (v, n) => (v < 0 ? "−" : "") + Math.abs(v).toFixed(n);
  /* text with a real superscript: base, then exponent (HTML <sup>); not for write() */
  function powT(sc, base, exp, x, y, size, color, o = {}) {
    const e = L(sc, "", x, y, size, color, o);
    e.innerHTML = base.map((b, i) => `${b}<sup style="font-size:0.55em">${exp[i]}</sup>`).join(o.sep || "");
    return e;
  }
  const usd = v => "$" + v.toFixed(2);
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
  function circ(sc, cx, cy, r, color, a = 1) {
    const c = S(sc.svg, "circle", { cx, cy, r }, { fill: hexA(color, a), stroke: color, strokeWidth: 2.5 });
    hide(c);
    return c;
  }
  /* a row of word chips, centred on cx */
  function words(sc, list, cx, y, color, size = 26) {
    const cs = list.map(w => chip(sc, w, color, { y, size, font: "mono" }));
    rowLayout(cs, cx, 12);
    return cs;
  }
  const recolor = (els, col, t) => tl.to(els, { borderColor: col, backgroundColor: hexA(col, 0.18), duration: 0.3 }, t);

  /* ---------------------------------------------------------------- 1 the likelihood of a text */
  function nll(sc, N) {
    const F = N.F, R = N.sent.rows;
    title(sc, "The likelihood of a text", "n1");
    // n1: part 4
    const part = chip(sc, "Part 4 · Math by hand", PINK, { x: 800, y: 300, size: 34 });
    const pen = L(sc, "likelihood  ·  cross-entropy  ·  perplexity  ·  KL  ·  BLEU  ·  ROUGE  ·  the cost of a chat", 800, 420, 28, PINK);
    const sub = L(sc, "every number on screen comes from a small Python file that you can run", 800, 500, 26, C.dim);
    fadeIn(part, at("n1", 0.5), 0.4);
    fadeIn(pen, frac("n1", 0.45), 0.5);
    fadeIn(sub, frac("n1", 0.65), 0.4);
    fadeOut([part, sub, pen], at("n2", 0), 0.4);

    // n2: the product rule
    const f1 = L(sc, "P(text)  =  P(w₁) × P(w₂ | w₁) × P(w₃ | w₁ w₂) × …", 800, 400, 48, C.yellow, { font: "serif", weight: 600 });
    const f2 = L(sc, "the model gives one probability for each next token; multiply them", 800, 490, 26, C.dim);
    write(f1, at("n2", 0.3), 1.4);
    fadeIn(f2, frac("n2", 0.6), 0.4);
    fadeOut([f1, f2], at("n3", 0), 0.4);

    // n3: the table of six probabilities
    const CX = { prev: 230, word: 390, p: 580, lp: 790 }, Y0 = 250, DY = 56;
    const hd = [L(sc, "after", CX.prev, 190, 22, C.dim), L(sc, "next word", CX.word, 190, 22, C.dim),
      L(sc, "P", CX.p, 190, 24, C.yellow, { weight: 600 }), L(sc, "ln P", CX.lp, 190, 24, C.teal, { weight: 600 })];
    const hline = line(sc, 140, 214, 900, 214, C.grid, 2);
    const rows = R.map((r, i) => {
      const y = Y0 + i * DY;
      return {
        prev: L(sc, r.prev === "." ? "(start)" : r.prev, CX.prev, y, 26, C.dim, { font: "mono" }),
        word: L(sc, r.word, CX.word, y, 28, C.fg, { font: "mono", weight: 600 }),
        p: L(sc, r.p.toFixed(4), CX.p, y, 28, C.yellow, { font: "mono" }),
        lp: L(sc, f(r.logp, 3), CX.lp, y, 28, C.teal, { font: "mono" }),
      };
    });
    const toy = L(sc, `toy word bigram model: ${N.corpus_words} words of text, ${N.vocab}-word vocabulary`, 520, 790, 20, C.dim);
    const prodL = L(sc, `product of the six P  =  ${F.prod.toFixed(4)}`, 520, Y0 + 6 * DY + 24, 32, C.yellow, { font: "serif", weight: 600 });
    fadeIn([...hd.slice(0, 3), hline], at("n3", 0.2), 0.4, { dy: 0 });
    rows.forEach((r, i) => fadeIn([r.prev, r.word, r.p], at("n3", 0.5) + i * 0.3, 0.3, { dx: -10, dy: 0 }));
    fadeIn(toy, at("n3", 0.8), 0.4);
    write(prodL, frac("n3", 0.75), 0.8);

    // n4: a long text underflows (right panel)
    const PX = 1235;
    const pan = rect(sc, PX - 265, 160, 530, 470, C.grid, { fill: hexA(C.grid, 0.12) });
    const u1 = L(sc, `${k(F.uf_n)} tokens, P = ${F.uf_p} each`, PX, 230, 28, C.fg);
    const u2 = powT(sc, [String(F.uf_p), "  ≈  10"], [k(F.uf_n), "−" + Math.abs(F.uf_exp)], PX, 320, 50, C.yellow, { font: "serif", weight: 600 });
    const u3 = L(sc, "in a 64-bit float:  0.0", PX, 420, 34, C.red, { font: "mono", weight: 600 });
    const u4 = L(sc, "too small: it becomes zero", PX, 480, 24, C.dim);
    show(pan, at("n4", 0.1), 0.4);
    fadeIn(u1, at("n4", 0.3), 0.4);
    fadeIn(u2, frac("n4", 0.25), 0.5);
    fadeIn([u3, u4], frac("n4", 0.6), 0.4);
    pulse(u3, frac("n4", 0.8), 1.08);
    fadeOut([u1, u2, u3, u4], at("n5", 0), 0.4);

    // n5: add logs
    const l1 = L(sc, "ln(a × b)  =  ln a  +  ln b", PX, 230, 40, C.teal, { font: "serif", weight: 600 });
    const l2 = L(sc, `${k(F.uf_n)} × ln ${F.uf_p}  =  −${Math.abs(F.uf_logsum).toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}`, PX, 330, 30, C.fg, { font: "mono" });
    const l3 = L(sc, "a sum of logs: no underflow", PX, 390, 24, C.green);
    write(l1, at("n5", 0.2), 0.9);
    fadeIn(hd[3], frac("n5", 0.3), 0.3, { dy: 0 });
    rows.forEach((r, i) => fadeIn(r.lp, frac("n5", 0.3) + 0.15 + i * 0.2, 0.3, { dx: -10, dy: 0 }));
    fadeIn([l2, l3], frac("n5", 0.45), 0.4);
    const sumL = L(sc, `sum of ln P  =  ${f(F.logsum, 2)}`, 520, Y0 + 6 * DY + 84, 32, C.teal, { font: "serif", weight: 600 });
    write(sumL, frac("n5", 0.75), 0.7);
    fadeOut([l1, l2, l3], at("n6", 0), 0.4);

    // n6: NLL and cross-entropy
    const c1 = L(sc, "NLL  =  − (sum of ln P)", PX, 220, 32, C.fg, { font: "serif" });
    const c2 = L(sc, `=  ${F.nll.toFixed(2)}`, PX, 275, 32, C.fg, { font: "mono" });
    const c3 = L(sc, "cross-entropy  =  NLL ÷ 6", PX, 370, 32, C.yellow, { font: "serif" });
    const c4 = L(sc, `=  ${F.ce.toFixed(2)}  for each token`, PX, 430, 36, C.yellow, { font: "mono", weight: 600 });
    const c5 = L(sc, "episode 6: the loss is −ln P of the correct token", PX, 540, 22, C.dim, { wrap: 460 });
    fadeIn([c1, c2], at("n6", 0.3), 0.4);
    fadeIn([c3, c4], frac("n6", 0.55), 0.4);
    fadeIn(c5, frac("n6", 0.75), 0.4);
  }

  /* ---------------------------------------------------------------- 2 perplexity */
  function perplexity(sc, N) {
    const F = N.F;
    title(sc, "Perplexity", "p1");
    const f1 = powT(sc, ["perplexity  =  e"], ["cross-entropy"], 800, 185, 48, C.yellow, { font: "serif", weight: 600 });
    fadeIn(f1, at("p1", 0.2), 0.6);
    const XS = [330, 800, 1270], CY = 455, W = 420, HH = 340;
    const card = (i, col, head, f2, big) => {
      const b = rect(sc, XS[i] - W / 2, CY - HH / 2, W, HH, col, { fill: hexA(col, 0.06) });
      const t = L(sc, head, XS[i], CY - 135, 22, C.fg, { font: "mono" });
      const e = L(sc, f2, XS[i], CY - 90, 24, C.dim, { font: "mono" });
      const v = L(sc, big, XS[i], CY - 35, 44, col, { font: "serif", weight: 600 });
      return { b, t, e, v, els: [b, t, e, v] };
    };
    const showCard = (c, t) => { show(c.b, t, 0.4); fadeIn([c.t, c.e], t + 0.1, 0.4); fadeIn(c.v, t + 0.4, 0.4, { dy: 0 }); };
    /* n equal choices as circles: whole circles, then one part-filled circle */
    const choices = (x, n, R, per, gap, col) => {
      const whole = Math.floor(n + 1e-9), part = n - whole, out = [];
      const tot = whole + (part > 0.005 ? 1 : 0), rowsN = Math.ceil(tot / per);
      for (let j = 0; j < tot; j++) {
        const row = Math.floor(j / per), colN = Math.min(per, tot - row * per), c = j % per;
        const cx = x + (c - (colN - 1) / 2) * gap, cy = CY + 40 + (row - (rowsN - 1) / 2) * gap + 40;
        out.push(circ(sc, cx, cy, R, col, j < whole ? 0.75 : Math.max(0.08, part * 0.75)));
      }
      return out;
    };
    // p1: uniform over k tokens
    const A = card(0, C.teal, `equal P on ${F.uni_k} tokens`, `ln ${F.uni_k} = ${F.uni_ce.toFixed(2)}`, `perplexity ${F.uni_k}`);
    const dA = choices(XS[0], F.uni_k, 9, 10, 26, C.teal);
    showCard(A, frac("p1", 0.45));
    fadeIn(dA, frac("p1", 0.6), 0.4, { dy: 0, stagger: 0.012 });
    // p2: the toy model on the sentence
    const B = card(1, C.green, `“${N.sentence}”`, `exp(${N.sent.ce.toFixed(2)})`, `perplexity ${N.sent.ppl.toFixed(1)}`);
    const dB = choices(XS[1], N.sent.ppl, 26, 4, 70, C.green);
    const bL = L(sc, "about two equal choices for each word", XS[1], CY + 145, 20, C.dim);
    showCard(B, at("p2", 0.2));
    fadeIn(dB, frac("p2", 0.45), 0.4, { dy: 0, stagger: 0.15 });
    fadeIn(bL, frac("p2", 0.6), 0.4);
    // p3: the words in the wrong order
    const C3 = card(2, C.orange, `“${N.odd_text}”`, `exp(${N.odd.ce.toFixed(2)})`, `perplexity ${N.odd.ppl.toFixed(1)}`);
    const dC = choices(XS[2], N.odd.ppl, 26, 4, 70, C.orange);
    const low = N.odd.rows.reduce((a, b) => (b.p < a.p ? b : a));
    const cL = L(sc, `P(${low.word} | ${low.prev}) = ${low.p.toFixed(4)}`, XS[2], CY + 145, 20, C.red, { font: "mono" });
    showCard(C3, at("p3", 0.2));
    fadeIn(dC, frac("p3", 0.4), 0.4, { dy: 0, stagger: 0.15 });
    fadeIn(cL, frac("p3", 0.6), 0.4);
    // p4: the same tokenizer
    const nw = N.sentence.split(" ").length, nc = N.sentence.length;
    const t1 = L(sc, `the same text:  ${nw} word tokens  or  ${nc} character tokens`, 800, 700, 28, C.fg);
    const t2 = L(sc, "lower is better · compare only on the same text, with the same tokenizer", 800, 760, 24, C.yellow);
    fadeIn(t1, at("p4", 0.3), 0.4);
    fadeIn(t2, frac("p4", 0.55), 0.4);
  }

  /* ---------------------------------------------------------------- 3 KL divergence */
  function kl(sc, N) {
    const F = N.F, T = N.kl.terms;
    title(sc, "KL divergence", "k1");
    // k1: teacher and student
    const CX = { tok: 250, p: 420, q: 580, lg: 790, tm: 1010 }, Y0 = 300, DY = 60;
    const hd = [L(sc, "next token", CX.tok, 240, 22, C.dim), L(sc, "teacher P", CX.p, 240, 24, TEA, { weight: 600 }),
      L(sc, "student Q", CX.q, 240, 24, STU, { weight: 600 }), L(sc, "ln(P / Q)", CX.lg, 240, 24, C.dim, { font: "mono" }),
      L(sc, "P · ln(P / Q)", CX.tm, 240, 24, C.yellow, { font: "mono", weight: 600 })];
    const hline = line(sc, 160, 266, 1120, 266, C.grid, 2);
    const rows = T.map((r, i) => {
      const y = Y0 + i * DY;
      return [L(sc, r.tok, CX.tok, y, 28, C.fg, { font: "mono", weight: 600 }), L(sc, r.p.toFixed(2), CX.p, y, 28, TEA, { font: "mono" }),
        L(sc, r.q.toFixed(2), CX.q, y, 28, STU, { font: "mono" }), L(sc, f(r.log, 3), CX.lg, y, 28, C.dim, { font: "mono" }),
        L(sc, f(r.term, 4), CX.tm, y, 28, C.yellow, { font: "mono" })];
    });
    // small bars of P and Q on the right
    const BX = 1230, BW = 260;
    const bars = T.flatMap((r, i) => {
      const y = Y0 + i * DY;
      return [rect(sc, BX, y - 20, BW * r.p, 17, TEA, { fill: hexA(TEA, 0.7), sw: 0, rx: 3 }),
        rect(sc, BX, y + 2, BW * r.q, 17, STU, { fill: hexA(STU, 0.7), sw: 0, rx: 3 })];
    });
    fadeIn([...hd.slice(0, 3), hline], at("k1", 0.3), 0.4, { dy: 0 });
    rows.forEach((r, i) => fadeIn(r.slice(0, 3), frac("k1", 0.35) + i * 0.2, 0.3, { dx: -10, dy: 0 }));
    show(bars, frac("k1", 0.55), 0.5);

    // k2: the formula, one term per row
    const fm = L(sc, "KL(P ‖ Q)  =  Σ  P · ln(P / Q)", 800, 160, 40, C.yellow, { font: "serif", weight: 600 });
    write(fm, at("k2", 0.2), 1.0);
    fadeIn(hd.slice(3), frac("k2", 0.35), 0.4, { dy: 0 });
    rows.forEach((r, i) => fadeIn(r.slice(3), frac("k2", 0.4) + i * 0.3, 0.3, { dx: -10, dy: 0 }));

    // k3: both directions
    const s1 = L(sc, `KL(P ‖ Q)  =  ${F.kl_f.toFixed(2)}`, 560, 575, 36, C.yellow, { font: "serif", weight: 600 });
    const ne = L(sc, "≠", 800, 575, 44, C.red, { weight: 700 });
    const s2 = L(sc, `KL(Q ‖ P)  =  ${F.kl_b.toFixed(2)}`, 1040, 575, 36, PINK, { font: "serif", weight: 600 });
    write(s1, at("k3", 0.1), 0.6);
    fadeIn(s2, frac("k3", 0.4), 0.4);
    fadeIn(ne, frac("k3", 0.7), 0.3, { dy: 0 });

    // k4: cross-entropy = entropy + KL; distillation
    const i1 = L(sc, "cross-entropy H(P, Q)  =  entropy H(P)  +  KL(P ‖ Q)", 800, 665, 28, C.fg, { font: "serif" });
    const i2 = L(sc, `${F.ce_pq.toFixed(2)}  =  ${F.h.toFixed(2)}  +  ${F.kl_f.toFixed(2)}`, 800, 715, 28, C.fg, { font: "mono" });
    const i3 = L(sc, "distillation: train Q on the probabilities of P with cross-entropy → a small forward KL", 800, 775, 24, C.teal);
    fadeIn(i1, at("k4", 0.3), 0.4);
    fadeIn(i2, frac("k4", 0.35), 0.4);
    fadeIn(i3, frac("k4", 0.6), 0.4);
    fadeOut([fm, ...hd, hline, ...rows.flat(), ...bars, s1, ne, s2, i1, i2, i3], at("k5", 0), 0.4);

    // k5: a teacher with two peaks
    const xs = N.kl.x, P2 = N.kl.teacher, FW = N.kl.fw.q, RV = N.kl.rv.q;
    const ymax = Math.max(...P2, ...FW, ...RV) * 1.08;
    const ax = axes(sc, { x: 220, y: 200, w: 1160, h: 450, xr: [-1, 40], yr: [0, ymax], xticks: [0, 10, 20, 30, 39], yticks: [], xlabel: "next token (40 values)", tickSize: 20 });
    const bw = ax.X(1) - ax.X(0);
    const tb = xs.map((x, i) => rect(sc, ax.X(x) - bw * 0.4, ax.Y(P2[i]), bw * 0.8, ax.Y(0) - ax.Y(P2[i]), TEA, { fill: hexA(TEA, 0.45), sw: 0, rx: 2 }));
    const path = q => S(sc.svg, "path", { d: pathD(xs.map((x, i) => [ax.X(x), ax.Y(q[i])])), "clip-path": ax.clip },
      { fill: "none", stroke: "currentColor", strokeWidth: 5, strokeLinejoin: "round" });
    const pf = path(FW); pf.style.stroke = C.yellow; hide(pf);
    const pr = path(RV); pr.style.stroke = PINK; hide(pr);
    const LX = 1010;
    const lg1 = L(sc, "teacher P: two peaks", LX, 230, 24, TEA, { anchor: "left", weight: 600 });
    const lg2 = L(sc, `forward KL(P ‖ Q): one wide shape over both peaks`, LX, 275, 22, C.yellow, { anchor: "left", wrap: 380, align: "left" });
    const lg3 = L(sc, "reverse KL(Q ‖ P): on one peak only", LX, 340, 22, PINK, { anchor: "left", wrap: 380, align: "left" });
    const lg4 = L(sc, "episode 9: the penalty KL(policy ‖ reference) puts the policy first: the reverse direction", LX, 410, 19, C.dim, { anchor: "left", wrap: 380, align: "left" });
    const stuN = L(sc, "the student can make only one peak (a normal shape); a grid search finds the best one", 800, 790, 20, C.dim);
    ax.show(at("k5", 0.2), 0.6);
    show(tb, at("k5", 0.6), 0.6);
    fadeIn(lg1, at("k5", 0.8), 0.4);
    draw(pf, frac("k5", 0.55), 1.0);
    fadeIn([lg2, stuN], frac("k5", 0.6), 0.4);
    // k6: reverse
    draw(pr, at("k6", 0.2), 1.0);
    fadeIn(lg3, at("k6", 0.5), 0.4);
    fadeIn(lg4, frac("k6", 0.55), 0.4);
  }

  /* ---------------------------------------------------------------- 4 BLEU and ROUGE */
  function overlap(sc, N) {
    const O = N.overlap, by = Object.fromEntries(O.rows.map(r => [r.name, r]));
    const ref = O.ref.split(" ");
    title(sc, "BLEU and ROUGE", "o1");
    // o1: the reference
    const rL = L(sc, "reference", 150, 175, 22, C.dim, { anchor: "left" });
    const rw = words(sc, ref, 800, 175, C.blue);
    fadeIn(rL, at("o1", 0.3), 0.4);
    fadeIn(rw, frac("o1", 0.3), 0.4, { dy: 0, stagger: 0.08 });

    // o2: precision
    const pf = L(sc, "BLEU precision  =  matching n-grams  ÷  n-grams of the answer", 800, 265, 32, C.yellow, { font: "serif", weight: 600 });
    const pn = L(sc, "n-gram: a run of n words · “the cat” is a 2-gram · BLEU uses n = 1 to 4", 800, 315, 21, C.dim);
    write(pf, at("o2", 0.2), 1.0);
    fadeIn(pn, frac("o2", 0.55), 0.4);

    // results table (fills as the chapter goes on)
    const TY = 590, TD = 42, TC = { a: 520, b: 1030, r: 1250 };
    const th = [L(sc, "answer", TC.a, TY, 21, C.dim), L(sc, "BLEU", TC.b, TY, 22, C.yellow, { weight: 600 }), L(sc, "ROUGE-1", TC.r, TY, 22, C.green, { weight: 600 })];
    const tline = line(sc, 230, TY + 20, 1380, TY + 20, C.grid, 2);
    const trow = {};
    const ORD = ["repeats one word", "too short", "near copy", "correct paraphrase"];   // the order of the narration
    O.rows.forEach(r => {
      const y = TY + 46 + ORD.indexOf(r.name) * TD;
      trow[r.name] = [L(sc, `“${r.text}”`, TC.a, y, 22, C.fg, { font: "mono" }), L(sc, r.bleu.toFixed(2), TC.b, y, 24, C.yellow, { font: "mono" }),
        L(sc, `${r.rouge1[0]}/${r.rouge1[1]} = ${(r.rouge1[0] / r.rouge1[1]).toFixed(2)}`, TC.r, y, 24, C.green, { font: "mono" })];
    });
    const addRow = (name, t) => fadeIn(trow[name], t, 0.4, { dx: -10, dy: 0 });

    // o3: clipping
    const RY = 410;
    const aL = L(sc, "answer", 150, RY, 22, C.dim, { anchor: "left" });
    const rep = by["repeats one word"];
    const aw = words(sc, rep.text.split(" "), 800, RY, C.grid);
    const m3 = L(sc, `without clipping: ${rep.p_un[0]} / ${rep.p_un[1]}`, 800, 490, 28, C.fg, { font: "mono" });
    const n3 = L(sc, `clipped: “the” counts at most 2 times →  ${rep.p[0][0]} / ${rep.p[0][1]}`, 800, 490, 28, C.red, { font: "mono", weight: 600 });
    fadeOut(pn, at("o3", 0), 0.3);
    fadeIn([aL, ...th, tline], at("o3", 0.1), 0.4, { dy: 0 });
    fadeIn(aw, at("o3", 0.3), 0.4, { dy: 0, stagger: 0.06 });
    recolor(aw, C.green, frac("o3", 0.25));
    fadeIn(m3, frac("o3", 0.3), 0.4);
    const clipN = rep.p_un[0] - rep.p[0][0];
    recolor(aw.slice(aw.length - clipN), C.red, frac("o3", 0.6));
    fadeOut(m3, frac("o3", 0.6), 0.2);
    fadeIn(n3, frac("o3", 0.62), 0.4);
    addRow("repeats one word", frac("o3", 0.85));
    fadeOut([...aw, n3], at("o4", 0), 0.3);

    // o4: a short answer and the brevity penalty
    const sh = by["too short"], c = sh.text.split(" ").length, rr = ref.length;
    const sw = words(sc, sh.text.split(" "), 800, RY, C.green);
    const ps = sh.p.map((p, i) => `p${i + 1} = ${p[0]}/${p[1]}`).join("   ");
    const m4 = L(sc, ps, 800, 470, 26, C.fg, { font: "mono" });
    const b4 = L(sc, `brevity penalty  =  exp(1 − ${rr}/${c})  =  ${sh.bp.toFixed(2)}   →   BLEU ${sh.bleu.toFixed(2)}`, 800, 520, 28, C.yellow, { font: "mono", weight: 600 });
    fadeIn(sw, at("o4", 0.1), 0.4, { dy: 0, stagger: 0.06 });
    fadeIn(m4, frac("o4", 0.3), 0.4);
    fadeIn(b4, frac("o4", 0.6), 0.4);
    addRow("too short", frac("o4", 0.85));
    fadeOut([...sw, m4, b4, pf], at("o5", 0), 0.3);

    // o5: recall
    const rf = L(sc, "ROUGE recall  =  matching words  ÷  words of the reference", 800, 265, 32, C.green, { font: "serif", weight: 600 });
    const nc = by["near copy"], nwds = nc.text.split(" ");
    const cw = words(sc, nwds, 800, RY, C.grid);
    const m5 = L(sc, `near copy:  ROUGE-1 ${nc.rouge1[0]}/${nc.rouge1[1]}  ·  BLEU ${nc.bleu.toFixed(2)}`, 800, 490, 28, C.fg, { font: "mono" });
    write(rf, at("o5", 0.1), 0.9);
    fadeIn(cw, frac("o5", 0.35), 0.4, { dy: 0, stagger: 0.06 });
    recolor(cw.filter((_, i) => ref.includes(nwds[i])), C.green, frac("o5", 0.55));
    recolor(cw.filter((_, i) => !ref.includes(nwds[i])), C.red, frac("o5", 0.55));
    fadeIn(m5, frac("o5", 0.6), 0.4);
    addRow("near copy", frac("o5", 0.8));
    fadeOut([...cw, m5], at("o6", 0), 0.3);

    // o6: a correct paraphrase
    const pa = by["correct paraphrase"], pw = pa.text.split(" ");
    const qw = words(sc, pw, 800, RY, C.grid);
    const ok = L(sc, "✓ a correct answer", 800, 470, 26, C.green, { weight: 600 });
    const m6 = L(sc, `shares one word  →  BLEU ${pa.bleu.toFixed(0)}  ·  ROUGE-1 ${pa.rouge1[0]}/${pa.rouge1[1]}`, 800, 520, 28, C.red, { font: "mono", weight: 600 });
    fadeIn(qw, at("o6", 0.1), 0.4, { dy: 0, stagger: 0.06 });
    fadeIn(ok, frac("o6", 0.3), 0.4);
    recolor(qw.filter((_, i) => ref.includes(pw[i])), C.green, frac("o6", 0.5));
    fadeIn(m6, frac("o6", 0.6), 0.4);
    addRow("correct paraphrase", frac("o6", 0.8));
    tl.to(trow["correct paraphrase"], { color: C.red, duration: 0.3 }, frac("o6", 0.95));

    // o7: the lesson
    fadeOut([...qw, ok, m6, aL], at("o7", 0), 0.3);
    const w1 = L(sc, "overlap scores reward the same words, not a correct answer", 800, 430, 34, C.fg, { font: "serif", weight: 600 });
    const w2 = L(sc, "open answers → the judges of episode 12", 800, 490, 26, C.yellow);
    fadeIn(w1, at("o7", 0.2), 0.4);
    fadeIn(w2, frac("o7", 0.55), 0.4);
  }

  /* ---------------------------------------------------------------- 5 the cost of a long chat */
  function context(sc, N) {
    const F = N.F, CH = N.chat;
    title(sc, "The cost of a long chat", "c1");
    // c1: each turn sends the whole history
    const SW = 120, UW = 22, AW = 46, BX = 150, BY = 230, BD = 58, BH = 36;
    const COL = { S: C.purple, U: C.yellow, A: C.teal };
    const turnBars = [];
    for (let t = 1; t <= 5; t++) {
      const y = BY + (t - 1) * BD, parts = [["S", SW]];
      for (let j = 1; j < t; j++) parts.push(["U", UW], ["A", AW]);
      parts.push(["U", UW]);
      let x = BX;
      const els = [L(sc, `turn ${t}`, BX - 20, y + BH / 2, 20, C.dim, { anchor: "right" })];
      parts.forEach(([n, w]) => { els.push(rect(sc, x, y, w - 3, BH, COL[n], { fill: hexA(COL[n], 0.6), sw: 0, rx: 4 })); x += w; });
      turnBars.push(els);
    }
    const leg = L(sc, `S system prompt ${k(F.S)} · U user ${F.U} · A reply ${F.A} tokens (assumptions)`, 340, BY + 5 * BD + 30, 18, C.dim, { wrap: 420 });
    const nomem = L(sc, "no memory in the API: every request sends all of it", 340, BY + 5 * BD + 90, 20, C.fg, { wrap: 420 });
    turnBars.forEach((els, i) => fadeIn(els, frac("c1", 0.3) + i * 0.35, 0.3, { dx: -10, dy: 0 }));
    fadeIn([leg, nomem], frac("c1", 0.7), 0.4);

    // c2: the formula
    const f1 = L(sc, "turn t sends  S + (t − 1)(U + A) + U", 1060, 160, 28, C.fg, { font: "mono" });
    const f2 = L(sc, "the total grows with T²", 1060, 205, 28, C.yellow, { font: "serif", weight: 600 });
    fadeIn(f1, at("c2", 0.1), 0.4);
    fadeIn(f2, frac("c2", 0.5), 0.4);

    // c3: the plot
    const PT = CH.per_turn, n = PT.plain.length, ymax = 55000;
    const ax = axes(sc, {
      x: 660, y: 270, w: 820, h: 300, xr: [0, n], yr: [0, ymax], xticks: [0, 25, 50, 75, 100], yticks: [0, 20000, 40000],
      yfmt: v => (v ? `${v / 1000}k` : "0"), xlabel: "turn", ylabel: "input tokens in each request", tickSize: 18, labelSize: 20,
    });
    const pts = q => q.map((v, i) => [ax.X(i + 1), ax.Y(v)]);
    const area = (q, col) => {
      const p = S(sc.svg, "path", { d: pathD([[ax.X(1), ax.Y(0)], ...pts(q), [ax.X(n), ax.Y(0)]]) + "Z", "clip-path": ax.clip }, { fill: hexA(col, 0.18), stroke: "none" });
      hide(p);
      return p;
    };
    const ln = (q, col) => {
      const p = S(sc.svg, "path", { d: pathD(pts(q)), "clip-path": ax.clip }, { fill: "none", stroke: col, strokeWidth: 4, strokeLinejoin: "round" });
      hide(p);
      return p;
    };
    const aP = area(PT.plain, C.blue), lP = ln(PT.plain, C.blue);
    const t50 = L(sc, `50 turns: ${k(F.tok50)} tokens in all`, 680, 300, 22, C.blue, { anchor: "left" });
    const t100 = L(sc, `100 turns: ${(F.tok100 / 1e6).toFixed(2)} million · ${F.ratio.toFixed(1)}×`, 680, 336, 22, C.blue, { anchor: "left", weight: 600 });
    const aN = L(sc, "area under the line = the total", 680, 372, 18, C.dim, { anchor: "left" });
    ax.show(at("c3", 0.1), 0.6);
    draw(lP, at("c3", 0.5), 1.0);
    show(aP, frac("c3", 0.35), 0.5);
    fadeIn(t50, frac("c3", 0.35), 0.4);
    fadeIn([t100, aN], frac("c3", 0.65), 0.4);

    // c4: the prompt cache
    const pr = CH.price;
    const pn = L(sc, `per million tokens: input $${pr.input.toFixed(2)} · cache write $${pr.cache_write_5m.toFixed(2)} · cache read $${pr.cache_read.toFixed(2)} (episode 10)`, 800, 690, 20, C.dim);
    const cl = L(sc, `input cost of ${CH.turns} turns:`, 150, 750, 24, C.fg, { anchor: "left" });
    const cs = [chip(sc, `no cache  ${usd(CH.cost.plain)}`, C.blue, { y: 750, size: 26 }),
      chip(sc, `prompt cache  ${usd(CH.cost.cache)}`, C.teal, { y: 750, size: 26 }),
      chip(sc, `cache + compaction  ${usd(CH.cost.compaction)}`, C.green, { y: 750, size: 26 })];
    rowLayout(cs, 960, 26);
    fadeIn([cl, cs[0]], at("c4", 0.2), 0.4);
    fadeIn(pn, frac("c4", 0.35), 0.4);
    fadeIn(cs[1], frac("c4", 0.7), 0.4);

    // c5: compaction
    const thr = line(sc, ax.X(0), ax.Y(F.thr), ax.X(n), ax.Y(F.thr), C.orange, 2.5, "8 8");
    const thL = L(sc, `compaction at ${k(F.thr)} tokens`, ax.X(1) + 6, ax.Y(F.thr) + 16, 16, C.orange, { anchor: "left" });
    const aC = area(PT.compaction, C.green), lC = ln(PT.compaction, C.green);
    show(thr, at("c5", 0.2), 0.4);
    fadeIn(thL, at("c5", 0.4), 0.4);
    draw(lC, frac("c5", 0.4), 1.2);

    // c6: the result
    const tc = L(sc, `compaction: ${(F.tok_comp / 1e6).toFixed(2)} million tokens`, 680, 408, 22, C.green, { anchor: "left", weight: 600 });
    const tc2 = L(sc, `${F.n_sum} summaries of ${k(F.summary)} tokens`, 680, 440, 18, C.dim, { anchor: "left" });
    show(aC, at("c6", 0.2), 0.5);
    fadeIn([tc, tc2], at("c6", 0.3), 0.4);
    fadeIn(cs[2], frac("c6", 0.3), 0.4);
    const risk = L(sc, "a summary can lose a fact → keep the last turns word for word, test with evals", 800, 805, 20, C.yellow);
    fadeIn(risk, frac("c6", 0.6), 0.4);

    // c7: next episode
    const nx = DATA.series.find(s => s.id === "ep21") || { n: 21, title: "Experts and parallelism" };
    const all = [...turnBars.flat(), leg, nomem, f1, f2, ...ax.all, aP, lP, t50, t100, aN, pn, cl, ...cs, thr, thL, aC, lC, tc, tc2, risk];
    fadeOut(all, at("c7", 0), 0.5);
    const nxt = L(sc, `Next · Episode ${nx.n} · ${nx.title}`, 800, 360, 44, LEVEL_COLOR["Math by hand"] || PINK, { weight: 600 });
    const items = ["a router picks experts", "part of the weights for each token", "many GPUs share one model"]
      .map((t, i) => chip(sc, t, [C.yellow, C.teal, C.blue][i], { y: 490, size: 26 }));
    rowLayout(items, 800, 26);
    fadeIn(nxt, at("c7", 0.3), 0.5);
    items.forEach((c, i) => fadeIn(c, frac("c7", 0.3 + i * 0.18), 0.4, { dy: 0 }));
  }

  return { nll, perplexity, kl, overlap, context };
})();
