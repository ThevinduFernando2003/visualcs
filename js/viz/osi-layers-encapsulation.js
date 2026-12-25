/* VisualCS simulation — OSI layers and encapsulation: the seven-layer stack, an HTTP request wrapped header by header, an end-to-end path where each device lights only the layers it processes (slider: path), the protocols behind a URL fetch, and connection-oriented vs connectionless exchanges, from VCS.net */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('osi-layers-encapsulation', function (kit) {
    const N = VCS.net, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'OSI layers and encapsulation');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#94a3b8';
    const COL = [SLATE, GREEN, BLUE, PURPLE, AMBER, AMBER, RED];
    const KEYS = ['home', 'office', 'mobile'];
    let pk = 0;
    const box = (ctx, x, y, w, h, c, t, s, th, a = 0.12) => { ctx.save(); ctx.fillStyle = VCS.rgba(c, a); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h); ctx.restore(); plot.label(ctx, t, x + w / 2, y + (s ? h / 2 - 2 : h / 2 + 5), { size: 13, weight: 800, align: 'center', color: th.text }); if (s) plot.label(ctx, s, x + w / 2, y + h / 2 + 16, { size: 11, align: 'center', color: th.muted }); };
    function build() {
      const P = N.PATHS[KEYS[pk]], f = [], E = N.encapsulate();
      f.push({ s: 0, kind: 'stack', t: 'Seven OSI layers; TCP/IP merges 5–7 into application and 1–2 into link', x: 'Each layer uses the service of the layer below and serves the one above.' });
      for (let k = 1; k <= E.length; k++) f.push({ s: 1, kind: 'wrap', k, E, t: `${E[k - 1][0]}: ${E[k - 1][1]}`, x: 'Each layer adds its header; the receiver strips them in reverse order.' });
      P.nodes.forEach((n, k) => f.push({ s: k === 0 ? 2 : 3, kind: 'path', P, k, t: `${n[0]} processes layers 1–${n[1]}${n[1] === 4 && k ? ' (rewrites IP and port: NAT/firewall)' : n[1] === 3 ? ' (forwards by IP)' : n[1] === 2 ? ' (forwards by MAC)' : ''}`, x: P.label }));
      f.push({ s: 4, kind: 'protos', t: 'Fetching a URL: DHCP, ARP, DNS (UDP), TCP handshake, TLS, HTTP — all over connectionless IP', x: 'Several of these run before the user sees anything.' });
      f.push({ s: 5, kind: 'conn', t: 'Connection-oriented TCP sets up state (SYN, SYN-ACK, ACK); connectionless DNS/UDP just sends', x: 'Setup costs one round trip but buys reliability and order.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'stack') {
        N.OSI.forEach((l, k) => { const y = 380 - (k + 1) * 50; box(ctx, 120, y, 320, 44, COL[k], `${k + 1}  ${l}`, N.PDU[k], th, 0.15); });
        [['Application', 5, 7], ['Transport', 4, 4], ['Internet', 3, 3], ['Link', 1, 2]].forEach(([l, a, b]) => { const y1 = 380 - b * 50, y2 = 380 - (a - 1) * 50 - 6; box(ctx, 560, y1, 260, y2 - y1, SLATE, l, 'TCP/IP', th, 0.08); });
        head.innerHTML = '<span class="ht-pill">OSI</span><span class="ht-pill b">7 layers</span><span class="ht-pill g">TCP/IP 4</span>';
      } else if (fr.kind === 'wrap') {
        const L = fr.E.slice(0, fr.k), W = 860, lc = [RED, PURPLE, BLUE, GREEN, SLATE];
        L.forEach((e, j) => { const inset = (L.length - 1 - j) * 40; box(ctx, 70 + inset, 60 + inset * 0.6, W - 2 * inset, 300 - inset * 1.2, lc[j], '', '', th, 0.08); plot.label(ctx, e[1], 90 + inset, 84 + inset * 0.6, { size: 13, weight: 800, color: th.text }); });
        head.innerHTML = `<span class="ht-pill">ENCAPSULATE</span><span class="ht-pill b">${fr.E[fr.k - 1][0]}</span><span class="ht-pill g">${fr.k}/${fr.E.length}</span>`;
      } else if (fr.kind === 'path') {
        const n = fr.P.nodes.length, w = 900 / n;
        fr.P.nodes.forEach(([name, top], j) => { const x = 50 + j * w; for (let l = 1; l <= 7; l++) { const on = l <= top, cur = j === fr.k; ctx.save(); ctx.fillStyle = on ? VCS.rgba(COL[l - 1], cur ? 0.55 : 0.25) : VCS.rgba(SLATE, 0.05); ctx.fillRect(x + 8, 360 - l * 40, w - 16, 34); ctx.restore(); if (on) plot.label(ctx, N.OSI[l - 1], x + w / 2, 382 - l * 40, { size: 10, align: 'center', color: th.text }); } plot.label(ctx, name, x + w / 2, 390, { size: 12, weight: j === fr.k ? 800 : 600, align: 'center', color: j === fr.k ? BLUE : th.text }); if (j) plot.arrow(ctx, x - 4, 345, x + 6, 345, th.muted, { w: 1.5 }); });
        head.innerHTML = `<span class="ht-pill">PATH</span><span class="ht-pill b">${KEYS[pk]}</span><span class="ht-pill g">${fr.P.nodes[fr.k][0]}</span>`;
      } else if (fr.kind === 'protos') {
        N.URL_PROTOCOLS.forEach(([p, why, style, layer], k) => { const y = 30 + k * 54; box(ctx, 60, y, 120, 44, /oriented|TCP/.test(style) ? PURPLE : GREEN, p, '', th); plot.label(ctx, why, 200, y + 20, { size: 14, color: th.text }); plot.label(ctx, `${style} · ${layer}`, 200, y + 38, { size: 12, color: th.muted }); });
        head.innerHTML = '<span class="ht-pill">URL FETCH</span><span class="ht-pill b">7 protocols</span><span class="ht-pill g">many invisible</span>';
      } else if (fr.kind === 'conn') {
        [[120, 'TCP (connection-oriented)'], [600, 'DNS over UDP (connectionless)']].forEach(([x, l]) => { plot.label(ctx, l, x + 140, 40, { size: 15, weight: 800, align: 'center', color: th.text }); plot.line(ctx, [[x, 60], [x, 400]], th.axis, 2); plot.line(ctx, [[x + 280, 60], [x + 280, 400]], th.axis, 2); plot.label(ctx, 'client', x, 416, { size: 12, align: 'center', color: th.muted }); plot.label(ctx, 'server', x + 280, 416, { size: 12, align: 'center', color: th.muted }); });
        [['SYN', 0], ['SYN-ACK', 1], ['ACK', 0], ['GET /', 0], ['200 OK', 1], ['FIN …', 0]].forEach(([m, d], k) => { const y = 80 + k * 50; if (d) plot.arrow(ctx, 400, y, 120, y + 30, PURPLE, { w: 2, label: m }); else plot.arrow(ctx, 120, y, 400, y + 30, PURPLE, { w: 2, label: m }); });
        plot.arrow(ctx, 600, 100, 880, 130, GREEN, { w: 2, label: 'query A?' }); plot.arrow(ctx, 880, 160, 600, 190, GREEN, { w: 2, label: 'answer' });
        head.innerHTML = '<span class="ht-pill">SERVICE</span><span class="ht-pill b">TCP: setup</span><span class="ht-pill g">UDP: none</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'path', 0, 2, 1, pk, v => { pk = Math.round(v); kit.setFrames(build(), true); }, v => N.PATHS[KEYS[Math.round(v)]].label);
    return { frames: build(), render };
  });
})();
