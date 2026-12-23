/* VisualCS simulation — interactive views: brushing a size range in a scatterplot with linked highlighting in an age histogram, a dynamic-query age filter, aggregation by district, partitioning in two split orders, and a Sarkar–Brown fisheye lens over a grid (all computed by VCS.interact) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('interactive-views', function (kit) {
    const I = VCS.interact, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Manipulate, facet and reduce');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    const DC = { Harbour: BLUE, Hills: GREEN, Centre: PURPLE, Suburb: AMBER }, BC = { new: GREEN, mid: AMBER, old: RED };
    let lo = 180, ageMax = 19, d = 3;
    const H = I.HOUSES, sx = v => 70 + (v - 50) / 200 * 380, sy = v => 360 - v / 24 * 320;
    function build() {
      const sel = I.brush('size', lo, lo + 60), flt = I.filter([['age', 0, ageMax]]);
      return [
        { s: 1, ph: 'brush', t: `Brush size ${lo}–${lo + 60} m²: ${sel.length} houses selected`, x: 'Dragging over a range in the scatterplot (the overview) selects houses. The linked histogram on the right highlights the same houses within the age distribution. This is brushing and linking.' },
        { s: 2, ph: 'filter', t: `Dynamic query: age ≤ ${ageMax} → ${flt.length} of ${H.length} houses`, x: 'A slider filters items out immediately. The view must update within about 0.1 s to feel direct. Filtered houses are out of sight, and so out of mind.' },
        { s: 3, ph: 'agg', t: 'Aggregate: mean price by district', x: 'Each bar replaces 12 houses with their mean, and the whiskers show the range. The chart scales to millions of rows, but it loses the individual items.' },
        { s: 4, ph: 'part', order: ['district', 'band'], t: 'Partition: district first, then age band', x: 'Splitting by district first puts each district in its own region, so comparing ages within a district is easy: in the Hills, new houses cost about twice as much as old ones.' },
        { s: 5, ph: 'part', order: ['band', 'district'], t: 'Partition: age band first, then district', x: 'Swapping the split order makes a different comparison easy: within each age band, which district is dearest? The data is the same, but the patterns visible change.' },
        { s: 6, ph: 'fish', t: `Fisheye focus+context, distortion d = ${d}`, x: `g(x) = (d + 1)x/(dx + 1) stretches the centre by ${I.magnification(0, d).toFixed(2)}× and squeezes the edges to ${I.magnification(1, d).toFixed(2)}×, yet the whole grid stays in view.`, end: true }
      ];
    }
    function axes(ctx, th) { plot.line(ctx, [[70, 360], [450, 360]], th.axis, 1); plot.line(ctx, [[70, 360], [70, 30]], th.axis, 1); [50, 100, 150, 200, 250].forEach(v => plot.label(ctx, String(v), sx(v), 376, { size: 10, align: 'center', color: th.muted })); [0, 8, 16, 24].forEach(v => plot.label(ctx, String(v), 64, sy(v) + 4, { size: 10, align: 'right', color: th.muted })); plot.label(ctx, 'size m²', 260, 394, { size: 11, align: 'center', color: th.muted }); plot.label(ctx, 'price', 66, 24, { size: 11, align: 'right', color: th.muted }); }
    function draw(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), sel = new Set(I.brush('size', lo, lo + 60));
      head.innerHTML = `<span class="ht-pill">brush ${lo}–${lo + 60} m²: ${sel.size}</span><span class="ht-pill b">filter age ≤ ${ageMax}: ${I.filter([['age', 0, ageMax]]).length}</span><span class="ht-pill g">fisheye d = ${d}</span>`;
      if (fr.ph === 'brush' || fr.ph === 'filter') {
        axes(ctx, th); const keep = fr.ph === 'filter' ? new Set(I.filter([['age', 0, ageMax]]).map(h => h.id)) : null;
        if (fr.ph === 'brush') { ctx.save(); ctx.fillStyle = VCS.rgba(PURPLE, 0.1); ctx.strokeStyle = PURPLE; ctx.setLineDash([5, 4]); ctx.fillRect(sx(lo), 30, sx(lo + 60) - sx(lo), 330); ctx.strokeRect(sx(lo), 30, sx(lo + 60) - sx(lo), 330); ctx.restore(); }
        H.forEach(h => { if (keep && !keep.has(h.id)) return; const on = fr.ph === 'brush' ? sel.has(h.id) : true; plot.circle(ctx, sx(h.size), sy(h.price), on ? 6 : 4.5, on ? (fr.ph === 'brush' ? PURPLE : DC[h.district]) : GREY, { fill: on ? (fr.ph === 'brush' ? PURPLE : DC[h.district]) : VCS.rgba(GREY, 0.4) }); });
        if (fr.ph === 'brush') {
          const L = I.linked('age', [...sel], 6), bw = 70, x0 = 560, mx = Math.max(...L.all);
          L.all.forEach((c, k) => { const x = x0 + k * bw, h = c / mx * 280; ctx.save(); ctx.fillStyle = VCS.rgba(GREY, 0.35); ctx.fillRect(x, 360 - h, bw - 6, h); ctx.fillStyle = PURPLE; ctx.fillRect(x, 360 - L.sel[k] / mx * 280, bw - 6, L.sel[k] / mx * 280); ctx.restore(); plot.label(ctx, `${Math.round(L.lo + k * L.w)}–${Math.round(L.lo + (k + 1) * L.w)}`, x + bw / 2 - 3, 376, { size: 10, align: 'center', color: th.muted }); plot.label(ctx, `${L.sel[k]}/${c}`, x + bw / 2 - 3, 352 - h, { size: 11, mono: true, align: 'center' }); });
          plot.label(ctx, 'linked view: age (years)', x0, 40, { size: 13, weight: 800, color: PURPLE });
          calc.textContent = `selected per age bin: ${L.sel.join(' ')} of ${L.all.join(' ')} — the large houses span all ages`;
        } else {
          plot.label(ctx, `age ≤ ${ageMax}`, 560, 60, { size: 18, weight: 800, color: AMBER }); ctx.save(); ctx.fillStyle = VCS.rgba(GREY, 0.2); ctx.fillRect(560, 80, 380, 14); ctx.fillStyle = AMBER; ctx.fillRect(560, 80, ageMax / 60 * 380, 14); ctx.restore();
          Object.entries(DC).forEach(([k, c0], q) => { const n = I.filter([['age', 0, ageMax]]).filter(h => h.district === k).length; plot.circle(ctx, 570, 140 + q * 30, 6, c0, { fill: c0 }); plot.label(ctx, `${k}: ${n}`, 584, 145 + q * 30, { size: 13 }); });
          calc.textContent = `kept ${I.filter([['age', 0, ageMax]]).length} houses; ${H.length - I.filter([['age', 0, ageMax]]).length} filtered out`;
        }
        return;
      }
      if (fr.ph === 'agg') {
        const A = I.aggregate('district', 'price'), S = 14;
        A.forEach((a, q) => { const x = 120 + q * 200; ctx.save(); ctx.fillStyle = VCS.rgba(DC[a.key], 0.8); ctx.fillRect(x, 360 - a.mean * S, 90, a.mean * S); ctx.restore(); plot.line(ctx, [[x + 45, 360 - a.min * S], [x + 45, 360 - a.max * S]], th.text, 1.5); plot.line(ctx, [[x + 35, 360 - a.min * S], [x + 55, 360 - a.min * S]], th.text, 1.5); plot.line(ctx, [[x + 35, 360 - a.max * S], [x + 55, 360 - a.max * S]], th.text, 1.5); plot.label(ctx, a.key, x + 45, 380, { size: 13, weight: 800, align: 'center' }); plot.label(ctx, `${a.mean} (n ${a.n})`, x + 100, 360 - a.mean * S + 4, { size: 12, mono: true }); });
        plot.line(ctx, [[100, 360], [920, 360]], th.text, 1.5);
        calc.textContent = 'mean price (min–max): ' + A.map(a => `${a.key} ${a.mean} (${a.min}–${a.max})`).join(' · '); return;
      }
      if (fr.ph === 'part') {
        const [o, inn] = fr.order, P = I.partition(o, inn, 'price'), S = 20, gw = 220;
        P.forEach((g, q) => { const x0 = 50 + q * gw, bw = (gw - 40) / g.cells.length; ctx.save(); ctx.fillStyle = VCS.rgba(GREY, 0.07); ctx.fillRect(x0 - 6, 30, gw - 20, 330); ctx.restore(); plot.label(ctx, g.key, x0 + (gw - 32) / 2, 380, { size: 13, weight: 800, align: 'center' }); g.cells.forEach((c, k) => { const col = (inn === 'band' ? BC : DC)[c.key], x = x0 + k * bw; ctx.save(); ctx.fillStyle = VCS.rgba(col, 0.8); ctx.fillRect(x, 360 - c.mean * S, bw - 4, c.mean * S); ctx.restore(); plot.label(ctx, c.mean.toFixed(1), x + (bw - 4) / 2, 354 - c.mean * S, { size: 10, mono: true, align: 'center' }); }); });
        const keys = Object.keys(inn === 'band' ? BC : DC); keys.forEach((k, q) => { const c0 = (inn === 'band' ? BC : DC)[k]; ctx.save(); ctx.fillStyle = c0; ctx.fillRect(50 + q * 110, 8, 12, 12); ctx.restore(); plot.label(ctx, k, 66 + q * 110, 19, { size: 12 }); });
        plot.line(ctx, [[40, 360], [950, 360]], th.text, 1.5);
        calc.textContent = `outer split: ${o}, inner: ${inn} · ` + P.map(g => `${g.key}: ${g.cells.map(c => `${c.key} ${c.mean}`).join(', ')}`).join(' | '); return;
      }
      const cx = 200, cy = 200, R = 170, map = v => I.fisheye(v, d);
      for (let k = -10; k <= 10; k++) { const u = k / 10, pv = [], ph = []; for (let s = -1; s <= 1.0001; s += 0.05) { pv.push([cx + map(u) * R, cy + map(s) * R]); ph.push([cx + map(s) * R, cy + map(u) * R]); } plot.line(ctx, pv, k === 0 ? PURPLE : VCS.rgba(BLUE, 0.6), k === 0 ? 2 : 1); plot.line(ctx, ph, k === 0 ? PURPLE : VCS.rgba(BLUE, 0.6), k === 0 ? 2 : 1); }
      plot.circle(ctx, cx, cy, 5, RED, { fill: RED }); plot.label(ctx, 'focus', cx + 8, cy - 8, { size: 12, weight: 800, color: RED });
      const X0 = 500, Y0 = 360, Wd = 420; plot.line(ctx, [[X0, Y0], [X0 + Wd, Y0]], th.axis, 1); plot.line(ctx, [[X0, Y0], [X0, Y0 - 300]], th.axis, 1);
      const pts = []; for (let x = 0; x <= 1.0001; x += 0.02) pts.push([X0 + x * Wd, Y0 - map(x) * 300]); plot.line(ctx, pts, PURPLE, 3); plot.line(ctx, [[X0, Y0], [X0 + Wd, Y0 - 300]], GREY, 1.5, [5, 4]);
      plot.label(ctx, 'g(x)', X0 + 6, Y0 - 290, { size: 12, color: PURPLE }); plot.label(ctx, 'distance from focus x', X0 + Wd / 2, Y0 + 20, { size: 12, align: 'center', color: th.muted }); plot.label(ctx, 'no distortion', X0 + Wd - 90, Y0 - 250, { size: 11, color: GREY });
      calc.textContent = `g(0.25) = ${map(0.25).toFixed(3)}, g(0.5) = ${map(0.5).toFixed(3)}, g(0.75) = ${map(0.75).toFixed(3)} · magnification: focus ${I.magnification(0, d).toFixed(2)}, edge ${I.magnification(1, d).toFixed(3)}`;
    }
    function render(i, fr) { draw(i, fr); }
    kit.slider(ctrl, 'brush from (m²)', 60, 180, 10, lo, v => { lo = v; kit.setFrames(build(), true); }, v => `${v}–${v + 60}`);
    kit.slider(ctrl, 'max age', 5, 60, 1, ageMax, v => { ageMax = v; kit.setFrames(build(), true); }, v => String(v));
    kit.slider(ctrl, 'fisheye d', 0, 8, 1, d, v => { d = v; kit.setFrames(build(), true); }, v => String(v));
    return { frames: build(), render };
  });
})();
