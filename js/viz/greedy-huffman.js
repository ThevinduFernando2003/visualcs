/* VisualCS simulation — greedy algorithms: meetings taken by earliest finish on a timeline, greedy versus optimal change with coins {1, 3, 4}, fractional and 0/1 knapsack, Huffman merges drawn as a shrinking forest, and the final prefix code encoding a word (slider: amount of change), from VCS.tq */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('greedy-huffman', function (kit) {
    const Q = VCS.tq, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const cv = plot.canvas(kit.stage, 1000, 440, 'Greedy and Huffman');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed';
    const IV = Q.activities, COINS = [1, 3, 4];
    let amt = 6;
    /* replay Huffman with the same tie rule as the engine, keeping the forest after each merge */
    function forests() { let id = 0, pq = Q.FREQ.map(([s, f]) => ({ s, f, id: id++ })); const out = [pq.slice()]; while (pq.length > 1) { pq.sort((a, b) => a.f - b.f || a.id - b.id); const a = pq.shift(), b = pq.shift(); pq.push({ s: a.s + b.s, f: a.f + b.f, l: a, r: b, id: id++ }); out.push(pq.slice()); } return out; }
    const leaves = t => t.l ? leaves(t.l) + leaves(t.r) : 1;
    function tree(ctx, th, t, x0, w, y, hl) {
      const me = [x0 + w / 2, y];
      if (t.l) { const lw = w * leaves(t.l) / leaves(t), kids = [[t.l, x0, lw, '0'], [t.r, x0 + lw, w - lw, '1']]; kids.forEach(([k, kx, kw, bit]) => { const c = [kx + kw / 2, y + 62]; plot.line(ctx, [me, c], th.muted, 1.8); plot.label(ctx, bit, (me[0] + c[0]) / 2 + (bit === '0' ? -8 : 8), (me[1] + c[1]) / 2, { size: 12, weight: 800, align: 'center', color: PURPLE, bg: th.surface }); tree(ctx, th, k, kx, kw, y + 62, hl); }); }
      const leaf = !t.l, c = hl && hl.includes(t) ? AMBER : leaf ? BLUE : '#64748b';
      plot.circle(ctx, me[0], me[1], 20, c, { fill: th.surface, lw: 2.5 }); plot.circle(ctx, me[0], me[1], 20, c, { fill: VCS.rgba(c, 0.25), lw: 2.5 });
      plot.label(ctx, leaf ? `${t.s}` : String(t.f), me[0], me[1] + 5, { size: 13, weight: 800, align: 'center', color: th.text });
      if (leaf) plot.label(ctx, String(t.f), me[0], me[1] + 36, { size: 11, mono: true, align: 'center', color: th.muted });
    }
    function build() {
      const f = [], ord = IV.map((_, i) => i).sort((a, b) => IV[a][1] - IV[b][1] || a - b), pick = []; let end = -Infinity;
      ord.forEach((i, k) => { const ok = IV[i][0] >= end; if (ok) { pick.push(i); end = IV[i][1]; } f.push({ s: 0, kind: 'iv', k, i, ok, pick: pick.slice(), ord, t: `[${IV[i][0]}, ${IV[i][1]}) ${ok ? 'starts after ' + (pick.length > 1 ? IV[pick[pick.length - 2]][1] : 'nothing') + ' → take it' : 'overlaps the last taken meeting → skip'}` + (k === ord.length - 1 ? ` · ${pick.length} meetings` : ''), x: 'Earliest finish leaves the most room for the rest.' }); });
      const cg = Q.coinGreedy(COINS, amt), cd = Q.coinDP(COINS, amt);
      f.push({ s: 1, kind: 'coin', cg, cd, t: `${amt}: greedy ${cg.join(' + ')} (${cg.length} coin${cg.length > 1 ? 's' : ''}) · optimal ${cd.join(' + ')} (${cd.length})` + (cg.length > cd.length ? ' → greedy loses' : ' → greedy happens to be optimal here'), x: 'Largest-coin-first is only safe for canonical coin systems.' });
      const fr = Q.fractional(Q.ITEMS, 50);
      f.push({ s: 2, kind: 'knap', fr, t: `by value per kg: tent 6, stove 5, camera 4 → take tent, stove, ⅔ of camera = ${fr.val}`, x: 'With divisible items, the densest kilogram is always the best next kilogram.' });
      f.push({ s: 3, kind: 'k01', t: `no splitting: greedy by density takes tent + stove = ${Q.greedy01(Q.ITEMS, 50)}; best is stove + camera = ${Q.knap01(Q.ITEMS, 50)}`, x: '0/1 knapsack needs dynamic programming.' });
      const fo = forests(), h = Q.huffman(Q.FREQ);
      fo.slice(1).forEach((F, k) => { const m = h.merges[k]; f.push({ s: 4, kind: 'huff', F, k, t: `merge ${k + 1}: the two lightest, ${m[0]} (${m[1]}) and ${m[2]} (${m[3]}) → ${m[4]}`, x: 'Rare symbols sink deepest, so they get the longest codes.' }); });
      const word = Q.encode(h.code, 'face');
      f.push({ s: 5, kind: 'code', h, word, t: `codes ${Object.entries(h.code).map(([s, c]) => s + ' ' + c).join(', ')} · “face” = ${word} (${word.length} bits vs 12 fixed) · total ${h.total} vs ${h.fixed} bits`, x: 'Prefix-free: no code is the start of another, so the bit stream decodes uniquely.', end: true });
      return f;
    }
    function render(i, fr) {
      cv.clear(); const ctx = cv.ctx, th = plot.theme();
      if (fr.kind === 'iv') {
        const X = t => 80 + t * 54;
        for (let t = 0; t <= 16; t += 2) plot.label(ctx, String(t), X(t), 425, { size: 11, mono: true, align: 'center', color: th.muted });
        fr.ord.forEach((i, r) => { const y = 30 + r * 34, taken = fr.pick.includes(i), seen = r <= fr.k, c = taken ? GREEN : r === fr.k && !fr.ok ? RED : seen ? '#94a3b8' : BLUE; ctx.fillStyle = VCS.rgba(c, seen ? 0.55 : 0.18); ctx.fillRect(X(IV[i][0]), y, X(IV[i][1]) - X(IV[i][0]) - 2, 26); plot.label(ctx, `[${IV[i][0]}, ${IV[i][1]})`, X(IV[i][1]) + 6, y + 18, { size: 11, mono: true, color: th.muted }); if (r === fr.k) plot.label(ctx, '◀', 60, y + 19, { size: 14, color: AMBER }); });
        head.innerHTML = `<span class="ht-pill">EARLIEST FINISH</span><span class="ht-pill g">${fr.pick.length} taken</span>`;
      } else if (fr.kind === 'coin') {
        [['greedy (largest first)', fr.cg, fr.cg.length > fr.cd.length ? RED : GREEN], ['optimal (DP)', fr.cd, GREEN]].forEach(([nm, cs, c], j) => { const y = 90 + j * 150; plot.label(ctx, nm, 60, y - 16, { size: 15, weight: 800, color: c }); cs.forEach((v, k) => { plot.circle(ctx, 90 + k * 76, y + 36, 32, c, { fill: VCS.rgba(c, 0.25), lw: 3 }); plot.label(ctx, String(v), 90 + k * 76, y + 44, { size: 22, weight: 800, align: 'center', color: th.text }); }); });
        head.innerHTML = `<span class="ht-pill">COINS {1, 3, 4}</span><span class="ht-pill ${fr.cg.length > fr.cd.length ? 'r' : 'g'}">${fr.cg.length} vs ${fr.cd.length}</span>`;
      } else if (fr.kind === 'knap' || fr.kind === 'k01') {
        const items = Q.ITEMS, cols = [BLUE, AMBER, PURPLE], take = fr.kind === 'knap' ? fr.fr.take.map(([i, q]) => [i, q]) : [[0, 1], [1, 1]], opt = [[1, 1], [2, 1]];
        const bag = (x, list, title) => { plot.label(ctx, title, x, 50, { size: 14, weight: 800, color: th.text }); ctx.strokeStyle = th.muted; ctx.lineWidth = 2; ctx.strokeRect(x, 70, 120, 50 * 6.8); let y = 70 + 340; let v = 0; list.forEach(([i, q]) => { const h = items[i][1] * q * 6.8; y -= h; ctx.fillStyle = VCS.rgba(cols[i], 0.55); ctx.fillRect(x + 2, y, 116, h - 2); plot.label(ctx, `${items[i][0]}${q < 1 ? ' ×' + q.toFixed(2) : ''}`, x + 60, y + h / 2 + 5, { size: 12, weight: 800, align: 'center', color: th.text }); v += items[i][2] * q; }); plot.label(ctx, `value ${Math.round(v)}`, x + 60, 432, { size: 14, weight: 800, align: 'center', color: GREEN }); };
        if (fr.kind === 'knap') bag(120, take, 'fractional, W = 50'); else { bag(120, take, 'greedy 0/1'); bag(320, opt, 'optimal 0/1'); }
        plot.table(ctx, 560, 70, [['item', 'kg', 'value', 'value/kg']].concat(items.map(([n, w, v]) => [n, String(w), String(v), String(v / w)])), { colW: [90, 60, 70, 90], rowH: 30, head: true });
        head.innerHTML = `<span class="ht-pill">${fr.kind === 'knap' ? 'FRACTIONAL' : '0/1'} KNAPSACK</span>`;
      } else if (fr.kind === 'huff') {
        const F = fr.F.slice().sort((a, b) => a.id - b.id), tot = F.reduce((s, t) => s + leaves(t), 0); let x = 30;
        const newest = F.reduce((a, b) => (a.id > b.id ? a : b));
        F.forEach(t => { const w = 940 * leaves(t) / tot; tree(ctx, th, t, x, w, 50, [newest]); x += w; });
        head.innerHTML = `<span class="ht-pill">HUFFMAN</span><span class="ht-pill b">${F.length} tree${F.length > 1 ? 's' : ''}</span>`;
      } else {
        tree(ctx, th, fr.h.root, 30, 560, 40, []);
        plot.table(ctx, 640, 40, [['sym', 'freq', 'code', 'bits']].concat(Q.FREQ.map(([s, f]) => [s, String(f), fr.h.code[s], String(f * fr.h.code[s].length)])), { colW: [50, 60, 80, 60], rowH: 28, head: true });
        plot.label(ctx, `“face” → ${fr.word}`, 640, 270, { size: 15, weight: 800, mono: true, color: GREEN });
        plot.label(ctx, `${fr.h.total} bits vs ${fr.h.fixed} (3-bit codes)`, 640, 300, { size: 14, weight: 800, color: th.text });
        head.innerHTML = `<span class="ht-pill">PREFIX CODE</span><span class="ht-pill g">${fr.h.avg.toFixed(2)} bits/char</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'amount of change (coins 1, 3, 4)', 1, 20, 1, amt, v => { amt = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
