/* VisualCS simulation — PCFG and dependency parsing: the weighted rules, probabilistic CKY filling the triangular chart cell by cell, the two attachment trees and their probabilities (slider: P(VP → VP PP), with VP → V NP = 1 − p), the dependency tree of “book me the morning flight” as labelled arcs, arc-standard transitions with stack and buffer, and UAS / LAS against a parser with one wrong head; from VCS.nlp */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('pcfg-dependency-parsing', function (kit) {
    const N = VCS.nlp, plot = VCS.plot, D = N.DATA;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 440, 'Probabilistic CKY and arc-standard dependency parsing');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', AMBER = '#d97706', RED = '#dc2626', PURPLE = '#7c3aed', SLATE = '#94a3b8';
    let ex = 'pcfg2', pvp = 0.3;
    const toTree = t => typeof t === 'string' ? { label: t, leaf: true, kids: [] } : { label: t.label, kids: t.kids.map(toTree) };
    const fmt = p => p >= 0.01 ? p.toFixed(3) : p.toExponential(2);
    function gram() { const g = D[ex], bin = g.bin.map(r => r.slice()); if (ex === 'pcfg2') bin.forEach(r => { if (r[0] === 'VP' && r[1] === 'VP') r[3] = pvp; if (r[0] === 'VP' && r[1] === 'V') r[3] = +(1 - pvp).toFixed(4); }); return { words: g.words.split(' '), lex: g.lex, bin }; }
    function build() {
      const g = gram(), P = N.pcky(g.words, g.lex, g.bin), f = [], n = g.words.length;
      f.push({ s: 0, g, rules: true, t: 'Each non-terminal’s rule probabilities sum to 1; lexical rules give P(word | POS-like category).', x: 'Probabilities come from treebank counts: C(A → β) / C(A).' });
      P.order.forEach(([i, j], k) => { const cell = Object.entries(P.best[i][j]); f.push({ s: 1, g, P, upto: k, cur: [i, j], t: `Cell [${i},${j}] “${g.words.slice(i, j).join(' ')}”: ${cell.length ? cell.map(([A, v]) => `${A} ${fmt(v.p)}`).join(', ') : 'no constituent'}`, x: j - i === 1 ? 'Diagonal: lexical rules A → word.' : 'For every split k and rule A → B C keep the max of P(rule)·best(B)·best(C).' }); });
      if (ex === 'pcfg2') {
        const npT = N.pcky(g.words, g.lex, g.bin.filter(r => !(r[0] === 'VP' && r[1] === 'VP'))), vpT = N.pcky(g.words, g.lex, g.bin.filter(r => !(r[0] === 'NP' && r[1] === 'NP'))), npWins = npT.p >= vpT.p;
        f.push({ s: 2, g, trees: [[npT.tree, npT.p, `NP attachment${npWins ? ' (best)' : ''}`, npWins], [vpT.tree, vpT.p, `VP attachment${npWins ? '' : ' (best)'}`, !npWins]], t: `NP attachment ${fmt(npT.p)} · VP attachment ${fmt(vpT.p)} · sum (inside) ${fmt(P.total)} → ${npWins ? 'stars have ears' : 'saw with ears'}`, x: 'The parser returns the highest-probability tree; the sentence probability sums both.' });
      } else f.push({ s: 2, g, trees: [[P.tree, P.p, 'only tree', true]], t: `P(tree) = ${fmt(P.p)}`, x: 'One tree: its probability is the product of its rules.' });
      const A = N.arcStandard(D.dep.words, D.dep.heads, D.dep.labels);
      f.push({ s: 3, dep: { heads: D.dep.heads, labels: D.dep.labels }, t: 'Dependency tree: root → book; book → me (iobj), book → flight (obj); flight → the (det), flight → morning (compound)', x: 'Every word has exactly one head; no arcs cross, so the tree is projective.' });
      A.steps.forEach((st, k) => { const arcs = A.steps.slice(1, k + 1).filter(s => s.arc).length; f.push({ s: 4, A, k, arcs, t: k ? `${k}. ${st.op}${st.arc ? ': ' + st.arc : ''}` : 'Start: stack [root], buffer holds all words', x: k === A.steps.length - 1 ? `${A.transitions} transitions = 2n for n = 5 words.` : 'LEFTARC: s₂ ← s₁; RIGHTARC: s₂ → s₁ once s₁ has all its dependents.' }); });
      const pred = [0, 1, 5, 5, 2], pl = ['root', 'iobj', 'det', 'amod', 'obj'], at = N.attachment(D.dep.heads, D.dep.labels, pred, pl);
      f.push({ s: 5, dep: { heads: D.dep.heads, labels: D.dep.labels }, pred: { heads: pred, labels: pl }, t: `Predicted vs gold: UAS = ${at.uas.toFixed(2)} (4/5 heads), LAS = ${at.las.toFixed(2)} (3/5 head + label)`, x: '“flight” attached to “me” instead of “book”; “morning” got the wrong label.', end: true });
      return f;
    }
    function arcs(ctx, th, heads, labels, y, color, words) {
      const n = words.length, X = k => 120 + k * (760 / Math.max(1, n - 1));
      words.forEach((w, k) => plot.label(ctx, w, X(k), y, { size: 16, weight: 800, mono: true, align: 'center' }));
      heads.forEach((h, k) => { if (h == null) return; if (h === 0) { plot.arrow(ctx, X(k), y - 150, X(k), y - 22, color, { w: 2 }); plot.label(ctx, 'root', X(k), y - 156, { size: 11, weight: 800, align: 'center', color }); return; } const a = X(h - 1), b = X(k), mid = (a + b) / 2, hgt = 26 + Math.abs(h - 1 - k) * 26; ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(a, y - 20); ctx.quadraticCurveTo(mid, y - 20 - hgt * 2, b, y - 22); ctx.stroke(); ctx.restore(); plot.arrow(ctx, b + (a < b ? -6 : 6), y - 34, b, y - 22, color, { w: 2 }); plot.label(ctx, labels[k], mid, y - 22 - hgt, { size: 11, weight: 800, align: 'center', color, bg: th.surface }); });
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.rules) {
        const by = {}; fr.g.bin.forEach(([A, B, Cc, p]) => (by[A] = by[A] || []).push([`${B} ${Cc}`, p])); fr.g.lex.forEach(([A, w, p]) => (by[A] = by[A] || []).push([w, p]));
        Object.entries(by).forEach(([A, rs], k) => { const y = 40 + k * 56, s = rs.reduce((a, r) => a + r[1], 0); plot.label(ctx, `${A} →`, 40, y, { size: 15, weight: 800, mono: true, color: PURPLE }); plot.label(ctx, rs.map(([r, p]) => `${r} [${p}]`).join('  |  '), 120, y, { size: 13, mono: true }); plot.label(ctx, `Σ = ${+s.toFixed(3)}${Math.abs(s - 1) > 1e-6 ? ' (lexical rules elided)' : ''}`, 120, y + 22, { size: 11, color: Math.abs(s - 1) < 1e-6 ? GREEN : th.muted }); });
        head.innerHTML = '<span class="ht-pill">PCFG</span><span class="ht-pill b">rules per LHS sum to 1</span><span class="ht-pill g">CNF</span>';
      } else if (fr.P) {
        const n = fr.g.words.length, cw = 860 / n, ch = 330 / n, done = new Set(fr.P.order.slice(0, fr.upto + 1).map(c => c.join(',')));
        fr.g.words.forEach((w, k) => plot.label(ctx, w, 70 + k * cw + cw / 2, 30, { size: 14, weight: 800, mono: true, align: 'center', color: BLUE }));
        for (let i = 0; i < n; i++) for (let j = i + 1; j <= n; j++) { const x = 70 + (j - 1) * cw, y = 44 + i * ch, on = done.has(`${i},${j}`), cur = fr.cur[0] === i && fr.cur[1] === j; ctx.save(); ctx.fillStyle = cur ? VCS.rgba(AMBER, 0.25) : on ? VCS.rgba(BLUE, 0.06) : 'transparent'; ctx.strokeStyle = cur ? AMBER : th.grid; ctx.lineWidth = cur ? 2.5 : 1; ctx.fillRect(x, y, cw, ch); ctx.strokeRect(x + 0.5, y + 0.5, cw, ch); ctx.restore(); plot.label(ctx, `[${i},${j}]`, x + 6, y + 14, { size: 10, color: th.faint }); if (on) Object.entries(fr.P.best[i][j]).slice(0, 3).forEach(([A, v], q) => plot.label(ctx, `${A} ${fmt(v.p)}`, x + cw / 2, y + 34 + q * 18, { size: 12, weight: 800, mono: true, align: 'center', color: A === 'S' ? GREEN : PURPLE })); }
        head.innerHTML = `<span class="ht-pill">PROBABILISTIC CKY</span><span class="ht-pill b">cell ${fr.upto + 1}/${fr.P.order.length}</span><span class="ht-pill g">max over splits</span>`;
      } else if (fr.trees) {
        const w = 960 / fr.trees.length;
        fr.trees.forEach(([t, p, lab, best], k) => { plot.tree(ctx, toTree(t), { x: 20 + k * w, y: 44, w: w - 30, h: 340 }, { r: 18, maxDy: 54, size: 10, color: n => n.leaf ? GREEN : n.label === 'PP' ? AMBER : PURPLE }); plot.label(ctx, `${lab}: ${fmt(p)}`, 20 + k * w + (w - 30) / 2, 24, { size: 14, weight: 800, align: 'center', color: best ? GREEN : RED }); });
        head.innerHTML = `<span class="ht-pill">DISAMBIGUATION</span><span class="ht-pill b">${fr.trees.length} tree${fr.trees.length > 1 ? 's' : ''}</span><span class="ht-pill g">argmax P(T)</span>`;
      } else if (fr.A) {
        const st = fr.A.steps[fr.k], heads = D.dep.heads, built = fr.A.steps.slice(1, fr.k + 1).filter(s => s.arc).map(s => s.arc);
        plot.label(ctx, 'stack', 60, 50, { size: 12, weight: 800, color: th.muted }); st.stack.forEach((w, q) => plot.label(ctx, w, 140 + q * 110, 52, { size: 15, weight: 800, mono: true, align: 'center', bg: VCS.rgba(PURPLE, 0.18) }));
        plot.label(ctx, 'buffer', 60, 110, { size: 12, weight: 800, color: th.muted }); st.buf.forEach((w, q) => plot.label(ctx, w, 140 + q * 110, 112, { size: 15, weight: 800, mono: true, align: 'center', bg: VCS.rgba(BLUE, 0.15) }));
        plot.label(ctx, st.op, 900, 82, { size: 18, weight: 800, align: 'right', color: st.op === 'SHIFT' ? BLUE : st.op === 'init' ? SLATE : GREEN });
        const w = D.dep.words, have = D.dep.heads.map((h, k) => built.some(a => a.endsWith(`→ ${w[k]} (${D.dep.labels[k]})`)) ? h : -1);
        arcs(ctx, th, have.map(h => (h < 0 ? null : h)), D.dep.labels, 400, GREEN, w);
        head.innerHTML = `<span class="ht-pill">ARC-STANDARD</span><span class="ht-pill b">step ${fr.k}/${fr.A.transitions}</span><span class="ht-pill g">${built.length} arcs</span>`;
      } else if (fr.dep) {
        arcs(ctx, th, fr.dep.heads, fr.dep.labels, fr.pred ? 200 : 360, GREEN, D.dep.words);
        if (fr.pred) arcs(ctx, th, fr.pred.heads, fr.pred.labels, 420, AMBER, D.dep.words);
        if (fr.pred) { plot.label(ctx, 'gold', 30, 200, { size: 12, weight: 800, color: GREEN }); plot.label(ctx, 'parser', 30, 420, { size: 12, weight: 800, color: AMBER }); }
        head.innerHTML = fr.pred ? '<span class="ht-pill">EVALUATION</span><span class="ht-pill b">UAS 0.80</span><span class="ht-pill g">LAS 0.60</span>' : '<span class="ht-pill">DEPENDENCY TREE</span><span class="ht-pill b">5 arcs</span><span class="ht-pill g">projective</span>';
      }
      calc.textContent = fr.t;
    }
    const sel = kit.h('select', { 'aria-label': 'Example' }, '<option value="pcfg2">astronomers saw stars with ears</option><option value="pcfg1">the flight includes a meal</option>'); ctrl.appendChild(sel);
    sel.addEventListener('change', () => { ex = sel.value; kit.setFrames(build(), true); });
    kit.slider(ctrl, 'P(VP → VP PP)', 0.05, 0.95, 0.05, pvp, v => { pvp = Math.round(v * 100) / 100; kit.setFrames(build(), true); }, v => (+v).toFixed(2));
    return { frames: build(), render };
  });
})();
