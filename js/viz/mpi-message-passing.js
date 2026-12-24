/* VisualCS simulation — MPI: SPMD ranks, send/receive matching and the send–send deadlock, the trapezoidal rule split across ranks, a tree-structured global sum and a butterfly all-reduce round by round (slider: processes), a tree broadcast, block / cyclic / block-cyclic distributions, and naive vs tree cost (slider: latency α), from VCS.mpi */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('mpi-message-passing', function (kit) {
    const M = VCS.mpi, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Message passing between MPI ranks');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const COLS = ['#2563eb', '#d97706', '#16a34a', '#7c3aed', '#db2777', '#0891b2'], RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', BLUE = '#2563eb', SLATE = '#94a3b8';
    let lp = 3, alpha = 50;
    function build() {
      const p = 1 << lp, vals = Array.from({ length: p }, (_, i) => M.VALS[i % 8]), f = [];
      f.push({ s: 0, spmd: p, t: `mpiexec -n ${p}: ${p} copies of one program; MPI_Comm_rank gives each its rank 0…${p - 1}, and rank 0 prints`, x: 'Single program, multiple data: an if on the rank gives rank 0 a different job.' });
      f.push({ s: 1, sr: true, t: `MPI_Recv(src = ANY, tag = 0) matches a message (src 3, tag 0) in the same communicator. Two large MPI_Sends issued first: ${M.sendSend(1 << 20, 64 << 10)}`, x: 'MPI_Recv always blocks. MPI_Send may buffer below an implementation-defined cutoff and block above it.' });
      const tz = M.trapezoid(x => x * x * x, 0, 2, 1024, p);
      f.push({ s: 2, tz, t: `Trapezoidal rule ∫₀² x³ dx with n = 1024 over ${p} ranks: local integrals sum to ${tz.total.toFixed(6)} (exact 4)`, x: 'Each rank integrates local_n = n/p trapezoids from local_a = a + rank·local_n·h; the parts are then summed.' });
      const T = M.treeReduce(vals); f.push({ s: 3, tree: T, k: -1, vals, t: `Global sum of [${vals.join(', ')}]: ${p} ranks, each holds one value`, x: 'Tree-structured sum: in each round, half of the active ranks send their partial sum to a partner.' });
      T.steps.forEach((st, k) => f.push({ s: 3, tree: T, k, vals, t: `Tree round ${k + 1}: ${st.msgs.map(([a, b]) => `${a}→${b}`).join(', ')} → rank 0 holds ${st.vals[0]}`, x: k === T.steps.length - 1 ? `Sum ${T.sum} after ${T.rounds} rounds and ${T.messages} messages; the naive loop needs ${p - 1} rounds.` : 'Partners are 2^k apart; the receivers add.' }));
      const B = M.butterfly(vals); B.steps.forEach((st, k) => f.push({ s: 3, bf: B, k, vals, t: `Butterfly round ${k + 1}: every rank exchanges with rank XOR ${st.d}`, x: k === B.steps.length - 1 ? `All ${p} ranks hold ${B.vals[0]} after ${B.rounds} rounds (${B.messages} messages): MPI_Allreduce.` : 'Pairs swap partial sums and both add.' }));
      const bc = M.broadcast(p); f.push({ s: 4, bc, t: `Tree broadcast from rank 0: ${bc.rounds.length} rounds, ${bc.messages} messages; the number of informed ranks doubles each round`, x: 'MPI_Bcast distributes data held by one rank to every rank in the communicator.' });
      f.push({ s: 4, dist: ['block', 'cyclic', 'blockcyclic'].map(k => [k, M.distribute(12, 3, k, 2)]), t: '12 components on 3 ranks: block (4 consecutive each), cyclic (round-robin), block-cyclic with b = 2', x: 'MPI_Scatter sends each rank its block; MPI_Gather collects them back on one rank.' });
      f.push({ s: 5, cost: true, t: `α = ${alpha} µs per message: for p = 1024 the naive sum costs ${(M.cost(1023, 8, alpha * 1e-6, 1e-9) * 1e3).toFixed(1)} ms, the tree ${(M.cost(10, 8, alpha * 1e-6, 1e-9) * 1e3).toFixed(2)} ms`, x: 'Each message costs α + βm. Small reductions are latency-bound, so fewer rounds wins.', end: true });
      return f;
    }
    function ranksRow(ctx, th, vals, y, hi) { const p = vals.length, X = r => 80 + r * (840 / Math.max(1, p - 1)); vals.forEach((v, r) => { const c = hi && hi.has(r) ? GREEN : BLUE; plot.circle(ctx, X(r), y, p > 8 ? 16 : 20, c, { fill: VCS.rgba(c, 0.18), lw: 2 }); plot.label(ctx, String(v), X(r), y + 5, { size: p > 8 ? 11 : 13, weight: 800, align: 'center', color: th.text }); }); return X; }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), p = 1 << lp;
      if (fr.spmd) {
        const n = fr.spmd, X = r => 80 + r * (840 / Math.max(1, n - 1));
        for (let r = 0; r < n; r++) { const c = r ? BLUE : AMBER; plot.circle(ctx, X(r), 150, n > 8 ? 18 : 26, c, { fill: VCS.rgba(c, 0.18), lw: 2 }); plot.label(ctx, String(r), X(r), 156, { size: 14, weight: 800, align: 'center', color: th.text }); if (r) plot.arrow(ctx, X(r), 180, X(0) + 10, 250, VCS.rgba(SLATE, 0.8)); }
        plot.label(ctx, 'rank', 40, 156, { size: 12, color: th.muted });
        plot.label(ctx, `rank 0: "Greetings from process 1 of ${n}!" … "process ${n - 1} of ${n}!"`, 80, 290, { size: 13, weight: 700, color: AMBER });
        plot.label(ctx, 'each process has its own memory; the arrows are messages', 80, 340, { size: 12, color: th.muted });
        head.innerHTML = `<span class="ht-pill">SPMD</span><span class="ht-pill b">MPI_COMM_WORLD, size ${n}</span><span class="ht-pill g">rank 0 prints</span>`;
      } else if (fr.sr) {
        const box = (x, y, t, s, c) => { ctx.save(); ctx.fillStyle = VCS.rgba(c, 0.12); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.fillRect(x, y, 200, 70); ctx.strokeRect(x, y, 200, 70); ctx.restore(); plot.label(ctx, t, x + 100, y + 28, { size: 13, weight: 800, align: 'center', color: th.text }); plot.label(ctx, s, x + 100, y + 50, { size: 11, align: 'center', color: th.muted }); };
        box(60, 50, 'rank 3: MPI_Send', 'dest 0, tag 0, comm W', BLUE); box(560, 50, 'rank 0: MPI_Recv', 'src ANY, tag 0, comm W', GREEN); plot.arrow(ctx, 262, 85, 556, 85, GREEN, { w: 3 }); plot.label(ctx, '✓ matches', 410, 76, { size: 13, weight: 800, align: 'center', color: GREEN });
        box(60, 220, 'rank 0: MPI_Send (1 MB)', 'then MPI_Recv', RED); box(560, 220, 'rank 1: MPI_Send (1 MB)', 'then MPI_Recv', RED); plot.arrow(ctx, 262, 245, 556, 245, RED); plot.arrow(ctx, 556, 275, 262, 275, RED);
        plot.label(ctx, '✗ both block in Send: deadlock', 410, 320, { size: 14, weight: 800, align: 'center', color: RED }); plot.label(ctx, 'fix: even ranks send first, odd ranks receive first, or MPI_Sendrecv', 410, 350, { size: 12, align: 'center', color: th.muted });
        head.innerHTML = '<span class="ht-pill">SEND / RECV</span><span class="ht-pill b">comm, source, tag</span><span class="ht-pill g">Recv blocks</span>';
      } else if (fr.tz) {
        const parts = fr.tz.parts, mx = Math.max(...parts), w = 840 / parts.length;
        parts.forEach((v, r) => { const h = v / mx * 240; ctx.save(); ctx.fillStyle = VCS.rgba(COLS[r % COLS.length], 0.75); ctx.fillRect(80 + r * w + 4, 320 - h, w - 8, h); ctx.restore(); plot.label(ctx, v.toFixed(parts.length > 8 ? 2 : 4), 80 + r * w + w / 2, 312 - h, { size: parts.length > 8 ? 10 : 12, weight: 700, align: 'center', color: th.text }); plot.label(ctx, `rank ${r}`, 80 + r * w + w / 2, 340, { size: 11, align: 'center', color: th.muted }); });
        plot.label(ctx, `local integrals of x³ on [0, 2]; total ${fr.tz.total.toFixed(6)}`, 80, 375, { size: 13, weight: 700, color: GREEN });
        head.innerHTML = `<span class="ht-pill">TRAPEZOID</span><span class="ht-pill b">n = 1024, p = ${parts.length}</span><span class="ht-pill g">MPI_Reduce</span>`;
      } else if (fr.tree || fr.bf) {
        const R = fr.tree || fr.bf, shown = Math.min(fr.k + 1, R.steps.length), rowH = Math.min(80, 300 / (R.steps.length + 1));
        let prev = fr.vals; const X = ranksRow(ctx, th, prev, 60, null); plot.label(ctx, 'start', 30, 64, { size: 11, color: th.muted });
        for (let k = 0; k < shown; k++) { const st = R.steps[k], y0 = 60 + k * rowH, y1 = 60 + (k + 1) * rowH, recv = new Set(fr.tree ? st.msgs.map(m => m[1]) : st.msgs.map(m => m[1])); st.msgs.forEach(([a, b]) => { if (fr.bf && a > b) return; plot.arrow(ctx, X(a), y0 + 20, X(b) + (fr.bf ? 6 : 0), y1 - 20, fr.bf ? AMBER : GREEN, { w: 2 }); if (fr.bf) plot.arrow(ctx, X(b), y0 + 20, X(a) - 6, y1 - 20, AMBER, { w: 2 }); }); const show = fr.tree ? st.vals.map((v, r) => r % (2 * st.d) === 0 ? v : '·') : st.vals; ranksRow(ctx, th, show, y1, recv); plot.label(ctx, `round ${k + 1}`, 30, y1 + 4, { size: 11, color: th.muted }); prev = st.vals; }
        head.innerHTML = `<span class="ht-pill">${fr.tree ? 'TREE REDUCE' : 'BUTTERFLY ALLREDUCE'}</span><span class="ht-pill b">p = ${p}, ${R.rounds} rounds</span><span class="ht-pill g">${R.messages} messages</span>`;
      } else if (fr.bc) {
        const X = r => 80 + r * (840 / Math.max(1, p - 1)), informed = new Set([0]);
        fr.bc.rounds.forEach((ms, k) => { const y0 = 70 + k * 70, y1 = y0 + 70; ms.forEach(([a, b]) => { plot.arrow(ctx, X(a), y0 + 18, X(b), y1 - 18, BLUE, { w: 2 }); informed.add(b); }); for (let r = 0; r < p; r++) { const on = informed.has(r); plot.circle(ctx, X(r), y1, 14, on ? GREEN : SLATE, { fill: VCS.rgba(on ? GREEN : SLATE, 0.2), lw: 2 }); } plot.label(ctx, `round ${k + 1}`, 30, y1 + 4, { size: 11, color: th.muted }); });
        for (let r = 0; r < p; r++) { plot.circle(ctx, X(r), 70, 14, r ? SLATE : GREEN, { fill: VCS.rgba(r ? SLATE : GREEN, 0.2), lw: 2 }); plot.label(ctx, String(r), X(r), 50, { size: 11, align: 'center', color: th.muted }); }
        head.innerHTML = `<span class="ht-pill">MPI_Bcast</span><span class="ht-pill b">${fr.bc.rounds.length} rounds</span><span class="ht-pill g">${fr.bc.messages} messages</span>`;
      } else if (fr.dist) {
        fr.dist.forEach(([k, own], row) => { const y = 70 + row * 100; plot.label(ctx, k === 'blockcyclic' ? 'block-cyclic (b = 2)' : k, 170, y + 30, { size: 13, weight: 800, align: 'right', color: th.text }); own.forEach((o, i) => { ctx.save(); ctx.fillStyle = VCS.rgba(COLS[o], 0.7); ctx.fillRect(190 + i * 62, y, 58, 48); ctx.restore(); plot.label(ctx, `x${i}`, 219 + i * 62, y + 22, { size: 12, weight: 700, align: 'center', color: '#fff' }); plot.label(ctx, `P${o}`, 219 + i * 62, y + 40, { size: 11, align: 'center', color: '#fff' }); }); });
        head.innerHTML = '<span class="ht-pill">SCATTER / GATHER</span><span class="ht-pill b">n = 12, p = 3</span><span class="ht-pill g">colour = owner</span>';
      } else if (fr.cost) {
        const ps = [2, 4, 8, 16, 32, 64, 128, 256, 512, 1024], X = q => 90 + Math.log2(q) / 10 * 850, a = alpha * 1e-6, Y = ms => 340 - Math.log10(Math.max(ms, 0.001) / 0.001) / 5 * 290;
        plot.line(ctx, [[90, 340], [940, 340]], th.axis, 1.5); plot.line(ctx, [[90, 340], [90, 40]], th.axis, 1.5);
        ps.forEach(q => plot.label(ctx, String(q), X(q), 360, { size: 11, align: 'center', color: th.muted })); [0.001, 0.01, 0.1, 1, 10, 100].forEach(ms => plot.label(ctx, `${ms} ms`, 84, Y(ms) + 4, { size: 11, align: 'right', color: th.muted }));
        plot.line(ctx, ps.map(q => [X(q), Y(M.cost(q - 1, 8, a, 1e-9) * 1e3)]), RED, 3); plot.line(ctx, ps.map(q => [X(q), Y(M.cost(Math.log2(q), 8, a, 1e-9) * 1e3)]), GREEN, 3);
        plot.label(ctx, 'naive: (p − 1)(α + βm)', 600, 70, { size: 13, weight: 800, color: RED }); plot.label(ctx, 'tree: ⌈log₂ p⌉(α + βm)', 600, 92, { size: 13, weight: 800, color: GREEN });
        plot.label(ctx, 'processes p', 515, 386, { size: 12, align: 'center', color: th.muted });
        head.innerHTML = `<span class="ht-pill">COST</span><span class="ht-pill b">α = ${alpha} µs</span><span class="ht-pill g">β = 1 ns/byte</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'processes p', 1, 4, 1, lp, v => { lp = Math.round(v); kit.setFrames(build(), true); }, v => `${1 << Math.round(v)}`);
    kit.slider(ctrl, 'latency α (µs)', 5, 200, 5, alpha, v => { alpha = Math.round(v); kit.setFrames(build(), true); }, v => `${Math.round(v)}`);
    return { frames: build(), render };
  });
})();
