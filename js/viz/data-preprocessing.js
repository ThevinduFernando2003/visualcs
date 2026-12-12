/* VisualCS simulation — a messy table goes through profiling, consistency, IQR outliers, imputation, binning, normalisation and encoding */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('data-preprocessing', function (kit) {
    const P = VCS.prep, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const cv = kit.h('div', {}); kit.stage.appendChild(cv);
    const C = plot.canvas(cv, 1000, 130, 'Strip chart of the column being processed');
    const tbl = kit.h('div', { class: 'gt-side', style: 'overflow-x:auto' }); kit.stage.appendChild(tbl);
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ed = kit.h('div', { class: 'lp-panel' }); kit.below.appendChild(ed);
    const ctrl = kit.h('div', { class: 'sliders' }); kit.below.appendChild(ctrl);
    const o = { k: 1.5, impute: 'median', bin: 'means', norm: 'minmax' };
    const SIDX = [0, 1, 2, 3, 4, 4, 5];
    let R;
    function build() {
      R = P.pipeline(o);
      return R.stages.map((st, j) => ({ s: SIDX[j], k: j, t: `${j}. ${st.title}`, x: st.note, end: j === R.stages.length - 1 }));
    }
    const cell = v => (v == null ? '∅' : typeof v === 'number' ? String(Math.round(v * 1000) / 1000).replace('-', '−') : VCS.esc(String(v)).replace(/^ /, '␣'));
    function strip(f) {
      const ctx = C.ctx, th = plot.theme(); C.clear();
      cv.style.display = f.k === 2 || f.k === 4 ? '' : 'none';
      if (f.k === 2) {
        const before = R.stages[1].rows.filter(r => !R.stages[1].removed.has(r.id) && r.age != null).map(r => r.age), F = R.fences.age;
        const xr = [0, Math.max(220, F.hi + 10)], ax = { X: v => 60 + (v - xr[0]) / (xr[1] - xr[0]) * 900 };
        ctx.fillStyle = 'rgba(22,163,74,.12)'; ctx.fillRect(ax.X(Math.max(xr[0], F.lo)), 30, ax.X(F.hi) - ax.X(Math.max(xr[0], F.lo)), 60);
        ctx.fillStyle = 'rgba(37,99,235,.22)'; ctx.fillRect(ax.X(F.q1), 42, ax.X(F.q3) - ax.X(F.q1), 36);
        [[F.q1, 'Q1'], [F.q3, 'Q3'], [F.hi, 'upper fence'], [Math.max(xr[0], F.lo), 'lower fence']].forEach(([v, l]) => { plot.line(ctx, [[ax.X(v), 26], [ax.X(v), 96]], l.includes('fence') ? '#16a34a' : '#2563eb', 1.6, l.includes('fence') ? [5, 4] : null); plot.label(ctx, `${l} ${Math.round(v * 100) / 100}`, ax.X(v), 20, { size: 10.5, align: 'center', color: th.muted }); });
        before.forEach((v, j) => plot.point(ctx, ax.X(v), 60 + ((j % 3) - 1) * 9, 'circle', v > F.hi || v < F.lo ? '#dc2626' : '#0f766e', 5.5));
        plot.line(ctx, [[60, 108], [960, 108]], th.axis, 1); for (let t = 0; t <= xr[1]; t += 20) plot.label(ctx, String(t), ax.X(t), 124, { size: 10, align: 'center', color: th.faint });
        plot.label(ctx, 'age', 20, 64, { size: 12, color: th.muted, weight: 700 });
      } else if (f.k === 4) {
        const B = R.bins, all = B.bins.flat(), xr = [Math.min(...all) - 5, Math.max(...all) + 5], X = v => 60 + (v - xr[0]) / (xr[1] - xr[0]) * 900;
        B.bins.forEach((b, j) => { const col = plot.pal[j % plot.pal.length]; ctx.fillStyle = VCS.rgba(col, 0.12); ctx.fillRect(X(b[0]) - 8, 30, X(b[b.length - 1]) - X(b[0]) + 16, 70); b.forEach((v, q) => { plot.point(ctx, X(v), 50, 'circle', col, 5.5, { alpha: 0.5 }); plot.line(ctx, [[X(v), 55], [X(B.smooth[j][q]), 82]], VCS.rgba(col, 0.6), 1.2); plot.point(ctx, X(B.smooth[j][q]), 86, 'diamond', col, 6); }); plot.label(ctx, `bin ${j + 1}`, (X(b[0]) + X(b[b.length - 1])) / 2, 24, { size: 10.5, align: 'center', color: col, weight: 800 }); });
        plot.label(ctx, 'raw', 14, 54, { size: 11, color: th.muted }); plot.label(ctx, 'smoothed', 6, 90, { size: 11, color: th.muted });
        plot.line(ctx, [[60, 108], [960, 108]], th.axis, 1); const step = 10; for (let t = Math.ceil(xr[0] / step) * step; t <= xr[1]; t += step) plot.label(ctx, String(t), X(t), 124, { size: 10, align: 'center', color: th.faint });
      }
    }
    function render(i, f) {
      const st = R.stages[f.k];
      strip(f);
      const cols = ['id', ...st.cols];
      tbl.innerHTML = `<table class="data"><thead><tr>${cols.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${st.rows.map(r => `<tr${st.removed.has(r.id) ? ' style="text-decoration:line-through;opacity:.55"' : ''}>${cols.map(c => `<td class="${st.removed.has(r.id) ? 'bad' : st.changed.has(r.id + ':' + c) ? 'hl' : r[c] == null && c !== 'id' ? 'bad' : ''}">${c === 'id' ? '#' + r.id : cell(r[c])}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
      calc.textContent = st.calc.replace(/-(\d)/g, '−$1');
      const miss = st.rows.filter(r => !st.removed.has(r.id)).reduce((s, r) => s + st.cols.filter(c => r[c] == null).length, 0);
      head.innerHTML = `<span class="ht-pill">Stage ${f.k} / ${R.stages.length - 1}</span><span class="ht-pill b">${st.rows.length - st.removed.size} rows</span><span class="ht-pill ${miss ? 'r' : 'g'}">${miss} missing cells</span>${st.changed.size ? `<span class="ht-pill">${st.changed.size} cells changed</span>` : ''}`;
    }
    function drawEd() {
      ed.innerHTML = '';
      const group = (label, key, opts) => { const row = kit.h('div', { class: 'lp-row' }); ed.appendChild(row); row.appendChild(kit.h('span', { class: 'sim-cap' }, label)); opts.forEach(([v, l]) => { const b = kit.h('button', { class: 'btn btn-sm' + (o[key] === v ? ' on' : ''), type: 'button' }, l); b.addEventListener('click', () => { o[key] = v; drawEd(); kit.setFrames(build(), true); }); row.appendChild(b); }); };
      group('Impute metric with', 'impute', [['median', 'Median'], ['mean', 'Mean'], ['class', 'Class-conditional mean']]);
      group('Bin smoothing by', 'bin', [['means', 'Means'], ['medians', 'Medians'], ['boundaries', 'Boundaries']]);
      group('Normalise by', 'norm', [['minmax', 'Min–max'], ['z', 'z-score'], ['decimal', 'Decimal scaling']]);
    }
    drawEd();
    kit.slider(ctrl, 'IQR multiplier k', 1, 3, 0.5, o.k, v => { o.k = v; kit.setFrames(build(), true); });
    return { frames: build(), render };
  });
})();
