/* VisualCS simulation — network security: packets walking a first-match rule list with default deny, a shadowed rule after reordering, a stateful connection table admitting only replies, a sliding-window port-scan detector on a timeline, SYN-backlog occupancy under a flood with and without SYN cookies, and VPN encapsulation overhead (slider: SYN rate), from VCS.secb */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('network-security', function (kit) {
    const B = VCS.secb, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const cv = plot.canvas(kit.stage, 1000, 440, 'Firewalls, detection, floods and tunnels');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    let RATE = 20;
    const ruleRow = (r, k) => ['r' + (k + 1), r.action, r.proto, r.src, r.dst, String(r.dport)];
    const pk = p => `${p.proto} ${p.src} → ${p.dst}:${p.dport}`;
    const STATE = [{ proto: 'tcp', src: '203.0.113.10', sport: 51514, dst: '198.51.100.80', dport: 443 }, { proto: 'tcp', src: '198.51.100.80', sport: 443, dst: '203.0.113.10', dport: 51514 }, { proto: 'tcp', src: '192.0.2.66', sport: 443, dst: '203.0.113.10', dport: 51514 }, { proto: 'tcp', src: '198.51.100.80', sport: 443, dst: '203.0.113.10', dport: 51999 }];
    function build() {
      const f = [];
      B.PACKETS.forEach((p, k) => { const r = B.acl(B.RULES, p); f.push({ s: 0, kind: 'acl', rules: B.RULES, n: k + 1, hit: r.i, t: `${pk(p)} → ${r.i < 0 ? 'no rule matches → default deny' : 'first match r' + (r.i + 1) + ' → ' + r.action}`, x: 'Rules are checked top-down; the first match decides.' }); });
      const sw = [B.RULES[2], B.RULES[1], B.RULES[0], B.RULES[3]], r = B.acl(sw, B.PACKETS[1]);
      f.push({ s: 1, kind: 'acl', rules: sw, n: 1, only: 1, hit: r.i, shadow: 1, t: `deny-SSH moved to the top: admin ${pk(B.PACKETS[1])} now matches r1 → ${r.action}; the admin allow (now r2) is shadowed`, x: 'Put specific rules before general ones.' });
      const st = B.stateful(STATE);
      st.log.forEach((l, k) => f.push({ s: 2, kind: 'state', log: st.log, n: k + 1, t: `${l.dir === 'out' ? 'outbound' : 'inbound'} ${l.e.src}:${l.e.sport} → ${l.e.dst}:${l.e.dport}: ${l.action} (${l.why})`, x: 'Replies must reverse a tracked 5-tuple exactly.' }));
      const sc = B.scanDetect(B.SCAN);
      [6, 22].forEach(T => f.push({ s: 3, kind: 'scan', T, alerts: sc.filter(a => a.t <= T), t: T < 22 ? `t = ${sc[0].t} s: 192.0.2.66 has touched 5 distinct ports in the last 10 s → alert` : 'by t = 22 s: one alert; 198.51.100.9 only ever used 2 ports → no alert', x: 'Window 10 s, threshold 5 ports: slower scans need longer windows.' }));
      const fl = B.synFlood(128, RATE, 30, 40), ck = B.synFlood(128, RATE, 30, 40, true);
      f.push({ s: 4, kind: 'syn', fl, ck, t: fl.full ? `${RATE} SYN/s × 30 s = ${RATE * 30} ≥ 128 → backlog full after ${fl.full} s; legitimate clients refused in ${fl.dropped} of 40 s · with SYN cookies: ${ck.dropped}` : `${RATE} SYN/s × 30 s = ${RATE * 30} < 128 → the backlog never fills`, x: 'SYN cookies keep no state until the final ACK arrives.' });
      f.push({ s: 5, kind: 'vpn', t: `WireGuard adds ${B.wgOverhead(false)} B over IPv4 and ${B.wgOverhead(true)} B over IPv6 → inner MTU 1500 − ${B.wgOverhead(true)} = ${1500 - B.wgOverhead(true)}`, x: 'Packets too big for the tunnel are fragmented or silently dropped; set the MTU.', end: true });
      return f;
    }
    function render(i, fr) {
      cv.clear(); const ctx = cv.ctx, th = plot.theme();
      if (fr.kind === 'acl') {
        const rows = [['#', 'action', 'proto', 'src', 'dst', 'dport']].concat(fr.rules.map(ruleRow), [['*', 'deny', 'any', 'any', 'any', 'any']]);
        const hitRow = fr.hit < 0 ? fr.rules.length + 1 : fr.hit + 1;
        plot.table(ctx, 40, 30, rows, { colW: [50, 80, 70, 170, 170, 70], rowH: 34, head: true, size: 13, fill: (a, b) => a === hitRow ? VCS.rgba(rows[a][1] === 'allow' ? GREEN : RED, 0.25) : fr.shadow && a === 2 ? VCS.rgba(GREY, 0.25) : null });
        if (fr.shadow) plot.label(ctx, '← shadowed: can never match', 660, 30 + 2 * 34 + 22, { size: 13, weight: 800, color: RED });
        const pkts = fr.only ? [B.PACKETS[fr.only]] : B.PACKETS.slice(0, fr.n);
        pkts.forEach((p, k) => { const res = B.acl(fr.rules, p), y = 270 + k * 30; plot.label(ctx, pk(p), 60, y, { size: 13, mono: true, color: k === pkts.length - 1 ? th.text : th.muted }); plot.label(ctx, res.i < 0 ? 'default deny' : `r${res.i + 1} ${res.action}`, 520, y, { size: 13, weight: 800, color: res.action === 'allow' ? GREEN : RED }); });
        head.innerHTML = `<span class="ht-pill">ACL</span><span class="ht-pill ${fr.shadow ? 'r' : 'b'}">${fr.shadow ? 'shadowed rule' : 'first match'}</span>`;
      } else if (fr.kind === 'state') {
        fr.log.slice(0, fr.n).forEach((l, k) => { const y = 50 + k * 62, c = l.action === 'allow' ? GREEN : RED; plot.label(ctx, (l.dir === 'out' ? '→ out  ' : '← in   ') + `${l.e.src}:${l.e.sport} → ${l.e.dst}:${l.e.dport}`, 40, y, { size: 14, mono: true, color: th.text }); plot.label(ctx, `${l.action} · ${l.why}`, 560, y, { size: 14, weight: 800, color: c }); });
        plot.label(ctx, 'connection table', 40, 330, { size: 13, weight: 800, color: th.muted });
        plot.table(ctx, 40, 345, [['proto', 'inside', 'outside', 'state'], ['tcp', '203.0.113.10:51514', '198.51.100.80:443', fr.n >= 2 ? 'ESTABLISHED' : 'SYN_SENT']], { colW: [70, 230, 230, 150], rowH: 30, head: true, size: 12 });
        head.innerHTML = '<span class="ht-pill">STATEFUL</span>';
      } else if (fr.kind === 'scan') {
        const X = t => 80 + t * 38, lanes = { '192.0.2.66': 120, '198.51.100.9': 260 };
        plot.line(ctx, [[80, 340], [X(23), 340]], GREY, 1); for (let t = 0; t <= 22; t += 2) plot.label(ctx, t + ' s', X(t), 360, { size: 11, align: 'center', color: th.muted });
        Object.entries(lanes).forEach(([s, y]) => plot.label(ctx, s, 70, y - 40, { size: 13, weight: 800, color: th.text }));
        const al = fr.alerts[0]; if (al) { ctx.fillStyle = VCS.rgba(RED, 0.08); ctx.fillRect(X(Math.max(0, al.t - 10)), 70, X(al.t) - X(Math.max(0, al.t - 10)), 90); plot.label(ctx, `ALERT t = ${al.t} s: ${al.ports} ports in 10 s`, X(al.t) + 160, 100, { size: 13, weight: 800, color: RED }); }
        let q = 0; B.SCAN.filter(e => e.t <= fr.T).forEach(e => { const y = lanes[e.src], up = e.src !== '192.0.2.66' || q++ % 2 === 0; plot.circle(ctx, X(e.t), y, 8, e.src === '192.0.2.66' ? RED : BLUE, { fill: VCS.rgba(e.src === '192.0.2.66' ? RED : BLUE, 0.2), lw: 2 }); plot.label(ctx, String(e.dport), X(e.t), up ? y - 14 : y + 24, { size: 11, weight: 700, align: 'center', color: th.text }); });
        plot.label(ctx, 'each dot = one connection attempt, labelled with its destination port', 500, 405, { size: 13, align: 'center', color: th.muted });
        head.innerHTML = '<span class="ht-pill">IDS</span><span class="ht-pill r">port scan</span>';
      } else if (fr.kind === 'syn') {
        const X = t => 90 + t * 21, Y = v => 340 - v * 1.9;
        plot.line(ctx, [[90, 340], [X(40), 340]], GREY, 1); plot.line(ctx, [[90, 340], [90, Y(140)]], GREY, 1);
        plot.line(ctx, [[90, Y(128)], [X(40), Y(128)]], RED, 1.5, [6, 4]); plot.label(ctx, 'backlog 128', X(40) - 4, Y(128) - 8, { size: 12, align: 'right', color: RED });
        fr.fl.series.forEach(s => { if (!s.legitOk) { ctx.fillStyle = VCS.rgba(RED, 0.12); ctx.fillRect(X(s.t), Y(140), 21, 340 - Y(140)); } });
        plot.line(ctx, [[X(0), Y(0)]].concat(fr.fl.series.map(s => [X(s.t + 1), Y(s.used)])), AMBER, 3); plot.line(ctx, [[X(0), Y(0)]].concat(fr.ck.series.map(s => [X(s.t + 1), Y(s.used)])), GREEN, 3);
        for (let t = 0; t <= 40; t += 5) plot.label(ctx, t + ' s', X(t), 360, { size: 11, align: 'center', color: th.muted });
        plot.label(ctx, `half-open slots used (${RATE} SYN/s, 30 s hold)`, 100, 30, { size: 14, weight: 800, color: AMBER }); plot.label(ctx, 'with SYN cookies: no state kept', 100, 52, { size: 14, weight: 800, color: GREEN });
        plot.label(ctx, fr.fl.full ? `red = legitimate SYNs refused (${fr.fl.dropped} of 40 s)` : 'never full: legitimate clients still connect', 500, 400, { size: 14, weight: 800, align: 'center', color: fr.fl.full ? RED : GREEN });
        head.innerHTML = `<span class="ht-pill">DoS</span><span class="ht-pill ${fr.fl.full ? 'r' : 'g'}">${fr.fl.full ? 'backlog full' : 'coping'}</span>`;
      } else {
        const lay = (y, v6) => { const parts = [[v6 ? 'IPv6 40' : 'IPv4 20', v6 ? 40 : 20, BLUE], ['UDP 8', 8, PURPLE], ['WG hdr 16', 16, AMBER], ['inner packet (encrypted) ≤ ' + (1500 - B.wgOverhead(v6)), 1500 - B.wgOverhead(v6), GREEN], ['tag 16', 16, RED]], sc = 840 / 1500; let x = 80; parts.forEach(([t, n, c]) => { const w = n > 100 ? 500 : 85; ctx.fillStyle = VCS.rgba(c, 0.2); ctx.fillRect(x, y, w, 60); ctx.strokeStyle = c; ctx.lineWidth = 1.5; ctx.strokeRect(x, y, w, 60); plot.label(ctx, t, x + w / 2, y + 35, { size: 12, weight: 700, align: 'center', color: th.text }); x += w; }); plot.label(ctx, `${v6 ? 'IPv6' : 'IPv4'} outer: overhead ${B.wgOverhead(v6)} B (widths not to scale)`, 80, y - 12, { size: 14, weight: 800, color: th.text }); };
        lay(80, false); lay(230, true);
        plot.label(ctx, 'path MTU 1500 → WireGuard default interface MTU 1420 fits either outer header', 500, 360, { size: 14, weight: 700, align: 'center', color: th.text });
        plot.label(ctx, 'ChaCha20-Poly1305 encrypts the inner packet; the counter in the header stops replays', 500, 390, { size: 13, align: 'center', color: th.muted });
        head.innerHTML = '<span class="ht-pill">VPN</span><span class="ht-pill b">WireGuard</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'spoofed SYNs per second', 1, 40, 1, RATE, v => { RATE = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
