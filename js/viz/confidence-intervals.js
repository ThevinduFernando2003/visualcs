/* VisualCS simulation — confidence intervals: building a t interval, 100 repeated intervals with misses, width vs n and level, Wald vs Wilson coverage, the asymmetric variance interval and a two-route comparison (all animated) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('confidence-intervals', function (kit) {
    const Ci = VCS.ci, Dt = VCS.dist, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Confidence intervals built from samples and checked by repeated sampling');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    let n = 12, level = 0.95, M, COV, P;
    function build() {
      M = Ci.meanCI(Ci.SAMPLE, level); COV = Ci.coverage('mean', n, level); P = Ci.propCI(117, 150, level);
      const hits = COV.filter(c => c.hit).length;
      return [
        { s: 0, ph: 'one', t: `One sample of 12 journeys → ${Math.round(level * 100)}% interval [${M.lo.toFixed(2)}, ${M.hi.toFixed(2)}]`, x: 'Dots are the twelve journey times. The mean ± t × standard error gives the interval; σ is unknown, so the t distribution with 11 degrees of freedom supplies the critical value.' },
        { s: 1, ph: 'cov', t: `100 samples of size ${n}: ${hits} intervals contain μ = 24`, x: 'Each horizontal line is one sample’s interval. Red ones missed the true mean (the dashed line). The confidence level is this long-run hit rate.' },
        { s: 2, ph: 'width', t: 'How width depends on n and the confidence level', x: 'Width = 2 × critical value × s/√n. Quadrupling n halves the width; raising confidence widens it; small n also pays a t penalty.' },
        { s: 3, ph: 'prop', t: 'Proportions: Wald vs Wilson', x: 'For the on-time rate (117/150) both intervals agree. For small samples the Wald interval misses far more often than 5%; Wilson keeps its promise.' },
        { s: 4, ph: 'var', t: 'Interval for σ² from the χ² distribution', x: 'Because χ²₁₁ is skewed, the interval for the variance is lopsided: it stretches much further above s² than below.' },
        { s: 5, ph: 'diff', t: 'Is route 1 slower than route 2?', x: 'The Welch interval for the difference of means. If it excludes 0, the difference is significant at this level.', end: true }
      ];
    }
    function axis(ctx, lo, hi, X0, W, y, step) { const th = plot.theme(); plot.line(ctx, [[X0, y], [X0 + W, y]], th.axis, 1); for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) plot.label(ctx, String(+v.toFixed(2)), X0 + (v - lo) / (hi - lo) * W, y + 16, { size: 10, align: 'center', color: th.muted }); }
    function draw(i, fr, t) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), hits = COV.filter(c => c.hit).length;
      head.innerHTML = `<span class="ht-pill">level ${Math.round(level * 100)}% · n = ${n}</span><span class="ht-pill b">t-interval [${M.lo.toFixed(2)}, ${M.hi.toFixed(2)}]</span><span class="ht-pill ${Math.abs(hits - level * 100) <= 4 ? 'g' : 'r'}">coverage ${hits}/100</span><span class="ht-pill">p̂ = ${P.p.toFixed(3)}</span>`;
      if (fr.ph === 'one') {
        const lo = 15, hi = 35, X0 = 60, W = 880, X = v => X0 + (v - lo) / (hi - lo) * W; axis(ctx, lo, hi, X0, W, 300, 5);
        const k = Math.ceil(t * 2 * Ci.SAMPLE.length);
        Ci.SAMPLE.slice(0, k).forEach((x, j) => { ctx.save(); ctx.fillStyle = BLUE; ctx.beginPath(); ctx.arc(X(x), 270 - (j % 3) * 14, 7, 0, 7); ctx.fill(); ctx.restore(); });
        if (t > 0.5) { plot.line(ctx, [[X(M.m), 120], [X(M.m), 300]], PURPLE, 2.5); plot.label(ctx, `x̄ = ${M.m.toFixed(2)}`, X(M.m), 112, { size: 13, weight: 800, align: 'center', color: PURPLE }); }
        if (t > 0.75) { ctx.fillStyle = VCS.rgba(GREEN, 0.2); ctx.fillRect(X(M.lo), 150, X(M.hi) - X(M.lo), 40); ctx.strokeStyle = GREEN; ctx.lineWidth = 2; ctx.strokeRect(X(M.lo), 150, X(M.hi) - X(M.lo), 40); plot.label(ctx, `[${M.lo.toFixed(2)}, ${M.hi.toFixed(2)}]`, X(M.m), 176, { size: 14, weight: 800, align: 'center', color: GREEN }); }
        plot.label(ctx, `s = ${M.s.toFixed(2)}, SE = s/√12 = ${M.se.toFixed(3)}, t(${(1 - (1 - level) / 2).toFixed(3)}, 11) = ${M.crit.toFixed(3)}, margin = ${(M.crit * M.se).toFixed(2)}`, 60, 360, { size: 13, weight: 800, mono: true });
        calc.textContent = `${M.m.toFixed(2)} ± ${M.crit.toFixed(3)} × ${M.se.toFixed(3)} — minutes`;
        return;
      }
      if (fr.ph === 'cov') {
        const lo = 14, hi = 34, X0 = 60, W = 880, X = v => X0 + (v - lo) / (hi - lo) * W, k = Math.ceil(t * COV.length);
        plot.line(ctx, [[X(24), 10], [X(24), 372]], th.text, 1.5, [5, 4]); plot.label(ctx, 'μ = 24', X(24) + 4, 20, { size: 11, weight: 800 });
        COV.slice(0, k).forEach((c, j) => { const y = 14 + j * 3.55; plot.line(ctx, [[X(Math.max(lo, c.lo)), y], [X(Math.min(hi, c.hi)), y]], c.hit ? VCS.rgba(BLUE, 0.7) : RED, c.hit ? 1.6 : 2.6); });
        axis(ctx, lo, hi, X0, W, 378, 2);
        calc.textContent = `${COV.slice(0, k).filter(c => c.hit).length} of ${k} so far contain μ — expected about ${Math.round(level * 100)}%`;
        return;
      }
      if (fr.ph === 'width') {
        const X0 = 70, W = 860, Y0 = 350, H = 300, ns = [3, 5, 8, 12, 20, 30, 50, 80, 120], s = 5, lvls = [0.9, 0.95, 0.99], mx = 2 * Dt.t.inv(0.995, 2) * s / Math.sqrt(3), X = k => X0 + k / (ns.length - 1) * W, Y = w => Y0 - Math.min(w, 30) / 30 * H;
        plot.line(ctx, [[X0, Y0], [X0 + W, Y0]], th.axis, 1); ns.forEach((m, k) => plot.label(ctx, `n=${m}`, X(k), Y0 + 16, { size: 10, align: 'center', color: th.muted })); [0, 10, 20, 30].forEach(w => plot.label(ctx, String(w), X0 - 8, Y(w) + 4, { size: 10, align: 'right', color: th.muted }));
        lvls.forEach((lv, q) => { const col = [GREEN, BLUE, RED][q], pts = ns.slice(0, Math.ceil(t * ns.length)).map((m, k) => [X(k), Y(2 * Dt.t.inv(1 - (1 - lv) / 2, m - 1) * s / Math.sqrt(m))]); plot.line(ctx, pts, col, lv === level ? 3 : 1.6); if (pts.length) plot.label(ctx, `${Math.round(lv * 100)}%`, pts[pts.length - 1][0] + 6, pts[pts.length - 1][1] - 4, { size: 11, weight: 800, color: col }); });
        plot.label(ctx, 'interval width (minutes) for s = 5; above 30 clipped', X0, 30, { size: 12, weight: 800 }); void mx;
        calc.textContent = `n = 12: width ${(2 * Dt.t.inv(1 - (1 - level) / 2, 11) * 5 / Math.sqrt(12)).toFixed(2)}; n = 48: ${(2 * Dt.t.inv(1 - (1 - level) / 2, 47) * 5 / Math.sqrt(48)).toFixed(2)} — four times the data, about half the width`;
        return;
      }
      if (fr.ph === 'prop') {
        const ns = [10, 20, 40, 80, 150], X0 = 120, W = 760, bw = W / ns.length;
        plot.label(ctx, `on-time rate 117/150: Wald [${P.wald.map(x => x.toFixed(3)).join(', ')}]  Wilson [${P.wilson.map(x => x.toFixed(3)).join(', ')}]`, 30, 30, { size: 13, weight: 800 });
        plot.label(ctx, `coverage of ${Math.round(level * 100)}% intervals over 1,000 samples (true p = 0.78)`, 30, 56, { size: 12, color: th.muted });
        const Y0 = 350, H = 260, Y = v => Y0 - (v - 0.8) / 0.2 * H;
        plot.line(ctx, [[X0, Y(level)], [X0 + W, Y(level)]], th.text, 1.2, [5, 4]); plot.label(ctx, `${Math.round(level * 100)}% target`, X0 + W + 4, Y(level) + 4, { size: 11, weight: 800 });
        [0.8, 0.85, 0.9, 0.95, 1].forEach(v => plot.label(ctx, v.toFixed(2), X0 - 8, Y(v) + 4, { size: 10, align: 'right', color: th.muted }));
        ns.slice(0, Math.ceil(t * ns.length)).forEach((m, k) => { const c = Ci.coverage('prop', m, level, 1000, 3), w = c.filter(x => x.hitW).length / 1000, s = c.filter(x => x.hitS).length / 1000, x = X0 + k * bw; ctx.fillStyle = VCS.rgba(RED, 0.55); ctx.fillRect(x + 10, Y(w), bw / 2 - 14, Y0 - Y(w)); ctx.fillStyle = VCS.rgba(GREEN, 0.55); ctx.fillRect(x + bw / 2, Y(s), bw / 2 - 14, Y0 - Y(s)); plot.label(ctx, `n=${m}`, x + bw / 2, Y0 + 16, { size: 11, align: 'center' }); plot.label(ctx, w.toFixed(3), x + bw / 4 + 2, Y(w) - 4, { size: 9, align: 'center', mono: true, color: RED }); plot.label(ctx, s.toFixed(3), x + 3 * bw / 4 - 7, Y(s) - 4, { size: 9, align: 'center', mono: true, color: GREEN }); });
        plot.label(ctx, 'red: Wald   green: Wilson', X0, 90, { size: 12, weight: 800 });
        calc.textContent = 'Wald’s coverage falls short for small n; Wilson stays close to the promised level';
        return;
      }
      if (fr.ph === 'var') {
        const V = Ci.varCI(Ci.SAMPLE, level), X0 = 60, W = 880, lo = 0, hi = 60, X = v => X0 + (v - lo) / (hi - lo) * W;
        const pts = []; for (let x = 0.05; x <= 40; x += 0.2) pts.push([x, Dt.chi2.pdf(x, 11)]); const pm = Math.max(...pts.map(p => p[1]));
        plot.label(ctx, 'χ²₁₁ density (x = 11 s²/σ²)', 60, 30, { size: 12, weight: 800, color: AMBER });
        const sx = v => X0 + v / 40 * 400; plot.line(ctx, pts.map(([x, y]) => [sx(x), 180 - y / pm * 130]), AMBER, 2.4);
        [V.chiLo, V.chiHi].forEach(c => { plot.line(ctx, [[sx(c), 50], [sx(c), 180]], RED, 1.6, [4, 3]); plot.label(ctx, c.toFixed(2), sx(c), 196, { size: 11, weight: 800, align: 'center', color: RED }); });
        axis(ctx, lo, hi, X0, W, 330, 10);
        if (t > 0.4) { ctx.fillStyle = VCS.rgba(GREEN, 0.2); ctx.fillRect(X(V.lo), 260, X(Math.min(hi, V.hi)) - X(V.lo), 50); ctx.strokeStyle = GREEN; ctx.strokeRect(X(V.lo), 260, X(Math.min(hi, V.hi)) - X(V.lo), 50); plot.line(ctx, [[X(V.s2), 250], [X(V.s2), 320]], PURPLE, 3); plot.label(ctx, `s² = ${V.s2.toFixed(2)}`, X(V.s2), 244, { size: 12, weight: 800, align: 'center', color: PURPLE }); plot.label(ctx, `σ² ∈ [${V.lo.toFixed(2)}, ${V.hi.toFixed(2)}]`, X(V.lo) + 6, 290, { size: 13, weight: 800, color: GREEN }); }
        calc.textContent = `σ ∈ [${V.sdLo.toFixed(2)}, ${V.sdHi.toFixed(2)}] minutes · below s² by ${(V.s2 - V.lo).toFixed(2)}, above by ${(V.hi - V.s2).toFixed(2)}`;
        return;
      }
      const Df = Ci.diffCI(Ci.SAMPLE, Ci.SAMPLE2, level), lo = 15, hi = 33, X0 = 60, W = 880, X = v => X0 + (v - lo) / (hi - lo) * W;
      [[Ci.SAMPLE, BLUE, 'route 1', 80], [Ci.SAMPLE2, AMBER, 'route 2', 160]].forEach(([s, col, nm, y]) => { plot.label(ctx, nm, 20, y + 4, { size: 12, weight: 800, color: col }); s.forEach(x => { ctx.save(); ctx.fillStyle = VCS.rgba(col, 0.8); ctx.beginPath(); ctx.arc(X(x), y, 6, 0, 7); ctx.fill(); ctx.restore(); }); const m = Ci.mean(s); plot.line(ctx, [[X(m), y - 18], [X(m), y + 18]], col, 3); });
      axis(ctx, lo, hi, X0, W, 200, 2);
      const dlo = -2, dhi = 9, DX = v => X0 + (v - dlo) / (dhi - dlo) * W; plot.line(ctx, [[DX(dlo), 320], [DX(dhi), 320]], th.axis, 1); for (let v = dlo; v <= dhi; v++) plot.label(ctx, String(v), DX(v), 336, { size: 10, align: 'center', color: th.muted });
      plot.line(ctx, [[DX(0), 250], [DX(0), 320]], RED, 2, [5, 4]); plot.label(ctx, '0 = no difference', DX(0) + 4, 262, { size: 11, weight: 800, color: RED });
      if (t > 0.4) { ctx.fillStyle = VCS.rgba(GREEN, 0.25); ctx.fillRect(DX(Df.lo), 280, DX(Df.hi) - DX(Df.lo), 30); plot.label(ctx, `μ₁ − μ₂ ∈ [${Df.lo.toFixed(2)}, ${Df.hi.toFixed(2)}]`, DX(Df.d), 300, { size: 13, weight: 800, align: 'center' }); }
      calc.textContent = `difference ${Df.d.toFixed(2)} min, Welch df ${Df.df.toFixed(1)}, t = ${Df.t.toFixed(3)} — ${Df.lo > 0 ? 'interval excludes 0: route 1 is significantly slower' : 'interval includes 0: no significant difference at this level'}`;
    }
    function render(i, fr, o) { plot.animate(C, o && o.animate, fr.ph === 'cov' ? 1800 : 1400, tt => draw(i, fr, tt)); }
    kit.slider(ctrl, 'sample size n (coverage)', 3, 60, 1, n, v => { n = v; kit.setFrames(build(), true); });
    kit.slider(ctrl, 'confidence level', 0.8, 0.99, 0.01, level, v => { level = +v.toFixed(2); kit.setFrames(build(), true); }, v => Math.round(v * 100) + '%');
    return { frames: build(), render };
  });
})();
