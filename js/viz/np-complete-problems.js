/* VisualCS simulation — the NP-complete family: Karp’s reduction tree from SAT, the 3-SAT → subset-sum digit table built row by row, a satisfying assignment’s rows summed column by column to the target with no carries, the subset-sum DP table filled row by row and traced back (slider: target), and table size against the digits of T, from VCS.cx */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('np-complete-problems', function (kit) {
    const X = VCS.cx, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 440, 'NP-complete problems');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', TEAL = '#0891b2';
    const F = X.RED_F, R = X.sat2subset(F, 3), A = X.bruteSAT(F, 3).first, PICK = X.subsetFromAsg(F, 3, R, A);
    let T = X.SS_T;
    function build() {
      const f = [], dp = X.subsetDP(X.SS, T);
      f.push({ s: 0, kind: 'tree', t: 'Karp’s tree: each arrow is a polynomial reduction, so hardness flows from SAT to every descendant', x: 'All of these also have short certificates, so all are NP-complete (TSP and knapsack in their decision versions).' });
      for (let k = 2; k <= R.rows.length; k += 2) f.push({ s: 1, kind: 'digits', upto: k, t: k <= 6 ? `rows ${R.rows[k - 2].name}, ${R.rows[k - 1].name}: digit for x${(k / 2)} plus a 1 in each clause where ${R.rows[k - 2].name.startsWith('y') ? 'x' : '¬x'}${k / 2} / ¬x${k / 2} occurs` : `slack rows ${R.rows[k - 2].name}, ${R.rows[k - 1].name}: a 1 in clause digit C${(k - 6) / 2}`, x: 'Columns: x1 x2 x3 | C1 C2 C3 C4. Target T = 111 3333.' });
      f.push({ s: 2, kind: 'digits', upto: R.rows.length, pick: PICK, t: `a = (${[1, 2, 3].map(i => A[i] ? 'T' : 'F').join(', ')}) picks ${PICK.map(i => R.rows[i].name).join(', ')} → column sums ${R.td.map((_, c) => PICK.reduce((s, i) => s + R.rows[i].d[c], 0)).join(' ')} = T`, x: 'Each clause column gets ≥ 1 from the literals; the slacks top it up to exactly 3. No column ever exceeds 5, so no carries.' });
      for (let r = 1; r <= X.SS.length; r++) f.push({ s: 3, kind: 'dp', dp, rows: r, t: `row ${r} (item ${X.SS[r - 1]}): R[${r}][s] = R[${r - 1}][s] OR R[${r - 1}][s − ${X.SS[r - 1]}] → reachable sums ${dp.R[r].map((v, s) => v ? s : null).filter(v => v !== null).join(', ')}`, x: 'Each row either skips the item (copy down) or takes it (shift right by its value).' });
      f.push({ s: 4, kind: 'dp', dp, rows: X.SS.length, trace: true, t: dp.ok ? `R[5][${T}] = true; trace back: ${dp.pick.map(i => X.SS[i]).join(' + ')} = ${T}` : `R[5][${T}] = false: no subset of {${X.SS.join(', ')}} sums to ${T}`, x: 'Trace: if R[i−1][s] is false, item i was taken; subtract it and move up.' });
      f.push({ s: 5, kind: 'pseudo', t: 'table size (n + 1)(T + 1) against the number of decimal digits of T: each extra digit multiplies the work by 10', x: 'Polynomial in T, exponential in the length of T: pseudo-polynomial.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'tree') {
        const col = n => n.lab === 'SAT' ? RED : ['3-SAT'].includes(n.lab) ? AMBER : ['Subset Sum', 'Knapsack', 'Partition', 'Bin Packing'].includes(n.lab) ? TEAL : ['Ham. Cycle', 'TSP'].includes(n.lab) ? PURPLE : BLUE;
        const nodes = plot.tree(ctx, X.KARP, { x: 30, y: 20, w: 940, h: 380 }, { kids: n => n.kids, r: 40, maxDy: 85, text: n => n.lab, color: col, size: 11 });
        plot.label(ctx, 'red: Cook–Levin root · blue: graph problems · purple: routing · teal: numeric', 30, 425, { size: 12, color: th.muted });
        head.innerHTML = '<span class="ht-pill">KARP TREE</span><span class="ht-pill r">root: SAT</span><span class="ht-pill b">12 problems</span>';
        return void (calc.textContent = fr.t);
      }
      if (fr.kind === 'digits') {
        const x0 = 90, cw = 62, rh = 22, y0 = 30, pk = new Set(fr.pick || []);
        ['x1', 'x2', 'x3', 'C1', 'C2', 'C3', 'C4'].forEach((h, c) => plot.label(ctx, h, x0 + c * cw + cw / 2, y0, { size: 13, weight: 800, align: 'center', color: c < 3 ? BLUE : AMBER }));
        R.rows.slice(0, fr.upto).forEach((r, k) => {
          const y = y0 + 10 + k * rh, on = pk.has(k);
          if (on) { ctx.fillStyle = VCS.rgba(GREEN, 0.2); ctx.fillRect(x0 - 70, y, 70 + 7 * cw, rh - 2); }
          plot.label(ctx, r.name, x0 - 20, y + 17, { size: 14, weight: 800, align: 'right', mono: true, color: on ? GREEN : r.slack != null ? th.muted : th.text });
          r.d.forEach((d, c) => plot.label(ctx, String(d), x0 + c * cw + cw / 2, y + 17, { size: 15, weight: d ? 800 : 400, align: 'center', mono: true, color: d ? (c < 3 ? BLUE : AMBER) : th.muted }));
        });
        const yT = y0 + 10 + R.rows.length * rh + 8;
        plot.line(ctx, [[x0 - 70, yT], [x0 + 7 * cw, yT]], th.text, 1.5);
        if (fr.pick) R.td.forEach((_, c) => plot.label(ctx, String(fr.pick.reduce((s, k) => s + R.rows[k].d[c], 0)), x0 + c * cw + cw / 2, yT + 20, { size: 16, weight: 800, align: 'center', mono: true, color: GREEN }));
        plot.label(ctx, 'T', x0 - 20, yT + 44, { size: 14, weight: 800, align: 'right', color: RED });
        R.td.forEach((d, c) => plot.label(ctx, String(d), x0 + c * cw + cw / 2, yT + 44, { size: 16, weight: 800, align: 'center', mono: true, color: RED }));
        F.forEach((c, j) => plot.label(ctx, `C${j + 1} = ${X.clauseStr(c)}`, 600, 60 + j * 32, { size: 14, weight: 700, mono: true, color: AMBER }));
        plot.label(ctx, 'y_i: x_i true · z_i: x_i false', 600, 220, { size: 13, color: th.muted });
        plot.label(ctx, 'g_j, h_j: slack for clause j', 600, 244, { size: 13, color: th.muted });
        plot.label(ctx, 'max column total = 5 → no carries', 600, 268, { size: 13, color: th.muted });
        if (fr.pick) plot.label(ctx, `chosen sum = ${fr.pick.reduce((s, k) => s + R.rows[k].v, 0)} = T ✓`, 600, 320, { size: 18, weight: 800, color: GREEN });
        head.innerHTML = `<span class="ht-pill">${fr.pick ? 'COLUMN CHECK' : 'DIGIT ENCODING'}</span><span class="ht-pill b">${fr.upto} / ${R.rows.length} rows</span><span class="ht-pill r">T = ${R.target}</span>`;
      } else if (fr.kind === 'dp') {
        const dp = fr.dp, cols = T + 1, cw = Math.min(46, 880 / cols), x0 = 90, y0 = 50, rh = 50, on = new Set();
        if (fr.trace && dp.ok) { let s = T; for (let r = X.SS.length; r > 0; r--) { on.add(r + ',' + s); if (!dp.R[r - 1][s]) s -= X.SS[r - 1]; } on.add('0,0'); }
        for (let s = 0; s <= T; s++) plot.label(ctx, String(s), x0 + s * cw + cw / 2, y0 - 10, { size: cw < 30 ? 9 : 11, align: 'center', color: s === T ? RED : th.muted, weight: s === T ? 800 : 500 });
        for (let r = 0; r <= X.SS.length; r++) {
          plot.label(ctx, r ? `+${X.SS[r - 1]}` : '∅', x0 - 14, y0 + r * rh + rh / 2 + 5, { size: 14, weight: 800, align: 'right', color: th.text });
          for (let s = 0; s <= T; s++) { const vis = r <= fr.rows, v = vis && dp.R[r][s], hl = on.has(r + ',' + s); ctx.fillStyle = hl ? VCS.rgba(GREEN, 0.55) : v ? VCS.rgba(BLUE, 0.3) : vis ? th.surface : th.grid; ctx.fillRect(x0 + s * cw, y0 + r * rh, cw - 2, rh - 2); if (vis) plot.label(ctx, v ? 'T' : '·', x0 + s * cw + cw / 2, y0 + r * rh + rh / 2 + 5, { size: 13, weight: 800, align: 'center', color: v ? th.text : th.muted }); }
        }
        head.innerHTML = `<span class="ht-pill">${fr.trace ? 'TRACEBACK' : 'DP TABLE'}</span><span class="ht-pill b">T = ${T}</span><span class="ht-pill ${dp.ok ? 'g' : 'r'}">${fr.trace ? (dp.ok ? 'reachable' : 'unreachable') : `${dp.cells} cells`}</span>`;
      } else {
        const box = { x: 100, y: 40, w: 780, h: 330 }, Xd = d => box.x + (d - 1) / 11 * box.w, Yl = v => box.y + box.h - v / 14 * box.h;
        for (let e = 0; e <= 14; e += 2) { plot.line(ctx, [[box.x, Yl(e)], [box.x + box.w, Yl(e)]], th.grid, 1); plot.label(ctx, `10^${e}`, box.x - 8, Yl(e) + 4, { size: 11, align: 'right', color: th.muted }); }
        for (let d = 1; d <= 12; d++) plot.label(ctx, String(d), Xd(d), box.y + box.h + 18, { size: 11, align: 'center', color: th.muted });
        plot.label(ctx, 'digits of T', box.x + box.w / 2, box.y + box.h + 38, { size: 12, align: 'center', color: th.muted });
        const cells = d => Math.log10(6 * 10 ** d), poly = d => Math.log10(6 * d * d);
        plot.line(ctx, Array.from({ length: 12 }, (_, k) => [Xd(k + 1), Yl(cells(k + 1))]), RED, 3);
        plot.line(ctx, Array.from({ length: 12 }, (_, k) => [Xd(k + 1), Yl(poly(k + 1))]), GREEN, 3, [6, 4]);
        plot.label(ctx, 'DP cells ≈ n·10^d (pseudo-polynomial)', Xd(1.3), Yl(10), { size: 13, weight: 800, color: RED });
        plot.label(ctx, 'a true polynomial in input length, n·d²', Xd(6), Yl(poly(6) + 0.9), { size: 13, weight: 800, color: GREEN });
        head.innerHTML = '<span class="ht-pill">PSEUDO-POLYNOMIAL</span><span class="ht-pill r">+1 digit → ×10</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'subset-sum target T', 1, 33, 1, T, v => { T = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
