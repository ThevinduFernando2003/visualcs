/* VisualCS simulation — regression inference: least-squares fit with residuals, slope test and interval, ANOVA split, confidence vs prediction bands with a movable x₀, residual plot and resampled lines (all animated) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('regression-inference', function (kit) {
    const R = VCS.reginf, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Simple linear regression of journey time on distance with tests, ANOVA and prediction intervals');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    const F = R.fit(), RS = R.resample();
    let x0 = 10;
    const X0 = 70, W = 860, Y0 = 360, H = 320, xlo = 0, xhi = 16, ylo = 0, yhi = 48, X = x => X0 + (x - xlo) / (xhi - xlo) * W, Y = y => Y0 - (y - ylo) / (yhi - ylo) * H;
    function axes(ctx) { const th = plot.theme(); plot.line(ctx, [[X0, Y0], [X0 + W, Y0]], th.axis, 1); plot.line(ctx, [[X0, Y0], [X0, Y0 - H]], th.axis, 1); for (let x = 0; x <= 16; x += 2) plot.label(ctx, String(x), X(x), Y0 + 16, { size: 10, align: 'center', color: th.muted }); for (let y = 0; y <= 48; y += 8) plot.label(ctx, String(y), X0 - 8, Y(y) + 4, { size: 10, align: 'right', color: th.muted }); plot.label(ctx, 'distance (km)', X0 + W, Y0 + 32, { size: 11, align: 'right', color: th.muted }); plot.label(ctx, 'time (min)', X0, Y0 - H - 8, { size: 11, color: th.muted }); }
    function pts(ctx, n = R.DATA.length) { R.DATA.slice(0, n).forEach(([x, y]) => { ctx.save(); ctx.fillStyle = BLUE; ctx.beginPath(); ctx.arc(X(x), Y(y), 5.5, 0, 7); ctx.fill(); ctx.restore(); }); }
    const line = (ctx, b0, b1, col, w = 2.5, dash) => plot.line(ctx, [[X(xlo), Y(b0 + b1 * xlo)], [X(xhi), Y(b0 + b1 * xhi)]], col, w, dash);
    function build() {
      return [
        { s: 0, ph: 'fit', t: `Least squares: time = ${F.b0.toFixed(2)} + ${F.b1.toFixed(3)} × distance`, x: 'b₁ = Sxy/Sxx and b₀ = ȳ − b₁x̄. The vertical red segments are the residuals; least squares makes the sum of their squares as small as possible.' },
        { s: 2, ph: 'slope', t: `Slope: t = ${F.t.toFixed(1)}, 95% CI [${F.ci[0].toFixed(2)}, ${F.ci[1].toFixed(2)}]`, x: 'SE(b₁) = s/√Sxx. Lines with slopes at the ends of the confidence interval (through x̄, ȳ) show how much the slope could plausibly tilt.' },
        { s: 3, ph: 'anova', t: `ANOVA: R² = ${F.R2.toFixed(3)}, F = ${F.F.toFixed(0)} = t²`, x: 'Total variation in journey times (SST) splits into the part the line explains (SSR) and the leftover (SSE).' },
        { s: 4, ph: 'bands', t: `At ${x0} km: mean ±${((F.band(x0)[2] - F.band(x0)[0]) / 2).toFixed(2)}, one trip ±${((F.band(x0, true)[2] - F.band(x0, true)[0]) / 2).toFixed(2)} min`, x: 'Green band: confidence interval for the mean time at each distance. Amber band: prediction interval for a single trip. Both are narrowest at x̄ and widen outwards; the prediction band is always wider.' },
        { s: 5, ph: 'resid', t: 'Residual plot', x: 'Residuals against fitted values should look like random noise around 0 with constant spread. A curve would mean non-linearity; a funnel would mean unequal variance.' },
        { s: 5, ph: 'resample', t: `Sampling variability: ${RS.filter(r => r.hit).length}/40 slope intervals contain β₁`, x: 'Forty new data sets generated from the fitted model (same distances, new noise). Each gives a slightly different line; the spread of slopes is what SE(b₁) measures.', end: true }
      ];
    }
    function draw(i, fr, t) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      head.innerHTML = `<span class="ht-pill b">b₁ = ${F.b1.toFixed(3)} ± ${F.seB1.toFixed(3)}</span><span class="ht-pill">s = ${F.s.toFixed(3)}, df ${F.df}</span><span class="ht-pill g">R² = ${F.R2.toFixed(4)}</span><span class="ht-pill">t = ${F.t.toFixed(1)}, p = ${F.p.toExponential(1)}</span>`;
      if (fr.ph === 'fit') {
        axes(ctx); const n = Math.ceil(Math.min(1, t * 1.6) * R.DATA.length); pts(ctx, n);
        if (t > 0.6) { line(ctx, F.b0, F.b1, PURPLE); R.DATA.forEach(([x, y], k) => plot.line(ctx, [[X(x), Y(y)], [X(x), Y(F.fitted[k])]], RED, 1.6)); ctx.save(); ctx.fillStyle = AMBER; ctx.beginPath(); ctx.arc(X(F.xb), Y(F.yb), 7, 0, 7); ctx.fill(); ctx.restore(); plot.label(ctx, '(x̄, ȳ)', X(F.xb) + 10, Y(F.yb) + 18, { size: 11, weight: 800, color: AMBER }); }
        calc.textContent = `Sxx = ${F.Sxx.toFixed(2)}, Sxy = ${F.Sxy.toFixed(2)} → b₁ = ${F.b1.toFixed(4)}, b₀ = ${F.b0.toFixed(4)}; SSE = ${F.SSE.toFixed(2)}`;
        return;
      }
      if (fr.ph === 'slope') {
        axes(ctx); pts(ctx); line(ctx, F.b0, F.b1, PURPLE);
        if (t > 0.3) F.ci.forEach(b => line(ctx, F.yb - b * F.xb, b, GREEN, 1.6, [6, 4]));
        const bx = 560, by = 70; plot.label(ctx, 'slope estimate and 95% CI', bx, by - 20, { size: 12, weight: 800 });
        const sx = v => bx + (v - 2.2) / 0.8 * 360; plot.line(ctx, [[sx(2.2), by + 20], [sx(3.0), by + 20]], th.axis, 1); [2.2, 2.4, 2.6, 2.8, 3.0].forEach(v => plot.label(ctx, v.toFixed(1), sx(v), by + 36, { size: 10, align: 'center', color: th.muted }));
        ctx.fillStyle = VCS.rgba(GREEN, 0.35); ctx.fillRect(sx(F.ci[0]), by + 6, (sx(F.ci[1]) - sx(F.ci[0])) * Math.min(1, t * 1.4), 28); plot.line(ctx, [[sx(F.b1), by], [sx(F.b1), by + 40]], PURPLE, 3);
        calc.textContent = `SE(b₁) = ${F.s.toFixed(3)}/√${F.Sxx.toFixed(2)} = ${F.seB1.toFixed(4)} · t = ${F.b1.toFixed(4)}/${F.seB1.toFixed(4)} = ${F.t.toFixed(2)} (df ${F.df}) · t₀.₀₂₅ = ${F.tc.toFixed(3)} · H₀: β₁ = 0 rejected`;
        return;
      }
      if (fr.ph === 'anova') {
        const bx = 80, bw = 520, by = 70, sc = bw / F.SST;
        plot.label(ctx, 'SST', bx - 10, by + 24, { size: 13, weight: 800, align: 'right' }); ctx.fillStyle = VCS.rgba(GREY, 0.5); ctx.fillRect(bx, by, bw, 36);
        plot.label(ctx, 'SSR + SSE', bx - 10, by + 90, { size: 13, weight: 800, align: 'right' }); ctx.fillStyle = VCS.rgba(PURPLE, 0.55); ctx.fillRect(bx, by + 66, F.SSR * sc * Math.min(1, t * 1.3), 36); ctx.fillStyle = VCS.rgba(RED, 0.7); ctx.fillRect(bx + F.SSR * sc, by + 66, F.SSE * sc * Math.min(1, t * 1.3), 36);
        plot.label(ctx, `${F.SST.toFixed(1)}`, bx + bw + 8, by + 24, { size: 12, weight: 800, mono: true }); plot.label(ctx, `${F.SSR.toFixed(1)} + ${F.SSE.toFixed(1)}`, bx + bw + 8, by + 90, { size: 12, weight: 800, mono: true });
        const rows = [['Source', 'df', 'SS', 'MS', 'F'], ['Regression', '1', F.SSR.toFixed(2), F.SSR.toFixed(2), F.F.toFixed(1)], ['Error', String(F.df), F.SSE.toFixed(2), F.MSE.toFixed(3), ''], ['Total', String(F.n - 1), F.SST.toFixed(2), '', '']];
        rows.slice(0, Math.ceil(t * 4)).forEach((r, k) => r.forEach((c, j) => plot.label(ctx, c, [80, 260, 360, 500, 640][j], 230 + k * 32, { size: 13, weight: k ? (j ? 600 : 800) : 800, mono: k && j > 0, color: k ? th.text : PURPLE })));
        plot.label(ctx, `R² = SSR/SST = ${F.R2.toFixed(4)} = r² (r = ${F.r.toFixed(4)})   F = ${F.F.toFixed(1)} = t² = ${(F.t * F.t).toFixed(1)}`, 80, 375, { size: 13, weight: 800, color: GREEN });
        calc.textContent = `${(F.R2 * 100).toFixed(1)}% of the variation in journey time is explained by distance`;
        return;
      }
      if (fr.ph === 'bands') {
        axes(ctx);
        const steps = 120, upto = Math.ceil(t * steps);
        [[true, AMBER, 0.18], [false, GREEN, 0.3]].forEach(([pred, col, a]) => { const top = [], bot = []; for (let k = 0; k <= upto; k++) { const x = xlo + k / steps * (xhi - xlo), b = F.band(x, pred); top.push([X(x), Y(b[2])]); bot.push([X(x), Y(b[0])]); } ctx.save(); ctx.beginPath(); top.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); bot.reverse().forEach(([x, y]) => ctx.lineTo(x, y)); ctx.closePath(); ctx.fillStyle = VCS.rgba(col, a); ctx.fill(); ctx.restore(); });
        pts(ctx); line(ctx, F.b0, F.b1, PURPLE, 2);
        const bm = F.band(x0), bp = F.band(x0, true); plot.line(ctx, [[X(x0), Y(bp[0])], [X(x0), Y(bp[2])]], AMBER, 3); plot.line(ctx, [[X(x0) + 6, Y(bm[0])], [X(x0) + 6, Y(bm[2])]], GREEN, 5);
        plot.label(ctx, `x₀ = ${x0}: ŷ = ${bm[1].toFixed(2)}`, X(x0) + 14, Y(bp[2]) - 6, { size: 12, weight: 800 });
        plot.line(ctx, [[X(F.xb), Y0], [X(F.xb), Y0 - 10]], th.text, 2); plot.label(ctx, 'x̄', X(F.xb), Y0 - 14, { size: 11, weight: 800, align: 'center' });
        calc.textContent = `mean: [${bm[0].toFixed(2)}, ${bm[2].toFixed(2)}]   one trip: [${bp[0].toFixed(2)}, ${bp[2].toFixed(2)}]   (move x₀ with the slider; beyond 13.6 km is extrapolation)`;
        return;
      }
      if (fr.ph === 'resid') {
        const fx = v => X0 + (v - 5) / 40 * W, ry = v => 200 - v / 4 * 150; plot.line(ctx, [[X0, 200], [X0 + W, 200]], th.text, 1.5, [5, 4]);
        [-3, -2, -1, 0, 1, 2, 3].forEach(v => plot.label(ctx, String(v), X0 - 8, ry(v) + 4, { size: 10, align: 'right', color: th.muted })); [10, 20, 30, 40].forEach(v => plot.label(ctx, String(v), fx(v), 380, { size: 10, align: 'center', color: th.muted }));
        plot.label(ctx, 'fitted value ŷ (min)', X0 + W, 396, { size: 11, align: 'right', color: th.muted }); plot.label(ctx, 'residual', X0, 40, { size: 11, color: th.muted });
        const n = Math.ceil(t * F.res.length); F.res.slice(0, n).forEach((e, k) => { ctx.save(); ctx.fillStyle = Math.abs(e) > 2 * F.s ? RED : BLUE; ctx.beginPath(); ctx.arc(fx(F.fitted[k]), ry(e), 6, 0, 7); ctx.fill(); ctx.restore(); });
        [[2, 1.6], [-2, 1.6]].forEach(([m]) => plot.line(ctx, [[X0, ry(m * F.s)], [X0 + W, ry(m * F.s)]], GREY, 1, [3, 4])); plot.label(ctx, '±2s', X0 + W + 4, ry(2 * F.s) + 4, { size: 10, color: th.muted });
        calc.textContent = `residuals sum to ${F.res.reduce((a, b) => a + b, 0).toFixed(6)}; ${F.res.filter(e => Math.abs(e) > 2 * F.s).length} beyond ±2s; no curve or funnel → assumptions look reasonable`;
        return;
      }
      axes(ctx); const n = Math.ceil(t * RS.length); RS.slice(0, n).forEach(r => line(ctx, r.b0, r.b1, VCS.rgba(r.hit ? BLUE : RED, 0.35), 1.2)); line(ctx, F.b0, F.b1, PURPLE, 3);
      const sl = RS.map(r => r.b1), m = sl.reduce((a, b) => a + b, 0) / sl.length, sd = Math.sqrt(sl.reduce((a, b) => a + (b - m) ** 2, 0) / (sl.length - 1));
      calc.textContent = `40 resampled slopes: mean ${m.toFixed(3)}, SD ${sd.toFixed(4)} — compare SE(b₁) = ${F.seB1.toFixed(4)}`;
    }
    function render(i, fr, o) { plot.animate(C, o && o.animate, 1500, tt => draw(i, fr, tt)); }
    kit.slider(ctrl, 'x₀ (km)', 0, 16, 0.5, x0, v => { x0 = v; kit.setFrames(build(), true); });
    return { frames: build(), render };
  });
})();
