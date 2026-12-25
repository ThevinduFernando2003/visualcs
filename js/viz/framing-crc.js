/* VisualCS simulation — framing and CRC: flags and the framing problem, bit stuffing after five 1s, parity's blind spot, CRC long division XOR by XOR for 110110010111 / 10011, the receiver check with a flipped bit (slider: bit to flip), and CRC detection guarantees, from VCS.net */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('framing-crc', function (kit) {
    const N = VCS.net, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Framing and CRC');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed';
    const M = '110110010111', G = '10011';
    let flip = 2;
    const bits = (ctx, s, x, y, th, hl = () => null, size = 20, w = 22) => [...s].forEach((b, k) => { const c = hl(k); if (c) { ctx.save(); ctx.fillStyle = VCS.rgba(c, 0.3); ctx.fillRect(x + k * w - 2, y - size, w - 2, size + 8); ctx.restore(); } plot.label(ctx, b, x + k * w + w / 2 - 2, y, { size, mono: true, weight: 800, align: 'center', color: th.text }); });
    function build() {
      const c = N.crc(M, G), f = [], bad = flip ? c.frame.slice(0, flip - 1) + (c.frame[flip - 1] === '1' ? '0' : '1') + c.frame.slice(flip) : c.frame, ck = N.crcCheck(bad, G);
      f.push({ s: 0, kind: 'frame', t: 'A receiver sees one long bit stream; flags (01111110) mark where frames begin and end', x: 'Without framing there is no way to know where a frame starts.' });
      f.push({ s: 1, kind: 'stuff', t: `Bit stuffing: 0111111111110 → ${N.bitStuff('0111111111110')} (a 0 after every five 1s)`, x: 'The flag pattern can now never appear inside data.' });
      f.push({ s: 2, kind: 'parity', t: 'Even parity: one flipped bit changes the parity (detected); two flips cancel out (missed)', x: 'Parity detects only odd numbers of errors.' });
      let work = M + '0000';
      c.steps.forEach((st, k) => { const before = work, arr = work.split('').map(Number); for (let j = 0; j < G.length; j++) arr[st.at + j] ^= +G[j]; work = arr.join(''); f.push({ s: 3, kind: 'div', st, before, after: work, k, n: c.steps.length, t: `XOR ${G} under position ${st.at}: ${st.before} → ${st.after}`, x: 'Modulo-2 division: subtract (XOR) the generator wherever the leading bit is 1.' }); });
      f.push({ s: 3, kind: 'rem', c, t: `Remainder R = ${c.rem}; transmit ${c.frame}`, x: 'The CRC makes the whole frame divisible by G.' });
      f.push({ s: 4, kind: 'check', c, bad, ck, t: flip ? `Bit ${flip} flipped: received ${bad} → remainder ${ck.rem} → ${ck.ok ? 'not detected' : 'REJECT'}` : `Clean frame → remainder ${ck.rem} → accept`, x: 'A non-zero remainder means corruption.' });
      f.push({ s: 5, kind: 'guar', t: 'Degree-r CRC: all single-bit errors, all odd errors if (x+1) | G, all bursts ≤ r', x: 'Ethernet uses CRC-32.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'frame') {
        const s = '01111110' + '1011001110' + '01111110' + '0110100' + '01111110';
        bits(ctx, s, 40, 200, th, k => (k < 8 || (k >= 18 && k < 26) || k >= 33) ? AMBER : null, 18, 22);
        plot.label(ctx, 'flag', 128, 240, { size: 13, color: AMBER, align: 'center' }); plot.label(ctx, 'frame 1', 330, 240, { size: 13, color: th.muted, align: 'center' }); plot.label(ctx, 'flag', 524, 240, { size: 13, color: AMBER, align: 'center' }); plot.label(ctx, 'frame 2', 680, 240, { size: 13, color: th.muted, align: 'center' });
        head.innerHTML = '<span class="ht-pill">FRAMING</span><span class="ht-pill b">flags</span><span class="ht-pill g">boundaries</span>';
      } else if (fr.kind === 'stuff') {
        const a = '0111111111110', b = N.bitStuff(a);
        plot.label(ctx, 'data', 60, 140, { size: 14, color: th.muted }); bits(ctx, a, 140, 140, th, k => a[k] === '1' ? BLUE : null, 22, 28);
        plot.label(ctx, 'sent', 60, 260, { size: 14, color: th.muted }); bits(ctx, b, 140, 260, th, k => (k === 6 || k === 12) ? RED : b[k] === '1' ? BLUE : null, 22, 28);
        plot.label(ctx, 'red 0s are stuffed after each run of five 1s; the receiver deletes them', 140, 330, { size: 14, color: th.text });
        head.innerHTML = '<span class="ht-pill">BIT STUFFING</span><span class="ht-pill b">+2 bits</span><span class="ht-pill g">flag-safe</span>';
      } else if (fr.kind === 'parity') {
        const d = '1011001', p = [...d].filter(x => x === '1').length % 2;
        [[d + p, 'sent (even parity)', []], ['1001001' + p, '1 flip → parity wrong → detected', [2]], ['1000001' + p, '2 flips → parity still even → MISSED', [2, 3]]].forEach(([s, l, fl], j) => { const y = 100 + j * 100; bits(ctx, s, 160, y, th, q => fl.includes(q) ? RED : q === 7 ? AMBER : null, 22, 30); plot.label(ctx, l, 440, y, { size: 15, weight: 800, color: j === 2 ? RED : j === 1 ? GREEN : th.text }); });
        head.innerHTML = '<span class="ht-pill">PARITY</span><span class="ht-pill b">1 bit</span><span class="ht-pill g">odd errors only</span>';
      } else if (fr.kind === 'div' || fr.kind === 'rem') {
        plot.label(ctx, `M·x⁴ = ${M}0000   ÷   G = ${G}`, 60, 50, { size: 16, mono: true, weight: 800, color: th.text });
        if (fr.kind === 'div') {
          bits(ctx, fr.before, 140, 140, th, k => k >= fr.st.at && k < fr.st.at + 5 ? AMBER : null, 22, 30);
          bits(ctx, ' '.repeat(fr.st.at) + G, 140, 190, th, k => k >= fr.st.at ? PURPLE : null, 22, 30);
          plot.line(ctx, [[140, 205], [140 + 16 * 30, 205]], th.axis, 2);
          bits(ctx, fr.after, 140, 250, th, k => k >= fr.st.at && k < fr.st.at + 5 ? GREEN : null, 22, 30);
          plot.label(ctx, `step ${fr.k + 1} of ${fr.n}`, 140, 320, { size: 15, color: th.muted });
        } else {
          bits(ctx, M, 140, 170, th, () => null, 24, 32); bits(ctx, fr.c.rem, 140 + 12 * 32, 170, th, () => RED, 24, 32);
          plot.label(ctx, 'data', 330, 210, { size: 13, align: 'center', color: th.muted }); plot.label(ctx, 'CRC', 140 + 14 * 32, 210, { size: 13, align: 'center', color: RED });
        }
        head.innerHTML = `<span class="ht-pill">CRC</span><span class="ht-pill b">G = ${G}</span><span class="ht-pill g">${fr.kind === 'rem' ? 'R = ' + fr.c.rem : 'XOR'}</span>`;
      } else if (fr.kind === 'check') {
        plot.label(ctx, 'sent', 60, 120, { size: 14, color: th.muted }); bits(ctx, fr.c.frame, 140, 120, th, () => null, 22, 30);
        plot.label(ctx, 'received', 40, 200, { size: 14, color: th.muted }); bits(ctx, fr.bad, 140, 200, th, k => flip && k === flip - 1 ? RED : null, 22, 30);
        plot.label(ctx, `remainder ${fr.ck.rem}`, 140, 290, { size: 22, weight: 800, mono: true, color: fr.ck.ok ? GREEN : RED });
        plot.label(ctx, fr.ck.ok ? 'accept' : 'reject → request retransmission', 500, 290, { size: 18, weight: 800, color: fr.ck.ok ? GREEN : RED });
        head.innerHTML = `<span class="ht-pill">RECEIVER</span><span class="ht-pill b">${flip ? 'bit ' + flip + ' flipped' : 'clean'}</span><span class="ht-pill g">${fr.ck.ok ? 'OK' : 'error'}</span>`;
      } else if (fr.kind === 'guar') {
        [['single-bit errors', 'always', GREEN], ['double-bit errors', 'with a suitable G', GREEN], ['odd number of errors', 'if (x + 1) divides G', GREEN], ['bursts of length ≤ r', 'always', GREEN], ['longer bursts', 'all but ≈ 2⁻ʳ', AMBER]].forEach(([a, b, c], k) => { const y = 40 + k * 72; ctx.save(); ctx.fillStyle = VCS.rgba(c, 0.12); ctx.fillRect(120, y, 760, 56); ctx.restore(); plot.label(ctx, a, 150, y + 34, { size: 17, weight: 800, color: th.text }); plot.label(ctx, b, 560, y + 34, { size: 15, color: th.text }); });
        head.innerHTML = '<span class="ht-pill">GUARANTEES</span><span class="ht-pill b">degree r</span><span class="ht-pill g">CRC-32</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'bit to flip (0 = none)', 0, 16, 1, flip, v => { flip = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
