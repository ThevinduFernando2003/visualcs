/* VisualCS simulation — tabular idioms: a bar chart with selectable ordering, stacked bars, an indexed line chart, a heatmap before and after reordering by trend, pie versus sorted bars, and parallel coordinates with crossings counted per axis pair under a selectable axis order (all computed by VCS.tabular) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('tabular-idioms', function (kit) {
    const T = VCS.tabular, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Idioms for tables: keys, values and layout');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    const RC = [BLUE, RED, GREEN, AMBER, PURPLE], QC = ['#1e3a8a', '#2563eb', '#60a5fa', '#bfdbfe'];
    const MODES = ['table', 'label', 'value']; let mode = 2, oi = 0;
    function build() {
      const ord = T.ORDERS[oi];
      return [
        { s: 1, ph: 'bar', t: `Bar chart: one key, ordered by ${MODES[mode]}`, x: mode === 2 ? 'Separated, aligned and ordered by value: the ranking can be read at a glance — East first, South last.' : `Ordered by ${MODES[mode]}, the bars are separated and aligned, so lengths compare well, but rank is hard: which region is third?` },
        { s: 2, ph: 'stack', t: 'Stacked bars: two keys (region × quarter)', x: 'Each bar is a glyph of four segments. Totals and Q1 share a common baseline, but Q2–Q4 segments float, so comparing them across regions is hard.' },
        { s: 3, ph: 'index', t: 'Indexed line chart: Q1 = 100', x: 'Quarter is an ordered key, so lines fit. Raw sales hide growth behind size; dividing by each region’s Q1 shows West more than doubling (228) and South falling to 73.' },
        { s: 4, ph: 'heat', re: false, t: 'Heatmap: two keys in table order', x: 'Each cell’s luminance encodes sales. In the original row order, growing and shrinking regions are mixed together.' },
        { s: 5, ph: 'heat', re: true, t: 'Heatmap reordered by trend (Q4 − Q1)', x: 'Sorting rows by a derived attribute puts West and North (growing) at the top and South (shrinking) at the bottom: the diagonal gradient now reveals the pattern.' },
        { s: 6, ph: 'pie', t: 'Pie (angle) vs sorted bars (length)', x: 'The shares are 29%, 25%, 18%, 15% and 13%. In the pie, the two smallest wedges are hard to rank; the aligned bars make the order obvious.' },
        { s: 7, ph: 'pc', t: `Parallel coordinates: ${T.totalCrossings(ord)} crossings in this axis order`, x: `Each car is a polyline. Between adjacent axes, nearly parallel lines mean positive correlation and an X of crossings means negative correlation. This order shows: ${ord.slice(1).map((j, q) => `${T.ATTRS[ord[q]]}–${T.ATTRS[j]} ${T.crossings(ord[q], j)}`).join(', ')}.`, end: true }
      ];
    }
    function draw(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      head.innerHTML = `<span class="ht-pill">sales: 2 keys, 1 value</span><span class="ht-pill b">cars: 0 keys, 5 values</span><span class="ht-pill g">order: ${MODES[mode]}</span><span class="ht-pill">axes: ${T.ORDERS[oi].map(j => T.ATTRS[j]).join(' · ')}</span>`;
      if (fr.ph === 'bar') {
        const ord = T.barOrder(MODES[mode]), mx = 240;
        ord.forEach((r, q) => { const y = 40 + q * 62, w = T.total(r) / mx * 640; plot.label(ctx, T.REGIONS[r], 130, y + 26, { size: 14, weight: 800, align: 'right' }); ctx.save(); ctx.fillStyle = VCS.rgba(BLUE, 0.75); ctx.fillRect(145, y + 6, w, 32); ctx.restore(); plot.label(ctx, String(T.total(r)), 152 + w, y + 28, { size: 13, mono: true }); if (mode === 2) plot.label(ctx, `#${q + 1}`, 20, y + 26, { size: 13, weight: 800, color: GREEN }); });
        plot.line(ctx, [[145, 34], [145, 360]], th.text, 1.5);
        calc.textContent = 'order: ' + ord.map(r => `${T.REGIONS[r]} ${T.total(r)}`).join(', '); return;
      }
      if (fr.ph === 'stack') {
        const st = T.stack(), S = 1.4, base = 360;
        T.REGIONS.forEach((n, r) => { const x = 90 + r * 140; st[r].forEach(([a, b], q) => { ctx.save(); ctx.fillStyle = QC[q]; ctx.fillRect(x, base - b * S, 70, (b - a) * S); ctx.restore(); }); plot.label(ctx, n, x + 35, base + 18, { size: 12, align: 'center' }); plot.label(ctx, String(T.total(r)), x + 35, base - T.total(r) * S - 6, { size: 12, weight: 800, align: 'center' }); });
        plot.line(ctx, [[70, base], [800, base]], th.text, 1.5);
        T.QUARTERS.forEach((q, k) => { ctx.save(); ctx.fillStyle = QC[k]; ctx.fillRect(850, 60 + k * 30, 18, 18); ctx.restore(); plot.label(ctx, q + (k ? ' — floating' : ' — aligned'), 876, 74 + k * 30, { size: 12, color: k ? th.muted : GREEN }); });
        calc.textContent = 'segments [start, end]: ' + T.REGIONS.map((n, r) => `${n} ${st[r].map(s => s.join('–')).join(' ')}`).join(' · '); return;
      }
      if (fr.ph === 'index') {
        const ix = T.indexed(), X0 = 90, Y0 = 350, Xs = q => X0 + q * 200, Ys = v => Y0 - (v - 60) * 1.75;
        [60, 100, 140, 180, 220].forEach(v => { plot.line(ctx, [[X0, Ys(v)], [X0 + 620, Ys(v)]], v === 100 ? th.text : VCS.rgba(GREY, 0.3), v === 100 ? 1.5 : 1); plot.label(ctx, String(v), X0 - 8, Ys(v) + 4, { size: 11, align: 'right', color: th.muted }); });
        T.QUARTERS.forEach((q, k) => plot.label(ctx, q, Xs(k), Y0 + 20, { size: 12, align: 'center', color: th.muted }));
        ix.forEach((row, r) => { plot.line(ctx, row.map((v, q) => [Xs(q), Ys(v)]), RC[r], 3); row.forEach((v, q) => plot.point(ctx, Xs(q), Ys(v), 'circle', RC[r], 4)); plot.label(ctx, `${T.REGIONS[r]} ${row[3]}`, Xs(3) + 12, Ys(row[3]) + 4, { size: 12, weight: 800, color: RC[r] }); });
        calc.textContent = 'index = 100 × v / v(Q1): ' + T.REGIONS.map((n, r) => `${n} ${ix[r].join('/')}`).join(' · '); return;
      }
      if (fr.ph === 'heat') {
        const h = T.heat(), rows = fr.re ? T.reorder() : T.REGIONS.map((_, r) => r), cw = 120, ch = 56, x0 = 200, y0 = 40;
        T.QUARTERS.forEach((q, k) => plot.label(ctx, q, x0 + k * cw + cw / 2, y0 - 10, { size: 13, weight: 800, align: 'center' }));
        rows.forEach((r, p) => { plot.label(ctx, T.REGIONS[r], x0 - 10, y0 + p * ch + ch / 2 + 5, { size: 13, weight: 800, align: 'right' }); T.SALES[r].forEach((v, k) => { ctx.save(); ctx.fillStyle = VCS.rgba(PURPLE, 0.08 + 0.85 * h[r][k]); ctx.fillRect(x0 + k * cw + 1, y0 + p * ch + 1, cw - 2, ch - 2); ctx.restore(); plot.label(ctx, String(v), x0 + k * cw + cw / 2, y0 + p * ch + ch / 2 + 5, { size: 13, mono: true, align: 'center', color: h[r][k] > 0.55 ? '#fff' : th.text }); }); if (fr.re) plot.label(ctx, `${T.SALES[r][3] - T.SALES[r][0] > 0 ? '+' : ''}${T.SALES[r][3] - T.SALES[r][0]}`, x0 + 4 * cw + 14, y0 + p * ch + ch / 2 + 5, { size: 13, weight: 800, mono: true, color: T.SALES[r][3] > T.SALES[r][0] ? GREEN : RED }); });
        if (fr.re) plot.label(ctx, 'trend (Q4 − Q1)', x0 + 4 * cw + 14, y0 - 10, { size: 12, color: th.muted });
        calc.textContent = fr.re ? 'row order by trend: ' + rows.map(r => T.REGIONS[r]).join(' → ') : 'luminance = (v − 18)/(63 − 18); rows in table order'; return;
      }
      if (fr.ph === 'pie') {
        const R = T.radial(), cx = 220, cy = 200, rr = 150; let a0 = -Math.PI / 2;
        R.forEach((s, r) => { const a1 = a0 + s.angle * Math.PI / 180; ctx.save(); ctx.fillStyle = RC[r]; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, rr, a0, a1); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore(); const am = (a0 + a1) / 2; plot.label(ctx, T.REGIONS[r], cx + Math.cos(am) * (rr + 22), cy + Math.sin(am) * (rr + 22) + 4, { size: 12, weight: 800, align: 'center', color: RC[r] }); a0 = a1; });
        const ord = T.barOrder('value');
        ord.forEach((r, q) => { const y = 70 + q * 52, w = R[r].share * 1100; plot.label(ctx, T.REGIONS[r], 560, y + 22, { size: 13, weight: 800, align: 'right', color: RC[r] }); ctx.save(); ctx.fillStyle = RC[r]; ctx.fillRect(575, y + 4, w, 30); ctx.restore(); plot.label(ctx, `${(R[r].share * 100).toFixed(1)}%`, 582 + w, y + 24, { size: 12, mono: true }); });
        calc.textContent = 'angles: ' + R.map((s, r) => `${T.REGIONS[r]} ${s.angle.toFixed(1)}°`).join(', '); return;
      }
      const ord = T.ORDERS[oi], N = T.normalise(), x0 = 90, gap = 200, top = 50, H = 290, Ys = v => top + H - v * H;
      ord.forEach((j, q) => { const x = x0 + q * gap, v = T.col(j); plot.line(ctx, [[x, top], [x, top + H]], th.text, 2); plot.label(ctx, T.ATTRS[j], x, top - 14, { size: 13, weight: 800, align: 'center' }); plot.label(ctx, String(Math.max(...v)), x + 6, top + 4, { size: 10, color: th.muted }); plot.label(ctx, String(Math.min(...v)), x + 6, top + H + 12, { size: 10, color: th.muted }); if (q) { const c = T.crossings(ord[q - 1], j); plot.label(ctx, `${c} ×`, x - gap / 2, top + H + 34, { size: 13, weight: 800, align: 'center', color: c > 14 ? RED : GREEN }); } });
      T.CARS.forEach((c, k) => { const mpg = N[0][k]; plot.line(ctx, ord.map((j, q) => [x0 + q * gap, Ys(N[j][k])]), VCS.rgba(mpg > 0.5 ? GREEN : AMBER, 0.85), 2); });
      calc.textContent = `crossings between adjacent axes (max 28): ${ord.slice(1).map((j, q) => `${T.ATTRS[ord[q]]}–${T.ATTRS[j]} ${T.crossings(ord[q], j)}`).join(' · ')} — total ${T.totalCrossings(ord)} (green lines: high mpg)`;
    }
    function render(i, fr) { draw(i, fr); }
    kit.slider(ctrl, 'bar order', 0, 2, 1, mode, v => { mode = v; kit.setFrames(build(), true); }, v => MODES[v]);
    kit.slider(ctrl, 'axis order', 0, T.ORDERS.length - 1, 1, oi, v => { oi = v; kit.setFrames(build(), true); }, v => T.ORDERS[v].map(j => T.ATTRS[j].slice(0, 3)).join('·'));
    return { frames: build(), render };
  });
})();
