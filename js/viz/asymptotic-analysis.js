/* VisualCS simulation — asymptotic analysis: eight growth curves on a log scale with the largest n per second, Big-O witnesses c and n₀ for 3n² + 10n + 5, six real loops counted at doubling sizes with their ratios, and the recursion tree of T(n) = aT(n/2) + n^d level by level with the master-theorem verdict (sliders: a, d), from VCS.asy */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('asymptotic-analysis', function (kit) {
    const Y = VCS.asy, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 440, 'Asymptotic analysis');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#64748b';
    const GC = [SLATE, '#0891b2', BLUE, GREEN, AMBER, '#ea580c', RED, PURPLE];
    const F = n => 3 * n * n + 10 * n + 5, G = n => n * n, NS = [64, 128, 256, 512];
    let a = 2, d = 1;
    function build() {
      const f = [], mx = Y.GROWTH.map(([s, fn]) => [s, Y.maxN(fn, 1e9)]);
      f.push({ s: 0, kind: 'growth', mx, t: 'largest n in one second at 10⁹ steps/s: ' + mx.map(([s, n]) => `${s} ${isFinite(n) ? n.toLocaleString('en') : 'any'}`).join(' · '), x: 'On a log scale polynomials become straight-ish lines; exponentials and factorials shoot off the chart.' });
      [4, 5, 18].forEach(c => f.push({ s: 1, kind: 'witness', c, n0: Y.witness(F, G, c), t: `3n² + 10n + 5 ≤ ${c}·n² for every n ≥ n₀ = ${Y.witness(F, G, c)} → witnesses (c = ${c}, n₀ = ${Y.witness(F, G, c)}) prove O(n²)`, x: c === 4 ? 'Any c above 3 works eventually; a smaller c just needs a larger n₀. With c = 3 no n₀ exists.' : 'A bigger c moves the crossing left; both pairs are valid proofs.' }));
      const rows = Y.LOOPS.map(l => ({ l, d: Y.doubling(l, NS) }));
      f.push({ s: 2, kind: 'loops', rows, t: 'operations counted by running each loop at n = 64, 128, 256, 512: ' + rows.map(r => `${r.l.big} ${r.d[3].c.toLocaleString('en')}`).join(' · '), x: 'Nested loops multiply; a loop that halves or doubles its variable contributes log n.' });
      f.push({ s: 3, kind: 'ratios', rows, t: 'T(512)/T(256): ' + rows.map(r => `${r.l.big} ×${r.d[3].r.toFixed(2)}`).join(' · ') + ' → log₂(ratio) ≈ exponent', x: 'Ratio 2 → linear, 4 → quadratic, 8 → cubic; just above 2 → n log n; +1 → log n.' });
      const lv = Y.levels(a, 2, d, 16), m = Y.master(a, 2, d);
      lv.forEach((_, j) => f.push({ s: 4, kind: 'tree', lv, upto: j, m, t: `T(n) = ${a}T(n/2) + ${Y.pw(d)}, n = 16 · level ${j}: ${lv[j].nodes} subproblem${lv[j].nodes > 1 ? 's' : ''} of size ${lv[j].size} → cost ${lv[j].cost}`, x: 'Each level multiplies the number of subproblems by a and halves their size.' }));
      const r = Y.ratio(a, 2, d, 1024);
      f.push({ s: 5, kind: 'master', lv, m, r, t: `log₂ ${a} = ${m.crit.toFixed(3)} vs d = ${d} → case ${m.kase} (${m.why}) → Θ(${m.big}); check: T(1024)/T(512) = ${r.toFixed(3)}`, x: 'Compare the work at the root (n^d) with the number of leaves (n^{log_b a}).', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'growth') {
        const bx = { x: 70, y: 30, w: 560, h: 350 }, X = n => bx.x + (n - 1) / 39 * bx.w, Y2 = v => bx.y + bx.h - Math.min(12, Math.log10(Math.max(1, v))) / 12 * bx.h;
        for (let e = 0; e <= 12; e += 3) { plot.line(ctx, [[bx.x, Y2(10 ** e)], [bx.x + bx.w, Y2(10 ** e)]], th.grid, 1); plot.label(ctx, `10^${e}`, bx.x - 6, Y2(10 ** e) + 4, { size: 11, align: 'right', color: th.muted }); }
        [1, 10, 20, 30, 40].forEach(n => plot.label(ctx, String(n), X(n), bx.y + bx.h + 16, { size: 11, align: 'center', color: th.muted }));
        plot.label(ctx, 'n', bx.x + bx.w / 2, bx.y + bx.h + 34, { size: 12, align: 'center', color: th.muted });
        Y.GROWTH.forEach(([s, fn], j) => { const pts = []; for (let n = 1; n <= 40; n++) { const v = fn(n); pts.push([X(n), Y2(v)]); if (Math.log10(Math.max(1, v)) > 12) break; } plot.line(ctx, pts, GC[j], 2.5); });
        plot.label(ctx, 'largest n in 1 s (10⁹ steps)', 670, 40, { size: 13, weight: 800, color: th.text });
        fr.mx.forEach(([s, n], j) => { plot.label(ctx, s, 680, 76 + j * 40, { size: 14, weight: 800, color: GC[j] }); plot.label(ctx, isFinite(n) ? n.toLocaleString('en') : 'any', 790, 76 + j * 40, { size: 14, mono: true, color: th.text }); });
        head.innerHTML = '<span class="ht-pill">GROWTH</span><span class="ht-pill b">log scale</span>';
      } else if (fr.kind === 'witness') {
        const bx = { x: 80, y: 30, w: 620, h: 340 }, X = n => bx.x + n / 20 * bx.w, ymax = 2000, Y2 = v => bx.y + bx.h - Math.min(ymax, v) / ymax * bx.h;
        [0, 500, 1000, 1500, 2000].forEach(v => { plot.line(ctx, [[bx.x, Y2(v)], [bx.x + bx.w, Y2(v)]], th.grid, 1); plot.label(ctx, String(v), bx.x - 6, Y2(v) + 4, { size: 11, align: 'right', color: th.muted }); });
        [0, 5, 10, 15, 20].forEach(n => plot.label(ctx, String(n), X(n), bx.y + bx.h + 16, { size: 11, align: 'center', color: th.muted }));
        const curve = fn => { const p = []; for (let n = 0; n <= 20; n += 0.25) p.push([X(n), Y2(fn(n))]); return p; };
        ctx.fillStyle = VCS.rgba(GREEN, 0.08); ctx.fillRect(X(fr.n0), bx.y, bx.x + bx.w - X(fr.n0), bx.h);
        plot.line(ctx, curve(F), RED, 3); plot.line(ctx, curve(n => fr.c * G(n)), BLUE, 3); plot.line(ctx, curve(G), SLATE, 1.5, [5, 4]);
        plot.line(ctx, [[X(fr.n0), bx.y], [X(fr.n0), bx.y + bx.h]], GREEN, 2, [5, 4]); plot.label(ctx, `n₀ = ${fr.n0}`, X(fr.n0) + 6, bx.y + 16, { size: 13, weight: 800, color: GREEN });
        plot.label(ctx, 'f(n) = 3n² + 10n + 5', 730, 80, { size: 14, weight: 800, color: RED }); plot.label(ctx, `c·g(n) = ${fr.c}n²`, 730, 110, { size: 14, weight: 800, color: BLUE }); plot.label(ctx, 'g(n) = n²', 730, 140, { size: 13, color: SLATE });
        plot.label(ctx, `f(${fr.n0}) = ${F(fr.n0)} ≤ ${fr.c * G(fr.n0)}`, 730, 190, { size: 13, mono: true, color: th.text }); if (fr.n0 > 1) plot.label(ctx, `f(${fr.n0 - 1}) = ${F(fr.n0 - 1)} > ${fr.c * G(fr.n0 - 1)}`, 730, 214, { size: 13, mono: true, color: th.text });
        head.innerHTML = `<span class="ht-pill">BIG-O PROOF</span><span class="ht-pill g">c = ${fr.c}, n₀ = ${fr.n0}</span>`;
      } else if (fr.kind === 'loops') {
        const rows = [['loop', 'Θ', ...NS.map(n => 'n = ' + n)], ...fr.rows.map(r => [r.l.code, r.l.big, ...r.d.map(x => x.c.toLocaleString('en'))])];
        plot.table(ctx, 20, 40, rows, { colW: [380, 80, 125, 125, 125, 135], rowH: 48, head: true, size: 12, color: (r, c) => r && c === 1 ? GC[[2, 4, 4, 1, 3, 5][r - 1]] : null, bold: (r, c) => c === 1 });
        head.innerHTML = '<span class="ht-pill">COUNT</span>';
      } else if (fr.kind === 'ratios') {
        fr.rows.forEach((r, j) => { const ratio = r.d[3].r, y = 50 + j * 58, c = GC[[2, 4, 4, 1, 3, 5][j]]; plot.label(ctx, r.l.big, 140, y + 24, { size: 15, weight: 800, align: 'right', color: c }); ctx.fillStyle = VCS.rgba(c, 0.55); ctx.fillRect(160, y, ratio / 8 * 600, 36); plot.label(ctx, `×${ratio.toFixed(3)}  (log₂ = ${Math.log2(ratio).toFixed(2)})`, 170 + ratio / 8 * 600, y + 24, { size: 13, mono: true, color: th.text }); });
        [2, 4, 8].forEach(v => { const x = 160 + v / 8 * 600; plot.line(ctx, [[x, 40], [x, 400]], th.muted, 1, [4, 4]); plot.label(ctx, `×${v}`, x, 420, { size: 12, align: 'center', color: th.muted }); });
        head.innerHTML = '<span class="ht-pill">DOUBLING</span><span class="ht-pill b">n: 256 → 512</span>';
      } else if (fr.kind === 'tree') {
        const lv = fr.lv, maxCost = Math.max(...lv.map(l => l.cost));
        lv.slice(0, fr.upto + 1).forEach((l, j) => {
          const y = 40 + j * 74, shown = Math.min(l.nodes, 32), w = Math.min(60, 560 / shown - 4);
          for (let k = 0; k < shown; k++) { const x = 30 + (k + 0.5) * (600 / shown) - w / 2; ctx.fillStyle = VCS.rgba(PURPLE, 0.25); ctx.fillRect(x, y, w, 34); if (w > 26) plot.label(ctx, String(l.size), x + w / 2, y + 22, { size: 11, weight: 800, align: 'center', color: PURPLE }); }
          if (l.nodes > shown) plot.label(ctx, `… ${l.nodes} nodes`, 560, y + 52, { size: 11, color: th.muted });
          ctx.fillStyle = VCS.rgba(AMBER, 0.6); ctx.fillRect(660, y, l.cost / maxCost * 240, 34); plot.label(ctx, `L${j}: ${l.nodes} × ${l.size > 1 ? Y.pw(d).replace('n', String(l.size)) : '1'} = ${l.cost}`, 668, y + 22, { size: 12, weight: 800, mono: true, color: th.text });
        });
        plot.label(ctx, 'subproblems (size shown)', 30, 24, { size: 12, color: th.muted }); plot.label(ctx, 'cost per level', 660, 24, { size: 12, color: th.muted });
        head.innerHTML = `<span class="ht-pill">RECURSION TREE</span><span class="ht-pill b">a = ${a}, d = ${d}</span>`;
      } else {
        const m = fr.m, cases = [['1', 'd < log_b a', 'leaves dominate', 'Θ(n^{log_b a})'], ['2', 'd = log_b a', 'all levels equal', 'Θ(n^d log n)'], ['3', 'd > log_b a', 'root dominates', 'Θ(n^d)']];
        cases.forEach(([k, cond, why, res], j) => { const on = +k === m.kase, y = 40 + j * 70; ctx.fillStyle = VCS.rgba(on ? GREEN : SLATE, on ? 0.25 : 0.08); ctx.fillRect(30, y, 520, 56); plot.label(ctx, `case ${k}: ${cond}`, 46, y + 24, { size: 15, weight: 800, color: on ? GREEN : th.muted }); plot.label(ctx, `${why} → ${res}`, 46, y + 46, { size: 13, color: th.text }); });
        plot.label(ctx, `a = ${a}, b = 2, d = ${d}: log₂ ${a} = ${m.crit.toFixed(3)}`, 30, 270, { size: 15, mono: true, weight: 800, color: th.text });
        plot.label(ctx, `T(n) = Θ(${m.big})`, 30, 310, { size: 24, weight: 800, color: GREEN });
        plot.label(ctx, `computed T(1024)/T(512) = ${fr.r.toFixed(3)}`, 30, 350, { size: 14, mono: true, color: th.text });
        Y.EXAMPLES.forEach(([n, ea, eb, ed], j) => { const mm = Y.master(ea, eb, ed), on = ea === a && ed === d; plot.label(ctx, `${n}: ${ea}T(n/2) + ${Y.pw(ed)} → Θ(${mm.big})`, 590, 60 + j * 34, { size: 13, weight: on ? 800 : 400, color: on ? GREEN : th.text }); });
        head.innerHTML = `<span class="ht-pill">MASTER THEOREM</span><span class="ht-pill g">case ${m.kase}</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'subproblems a', 1, 8, 1, a, v => { a = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    kit.slider(ctrl, 'work exponent d', 0, 3, 1, d, v => { d = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
