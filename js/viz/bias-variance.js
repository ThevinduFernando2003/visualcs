/* VisualCS simulation — 30 refits per model revealing bias and variance, decomposition vs degree, ridge calming a degree-11 fit, ridge vs lasso coefficient paths, L1/L2 constraint geometry and learning curves (all animated) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('bias-variance', function (kit) {
    const W = VCS.bv, ML = VCS.ml, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Many fitted curves showing bias and variance, error decomposition, ridge and lasso paths, constraint geometry and learning curves');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sliders' }); kit.below.appendChild(ctrl);
    let deg = 11, lg = -3, noise = 0.3, s = 1;
    const r = v => String(W.r4(v)).replace('-', '−');
    const AMBER = '#d97706', RED = '#dc2626', PURPLE = '#7c3aed', GREY = '#94a3b8', BLUE = '#2563eb', GREEN = '#16a34a';
    const COEF = ['#2563eb', '#dc2626', '#16a34a', '#d97706', '#7c3aed', '#0891b2'];
    let cache = {};
    function build() {
      const o = { noise };
      cache = { trio: [1, 3, 11].map(d => ({ d, E: W.experiment(d, 0, o) })), sweepD: W.sweepDegree(11, o), sweepL: W.sweepLambda(deg, undefined, o), paths: cache.paths || W.paths(), learnA: cache.learnA || W.learning(1), learnB: cache.learnB || W.learning(9, 1e-6) };
      return [
        { s: 0, ph: 'many', t: '30 fresh datasets, fitted with degree 1, 3 and 11', x: 'Each thin line is one fitted model; the thick orange line is their average; the dashed line is the truth. Degree 1: lines agree but miss (bias). Degree 11: lines disagree wildly (variance).' },
        { s: 1, ph: 'decomp', t: 'Expected error = bias² + variance + noise, for every degree', x: 'Bias² falls as the model gets flexible; variance rises; the total is U-shaped. Log scale. The marker shows the degree slider.' },
        { s: 2, ph: 'ridge', t: `Ridge penalty on degree ${deg}: log₁₀λ = ${r(lg)}`, x: 'Move the λ slider. Small λ: wild curves. Larger λ: the curves calm down (variance falls) and eventually flatten (bias rises). The right panel shows where you are on the trade-off.' },
        { s: 3, ph: 'path', t: 'Coefficient paths: ridge shrinks, lasso selects', x: 'Six standardised polynomial features. As λ grows, ridge coefficients shrink smoothly towards zero; lasso coefficients hit zero exactly and stay there, one after another.' },
        { s: 4, ph: 'geo', t: `Why lasso gives zeros: constraint size s = ${r(s)}`, x: 'Ellipses are equal-loss contours around the least-squares optimum β̂. The solution is where the smallest ellipse touches the constraint region. The diamond’s corners sit on the axes, so it is usually touched at a corner — a zero coefficient.' },
        { s: 5, ph: 'learn', t: 'Learning curves: is more data the answer?', x: 'Left: a straight line — both errors meet at a high plateau (bias), more data does not help. Right: degree 9 — a big gap that closes as n grows (variance), more data helps.', end: true }
      ];
    }
    function fitsPanel(ctx, b, E, d, t, small) {
      const A = plot.axes(ctx, b, [0, 1], [-2.5, 2.5], { xticks: small ? 2 : 5, yticks: 4, xlabel: small ? '' : 'x' });
      ctx.save(); ctx.beginPath(); ctx.rect(b.x, b.y, b.w, b.h); ctx.clip();
      const n = Math.ceil(t * E.fits.length);
      E.fits.slice(0, n).forEach((p, k) => plot.line(ctx, p.map((y, j) => [A.X(W.GRID[j]), A.Y(Math.max(-6, Math.min(6, y)))]), `hsla(${(k * 37) % 360},70%,50%,0.45)`, 1.3));
      plot.line(ctx, W.GRID.map(x => [A.X(x), A.Y(ML.truth(x))]), plot.theme().text, 2, [6, 4]);
      if (t > 0.98) plot.line(ctx, E.avg.map((y, j) => [A.X(W.GRID[j]), A.Y(Math.max(-6, Math.min(6, y)))]), AMBER, 3.5);
      ctx.restore();
      return A;
    }
    function stackBar(ctx, x, y, w, parts, max) { let cx = x; parts.forEach(([v, c]) => { const ww = Math.min(w * v / max, x + w - cx); if (ww > 0) { ctx.fillStyle = c; ctx.fillRect(cx, y, ww, 16); cx += ww; } }); ctx.strokeStyle = plot.theme().axis; ctx.strokeRect(x, y, w, 16); }
    const L10 = v => Math.log10(Math.max(1e-4, v));
    const logFmt = v => { const x = 10 ** v; return x >= 1 ? String(Math.round(x)) : String(+x.toPrecision(1)); };
    function draw(i, fr, t) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      head.innerHTML = `<span class="ht-pill">12 points × 30 datasets</span><span class="ht-pill b">noise σ = ${r(noise)} (σ² = ${r(noise * noise)})</span><span class="ht-pill">degree ${deg}</span><span class="ht-pill g">log₁₀λ = ${r(lg)}</span>`;
      if (fr.ph === 'many') {
        cache.trio.forEach((q, k) => {
          const b = { x: 50 + k * 325, y: 30, w: 270, h: 230 }; fitsPanel(ctx, b, q.E, q.d, t, true);
          plot.label(ctx, `degree ${q.d}`, b.x + 6, b.y + 18, { size: 14, weight: 800, bg: th.surface });
          if (t > 0.98) {
            const E = q.E, y0 = 300; stackBar(ctx, b.x, y0, b.w, [[E.bias2, AMBER], [E.variance, RED], [E.noise2, GREY]], 1.2);
            plot.label(ctx, `bias² ${r(E.bias2)}  var ${r(E.variance)}  σ² ${r(E.noise2)}`, b.x, y0 + 36, { size: 12, mono: true });
            plot.label(ctx, `total ${r(E.total)}${E.total > 1.2 ? ' (bar clipped)' : ''}`, b.x, y0 + 56, { size: 13, weight: 800, color: PURPLE });
          }
        });
        plot.label(ctx, '■ bias²', 50, 392, { size: 12, color: AMBER, weight: 800 }); plot.label(ctx, '■ variance', 120, 392, { size: 12, color: RED, weight: 800 }); plot.label(ctx, '■ noise', 210, 392, { size: 12, color: GREY, weight: 800 }); plot.label(ctx, '— average fit', 280, 392, { size: 12, color: AMBER, weight: 800 }); plot.label(ctx, '- - truth', 390, 392, { size: 12, weight: 800 });
        calc.textContent = 'bias² = average squared gap between the orange average and the dashed truth; variance = average spread of the thin lines around the orange line';
        return;
      }
      if (fr.ph === 'decomp') {
        const D = cache.sweepD, up = t * 11.0001, A = plot.axes(ctx, { x: 70, y: 20, w: 560, h: 320 }, [-0.5, 11.5], [-4, 1], { xlabel: 'polynomial degree', ylabel: 'error (log scale)', xticks: 12, yticks: 5, xfmt: v => String(Math.round(v)), yfmt: logFmt });
        const vis = D.filter(q => q.d <= up), ln = (key, c, w) => plot.line(ctx, vis.map(q => [A.X(q.d), A.Y(L10(q[key]))]), c, w);
        plot.line(ctx, [[A.X(-0.5), A.Y(L10(noise * noise))], [A.X(11.5), A.Y(L10(noise * noise))]], GREY, 2, [6, 4]);
        ln('bias2', AMBER, 3); ln('variance', RED, 3); ln('total', PURPLE, 4);
        vis.forEach(q => plot.point(ctx, A.X(q.d), A.Y(L10(q.total)), 'circle', PURPLE, 4));
        if (t > 0.98) { const q = D[Math.min(11, deg)]; plot.line(ctx, [[A.X(q.d), A.Y(1)], [A.X(q.d), A.Y(-4)]], th.text, 1.5, [3, 3]); const best = D.reduce((a, b) => (b.total < a.total ? b : a)); plot.point(ctx, A.X(best.d), A.Y(L10(best.total)), 'star', GREEN, 9); plot.label(ctx, `best: degree ${best.d}`, A.X(best.d) + 10, A.Y(L10(best.total)) + 22, { size: 12, weight: 800, color: GREEN, bg: th.surface }); }
        const x0 = 670;[['bias²', AMBER], ['variance', RED], ['noise σ²', GREY], ['total (expected error)', PURPLE]].forEach(([l, c], k) => { ctx.fillStyle = c; ctx.fillRect(x0, 40 + k * 26, 14, 14); plot.label(ctx, l, x0 + 22, 52 + k * 26, { size: 13, weight: 800 }); });
        const q = D[Math.min(11, deg)];
        plot.label(ctx, `degree ${q.d}:`, x0, 180, { size: 14, weight: 800 }); plot.label(ctx, `bias² ${r(q.bias2)} + var ${r(q.variance)}`, x0, 206, { size: 13, mono: true }); plot.label(ctx, `+ σ² ${r(noise * noise)} = ${r(q.total)}`, x0, 228, { size: 13, mono: true, weight: 800, color: PURPLE });
        calc.textContent = `underfitting on the left (bias dominates), overfitting on the right (variance dominates); degree 11 has 12 parameters for 12 points, so it interpolates the noise`;
        return;
      }
      if (fr.ph === 'ridge') {
        const lgc = -8 + (lg + 8) * t, E = W.experiment(deg, 10 ** lgc, { noise }), b = { x: 50, y: 20, w: 470, h: 320 };
        fitsPanel(ctx, b, E, deg, 1, false);
        plot.label(ctx, `degree ${deg}, log₁₀λ = ${r(lgc)}`, b.x + 6, b.y + 18, { size: 13, weight: 800, bg: th.surface });
        const SL = cache.sweepL, A = plot.axes(ctx, { x: 620, y: 20, w: 340, h: 250 }, [-8, 2], [-4, 1], { xlabel: 'log₁₀ λ', ylabel: 'error (log)', xticks: 5, yticks: 5, xfmt: v => String(Math.round(v)), yfmt: logFmt });
        const ln = (key, c, w) => plot.line(ctx, SL.map(q => [A.X(q.l), A.Y(L10(q[key]))]), c, w);
        ln('bias2', AMBER, 2.5); ln('variance', RED, 2.5); ln('total', PURPLE, 3.5);
        plot.line(ctx, [[A.X(lgc), A.Y(1)], [A.X(lgc), A.Y(-4)]], th.text, 1.5, [3, 3]);
        plot.label(ctx, `bias² ${r(E.bias2)}   variance ${r(E.variance)}`, 620, 320, { size: 13, mono: true }); plot.label(ctx, `expected error ${r(E.total)}`, 620, 344, { size: 14, weight: 800, color: PURPLE });
        calc.textContent = `ridge adds λΣβ² to the squared error: (XᵀX + λI)β = Xᵀy — larger λ, smaller coefficients, steadier curves`;
        return;
      }
      if (fr.ph === 'path') {
        const P = cache.paths, n = Math.max(1, Math.ceil(t * P.logs.length)), lo = -4, hi = 1;
        const yMax = Math.max(...P.ridge[0].map(Math.abs), ...P.lasso[0].map(Math.abs)) * 1.1;
        [['ridge (L2): shrinks', P.ridge, 60], ['lasso (L1): selects', P.lasso, 540]].forEach(([title, B, x0]) => {
          const A = plot.axes(ctx, { x: x0, y: 30, w: 400, h: 290 }, [lo, hi], [-yMax, yMax], { xlabel: 'log₁₀ λ', ylabel: 'coefficient', xticks: 5, yticks: 4, xfmt: v => String(Math.round(v)) });
          plot.label(ctx, title, x0 + 6, 24, { size: 14, weight: 800 });
          plot.line(ctx, [[A.X(lo), A.Y(0)], [A.X(hi), A.Y(0)]], th.axis, 1.5);
          for (let j = 0; j < 6; j++) { plot.line(ctx, P.logs.slice(0, n).map((l, k) => [A.X(l), A.Y(B[k][j])]), COEF[j], 2.5); if (t > 0.98) plot.label(ctx, `x${'¹²³⁴⁵⁶'[j]}`, A.X(lo) + 4, A.Y(B[0][j]) - 4, { size: 11, weight: 800, color: COEF[j] }); }
        });
        const k = Math.min(n, P.logs.length) - 1;
        calc.textContent = `log₁₀λ = ${r(P.logs[k])}: lasso keeps ${P.nonzero[k]} of 6 coefficients non-zero; ridge keeps all 6 (none exactly zero)`;
        return;
      }
      if (fr.ph === 'geo') {
        const G = W.GEO, sc = s * t;
        [['l2', 'L2 (ridge): circle', 60], ['l1', 'L1 (lasso): diamond', 540]].forEach(([norm, title, x0]) => {
          const A = plot.axes(ctx, { x: x0, y: 30, w: 340, h: 340 }, [-1, 3], [-2, 2], { xlabel: 'β₁', ylabel: 'β₂', xticks: 4, yticks: 4 });
          plot.label(ctx, title, x0 + 6, 24, { size: 14, weight: 800 });
          ctx.save(); ctx.beginPath(); ctx.rect(x0, 30, 340, 340); ctx.clip();
          plot.line(ctx, [[A.X(-1), A.Y(0)], [A.X(3), A.Y(0)]], th.axis, 1.5); plot.line(ctx, [[A.X(0), A.Y(-2)], [A.X(0), A.Y(2)]], th.axis, 1.5);
          const sol = W.constrained(norm, sc || 1e-9), Lsol = W.loss(sol.b);
          [0.25, 0.75, 1.5, 2.5, 4].concat(sc > 0 ? [Lsol] : []).forEach((Lv, k, arr) => {
            const last = k === arr.length - 1 && sc > 0, pts = [];
            for (let a = 0; a <= 120; a++) { const th2 = a / 120 * 2 * Math.PI, d = [Math.cos(th2), Math.sin(th2)], q = d[0] * (G.H[0][0] * d[0] + G.H[0][1] * d[1]) + d[1] * (G.H[1][0] * d[0] + G.H[1][1] * d[1]), rr = Math.sqrt(Lv / q); pts.push([A.X(G.bh[0] + rr * d[0]), A.Y(G.bh[1] + rr * d[1])]); }
            plot.line(ctx, pts, last ? RED : VCS.rgba(RED, 0.35), last ? 2.5 : 1.2);
          });
          ctx.fillStyle = VCS.rgba(BLUE, 0.18); ctx.strokeStyle = BLUE; ctx.lineWidth = 2.5; ctx.beginPath();
          if (norm === 'l2') ctx.arc(A.X(0), A.Y(0), A.X(sc) - A.X(0), 0, 2 * Math.PI); else { ctx.moveTo(A.X(sc), A.Y(0)); ctx.lineTo(A.X(0), A.Y(sc)); ctx.lineTo(A.X(-sc), A.Y(0)); ctx.lineTo(A.X(0), A.Y(-sc)); ctx.closePath(); }
          ctx.fill(); ctx.stroke();
          plot.point(ctx, A.X(G.bh[0]), A.Y(G.bh[1]), 'cross', th.text, 6); plot.label(ctx, 'β̂', A.X(G.bh[0]) + 8, A.Y(G.bh[1]) - 8, { size: 14, weight: 800 });
          if (sc > 0) { plot.point(ctx, A.X(sol.b[0]), A.Y(sol.b[1]), 'circle', GREEN, 7); }
          ctx.restore();
          if (t > 0.98) plot.label(ctx, `solution β = (${r(sol.b[0])}, ${r(sol.b[1])})`, x0 + 334, 352, { size: 13, mono: true, weight: 800, color: GREEN, align: 'right', bg: th.surface });
        });
        calc.textContent = 'constraint form: minimise the loss subject to ‖β‖ ≤ s; each value of s matches one penalty λ — a smaller s is a larger λ';
        return;
      }
      if (fr.ph === 'learn') {
        [['degree 1 — high bias', cache.learnA, 60], ['degree 9 — high variance', cache.learnB, 540]].forEach(([title, Lc, x0]) => {
          const A = plot.axes(ctx, { x: x0, y: 30, w: 390, h: 300 }, [10, 120], [0, 0.4], { xlabel: 'training set size n', ylabel: 'MSE', xticks: 11, yticks: 4, xfmt: v => (Math.round(v) % 20 === 0 ? String(Math.round(v)) : '') });
          plot.label(ctx, title, x0 + 6, 24, { size: 14, weight: 800 });
          plot.line(ctx, [[A.X(10), A.Y(0.09)], [A.X(120), A.Y(0.09)]], GREY, 2, [6, 4]); plot.label(ctx, 'noise floor σ² = 0.09', A.X(10) + 70, A.Y(0.09) + 16, { size: 11, color: th.muted });
          const n = Math.max(1, Math.ceil(t * Lc.length)), vis = Lc.slice(0, n);
          plot.line(ctx, vis.map(q => [A.X(q.n), A.Y(Math.min(0.4, q.test))]), RED, 3); plot.line(ctx, vis.map(q => [A.X(q.n), A.Y(q.train)]), BLUE, 3);
          vis.forEach(q => { plot.point(ctx, A.X(q.n), A.Y(Math.min(0.4, q.test)), 'square', RED, 4.5); plot.point(ctx, A.X(q.n), A.Y(q.train), 'circle', BLUE, 4.5); });
        });
        plot.label(ctx, '● training error', 60, 392, { size: 12, color: BLUE, weight: 800 }); plot.label(ctx, '■ test error', 180, 392, { size: 12, color: RED, weight: 800 });
        calc.textContent = 'plateau with a small gap → bias: change the model; large gap that narrows with n → variance: more data or regularisation';
      }
    }
    function render(i, fr, o) { plot.animate(C, o && o.animate, fr.ph === 'many' ? 1600 : 1200, t => draw(i, fr, t)); }
    kit.slider(ctrl, 'degree (decomposition, ridge)', 0, 11, 1, deg, v => { deg = Math.round(v); kit.setFrames(build(), true); });
    kit.slider(ctrl, 'log₁₀ λ (ridge)', -8, 2, 0.25, lg, v => { lg = v; kit.setFrames(build(), true); });
    kit.slider(ctrl, 'noise σ', 0.1, 0.6, 0.05, noise, v => { noise = v; kit.setFrames(build(), true); });
    kit.slider(ctrl, 'constraint size s', 0.25, 2.5, 0.05, s, v => { s = v; kit.setFrames(build(), true); });
    return { frames: build(), render };
  });
})();
