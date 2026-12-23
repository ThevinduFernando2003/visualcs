/* VisualCS simulation — loss functions and regularisation: MSE vs cross-entropy gradients and softmax, polynomial fits from underfitting to overfitting, L2 and L1 penalties with a λ slider, early stopping on a real training run, dropout masks with test-time scaling, and more data shrinking the gap (all computed by VCS.overfit) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('regularisation', function (kit) {
    const R = VCS.overfit, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Overfitting and regularisation: fits, loss curves and dropout');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    const D = R.data(); let lg = -2, NET = null;
    const box = (x0, y0, w, h, xl, xh, yl, yh) => ({ X: x => x0 + (x - xl) / (xh - xl) * w, Y: y => y0 + h - (Math.max(yl, Math.min(yh, y)) - yl) / (yh - yl) * h, x0, y0, w, h });
    function axes(ctx, b, xt, yt, xl, yl, fx) { const th = plot.theme(); plot.line(ctx, [[b.x0, b.y0 + b.h], [b.x0 + b.w, b.y0 + b.h]], th.axis, 1); plot.line(ctx, [[b.x0, b.y0], [b.x0, b.y0 + b.h]], th.axis, 1); xt.forEach(x => plot.label(ctx, fx ? fx(x) : String(x), b.X(x), b.y0 + b.h + 15, { size: 10, align: 'center', color: th.muted })); yt.forEach(y => plot.label(ctx, String(y), b.x0 - 6, b.Y(y) + 4, { size: 10, align: 'right', color: th.muted })); if (xl) plot.label(ctx, xl, b.x0 + b.w, b.y0 + b.h + 30, { size: 11, weight: 800, align: 'right' }); if (yl) plot.label(ctx, yl, b.x0, b.y0 - 6, { size: 11, weight: 800 }); }
    function fitPanel(ctx, b, w, col, pts) {
      const th = plot.theme(); axes(ctx, b, [0, 0.5, 1], [-1.5, 0, 1.5], 'x', 'y');
      plot.line(ctx, [...Array(101)].map((_, k) => [b.X(k / 100), b.Y(R.truth(k / 100))]), VCS.rgba(GREEN, 0.6), 1.6, [6, 4]);
      D.va.forEach(p => { ctx.save(); ctx.strokeStyle = VCS.rgba(GREY, 0.9); ctx.beginPath(); ctx.arc(b.X(p[0]), b.Y(p[1]), 3.5, 0, 7); ctx.stroke(); ctx.restore(); });
      (pts || D.tr).forEach(p => { ctx.save(); ctx.fillStyle = BLUE; ctx.beginPath(); ctx.arc(b.X(p[0]), b.Y(p[1]), 4.5, 0, 7); ctx.fill(); ctx.restore(); });
      ctx.save(); ctx.beginPath(); ctx.rect(b.x0, b.y0, b.w, b.h); ctx.clip(); plot.line(ctx, [...Array(201)].map((_, k) => [b.X(k / 200), b.Y(typeof w === 'function' ? w(k / 200) : R.pred(w, k / 200))]), col, 2.6); ctx.restore();
      plot.label(ctx, '● train  ○ validation  - - true curve', b.x0 + 4, b.y0 + 12, { size: 11, color: th.muted });
    }
    const bars = (ctx, x0, y0, w, h, vals, col, lab) => { const th = plot.theme(), mx = Math.max(1e-9, ...vals.map(Math.abs)), bw = w / vals.length; plot.line(ctx, [[x0, y0 + h / 2], [x0 + w, y0 + h / 2]], th.axis, 1); vals.forEach((v, k) => { const hh = v / mx * h / 2; ctx.save(); ctx.fillStyle = Math.abs(v) < 1e-9 ? GREY : col; ctx.fillRect(x0 + k * bw + 3, y0 + h / 2 - Math.max(hh, 0), bw - 6, Math.max(Math.abs(hh), 1.5)); ctx.restore(); plot.label(ctx, `w${k}`, x0 + k * bw + bw / 2, y0 + h + 14, { size: 9, align: 'center', color: th.muted }); }); plot.label(ctx, lab, x0, y0 - 6, { size: 12, weight: 800, color: col }); };
    function build() {
      return [
        { s: 0, ph: 'loss', t: 'MSE vs cross-entropy for a sigmoid output (target 1)', x: 'When the unit is confidently wrong (z very negative) the MSE gradient (o − t)σ′(z) almost vanishes, but the cross-entropy gradient stays at o − t ≈ −1. Softmax turns scores into probabilities.' },
        ...[1, 3, 9].map(d => ({ s: 1, ph: 'fit', d, t: `Polynomial of degree ${d}: ${d === 1 ? 'underfitting' : d === 3 ? 'about right' : 'overfitting'}`, x: d === 1 ? 'Too simple: high error on both training and validation points (high bias).' : d === 3 ? 'Follows the true curve; training and validation errors are close.' : 'Passes almost exactly through every training point but swings between them — validation error is large (high variance).' })),
        { s: 2, ph: 'l2', t: `L2 penalty on degree 9: λ = 10^${lg}`, x: 'Adding λ‖w‖² keeps coefficients small, so the curve cannot swing. Validation error (right) is U-shaped in λ: too little overfits, too much underfits.' },
        { s: 2, ph: 'l1', t: `L1 penalty (lasso) on degree 9: λ = 10^${lg}`, x: 'λ‖w‖₁ drives many coefficients to exactly zero (grey): the model keeps only the terms it needs — feature selection.' },
        { s: 3, ph: 'es', t: 'Early stopping on a 30-unit network', x: 'Training loss keeps falling; validation loss reaches its minimum early and then rises as the network starts to fit noise. Keep the weights from the best epoch.' },
        { s: 4, ph: 'drop', t: 'Dropout: a different thinned network each step', x: 'Each training step keeps every hidden unit with probability p (here 0.5); dropped units and their connections do nothing. At test time all units are used and weights are multiplied by p.' },
        { s: 5, ph: 'data', t: 'More data shrinks the gap', x: 'The same degree-9 model trained on 12, 24, 48 and 96 points: with more data the noise averages out and validation error approaches training error.', end: true }
      ];
    }
    function draw(i, fr, t) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), lam = Math.pow(10, lg);
      head.innerHTML = `<span class="ht-pill">12 train · 40 validation points</span><span class="ht-pill b">λ = 10^${lg}</span><span class="ht-pill g">best epoch ${(NET || { best: { ep: '…' } }).best.ep}</span>`;
      if (fr.ph === 'loss') {
        const sg = z => 1 / (1 + Math.exp(-z)), b = box(70, 30, 380, 300, -6, 6, 0, 6), g = box(560, 30, 380, 300, -6, 6, -1.1, 0.1);
        axes(ctx, b, [-6, -3, 0, 3, 6], [0, 2, 4, 6], 'logit z', 'loss'); axes(ctx, g, [-6, -3, 0, 3, 6], [-1, -0.5, 0], 'logit z', '∂loss/∂z');
        const zs = [...Array(121)].map((_, k) => -6 + k * 0.1);
        plot.line(ctx, zs.map(z => [b.X(z), b.Y(-Math.log(sg(z)))]), RED, 2.6); plot.line(ctx, zs.map(z => [b.X(z), b.Y(0.5 * (1 - sg(z)) ** 2)]), BLUE, 2.6);
        plot.line(ctx, zs.map(z => [g.X(z), g.Y(sg(z) - 1)]), RED, 2.6); plot.line(ctx, zs.map(z => [g.X(z), g.Y((sg(z) - 1) * sg(z) * (1 - sg(z)))]), BLUE, 2.6);
        plot.label(ctx, 'cross-entropy', b.X(-5.5), b.Y(5.2), { size: 12, weight: 800, color: RED }); plot.label(ctx, 'MSE', b.X(-5.5), b.Y(0.9), { size: 12, weight: 800, color: BLUE });
        const p = R.softmax([2, 1, 0.1]); p.forEach((v, k) => { ctx.save(); ctx.fillStyle = VCS.rgba(PURPLE, 0.7); ctx.fillRect(840 + k * 40, 300 - v * 120, 30, v * 120); ctx.restore(); plot.label(ctx, v.toFixed(2), 855 + k * 40, 295 - v * 120, { size: 10, align: 'center', weight: 700 }); });
        plot.label(ctx, 'softmax(2, 1, 0.1)', 840, 170, { size: 11, weight: 800, color: PURPLE });
        calc.textContent = `at z = −4.6 (o = 0.01): MSE gradient ${((sg(-4.6) - 1) * sg(-4.6) * (1 - sg(-4.6))).toFixed(4)} vs cross-entropy ${(sg(-4.6) - 1).toFixed(3)} · softmax CE for the first class = −ln ${p[0].toFixed(3)} = ${(-Math.log(p[0])).toFixed(3)}`;
        return;
      }
      if (fr.ph === 'fit') {
        const w = R.ridge(D.tr, fr.d, 0); fitPanel(ctx, box(60, 25, 520, 320, 0, 1, -1.8, 1.8), w, fr.d === 9 ? RED : fr.d === 3 ? GREEN : AMBER);
        const u = box(680, 40, 280, 270, 0, 11, 0, 1); axes(ctx, u, [0, 3, 6, 9, 11], [0, 0.5, 1], 'degree', 'RMSE');
        const tr = [], va = []; for (let d = 0; d <= 11; d++) { const ww = R.ridge(D.tr, d, 0); tr.push([u.X(d), u.Y(R.rmse(ww, D.tr))]); va.push([u.X(d), u.Y(R.rmse(ww, D.va))]); }
        plot.line(ctx, tr, BLUE, 2.2); plot.line(ctx, va, RED, 2.2); ctx.save(); ctx.fillStyle = PURPLE; ctx.beginPath(); ctx.arc(u.X(fr.d), u.Y(R.rmse(w, D.va)), 6, 0, 7); ctx.fill(); ctx.restore();
        plot.label(ctx, 'train', u.X(10.5), u.Y(0.05) - 6, { size: 11, weight: 800, color: BLUE, align: 'right' }); plot.label(ctx, 'validation', u.X(10.5), u.Y(0.75), { size: 11, weight: 800, color: RED, align: 'right' });
        calc.textContent = `degree ${fr.d}: train RMSE ${R.rmse(w, D.tr).toFixed(3)}, validation RMSE ${R.rmse(w, D.va).toFixed(3)}, ‖w‖ = ${Math.hypot(...w).toFixed(1)}`;
        return;
      }
      if (fr.ph === 'l2' || fr.ph === 'l1') {
        const w = fr.ph === 'l2' ? R.ridge(D.tr, 9, lam) : R.lasso(D.tr, 9, lam, 800);
        fitPanel(ctx, box(60, 25, 420, 320, 0, 1, -1.8, 1.8), w, fr.ph === 'l2' ? PURPLE : AMBER);
        bars(ctx, 560, 40, 400, 120, w, fr.ph === 'l2' ? PURPLE : AMBER, `coefficients (${fr.ph === 'l2' ? 'L2 shrinks' : 'L1 zeros'})`);
        const u = box(580, 220, 380, 130, -8, 1, 0, 0.8); axes(ctx, u, [-8, -6, -4, -2, 0], [0, 0.4, 0.8], 'log₁₀ λ', 'val RMSE');
        const cv = []; for (let q = -8; q <= 1.001; q += 0.5) cv.push([u.X(q), u.Y(R.rmse(fr.ph === 'l2' ? R.ridge(D.tr, 9, Math.pow(10, q)) : R.lasso(D.tr, 9, Math.pow(10, q), 300), D.va))]);
        plot.line(ctx, cv, RED, 2.2); ctx.save(); ctx.fillStyle = PURPLE; ctx.beginPath(); ctx.arc(u.X(lg), u.Y(R.rmse(w, D.va)), 6, 0, 7); ctx.fill(); ctx.restore();
        calc.textContent = `λ = 10^${lg}: train ${R.rmse(w, D.tr).toFixed(3)}, validation ${R.rmse(w, D.va).toFixed(3)}, ‖w‖ = ${Math.hypot(...w).toFixed(2)}, zero coefficients ${w.filter(v => Math.abs(v) < 1e-9).length}/10`;
        return;
      }
      if (fr.ph === 'es') {
        NET = NET || R.trainNet(D); const H = NET.hist, b = box(70, 30, 440, 300, 0, Math.log10(3001), 0, 0.6), lx = e => Math.log10(e + 1);
        axes(ctx, b, [0, 1, 2, 3], [0, 0.2, 0.4, 0.6], 'epoch (log)', 'MSE', v => String(Math.round(Math.pow(10, v) - 1)));
        const n = Math.max(2, Math.ceil(t * H.length)), hs = H.slice(0, n);
        plot.line(ctx, hs.map(p => [b.X(lx(p[0])), b.Y(p[1])]), BLUE, 2.4); plot.line(ctx, hs.map(p => [b.X(lx(p[0])), b.Y(p[2])]), RED, 2.4);
        if (t > 0.3) { plot.line(ctx, [[b.X(lx(NET.best.ep)), b.y0], [b.X(lx(NET.best.ep)), b.y0 + b.h]], GREEN, 2, [6, 4]); plot.label(ctx, `stop: epoch ${NET.best.ep}`, b.X(lx(NET.best.ep)) + 6, b.y0 + 14, { size: 12, weight: 800, color: GREEN, bg: th.surface }); }
        plot.label(ctx, 'train', b.X(3.3), b.Y(0.03) - 8, { size: 11, weight: 800, color: BLUE, align: 'right' }); plot.label(ctx, 'validation', b.X(3.3), b.Y(0.23) - 8, { size: 11, weight: 800, color: RED, align: 'right' });
        const f = box(580, 30, 380, 300, 0, 1, -1.8, 1.8), ep = t < 0.4 ? 50 : t < 0.8 ? 149 : 3000, s = NET.snaps[ep];
        fitPanel(ctx, f, x => s[Math.round(x * 100)][1], ep === 149 ? GREEN : ep === 3000 ? RED : AMBER);
        plot.label(ctx, `network at epoch ${ep}`, f.x0 + f.w, f.y0 - 6, { size: 12, weight: 800, align: 'right' });
        calc.textContent = `minimum validation MSE ${NET.best.v.toFixed(4)} at epoch ${NET.best.ep}; at epoch ${H[H.length - 1][0]}: train ${H[H.length - 1][1].toFixed(4)}, validation ${H[H.length - 1][2].toFixed(4)}`;
        return;
      }
      if (fr.ph === 'drop') {
        const masks = R.dropoutMasks(6, 0.5, 4), k = Math.min(3, Math.floor(t * 4)), m = masks[k], L = [[60, [140, 260]], [200, [60, 120, 180, 240, 300, 360].map(y => y - 10)], [340, [200]]];
        L[0][1].forEach(y => L[1][1].forEach((y2, j) => plot.line(ctx, [[L[0][0], y], [L[1][0], y2]], m[j] ? VCS.rgba(BLUE, 0.6) : VCS.rgba(GREY, 0.15), m[j] ? 1.6 : 1)));
        L[1][1].forEach((y, j) => plot.line(ctx, [[L[1][0], y], [L[2][0], 200]], m[j] ? VCS.rgba(BLUE, 0.6) : VCS.rgba(GREY, 0.15), m[j] ? 1.6 : 1));
        L.forEach(([x, ys], l) => ys.forEach((y, j) => { const off = l === 1 && !m[j]; ctx.save(); ctx.fillStyle = off ? VCS.rgba(GREY, 0.2) : th.surface; ctx.strokeStyle = off ? GREY : l === 1 ? PURPLE : BLUE; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(x, y, 18, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore(); if (off) plot.label(ctx, '✕', x, y + 6, { size: 16, weight: 800, align: 'center', color: RED }); }));
        plot.label(ctx, `training step ${k + 1}: kept ${m.reduce((a, b) => a + b, 0)}/6`, 60, 395, { size: 12, weight: 800, color: PURPLE });
        plot.label(ctx, 'Exam-style: test-time weights', 470, 60, { size: 14, weight: 800 });
        const rows = [['neuron', 'kept p', 'trained w', 'test w = p·w'], ['N1', '0.3', '0.7', (0.7 * 0.3).toFixed(2)], ['N2', '0.5', '0.4', (0.4 * 0.5).toFixed(2)]];
        plot.table(ctx, 470, 80, rows, { colW: [90, 90, 110, 140], rowH: 34, head: true, size: 13 });
        ['Inverted dropout (used by frameworks):', 'training: a ← mask·a / p', 'test: use weights unchanged', '', 'Expected input stays the same:', 'E[mask·a] = p·a'].forEach((s, q) => plot.label(ctx, s, 470, 230 + q * 24, { size: 12.5, weight: q === 0 || q === 4 ? 800 : 600, mono: q > 0 && q !== 4 }));
        calc.textContent = `masks per step: ${masks.map(r => r.join('')).join(' · ')} (1 = kept)`;
        return;
      }
      const ns = [12, 24, 48, 96], res = ns.map(n => { const d = R.data(n), w = R.ridge(d.tr, 9, 0); return { n, d, w, tr: R.rmse(w, d.tr), va: R.rmse(w, d.va) }; }), last = res[Math.min(3, Math.floor(t * 4))];
        fitPanel(ctx, box(60, 25, 460, 320, 0, 1, -1.8, 1.8), last.w, last.n >= 48 ? GREEN : RED, last.d.tr);
        const u = box(620, 40, 340, 280, 0, 3, 0, 0.8); axes(ctx, u, [], [0, 0.4, 0.8], 'training points', 'RMSE');
        res.forEach((r, k) => { ctx.save(); ctx.fillStyle = VCS.rgba(BLUE, 0.7); ctx.fillRect(u.X(k) - 26 + (k ? 0 : 26), u.Y(r.tr), 24, u.y0 + u.h - u.Y(r.tr)); ctx.fillStyle = VCS.rgba(RED, 0.7); ctx.fillRect(u.X(k) + (k ? 0 : 26), u.Y(r.va), 24, u.y0 + u.h - u.Y(r.va)); ctx.restore(); plot.label(ctx, String(r.n), u.X(k) + (k ? 0 : 26), u.y0 + u.h + 15, { size: 11, align: 'center', color: th.muted }); });
        plot.label(ctx, '■ train  ■ validation', 640, 30, { size: 12, weight: 800, color: th.muted });
        calc.textContent = res.map(r => `n = ${r.n}: train ${r.tr.toFixed(3)} / val ${r.va.toFixed(3)}`).join(' · ');
    }
    function render(i, fr, o) { plot.animate(C, o && o.animate && (fr.ph === 'es' || fr.ph === 'drop' || fr.ph === 'data'), fr.ph === 'es' ? 2600 : 3200, tt => draw(i, fr, tt)); }
    kit.slider(ctrl, 'log₁₀ λ (L2 / L1)', -8, 1, 0.5, lg, v => { lg = v; kit.setFrames(build(), true); }, v => v.toFixed(1));
    return { frames: build(), render };
  });
})();
