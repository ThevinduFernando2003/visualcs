/* VisualCS simulation — DHCP, ARP and NAT: the DORA exchange, lease timers T1/T2 on a timeline (slider: lease length), an ARP broadcast and unicast reply with the cache, a NAT translation table for four flows, inbound matching and an unsolicited drop, and the MAC/IP headers before and after the router, from VCS.tnet */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('dhcp-arp-nat', function (kit) {
    const N = VCS.tnet, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const cv = plot.canvas(kit.stage, 1000, 440, 'Joining a LAN and reaching the internet');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', BLUE = '#2563eb', PURPLE = '#7c3aed', GRAY = '#64748b';
    let HRS = 24;
    const L = N.LAN;
    function build() {
      const d = N.dhcpRun(HRS * 3600), a = N.arpRun(), n = N.natDemo(), f = [];
      f.push({ s: 0, kind: 'dora', d, t: d.msgs.map(m => m[0]).join(' → ') + ` → ${d.ip}/24, gateway ${L.gwIp}`, x: 'DORA.' });
      f.push({ s: 1, kind: 'lease', d, t: `lease ${HRS} h → T1 renew at ${d.t1 / 3600} h (unicast) · T2 rebind at ${d.t2 / 3600} h (broadcast)`, x: 'Lease timers.' });
      f.push({ s: 2, kind: 'arp', a, t: a.steps.map(s => `${s[0]}: ${s[2]}`).join(' · '), x: 'ARP.' });
      f.push({ s: 3, kind: 'nat', n, upto: 4, t: n.N.log.slice(0, 4).map(l => `${l[0]} ${l[1]}`).join(' · '), x: 'Outbound translation.' });
      f.push({ s: 4, kind: 'nat', n, upto: 6, t: n.N.log.slice(4).map(l => `${l[0]}: ${l[1]} ${l[2]}`).join(' · '), x: 'Inbound matching.' });
      f.push({ s: 5, kind: 'hdr', t: 'LAN: MAC laptop → router, IP 192.168.1.100:51000 → 198.51.100.7:443 · WAN: MAC router → ISP, IP 203.0.113.5:40000 → 198.51.100.7:443', x: 'Rewrites at the router.', end: true });
      return f;
    }
    const box = (ctx, th, x, y, w, h, c, t1, t2) => { ctx.fillStyle = VCS.rgba(c, 0.18); ctx.fillRect(x, y, w, h); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h); plot.label(ctx, t1, x + w / 2, y + (t2 ? h / 2 - 3 : h / 2 + 5), { size: 14, weight: 800, align: 'center', color: th.text }); if (t2) plot.label(ctx, t2, x + w / 2, y + h / 2 + 16, { size: 11, mono: true, align: 'center', color: th.text }); };
    function render(i, fr) {
      cv.clear(); const ctx = cv.ctx, th = plot.theme();
      if (fr.kind === 'dora') {
        const xc = 200, xs = 800; plot.label(ctx, 'laptop (no address)', xc, 34, { size: 14, weight: 800, align: 'center', color: BLUE }); plot.label(ctx, `DHCP server ${L.gwIp}`, xs, 34, { size: 14, weight: 800, align: 'center', color: PURPLE });
        plot.line(ctx, [[xc, 46], [xc, 410]], th.muted, 2); plot.line(ctx, [[xs, 46], [xs, 410]], th.muted, 2);
        fr.d.msgs.forEach(([m, dir, addr, what], k) => { const y = 70 + k * 85, fromC = dir.startsWith('client'), c = fromC ? BLUE : PURPLE; plot.arrow(ctx, fromC ? xc : xs, y, fromC ? xs : xc, y + 40, c, { w: 2.5, dash: /broadcast/.test(dir) ? [7, 4] : null }); const t1 = `${k + 1}. ${m}${/broadcast/.test(dir) ? ' (broadcast)' : ''}`; ctx.fillStyle = th.surface; ctx.fillRect(500 - t1.length * 4.5 - 6, y - 10, t1.length * 9 + 12, 20); ctx.fillRect(500 - addr.length * 3.8 - 6, y + 14, addr.length * 7.6 + 12, 17); plot.label(ctx, t1, 500, y + 6, { size: 15, weight: 800, align: 'center', color: c }); plot.label(ctx, addr, 500, y + 26, { size: 12, mono: true, align: 'center', color: th.text }); plot.label(ctx, what, 500, y + 60, { size: 12, align: 'center', color: th.muted }); });
        head.innerHTML = '<span class="ht-pill">DHCP</span><span class="ht-pill g">DORA</span>';
      } else if (fr.kind === 'lease') {
        const x0 = 80, W = 840, X = h => x0 + h / HRS * W, d = fr.d;
        ctx.fillStyle = VCS.rgba(GREEN, 0.25); ctx.fillRect(X(0), 160, X(d.t1 / 3600) - X(0), 60); ctx.fillStyle = VCS.rgba(AMBER, 0.3); ctx.fillRect(X(d.t1 / 3600), 160, X(d.t2 / 3600) - X(d.t1 / 3600), 60); ctx.fillStyle = VCS.rgba(RED, 0.3); ctx.fillRect(X(d.t2 / 3600), 160, X(HRS) - X(d.t2 / 3600), 60);
        [[0, 'lease starts'], [d.t1 / 3600, 'T1: renew with own server (unicast)'], [d.t2 / 3600, 'T2: rebind with any server (broadcast)'], [HRS, 'expiry: stop using address']].forEach(([h, s], k) => { plot.line(ctx, [[X(h), 140], [X(h), 240]], th.text, 2); plot.label(ctx, `${+h.toFixed(2)} h`, X(h), 130, { size: 13, weight: 800, align: 'center', color: th.text }); plot.label(ctx, s, X(h), 262 + (k % 2) * 22, { size: 12, align: k === 0 ? 'left' : k === 3 ? 'right' : 'center', color: th.text }); });
        plot.label(ctx, 'normally the T1 renewal succeeds and the lease restarts', 500, 360, { size: 14, align: 'center', color: th.muted });
        head.innerHTML = `<span class="ht-pill">LEASE</span><span class="ht-pill b">${HRS} h</span>`;
      } else if (fr.kind === 'arp') {
        const hosts = [['laptop', '.100', BLUE, 120], ['printer', '.50', GRAY, 340], ['phone', '.101', GRAY, 560], ['router', '.1', PURPLE, 780]];
        plot.line(ctx, [[60, 220], [940, 220]], th.muted, 4); plot.label(ctx, 'switched LAN 192.168.1.0/24', 500, 246, { size: 12, align: 'center', color: th.muted });
        hosts.forEach(([n, ip, c, x]) => { box(ctx, th, x, 120, 140, 60, c, n, ip); plot.line(ctx, [[x + 70, 180], [x + 70, 220]], th.muted, 2); });
        hosts.slice(1).forEach(([, , , x]) => plot.arrow(ctx, 190, 110, x + 70, 115, AMBER, { w: 1.5, dash: [5, 4] }));
        plot.label(ctx, '1. broadcast to ff:ff:ff:ff:ff:ff: who has 192.168.1.1?', 500, 60, { size: 14, weight: 800, align: 'center', color: AMBER });
        plot.arrow(ctx, 850, 280, 190, 280, GREEN, { w: 2.5 }); plot.label(ctx, `2. unicast reply: 192.168.1.1 is at ${L.gwMac}`, 520, 305, { size: 14, weight: 800, align: 'center', color: GREEN });
        plot.label(ctx, `3. laptop ARP cache: 192.168.1.1 → ${L.gwMac} (next lookup: cache hit, no broadcast)`, 500, 360, { size: 13, mono: true, align: 'center', color: th.text });
        head.innerHTML = '<span class="ht-pill">ARP</span><span class="ht-pill g">cached</span>';
      } else if (fr.kind === 'nat') {
        const log = fr.n.N.log.slice(0, fr.upto);
        ['event', 'inside → public', 'remote / result'].forEach((h, k) => plot.label(ctx, h, [40, 320, 720][k], 40, { size: 13, weight: 800, color: th.muted }));
        log.forEach(([e, m, r], k) => { const y = 80 + k * 50, c = /dropped/.test(e) ? RED : /reuse/.test(e) ? AMBER : /inbound/.test(e) ? GREEN : BLUE; ctx.fillStyle = VCS.rgba(c, 0.12); ctx.fillRect(30, y - 26, 940, 38); plot.label(ctx, e, 40, y, { size: 14, weight: 800, color: c }); plot.label(ctx, m, 320, y, { size: 13, mono: true, color: th.text }); plot.label(ctx, r, 720, y, { size: 13, mono: true, color: th.text }); });
        plot.label(ctx, `translation table: ${[...fr.n.N.table.entries()].map(([k, p]) => `${k.split(' ')[1]} ↔ :${p}`).join(' · ')}`, 500, 400, { size: 12, mono: true, align: 'center', color: th.text });
        head.innerHTML = `<span class="ht-pill">NAT / PAT</span><span class="ht-pill ${fr.upto > 4 ? 'r' : 'b'}">${fr.upto > 4 ? 'inbound' : 'outbound'}</span>`;
      } else {
        [['LAN side (laptop → router)', 40, BLUE, [`dst MAC ${L.gwMac}`, `src MAC ${L.hostMac}`, 'src IP 192.168.1.100 : 51000', 'dst IP 198.51.100.7 : 443']], ['WAN side (router → ISP)', 520, PURPLE, ['dst MAC (ISP next hop)', 'src MAC (router WAN port)', `src IP ${L.publicIp} : 40000`, 'dst IP 198.51.100.7 : 443']]].forEach(([t, x, c, rows]) => {
          plot.label(ctx, t, x, 50, { size: 15, weight: 800, color: c });
          rows.forEach((r, k) => { const changed = x > 100 && k !== 3; ctx.fillStyle = VCS.rgba(changed ? AMBER : th.muted, changed ? 0.3 : 0.1); ctx.fillRect(x, 70 + k * 60, 420, 46); plot.label(ctx, r, x + 12, 99 + k * 60, { size: 14, mono: true, weight: 700, color: th.text }); });
        });
        plot.label(ctx, 'amber = rewritten by the router: both MACs at every hop, source IP and port by NAT · destination IP unchanged', 500, 360, { size: 13, align: 'center', color: th.text });
        head.innerHTML = '<span class="ht-pill">HEADERS</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'lease length (hours)', 1, 48, 1, HRS, v => { HRS = Math.round(v); kit.setFrames(build(), true); }, v => `${Math.round(v)} h`);
    return { frames: build(), render };
  });
})();
