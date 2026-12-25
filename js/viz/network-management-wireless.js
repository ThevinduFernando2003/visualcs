/* VisualCS simulation — network management and wireless: the five FCAPS areas, SNMP manager/agent/MIB exchanges, SNMP-only coverage per area, QoS needs per traffic type, wireless technologies filtered by range, rate, battery and mesh requirements (sliders), and distance from RSSI by the log-distance model (slider: RSSI), from VCS.net */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('network-management-wireless', function (kit) {
    const N = VCS.net, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Network management and wireless choice');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#94a3b8';
    let range = 50, mesh = 1, rssi = -79;
    const box = (ctx, x, y, w, h, c, t, s, th, a = 0.12) => { ctx.save(); ctx.fillStyle = VCS.rgba(c, a); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h); ctx.restore(); plot.label(ctx, t, x + w / 2, y + (s ? h / 2 - 2 : h / 2 + 5), { size: 13, weight: 800, align: 'center', color: th.text }); if (s) plot.label(ctx, s, x + w / 2, y + h / 2 + 16, { size: 11, align: 'center', color: th.muted }); };
    function build() {
      const f = [], ch = N.chooseWireless(range, 0.1, true, !!mesh), d2 = N.rssiDistance(rssi), d3 = N.rssiDistance(rssi, -59, 3);
      f.push({ s: 0, kind: 'fcaps', t: 'ISO management model: Fault, Configuration, Accounting, Performance, Security (FCAPS)', x: 'Every area needs tools and processes.' });
      f.push({ s: 1, kind: 'snmp', t: 'SNMP: manager sends Get/GetNext/GetBulk/Set to agents (UDP 161); agents answer from the MIB and send Traps/Informs (UDP 162)', x: 'Objects in the MIB are named by OIDs.' });
      f.push({ s: 2, kind: 'cover', t: 'SNMP-only tool: strong on performance, partial on fault, weak on configuration, accounting and security', x: 'Add syslog/NetFlow, NETCONF, SNMPv3 and IDS to close the gaps.' });
      f.push({ s: 3, kind: 'qos', t: 'QoS: file transfer needs reliability and throughput; voice needs low delay and jitter; live video needs bandwidth and low jitter', x: 'Different traffic, different priorities.' });
      f.push({ s: 4, kind: 'wl', ch, t: `Requirements: range ≥ ${range} m, battery, ${mesh ? 'mesh' : 'any topology'} → ${ch.filter(w => w.ok).map(w => w.name).join(', ') || 'none fits'}`, x: 'Filter by hard requirements, then prefer lowest power.' });
      f.push({ s: 5, kind: 'rssi', d2, d3, t: `RSSI ${rssi} dBm, P₀ = −59: d ≈ ${d2.toFixed(1)} m (n = 2, open space) or ${d3.toFixed(1)} m (n = 3, indoors)`, x: 'd = 10^((P₀ − RSSI)/(10n)); noisy, so average several readings.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'fcaps') {
        [['F', 'Fault', 'detect, isolate, fix', RED], ['C', 'Configuration', 'inventory, changes', BLUE], ['A', 'Accounting', 'usage, billing', PURPLE], ['P', 'Performance', 'throughput, delay', GREEN], ['S', 'Security', 'access, audit', AMBER]].forEach(([l, n, d, c], k) => { box(ctx, 40 + k * 190, 110, 170, 170, c, '', '', th, 0.12); plot.label(ctx, l, 125 + k * 190, 180, { size: 48, weight: 800, align: 'center', color: c }); plot.label(ctx, n, 125 + k * 190, 225, { size: 15, weight: 800, align: 'center', color: th.text }); plot.label(ctx, d, 125 + k * 190, 252, { size: 12, align: 'center', color: th.muted }); });
        head.innerHTML = '<span class="ht-pill">FCAPS</span><span class="ht-pill b">5 areas</span><span class="ht-pill g">ISO model</span>';
      } else if (fr.kind === 'snmp') {
        box(ctx, 60, 160, 200, 80, BLUE, 'Manager (NMS)', 'managing entity', th, 0.18);
        [[640, 40, 'Router'], [640, 170, 'Switch'], [640, 300, 'Server']].forEach(([x, y, n]) => { box(ctx, x, y, 160, 70, PURPLE, n, 'agent', th); box(ctx, x + 180, y + 10, 110, 50, AMBER, 'MIB', 'OIDs', th); });
        plot.arrow(ctx, 260, 180, 640, 70, GREEN, { w: 2, label: 'GetRequest ifInOctets' }); plot.arrow(ctx, 640, 95, 260, 200, GREEN, { w: 2, label: 'Response 81 233 004', dash: [5, 4] }); plot.arrow(ctx, 640, 330, 260, 230, RED, { w: 2, label: 'Trap: linkDown' });
        head.innerHTML = '<span class="ht-pill">SNMP</span><span class="ht-pill b">UDP 161/162</span><span class="ht-pill g">MIB</span>';
      } else if (fr.kind === 'cover') {
        const lvl = { Fault: 0.6, Configuration: 0.25, Accounting: 0.3, Performance: 0.9, Security: 0.35 };
        N.FCAPS.forEach(([a, , gap], k) => { const y = 40 + k * 74, v = lvl[a]; ctx.save(); ctx.fillStyle = VCS.rgba(SLATE, 0.12); ctx.fillRect(220, y, 520, 50); ctx.fillStyle = VCS.rgba(v > 0.7 ? GREEN : v > 0.5 ? AMBER : RED, 0.55); ctx.fillRect(220, y, 520 * v, 50); ctx.restore(); plot.label(ctx, a, 200, y + 32, { size: 15, weight: 800, align: 'right', color: th.text }); plot.label(ctx, gap, 760, y + 32, { size: 12, color: th.muted }); });
        head.innerHTML = '<span class="ht-pill">SNMP ONLY</span><span class="ht-pill b">P strong</span><span class="ht-pill g">C A S weak</span>';
      } else if (fr.kind === 'qos') {
        const rows = [['', 'bandwidth', 'delay', 'jitter', 'loss'], ['file transfer', 'high', 'tolerant', 'tolerant', 'none'], ['interactive audio', 'low', 'critical', 'critical', 'some OK'], ['live video', 'high', 'seconds OK', 'critical', 'little']];
        plot.table(ctx, 120, 90, rows, { colW: [200, 140, 140, 140, 140], rowH: 56, head: true, size: 15, fill: (r, c) => r && c && /critical|high/.test(rows[r][c]) ? VCS.rgba(RED, 0.15) : null });
        head.innerHTML = '<span class="ht-pill">QoS</span><span class="ht-pill b">per traffic</span><span class="ht-pill g">delay · jitter · loss</span>';
      } else if (fr.kind === 'wl') {
        fr.ch.forEach((w, k) => { const y = 30 + k * 76; box(ctx, 60, y, 880, 62, w.ok ? GREEN : SLATE, '', '', th, w.ok ? 0.2 : 0.05); plot.label(ctx, w.name, 80, y + 28, { size: 18, weight: 800, color: w.ok ? GREEN : th.text }); plot.label(ctx, `range ${w.range} m · ${w.rate} Mb/s · power ${'●'.repeat(w.power)} · ${w.topo}`, 240, y + 28, { size: 14, color: th.text }); plot.label(ctx, w.note, 240, y + 50, { size: 12, color: th.muted }); plot.label(ctx, w.ok ? '✓ fits' : '✗', 920, y + 38, { size: 16, weight: 800, align: 'right', color: w.ok ? GREEN : RED }); });
        head.innerHTML = `<span class="ht-pill">WIRELESS</span><span class="ht-pill b">${range} m${mesh ? ', mesh' : ''}</span><span class="ht-pill g">${fr.ch[0].ok ? fr.ch[0].name : 'none'}</span>`;
      } else if (fr.kind === 'rssi') {
        const x0 = 90, y0 = 360, xs = 800 / 40, Y = r => 40 + (-45 - r) * 4.8;
        for (let r = -50; r >= -110; r -= 10) plot.label(ctx, `${r}`, x0 - 8, Y(r) + 4, { size: 11, align: 'right', color: th.muted });
        plot.line(ctx, [[x0, y0], [x0 + 800, y0]], th.axis, 1.5); plot.line(ctx, [[x0, y0], [x0, 40]], th.axis, 1.5);
        [[2, BLUE], [3, PURPLE]].forEach(([n, c]) => { const pts = []; for (let d = 1; d <= 40; d += 0.5) pts.push([x0 + d * xs, Y(-59 - 10 * n * Math.log10(d))]); plot.line(ctx, pts, c, 3); plot.label(ctx, `n = ${n}`, pts[pts.length - 1][0] - 30, pts[pts.length - 1][1] - 8, { size: 13, weight: 800, color: c }); });
        const yr = Y(rssi); plot.line(ctx, [[x0, yr], [x0 + 800, yr]], RED, 1.5);
        [[fr.d2, BLUE], [fr.d3, PURPLE]].forEach(([d, c]) => { if (d <= 40) { plot.circle(ctx, x0 + d * xs, yr, 7, c, { fill: c }); plot.label(ctx, `${d.toFixed(1)} m`, x0 + d * xs, yr - 14, { size: 13, weight: 800, align: 'center', color: c }); } });
        for (let d = 0; d <= 40; d += 10) plot.label(ctx, `${d} m`, x0 + d * xs, y0 + 18, { size: 11, align: 'center', color: th.muted });
        plot.label(ctx, `RSSI ${rssi} dBm`, x0 + 795, yr - 8, { size: 12, weight: 800, align: 'right', color: RED }); plot.label(ctx, 'dBm', x0 - 8, 30, { size: 11, align: 'right', color: th.muted });
        head.innerHTML = `<span class="ht-pill">RSSI</span><span class="ht-pill b">${rssi} dBm</span><span class="ht-pill g">≈ ${fr.d2.toFixed(1)} m</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'range needed (m)', 1, 300, 1, range, v => { range = Math.round(v); kit.setFrames(build(), true); }, v => Math.round(v) + ' m');
    kit.slider(ctrl, 'mesh required', 0, 1, 1, mesh, v => { mesh = Math.round(v); kit.setFrames(build(), true); }, v => Math.round(v) ? 'yes' : 'no');
    kit.slider(ctrl, 'RSSI (dBm)', -90, -45, 1, rssi, v => { rssi = Math.round(v); kit.setFrames(build(), true); }, v => Math.round(v) + ' dBm');
    return { frames: build(), render };
  });
})();
