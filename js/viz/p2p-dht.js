/* VisualCS simulation — peer-to-peer lookup: the lookup problem, Napster's central index, Gnutella flooding hop by hop with duplicates (slider: TTL), BitTorrent rarest-first and tit-for-tat unchoking, Chord finger tables on a 32-id ring and a lookup path to the key's successor (slider: key), from VCS.ds */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('p2p-dht', function (kit) {
    const D = VCS.ds, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Peer-to-peer lookup');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#94a3b8';
    let ttl = 3, key = 26;
    const GP = [[90, 215], [280, 80], [280, 215], [280, 350], [480, 50], [480, 160], [480, 270], [480, 380], [690, 110], [690, 230], [690, 350], [880, 230]];
    const NODES = D.CHORD_NODES, M = D.CHORD_M, RING = k => { const a = -Math.PI / 2 + k / 32 * 2 * Math.PI; return [500 + 170 * Math.cos(a), 215 + 170 * Math.sin(a)]; };
    function build() {
      const f = [];
      f.push({ s: 0, kind: 'lookup', t: 'The lookup problem: a publisher put “title” on some peer. How does a client find which one? Primitives: join, publish, search, fetch', x: 'Every P2P design is a different answer to search.' });
      [0, 1, 2].forEach(st => f.push({ s: 1, kind: 'napster', st, t: ['Napster: peers publish their file lists to the central index server', 'A client asks the index “where is Hey Jude?” and gets a list of peers: O(1) search', 'The file is fetched directly from a peer; the server never touches it'][st], x: st === 2 ? 'Simple, but the server holds O(N) state and is a single point of failure.' : 'Centralised directory, decentralised transfer.' }));
      const fl = D.flood(D.P2P_EDGES, 12, 0, ttl);
      fl.perHop.forEach((h, k) => f.push({ s: 2, kind: 'flood', fl, k, t: `Gnutella flooding, hop ${h.hop} of TTL ${ttl}: ${h.msgs} messages, ${h.newNodes.length} new nodes (${h.newNodes.join(', ') || 'none'}); ${h.reached} of 12 reached`, x: k === fl.perHop.length - 1 ? `Total ${fl.msgs} messages, ${fl.dup} of them duplicates to nodes that already had the query.` : 'Each node forwards to every neighbour except the one it heard from.' }));
      const rates = [50, 10, 80, 30, 70, 20], u = D.unchoke(rates, 4, 1), counts = [3, 1, 4, 1, 2], have = [0, 0, 0, 1, 0];
      f.push({ s: 3, kind: 'bt', rates, u, counts, have, t: `BitTorrent: unchoke the 4 fastest uploaders to us (peers ${u.top.join(', ')}) plus optimistic unchoke ${u.optimistic}; request piece ${D.rarest(counts, have)} (rarest)`, x: 'Re-rank every 10 s; rotate the optimistic unchoke every 30 s.' });
      [1, 18].forEach(p => f.push({ s: 4, kind: 'fingers', p, ft: D.fingers(p, NODES, M), t: `Chord m = 5: finger table of node ${p} = succ(${Array.from({ length: M }, (_, i) => (p + (1 << i)) % 32).join(', ')}) = ${D.fingers(p, NODES, M).join(', ')}`, x: 'Fingers double in distance, so one jump covers at least half the remaining way.' }));
      const L = D.lookup(1, key, NODES, M);
      L.path.forEach((_, k) => f.push({ s: 5, kind: 'route', L, k, t: k === L.path.length - 1 ? `Key ${key} is stored at succ(${key}) = ${L.owner}: found in ${L.hops} hops` : `At node ${L.path[k]}: forward toward key ${key} via the farthest finger that does not overshoot → ${L.path[k + 1]}`, x: 'Lookups take O(log N) hops.', end: k === L.path.length - 1 }));
      return f;
    }
    const peer = (ctx, th, x, y, c, t, a) => { plot.circle(ctx, x, y, 22, c, { fill: VCS.rgba(c, a || 0.2), lw: 2 }); plot.label(ctx, t, x, y + 5, { size: 12, weight: 800, align: 'center', color: th.text }); };
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'lookup') {
        const P = [[250, 90], [500, 60], [750, 90], [250, 340], [500, 370], [750, 340]];
        plot.circle(ctx, 500, 215, 90, SLATE, { lw: 2 }); plot.label(ctx, 'Internet', 500, 220, { size: 14, weight: 800, align: 'center', color: th.muted });
        P.forEach(([x, y], k) => { plot.line(ctx, [[x, y], [500, 215]], VCS.rgba(SLATE, 0.5), 1); peer(ctx, th, x, y, k === 4 ? GREEN : BLUE, `N${k + 1}`); });
        plot.label(ctx, 'holds key “title”', 500, 410, { size: 12, weight: 700, align: 'center', color: GREEN });
        plot.label(ctx, 'Publisher', 80, 220, { size: 14, weight: 800, color: PURPLE }); plot.label(ctx, 'Client: Lookup(“title”)?', 800, 220, { size: 14, weight: 800, color: AMBER });
        head.innerHTML = '<span class="ht-pill">LOOKUP</span><span class="ht-pill b">join · publish</span><span class="ht-pill g">search · fetch</span>';
      } else if (fr.kind === 'napster') {
        ctx.save(); ctx.fillStyle = VCS.rgba(AMBER, 0.15); ctx.strokeStyle = AMBER; ctx.lineWidth = 2; ctx.fillRect(400, 30, 200, 70); ctx.strokeRect(400, 30, 200, 70); ctx.restore(); plot.label(ctx, 'index server', 500, 70, { size: 14, weight: 800, align: 'center', color: th.text });
        const P = [[150, 300, 'Alice'], [400, 340, 'Bob'], [650, 340, 'Cara'], [870, 300, 'Dev']];
        P.forEach(([x, y, t], k) => { peer(ctx, th, x, y, k === 0 ? AMBER : BLUE, t); if (fr.st === 0 && k) plot.arrow(ctx, x, y - 24, 500 + (k - 2) * 40, 102, BLUE, { w: 2, label: 'publish' }); });
        if (fr.st === 1) { plot.arrow(ctx, 170, 280, 420, 102, AMBER, { w: 2, label: 'where is Hey Jude?' }); plot.arrow(ctx, 440, 104, 190, 290, GREEN, { w: 2, label: 'Bob, Dev' }); }
        if (fr.st === 2) plot.arrow(ctx, 380, 340, 172, 306, GREEN, { w: 4, label: 'file (HTTP)' });
        head.innerHTML = `<span class="ht-pill">NAPSTER</span><span class="ht-pill b">step ${fr.st + 1}</span><span class="ht-pill g">O(1) search</span>`;
      } else if (fr.kind === 'flood') {
        const reached = new Set([0]); fr.fl.perHop.slice(0, fr.k + 1).forEach(h => h.newNodes.forEach(v => reached.add(v)));
        const fresh = new Set(fr.fl.perHop[fr.k].newNodes);
        D.P2P_EDGES.forEach(([a, b]) => plot.line(ctx, [GP[a], GP[b]], VCS.rgba(SLATE, 0.6), 2));
        fr.fl.perHop[fr.k].sends.forEach(([u, v, d]) => plot.arrow(ctx, GP[u][0], GP[u][1], GP[v][0] - (GP[v][0] - GP[u][0]) * 0.18, GP[v][1] - (GP[v][1] - GP[u][1]) * 0.18, d ? VCS.rgba(RED, 0.6) : GREEN, { w: 2 }));
        GP.forEach(([x, y], k) => peer(ctx, th, x, y, k === 0 ? AMBER : fresh.has(k) ? GREEN : reached.has(k) ? BLUE : SLATE, String(k), reached.has(k) ? 0.35 : 0.1));
        plot.label(ctx, 'green: new · red arrows: duplicates', 880, 410, { size: 12, align: 'right', color: th.muted });
        head.innerHTML = `<span class="ht-pill">FLOODING</span><span class="ht-pill b">hop ${fr.k + 1} / TTL ${ttl}</span><span class="ht-pill g">${fr.fl.perHop[fr.k].reached} reached</span>`;
      } else if (fr.kind === 'bt') {
        plot.label(ctx, 'upload rate to us (kB/s)', 60, 30, { size: 13, weight: 800, color: th.text });
        fr.rates.forEach((r, k) => { const y = 50 + k * 50, top = fr.u.top.includes(k), opt = fr.u.optimistic === k, c = top ? GREEN : opt ? AMBER : SLATE; ctx.save(); ctx.fillStyle = VCS.rgba(c, 0.7); ctx.fillRect(130, y, r * 4, 34); ctx.restore(); plot.label(ctx, `peer ${k}`, 120, y + 22, { size: 12, align: 'right', color: th.text }); plot.label(ctx, `${r}${top ? ' unchoked' : opt ? ' optimistic' : ' choked'}`, 140 + r * 4, y + 22, { size: 12, weight: 700, color: c }); });
        plot.label(ctx, 'piece availability in the swarm', 620, 30, { size: 13, weight: 800, color: th.text });
        const rp = D.rarest(fr.counts, fr.have);
        fr.counts.forEach((c, k) => { const x = 620 + k * 70, h = c * 60, col = fr.have[k] ? BLUE : k === rp ? RED : SLATE; ctx.save(); ctx.fillStyle = VCS.rgba(col, 0.7); ctx.fillRect(x, 330 - h, 50, h); ctx.restore(); plot.label(ctx, `p${k}`, x + 25, 350, { size: 12, align: 'center', color: th.muted }); plot.label(ctx, fr.have[k] ? 'have' : k === rp ? 'next' : String(c), x + 25, 322 - h, { size: 12, weight: 800, align: 'center', color: col }); });
        head.innerHTML = '<span class="ht-pill">BITTORRENT</span><span class="ht-pill b">tit-for-tat</span><span class="ht-pill g">rarest first</span>';
      } else if (fr.kind === 'fingers' || fr.kind === 'route') {
        plot.circle(ctx, 500, 215, 170, SLATE, { lw: 2 });
        for (let k = 0; k < 32; k++) { const [x, y] = RING(k), on = NODES.includes(k); if (on) peer(ctx, th, x, y, fr.kind === 'route' && fr.L.path.slice(0, fr.k + 1).includes(k) ? GREEN : BLUE, String(k), 0.3); else { plot.circle(ctx, x, y, 3, SLATE, { fill: SLATE }); if (k % 4 === 0) plot.label(ctx, String(k), 500 + 192 * Math.cos(-Math.PI / 2 + k / 32 * 2 * Math.PI), 219 + 192 * Math.sin(-Math.PI / 2 + k / 32 * 2 * Math.PI), { size: 10, align: 'center', color: th.muted }); } }
        if (fr.kind === 'fingers') { const [px, py] = RING(fr.p); fr.ft.forEach((t, i) => { const [tx, ty] = RING(t); plot.arrow(ctx, px, py, tx + (px - tx) * 0.12, ty + (py - ty) * 0.12, [AMBER, PURPLE, RED, GREEN, BLUE][i], { w: 2 }); });
          const rows = [['i', 'p + 2^{i−1}', 'succ']].concat(fr.ft.map((t, i) => [String(i + 1), String((fr.p + (1 << i)) % 32), String(t)])); plot.table(ctx, 760, 60, rows, { colW: [40, 100, 60], rowH: 30, head: true, size: 13 });
          head.innerHTML = `<span class="ht-pill">FINGERS</span><span class="ht-pill b">node ${fr.p}</span><span class="ht-pill g">m = 5</span>`; }
        else { const [kx, ky] = RING(fr.L.owner); plot.label(ctx, `key ${key}`, kx + (kx > 500 ? 30 : -30), ky - 26, { size: 13, weight: 800, align: kx > 500 ? 'left' : 'right', color: RED }); for (let j = 0; j < fr.k; j++) { const [a, b] = [RING(fr.L.path[j]), RING(fr.L.path[j + 1])]; plot.arrow(ctx, a[0], a[1], b[0] + (a[0] - b[0]) * 0.1, b[1] + (a[1] - b[1]) * 0.1, GREEN, { w: 3 }); }
          plot.label(ctx, fr.L.path.slice(0, fr.k + 1).join(' → '), 500, 220, { size: 15, weight: 800, align: 'center', color: th.text });
          head.innerHTML = `<span class="ht-pill">LOOKUP</span><span class="ht-pill b">key ${key}</span><span class="ht-pill g">hop ${fr.k} of ${fr.L.hops}</span>`; }
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'flooding TTL', 1, 4, 1, ttl, v => { ttl = Math.round(v); kit.setFrames(build(), true); }, v => `${Math.round(v)}`);
    kit.slider(ctrl, 'Chord key', 0, 31, 1, key, v => { key = Math.round(v); kit.setFrames(build(), true); }, v => `${Math.round(v)}`);
    return { frames: build(), render };
  });
})();
