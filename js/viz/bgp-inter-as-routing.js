/* VisualCS simulation — BGP: five ASes with provider, peer and customer links, AS5's prefix advertised hop by hop with growing AS paths, a looping advert rejected, AS1's candidate routes ranked by local preference then AS-path length against their real latency (slider: AS1's relationship with AS2), and MPLS/VPLS joining enterprise branches, from VCS.net */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('bgp-inter-as-routing', function (kit) {
    const N = VCS.net, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'BGP inter-AS routing');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#94a3b8';
    const P = { AS1: [90, 210], AS2: [330, 90], AS3: [330, 330], AS4: [580, 90], AS5: [800, 210] };
    const RELS = ['provider', 'peer', 'customer'];
    let rel = 0;
    const box = (ctx, x, y, w, h, c, t, s, th, a = 0.12) => { ctx.save(); ctx.fillStyle = VCS.rgba(c, a); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h); ctx.restore(); plot.label(ctx, t, x + w / 2, y + (s ? h / 2 - 2 : h / 2 + 5), { size: 13, weight: 800, align: 'center', color: th.text }); if (s) plot.label(ctx, s, x + w / 2, y + h / 2 + 16, { size: 11, align: 'center', color: th.muted }); };
    function routes() {
      const save = N.AS.links[0][2]; N.AS.links[0][2] = RELS[rel]; const R = N.bgpRoutes(); N.AS.links[0][2] = save; return R;
    }
    function net(ctx, th, hl) {
      const relCol = { provider: RED, peer: GREEN, customer: PURPLE };
      N.AS.links.forEach(([a, b, t], k) => { const tt = k === 0 ? RELS[rel] : t, on = hl && hl(a, b); plot.arrow(ctx, ...P[a], ...P[b], on ? AMBER : relCol[tt], { r1: 36, r2: 36, w: on ? 5 : 2, label: `${N.AS.latency[a + '-' + b]} ms`, dash: tt === 'peer' ? [6, 4] : null }); });
      N.AS.nodes.forEach(n => { plot.circle(ctx, ...P[n], 36, BLUE, { fill: VCS.rgba(BLUE, 0.15), lw: 2.5 }); plot.label(ctx, n, P[n][0], P[n][1] + 6, { size: 16, weight: 800, align: 'center', color: th.text }); });
    }
    function build() {
      const f = [], R = routes(), best = R[0], fast = [...R].sort((a, b) => a.latency - b.latency)[0];
      f.push({ s: 0, kind: 'net', t: `Five ASes. AS1–AS2: AS2 is AS1’s ${RELS[rel]}; AS1–AS3 peers; arrows point from provider to customer`, x: 'Inside each AS an IGP optimises cost; between ASes BGP follows policy.' });
      [['AS5', 'AS5'], ['AS3', 'AS5 → AS3: path “AS5”'], ['AS4', 'AS5 → AS4: path “AS5”'], ['AS2', 'AS4 → AS2: path “AS4 AS5”'], ['AS1', 'AS3 → AS1: path “AS3 AS5”, AS2 → AS1: “AS2 AS4 AS5” …']].forEach(([n, t], k) => f.push({ s: k < 2 ? 1 : 2, kind: 'adv', k, t: k === 0 ? 'AS5 originates its prefix via eBGP from its speaker' : t, x: 'Each AS prepends itself to AS-PATH when exporting.' }));
      f.push({ s: 2, kind: 'loop', t: 'AS1 receives an advert with AS-PATH “AS3 AS1 …” → its own AS is in the path → rejected (loop prevention)', x: 'Path vectors make loops trivially detectable.' });
      f.push({ s: 3, kind: 'rank', R, t: `Rank: LOCAL-PREF first (${R.map(r => r.pref).join(', ')}), then shortest AS path → ${best.path.join('→')}`, x: 'customer 300 > peer 200 > provider 100.' });
      f.push({ s: 4, kind: 'pick', R, best, fast, t: `Chosen ${best.path.join('→')} (${best.latency} ms) · fastest ${fast.path.join('→')} (${fast.latency} ms)${best === fast ? ' — same' : ' — BGP ignores delay'}`, x: 'Policy and AS hops, not measured network state.' });
      f.push({ s: 5, kind: 'mpls', t: 'Inside an ISP, MPLS forwards by labels; VPLS joins an enterprise’s branches as one virtual LAN', x: 'L3VPN routes instead, keeping branch broadcasts local.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'net') { net(ctx, th); [['provider → customer', RED], ['peer (dashed)', GREEN]].forEach(([l, c], k) => plot.label(ctx, l, 900, 330 + k * 30, { size: 13, weight: 800, align: 'right', color: c })); head.innerHTML = `<span class="ht-pill">ASes</span><span class="ht-pill b">AS2 = ${RELS[rel]}</span><span class="ht-pill g">policy</span>`; }
      else if (fr.kind === 'adv') {
        const order = ['AS5', 'AS3', 'AS4', 'AS2', 'AS1'], on = new Set(order.slice(0, fr.k + 1));
        net(ctx, th);
        on.forEach(n => plot.circle(ctx, ...P[n], 42, AMBER, { lw: 4 }));
        plot.label(ctx, '10.5.0.0/16', P.AS5[0], P.AS5[1] + 62, { size: 13, weight: 800, align: 'center', color: AMBER });
        head.innerHTML = `<span class="ht-pill">ADVERTISE</span><span class="ht-pill b">reached ${fr.k + 1}/5</span><span class="ht-pill g">AS-PATH grows</span>`;
      } else if (fr.kind === 'loop') {
        net(ctx, th);
        box(ctx, 120, 360, 420, 50, RED, 'UPDATE  AS-PATH: AS3 AS1 AS2 AS4 AS5', 'contains AS1 → drop', th, 0.15);
        head.innerHTML = '<span class="ht-pill">LOOP CHECK</span><span class="ht-pill b">own AS in path</span><span class="ht-pill g">rejected</span>';
      } else if (fr.kind === 'rank' || fr.kind === 'pick') {
        if (fr.kind === 'pick') { const b = fr.best.path; net(ctx, th, (x, y) => b.some((n, k) => k && ((b[k - 1] === x && n === y) || (b[k - 1] === y && n === x)))); }
        else fr.R.forEach((r, k) => { const y = 40 + k * 90; box(ctx, 60, y, 880, 74, k === 0 ? GREEN : SLATE, '', '', th, k === 0 ? 0.18 : 0.06); plot.label(ctx, r.path.join(' → '), 80, y + 30, { size: 17, weight: 800, mono: true, color: th.text }); plot.label(ctx, `first hop ${r.first} · LOCAL-PREF ${r.pref} · ${r.hops} AS hops · ${r.latency} ms`, 80, y + 58, { size: 14, color: th.muted }); });
        if (fr.kind === 'pick') plot.label(ctx, `chosen ${fr.best.latency} ms vs fastest ${fr.fast.latency} ms`, 500, 400, { size: 18, weight: 800, align: 'center', color: fr.best === fr.fast ? GREEN : RED });
        head.innerHTML = `<span class="ht-pill">${fr.kind === 'rank' ? 'RANK' : 'BEST'}</span><span class="ht-pill b">pref → length</span><span class="ht-pill g">${fr.R[0].path.join('-')}</span>`;
      } else if (fr.kind === 'mpls') {
        box(ctx, 250, 100, 500, 230, PURPLE, '', '', th, 0.06); plot.label(ctx, 'ISP MPLS core', 500, 125, { size: 15, weight: 800, align: 'center', color: PURPLE });
        [[300, 170, 'PE1'], [460, 260, 'P'], [640, 170, 'PE2'], [640, 280, 'PE3']].forEach(([x, y, n]) => { plot.circle(ctx, x, y, 26, PURPLE, { fill: VCS.rgba(PURPLE, 0.2), lw: 2 }); plot.label(ctx, n, x, y + 5, { size: 13, weight: 800, align: 'center', color: th.text }); });
        plot.arrow(ctx, 300, 170, 460, 260, AMBER, { r1: 26, r2: 26, w: 3, label: 'label 17' }); plot.arrow(ctx, 460, 260, 640, 170, AMBER, { r1: 26, r2: 26, w: 3, label: 'label 42' });
        [[60, 140, 'Head office'], [810, 140, 'Branch 1'], [810, 260, 'Branch 2']].forEach(([x, y, n]) => box(ctx, x, y, 140, 60, BLUE, n, 'same VPLS LAN', th));
        head.innerHTML = '<span class="ht-pill">MPLS</span><span class="ht-pill b">label switching</span><span class="ht-pill g">VPLS</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'AS2 is AS1’s…', 0, 2, 1, rel, v => { rel = Math.round(v); kit.setFrames(build(), true); }, v => RELS[Math.round(v)]);
    return { frames: build(), render };
  });
})();
