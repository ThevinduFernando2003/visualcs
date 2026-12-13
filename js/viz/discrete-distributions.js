/* VisualCS simulation — discrete distributions: Bernoulli trials, simulated geometric and negative binomial waiting times, urn draws without replacement (hypergeometric vs binomial), memorylessness and a summary (all animated) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('discrete-distributions', function (kit) {
    const Dd = VCS.ddist, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Simulated discrete distributions compared with their exact probability mass functions');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    let p = 0.1, r = 3, G, NB, HY, trials;
    const S = Dd.SC;
    function build() {
      G = Dd.simulate('geom', { p }); NB = Dd.simulate('negbin', { r, p }); HY = Dd.simulate('hyper', S);
      const rand = Dd.rng(3); trials = Array.from({ length: 80 }, () => rand() < p);
      return [
        { s: 0, ph: 'trials', t: `Bernoulli trials with p = ${p}`, x: 'Each square is one ticket: red means faulty. The geometric variable is the position of the first red square; the negative binomial is the position of the r-th.' },
        { s: 1, ph: 'geom', t: `Geometric: trials until the first fault (mean 1/p = ${(1 / p).toFixed(1)})`, x: '2,000 simulated inspectors. Bars are their results; dots are the exact pmf (1 − p)ˣ⁻¹p.' },
        { s: 2, ph: 'negbin', t: `Negative binomial: until the ${r}${r === 1 ? 'st' : r === 2 ? 'nd' : r === 3 ? 'rd' : 'th'} fault (mean r/p = ${(r / p).toFixed(1)})`, x: 'Waiting for r faults is r geometric waits in a row, so the mean is r/p and the shape becomes more symmetric as r grows.' },
        { s: 3, ph: 'hyper', t: `Hypergeometric: ${S.n} drawn from ${S.N} with ${S.K} faulty`, x: 'Draws without replacement change what is left in the box. Compare the hypergeometric pmf (dots) with the binomial (crosses) that would apply if each ticket were put back.' },
        { s: 4, ph: 'memory', t: 'Memorylessness of the geometric', x: 'Among inspectors who already scanned 5 good tickets, the chance of needing more than t further scans equals the original chance of needing more than t.' },
        { s: 5, ph: 'table', t: 'Summary', x: 'Means and variances from the formulas next to the simulated values.', end: true }
      ];
    }
    function hist(ctx, sim, pmf, lo, hi, col, extra) {
      const th = plot.theme(), X0 = 60, W = 900, Y0 = 350, H = 300, n = hi - lo + 1, bw = W / n;
      const vals = []; for (let x = lo; x <= hi; x++) vals.push([x, (sim.freq[x] || 0) / sim.runs, pmf(x)]);
      const mx = Math.max(...vals.map(v => Math.max(v[1], v[2], extra ? extra(v[0]) : 0)));
      plot.line(ctx, [[X0, Y0], [X0 + W, Y0]], th.axis, 1);
      return t => {
        vals.forEach(([x, f, pm], k) => {
          const xx = X0 + k * bw, h = f / mx * H * Math.min(1, t * 1.3); ctx.fillStyle = VCS.rgba(col, 0.45); ctx.fillRect(xx + 1, Y0 - h, bw - 2, h);
          if (t > 0.6) { ctx.save(); ctx.fillStyle = th.text; ctx.beginPath(); ctx.arc(xx + bw / 2, Y0 - pm / mx * H, 3.5, 0, 7); ctx.fill(); ctx.restore(); if (extra) plot.label(ctx, '×', xx + bw / 2, Y0 - extra(x) / mx * H + 4, { size: 13, weight: 800, align: 'center', color: RED }); }
          if (n <= 30 || k % Math.ceil(n / 25) === 0) plot.label(ctx, String(x), xx + bw / 2, Y0 + 15, { size: 10, align: 'center', color: th.muted });
        });
        plot.label(ctx, `max probability ${mx.toFixed(3)}`, X0, 40, { size: 11, color: th.muted });
      };
    }
    function draw(i, fr, t) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      head.innerHTML = `<span class="ht-pill">p = ${p} · r = ${r}</span><span class="ht-pill b">geometric mean ${G.mean.toFixed(2)} (1/p = ${(1 / p).toFixed(2)})</span><span class="ht-pill">neg. binomial ${NB.mean.toFixed(2)} (r/p = ${(r / p).toFixed(2)})</span><span class="ht-pill g">hypergeometric ${HY.mean.toFixed(3)} (1.2)</span>`;
      if (fr.ph === 'trials') {
        const n = Math.ceil(t * trials.length); let succ = 0, firstAt = -1, rAt = -1;
        trials.slice(0, n).forEach((s, k) => { const x = 30 + (k % 20) * 47, y = 50 + Math.floor(k / 20) * 70; if (s) { succ++; if (succ === 1) firstAt = k; if (succ === r) rAt = k; } ctx.fillStyle = s ? VCS.rgba(RED, 0.8) : VCS.rgba(GREEN, 0.25); ctx.fillRect(x, y, 40, 40); plot.label(ctx, String(k + 1), x + 20, y + 25, { size: 11, weight: 800, align: 'center', color: s ? '#fff' : th.text }); if (k === firstAt) plot.label(ctx, '1st', x + 20, y - 6, { size: 10, weight: 800, align: 'center', color: PURPLE }); if (k === rAt && r > 1) plot.label(ctx, `${r}th`, x + 20, y - 6, { size: 10, weight: 800, align: 'center', color: AMBER }); });
        calc.textContent = `first fault at trial ${firstAt + 1 || '—'} (one geometric draw); fault number ${r} at trial ${rAt + 1 || '—'} (one negative binomial draw)`;
        return;
      }
      if (fr.ph === 'geom') { hist(ctx, G, x => Dd.PMF.geom(x, p), 1, Math.min(60, Math.ceil(4.5 / p)), BLUE)(t); calc.textContent = `simulated mean ${G.mean.toFixed(2)}, variance ${G.v.toFixed(1)} · exact 1/p = ${(1 / p).toFixed(2)}, (1 − p)/p² = ${((1 - p) / p / p).toFixed(1)}`; return; }
      if (fr.ph === 'negbin') { hist(ctx, NB, x => Dd.PMF.negbin(x, r, p), r, Math.min(r + 90, Math.ceil((r + 4 * Math.sqrt(r * (1 - p))) / p)), PURPLE)(t); calc.textContent = `simulated mean ${NB.mean.toFixed(2)}, variance ${NB.v.toFixed(0)} · exact r/p = ${(r / p).toFixed(2)}, r(1 − p)/p² = ${(r * (1 - p) / p / p).toFixed(0)}`; return; }
      if (fr.ph === 'hyper') {
        // urn
        const rand = Dd.rng(9), order = Array.from({ length: S.N }, (_, k) => k); for (let k = 0; k < S.n; k++) { const j = k + Math.floor(rand() * (S.N - k)); [order[k], order[j]] = [order[j], order[k]]; }
        const drawn = new Set(order.slice(0, Math.ceil(Math.min(1, t * 2) * S.n)));
        for (let k = 0; k < S.N; k++) { const x = 40 + (k % 10) * 26, y = 60 + Math.floor(k / 10) * 26, bad = k < S.K, dr = drawn.has(k); ctx.save(); ctx.beginPath(); ctx.arc(x, y, 10, 0, 7); ctx.fillStyle = bad ? VCS.rgba(RED, dr ? 0.9 : 0.35) : VCS.rgba(GREEN, dr ? 0.8 : 0.2); ctx.fill(); if (dr) { ctx.strokeStyle = th.text; ctx.lineWidth = 2; ctx.stroke(); } ctx.restore(); }
        plot.label(ctx, `drawn: ${[...drawn].filter(k => k < S.K).length} faulty of ${drawn.size}`, 30, 210, { size: 13, weight: 800 });
        const X0 = 380, W = 580, Y0 = 340, H = 270, xs = [0, 1, 2, 3, 4, 5], bw = W / xs.length, mx = 0.45;
        plot.line(ctx, [[X0, Y0], [X0 + W, Y0]], th.axis, 1);
        xs.forEach((x, k) => { const f = (HY.freq[x] || 0) / HY.runs, xx = X0 + k * bw, h = f / mx * H * Math.min(1, t * 1.3); ctx.fillStyle = VCS.rgba(AMBER, 0.5); ctx.fillRect(xx + 4, Y0 - h, bw - 8, h); if (t > 0.6) { ctx.save(); ctx.fillStyle = th.text; ctx.beginPath(); ctx.arc(xx + bw / 2, Y0 - Dd.PMF.hyper(x, S.N, S.K, S.n) / mx * H, 4.5, 0, 7); ctx.fill(); ctx.restore(); plot.label(ctx, '×', xx + bw / 2, Y0 - Dd.PMF.binom(x, S.n, S.K / S.N) / mx * H + 5, { size: 16, weight: 800, align: 'center', color: RED }); } plot.label(ctx, String(x), xx + bw / 2, Y0 + 16, { size: 12, align: 'center' }); });
        plot.label(ctx, '● hypergeometric   × binomial (with replacement)', X0, 56, { size: 12, weight: 800 });
        calc.textContent = `variance: hypergeometric ${Dd.MOM.hyper(S.N, S.K, S.n)[1].toFixed(3)} vs binomial ${Dd.MOM.binom(S.n, S.K / S.N)[1].toFixed(3)} — smaller by (N − n)/(N − 1) = ${(40 / 49).toFixed(3)}; simulated ${HY.v.toFixed(3)}`;
        return;
      }
      if (fr.ph === 'memory') {
        const s0 = 5, ts = Array.from({ length: 15 }, (_, k) => k + 1), X0 = 60, W = 900, Y0 = 350, H = 290, bw = W / ts.length;
        plot.line(ctx, [[X0, Y0], [X0 + W, Y0]], th.axis, 1);
        ts.slice(0, Math.ceil(t * ts.length)).forEach((tt, k) => { const m = Dd.memoryless(G.xs, s0, tt), xx = X0 + k * bw; ctx.fillStyle = VCS.rgba(BLUE, 0.5); ctx.fillRect(xx + 6, Y0 - m.base * H, bw / 2 - 6, m.base * H); ctx.fillStyle = VCS.rgba(AMBER, 0.6); ctx.fillRect(xx + bw / 2, Y0 - m.cond * H, bw / 2 - 6, m.cond * H); plot.label(ctx, String(tt), xx + bw / 2, Y0 + 15, { size: 10, align: 'center', color: th.muted }); ctx.save(); ctx.fillStyle = th.text; ctx.beginPath(); ctx.arc(xx + bw / 2, Y0 - Math.pow(1 - p, tt) * H, 3, 0, 7); ctx.fill(); ctx.restore(); });
        plot.label(ctx, `blue: P(X > t)   amber: P(X > ${s0} + t | X > ${s0})   dot: exact (1 − p)ᵗ`, X0, 40, { size: 12, weight: 800 });
        calc.textContent = 'having already waited 5 scans gives no information about the remaining wait — the bars agree up to sampling noise';
        return;
      }
      const rows = [['Distribution', 'Parameters', 'Mean (formula)', 'Mean (simulated)', 'Variance (formula)', 'Variance (simulated)'], ['Geometric', `p = ${p}`, (1 / p).toFixed(2), G.mean.toFixed(2), ((1 - p) / p / p).toFixed(1), G.v.toFixed(1)], ['Negative binomial', `r = ${r}, p = ${p}`, (r / p).toFixed(2), NB.mean.toFixed(2), (r * (1 - p) / p / p).toFixed(0), NB.v.toFixed(0)], ['Hypergeometric', 'N = 50, K = 6, n = 10', '1.200', HY.mean.toFixed(3), Dd.MOM.hyper(50, 6, 10)[1].toFixed(3), HY.v.toFixed(3)], ['Binomial (for comparison)', 'n = 10, p = 0.12', '1.200', '—', Dd.MOM.binom(10, 0.12)[1].toFixed(3), '—']];
      rows.slice(0, Math.ceil(t * rows.length)).forEach((rw, k) => rw.forEach((c, j) => plot.label(ctx, c, [20, 200, 380, 530, 690, 850][j], 50 + k * 50, { size: k ? 13 : 12, weight: k ? (j ? 600 : 800) : 800, mono: k && j > 1, color: k ? th.text : PURPLE })));
      calc.textContent = 'simulation and formula agree to within sampling error (about ±σ/√2000)';
    }
    function render(i, fr, o) { plot.animate(C, o && o.animate, 1400, tt => draw(i, fr, tt)); }
    kit.slider(ctrl, 'p (fault rate)', 0.05, 0.5, 0.05, p, v => { p = +v.toFixed(2); kit.setFrames(build(), true); });
    kit.slider(ctrl, 'r (faults to wait for)', 1, 8, 1, r, v => { r = v; kit.setFrames(build(), true); });
    return { frames: build(), render };
  });
})();
