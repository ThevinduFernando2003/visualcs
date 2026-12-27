/* VisualCS simulation — ETL vs ELT and dbt: where the transform runs, the ref() DAG by level, a threaded build Gantt chart, data tests failing on raw rows and passing on staging, downstream selection, and full-refresh vs incremental rows per day (sliders: threads, lookback days), from VCS.lake */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('elt-dbt', function (kit) {
    const L = VCS.lake, plot = VCS.plot, M = L.MODELS, LV = L.levels(M);
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 440, 'ELT with dbt');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#64748b';
    const LC = [AMBER, BLUE, BLUE, PURPLE, GREEN];
    let threads = 4, look = 2;
    const pos = {}; [0, 1, 2, 3, 4].forEach(l => M.filter(m => LV[m.n] === l).forEach((m, j, arr) => { pos[m.n] = [40 + l * 192, 200 + (j - (arr.length - 1) / 2) * 110]; })); pos.int_order_payments[1] = 110; pos.fct_orders[1] = 200; pos.dim_customers[1] = 300;
    function build() {
      const f = [], s = L.schedule(M, threads), tr = L.tests(L.RAW), stg = L.staging(L.RAW), ts = L.tests(stg), inc = L.incremental(30, 1000, look), down = L.downstream(M, 'stg_customers');
      f.push({ s: 0, kind: 'etl', t: 'ETL transforms in a separate engine before loading; ELT loads raw tables first and runs SQL models inside the warehouse', x: 'Keeping raw data means a fixed bug is just a rebuild, not a re-extract.' });
      f.push({ s: 1, kind: 'dag', t: 'ref() calls → DAG levels: ' + L.topo(M).map(n => `${n} L${LV[n]}`).join(' · '), x: 'Level = 1 + the deepest dependency; models in one level can run together.' });
      f.push({ s: 2, kind: 'gantt', sc: s, t: `${threads} thread${threads > 1 ? 's' : ''}: build ${s.makespan} s (serial ${s.serial} s); critical path stg_orders → int_order_payments → fct_orders → dim_customers = 23 s`, x: 'Threads overlap independent models; nothing can beat the longest chain.' });
      f.push({ s: 3, kind: 'tests', rows: L.RAW, res: tr, title: 'raw.orders', t: 'tests on raw.orders: ' + tr.map(x => `${x.t} ${x.fail.length ? 'FAIL (' + x.fail.join(', ') + ')' : 'pass'}`).join(' · '), x: 'A test is a query returning violating rows; any row means failure.' });
      f.push({ s: 3, kind: 'tests', rows: stg, res: ts, title: 'stg_orders', t: `stg_orders: latest row per id, drop null customer, lower-case status → ${stg.length} rows; all ${ts.length} tests pass`, x: 'Fix raw problems once, in staging, so every downstream model inherits clean data.' });
      f.push({ s: 4, kind: 'dag', sel: ['stg_customers', ...down], t: `dbt build -s stg_customers+ → ${['stg_customers', ...down].join(', ')} (3 of 6 models)`, x: 'The + suffix selects everything downstream that would otherwise go stale.' });
      f.push({ s: 5, kind: 'inc', inc, t: `30 days × 1 000 new rows: full rebuild ${inc.full.toLocaleString('en')} rows · incremental (lookback ${look} d) ${inc.inc.toLocaleString('en')} rows → ${inc.ratio.toFixed(1)}× less`, x: 'The lookback reprocesses recent days to catch late-arriving rows.', end: true });
      return f;
    }
    function node(ctx, n, c, hl) { const [x, y] = pos[n]; ctx.fillStyle = VCS.rgba(c, hl ? 0.45 : 0.15); ctx.fillRect(x, y - 22, 165, 44); ctx.strokeStyle = c; ctx.lineWidth = hl ? 3 : 1.5; ctx.strokeRect(x, y - 22, 165, 44); plot.label(ctx, n, x + 82, y + 5, { size: 12, weight: 800, align: 'center', mono: true, color: c }); }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'etl') {
        const row = (y, title, steps, c) => { plot.label(ctx, title, 40, y - 30, { size: 16, weight: 800, color: c }); steps.forEach(([s, col], j) => { const x = 40 + j * 235; ctx.fillStyle = VCS.rgba(col, 0.2); ctx.fillRect(x, y, 190, 56); plot.label(ctx, s, x + 95, y + 33, { size: 13, weight: 800, align: 'center', color: col }); if (j) plot.arrow(ctx, x - 44, y + 28, x - 4, y + 28, th.muted, { w: 2 }); }); };
        row(90, 'ETL', [['Extract sources', SLATE], ['Transform (Spark / tool)', RED], ['Load clean tables', BLUE], ['BI', GREEN]], RED);
        row(270, 'ELT', [['Extract sources', SLATE], ['Load raw tables', AMBER], ['Transform: dbt SQL', BLUE], ['BI / ML', GREEN]], BLUE);
        plot.label(ctx, 'raw kept → rebuild any time', 510, 360, { size: 13, color: AMBER });
        head.innerHTML = '<span class="ht-pill">ETL vs ELT</span>';
      } else if (fr.kind === 'dag') {
        M.forEach(m => m.deps.forEach(d => { const [x1, y1] = pos[d], [x2, y2] = pos[m.n]; plot.arrow(ctx, x1 + 165, y1, x2, y2, fr.sel && fr.sel.includes(m.n) && fr.sel.includes(d) ? RED : th.muted, { w: 1.5 }); }));
        M.forEach(m => { const hl = fr.sel ? fr.sel.includes(m.n) : false; node(ctx, m.n, fr.sel && !hl ? SLATE : LC[LV[m.n]], hl); });
        ['sources', 'staging', 'intermediate', 'marts (fact)', 'marts (dim)'].forEach((s, l) => plot.label(ctx, `L${l} ${s}`, 40 + l * 192, 30, { size: 12, weight: 800, color: th.muted }));
        head.innerHTML = fr.sel ? '<span class="ht-pill">SELECT</span><span class="ht-pill r">stg_customers+</span>' : '<span class="ht-pill">DAG</span>';
      } else if (fr.kind === 'gantt') {
        const sc = fr.sc, X = t => 200 + t * 26;
        for (let t = 0; t <= 28; t += 4) { plot.line(ctx, [[X(t), 40], [X(t), 300]], th.grid, 1); plot.label(ctx, `${t}s`, X(t), 316, { size: 11, align: 'center', color: th.muted }); }
        for (let k = 0; k < threads; k++) plot.label(ctx, `thread ${k + 1}`, 30, 70 + k * 60, { size: 13, weight: 800, color: th.text });
        sc.run.forEach(r => { const c = LC[LV[r.n]]; ctx.fillStyle = VCS.rgba(c, 0.35); ctx.fillRect(X(r.st), 48 + r.th * 60, X(r.en) - X(r.st) - 2, 40); plot.label(ctx, r.n.replace('int_order_payments', 'int_order_pay'), X(r.st) + 4, 72 + r.th * 60, { size: 11, weight: 800, mono: true, color: c }); });
        plot.line(ctx, [[X(sc.makespan), 36], [X(sc.makespan), 300]], RED, 2, [5, 4]);
        [1, 2, 3, 4].forEach((t, j) => { const m = L.schedule(M, t).makespan; plot.label(ctx, `${t} thread${t > 1 ? 's' : ''}: ${m} s`, 200 + j * 170, 370, { size: 14, weight: 800, color: t === threads ? RED : th.muted }); });
        head.innerHTML = `<span class="ht-pill">BUILD</span><span class="ht-pill b">${threads} threads</span><span class="ht-pill r">${sc.makespan} s</span>`;
      } else if (fr.kind === 'tests') {
        const bad = new Set(fr.res.flatMap(x => x.fail)), rows = [['order_id', 'customer_id', 'status', 'version'], ...fr.rows.map(r => r.map(v => v == null ? 'NULL' : String(v)))];
        plot.label(ctx, fr.title, 30, 30, { size: 15, weight: 800, mono: true, color: th.text });
        plot.table(ctx, 30, 44, rows, { colW: [100, 120, 110, 80], rowH: 38, head: true, size: 13, fill: (r, c) => r && bad.has(fr.rows[r - 1][0]) ? VCS.rgba(RED, 0.2) : null });
        fr.res.forEach((x, j) => { const ok = !x.fail.length; plot.label(ctx, `${ok ? '✔' : '✕'} ${x.t}`, 520, 90 + j * 60, { size: 15, weight: 800, mono: true, color: ok ? GREEN : RED }); plot.label(ctx, ok ? '0 failing rows' : `failing: ${x.fail.join(', ')}`, 548, 114 + j * 60, { size: 12, color: th.text }); });
        head.innerHTML = `<span class="ht-pill">TESTS</span>` + (bad.size ? '<span class="ht-pill r">3 fail</span>' : '<span class="ht-pill g">all pass</span>');
      } else {
        const inc = fr.inc, bx = { x: 80, y: 40, w: 600, h: 320 }, X = d => bx.x + (d - 0.5) / 30 * bx.w, Y = v => bx.y + bx.h - v / 30000 * bx.h;
        for (let v = 0; v <= 30000; v += 10000) { plot.line(ctx, [[bx.x, Y(v)], [bx.x + bx.w, Y(v)]], th.grid, 1); plot.label(ctx, String(v), bx.x - 6, Y(v) + 4, { size: 11, align: 'right', color: th.muted }); }
        inc.series.forEach(p => { ctx.fillStyle = VCS.rgba(RED, 0.3); ctx.fillRect(X(p.d) - 8, Y(p.full), 8, Y(0) - Y(p.full)); ctx.fillStyle = VCS.rgba(GREEN, 0.7); ctx.fillRect(X(p.d), Y(p.inc), 8, Y(0) - Y(p.inc)); if (p.d % 5 === 0) plot.label(ctx, String(p.d), X(p.d), bx.y + bx.h + 16, { size: 11, align: 'center', color: th.muted }); });
        plot.label(ctx, 'day', bx.x + bx.w / 2, bx.y + bx.h + 34, { size: 12, align: 'center', color: th.muted });
        plot.label(ctx, `full rebuild: ${inc.full.toLocaleString('en')} rows`, 710, 100, { size: 14, weight: 800, color: RED });
        plot.label(ctx, `incremental: ${inc.inc.toLocaleString('en')} rows`, 710, 130, { size: 14, weight: 800, color: GREEN });
        plot.label(ctx, `${inc.ratio.toFixed(1)}× less work`, 710, 170, { size: 18, weight: 800, color: GREEN });
        head.innerHTML = `<span class="ht-pill">INCREMENTAL</span><span class="ht-pill b">lookback ${look} d</span>`;
      }
      calc.innerHTML = fr.t;
    }
    kit.slider(ctrl, 'threads', 1, 4, 1, threads, v => { threads = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    kit.slider(ctrl, 'lookback days', 0, 7, 1, look, v => { look = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
