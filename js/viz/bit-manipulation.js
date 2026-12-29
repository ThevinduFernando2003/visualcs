/* VisualCS simulation — bit manipulation: an 8-bit register through two's complement, mask operations on one bit, x − 1 / x & (x − 1) / x & −x, popcount by clearing the lowest set bit, a running XOR that cancels pairs, sub-mask enumeration and a Gray-code walk (slider: x), from VCS.tqb */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('bit-manipulation', function (kit) {
    const Q = VCS.tqb, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const cv = plot.canvas(kit.stage, 1000, 440, 'Bit manipulation');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed';
    const LIST = [4, 7, 2, 7, 4, 9, 2], MASK = 0b1011;
    let X = 44;
    const b8 = v => Q.bin(v, 8);
    function build() {
      const f = [], x = X, k = 3, m = 1 << k;
      f.push({ s: 0, rows: [['x', x, BLUE], ['~x', ~x & 255, '#64748b'], ['−x = ~x + 1', -x & 255, PURPLE]], t: `${x} = ${b8(x)} · −${x} in 8 bits = ${b8(-x)} (unsigned ${(-x) & 255} = 256 − ${x})`, x: 'Two’s complement: invert every bit, then add 1.' });
      [['test', (x >> k) & 1 ? x & m : 0, `(x >> 3) & 1 = ${(x >> k) & 1}`], ['clear', x & ~m, `x & ~8 = ${x & ~m}`], ['toggle', x ^ m, `x ^ 8 = ${x ^ m}`], ['set', x | m, `x | 8 = ${x | m}`]].forEach(([op, v, txt]) => f.push({ s: 1, rows: [['x', x, BLUE], ['mask 1 << 3', m, AMBER], [op === 'test' ? 'x & mask' : 'result', v & 255, op === 'clear' ? RED : GREEN]], col: k, t: `${op} bit 3: ${txt}`, x: 'Shift a 1 to position k, then combine: & tests or clears, | sets, ^ toggles.' }));
      f.push({ s: 2, rows: [['x', x, BLUE], ['x − 1', (x - 1) & 255, AMBER], ['x & (x − 1)', x & (x - 1), GREEN]], col: Math.log2(Q.lowbit(x)), t: `x − 1 flips the lowest 1 and the zeros below it → x & (x − 1) = ${x & (x - 1)}`, x: 'The lowest set bit is cleared; everything above it is unchanged.' });
      f.push({ s: 2, rows: [['x', x, BLUE], ['−x', -x & 255, PURPLE], ['x & −x', Q.lowbit(x), GREEN]], col: Math.log2(Q.lowbit(x)), t: `x & −x = ${Q.lowbit(x)}: only the lowest set bit survives`, x: 'Fenwick trees jump by exactly this value.' });
      const p = Q.pop(x);
      p.steps.forEach(([a, b], r) => f.push({ s: 3, rows: [['x', a, BLUE], ['x − 1', (a - 1) & 255, AMBER], ['x & (x − 1)', b, GREEN]], col: Math.log2(a & -a), pill: `${r + 1} round${r ? 's' : ''}`, t: `round ${r + 1}: ${a} → ${b}` + (b === 0 ? ` · reached 0 after ${p.count} rounds → popcount(${x}) = ${p.count}` + (p.count === 1 ? ' → a power of two' : '') : ''), x: 'One round per set bit, not per bit position.' }));
      const sx = Q.single(LIST);
      LIST.forEach((v, i) => f.push({ s: 4, kind: 'xor', i, acc: sx.trace[i], t: `acc ^= ${v} → ${b8(sx.trace[i]).slice(4)} = ${sx.trace[i]}` + (i === LIST.length - 1 ? ` · pairs cancelled, ${sx.val} is unpaired` : ''), x: 'a ^ a = 0 and a ^ 0 = a, in any order.' }));
      Q.submasks(MASK).forEach((s, i, all) => f.push({ s: 5, kind: 'sub', i, all, t: `sub-mask ${i + 1}: ${Q.bin(s, 4)} = {${Q.subsets(['a', 'b', 'c', 'd'], s).join(', ')}}` + (s === 0 ? ` · ${all.length} = 2³ sub-masks` : ` · next: (s − 1) & 1011`), x: 'Only the bits of the mask ever change.' }));
      f.push({ s: 5, kind: 'gray', t: 'Gray code g = i ^ (i >> 1): each neighbour differs in exactly one bit', x: 'Rotary encoders use this so that a half-turned dial never reads a wild value.', end: true });
      return f;
    }
    function rowDraw(ctx, th, y, name, v, c, col) {
      plot.label(ctx, name, 250, y + 34, { size: 15, weight: 800, align: 'right', color: c });
      for (let k = 7; k >= 0; k--) { const x = 290 + (7 - k) * 64, on = v >> k & 1; ctx.fillStyle = on ? VCS.rgba(c, 0.55) : VCS.rgba(c, 0.07); ctx.fillRect(x, y, 58, 52); if (col === k) { ctx.strokeStyle = AMBER; ctx.lineWidth = 3.5; ctx.strokeRect(x - 2, y - 2, 62, 56); } plot.label(ctx, String(on), x + 29, y + 35, { size: 22, weight: 800, mono: true, align: 'center', color: th.text }); }
      plot.label(ctx, '= ' + v, 820, y + 34, { size: 17, weight: 800, mono: true, color: th.text });
    }
    function render(i, fr) {
      cv.clear(); const ctx = cv.ctx, th = plot.theme();
      if (fr.rows) {
        for (let k = 7; k >= 0; k--) { plot.label(ctx, 'bit ' + k, 290 + (7 - k) * 64 + 29, 30, { size: 10, mono: true, align: 'center', color: th.muted }); plot.label(ctx, String(1 << k), 290 + (7 - k) * 64 + 29, 50, { size: 11, mono: true, weight: 800, align: 'center', color: th.muted }); }
        fr.rows.forEach(([n, v, c], r) => rowDraw(ctx, th, 70 + r * 110, n, v, c, fr.col));
        head.innerHTML = `<span class="ht-pill">${['TWO’S COMPLEMENT', 'MASKS', 'LOWEST SET BIT', 'POPCOUNT'][fr.s]}</span>${fr.pill ? `<span class="ht-pill b">${fr.pill}</span>` : ''}`;
      } else if (fr.kind === 'xor') {
        LIST.forEach((v, j) => { const x = 110 + j * 115, c = j <= fr.i ? (LIST.filter(u => u === v).length === 1 ? GREEN : '#94a3b8') : BLUE; plot.circle(ctx, x, 110, 36, c, { fill: VCS.rgba(c, j <= fr.i ? 0.35 : 0.12), lw: 3 }); plot.label(ctx, String(v), x, 119, { size: 24, weight: 800, align: 'center', color: th.text }); plot.label(ctx, Q.bin(v, 4), x, 170, { size: 13, mono: true, align: 'center', color: th.muted }); if (j === fr.i) plot.label(ctx, '▲', x, 200, { size: 16, align: 'center', color: AMBER }); });
        plot.label(ctx, 'running XOR', 110, 270, { size: 15, weight: 800, color: th.text });
        for (let k = 3; k >= 0; k--) { const x = 300 + (3 - k) * 70, on = fr.acc >> k & 1; ctx.fillStyle = VCS.rgba(PURPLE, on ? 0.55 : 0.08); ctx.fillRect(x, 240, 62, 54); plot.label(ctx, String(on), x + 31, 276, { size: 22, weight: 800, mono: true, align: 'center', color: th.text }); }
        plot.label(ctx, '= ' + fr.acc, 600, 276, { size: 20, weight: 800, mono: true, color: th.text });
        plot.label(ctx, 'grey = value that appears twice (cancels) · green = unpaired', 110, 360, { size: 13, color: th.muted });
        head.innerHTML = `<span class="ht-pill">XOR</span><span class="ht-pill b">${fr.i + 1} of ${LIST.length}</span>`;
      } else if (fr.kind === 'sub') {
        plot.label(ctx, 'mask 1011 over items d c b a', 90, 50, { size: 15, weight: 800, color: th.text });
        fr.all.forEach((s, j) => { const y = 80 + j * 42, cur = j === fr.i, c = cur ? GREEN : j < fr.i ? '#94a3b8' : BLUE; for (let k = 3; k >= 0; k--) { const x = 90 + (3 - k) * 48, on = s >> k & 1; ctx.fillStyle = VCS.rgba(c, j > fr.i ? 0.06 : on ? 0.5 : 0.1); ctx.fillRect(x, y, 42, 34); if (j <= fr.i) plot.label(ctx, String(on), x + 21, y + 24, { size: 16, weight: 800, mono: true, align: 'center', color: th.text }); } if (j <= fr.i) plot.label(ctx, '{' + Q.subsets(['a', 'b', 'c', 'd'], s).join(', ') + '}', 300, y + 24, { size: 15, weight: cur ? 800 : 400, mono: true, color: cur ? GREEN : th.muted }); });
        plot.label(ctx, 'bit 2 (c) is not in the mask,', 600, 150, { size: 14, color: th.muted }); plot.label(ctx, 'so it stays 0 in every sub-mask', 600, 174, { size: 14, color: th.muted });
        head.innerHTML = `<span class="ht-pill">SUB-MASKS</span><span class="ht-pill g">${fr.i + 1} of ${fr.all.length}</span>`;
      } else {
        const g = Q.gray(3);
        g.forEach((v, j) => { const y = 40 + j * 47; plot.label(ctx, String(j), 150, y + 26, { size: 15, mono: true, align: 'right', color: th.muted }); for (let k = 2; k >= 0; k--) { const x = 190 + (2 - k) * 52, on = v >> k & 1, prev = j ? g[j - 1] : v, flip = j && ((prev ^ v) >> k & 1); ctx.fillStyle = VCS.rgba(flip ? AMBER : BLUE, on ? 0.55 : 0.08); ctx.fillRect(x, y, 46, 38); plot.label(ctx, String(on), x + 23, y + 26, { size: 18, weight: 800, mono: true, align: 'center', color: th.text }); } plot.label(ctx, 'binary ' + Q.bin(j, 3), 380, y + 26, { size: 13, mono: true, color: th.muted }); });
        plot.label(ctx, 'amber = the single bit that changed', 560, 120, { size: 14, color: AMBER, weight: 800 }); plot.label(ctx, 'decode: XOR all right shifts', 560, 150, { size: 14, color: th.muted }); plot.label(ctx, `110 → ${Q.bin(Q.fromGray(6), 3)} (= ${Q.fromGray(6)})`, 560, 176, { size: 14, mono: true, color: th.muted });
        head.innerHTML = '<span class="ht-pill">GRAY CODE</span><span class="ht-pill g">1 bit per step</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'x (1–255)', 1, 255, 1, X, v => { X = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
