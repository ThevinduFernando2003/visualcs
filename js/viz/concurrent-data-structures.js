/* VisualCS simulation — concurrent data structures: P threads serialised by one lock, the same increments as a CAS retry loop round by round with and without backoff (slider P), a combining tree, the progress-condition ladder, the Michael–Scott lock-free queue step by step with a paused enqueuer and helping, and the ABA problem, from VCS.cds */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('concurrent-data-structures', function (kit) {
    const M = VCS.cds, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Locks, CAS and a lock-free queue');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const COLS = ['#2563eb', '#d97706', '#16a34a', '#7c3aed', '#db2777', '#0891b2'], RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', BLUE = '#2563eb', SLATE = '#94a3b8', PURPLE = '#7c3aed';
    let P = 8;
    function build() {
      const f = [], a = M.casCounter(P, 1, false), b = M.casCounter(P, 1, true);
      f.push({ s: 0, lock: true, t: `One lock: ${P} threads each do one increment; the critical sections run one after another, ${P} time units in all`, x: 'Code between lock() and unlock() is sequential, and every core contends for the lock’s cache line.' });
      f.push({ s: 1, cas: a, t: `CAS loop, no backoff: ${a.attempts} attempts for ${P} increments (P(P + 1)/2 = ${P * (P + 1) / 2}), ${a.wasted} wasted`, x: 'Each round all active threads read the same value; one CAS wins and the others fail and retry.' });
      f.push({ s: 1, cas: b, back: true, t: `With exponential backoff: ${b.attempts} attempts over ${b.rounds} rounds`, x: 'Losers sit out a random number of rounds that doubles after each failure, so fewer CAS attempts collide.' });
      const ct = M.combining(8); f.push({ s: 2, tree: true, ct, t: `Combining tree, 8 threads: winners carry sums 2, 4, 8 to the root; ${ct.tree} node steps up and down vs ${ct.lock} lock turns (cost 1 per turn, 2 per node)`, x: 'Losers wait at a node until the winner returns with their result; latency grows with log p instead of p.' });
      f.push({ s: 3, ladder: true, t: 'Progress conditions: wait-free ⊂ lock-free ⊂ obstruction-free; blocking algorithms give no guarantee if a lock holder stalls', x: 'The CAS counter is lock-free: a failed CAS means another thread’s CAS succeeded.' });
      const Q = M.msQueue(M.SCENARIO.ops, M.SCENARIO.schedule);
      f.push({ s: 4, q: { chain: ['s'], head: 's', tail: 's', pcs: { T1: 'read', T2: 'read', T3: 'read' } }, t: 'Michael–Scott queue: head and tail both point at the sentinel s. T1 will enqueue a, T2 enqueue b, T3 dequeue.', x: 'Enqueue = logical step (CAS last.next) + physical step (CAS tail).' });
      Q.log.forEach((e, k) => f.push({ s: 4, q: e, step: k + 1, t: `${e.who}: ${e.what}`, x: e.who === 'T1' && k === 1 ? 'T1 is now paused before moving the tail: the tail lags behind the last node.' : /help/.test(e.what) ? 'Helping: T2 completes T1’s physical enqueue instead of waiting for T1.' : !e.ok ? 'This CAS fails because another thread already did the job; the enqueue is still complete.' : 'Each change is a single CAS on one pointer.' }));
      f.push({ s: 5, aba: true, t: 'ABA: T1 reads top = A (next B) and stalls; T2 pops A, pops B, pushes A again; T1’s CAS(top, A → B) succeeds and puts the freed B back on the stack', x: 'Fix with a version tag beside the pointer (tagged CAS), hazard pointers, or garbage collection.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.lock) {
        const w = Math.min(90, 820 / P);
        for (let t = 0; t < P; t++) { const y = 50 + t * (300 / P); ctx.save(); ctx.fillStyle = VCS.rgba(SLATE, 0.25); ctx.fillRect(120, y, t * w, 300 / P - 4); ctx.fillStyle = VCS.rgba(COLS[t % 6], 0.8); ctx.fillRect(120 + t * w, y, w - 2, 300 / P - 4); ctx.restore(); plot.label(ctx, `T${t}`, 110, y + 300 / P / 2 + 2, { size: 11, weight: 700, align: 'right', color: th.text }); }
        plot.label(ctx, 'grey = waiting for the lock · colour = in the critical section', 120, 375, { size: 12, color: th.muted });
        head.innerHTML = `<span class="ht-pill">ONE LOCK</span><span class="ht-pill b">${P} threads</span><span class="ht-pill g">serial: ${P} units</span>`;
      } else if (fr.cas) {
        const R = fr.cas, n = R.perRound.length, w = Math.min(60, 840 / n), mx = Math.max(...R.perRound);
        R.perRound.forEach((v, k) => { const h = v / mx * 260; ctx.save(); ctx.fillStyle = VCS.rgba(RED, 0.55); ctx.fillRect(110 + k * w, 330 - h, w - 3, h); if (v) { ctx.fillStyle = VCS.rgba(GREEN, 0.9); ctx.fillRect(110 + k * w, 330 - h / v, w - 3, h / v); } ctx.restore(); if (w > 22) plot.label(ctx, String(v), 110 + k * w + w / 2, 322 - h, { size: 11, weight: 700, align: 'center', color: th.text }); });
        plot.line(ctx, [[110, 330], [950, 330]], th.axis, 1); plot.label(ctx, 'round →', 110, 352, { size: 12, color: th.muted }); plot.label(ctx, 'green = the one successful CAS · red = failed attempts', 110, 376, { size: 12, color: th.muted });
        head.innerHTML = `<span class="ht-pill">${fr.back ? 'CAS + BACKOFF' : 'CAS LOOP'}</span><span class="ht-pill b">${R.attempts} attempts</span><span class="ht-pill g">${R.rounds} rounds</span>`;
      } else if (fr.tree) {
        const lv = [[0, 1, 2, 3, 4, 5, 6, 7], [0, 1, 2, 3], [0, 1], [0]], Y = [300, 220, 140, 60];
        lv.forEach((nodes, d) => nodes.forEach(k => { const x = 120 + (k + 0.5) * (760 / nodes.length), v = 1 << d; if (d) { const c1 = 120 + (2 * k + 0.5) * (760 / lv[d - 1].length), c2 = 120 + (2 * k + 1.5) * (760 / lv[d - 1].length); plot.line(ctx, [[c1, Y[d - 1] - 18], [x, Y[d] + 18]], GREEN, 2); plot.line(ctx, [[c2, Y[d - 1] - 18], [x, Y[d] + 18]], SLATE, 1.5, [4, 3]); } plot.circle(ctx, x, Y[d], 20, d ? GREEN : BLUE, { fill: VCS.rgba(d ? GREEN : BLUE, 0.18), lw: 2 }); plot.label(ctx, `+${v}`, x, Y[d] + 5, { size: 12, weight: 800, align: 'center', color: th.text }); }));
        plot.label(ctx, 'leaves: 8 threads, each +1', 120, 350, { size: 12, color: th.muted }); plot.label(ctx, 'root adds 8 to the counter, then results flow back down', 560, 40, { size: 12, color: th.muted });
        head.innerHTML = `<span class="ht-pill">COMBINING TREE</span><span class="ht-pill b">depth 3</span><span class="ht-pill g">tree ${fr.ct.tree} vs lock ${fr.ct.lock}</span>`;
      } else if (fr.ladder) {
        [['Wait-free', 'every operation finishes in bounded own steps', GREEN], ['Lock-free', 'some operation always finishes', BLUE], ['Obstruction-free', 'finishes if it runs alone', PURPLE], ['Blocking (locks)', 'a stalled lock holder stops everyone', RED]].forEach(([n, d, c], k) => { const x = 80 + k * 40, y = 50 + k * 78, w = 840 - k * 80; ctx.save(); ctx.fillStyle = VCS.rgba(c, 0.15); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.fillRect(x, y, w, 64); ctx.strokeRect(x, y, w, 64); ctx.restore(); plot.label(ctx, n, x + 16, y + 28, { size: 15, weight: 800, color: c }); plot.label(ctx, d, x + 16, y + 50, { size: 12, color: th.text }); });
        head.innerHTML = '<span class="ht-pill">PROGRESS</span><span class="ht-pill b">stronger ↑</span><span class="ht-pill g">harder ↑</span>';
      } else if (fr.q) {
        const q = fr.q, X = k => 160 + k * 200;
        q.chain.forEach((v, k) => { const sent = k === 0; ctx.save(); ctx.fillStyle = VCS.rgba(sent ? SLATE : BLUE, 0.18); ctx.strokeStyle = sent ? SLATE : BLUE; ctx.lineWidth = 2; ctx.fillRect(X(k) - 50, 150, 100, 60); ctx.strokeRect(X(k) - 50, 150, 100, 60); ctx.restore(); plot.label(ctx, v, X(k), 178, { size: 18, weight: 800, align: 'center', color: th.text }); plot.label(ctx, sent ? 'sentinel' : 'node', X(k), 200, { size: 10, align: 'center', color: th.muted }); if (k < q.chain.length - 1) plot.arrow(ctx, X(k) + 52, 180, X(k + 1) - 52, 180, th.text, { w: 2 }); else plot.label(ctx, 'next = null', X(k) + 60, 184, { size: 11, color: th.muted }); });
        const hi = q.chain.indexOf(q.head), ti = q.chain.indexOf(q.tail);
        plot.arrow(ctx, X(hi), 100, X(hi), 146, GREEN, { w: 3 }); plot.label(ctx, 'head', X(hi), 92, { size: 13, weight: 800, align: 'center', color: GREEN });
        const lag = ti < q.chain.length - 1; plot.arrow(ctx, X(ti), 260, X(ti), 214, lag ? RED : AMBER, { w: 3 }); plot.label(ctx, lag ? 'tail (lagging!)' : 'tail', X(ti), 278, { size: 13, weight: 800, align: 'center', color: lag ? RED : AMBER });
        Object.entries(q.pcs).forEach(([n, pc], k) => plot.label(ctx, `${n}: ${pc}`, 60 + k * 180, 350, { size: 13, weight: q.who === n ? 800 : 500, color: q.who === n ? (q.ok === false ? RED : BLUE) : th.muted }));
        head.innerHTML = `<span class="ht-pill">MICHAEL–SCOTT</span><span class="ht-pill b">${fr.step ? `step ${fr.step}` : 'start'}</span><span class="ht-pill g">${q.who ? `${q.who} ${q.ok === false ? 'CAS failed' : 'ok'}` : 'lock-free'}</span>`;
      } else if (fr.aba) {
        const stacks = [['T1 reads', ['A', 'B', 'C'], 'top = A, next = B'], ['T2 pops A, pops B', ['C'], 'B freed'], ['T2 pushes A again', ['A', 'C'], 'top = A (same address)'], ['T1: CAS(top, A → B)', ['B?', 'C'], '✓ succeeds — wrong!']];
        stacks.forEach(([t, s, n], k) => { const x = 90 + k * 230; plot.label(ctx, t, x + 50, 60, { size: 13, weight: 800, align: 'center', color: k === 3 ? RED : th.text }); s.forEach((v, j) => { const y = 90 + j * 56, bad = v === 'B?'; ctx.save(); ctx.fillStyle = VCS.rgba(bad ? RED : BLUE, 0.2); ctx.strokeStyle = bad ? RED : BLUE; ctx.lineWidth = 2; ctx.fillRect(x, y, 100, 46); ctx.strokeRect(x, y, 100, 46); ctx.restore(); plot.label(ctx, v, x + 50, y + 29, { size: 16, weight: 800, align: 'center', color: th.text }); }); plot.label(ctx, n, x + 50, 300, { size: 12, align: 'center', color: k === 3 ? RED : th.muted }); });
        plot.label(ctx, 'fix: CAS on (pointer, version) so A₁ ≠ A₂', 500, 360, { size: 14, weight: 800, align: 'center', color: GREEN });
        head.innerHTML = '<span class="ht-pill">ABA</span><span class="ht-pill b">lock-free stack</span><span class="ht-pill g">tagged pointers</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'threads P', 2, 16, 1, P, v => { P = Math.round(v); kit.setFrames(build(), true); }, v => `${Math.round(v)}`);
    return { frames: build(), render };
  });
})();
