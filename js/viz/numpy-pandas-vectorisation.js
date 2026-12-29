/* VisualCS simulation — NumPy and pandas vectorisation: one 12-element buffer seen through C-order, transposed and column-slice views (strides), shapes aligned from the right for broadcasting with stretched stride-0 cells (slider: the second operand’s shape, including one that fails), an outer product, naive versus pairwise float summation, and pandas groupby split-apply-combine plus a left merge, from VCS.prgb */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('numpy-pandas-vectorisation', function (kit) {
    const P = VCS.prgb, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const cv = plot.canvas(kit.stage, 1000, 440, 'Strides, broadcasting and split-apply-combine');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', BLUE = '#2563eb', PURPLE = '#7c3aed';
    const X = P.nd([4, 3], i => [2, 4, 9, 4, 6, 3, 6, 8, 6, 8, 2, 6][i]), colMean = P.reduce(X, 0).data.map(v => v / 4), rowMean = P.reduce(X, 1).data.map(v => v / 3);
    const OPS = [{ name: '(3,) column means', B: { shape: [3], strides: [1], offset: 0, data: colMean } }, { name: '(4, 1) row means', B: { shape: [4, 1], strides: [1, 1], offset: 0, data: rowMean } }, { name: '(1, 3) column means', B: { shape: [1, 3], strides: [3, 1], offset: 0, data: colMean } }, { name: '(4,) row means', B: { shape: [4], strides: [1], offset: 0, data: rowMean } }];
    let oi = 0;
    const fmt = v => Number.isInteger(v) ? String(v) : v.toFixed(2);
    function build() {
      const f = [], op = OPS[oi], sh = P.bShape(X.shape, op.B.shape);
      [['C order', X], ['X.T', P.transpose(X)], ['X[:, 1]', P.sliceCol(X, 1)]].forEach(([n, V], k) => f.push({ s: 0, panel: 'mem', V, n, t: `${n}: shape (${V.shape.join(', ')}), strides (${V.strides.map(v => v * 8).join(', ')}) bytes, offset ${V.offset * 8}${k ? ' — a view: same buffer, new header, nothing copied' : ' — row-major, the default'}`, x: 'Strides.' }));
      f.push({ s: 1, panel: 'align', op, sh, t: sh ? `align right: (${X.shape.join(', ')}) with (${op.B.shape.join(', ')}) → every axis equal or 1 → result (${sh.join(', ')})` : `align right: trailing sizes 3 and ${op.B.shape[op.B.shape.length - 1]} differ and neither is 1 → ValueError: operands could not be broadcast together`, x: 'Broadcast rules.' });
      if (sh) { const R = P.bop(X, op.B, (a, b) => a - b), bv = P.bView(op.B, sh); f.push({ s: 2, panel: 'grid', op, R, bv, t: `X − ${op.name}: the operand is stretched with strides (${bv.strides.join(', ')}) — a 0 means “reuse the same element” · ${oi === 1 ? 'each row now sums to 0' : 'each column now sums to 0'}`, x: 'Stride-0 stretch.' }); }
      else f.push({ s: 2, panel: 'grid', op, R: null, t: 'fix: give the vector a size-1 axis — rowMean[:, None] or X.mean(axis=1, keepdims=True) has shape (4, 1)', x: 'Fix.' });
      const col = P.nd([3, 1], i => i + 1), row = P.nd([1, 4], i => 10 * (i + 1)); f.push({ s: 3, panel: 'outer', O: P.bop(col, row, (a, b) => a * b), t: '(3, 1) × (1, 4): both operands stretch → a (3, 4) multiplication table with no loop and no copies', x: 'Outer product.' });
      const sm = P.sums(); f.push({ s: 4, panel: 'sum', sm, t: `0.1 added 1,000,000 times: naive ${sm.naive.toFixed(10)} (error ${(sm.naive - sm.exact).toExponential(2)}), pairwise ${sm.pairwise.toFixed(10)} — NumPy’s float sum is pairwise`, x: 'Summation.' });
      const g = P.groupby(P.SALES, 'region', 'units', 'sum'); f.push({ s: 5, panel: 'group', g, t: `df.groupby("region")["units"].sum(): split 8 rows into 3 groups, sum each, combine → ${g.map(([k, v]) => k + ' ' + v).join(', ')}`, x: 'groupby.' });
      const lm = P.merge(P.SALES, P.MANAGERS, 'region', 'left'); f.push({ s: 5, panel: 'merge', lm, end: true, t: `pd.merge(sales, managers, on="region", how="left"): ${lm.length} rows; East has no manager → NaN (inner would drop those 2 rows; West appears only with how="outer")`, x: 'merge.' });
      return f;
    }
    const cell = (ctx, th, x, y, w, h, txt, col, alpha, dash) => { ctx.fillStyle = col ? VCS.rgba(col, alpha) : th.surface; ctx.fillRect(x, y, w, h); ctx.strokeStyle = col || th.grid; ctx.lineWidth = 1.5; if (dash) ctx.setLineDash([4, 3]); ctx.strokeRect(x, y, w, h); ctx.setLineDash([]); plot.label(ctx, txt, x + w / 2, y + h / 2 + 5, { size: 14, mono: true, weight: 700, align: 'center', color: th.text }); };
    function grid(ctx, th, A, x0, y0, cw, ch, col, title, ghost) { const sh = A.shape.length === 1 ? [1, A.shape[0]] : A.shape; plot.label(ctx, title, x0, y0 - 12, { size: 14, weight: 800, color: col });
      for (let i = 0; i < sh[0]; i++) for (let j = 0; j < sh[1]; j++) { const v = A.shape.length === 1 ? P.at(A, [j]) : P.at(A, [i, j]), g = ghost && ghost(i, j); cell(ctx, th, x0 + j * cw, y0 + i * ch, cw - 4, ch - 4, fmt(v), col, g ? 0.06 : 0.2, g); } }
    function render(i, fr) {
      cv.clear(); const ctx = cv.ctx, th = plot.theme();
      if (fr.panel === 'mem') { const V = fr.V; plot.label(ctx, 'buffer (12 × float64, byte offsets below)', 30, 40, { size: 14, weight: 800, color: th.muted });
        const order = []; P.idxIter(V.shape, ix => order.push(V.offset + ix.reduce((s, x, k) => s + x * V.strides[k], 0)));
        X.data.forEach((v, k) => { const pos = order.indexOf(k); cell(ctx, th, 30 + k * 78, 60, 72, 50, String(v), pos >= 0 ? GREEN : null, 0.25); plot.label(ctx, String(k * 8), 66 + k * 78, 128, { size: 11, mono: true, align: 'center', color: th.muted }); if (pos >= 0) plot.label(ctx, '#' + pos, 66 + k * 78, 52, { size: 11, mono: true, weight: 800, align: 'center', color: GREEN }); });
        grid(ctx, th, V, 330, 200, 80, 48, BLUE, `${fr.n}: shape (${V.shape.join(', ')}) · strides (${V.strides.map(v => v * 8).join(', ')})`);
        plot.label(ctx, '#k = visiting order when iterating the view', 30, 420, { size: 12, color: th.muted });
      } else if (fr.panel === 'align') { const a = X.shape, b = fr.op.B.shape, n = Math.max(a.length, b.length), x0 = 520;
        [[a, 'X', BLUE, 120], [b, fr.op.name, PURPLE, 200]].forEach(([s, nm, col, y]) => { plot.label(ctx, nm, x0 - 30 - 80 * n, y + 30, { size: 15, weight: 800, align: 'right', color: col }); for (let k = 0; k < n; k++) { const v = s[s.length - n + k]; cell(ctx, th, x0 - 80 * (n - k), y, 70, 50, v === undefined ? '·' : String(v), v === undefined ? null : col, 0.2, v === undefined); } });
        for (let k = 0; k < n; k++) { const x = a[a.length - n + k] ?? 1, y = b[b.length - n + k] ?? 1, ok = x === y || x === 1 || y === 1; cell(ctx, th, x0 - 80 * (n - k), 300, 70, 50, ok ? String(Math.max(x, y)) : '✗', ok ? GREEN : RED, 0.25); }
        plot.label(ctx, fr.sh ? 'result' : 'error', x0 - 30 - 80 * n, 330, { size: 15, weight: 800, align: 'right', color: fr.sh ? GREEN : RED });
        plot.label(ctx, 'compare from the trailing axis: equal, or one of them is 1 · missing axes count as 1', 640, 140, { size: 13, color: th.muted });
      } else if (fr.panel === 'grid') { grid(ctx, th, X, 40, 90, 72, 52, BLUE, 'X (4, 3)');
        if (fr.R) { const B = fr.op.B, bs = B.shape, ghost = (i, j) => (bs.length === 1 || bs[0] === 1) ? i > 0 : j > 0; const bv = fr.bv; const show = { shape: [4, 3], strides: bv.strides, offset: 0, data: B.data };
          plot.label(ctx, '−', 290, 200, { size: 30, weight: 800, align: 'center', color: th.text }); grid(ctx, th, show, 320, 90, 72, 52, PURPLE, `stretched ${fr.op.name}`, ghost);
          plot.label(ctx, '=', 570, 200, { size: 30, weight: 800, align: 'center', color: th.text }); grid(ctx, th, fr.R, 600, 90, 90, 52, GREEN, 'result (4, 3)');
          plot.label(ctx, 'dashed cells are not stored: they reuse the real element via stride 0', 500, 400, { size: 13, align: 'center', color: th.muted }); }
        else { plot.label(ctx, '(4, 3) − (4,)  →  ValueError', 500, 380, { size: 18, mono: true, weight: 800, align: 'center', color: RED }); grid(ctx, th, OPS[3].B, 320, 300, 90, 40, RED, 'row means (4,) laid along the last axis'); }
      } else if (fr.panel === 'outer') { const col = P.nd([3, 1], i => i + 1), row = P.nd([1, 4], i => 10 * (i + 1));
        grid(ctx, th, col, 120, 160, 70, 52, PURPLE, '(3, 1)'); grid(ctx, th, row, 330, 70, 90, 52, AMBER, '(1, 4)'); grid(ctx, th, fr.O, 330, 160, 90, 52, GREEN, '');
        plot.label(ctx, '×', 240, 210, { size: 30, weight: 800, align: 'center', color: th.text });
      } else if (fr.panel === 'sum') { const S = fr.sm, rows = [['naive loop', S.naive - S.exact, RED], ['pairwise (NumPy)', S.pairwise - S.exact, GREEN], ['compensated (Kahan)', S.kahan - S.exact, BLUE]];
        plot.label(ctx, 'exact answer: 100000 · error = computed − exact', 500, 70, { size: 16, weight: 800, align: 'center', color: th.text });
        rows.forEach(([n, e, col], k) => { const y = 130 + k * 85, w = e === 0 ? 4 : 500; ctx.fillStyle = VCS.rgba(col, 0.3); ctx.fillRect(330, y, w, 50); ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.strokeRect(330, y, w, 50); plot.label(ctx, n, 315, y + 31, { size: 15, weight: 800, align: 'right', color: th.text }); plot.label(ctx, e === 0 ? '0' : e.toExponential(2), e === 0 ? 345 : 340, y + 31, { size: 15, mono: true, weight: 800, color: e === 0 ? col : th.text }); });
      } else if (fr.panel === 'group') { const regs = fr.g.map(x => x[0]), cols = { East: BLUE, North: GREEN, South: AMBER };
        plot.label(ctx, 'split', 140, 40, { size: 15, weight: 800, align: 'center', color: th.muted }); plot.label(ctx, 'apply sum', 540, 40, { size: 15, weight: 800, align: 'center', color: th.muted }); plot.label(ctx, 'combine', 860, 40, { size: 15, weight: 800, align: 'center', color: th.muted });
        P.SALES.forEach((r, k) => cell(ctx, th, 30, 60 + k * 44, 230, 38, `${r.region} ${r.product} ${r.units}`, cols[r.region], 0.2));
        regs.forEach((g, k) => { const items = P.SALES.filter(r => r.region === g).map(r => r.units); cell(ctx, th, 360, 80 + k * 110, 360, 60, `${items.join(' + ')} = ${fr.g[k][1]}`, cols[g], 0.2); plot.arrow(ctx, 262, 80 + k * 110 + 30, 356, 80 + k * 110 + 30, th.muted, { w: 1.5 }); cell(ctx, th, 780, 80 + k * 110, 160, 60, `${g}  ${fr.g[k][1]}`, cols[g], 0.35); plot.arrow(ctx, 722, 110 + k * 110, 776, 110 + k * 110, th.muted, { w: 1.5 }); });
      } else if (fr.panel === 'merge') { plot.label(ctx, 'sales (left)', 40, 40, { size: 14, weight: 800, color: BLUE }); plot.label(ctx, 'managers', 380, 40, { size: 14, weight: 800, color: PURPLE }); plot.label(ctx, 'left merge on region', 620, 40, { size: 14, weight: 800, color: GREEN });
        P.SALES.forEach((r, k) => cell(ctx, th, 40, 55 + k * 44, 250, 38, `${r.region} ${r.product} ${r.units}`, BLUE, 0.15));
        P.MANAGERS.forEach((m, k) => cell(ctx, th, 380, 55 + k * 44, 180, 38, `${m.region} ${m.manager}`, PURPLE, m.region === 'West' ? 0.05 : 0.2, m.region === 'West'));
        fr.lm.forEach((r, k) => cell(ctx, th, 620, 55 + k * 44, 340, 38, `${r.region} ${r.product} ${r.units} ${r.manager ?? 'NaN'}`, r.manager ? GREEN : RED, 0.18));
        plot.label(ctx, 'West (dashed) has no sales, so a left merge leaves it out', 380, 220, { size: 12, color: th.muted });
      }
      head.innerHTML = `<span class="ht-pill">${['STRIDES', 'ALIGN', 'BROADCAST', 'OUTER', 'SUMMATION', 'PANDAS'][fr.s]}</span><span class="ht-pill b">operand ${OPS[oi].name}</span>`;
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'operand', 0, 3, 1, oi, v => { oi = Math.round(v); kit.setFrames(build(), true); }, v => OPS[Math.round(v)].name);
    return { frames: build(), render };
  });
})();
