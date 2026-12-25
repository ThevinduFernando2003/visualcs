/* VisualCS simulation — distributed-system foundations: nodes coordinating by messages, the seven transparencies, the eight fallacies, availability of a chain vs replicas (sliders: component availability, number of components), k-of-n quorums, scaling techniques and architectural styles, from VCS.ds */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('ds-foundations', function (kit) {
    const D = VCS.ds, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Distributed system foundations');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#94a3b8';
    let a = 0.99, n = 3;
    const box = (ctx, x, y, w, h, c, t, s, th) => { ctx.save(); ctx.fillStyle = VCS.rgba(c, 0.12); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h); ctx.restore(); plot.label(ctx, t, x + w / 2, y + (s ? h / 2 - 2 : h / 2 + 5), { size: 13, weight: 800, align: 'center', color: th.text }); if (s) plot.label(ctx, s, x + w / 2, y + h / 2 + 16, { size: 11, align: 'center', color: th.muted }); };
    function build() {
      const f = [], av = D.availability(a, n);
      f.push({ s: 0, kind: 'nodes', t: 'Five autonomous computers, each with its own clock, joined by a network: they cooperate only by sending messages', x: 'Consequences: concurrency, no global clock and independent (partial) failures.' });
      f.push({ s: 0, kind: 'nodes', fail: 3, t: 'Node 3 crashes: the others keep running. A client waiting for node 3 cannot tell a crash from a slow reply', x: 'Partial failure is what makes distributed systems hard.' });
      f.push({ s: 1, kind: 'transp', t: 'Seven forms of distribution transparency: each hides one aspect of distribution from users', x: 'Failure transparency can never be complete, because slow and dead look the same.' });
      f.push({ s: 2, kind: 'fall', t: 'The eight fallacies of distributed computing: assumptions that hold on one laptop and break in production', x: 'Each needs a design answer: retries with idempotence, encryption, caching, service discovery…' });
      f.push({ s: 3, kind: 'avail', t: `Component availability a = ${a}: a chain of ${n} gives aⁿ = ${av.series}; ${n} replicas give 1 − (1 − a)ⁿ = ${av.parallel}`, x: `Downtime per year: chain ${D.downtime(av.series)} min, replicas ${D.downtime(av.parallel)} min.` });
      f.push({ s: 3, kind: 'kofn', t: `Majority quorum: at least ⌈(${2 * n - 1} + 1)/2⌉ = ${n} of ${2 * n - 1} replicas up gives ${D.atLeast(a, 2 * n - 1, n)}`, x: 'Needing a majority sits between needing all and needing one.' });
      f.push({ s: 4, kind: 'scale', t: 'Three scaling techniques: hide communication latency, partition and distribute, replicate and cache', x: 'Replication and caching then raise the question of keeping copies consistent.' });
      f.push({ s: 5, kind: 'arch', t: 'Architectural styles: layered, object/service based, resource based (REST), publish–subscribe, peer-to-peer', x: 'Client–server is centralised; peer-to-peer makes every node both client and server.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'nodes') {
        const P = [[200, 120], [500, 70], [800, 120], [320, 300], [680, 300]], E = [[0, 1], [1, 2], [0, 3], [3, 4], [4, 2], [1, 3], [1, 4]];
        E.forEach(([x, y]) => { const dead = fr.fail != null && (x === fr.fail || y === fr.fail); plot.line(ctx, [P[x], P[y]], dead ? VCS.rgba(RED, 0.4) : SLATE, 2, dead ? [6, 6] : null); });
        if (fr.fail == null) { plot.arrow(ctx, 230, 110, 470, 75, BLUE, { w: 3, label: 'request' }); plot.arrow(ctx, 470, 92, 232, 130, GREEN, { w: 3, label: 'reply' }); }
        else { plot.arrow(ctx, 520, 100, 340, 272, AMBER, { w: 3, label: 'request …?' }); plot.label(ctx, 'timeout: crashed or slow?', 500, 400, { size: 14, weight: 800, align: 'center', color: RED }); }
        const tm = ['10:00:00.000', '10:00:00.013', '09:59:59.987', '10:00:00.041', '10:00:00.002'];
        P.forEach(([x, y], k) => { const dead = k === fr.fail; plot.circle(ctx, x, y, 34, dead ? RED : BLUE, { fill: VCS.rgba(dead ? RED : BLUE, 0.15), lw: 2 }); plot.label(ctx, dead ? '✗' : `node ${k}`, x, y + 5, { size: 13, weight: 800, align: 'center', color: dead ? RED : th.text }); plot.label(ctx, tm[k], x, y + 54, { size: 11, align: 'center', color: th.muted }); });
        head.innerHTML = `<span class="ht-pill">NODES</span><span class="ht-pill b">messages only</span><span class="ht-pill g">${fr.fail != null ? 'partial failure' : 'own clocks'}</span>`;
      } else if (fr.kind === 'transp') {
        D.TRANSPARENCY.forEach(([t, h], k) => { const y = 20 + k * 56; box(ctx, 40, y, 200, 46, [BLUE, PURPLE, GREEN, AMBER, BLUE, PURPLE, RED][k], t, '', th); plot.label(ctx, 'hides: ' + h, 260, y + 28, { size: 13, color: th.text }); });
        head.innerHTML = '<span class="ht-pill">TRANSPARENCY</span><span class="ht-pill b">7 forms</span><span class="ht-pill g">one coherent system</span>';
      } else if (fr.kind === 'fall') {
        D.FALLACIES.forEach((t, k) => { const x = 30 + (k % 4) * 240, y = 60 + Math.floor(k / 4) * 170; box(ctx, x, y, 220, 120, RED, `✗ ${t}`, ['retries, idempotence', 'async calls, caching', 'compression, locality', 'TLS, authentication', 'service discovery', 'federated policies', 'batching', 'standard formats'][k], th); });
        head.innerHTML = '<span class="ht-pill">8 FALLACIES</span><span class="ht-pill b">false assumptions</span><span class="ht-pill g">and remedies</span>';
      } else if (fr.kind === 'avail') {
        const X = k => 80 + (k - 1) / 9 * 860, Y = v => 380 - Math.max(0, v - 0.8) / 0.2 * 330;
        plot.line(ctx, [[80, 380], [940, 380]], th.axis, 1.5); plot.line(ctx, [[80, 380], [80, 40]], th.axis, 1.5);
        [0.8, 0.85, 0.9, 0.95, 1].forEach(v => plot.label(ctx, v.toFixed(2), 72, Y(v) + 4, { size: 11, align: 'right', color: th.muted }));
        for (let k = 1; k <= 10; k++) plot.label(ctx, String(k), X(k), 400, { size: 11, align: 'center', color: th.muted });
        const ks = Array.from({ length: 10 }, (_, k) => k + 1);
        plot.line(ctx, ks.map(k => [X(k), Y(D.availability(a, k).series)]), RED, 3); plot.line(ctx, ks.map(k => [X(k), Y(D.availability(a, k).parallel)]), GREEN, 3);
        plot.circle(ctx, X(n), Y(D.availability(a, n).series), 7, RED, { fill: RED }); plot.circle(ctx, X(n), Y(D.availability(a, n).parallel), 7, GREEN, { fill: GREEN });
        plot.label(ctx, 'replicas: 1 − (1 − a)ⁿ', 600, 70, { size: 13, weight: 800, color: GREEN }); plot.label(ctx, 'chain: aⁿ', 600, 95, { size: 13, weight: 800, color: RED });
        plot.label(ctx, 'components n', 510, 424, { size: 12, align: 'center', color: th.muted });
        head.innerHTML = `<span class="ht-pill">AVAILABILITY</span><span class="ht-pill b">a = ${a}, n = ${n}</span><span class="ht-pill g">series vs parallel</span>`;
      } else if (fr.kind === 'kofn') {
        const N = 2 * n - 1, ps = []; for (let i = 0; i <= N; i++) ps.push(D.binom(N, i) * Math.pow(a, i) * Math.pow(1 - a, N - i));
        const mx = Math.max(...ps), w = 820 / (N + 1);
        ps.forEach((p, i) => { const h = p / mx * 300, c = i >= n ? GREEN : RED; ctx.save(); ctx.fillStyle = VCS.rgba(c, 0.7); ctx.fillRect(100 + i * w + 4, 360 - h, w - 8, h); ctx.restore(); plot.label(ctx, `${i} up`, 100 + i * w + w / 2, 380, { size: 11, align: 'center', color: th.muted }); plot.label(ctx, p.toFixed(4), 100 + i * w + w / 2, 352 - h, { size: 10, align: 'center', color: th.text }); });
        plot.label(ctx, `green: majority (≥ ${n}) available → ${D.atLeast(a, N, n)}`, 100, 30, { size: 13, weight: 800, color: GREEN });
        head.innerHTML = `<span class="ht-pill">k OF n</span><span class="ht-pill b">${n} of ${N}</span><span class="ht-pill g">binomial</span>`;
      } else if (fr.kind === 'scale') {
        [['Hide latency', 'asynchronous requests; validate forms at the client', BLUE], ['Partition & distribute', 'DNS zones, sharded tables, split the work', PURPLE], ['Replicate & cache', 'copies near users; browser and proxy caches', GREEN]].forEach(([t, s, c], k) => box(ctx, 40 + k * 320, 120, 290, 140, c, t, s, th));
        plot.label(ctx, 'size · geography · administration', 500, 320, { size: 14, weight: 700, align: 'center', color: th.muted });
        head.innerHTML = '<span class="ht-pill">SCALING</span><span class="ht-pill b">3 techniques</span><span class="ht-pill g">→ consistency</span>';
      } else if (fr.kind === 'arch') {
        D.ARCH.forEach(([t, s, e], k) => { const y = 20 + k * 80; box(ctx, 40, y, 250, 64, [BLUE, PURPLE, GREEN, AMBER, RED][k], t, '', th); plot.label(ctx, s, 310, y + 28, { size: 13, color: th.text }); plot.label(ctx, e, 310, y + 50, { size: 11, color: th.muted }); });
        head.innerHTML = '<span class="ht-pill">ARCHITECTURES</span><span class="ht-pill b">5 styles</span><span class="ht-pill g">coupling</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'component availability a', 0.9, 0.999, 0.001, a, v => { a = Math.round(v * 1000) / 1000; kit.setFrames(build(), true); }, v => v.toFixed(3));
    kit.slider(ctrl, 'components n', 1, 6, 1, n, v => { n = Math.round(v); kit.setFrames(build(), true); }, v => `${Math.round(v)}`);
    return { frames: build(), render };
  });
})();
