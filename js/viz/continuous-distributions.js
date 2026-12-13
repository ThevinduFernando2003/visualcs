/* VisualCS simulation — continuous distributions: a Poisson process of arrivals, exponential gaps, gamma k-th arrival times, chi-square from squared normals and F from variance ratios, each histogram against its exact pdf (all animated) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('continuous-distributions', function (kit) {
    const Cd = VCS.cdist, Dt = VCS.dist, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Continuous distributions built from their mechanisms and compared with their densities');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed';
    let l = 2, k = 3, df = 4, E, G, X2, F, arr;
    const S = Cd.SC;
    function build() {
      E = Cd.sim('exp', { l }); G = Cd.sim('gamma', { k, l }); X2 = Cd.sim('chi2', { k: df }); F = Cd.sim('f', { n1: S.n1, n2: S.n2 }); arr = Cd.arrivals(l, 10);
      return [
        { s: 0, ph: 'proc', t: `Passengers arriving at λ = ${l} per minute`, x: 'A Poisson process: arrivals are independent and the rate never changes. Over 10 minutes we expect 10λ arrivals; the gaps between ticks are what we study next.' },
        { s: 1, ph: 'exp', t: `Exponential gaps: mean 1/λ = ${(1 / l).toFixed(2)} min`, x: '3,000 simulated gaps (bars) against f(x) = λe^(−λx). Short gaps are most common, but long ones happen.' },
        { s: 2, ph: 'gamma', t: `Gamma(${k}, ${l}): time to the ${k}th passenger`, x: 'Adding k independent exponential gaps gives the gamma (Erlang) time. As k grows it becomes more symmetric.' },
        { s: 3, ph: 'chi', t: `χ²${df === 1 ? '₁' : ''} with ${df} degrees of freedom`, x: 'Draw k standard normal numbers, square them and add: the result follows χ²ₖ, with mean k and variance 2k. The red line is the 95th percentile used in tests.' },
        { s: 4, ph: 'f', t: `F(${S.n1 - 1}, ${S.n2 - 1}) from two machines’ sample variances`, x: 'Both machines have the same true variance. The ratio of their sample variances (samples of 6 and 11) follows F(5, 10); about 5% of ratios exceed the critical value even though nothing is different.' },
        { s: 5, ph: 'family', t: 'The family tree', x: 'Exponential = Gamma(1, λ); χ²ₖ = Gamma(k/2, ½); F = ratio of χ²s. Mean and variance from the formulas next to the simulations.', end: true }
      ];
    }
    function hist(ctx, xs, pdf, lo, hi, col, t, crit) {
      const th = plot.theme(), X0 = 60, W = 880, Y0 = 350, H = 290, bins = 40, w = (hi - lo) / bins, cnt = new Array(bins).fill(0);
      xs.forEach(x => { const b = Math.floor((x - lo) / w); if (b >= 0 && b < bins) cnt[b]++; });
      const dens = cnt.map(c => c / xs.length / w), pts = []; for (let x = lo + 1e-6; x <= hi; x += (hi - lo) / 300) pts.push([x, pdf(x)]);
      const mx = Math.max(...dens, ...pts.map(p => p[1]).filter(Number.isFinite)) * 1.05, X = x => X0 + (x - lo) / (hi - lo) * W, Y = v => Y0 - v / mx * H;
      plot.line(ctx, [[X0, Y0], [X0 + W, Y0]], th.axis, 1);
      dens.forEach((d, b) => { const h = d / mx * H * Math.min(1, t * 1.3); ctx.fillStyle = VCS.rgba(col, 0.45); ctx.fillRect(X(lo + b * w) + 1, Y0 - h, W / bins - 2, h); });
      if (t > 0.5) plot.line(ctx, pts.map(([x, v]) => [X(x), Y(Math.min(v, mx))]), th.text, 2.4);
      for (let q = 0; q <= 5; q++) { const v = lo + q * (hi - lo) / 5; plot.label(ctx, (+v.toFixed(2)).toString(), X(v), Y0 + 16, { size: 10, align: 'center', color: th.muted }); }
      if (crit != null) { plot.line(ctx, [[X(crit), 40], [X(crit), Y0]], RED, 2, [6, 4]); plot.label(ctx, `95th pct ${crit.toFixed(2)}`, X(crit) + 6, 52, { size: 12, weight: 800, color: RED }); }
    }
    const mv = s => `simulated mean ${s.mean.toFixed(3)}, variance ${s.v.toFixed(3)}`;
    function draw(i, fr, t) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      head.innerHTML = `<span class="ht-pill b">λ = ${l}/min</span><span class="ht-pill">gamma k = ${k}</span><span class="ht-pill">χ² df = ${df}</span><span class="ht-pill g">F(${S.n1 - 1}, ${S.n2 - 1}) 95% = ${Dt.f.inv(0.95, S.n1 - 1, S.n2 - 1).toFixed(2)}</span>`;
      if (fr.ph === 'proc') {
        const X0 = 50, W = 900, X = m => X0 + m / 10 * W, n = arr.filter(a => a <= t * 10).length;
        plot.line(ctx, [[X0, 200], [X0 + W, 200]], th.text, 2);
        for (let m = 0; m <= 10; m++) { plot.line(ctx, [[X(m), 194], [X(m), 206]], th.text, 1.5); plot.label(ctx, `${m}`, X(m), 226, { size: 11, align: 'center', color: th.muted }); }
        arr.slice(0, n).forEach((a, j) => { ctx.save(); ctx.fillStyle = j % k === k - 1 ? PURPLE : BLUE; ctx.beginPath(); ctx.arc(X(a), 200, 7, 0, 7); ctx.fill(); ctx.restore(); if (j) { const g = a - arr[j - 1]; if (j < 30) plot.label(ctx, g.toFixed(2), (X(a) + X(arr[j - 1])) / 2, 170 - (j % 2) * 18, { size: 9, align: 'center', mono: true, color: AMBER }); } });
        plot.label(ctx, `${n} arrivals so far (expected ${(l * 10 * Math.min(1, t)).toFixed(1)}) · amber numbers are the gaps · purple marks every ${k}th arrival`, X0, 290, { size: 12, weight: 800 });
        plot.label(ctx, 'minutes', X0 + W, 250, { size: 11, align: 'right', color: th.muted });
        calc.textContent = `count in 10 minutes ~ Poisson(${10 * l}); gaps ~ Exponential(${l}); time to ${k}th ~ Gamma(${k}, ${l})`;
        return;
      }
      if (fr.ph === 'exp') { hist(ctx, E.xs, x => Cd.PDF.exp(x, l), 0, 4 / l, BLUE, t); calc.textContent = `${mv(E)} · exact 1/λ = ${(1 / l).toFixed(3)}, 1/λ² = ${(1 / l / l).toFixed(3)} · P(X > 1) = e^(−${l}) = ${Math.exp(-l).toFixed(4)}`; return; }
      if (fr.ph === 'gamma') { hist(ctx, G.xs, x => Cd.PDF.gamma(x, k, l), 0, (k + 4 * Math.sqrt(k)) / l, PURPLE, t); calc.textContent = `${mv(G)} · exact k/λ = ${(k / l).toFixed(3)}, k/λ² = ${(k / l / l).toFixed(3)}`; return; }
      if (fr.ph === 'chi') { hist(ctx, X2.xs, x => Cd.PDF.chi2(x, df), 0, df + 5 * Math.sqrt(2 * df), AMBER, t, Dt.chi2.inv(0.95, df)); calc.textContent = `${mv(X2)} · exact k = ${df}, 2k = ${2 * df} · ${(X2.xs.filter(x => x > Dt.chi2.inv(0.95, df)).length / X2.runs * 100).toFixed(1)}% above the 95th percentile`; return; }
      if (fr.ph === 'f') { const cr = Dt.f.inv(0.95, S.n1 - 1, S.n2 - 1); hist(ctx, F.xs, x => Cd.PDF.f(x, S.n1 - 1, S.n2 - 1), 0, 6, GREEN, t, cr); calc.textContent = `${mv(F)} · exact mean 10/8 = 1.25 · ${(F.xs.filter(x => x > cr).length / F.runs * 100).toFixed(1)}% of ratios exceed ${cr.toFixed(2)}`; return; }
      const rows = [['Distribution', 'Built from', 'Mean (exact)', 'Mean (sim.)', 'Variance (exact)', 'Variance (sim.)'], [`Exp(${l})`, 'gap between arrivals', (1 / l).toFixed(3), E.mean.toFixed(3), (1 / l / l).toFixed(3), E.v.toFixed(3)], [`Gamma(${k}, ${l})`, `sum of ${k} gaps`, (k / l).toFixed(3), G.mean.toFixed(3), (k / l / l).toFixed(3), G.v.toFixed(3)], [`χ²(${df})`, `sum of ${df} squared normals`, String(df), X2.mean.toFixed(3), String(2 * df), X2.v.toFixed(3)], [`F(${S.n1 - 1}, ${S.n2 - 1})`, 'ratio of sample variances', '1.250', F.mean.toFixed(3), Cd.MOM.f(S.n1 - 1, S.n2 - 1)[1].toFixed(3), F.v.toFixed(3)]];
      rows.slice(0, Math.ceil(t * rows.length)).forEach((rw, q) => rw.forEach((c, j) => plot.label(ctx, c, [20, 170, 420, 560, 700, 850][j], 60 + q * 56, { size: q ? 13 : 12, weight: q && j ? 600 : 800, mono: q && j > 1, color: q ? th.text : PURPLE })));
      calc.textContent = 'Exp(λ) = Gamma(1, λ) · χ²ₖ = Gamma(k/2, ½) · F = (χ²₁/d₁)/(χ²₂/d₂)';
    }
    function render(i, fr, o) { plot.animate(C, o && o.animate, 1400, tt => draw(i, fr, tt)); }
    kit.slider(ctrl, 'λ (per minute)', 0.5, 5, 0.5, l, v => { l = v; kit.setFrames(build(), true); });
    kit.slider(ctrl, 'gamma k', 1, 10, 1, k, v => { k = v; kit.setFrames(build(), true); });
    kit.slider(ctrl, 'χ² df', 1, 20, 1, df, v => { df = v; kit.setFrames(build(), true); });
    return { frames: build(), render };
  });
})();
