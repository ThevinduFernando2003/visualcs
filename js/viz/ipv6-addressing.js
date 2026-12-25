/* VisualCS simulation — IPv6: zero compression group by group, the IPv4 and IPv6 headers drawn to scale field by field, EUI-64 built from a MAC, a /48 site plan by location, function and VLAN (sliders: location, VLAN), and the transition toolbox, from VCS.net */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('ipv6-addressing', function (kit) {
    const N = VCS.net, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'IPv6 addressing');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#94a3b8';
    const LONG = '2001:0db8:0000:0000:0000:ff00:0042:8329', MAC = '00:1A:2B:3C:4D:5E';
    let loc = 1, vlan = 10;
    const box = (ctx, x, y, w, h, c, t, s, th, a = 0.12) => { ctx.save(); ctx.fillStyle = VCS.rgba(c, a); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h); ctx.restore(); plot.label(ctx, t, x + w / 2, y + (s ? h / 2 - 2 : h / 2 + 5), { size: 13, weight: 800, align: 'center', color: th.text }); if (s) plot.label(ctx, s, x + w / 2, y + h / 2 + 16, { size: 11, align: 'center', color: th.muted }); };
    function build() {
      const f = [], comp = N.v6compress(LONG), sub = (loc.toString(16) + '1' + vlan.toString(16).padStart(2, '0'));
      f.push({ s: 0, kind: 'comp', step: 0, t: `${LONG} — eight 16-bit hextets`, x: '128 bits in hexadecimal.' });
      f.push({ s: 0, kind: 'comp', step: 1, t: 'Drop leading zeros in each hextet: 2001:db8:0:0:0:ff00:42:8329', x: 'Every group keeps at least one digit.' });
      f.push({ s: 0, kind: 'comp', step: 2, t: `Replace the longest run of zero groups with :: once → ${comp}`, x: 'Only one :: or the address becomes ambiguous.' });
      f.push({ s: 1, kind: 'hdr', t: 'IPv4: 12 fields, 20–60 bytes, checksum · IPv6: 8 fields, fixed 40 bytes, no checksum', x: 'Fewer, fixed fields are faster to parse in hardware.' });
      f.push({ s: 2, kind: 'eff', t: 'Efficiency: no per-hop checksum, no router fragmentation, options in extension headers, flow label', x: 'Bigger header, less work per router.' });
      f.push({ s: 3, kind: 'plan', sub, t: `/48 → /64: location ${loc}, function 1 (users), VLAN ${vlan} → 2001:db8:abcd:${sub}::/64 (one of 65 536)`, x: 'Nibble-aligned fields make the plan readable and summarisable.' });
      f.push({ s: 4, kind: 'eui', t: `EUI-64: ${MAC} → split, insert FF:FE, flip U/L bit → ${N.eui64(MAC)}`, x: 'SLAAC appends this to the advertised /64 prefix.' });
      f.push({ s: 5, kind: 'trans', t: 'Transition: dual stack where possible, tunnels across IPv4-only links, NAT64/DNS64 for IPv6-only clients', x: 'Plan, secure, pilot, expand — IPv4 retires last.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'comp') {
        const g = N.v6expand(LONG).split(':'), z = g.map(h => /^0+$/.test(h));
        g.forEach((h, k) => { const x = 40 + k * 116, shown = fr.step === 0 ? h : h.replace(/^0+(?=.)/, ''), run = fr.step === 2 && z[k] && k >= 2 && k <= 4; box(ctx, x, 120, 106, 60, run ? RED : z[k] ? AMBER : BLUE, run ? '' : shown, '', th, run ? 0.35 : 0.15); });
        plot.label(ctx, fr.step === 2 ? N.v6compress(LONG) : fr.step === 1 ? '2001:db8:0:0:0:ff00:42:8329' : LONG, 500, 260, { size: 24, mono: true, weight: 800, align: 'center', color: th.text });
        head.innerHTML = `<span class="ht-pill">NOTATION</span><span class="ht-pill b">step ${fr.step + 1}/3</span><span class="ht-pill g">${fr.step === 2 ? '::' : 'hextets'}</span>`;
      } else if (fr.kind === 'hdr') {
        const draw = (F, y, scale, l) => { let x = 60, row = 0; plot.label(ctx, l, 60, y - 10, { size: 14, weight: 800, color: th.text }); F.forEach(([n, b], k) => { let w = b * scale; if (x + w > 940) { x = 60; row++; } box(ctx, x, y + row * 44, Math.min(w, 880), 38, ['Source', 'Destination', 'Header checksum', 'Flags', 'Fragment offset', 'Identification'].includes(n) ? (n.includes('checksum') || /Frag|Flags|Ident/.test(n) ? RED : SLATE) : BLUE, n, `${b}`, th, 0.15); x += Math.min(w, 880); }); };
        draw(N.HEADERS.v4, 60, 880 / 32 / 1, 'IPv4 (32-bit rows)'); draw(N.HEADERS.v6, 280, 880 / 64, 'IPv6 (64-bit rows)');
        head.innerHTML = '<span class="ht-pill">HEADERS</span><span class="ht-pill b">12 vs 8 fields</span><span class="ht-pill g">red: gone in IPv6</span>';
      } else if (fr.kind === 'eff') {
        [['No header checksum', 'routers skip recomputation per hop'], ['No router fragmentation', 'source uses path-MTU discovery'], ['Fixed 40-byte header', 'hardware parses at a fixed offset'], ['Extension headers', 'rare options out of the fast path'], ['Flow label', 'per-flow handling without deep inspection'], ['No NAT, aggregation', 'end-to-end, smaller tables']].forEach(([a, b], k) => { const y = 30 + k * 64; box(ctx, 60, y, 330, 52, GREEN, a, '', th); plot.label(ctx, b, 420, y + 32, { size: 15, color: th.text }); });
        head.innerHTML = '<span class="ht-pill">EFFICIENCY</span><span class="ht-pill b">simpler</span><span class="ht-pill g">faster</span>';
      } else if (fr.kind === 'plan') {
        [['2001:db8:abcd', '/48 from ISP', BLUE, 400], [fr.sub[0], 'location', GREEN, 90], [fr.sub[1], 'function', PURPLE, 90], [fr.sub.slice(2), 'VLAN', AMBER, 120], ['::', 'interface ID (64)', SLATE, 180]].reduce((x, [t, l, c, w]) => { box(ctx, x, 120, w, 70, c, t, l, th, 0.18); return x + w + 6; }, 40);
        plot.label(ctx, `2001:db8:abcd:${fr.sub}::/64`, 500, 260, { size: 26, mono: true, weight: 800, align: 'center', color: th.text });
        plot.label(ctx, '16 subnet bits → 65 536 /64s · 15 locations × 15 functions × 256 VLANs', 500, 310, { size: 15, align: 'center', color: th.muted });
        head.innerHTML = `<span class="ht-pill">/48 PLAN</span><span class="ht-pill b">loc ${loc}</span><span class="ht-pill g">VLAN ${vlan}</span>`;
      } else if (fr.kind === 'eui') {
        const b = MAC.split(':');
        b.forEach((x, k) => box(ctx, 60 + k * 90 + (k > 2 ? 180 : 0), 60, 80, 50, BLUE, x, k === 0 ? 'U/L bit here' : '', th));
        box(ctx, 330, 60, 80, 50, RED, 'FF', 'inserted', th); box(ctx, 420, 60, 80, 50, RED, 'FE', 'inserted', th);
        plot.label(ctx, '00 = 0000 0000 → flip bit 2 (0x02) → 0000 0010 = 02', 60, 170, { size: 16, mono: true, color: th.text });
        plot.label(ctx, `interface ID: ${N.eui64(MAC)}`, 60, 230, { size: 22, mono: true, weight: 800, color: GREEN });
        plot.label(ctx, `with prefix: 2001:db8:abcd:1110:${N.eui64(MAC)}`, 60, 290, { size: 18, mono: true, color: th.text });
        head.innerHTML = '<span class="ht-pill">EUI-64</span><span class="ht-pill b">FFFE</span><span class="ht-pill g">flip U/L</span>';
      } else if (fr.kind === 'trans') {
        [['Dual stack', 'host and routers speak both', GREEN], ['Tunnel (6in4 / 6to4)', 'IPv6 inside IPv4 across old links', BLUE], ['NAT64 + DNS64', 'IPv6-only clients reach IPv4 servers', PURPLE]].forEach(([a, b, c], k) => box(ctx, 60 + k * 310, 60, 280, 90, c, a, b, th, 0.15));
        ['1 inventory', '2 address plan', '3 security rules', '4 dual stack', '5 pilot', '6 expand', '7 retire IPv4'].forEach((s, k) => { box(ctx, 40 + k * 134, 240, 124, 50, k === 2 ? RED : SLATE, s, '', th, 0.1); if (k) plot.arrow(ctx, 40 + k * 134 - 10, 265, 40 + k * 134, 265, th.muted, { w: 1.5 }); });
        head.innerHTML = '<span class="ht-pill">TRANSITION</span><span class="ht-pill b">dual stack</span><span class="ht-pill g">tunnels · NAT64</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'location', 1, 9, 1, loc, v => { loc = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    kit.slider(ctrl, 'VLAN', 1, 255, 1, vlan, v => { vlan = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
