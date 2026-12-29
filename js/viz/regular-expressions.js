/* VisualCS simulation — Regular expressions: parse c(a|o)+t into a syntax tree, compile a 12-state Thompson NFA, simulate it on “coat” showing the active state set after each character, then race a backtracking matcher against NFA simulation on (a+)+b (slider: number of a’s), from VCS.prog */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('regular-expressions', function (kit) {
    const P = VCS.prog, plot = VCS.plot, PAT = 'c(a|o)+t', WORD = 'coat';
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const cv = plot.canvas(kit.stage, 1000, 440, 'Regex: syntax tree, Thompson NFA and backtracking');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', BLUE = '#2563eb', PURPLE = '#7c3aed';
    const ast = P.parse(PAT), nfa = P.thompson(ast), run = P.nfaRun(nfa, WORD);
    let N = 14;
    // tree layout: assign x by in-order leaf count
    const tnodes = [], tedges = []; let leaf = 0;
    (function lay(n, d, par) { const id = tnodes.length, kids = n.t === 'cat' ? n.items : n.t === 'alt' ? n.opts : n.a ? [n.a] : []; tnodes.push({ n, d, x: 0 }); if (par != null) tedges.push([par, id]);
      if (!kids.length) tnodes[id].x = leaf++; else { const xs = kids.map(k => lay(k, d + 1, id)); tnodes[id].x = (Math.min(...xs) + Math.max(...xs)) / 2; } return tnodes[id].x; })(ast, 0, null);
    const tlabel = n => n.t === 'chr' ? `'${n.c}'` : n.t === 'cat' ? 'concat' : n.t === 'alt' ? 'alt |' : n.t === 'plus' ? 'plus +' : n.t === 'group' ? 'group ( )' : n.t;
    // NFA layout by hand: main chain on one row, the two alternatives above and below, the + loop arcing over the top
    const SPOS = { 0: [60, 210], 1: [150, 210], 8: [240, 210], 2: [340, 210], 4: [440, 130], 5: [560, 130], 6: [440, 290], 7: [560, 290], 3: [660, 210], 9: [760, 210], 10: [850, 210], 11: [940, 210] };
    if (Object.keys(SPOS).length !== nfa.S.length) throw new Error('NFA layout out of date');
    function build() {
      const f = [], rd = P.redos([N]), ast2 = P.parse('(a+)+b'), ast3 = P.parse('a+b'), bt = P.backtrack(ast2, 'a'.repeat(N)), bt3 = P.backtrack(ast3, 'a'.repeat(N)), nf = P.nfaRun(P.thompson(ast2), 'a'.repeat(N));
      f.push({ s: 0, panel: 'tree', t: `parse ${PAT} → syntax tree with ${P.astSize(ast)} nodes: concat of 'c', plus(group(alt of 'a' | 'o')), 't'`, x: 'Parse.' });
      f.push({ s: 1, panel: 'nfa', act: [], t: `Thompson construction: each character becomes 2 states joined by an edge; | and + add 2 states and ε-edges → ${nfa.S.length} states`, x: 'Compile.' });
      run.trace.forEach((st, k) => f.push({ s: 2, panel: 'nfa', act: st, pos: k, t: k === 0 ? `start: ε-closure of state ${nfa.start} → ${st.length} active state` : `read '${WORD[k - 1]}' → advance every active state on '${WORD[k - 1]}', then follow ε-edges → ${st.length} active${k === WORD.length ? (run.match ? ' · accept state reached: MATCH' : ' · no accept: no match') : ''}`, x: 'Simulate.' }));
      f.push({ s: 3, panel: 'race', rd: rd[0], bt, bt3, nf, t: `(a+)+b on ${N} a’s (no b, so it must fail): backtracking ${bt.steps.toLocaleString('en-US')} steps — the a’s can be split between the two +’s in about 2^${N} ways`, x: 'Backtracking.' });
      f.push({ s: 4, panel: 'race', rd: rd[0], bt, bt3, nf, t: `NFA simulation on the same input: ${nf.steps} steps — linear, one pass, never retreats`, x: 'NFA.' });
      f.push({ s: 5, panel: 'race', rd: rd[0], bt, bt3, nf, fix: true, t: `fix: rewrite as a+b — backtracking drops to ${bt3.steps} steps; or use a linear-time engine, an input-length cap, or a timeout`, x: 'Fix.', end: true });
      return f;
    }
    function render(i, fr) {
      cv.clear(); const ctx = cv.ctx, th = plot.theme();
      if (fr.panel === 'tree') { const sx = x => 140 + x * 180, sy = d => 50 + d * 85;
        tedges.forEach(([a, b]) => plot.line(ctx, [[sx(tnodes[a].x), sy(tnodes[a].d) + 18], [sx(tnodes[b].x), sy(tnodes[b].d) - 18]], th.muted, 2));
        tnodes.forEach(({ n, d, x }) => { const w = 120, isLeaf = n.t === 'chr'; ctx.fillStyle = VCS.rgba(isLeaf ? GREEN : BLUE, 0.15); ctx.fillRect(sx(x) - w / 2, sy(d) - 18, w, 36); ctx.strokeStyle = isLeaf ? GREEN : BLUE; ctx.lineWidth = 2; ctx.strokeRect(sx(x) - w / 2, sy(d) - 18, w, 36); plot.label(ctx, tlabel(n), sx(x), sy(d) + 6, { size: 15, mono: true, weight: 800, align: 'center', color: th.text }); });
        plot.label(ctx, PAT, 880, 60, { size: 22, mono: true, weight: 800, align: 'center', color: PURPLE });
      } else if (fr.panel === 'nfa') {
        nfa.S.forEach((s, k) => { const [x1, y1] = SPOS[k]; const go = (t, lab, col, dash) => { const [x2, y2] = SPOS[t], back = x2 < x1, dx = x2 - x1, dy = y2 - y1, d = Math.hypot(dx, dy) || 1;
            if (back) { const top = 30; ctx.strokeStyle = col; ctx.lineWidth = 1.6; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.moveTo(x1, y1 - 20); ctx.bezierCurveTo(x1, top, x2, top, x2, y2 - 20); ctx.stroke(); ctx.setLineDash([]); plot.label(ctx, 'ε (repeat +)', (x1 + x2) / 2, top + 22, { size: 14, align: 'center', color: col }); }
            else plot.arrow(ctx, x1 + dx * 20 / d, y1 + dy * 20 / d, x2 - dx * 22 / d, y2 - dy * 22 / d, col, { w: lab === 'ε' ? 1.4 : 2.6, dash: dash, label: lab }); };
          s.eps.forEach(t => go(t, 'ε', th.muted, [5, 4])); if (s.on) go(s.to, s.on.c, AMBER, null); });
        nfa.S.forEach((s, k) => { const [x, y] = SPOS[k], on = fr.act.includes(k); ctx.beginPath(); ctx.arc(x, y, 18, 0, 7); ctx.fillStyle = on ? VCS.rgba(GREEN, 0.45) : th.surface; ctx.fill(); ctx.lineWidth = on ? 3 : 1.8; ctx.strokeStyle = on ? GREEN : th.muted; ctx.stroke(); if (k === nfa.end) { ctx.beginPath(); ctx.arc(x, y, 13, 0, 7); ctx.stroke(); } plot.label(ctx, String(k), x, y + 5, { size: 13, weight: 800, align: 'center', color: th.text }); });
        plot.arrow(ctx, SPOS[nfa.start][0] - 50, SPOS[nfa.start][1], SPOS[nfa.start][0] - 20, SPOS[nfa.start][1], BLUE, { w: 2.5 });
        if (fr.pos != null) WORD.split('').forEach((c, k) => { const x = 380 + k * 60, done = k < fr.pos; ctx.fillStyle = done ? VCS.rgba(AMBER, 0.3) : th.surface; ctx.fillRect(x, 360, 50, 50); ctx.strokeStyle = k === fr.pos - 1 ? AMBER : th.muted; ctx.lineWidth = k === fr.pos - 1 ? 3 : 1.5; ctx.strokeRect(x, 360, 50, 50); plot.label(ctx, c, x + 25, 392, { size: 20, mono: true, weight: 800, align: 'center', color: th.text }); });
        if (fr.pos != null) plot.label(ctx, `${fr.act.length} active`, 680, 392, { size: 16, weight: 800, color: GREEN });
      } else if (fr.panel === 'race') { const rows = [['backtracking (a+)+b', fr.bt.steps, RED], ['NFA simulation (a+)+b', fr.nf.steps, GREEN]].concat(fr.fix ? [['backtracking a+b', fr.bt3.steps, BLUE]] : []), max = Math.log10(fr.bt.steps + 1), x0 = 280, W = 500;
        plot.label(ctx, `input: ${'a'.repeat(N)} (${N} a’s, no b)`, 500, 60, { size: 16, mono: true, weight: 700, align: 'center', color: th.text });
        rows.forEach(([n, v, col], k) => { const y = 120 + k * 90, w = W * Math.log10(v + 1) / max; ctx.fillStyle = VCS.rgba(col, 0.3); ctx.fillRect(x0, y, w, 50); ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.strokeRect(x0, y, w, 50); plot.label(ctx, n, x0 - 12, y + 31, { size: 14, weight: 800, align: 'right', color: th.text }); plot.label(ctx, v.toLocaleString('en-US') + ' steps', x0 + w + 10, y + 31, { size: 15, mono: true, weight: 800, color: col }); });
        plot.label(ctx, 'bar length on a log scale', 500, 420, { size: 12, align: 'center', color: th.muted });
      }
      head.innerHTML = `<span class="ht-pill">${['PARSE', 'COMPILE', 'SIMULATE', 'BACKTRACK', 'NFA', 'FIX'][fr.s]}</span><span class="ht-pill b">${fr.s >= 3 ? 'n = ' + N : PAT}</span>`;
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'a’s', 8, 18, 2, N, v => { N = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
