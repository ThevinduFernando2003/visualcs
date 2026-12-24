/* VisualCS simulation — Pthreads and OpenMP: fork–join of a thread team, the distribution of final values when two threads race on x++, a read-write lock against a mutex, the trapezoidal rule split across threads, and Gantt charts of a triangular loop under static, static-chunk, dynamic and guided schedules (sliders: threads, chunk), from VCS.omp */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('pthreads-openmp', function (kit) {
    const M = VCS.omp, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Threads, locks and loop schedules');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const COLS = ['#2563eb', '#d97706', '#16a34a', '#7c3aed', '#db2777', '#0891b2'], RED = '#dc2626', GREEN = '#16a34a', SLATE = '#94a3b8';
    let P = 4, chunk = 2; const N = 24, cost = i => i + 1;
    const KINDS = () => [['static', 0, 'schedule(static)'], ['static', chunk, `schedule(static, ${chunk})`], ['dynamic', chunk, `schedule(dynamic, ${chunk})`], ['guided', chunk, `schedule(guided, ${chunk})`]];
    function build() {
      const f = [], L1 = M.lostUpdates(1), L2 = M.lostUpdates(2);
      const reqs = [['R', 0, 4], ['R', 1, 4], ['W', 2, 3], ['R', 3, 2], ['R', 4, 2]], rw = M.rwlock(reqs), mx = M.rwlock(reqs, true);
      const tz = M.trapezoid(x => x * x, 0, 3, 12, 12 % P ? 4 : P);
      f.push({ s: 0, fork: true, t: `pthread_create × ${P}, then pthread_join × ${P}: the output order of “Hello from thread k of ${P}” changes from run to run`, x: 'The master thread forks a team, every thread runs the same function with its own rank, and the master waits for each one to finish.' });
      f.push({ s: 1, race: [L1, L2], t: `Racing x++: with 1 increment each, x = 1 in ${L1[1]} of 20 interleavings; with 2 each, x = 2 in ${L2[2]}, 3 in ${L2[3]}, 4 in only ${L2[4]} of 924`, x: 'x = x + 1 is load, add, store. A store based on a stale load overwrites the other thread’s work. A mutex (or a reduction) makes the update atomic.' });
      f.push({ s: 2, rw: [rw, mx], reqs, t: `Read-write lock: readers share, the writer is exclusive. All requests done at t = ${rw.done}; one plain mutex needs t = ${mx.done}`, x: 'This is FIFO admission: the writer waits for the two readers ahead of it, and readers that arrive behind it wait for it.' });
      f.push({ s: 3, tz, t: `#pragma omp parallel reduction(+:sum): ∫₀³ x² dx with 12 trapezoids in ${tz.parts.length} threads = ${tz.parts.map(p => p.val.toFixed(3)).join(' + ')} = ${tz.total.toFixed(5)}`, x: 'Each thread integrates its own sub-interval into a private sum; the reduction adds the private sums once at the end (exact value 9).' });
      KINDS().forEach(([k, c, name]) => { const S = M.schedule(k, N, P, c, cost); f.push({ s: 4, S, name, t: `${name}: makespan ${S.makespan} (total work ${S.total}, ideal ${(S.total / P).toFixed(1)} on ${P} threads)`, x: k === 'static' && !c ? 'One contiguous block per thread: the last thread gets the most expensive iterations.' : k === 'static' ? 'Chunks dealt round-robin: each thread gets cheap and expensive iterations.' : k === 'dynamic' ? 'Whenever a thread finishes, it takes the next chunk from a shared counter.' : 'Chunk size is ⌈remaining / P⌉ (never below the chunk argument), so chunks shrink as the loop runs out.' }); });
      const all = KINDS().map(([k, c, name]) => [name, M.schedule(k, N, P, c, cost).makespan]);
      f.push({ s: 5, bars: all, ideal: M.schedule('static', N, P, 0, cost).total / P, t: `Makespans: ${all.map(([n, m]) => `${n.replace('schedule', '')} ${m}`).join(' · ')}`, x: 'Dynamic and guided pay a shared-counter access per chunk; on uneven loops that is usually worth it.', end: true });
      return f;
    }
    function gantt(ctx, th, S, xmax) {
      const X = t => 130 + t / xmax * 820, rh = Math.min(56, 260 / P);
      for (let t = 0; t < P; t++) plot.label(ctx, `thread ${t}`, 120, 64 + t * (rh + 6) + rh / 2 + 4, { size: 12, weight: 700, align: 'right', color: th.text });
      S.chunks.forEach(ch => { const y = 64 + ch.th * (rh + 6), x0 = X(ch.t0), x1 = X(ch.t1); ctx.save(); ctx.fillStyle = VCS.rgba(COLS[ch.th % COLS.length], 0.75); ctx.fillRect(x0, y, x1 - x0 - 1, rh); ctx.restore(); if (x1 - x0 > 26) plot.label(ctx, ch.b - ch.a > 1 ? `${ch.a}–${ch.b - 1}` : `${ch.a}`, (x0 + x1) / 2, y + rh / 2 + 4, { size: 11, weight: 700, align: 'center', color: '#fff' }); });
      const ideal = S.total / P; plot.line(ctx, [[X(ideal), 54], [X(ideal), 64 + P * (rh + 6)]], GREEN, 2, [5, 4]); plot.label(ctx, `ideal ${ideal.toFixed(1)}`, X(ideal) + 4, 50, { size: 11, weight: 700, color: GREEN });
      plot.line(ctx, [[X(S.makespan), 54], [X(S.makespan), 64 + P * (rh + 6)]], RED, 2); plot.label(ctx, `makespan ${S.makespan}`, X(S.makespan) - 4, 50, { size: 11, weight: 700, align: 'right', color: RED });
      plot.line(ctx, [[130, 372], [950, 372]], th.axis, 1); for (let t = 0; t <= xmax; t += 20) plot.label(ctx, String(t), X(t), 388, { size: 11, align: 'center', color: th.muted });
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.fork) {
        plot.line(ctx, [[60, 200], [220, 200]], th.text, 3); plot.label(ctx, 'master', 60, 190, { size: 12, weight: 700, color: th.text });
        const order = Array.from({ length: P }, (_, k) => (k * 3 + 1) % P);
        for (let t = 0; t < P; t++) { const y = 200 + (t - (P - 1) / 2) * 52, col = COLS[t % COLS.length]; plot.line(ctx, [[220, 200], [300, y], [700, y], [780, 200]], col, 3); plot.label(ctx, `thread ${t}: Hello from thread ${t} of ${P}`, 320, y - 8, { size: 12, color: th.text }); }
        plot.line(ctx, [[780, 200], [940, 200]], th.text, 3); plot.label(ctx, 'pthread_create', 225, 60, { size: 13, weight: 700, color: COLS[0] }); plot.label(ctx, 'pthread_join', 700, 60, { size: 13, weight: 700, color: COLS[0] });
        plot.label(ctx, `one possible output order: ${order.join(', ')}`, 60, 370, { size: 13, weight: 700, color: th.muted });
        head.innerHTML = `<span class="ht-pill">FORK–JOIN</span><span class="ht-pill b">${P} threads</span><span class="ht-pill g">gcc -lpthread</span>`;
      } else if (fr.race) {
        [[fr.race[0], 20, '1 increment each (20 interleavings)', 60], [fr.race[1], 924, '2 increments each (924 interleavings)', 540]].forEach(([D, tot, lab, x0]) => {
          plot.label(ctx, lab, x0, 50, { size: 13, weight: 800, color: th.text }); const keys = Object.keys(D).map(Number).sort((a, b) => a - b), want = Math.max(...keys);
          keys.forEach((v, k) => { const h = D[v] / tot * 260, x = x0 + 20 + k * 120; ctx.save(); ctx.fillStyle = VCS.rgba(v === want ? GREEN : RED, 0.75); ctx.fillRect(x, 340 - h, 80, h); ctx.restore(); plot.label(ctx, `${D[v]}`, x + 40, 332 - h, { size: 13, weight: 800, align: 'center', color: th.text }); plot.label(ctx, `x = ${v}`, x + 40, 362, { size: 13, weight: 700, align: 'center', color: th.text }); });
        });
        head.innerHTML = '<span class="ht-pill">x++ RACE</span><span class="ht-pill b">load · add · store</span><span class="ht-pill g">green = correct</span>';
      } else if (fr.rw) {
        const xmax = 16, X = t => 160 + t / xmax * 780;
        [['read-write lock', fr.rw[0]], ['one mutex', fr.rw[1]]].forEach(([lab, R], k) => {
          const y0 = 60 + k * 160; plot.label(ctx, lab, 150, y0 - 10, { size: 13, weight: 800, align: 'right', color: th.text });
          R.grants.forEach((g, n) => { const y = y0 + n * 26, col = g.kind === 'W' ? RED : COLS[0]; ctx.save(); ctx.fillStyle = VCS.rgba(SLATE, 0.3); ctx.fillRect(X(g.arr), y, X(g.start) - X(g.arr), 20); ctx.fillStyle = VCS.rgba(col, 0.8); ctx.fillRect(X(g.start), y, X(g.end) - X(g.start), 20); ctx.restore(); plot.label(ctx, `${g.kind}${n}`, X(g.start) + 6, y + 15, { size: 11, weight: 800, color: '#fff' }); });
          plot.label(ctx, `done at ${R.done}`, X(R.done) + 8, y0 + 60, { size: 13, weight: 800, color: k ? RED : GREEN });
        });
        plot.line(ctx, [[160, 380], [940, 380]], th.axis, 1); for (let t = 0; t <= xmax; t += 2) plot.label(ctx, String(t), X(t), 395, { size: 11, align: 'center', color: th.muted });
        head.innerHTML = '<span class="ht-pill">RWLOCK</span><span class="ht-pill b">R = reader, W = writer</span><span class="ht-pill g">grey = waiting</span>';
      } else if (fr.tz) {
        const X = x => 120 + x / 3 * 760, Y = y => 350 - y / 9 * 280, T = fr.tz, per = 12 / T.parts.length;
        for (let k = 0; k < 12; k++) { const a = k * T.h, b = a + T.h, col = COLS[Math.floor(k / per) % COLS.length]; ctx.save(); ctx.fillStyle = VCS.rgba(col, 0.35); ctx.strokeStyle = col; ctx.beginPath(); ctx.moveTo(X(a), Y(0)); ctx.lineTo(X(a), Y(a * a)); ctx.lineTo(X(b), Y(b * b)); ctx.lineTo(X(b), Y(0)); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); }
        const pts = []; for (let x = 0; x <= 3.001; x += 0.05) pts.push([X(x), Y(x * x)]); plot.line(ctx, pts, th.text, 2);
        T.parts.forEach(p => plot.label(ctx, `thread ${p.r}: ${p.val.toFixed(3)}`, X((p.la + p.lb) / 2), 382, { size: 12, weight: 700, align: 'center', color: COLS[p.r % COLS.length] }));
        plot.line(ctx, [[120, 350], [880, 350]], th.axis, 1); plot.label(ctx, 'f(x) = x²', 130, 60, { size: 13, weight: 700, color: th.text }); plot.label(ctx, `sum = ${T.total.toFixed(5)}`, 870, 60, { size: 14, weight: 800, align: 'right', color: GREEN });
        head.innerHTML = `<span class="ht-pill">TRAPEZOID</span><span class="ht-pill b">h = ${T.h}</span><span class="ht-pill g">reduction(+:sum)</span>`;
      } else if (fr.S) {
        const xmax = Math.ceil(M.schedule('static', N, P, 0, cost).makespan / 20) * 20; gantt(ctx, th, fr.S, xmax);
        head.innerHTML = `<span class="ht-pill">${fr.name}</span><span class="ht-pill b">N = ${N}, cost(i) = i + 1</span><span class="ht-pill g">P = ${P}</span>`;
      } else if (fr.bars) {
        const mx = Math.max(...fr.bars.map(b => b[1])), X = v => 300 + v / mx * 600;
        fr.bars.forEach(([n, m], k) => { const y = 70 + k * 66; ctx.save(); ctx.fillStyle = VCS.rgba(COLS[k], 0.75); ctx.fillRect(300, y, X(m) - 300, 44); ctx.restore(); plot.label(ctx, n, 290, y + 27, { size: 13, weight: 700, align: 'right', color: th.text }); plot.label(ctx, String(m), X(m) + 8, y + 27, { size: 14, weight: 800, color: th.text }); });
        plot.line(ctx, [[X(fr.ideal), 56], [X(fr.ideal), 340]], GREEN, 2, [5, 4]); plot.label(ctx, `ideal ${fr.ideal.toFixed(1)}`, X(fr.ideal) + 4, 360, { size: 12, weight: 700, color: GREEN });
        head.innerHTML = `<span class="ht-pill">COMPARE</span><span class="ht-pill b">P = ${P}, chunk ${chunk}</span><span class="ht-pill g">lower is better</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'threads P', 2, 6, 1, P, v => { P = Math.round(v); kit.setFrames(build(), true); }, v => `${Math.round(v)}`);
    kit.slider(ctrl, 'chunk', 1, 6, 1, chunk, v => { chunk = Math.round(v); kit.setFrames(build(), true); }, v => `${Math.round(v)}`);
    return { frames: build(), render };
  });
})();
