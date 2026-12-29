/* VisualCS simulation — SQL fundamentals and window functions: the logical clause pipeline, GROUP BY totals against a HAVING threshold (slider), ROW_NUMBER / RANK / DENSE_RANK with a tie, RANGE vs ROWS running totals, LAG and a 3-row moving average, and NULL three-valued logic, from VCS.db (values match SQLite) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('sql-window-functions', function (kit) {
    const B = VCS.db, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const cv = plot.canvas(kit.stage, 1000, 440, 'SQL evaluation order and window functions');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', BLUE = '#2563eb', PURPLE = '#7c3aed';
    let TH = 300;
    const W = B.windows(), north = W.filter(r => r.region === 'North'), south = W.filter(r => r.region === 'South');
    const nv = v => v === null ? 'NULL' : String(v);
    function build() {
      const g = B.groupBy(B.SALES, TH), f = [];
      f.push({ s: 0, kind: 'order', t: B.ORDER.join(' → '), x: 'Logical order, not the order you type.' });
      f.push({ s: 1, kind: 'group', g, t: `totals: ${g.all.map(x => `${x.rep} ${x.total}`).join(', ')} → HAVING SUM(amount) >= ${TH} keeps ${g.kept.length ? g.kept.map(x => x.rep).join(', ') : 'no reps'}`, x: 'HAVING filters groups after aggregation.' });
      f.push({ s: 2, kind: 'rank', t: 'North by amount DESC: ROW_NUMBER 1–5 · RANK 1, 1, 3, 4, 5 · DENSE_RANK 1, 1, 2, 3, 4', x: 'Ties share a rank; RANK leaves a gap.' });
      f.push({ s: 3, kind: 'run', t: `North by month: RANGE ${north.map(r => r.running).join(', ')} · ROWS ${north.map(r => r.running_rows).join(', ')}`, x: 'The default RANGE frame includes same-month peers.' });
      f.push({ s: 4, kind: 'lag', t: `South LAG ${south.map(r => nv(r.lag)).join(', ')} · moving avg ${south.map(r => r.moving).join(', ')}`, x: 'Offsets and sliding frames.' });
      f.push({ s: 5, kind: 'null', t: 'v in (10, NULL, 30): COUNT(*) 3 · COUNT(v) 2 · SUM 40 · AVG 20 · v <> 10 → 1 row · 5 NOT IN (…) → 0 rows', x: 'UNKNOWN is not TRUE.', end: true });
      return f;
    }
    function table(ctx, th, cols, xs, rows, y0, hl) {
      cols.forEach((c, k) => plot.label(ctx, c, xs[k], y0, { size: 13, weight: 800, color: th.muted }));
      rows.forEach((r, j) => { const y = y0 + 38 + j * 38, h = hl ? hl(j) : null; if (h) { ctx.fillStyle = VCS.rgba(h, 0.14); ctx.fillRect(xs[0] - 10, y - 25, xs[xs.length - 1] + 90 - xs[0], 34); } r.forEach((v, k) => plot.label(ctx, String(v), xs[k], y, { size: 16, weight: k >= cols.length - 3 ? 800 : 600, mono: true, color: th.text })); });
    }
    function render(i, fr) {
      cv.clear(); const ctx = cv.ctx, th = plot.theme();
      if (fr.kind === 'order') {
        const lab = ['FROM', 'WHERE', 'GROUP BY', 'HAVING', 'SELECT + OVER', 'DISTINCT', 'ORDER BY', 'LIMIT'], col = [BLUE, BLUE, PURPLE, PURPLE, GREEN, AMBER, AMBER, AMBER];
        lab.forEach((l, k) => { const x = 20 + k * 122, y = 160; ctx.fillStyle = VCS.rgba(col[k], 0.18); ctx.fillRect(x, y, 108, 70); ctx.strokeStyle = col[k]; ctx.lineWidth = 2; ctx.strokeRect(x, y, 108, 70); plot.label(ctx, String(k + 1), x + 54, y + 28, { size: 14, weight: 800, align: 'center', color: col[k] }); plot.label(ctx, l, x + 54, y + 52, { size: 13, weight: 800, align: 'center', color: th.text }); if (k < 7) plot.arrow(ctx, x + 108, y + 35, x + 122, y + 35, th.muted, { w: 1.5 }); });
        plot.label(ctx, 'rows', 140, 130, { size: 13, color: th.muted, align: 'center' }); plot.label(ctx, 'groups', 384, 130, { size: 13, color: th.muted, align: 'center' }); plot.label(ctx, 'window functions run here', 568, 130, { size: 13, weight: 700, color: GREEN, align: 'center' });
        plot.label(ctx, 'WHERE cannot use aggregates or window functions; filter those in HAVING or an outer query.', 500, 300, { size: 15, weight: 700, align: 'center', color: th.text });
        head.innerHTML = '<span class="ht-pill">LOGICAL ORDER</span>';
      } else if (fr.kind === 'group') {
        const g = fr.g, mx = 340, x0 = 80, bw = 120;
        g.all.forEach((r, k) => { const h = r.total / mx * 300, x = x0 + k * 145, keep = r.total >= TH; ctx.fillStyle = keep ? GREEN : VCS.rgba(th.muted, 0.35); ctx.fillRect(x, 380 - h, bw, h); plot.label(ctx, String(r.total), x + bw / 2, 370 - h, { size: 15, weight: 800, align: 'center', color: th.text }); plot.label(ctx, `${r.rep} (${r.n} rows)`, x + bw / 2, 405, { size: 14, weight: 700, align: 'center', color: th.text }); });
        const ty = 380 - TH / mx * 300; plot.line(ctx, [[60, ty], [960, ty]], RED, 2, [6, 4]); plot.label(ctx, `HAVING SUM(amount) >= ${TH}`, 960, ty - 8, { size: 13, weight: 800, align: 'right', color: RED });
        head.innerHTML = `<span class="ht-pill">GROUP BY rep</span><span class="ht-pill g">kept ${g.kept.length} of ${g.all.length}</span>`;
      } else if (fr.kind === 'rank') {
        const rows = north.slice().sort((a, b) => a.row_number - b.row_number).map(r => [r.id, r.rep, r.amount, r.row_number, r.rank, r.dense_rank]);
        table(ctx, th, ['id', 'rep', 'amount', 'ROW_NUMBER', 'RANK', 'DENSE_RANK'], [60, 160, 270, 420, 600, 760], rows, 50, j => j < 2 ? AMBER : null);
        plot.label(ctx, 'tie at 150 → same RANK and DENSE_RANK; RANK then skips to 3, DENSE_RANK continues at 2', 500, 300, { size: 14, weight: 700, align: 'center', color: AMBER });
        plot.label(ctx, 'OVER (PARTITION BY region ORDER BY amount DESC)  ·  ROW_NUMBER tie broken by id', 500, 340, { size: 13, mono: true, align: 'center', color: th.muted });
        head.innerHTML = '<span class="ht-pill">RANKING</span><span class="ht-pill b">North</span>';
      } else if (fr.kind === 'run') {
        const rows = north.map(r => [r.id, r.month, r.amount, r.running, r.running_rows]);
        table(ctx, th, ['id', 'month', 'amount', 'RANGE (default)', 'ROWS'], [60, 170, 290, 450, 680], rows, 50, j => north[j].running !== north[j].running_rows || (j > 0 && north[j].month === north[j - 1].month) ? PURPLE : null);
        plot.label(ctx, 'RANGE adds every peer with the same month; ROWS adds one row at a time', 500, 300, { size: 14, weight: 700, align: 'center', color: PURPLE });
        plot.label(ctx, 'SUM(amount) OVER (PARTITION BY region ORDER BY month [, id ROWS UNBOUNDED PRECEDING])', 500, 340, { size: 13, mono: true, align: 'center', color: th.muted });
        head.innerHTML = '<span class="ht-pill">FRAMES</span><span class="ht-pill r">RANGE vs ROWS</span>';
      } else if (fr.kind === 'lag') {
        const rows = south.map(r => [r.id, r.month, r.amount, nv(r.lag), r.lag === null ? '—' : (r.amount - r.lag > 0 ? '+' : '') + (r.amount - r.lag), r.moving]);
        table(ctx, th, ['id', 'month', 'amount', 'LAG', 'change', 'avg last 3'], [60, 160, 270, 400, 540, 700], rows, 50);
        plot.label(ctx, 'LAG(amount) = previous row · AVG over ROWS BETWEEN 2 PRECEDING AND CURRENT ROW', 500, 300, { size: 14, weight: 700, align: 'center', color: BLUE });
        plot.label(ctx, 'first rows average fewer values: 200, then (200 + 80) / 2 = 140', 500, 340, { size: 13, align: 'center', color: th.muted });
        head.innerHTML = '<span class="ht-pill">LAG + MOVING AVG</span><span class="ht-pill b">South</span>';
      } else {
        const n = B.nullLogic(), rows = [['COUNT(*)', n.countStar, 'counts rows'], ['COUNT(v)', n.count, 'skips NULL'], ['SUM(v)', n.sum, 'skips NULL'], ['AVG(v)', n.avg, '40 / 2, not 40 / 3'], ['WHERE v <> 10', `${n.neq10.length} row`, 'NULL <> 10 is UNKNOWN'], ['5 NOT IN (10, NULL, 30)', '0 rows', 'UNKNOWN, never TRUE']];
        table(ctx, th, ['expression', 'result', 'why'], [60, 420, 560], rows, 50, j => j >= 4 ? RED : null);
        head.innerHTML = '<span class="ht-pill">NULL LOGIC</span><span class="ht-pill r">three-valued</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'HAVING threshold', 100, 320, 10, TH, v => { TH = Math.round(v); kit.setFrames(build(), true); }, v => `SUM ≥ ${Math.round(v)}`);
    return { frames: build(), render };
  });
})();
