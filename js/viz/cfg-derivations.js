/* VisualCS simulation — context-free grammars: leftmost and rightmost derivations growing the same parse tree, two trees of an ambiguous grammar, the layered grammar's unique tree, grammar reduction and transduction to postfix/AST (all animated) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('cfg-derivations', function (kit) {
    const Cf = VCS.cfg, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Derivations, parse trees, ambiguity, grammar reduction and transduction');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    const VALS = [2, 3, 4, 5, 6, 7, 8, 9];
    let sent = 'i+i*i', toks, Amb, Lay, LT, LD, RD, RED_ = Cf.reduce(Cf.REDUCE);
    const ncol = n => (Cf.isNT(n.label) ? PURPLE : ['+', '*'].includes(n.label) ? RED : n.label === 'i' ? GREEN : GREY);
    function build() {
      toks = Cf.tokens(sent); Amb = Cf.parseAll(Cf.G.ambiguous, toks); Lay = Cf.parseAll(Cf.G.layered, toks); LT = Lay[0] || null;
      LD = LT ? Cf.derivation(LT) : null; RD = LT ? Cf.derivation(LT, true) : null;
      return [
        { s: 0, ph: 'left', t: `Leftmost derivation of ${sent}`, x: 'Each step rewrites the leftmost nonterminal (underlined) using one production; the parse tree grows top-down, left to right — the order a recursive-descent (LL) parser works in.' },
        { s: 1, ph: 'right', t: `Rightmost derivation of ${sent}: same tree, different order`, x: 'Rewriting the rightmost nonterminal first expands the tree right to left. The numbers show the step at which each node was expanded. Read backwards, this is the order a bottom-up (LR) parser reduces.' },
        { s: 2, ph: 'ambig', t: `Ambiguous grammar E → E+E | E*E | (E) | i: ${Amb.length} tree${Amb.length === 1 ? '' : 's'}`, x: 'Two different trees for one sentence = ambiguity. With i = 2, 3, 4, … each tree evaluates differently: the grammar does not say which grouping is meant.' },
        { s: 3, ph: 'layer', t: 'Layered grammar E/T/F: exactly one tree', x: 'Sums live in E, products in T, atoms in F. * can only appear below +, so it binds tighter; left recursion (E → E + T) groups left. The tree is unique.' },
        { s: 4, ph: 'reduce', t: 'Grammar reduction: remove useless nonterminals', x: 'Step 1 marks terminable nonterminals (can finish with terminals) and drops rules that mention the others. Step 2 marks generable ones (reachable from S) and drops the rest.' },
        { s: 5, ph: 'trans', t: 'Transduction: parse tree → postfix and AST', x: 'A transduction grammar attaches output to each rule: E → E + T ⇒ E T +. Walking the tree in post-order prints postfix; dropping chain rules and parentheses gives the abstract syntax tree.', end: true }
      ];
    }
    function formLine(ctx, f, x, y, hiIdx, color) {
      const parts = f.split(' '); let cx = x;
      parts.forEach((p, k) => { const nt = Cf.isNT(p); plot.label(ctx, p, cx, y, { size: 14, mono: true, weight: 800, color: k === hiIdx ? color : nt ? PURPLE : plot.theme().text }); if (k === hiIdx) plot.line(ctx, [[cx - 1, y + 4], [cx + 10, y + 4]], color, 2.5); cx += 12 + p.length * 6; });
    }
    function draw(i, fr, t) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      head.innerHTML = `<span class="ht-pill">sentence ${sent}</span><span class="ht-pill ${Amb.length > 1 ? '' : 'g'}">ambiguous grammar: ${Amb.length}${Amb.length >= 12 ? '+' : ''} tree(s)</span><span class="ht-pill g">layered grammar: ${Lay.length} tree</span>${LT ? `<span class="ht-pill b">value ${Cf.evaluate(LT, VALS)}</span>` : ''}`;
      if ((fr.ph === 'left' || fr.ph === 'right' || fr.ph === 'layer' || fr.ph === 'trans') && !LT) { plot.label(ctx, `“${sent}” is not in the language of the grammar — no parse tree.`, 40, 180, { size: 16, weight: 800, color: RED }); calc.textContent = 'use the symbols i + * ( ) to form an expression, e.g. i*(i+i)'; return; }
      if (fr.ph === 'left' || fr.ph === 'right') {
        const D = fr.ph === 'left' ? LD : RD, n = D.order.length, k = Math.min(n, Math.round(t * n)), done = new Set(D.order.slice(0, k)), col = fr.ph === 'left' ? BLUE : AMBER;
        const visible = node => node === LT || [...done].some(p => p.kids.includes(node));
        const per = 15, start = Math.max(0, k - per + 1);
        D.forms.slice(start, k + 1).forEach((f, r) => {
          const j = start + r, parts = f.split(' '), nts = parts.map((p, q) => (Cf.isNT(p) ? q : -1)).filter(q => q >= 0), hi = j < D.forms.length - 1 ? (fr.ph === 'left' ? nts[0] : nts[nts.length - 1]) : -1;
          plot.label(ctx, j === 0 ? '' : '⇒', 14, 30 + r * 23, { size: 14, weight: 800, color: th.muted }); formLine(ctx, f, 36, 30 + r * 23, j === k ? hi : -1, col);
        });
        plot.line(ctx, [[400, 20], [400, 380]], th.axis, 1, [4, 4]);
        plot.tree(ctx, LT, { x: 420, y: 16, w: 560, h: 360 }, { r: 15, visible, color: ncol, hl: node => D.order[k - 1] === node, sub: fr.ph === 'right' ? node => { const q = D.order.indexOf(node); return q >= 0 && q < k ? q + 1 : ''; } : null, maxDy: 62 });
        const last = D.order[k - 1];
        calc.textContent = k === 0 ? `start with ${Cf.G.layered.start}` : `step ${k}/${n}: ${last.label} → ${last.kids.map(c => c.label).join(' ')}${k === n ? ` · done in ${n} steps — ${fr.ph === 'left' ? 'leftmost' : 'rightmost'} derivations of the same tree always have the same length` : ''}`;
        return;
      }
      if (fr.ph === 'ambig') {
        const shown = Amb.slice(0, 2), w = shown.length > 1 ? 470 : 900;
        shown.forEach((T, k) => {
          const x0 = 20 + k * 500, nodes = Cf.count(T), vis = Math.ceil(t * nodes);
          plot.tree(ctx, T, { x: x0, y: 40, w, h: 300 }, { r: 15, upto: vis, color: ncol, maxDy: 64 });
          plot.label(ctx, `tree ${k + 1}: root ${T.kids.length === 3 && T.kids[0].label !== '(' ? T.kids[1].label : T.kids.length === 1 ? 'i' : '( )'}`, x0, 24, { size: 14, weight: 800, color: k ? AMBER : BLUE });
          if (t > 0.95) plot.label(ctx, `value = ${Cf.evaluate(T, VALS)}`, x0 + w / 2, 372, { size: 16, weight: 800, align: 'center', color: k ? AMBER : BLUE, bg: th.surface });
        });
        if (shown.length > 1) plot.line(ctx, [[500, 30], [500, 380]], th.axis, 1, [4, 4]);
        const vals = [...new Set(Amb.map(T => Cf.evaluate(T, VALS)))];
        calc.textContent = Amb.length > 1 ? `${Amb.length}${Amb.length >= 12 ? '+' : ''} parse trees; distinct values ${vals.join(', ')} (i = ${VALS.slice(0, toks.filter(x => x === 'i').length).join(', ')})${vals.length === 1 ? ' — same value here, but the parser still cannot choose a tree' : ''}` : 'only one tree for this sentence (parentheses or a single operator force the grouping) — but other sentences still have two';
        return;
      }
      if (fr.ph === 'layer') {
        plot.tree(ctx, LT, { x: 20, y: 20, w: 600, h: 350 }, { r: 15, upto: Math.ceil(t * Cf.count(LT)), color: ncol, maxDy: 58 });
        const x0 = 660; plot.label(ctx, 'layered grammar', x0, 40, { size: 14, weight: 800 });
        Cf.show(Cf.G.layered).forEach((s, k) => plot.label(ctx, s, x0, 68 + k * 24, { size: 14, mono: true, color: PURPLE }));
        plot.label(ctx, 'E: sums of T  (lowest precedence)', x0, 160, { size: 12 }); plot.label(ctx, 'T: products of F', x0, 180, { size: 12 }); plot.label(ctx, 'F: i or ( E )  (highest)', x0, 200, { size: 12 });
        plot.label(ctx, `trees: ambiguous ${Amb.length}${Amb.length >= 12 ? '+' : ''} → layered ${Lay.length}`, x0, 250, { size: 14, weight: 800, color: GREEN });
        plot.label(ctx, `value ${Cf.evaluate(LT, VALS)} (standard maths)`, x0, 276, { size: 14, weight: 800, color: GREEN });
        calc.textContent = `${Cf.count(LT)} nodes; operators deeper in the tree are evaluated first, so * (in T) happens before + (in E)`;
        return;
      }
      if (fr.ph === 'reduce') {
        const R = RED_, g = Cf.REDUCE, ph1 = Math.min(1, t * 2), ph2 = Math.max(0, t * 2 - 1);
        const nT = Math.ceil(ph1 * R.tTrace.length), nG = Math.ceil(ph2 * R.gTrace.length), termNow = R.tTrace.slice(0, nT).map(q => q.A), genNow = R.gTrace.slice(0, nG).map(q => q.A);
        plot.label(ctx, 'grammar', 30, 30, { size: 13, weight: 800, color: th.muted });
        g.rules.forEach(([A, rhs], k) => {
          const y = 56 + k * 26, dead1 = ph1 >= 1 && !R.r1.includes(g.rules[k]), dead2 = ph2 >= 1 && !R.r2.includes(g.rules[k]);
          plot.label(ctx, `${A} → ${rhs.join(' ')}`, 30, y, { size: 15, mono: true, weight: 700, color: dead1 || dead2 ? th.muted : th.text });
          if (dead1 || dead2) { plot.line(ctx, [[26, y - 5], [190, y - 5]], dead1 ? RED : AMBER, 2.5); plot.label(ctx, dead1 ? 'uses non-terminable B' : 'E not generable', 200, y, { size: 11, weight: 800, color: dead1 ? RED : AMBER }); }
        });
        const x0 = 470;
        plot.label(ctx, '1. terminable (derives a terminal string)', x0, 40, { size: 14, weight: 800, color: GREEN });
        R.tTrace.slice(0, nT).forEach((q, k) => plot.label(ctx, `+ ${q.A}   via ${q.A} → ${q.rhs}`, x0 + 10, 66 + k * 22, { size: 13, mono: true }));
        if (ph1 >= 1) plot.label(ctx, `not terminable: {${R.notTerm.join(', ')}}`, x0 + 10, 66 + R.tTrace.length * 22, { size: 13, mono: true, weight: 800, color: RED });
        const y2 = 230; plot.label(ctx, '2. generable (reachable from S)', x0, y2, { size: 14, weight: 800, color: BLUE });
        if (ph2 > 0) R.gTrace.slice(0, nG).forEach((q, k) => plot.label(ctx, q.from ? `+ ${q.A}   from ${q.from}` : `+ ${q.A}   start symbol`, x0 + 10, y2 + 26 + k * 22, { size: 13, mono: true }));
        if (ph2 >= 1) plot.label(ctx, `not generable: {${R.notGen.join(', ')}}`, x0 + 10, y2 + 26 + R.gTrace.length * 22, { size: 13, mono: true, weight: 800, color: AMBER });
        calc.textContent = ph2 >= 1 ? `reduced grammar keeps ${R.r2.length} of ${g.rules.length} rules: ${R.r2.map(r => r[0] + ' → ' + r[1].join(' ')).join('; ')}` : `terminable so far: {${termNow.join(', ')}}${genNow.length ? ' · generable: {' + genNow.join(', ') + '}' : ''}`;
        return;
      }
      // transduction
      const A = Cf.ast(LT), pf = Cf.postfix(LT), k = Math.ceil(t * pf.length);
      plot.label(ctx, 'parse tree', 20, 24, { size: 13, weight: 800, color: th.muted });
      plot.tree(ctx, LT, { x: 20, y: 34, w: 470, h: 300 }, { r: 13, color: ncol, maxDy: 50, size: 11 });
      plot.line(ctx, [[505, 30], [505, 380]], th.axis, 1, [4, 4]);
      plot.label(ctx, 'abstract syntax tree', 530, 24, { size: 13, weight: 800, color: th.muted });
      plot.tree(ctx, A, { x: 560, y: 40, w: 380, h: 220 }, { r: 17, upto: Math.ceil(t * Cf.count(A)), color: ncol, maxDy: 70 });
      plot.label(ctx, 'postfix output:', 530, 310, { size: 13, weight: 800 });
      plot.label(ctx, pf.slice(0, k).join(' '), 650, 310, { size: 18, mono: true, weight: 800, color: RED });
      plot.label(ctx, 'rules: E → E + T ⇒ E T +   T → T * F ⇒ T F *   F → i ⇒ i', 530, 344, { size: 11, mono: true, color: th.muted });
      calc.textContent = `parse tree ${Cf.count(LT)} nodes → AST ${Cf.count(A)} nodes (chains E→T→F→i and parentheses removed) · postfix ${pf.join(' ')} evaluates on a stack to ${Cf.evaluate(LT, VALS)}`;
    }
    function render(i, fr, o) { plot.animate(C, o && o.animate, 1700, t => draw(i, fr, t)); }
    ['i+i*i', 'i*i+i*i', 'i+i+i', '(i+i)*i'].forEach(s => { const b = kit.h('button', { class: 'btn btn-sm', type: 'button' }, s); b.addEventListener('click', () => { sent = s; inp.value = s; kit.setFrames(build(), true); }); ctrl.appendChild(b); });
    ctrl.appendChild(kit.h('span', { class: 'sim-cap' }, 'sentence'));
    const inp = kit.h('input', { type: 'text', value: sent, style: 'width:9rem', 'aria-label': 'Sentence over i + * ( )' }); ctrl.appendChild(inp);
    inp.addEventListener('change', () => { sent = inp.value.replace(/[^i+*()]/g, '').slice(0, 11) || 'i'; inp.value = sent; kit.setFrames(build(), true); });
    return { frames: build(), render };
  });
})();
