/* VisualCS simulation — the Hungarian method: the cost matrix, row and column reductions, minimum line covers drawn from a maximum matching of zeros, adjustment by the smallest uncovered value, the final assignment, a maximisation regret matrix and an unbalanced problem with a dummy (all computed by VCS.or) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('assignment-problem', function (kit) {
    const O = VCS.or, X = VCS.assignEx, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Hungarian method: reduced cost matrices, covering lines and the assignment');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed';
    let c21 = 16, COST, H, MX, UB;
    const CW = 72, CH = 56;
    function matrix(ctx, x0, y0, M, o = {}) {
      const th = plot.theme(), n = M.length, rows = o.rows || X.ROWS, cols = o.cols || X.COLS, cx = j => x0 + 70 + j * CW + CW / 2, cy = i => y0 + 30 + i * CH + CH / 2;
      cols.forEach((c, j) => plot.label(ctx, c, cx(j), y0 + 20, { size: 13, weight: 800, align: 'center' }));
      rows.forEach((r, i) => plot.label(ctx, r, x0 + 35, cy(i) + 5, { size: 13, weight: 800, align: 'center' }));
      M.forEach((r, i) => r.forEach((v, j) => {
        const x = x0 + 70 + j * CW, y = y0 + 30 + i * CH, asg = o.match && o.match[i] === j;
        ctx.save(); ctx.fillStyle = asg ? VCS.rgba(GREEN, 0.3) : o.hlRow === i || o.hlCol === j ? VCS.rgba(AMBER, 0.12) : v === 0 && o.zeros ? VCS.rgba(BLUE, 0.1) : 'transparent'; ctx.fillRect(x, y, CW, CH); ctx.strokeStyle = th.grid; ctx.strokeRect(x + 0.5, y + 0.5, CW, CH); ctx.restore();
        plot.label(ctx, String(v), x + CW / 2, y + CH / 2 + 6, { size: 17, weight: v === 0 && o.zeros ? 800 : 600, align: 'center', mono: true, color: asg ? GREEN : v === 0 && o.zeros ? BLUE : o.minCell && o.minCell(i, j) ? RED : th.text });
        if (o.orig) plot.label(ctx, String(o.orig[i][j]), x + CW - 6, y + 13, { size: 10, align: 'right', mono: true, color: th.muted });
      }));
      if (o.sub) { if (o.sub.rows) o.sub.rows.forEach((s, i) => plot.label(ctx, `−${s}`, x0 + 70 + n * CW + 22, cy(i) + 5, { size: 13, weight: 800, align: 'center', color: AMBER })); if (o.sub.cols) o.sub.cols.forEach((s, j) => plot.label(ctx, `−${s}`, cx(j), y0 + 30 + n * CH + 22, { size: 13, weight: 800, align: 'center', color: AMBER })); }
      if (o.cover) {
        ctx.save(); ctx.strokeStyle = VCS.rgba(RED, 0.3); ctx.lineWidth = 12; ctx.lineCap = 'round';
        o.cover.rows.forEach((c, i) => { if (c) { ctx.beginPath(); ctx.moveTo(x0 + 62, cy(i)); ctx.lineTo(x0 + 78 + n * CW, cy(i)); ctx.stroke(); } });
        o.cover.cols.forEach((c, j) => { if (c) { ctx.beginPath(); ctx.moveTo(cx(j), y0 + 22); ctx.lineTo(cx(j), y0 + 38 + n * CH); ctx.stroke(); } });
        ctx.restore();
      }
      return { cx, cy, right: x0 + 70 + n * CW };
    }
    function build() {
      COST = X.COST.map((r, i) => r.map((v, j) => (i === 2 && j === 1 ? c21 : v))); H = O.hungarian(COST); MX = O.hungarian(X.PROFIT, true); UB = O.hungarian(X.UNBAL.concat([[0, 0, 0, 0]]));
      const fr = [];
      H.steps.forEach((s, k) => {
        const T = { start: ['Cost matrix', 0, 'Rows are operators, columns machines, entries set-up minutes. Each operator gets exactly one machine.'], rows: ['Row reduction', 1, 'Subtract each row’s minimum (amber). Every assignment uses one cell per row, so all totals drop equally — the best assignment does not change, but every row now has a zero.'], cols: ['Column reduction', 2, 'Subtract each column’s minimum. Now every row and every column has a zero.'], cover: [`Cover zeros: ${s.lines} line${s.lines === 1 ? '' : 's'}`, 3, s.lines < COST.length ? `Only ${s.lines} lines are needed, so at most ${s.lines} operators can be matched at zero cost. Not yet optimal: adjust.` : `${s.lines} lines are needed, so ${s.lines} independent zeros exist — an optimal assignment is among them.`], adjust: [`Adjust by k = ${s.min}`, 4, `k = ${s.min} is the smallest uncovered value. Subtract it from every uncovered cell and add it where two lines cross; singly covered cells stay the same. A new zero appears.`], assign: [`Assign: total ${s.cost}`, 5, 'Pick one zero in each row and column. Read the costs from the original matrix.'] }[s.k];
        fr.push({ s: T[1], ph: 'step', st: s, prev: H.steps[k - 1], t: T[0], x: T[2] });
      });
      fr.push({ s: 0, ph: 'max', t: `Maximisation: regret matrix → total sales ${MX.cost}`, x: 'To maximise, subtract every sales figure from the largest (111): the result is the sales lost against the best cell. Minimising total regret maximises total sales.' });
      fr.push({ s: 0, ph: 'unbal', t: `Unbalanced: 3 workers, 4 jobs → dummy worker, cost ${UB.cost}`, x: 'A dummy row of zeros squares the matrix. The job assigned to the dummy is the one left undone.', end: true });
      return fr;
    }
    function draw(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      head.innerHTML = `<span class="ht-pill g">optimal ${H.cost} min</span><span class="ht-pill b">${H.steps.filter(s => s.k === 'adjust').length} adjustment(s)</span><span class="ht-pill">brute force ${X.brute(COST)}</span><span class="ht-pill">Cho on M2 = ${c21}</span>`;
      const side = (lines, col) => lines.forEach((s, k) => plot.label(ctx, s, 520, 50 + k * 26, { size: 13, weight: k ? 600 : 800, color: k ? th.text : col || th.text, mono: k > 0 }));
      if (fr.ph === 'step') {
        const s = fr.st, p = fr.prev;
        if (s.k === 'start') { matrix(ctx, 20, 10, s.M); side(['Cost matrix', 'n = 4 → 4! = 24 possible', 'assignments', '', 'row minima:', ...s.M.map((r, k) => `${X.ROWS[k]}: ${Math.min(...r)}`)], BLUE); calc.textContent = 'Goal: one machine per operator, one operator per machine, minimum total time.'; return; }
        if (s.k === 'rows' || s.k === 'cols') { matrix(ctx, 20, 10, s.M, { zeros: true, orig: COST, sub: s.k === 'rows' ? { rows: s.sub } : { cols: s.sub } }); side([s.k === 'rows' ? 'Row reduction' : 'Column reduction', `subtracted (${s.sub.join(', ')})`, `sum ${s.sub.reduce((a, b) => a + b)} = lower bound part`, '', 'small grey numbers:', 'original costs'], AMBER); calc.textContent = `${s.k === 'rows' ? 'row' : 'column'} minima ${s.sub.join(', ')} subtracted · zeros: ${s.M.flat().filter(v => v === 0).length}`; return; }
        if (s.k === 'cover') { matrix(ctx, 20, 10, s.M, { zeros: true, cover: s }); side(['Minimum line cover', `lines = ${s.lines}, n = ${COST.length}`, `rows: ${s.rows.map((v, k) => (v ? X.ROWS[k] : null)).filter(Boolean).join(', ') || '—'}`, `cols: ${s.cols.map((v, k) => (v ? X.COLS[k] : null)).filter(Boolean).join(', ') || '—'}`, '', s.lines < COST.length ? '→ adjust' : '→ assign'], RED); calc.textContent = `maximum matching of zeros: ${s.match.map((j, r) => (j >= 0 ? `${X.ROWS[r]}–${X.COLS[j]}` : null)).filter(Boolean).join(', ')} (${s.match.filter(j => j >= 0).length} independent zeros = ${s.lines} lines)`; return; }
        if (s.k === 'adjust') {
          const unc = (a, b) => !s.rows[a] && !s.cols[b];
          matrix(ctx, 20, 10, s.M, { zeros: true, cover: { rows: s.rows, cols: s.cols }, minCell: (a, b) => unc(a, b) && p.M[a][b] === s.min });
          side(['Adjustment', `k = ${s.min} (smallest uncovered)`, 'uncovered: − k', 'at crossings: + k', 'covered once: unchanged', '', `before → after:`, ...p.M.map((r, a) => r.map((v, b) => (v !== s.M[a][b] ? `${X.ROWS[a]}·${X.COLS[b]} ${v}→${s.M[a][b]}` : null)).filter(Boolean).slice(0, 2).join('  ')).filter(Boolean).slice(0, 4)], RED);
          const gap = COST.length - s.rows.filter(Boolean).length - s.cols.filter(Boolean).length; calc.textContent = `lower bound rises by k × (n − lines) = ${s.min} × ${gap} = ${s.min * gap}`;
          return;
        }
        matrix(ctx, 20, 10, s.M, { zeros: true, match: s.match });
        side(['Optimal assignment', ...s.match.map((j, r) => `${X.ROWS[r]} → ${X.COLS[j]}: ${COST[r][j]} min`), `total ${s.cost}`, `checked: all 24 → min ${X.brute(COST)}`], GREEN);
        calc.textContent = s.match.map((j, r) => `${X.ROWS[r]}→${X.COLS[j]} (${COST[r][j]})`).join(' + ') + ` = ${s.cost}`;
        return;
      }
      if (fr.ph === 'max') {
        const big = Math.max(...X.PROFIT.flat()), R = X.PROFIT.map(r => r.map(v => big - v)), rows = ['R1', 'R2', 'R3', 'R4'], cols = ['T1', 'T2', 'T3', 'T4'];
        matrix(ctx, 20, 10, R, { rows, cols, orig: X.PROFIT, match: MX.match });
        side(['Regret = 111 − sales', '(grey: original sales)', '', 'optimal:', ...MX.match.map((j, r) => `${rows[r]} → ${cols[j]}: ${X.PROFIT[r][j]}`), `total sales ${MX.cost}`], PURPLE);
        calc.textContent = `brute force maximum ${X.brute(X.PROFIT, true)} = Hungarian on regrets ${MX.cost}`;
        return;
      }
      const sq = X.UNBAL.concat([[0, 0, 0, 0]]), rows = ['W1', 'W2', 'W3', 'dummy'], cols = ['J1', 'J2', 'J3', 'J4'];
      matrix(ctx, 20, 10, sq, { rows, cols, match: UB.match });
      side(['Unbalanced → dummy row', ...UB.match.map((j, r) => (r < 3 ? `${rows[r]} → ${cols[j]}: ${sq[r][j]}` : `${cols[j]} not done (dummy)`)), `total ${UB.cost}`], AMBER);
      calc.textContent = 'dummy costs are 0, so the dummy simply absorbs the job whose omission costs least overall';
    }
    function render(i, fr) { draw(i, fr); }
    kit.slider(ctrl, 'Cho’s time on M2', 5, 30, 1, c21, v => { c21 = v; kit.setFrames(build(), true); }, v => String(v));
    return { frames: build(), render };
  });
})();
