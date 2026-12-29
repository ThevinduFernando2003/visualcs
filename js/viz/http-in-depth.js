/* VisualCS simulation — HTTP in depth: interleaved packets of three streams with one loss, delivered by HTTP/2 over TCP vs HTTP/3 over QUIC (slider: retransmission delay), handshake costs, cache age and freshness arithmetic, and which cross-origin requests need a CORS preflight, from VCS.web */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('http-in-depth', function (kit) {
    const W = VCS.web, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const cv = plot.canvas(kit.stage, 1000, 440, 'Head-of-line blocking, caching and CORS');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', BLUE = '#2563eb', PURPLE = '#7c3aed';
    const SC = { css: BLUE, js: AMBER, img: PURPLE };
    let RX = 120;
    function build() {
      const f = [], h2 = W.hol('h2', { rexmit: RX }), h3 = W.hol('h3', { rexmit: RX }), h1 = W.hol('h1', { rexmit: RX }), v = W.cacheVerdict(W.RESP), vs = W.cacheVerdict(W.RESP, true);
      f.push({ s: 0, kind: 'packets', r: h3, mode: 'arrive', t: `12 packets, one every 10 ms; packet 5 (js) is lost and arrives ${RX} ms late`, x: 'Same packets, three ways to deliver them.' });
      f.push({ s: 1, kind: 'packets', r: h2, mode: 'h2', t: `HTTP/2: TCP releases bytes in order → css ${h2.done.css}, js ${h2.done.js}, img ${h2.done.img} ms`, x: 'TCP head-of-line blocking stalls every stream.' });
      f.push({ s: 2, kind: 'packets', r: h3, mode: 'h3', t: `HTTP/3: only the js stream waits → css ${h3.done.css}, js ${h3.done.js}, img ${h3.done.img} ms; setup ${h3.setup} ms vs ${h2.setup} ms`, x: 'QUIC orders each stream separately.', tot: [['HTTP/1.1 (3 TCP)', h1], ['HTTP/2', h2], ['HTTP/3', h3]] });
      f.push({ s: 3, kind: 'age', v, t: `age = max(${v.age.apparent}, ${W.RESP.age} + ${v.age.delay}) + ${v.age.resident} = ${v.age.current} s`, x: 'Age counts upstream caches, transit and time in this cache.' });
      f.push({ s: 4, kind: 'fresh', v, vs, t: `browser: max-age 600 − 400 = ${v.left} s left · CDN: s-maxage 3600 − 400 = ${vs.left} s left`, x: 'Fresh while lifetime > age.' });
      f.push({ s: 5, kind: 'cors', t: `${W.CORS_REQS.filter(r => W.preflight(r).needed).length} of ${W.CORS_REQS.length} requests need an OPTIONS preflight`, x: 'Only safelisted methods, headers and content types skip the preflight.', end: true });
      return f;
    }
    function render(i, fr) {
      cv.clear(); const ctx = cv.ctx, th = plot.theme();
      if (fr.kind === 'packets') {
        const r = fr.r, X = t => 120 + t * 2.6, lost = 4;
        Object.keys(SC).forEach((s, k) => plot.label(ctx, s, 30, 100 + k * 80, { size: 15, weight: 800, color: SC[s] }));
        for (let t = 0; t <= 320; t += 40) { plot.line(ctx, [[X(t), 60], [X(t), 330]], VCS.rgba(th.muted, 0.3), 1); plot.label(ctx, `${t}`, X(t), 350, { size: 11, align: 'center', color: th.muted }); }
        plot.label(ctx, 'ms', X(320) + 20, 350, { size: 11, color: th.muted });
        r.pk.forEach((s, k) => { const row = Object.keys(SC).indexOf(s), y = 80 + row * 80, a = W.hol('h3', { rexmit: RX }).arr[k], d = fr.mode === 'h2' ? r.del[k] : a; const xa = X(a); ctx.fillStyle = VCS.rgba(k === lost ? RED : SC[s], 0.55); ctx.fillRect(xa - 9, y, 18, 30); plot.label(ctx, String(k + 1), xa, y + 20, { size: 11, weight: 800, align: 'center', color: '#ffffff' }); if (k === lost) { const xo = X(40 + 10 * k); plot.label(ctx, '✕', xo, y + 20, { size: 16, weight: 800, align: 'center', color: RED }); plot.arrow(ctx, xo + 8, y + 15, xa - 12, y + 15, RED, { w: 1.5, dash: [4, 3] }); } if (fr.mode === 'h2' && d > a) { plot.line(ctx, [[xa, y + 34], [X(d), y + 34]], RED, 2); plot.circle(ctx, X(d), y + 34, 4, RED, { fill: true }); } });
        if (fr.mode !== 'arrive') Object.keys(SC).forEach((s, k) => { const y = 80 + k * 80; plot.line(ctx, [[X(r.done[s]), y - 6], [X(r.done[s]), y + 40]], GREEN, 2.5); plot.label(ctx, `done ${r.done[s]}`, X(r.done[s]) + 6, y - 4, { size: 12, weight: 800, color: GREEN }); });
        if (fr.mode === 'h2') plot.label(ctx, 'red tails: packets that arrived but wait for the lost one (TCP in-order delivery)', 500, 400, { size: 13, align: 'center', color: RED });
        if (fr.tot) plot.label(ctx, fr.tot.map(([n, x]) => `${n}: setup ${x.setup} + data → css ${x.total.css}, js ${x.total.js}, img ${x.total.img}`).join('   ·   '), 500, 400, { size: 12, align: 'center', color: th.text });
        head.innerHTML = `<span class="ht-pill">${fr.mode === 'arrive' ? 'PACKETS' : fr.mode === 'h2' ? 'HTTP/2 over TCP' : 'HTTP/3 over QUIC'}</span><span class="ht-pill r">1 packet lost</span>`;
      } else if (fr.kind === 'age') {
        const R = W.RESP, X = t => 80 + (t - 990) * 2.6;
        plot.line(ctx, [[X(990), 120], [X(1320), 120]], th.muted, 2);
        [[R.requestTime, 'request sent'], [R.date, 'Date'], [R.responseTime, 'response received'], [R.now, 'now']].forEach(([t, n], k) => { plot.line(ctx, [[X(t), 108], [X(t), 132]], BLUE, 2); plot.label(ctx, `${n} (${t})`, X(t), k % 2 ? 160 : 96, { size: 12, weight: 700, align: k === 3 ? 'right' : 'left', color: BLUE }); });
        const parts = [['Age header from the CDN', R.age, PURPLE], ['response delay', fr.v.age.delay, AMBER], ['resident in this cache', fr.v.age.resident, GREEN]]; let x = 80;
        parts.forEach(([n, v, c], k) => { const w = v * 2; ctx.fillStyle = VCS.rgba(c, 0.45); ctx.fillRect(x, 230, Math.max(w, 3), 50); plot.label(ctx, `${n}: ${v}`, x + 4, 222 - (k === 1 ? 18 : 0), { size: 12, weight: 700, color: c }); x += Math.max(w, 3); });
        plot.label(ctx, `current age = ${fr.v.age.initial} + ${fr.v.age.resident} = ${fr.v.age.current} s`, 80, 330, { size: 17, weight: 800, color: th.text });
        plot.label(ctx, `apparent age max(0, ${R.responseTime} − ${R.date}) = ${fr.v.age.apparent} is smaller than Age + delay = ${fr.v.age.corrected}, so ${fr.v.age.corrected} is used`, 80, 365, { size: 13, color: th.muted });
        head.innerHTML = '<span class="ht-pill">CACHE AGE</span>';
      } else if (fr.kind === 'fresh') {
        [['browser cache (max-age 600)', fr.v, 0.8], ['CDN cache (s-maxage 3600)', fr.vs, 0.22]].forEach(([n, v, s], k) => { const y = 80 + k * 150; plot.label(ctx, n, 40, y, { size: 15, weight: 800, color: th.text }); ctx.fillStyle = VCS.rgba(GREEN, 0.25); ctx.fillRect(40, y + 14, v.fresh.life * s, 40); ctx.fillStyle = VCS.rgba(AMBER, 0.6); ctx.fillRect(40, y + 14, v.age.current * s, 40); plot.label(ctx, `age ${v.age.current}`, 44, y + 40, { size: 13, weight: 800, color: th.text }); plot.label(ctx, `lifetime ${v.fresh.life} → ${v.left} s left`, 40 + v.fresh.life * s + 8, y + 40, { size: 13, weight: 800, color: GREEN }); });
        plot.label(ctx, 'no lifetime at all, Last-Modified 10 days before Date → heuristic 10 % = 1 day', 40, 400, { size: 13, color: th.muted });
        head.innerHTML = '<span class="ht-pill">FRESHNESS</span><span class="ht-pill g">fresh</span>';
      } else {
        ['request', 'method', 'extra headers → verdict'].forEach((h, k) => plot.label(ctx, h, [30, 260, 380][k], 34, { size: 13, weight: 800, color: th.muted }));
        W.CORS_REQS.forEach((r, k) => { const y = 66 + k * 60, p = W.preflight(r); ctx.fillStyle = VCS.rgba(p.needed ? RED : GREEN, 0.08); ctx.fillRect(20, y - 20, 950, 54); plot.label(ctx, r.name, 30, y, { size: 14, weight: 700, color: th.text }); plot.label(ctx, r.method, 260, y, { size: 14, mono: true, color: th.text }); plot.label(ctx, Object.entries(r.headers).map(([a, b]) => `${a}: ${b}`).join(', ') || '—', 380, y, { size: 13, mono: true, color: th.text }); plot.label(ctx, p.needed ? `preflight: OPTIONS first, because of ${p.why.join(', ')}` : 'simple request: sent directly', 380, y + 22, { size: 12, weight: 800, color: p.needed ? RED : GREEN }); });
        head.innerHTML = '<span class="ht-pill">CORS</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'retransmission delay of the lost packet (ms)', 0, 200, 10, RX, v => { RX = Math.round(v); kit.setFrames(build(), true); }, v => `${Math.round(v)} ms`);
    return { frames: build(), render };
  });
})();
