/* VisualCS simulation — external sorting: sorted runs as bars, a loser tree over four runs replaying only the winner’s path as each record is output, then an optimal k-way merge plan (smallest runs first, with dummy runs) and its records moved, block I/Os, comparisons and time compared across k (slider: merge order k), from VCS.ads */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('external-sorting-loser-trees', function (kit) {
    const D = VCS.ads, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'External sorting and loser trees');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#94a3b8';
    const COLS = [BLUE, GREEN, PURPLE, AMBER, RED, '#0891b2', SLATE];
    let k = 4;
    const LR = [[3, 9, 14], [5, 6, 20], [1, 12, 18], [7, 8, 10]];
    function build() {
      const f = [], lt = D.loserTree(LR), mc = D.mergeCost(D.RUNS, k);
      f.push({ s: 0, kind: 'runs', t: `run generation produced ${D.RUNS.length} sorted runs: ${D.RUNS.join(', ')} records (B = 100 records per block)`, x: 'Phase 1 sorts memory-loads (or uses replacement selection for longer runs).' });
      f.push({ s: 1, kind: 'lt', st: lt.steps[0], out: [], t: `loser tree over 4 runs: internal nodes keep the loser of each match; overall winner R${lt.steps[0].winner + 1} = ${lt.steps[0].val}`, x: 'k − 1 internal nodes; the winner is stored above the root.' });
      lt.steps.forEach((st, j) => f.push({ s: 2, kind: 'lt', st, out: lt.out.slice(0, j + 1), t: `output ${st.val} from R${st.winner + 1}; replay only R${st.winner + 1}’s leaf-to-root path (log₂ 4 = 2 comparisons)`, x: 'The new head meets the stored losers on its path; no sibling lookups needed.' }));
      const q0 = D.RUNS.map((n, i) => ({ n, name: `R${i + 1}` })).concat(new Array(mc.dummies).fill(0).map(() => ({ n: 0, name: 'Ø' })));
      let q = q0.slice();
      f.push({ s: 3, kind: 'plan', q: q.slice(), m: null, done: [], t: `merge order k = ${k}: add ${mc.dummies} dummy run(s) so every merge takes exactly k runs`, x: `Need (runs − 1) mod (k − 1) = 0; here (${D.RUNS.length + mc.dummies} − 1) mod ${k - 1} = 0.` });
      mc.merges.forEach((m, j) => { q = q.slice(); m.from.forEach(nm => { const ix = q.findIndex(r => r.name === nm); if (ix >= 0) q.splice(ix, 1); }); q.push({ n: m.n, name: m.name }); f.push({ s: 3, kind: 'plan', q: q.slice(), m, done: mc.merges.slice(0, j + 1), t: `${m.name} = merge ${m.from.join(' + ')} (${m.sizes.join(' + ')} = ${m.n} records)`, x: 'Always merge the k smallest runs (Huffman-style), so big runs are re-read least.' }); });
      f.push({ s: 4, kind: 'count', mc, t: `records moved ${mc.moved} → ${mc.blocks} blocks → ${mc.io} block I/Os (read + write); comparisons ≈ ${mc.moved} × ⌈log₂ ${k}⌉ = ${mc.cmp}`, x: 'With a loser tree, each output record costs ⌈log₂ k⌉ comparisons.' });
      f.push({ s: 5, kind: 'cmp', t: `time = I/Os × 10 s + blocks × 1 s: k = ${k} gives ${mc.time} s`, x: 'Larger k means fewer passes but smaller buffers and more comparisons per record.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'runs') {
        D.RUNS.forEach((n, j) => { const y = 50 + j * 58; ctx.fillStyle = VCS.rgba(COLS[j], 0.35); ctx.fillRect(120, y, n * 1.1, 40); ctx.strokeStyle = COLS[j]; ctx.strokeRect(120, y, n * 1.1, 40); plot.label(ctx, `R${j + 1}`, 100, y + 26, { size: 15, weight: 800, align: 'right', color: COLS[j] }); plot.label(ctx, `${n} records · ${n / 100} blocks`, 130 + n * 1.1, y + 26, { size: 13, color: th.text }); });
        head.innerHTML = '<span class="ht-pill">RUNS</span><span class="ht-pill b">6 sorted runs</span><span class="ht-pill g">2700 records</span>';
      } else if (fr.kind === 'lt') {
        const st = fr.st, P = { 0: [280, 40], 1: [280, 120], 2: [150, 210], 3: [410, 210], 4: [85, 310], 5: [215, 310], 6: [345, 310], 7: [475, 310] }, path = new Set(); let v = 4 + st.winner; while (v >= 1) { path.add(v); v >>= 1; }
        [[0, 1], [1, 2], [1, 3], [2, 4], [2, 5], [3, 6], [3, 7]].forEach(([a, b]) => plot.line(ctx, [P[a], P[b]], path.has(b) && (a === 0 || path.has(a)) ? RED : th.muted, path.has(b) ? 3 : 1.5));
        const node = (id, run, label, col) => { const [x, y] = P[id]; plot.circle(ctx, x, y, 27, col, { fill: th.surface, lw: 2 }); plot.circle(ctx, x, y, 27, col, { fill: VCS.rgba(col, 0.15), lw: 2 }); plot.label(ctx, label, x, y + 5, { size: 13, weight: 800, align: 'center', mono: true, color: col }); };
        node(0, st.winner, `R${st.winner + 1}:${st.val}`, GREEN); plot.label(ctx, 'winner', 320, 45, { size: 12, color: GREEN });
        [1, 2, 3].forEach(n => { const r = st.losers[n]; node(n, r, `R${r + 1}:${st.heads[r] === Infinity ? '∞' : st.heads[r]}`, path.has(n) ? RED : BLUE); });
        [0, 1, 2, 3].forEach(r => node(4 + r, r, st.heads[r] === Infinity ? '∞' : String(st.heads[r]), COLS[r]));
        [0, 1, 2, 3].forEach(r => plot.label(ctx, `R${r + 1}`, P[4 + r][0], P[4 + r][1] + 46, { size: 12, weight: 800, align: 'center', color: COLS[r] }));
        plot.label(ctx, 'runs', 640, 60, { size: 14, weight: 800, color: th.text });
        LR.forEach((run, r) => plot.label(ctx, `R${r + 1}: ${run.join('  ')}`, 640, 95 + r * 30, { size: 14, mono: true, color: COLS[r] }));
        plot.label(ctx, 'output', 640, 260, { size: 14, weight: 800, color: th.text }); plot.label(ctx, fr.out.join(' ') || '—', 640, 292, { size: 15, mono: true, weight: 800, color: GREEN });
        head.innerHTML = `<span class="ht-pill">LOSER TREE</span><span class="ht-pill b">winner R${st.winner + 1}</span><span class="ht-pill g">${fr.out.length} output</span>`;
      } else if (fr.kind === 'plan') {
        const max = Math.max(...fr.q.map(r => r.n), 1);
        fr.q.forEach((r, j) => { const y = 40 + j * 44, w = Math.max(4, 380 * r.n / max), col = r.name.startsWith('M') ? PURPLE : r.name === 'Ø' ? SLATE : BLUE; ctx.fillStyle = VCS.rgba(col, 0.3); ctx.fillRect(90, y, w, 32); plot.label(ctx, r.name, 80, y + 22, { size: 14, weight: 800, align: 'right', color: col }); plot.label(ctx, String(r.n), 98 + w, y + 22, { size: 13, color: th.text }); });
        plot.label(ctx, 'merges', 600, 50, { size: 14, weight: 800, color: th.text });
        fr.done.forEach((m, j) => plot.label(ctx, `${m.name}: ${m.sizes.join('+')} = ${m.n}`, 600, 85 + j * 30, { size: 14, mono: true, weight: j === fr.done.length - 1 ? 800 : 500, color: j === fr.done.length - 1 ? RED : th.text }));
        head.innerHTML = `<span class="ht-pill">MERGE PLAN</span><span class="ht-pill b">k = ${k}</span><span class="ht-pill g">${fr.done.length} merges</span>`;
      } else {
        const rows = [['k', 'dummies', 'moved', 'I/Os', 'comparisons', 'time (s)']].concat([2, 3, 4, 5, 6].map(kk => { const m = D.mergeCost(D.RUNS, kk); return [kk, m.dummies, m.moved, m.io, m.cmp, m.time]; }));
        plot.table(ctx, 140, 70, rows, { colW: [80, 110, 120, 110, 150, 140], rowH: 44, head: true, size: 15, fill: (r) => r > 0 && rows[r][0] === k ? VCS.rgba(GREEN, 0.18) : null });
        if (fr.kind === 'count') plot.label(ctx, `I/Os = 2 × moved / B = 2 × ${fr.mc.moved} / 100 = ${fr.mc.io}`, 140, 390, { size: 15, mono: true, weight: 800, color: PURPLE });
        head.innerHTML = `<span class="ht-pill">${fr.kind === 'count' ? 'COUNTING' : 'CHOICE OF k'}</span><span class="ht-pill b">k = ${k}</span><span class="ht-pill g">${D.mergeCost(D.RUNS, k).time} s</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'merge order k', 2, 6, 1, k, v => { k = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
