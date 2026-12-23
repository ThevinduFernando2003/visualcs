/* VisualCS simulation — the simplex method: every tableau of the paint-mix problem with its corner in the (x₁, x₂) plane, Big-M and two-phase runs that start outside the feasible region, the dual simplex approaching from the infeasible side, and the four special cases (all computed by VCS.or) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('simplex-method', function (kit) {
    const O = VCS.or, X = VCS.simplexEx, plot = VCS.plot, f = O.frac;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Simplex tableaux with the current basic solution in the decision-variable plane');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    let c1 = 5;
    const VIEW = { paint: [0, 5, 0, 3.2], mixed: [0, 2.4, 0, 3.6], dual: [0, 3.4, 0, 3.4] };
    /** Corners of {Ax (op) b, x ≥ 0} from pairwise line intersections. */
    function region(lp) {
      const L = lp.A.map((a, i) => [a[0], a[1], lp.b[i]]).concat([[1, 0, 0], [0, 1, 0]]), ok = p => p[0] > -1e-9 && p[1] > -1e-9 && lp.A.every((a, i) => { const v = a[0] * p[0] + a[1] * p[1] - lp.b[i]; return lp.ops[i] === '<=' ? v < 1e-9 : lp.ops[i] === '>=' ? v > -1e-9 : Math.abs(v) < 1e-9; });
      const pts = [];
      for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const d = L[i][0] * L[j][1] - L[i][1] * L[j][0]; if (Math.abs(d) < 1e-12) continue; const p = [(L[i][2] * L[j][1] - L[i][1] * L[j][2]) / d, (L[i][0] * L[j][2] - L[i][2] * L[j][0]) / d]; if (ok(p) && !pts.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 1e-9)) pts.push(p); }
      const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
      return pts.sort((a, b) => Math.atan2(a[1] - cy, a[0] - cx) - Math.atan2(b[1] - cy, b[0] - cx));
    }
    const pointOf = (res, st) => [0, 1].map(j => { const i = st.basis.indexOf(j); return i < 0 ? 0 : st.rhs[i]; });
    const feasibleSt = (res, st) => st.rhs.every(v => v > -1e-9) && st.basis.every((b, i) => res.cols[b].kind !== 'R' || st.rhs[i] < 1e-9);
    let RUNS;
    function build() {
      const paint = Object.assign({}, X.PAINT, { c: [c1, 4] });
      RUNS = { paint: O.simplex(paint, 'bigM'), bigM: O.simplex(X.MIXED, 'bigM'), two: O.simplex(X.MIXED, 'twoPhase'), dual: O.simplex(X.DUALEX, 'dual'), lp: { paint, mixed: X.MIXED, dual: X.DUALEX } };
      const fr = [{ s: 0, ph: 'std', t: 'Standard form: slacks give the first basis', x: 'Each ≤ row gets a slack (unused resource). Setting x₁ = x₂ = 0 leaves the slacks equal to the right-hand sides — the origin corner, a basic feasible solution.' }];
      const P = RUNS.paint.phases[0].steps;
      P.forEach((st, k) => fr.push({ s: 1, ph: 'tab', run: 'paint', lp: 'paint', view: 'paint', st, k, path: P.slice(0, k + 1), t: k === P.length - 1 ? `Paint tableau ${k}: optimal, z = ${f(RUNS.paint.Z)}` : `Paint tableau ${k}: ${RUNS.paint.cols[st.enter].name} enters, ${RUNS.paint.cols[st.basis[st.leave]].name} leaves`, x: k === P.length - 1 ? 'No reduced cost is negative, so no edge leads uphill: this corner is optimal. Slack-column entries in the z-row are the shadow prices.' : 'The most negative reduced cost enters (amber column). The ratio test (right) finds the first resource to run out (red row). The pivot moves to the next corner along an edge.' }));
      const B = RUNS.bigM.phases[0].steps;
      B.forEach((st, k) => fr.push({ s: 2, ph: 'tab', run: 'bigM', lp: 'mixed', view: 'mixed', st, k, path: B.slice(0, k + 1), t: `Big-M tableau ${k}${st.enter === undefined ? ': optimal' : ''}`, x: k === 0 ? 'min z = 4x₁ + x₂ is solved as max −z. Artificials R₁, R₂ start in the basis with penalty −M; eliminating them from the z-row gives entries like −7M + 4. The M part decides the entering variable first.' : st.enter === undefined ? `Every artificial has left and all reduced costs are ≥ 0: x = (${RUNS.bigM.x.map(f).join(', ')}), min z = ${f(RUNS.bigM.Z)}.` : 'The hollow point is a basic solution that still uses an artificial — not yet in the feasible region (the green segment, because row 1 is an equation).' }));
      RUNS.two.phases.forEach((ph, p) => ph.steps.forEach((st, k) => fr.push({ s: 3, ph: 'tab', run: 'two', lp: 'mixed', view: 'mixed', st, k, phase: p, path: ph.steps.slice(0, k + 1), t: `${p ? 'Phase II' : 'Phase I'} tableau ${k}${st.enter === undefined ? (p ? ': optimal' : ': r = 0, feasible') : ''}`, x: p ? 'Artificial columns are dropped and the real objective is restored; the simplex continues from the feasible basis found in Phase I.' : 'Phase I ignores the real objective and minimises r = R₁ + R₂ (shown as max −r). Reaching r = 0 means a feasible corner has been found.' })));
      const D = RUNS.dual.phases[0].steps;
      D.forEach((st, k) => fr.push({ s: 4, ph: 'dual', run: 'dual', lp: 'dual', view: 'dual', st, k, path: D.slice(0, k + 1), t: `Dual simplex tableau ${k}${st.leave === undefined ? ': feasible and optimal' : ''}`, x: st.leave === undefined ? 'All RHS values are non-negative and the reduced costs stayed ≥ 0 throughout: optimal.' : 'Multiplying the ≥ rows by −1 gives a slack basis with negative RHS: optimal costs, infeasible values. The most negative RHS row leaves (red); the ratio |zⱼ − cⱼ| / |aᵣⱼ| over negative entries picks the entering column (amber).' }));
      fr.push({ s: 5, ph: 'special', t: 'Special cases: what the final tableau tells you', x: 'Unbounded: an entering column with no positive entry. Infeasible: an artificial stays positive. Alternative optima: a non-basic reduced cost of 0. Degenerate: a tie in the ratio test leaves a basic variable at 0.', end: true });
      return fr;
    }
    function panel(ctx, fr, view, lp) {
      const [xl, xh, yl, yh] = view, x0 = 50, y0 = 18, w = 300, h = 330, X_ = x => x0 + (x - xl) / (xh - xl) * w, Y_ = y => y0 + h - (y - yl) / (yh - yl) * h, th = plot.theme();
      plot.line(ctx, [[x0, y0 + h], [x0 + w, y0 + h]], th.axis, 1); plot.line(ctx, [[x0, y0], [x0, y0 + h]], th.axis, 1);
      for (let v = Math.ceil(xl); v <= xh; v++) plot.label(ctx, String(v), X_(v), y0 + h + 15, { size: 10, align: 'center', color: th.muted });
      for (let v = Math.ceil(yl); v <= yh; v++) plot.label(ctx, String(v), x0 - 6, Y_(v) + 4, { size: 10, align: 'right', color: th.muted });
      plot.label(ctx, 'x₁', x0 + w, y0 + h + 30, { size: 12, weight: 800, align: 'right' }); plot.label(ctx, 'x₂', x0 - 30, y0 + 8, { size: 12, weight: 800 });
      ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, w, h); ctx.clip();
      lp.A.forEach((a, i) => { const pts = []; if (Math.abs(a[1]) > 1e-12) [xl, xh].forEach(x => pts.push([X_(x), Y_((lp.b[i] - a[0] * x) / a[1])])); else pts.push([X_(lp.b[i] / a[0]), y0], [X_(lp.b[i] / a[0]), y0 + h]); plot.line(ctx, pts, VCS.rgba(GREY, 0.8), 1.2, lp.ops[i] === '=' ? null : [4, 3]); });
      const R = region(lp);
      if (R.length > 2) { ctx.fillStyle = VCS.rgba(GREEN, 0.14); ctx.beginPath(); R.forEach((p, k) => (k ? ctx.lineTo(X_(p[0]), Y_(p[1])) : ctx.moveTo(X_(p[0]), Y_(p[1])))); ctx.closePath(); ctx.fill(); plot.line(ctx, R.concat([R[0]]).map(p => [X_(p[0]), Y_(p[1])]), VCS.rgba(GREEN, 0.7), 1.6); }
      else if (R.length === 2) plot.line(ctx, R.map(p => [X_(p[0]), Y_(p[1])]), GREEN, 6);
      ctx.restore();
      if (!fr.path) return;
      const res = RUNS[fr.run], pts = fr.path.map(st => ({ p: pointOf(res, st), ok: feasibleSt(res, st) }));
      pts.forEach((q, k) => { if (k) plot.arrow(ctx, X_(pts[k - 1].p[0]), Y_(pts[k - 1].p[1]), X_(q.p[0]), Y_(q.p[1]), AMBER, { w: 2.2, r2: 6 }); });
      pts.forEach((q, k) => { const last = k === pts.length - 1; ctx.save(); ctx.beginPath(); ctx.arc(X_(q.p[0]), Y_(q.p[1]), last ? 7 : 4.5, 0, 7); if (q.ok) { ctx.fillStyle = last ? PURPLE : AMBER; ctx.fill(); } else { ctx.strokeStyle = RED; ctx.lineWidth = 2.4; ctx.stroke(); } ctx.restore(); });
      const q = pts[pts.length - 1]; plot.label(ctx, `(${q.p.map(f).join(', ')})${q.ok ? '' : ' not feasible'}`, Math.min(X_(q.p[0]) + 10, x0 + w - 120), Y_(q.p[1]) - 10, { size: 11, weight: 800, color: q.ok ? PURPLE : RED, bg: th.surface });
    }
    function tableau(ctx, fr) {
      const res = RUNS[fr.run], st = fr.st, rows = X.rows(res, st), idx = res.cols.map((_, j) => j).filter(j => st.active[j]), ec = idx.indexOf(st.enter) + 1, lr = st.leave === undefined ? -1 : st.leave + 2, th = plot.theme();
      const extra = fr.ph === 'dual' ? (st.colRatios ? ['ratio', ...idx.map(j => (st.colRatios[j] == null ? '' : f(st.colRatios[j]))), ''] : null) : null;
      if (fr.ph !== 'dual') { rows[0].push('ratio'); rows[1].push(''); st.basis.forEach((_, i) => rows[i + 2].push(st.ratios ? (st.ratios[i] == null ? '—' : f(st.ratios[i])) : '')); }
      if (extra) rows.push(extra);
      const nC = rows[0].length, cw = new Array(nC).fill(0).map((_, j) => (j === 0 ? 54 : j >= nC - 2 ? 66 : Math.max(52, Math.min(78, 560 / nC))));
      const big = rows[1].some(v => String(v).includes('M')); if (big) cw.forEach((w, j) => { if (j && rows[1][j] && String(rows[1][j]).length > 6) cw[j] = 80; });
      const tot = cw.reduce((a, b) => a + b, 0); if (tot > 565) cw.forEach((w, j) => { cw[j] = w * 565 / tot; });
      const g = plot.table(ctx, 425, 30, rows, {
        colW: cw, rowH: 30, head: true, size: 12,
        fill: (i, j) => (i === lr && j === ec && ec > 0 ? VCS.rgba(PURPLE, 0.35) : i === lr ? VCS.rgba(RED, 0.12) : j === ec && ec > 0 && i > 0 && (!extra || i < rows.length - 1) ? VCS.rgba(AMBER, 0.16) : extra && i === rows.length - 1 ? VCS.rgba(AMBER, 0.08) : i === 1 ? VCS.rgba(BLUE, 0.07) : null),
        color: (i, j) => (i === 1 && j > 0 && j < idx.length + 1 && O.cmpP(st.r[idx[j - 1]], O.P(0, 0)) < -1e-9 ? RED : fr.ph === 'dual' && i > 1 && j === idx.length + 1 && st.rhs[i - 2] < -1e-9 ? RED : null),
        bold: (i, j) => i === lr && j === ec
      });
      if (ec > 0) plot.label(ctx, 'entering ↓', g.x(ec) + g.w(ec) / 2, 22, { size: 11, weight: 800, align: 'center', color: AMBER });
      if (lr > 0) plot.label(ctx, 'leaving ▶', 421, g.y(lr) + 19, { size: 11, weight: 800, align: 'right', color: RED });
      if (fr.phase !== undefined) plot.label(ctx, fr.phase ? 'Phase II (real objective)' : 'Phase I (objective: max −r)', 425, g.bottom + 22, { size: 12, weight: 800, color: PURPLE });
      else if (fr.run === 'bigM') plot.label(ctx, 'Objective row for max −z with −M per artificial', 425, g.bottom + 22, { size: 12, weight: 700, color: th.muted });
      calc.textContent = st.enter !== undefined && st.leave !== undefined
        ? (fr.ph === 'dual' ? `leaving ${res.cols[st.basis[st.leave]].name} (RHS ${f(st.rhs[st.leave])}); ratios |zⱼ − cⱼ| / |aᵣⱼ| → entering ${res.cols[st.enter].name}; pivot element ${f(st.T[st.leave][st.enter])}`
          : `entering ${res.cols[st.enter].name} (z-row ${O.fmtP(st.r[st.enter])}); ratios ${st.ratios.map(q => (q == null ? '—' : f(q))).join(', ')} → leaving ${res.cols[st.basis[st.leave]].name}; pivot element ${f(st.T[st.leave][st.enter])}`)
        : `basis {${st.basis.map(b => res.cols[b].name).join(', ')}} · x₁ = ${f(pointOf(res, st)[0])}, x₂ = ${f(pointOf(res, st)[1])} · z-row RHS ${O.fmtP(st.z)}`;
    }
    function draw(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      head.innerHTML = `<span class="ht-pill">paint optimum (${RUNS.paint.x.map(f).join(', ')}), z = ${f(RUNS.paint.Z)}</span><span class="ht-pill b">c₁ = ${c1}</span><span class="ht-pill g">Big-M = two-phase = (${RUNS.bigM.x.map(f).join(', ')})</span><span class="ht-pill">dual simplex z = ${f(RUNS.dual.Z)}</span>`;
      if (fr.ph === 'std') {
        panel(ctx, fr, VIEW.paint, RUNS.lp.paint);
        const L = [`max z = ${c1}x₁ + 4x₂`, '6x₁ + 4x₂ ≤ 24', 'x₁ + 2x₂ ≤ 6', '−x₁ + x₂ ≤ 1', 'x₂ ≤ 2', '', 'standard form:', `z − ${c1}x₁ − 4x₂ = 0`, '6x₁ + 4x₂ + s₁ = 24', 'x₁ + 2x₂ + s₂ = 6', '−x₁ + x₂ + s₃ = 1', 'x₂ + s₄ = 2', '', 'basis {s₁, s₂, s₃, s₄} = (24, 6, 1, 2), z = 0'];
        L.forEach((s, k) => plot.label(ctx, s, 440, 34 + k * 24, { size: 14, mono: true, weight: k === 6 || k === 13 ? 800 : 600, color: k === 13 ? GREEN : th.text }));
        calc.textContent = 'Slack sᵢ = unused amount of resource i. A ≥ row would get −eᵢ + Rᵢ and an = row +Rᵢ.';
        return;
      }
      if (fr.ph === 'special') {
        const S = X.SPECIAL, cases = [['Unbounded', O.simplex(S.unbounded, 'bigM')], ['Infeasible', O.simplex(S.infeasible, 'bigM')], ['Alternative optima', O.simplex(S.alternative, 'bigM')], ['Degenerate', O.simplex(S.degenerate, 'bigM')]];
        cases.forEach(([nm, r], k) => {
          const x = 30 + (k % 2) * 490, y = 20 + Math.floor(k / 2) * 190, last = r.phases[0].steps[r.phases[0].steps.length - 1];
          ctx.save(); ctx.strokeStyle = th.grid; ctx.strokeRect(x, y, 460, 170); ctx.restore();
          plot.label(ctx, nm, x + 12, y + 24, { size: 15, weight: 800, color: [RED, RED, BLUE, AMBER][k] });
          const lp = [S.unbounded, S.infeasible, S.alternative, S.degenerate][k];
          plot.label(ctx, `max ${lp.c[0]}x₁ + ${lp.c[1]}x₂; ${lp.A.map((a, q) => `${a[0]}x₁ ${a[1] < 0 ? '−' : '+'} ${Math.abs(a[1])}x₂ ${lp.ops[q] === '<=' ? '≤' : '≥'} ${lp.b[q]}`).join('; ')}`, x + 12, y + 50, { size: 11, mono: true });
          const why = k === 0 ? `entering ${r.cols[last.enter].name}: column (${last.T.map(row => f(row[last.enter])).join(', ')}) has no positive entry` : k === 1 ? `optimal tableau still has ${r.cols[last.basis.find(b => r.cols[b].kind === 'R')].name} = ${f(last.rhs[last.basis.findIndex(b => r.cols[b].kind === 'R')])} > 0` : k === 2 ? `z = ${f(r.Z)}; non-basic ${r.cols.filter((c, j) => !last.basis.includes(j) && Math.abs(last.r[j].c) < 1e-9 && !last.r[j].m).map(c => c.name).join(', ')} has reduced cost 0` : `ratio tie 8/4 = 4/2 → a basic variable equals 0: (${last.rhs.map(f).join(', ')})`;
          plot.label(ctx, why, x + 12, y + 80, { size: 12, weight: 700 });
          plot.label(ctx, `status: ${r.status}`, x + 12, y + 110, { size: 12, weight: 800, color: k < 2 ? RED : GREEN });
          plot.label(ctx, ['the objective can grow forever — a constraint is missing', 'the constraints contradict each other', 'objective parallel to a binding constraint: many optimal plans', 'a pivot may not change z (possible cycling)'][k], x + 12, y + 140, { size: 12, color: th.muted });
        });
        calc.textContent = 'These diagnoses come from the final tableau of each run.';
        return;
      }
      panel(ctx, fr, VIEW[fr.view], RUNS.lp[fr.lp]); tableau(ctx, fr);
    }
    function render(i, fr) { draw(i, fr); }
    kit.slider(ctrl, 'profit of exterior paint c₁', 1, 10, 1, c1, v => { c1 = v; kit.setFrames(build(), true); }, v => String(v));
    return { frames: build(), render };
  });
})();
