/* VisualCS simulation — Anscombe's quartet, a channel-perception test you take yourself, and good vs poor charts for five questions */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('data-visualization', function (kit) {
    const V = VCS.vis, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const cv = kit.h('div', {}); kit.stage.appendChild(cv);
    const C = plot.canvas(cv, 1000, 380, 'Charts for the visualisation experiments');
    const side = kit.h('div', { class: 'gt-side', style: 'overflow-x:auto' }); kit.stage.appendChild(side);
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sliders' }); kit.below.appendChild(ctrl);
    const PAL = ['#2563eb', '#dc2626', '#16a34a', '#d97706'];
    let mode = 'anscombe', guesses = V.TRIALS.map(() => 50), cur = null;
    const f2 = x => (Math.round(x * 100) / 100).toFixed(2);

    function build() {
      if (mode === 'anscombe') {
        return [{ s: 0, ph: 0, t: 'Four datasets, identical statistics', x: 'Each has 11 (x, y) points. The table shows their summaries — to two decimals they are the same. Would you treat them the same?' },
          ...V.ANSCOMBE.map((d, j) => ({ s: 3, ph: j + 1, t: `Plot dataset ${d.name}`, x: ['A noisy but genuinely linear relationship — the summary fits.', 'A smooth curve: the relationship is perfect but not linear. r = 0.82 is misleading.', 'A perfect straight line except one outlier, which tilts the regression line.', 'x is constant except one point; that single point creates the whole “correlation”.'][j] })),
          { s: 4, ph: 5, t: 'Same regression line ŷ = 3 + 0.5x for all four', x: 'Identical numbers, four different stories. This is why exploratory analysis always starts with a plot.', end: true }];
      }
      if (mode === 'perception') {
        const fr = [];
        V.CHANNELS.forEach((c, j) => { fr.push({ s: 2, ph: 'show', j, t: `Trial ${j + 1}: ${c.name}`, x: 'The smaller mark is what percentage of the larger one? Set your estimate with the slider below, then step forward to reveal the answer.' }); fr.push({ s: 2, ph: 'rev', j, t: `${c.name}: true ${Math.round(V.TRIALS[j] * 100)}%`, x: 'Your error is |guess − truth|; Cleveland & McGill score it as log₂(error + 1/8) so a perfect guess scores −3.' }); });
        fr.push({ s: 2, ph: 'sum', t: 'Your channel ranking', x: 'Lower error = more accurate. Large studies find position < length < angle < area < saturation in error — which is why bar charts beat pies and bubble charts for comparisons.', end: true });
        return fr;
      }
      return V.QUESTIONS.map((q, j) => ({ s: j === 4 ? 4 : 3, ph: j, t: q.q, x: q.why, end: j === V.QUESTIONS.length - 1 }));
    }
    // ---- small chart helpers ----
    function bars(ctx, box, labels, vals, colors, o) {
      o = o || {}; const mx = o.max || Math.max(...vals) * 1.1, A = plot.axes(ctx, box, [0, labels.length], [0, mx], { xticks: labels.length, yticks: 4, xfmt: () => '', yfmt: v => String(Math.round(v)) });
      vals.forEach((v, i) => { ctx.fillStyle = colors[i % colors.length]; const x0 = A.X(i + 0.18), x1 = A.X(i + 0.82); ctx.fillRect(x0, A.Y(v), x1 - x0, A.Y(0) - A.Y(v)); plot.label(ctx, labels[i], A.X(i + 0.5), box.y + box.h + 15, { size: 11, align: 'center' }); if (o.values) plot.label(ctx, String(v), A.X(i + 0.5), A.Y(v) - 4, { size: 10.5, align: 'center' }); });
    }
    function pie(ctx, cx, cy, r, vals, colors, labels) {
      const tot = vals.reduce((a, b) => a + b, 0); let a = -Math.PI / 2;
      vals.forEach((v, i) => { const da = 2 * Math.PI * v / tot; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, r, a, a + da); ctx.closePath(); ctx.fillStyle = colors[i % colors.length]; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); if (labels) plot.label(ctx, labels[i], cx + (r + 16) * Math.cos(a + da / 2), cy + (r + 16) * Math.sin(a + da / 2) + 4, { size: 11, align: 'center' }); a += da; });
    }
    function lines(ctx, box, xl, series, colors, names) {
      const mx = Math.max(...series.flat()) * 1.1, A = plot.axes(ctx, box, [0, xl.length - 1], [0, mx], { xticks: xl.length - 1, yticks: 4, xfmt: v => xl[Math.round(v)] || '', yfmt: v => String(Math.round(v)) });
      series.forEach((s, k) => { plot.line(ctx, s.map((v, i) => [A.X(i), A.Y(v)]), colors[k], 2.5); s.forEach((v, i) => plot.point(ctx, A.X(i), A.Y(v), 'circle', colors[k], 3.5)); plot.label(ctx, names[k], A.X(xl.length - 1) + 6, A.Y(s[s.length - 1]) + 4, { size: 11, color: colors[k], weight: 700 }); });
    }
    function panelTitle(ctx, x, y, ok, txt) { plot.label(ctx, (ok ? '✔ ' : '✘ ') + txt, x, y, { size: 13, weight: 800, color: ok ? '#16a34a' : '#dc2626' }); }

    function render(i, fr) {
      cur = fr; C.clear(); const ctx = C.ctx, th = plot.theme();
      if (mode === 'anscombe') {
        V.ANSCOMBE.forEach((d, j) => {
          const box = { x: 40 + j * 240, y: 40, w: 200, h: 260 };
          plot.label(ctx, `Dataset ${d.name}`, box.x + box.w / 2, 24, { size: 13, align: 'center', weight: 800, color: PAL[j] });
          const A = plot.axes(ctx, box, [2, 20], [2, 14], { xticks: 3, yticks: 3 });
          if (fr.ph > j) d.x.forEach((x, k) => plot.point(ctx, A.X(x), A.Y(d.y[k]), 'circle', PAL[j], 5));
          else plot.label(ctx, '?', box.x + box.w / 2, box.y + box.h / 2 + 14, { size: 40, align: 'center', color: th.faint, weight: 800 });
          if (fr.ph === 5) { const s = V.summary(d); plot.line(ctx, [[A.X(2), A.Y(s.a + s.b * 2)], [A.X(20), A.Y(s.a + s.b * 20)]], '#334155', 1.8, [6, 4]); }
        });
        const S = V.ANSCOMBE.map(V.summary);
        side.innerHTML = `<table class="data"><thead><tr><th>dataset</th><th>mean x</th><th>mean y</th><th>var x</th><th>var y</th><th>r</th><th>line</th></tr></thead><tbody>${S.map((s, j) => `<tr><td>${V.ANSCOMBE[j].name}</td><td>${f2(s.mx)}</td><td>${f2(s.my)}</td><td>${f2(s.vx)}</td><td>${f2(s.vy)}</td><td>${f2(s.r)}</td><td>ŷ = ${f2(s.a)} + ${f2(s.b)}x</td></tr>`).join('')}</tbody></table>`;
        calc.textContent = `plotted: ${Math.min(4, fr.ph)} of 4`;
        head.innerHTML = `<span class="ht-pill">Anscombe’s quartet</span><span class="ht-pill b">4 × 11 points</span>${fr.ph === 5 ? '<span class="ht-pill r">same stats, different data</span>' : ''}`;
        return;
      }
      if (mode === 'perception') {
        if (fr.ph === 'sum') {
          const rows = V.CHANNELS.map((c, j) => ({ c, truth: Math.round(V.TRIALS[j] * 100), g: guesses[j], e: Math.abs(guesses[j] - V.TRIALS[j] * 100), sc: V.errScore(guesses[j], V.TRIALS[j]) }));
          const A = plot.axes(ctx, { x: 230, y: 30, w: 700, h: 280 }, [0, 50], [0, 5], { xticks: 5, yticks: 5, xlabel: 'your absolute error (percentage points)', yfmt: () => '' });
          rows.forEach((r, j) => { ctx.fillStyle = VCS.rgba(plot.pal[j], 0.65); const y0 = A.Y(5 - j - 0.2), y1 = A.Y(5 - j - 0.8); ctx.fillRect(A.X(0), y0, A.X(Math.min(50, r.e)) - A.X(0), y1 - y0); plot.label(ctx, r.c.name, 222, (y0 + y1) / 2 + 4, { size: 12, align: 'right', weight: 700 }); plot.label(ctx, `${Math.round(r.e)} pts`, A.X(Math.min(50, r.e)) + 6, (y0 + y1) / 2 + 4, { size: 11 }); });
          const order = rows.slice().sort((a, b) => a.e - b.e);
          side.innerHTML = `<table class="data"><thead><tr><th>channel</th><th>truth</th><th>your guess</th><th>error</th><th>log₂ score</th><th>your rank</th><th>typical rank</th></tr></thead><tbody>${rows.map(r => `<tr><td>${r.c.name}</td><td>${r.truth}%</td><td>${r.g}%</td><td>${Math.round(r.e)}</td><td>${f2(r.sc)}</td><td>${order.indexOf(r) + 1}</td><td>${r.c.rank}</td></tr>`).join('')}</tbody></table>`;
          calc.textContent = `mean error ${f2(rows.reduce((s, r) => s + r.e, 0) / rows.length)} points`;
          head.innerHTML = '<span class="ht-pill">Perception test</span><span class="ht-pill g">results</span>';
          return;
        }
        const j = fr.j, t = V.TRIALS[j], ch = V.CHANNELS[j].id, big = 1, small = t;
        const draw = (val, x, col) => {
          if (ch === 'position') { const base = 330, top = 40, X = x; plot.line(ctx, [[150, base], [850, base]], th.axis, 1.5); plot.line(ctx, [[150, top], [150, base]], th.axis, 1.5); plot.point(ctx, X, base - val * (base - top), 'circle', col, 9); }
          else if (ch === 'length') { const base = x < 500 ? 330 : 280; ctx.fillStyle = col; ctx.fillRect(x - 30, base - val * 250, 60, val * 250); }
          else if (ch === 'angle') { const cx = x, cy = 200, r = 110; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + val * Math.PI * 1.6); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, 2 * Math.PI); ctx.strokeStyle = th.axis; ctx.lineWidth = 1; ctx.stroke(); }
          else if (ch === 'area') { const rr = Math.sqrt(val) * 140; ctx.beginPath(); ctx.arc(x, 200, rr, 0, 2 * Math.PI); ctx.fillStyle = col; ctx.fill(); }
          else { ctx.fillStyle = `hsl(220, ${Math.round(val * 90)}%, ${Math.round(85 - val * 40)}%)`; ctx.fillRect(x - 110, 90, 220, 220); }
        };
        const leftBig = j % 2 === 0;
        draw(leftBig ? big : small, 300, '#2563eb'); draw(leftBig ? small : big, 700, '#2563eb');
        plot.label(ctx, leftBig ? 'A (larger)' : 'B (smaller)', 300, 365, { size: 12, align: 'center', weight: 700 }); plot.label(ctx, leftBig ? 'B (smaller)' : 'A (larger)', 700, 365, { size: 12, align: 'center', weight: 700 });
        const e = Math.abs(guesses[j] - t * 100);
        side.innerHTML = fr.ph === 'rev' ? `<table class="data"><tbody><tr><th>true ratio</th><td>${Math.round(t * 100)}%</td><th>your guess</th><td>${guesses[j]}%</td><th>error</th><td class="${e <= 5 ? 'ok' : e > 15 ? 'bad' : ''}">${Math.round(e)} points</td><th>log₂ score</th><td>${f2(V.errScore(guesses[j], t))}</td></tr></tbody></table>` : '';
        calc.textContent = fr.ph === 'rev' ? `B / A = ${Math.round(t * 100)}%   your estimate ${guesses[j]}%` : `your estimate: ${guesses[j]}%  (move the slider, then step forward)`;
        head.innerHTML = `<span class="ht-pill">Perception test</span><span class="ht-pill b">trial ${j + 1} / ${V.CHANNELS.length}</span><span class="ht-pill">${V.CHANNELS[j].name}</span>`;
        return;
      }
      // charts for questions
      const S = V.SALES, q = V.QUESTIONS[fr.ph], Q4 = S.data.map(r => r[3]);
      const L = { x: 60, y: 50, w: 380, h: 270 }, R = { x: 560, y: 50, w: 380, h: 270 };
      const GN = { bar: 'Sorted bar chart', line: 'Line chart', stack: '100% stacked bar', scatter: 'Scatter plot', focus: 'One highlight, rest grey' }, BN = { pie: 'Pie chart', table: 'Table of numbers', line: 'Line chart of raw values', twobars: 'Two separate bar charts', rainbow: 'Rainbow colours' };
      panelTitle(ctx, L.x, 28, true, GN[q.good]);
      panelTitle(ctx, R.x, 28, false, BN[q.bad]);
      const drawKind = (kind, box) => {
        if (kind === 'bar') { const o = Q4.map((v, i) => [v, S.products[i]]).sort((a, b) => b[0] - a[0]); bars(ctx, box, o.map(x => x[1]), o.map(x => x[0]), ['#2563eb'], { values: true }); }
        else if (kind === 'pie') pie(ctx, box.x + box.w / 2, box.y + box.h / 2, 110, Q4, PAL, S.products);
        else if (kind === 'line') lines(ctx, { x: box.x + 10, y: box.y, w: box.w - 70, h: box.h }, S.quarters, S.data, PAL, S.products);
        else if (kind === 'table') { plot.label(ctx, ['', ...S.quarters].join('      '), box.x + 20, box.y + 40, { size: 13, mono: true, weight: 800 }); S.data.forEach((r, k) => plot.label(ctx, [S.products[k].padEnd(6), ...r.map(v => String(v).padStart(3))].join('  '), box.x + 20, box.y + 80 + k * 34, { size: 13, mono: true })); }
        else if (kind === 'stack') { const tot = Q4.reduce((a, b) => a + b, 0); let acc = 0; Q4.forEach((v, k) => { const w = v / tot * box.w; ctx.fillStyle = PAL[k]; ctx.fillRect(box.x + acc, box.y + 90, w - 2, 80); plot.label(ctx, `${S.products[k]} ${Math.round(v / tot * 100)}%`, box.x + acc + w / 2, box.y + 195 + (k % 2) * 18, { size: 11.5, align: 'center', color: PAL[k], weight: 700 }); acc += w; }); plot.label(ctx, 'Q4 total = 100%', box.x, box.y + 80, { size: 11, color: th.muted }); }
        else if (kind === 'scatter') { const A = plot.axes(ctx, box, [0, 20], [30, 100], { xticks: 4, yticks: 7, xlabel: 'ad spend (k)', ylabel: 'sales' }); S.ads.forEach(([x, y]) => plot.point(ctx, A.X(x), A.Y(y), 'circle', '#2563eb', 6)); }
        else if (kind === 'twobars') { const lab = S.ads.map((_, k) => 'M' + (k + 1)); bars(ctx, { x: box.x, y: box.y, w: box.w, h: 110 }, lab, S.ads.map(a => a[0]), ['#94a3b8']); bars(ctx, { x: box.x, y: box.y + 155, w: box.w, h: 110 }, lab, S.ads.map(a => a[1]), ['#64748b']); plot.label(ctx, 'ad spend', box.x + box.w - 60, box.y - 4, { size: 11, color: th.muted }); plot.label(ctx, 'sales', box.x + box.w - 40, box.y + 151, { size: 11, color: th.muted }); }
        else if (kind === 'focus' || kind === 'rainbow') { const lab = ['Tea Q3', 'Coffee Q3', 'Tea Q4', 'Coffee Q4'], v = [S.data[0][2], S.data[1][2], S.data[0][3], S.data[1][3]]; bars(ctx, box, lab, v, kind === 'focus' ? ['#cbd5e1', '#cbd5e1', '#cbd5e1', '#ea580c'] : ['#dc2626', '#16a34a', '#2563eb', '#a855f7'], { values: true }); }
      };
      drawKind(q.good, L); drawKind(q.bad, R);
      plot.line(ctx, [[500, 20], [500, 350]], th.grid, 1.5);
      side.innerHTML = '';
      calc.textContent = `Question ${fr.ph + 1} of ${V.QUESTIONS.length}: ${q.q}`;
      head.innerHTML = `<span class="ht-pill">Chart for the question</span><span class="ht-pill g">${GN[q.good]}</span><span class="ht-pill r">${BN[q.bad]}</span>`;
    }
    function drawCtrl() {
      ctrl.innerHTML = '';
      if (mode !== 'perception') return;
      kit.slider(ctrl, 'your estimate: B as % of A', 0, 100, 1, 50, v => { if (cur && cur.j != null) { guesses[cur.j] = v; kit.rerender(); } });
    }
    kit.caption('Mode');
    const mb = {};
    const setMode = m => { mode = m; Object.entries(mb).forEach(([x, b]) => b.classList.toggle('on', x === m)); if (m === 'perception') guesses = V.TRIALS.map(() => 50); drawCtrl(); kit.setFrames(build(), false); };
    mb.anscombe = kit.button('Anscombe’s quartet', () => setMode('anscombe'));
    mb.perception = kit.button('Perception test', () => setMode('perception'));
    mb.charts = kit.button('Chart for the question', () => setMode('charts'));
    mb.anscombe.classList.add('on');
    return { frames: build(), render };
  });
})();
