/* VisualCS simulation — interval heaps: a complete binary tree of [low, high] pairs nested inside their parents, built key by key, insert of a chosen key climbing the left or right ends (slider: key), delete-min and delete-max with every move and swap listed and changed nodes highlighted, from VCS.ads */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('interval-heaps', function (kit) {
    const D = VCS.ads, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Interval heaps');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706';
    let key = 1;
    const toTree = (H, i = 0) => i < H.length ? { k: H[i].join(','), idx: i, l: toTree(H, 2 * i + 1), r: toTree(H, 2 * i + 2) } : null;
    const diff = (A, B) => B.map((v, i) => !A[i] || A[i].join() !== v.join() ? i : -1).filter(i => i >= 0);
    const S = H => H.map(v => `[${v.join(',')}]`).join(' ');
    function build() {
      const f = [], H = D.ivBuild(D.IVSEQ);
      f.push({ s: 0, kind: 'h', H, ch: [0], t: `double-ended priority queue: min = ${H[0][0]} (left end of the root), max = ${H[0][1]} (right end)`, x: 'Both getMin and getMax are O(1).' });
      D.IVSEQ.forEach((k, j) => { const prev = D.ivBuild(D.IVSEQ.slice(0, j)), cur = D.ivBuild(D.IVSEQ.slice(0, j + 1)); f.push({ s: 1, kind: 'h', H: cur, ch: diff(prev, cur), t: `insert ${k} → ${S(cur)}`, x: 'Each node’s interval lies inside its parent’s; left ends form a min-heap, right ends a max-heap.' }); });
      const H1 = D.clone(H), l1 = D.ivInsert(H1, key);
      f.push({ s: 2, kind: 'h', H: H1, ch: diff(H, H1), log: l1, t: `insert ${key}: ${l1.join('; ')}`, x: key < H[0][0] ? 'Smaller than the min side: climbs the left ends.' : 'Climbs whichever side it violates, or fits in place.' });
      const H2 = D.clone(H), dm = D.ivDeleteMin(H2);
      f.push({ s: 3, kind: 'h', H: H2, ch: diff(H, H2), log: dm.log, t: `delete-min returns ${dm.min}: ${dm.log.join('; ')}`, x: 'Take the last element and sift it down the left ends, swapping with a right end when it overtakes it.' });
      const H3 = D.clone(H), dx = D.ivDeleteMax(H3);
      f.push({ s: 4, kind: 'h', H: H3, ch: diff(H, H3), log: dx.log, t: `delete-max returns ${dx.max}: ${dx.log.join('; ')}`, x: 'Symmetric: sift down the right ends.' });
      f.push({ s: 5, kind: 'h', H: H3, ch: [], t: `valid after every operation: ${[H, H1, H2, H3].map(D.ivValid).join(', ')}; height ⌈log₂(n/2)⌉, all operations O(log n)`, x: 'Alternatives: min-max heaps, deaps, twin heaps, or two heaps with cross links.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), w = fr.log ? 620 : 940;
      D.drawBin(ctx, toTree(fr.H), { x: 20, y: 40, w, h: 330 }, { r: 25, size: 11, text: n => n.k, sub: n => '#' + n.idx, color: n => fr.ch.includes(n.idx) ? (fr.s === 0 ? GREEN : RED) : BLUE, hl: n => fr.ch.includes(n.idx) });
      if (fr.log) D.drawLog(ctx, fr.log, fr.log.length - 1, 660, 80, { title: ['', '', `insert ${key}`, 'delete-min', 'delete-max'][fr.s], size: 12, hl: AMBER });
      const n = fr.H.reduce((s, v) => s + v.length, 0);
      plot.label(ctx, `n = ${n} · ${fr.H.length} nodes · red = changed`, 20, 420, { size: 12, color: th.muted });
      head.innerHTML = `<span class="ht-pill">${['DEPQ', 'BUILD', 'INSERT', 'DELETE-MIN', 'DELETE-MAX', 'VALID'][fr.s]}</span><span class="ht-pill b">min ${fr.H[0][0]}</span><span class="ht-pill g">max ${fr.H[0][fr.H[0].length - 1]}</span>`;
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'insert key', 0, 40, 1, key, v => { key = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
