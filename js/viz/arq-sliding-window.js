/* VisualCS simulation — ARQ: stop-and-wait timing, a sliding window on the sequence-number circle, Go-Back-N and selective repeat sending six frames with one loss (sliders: protocol, which transmission is lost), utilisation W/(1+2a) against window size, and TCP's improvements, from VCS.net */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('arq-sliding-window', function (kit) {
    const N = VCS.net, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'ARQ and sliding windows');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', PURPLE = '#7c3aed', SLATE = '#94a3b8';
    const PROTOS = [['sw', 'stop-and-wait'], ['gbn', 'Go-Back-N'], ['sr', 'selective repeat']];
    let pi = 1, lost = 3;
    function build() {
      const f = [], [p, name] = PROTOS[pi], r = N.arq(p, 6, 4, new Set([lost]));
      f.push({ s: 0, kind: 'sw', t: 'Stop-and-wait: one frame, wait a full round trip for its ACK — utilisation 1/(1 + 2a)', x: 'With a = 3 the sender is idle 6/7 of the time.' });
      f.push({ s: 1, kind: 'circle', t: 'Sliding window over 3-bit sequence numbers (0–7): up to W frames sent but unacknowledged', x: 'The window slides forward as ACKs arrive; numbers wrap modulo 8.' });
      r.sends.forEach((s, k) => f.push({ s: pi === 2 ? 3 : 2, kind: 'run', r, k, name, t: `${name}: send #${s.tx} = frame ${s.f}${s.ok ? '' : ' — LOST'}`, x: pi === 1 ? 'Receiver discards out-of-order frames; sender goes back to the lost one.' : pi === 2 ? 'Receiver buffers out-of-order frames; only the lost one is resent.' : 'One frame at a time.' }));
      f.push({ s: 4, kind: 'util', t: 'Utilisation U = min(1, W/(1 + 2a)) for a = 1, 3, 6', x: 'GBN needs W ≤ 2ᵏ − 1; SR needs W ≤ 2ᵏ⁻¹.' });
      const all = PROTOS.map(([q]) => N.arq(q, 6, 4, new Set([lost])).total);
      f.push({ s: 5, kind: 'tcp', all, t: `Total sends with transmission ${lost} lost — SW ${all[0]}, GBN ${all[1]}, SR ${all[2]}; TCP adds adaptive RTO, fast retransmit, advertised window, SACK`, x: 'TCP behaves like GBN with cumulative ACKs, and like SR with SACK.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'sw') {
        plot.line(ctx, [[200, 50], [200, 400]], th.axis, 2); plot.line(ctx, [[800, 50], [800, 400]], th.axis, 2);
        plot.label(ctx, 'sender', 200, 36, { size: 13, align: 'center', color: th.muted }); plot.label(ctx, 'receiver', 800, 36, { size: 13, align: 'center', color: th.muted });
        [0, 1].forEach(k => { const y = 60 + k * 170; ctx.save(); ctx.fillStyle = VCS.rgba(BLUE, 0.3); ctx.beginPath(); ctx.moveTo(200, y); ctx.lineTo(200, y + 20); ctx.lineTo(800, y + 80); ctx.lineTo(800, y + 60); ctx.closePath(); ctx.fill(); ctx.restore(); plot.label(ctx, `frame ${k}`, 500, y + 30, { size: 13, weight: 800, color: BLUE }); plot.arrow(ctx, 800, y + 80, 200, y + 150, GREEN, { w: 2, label: `ACK ${k + 1}` }); });
        plot.label(ctx, 'idle', 180, 150, { size: 12, align: 'right', color: RED });
        head.innerHTML = '<span class="ht-pill">STOP-AND-WAIT</span><span class="ht-pill b">1 in flight</span><span class="ht-pill g">U = 1/(1+2a)</span>';
      } else if (fr.kind === 'circle') {
        const cx = 330, cy = 215, R = 150;
        for (let s = 0; s < 8; s++) { const a = -Math.PI / 2 + s * Math.PI / 4, x = cx + R * Math.cos(a), y = cy + R * Math.sin(a), c = s < 2 ? SLATE : s < 6 ? BLUE : GREEN; plot.circle(ctx, x, y, 28, c, { fill: VCS.rgba(c, 0.2), lw: 2 }); plot.label(ctx, String(s), x, y + 6, { size: 18, weight: 800, align: 'center', color: th.text }); }
        plot.label(ctx, 'W = 4', cx, cy + 6, { size: 20, weight: 800, align: 'center', color: BLUE });
        [['0–1 acknowledged', SLATE], ['2–5 sent, awaiting ACK (window)', BLUE], ['6–7 may be sent when the window slides', GREEN]].forEach(([l, c], k) => plot.label(ctx, l, 560, 150 + k * 40, { size: 15, weight: 800, color: c }));
        head.innerHTML = '<span class="ht-pill">WINDOW</span><span class="ht-pill b">mod 8</span><span class="ht-pill g">W = 4</span>';
      } else if (fr.kind === 'run') {
        const shown = fr.r.sends.slice(0, fr.k + 1), cw = Math.min(110, 880 / fr.r.sends.length);
        shown.forEach((s, j) => { const x = 60 + j * cw; ctx.save(); ctx.fillStyle = VCS.rgba(s.ok ? BLUE : RED, j === fr.k ? 0.5 : 0.22); ctx.fillRect(x, 90, cw - 10, 70); ctx.restore(); plot.label(ctx, String(s.f), x + (cw - 10) / 2, 135, { size: 22, weight: 800, align: 'center', color: th.text }); plot.label(ctx, s.ok ? `#${s.tx}` : 'lost', x + (cw - 10) / 2, 185, { size: 12, align: 'center', color: s.ok ? th.muted : RED }); });
        const got = new Set(); let inorder = 0; shown.forEach(s => { if (s.ok) got.add(s.f); }); while (got.has(inorder)) inorder++;
        plot.label(ctx, 'receiver has in order: ' + (inorder ? Array.from({ length: inorder }, (_, q) => q).join(' ') : '—'), 60, 260, { size: 16, weight: 800, color: GREEN });
        plot.label(ctx, `sends so far: ${shown.length}`, 60, 300, { size: 16, color: th.text });
        head.innerHTML = `<span class="ht-pill">${fr.name.toUpperCase()}</span><span class="ht-pill b">send ${fr.k + 1}</span><span class="ht-pill g">total ${fr.r.total}</span>`;
      } else if (fr.kind === 'util') {
        const x0 = 100, y0 = 370, xs = 800 / 15, ys = 300;
        plot.line(ctx, [[x0, y0], [x0 + 800, y0]], th.axis, 1.5); plot.line(ctx, [[x0, y0], [x0, y0 - ys]], th.axis, 1.5);
        [[1, GREEN], [3, BLUE], [6, PURPLE]].forEach(([a, c]) => { const pts = []; for (let W = 1; W <= 15; W++) pts.push([x0 + W * xs, y0 - N.utilisation(W, a) * ys]); plot.line(ctx, pts, c, 3); const kx = Math.min(14, 2 * a); plot.label(ctx, `a = ${a}`, pts[kx][0] + 6, pts[kx][1] + 20, { size: 13, weight: 800, color: c }); });
        for (let W = 1; W <= 15; W += 2) plot.label(ctx, String(W), x0 + W * xs, y0 + 20, { size: 11, align: 'center', color: th.muted });
        plot.label(ctx, 'window W', x0 + 400, y0 + 42, { size: 12, align: 'center', color: th.muted }); plot.label(ctx, 'U', x0 - 30, y0 - ys / 2, { size: 14, color: th.muted });
        head.innerHTML = '<span class="ht-pill">UTILISATION</span><span class="ht-pill b">W/(1+2a)</span><span class="ht-pill g">full at W = 1+2a</span>';
      } else if (fr.kind === 'tcp') {
        PROTOS.forEach(([, n], k) => { const h = fr.all[k] * 32; ctx.save(); ctx.fillStyle = VCS.rgba([SLATE, BLUE, GREEN][k], 0.5); ctx.fillRect(100 + k * 150, 380 - h, 110, h); ctx.restore(); plot.label(ctx, String(fr.all[k]), 155 + k * 150, 370 - h, { size: 18, weight: 800, align: 'center', color: th.text }); plot.label(ctx, n, 155 + k * 150, 405, { size: 12, align: 'center', color: th.muted }); });
        ['adaptive RTO (SRTT + 4·RTTVAR)', 'fast retransmit on 3 dup ACKs', 'receiver-advertised window', 'SACK → selective repeat'].forEach((l, k) => plot.label(ctx, '• ' + l, 600, 120 + k * 50, { size: 15, color: th.text }));
        head.innerHTML = '<span class="ht-pill">COMPARE</span><span class="ht-pill b">sends</span><span class="ht-pill g">TCP extras</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'protocol', 0, 2, 1, pi, v => { pi = Math.round(v); kit.setFrames(build(), true); }, v => PROTOS[Math.round(v)][1]);
    kit.slider(ctrl, 'lost transmission #', 1, 6, 1, lost, v => { lost = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
