/* VisualCS simulation — mutual exclusion: choose a protocol (attempts 1–4, Dekker, Peterson); the model checker in VCS.mutex explores every interleaving and the stage replays the shortest counterexample (unsafe run, deadlock, livelock cycle, or halted partner) or, for a correct protocol, how contention is resolved; ends with the Bakery ticket order */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('mutual-exclusion-algorithms', function (kit) {
    const M = VCS.mutex, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Two processes running a mutual exclusion protocol');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', AMBER = '#d97706', RED = '#dc2626', GREEN = '#16a34a', SLATE = '#94a3b8';
    const SECCOL = { ncs: SLATE, try: AMBER, cs: GREEN, exit: BLUE };
    let pi = 1;
    const sub = (code, k) => code.replace(/me\]/g, `${k + 1}]`).replace(/other\]/g, `${2 - k}]`).replace(/== me/g, `== ${k + 1}`).replace(/= me/g, `= ${k + 1}`).replace(/other/g, String(2 - k));
    const fmtV = v => Object.entries(v).map(([k, x]) => Array.isArray(x) ? x.map((y, i) => [`${k}[${i + 1}]`, y]) : [[k, x]]).flat();
    function build() {
      const P = M.PROTOCOLS[pi], R = M.check(P), E = R.E, f = [];
      const yes = b => b ? '✓' : '✗';
      f.push({ s: 0, P, st: E.states[0], t: `${P.name}: ${R.states} reachable states over all interleavings`, x: 'Each process loops: non-critical section → pre-protocol (amber) → critical section (green) → post-protocol (blue). Every load or store is one atomic step.' });
      const stage = pi <= 1 ? 1 : pi <= 3 ? 2 : 3;
      const push = (tr, why, extra) => tr.forEach(([s, k], n) => f.push({ s: stage, P, st: E.states[s], moved: k, n, bad: extra && extra(s), t: n === 0 ? `Replay from the initial state (${why})` : `Step ${n}: P${k + 1} runs "${sub(P.lines[E.states[tr[n - 1][0]].pc[k]][0].trim(), k)}"`, x: why }));
      if (!R.mutex) { push(R.meTrace, 'shortest run that breaks mutual exclusion'); f[f.length - 1].bad = true; f[f.length - 1].t = `After ${R.meTrace.length - 1} steps BOTH processes are in their critical sections: mutual exclusion fails`; }
      else if (!R.deadlockFree) { push(R.deadTrace, 'shortest run into deadlock'); f[f.length - 1].bad = true; f[f.length - 1].t = `Deadlock after ${R.deadTrace.length - 1} steps: both are trying and no continuation ever reaches a critical section`; }
      else if (!R.starvationFree && R.lasso) { push(R.lasso.pre, 'run to the start of a livelock cycle'); R.lasso.cyc.forEach(([s, k], n) => f.push({ s: stage, P, st: E.states[s], moved: k, cyc: true, t: `Cycle step ${n + 1}: P${k + 1} moves; P1 is still trying`, x: 'Both processes keep moving, yet P1 never enters. Repeating this cycle forever starves P1 (livelock).' })); f[f.length - 1].bad = true; f[f.length - 1].t = `Back to the start of the cycle: repeating it forever means P1 never enters (starvation)`; }
      else if (!R.aloneOK) { push(R.aloneTrace, 'P2 halts in its non-critical section'); const last = f[f.length - 1]; f.push({ s: stage, P, st: last.st, bad: true, halted: true, t: 'P2 stays in its non-critical section for ever; turn = 2, so P1 spins in its pre-protocol for ever', x: 'Starvation without contention: P1 needs P2 to hand the turn back, but P2 never comes.' }); }
      else {
        const waiting = st => { const pc = st.pc[1], v = JSON.parse(JSON.stringify(st.v)); return P.lines[pc][1] === 'try' && P.lines[pc][2](v, 1, 0) === pc; };
        const goal = E.states.find(st => M.sec(E, st.id, 0) === 'cs' && waiting(st));
        push(M.trace(E, goal.id), 'both want in; the protocol lets exactly one through');
        f[f.length - 1].t = `P1 is in its critical section while P2 waits in its pre-protocol: contention resolved safely`;
      }
      const bk = M.bakery([2, 0, 3, 1]);
      f.push({ s: 4, bakery: bk, t: `Bakery lock for n threads: arrivals T2, T0, T3, T1 take tickets ${bk.map(b => b[1]).join(', ')} and are served in ticket order`, x: 'Each thread takes 1 + the largest ticket it sees; the smallest (ticket, id) enters first, giving first-come-first-served fairness.' });
      f.push({ s: 5, R, P, verdict: true, t: `${P.name}: mutual exclusion ${yes(R.mutex)} · deadlock-free ${yes(R.deadlockFree)} · starvation-free ${yes(R.starvationFree)} · without contention ${yes(R.aloneOK)}`, x: `Checked over all ${R.states} reachable states; starvation is a cycle where both processes move but P1 stays trying.`, end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.bakery) {
        plot.label(ctx, 'Bakery doorway: ticket = 1 + max(tickets seen)', 60, 60, { size: 15, weight: 800, color: th.text });
        fr.bakery.forEach(([t, n], k) => { const x = 120 + k * 200; plot.circle(ctx, x, 190, 46, BLUE, { fill: VCS.rgba(BLUE, 0.15), lw: 2 }); plot.label(ctx, `T${t}`, x, 185, { size: 18, weight: 800, align: 'center', color: th.text }); plot.label(ctx, `ticket ${n}`, x, 208, { size: 13, align: 'center', color: th.muted }); plot.label(ctx, `${k + 1}${['st', 'nd', 'rd', 'th'][k]} in`, x, 280, { size: 14, weight: 700, align: 'center', color: GREEN }); if (k) plot.arrow(ctx, x - 150, 190, x - 52, 190, SLATE); });
        head.innerHTML = '<span class="ht-pill">BAKERY</span><span class="ht-pill b">n threads</span><span class="ht-pill g">FIFO</span>';
        calc.textContent = fr.t; return;
      }
      if (fr.verdict) {
        const rows = [['Mutual exclusion', fr.R.mutex], ['Deadlock-free', fr.R.deadlockFree], ['Starvation-free', fr.R.starvationFree], ['Progress without contention', fr.R.aloneOK]];
        plot.label(ctx, fr.P.name, 500, 70, { size: 17, weight: 800, align: 'center', color: th.text });
        rows.forEach(([l, ok], k) => { const y = 120 + k * 58; ctx.save(); ctx.fillStyle = VCS.rgba(ok ? GREEN : RED, 0.14); ctx.fillRect(260, y - 24, 480, 44); ctx.restore(); plot.label(ctx, l, 290, y + 4, { size: 15, weight: 700, color: th.text }); plot.label(ctx, ok ? '✓ holds' : '✗ fails', 710, y + 4, { size: 15, weight: 800, align: 'right', color: ok ? GREEN : RED }); });
        plot.label(ctx, `${fr.R.states} reachable states checked`, 500, 370, { size: 13, align: 'center', color: th.muted });
        head.innerHTML = `<span class="ht-pill">${fr.P.id.toUpperCase()}</span><span class="ht-pill b">${fr.R.states} states</span><span class="ht-pill g">all interleavings</span>`;
        calc.textContent = fr.t; return;
      }
      const P = fr.P, st = fr.st;
      [0, 1].forEach(k => {
        const x0 = 20 + k * 340, col = k ? AMBER : BLUE, hot = fr.moved === k;
        plot.label(ctx, `process P${k + 1}${fr.halted && k === 1 ? ' (halted)' : ''}`, x0 + 10, 40, { size: 14, weight: 800, color: hot ? col : th.text });
        P.lines.forEach(([code, sc], ln) => { const y = 60 + ln * 31, on = st.pc[k] === ln; ctx.save(); ctx.fillStyle = on ? VCS.rgba(col, 0.25) : VCS.rgba(SECCOL[sc], 0.06); ctx.fillRect(x0, y, 320, 27); ctx.fillStyle = SECCOL[sc]; ctx.fillRect(x0, y, 5, 27); ctx.restore(); plot.label(ctx, sub(code, k), x0 + 14, y + 18, { size: 12.5, weight: on ? 800 : 500, color: th.text }); if (on) plot.label(ctx, '◀', x0 + 306, y + 18, { size: 13, weight: 800, color: col }); });
      });
      const vx = 710; plot.label(ctx, 'shared variables', vx, 40, { size: 14, weight: 800, color: th.text });
      fmtV(st.v).forEach(([k, val], n) => { const y = 60 + n * 44; ctx.save(); ctx.fillStyle = VCS.rgba(BLUE, 0.08); ctx.fillRect(vx, y, 260, 36); ctx.restore(); plot.label(ctx, k, vx + 14, y + 23, { size: 14, weight: 700, color: th.muted }); plot.label(ctx, String(val), vx + 240, y + 24, { size: 17, weight: 800, align: 'right', color: th.text }); });
      const inCS = [0, 1].filter(k => P.lines[st.pc[k]][1] === 'cs').length;
      plot.label(ctx, `in critical section: ${inCS}`, vx, 330, { size: 14, weight: 800, color: inCS > 1 ? RED : inCS ? GREEN : th.muted });
      if (fr.n != null) plot.label(ctx, `step ${fr.n}${fr.moved != null ? ` · P${fr.moved + 1} moved` : ''}`, vx, 358, { size: 13, color: th.muted });
      if (fr.cyc) plot.label(ctx, '↻ livelock cycle', vx, 384, { size: 13, weight: 800, color: RED });
      if (fr.bad) { ctx.save(); ctx.strokeStyle = RED; ctx.lineWidth = 4; ctx.strokeRect(4, 4, 992, 392); ctx.restore(); }
      head.innerHTML = `<span class="ht-pill">${P.name}</span><span class="ht-pill b">pc = (${st.pc[0]}, ${st.pc[1]})</span><span class="ht-pill g">${fmtV(st.v).map(([k, v]) => `${k}=${v}`).join(' ')}</span>`;
      calc.textContent = fr.t;
    }
    const names = ['Attempt 1', 'Attempt 2', 'Attempt 3', 'Attempt 4', 'Dekker', 'Peterson'];
    kit.slider(ctrl, 'protocol', 0, 5, 1, pi, v => { pi = Math.round(v); kit.setFrames(build(), true); }, v => names[Math.round(v)]);
    return { frames: build(), render };
  });
})();
