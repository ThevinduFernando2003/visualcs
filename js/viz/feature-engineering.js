/* VisualCS simulation — typed table, one-hot / ordinal / target encoding, median imputation with indicators, four scalers with an outlier, kNN neighbourhoods before and after scaling, and a constructed r² feature (all animated) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('feature-engineering', function (kit) {
    const F = VCS.fe, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Customer table encoded, imputed, scaled, nearest neighbours before and after scaling, and a constructed feature');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ed = kit.h('div', { class: 'lp-panel' }); kit.below.appendChild(ed);
    const ctrl = kit.h('div', { class: 'sliders' }); kit.below.appendChild(ctrl);
    let m = 2, outlier = true;
    const r = v => String(F.r4(v)).replace('-', '−'), k = v => (v >= 1000 ? Math.round(v / 1000) + 'k' : String(v));
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8', TEAL = '#0891b2';
    const TYPEC = [BLUE, TEAL, GREEN, AMBER, PURPLE];
    const CATC = { Web: BLUE, App: GREEN, Store: AMBER };
    function build() {
      return [
        { s: 0, ph: 'table', t: 'Step 1 — what type is each column?', x: 'Nominal (no order), ordinal (ordered), numeric, numeric with gaps, and the target. The red cell is an income outlier; grey cells are missing.' },
        { s: 1, ph: 'enc', t: `Step 2 — encode categories (target smoothing m = ${r(m)})`, x: 'Size keeps its order as 0–3. Channel becomes three one-hot columns, or one target-encoded column: the smoothed share of buyers in that channel.' },
        { s: 2, ph: 'imp', t: 'Step 3 — impute missing ages and flag them', x: 'Known ages are dots. The median (green) is robust; the mean (amber) is pulled by large values. Missing rows drop in at the median and get indicator 1.' },
        { s: 3, ph: 'scale', t: `Step 4 — four ways to scale income (${outlier ? 'with' : 'without'} the 250k outlier)`, x: 'Each dot is a customer, carried from the raw line to each scaled line. Min-max squeezes everyone else into a corner when there is an outlier; robust and log scaling do not.' },
        { s: 4, ph: 'knn', t: 'Step 5 — scaling changes who is “nearest”', x: 'Query ★ = income 50k, age 46. Left (raw units): the distance is almost all income, so the neighbourhood is a thin vertical strip. Right (z-scores): a fair circle — the nearest customer changes.' },
        { s: 5, ph: 'ring', t: 'Step 6 — construct a feature: r² = x₁² + x₂²', x: 'No straight line separates the rings on the left. Map each point to r² (right): one threshold separates every point.', end: true }
      ];
    }
    function cell(ctx, x, y, w, h, text, o = {}) { ctx.fillStyle = o.bg || plot.theme().surface; ctx.fillRect(x, y, w, h); ctx.strokeStyle = plot.theme().grid; ctx.strokeRect(x, y, w, h); plot.label(ctx, text, x + w / 2, y + h / 2 + 4, { size: o.size || 12, align: 'center', weight: o.weight || 600, color: o.color, mono: o.mono }); }
    function draw(i, fr, t) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), E = F.encode(m);
      head.innerHTML = `<span class="ht-pill">12 customers</span><span class="ht-pill b">target: bought (${F.ROWS.filter(q => q[4]).length}/12)</span><span class="ht-pill">m = ${r(m)}</span><span class="ht-pill ${outlier ? 'r' : 'g'}">outlier ${outlier ? 'on' : 'off'}</span>`;
      if (fr.ph === 'table') {
        const x0 = 60, y0 = 50, cw = [110, 90, 130, 110, 100], rh = 25, shown = t * 5.2;
        F.COLS.forEach((c, j) => {
          const x = x0 + cw.slice(0, j).reduce((a, b) => a + b, 0); cell(ctx, x, y0, cw[j], rh, c, { weight: 800 });
          if (j < shown) { ctx.fillStyle = TYPEC[j]; const tw = cw[j] - 8; ctx.fillRect(x + 4, y0 - 26, tw, 20); plot.label(ctx, F.TYPES[j], x + cw[j] / 2, y0 - 12, { size: 10.5, align: 'center', color: '#fff', weight: 800 }); }
          F.ROWS.forEach((row, q) => { const v = row[j], miss = v == null, out = j === 2 && v > 200000; cell(ctx, x, y0 + rh * (q + 1), cw[j], rh, miss ? 'missing' : j === 2 ? v.toLocaleString('en') : String(v), { mono: j >= 2, bg: miss && j < shown ? VCS.rgba(GREY, 0.35) : out && j < shown ? VCS.rgba(RED, 0.2) : j < shown ? VCS.rgba(TYPEC[j], 0.07) : th.surface, color: miss ? th.muted : out ? RED : th.text }); });
        });
        const bx = 640;[['nominal', 'categories without order → one-hot / target'], ['ordinal', 'ordered categories → integers in order'], ['numeric', 'numbers → impute, scale, transform'], ['target', 'what we predict — never an input']].forEach(([a, b], q) => { plot.label(ctx, a, bx, 70 + q * 50, { size: 14, weight: 800, color: [BLUE, TEAL, GREEN, PURPLE][q] }); plot.label(ctx, b, bx, 90 + q * 50, { size: 12, color: th.muted }); });
        calc.textContent = 'feature engineering starts by asking what each column means — the treatment depends on the type, not on how it is stored';
        return;
      }
      if (fr.ph === 'enc') {
        const x0 = 30, y0 = 40, rh = 26, n = Math.ceil(t * 12);
        plot.label(ctx, 'channel', x0 + 40, y0 - 8, { size: 12, weight: 800, align: 'center' }); plot.label(ctx, 'size', x0 + 115, y0 - 8, { size: 12, weight: 800, align: 'center' });
        plot.label(ctx, 'ordinal', 205, y0 - 8, { size: 12, weight: 800, align: 'center', color: TEAL });
        E.cats.forEach((c, j) => plot.label(ctx, c, 300 + j * 60, y0 - 8, { size: 12, weight: 800, align: 'center', color: CATC[c] }));
        plot.label(ctx, 'one-hot', 360, y0 - 26, { size: 12, weight: 800, align: 'center', color: BLUE });
        plot.label(ctx, `target (m=${r(m)})`, 510, y0 - 8, { size: 12, weight: 800, align: 'center', color: PURPLE }); plot.label(ctx, 'frequency', 610, y0 - 8, { size: 12, weight: 800, align: 'center', color: GREEN }); plot.label(ctx, 'bought', 690, y0 - 8, { size: 12, weight: 800, align: 'center' });
        F.ROWS.forEach((row, q) => {
          const y = y0 + q * rh; cell(ctx, x0, y, 80, rh, row[0], { color: CATC[row[0]], weight: 800 }); cell(ctx, x0 + 85, y, 60, rh, row[1]);
          if (q >= n) return;
          cell(ctx, 180, y, 50, rh, String(E.ordinal[q]), { mono: true, color: TEAL, weight: 800 });
          E.onehot[q].forEach((v, j) => cell(ctx, 270 + j * 60, y, 60, rh, String(v), { mono: true, bg: v ? VCS.rgba(CATC[E.cats[j]], 0.3) : th.surface, weight: 800 }));
          const te = E.target[q]; cell(ctx, 460, y, 100, rh, te.toFixed(3), { mono: true, bg: VCS.rgba(PURPLE, 0.1 + 0.6 * te), weight: 800 });
          cell(ctx, 570, y, 80, rh, E.freq[q].toFixed(3), { mono: true });
          cell(ctx, 660, y, 60, rh, String(row[4]), { mono: true, color: row[4] ? GREEN : RED, weight: 800 });
        });
        const bx = 750; plot.label(ctx, 'target encoding', bx, 60, { size: 14, weight: 800, color: PURPLE });
        E.cats.forEach((c, j) => { const s = E.stats[c], y = 90 + j * 62; plot.label(ctx, `${c}: ${Math.round(s.mean * s.n)}/${s.n} bought`, bx, y, { size: 13, weight: 800, color: CATC[c] }); plot.label(ctx, `(${Math.round(s.mean * s.n)} + ${r(m)}·0.5)/(${s.n} + ${r(m)}) = ${s.smooth}`, bx, y + 20, { size: 12, mono: true }); });
        plot.label(ctx, 'larger m → closer to 0.5', bx, 300, { size: 12, color: th.muted }); plot.label(ctx, 'compute out-of-fold to avoid leakage', bx, 320, { size: 12, color: RED, weight: 800 });
        calc.textContent = `one-hot: 3 columns, no false order; target: 1 column, informative but leaks unless computed on training folds only (leave-one-out for row 1: ${E.loo[0]})`;
        return;
      }
      if (fr.ph === 'imp') {
        const I = F.impute(), A = plot.axes(ctx, { x: 60, y: 40, w: 520, h: 140 }, [20, 56], [0, 1], { xlabel: 'age', xticks: 9, yticks: 1, yfmt: () => '', xfmt: v => String(Math.round(v)) });
        I.known.forEach((a, q) => plot.point(ctx, A.X(a), A.Y(0.35 + 0.12 * (q % 3)), 'circle', BLUE, 6));
        plot.line(ctx, [[A.X(I.median), A.Y(0)], [A.X(I.median), A.Y(1)]], GREEN, 2.5); plot.label(ctx, `median ${I.median}`, A.X(I.median) - 6, A.Y(0.92), { size: 12, weight: 800, color: GREEN, align: 'right', bg: th.surface });
        plot.line(ctx, [[A.X(I.mean), A.Y(0)], [A.X(I.mean), A.Y(1)]], AMBER, 2, [5, 4]); plot.label(ctx, `mean ${I.mean}`, A.X(I.mean) + 6, A.Y(0.92), { size: 12, weight: 800, color: AMBER, bg: th.surface });
        I.raw.forEach((a, q) => { if (a != null) return; const yy = A.Y(1.6 - 1.4 * Math.min(1, t * 1.2)); plot.point(ctx, A.X(I.median), Math.min(yy, A.Y(0.2)), 'diamond', RED, 8); });
        const x0 = 640, y0 = 50, rh = 25;
        cell(ctx, x0, y0, 90, rh, 'age', { weight: 800 }); cell(ctx, x0 + 90, y0, 90, rh, 'age filled', { weight: 800 }); cell(ctx, x0 + 180, y0, 110, rh, 'age_missing', { weight: 800 });
        I.raw.forEach((a, q) => { const y = y0 + rh * (q + 1), miss = a == null; cell(ctx, x0, y, 90, rh, miss ? '—' : String(a), { mono: true, bg: miss ? VCS.rgba(GREY, 0.3) : th.surface }); cell(ctx, x0 + 90, y, 90, rh, t > 0.6 || !miss ? String(I.byMedian[q]) : '?', { mono: true, color: miss ? RED : th.text, weight: miss ? 800 : 600 }); cell(ctx, x0 + 180, y, 110, rh, t > 0.8 ? String(I.indicator[q]) : '', { mono: true, bg: I.indicator[q] && t > 0.8 ? VCS.rgba(RED, 0.2) : th.surface, weight: 800 }); });
        plot.label(ctx, 'Why median?', 60, 250, { size: 14, weight: 800 }); plot.label(ctx, 'It ignores how extreme the large values are.', 60, 274, { size: 13 }); plot.label(ctx, 'Why an indicator?', 60, 310, { size: 14, weight: 800 }); plot.label(ctx, '“Age not given” may itself predict behaviour.', 60, 334, { size: 13 });
        calc.textContent = `known ages: mean ${I.mean}, median ${I.median}; ${I.missing} missing values filled with the median (statistics from training data only)`;
        return;
      }
      if (fr.ph === 'scale') {
        const S = F.scale(outlier), lines = [['raw income', S.x, outlier ? [0, 280000] : [30000, 65000], v => k(v), outlier ? 4 : 5], ['min-max', S.minmax, [0, 1], r, 4], ['z-score', S.z, [-2, 4], r, 6], ['robust (median/IQR)', S.robust, outlier ? [-2, 14] : [-2, 2], r, 4], ['log₁₀', S.log, [4.5, 5.5], r, 4]];
        const x0 = 200, w = 720, rowY = j => 50 + j * 72;
        const P = lines.map(([, vals, rg]) => vals.map(v => x0 + (v - rg[0]) / (rg[1] - rg[0]) * w));
        lines.forEach(([name, vals, rg, fmt, nt], j) => {
          const y = rowY(j); plot.label(ctx, name, x0 - 16, y + 4, { size: 13, weight: 800, align: 'right', color: j ? PURPLE : th.text });
          plot.line(ctx, [[x0, y], [x0 + w, y]], th.axis, 1.5);
          for (let q = 0; q <= nt; q++) { const v = rg[0] + (rg[1] - rg[0]) * q / nt, xx = x0 + w * q / nt; plot.line(ctx, [[xx, y - 4], [xx, y + 4]], th.axis, 1); plot.label(ctx, fmt(v), xx, y + 20, { size: 10, align: 'center', color: th.faint, mono: true }); }
        });
        S.x.forEach((v, q) => {
          const isOut = v > 200000, col = isOut ? RED : BLUE;
          plot.point(ctx, P[0][q], rowY(0), 'circle', col, 5.5);
          for (let j = 1; j < 5; j++) { const tt = Math.max(0, Math.min(1, t * 1.6 - (j - 1) * 0.2)), x = P[0][q] + (P[j][q] - P[0][q]) * tt, y = rowY(0) + (rowY(j) - rowY(0)) * tt; if (tt > 0) plot.point(ctx, x, y, 'circle', col, 5.5, { alpha: 0.5 + 0.5 * tt }); }
        });
        calc.textContent = `stats: min ${k(S.stats.min)}, max ${k(S.stats.max)}, mean ${k(Math.round(S.stats.mean))}, sd ${k(Math.round(S.stats.sd))}, median ${k(S.stats.median)}, IQR ${k(S.stats.iqr)}` + (outlier ? ' — the outlier stretches min-max and z-score' : '');
        return;
      }
      if (fr.ph === 'knn') {
        [[false, 60, 'raw units (income, age)'], [true, 540, 'z-scores']].forEach(([sc, x0, title]) => {
          const N = F.nearest(sc), tf = p => (sc ? [(p[0] - N.mu[0]) / N.sd[0], (p[1] - N.mu[1]) / N.sd[1]] : [p[0], p[1]]);
          const xr = sc ? [-2.2, 2.2] : [30000, 66000], yr = sc ? [-2.2, 2.2] : [18, 58];
          const A = plot.axes(ctx, { x: x0, y: 30, w: 400, h: 300 }, xr, yr, { xlabel: sc ? 'income (z)' : 'income', ylabel: sc ? 'age (z)' : 'age', xticks: 4, yticks: 4, xfmt: sc ? r : v => k(v), yfmt: sc ? r : v => String(Math.round(v)) });
          plot.label(ctx, title, x0 + 6, 24, { size: 14, weight: 800 });
          const q = tf(F.QUERY), rad = N.dist[N.k3[2]] * Math.min(1, t * 1.1);
          ctx.save(); ctx.beginPath(); ctx.rect(x0, 30, 400, 300); ctx.clip();
          ctx.fillStyle = VCS.rgba(AMBER, 0.15); ctx.strokeStyle = AMBER; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(A.X(q[0]), A.Y(q[1]), Math.abs(A.X(q[0] + rad) - A.X(q[0])), Math.abs(A.Y(q[1] + rad) - A.Y(q[1])), 0, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
          N.P.forEach((p, j) => { const z = tf(p), inK = N.k3.includes(j) && N.dist[j] <= rad + 1e-9; if (inK) plot.line(ctx, [[A.X(q[0]), A.Y(q[1])], [A.X(z[0]), A.Y(z[1])]], th.text, 1.5, [4, 3]); plot.point(ctx, A.X(z[0]), A.Y(z[1]), p[2] ? 'circle' : 'square', p[2] ? GREEN : RED, inK ? 8 : 6); });
          plot.point(ctx, A.X(q[0]), A.Y(q[1]), 'star', AMBER, 10);
          ctx.restore();
          if (t > 0.98) { const nn = N.P[N.nn]; plot.label(ctx, `nearest: ${k(nn[0])}, age ${nn[1]}   3-NN vote ${r(N.vote)}`, x0, 380, { size: 13, weight: 800, color: AMBER }); }
        });
        plot.label(ctx, '● bought  ■ did not', 430, 396, { size: 12, weight: 800, color: th.muted });
        calc.textContent = 'raw distance √(Δincome² + Δage²): 1 000 in income outweighs 15 years of age — standardising puts both on the same footing';
        return;
      }
      if (fr.ph === 'ring') {
        const R = F.rings(), A = plot.axes(ctx, { x: 60, y: 30, w: 320, h: 320 }, [-2.6, 2.6], [-2.6, 2.6], { xlabel: 'x₁', ylabel: 'x₂', xticks: 4, yticks: 4 });
        const B = plot.axes(ctx, { x: 470, y: 60, w: 490, h: 250 }, [0, 6], [-1, 2], { xlabel: 'constructed feature r² = x₁² + x₂²', xticks: 6, yticks: 3, yfmt: v => (v === 0 ? 'class 0' : v === 1 ? 'class 1' : '') });
        if (t > 0.6) { const xx = B.X(R.threshold); plot.line(ctx, [[xx, B.Y(-1)], [xx, B.Y(2)]], PURPLE, 3); plot.label(ctx, `threshold ${r(R.threshold)}`, xx + 6, B.Y(1.85), { size: 13, weight: 800, color: PURPLE, bg: th.surface }); }
        R.P.forEach((p, j) => {
          const from = [A.X(p[0]), A.Y(p[1])], jit = ((j * 37) % 11) / 11 * 0.5 - 0.25, to = [B.X(R.r2[j]), B.Y(p[2] + jit)], tt = Math.min(1, t * 1.2);
          plot.point(ctx, from[0], from[1], p[2] ? 'circle' : 'square', p[2] ? GREEN : RED, 4.5, { alpha: 0.35 });
          plot.point(ctx, from[0] + (to[0] - from[0]) * tt, from[1] + (to[1] - from[1]) * tt, p[2] ? 'circle' : 'square', p[2] ? GREEN : RED, 5);
        });
        calc.textContent = `inner ring r² ≤ ${r(R.gap[0])}, outer ring r² ≥ ${r(R.gap[1])}: the single rule r² < ${r(R.threshold)} is 100% correct — a linear model on (x₁², x₂²) can learn it`;
      }
    }
    function render(i, fr, o) { plot.animate(C, o && o.animate, fr.ph === 'scale' || fr.ph === 'ring' ? 1600 : 1200, t => draw(i, fr, t)); }
    const row = kit.h('div', { class: 'lp-row' }); ed.appendChild(row);
    row.appendChild(kit.h('span', { class: 'sim-cap' }, 'Income outlier'));
    const ob = kit.h('button', { class: 'btn btn-sm on', type: 'button' }, 'Keep the 250k outlier'); ob.addEventListener('click', () => { outlier = !outlier; ob.classList.toggle('on', outlier); ob.textContent = outlier ? 'Keep the 250k outlier' : 'Outlier removed'; kit.setFrames(build(), true); }); row.appendChild(ob);
    kit.slider(ctrl, 'target-encoding smoothing m', 0, 10, 0.5, m, v => { m = v; kit.setFrames(build(), true); });
    return { frames: build(), render };
  });
})();
