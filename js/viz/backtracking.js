/* VisualCS simulation — backtracking: queens placed row by row with attacked squares skipped and dead ends undone, the first complete board, placements with and without conflict checks on a log scale, include/exclude subset search with bounds, and several solutions side by side (slider: board size n), from VCS.tq */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('backtracking', function (kit) {
    const Q = VCS.tq, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const cv = plot.canvas(kit.stage, 1000, 440, 'Backtracking');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed';
    let n = 4;
    const unpruned = k => { let s = 0, p = 1; for (let i = 1; i <= k; i++) { p *= k; s += p; } return s; };
    function board(ctx, th, cols, x0, y0, size, o = {}) {
      const cs = size / n;
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { ctx.fillStyle = (r + c) % 2 ? VCS.rgba('#94a3b8', 0.28) : VCS.rgba('#94a3b8', 0.08); ctx.fillRect(x0 + c * cs, y0 + r * cs, cs, cs); }
      if (o.attacked) for (let c = 0; c < n; c++) { const r = cols.length; if (r < n && cols.some((cc, rr) => cc === c || Math.abs(cc - c) === r - rr)) plot.label(ctx, '×', x0 + c * cs + cs / 2, y0 + r * cs + cs / 2 + 8, { size: Math.min(24, cs * 0.6), weight: 800, align: 'center', color: VCS.rgba(RED, 0.6) }); }
      if (o.try) { const [r, c, ok] = o.try; ctx.strokeStyle = ok ? GREEN : RED; ctx.lineWidth = 4; ctx.strokeRect(x0 + c * cs + 2, y0 + r * cs + 2, cs - 4, cs - 4); }
      cols.forEach((c, r) => plot.label(ctx, '♛', x0 + c * cs + cs / 2, y0 + r * cs + cs * 0.72, { size: cs * 0.62, align: 'center', color: o.qc || BLUE }));
      ctx.strokeStyle = th.muted; ctx.lineWidth = 1.5; ctx.strokeRect(x0, y0, size, size);
    }
    function build() {
      const f = [], q = Q.queens(n), all = Q.queens(n, true, false);
      f.push({ s: 0, kind: 'b', cols: [], t: `${n} × ${n} board: one queen per row; each level of the search tree picks a column for the next row`, x: 'Depth = rows filled; branching = columns tried.' });
      let ev = q.trace; const step = Math.max(1, Math.ceil(ev.length / 70)); ev = ev.filter((_, k) => k % step === 0 || k === ev.length - 1);
      ev.forEach(([kind, r, c, cols]) => f.push({ s: 1, kind: 'b', cols, tr: [r, c, kind === 'place'], back: kind === 'back', t: kind === 'place' ? `row ${r}: column ${c} is safe → place a queen` : kind === 'x' ? `row ${r}: column ${c} is attacked → skip` : `no completion works with a queen at (${r}, ${c}) → undo it and try the next column`, x: 'Check before placing; undo when a row has no safe column.' }));
      if (step > 1) f[f.length - 1].t += ` (showing every ${step}th step)`;
      f.push({ s: 2, kind: 'b', cols: q.first, done: true, t: `first complete board: columns by row [${q.first.join(', ')}]`, x: 'Every queen survived the column and diagonal checks.' });
      const ns = [4, 5, 6, 7, 8].filter(k => k <= Math.max(n, 6)), data = ns.map(k => [k, Q.queens(k, true, false).nodes, unpruned(k)]);
      f.push({ s: 3, kind: 'bars', data, t: data.map(([k, a, b]) => `n = ${k}: ${a.toLocaleString('en')} vs ${b.toLocaleString('en')}`).join(' · '), x: 'Placements with conflict checks versus without (every column for every row).' });
      const ss = Q.subsetSum([8, 6, 7, 5, 3, 10, 9], 15);
      f.push({ s: 4, kind: 'sub', ss, t: `subsets of [10, 9, 8, 7, 6, 5, 3] summing to 15: ${ss.sols.map(s => '{' + s.join(', ') + '}').join(', ')} · ${ss.nodes} nodes of ${ss.full}`, x: 'Stop when the sum passes 15 or the rest cannot reach it.' });
      f.push({ s: 5, kind: 'all', all, sols: (() => { const out = []; const col = []; const go = r => { if (out.length >= 4) return; if (r === n) { out.push(col.slice()); return; } for (let c = 0; c < n; c++) if (col.every((cc, rr) => cc !== c && Math.abs(cc - c) !== r - rr)) { col.push(c); go(r + 1); col.pop(); } }; go(0); return out; })(), t: `${n}-queens has ${all.count} solution${all.count === 1 ? '' : 's'}, found after ${all.nodes.toLocaleString('en')} placements`, x: 'Backtracking enumerates every solution exactly once.', end: true });
      return f;
    }
    function render(i, fr) {
      cv.clear(); const ctx = cv.ctx, th = plot.theme();
      if (fr.kind === 'b') {
        board(ctx, th, fr.cols, 60, 30, 380, { attacked: !fr.done, try: fr.tr, qc: fr.done ? GREEN : BLUE });
        plot.label(ctx, fr.done ? 'solution' : `placed: [${fr.cols.join(', ')}]`, 480, 60, { size: 16, weight: 800, color: fr.done ? GREEN : th.text });
        plot.label(ctx, '× = square attacked by an earlier queen', 480, 100, { size: 13, color: th.muted });
        plot.label(ctx, 'safe test: no earlier queen in the same column', 480, 140, { size: 13, color: th.muted }); plot.label(ctx, 'and |column gap| ≠ row gap (diagonals)', 480, 162, { size: 13, color: th.muted });
        head.innerHTML = `<span class="ht-pill">${fr.done ? 'SOLVED' : fr.back ? 'BACKTRACK' : 'SEARCH'}</span><span class="ht-pill ${fr.done ? 'g' : fr.back ? 'r' : 'b'}">${n}-queens</span>`;
      } else if (fr.kind === 'bars') {
        const L = v => Math.log10(v) / 8 * 600;
        fr.data.forEach(([k, a, b], j) => { const y = 50 + j * 72; plot.label(ctx, `n = ${k}`, 110, y + 30, { size: 14, weight: 800, align: 'right', color: th.text }); ctx.fillStyle = VCS.rgba(GREEN, 0.6); ctx.fillRect(130, y, L(a), 26); ctx.fillStyle = VCS.rgba(RED, 0.45); ctx.fillRect(130, y + 30, L(b), 26); plot.label(ctx, a.toLocaleString('en'), 138 + L(a), y + 19, { size: 12, mono: true, color: th.text }); plot.label(ctx, b.toLocaleString('en'), 138 + L(b), y + 49, { size: 12, mono: true, color: th.text }); });
        plot.label(ctx, 'green: with checks · red: without (log scale)', 130, 425, { size: 12, weight: 800, color: th.muted });
        head.innerHTML = '<span class="ht-pill">PRUNING PAYOFF</span>';
      } else if (fr.kind === 'sub') {
        const nums = [10, 9, 8, 7, 6, 5, 3];
        fr.ss.sols.forEach((sol, j) => { const y = 60 + j * 80; plot.label(ctx, `solution ${j + 1}`, 60, y + 30, { size: 14, weight: 800, color: th.text }); nums.forEach((v, k) => { const on = sol.includes(v), x = 180 + k * 70; ctx.fillStyle = on ? VCS.rgba(GREEN, 0.45) : 'transparent'; ctx.fillRect(x, y, 60, 44); ctx.strokeStyle = on ? GREEN : VCS.rgba('#94a3b8', 0.6); ctx.strokeRect(x, y, 60, 44); plot.label(ctx, String(v), x + 30, y + 29, { size: 17, weight: 800, align: 'center', color: on ? th.text : th.muted }); }); });
        plot.label(ctx, `${fr.ss.nodes} of ${fr.ss.full} tree nodes visited`, 700, 80, { size: 15, weight: 800, color: PURPLE });
        head.innerHTML = `<span class="ht-pill">SUBSET SUM</span><span class="ht-pill g">${fr.ss.sols.length} subsets</span>`;
      } else {
        fr.sols.forEach((cols, j) => board(ctx, th, cols, 40 + j * 235, 80, 210, { qc: GREEN }));
        plot.label(ctx, `${fr.sols.length < fr.all.count ? 'first ' + fr.sols.length + ' of ' : ''}${fr.all.count} solutions`, 40, 50, { size: 15, weight: 800, color: th.text });
        head.innerHTML = `<span class="ht-pill">ALL SOLUTIONS</span><span class="ht-pill g">${fr.all.count}</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'board size n', 4, 8, 1, n, v => { n = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
