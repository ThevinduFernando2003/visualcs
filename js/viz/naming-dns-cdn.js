/* VisualCS simulation — naming: names vs identifiers vs addresses, forwarding pointers and a home agent, path-name resolution in a name graph, iterative and recursive DNS resolution with latencies (slider: client distance), resolver caching (slider: hit rate), CDN routing by DNS vs HTTP redirect, and a central task queue for load balancing, from VCS.ds */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('naming-dns-cdn', function (kit) {
    const D = VCS.ds, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Naming, DNS and CDNs');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#94a3b8';
    let scale = 1, hit = 0.8;
    const SV = [[560, 90, 'root'], [700, 160, 'nl'], [800, 260, 'vu'], [880, 360, 'cs']], CL = [110, 260];
    function build() {
      const f = [], dc = D.DNS_CLIENT.map(x => Math.round(x * scale)), r = D.resolve(dc, D.DNS_HOP);
      f.push({ s: 0, kind: 'names', t: 'Name www.example.com → identifier (a host id that never changes) → address 93.184.216.34:443, the access point', x: 'Addresses change when entities move; names and identifiers should not.' });
      f.push({ s: 1, kind: 'flat', t: 'Flat naming: the entity moved A → B → C, leaving forwarding pointers; or the client asks the fixed home agent, which knows the current address', x: 'Mobile IP uses the home-based approach.' });
      f.push({ s: 2, kind: 'tree', t: 'Resolving /home/steen/mbox: start at the root directory node (closure), look up “home”, then “steen”, then “mbox”, a leaf node', x: 'Directory nodes store (label, node) tables.' });
      f.push({ s: 3, kind: 'dns', mode: 'it', r, dc, t: `Iterative: the client asks root, nl, vu and cs itself: 2 × (${dc.join(' + ')}) = ${r.iterative.time} ms, ${r.iterative.clientMsgs} client messages`, x: 'Servers only give referrals; the long client link is crossed four times each way.' });
      f.push({ s: 3, kind: 'dns', mode: 'rec', r, dc, t: `Recursive: the client asks the root once; servers ask each other: 2 × (${dc[0]} + ${D.DNS_HOP.join(' + ')}) = ${r.recursive.time} ms, ${r.recursive.clientMsgs} client messages`, x: r.recursive.time < r.iterative.time ? 'Faster here because the servers are close to each other; every server can cache the answer.' : 'Slower here: the client is close to every server, so iterative wins.' });
      f.push({ s: 4, kind: 'cache', t: `Resolver cache, hit rate ${hit}: E[T] = ${hit} × 2 + ${(1 - hit).toFixed(2)} × 120 = ${D.cached(hit, 2, 120)} ms`, x: 'TTLs bound how long cached records may be served.' });
      const cd = D.cdn([40, 15, 90], 120);
      f.push({ s: 5, kind: 'cdn', mode: 'dns', cd, t: `CDN, DNS-based: the CDN name server answers with replica ${cd.best + 1}, ${cd.dnsBased} ms away, instead of the origin at 120 ms`, x: 'Naming-level routing: transparent, but based on the resolver’s location.' });
      f.push({ s: 5, kind: 'cdn', mode: 'http', cd, t: `CDN, HTTP redirect: the origin replies 302 with the replica’s URL: ${cd.direct} + ${cd.dnsBased} = ${cd.redirect} ms for the first request`, x: 'Application-level routing sees the real client and URL but costs a round trip.' });
      const lb = D.balance([7, 5, 4, 3, 3, 2], 3);
      f.push({ s: 5, kind: 'lb', lb, t: `Load balancing with a central task queue: tasks 7, 5, 4, 3, 3, 2 to the least-loaded of 3 workers → loads ${lb.load.join(', ')}, makespan ${lb.makespan}`, x: 'Work stealing reaches a similar balance without a central queue: idle workers take tasks from busy ones.', end: true });
      return f;
    }
    const box = (ctx, th, x, y, w, h, c, t, s) => { ctx.save(); ctx.fillStyle = VCS.rgba(c, 0.13); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h); ctx.restore(); plot.label(ctx, t, x + w / 2, y + h / 2 + (s ? -3 : 5), { size: 13, weight: 800, align: 'center', color: th.text }); if (s) plot.label(ctx, s, x + w / 2, y + h / 2 + 16, { size: 11, align: 'center', color: th.muted }); };
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'names') {
        box(ctx, th, 40, 170, 250, 80, BLUE, 'www.example.com', 'human-friendly name'); box(ctx, th, 370, 170, 250, 80, PURPLE, 'host-7f3a…', 'identifier (unique, never reused)'); box(ctx, th, 700, 170, 260, 80, GREEN, '93.184.216.34:443', 'address of an access point');
        plot.arrow(ctx, 292, 210, 366, 210, SLATE, { w: 2, label: 'naming service' }); plot.arrow(ctx, 622, 210, 696, 210, SLATE, { w: 2, label: 'location service' });
        head.innerHTML = '<span class="ht-pill">NAMES</span><span class="ht-pill b">identifier</span><span class="ht-pill g">address</span>';
      } else if (fr.kind === 'flat') {
        [[120, 'A (old)'], [380, 'B (old)'], [640, 'C (now)']].forEach(([x, t], k) => box(ctx, th, x, 60, 180, 60, k === 2 ? GREEN : SLATE, t));
        plot.arrow(ctx, 300, 90, 376, 90, AMBER, { w: 2, label: 'pointer' }); plot.arrow(ctx, 560, 90, 636, 90, AMBER, { w: 2, label: 'pointer' });
        box(ctx, th, 120, 270, 200, 70, PURPLE, 'home agent', 'knows C'); box(ctx, th, 640, 270, 180, 70, BLUE, 'client');
        plot.arrow(ctx, 636, 300, 324, 300, BLUE, { w: 2, label: '1 where?' }); plot.arrow(ctx, 324, 325, 636, 325, PURPLE, { w: 2, label: '2 at C' }); plot.arrow(ctx, 730, 266, 730, 124, GREEN, { w: 2, label: '3 talk to C' });
        head.innerHTML = '<span class="ht-pill">FLAT NAMING</span><span class="ht-pill b">forwarding pointers</span><span class="ht-pill g">home-based</span>';
      } else if (fr.kind === 'tree') {
        const N = [[500, 50, 'n0 (root)', 1], [300, 150, 'n1', 1], [700, 150, 'n4: keys', 0], [200, 250, 'n2: elke', 0], [420, 250, 'n5', 1], [420, 360, 'mbox', 0], [620, 360, '.twmrc', 0]];
        const E = [[0, 1, 'home'], [0, 2, 'keys'], [1, 3, 'elke'], [1, 4, 'steen'], [4, 5, 'mbox'], [4, 6, '.twmrc']], path = [0, 1, 4, 5];
        E.forEach(([a, b, l]) => { const on = path.includes(a) && path.includes(b); plot.line(ctx, [[N[a][0], N[a][1]], [N[b][0], N[b][1]]], on ? RED : SLATE, on ? 4 : 2); plot.label(ctx, l, (N[a][0] + N[b][0]) / 2 + 8, (N[a][1] + N[b][1]) / 2, { size: 12, weight: 700, color: on ? RED : th.muted }); });
        N.forEach(([x, y, t, dir]) => { plot.circle(ctx, x, y, 22, dir ? BLUE : GREEN, { fill: VCS.rgba(dir ? BLUE : GREEN, 0.2), lw: 2 }); plot.label(ctx, t, x + 28, y + 5, { size: 12, weight: 700, color: th.text }); });
        plot.label(ctx, 'blue: directory node · green: leaf node', 40, 410, { size: 12, color: th.muted });
        head.innerHTML = '<span class="ht-pill">NAME SPACE</span><span class="ht-pill b">/home/steen/mbox</span><span class="ht-pill g">label by label</span>';
      } else if (fr.kind === 'dns') {
        box(ctx, th, CL[0] - 70, CL[1] - 30, 140, 60, BLUE, 'client', 'resolver');
        SV.forEach(([x, y, t], k) => { plot.circle(ctx, x, y, 30, PURPLE, { fill: VCS.rgba(PURPLE, 0.2), lw: 2 }); plot.label(ctx, t, x, y + 5, { size: 13, weight: 800, align: 'center', color: th.text }); });
        if (fr.mode === 'it') SV.forEach(([x, y], k) => { plot.arrow(ctx, CL[0] + 72, CL[1] - 10 + k * 8, x - 32, y - 4, AMBER, { w: 2 }); plot.label(ctx, `${fr.dc[k]} ms`, (CL[0] + x) / 2, (CL[1] + y) / 2 - 8 + k * 6, { size: 11, weight: 700, color: AMBER }); });
        else { plot.arrow(ctx, CL[0] + 72, CL[1] - 20, SV[0][0] - 32, SV[0][1], GREEN, { w: 3, label: `${fr.dc[0]} ms` }); for (let k = 0; k < 3; k++) plot.arrow(ctx, SV[k][0] + 20, SV[k][1] + 20, SV[k + 1][0] - 22, SV[k + 1][1] - 20, GREEN, { w: 3, label: `${D.DNS_HOP[k]} ms` }); }
        plot.label(ctx, `iterative ${fr.r.iterative.time} ms · recursive ${fr.r.recursive.time} ms`, 110, 400, { size: 15, weight: 800, color: th.text });
        head.innerHTML = `<span class="ht-pill">${fr.mode === 'it' ? 'ITERATIVE' : 'RECURSIVE'}</span><span class="ht-pill b">www.cs.vu.nl</span><span class="ht-pill g">${fr.mode === 'it' ? fr.r.iterative.time : fr.r.recursive.time} ms</span>`;
      } else if (fr.kind === 'cache') {
        const X = h => 100 + h * 820, Y = t => 370 - t / 120 * 320;
        plot.line(ctx, [[100, 370], [920, 370]], th.axis, 1.5); plot.line(ctx, [[100, 370], [100, 40]], th.axis, 1.5);
        plot.line(ctx, [[X(0), Y(120)], [X(1), Y(2)]], BLUE, 3); plot.circle(ctx, X(hit), Y(D.cached(hit, 2, 120)), 9, RED, { fill: RED });
        plot.label(ctx, `${D.cached(hit, 2, 120)} ms`, X(hit) + 14, Y(D.cached(hit, 2, 120)) - 10, { size: 14, weight: 800, color: RED });
        [0, 0.25, 0.5, 0.75, 1].forEach(h => plot.label(ctx, String(h), X(h), 390, { size: 11, align: 'center', color: th.muted })); [0, 60, 120].forEach(t => plot.label(ctx, `${t}`, 92, Y(t) + 4, { size: 11, align: 'right', color: th.muted }));
        plot.label(ctx, 'cache hit rate h', 510, 414, { size: 12, align: 'center', color: th.muted }); plot.label(ctx, 'expected lookup time (ms)', 110, 34, { size: 12, color: th.muted });
        head.innerHTML = `<span class="ht-pill">CACHING</span><span class="ht-pill b">h = ${hit}</span><span class="ht-pill g">TTL-bounded</span>`;
      } else if (fr.kind === 'cdn') {
        box(ctx, th, 60, 180, 140, 60, BLUE, 'client'); box(ctx, th, 800, 30, 160, 60, RED, 'origin', '120 ms');
        const RP = [[520, 70, 40], [440, 230, 15], [620, 360, 90]];
        RP.forEach(([x, y, d], k) => { const best = k === fr.cd.best; plot.circle(ctx, x, y, 30, best ? GREEN : SLATE, { fill: VCS.rgba(best ? GREEN : SLATE, 0.2), lw: 2 }); plot.label(ctx, `replica ${k + 1}`, x, y + 5, { size: 11, weight: 800, align: 'center', color: th.text }); plot.label(ctx, `${d} ms`, x, y + 46, { size: 12, color: th.muted }); });
        if (fr.mode === 'dns') { box(ctx, th, 60, 330, 160, 50, PURPLE, 'CDN DNS'); plot.arrow(ctx, 130, 244, 130, 326, PURPLE, { w: 2, label: 'video.cdn.com?' }); plot.arrow(ctx, 170, 326, 170, 246, PURPLE, { w: 2, label: 'IP of replica 2' }); plot.arrow(ctx, 202, 210, 408, 228, GREEN, { w: 4, label: 'GET' }); }
        else { plot.arrow(ctx, 202, 190, 796, 60, RED, { w: 2, label: '1 GET' }); plot.arrow(ctx, 796, 80, 204, 205, RED, { w: 2, label: '2 302 → replica 2' }); plot.arrow(ctx, 202, 220, 408, 232, GREEN, { w: 4, label: '3 GET' }); }
        head.innerHTML = `<span class="ht-pill">CDN</span><span class="ht-pill b">${fr.mode === 'dns' ? 'DNS-based' : 'HTTP redirect'}</span><span class="ht-pill g">${fr.mode === 'dns' ? fr.cd.dnsBased : fr.cd.redirect} ms</span>`;
      } else if (fr.kind === 'lb') {
        const tasks = [7, 5, 4, 3, 3, 2], load = [0, 0, 0], assign = [[], [], []];
        tasks.forEach(t => { let k = 0; load.forEach((l, j) => { if (l < load[k]) k = j; }); assign[k].push([load[k], t]); load[k] += t; });
        assign.forEach((ts, w) => { const y = 80 + w * 100; plot.label(ctx, `worker ${w + 1}`, 120, y + 30, { size: 13, weight: 800, align: 'right', color: th.text }); ts.forEach(([s, t], j) => { ctx.save(); ctx.fillStyle = VCS.rgba([BLUE, AMBER, GREEN, PURPLE][j % 4], 0.6); ctx.fillRect(140 + s * 70, y, t * 70 - 4, 50); ctx.restore(); plot.label(ctx, String(t), 140 + s * 70 + t * 35, y + 31, { size: 14, weight: 800, align: 'center', color: '#fff' }); }); });
        plot.line(ctx, [[140 + fr.lb.makespan * 70, 60], [140 + fr.lb.makespan * 70, 380]], RED, 2, [6, 4]); plot.label(ctx, `makespan ${fr.lb.makespan}`, 150 + fr.lb.makespan * 70, 400, { size: 13, weight: 800, color: RED });
        head.innerHTML = '<span class="ht-pill">LOAD BALANCING</span><span class="ht-pill b">central queue</span><span class="ht-pill g">least loaded</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'client distance ×', 0.1, 2, 0.1, scale, v => { scale = Math.round(v * 10) / 10; kit.setFrames(build(), true); }, v => v.toFixed(1));
    kit.slider(ctrl, 'cache hit rate h', 0, 1, 0.05, hit, v => { hit = Math.round(v * 100) / 100; kit.setFrames(build(), true); }, v => v.toFixed(2));
    return { frames: build(), render };
  });
})();
