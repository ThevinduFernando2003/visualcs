/* VisualCS simulation — LL(1): FIRST and FOLLOW fixpoint rounds, select-set conflicts, grammar repair, parse-table filling and the stack-driven predictive parser growing its tree (all animated) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('ll1-parsing', function (kit) {
    const L = VCS.ll1, plot = VCS.plot, isNT = VCS.gram.isNT;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'FIRST and FOLLOW sets, select sets, LL(1) parse table and predictive parsing');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    let key = 'expr', input = L.PRESETS.expr.input, R;
    const f = s => '{ ' + s.join(', ') + ' }';
    function build() {
      R = L.pipeline(key, input);
      return [
        { s: 0, ph: 'first', t: 'FIRST sets by fixpoint iteration', x: 'Each round scans every production A → X₁X₂…: add FIRST(X₁), and keep going past nullable symbols. Stop when a full round adds nothing. Green = added this round.' },
        { s: 1, ph: 'follow', t: 'FOLLOW sets by fixpoint iteration', x: '$ follows the start symbol. For A → αBβ add FIRST(β) to FOLLOW(B); if β can vanish, everything in FOLLOW(A) also follows B. Repeat until stable.' },
        { s: 2, ph: 'select', t: `Select sets of the original grammar: ${R.S0.ll1 ? 'LL(1) ✓' : R.S0.conflicts.length + ' conflict(s)'}`, x: 'Select(A → α) = FIRST(α), plus FOLLOW(A) if α can derive ε. Two productions of the same nonterminal with overlapping select sets = one token cannot decide = not LL(1).' },
        { s: 3, ph: 'fix', t: 'Repairing the grammar', x: 'Left recursion A → Aα | β becomes A → βA′, A′ → αA′ | ε; common prefixes are left-factored. The language is unchanged; only the shape of the trees changes.' },
        { s: 4, ph: 'table', t: `LL(1) parse table M[A, t]${R.S.ll1 ? '' : ' — conflict remains'}`, x: 'Each production is written into the row of its nonterminal under every terminal in its select set. Empty cell = syntax error. Red cell = two productions (conflict).' },
        { s: 5, ph: 'parse', t: `Predictive parse of “${input}”: ${R.run.ok ? 'accepted' : 'error'}`, x: 'Stack starts as $ S. Terminal on top: must match the input. Nonterminal on top: replace it with M[top, lookahead], pushing the right side in reverse. The tree grows leftmost-first.', end: true }
      ];
    }
    function setTable(ctx, g, rounds, k, col, title, extra) {
      const th = plot.theme(), cur = rounds[Math.min(k, rounds.length - 1)], prev = k > 0 ? rounds[k - 1] : null, x0 = 30, y0 = 40;
      plot.label(ctx, title + `  (round ${Math.min(k, rounds.length - 1) + 1} of ${rounds.length})`, x0, y0 - 14, { size: 13, weight: 800, color: col });
      g.nts.forEach((A, r) => {
        const y = y0 + 22 + r * 34; ctx.fillStyle = VCS.rgba(PURPLE, 0.08); ctx.fillRect(x0 - 6, y - 20, 470, 30);
        plot.label(ctx, A, x0, y, { size: 15, weight: 800, mono: true, color: PURPLE });
        if (extra) plot.label(ctx, extra(A), x0 + 50, y, { size: 12, mono: true, color: th.muted });
        let cx = x0 + (extra ? 200 : 60); cur[A].forEach(t => { const fresh = !prev || !prev[A].includes(t); ctx.fillStyle = fresh && k > 0 ? VCS.rgba(GREEN, 0.35) : VCS.rgba(col, 0.15); const w = 16 + t.length * 8; ctx.fillRect(cx, y - 16, w, 22); plot.label(ctx, t, cx + w / 2, y, { size: 13, weight: 800, mono: true, align: 'center' }); cx += w + 6; });
      });
    }
    function grammarList(ctx, g, x0, y0, o = {}) {
      const th = plot.theme();
      g.rules.forEach((r, k) => {
        const y = y0 + k * 26, bad = o.bad && o.bad(k);
        if (bad) { ctx.fillStyle = VCS.rgba(RED, 0.12); ctx.fillRect(x0 - 6, y - 18, o.w || 440, 25); }
        plot.label(ctx, L.ruleStr(r), x0, y, { size: 14, mono: true, weight: 700, color: o.color ? o.color(k) : th.text });
        if (o.sel) plot.label(ctx, f(o.sel[k]), x0 + (o.selX || 220), y, { size: 13, mono: true, weight: 800, color: bad ? RED : BLUE });
      });
    }
    function draw(i, fr, t) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), g = R.g, S = R.S;
      head.innerHTML = `<span class="ht-pill">${R.P.name}</span><span class="ht-pill ${R.S0.ll1 ? 'g' : ''}">original: ${R.S0.ll1 ? 'LL(1)' : 'not LL(1)'}</span><span class="ht-pill ${S.ll1 ? 'g' : ''}">repaired: ${S.ll1 ? 'LL(1)' : S.conflicts.length + ' conflict'}</span><span class="ht-pill b">nullable ${f(S.nullable)}</span>`;
      if (fr.ph === 'first' || fr.ph === 'follow') {
        const rounds = fr.ph === 'first' ? S.fRounds : S.wRounds, k = Math.min(rounds.length - 1, Math.floor(t * rounds.length));
        setTable(ctx, g, rounds, k, fr.ph === 'first' ? BLUE : AMBER, fr.ph === 'first' ? 'FIRST' : 'FOLLOW', fr.ph === 'follow' ? A => 'FIRST ' + f(S.first[A]) : A => (S.nullable.includes(A) ? 'ε' : ''));
        plot.label(ctx, 'grammar', 560, 26, { size: 13, weight: 800, color: th.muted }); grammarList(ctx, g, 560, 52);
        calc.textContent = fr.ph === 'first' ? `round ${k + 1}: ${k === rounds.length - 1 ? 'no change → fixpoint reached' : 'still growing'} · nullable: ${f(S.nullable)}` : `round ${k + 1}: ${k === rounds.length - 1 ? 'stable' : 'propagating'} · ` + g.nts.map(A => `FOLLOW(${A}) = ${f(rounds[k][A])}`).join('  ');
        return;
      }
      if (fr.ph === 'select') {
        const g0 = R.g0, S0 = R.S0, bad = new Set(S0.conflicts.flatMap(c => c.rules)), n = Math.ceil(t * g0.rules.length);
        plot.label(ctx, 'original grammar — select sets', 30, 26, { size: 13, weight: 800, color: th.muted });
        grammarList(ctx, { rules: g0.rules.slice(0, n) }, 30, 56, { sel: S0.select, bad: k => t > 0.9 && bad.has(k), w: 520, selX: 250 });
        const x0 = 600; plot.label(ctx, 'verdict', x0, 26, { size: 13, weight: 800, color: th.muted });
        if (t > 0.9) {
          if (S0.ll1) plot.label(ctx, 'all select sets disjoint → LL(1)', x0, 60, { size: 15, weight: 800, color: GREEN });
          else S0.conflicts.forEach((c, k) => { plot.label(ctx, `${c.A} with lookahead ${c.t}:`, x0, 60 + k * 56, { size: 14, weight: 800, color: RED }); plot.label(ctx, c.rules.map(q => L.ruleStr(g0.rules[q])).join('  or  '), x0, 82 + k * 56, { size: 12, mono: true }); });
        }
        calc.textContent = S0.ll1 ? 'no two productions of the same nonterminal share a lookahead token' : `conflicts in ${S0.conflicts.map(c => `M[${c.A}, ${c.t}]`).join(', ')} — with one token of lookahead the parser cannot choose`;
        return;
      }
      if (fr.ph === 'fix') {
        plot.label(ctx, 'before', 30, 26, { size: 13, weight: 800, color: RED }); grammarList(ctx, R.g0, 30, 56);
        plot.label(ctx, 'after', 520, 26, { size: 13, weight: 800, color: GREEN });
        const n = Math.ceil(t * g.rules.length); grammarList(ctx, { rules: g.rules.slice(0, n) }, 520, 56, { color: k => (/'/.test(g.rules[k][0]) || g.rules[k][1].some(s => /'/.test(s)) ? GREEN : th.text) });
        plot.arrow(ctx, 360, 120, 500, 120, th.muted, { w: 2.5, label: 'rewrite' });
        const logs = [...R.lr.log, ...R.lf.log]; (logs.length ? logs : ['no rewriting needed: the grammar is already LL(1)']).forEach((s, k) => plot.label(ctx, s, 30, 300 + k * 22, { size: 11, mono: true, color: th.muted }));
        calc.textContent = logs.length ? `${R.lr.log.length} left-recursion removal(s), ${R.lf.log.length} left factoring(s); new nonterminals are primed` : 'already LL(1)';
        return;
      }
      if (fr.ph === 'table') {
        const cols = [...g.terms.filter(x => x !== 'ε'), '$'], x0 = 90, y0 = 50, cw = Math.min(150, 880 / cols.length), rh = Math.min(52, 300 / g.nts.length), n = Math.max(1, Math.ceil(t * g.rules.length));
        cols.forEach((c, k) => plot.label(ctx, c, x0 + k * cw + cw / 2, y0 - 10, { size: 14, weight: 800, mono: true, align: 'center', color: BLUE }));
        g.nts.forEach((A, r) => {
          plot.label(ctx, A, 30, y0 + r * rh + rh / 2 + 5, { size: 15, weight: 800, mono: true, color: PURPLE });
          cols.forEach((c, k) => {
            const ks = (S.table[A][c] || []).filter(q => q < n), x = x0 + k * cw, y = y0 + r * rh;
            ctx.fillStyle = ks.length > 1 ? VCS.rgba(RED, 0.25) : ks.length ? VCS.rgba(GREEN, 0.12) : th.surface; ctx.fillRect(x, y, cw - 2, rh - 2); ctx.strokeStyle = th.axis; ctx.strokeRect(x, y, cw - 2, rh - 2);
            ks.forEach((q, j) => plot.label(ctx, (g.rules[q][1].join(' ') || 'ε'), x + cw / 2, y + rh / 2 + 4 + (j - (ks.length - 1) / 2) * 15, { size: cw < 100 ? 10 : 12, mono: true, align: 'center', weight: 700, color: ks.length > 1 ? RED : th.text }));
          });
        });
        const cur = g.rules[n - 1];
        calc.textContent = `writing ${L.ruleStr(cur)} under ${f(S.select[n - 1])}` + (t > 0.98 ? (S.ll1 ? ' · every cell has at most one entry: LL(1)' : ` · conflict at ${S.conflicts.map(c => `M[${c.A}, ${c.t}]`).join(', ')} — parser will take the first (else S binds to the nearest if)`) : '');
        return;
      }
      // parse
      const T = R.run.trace, k = Math.min(T.length - 1, Math.floor(t * T.length)), st = T[k];
      const expanded = new Set(T.slice(0, k).map(x => x.expanded).filter(Boolean)), vis = new Set([R.run.tree]); expanded.forEach(nd => nd.kids.forEach(c => vis.add(c)));
      plot.label(ctx, 'stack', 30, 24, { size: 12, weight: 800, color: th.muted });
      st.stack.slice().reverse().slice(0, 10).forEach((s, j) => { const y = 34 + j * 30; ctx.fillStyle = j === 0 ? VCS.rgba(AMBER, 0.35) : VCS.rgba(isNT(s) ? PURPLE : BLUE, 0.12); ctx.fillRect(30, y, 70, 26); plot.label(ctx, s, 65, y + 18, { size: 13, weight: 800, mono: true, align: 'center', color: isNT(s) ? PURPLE : th.text }); });
      plot.label(ctx, 'input', 130, 24, { size: 12, weight: 800, color: th.muted });
      st.rest.forEach((s, j) => { const x = 130 + j * 40; if (x > 470) return; ctx.fillStyle = j === 0 ? VCS.rgba(AMBER, 0.35) : VCS.rgba(GREY, 0.12); ctx.fillRect(x, 34, 38, 26); plot.label(ctx, s, x + 19, 52, { size: 12, weight: 800, mono: true, align: 'center' }); });
      plot.label(ctx, 'actions', 130, 90, { size: 12, weight: 800, color: th.muted });
      const from = Math.max(0, k - 9); T.slice(from, k + 1).forEach((x, j) => plot.label(ctx, `${from + j + 1}. ${x.action}`, 130, 112 + j * 24, { size: 12, mono: true, weight: from + j === k ? 800 : 500, color: from + j === k ? (x.action.startsWith('error') ? RED : x.action === 'accept' ? GREEN : AMBER) : th.text }));
      plot.line(ctx, [[500, 20], [500, 380]], th.axis, 1, [4, 4]);
      plot.tree(ctx, R.run.tree, { x: 515, y: 16, w: 470, h: 360 }, { r: 14, visible: nd => vis.has(nd), size: 10, color: nd => (isNT(nd.label) ? PURPLE : nd.label === 'ε' ? GREY : BLUE), hl: nd => nd === st.node, maxDy: 50 });
      calc.textContent = `step ${k + 1}/${T.length}: top ${st.stack[st.stack.length - 1]}, lookahead ${st.rest[0]} → ${st.action}`;
    }
    function render(i, fr, o) { plot.animate(C, o && o.animate, fr.ph === 'parse' ? 1700 : 1400, tt => draw(i, fr, tt)); }
    const bs = {};
    Object.entries(L.PRESETS).forEach(([k2, P]) => { const b = kit.h('button', { class: 'btn btn-sm' + (k2 === key ? ' on' : ''), type: 'button' }, P.name); bs[k2] = b; b.addEventListener('click', () => { key = k2; input = P.input; inp.value = input; Object.entries(bs).forEach(([j, x]) => x.classList.toggle('on', j === k2)); kit.setFrames(build(), true); }); ctrl.appendChild(b); });
    ctrl.appendChild(kit.h('span', { class: 'sim-cap' }, 'input'));
    const inp = kit.h('input', { type: 'text', value: input, style: 'width:14rem', 'aria-label': 'Input tokens' }); ctrl.appendChild(inp);
    inp.addEventListener('change', () => { input = inp.value.slice(0, 40); kit.setFrames(build(), true); });
    return { frames: build(), render };
  });
})();
