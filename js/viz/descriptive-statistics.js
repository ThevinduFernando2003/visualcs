/* VisualCS simulation — sort, median, quartiles/box plot, mean and deviations, histogram and shape; ordinal frequency, cumulative and median category */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('descriptive-statistics', function (kit) {
    const D = VCS.desc, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const cv = kit.h('div', {}); kit.stage.appendChild(cv);
    const C = plot.canvas(cv, 1000, 360, 'Dot plot, histogram and box plot of the data');
    const side = kit.h('div', { class: 'gt-side', style: 'overflow-x:auto' }); kit.stage.appendChild(side);
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ed = kit.h('div', { class: 'lp-panel' }); kit.below.appendChild(ed);
    const ctrl = kit.h('div', { class: 'sliders' }); kit.below.appendChild(ctrl);
    const f = x => String(D.r(x)).replace('-', '−');
    let mode = 'metric', pid = 'commute', text = D.presets.commute.text, vals, st, bins = 6, err = '', ax = null;

    function build() {
      err = '';
      if (mode === 'ord') {
        const T = D.catTable(D.ordinal.labels, D.ordinal.counts, true);
        return [
          { s: 0, ph: 0, t: `Ordinal data: ${T.n} answers`, x: 'Categories have an order (Never < … < Always) but no meaningful distances — so no mean. Count each label: frequency.' },
          { s: 4, ph: 1, t: 'Normalised frequency', x: 'Divide each count by n: the share of answers per label (sums to 100%).' },
          { s: 1, ph: 2, t: `Cumulative share → median = ${T.median}`, x: `Running totals in the label order. The median is the first label whose cumulative count reaches position (n + 1)/2 = ${(T.n + 1) / 2}.` },
          { s: 5, ph: 3, t: `Mode ${T.mode}, median ${T.median}`, x: 'Mode = most frequent label; median from the cumulative step chart. Both are valid for ordinal data; a mean of coded labels would assume equal gaps.', end: true }
        ];
      }
      try { vals = D.parse(text); } catch (e) { err = e.message; vals = D.parse(D.presets[pid].text); }
      st = D.stats(vals);
      const unit = D.presets[pid] && D.presets[pid].text === text ? D.presets[pid].unit : '';
      return [
        { s: 0, ph: 0, t: `${st.n} values${unit ? ' (' + unit + ')' : ''}`, x: 'Metric (continuous) data — every summary is allowed. Each dot is one value. Click the axis to add a value.' },
        { s: 1, ph: 1, t: `Sorted: median = ${f(st.median)}`, x: `Position (n + 1)/2 = ${st.medPos}${st.medPos % 1 ? ' — halfway between two values' : ''}. ${st.modes.length ? `Mode: ${st.modes.join(', ')} (appears ${st.modeCount}×).` : 'No value repeats, so there is no mode.'}` },
        { s: 2, ph: 2, t: `Quartiles: Q1 = ${f(st.q1)}, Q3 = ${f(st.q3)}, IQR = ${f(st.iqr)}`, x: `Q1 at position ${st.q1Pos}, Q3 at ${st.q3Pos}. Fences at Q1 − 1.5·IQR = ${f(st.fence[0])} and Q3 + 1.5·IQR = ${f(st.fence[1])}. Five-number summary: ${st.min}, ${f(st.q1)}, ${f(st.median)}, ${f(st.q3)}, ${st.max}. ${st.outliers.length ? `Outliers: ${st.outliers.join(', ')}.` : 'No outliers.'}` },
        { s: 3, ph: 3, t: `Mean = ${f(st.mean)}, s = ${f(st.sdS)}`, x: `x̄ = ${D.r(st.sum)}/${st.n}. Sample variance s² = Σ(x − x̄)²/(n − 1) = ${f(st.ss)}/${st.n - 1} = ${f(st.varS)} (population formula ÷ n gives ${f(st.varP)}). The band shows x̄ ± s.` },
        { s: 4, ph: 4, t: `Histogram with ${bins} equal-width bins`, x: `Bin width (max − min)/${bins} = ${f((st.max - st.min) / bins)}. The table gives frequency, normalised and cumulative frequency. Change the bin count with the slider.` },
        { s: 5, ph: 5, t: `Shape: ${D.shape(st)}`, x: `Skewness g₁ = ${f(st.skew)}; mean ${st.mean > st.median ? '>' : st.mean < st.median ? '<' : '='} median (${f(st.mean)} vs ${f(st.median)}). ${Math.abs(st.skew) >= 0.3 ? 'Prefer median and IQR as the summary.' : 'Mean and SD summarise it well.'}`, end: true }
      ];
    }
    function renderOrd(f0) {
      const ctx = C.ctx, th = plot.theme(), T = D.catTable(D.ordinal.labels, D.ordinal.counts, true), k = T.rows.length;
      const box = { x: 70, y: 22, w: 880, h: 270 }, ymax = f0.ph >= 2 ? 1 : f0.ph === 1 ? 0.5 : Math.max(...D.ordinal.counts) * 1.2;
      ax = null;
      const A = plot.axes(ctx, box, [0, k], [0, ymax], { xticks: k, yticks: 5, grid: true, xfmt: () => '', yfmt: v => (f0.ph >= 1 ? Math.round(v * 100) + '%' : String(Math.round(v))), ylabel: f0.ph === 0 ? 'frequency' : f0.ph === 1 ? 'share' : 'cumulative share' });
      T.rows.forEach((rw, j) => {
        const val = f0.ph === 0 ? rw.f : f0.ph === 1 ? rw.rel : rw.rel * (f0.ph >= 2 ? 1 : 1), x0 = A.X(j + 0.15), x1 = A.X(j + 0.85);
        const isMode = rw.l === T.mode && f0.ph === 3;
        ctx.fillStyle = VCS.rgba(isMode ? '#d97706' : '#0d9488', 0.6); const hv = f0.ph >= 2 ? rw.rel : val; ctx.fillRect(x0, A.Y(hv), x1 - x0, A.Y(0) - A.Y(hv));
        plot.label(ctx, rw.l, A.X(j + 0.5), box.y + box.h + 30, { size: 12, align: 'center', color: rw.l === T.median && f0.ph >= 2 ? '#7c3aed' : th.text, weight: 700 });
        plot.label(ctx, f0.ph === 0 ? String(rw.f) : Math.round(rw.rel * 1000) / 10 + '%', A.X(j + 0.5), A.Y(hv) - 6, { size: 11, align: 'center' });
      });
      if (f0.ph >= 2) {
        const pts = [[A.X(0), A.Y(0)]]; T.rows.forEach((rw, j) => { pts.push([A.X(j), A.Y(rw.crel)]); pts.push([A.X(j + 1), A.Y(rw.crel)]); });
        pts.splice(1, 0, [A.X(0), A.Y(T.rows[0].crel)]);
        plot.line(ctx, T.rows.flatMap((rw, j) => [[A.X(j), A.Y(rw.crel)], [A.X(j + 1), A.Y(rw.crel)]]), '#7c3aed', 3);
        plot.line(ctx, [[box.x, A.Y(0.5)], [box.x + box.w, A.Y(0.5)]], '#7c3aed', 1.5, [6, 4]);
        plot.label(ctx, '50%', box.x + box.w - 4, A.Y(0.5) - 6, { size: 11, align: 'right', color: '#7c3aed', weight: 800 });
      }
      side.innerHTML = `<table class="data"><thead><tr><th>label</th><th>frequency</th><th>normalised</th><th>cumulative</th><th>cum. normalised</th></tr></thead><tbody>${T.rows.map(rw => `<tr><td class="${(f0.ph === 3 && rw.l === T.mode) ? 'hl' : ''}">${rw.l}</td><td>${rw.f}</td><td>${f0.ph >= 1 ? Math.round(rw.rel * 1000) / 10 + '%' : ''}</td><td class="${f0.ph >= 2 && rw.l === T.median ? 'ok' : ''}">${f0.ph >= 2 ? rw.cum : ''}</td><td>${f0.ph >= 2 ? Math.round(rw.crel * 1000) / 10 + '%' : ''}</td></tr>`).join('')}</tbody></table>`;
      calc.textContent = `n = ${T.n}   mode = ${T.mode}${f0.ph >= 2 ? `   median position (n + 1)/2 = ${(T.n + 1) / 2} → ${T.median}` : ''}`;
      head.innerHTML = `<span class="ht-pill">Ordinal</span><span class="ht-pill b">n = ${T.n}</span>${f0.ph >= 2 ? `<span class="ht-pill g">median ${T.median}</span>` : ''}`;
    }
    function render(i, fr) {
      C.clear();
      if (mode === 'ord') return renderOrd(fr);
      const ctx = C.ctx, th = plot.theme(), pad = (st.max - st.min) * 0.06 || 1, xr = [st.min - pad, st.max + pad];
      const top = { x: 70, y: 18, w: 880, h: 200 };
      const FT = D.freqTable(vals, bins), hmax = Math.max(...FT.rows.map(rw => rw.f));
      // dot plot stacking
      const X = v => top.x + (v - xr[0]) / (xr[1] - xr[0]) * top.w;
      const stack = {}, dots = st.s.map((v, j) => { const key = Math.round(X(v) / 11); stack[key] = (stack[key] || 0) + 1; return [v, stack[key], j]; });
      const dmax = Math.max(...Object.values(stack));
      const useHist = fr.ph >= 4, ymax = useHist ? Math.ceil(hmax * 1.15) : Math.max(6, dmax + 1);
      ax = plot.axes(ctx, top, xr, [0, ymax], { xticks: 10, yticks: useHist ? (ymax <= 12 ? ymax : 6) : 1, xlabel: '', ylabel: useHist ? 'frequency' : '', grid: useHist, fmt: v => String(D.r(v, 1)) });
      if (useHist) FT.rows.forEach(rw => { const x0 = ax.X(rw.a), x1 = ax.X(rw.b); ctx.fillStyle = 'rgba(13,148,136,.45)'; ctx.fillRect(x0 + 1, ax.Y(rw.f), x1 - x0 - 2, ax.Y(0) - ax.Y(rw.f)); ctx.strokeStyle = '#0d9488'; ctx.strokeRect(x0 + 1, ax.Y(rw.f), x1 - x0 - 2, ax.Y(0) - ax.Y(rw.f)); });
      const medIdx = st.medPos % 1 ? [Math.floor(st.medPos) - 1, Math.ceil(st.medPos) - 1] : [st.medPos - 1];
      dots.forEach(([v, h, j]) => {
        const y = top.y + top.h - h * 13 + 2, isMed = fr.ph >= 1 && medIdx.includes(j), out = fr.ph >= 2 && (v < st.fence[0] || v > st.fence[1]);
        plot.point(ctx, X(v), useHist ? top.y + top.h - 6 : y, out ? 'diamond' : 'circle', out ? '#dc2626' : isMed ? '#7c3aed' : '#0f766e', useHist ? 3.5 : 5.5, { alpha: useHist ? 0.5 : 1 });
        if (fr.ph === 1 && !useHist) plot.label(ctx, String(j + 1), X(v), y - 9, { size: 9, align: 'center', color: isMed ? '#7c3aed' : th.faint });
      });
      if (fr.ph >= 3) { ctx.fillStyle = fr.ph === 3 ? 'rgba(217,119,6,.12)' : 'rgba(0,0,0,0)'; ctx.fillRect(X(st.mean - st.sdS), top.y, X(st.mean + st.sdS) - X(st.mean - st.sdS), top.h); plot.line(ctx, [[X(st.mean), top.y], [X(st.mean), top.y + top.h]], '#d97706', 2.5); plot.label(ctx, `x̄ ${f(st.mean)}`, X(st.mean) + 4, top.y + 14, { size: 11, color: '#d97706', weight: 800 }); }
      if (fr.ph >= 1) { plot.line(ctx, [[X(st.median), top.y], [X(st.median), top.y + top.h]], '#7c3aed', 2, [5, 4]); plot.label(ctx, `median ${f(st.median)}`, X(st.median) - 4, top.y + 30, { size: 11, color: '#7c3aed', weight: 800, align: 'right' }); }
      // box plot
      if (fr.ph >= 2) {
        const by = 280, bh = 34; ctx.strokeStyle = th.text; ctx.lineWidth = 2;
        ctx.fillStyle = 'rgba(124,58,237,.15)'; ctx.fillRect(X(st.q1), by - bh / 2, X(st.q3) - X(st.q1), bh); ctx.strokeRect(X(st.q1), by - bh / 2, X(st.q3) - X(st.q1), bh);
        plot.line(ctx, [[X(st.median), by - bh / 2], [X(st.median), by + bh / 2]], '#7c3aed', 3);
        plot.line(ctx, [[X(st.whisker[0]), by], [X(st.q1), by]], th.text, 2); plot.line(ctx, [[X(st.q3), by], [X(st.whisker[1]), by]], th.text, 2);
        [st.whisker[0], st.whisker[1]].forEach(w => plot.line(ctx, [[X(w), by - 10], [X(w), by + 10]], th.text, 2));
        st.outliers.forEach(o => plot.point(ctx, X(o), by, 'diamond', '#dc2626', 6));
        [[st.fence[0], 'fence'], [st.fence[1], 'fence']].forEach(([v]) => { if (v > xr[0] && v < xr[1]) plot.line(ctx, [[X(v), by - 26], [X(v), by + 26]], '#16a34a', 1.3, [4, 4]); });
        [[st.whisker[0], 'min*'], [st.q1, 'Q1'], [st.median, 'Q2'], [st.q3, 'Q3'], [st.whisker[1], 'max*']].forEach(([v, l], j) => plot.label(ctx, `${l} ${f(v)}`, X(v), by + (j % 2 ? -bh / 2 - 6 : bh / 2 + 16), { size: 10.5, align: 'center', color: th.muted }));
        if (st.outliers.length) plot.label(ctx, '* whisker ends at the furthest value inside the fences', 70, 348, { size: 10.5, color: th.faint });
      }
      // side panels
      if (fr.ph === 3) side.innerHTML = `<table class="data"><thead><tr><th>x</th>${st.s.map(v => `<td>${v}</td>`).join('')}</tr></thead><tbody><tr><th>x − x̄</th>${st.s.map(v => `<td>${f(v - st.mean)}</td>`).join('')}</tr><tr><th>(x − x̄)²</th>${st.s.map(v => `<td>${D.r((v - st.mean) ** 2, 1)}</td>`).join('')}</tr></tbody></table>`;
      else if (fr.ph >= 4) side.innerHTML = `<table class="data"><thead><tr><th>bin</th><th>frequency</th><th>normalised</th><th>cumulative</th><th>cum. normalised</th></tr></thead><tbody>${FT.rows.map((rw, j) => `<tr><td>[${f(rw.a)}, ${f(rw.b)}${j === FT.rows.length - 1 ? ']' : ')'}</td><td>${rw.f}</td><td>${Math.round(rw.rel * 1000) / 10}%</td><td>${rw.cum}</td><td>${Math.round(rw.crel * 1000) / 10}%</td></tr>`).join('')}</tbody></table>`;
      else side.innerHTML = '';
      calc.textContent = `n = ${st.n}   mean = ${f(st.mean)}   median = ${f(st.median)}   s = ${f(st.sdS)}   IQR = ${f(st.iqr)}   range = ${f(st.range)}   skew = ${f(st.skew)}${err ? '   ⚠ ' + err : ''}`;
      head.innerHTML = `<span class="ht-pill">Metric</span><span class="ht-pill b">n = ${st.n}</span>${fr.ph >= 5 ? `<span class="ht-pill ${Math.abs(st.skew) < 0.3 ? 'g' : 'r'}">${D.shape(st)}</span>` : ''}`;
    }
    C.cv.addEventListener('click', e => {
      if (mode !== 'metric' || !ax) return;
      const [px, py] = C.pos(e); if (py > 240 || px < 70 || px > 950) return;
      const v = D.r(ax.ix(px), vals.every(Number.isInteger) ? 0 : 1);
      text = text.trim() + ' ' + v; drawEd(); kit.setFrames(build(), true);
    });
    function drawEd() {
      ed.innerHTML = '';
      const row = kit.h('div', { class: 'lp-row' }); ed.appendChild(row);
      row.appendChild(kit.h('span', { class: 'sim-cap' }, 'Data'));
      Object.entries(D.presets).forEach(([id, p]) => { const b = kit.h('button', { class: 'btn btn-sm' + (mode === 'metric' && text === p.text ? ' on' : ''), type: 'button' }, p.name); b.addEventListener('click', () => { mode = 'metric'; pid = id; text = p.text; drawEd(); kit.setFrames(build(), false); }); row.appendChild(b); });
      const ob = kit.h('button', { class: 'btn btn-sm' + (mode === 'ord' ? ' on' : ''), type: 'button' }, D.ordinal.name); ob.addEventListener('click', () => { mode = 'ord'; drawEd(); kit.setFrames(build(), false); }); row.appendChild(ob);
      if (mode !== 'metric') return;
      const ta = kit.h('textarea', { class: 'gt-ta', spellcheck: 'false', 'aria-label': 'Values', style: 'min-height:56px' }); ta.value = text; ed.appendChild(ta);
      const r2 = kit.h('div', { class: 'lp-row' }); ed.appendChild(r2);
      const go = kit.h('button', { class: 'btn btn-sm btn-primary', type: 'button' }, 'Apply'); r2.appendChild(go);
      const msg = kit.h('span', { class: 'asm-err', role: 'status' }); r2.appendChild(msg);
      go.addEventListener('click', () => { text = ta.value; const fr = build(); msg.textContent = err ? '⚠ ' + err : '✔ updated'; kit.setFrames(fr, true); });
    }
    drawEd();
    kit.slider(ctrl, 'histogram bins', 3, 12, 1, bins, v => { bins = v; kit.setFrames(build(), true); });
    return { frames: build(), render };
  });
})();
