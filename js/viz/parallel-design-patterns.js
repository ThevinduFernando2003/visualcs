/* VisualCS simulation — parallel design patterns: PCAM on a 16-task grid, dependence arrows for three loops, prime testing balanced by static blocks vs a dynamic counter (slider: threads), Gantt charts of a read–sort–write pipeline serial, pipelined and with replicated stages (slider: items), Monte Carlo π and a MapReduce word count, from VCS.ppat */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('parallel-design-patterns', function (kit) {
    const M = VCS.ppat, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Parallel solution patterns');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const COLS = ['#2563eb', '#d97706', '#16a34a', '#7c3aed', '#db2777', '#0891b2', '#ca8a04', '#4f46e5'], RED = '#dc2626', GREEN = '#16a34a', SLATE = '#94a3b8', BLUE = '#2563eb', AMBER = '#d97706';
    let P = 4, K = 6; const T = [4, 1, 3], SN = ['read', 'sort', 'write'];
    function build() {
      const f = [];
      ['Partition: 16 fine-grained tasks (one per grid cell)', 'Communicate: each task needs its 4 neighbours (arrows)', 'Agglomerate: 4 blocks of 4 cells, so most communication stays inside a block', `Map: one block per processor (static), or blocks handed out on demand (dynamic)`].forEach((t, k) => f.push({ s: 0, pcam: k, t: `PCAM step ${k + 1}. ${t}`, x: k < 2 ? 'Concurrency first: ignore the number of processors while partitioning.' : 'Then locality and cost: coarser tasks communicate less.' }));
      M.LOOPS.forEach(l => { const d = M.loopDeps(l.write, l.reads); f.push({ s: 1, loop: l, d, t: `for i: ${l.code} → ${d.parallel ? 'loop parallel' : `NOT loop parallel (iteration i needs iteration i − ${d.carried[0].distance})`}`, x: d.parallel ? 'Each iteration reads only its own inputs and read-only arrays, so every iteration can run in its own thread.' : 'A value written in one iteration is read by the next: a loop-carried dependence chains the iterations.' }); });
      const pr = M.primes(20000, P);
      f.push({ s: 2, pr, mode: 'static', t: `Primes up to 20 000 on ${P} threads, static blocks: work ${pr.stat.map(s => s.work).join(', ')} (makespan ${pr.staticSpan}, ideal ${pr.ideal.toFixed(0)})`, x: 'Higher blocks hold fewer primes, but each costs more trial divisions (up to √j), so the last thread does the most work.' });
      f.push({ s: 2, pr, mode: 'dynamic', t: `Dynamic: each thread takes the next number from a shared counter. Finish times ${pr.dynamic.join(', ')} (makespan ${pr.dynamicSpan})`, x: 'getAndIncrement() must be atomic, or two threads may test the same number. Real code hands out chunks to cut counter traffic.' });
      [[T.map(() => 1), 'serial', true], [T.map(() => 1), 'pipelined'], [[2, 1, 2], '2 readers, 1 sorter, 2 writers'], [[1, 2, 1], '2 sorters']].forEach(([r, name, ser]) => { const pl = M.pipeline(T, K, r); f.push({ s: 3, pl, r, ser, name, t: ser ? `Serial: ${K} files × (4 + 1 + 3) s = ${pl.serial} s` : `Pipeline (${name}): ${K} files in ${pl.total} s; latency per file still ${pl.latency} s`, x: ser ? 'Each file goes through read, sort and write before the next starts.' : name === '2 sorters' ? 'The sort stage was never the bottleneck, so doubling it changes nothing.' : 'Stages overlap on different files; throughput is set by the slowest stage (time / replicas).' }); });
      const mc = M.monteCarlo(4, 2500);
      f.push({ s: 4, mc, t: `Monte Carlo π: 4 independent workers × 2 500 samples, hits ${mc.parts.join(' + ')} → π ≈ ${mc.pi.toFixed(4)}`, x: 'Embarrassingly parallel: workers share nothing until one final sum of hit counts.' });
      const wc = M.wordCount(['the cat sat', 'the dog sat', 'the cat ran']);
      f.push({ s: 4, wc, t: `MapReduce word count: map emits ${wc.pairs.length} (word, 1) pairs, shuffle groups by word, reduce sums → ${Object.entries(wc.counts).map(([w, c]) => `${w} ${c}`).join(', ')}`, x: 'You write map and reduce; the framework handles distribution, grouping and failures.' });
      f.push({ s: 5, table: true, t: 'Choose by what you split: data (loop parallel), task (fork/join, divide and conquer) or order (pipeline); queues and agents for irregular, dynamic work', x: 'Most real systems compose patterns, for example a pipeline whose stages are loop-parallel.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.pcam != null) {
        const k = fr.pcam, cs = 70, X = c => 120 + c * (cs + 10), Y = r => 50 + r * (cs + 10);
        for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const blk = Math.floor(r / 2) * 2 + Math.floor(c / 2), col = k >= 2 ? COLS[blk] : BLUE; ctx.save(); ctx.fillStyle = VCS.rgba(col, k >= 2 ? 0.55 : 0.25); ctx.fillRect(X(c), Y(r), cs, cs); ctx.restore(); plot.label(ctx, String(r * 4 + c), X(c) + cs / 2, Y(r) + cs / 2 + 5, { size: 14, weight: 700, align: 'center', color: th.text }); if (k === 1) { if (c < 3) plot.line(ctx, [[X(c) + cs, Y(r) + cs / 2], [X(c + 1), Y(r) + cs / 2]], AMBER, 3); if (r < 3) plot.line(ctx, [[X(c) + cs / 2, Y(r) + cs], [X(c) + cs / 2, Y(r + 1)]], AMBER, 3); } }
        if (k >= 2) [[0, 0], [0, 2], [2, 0], [2, 2]].forEach(([r, c], b) => { ctx.save(); ctx.strokeStyle = COLS[b]; ctx.lineWidth = 4; ctx.strokeRect(X(c) - 4, Y(r) - 4, 2 * cs + 18, 2 * cs + 18); ctx.restore(); });
        if (k === 3) [0, 1, 2, 3].forEach(b => { plot.circle(ctx, 640, 80 + b * 75, 26, COLS[b], { fill: VCS.rgba(COLS[b], 0.25), lw: 3 }); plot.label(ctx, `CPU ${b}`, 640, 85 + b * 75, { size: 12, weight: 800, align: 'center', color: th.text }); plot.label(ctx, `← block ${b}`, 680, 85 + b * 75, { size: 12, color: th.muted }); });
        ['Partition', 'Communicate', 'Agglomerate', 'Map'].forEach((n, j) => plot.label(ctx, `${j + 1}. ${n}`, 800, 80 + j * 60, { size: 15, weight: j === k ? 800 : 500, color: j === k ? BLUE : th.muted }));
        head.innerHTML = `<span class="ht-pill">PCAM</span><span class="ht-pill b">step ${k + 1} of 4</span><span class="ht-pill g">16 tasks → 4 blocks</span>`;
      } else if (fr.loop) {
        const n = 8, X = j => 90 + j * 110, carried = !fr.d.parallel;
        plot.label(ctx, `for (i = 0; i < N; i++)   ${fr.loop.code}`, 90, 60, { size: 16, weight: 800, color: th.text });
        for (let j = 0; j < n; j++) { const col = carried ? RED : GREEN; ctx.save(); ctx.fillStyle = VCS.rgba(col, 0.18); ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.fillRect(X(j), 150, 86, 70); ctx.strokeRect(X(j), 150, 86, 70); ctx.restore(); plot.label(ctx, `i = ${j}`, X(j) + 43, 180, { size: 13, weight: 800, align: 'center', color: th.text }); plot.label(ctx, carried ? `C[${j}]←C[${j - 1}]` : `C[${j}]`, X(j) + 43, 202, { size: 10, align: 'center', color: th.muted }); if (carried && j) plot.arrow(ctx, X(j - 1) + 86, 185, X(j) - 2, 185, RED, { w: 3 }); }
        plot.label(ctx, carried ? '✗ each iteration waits for the previous one' : '✓ all iterations can run at the same time', 90, 290, { size: 15, weight: 800, color: carried ? RED : GREEN });
        head.innerHTML = `<span class="ht-pill">LOOP PARALLEL?</span><span class="ht-pill b">${fr.loop.code}</span><span class="ht-pill g">${carried ? 'carried dependence' : 'independent'}</span>`;
      } else if (fr.pr) {
        const pr = fr.pr, vals = fr.mode === 'static' ? pr.stat.map(s => s.work) : pr.dynamic, mx = Math.max(pr.staticSpan, ...pr.dynamic), w = Math.min(140, 760 / P), Y = v => 330 - v / mx * 260;
        vals.forEach((v, t) => { ctx.save(); ctx.fillStyle = VCS.rgba(COLS[t % 8], 0.75); ctx.fillRect(140 + t * (w + 10), Y(v), w, 330 - Y(v)); ctx.restore(); plot.label(ctx, String(v), 140 + t * (w + 10) + w / 2, Y(v) - 6, { size: 12, weight: 700, align: 'center', color: th.text }); plot.label(ctx, `thread ${t}`, 140 + t * (w + 10) + w / 2, 350, { size: 11, align: 'center', color: th.muted }); if (fr.mode === 'static') plot.label(ctx, `${pr.stat[t].primes} primes`, 140 + t * (w + 10) + w / 2, 368, { size: 11, align: 'center', color: th.muted }); });
        plot.line(ctx, [[130, Y(pr.ideal)], [960, Y(pr.ideal)]], GREEN, 2, [5, 4]); plot.label(ctx, `ideal ${pr.ideal.toFixed(0)}`, 955, Y(pr.ideal) - 6, { size: 12, weight: 700, align: 'right', color: GREEN });
        plot.label(ctx, 'work = trial divisions', 140, 50, { size: 12, color: th.muted });
        head.innerHTML = `<span class="ht-pill">${fr.mode === 'static' ? 'STATIC BLOCKS' : 'DYNAMIC COUNTER'}</span><span class="ht-pill b">P = ${P}</span><span class="ht-pill g">makespan ${fr.mode === 'static' ? pr.staticSpan : pr.dynamicSpan}</span>`;
      } else if (fr.pl) {
        const pl = fr.pl, xmax = Math.max(48, K * 8), X = t => 150 + t / xmax * 800;
        const rows = []; SN.forEach((n, s) => { for (let r = 0; r < fr.r[s]; r++) rows.push([s, r, `${n}${fr.r[s] > 1 ? ' ' + (r + 1) : ''}`]); }); const rh = Math.min(50, 280 / rows.length);
        const offset = fr.ser ? 8 : 0;
        rows.forEach(([s, r, l], k) => plot.label(ctx, l, 140, 60 + k * (rh + 6) + rh / 2 + 4, { size: 12, weight: 700, align: 'right', color: th.text }));
        pl.cells.forEach(c => { const row = rows.findIndex(([s, r]) => s === c.s && r === c.rep), st = fr.ser ? c.j * offset + T.slice(0, c.s).reduce((a, b) => a + b, 0) : c.st, en = st + T[c.s], y = 60 + row * (rh + 6); ctx.save(); ctx.fillStyle = VCS.rgba(COLS[c.j % 8], 0.75); ctx.fillRect(X(st), y, X(en) - X(st) - 1, rh); ctx.restore(); if (X(en) - X(st) > 18) plot.label(ctx, `f${c.j + 1}`, (X(st) + X(en)) / 2, y + rh / 2 + 4, { size: 11, weight: 700, align: 'center', color: '#fff' }); });
        const tot = fr.ser ? pl.serial : pl.total; plot.line(ctx, [[X(tot), 50], [X(tot), 60 + rows.length * (rh + 6)]], RED, 2); plot.label(ctx, `done at ${tot} s`, X(tot) + 4, 46, { size: 12, weight: 800, color: RED });
        plot.line(ctx, [[150, 372], [950, 372]], th.axis, 1); for (let t = 0; t <= xmax; t += 8) plot.label(ctx, String(t), X(t), 388, { size: 11, align: 'center', color: th.muted });
        head.innerHTML = `<span class="ht-pill">${fr.ser ? 'SERIAL' : 'PIPELINE'}</span><span class="ht-pill b">${fr.name}</span><span class="ht-pill g">${K} files</span>`;
      } else if (fr.mc) {
        let s = 1000 >>> 0; const r = () => { s = (s + 0x6D2B79F5) >>> 0; let z = s; z = Math.imul(z ^ (z >>> 15), z | 1); z ^= z + Math.imul(z ^ (z >>> 7), z | 61); return ((z ^ (z >>> 14)) >>> 0) / 4294967296; };
        const S = 300, x0 = 80, y0 = 50; ctx.save(); ctx.strokeStyle = th.axis; ctx.strokeRect(x0, y0, S, S); ctx.beginPath(); ctx.arc(x0, y0 + S, S, -Math.PI / 2, 0); ctx.stroke(); ctx.restore();
        for (let k = 0; k < 1500; k++) { const x = r(), y = r(), inC = x * x + y * y <= 1; ctx.fillStyle = VCS.rgba(inC ? GREEN : RED, 0.7); ctx.fillRect(x0 + x * S - 1, y0 + S - y * S - 1, 2.5, 2.5); }
        fr.mc.parts.forEach((h, w) => plot.label(ctx, `worker ${w}: ${h} hits / 2500`, 460, 90 + w * 40, { size: 14, weight: 700, color: COLS[w] }));
        plot.label(ctx, `π ≈ 4 × ${fr.mc.hits} / 10000 = ${fr.mc.pi.toFixed(4)}`, 460, 270, { size: 16, weight: 800, color: th.text });
        head.innerHTML = '<span class="ht-pill">EMBARRASSINGLY PARALLEL</span><span class="ht-pill b">no communication</span><span class="ht-pill g">one final sum</span>';
      } else if (fr.wc) {
        const docs = ['the cat sat', 'the dog sat', 'the cat ran'];
        docs.forEach((d, k) => { ctx.save(); ctx.fillStyle = VCS.rgba(BLUE, 0.15); ctx.fillRect(40, 70 + k * 90, 170, 50); ctx.restore(); plot.label(ctx, `doc ${k}: "${d}"`, 50, 100 + k * 90, { size: 12, weight: 700, color: th.text }); });
        plot.label(ctx, 'map → (w, 1)', 230, 50, { size: 13, weight: 800, color: BLUE }); fr.wc.pairs.forEach(([w], k) => plot.label(ctx, `(${w}, 1)`, 240, 72 + k * 32, { size: 11, color: th.text }));
        plot.label(ctx, 'shuffle: group by key', 470, 50, { size: 13, weight: 800, color: AMBER }); Object.entries(fr.wc.groups).forEach(([w, v], k) => plot.label(ctx, `${w}: [${v.join(', ')}]`, 480, 90 + k * 50, { size: 13, color: th.text }));
        plot.label(ctx, 'reduce: sum', 760, 50, { size: 13, weight: 800, color: GREEN }); Object.entries(fr.wc.counts).forEach(([w, c], k) => plot.label(ctx, `${w} → ${c}`, 770, 90 + k * 50, { size: 15, weight: 800, color: GREEN }));
        head.innerHTML = '<span class="ht-pill">MAPREDUCE</span><span class="ht-pill b">word count</span><span class="ht-pill g">3 documents</span>';
      } else if (fr.table) {
        const rows = [['By data', 'Loop parallel / SPMD', 'pixel filter, matrix add', GREEN], ['By task', 'Fork/join, divide & conquer', 'quicksort, tree search', BLUE], ['By order', 'Pipeline', 'read → sort → write', AMBER], ['Dynamic work', 'Producer/consumer, work stealing', 'web crawler', '#7c3aed'], ['Event-driven', 'Asynchronous agents', 'storm detection', '#db2777'], ['Independent', 'Embarrassingly parallel / MapReduce', 'Monte Carlo, word count', RED]];
        rows.forEach(([a, b, c, col], k) => { const y = 50 + k * 54; ctx.save(); ctx.fillStyle = VCS.rgba(col, 0.14); ctx.fillRect(60, y, 880, 44); ctx.restore(); plot.label(ctx, a, 80, y + 28, { size: 14, weight: 800, color: col }); plot.label(ctx, b, 280, y + 28, { size: 14, weight: 700, color: th.text }); plot.label(ctx, c, 650, y + 28, { size: 13, color: th.muted }); });
        head.innerHTML = '<span class="ht-pill">CHOOSE A PATTERN</span><span class="ht-pill b">data · task · order</span><span class="ht-pill g">compose them</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'threads P', 2, 8, 1, P, v => { P = Math.round(v); kit.setFrames(build(), true); }, v => `${Math.round(v)}`);
    kit.slider(ctrl, 'pipeline files', 2, 10, 1, K, v => { K = Math.round(v); kit.setFrames(build(), true); }, v => `${Math.round(v)}`);
    return { frames: build(), render };
  });
})();
