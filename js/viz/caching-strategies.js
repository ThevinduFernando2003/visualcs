/* VisualCS simulation — caching: the same request trace through FIFO, LRU, LFU and Belady-optimal caches as a slot-by-time grid with hits and evictions, the latency-vs-hit-ratio curve, and TTL expiries with and without jitter (slider: cache capacity), from VCS.sd */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('caching-strategies', function (kit) {
    const D = VCS.sd, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const cv = plot.canvas(kit.stage, 1000, 440, 'Cache replacement, latency and expiry');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', BLUE = '#2563eb', PURPLE = '#7c3aed';
    const KC = { A: '#2563eb', B: '#16a34a', C: '#d97706', D: '#7c3aed', E: '#db2777' };
    let CAP = 3;
    function build() {
      const f = [], res = {};
      ['FIFO', 'LRU', 'LFU', 'OPT'].forEach((p, s) => { const r = D.cacheSim(D.TRACE, CAP, p); res[p] = r.hits; f.push({ s, kind: 'grid', p, r, res: { ...res }, t: `${p === 'OPT' ? 'Belady optimal' : p}, capacity ${CAP}: ${r.hits} hits, ${r.misses} misses (hit ratio ${(r.ratio * 100).toFixed(1)} %)`, x: { FIFO: 'Evicts the oldest insert, ignoring use.', LRU: 'Evicts the key untouched the longest.', LFU: 'Evicts the key with the fewest uses (ties: least recent).', OPT: 'Evicts the key needed furthest in the future — the upper bound.' }[p] }); });
      f.push({ s: 4, kind: 'lat', t: `average latency = h · 1 ms + (1 − h) · 50 ms: h = 0.9 → ${D.avgLatency(0.9, 1, 50).toFixed(1)} ms, h = 0.99 → ${D.avgLatency(0.99, 1, 50).toFixed(2)} ms`, x: 'The last few percent of hit ratio matter most.' });
      const tt = D.ttlExpiry();
      f.push({ s: 5, kind: 'ttl', tt, t: `1000 keys, TTL 300 s: all expire at t = 300 without jitter; with ±10 % jitter they spread over ${Object.keys(tt.jit).length} s, peak ${tt.jitPeak}/s`, x: 'Spread expiries so misses never arrive in one burst.', end: true });
      return f;
    }
    function render(i, fr) {
      cv.clear(); const ctx = cv.ctx, th = plot.theme();
      if (fr.kind === 'grid') {
        const x0 = 110, cw = 52, y0 = 70, rh = 38;
        D.TRACE.forEach((k, j) => { const st = fr.r.steps[j], x = x0 + j * cw; plot.label(ctx, k, x + cw / 2, y0 - 22, { size: 16, weight: 800, align: 'center', color: KC[k] }); ctx.fillStyle = VCS.rgba(st.hit ? GREEN : RED, 0.15); ctx.fillRect(x + 2, y0 - 6, cw - 4, CAP * rh + 12);
          st.cache.forEach((c, q) => { ctx.fillStyle = VCS.rgba(KC[c], c === k ? 0.45 : 0.18); ctx.fillRect(x + 6, y0 + q * rh, cw - 12, rh - 6); plot.label(ctx, c, x + cw / 2, y0 + q * rh + 22, { size: 14, weight: 700, align: 'center', color: th.text }); });
          plot.label(ctx, st.hit ? 'hit' : 'miss', x + cw / 2, y0 + CAP * rh + 26, { size: 11, weight: 700, align: 'center', color: st.hit ? GREEN : RED }); if (st.ev) plot.label(ctx, '−' + st.ev, x + cw / 2, y0 + CAP * rh + 44, { size: 11, align: 'center', color: th.muted }); });
        plot.label(ctx, 'request', 20, y0 - 22, { size: 12, color: th.muted }); plot.label(ctx, 'cache', 20, y0 + 22, { size: 12, color: th.muted });
        const order = ['FIFO', 'LRU', 'LFU', 'OPT'], yb = 400; order.forEach((p, q) => { const v = fr.res[p]; if (v == null) return; const x = 140 + q * 200; ctx.fillStyle = VCS.rgba(p === fr.p ? PURPLE : BLUE, 0.3); ctx.fillRect(x, yb - v * 8, 120, v * 8); plot.label(ctx, `${p}: ${v}`, x + 60, yb - v * 8 - 8, { size: 14, weight: 800, align: 'center', color: th.text }); });
        head.innerHTML = `<span class="ht-pill">${fr.p}</span><span class="ht-pill g">${fr.r.hits} hits</span>`;
      } else if (fr.kind === 'lat') {
        const X = h => 100 + (h - 0.5) * 1600, Y = ms => 380 - ms * 13;
        plot.line(ctx, [[100, 380], [900, 380]], '#94a3b8', 1); plot.line(ctx, [[100, 380], [100, Y(26)]], '#94a3b8', 1);
        const pts = []; for (let h = 0.5; h <= 1.0001; h += 0.01) pts.push([X(h), Y(D.avgLatency(h, 1, 50))]); plot.line(ctx, pts, BLUE, 3);
        [0.5, 0.6, 0.7, 0.8, 0.9, 1].forEach(h => plot.label(ctx, (h * 100) + ' %', X(h), 400, { size: 12, align: 'center', color: th.muted })); [0, 5, 10, 15, 20, 25].forEach(ms => plot.label(ctx, ms + ' ms', 90, Y(ms) + 4, { size: 12, align: 'right', color: th.muted }));
        [[0.9, AMBER], [0.99, GREEN]].forEach(([h, c]) => { const l = D.avgLatency(h, 1, 50); plot.circle(ctx, X(h), Y(l), 7, c, { fill: c }); plot.label(ctx, `${(h * 100).toFixed(0)} % → ${l.toFixed(2)} ms`, X(h) - 10, Y(l) - 16, { size: 14, weight: 800, align: 'right', color: c }); });
        plot.label(ctx, 'hit ratio', 500, 428, { size: 13, align: 'center', color: th.muted }); plot.label(ctx, 'cache 1 ms · miss 50 ms', 600, 60, { size: 14, weight: 700, color: th.text });
        head.innerHTML = '<span class="ht-pill">LATENCY</span>';
      } else {
        const tt = fr.tt, X = t => 100 + (t - 260) * 10, Y = n => 380 - n * 8;
        plot.line(ctx, [[100, 380], [900, 380]], '#94a3b8', 1);
        Object.entries(tt.jit).forEach(([t, n]) => { ctx.fillStyle = VCS.rgba(GREEN, 0.55); ctx.fillRect(X(+t), Y(n), 9, 380 - Y(n)); });
        ctx.fillStyle = VCS.rgba(RED, 0.5); ctx.fillRect(X(300), 40, 9, 340); plot.label(ctx, 'no jitter: 1000 at t = 300 s (bar clipped)', X(300) + 14, 56, { size: 13, weight: 800, color: RED });
        plot.label(ctx, `±10 % jitter: peak ${tt.jitPeak}/s`, X(272), Y(tt.jitPeak) - 12, { size: 13, weight: 800, color: GREEN });
        [260, 270, 280, 290, 300, 310, 320, 330, 340].forEach(t => plot.label(ctx, t + ' s', X(t), 400, { size: 12, align: 'center', color: th.muted }));
        head.innerHTML = '<span class="ht-pill">TTL</span><span class="ht-pill g">jitter</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'cache capacity', 2, 5, 1, CAP, v => { CAP = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
