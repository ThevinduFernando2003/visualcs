/* VisualCS simulation — SAT and DPLL: clauses coloured satisfied / unit / conflict under the current partial assignment beside the growing DPLL search tree, a long clause split into 3-CNF with a Cook–Levin tableau sketch, all 2ⁿ assignments checked by brute force, and the random 3-SAT phase transition (sliders: formula, pure-literal rule), from VCS.cx */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('sat-dpll', function (kit) {
    const X = VCS.cx, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 440, 'SAT and DPLL');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#64748b';
    const FORMS = [['worked example', X.DPLL_F, 4], ['unsatisfiable', X.UNSAT_F, 3], ['random 3-SAT n=6, m=24', X.random3SAT(6, 24, 9), 6]];
    let which = 0, pure = 1, PH = null;
    const STC = { sat: GREEN, unit: AMBER, conflict: RED, open: SLATE };
    function build() {
      const [name, F, n] = FORMS[which], d = X.dpll(F, n, { pure: !!pure }), b = X.bruteSAT(F, n), f = [];
      f.push({ s: 0, kind: 'dpll', F, n, d, asg: {}, made: 1, cur: 0, k: -1, t: `${name}: ${F.length} clauses over ${n} variables; is there an assignment making every clause true?`, x: 'Grey = undecided clause. Green = satisfied, amber = unit (one way left), red = conflict.' });
      f.push({ s: 1, kind: 'cook', t: 'Cook–Levin: any NP verifier’s run becomes a tableau of cells, and its legal moves become clauses; long clauses split into 3-CNF with fresh variables', x: 'So SAT, and then 3-SAT, are NP-complete.' });
      f.push({ s: 2, kind: 'brute', F, n, t: `brute force: ${b.checks} assignments checked, ${b.count} satisfy the formula`, x: `With n variables this is always 2ⁿ checks; n = 50 would already be 10¹⁵.` });
      d.steps.forEach((st, k) => { const last = k === d.steps.length - 1; f.push({ s: last ? 4 : 3, kind: 'dpll', F, n, d, asg: st.asg, made: st.made, cur: st.node, step: st, k, t: `${k + 1}. ${st.msg}${st.kind === 'unit' || st.kind === 'pure' || st.kind === 'decide' ? ` → ${Object.keys(st.asg).sort().map(i => (st.asg[i] ? '' : '¬') + 'x' + i).join(' ')}` : ''}`, x: st.kind === 'conflict' ? 'A clause with every literal false cannot be repaired below this node.' : st.kind === 'decide' ? 'A guess: the tree branches here.' : st.kind === 'sat' ? 'Every clause has a true literal.' : 'Forced, not guessed: no branching needed.' }); });
      if (!d.sat) f.push({ s: 4, kind: 'dpll', F, n, d, asg: {}, made: d.nodes, cur: -1, k: 1e9, t: `both branches exhausted → UNSAT, proved with ${d.decisions} decisions and ${d.conflicts} conflicts`, x: 'An exhausted tree is a proof that no assignment works.' });
      f.push({ s: 5, kind: 'phase', t: 'random 3-SAT with n = 10, 20 formulas per point: P(satisfiable) falls from 1 to 0 around m/n ≈ 4.3, where DPLL works hardest', x: 'Far below the threshold formulas are easy to satisfy; far above, conflicts appear quickly.', end: true });
      return f;
    }
    function drawClauses(ctx, F, asg, th) {
      F.forEach((c, j) => {
        const st = X.clauseState(c, asg), y = 30 + j * Math.min(52, 330 / F.length), h = Math.min(42, 330 / F.length - 8), col = STC[st];
        ctx.fillStyle = VCS.rgba(col, st === 'open' ? 0.06 : 0.16); ctx.fillRect(20, y, 380, h); ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.strokeRect(20, y, 380, h);
        plot.label(ctx, `C${j + 1}`, 30, y + h / 2 + 5, { size: 13, weight: 800, color: col });
        c.forEach((l, p) => { const v = X.litTrue(l, asg); plot.label(ctx, X.litStr(l), 80 + p * 95, y + h / 2 + 6, { size: 16, weight: 800, mono: true, color: v === true ? GREEN : v === false ? RED : th.text }); if (p < c.length - 1) plot.label(ctx, '∨', 80 + p * 95 + 62, y + h / 2 + 6, { size: 14, color: th.muted }); });
      });
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'dpll') {
        drawClauses(ctx, fr.F, fr.asg, th);
        for (let v = 1; v <= fr.n; v++) { const a = fr.asg[v], x = 30 + (v - 1) * Math.min(64, 380 / fr.n); plot.label(ctx, `x${v}=${a === undefined ? '?' : a ? 'T' : 'F'}`, x, 410, { size: 14, weight: 800, mono: true, color: a === undefined ? th.muted : a ? GREEN : RED }); }
        const d = fr.d, cAt = {}; d.steps.forEach((st, k) => { if (st.kind === 'conflict') cAt[st.node] = k; });
        plot.tree(ctx, d.root, { x: 440, y: 20, w: 540, h: 360 }, { kids: n => n.kids, r: 20, maxDy: 80, text: n => n.lit ? X.litStr(n.lit) : 'φ', sub: n => n.units.length && n.id < fr.made ? n.units.map(X.litStr).join(' ') : '', color: n => n.st === 'sat' && fr.s === 4 ? GREEN : (cAt[n.id] != null && fr.k >= cAt[n.id]) ? RED : n.id === fr.cur ? AMBER : BLUE, hl: n => n.id === fr.cur, visible: n => n.id < fr.made });
        plot.label(ctx, 'search tree (forced literals under each node)', 450, 420, { size: 12, color: th.muted });
        const res = fr.s === 4 ? (d.sat ? 'SAT' : 'UNSAT') : fr.step ? fr.step.kind.toUpperCase() : 'CNF';
        head.innerHTML = `<span class="ht-pill">${res}</span><span class="ht-pill b">${FORMS[which][0]}</span><span class="ht-pill g">${d.decisions} decisions</span><span class="ht-pill r">${d.conflicts} conflicts</span>`;
      } else if (fr.kind === 'cook') {
        const R = 6, Cc = 8, x0 = 40, y0 = 60, cw = 44, ch = 36;
        plot.label(ctx, 'tableau: row t = machine configuration at step t', x0, 40, { size: 13, weight: 800, color: th.text });
        const sym = ['#', 'q0', '1', '0', '1', '_', '_', '#'];
        for (let r = 0; r < R; r++) for (let c = 0; c < Cc; c++) { const inW = r >= 2 && r <= 3 && c >= 2 && c <= 4; ctx.fillStyle = inW ? VCS.rgba(AMBER, 0.25) : th.surface; ctx.fillRect(x0 + c * cw, y0 + r * ch, cw, ch); ctx.strokeStyle = th.grid; ctx.strokeRect(x0 + c * cw, y0 + r * ch, cw, ch); if (r === 0) plot.label(ctx, sym[c], x0 + c * cw + cw / 2, y0 + 23, { size: 12, weight: 700, align: 'center', mono: true, color: BLUE }); }
        ctx.strokeStyle = AMBER; ctx.lineWidth = 3; ctx.strokeRect(x0 + 2 * cw, y0 + 2 * ch, 3 * cw, 2 * ch);
        [['x[t, c, s] = cell (t, c) holds symbol s', BLUE], ['each cell: exactly one symbol', SLATE], ['row 0: start configuration', BLUE], ['every 2×3 window: a legal move', AMBER], ['some cell holds q_accept', GREEN]].forEach(([s, c], k) => plot.label(ctx, s, x0, 300 + k * 24, { size: 13, weight: 700, color: c }));
        const t3 = X.to3CNF([[1, 2, 3, 4, 5]], 5);
        plot.label(ctx, 'SAT → 3-SAT', 520, 60, { size: 16, weight: 800, color: th.text });
        plot.label(ctx, X.clauseStr([1, 2, 3, 4, 5]), 520, 100, { size: 16, weight: 800, mono: true, color: PURPLE });
        plot.label(ctx, '↓ fresh variables x6, x7', 520, 135, { size: 13, color: th.muted });
        t3.F.forEach((c, k) => plot.label(ctx, X.clauseStr(c), 520, 175 + k * 36, { size: 16, weight: 800, mono: true, color: GREEN }));
        plot.label(ctx, 'satisfiable iff the original clause is', 520, 300, { size: 13, color: th.muted });
        plot.label(ctx, 'a k-literal clause → k − 2 clauses', 520, 325, { size: 13, color: th.muted });
        head.innerHTML = '<span class="ht-pill">COOK–LEVIN</span><span class="ht-pill b">SAT is NP-complete</span><span class="ht-pill g">3-SAT too</span>';
      } else if (fr.kind === 'brute') {
        const all = X.allAsg(fr.n), cols = Math.min(16, all.length), cw = Math.min(58, 940 / cols), rows = Math.ceil(all.length / cols), chh = Math.min(70, 320 / rows);
        all.forEach((a, k) => { const ok = X.evalCNF(fr.F, a), x = 30 + (k % cols) * cw, y = 40 + Math.floor(k / cols) * chh; ctx.fillStyle = VCS.rgba(ok ? GREEN : RED, ok ? 0.5 : 0.12); ctx.fillRect(x, y, cw - 4, chh - 4); if (fr.n <= 4) plot.label(ctx, [1, 2, 3, 4].slice(0, fr.n).map(v => a[v] ? 'T' : 'F').join(''), x + (cw - 4) / 2, y + chh / 2 + 4, { size: 12, weight: 800, align: 'center', mono: true, color: ok ? th.text : th.muted }); });
        plot.label(ctx, `${all.length} assignments, ${all.filter(a => X.evalCNF(fr.F, a)).length} satisfying (green)`, 30, 410, { size: 15, weight: 800, color: th.text });
        head.innerHTML = `<span class="ht-pill">BRUTE FORCE</span><span class="ht-pill b">2^${fr.n} = ${all.length}</span>`;
      } else {
        if (!PH) PH = X.phase(10, [5, 10, 15, 20, 25, 30, 35, 40, 43, 45, 50, 55, 60, 70, 80], 20, 5);
        const box = { x: 90, y: 40, w: 820, h: 320 }, Xp = m => box.x + m / 80 * box.w, Yp = p => box.y + box.h - p * box.h, mw = Math.max(...PH.map(p => p[2]));
        for (let k = 0; k <= 4; k++) { plot.line(ctx, [[box.x, Yp(k / 4)], [box.x + box.w, Yp(k / 4)]], th.grid, 1); plot.label(ctx, (k / 4).toFixed(2), box.x - 8, Yp(k / 4) + 4, { size: 11, align: 'right', color: th.muted }); }
        for (let m = 0; m <= 80; m += 10) plot.label(ctx, `${m} (${(m / 10).toFixed(0)})`, Xp(m), box.y + box.h + 18, { size: 11, align: 'center', color: th.muted });
        plot.label(ctx, 'clauses m (m/n)', box.x + box.w / 2, box.y + box.h + 38, { size: 12, align: 'center', color: th.muted });
        plot.line(ctx, PH.map(p => [Xp(p[0]), Yp(p[1])]), BLUE, 3); PH.forEach(p => plot.circle(ctx, Xp(p[0]), Yp(p[1]), 4, BLUE, { fill: BLUE }));
        plot.line(ctx, PH.map(p => [Xp(p[0]), Yp(p[2] / mw)]), AMBER, 2, [6, 4]);
        plot.line(ctx, [[Xp(42.7), box.y], [Xp(42.7), box.y + box.h]], RED, 1.5, [4, 4]); plot.label(ctx, 'm/n ≈ 4.27', Xp(42.7) + 6, box.y + 14, { size: 13, weight: 800, color: RED });
        plot.label(ctx, '— P(satisfiable)', 700, 80, { size: 13, weight: 800, color: BLUE }); plot.label(ctx, '- - DPLL nodes (scaled)', 700, 100, { size: 13, weight: 800, color: AMBER });
        head.innerHTML = '<span class="ht-pill">PHASE TRANSITION</span><span class="ht-pill b">n = 10</span><span class="ht-pill r">hardest near 4.27</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'formula', 1, 3, 1, which + 1, v => { which = Math.round(v) - 1; kit.setFrames(build(), true); }, v => FORMS[Math.round(v) - 1][0]);
    kit.slider(ctrl, 'pure-literal rule', 0, 1, 1, pure, v => { pure = Math.round(v); kit.setFrames(build(), true); }, v => Math.round(v) ? 'on' : 'off');
    return { frames: build(), render };
  });
})();
