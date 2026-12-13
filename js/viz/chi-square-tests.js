/* VisualCS simulation — chi-square tests: observed table, expected counts from the margins, contribution and residual heat map, simulated null distribution vs the χ² curve, and goodness of fit to uniform and Poisson (all animated) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('chi-square-tests', function (kit) {
    const Q = VCS.chisq, Dt = VCS.dist, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Chi-square tests of association and goodness of fit on bus survey data');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    let cell = Q.OBS[2][2], O, I, S, U, P;
    function build() {
      O = Q.OBS.map(r => r.slice()); O[2][2] = cell; I = Q.independence(O); S = Q.nullSim(2000, 21, O); U = Q.gofUniform(); P = Q.gofPoisson();
      return [
        { s: 0, ph: 'obs', t: `Observed: ${I.N} passengers, 3 routes × 3 responses`, x: 'Each cell counts passengers. Row and column totals (the margins) are all that independence needs to predict the cells.' },
        { s: 1, ph: 'exp', t: 'Expected counts if satisfaction ignored the route', x: 'E = row total × column total ÷ N. Each route would then show the overall mix of satisfied, neutral and dissatisfied.' },
        { s: 2, ph: 'contrib', t: `X² = ${I.X2.toFixed(2)} with ${I.df} df (critical ${I.crit.toFixed(2)})`, x: 'Each cell contributes (O − E)²/E. Red cells have more passengers than expected, blue fewer; the bigger the square, the bigger the contribution.' },
        { s: 3, ph: 'null', t: `Null distribution: p = ${I.p < 0.001 ? I.p.toExponential(1) : I.p.toFixed(4)}`, x: 'Histogram: X² from tables simulated under independence. Curve: χ² with 4 df. The red line is the observed X² — how often does chance alone reach it?' },
        { s: 4, ph: 'unif', t: `Goodness of fit: weekday boardings vs uniform (p = ${U.p.toFixed(3)})`, x: 'If boardings were spread evenly, each day would expect the same count. Friday’s excess and Thursday’s shortfall drive X².' },
        { s: 5, ph: 'pois', t: `Goodness of fit: late buses vs Poisson(λ̂ = ${P.lam.toFixed(2)}) (p = ${P.p.toFixed(2)})`, x: 'λ is estimated from the data (costing a degree of freedom); cells with expected count below 5 are merged before computing X².', end: true }
      ];
    }
    function grid(ctx, val, fmt, color, t, x0 = 230, y0 = 70, cw = 170, rh = 70) {
      const th = plot.theme();
      Q.COLS.forEach((c, j) => plot.label(ctx, c, x0 + j * cw + cw / 2, y0 - 14, { size: 13, weight: 800, align: 'center' }));
      Q.ROWS.forEach((r, i) => plot.label(ctx, r, x0 - 16, y0 + i * rh + rh / 2 + 5, { size: 13, weight: 800, align: 'right' }));
      const n = Math.ceil(t * 9);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const x = x0 + j * cw, y = y0 + i * rh; ctx.strokeStyle = th.axis; ctx.strokeRect(x, y, cw, rh); if (i * 3 + j < n) { if (color) color(ctx, i, j, x, y, cw, rh); plot.label(ctx, fmt(i, j), x + cw / 2, y + rh / 2 + 6, { size: 16, weight: 800, align: 'center', mono: true }); } }
    }
    function bars(ctx, labels, obs, exp, t, extra) {
      const th = plot.theme(), X0 = 80, W = 860, Y0 = 330, H = 260, mx = Math.max(...obs, ...exp) * 1.1, bw = W / labels.length;
      plot.line(ctx, [[X0, Y0], [X0 + W, Y0]], th.axis, 1);
      labels.forEach((l, k) => { const x = X0 + k * bw, h = obs[k] / mx * H * Math.min(1, t * 1.3); ctx.fillStyle = VCS.rgba(BLUE, 0.55); ctx.fillRect(x + 12, Y0 - h, bw - 24, h); if (t > 0.5) { const ye = Y0 - exp[k] / mx * H; plot.line(ctx, [[x + 6, ye], [x + bw - 6, ye]], RED, 3); } plot.label(ctx, l, x + bw / 2, Y0 + 18, { size: 12, weight: 800, align: 'center' }); plot.label(ctx, `O ${obs[k]}`, x + bw / 2, Y0 - h - 8, { size: 11, weight: 800, align: 'center', color: BLUE }); if (extra) plot.label(ctx, extra(k), x + bw / 2, Y0 + 36, { size: 11, align: 'center', mono: true, color: th.muted }); });
      plot.label(ctx, 'blue bars: observed   red lines: expected', X0, 40, { size: 12, weight: 800 });
    }
    function draw(i, fr, t) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      head.innerHTML = `<span class="ht-pill b">X² = ${I.X2.toFixed(2)}, df ${I.df}</span><span class="ht-pill ${I.p < 0.05 ? 'r' : 'g'}">p = ${I.p < 0.001 ? I.p.toExponential(1) : I.p.toFixed(4)} → ${I.p < 0.05 ? 'associated' : 'no evidence'}</span><span class="ht-pill">Cramér’s V ${I.V.toFixed(3)}</span><span class="ht-pill">min E ${I.minE.toFixed(1)}</span>`;
      if (fr.ph === 'obs') {
        grid(ctx, null, (r, c) => String(O[r][c]), (ctx2, r, c, x, y, w, h) => { ctx2.fillStyle = VCS.rgba(BLUE, O[r][c] / 80 * 0.4); ctx2.fillRect(x, y, w, h); }, t);
        if (t > 0.9) { I.rs.forEach((s, r) => plot.label(ctx, `${s}`, 230 + 3 * 170 + 30, 70 + r * 70 + 41, { size: 15, weight: 800, color: PURPLE })); I.cs.forEach((s, c) => plot.label(ctx, `${s}`, 230 + c * 170 + 85, 70 + 3 * 70 + 30, { size: 15, weight: 800, align: 'center', color: PURPLE })); plot.label(ctx, `N = ${I.N}`, 230 + 3 * 170 + 30, 70 + 3 * 70 + 30, { size: 15, weight: 800, color: PURPLE }); }
        calc.textContent = `overall ${(I.cs[0] / I.N * 100).toFixed(1)}% satisfied; route 1 ${(O[0][0] / I.rs[0] * 100).toFixed(0)}%, route 3 ${(O[2][0] / I.rs[2] * 100).toFixed(0)}%`;
        return;
      }
      if (fr.ph === 'exp') { grid(ctx, null, (r, c) => I.E[r][c].toFixed(2), (ctx2, r, c, x, y, w, h) => { ctx2.fillStyle = VCS.rgba(PURPLE, 0.1); ctx2.fillRect(x, y, w, h); plot.label(ctx2, `${I.rs[r]} × ${I.cs[c]} / ${I.N}`, x + w / 2, y + 16, { size: 10, align: 'center', color: th.muted }); }, t); calc.textContent = `all expected counts ≥ 5 (smallest ${I.minE.toFixed(2)}), so the χ² approximation is reasonable`; return; }
      if (fr.ph === 'contrib') {
        const mx = Math.max(...I.contrib.flat());
        grid(ctx, null, (r, c) => `${O[r][c]} vs ${I.E[r][c].toFixed(1)}`, (ctx2, r, c, x, y, w, h) => { const v = I.contrib[r][c] / mx, sz = Math.sqrt(v) * (h - 8); ctx2.fillStyle = VCS.rgba(O[r][c] > I.E[r][c] ? RED : BLUE, 0.35); ctx2.fillRect(x + w / 2 - sz * 1.2, y + h / 2 - sz / 2, sz * 2.4, sz); plot.label(ctx2, `${I.contrib[r][c].toFixed(2)}  (r ${I.resid[r][c] > 0 ? '+' : ''}${I.resid[r][c].toFixed(2)})`, x + w / 2, y + h - 6, { size: 10, align: 'center', mono: true, color: Math.abs(I.resid[r][c]) > 2 ? RED : th.muted, weight: 800 }); }, t);
        calc.textContent = `X² = ${I.contrib.flat().map(x => x.toFixed(2)).join(' + ')} = ${I.X2.toFixed(2)} · |residual| > 2 marks the cells driving the association`;
        return;
      }
      if (fr.ph === 'null') {
        const lo = 0, hi = Math.max(25, I.X2 + 3), X0 = 60, W = 880, Y0 = 350, H = 290, bins = 40, w = (hi - lo) / bins, cnt = new Array(bins).fill(0);
        S.xs.forEach(x => { const b = Math.floor((x - lo) / w); if (b >= 0 && b < bins) cnt[b]++; });
        const dens = cnt.map(c => c / S.xs.length / w), mx = Math.max(...dens, 0.19), X = v => X0 + (v - lo) / (hi - lo) * W, Y = v => Y0 - v / mx * H;
        plot.line(ctx, [[X0, Y0], [X0 + W, Y0]], th.axis, 1); for (let v = 0; v <= hi; v += 5) plot.label(ctx, String(v), X(v), Y0 + 16, { size: 10, align: 'center', color: th.muted });
        dens.forEach((d, b) => { const h = d / mx * H * Math.min(1, t * 1.3); ctx.fillStyle = VCS.rgba(lo + (b + 1) * w > I.X2 ? RED : GREY, 0.5); ctx.fillRect(X(lo + b * w) + 1, Y0 - h, W / bins - 2, h); });
        if (t > 0.5) { const pts = []; for (let x = 0.05; x <= hi; x += 0.1) pts.push([X(x), Y(Dt.chi2.pdf(x, I.df))]); plot.line(ctx, pts, th.text, 2.2); }
        plot.line(ctx, [[X(I.X2), 40], [X(I.X2), Y0]], RED, 2.6); plot.label(ctx, `observed ${I.X2.toFixed(2)}`, X(I.X2) - 6, 52, { size: 12, weight: 800, align: 'right', color: RED });
        plot.line(ctx, [[X(I.crit), 70], [X(I.crit), Y0]], AMBER, 1.6, [5, 4]); plot.label(ctx, `5% critical ${I.crit.toFixed(2)}`, X(I.crit) + 6, 82, { size: 11, weight: 800, color: AMBER });
        calc.textContent = `simulated P(X² ≥ observed) = ${S.pSim.toFixed(4)} from ${S.xs.length} tables; χ²₄ curve gives ${I.p < 0.001 ? I.p.toExponential(2) : I.p.toFixed(4)}`;
        return;
      }
      if (fr.ph === 'unif') { bars(ctx, Q.DAYS, U.O, U.E, t, k => `${U.contrib[k].toFixed(2)}`); calc.textContent = `X² = ${U.contrib.map(x => x.toFixed(2)).join(' + ')} = ${U.X2.toFixed(2)} > ${U.crit.toFixed(2)} (df 4) → not uniform at 5%`; return; }
      bars(ctx, P.cells.map(c => c.lab), P.cells.map(c => c.o), P.cells.map(c => c.e), t, k => `E ${P.cells[k].e.toFixed(2)}`);
      plot.label(ctx, `before merging, the last cells expected ${P.raw.slice(-2).map(c => c.e.toFixed(2)).join(' and ')} (< 5)`, 80, 62, { size: 11, color: th.muted });
      calc.textContent = `λ̂ = ${P.lam.toFixed(3)} · X² = ${P.X2.toFixed(2)}, df = ${P.cells.length} − 1 − 1 = ${P.df}, critical ${P.crit.toFixed(2)} → ${P.p < 0.05 ? 'reject' : 'consistent with'} Poisson`;
    }
    function render(i, fr, o) { plot.animate(C, o && o.animate, 1400, tt => draw(i, fr, tt)); }
    kit.slider(ctrl, 'Route 3 dissatisfied', 10, 60, 1, cell, v => { cell = v; kit.setFrames(build(), true); });
    return { frames: build(), render };
  });
})();
