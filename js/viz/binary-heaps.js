/* VisualCS simulation — binary heaps: a complete tree stored in an array (children 2i+1, 2i+2), bottom-up building parent by parent, sift-up after an insert, sift-down after extract-min, build-versus-insert swap counts on 1 000 random and reverse-sorted numbers, and top-5 of a stream with a size-5 min-heap (slider: value inserted), from VCS.core */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('binary-heaps', function (kit) {
    const C = VCS.core, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const cv = plot.canvas(kit.stage, 1000, 440, 'Binary heap');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed';
    const A = [9, 4, 7, 1, 8, 2, 6, 3, 5];
    let ins = 0;
    const big = C.rand(1000, 100000), rs = [...Array(1000).keys()].reverse();
    const cmp = { B: C.buildHeap(big), I: C.buildByInsert(big), Br: C.buildHeap(rs), Ir: C.buildByInsert(rs) };
    const stream = C.rand(50, 1000), tk = C.topK(stream, 5);
    /* tree layout for index i inside a box starting at x0 of width W */
    const pos = (i, x0 = 40, W = 600) => { const d = Math.floor(Math.log2(i + 1)), p = i + 1 - (1 << d); return [x0 + (p + 0.5) * W / (1 << d), 50 + d * 78]; };
    function tree(ctx, th, h, o = {}) {
      h.forEach((_, i) => { if (i) { const [x1, y1] = pos((i - 1) >> 1), [x2, y2] = pos(i); plot.line(ctx, [[x1, y1], [x2, y2]], (o.edge && o.edge(i)) || th.muted, (o.edge && o.edge(i)) ? 3.5 : 1.5); } });
      h.forEach((v, i) => { const [x, y] = pos(i), c = (o.col && o.col(i)) || BLUE; plot.circle(ctx, x, y, 22, c, { fill: VCS.rgba(c, o.col && o.col(i) ? 0.45 : 0.14), lw: 2 }); plot.label(ctx, String(v), x, y + 6, { size: 16, weight: 800, align: 'center', color: th.text }); plot.label(ctx, String(i), x + 26, y - 16, { size: 10, mono: true, color: th.muted }); });
    }
    function arr(ctx, th, h, y, o = {}) {
      plot.label(ctx, 'array', 680, y - 8, { size: 12, weight: 800, color: th.muted });
      h.forEach((v, i) => { const x = 680 + (i % 6) * 50, yy = y + Math.floor(i / 6) * 64, c = o.col && o.col(i); ctx.fillStyle = c ? VCS.rgba(c, 0.35) : 'transparent'; ctx.fillRect(x, yy, 44, 38); ctx.strokeStyle = c || th.muted; ctx.lineWidth = 1.4; ctx.strokeRect(x, yy, 44, 38); plot.label(ctx, String(v), x + 22, yy + 25, { size: 15, weight: 800, mono: true, align: 'center', color: th.text }); plot.label(ctx, String(i), x + 22, yy + 52, { size: 10, mono: true, align: 'center', color: th.muted }); });
    }
    /* replay a list of swaps from a starting array, one state per swap */
    const replay = (h0, swaps) => { const out = [h0.slice()]; let h = h0.slice(); swaps.forEach(([a, b]) => { h = h.slice(); [h[a], h[b]] = [h[b], h[a]]; out.push(h); }); return out; };
    function build() {
      const f = [], b = C.buildHeap(A);
      f.push({ s: 0, kind: 'heap', h: A, hl: [1], t: 'array [9, 4, 7, 1, 8, 2, 6, 3, 5] read as a complete tree: parent of i = ⌊(i − 1)/2⌋, children 2i + 1 and 2i + 2 (index 1 → 3 and 4)', x: 'Filling levels left to right means no gaps, so positions replace pointers.' });
      let h = A.slice();
      for (let i = (A.length >> 1) - 1; i >= 0; i--) { const h0 = h.slice(), r = C.siftDown(h, i), states = replay(h0, r.swaps); /* siftDown works in place, so replay from the copy */ h = states[states.length - 1]; f.push({ s: 1, kind: 'heap', h, hl: [i], path: r.swaps.map(s => s[1]), t: `sift down index ${i}: ${r.swaps.length ? `${states[0][i]} sinks with ${r.swaps.length} swap${r.swaps.length > 1 ? 's' : ''}` : `${states[0][i]} is already ≤ its children`} → [${h.join(', ')}]`, x: 'Leaves are already heaps; fixing parents from the bottom up costs O(n) in total.' }); }
      f[f.length - 1].t += ` · total ${b.swaps} swaps, ${b.cmp} comparisons`;
      const p = C.heapPush(b.h, ins), st = replay(b.h.concat([ins]), p.swaps);
      st.forEach((s, j) => f.push({ s: 2, kind: 'heap', h: s, hl: [j ? p.swaps[j - 1][0] : b.h.length], t: j ? `${ins} is smaller than its parent → swap (${j} of ${p.swaps.length})` : `insert ${ins}: append at index ${b.h.length}, then sift up`, x: 'Sift-up climbs at most the height, ⌊log₂ n⌋ levels.' }));
      if (!p.swaps.length) f[f.length - 1].t += ' → parent is smaller: no swaps';
      const q = C.heapPop(b.h), st2 = replay([b.h[b.h.length - 1]].concat(b.h.slice(1, -1)), q.swaps);
      f.push({ s: 3, kind: 'heap', h: b.h, hl: [0, b.h.length - 1], t: `extract-min: remove the root ${q.top}; move the last item ${b.h[b.h.length - 1]} to the root`, x: 'Taking the last item keeps the tree complete.' });
      st2.forEach((s, j) => f.push({ s: 3, kind: 'heap', h: s, hl: [j ? q.swaps[j - 1][1] : 0], t: j ? `swap with the smaller child (${j} of ${q.swaps.length})` : 'sift down from the root', x: 'Always swap with the smaller child, so the new parent is ≤ both children.' }));
      f[f.length - 1].t += ` → [${q.h.join(', ')}] (heap: ${C.isHeap(q.h) ? 'valid' : 'broken'})`;
      f.push({ s: 4, kind: 'bars', t: `1 000 random numbers: build ${cmp.B.swaps} swaps vs inserts ${cmp.I.swaps} · reverse-sorted 999 … 0: build ${cmp.Br.swaps} vs inserts ${cmp.Ir.swaps}`, x: 'Most nodes sit near the bottom and sift down little; inserts climb the whole height when items arrive in bad order.' });
      f.push({ s: 5, kind: 'topk', t: `top 5 of 50 numbers: [${tk.top.join(', ')}] using ${tk.ops} heap operations (min-heap of size 5: the root is the weakest of the current top 5)`, x: 'A new number only enters if it beats the root; cost O(n log k) and only k items in memory.', end: true });
      return f;
    }
    function render(i, fr) {
      cv.clear(); const ctx = cv.ctx, th = plot.theme();
      if (fr.kind === 'heap') {
        const hl = new Set(fr.hl || []), kids = fr.s === 0 ? new Set([3, 4]) : new Set();
        tree(ctx, th, fr.h, { col: j => hl.has(j) ? AMBER : kids.has(j) ? PURPLE : null, edge: j => fr.s === 0 && kids.has(j) ? PURPLE : null });
        arr(ctx, th, fr.h, 80, { col: j => hl.has(j) ? AMBER : kids.has(j) ? PURPLE : null });
        const ok = C.isHeap(fr.h);
        plot.label(ctx, ok ? '✓ heap property holds' : 'heap property not yet restored', 680, 260, { size: 13, weight: 800, color: ok ? GREEN : RED });
        head.innerHTML = `<span class="ht-pill">${['LAYOUT', 'BUILD', 'INSERT', 'EXTRACT-MIN'][fr.s]}</span><span class="ht-pill ${ok ? 'g' : 'r'}">${ok ? 'heap' : 'not a heap'}</span>`;
      } else if (fr.kind === 'bars') {
        const rows = [['random · build', cmp.B.swaps, BLUE], ['random · inserts', cmp.I.swaps, AMBER], ['reverse · build', cmp.Br.swaps, BLUE], ['reverse · inserts', cmp.Ir.swaps, AMBER]], mx = Math.max(...rows.map(r => r[1]));
        rows.forEach(([n, v, c], j) => { const y = 70 + j * 80; plot.label(ctx, n, 230, y + 26, { size: 14, align: 'right', weight: 700, color: th.text }); ctx.fillStyle = VCS.rgba(c, 0.6); ctx.fillRect(250, y, v / mx * 600, 40); plot.label(ctx, v.toLocaleString('en') + ' swaps', 260 + v / mx * 600, y + 26, { size: 13, mono: true, color: th.text }); });
        plot.label(ctx, 'bottom-up build is O(n); n inserts are O(n log n) in the worst case', 250, 420, { size: 13, weight: 800, color: GREEN });
        head.innerHTML = '<span class="ht-pill">BUILD VS INSERT</span><span class="ht-pill b">n = 1 000</span>';
      } else {
        plot.label(ctx, 'stream (50 numbers)', 40, 36, { size: 12, weight: 800, color: th.muted });
        stream.forEach((v, j) => { const x = 40 + (j % 25) * 37, y = 46 + Math.floor(j / 25) * 34, top = tk.top.includes(v); ctx.fillStyle = top ? VCS.rgba(GREEN, 0.4) : 'transparent'; ctx.fillRect(x, y, 34, 28); ctx.strokeStyle = top ? GREEN : th.muted; ctx.lineWidth = 1; ctx.strokeRect(x, y, 34, 28); plot.label(ctx, String(v), x + 17, y + 19, { size: 10.5, mono: true, align: 'center', color: th.text }); });
        const h = []; let hh = []; stream.forEach(v => { if (hh.length < 5) hh = C.heapPush(hh, v).h; else if (v > hh[0]) { hh[0] = v; C.siftDown(hh, 0); } }); h.push(...hh);
        h.forEach((v, j) => { const d = Math.floor(Math.log2(j + 1)), p = j + 1 - (1 << d), x = 300 + (p + 0.5) * 400 / (1 << d), y = 180 + d * 80; if (j) { const q = (j - 1) >> 1, dq = Math.floor(Math.log2(q + 1)), pq = q + 1 - (1 << dq); plot.line(ctx, [[300 + (pq + 0.5) * 400 / (1 << dq), 180 + dq * 80], [x, y]], th.muted, 1.5); } });
        h.forEach((v, j) => { const d = Math.floor(Math.log2(j + 1)), p = j + 1 - (1 << d), x = 300 + (p + 0.5) * 400 / (1 << d), y = 180 + d * 80; plot.circle(ctx, x, y, 24, j ? GREEN : AMBER, { fill: VCS.rgba(j ? GREEN : AMBER, 0.3), lw: 2 }); plot.label(ctx, String(v), x, y + 6, { size: 15, weight: 800, align: 'center', color: th.text }); });
        plot.label(ctx, `root ${h[0]} = smallest of the top 5`, 40, 200, { size: 13, weight: 800, color: AMBER }); plot.label(ctx, 'a new number enters only if it beats the root', 40, 222, { size: 12, color: th.muted });
        head.innerHTML = `<span class="ht-pill">TOP-K</span><span class="ht-pill g">${tk.ops} heap ops</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'value to insert', 0, 10, 1, ins, v => { ins = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
