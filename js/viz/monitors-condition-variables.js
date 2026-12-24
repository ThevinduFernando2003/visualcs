/* VisualCS simulation — monitors: a one-slot bounded-buffer monitor with its entry queue, active process, notEmpty / notFull condition queues and urgent queue, replayed tick by tick for C1, P1, C2, P2 under signal-and-continue with if, signal-and-continue with while, and signal-and-exit (slider), ending with a barrier, from VCS.monitor */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('monitors-condition-variables', function (kit) {
    const M = VCS.monitor, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'A bounded-buffer monitor');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', AMBER = '#d97706', RED = '#dc2626', GREEN = '#16a34a', SLATE = '#94a3b8', PURPLE = '#7c3aed';
    const POL = [['SC', 'if', 'signal & continue + if'], ['SC', 'while', 'signal & continue + while'], ['SX', 'if', 'signal & exit + if']];
    let pi = 0;
    function build() {
      const [d, g, name] = POL[pi], R = M.simulate(M.SCENARIO, 1, d, g), f = [];
      f.push({ s: 0, intro: true, t: 'Semaphores are like goto: easy to omit an Up or Down or use the wrong one. A monitor puts the buffer and its two methods in one object.', x: 'Processes: C1 take at t0, P1 append and C2 take at t1, P2 append at t4. Buffer size N = 1.' });
      f.push({ s: 1, st: { t: -1, count: 0, entry: [], urgent: [], notEmpty: [], notFull: [], done: [] }, t: `Policy: ${name}. Only one process at a time may be active inside the monitor; the rest wait on the entry queue.`, x: 'Mutual exclusion comes for free; condition queues handle waiting for a state change.' });
      R.log.forEach(e => { const sig = /rejoins|resumes/.test(e.what), s = e.kind === 'error' || (e.t >= 3 && e.who === 'C1' && e.kind === 'wait') ? 4 : sig ? 3 : e.kind === 'wait' ? 2 : 3; f.push({ s, st: e, t: `t${e.t} · ${e.who} ${e.what}`, x: e.kind === 'error' ? 'C1 tested count == 0 once (if) before it waited. C2 barged in and took the item, so C1 removes from an empty buffer.' : e.kind === 'wait' && e.t >= 3 ? 'With while, C1 re-checks after waking, finds the buffer empty again and goes back to waiting.' : /resumes next/.test(e.what) ? 'Signal and exit: the signalled process gets priority over the entry queue, so the condition it waited for is still true.' : /rejoins/.test(e.what) ? 'Signal and continue: the woken process goes to the back of the entry queue with no priority. Others may run first.' : e.kind === 'wait' ? 'wait releases the monitor and parks the caller on the condition queue.' : 'The active process updates the buffer and signals the other condition.' }); });
      const b = M.barrier([3, 7, 5, 9]);
      f.push({ s: 5, barrier: b, t: `Outcome: ${R.error ? `ERROR at t${R.error.t}, count ${R.error.count}` : 'every process completed correctly'}. Java: synchronized + while (!cond) wait() + notifyAll(). A barrier with arrivals 3, 7, 5, 9 releases all at ${b.release} (idle ${b.idle}).`, x: 'Java uses signal-and-continue with one wait set per object, so loop on the condition and prefer notifyAll to avoid lost wake-ups.', end: true, err: !!R.error });
      return f;
    }
    function queue(ctx, th, x, y, w, label, items, col) {
      ctx.save(); ctx.fillStyle = VCS.rgba(col, 0.08); ctx.strokeStyle = VCS.rgba(col, 0.7); ctx.lineWidth = 1.5; ctx.fillRect(x, y, w, 64); ctx.strokeRect(x, y, w, 64); ctx.restore();
      plot.label(ctx, label, x + 8, y + 16, { size: 12, weight: 800, color: col });
      items.forEach((n, k) => { plot.circle(ctx, x + 30 + k * 50, y + 42, 17, col, { fill: VCS.rgba(col, 0.25), lw: 2 }); plot.label(ctx, n, x + 30 + k * 50, y + 47, { size: 12, weight: 800, align: 'center', color: th.text }); });
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), [, , name] = POL[pi];
      if (fr.intro) {
        const bad = [['Down(mutex) … forgot Up(mutex)', 'deadlock'], ['Up(full) twice', 'phantom item'], ['Down(empty) on the wrong semaphore', 'corrupt buffer'], ['critical section left unprotected', 'race']];
        plot.label(ctx, 'Semaphore mistakes', 60, 60, { size: 15, weight: 800, color: RED });
        bad.forEach(([a, b], k) => { plot.label(ctx, `✗ ${a}`, 70, 100 + k * 34, { size: 13, color: th.text }); plot.label(ctx, `→ ${b}`, 430, 100 + k * 34, { size: 13, weight: 700, color: RED }); });
        ctx.save(); ctx.strokeStyle = BLUE; ctx.lineWidth = 2.5; ctx.strokeRect(600, 70, 340, 240); ctx.restore();
        plot.label(ctx, 'monitor PCM', 616, 96, { size: 15, weight: 800, color: BLUE });
        ['int buffer[N], head, tail, count', 'condition notFull, notEmpty', 'append(i): while (count == N) wait(notFull)', '    … count++; signal(notEmpty)', 'take(): while (count == 0) wait(notEmpty)', '    … count−−; signal(notFull)'].forEach((l, k) => plot.label(ctx, l, 616, 130 + k * 28, { size: 12, color: th.text }));
        head.innerHTML = '<span class="ht-pill">WHY MONITORS</span><span class="ht-pill b">encapsulation</span><span class="ht-pill g">one active process</span>';
        calc.textContent = fr.t; return;
      }
      if (fr.barrier) {
        const b = fr.barrier, X = t => 160 + t / 10 * 760;
        plot.label(ctx, 'Barrier: no thread passes until all have arrived', 60, 50, { size: 14, weight: 800, color: th.text });
        [3, 7, 5, 9].forEach((a, k) => { const y = 80 + k * 52; ctx.save(); ctx.fillStyle = VCS.rgba(BLUE, 0.7); ctx.fillRect(X(0), y, X(a) - X(0), 30); ctx.fillStyle = VCS.rgba(SLATE, 0.35); ctx.fillRect(X(a), y, X(b.release) - X(a), 30); ctx.restore(); plot.label(ctx, `thread ${k}`, 150, y + 20, { size: 12, weight: 700, align: 'right', color: th.text }); if (b.waits[k]) plot.label(ctx, `waits ${b.waits[k]}`, X(a) + 6, y + 20, { size: 11, color: th.text }); });
        plot.line(ctx, [[X(b.release), 70], [X(b.release), 300]], PURPLE, 3); plot.label(ctx, `release at ${b.release}`, X(b.release) + 6, 316, { size: 12, weight: 800, color: PURPLE });
        plot.label(ctx, fr.err ? `Monitor run: ✗ ${name} broke the buffer` : `Monitor run: ✓ ${name} is correct`, 60, 370, { size: 14, weight: 800, color: fr.err ? RED : GREEN });
        head.innerHTML = `<span class="ht-pill">${name}</span><span class="ht-pill b">barrier idle ${b.idle}</span><span class="ht-pill g">Java: notifyAll</span>`;
        calc.textContent = fr.t; return;
      }
      const e = fr.st, err = e.kind === 'error';
      queue(ctx, th, 30, 150, 230, 'entry queue', e.entry, SLATE);
      ctx.save(); ctx.strokeStyle = err ? RED : BLUE; ctx.lineWidth = 3; ctx.strokeRect(300, 60, 330, 280); ctx.restore();
      plot.label(ctx, 'monitor', 316, 86, { size: 15, weight: 800, color: BLUE });
      if (e.who) { plot.circle(ctx, 465, 150, 30, err ? RED : BLUE, { fill: VCS.rgba(err ? RED : BLUE, 0.25), lw: 3 }); plot.label(ctx, e.who, 465, 156, { size: 16, weight: 800, align: 'center', color: th.text }); plot.label(ctx, 'active', 465, 200, { size: 12, align: 'center', color: th.muted }); }
      const cnt = e.count; ctx.save(); ctx.fillStyle = cnt < 0 ? VCS.rgba(RED, 0.3) : cnt ? VCS.rgba(GREEN, 0.5) : VCS.rgba(SLATE, 0.15); ctx.fillRect(400, 240, 130, 60); ctx.strokeStyle = th.axis; ctx.strokeRect(400, 240, 130, 60); ctx.restore();
      plot.label(ctx, `count = ${cnt}`, 465, 276, { size: 15, weight: 800, align: 'center', color: cnt < 0 ? RED : th.text }); plot.label(ctx, 'buffer (N = 1)', 465, 322, { size: 11, align: 'center', color: th.muted });
      queue(ctx, th, 680, 40, 290, 'notEmpty (consumers)', e.notEmpty, AMBER);
      queue(ctx, th, 680, 130, 290, 'notFull (producers)', e.notFull, AMBER);
      if (POL[pi][0] === 'SX') queue(ctx, th, 680, 220, 290, 'urgent (signalled, runs next)', e.urgent, GREEN);
      if (e.who) plot.arrow(ctx, 262, 182, 296, 182, SLATE);
      plot.label(ctx, `done: ${e.done.length ? e.done.join(', ') : '—'}`, 680, 330, { size: 13, weight: 700, color: GREEN });
      if (e.t >= 0) plot.label(ctx, `tick t${e.t}`, 30, 120, { size: 14, weight: 800, color: th.text });
      head.innerHTML = `<span class="ht-pill">${name}</span><span class="ht-pill b">count = ${cnt}</span><span class="ht-pill g">${err ? '✗ error' : 'ok'}</span>`;
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'policy', 0, 2, 1, pi, v => { pi = Math.round(v); kit.setFrames(build(), true); }, v => POL[Math.round(v)][2]);
    return { frames: build(), render };
  });
})();
