/* VisualCS simulation — Query optimisation: intermediate sizes for the written join order, predicate pushdown, the dynamic-programming table over join subsets (slider: customer filter selectivity), join-algorithm I/O costs, the index-vs-scan crossover, and how a cardinality misestimate flips the join method, from VCS.db */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('query-optimisation', function (kit) {
    const B = VCS.db, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const cv = plot.canvas(kit.stage, 1000, 440, 'Join ordering, join algorithms and access paths');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', BLUE = '#2563eb', PURPLE = '#7c3aed';
    let CS = 0.02;
    const f = n => Math.round(n).toLocaleString('en-US');
    const lg = v => Math.log10(Math.max(1, v));
    function build() {
      const nNo = B.costOrder(B.NAIVE, false, CS), nYes = B.costOrder(B.NAIVE, true, CS), dp = B.dpLeftDeep(true, CS), jc = B.joinCosts(), iv = B.indexVsScan(), est = B.planChoice(200), act = B.planChoice(200000), fr = [];
      fr.push({ s: 0, kind: 'naive', a: nNo, t: `O, L, C, P without pushdown: ${nNo.steps.map(s => `${s[0]} ${f(s[1])}`).join(' + ')} = ${f(nNo.cost)}`, x: 'Joining the two biggest tables first is costly.' });
      fr.push({ s: 1, kind: 'push', a: nNo, b: nYes, t: `pushdown: customers 10 000 → ${f(10000 * CS)}, products 50 000 → 5 000 · same order now ${f(nYes.cost)}`, x: 'Filters before joins shrink every later step.' });
      fr.push({ s: 2, kind: 'dp', dp, t: `DP best: ${dp.order.join(' ⋈ ')} = ${f(dp.cost)} (${(nNo.cost / dp.cost).toFixed(1)}× cheaper than the written order without pushdown)`, x: 'Best plan per subset, extended one table at a time.' });
      fr.push({ s: 3, kind: 'algo', jc, t: `M 1000, N 500, B 102: NL ${f(jc.pnl)} · BNL ${f(jc.bnlRS)} / ${f(jc.bnlSR)} · hash ${f(jc.hash)} · sort-merge ${f(jc.smj)} I/Os`, x: 'Operators differ by orders of magnitude.' });
      fr.push({ s: 4, kind: 'index', iv, t: `full scan ${f(iv.pages)} pages; unclustered index ≈ 3 + matching rows → crossover ≈ ${(iv.crossover * 100).toFixed(2)}% of rows`, x: 'Indexes win only for small fractions.' });
      fr.push({ s: 5, kind: 'explain', est, act, t: `estimate 200 rows → ${est.pick} (${f(est.inl)} I/Os) · actual 200 000 → index NL ${f(act.inl)} vs hash ${f(act.hash)}`, x: 'A bad estimate picks the wrong operator.', end: true });
      return fr;
    }
    function bars(ctx, th, items, x0, y0, w, h, mx) {
      const bw = Math.min(150, (w - 20 * items.length) / items.length);
      items.forEach(([lab, v, c], k) => { const bh = lg(v) / lg(mx) * h, x = x0 + k * (bw + 30); ctx.fillStyle = c; ctx.fillRect(x, y0 + h - bh, bw, bh); plot.label(ctx, f(v), x + bw / 2, y0 + h - bh - 8, { size: 14, weight: 800, align: 'center', color: th.text }); plot.label(ctx, lab, x + bw / 2, y0 + h + 22, { size: 13, weight: 700, align: 'center', color: th.text }); });
      plot.label(ctx, 'log scale', x0, y0 - 14, { size: 12, color: th.muted });
    }
    function render(i, fr) {
      cv.clear(); const ctx = cv.ctx, th = plot.theme();
      if (fr.kind === 'naive') {
        bars(ctx, th, fr.a.steps.map(s => [s[0], s[1], RED]).concat([['total', fr.a.cost, AMBER]]), 120, 60, 760, 300, 2e7);
        head.innerHTML = '<span class="ht-pill">WRITTEN ORDER</span><span class="ht-pill r">no pushdown</span>';
      } else if (fr.kind === 'push') {
        const rows = [['customers', 10000, 10000 * CS], ['orders', 1e6, 1e6], ['line_items', 4e6, 4e6], ['products', 50000, 5000]];
        rows.forEach(([n, a, b], k) => { const y = 70 + k * 70, wa = lg(a) / 7 * 560, wb = lg(b) / 7 * 560; plot.label(ctx, n, 30, y + 20, { size: 15, weight: 700, color: th.text }); ctx.fillStyle = VCS.rgba(th.muted, 0.3); ctx.fillRect(170, y, wa, 18); ctx.fillStyle = b < a ? GREEN : BLUE; ctx.fillRect(170, y + 22, wb, 18); plot.label(ctx, `${f(a)} → ${f(b)}`, 180 + Math.max(wa, wb), y + 30, { size: 14, weight: 800, color: b < a ? GREEN : th.text }); });
        plot.label(ctx, `written order after pushdown: ${fr.b.steps.map(s => `${s[0]} ${f(s[1])}`).join(' + ')} = ${f(fr.b.cost)}`, 30, 370, { size: 14, weight: 800, color: th.text });
        plot.label(ctx, 'grey = before filter · coloured = after (log scale)', 30, 405, { size: 12, color: th.muted });
        head.innerHTML = `<span class="ht-pill">PUSHDOWN</span><span class="ht-pill g">customer filter ${(CS * 100).toFixed(0)}%</span>`;
      } else if (fr.kind === 'dp') {
        ['subset', 'best left-deep order', 'rows out', 'cumulative cost'].forEach((h, k) => plot.label(ctx, h, [40, 200, 520, 720][k], 40, { size: 13, weight: 800, color: th.muted }));
        fr.dp.table.forEach(([k, o, c, rows], j) => { const y = 80 + j * 48, best = k.length === 4; if (best) { ctx.fillStyle = VCS.rgba(GREEN, 0.16); ctx.fillRect(30, y - 26, 920, 38); } plot.label(ctx, `{${k.split('').join(',')}}`, 40, y, { size: 16, mono: true, weight: 700, color: th.text }); plot.label(ctx, o, 200, y, { size: 16, mono: true, weight: 700, color: best ? GREEN : th.text }); plot.label(ctx, f(rows), 520, y, { size: 16, mono: true, color: th.text }); plot.label(ctx, f(c), 720, y, { size: 16, mono: true, weight: 800, color: best ? GREEN : th.text }); });
        plot.label(ctx, 'subsets without a join predicate (cross products) are never built', 40, 400, { size: 13, color: th.muted });
        head.innerHTML = `<span class="ht-pill">DP TABLE</span><span class="ht-pill g">${fr.dp.order.join('⋈')}</span>`;
      } else if (fr.kind === 'algo') {
        const j = fr.jc; bars(ctx, th, [['page NL', j.pnl, RED], ['BNL R outer', j.bnlRS, AMBER], ['BNL S outer', j.bnlSR, AMBER], ['Grace hash', j.hash, GREEN], ['sort-merge', j.smj, BLUE]], 70, 60, 860, 300, 1e6);
        head.innerHTML = '<span class="ht-pill">JOIN ALGORITHMS</span><span class="ht-pill b">page I/Os</span>';
      } else if (fr.kind === 'index') {
        const iv = fr.iv, x0 = 90, y0 = 380, W = 840, H = 300, mx = 0.03, my = 30000, X = s => x0 + s / mx * W, Y = v => y0 - v / my * H;
        plot.line(ctx, [[x0, y0], [x0 + W, y0]], th.muted, 1); plot.line(ctx, [[x0, y0], [x0, y0 - H]], th.muted, 1);
        plot.line(ctx, [[X(0), Y(iv.pages)], [X(mx), Y(iv.pages)]], BLUE, 3); plot.label(ctx, `full scan ${f(iv.pages)} pages`, X(mx) - 4, Y(iv.pages) - 10, { size: 13, weight: 800, align: 'right', color: BLUE });
        plot.line(ctx, [[X(0), Y(3)], [X(mx), Y(3 + mx * 1e6)]], PURPLE, 3); plot.label(ctx, 'index: 3 + one page per row', X(0.024), Y(3 + 0.024e6) - 12, { size: 13, weight: 800, align: 'right', color: PURPLE });
        plot.line(ctx, [[X(iv.crossover), y0], [X(iv.crossover), Y(iv.pages)]], RED, 2, [5, 4]); plot.label(ctx, `≈ ${(iv.crossover * 100).toFixed(2)}%`, X(iv.crossover) + 6, y0 - 12, { size: 13, weight: 800, color: RED });
        [0, 0.01, 0.02, 0.03].forEach(s => plot.label(ctx, `${s * 100}%`, X(s), y0 + 22, { size: 12, align: 'center', color: th.muted }));
        plot.label(ctx, 'selectivity (fraction of 1 000 000 rows)', x0 + W / 2, y0 + 48, { size: 12, align: 'center', color: th.muted });
        head.innerHTML = '<span class="ht-pill">ACCESS PATH</span><span class="ht-pill r">crossover</span>';
      } else {
        [['estimated: 200 outer rows', fr.est, 40], ['actual: 200 000 outer rows', fr.act, 520]].forEach(([title, p, x]) => {
          plot.label(ctx, title, x, 50, { size: 15, weight: 800, color: th.text }); const mx = Math.max(p.inl, p.hash) * 1.1;
          [['index NL', p.inl], ['hash join', p.hash]].forEach(([n, v], k) => { const w = v / mx * 380, y = 90 + k * 80, chosen = n === 'index NL', best = (n === 'index NL') === (p.inl <= p.hash), c = chosen ? (best ? GREEN : RED) : (best ? GREEN : VCS.rgba(th.muted, 0.4)); ctx.fillStyle = c; ctx.fillRect(x, y, Math.max(3, w), 44); plot.label(ctx, `${n}: ${f(v)}${chosen ? ' (chosen from the estimate)' : best ? ' (should have been chosen)' : ''}`, x, y + 66, { size: 14, weight: 700, color: th.text }); });
        });
        plot.label(ctx, 'the planner trusts the estimate and picks index NL → the real run costs 800 100 I/Os instead of 30 300', 500, 330, { size: 14, weight: 800, align: 'center', color: RED });
        plot.label(ctx, 'EXPLAIN ANALYZE shows rows=200 (estimated) vs rows=200000 (actual) → refresh statistics', 500, 370, { size: 13, mono: true, align: 'center', color: th.muted });
        head.innerHTML = '<span class="ht-pill">MISESTIMATE</span><span class="ht-pill r">wrong operator</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'customer filter selectivity', 0.01, 1, 0.01, CS, v => { CS = Math.round(v * 100) / 100; kit.setFrames(build(), true); }, v => `${Math.round(v * 100)}%`);
    return { frames: build(), render };
  });
})();
