/* VisualCS simulation — TCP and UDP: a client–server sequence diagram for the three-way handshake, data with cumulative ACKs, a lost segment and its retransmission (slider: which segment is lost), the four-way close with endpoint states, UDP datagrams with loss and reordering, and the Internet checksum computed word by word, from VCS.tnet */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('tcp-udp', function (kit) {
    const N = VCS.tnet, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const cv = plot.canvas(kit.stage, 1000, 440, 'TCP connection and UDP datagrams');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', BLUE = '#2563eb', PURPLE = '#7c3aed';
    let LOSE = 2;
    const hx = n => '0x' + n.toString(16).padStart(4, '0');
    function build() {
      const t = N.tcpRun({ lose: LOSE ? [LOSE] : [] }), n = t.ev.length, data = t.ev.slice(3, n - 4), f = [];
      const sAck = data.filter(e => e.from === 'S').map(e => e.ack);
      f.push({ s: 0, kind: 'seq', ev: t.ev.slice(0, 3), t: 'SYN seq 1000 → SYN+ACK seq 5000 ack 1001 → ACK ack 5001: both ESTABLISHED', x: 'Handshake.' });
      const clean = N.tcpRun();
      f.push({ s: 1, kind: 'seq', ev: clean.ev.slice(3, clean.ev.length - 4), t: `no loss: server ACKs ${clean.ev.slice(3, -4).filter(e => e.from === 'S').map(e => e.ack).join(', ')} (window 1000 allows 2 segments in flight)`, x: 'Cumulative ACKs.' });
      f.push({ s: 2, kind: 'seq', ev: data, t: LOSE ? `segment ${LOSE} lost → server ACKs ${sAck.join(', ')} → ${t.retx} retransmission` : 'slider at 0: no segment lost', x: 'Loss and retransmission.' });
      f.push({ s: 3, kind: 'seq', ev: t.ev.slice(n - 4), t: 'FIN seq 2501 → ACK 2502 → FIN seq 5001 → ACK 5002 → client TIME_WAIT, server CLOSED', x: 'Four-way close.' });
      const u = N.udpRun();
      f.push({ s: 4, kind: 'udp', u, t: `UDP sent ${u.sent.join(', ')} → received ${u.got.join(', ')} (lost ${u.lost.join(', ') || 'none'}; no retransmission)`, x: 'Datagrams.' });
      const c = N.udpChecksum(N.UDP_EX.src, N.UDP_EX.dst, N.UDP_EX.sport, N.UDP_EX.dport, N.UDP_EX.payload);
      f.push({ s: 5, kind: 'sum', c, t: `pseudo-header + header + "Hi!" → sum ${hx(c.sum)} → checksum ${hx(c.checksum)} · RFC 1071 example → ${hx(N.checksum([0x0001, 0xf203, 0xf4f5, 0xf6f7]))}`, x: 'Ones’-complement sum.', end: true });
      return f;
    }
    function seqDiagram(ctx, th, ev) {
      const xc = 200, xs = 800, y0 = 70, dy = Math.min(60, 330 / Math.max(1, ev.length));
      plot.label(ctx, 'client', xc, 36, { size: 15, weight: 800, align: 'center', color: BLUE }); plot.label(ctx, 'server', xs, 36, { size: 15, weight: 800, align: 'center', color: PURPLE });
      plot.line(ctx, [[xc, 50], [xc, 420]], th.muted, 2); plot.line(ctx, [[xs, 50], [xs, 420]], th.muted, 2);
      ev.forEach((e, k) => { const y = y0 + k * dy, fromC = e.from === 'C', x1 = fromC ? xc : xs, x2 = fromC ? xs : xc, c = e.lost ? RED : /SYN/.test(e.flags) ? GREEN : /FIN/.test(e.flags) ? AMBER : fromC ? BLUE : PURPLE;
        const xe = e.lost ? (x1 + x2) / 2 : x2; plot.arrow(ctx, x1, y, xe, y + dy * 0.6, c, { w: 2, dash: e.lost ? [6, 4] : null });
        if (e.lost) plot.label(ctx, '✗ lost', xe + (fromC ? 10 : -60), y + dy * 0.6 + 4, { size: 13, weight: 800, color: RED });
        const txt = `${e.flags} seq ${e.seq}${e.ack != null ? ` ack ${e.ack}` : ''}${e.len ? ` [${e.len} B]` : ''}`, tw = txt.length * 8 + 12; ctx.fillStyle = th.surface; ctx.fillRect((xc + xs) / 2 - tw / 2, y + dy * 0.3 - 18, tw, 19); plot.label(ctx, txt, (xc + xs) / 2, y + dy * 0.3 - 4, { size: 13, mono: true, weight: 700, align: 'center', color: c });
        plot.label(ctx, e.sC, xc - 14, y + dy * 0.6, { size: 11, align: 'right', color: th.muted }); plot.label(ctx, e.sS, xs + 14, y + dy * 0.6, { size: 11, color: th.muted }); });
    }
    function render(i, fr) {
      cv.clear(); const ctx = cv.ctx, th = plot.theme();
      if (fr.kind === 'seq') { seqDiagram(ctx, th, fr.ev); head.innerHTML = `<span class="ht-pill">TCP</span><span class="ht-pill b">${['handshake', 'data', 'loss', 'close'][fr.s]}</span>`; }
      else if (fr.kind === 'udp') {
        const u = fr.u;
        plot.label(ctx, 'sent', 60, 100, { size: 14, weight: 800, color: th.muted }); plot.label(ctx, 'received (arrival order)', 60, 260, { size: 14, weight: 800, color: th.muted });
        u.sent.forEach((k, j) => { const x = 60 + j * 140; ctx.fillStyle = u.lost.includes(k) ? RED : BLUE; ctx.fillRect(x, 120, 110, 60); plot.label(ctx, `datagram ${k}`, x + 55, 156, { size: 14, weight: 800, align: 'center', color: '#ffffff' }); });
        u.got.forEach((k, j) => { const x = 60 + j * 140; ctx.fillStyle = GREEN; ctx.fillRect(x, 280, 110, 60); plot.label(ctx, `datagram ${k}`, x + 55, 316, { size: 14, weight: 800, align: 'center', color: '#ffffff' }); });
        plot.label(ctx, 'no handshake, no ACKs, no retransmission: the application must detect the gap (red)', 500, 400, { size: 14, align: 'center', color: th.text });
        head.innerHTML = '<span class="ht-pill">UDP</span><span class="ht-pill r">loss visible to app</span>';
      } else {
        const w = fr.c.words, names = ['src IP hi', 'src IP lo', 'dst IP hi', 'dst IP lo', 'zero + proto 17', 'UDP length', 'src port', 'dst port', 'length', 'checksum = 0', 'data "Hi"', 'data "!" + pad'];
        let run = 0; w.forEach((x, k) => { run += x; run = (run & 0xffff) + (run >>> 16); const col = k % 2, row = Math.floor(k / 2), X = 40 + col * 470, Y = 40 + row * 46; plot.label(ctx, names[k], X, Y + 18, { size: 13, color: th.muted }); plot.label(ctx, hx(x), X + 170, Y + 18, { size: 15, mono: true, weight: 800, color: k < 6 ? AMBER : k < 10 ? BLUE : GREEN }); plot.label(ctx, `running ${hx(run)}`, X + 270, Y + 18, { size: 13, mono: true, color: th.text }); });
        plot.label(ctx, `sum ${hx(fr.c.sum)} → invert → checksum ${hx(fr.c.checksum)}`, 500, 340, { size: 18, weight: 800, align: 'center', color: GREEN });
        plot.label(ctx, 'amber = pseudo-header · blue = UDP header · green = data · carries wrap around (end-around carry)', 500, 380, { size: 12, align: 'center', color: th.muted });
        head.innerHTML = '<span class="ht-pill">INTERNET CHECKSUM</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'lost data segment', 0, 3, 1, LOSE, v => { LOSE = Math.round(v); kit.setFrames(build(), true); }, v => Math.round(v) ? `segment ${Math.round(v)}` : 'none');
    return { frames: build(), render };
  });
})();
