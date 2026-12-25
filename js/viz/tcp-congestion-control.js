/* VisualCS simulation — TCP congestion control: cwnd and rwnd limiting the sender, the Reno sawtooth plotted round by round with slow start, ssthresh, a triple duplicate ACK and a timeout (sliders: initial ssthresh, dup-ACK round, timeout round), SRTT/RTTVAR/RTO tracking RTT samples, Nagle batching keystrokes, and Clark's silly-window rule, from VCS.net */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('tcp-congestion-control', function (kit) {
    const N = VCS.net, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'TCP congestion control');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#94a3b8';
    const ROUNDS = 20;
    let ss0 = 8, dup = 9, tmo = 14;
    const box = (ctx, x, y, w, h, c, t, s, th, a = 0.12) => { ctx.save(); ctx.fillStyle = VCS.rgba(c, a); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h); ctx.restore(); plot.label(ctx, t, x + w / 2, y + (s ? h / 2 - 2 : h / 2 + 5), { size: 13, weight: 800, align: 'center', color: th.text }); if (s) plot.label(ctx, s, x + w / 2, y + h / 2 + 16, { size: 11, align: 'center', color: th.muted }); };
    function build() {
      const ev = {}; if (dup) ev[dup] = '3dup'; if (tmo && tmo !== dup) ev[tmo] = 'timeout';
      const R = N.reno(ROUNDS, ss0, ev), f = [];
      f.push({ s: 0, kind: 'win', t: 'Sender may have min(rwnd, cwnd) bytes unacknowledged: rwnd protects the receiver, cwnd the network', x: 'Flow control vs congestion control.' });
      let sPrev = 1;
      R.forEach((o, k) => { const s = sPrev = Math.max(sPrev, o.ev === '3dup' ? 2 : o.ev === 'timeout' ? 3 : 1); f.push({ s, kind: 'plot', R, k, t: `Round ${o.r}: cwnd ${o.cw}, ssthresh ${o.ss} (${o.phase})${o.ev === '3dup' ? ' — 3 dup ACKs: fast retransmit, ssthresh = cwnd/2, cwnd = ssthresh + 3' : o.ev === 'timeout' ? ' — TIMEOUT: ssthresh = cwnd/2, cwnd = 1' : ''}`, x: 'Exponential below ssthresh, +1 per RTT above it.' }); });
      const T = N.rtt([100, 120, 80, 200, 150, 90]);
      f.push({ s: 4, kind: 'rtt', T, t: `RTT samples → RTO: ${T.map(o => o.rto.toFixed(0)).join(', ')} ms (SRTT + 4·RTTVAR); Karn: skip samples of retransmitted segments`, x: 'The timer adapts to both the mean and the variation of RTT.' });
      f.push({ s: 5, kind: 'nagle', on: N.nagle(10, 10, 30, true), off: N.nagle(10, 10, 30, false), t: 'Nagle: 10 keystrokes 10 ms apart over a 30 ms RTT → 4 segments instead of 10', x: 'Send small data only when nothing is unacknowledged.' });
      f.push({ s: 5, kind: 'clark', t: 'Silly window: receiver advertises 0 until min(MSS, buffer/2) is free (Clark), so senders never send slivers', x: 'Both ends cooperate to keep segments full.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'win') {
        box(ctx, 60, 80, 200, 80, BLUE, 'Sender', '', th); box(ctx, 740, 80, 200, 80, GREEN, 'Receiver', 'buffer', th);
        plot.arrow(ctx, 260, 120, 740, 120, BLUE, { w: 3, label: 'data ≤ min(rwnd, cwnd)' }); plot.arrow(ctx, 740, 150, 260, 150, GREEN, { w: 2, label: 'ACK + rwnd' });
        box(ctx, 300, 240, 180, 60, PURPLE, 'cwnd', 'network estimate', th); box(ctx, 520, 240, 180, 60, GREEN, 'rwnd', 'free buffer', th);
        head.innerHTML = '<span class="ht-pill">WINDOWS</span><span class="ht-pill b">cwnd</span><span class="ht-pill g">rwnd</span>';
      } else if (fr.kind === 'plot') {
        const x0 = 70, y0 = 380, xs = 860 / ROUNDS, mx = Math.max(...fr.R.map(o => o.cw), ss0) + 2, ys = 330 / mx;
        plot.line(ctx, [[x0, y0], [x0 + 870, y0]], th.axis, 1.5); plot.line(ctx, [[x0, y0], [x0, 30]], th.axis, 1.5);
        for (let g = 0; g <= mx; g += 2) plot.label(ctx, String(g), x0 - 8, y0 - g * ys + 4, { size: 10, align: 'right', color: th.muted });
        const pts = fr.R.slice(0, fr.k + 1).map((o, j) => [x0 + (j + 1) * xs, y0 - o.cw * ys]);
        plot.line(ctx, fr.R.slice(0, fr.k + 1).map((o, j) => [x0 + (j + 1) * xs, y0 - o.ss * ys]), AMBER, 2);
        plot.line(ctx, pts, BLUE, 3);
        fr.R.slice(0, fr.k + 1).forEach((o, j) => { const [x, y] = pts[j]; plot.circle(ctx, x, y, 4, BLUE, { fill: BLUE }); if (o.ev) { plot.circle(ctx, x, y, 11, o.ev === '3dup' ? AMBER : RED, { lw: 3 }); plot.label(ctx, o.ev === '3dup' ? '3 dup ACK' : 'timeout', x, y - 16, { size: 12, weight: 800, align: 'center', color: o.ev === '3dup' ? AMBER : RED }); } plot.label(ctx, String(o.r), x, y0 + 16, { size: 10, align: 'center', color: th.muted }); });
        plot.label(ctx, 'cwnd', 900, 50, { size: 13, weight: 800, color: BLUE, align: 'right' }); plot.label(ctx, 'ssthresh', 900, 70, { size: 13, weight: 800, color: AMBER, align: 'right' });
        plot.label(ctx, 'RTT round', x0 + 430, y0 + 36, { size: 12, align: 'center', color: th.muted });
        const o = fr.R[fr.k];
        head.innerHTML = `<span class="ht-pill">RENO</span><span class="ht-pill b">cwnd ${o.cw}</span><span class="ht-pill g">${o.phase}</span>`;
      } else if (fr.kind === 'rtt') {
        const x0 = 90, y0 = 370, xs = 130, ys = 0.9;
        plot.line(ctx, [[x0, y0], [x0 + 800, y0]], th.axis, 1.5);
        [['R', o => o.R, SLATE], ['SRTT', o => o.srtt, BLUE], ['RTO', o => o.rto, RED]].forEach(([l, g, c]) => { const pts = fr.T.map((o, k) => [x0 + (k + 0.5) * xs, y0 - g(o) * ys]); plot.line(ctx, pts, c, 3); pts.forEach(p => plot.circle(ctx, p[0], p[1], 4, c, { fill: c })); plot.label(ctx, l, pts[pts.length - 1][0] + 14, pts[pts.length - 1][1] + 4, { size: 13, weight: 800, color: c }); });
        fr.T.forEach((o, k) => plot.label(ctx, `${o.R}`, x0 + (k + 0.5) * xs, y0 + 18, { size: 11, align: 'center', color: th.muted }));
        head.innerHTML = '<span class="ht-pill">RTO</span><span class="ht-pill b">SRTT + 4·VAR</span><span class="ht-pill g">α ⅛, β ¼</span>';
      } else if (fr.kind === 'nagle') {
        [['without Nagle', fr.off, RED, 120], ['with Nagle', fr.on, GREEN, 280]].forEach(([l, S, c, y]) => { plot.label(ctx, `${l}: ${S.length} segments`, 60, y - 30, { size: 15, weight: 800, color: c }); plot.line(ctx, [[60, y + 30], [940, y + 30]], th.axis, 1.5); S.forEach(s => { const x = 60 + s.t * 6; box(ctx, x, y + 30 - s.bytes * 9, 20, s.bytes * 9, c, String(s.bytes), '', th, 0.35); }); });
        plot.label(ctx, 'time (ms) →', 940, 400, { size: 12, align: 'right', color: th.muted });
        head.innerHTML = '<span class="ht-pill">NAGLE</span><span class="ht-pill b">10 → 4</span><span class="ht-pill g">tinygrams</span>';
      } else if (fr.kind === 'clark') {
        [[100, 4096, false], [2048, 4096, true]].forEach(([free, buf, ok], k) => { const y = 70 + k * 150; ctx.save(); ctx.fillStyle = VCS.rgba(SLATE, 0.2); ctx.fillRect(100, y, 600, 60); ctx.fillStyle = VCS.rgba(ok ? GREEN : AMBER, 0.5); ctx.fillRect(700 - free / buf * 600, y, free / buf * 600, 60); ctx.restore(); plot.label(ctx, `${free} B free of ${buf}`, 400, y + 36, { size: 15, weight: 800, align: 'center', color: th.text }); plot.label(ctx, ok ? 'advertise window' : 'advertise 0', 730, y + 36, { size: 17, weight: 800, color: ok ? GREEN : RED }); });
        plot.label(ctx, 'rule: free ≥ min(MSS 1460, buffer/2 = 2048)', 400, 380, { size: 15, align: 'center', color: th.text });
        head.innerHTML = '<span class="ht-pill">SILLY WINDOW</span><span class="ht-pill b">Clark</span><span class="ht-pill g">no slivers</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'initial ssthresh', 4, 16, 1, ss0, v => { ss0 = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    kit.slider(ctrl, '3-dup-ACK round (0 = none)', 0, ROUNDS, 1, dup, v => { dup = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    kit.slider(ctrl, 'timeout round (0 = none)', 0, ROUNDS, 1, tmo, v => { tmo = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
