/* VisualCS simulation — parsing English with a CFG: the grammar, a top-down depth-first left-to-right search shown as expand / match / fail / backtrack steps, the rules fired and the leftmost derivation in brackets, the parse tree, a shift-reduce (bottom-up) parse with its stack, and the Earley chart column by column (predictor, scanner, completer); grammar: toy or airline (left-recursive); sentence editable; from VCS.nlp */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('nl-grammar-parsing', function (kit) {
    const N = VCS.nlp, plot = VCS.plot, D = N.DATA;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 440, 'Top-down, bottom-up and Earley parsing');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', AMBER = '#d97706', RED = '#dc2626', PURPLE = '#7c3aed', SLATE = '#94a3b8';
    const KC = { expand: BLUE, match: GREEN, fail: RED, backtrack: AMBER }, OC = { Predictor: PURPLE, Scanner: BLUE, Completer: GREEN, 'Dummy start state': SLATE };
    let gname = 'toy', sent = 'the man reads this book';
    const toTree = t => typeof t === 'string' ? { label: t, leaf: true, kids: [] } : { label: t.label, kids: t.kids.map(toTree) };
    function grammar() { if (gname === 'toy') { const sp = N.splitLex(D.toyG); return { full: D.toyG, G: sp.G, POS: sp.POS }; } return { full: N.joinLex(D.l1G, D.l1POS), G: D.l1G, POS: D.l1POS }; }
    function build() {
      const g = grammar(), w = sent.toLowerCase().split(/\s+/).filter(Boolean).slice(0, 9), f = [];
      f.push({ s: 0, g, gram: true, t: `${gname === 'toy' ? 'Toy grammar' : 'Airline grammar (left-recursive Nominal and VP rules)'}; sentence: “${w.join(' ')}”`, x: 'Non-terminals on the left; the lexicon gives each word its parts of speech.' });
      if (!w.length) { f[0].end = true; return f; }
      const td = N.topDown(g.full, w, 'S', 3000), tr = td.trace, K = Math.min(14, tr.length);
      for (let k = 1; k <= K; k++) { const upto = Math.round(k * tr.length / K), last = tr[upto - 1]; f.push({ s: 1, tr, upto, w, t: `Top-down step ${upto}/${tr.length}: ${last.kind}${last.rule ? ' ' + last.rule : last.sym ? ` '${last.sym}' at word ${last.i + 1}` : ''}`, x: td.steps >= 3000 ? 'The step limit was hit: left-recursive rules such as Nominal → Nominal PP keep the search busy.' : 'Expand the leftmost goal with the next rule; on a mismatch, backtrack and try the next rule.' }); }
      if (!td.ok) { f.push({ s: 2, fail: true, t: `No parse for “${w.join(' ')}” with this grammar.`, x: 'Every rule ordering failed or the step limit was reached.', end: true }); return f; }
      f.push({ s: 2, rules: td.rules, der: N.leftmost(td.tree), t: `Rules fired (${td.rules.length}): ${td.rules.join(', ')}`, x: 'The firing order of a top-down, left-to-right parse is the leftmost derivation.' });
      f.push({ s: 2, tree: toTree(td.tree), t: N.bracket(td.tree), x: 'Bracketed notation as in a treebank.' });
      const SR = N.shiftReduce(g.G, g.POS, w);
      if (SR.ok) f.push({ s: 3, sr: SR.acts, w, t: `Shift-reduce: ${SR.acts.length} actions, from the words up to S`, x: 'Shift a word with its POS onto the stack; reduce the top of the stack when it matches a rule’s right side.' });
      const E = N.earley(g.G, g.POS, w);
      E.charts.forEach((c, k) => f.push({ s: 4, E, col: k, w, t: `Chart[${k}]: ${c.length} states${k < w.length ? ` (before “${w[k]}”)` : ' (end)'}`, x: k === E.charts.length - 1 ? (E.ok ? 'S is complete over [0, N]: accepted.' : 'No complete S spans the input: rejected.') : 'Predictor (purple) adds expected rules, scanner (blue) reads a word, completer (green) advances waiting rules.' }));
      f.push({ s: 5, tree: E.tree ? toTree(E.tree) : null, t: `Earley: ${E.count} states in total vs ${td.steps} top-down search steps${E.ok ? '; tree ' + N.bracket(E.tree) : ''}`, x: 'The chart stores each constituent once, so no subtree is built twice and left recursion is safe.', end: true });
      return f;
    }
    function drawTree(ctx, th, t) { plot.tree(ctx, t, { x: 40, y: 30, w: 920, h: 360 }, { r: 22, maxDy: 62, size: 11, text: n => n.label.length > 7 ? n.label.slice(0, 6) + '…' : n.label, color: n => n.leaf ? GREEN : n.kids.length && n.kids[0].leaf ? BLUE : PURPLE }); }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.gram) {
        const rows = Object.entries(fr.g.G).map(([A, rs]) => `${A} → ${rs.map(r => r.join(' ')).join(' | ')}`), lex = Object.entries(fr.g.POS).map(([w, ts]) => `${w}: ${ts.join('/')}`);
        rows.forEach((r, k) => plot.label(ctx, r, 40, 50 + k * 30, { size: 14, mono: true, weight: 700, color: PURPLE }));
        plot.label(ctx, 'lexicon', 40, 70 + rows.length * 30, { size: 12, weight: 800, color: th.muted });
        lex.forEach((l, k) => plot.label(ctx, l, 40 + (k % 4) * 235, 100 + rows.length * 30 + Math.floor(k / 4) * 24, { size: 12, mono: true, color: BLUE }));
        head.innerHTML = `<span class="ht-pill">GRAMMAR</span><span class="ht-pill b">${rows.length} non-terminals</span><span class="ht-pill g">${lex.length} words</span>`;
      } else if (fr.tr) {
        const show = fr.tr.slice(Math.max(0, fr.upto - 13), fr.upto), cnt = { expand: 0, match: 0, fail: 0, backtrack: 0 }; fr.tr.slice(0, fr.upto).forEach(x => cnt[x.kind]++);
        show.forEach((x, k) => { const c = KC[x.kind], y = 40 + k * 28; plot.label(ctx, x.kind, 60, y, { size: 12, weight: 800, color: c }); plot.label(ctx, x.rule || `'${x.sym}' ${x.kind === 'match' ? '=' : '≠'} ${fr.w[x.i] || 'end'}`, 180, y, { size: 13, mono: true, color: th.text }); plot.label(ctx, `@${x.i + 1}`, 640, y, { size: 11, color: th.faint }); });
        Object.entries(cnt).forEach(([k, v], q) => plot.label(ctx, `${k}: ${v}`, 760, 60 + q * 30, { size: 14, weight: 800, color: KC[k] }));
        head.innerHTML = `<span class="ht-pill">TOP-DOWN</span><span class="ht-pill b">depth-first</span><span class="ht-pill g">${fr.upto} steps</span>`;
      } else if (fr.fail) {
        plot.label(ctx, 'no parse', 500, 200, { size: 22, weight: 800, align: 'center', color: RED });
        head.innerHTML = '<span class="ht-pill">TOP-DOWN</span><span class="ht-pill b">failed</span>';
      } else if (fr.rules) {
        fr.rules.forEach((r, k) => plot.label(ctx, `${k + 1}. ${r}`, 40, 36 + k * 30, { size: 13, mono: true, weight: 700, color: BLUE }));
        fr.der.slice(0, 12).forEach((d, k) => plot.label(ctx, d.length > 62 ? '…' + d.slice(-61) : d, 380, 36 + k * 30, { size: 11, mono: true, color: th.muted }));
        head.innerHTML = `<span class="ht-pill">RULE ORDER</span><span class="ht-pill b">${fr.rules.length} rules</span><span class="ht-pill g">leftmost derivation</span>`;
      } else if (fr.sr) {
        const rows = [['#', 'action', 'stack after'], ...fr.sr.map((a, k) => [String(k + 1), a.op, a.stack])];
        plot.table(ctx, 40, 20, rows, { colW: [40, 380, 500], rowH: Math.min(30, 400 / rows.length), head: true, size: 12, fill: (r, c) => (r && c === 1 ? VCS.rgba(fr.sr[r - 1].op.startsWith('shift') ? BLUE : GREEN, 0.15) : null) });
        head.innerHTML = `<span class="ht-pill">SHIFT-REDUCE</span><span class="ht-pill b">bottom-up</span><span class="ht-pill g">${fr.sr.length} actions</span>`;
      } else if (fr.E) {
        const st = fr.E.charts[fr.col], cols = st.length > 13 ? 2 : 1;
        plot.label(ctx, fr.w.map((x, k) => `${k} ${x}`).join('  ') + `  ${fr.w.length}`, 40, 28, { size: 13, mono: true, weight: 800, color: th.muted });
        st.forEach((s, k) => { const c = OC[s.op] || SLATE, x = 40 + Math.floor(k / 13) * 470, y = 58 + (k % 13) * 28, done = s.dot === s.rhs.length; plot.label(ctx, `S${s.id}`, x, y, { size: 11, color: th.faint }); plot.label(ctx, fr.E.show(s), x + 42, y, { size: cols > 1 ? 11 : 13, mono: true, weight: done ? 800 : 600, color: done ? GREEN : th.text }); plot.label(ctx, s.op.replace('Dummy start state', 'start'), x + 400, y, { size: 10, weight: 800, color: c }); });
        head.innerHTML = `<span class="ht-pill">EARLEY</span><span class="ht-pill b">Chart[${fr.col}]</span><span class="ht-pill g">${st.length} states</span>`;
      } else if ('tree' in fr) {
        if (fr.tree) drawTree(ctx, th, fr.tree); else plot.label(ctx, 'no tree', 500, 200, { size: 20, align: 'center', color: RED });
        head.innerHTML = '<span class="ht-pill">PARSE TREE</span><span class="ht-pill b">S at the root</span><span class="ht-pill g">words at the leaves</span>';
      }
      calc.textContent = fr.t;
    }
    const sel = kit.h('select', { 'aria-label': 'Grammar' }, '<option value="toy">Toy grammar (the man reads this book)</option><option value="l1">Airline grammar (book that flight)</option>'); ctrl.appendChild(sel);
    const lab = kit.h('label', { class: 'sim-field' }, 'sentence '), inp = kit.h('input', { type: 'text', value: sent, size: '34', 'aria-label': 'Sentence to parse', style: 'font-family:var(--mono)' }); lab.appendChild(inp); ctrl.appendChild(lab);
    sel.addEventListener('change', () => { gname = sel.value; sent = gname === 'toy' ? 'the man reads this book' : 'book that flight'; inp.value = sent; kit.setFrames(build(), true); });
    let tm; inp.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(() => { sent = inp.value; kit.setFrames(build(), true); }, 350); });
    return { frames: build(), render };
  });
})();
