/* VisualCS simulation — number-theory algorithms: Euclid drawn as square tiles on a 3780 × 1386 rectangle, the extended-Euclid table, square-and-multiply bit by bit, the sieve of Eratosthenes to 50, Fermat vs Miller–Rabin on 561, and the CRT as three filters over 0–139 (slider: exponent), from VCS.tqb */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('number-theory-algorithms', function (kit) {
    const Q = VCS.tqb, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const cv = plot.canvas(kit.stage, 1000, 440, 'Number theory algorithms');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed';
    const COLS = [BLUE, AMBER, PURPLE, GREEN, RED];
    let E = 117;
    function build() {
      const f = [], g = Q.gcd(3780, 1386);
      g.steps.forEach(([a, b, q, r], k) => f.push({ s: 0, kind: 'euclid', k, g, t: `${a} = ${q}·${b} + ${r}` + (r ? ` → continue with (${b}, ${r})` : ` → remainder 0, gcd = ${b}`), x: 'Lay down the biggest squares that fit; repeat on the leftover strip.' }));
      const e = Q.egcd(120, 17);
      f.push({ s: 1, kind: 'ext', e, t: `rows keep r = 120·s + 17·t · last non-zero r = 1 with t = ${e.y} → 17⁻¹ ≡ ${Q.inv(17, 120)} (mod 120)`, x: 'Each row is the previous two combined with the quotient q.' });
      const pw = Q.powmod(5, E, 23);
      pw.steps.forEach((st, k) => f.push({ s: 2, kind: 'pow', pw, k, t: `bit ${k} = ${st.bit}: ` + (st.bit ? `r ← r·x = ${st.r}` : 'skip multiply') + ` · then square x` + (k === pw.steps.length - 1 ? ` → 5^${E} mod 23 = ${pw.r} using ${pw.steps.length - 1} squarings and ${pw.bits.split('').filter(c => c === '1').length} multiplications` : ''), x: 'The exponent’s binary digits decide when to multiply.' }));
      const sv = Q.sieve(50);
      sv.cross.forEach((c, k) => f.push({ s: 3, kind: 'sieve', sv, k, t: `p = ${c[0]}: cross out ${c[1].join(', ')} (starting at ${c[0]}² = ${c[0] * c[0]})`, x: 'Smaller multiples of p were already crossed by smaller primes.' }));
      f.push({ s: 3, kind: 'sieve', sv, k: sv.cross.length, t: `8² = 64 > 50, stop · ${sv.primes.length} primes remain`, x: 'Only primes up to √n need to sieve.' });
      const mr = Q.millerRabin(561, [2]);
      f.push({ s: 4, kind: 'mr', mr, t: `Fermat: 2^560 mod 561 = ${Q.powBig(2, 560, 561)} → “probably prime” (wrong) · Miller–Rabin: 560 = 2⁴·35, 2^35 = 263 → 166 → 67 → 1 · 67 is a square root of 1 other than ±1 → composite`, x: 'Mod a prime, x² ≡ 1 only for x ≡ ±1.' });
      const c = Q.crt([1, 2, 3], [4, 5, 7]);
      [0, 1, 2].forEach(k => f.push({ s: 5, kind: 'crt', k, c, t: k < 2 ? `keep numbers ≡ ${[1, 2, 3][k]} (mod ${[4, 5, 7][k]})` + (k ? ' as well' : '') : `only ${c.x} survives all three below ${c.M} = 4·5·7`, x: 'Coprime moduli: exactly one survivor per block of 140.', end: k === 2 }));
      return f;
    }
    function render(i, fr) {
      cv.clear(); const ctx = cv.ctx, th = plot.theme();
      if (fr.kind === 'euclid') {
        const S = 900 / 3780, ox = 50, oy = 60; let n = 0;
        ctx.strokeStyle = th.muted; ctx.lineWidth = 2; ctx.strokeRect(ox, oy, 3780 * S, 1386 * S);
        let x = 0, y = 0, W = 3780, H = 1386, horiz = true;
        fr.g.steps.forEach(([, s, q], k) => { if (k > fr.k) return; for (let j = 0; j < q; j++) { const c = COLS[k % COLS.length]; ctx.fillStyle = VCS.rgba(c, k === fr.k ? 0.5 : 0.2); ctx.fillRect(ox + x * S + 1, oy + y * S + 1, s * S - 2, s * S - 2); if (s * S > 26) plot.label(ctx, String(s), ox + (x + s / 2) * S, oy + (y + s / 2) * S + 5, { size: 13, weight: 800, align: 'center', color: th.text }); if (horiz) x += s; else y += s; n++; } horiz ? (W -= q * s) : (H -= q * s); horiz = W >= H; });
        plot.label(ctx, '3780 × 1386', ox, 40, { size: 14, weight: 800, color: th.text });
        fr.g.steps.slice(0, fr.k + 1).forEach(([a, b, q, r], k) => plot.label(ctx, `${a} = ${q}·${b} + ${r}`, 50 + k * 185, 420, { size: 13, mono: true, weight: k === fr.k ? 800 : 400, color: COLS[k % COLS.length] }));
        head.innerHTML = `<span class="ht-pill">EUCLID</span><span class="ht-pill b">step ${fr.k + 1}</span>`;
      } else if (fr.kind === 'ext') {
        const rows = [['q', 'r', 's', 't']].concat(fr.e.rows.map(([r, s, t, q]) => [q === null ? '' : String(q), String(r), String(s), String(t)]));
        plot.table(ctx, 120, 60, rows, { colW: [80, 100, 100, 100], rowH: 44, head: true, fill: (r) => r === 3 ? VCS.rgba(GREEN, 0.25) : null });
        plot.label(ctx, 'invariant: r = 120·s + 17·t', 600, 110, { size: 16, weight: 800, color: PURPLE });
        plot.label(ctx, '1 = 120·1 + 17·(−7)', 600, 150, { size: 16, mono: true, color: th.text });
        plot.label(ctx, '−7 mod 120 = 113', 600, 190, { size: 16, mono: true, color: GREEN, weight: 800 });
        plot.label(ctx, 'check: 17 · 113 = 1921 = 16·120 + 1', 600, 230, { size: 14, mono: true, color: th.muted });
        head.innerHTML = '<span class="ht-pill">EXTENDED EUCLID</span><span class="ht-pill g">inverse 113</span>';
      } else if (fr.kind === 'pow') {
        const st = fr.pw.steps, L = st.length;
        plot.label(ctx, `exponent ${E} = ${fr.pw.bits}₂ (read from the right)`, 60, 50, { size: 16, weight: 800, color: th.text });
        st.forEach((s, k) => { const x = 60 + (L - 1 - k) * 110, on = k <= fr.k, c = s.bit ? GREEN : '#94a3b8'; ctx.fillStyle = VCS.rgba(c, on ? 0.45 : 0.08); ctx.fillRect(x, 80, 96, 56); plot.label(ctx, String(s.bit), x + 48, 117, { size: 24, weight: 800, mono: true, align: 'center', color: th.text }); plot.label(ctx, 'bit ' + k, x + 48, 154, { size: 11, mono: true, align: 'center', color: th.muted }); if (on) { plot.label(ctx, `x = ${s.sq}`, x + 48, 200, { size: 15, mono: true, align: 'center', color: PURPLE }); plot.label(ctx, `r = ${s.r}`, x + 48, 230, { size: 15, mono: true, weight: 800, align: 'center', color: s.bit ? GREEN : th.muted }); } if (k === fr.k) plot.label(ctx, '▲', x + 48, 260, { size: 16, align: 'center', color: AMBER }); });
        plot.label(ctx, 'x = 5^(2^k) mod 23 at bit k; r multiplies in the x of every 1-bit', 60, 320, { size: 14, color: th.muted });
        plot.label(ctx, `naive: ${E - 1} multiplications · here: about ${2 * L - 1}`, 60, 350, { size: 15, weight: 800, color: th.text });
        head.innerHTML = `<span class="ht-pill">SQUARE-AND-MULTIPLY</span><span class="ht-pill g">r = ${fr.pw.steps[fr.k].r}</span>`;
      } else if (fr.kind === 'sieve') {
        const crossedBy = {}; fr.sv.cross.slice(0, fr.k + 1).forEach(([p, c], k) => c.forEach(v => crossedBy[v] = k));
        const P = fr.sv.cross.map(c => c[0]);
        for (let v = 1; v <= 50; v++) { const r = Math.floor((v - 1) / 10), cc = (v - 1) % 10, x = 100 + cc * 80, y = 40 + r * 72, cb = crossedBy[v], prime = fr.k >= fr.sv.cross.length ? fr.sv.primes.includes(v) : P.slice(0, fr.k + 1).includes(v); const c = v === 1 ? '#94a3b8' : cb !== undefined ? COLS[cb] : prime ? GREEN : BLUE; ctx.fillStyle = VCS.rgba(c, cb !== undefined ? (cb === fr.k ? 0.4 : 0.15) : prime ? 0.45 : 0.08); ctx.fillRect(x, y, 72, 60); plot.label(ctx, String(v), x + 36, y + 38, { size: 18, weight: 800, mono: true, align: 'center', color: cb !== undefined ? th.muted : th.text }); if (cb !== undefined) plot.line(ctx, [[x + 10, y + 50], [x + 62, y + 10]], COLS[cb], 2); }
        head.innerHTML = `<span class="ht-pill">SIEVE ≤ 50</span>` + (fr.k < fr.sv.cross.length ? `<span class="ht-pill b">p = ${P[fr.k]}</span>` : `<span class="ht-pill g">${fr.sv.primes.length} primes</span>`);
      } else if (fr.kind === 'mr') {
        plot.label(ctx, 'n = 561 = 3 · 11 · 17 (a Carmichael number)', 60, 50, { size: 17, weight: 800, color: th.text });
        plot.label(ctx, 'Fermat, base 2:  2^560 mod 561 = 1  → passes (fooled)', 60, 100, { size: 16, mono: true, color: RED });
        plot.label(ctx, 'Miller–Rabin:  560 = 2⁴ · 35', 60, 150, { size: 16, mono: true, color: th.text });
        const seq = fr.mr.log[0].seq; seq.forEach((v, k) => { const x = 120 + k * 200; plot.circle(ctx, x, 250, 46, v === 1 ? RED : v === 67 ? AMBER : BLUE, { fill: th.surface, lw: 3 }); plot.label(ctx, String(v), x, 258, { size: 22, weight: 800, align: 'center', color: th.text }); plot.label(ctx, k ? `2^${35 * 2 ** k}` : '2^35', x, 320, { size: 13, mono: true, align: 'center', color: th.muted }); if (k) plot.arrow(ctx, x - 200, 250, x, 250, th.muted, { r1: 48, r2: 48, label: 'square' }); });
        plot.label(ctx, '67² ≡ 1 but 67 ≢ ±1 (mod 561): impossible for a prime → composite', 60, 390, { size: 15, weight: 800, color: GREEN });
        head.innerHTML = '<span class="ht-pill">PRIMALITY</span><span class="ht-pill r">composite</span>';
      } else {
        const ms = [4, 5, 7], rs = [1, 2, 3], w = 940 / 140;
        ms.forEach((m, k) => { const y = 70 + k * 90; plot.label(ctx, `≡ ${rs[k]} (mod ${m})`, 30, y - 10, { size: 13, weight: 800, color: k <= fr.k ? COLS[k] : th.muted }); for (let v = 0; v < 140; v++) { const ok = ms.slice(0, k + 1).every((mm, j) => v % mm === rs[j]); if (k <= fr.k && v % m === rs[k]) { ctx.fillStyle = VCS.rgba(COLS[k], ok ? 0.85 : 0.25); ctx.fillRect(30 + v * w, y, w - 1, 40); } } });
        for (let v = 0; v < 140; v += 20) plot.label(ctx, String(v), 30 + v * w, 345, { size: 11, mono: true, color: th.muted });
        if (fr.k === 2) plot.label(ctx, `x = ${fr.c.x}`, 30 + fr.c.x * w, 380, { size: 16, weight: 800, color: GREEN });
        head.innerHTML = `<span class="ht-pill">CRT</span><span class="ht-pill b">${fr.k + 1} of 3 congruences</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'exponent e in 5^e mod 23', 1, 255, 1, E, v => { E = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
