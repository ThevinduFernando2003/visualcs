/* VisualCS simulation — Monte Carlo simulation: random-number interval tables for arrivals and service, a ten-customer single-server queue built customer by customer on a timeline (waits, service, server idle gaps; slider: seed), ferry running averages converging to the exact expectations (slider: days), the (Q, R) policy cost grid with the best policy and its inventory trace, and the spread of ten-customer estimates across many seeds vs long runs; from VCS.aor */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('monte-carlo-simulation', function (kit) {
    const A = VCS.aor, D = A.DATA, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Monte Carlo simulation');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', AMBER = '#d97706', RED = '#dc2626', PURPLE = '#7c3aed';
    let seed = 37, days = 600;
    const grid = A.qrGrid(D.qr.Qs, D.qr.Rs, { days: D.qr.days, reps: D.qr.reps }), bestTrace = A.qrSim({ Q: grid.best.Q, R: grid.best.R, days: D.qr.days, reps: 1 }).trace;
    const spread = (() => { const short = [], long = []; for (let s = 1; s <= 40; s++) { short.push(A.queueSim({ ...D.queue, seed: s, n: 10 }).avgWait); long.push(A.queueSim({ ...D.queue, seed: s, n: 1000 }).avgWait); } return { short, long }; })();
    function build() {
      const f = [], q = A.queueSim({ ...D.queue, seed }), fe = A.ferry({ ...D.ferry, days });
      f.push({ s: 0, q, t: 'Frequencies → probabilities → cumulative probabilities → two-digit random-number intervals.', x: 'A random number 00–99 falling in an interval selects that value (inverse transform).' });
      for (let k = 1; k <= q.rows.length; k++) { const r = q.rows[k - 1]; f.push({ s: k < 10 ? 1 : 2, q, k, t: `Customer ${r.k}: RN ${String(r.ra).padStart(2, '0')} → gap ${r.ia} → arrives ${r.arrive}; RN ${String(r.rs).padStart(2, '0')} → service ${r.st}; starts ${r.start}, ends ${r.end}; wait ${r.wait}, server idle ${r.idle}`, x: k < 10 ? 'start = max(arrival, previous end).' : `Summary: ${q.rows.filter(x => x.wait > 0).length}/10 waited, average wait ${q.avgWait.toFixed(2)} min, server idle ${q.idlePct.toFixed(1)}%.` }); }
      f.push({ s: 3, fe, t: `Ferry, ${days} days: average waiting ${fe.avgW.toFixed(3)} (exact ${fe.ew.toFixed(2)}), empty spaces ${fe.avgE.toFixed(3)} (exact ${fe.ee.toFixed(2)}).`, x: 'Running averages settle as days accumulate: error ∝ 1/√n.' });
      f.push({ s: 4, grid, t: `(Q, R) grid: ${D.qr.Qs.length * D.qr.Rs.length} policies × ${D.qr.reps} replications × ${D.qr.days} days with common random numbers → best Q = ${grid.best.Q}, R = ${grid.best.R}, average cost $${grid.best.cost.toFixed(1)}.`, x: 'Darker = cheaper. Below: the stock level of the best policy in one replication.' });
      f.push({ s: 5, spread, t: `Average wait over 40 seeds: 10-customer runs range ${Math.min(...spread.short).toFixed(2)}–${Math.max(...spread.short).toFixed(2)} min; 1,000-customer runs ${Math.min(...spread.long).toFixed(2)}–${Math.max(...spread.long).toFixed(2)} min.`, x: 'Short runs are noisy: replicate and report confidence intervals.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.s === 0) {
        const mk = tab => tab.map(t => [t.v, t.p.toFixed(2), t.cum.toFixed(2), `${String(t.lo).padStart(2, '0')}–${String(t.hi).padStart(2, '0')}`]);
        plot.table(ctx, 20, 30, [['gap (min)', 'p', 'cum', 'RN'], ...mk(fr.q.A)], { colW: [90, 60, 60, 90], rowH: 33, head: true, size: 12 });
        plot.table(ctx, 400, 30, [['service (min)', 'p', 'cum', 'RN'], ...mk(fr.q.S)], { colW: [110, 60, 60, 90], rowH: 33, head: true, size: 12 });
        plot.label(ctx, 'U = 0.30 → 30 → falls in 18–42 → a 2.0-minute gap', 400, 300, { size: 13, weight: 700, color: PURPLE });
        head.innerHTML = '<span class="ht-pill">RN INTERVALS</span><span class="ht-pill b">inverse transform</span><span class="ht-pill g">00–99</span>';
      } else if (fr.k) {
        const rows = fr.q.rows.slice(0, fr.k), span = fr.q.span + 1, L = 110, R = 960, X = t => L + t / span * (R - L), rowH = 30, top = 70;
        plot.label(ctx, 'server', L - 10, 44, { size: 12, weight: 700, align: 'right' });
        let free = 0; rows.forEach(r => { if (r.idle > 0) { ctx.save(); ctx.fillStyle = VCS.rgba(RED, 0.35); ctx.fillRect(X(free), 34, X(r.arrive) - X(free), 16); ctx.restore(); } ctx.save(); ctx.fillStyle = VCS.rgba(BLUE, 0.6); ctx.fillRect(X(r.start), 34, X(r.end) - X(r.start), 16); ctx.restore(); free = r.end; });
        rows.forEach((r, k) => { const y = top + k * rowH; plot.label(ctx, `#${r.k}`, L - 10, y + 14, { size: 12, align: 'right' });
          if (r.wait > 0) { ctx.save(); ctx.fillStyle = VCS.rgba(AMBER, 0.7); ctx.fillRect(X(r.arrive), y + 3, X(r.start) - X(r.arrive), 18); ctx.restore(); }
          ctx.save(); ctx.fillStyle = VCS.rgba(BLUE, 0.6); ctx.fillRect(X(r.start), y + 3, X(r.end) - X(r.start), 18); ctx.restore(); plot.circle(ctx, X(r.arrive), y + 12, 5, GREEN, { fill: GREEN }); });
        for (let t = 0; t <= span; t += 5) plot.label(ctx, String(t), X(t), 404, { size: 11, align: 'center', color: th.muted });
        plot.label(ctx, '● arrival  ▮ waiting  ▮ service  ▮ server idle', 600, 422, { size: 12, color: th.muted });
        const w = rows.filter(r => r.wait > 0).length; head.innerHTML = `<span class="ht-pill">QUEUE</span><span class="ht-pill b">customer ${fr.k}/10</span><span class="ht-pill g">${w} waited</span>`;
      } else if (fr.fe) {
        const run = fr.fe.run, L = 70, R = 930, T = 40, B = 360, X = d => L + d / days * (R - L), Y = v => B - v / 3 * (B - T), step = Math.max(1, Math.floor(days / 300));
        plot.line(ctx, [[L, B], [R, B]], th.muted, 1); plot.line(ctx, [[L, T], [L, B]], th.muted, 1);
        [[1, fr.fe.ew, RED, 'cars waiting'], [2, fr.fe.ee, BLUE, 'empty spaces']].forEach(([j, ex, col, n]) => { plot.line(ctx, run.filter((_, k) => k % step === 0).map(r => [X(r[0]), Y(r[j])]), col, 2.5); plot.line(ctx, [[L, Y(ex)], [R, Y(ex)]], VCS.rgba(col, 0.6), 1.5, [6, 4]); plot.label(ctx, `${n}: exact ${ex.toFixed(2)}`, R, Y(ex) - 8, { size: 13, weight: 800, align: 'right', color: col }); });
        [0, 1, 2, 3].forEach(v => plot.label(ctx, String(v), L - 8, Y(v) + 4, { size: 11, align: 'right', color: th.muted })); plot.label(ctx, `days → ${days}`, R, B + 20, { size: 12, align: 'right', color: th.muted });
        head.innerHTML = `<span class="ht-pill">CONVERGENCE</span><span class="ht-pill b">${days} days</span><span class="ht-pill g">ferry 101</span>`;
      } else if (fr.grid) {
        const g = fr.grid, x0 = 120, y0 = 40, cw = 60, ch = 34, all = g.grid.flat(), lo = Math.min(...all), hi = Math.max(...all);
        g.Qs.forEach((Qv, a) => { plot.label(ctx, `Q ${Qv}`, x0 - 10, y0 + a * ch + 22, { size: 12, align: 'right' }); g.Rs.forEach((Rv, b) => { const v = g.grid[a][b], t = 1 - (v - lo) / (hi - lo), best = Qv === g.best.Q && Rv === g.best.R; ctx.save(); ctx.fillStyle = VCS.rgba(best ? GREEN : PURPLE, 0.1 + 0.75 * t); ctx.fillRect(x0 + b * cw, y0 + a * ch, cw - 2, ch - 2); ctx.restore(); plot.label(ctx, v.toFixed(0), x0 + b * cw + cw / 2, y0 + a * ch + 21, { size: 11, weight: best ? 800 : 500, align: 'center' }); }); });
        g.Rs.forEach((Rv, b) => plot.label(ctx, `R ${Rv}`, x0 + b * cw + cw / 2, y0 - 8, { size: 12, align: 'center' }));
        const tr = bestTrace.log, L = 520, Rr = 980, T = 60, B = 330, X = d => L + (d - 1) / (tr.length - 1) * (Rr - L), mx = Math.max(...tr.map(d => d.I), 1), Y = v => B - v / mx * (B - T);
        plot.line(ctx, [[L, B], [Rr, B]], th.muted, 1); plot.line(ctx, tr.map(d => [X(d.d), Y(d.I)]), BLUE, 2); plot.line(ctx, [[L, Y(grid.best.R)], [Rr, Y(grid.best.R)]], RED, 1.5, [5, 4]);
        tr.filter(d => d.short > 0).forEach(d => plot.circle(ctx, X(d.d), B, 4, RED, { fill: RED })); tr.filter(d => d.ord).forEach(d => plot.label(ctx, '▲', X(d.d), B + 16, { size: 11, align: 'center', color: GREEN }));
        plot.label(ctx, `stock, best policy (Q ${grid.best.Q}, R ${grid.best.R})`, L, T - 14, { size: 12, weight: 700, color: BLUE }); plot.label(ctx, '▲ order placed · ● lost sale', L, B + 36, { size: 11, color: th.muted });
        head.innerHTML = `<span class="ht-pill">POLICY SEARCH</span><span class="ht-pill b">${g.Qs.length * g.Rs.length} policies</span><span class="ht-pill g">best Q ${g.best.Q}, R ${g.best.R}</span>`;
      } else if (fr.spread) {
        const L = 80, R = 940, X = v => L + v / 3 * (R - L);
        [['10 customers per run', fr.spread.short, AMBER, 120], ['1,000 customers per run', fr.spread.long, GREEN, 280]].forEach(([n, arr, col, y]) => { plot.line(ctx, [[L, y], [R, y]], th.muted, 1); arr.forEach(v => plot.circle(ctx, X(v), y - 10, 6, col, { fill: VCS.rgba(col, 0.55) })); plot.label(ctx, n, L, y - 40, { size: 14, weight: 800, color: col }); const m = arr.reduce((s, v) => s + v, 0) / arr.length; plot.line(ctx, [[X(m), y - 28], [X(m), y + 6]], col, 3); });
        [0, 0.5, 1, 1.5, 2, 2.5, 3].forEach(v => plot.label(ctx, v.toFixed(1), X(v), 310, { size: 11, align: 'center', color: th.muted })); plot.label(ctx, 'average waiting time (min), 40 seeds each', (L + R) / 2, 336, { size: 12, align: 'center', color: th.muted });
        head.innerHTML = '<span class="ht-pill">REPLICATIONS</span><span class="ht-pill b">40 seeds</span><span class="ht-pill g">error ∝ 1/√n</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'queue random seed', 1, 60, 1, seed, v => { seed = +v; kit.setFrames(build(), true); }, v => String(v));
    kit.slider(ctrl, 'ferry days', 50, 3000, 50, days, v => { days = +v; kit.setFrames(build(), true); }, v => String(v));
    return { frames: build(), render };
  });
})();
