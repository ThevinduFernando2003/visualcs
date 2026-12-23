/* VisualCS simulation — grid-based clustering: STING's cell hierarchy with counts at each level, a top-down density query that prunes cells level by level, CLIQUE's 1-D histograms and dense units, 2-D candidate and dense units, and the final connected clusters with DNF descriptions (all computed by VCS.gridc) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('grid-clustering', function (kit) {
    const G = VCS.gridc, plot = VCS.plot, P = G.P, S = G.sting();
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'STING cell hierarchy and CLIQUE dense units');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    const COL = ['#2563eb', '#16a34a', '#d97706', '#7c3aed', '#db2777', '#0891b2'];
    let level = 2, delta = 4, tau = 8, Q, Cq;
    const X = x => 30 + x * 36, Y = y => 385 - y * 36;
    function prep() { Q = G.query(S, delta); Cq = G.clique(P, 10, tau); }
    function build() {
      prep();
      return [
        { s: 1, ph: 'sting', t: `STING level ${level}: ${4 ** level} cell(s)`, x: 'Only the 64 bottom cells are counted from the data. Every coarser cell’s count, mean, standard deviation, min and max are computed from its four children — no rescan.' },
        ...Q.log.map(l => ({ s: 2, ph: 'query', L: l.L, t: `Query “density ≥ ${delta} per unit²”: level ${l.L}`, x: l.L < S.depth ? `A cell survives if it holds at least ${Q.need.toFixed(2)} points — enough that one of its bottom cells could still be dense. Only survivors are split and examined at the next level.` : `At the bottom, cells with n ≥ ${Q.need.toFixed(2)} are the answer. ${Q.examined} of ${Q.total} cells were examined in total.` })),
        { s: 3, ph: 'c1', t: `CLIQUE: dense 1-D units (τ = ${tau})`, x: 'Each axis is cut into 10 intervals and the points are counted per interval. Intervals with at least τ points are dense units.' },
        { s: 4, ph: 'cand', t: `Candidate and dense 2-D units`, x: `By the Apriori property a 2-D unit can only be dense if both its x-interval and its y-interval are dense, so only ${Cq.cand.length} of 100 cells are candidates. Counting them leaves ${Cq.dense.length} dense units.` },
        { s: 5, ph: 'clus', t: `${Cq.clusters.length} cluster(s) and their descriptions`, x: 'Dense units that share a face are connected into clusters. Each cluster is covered greedily by maximal rectangles and written as a DNF formula.', end: true }
      ];
    }
    function frame(ctx, th) { ctx.save(); ctx.strokeStyle = th.axis; ctx.strokeRect(X(0), Y(10), X(10) - X(0), Y(0) - Y(10)); ctx.restore(); }
    function grid(ctx, th, m, col) { for (let q = 1; q < m; q++) { const v = q * 10 / m; plot.line(ctx, [[X(v), Y(0)], [X(v), Y(10)]], col || VCS.rgba(GREY, 0.5), 1); plot.line(ctx, [[X(0), Y(v)], [X(10), Y(v)]], col || VCS.rgba(GREY, 0.5), 1); } }
    function cell(ctx, L, i, j, fill) { const w = 10 / (1 << L); ctx.save(); ctx.fillStyle = fill; ctx.fillRect(X(i * w), Y((j + 1) * w), w * 36, w * 36); ctx.restore(); }
    function points(ctx, col) { P.forEach((p, q) => plot.circle(ctx, X(p[0]), Y(p[1]), 2.4, col ? col(q) : '#334155', { fill: col ? col(q) : '#334155' })); }
    function draw(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      head.innerHTML = `<span class="ht-pill">${P.length} points</span><span class="ht-pill b">STING: ${Q.examined}/${Q.total} cells examined</span><span class="ht-pill g">CLIQUE: ${Cq.cand.length} candidates → ${Cq.dense.length} dense</span><span class="ht-pill">${Cq.clusters.length} clusters</span>`;
      if (fr.ph === 'sting') {
        const m = 1 << level, lv = S.levels[level], mx = Math.max(...lv.flat().map(s => s.n));
        for (let a = 0; a < m; a++) for (let b = 0; b < m; b++) { cell(ctx, level, a, b, VCS.rgba(BLUE, 0.05 + 0.55 * lv[a][b].n / mx)); if (m <= 8) plot.label(ctx, String(lv[a][b].n), X((a + 0.5) * 10 / m), Y((b + 0.5) * 10 / m) + 4, { size: m === 8 ? 10 : 14, weight: 800, align: 'center', color: th.text }); }
        grid(ctx, th, m, VCS.rgba(BLUE, 0.6)); frame(ctx, th); points(ctx, () => VCS.rgba('#334155', 0.35));
        const top = S.levels[0][0][0], dir = G.stats(P);
        plot.table(ctx, 440, 30, [['statistic (x)', 'from children', 'from data'], ['count n', String(top.n), String(dir.n)], ['mean', top.m.toFixed(4), dir.m.toFixed(4)], ['std dev', top.s.toFixed(4), dir.s.toFixed(4)], ['min', top.min.toFixed(4), dir.min.toFixed(4)], ['max', top.max.toFixed(4), dir.max.toFixed(4)]], { colW: [150, 160, 160], rowH: 38, head: true, size: 13, mono: true });
        plot.label(ctx, 'top cell, built level by level from 64 bottom cells', 440, 280, { size: 12, color: th.muted }); plot.label(ctx, 'n = Σnᵢ   m = Σnᵢmᵢ / n   s² = Σnᵢ(sᵢ² + mᵢ²)/n − m²', 440, 306, { size: 13, mono: true, color: PURPLE });
        calc.textContent = `level ${level}: cell side ${(10 / m).toFixed(2)} · counts ${m <= 2 ? lv.flat().map(s => s.n).join(', ') : 'shaded'}`; return;
      }
      if (fr.ph === 'query') {
        points(ctx, () => VCS.rgba('#334155', 0.3));
        for (let L = 0; L <= fr.L; L++) { const lg = Q.log[L]; if (L === fr.L) { lg.keep.forEach(([a, b]) => cell(ctx, L, a, b, VCS.rgba(GREEN, L === S.depth ? 0.5 : 0.2))); lg.drop.forEach(([a, b]) => cell(ctx, L, a, b, VCS.rgba(RED, 0.25))); } else lg.drop.forEach(([a, b]) => cell(ctx, L, a, b, VCS.rgba(GREY, 0.18))); }
        grid(ctx, th, 1 << fr.L); frame(ctx, th);
        Q.log.forEach((l, q) => { const on = q <= fr.L; plot.label(ctx, `level ${l.L} (${4 ** l.L} cells)`, 450, 60 + q * 60, { size: 14, weight: 800, color: on ? th.text : th.muted }); if (on) plot.label(ctx, `examined ${l.keep.length + l.drop.length}: keep ${l.keep.length}, prune ${l.drop.length}`, 450, 84 + q * 60, { size: 13, mono: true, color: q === fr.L ? GREEN : th.muted }); });
        plot.label(ctx, `bottom cell needs n ≥ ${delta} × ${(S.size(3) ** 2).toFixed(4)} = ${Q.need.toFixed(2)}`, 450, 320, { size: 13, color: PURPLE });
        calc.textContent = `green = kept and refined, red = pruned here, grey = pruned earlier · ${Q.cells.length} dense bottom cells`; return;
      }
      if (fr.ph === 'c1') {
        frame(ctx, th); grid(ctx, th, 10); points(ctx);
        Cq.dx.forEach(a => { ctx.save(); ctx.fillStyle = VCS.rgba(AMBER, 0.12); ctx.fillRect(X(a), Y(10), 36, 360); ctx.restore(); }); Cq.dy.forEach(b => { ctx.save(); ctx.fillStyle = VCS.rgba(PURPLE, 0.12); ctx.fillRect(X(0), Y(b + 1), 360, 36); ctx.restore(); });
        const hist = (h, dense, x0, y0, col, lab) => { const mx = Math.max(...h), bw = 50, Hh = 120, Yh = v => y0 + Hh - v / mx * Hh; plot.label(ctx, lab, x0, y0 - 8, { size: 13, weight: 800, color: col }); h.forEach((v, q) => { ctx.save(); ctx.fillStyle = VCS.rgba(dense.includes(q) ? col : GREY, dense.includes(q) ? 0.8 : 0.35); ctx.fillRect(x0 + q * bw + 4, Yh(v), bw - 8, y0 + Hh - Yh(v)); ctx.restore(); plot.label(ctx, String(v), x0 + q * bw + bw / 2, Yh(v) - 4, { size: 11, align: 'center' }); plot.label(ctx, String(q), x0 + q * bw + bw / 2, y0 + Hh + 14, { size: 10, align: 'center', color: th.muted }); }); plot.line(ctx, [[x0, Yh(tau)], [x0 + 10 * bw, Yh(tau)]], RED, 1.6, [5, 4]); plot.label(ctx, `τ = ${tau}`, x0 + 10 * bw + 4, Yh(tau) + 4, { size: 11, weight: 800, color: RED }); };
        hist(Cq.hx, Cq.dx, 420, 36, AMBER, 'x-interval counts'); hist(Cq.hy, Cq.dy, 420, 230, PURPLE, 'y-interval counts');
        calc.textContent = `dense x: ${Cq.dx.join(', ')} · dense y: ${Cq.dy.join(', ')}`; return;
      }
      if (fr.ph === 'cand') {
        Cq.cand.forEach(u => { ctx.save(); ctx.fillStyle = VCS.rgba(u.n >= tau ? GREEN : AMBER, u.n >= tau ? 0.45 : 0.15); ctx.fillRect(X(u.i), Y(u.j + 1), 36, 36); ctx.restore(); });
        grid(ctx, th, 10); frame(ctx, th); points(ctx); Cq.cand.forEach(u => plot.label(ctx, String(u.n), X(u.i + 0.5), Y(u.j + 0.5) + 4, { size: 10, weight: 800, align: 'center', color: u.n >= tau ? GREEN : th.muted, bg: th.bg }));
        plot.label(ctx, `${Cq.dx.length} dense x × ${Cq.dy.length} dense y = ${Cq.cand.length} candidates`, 440, 70, { size: 15, weight: 800, color: AMBER }); plot.label(ctx, `${Cq.dense.length} reach τ = ${tau} → dense 2-D units`, 440, 100, { size: 15, weight: 800, color: GREEN }); plot.label(ctx, `${100 - Cq.cand.length} cells never counted`, 440, 130, { size: 14, color: th.muted });
        plot.label(ctx, 'k-D unit dense ⇒ every (k−1)-D projection dense', 440, 190, { size: 13, mono: true, color: PURPLE });
        calc.textContent = 'dense: ' + Cq.dense.map(u => `(${u.i},${u.j}):${u.n}`).join(' '); return;
      }
      const owner = new Map(); Cq.clusters.forEach((cl, j) => cl.forEach(u => owner.set(u.i + ',' + u.j, j)));
      Cq.clusters.forEach((cl, j) => cl.forEach(u => { ctx.save(); ctx.fillStyle = VCS.rgba(COL[j % COL.length], 0.35); ctx.fillRect(X(u.i), Y(u.j + 1), 36, 36); ctx.restore(); }));
      Cq.desc.forEach((rs, j) => rs.forEach(([a, b, c, d]) => { ctx.save(); ctx.strokeStyle = COL[j % COL.length]; ctx.lineWidth = 2.5; ctx.setLineDash([6, 3]); ctx.strokeRect(X(a), Y(d), (b - a) * 36, (d - c) * 36); ctx.restore(); }));
      grid(ctx, th, 10); frame(ctx, th);
      points(ctx, q => { const p = P[q], o = owner.get(Math.min(9, Math.floor(p[0])) + ',' + Math.min(9, Math.floor(p[1]))); return o === undefined ? GREY : COL[o % COL.length]; });
      Cq.clusters.forEach((cl, j) => { plot.label(ctx, `cluster ${j + 1}: ${cl.length} units, ${Cq.points[j]} points`, 430, 60 + j * 90, { size: 14, weight: 800, color: COL[j % COL.length] }); Cq.desc[j].forEach(([a, b, c, d], q) => plot.label(ctx, `${q ? '∨ ' : '  '}(${a} ≤ x < ${b} ∧ ${c} ≤ y < ${d})`, 430, 86 + j * 90 + q * 22, { size: 13, mono: true })); });
      calc.textContent = `grey points lie in no dense unit (noise at τ = ${tau})`;
    }
    function render(i, fr) { draw(i, fr); }
    kit.slider(ctrl, 'STING level', 0, 3, 1, level, v => { level = v; kit.setFrames(build(), true); }, v => String(v));
    kit.slider(ctrl, 'query density δ', 2, 8, 1, delta, v => { delta = v; kit.setFrames(build(), true); }, v => String(v));
    kit.slider(ctrl, 'CLIQUE τ', 4, 16, 1, tau, v => { tau = v; kit.setFrames(build(), true); }, v => String(v));
    return { frames: build(), render };
  });
})();
