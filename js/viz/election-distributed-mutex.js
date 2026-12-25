/* VisualCS simulation — distributed mutual exclusion (centralised request/grant/release, Ricart–Agrawala with timestamps and deferred replies, token ring) and leader election: bully stage by stage, the recovering highest process, and the two-lap ring election (sliders: number of processes, initiator; the two highest-but-one ids crash), from VCS.ds */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('election-distributed-mutex', function (kit) {
    const D = VCS.ds, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Mutual exclusion and elections');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#94a3b8';
    let n = 6, starter = 1;
    const crashedOf = () => [n, n - 2];
    function build() {
      const f = [], down = crashedOf(); let st = Math.min(starter, n - 1); while (st > 1 && down.includes(st)) st--;
      f.push({ s: 0, kind: 'cs', t: 'Distributed mutual exclusion: at most one process in the critical section (safety), every request eventually granted (liveness), using only messages', x: 'No shared memory, so no test-and-set: permission or a token must travel.' });
      f.push({ s: 1, kind: 'central', t: 'Centralised: P2 sends REQUEST, the coordinator replies GRANT, P2 uses the resource and sends RELEASE: 3 messages. A second requester is queued (no reply)', x: 'Simple and fair, but the coordinator is a single point of failure.' });
      f.push({ s: 2, kind: 'ra', phase: 0, t: 'Ricart–Agrawala: P0 and P2 request at the same moment with Lamport times 8 and 12, multicasting to all others', x: 'Each requester needs OK from all N − 1 others.' });
      f.push({ s: 2, kind: 'ra', phase: 1, t: 'P1 wants nothing → OK to both. P2 sees (8, P0) < (12, P2) → OK to P0. P0 sees its own 8 < 12 → defers P2', x: '2(N − 1) messages per entry.' });
      f.push({ s: 2, kind: 'ra', phase: 2, t: 'P0 has all OKs and enters. On exit it sends the deferred OK to P2, which then enters', x: 'Order follows (timestamp, id): the global total order.' });
      f.push({ s: 2, kind: 'token', t: 'Token ring: one token circulates; a process that wants the section waits for the token, uses it, then passes it on', x: '1 to ∞ messages per entry; the token can be lost.' });
      const B = D.bully(n, down, st), stages = []; let cur = null;
      B.log.forEach(m => { const owner = m[0] === 'ELECTION' ? m[1] : m[0] === 'OK' ? m[2] : m[1]; if (!cur || cur.p !== owner || (m[0] === 'COORDINATOR' && cur.type !== 'C')) { cur = { p: owner, type: m[0] === 'COORDINATOR' ? 'C' : 'E', msgs: [] }; stages.push(cur); } cur.msgs.push(m); });
      let sent = [];
      stages.forEach((sg, k) => { sent = sent.concat(sg.msgs); const e = sg.msgs.filter(m => m[0] === 'ELECTION').length, o = sg.msgs.filter(m => m[0] === 'OK').length;
        f.push({ s: k === stages.length - 1 ? 3 : 3, kind: 'bully', down, cur: sg, sent: sent.slice(), t: sg.type === 'C' ? `P${sg.p} got no OK: it is the highest live process and sends COORDINATOR to ${sg.msgs.length} lower processes. Total ${B.election} ELECTION + ${B.ok} OK + ${B.coord} COORDINATOR = ${B.total}` : `P${sg.p} sends ELECTION to ${e} higher ids; ${o} live ones reply OK${o ? ' and start their own elections' : ''}`, x: sg.type === 'C' ? `With n = ${n} and P${down.join(', P')} crashed, the winner is P${B.winner}.` : 'Dead processes simply never answer.' }); });
      const R = D.bully(n, [n - 2], n);
      f.push({ s: 4, kind: 'bully', down: [n - 2], cur: { p: n, type: 'C', msgs: R.log }, sent: R.log, recover: true, t: `P${n} recovers: it sends ELECTION to nobody higher, gets no OK, and announces COORDINATOR to the ${R.coord} live processes, taking over from P${B.winner}`, x: 'The biggest bully always wins.' });
      const G = D.ring(n, down, st);
      f.push({ s: 5, kind: 'ring', R: G, lap: 1, down, t: `Ring election from P${st}: ELECTION travels ${G.order.map(p => 'P' + p).join(' → ')} → P${st}, collecting [${G.collected.join(', ')}] and skipping ${down.map(p => 'P' + p).join(', ')}`, x: 'Each process forwards to its next live successor.' });
      f.push({ s: 5, kind: 'ring', R: G, lap: 2, down, t: `Second lap: COORDINATOR(P${G.winner}) goes round. Total ${G.election} + ${G.coord} = ${G.total} messages vs ${B.total} for bully`, x: 'Two simultaneous initiators would send two laps each but pick the same winner.', end: true });
      return f;
    }
    function ringPos(k, N) { const a = -Math.PI / 2 + k / N * 2 * Math.PI; return [500 + 165 * Math.cos(a), 215 + 165 * Math.sin(a)]; }
    function nodes(ctx, th, N, down, hl) { for (let p = 1; p <= N; p++) { const [x, y] = ringPos(p - 1, N), dead = down.includes(p), h = hl && hl.includes(p); plot.circle(ctx, x, y, 26, dead ? RED : h ? GREEN : BLUE, { fill: VCS.rgba(dead ? RED : h ? GREEN : BLUE, dead ? 0.1 : 0.25), lw: 2 }); plot.label(ctx, dead ? `✗${p}` : `P${p}`, x, y + 5, { size: 13, weight: 800, align: 'center', color: dead ? RED : th.text }); } }
    function msgArrow(ctx, a, b, N, c, off) { const [x1, y1] = ringPos(a - 1, N), [x2, y2] = ringPos(b - 1, N), dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, ox = -dy / L * off, oy = dx / L * off; plot.arrow(ctx, x1 + dx / L * 28 + ox, y1 + dy / L * 28 + oy, x2 - dx / L * 28 + ox, y2 - dy / L * 28 + oy, c, { w: 2 }); }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'cs') {
        nodes(ctx, th, 5, [], [3]); ctx.save(); ctx.fillStyle = VCS.rgba(AMBER, 0.2); ctx.strokeStyle = AMBER; ctx.lineWidth = 2; ctx.fillRect(420, 185, 160, 60); ctx.strokeRect(420, 185, 160, 60); ctx.restore();
        plot.label(ctx, 'critical section', 500, 212, { size: 13, weight: 800, align: 'center', color: th.text }); plot.label(ctx, 'holder: P3', 500, 232, { size: 12, align: 'center', color: GREEN });
        head.innerHTML = '<span class="ht-pill">MUTEX</span><span class="ht-pill b">safety</span><span class="ht-pill g">liveness</span>';
      } else if (fr.kind === 'central') {
        const P = [[200, 300, 'P1'], [500, 330, 'P2'], [800, 300, 'P3']]; plot.circle(ctx, 500, 90, 40, AMBER, { fill: VCS.rgba(AMBER, 0.2), lw: 2 }); plot.label(ctx, 'coordinator', 500, 95, { size: 12, weight: 800, align: 'center', color: th.text });
        P.forEach(([x, y, t]) => { plot.circle(ctx, x, y, 28, BLUE, { fill: VCS.rgba(BLUE, 0.2), lw: 2 }); plot.label(ctx, t, x, y + 5, { size: 13, weight: 800, align: 'center', color: th.text }); });
        plot.arrow(ctx, 480, 300, 480, 135, BLUE, { w: 2, label: '1 REQUEST' }); plot.arrow(ctx, 520, 135, 520, 300, GREEN, { w: 2, label: '2 GRANT' }); plot.arrow(ctx, 560, 305, 535, 128, PURPLE, { w: 2, label: '3 RELEASE' });
        plot.arrow(ctx, 225, 280, 465, 110, SLATE, { w: 2, label: 'REQUEST (queued)' }); plot.label(ctx, 'queue: [P1]', 640, 70, { size: 13, weight: 700, color: AMBER });
        head.innerHTML = '<span class="ht-pill">CENTRALISED</span><span class="ht-pill b">3 messages</span><span class="ht-pill g">single point of failure</span>';
      } else if (fr.kind === 'ra') {
        const P = { 0: [200, 120], 1: [500, 330], 2: [800, 120] };
        Object.entries(P).forEach(([p, [x, y]]) => { const inCS = fr.phase === 2 && p === '0'; plot.circle(ctx, x, y, 32, inCS ? GREEN : BLUE, { fill: VCS.rgba(inCS ? GREEN : BLUE, 0.2), lw: 2 }); plot.label(ctx, `P${p}`, x, y + 5, { size: 14, weight: 800, align: 'center', color: th.text }); });
        plot.label(ctx, 'wants, T = 8', 200, 72, { size: 12, weight: 700, align: 'center', color: AMBER }); plot.label(ctx, 'wants, T = 12', 800, 72, { size: 12, weight: 700, align: 'center', color: AMBER });
        const A = (a, b, c, l, o = 0) => { const [x1, y1] = P[a], [x2, y2] = P[b], L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L; plot.arrow(ctx, x1 + ux * 36, y1 + uy * 36 + o, x2 - ux * 36, y2 - uy * 36 + o, c, { w: 2, label: l }); };
        if (fr.phase === 0) { A(0, 1, AMBER, 'REQ 8'); A(0, 2, AMBER, 'REQ 8', -10); A(2, 1, AMBER, 'REQ 12'); A(2, 0, AMBER, 'REQ 12', 10); }
        if (fr.phase === 1) { A(1, 0, GREEN, 'OK'); A(1, 2, GREEN, 'OK'); A(2, 0, GREEN, 'OK (8 < 12)', 10); plot.label(ctx, 'P0 defers P2’s request (queue: [P2])', 200, 190, { size: 12, weight: 700, align: 'center', color: RED }); }
        if (fr.phase === 2) { A(0, 2, GREEN, 'deferred OK after exit', -10); plot.label(ctx, 'P0 in CS, then P2', 500, 200, { size: 15, weight: 800, align: 'center', color: GREEN }); }
        head.innerHTML = `<span class="ht-pill">RICART–AGRAWALA</span><span class="ht-pill b">phase ${fr.phase + 1}</span><span class="ht-pill g">2(N − 1) = 4</span>`;
      } else if (fr.kind === 'token') {
        nodes(ctx, th, 8, [], [3]); for (let k = 1; k <= 8; k++) msgArrow(ctx, k, k % 8 + 1, 8, SLATE, 0);
        const [x, y] = ringPos(2, 8); plot.circle(ctx, x + 34, y - 20, 12, AMBER, { fill: AMBER }); plot.label(ctx, 'token', x + 52, y - 34, { size: 12, weight: 800, color: AMBER });
        head.innerHTML = '<span class="ht-pill">TOKEN RING</span><span class="ht-pill b">holder P3</span><span class="ht-pill g">1 to ∞ messages</span>';
      } else if (fr.kind === 'bully') {
        const N = n; nodes(ctx, th, N, fr.down, fr.cur.type === 'C' ? [fr.cur.p] : null);
        fr.sent.forEach(m => { if (!fr.cur.msgs.includes(m)) msgArrow(ctx, m[1], m[2], N, VCS.rgba(SLATE, 0.35), m[0] === 'OK' ? -6 : 6); });
        fr.cur.msgs.forEach(m => msgArrow(ctx, m[1], m[2], N, m[0] === 'ELECTION' ? AMBER : m[0] === 'OK' ? BLUE : GREEN, m[0] === 'OK' ? -6 : 6));
        const cnt = t => fr.sent.filter(m => m[0] === t).length;
        plot.label(ctx, `ELECTION ${cnt('ELECTION')}`, 40, 40, { size: 13, weight: 800, color: AMBER }); plot.label(ctx, `OK ${cnt('OK')}`, 40, 62, { size: 13, weight: 800, color: BLUE }); plot.label(ctx, `COORDINATOR ${cnt('COORDINATOR')}`, 40, 84, { size: 13, weight: 800, color: GREEN });
        head.innerHTML = `<span class="ht-pill">${fr.recover ? 'RECOVERY' : 'BULLY'}</span><span class="ht-pill b">P${fr.cur.p} ${fr.cur.type === 'C' ? 'wins' : 'asks higher'}</span><span class="ht-pill g">crashed: ${fr.down.map(p => 'P' + p).join(', ')}</span>`;
      } else if (fr.kind === 'ring') {
        const N = n; nodes(ctx, th, N, fr.down, fr.lap === 2 ? [fr.R.winner] : null); const o = fr.R.order;
        o.forEach((p, k) => msgArrow(ctx, p, o[(k + 1) % o.length], N, fr.lap === 1 ? AMBER : GREEN, 0));
        o.forEach((p, k) => { if (fr.lap === 1) { const [x, y] = ringPos(p - 1, N); plot.label(ctx, `[${o.slice(0, k + 1).join(',')}]`, x + (x > 500 ? 40 : -40), y - 30, { size: 11, weight: 700, align: x > 500 ? 'left' : 'right', color: AMBER }); } });
        plot.label(ctx, fr.lap === 1 ? 'lap 1: ELECTION collects ids' : `lap 2: COORDINATOR = P${fr.R.winner}`, 500, 220, { size: 14, weight: 800, align: 'center', color: fr.lap === 1 ? AMBER : GREEN });
        head.innerHTML = `<span class="ht-pill">RING</span><span class="ht-pill b">lap ${fr.lap}</span><span class="ht-pill g">${fr.R.total} messages</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'processes n', 4, 10, 1, n, v => { n = Math.round(v); kit.setFrames(build(), true); }, v => `${Math.round(v)}`);
    kit.slider(ctrl, 'initiator', 1, 5, 1, starter, v => { starter = Math.round(v); kit.setFrames(build(), true); }, v => `P${Math.round(v)}`);
    return { frames: build(), render };
  });
})();
