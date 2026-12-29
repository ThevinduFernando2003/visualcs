/* VisualCS simulation — rate limiting and backpressure: 20 requests straddling a window boundary through fixed-window, sliding-log, sliding-counter and token-bucket limiters on a timeline, then a bounded queue under overload with Little's law (slider: arrival rate), from VCS.sd */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('rate-limiting-backpressure', function (kit) {
    const D = VCS.sd, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const cv = plot.canvas(kit.stage, 1000, 440, 'Rate limiters and bounded queues');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', BLUE = '#2563eb', PURPLE = '#7c3aed';
    let LAM = 120;
    function build() {
      const f = [], L = [['fixed window', D.fixedWindow(D.BURST, 10, 1)], ['sliding log', D.slidingLog(D.BURST, 10, 1)], ['sliding counter', D.slidingCounter(D.BURST, 10, 1)], ['token bucket', D.tokenBucket(D.BURST, 10, 10)]];
      L.forEach(([n, r], s) => f.push({ s, kind: 'lim', n, r, all: L.slice(0, s + 1), t: `${n}, limit 10/s: ${r.filter(x => x.ok).length} of 20 allowed${s === 0 ? ' — 20 within 0.2 s across the boundary' : ''}`, x: ['Counters reset at t = 1.0 s, so both bunches pass.', 'Counts the true last second: the second bunch waits.', 'prev · (1 − elapsed) + curr ≈ the sliding count.', 'Burst of 10 from a full bucket, then 1 token refilled.'][s] }));
      const ov = D.overload(LAM, 100, 200), full = ov.s.find(x => x.q >= 200);
      f.push({ s: 4, kind: 'queue', ov, t: LAM > 100 ? `λ = ${LAM}/s, μ = 100/s: queue grows ${LAM - 100}/s → full ${full ? 'after ' + full.t + ' s' : 'not within 30 s'}; ${ov.dropped} shed by 30 s` : `λ = ${LAM}/s ≤ μ = 100/s: no backlog builds`, x: 'When arrivals exceed service, only a bound stops the growth.' });
      f.push({ s: 5, kind: 'little', ov, t: `Little’s law: W = L / throughput = ${ov.q} / ${Math.min(LAM, 100)} = ${(ov.q / Math.min(LAM, 100)).toFixed(2)} s`, x: 'Queue length is latency in disguise.', end: true });
      return f;
    }
    function render(i, fr) {
      cv.clear(); const ctx = cv.ctx, th = plot.theme();
      if (fr.kind === 'lim') {
        const X = t => 140 + (t - 0.85) * 2600;
        fr.all.forEach(([n, r], q) => { const y = 70 + q * 85; plot.label(ctx, n, 20, y + 6, { size: 14, weight: 800, color: q === fr.all.length - 1 ? th.text : th.muted }); plot.line(ctx, [[X(0.86), y], [X(1.13), y]], '#94a3b8', 1);
          r.forEach(x => { ctx.fillStyle = x.ok ? GREEN : RED; ctx.fillRect(X(x.t) - 4, y - 16, 8, 32); }); plot.label(ctx, `${r.filter(x => x.ok).length} allowed`, X(1.13) + 10, y + 6, { size: 13, weight: 800, color: th.text }); });
        plot.line(ctx, [[X(1.0), 40], [X(1.0), 70 + fr.all.length * 85 - 40]], PURPLE, 2, [6, 4]); plot.label(ctx, 'window boundary t = 1.0 s', X(1.0), 34, { size: 12, weight: 700, align: 'center', color: PURPLE });
        [0.9, 0.95, 1.0, 1.05, 1.1].forEach(t => plot.label(ctx, t.toFixed(2) + ' s', X(t), 425, { size: 11, align: 'center', color: th.muted }));
        head.innerHTML = `<span class="ht-pill">LIMIT 10/s</span><span class="ht-pill b">${fr.n}</span>`;
      } else if (fr.kind === 'queue') {
        const X = t => 90 + t * 27, Y = q => 380 - q * 1.4;
        plot.line(ctx, [[90, 380], [X(30), 380]], '#94a3b8', 1); plot.line(ctx, [[90, Y(200)], [X(30), Y(200)]], RED, 1.5, [6, 4]); plot.label(ctx, 'capacity 200', X(30), Y(200) - 8, { size: 12, align: 'right', color: RED });
        plot.line(ctx, [[X(0), Y(0)]].concat(fr.ov.s.map(s => [X(s.t), Y(s.q)])), AMBER, 3);
        fr.ov.s.forEach((s, k) => { if (s.dropped > (k ? fr.ov.s[k - 1].dropped : 0)) { ctx.fillStyle = VCS.rgba(RED, 0.12); ctx.fillRect(X(s.t - 1), Y(220), 27, 380 - Y(220)); } });
        [0, 5, 10, 15, 20, 25, 30].forEach(t => plot.label(ctx, t + ' s', X(t), 400, { size: 12, align: 'center', color: th.muted }));
        plot.label(ctx, `queue length (λ = ${LAM}/s, μ = 100/s)`, 100, 40, { size: 14, weight: 800, color: AMBER }); if (fr.ov.dropped) plot.label(ctx, `shed: ${fr.ov.dropped} requests (red = rejecting)`, 100, 62, { size: 13, weight: 700, color: RED });
        head.innerHTML = `<span class="ht-pill">BACKPRESSURE</span><span class="ht-pill ${LAM > 100 ? 'r' : 'g'}">${LAM > 100 ? 'overload' : 'stable'}</span>`;
      } else {
        const thr = Math.min(LAM, 100), W = fr.ov.q / thr;
        plot.label(ctx, 'L = λ · W', 500, 110, { size: 40, weight: 800, align: 'center', color: PURPLE });
        plot.label(ctx, `L (items waiting) = ${fr.ov.q}`, 500, 190, { size: 20, weight: 700, align: 'center', color: th.text });
        plot.label(ctx, `λ (throughput) = ${thr}/s`, 500, 230, { size: 20, weight: 700, align: 'center', color: th.text });
        plot.label(ctx, `W = ${fr.ov.q} / ${thr} = ${W.toFixed(2)} s`, 500, 290, { size: 26, weight: 800, align: 'center', color: W > 1 ? RED : GREEN });
        plot.label(ctx, 'bound the queue to bound the wait; reject early with 503 / 429', 500, 360, { size: 14, align: 'center', color: th.muted });
        head.innerHTML = '<span class="ht-pill">LITTLE’S LAW</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'arrival rate λ (req/s), service μ = 100/s', 60, 200, 10, LAM, v => { LAM = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
