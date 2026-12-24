/* VisualCS simulation — concept drift: an error stream whose rate jumps at t = 500 (slider: new rate), DDM's p + s against its warning and drift levels, the Page–Hinkley statistic against λ, ADWIN's window width with its cut, then a PSI table with per-bin contributions and a CUSUM bar sequence against h; from VCS.aml */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('concept-drift', function (kit) {
    const A = VCS.aml, plot = VCS.plot, D = A.DATA;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Concept drift detection');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', AMBER = '#d97706', RED = '#dc2626', PURPLE = '#7c3aed';
    let p1 = 0.3;
    function build() {
      const es = A.errorStream(1000, 500, 0.1, p1), dd = A.ddm(es), ph = A.pageHinkley(es, 0.005, 5), ad = A.adwin(es), f = [];
      const full = (() => { let n = 0, k = 0; return es.map(e => { n++; k += e; return k / n; }); })();
      f.push({ s: 0, es, full, t: `Error stream: rate 0.10 for t < 500, then ${p1.toFixed(2)}. Running error rate shown.`, x: 'Each 1 is a wrong prediction. The change is real drift: the same inputs now get different labels.' });
      f.push({ s: 1, es, dd, t: dd.drift != null ? `DDM: warning at t = ${dd.warning}, drift at t = ${dd.drift}` : `DDM: no drift signalled${dd.warning != null ? ` (warning at ${dd.warning})` : ''}`, x: 'p + s rises above p_min + 2s_min (warning) and p_min + 3s_min (drift).' });
      f.push({ s: 2, es, ph, t: ph.drift != null ? `Page–Hinkley (δ = 0.005, λ = 5): alarm at t = ${ph.drift}` : 'Page–Hinkley: no alarm', x: 'm_T accumulates x_t − x̄_t − δ; the alarm fires when it rises λ above its running minimum.' });
      f.push({ s: 3, es, ad, t: ad.cuts.length ? `ADWIN: ${ad.cuts.map(c => `cut at t = ${c.t} (means ${c.m0.toFixed(2)} → ${c.m1.toFixed(2)})`).join('; ')}` : 'ADWIN: no cut', x: 'The window grows until two sub-windows differ by more than the Hoeffding bound, then the old part is dropped.' });
      const P = A.psi(D.psi.expected, D.psi.actual);
      f.push({ s: 4, P, t: `PSI = ${P.rows.map(r => r.v.toFixed(4)).join(' + ')} = ${P.psi.toFixed(4)} → ${P.band}`, x: 'Each bin contributes (A − E)·ln(A/E), always ≥ 0.' });
      const cs = A.cusum(D.cusum.xs, D.cusum.mu0, D.cusum.k, D.cusum.h);
      f.push({ s: 5, cs, t: `CUSUM (μ₀ = 10, k = 0.5, h = 4): g = ${cs.trace.map(t => t.g.toFixed(1)).join(', ')} → alarm at reading ${cs.drift + 1}`, x: 'Readings below μ₀ + k reset g towards 0; persistent excess accumulates.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.es) {
        const bx = 60, by = 30, bw = 880, bh = 300, n = fr.es.length, X = t => bx + t / n * bw;
        ctx.save(); ctx.strokeStyle = th.grid; ctx.strokeRect(bx, by, bw, bh); ctx.restore();
        fr.es.forEach((e, t) => { if (e) { ctx.save(); ctx.fillStyle = VCS.rgba(RED, 0.35); ctx.fillRect(X(t), by + bh + 6, 1, 14); ctx.restore(); } });
        plot.line(ctx, [[X(500), by], [X(500), by + bh]], th.muted, 1.5, [5, 4]); plot.label(ctx, 'true change t = 500', X(500) + 4, by + 14, { size: 12, color: th.muted });
        if (fr.full) { const Y = v => by + bh - v / 0.5 * bh; plot.line(ctx, fr.full.map((v, t) => [X(t), Y(v)]).filter((_, t) => t > 5), BLUE, 2.5); plot.label(ctx, 'running error rate', bx + 8, by + bh - 10, { size: 12, weight: 800, color: BLUE }); }
        if (fr.dd) {
          const tr = fr.dd.trace, mx = 0.5, Y = v => by + bh - Math.min(1, v / mx) * bh;
          plot.line(ctx, tr.filter(q => q.t > 30).map(q => [X(q.t), Y(q.ps)]), BLUE, 2.5);
          plot.line(ctx, tr.filter(q => q.t > 30).map(q => [X(q.t), Y(q.w)]), AMBER, 2, [6, 4]); plot.line(ctx, tr.filter(q => q.t > 30).map(q => [X(q.t), Y(q.d)]), RED, 2, [6, 4]);
          [['p + s', BLUE], ['p_min + 2s_min (warning)', AMBER], ['p_min + 3s_min (drift)', RED]].forEach(([n2, c], q) => plot.label(ctx, `— ${n2}`, bx + 8 + q * 210, by + 16, { size: 12, weight: 800, color: c }));
          if (fr.dd.warning != null) plot.line(ctx, [[X(fr.dd.warning), by], [X(fr.dd.warning), by + bh]], AMBER, 2);
          if (fr.dd.drift != null) plot.line(ctx, [[X(fr.dd.drift), by], [X(fr.dd.drift), by + bh]], RED, 3);
        }
        if (fr.ph) { const tr = fr.ph.trace, Y = v => by + bh - Math.min(1, v / 8) * bh; plot.line(ctx, tr.map(q => [X(q.t), Y(q.ph)]), PURPLE, 2.5); plot.line(ctx, [[bx, Y(5)], [bx + bw, Y(5)]], RED, 2, [6, 4]); plot.label(ctx, 'λ = 5', bx + bw - 4, Y(5) - 6, { size: 12, align: 'right', color: RED, weight: 800 }); plot.label(ctx, '— PH statistic m_T − min m_t', bx + 8, by + 16, { size: 12, weight: 800, color: PURPLE }); if (fr.ph.drift != null) plot.line(ctx, [[X(fr.ph.drift), by], [X(fr.ph.drift), by + bh]], RED, 3); }
        if (fr.ad) { const w = fr.ad.widths, mx = Math.max(...w), Y = v => by + bh - v / mx * bh; plot.line(ctx, w.map((v, t) => [X(t), Y(v)]), GREEN, 2.5); plot.label(ctx, '— ADWIN window width', bx + 8, by + 16, { size: 12, weight: 800, color: GREEN }); fr.ad.cuts.forEach(c => plot.line(ctx, [[X(c.t), by], [X(c.t), by + bh]], RED, 3)); }
        for (let t = 0; t <= 1000; t += 200) plot.label(ctx, String(t), X(t), by + bh + 36, { size: 11, align: 'center', color: th.muted });
        head.innerHTML = `<span class="ht-pill">${fr.dd ? 'DDM' : fr.ph ? 'PAGE–HINKLEY' : fr.ad ? 'ADWIN' : 'ERROR STREAM'}</span><span class="ht-pill b">0.10 → ${p1.toFixed(2)}</span><span class="ht-pill g">${fr.dd ? 'SPC' : fr.ph ? 'change detection' : fr.ad ? 'window-based' : 'error-rate family'}</span>`;
      } else if (fr.P) {
        const R = fr.P.rows, bins = D.psi.bins, bx = 80, by = 40, bw = 520, bh = 240, gw = bw / R.length, mx = 0.3;
        R.forEach((r, q) => { [['e', BLUE, 0], ['a', AMBER, 1]].forEach(([k, c, o]) => { const h = r[k] / mx * bh; ctx.save(); ctx.fillStyle = VCS.rgba(c, 0.75); ctx.fillRect(bx + q * gw + 8 + o * (gw / 2 - 6), by + bh - h, gw / 2 - 10, h); ctx.restore(); }); plot.label(ctx, bins[q], bx + q * gw + gw / 2, by + bh + 18, { size: 12, align: 'center' }); });
        plot.label(ctx, '■ expected (training)', bx, 24, { size: 12, weight: 800, color: BLUE }); plot.label(ctx, '■ actual (this month)', bx + 180, 24, { size: 12, weight: 800, color: AMBER });
        const rows = [['bin', 'E', 'A', 'A − E', 'ln(A/E)', 'term'], ...R.map((r, q) => [bins[q], r.e.toFixed(2), r.a.toFixed(2), r.diff.toFixed(2), r.ln.toFixed(3), r.v.toFixed(4)]), ['PSI', '', '', '', '', fr.P.psi.toFixed(4)]];
        plot.table(ctx, 630, 40, rows, { colW: [60, 44, 44, 54, 64, 70], rowH: 34, head: true, size: 12, fill: (r) => (r === rows.length - 1 ? VCS.rgba(AMBER, 0.3) : null) });
        head.innerHTML = `<span class="ht-pill">PSI</span><span class="ht-pill b">${fr.P.psi.toFixed(3)}</span><span class="ht-pill g">${fr.P.band}</span>`;
      } else if (fr.cs) {
        const T = fr.cs.trace, xs = D.cusum.xs, bx = 100, by = 40, bw = 800, bh = 300, gw = bw / xs.length, Y = v => by + bh - v / 6 * bh;
        plot.line(ctx, [[bx, Y(D.cusum.h)], [bx + bw, Y(D.cusum.h)]], RED, 2, [6, 4]); plot.label(ctx, 'h = 4', bx + bw, Y(D.cusum.h) - 6, { size: 12, align: 'right', weight: 800, color: RED });
        T.forEach((q, k) => { const h = by + bh - Y(q.g); ctx.save(); ctx.fillStyle = VCS.rgba(q.g > D.cusum.h ? RED : PURPLE, 0.75); ctx.fillRect(bx + k * gw + 10, Y(q.g), gw - 20, h); ctx.restore(); plot.label(ctx, q.g.toFixed(1), bx + k * gw + gw / 2, Y(q.g) - 8, { size: 13, weight: 800, align: 'center', mono: true }); plot.label(ctx, `x = ${xs[k]}`, bx + k * gw + gw / 2, by + bh + 18, { size: 12, align: 'center' }); plot.label(ctx, `${(xs[k] - 10.5).toFixed(1)}`, bx + k * gw + gw / 2, by + bh + 36, { size: 11, align: 'center', color: th.muted }); });
        plot.label(ctx, 'x − μ₀ − k →', bx - 10, by + bh + 36, { size: 11, align: 'right', color: th.muted });
        head.innerHTML = '<span class="ht-pill">CUSUM</span><span class="ht-pill b">μ₀ = 10, k = 0.5</span><span class="ht-pill g">alarm at reading 8</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'error rate after t = 500', 0.1, 0.5, 0.02, p1, v => { p1 = +v; kit.setFrames(build(), true); }, v => (+v).toFixed(2));
    return { frames: build(), render };
  });
})();
