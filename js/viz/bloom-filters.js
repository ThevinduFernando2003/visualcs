/* VisualCS simulation — Bloom filters: a 32-bit array with 3 hash functions, words inserted bit by bit, queries rejected at a 0 bit, a false positive whose bits were all set by others, the false-positive rate plotted against k for a chosen number of bits per key (sliders: bits per key, k), and reads routed through a differential file, from VCS.ads */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('bloom-filters', function (kit) {
    const D = VCS.ads, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Bloom filters');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#94a3b8';
    const M = 32, K = 3;
    let bpk = 10, kk = 7;
    function build() {
      const f = [], W = D.WORDS, full = D.bloom(W, M, K);
      f.push({ s: 0, kind: 'bits', bits: new Array(M).fill(0), t: `m = ${M} bits, all 0; k = ${K} hash functions map any word to ${K} positions`, x: 'Only bits are stored, never the words.' });
      W.forEach((w, j) => { const bits = D.bloom(W.slice(0, j + 1), M, K); f.push({ s: 1, kind: 'bits', bits, word: w, pos: D.bHashes(w, M, K), col: GREEN, t: `insert “${w}” → set bits ${D.bHashes(w, M, K).join(', ')}  (${bits.filter(Boolean).length} of ${M} set)`, x: 'A bit already 1 stays 1.' }); });
      const top = D.bHashes('top', M, K), tea = D.bHashes('tea', M, K);
      f.push({ s: 2, kind: 'bits', bits: full, word: 'top', pos: top, col: RED, t: `query “top” → bits ${top.join(', ')}: bit ${top.find(p => !full[p])} is 0 → definitely not in the set`, x: 'One 0 bit is proof of absence: no false negatives.' });
      f.push({ s: 2, kind: 'bits', bits: full, word: 'tea', pos: tea, col: GREEN, t: `query “tea” → bits ${tea.join(', ')} all 1 → maybe (and it really is a member)`, x: 'Members always pass.' });
      const dog = D.bHashes('dog', M, K);
      f.push({ s: 3, kind: 'bits', bits: full, word: 'dog', pos: dog, col: AMBER, t: `query “dog” → bits ${dog.join(', ')} all 1 → maybe, yet “dog” was never inserted: a false positive`, x: `Predicted rate (1 − e^(−kn/m))^k = ${D.fpRate(M, W.length, K).toFixed(3)}.` });
      f.push({ s: 4, kind: 'plot', t: `m/n = ${bpk}, k = ${kk}: p = ${D.fpRate(bpk, 1, kk).toExponential(2)}; best k = ${D.optK(bpk, 1).toFixed(2)} gives p = ${D.fpRate(bpk, 1, Math.max(1, Math.round(D.optK(bpk, 1)))).toExponential(2)}`, x: 'Too few hashes test too little; too many fill the array.' });
      f.push({ s: 5, kind: 'diff', t: `differential file: of 1000 reads, 50 hit changed records; the filter sends ${50 + Math.round(950 * D.fpRate(bpk, 1, kk))} to the diff file instead of all 1000`, x: 'A “no” goes straight to the main file; only “maybe” searches the diff file.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'bits') {
        const x0 = 36, cw = 29, y0 = 200;
        fr.bits.forEach((b, j) => { const hit = fr.pos && fr.pos.includes(j); ctx.fillStyle = b ? VCS.rgba(hit ? fr.col : BLUE, hit ? 0.55 : 0.3) : hit ? VCS.rgba(RED, 0.2) : th.surface; ctx.fillRect(x0 + j * cw, y0, cw, 44); ctx.strokeStyle = hit ? fr.col : th.axis; ctx.lineWidth = hit ? 3 : 1; ctx.strokeRect(x0 + j * cw, y0, cw, 44); plot.label(ctx, String(b), x0 + j * cw + cw / 2, y0 + 28, { size: 15, weight: 800, align: 'center', mono: true, color: b ? th.text : th.muted }); plot.label(ctx, String(j), x0 + j * cw + cw / 2, y0 + 64, { size: 10, align: 'center', color: th.muted }); });
        if (fr.word) { const wx = 500; plot.label(ctx, `“${fr.word}”`, wx, 70, { size: 22, weight: 800, align: 'center', color: fr.col }); fr.pos.forEach((p, j) => plot.arrow(ctx, wx + (j - 1) * 40, 90, x0 + p * cw + cw / 2, y0 - 6, fr.col, { w: 2 })); plot.label(ctx, `h₁ h₂ h₃`, wx, 125, { size: 12, align: 'center', color: th.muted }); }
        plot.label(ctx, `${fr.bits.filter(Boolean).length} / ${M} bits set`, x0, 320, { size: 15, weight: 800, color: th.text });
        head.innerHTML = `<span class="ht-pill">${['STRUCTURE', 'INSERT', 'QUERY', 'FALSE POSITIVE'][fr.s]}</span><span class="ht-pill b">m = ${M}, k = ${K}</span>${fr.word ? `<span class="ht-pill g">${fr.word}</span>` : ''}`;
      } else if (fr.kind === 'plot') {
        const X = k => 90 + (k - 1) * 55, lp = p => Math.log10(Math.max(p, 1e-9)), Y = p => 60 + (-lp(p)) * 300 / 6;
        for (let e = 0; e <= 6; e++) { plot.line(ctx, [[90, 60 + e * 50], [915, 60 + e * 50]], th.grid, 1); plot.label(ctx, `1e−${e}`, 80, 64 + e * 50, { size: 11, align: 'right', color: th.muted }); }
        for (let k = 1; k <= 16; k++) plot.label(ctx, String(k), X(k), 385, { size: 11, align: 'center', color: th.muted });
        plot.label(ctx, 'k (hash functions)', 500, 410, { size: 12, align: 'center', color: th.muted });
        const pts = []; for (let k = 1; k <= 16; k += 0.25) pts.push([X(k), Y(D.fpRate(bpk, 1, k))]); plot.line(ctx, pts, BLUE, 2.5);
        const ko = D.optK(bpk, 1); if (ko <= 16) { plot.line(ctx, [[X(ko), 60], [X(ko), 360]], GREEN, 1.5); plot.label(ctx, `k* = ${ko.toFixed(2)}`, X(ko) + 6, 80, { size: 13, weight: 800, color: GREEN }); }
        plot.circle(ctx, X(kk), Y(D.fpRate(bpk, 1, kk)), 7, RED, { fill: RED });
        plot.label(ctx, `p(k=${kk}) = ${D.fpRate(bpk, 1, kk).toExponential(2)}`, X(kk) + 12, Y(D.fpRate(bpk, 1, kk)) - 10, { size: 13, weight: 800, color: RED, bg: th.surface });
        head.innerHTML = `<span class="ht-pill">DESIGN</span><span class="ht-pill b">${bpk} bits/key</span><span class="ht-pill g">k* = ${ko.toFixed(1)}</span>`;
      } else {
        const p = D.fpRate(bpk, 1, kk), fp = Math.round(950 * p), box = (x, y, w, t, s, c) => { ctx.fillStyle = VCS.rgba(c, 0.14); ctx.fillRect(x, y, w, 64); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, 64); plot.label(ctx, t, x + w / 2, y + 28, { size: 15, weight: 800, align: 'center', color: c }); plot.label(ctx, s, x + w / 2, y + 50, { size: 12, align: 'center', color: th.text }); };
        box(30, 170, 150, '1000 reads', 'key x', SLATE); box(250, 170, 190, 'Bloom filter', `${bpk} bits/key, k = ${kk}`, BLUE);
        box(520, 50, 220, `No: ${950 - fp}`, 'read main file only', GREEN); box(520, 290, 220, `Maybe: ${50 + fp}`, 'search diff file first', AMBER); box(800, 290, 180, `False alarms: ${fp}`, 'then main file', RED);
        plot.arrow(ctx, 180, 202, 248, 202, th.muted, { w: 2 }); plot.arrow(ctx, 440, 190, 518, 90, GREEN, { w: 2 }); plot.arrow(ctx, 440, 215, 518, 320, AMBER, { w: 2 }); plot.arrow(ctx, 740, 322, 798, 322, RED, { w: 2 });
        plot.label(ctx, 'naive: every read searches the diff file (1000)', 520, 200, { size: 13, color: th.muted });
        head.innerHTML = `<span class="ht-pill">DIFFERENTIAL FILE</span><span class="ht-pill b">${50 + fp} diff searches</span><span class="ht-pill g">vs 1000</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'bits per key m/n', 2, 20, 1, bpk, v => { bpk = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    kit.slider(ctrl, 'hash functions k', 1, 12, 1, kk, v => { kk = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
