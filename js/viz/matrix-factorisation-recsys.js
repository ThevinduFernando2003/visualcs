/* VisualCS simulation — matrix factorisation on 1 808 synthetic ratings: baseline errors, the low-rank model R ≈ PQᵀ with learned factor heat maps, SGD training and test RMSE epoch by epoch, overfitting without regularisation and ALS sweeps, ranking metrics against biases and random, and folding in a new user (sliders: factors k, regularisation λ), from VCS.rec */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('matrix-factorisation-recsys', function (kit) {
    const R = VCS.rec, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 440, 'Matrix factorisation');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#64748b';
    const D = R.synth(), gm = R.globalMean(D.train), B = R.baseline(D), Pp = R.popularity(D);
    const base = [['global mean', R.rmse(() => gm, D.test), SLATE], ['popularity', R.rmse(Pp.pred, D.test), AMBER], ['μ + bᵤ + bᵢ', R.rmse(B.pred, D.test), BLUE]];
    const S0 = R.mfSGD(D, 10, 60, 0.03, 0);
    let k = 5, lam = 0.1;
    function build() {
      const f = [], S = R.mfSGD(D, k, 60, 0.03, lam), A = R.mfALS(D, k, 10, Math.max(lam, 0.01)), mf = R.rmse(S.pred, D.test);
      f.push({ s: 0, kind: 'bars', bars: base, t: `${D.nu} users × ${D.ni} items, ${D.train.length} training and ${D.test.length} test ratings; test RMSE: ` + base.map(([n, v]) => `${n} ${v.toFixed(3)}`).join(' · '), x: 'Biases capture generous raters and popular items: the baseline to beat.' });
      f.push({ s: 1, kind: 'factors', S, t: `R ≈ μ + bᵤ + bᵢ + P Qᵀ with k = ${k}: ${D.nu}×${k} user factors and ${D.ni}×${k} item factors = ${(D.nu + D.ni) * k} numbers instead of ${D.nu * D.ni} cells`, x: 'Each row of P is a user’s taste; each row of Q an item’s profile; their dot product scores the match.' });
      [1, 3, 10, 30, 60].forEach(e => f.push({ s: 2, kind: 'curve', S, upto: e, t: `SGD epoch ${e}: train ${S.hist[e - 1].train.toFixed(3)}, test ${S.hist[e - 1].test.toFixed(3)} (biases ${base[2][1].toFixed(3)})`, x: 'Each epoch passes over every training rating once, nudging biases and factors along the error.' }));
      f.push({ s: 3, kind: 'overfit', S, A, t: `k = ${k}, λ = ${lam}: test ${mf.toFixed(3)} · k = 10, λ = 0: train ${S0.hist[59].train.toFixed(3)}, test ${S0.hist[59].test.toFixed(3)} · ALS: ${A.hist[0].test.toFixed(3)} → ${A.hist[9].test.toFixed(3)}`, x: 'Without λ the model memorises training ratings; the gap between curves is overfitting.' });
      const rk = [['MF', S.pred, GREEN], ['biases', B.pred, BLUE], ['random', R.random(9), SLATE]].map(([n, fn, c]) => [n, R.topN(D, fn, 2), c]);
      f.push({ s: 4, kind: 'rank', rk, t: 'rank each user’s held-out items, relevant = rated ≥ 4, top 2: ' + rk.map(([n, m]) => `${n} P ${m.prec.toFixed(2)} NDCG ${m.ndcg.toFixed(3)}`).join(' · '), x: 'RMSE measures ratings; precision and NDCG measure the list a user actually sees.' });
      const fi = R.foldIn(S.Q, [[0, 5], [1, 4], [2, 1]], S.mu), scores = Array.from({ length: D.ni }, (_, i) => [i, S.mu + fi.reduce((s, x, q) => s + x * S.Q[i][q], 0)]).filter(([i]) => i > 2).sort((a, b) => b[1] - a[1]);
      f.push({ s: 5, kind: 'fold', scores, t: `new user rates items 0, 1, 2 as 5, 4, 1 → fold in pᵤ (one ${k}×${k} ridge solve) → top picks ${scores.slice(0, 3).map(([i, v]) => `item ${i} (${v.toFixed(2)})`).join(', ')}`, x: 'No retraining: item factors stay fixed while the new user’s vector is solved.', end: true });
      return f;
    }
    function axes(ctx, th, bx, ymin, ymax, xmax, xl) {
      for (let v = Math.ceil(ymin * 10) / 10; v <= ymax + 1e-9; v += 0.1) { const y = bx.y + bx.h - (v - ymin) / (ymax - ymin) * bx.h; plot.line(ctx, [[bx.x, y], [bx.x + bx.w, y]], th.grid, 1); plot.label(ctx, v.toFixed(1), bx.x - 6, y + 4, { size: 11, align: 'right', color: th.muted }); }
      for (let e = 0; e <= xmax; e += 10) plot.label(ctx, String(e), bx.x + e / xmax * bx.w, bx.y + bx.h + 16, { size: 11, align: 'center', color: th.muted });
      plot.label(ctx, xl, bx.x + bx.w / 2, bx.y + bx.h + 34, { size: 12, align: 'center', color: th.muted });
      return [e => bx.x + e / xmax * bx.w, v => bx.y + bx.h - (Math.min(ymax, Math.max(ymin, v)) - ymin) / (ymax - ymin) * bx.h];
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'bars') {
        fr.bars.forEach(([n, v, c], j) => { const y = 70 + j * 90; plot.label(ctx, n, 60, y + 26, { size: 16, weight: 800, color: c }); ctx.fillStyle = VCS.rgba(c, 0.6); ctx.fillRect(260, y, v * 600, 40); plot.label(ctx, v.toFixed(3), 270 + v * 600, y + 26, { size: 15, weight: 800, mono: true, color: c }); });
        plot.label(ctx, 'test RMSE (lower is better)', 260, 380, { size: 12, color: th.muted });
        head.innerHTML = '<span class="ht-pill">BASELINES</span>';
      } else if (fr.kind === 'factors') {
        const S = fr.S, kk = S.P[0].length, cs = Math.min(26, 220 / kk), mx = 1.2;
        const hm = (Mx, x0, y0, rows, lab) => { for (let r = 0; r < rows; r++) for (let c = 0; c < kk; c++) { const v = Mx[r][c]; ctx.fillStyle = VCS.rgba(v >= 0 ? BLUE : RED, Math.min(1, Math.abs(v) / mx)); ctx.fillRect(x0 + c * cs, y0 + r * 22, cs - 2, 20); } plot.label(ctx, lab, x0, y0 - 10, { size: 13, weight: 800, color: th.text }); };
        hm(S.P, 60, 50, 15, `P (first 15 users × ${kk})`); hm(S.Q, 360, 50, 15, `Q (first 15 items × ${kk})`);
        plot.label(ctx, 'r̂(u, i) = μ + bᵤ + bᵢ + pᵤ · qᵢ', 640, 120, { size: 18, weight: 800, mono: true, color: PURPLE });
        plot.label(ctx, `μ = ${S.mu.toFixed(3)}`, 640, 160, { size: 14, mono: true, color: th.text });
        plot.label(ctx, `example: user 0, item 0 → ${S.pred(0, 0).toFixed(2)}`, 640, 190, { size: 14, mono: true, color: th.text });
        plot.label(ctx, 'blue = positive, red = negative', 640, 230, { size: 12, color: th.muted });
        head.innerHTML = `<span class="ht-pill">MODEL</span><span class="ht-pill b">k = ${kk}</span>`;
      } else if (fr.kind === 'curve' || fr.kind === 'overfit') {
        const bx = { x: 70, y: 30, w: 600, h: 340 }, [X, Y] = axes(ctx, th, bx, 0, 1.1, 60, 'epoch'), S = fr.S, up = fr.upto || 60;
        base.forEach(([n, v, c]) => { plot.line(ctx, [[bx.x, Y(v)], [bx.x + bx.w, Y(v)]], c, 1.5, [6, 4]); });
        plot.line(ctx, S.hist.slice(0, up).map(h => [X(h.e), Y(h.train)]), GREEN, 2.5, [3, 3]); plot.line(ctx, S.hist.slice(0, up).map(h => [X(h.e), Y(h.test)]), GREEN, 3.5);
        const leg = [['MF test', GREEN], ['MF train (dotted)', GREEN], ...base.map(([n, , c]) => [n + ' (dashed)', c])];
        if (fr.kind === 'overfit') { plot.line(ctx, S0.hist.map(h => [X(h.e), Y(h.train)]), RED, 2.5, [3, 3]); plot.line(ctx, S0.hist.map(h => [X(h.e), Y(h.test)]), RED, 3); plot.line(ctx, fr.A.hist.map(h => [X(h.e * 6), Y(h.test)]), PURPLE, 3); leg.push(['k = 10, λ = 0', RED], ['ALS test (sweep × 6)', PURPLE]); }
        leg.forEach(([s, c], j) => plot.label(ctx, s, 700, 60 + j * 28, { size: 13, weight: 800, color: c }));
        head.innerHTML = `<span class="ht-pill">${fr.kind === 'curve' ? 'SGD' : 'OVERFITTING'}</span><span class="ht-pill b">k = ${k}, λ = ${lam}</span>`;
      } else if (fr.kind === 'rank') {
        const mets = [['precision@2', 'prec'], ['recall@2', 'rec'], ['NDCG@2', 'ndcg']];
        mets.forEach(([n, key], g) => { const x0 = 80 + g * 300; plot.label(ctx, n, x0 + 100, 400, { size: 14, weight: 800, align: 'center', color: th.text }); fr.rk.forEach(([m, v, c], j) => { const h = v[key] * 320; ctx.fillStyle = VCS.rgba(c, 0.65); ctx.fillRect(x0 + j * 70, 370 - h, 56, h); plot.label(ctx, v[key].toFixed(2), x0 + j * 70 + 28, 362 - h, { size: 12, weight: 800, align: 'center', color: c }); }); });
        fr.rk.forEach(([m, , c], j) => plot.label(ctx, m, 80 + j * 120, 30, { size: 14, weight: 800, color: c }));
        head.innerHTML = '<span class="ht-pill">RANKING</span><span class="ht-pill g">MF best</span>';
      } else {
        plot.label(ctx, 'new user’s ratings: item 0 → 5, item 1 → 4, item 2 → 1', 60, 40, { size: 15, weight: 800, color: AMBER });
        const top = fr.scores.slice(0, 8), mn = Math.min(...top.map(x => x[1])) - 0.3;
        top.forEach(([i, v], j) => { const y = 70 + j * 42, w = (v - mn) / (5 - mn) * 560; ctx.fillStyle = VCS.rgba(j < 3 ? GREEN : BLUE, 0.6); ctx.fillRect(200, y, Math.max(4, w), 30); plot.label(ctx, `item ${i}`, 180, y + 21, { size: 14, weight: 800, align: 'right', color: th.text }); plot.label(ctx, v.toFixed(2), 210 + Math.max(4, w), y + 21, { size: 13, mono: true, color: th.text }); });
        head.innerHTML = '<span class="ht-pill">FOLD-IN</span><span class="ht-pill g">cold start</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'factors k', 1, 10, 1, k, v => { k = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    kit.slider(ctrl, 'regularisation λ', 0, 0.3, 0.05, lam, v => { lam = Math.round(v * 20) / 20; kit.setFrames(build(), true); }, v => (Math.round(v * 20) / 20).toFixed(2));
    return { frames: build(), render };
  });
})();
