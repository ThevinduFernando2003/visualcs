/* VisualCS simulation — RPC through client and server stubs, synchronous vs asynchronous calls, retries under maybe / at-least-once / at-most-once semantics (slider: message loss), and gossip spreading on a cluster with push, pull and push–pull curves plus a random-contact animation (slider: cluster size), from VCS.ds */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('rpc-gossip', function (kit) {
    const D = VCS.ds, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Remote calls and gossip');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#94a3b8';
    let loss = 0.1, lg = 10;
    const STEPS = [['client', 'stub', 'call add(4, 7)'], ['stub', 'net', 'marshal: [add, 4, 7]'], ['net', 'sstub', 'request message'], ['sstub', 'server', 'unmarshal, call add'], ['server', 'sstub', 'return 11'], ['sstub', 'net', 'marshal reply [11]'], ['net', 'stub', 'reply message'], ['stub', 'client', 'unmarshal, return 11']];
    const POS = { client: 80, stub: 270, net: 500, sstub: 730, server: 920 };
    function build() {
      const f = [], R = D.rpc(loss, loss, 3), n = 1 << lg;
      STEPS.forEach((s, k) => f.push({ s: 0, kind: 'rpc', k, t: `Step ${k + 1}: ${s[2]}`, x: k === 1 ? 'Marshalling converts parameters to a standard, byte-order-neutral representation.' : k === 7 ? 'To the caller it looked like a local call.' : 'Stubs are generated from the interface definition.' }));
      f.push({ s: 1, kind: 'params', t: 'Byte order: the integer 5 is 00 00 00 05 on a big-endian machine but 05 00 00 00 on a little-endian one; stubs agree on one format', x: 'References are passed by copy/restore or as global references, because addresses mean nothing elsewhere.' });
      f.push({ s: 2, kind: 'sync', t: 'Synchronous RPC blocks for the result; asynchronous RPC waits only for acceptance; deferred synchronous gets the result by callback', x: 'Asynchrony hides latency, one of the scaling techniques.' });
      f.push({ s: 3, kind: 'sem', R, t: `Loss ${loss} each way, up to 3 attempts: reply ${R.pReply}; at-least-once runs ${R.atLeastOnce} times on average; at-most-once ran with ${R.atMostOnce}`, x: 'Duplicates come from lost replies: the server did the work but the client never heard.' });
      f.push({ s: 4, kind: 'mom', t: 'Message queues: the sender puts, the receiver gets later. Neither needs the other to be running at the same time', x: 'Persistent communication: the broker stores messages until delivered.' });
      const G = ['push', 'pull', 'pushpull'].map(m => [m, D.gossip(n, m)]);
      f.push({ s: 5, kind: 'curves', G, n, t: `Anti-entropy on ${n} nodes from one infected: push ${G[0][1].rounds}, pull ${G[1][1].rounds}, push–pull ${G[2][1].rounds} rounds`, x: 'Push is fast early; pull is fast late, when the few uninformed nodes do the asking.' });
      const rng = VCS.rng(7), N = 40, inf = new Array(N).fill(false); inf[0] = true; let round = 0;
      while (inf.some(v => !v) && round < 12) {
        const pairs = []; const was = inf.slice();
        for (let i = 0; i < N; i++) { let j = Math.floor(rng.next() * (N - 1)); if (j >= i) j++; pairs.push([i, j]); }
        pairs.forEach(([i, j]) => { if (was[i] || was[j]) { inf[i] = true; inf[j] = true; } });
        round++; f.push({ s: 5, kind: 'anim', inf: inf.slice(), was, pairs, round, t: `Push–pull round ${round}: ${inf.filter(Boolean).length} of ${N} nodes informed`, x: 'Every node contacts one random peer and they exchange what they know.' });
      }
      f.push({ s: 5, kind: 'rumour', t: `Rumour spreading: stop after k useless contacts. Left uninformed: k = 1 → ${D.rumour(1)}, k = 2 → ${D.rumour(2)}, k = 3 → ${D.rumour(3)}`, x: 'Less traffic than anti-entropy, at the price of some nodes never hearing.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'rpc') {
        const B = [['client', 'Client', BLUE], ['stub', 'Client stub', PURPLE], ['net', 'Network', AMBER], ['sstub', 'Server stub', PURPLE], ['server', 'Server', GREEN]];
        B.forEach(([id, t, c]) => { const x = POS[id]; ctx.save(); ctx.fillStyle = VCS.rgba(c, 0.12); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.fillRect(x - 70, 40, 140, 50); ctx.strokeRect(x - 70, 40, 140, 50); ctx.restore(); plot.label(ctx, t, x, 70, { size: 13, weight: 800, align: 'center', color: th.text }); plot.line(ctx, [[x, 92], [x, 410]], VCS.rgba(c, 0.4), 1, [4, 4]); });
        STEPS.forEach(([a, b, t], k) => { if (k > fr.k) return; const y = 120 + k * 36, cur = k === fr.k; plot.arrow(ctx, POS[a], y, POS[b], y, cur ? RED : SLATE, { w: cur ? 3 : 2 }); plot.label(ctx, `${k + 1}. ${t}`, (POS[a] + POS[b]) / 2, y - 6, { size: 11, weight: cur ? 800 : 400, align: 'center', color: cur ? th.text : th.muted }); });
        head.innerHTML = `<span class="ht-pill">RPC</span><span class="ht-pill b">step ${fr.k + 1} of 8</span><span class="ht-pill g">stubs</span>`;
      } else if (fr.kind === 'params') {
        const row = (y, t, bytes, c) => { plot.label(ctx, t, 200, y + 30, { size: 13, weight: 800, align: 'right', color: th.text }); bytes.forEach((b, k) => { ctx.save(); ctx.fillStyle = VCS.rgba(c, 0.15); ctx.strokeStyle = c; ctx.fillRect(220 + k * 90, y, 80, 50); ctx.strokeRect(220 + k * 90, y, 80, 50); ctx.restore(); plot.label(ctx, b, 260 + k * 90, y + 31, { size: 15, weight: 800, align: 'center', color: th.text }); }); };
        row(60, 'big-endian', ['00', '00', '00', '05'], BLUE); row(140, 'little-endian', ['05', '00', '00', '00'], RED); row(240, 'network format', ['00', '00', '00', '05'], GREEN);
        plot.label(ctx, 'address 0 → 3', 395, 125, { size: 11, align: 'center', color: th.muted });
        plot.label(ctx, 'stubs convert to and from the agreed format; arrays go by copy/restore', 220, 350, { size: 13, color: th.muted });
        head.innerHTML = '<span class="ht-pill">MARSHALLING</span><span class="ht-pill b">byte order</span><span class="ht-pill g">copy/restore</span>';
      } else if (fr.kind === 'sync') {
        [['Synchronous', 'wait for result', BLUE, 3], ['Asynchronous', 'wait for accept', AMBER, 1], ['Deferred sync', 'accept, then callback', GREEN, 1]].forEach(([t, s, c, w], k) => {
          const y = 40 + k * 125; plot.label(ctx, t, 30, y + 10, { size: 14, weight: 800, color: c }); plot.label(ctx, s, 30, y + 30, { size: 11, color: th.muted });
          plot.line(ctx, [[220, y], [940, y]], th.axis, 1.5); plot.line(ctx, [[220, y + 70], [940, y + 70]], th.axis, 1.5);
          plot.label(ctx, 'client', 210, y + 4, { size: 11, align: 'right', color: th.muted }); plot.label(ctx, 'server', 210, y + 74, { size: 11, align: 'right', color: th.muted });
          plot.arrow(ctx, 260, y, 320, y + 70, c, { w: 2 }); ctx.save(); ctx.fillStyle = VCS.rgba(GREEN, 0.3); ctx.fillRect(320, y + 60, 260, 20); ctx.restore();
          if (w === 3) { ctx.save(); ctx.fillStyle = VCS.rgba(RED, 0.25); ctx.fillRect(260, y - 10, 380, 20); ctx.restore(); plot.arrow(ctx, 580, y + 70, 640, y, c, { w: 2, label: 'result' }); plot.label(ctx, 'blocked', 450, y + 5, { size: 11, weight: 800, align: 'center', color: RED }); }
          else { plot.arrow(ctx, 330, y + 70, 380, y, c, { w: 2, label: 'accept' }); ctx.save(); ctx.fillStyle = VCS.rgba(RED, 0.25); ctx.fillRect(260, y - 10, 120, 20); ctx.restore(); plot.label(ctx, 'client keeps working', 600, y - 8, { size: 11, color: th.muted }); if (k === 2) plot.arrow(ctx, 580, y + 70, 700, y, PURPLE, { w: 2, label: 'callback' }); }
        });
        head.innerHTML = '<span class="ht-pill">SYNCHRONY</span><span class="ht-pill b">who waits</span><span class="ht-pill g">hide latency</span>';
      } else if (fr.kind === 'sem') {
        const R = fr.R, bars = [['reply received', R.pReply, BLUE], ['at-most-once: executed', R.atMostOnce, GREEN], ['at-least-once: E[executions]', R.atLeastOnce, RED], ['one attempt succeeds', R.perAttempt, AMBER]];
        bars.forEach(([t, v, c], k) => { const y = 50 + k * 80; plot.label(ctx, t, 300, y + 28, { size: 13, weight: 700, align: 'right', color: th.text }); ctx.save(); ctx.fillStyle = VCS.rgba(c, 0.7); ctx.fillRect(320, y, v / 1.5 * 600, 44); ctx.restore(); plot.label(ctx, v.toFixed(4), 330 + v / 1.5 * 600, y + 28, { size: 13, weight: 800, color: th.text }); });
        plot.line(ctx, [[720, 40], [720, 370]], th.muted, 1, [4, 4]); plot.label(ctx, '1', 720, 390, { size: 11, align: 'center', color: th.muted });
        head.innerHTML = `<span class="ht-pill">SEMANTICS</span><span class="ht-pill b">loss ${loss}, 3 tries</span><span class="ht-pill g">filter duplicates</span>`;
      } else if (fr.kind === 'mom') {
        const bx = (x, t, c) => { ctx.save(); ctx.fillStyle = VCS.rgba(c, 0.12); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.fillRect(x, 150, 180, 70); ctx.strokeRect(x, 150, 180, 70); ctx.restore(); plot.label(ctx, t, x + 90, 190, { size: 13, weight: 800, align: 'center', color: th.text }); };
        bx(40, 'Sender (put)', BLUE); bx(780, 'Receiver (get)', GREEN);
        for (let k = 0; k < 5; k++) { ctx.save(); ctx.fillStyle = VCS.rgba(AMBER, 0.3); ctx.strokeStyle = AMBER; ctx.fillRect(330 + k * 70, 160, 60, 50); ctx.strokeRect(330 + k * 70, 160, 60, 50); ctx.restore(); plot.label(ctx, `m${5 - k}`, 360 + k * 70, 190, { size: 12, weight: 700, align: 'center', color: th.text }); }
        plot.arrow(ctx, 222, 185, 326, 185, BLUE, { w: 2 }); plot.arrow(ctx, 682, 185, 776, 185, GREEN, { w: 2 });
        plot.label(ctx, 'queue managed by a broker', 500, 140, { size: 12, weight: 700, align: 'center', color: AMBER });
        plot.label(ctx, 'receiver may be down when m1 is sent; it reads m1…m5 after restarting', 500, 290, { size: 13, align: 'center', color: th.muted });
        head.innerHTML = '<span class="ht-pill">MESSAGE QUEUE</span><span class="ht-pill b">put / get</span><span class="ht-pill g">decoupled in time</span>';
      } else if (fr.kind === 'curves') {
        const mx = Math.max(...fr.G.map(g => g[1].rounds)), X = r => 80 + r / mx * 860, Y = v => 380 - v * 330;
        plot.line(ctx, [[80, 380], [940, 380]], th.axis, 1.5); plot.line(ctx, [[80, 380], [80, 40]], th.axis, 1.5);
        [0, 0.5, 1].forEach(v => plot.label(ctx, v.toFixed(1), 72, Y(v) + 4, { size: 11, align: 'right', color: th.muted }));
        for (let r = 0; r <= mx; r += 2) plot.label(ctx, String(r), X(r), 400, { size: 11, align: 'center', color: th.muted });
        const cols = { push: RED, pull: BLUE, pushpull: GREEN };
        fr.G.forEach(([m, g], k) => { plot.line(ctx, g.trace.map((v, r) => [X(r), Y(v)]), cols[m], 3); plot.label(ctx, `${m === 'pushpull' ? 'push–pull' : m}: ${g.rounds} rounds`, 700, 220 + k * 24, { size: 13, weight: 800, color: cols[m] }); });
        plot.label(ctx, 'fraction informed vs round', 500, 424, { size: 12, align: 'center', color: th.muted });
        head.innerHTML = `<span class="ht-pill">ANTI-ENTROPY</span><span class="ht-pill b">n = ${fr.n}</span><span class="ht-pill g">O(log n)</span>`;
      } else if (fr.kind === 'anim') {
        const N = fr.inf.length, P = k => [500 + 300 * Math.cos(k / N * 2 * Math.PI), 210 + 175 * Math.sin(k / N * 2 * Math.PI)];
        fr.pairs.forEach(([a, b]) => { if (fr.was[a] !== fr.was[b]) plot.line(ctx, [P(a), P(b)], VCS.rgba(GREEN, 0.7), 2); });
        for (let k = 0; k < N; k++) { const [x, y] = P(k), on = fr.inf[k], nw = on && !fr.was[k]; plot.circle(ctx, x, y, 11, on ? (nw ? AMBER : GREEN) : SLATE, { fill: VCS.rgba(on ? (nw ? AMBER : GREEN) : SLATE, on ? 0.8 : 0.2), lw: 2 }); }
        plot.label(ctx, `round ${fr.round}`, 500, 215, { size: 20, weight: 800, align: 'center', color: th.text });
        head.innerHTML = `<span class="ht-pill">PUSH–PULL</span><span class="ht-pill b">${fr.inf.filter(Boolean).length} / ${N}</span><span class="ht-pill g">amber = new</span>`;
      } else if (fr.kind === 'rumour') {
        [1, 2, 3, 4].forEach((k, j) => { const s = D.rumour(k), x = 120 + j * 220; ctx.save(); ctx.fillStyle = VCS.rgba(RED, 0.7); ctx.fillRect(x, 360 - s * 1000, 120, s * 1000); ctx.restore(); plot.label(ctx, `k = ${k}`, x + 60, 385, { size: 13, weight: 800, align: 'center', color: th.text }); plot.label(ctx, `${(s * 100).toFixed(1)} %`, x + 60, 350 - s * 1000, { size: 13, weight: 800, align: 'center', color: RED }); });
        plot.label(ctx, 'never informed: s = e^{−(k+1)(1−s)}', 500, 40, { size: 14, weight: 800, align: 'center', color: th.text });
        head.innerHTML = '<span class="ht-pill">RUMOURS</span><span class="ht-pill b">stop after k misses</span><span class="ht-pill g">less traffic</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'message loss', 0, 0.5, 0.05, loss, v => { loss = Math.round(v * 100) / 100; kit.setFrames(build(), true); }, v => v.toFixed(2));
    kit.slider(ctrl, 'cluster size (2^x)', 6, 16, 1, lg, v => { lg = Math.round(v); kit.setFrames(build(), true); }, v => `${1 << Math.round(v)}`);
    return { frames: build(), render };
  });
})();
