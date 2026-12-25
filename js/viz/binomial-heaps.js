/* VisualCS simulation — binomial heaps: the shapes B0…B3, a heap as a forest with one tree per degree matching the binary digits of n, lazy inserts as single-node trees (slider: how many keys), remove-min, and the pairwise-combine consolidation replayed slot by slot, then a cheap second remove-min, from VCS.ads */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('binomial-heaps', function (kit) {
    const D = VCS.ads, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Binomial heaps');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', PURPLE = '#7c3aed';
    let n = D.BSEQ.length;
    const Bk = (k, base) => { if (!k) return { k: base, c: [] }; const a = Bk(k - 1, base), b = Bk(k - 1, base + (1 << (k - 1))); a.c.push(b); return a; };
    function build() {
      const f = [], keys = D.BSEQ.slice(0, n), H = D.binomialBuild(keys), r = D.binomialRemoveMin(H), mi = H.reduce((b, x, j) => x.k < H[b].k ? j : b, 0);
      f.push({ s: 0, kind: 'shapes', trees: [0, 1, 2, 3].map(k => Bk(k, 1)), t: 'B_k = two B_(k−1) linked: 2^k nodes, root degree k, depth k, C(k, d) nodes at depth d', x: 'Each tree is built by making one B_(k−1) the newest child of another.' });
      f.push({ s: 1, kind: 'forest', trees: r.roots, t: `a binomial heap with ${n - 1} keys = trees ${r.roots.map(t => 'B' + t.c.length).join(' + ')}; ${n - 1} = ${(n - 1).toString(2)}₂`, x: 'One tree per 1-bit of n; the min is one of the roots.' });
      keys.forEach((k, j) => f.push({ s: 2, kind: 'forest', trees: D.binomialBuild(keys.slice(0, j + 1)), hl: k, t: `lazy insert ${k}: add a one-node tree to the root list (O(1))`, x: 'Lazy meld just concatenates root lists.' }));
      f.push({ s: 3, kind: 'forest', trees: H, hl: H[mi].k, red: true, t: `remove-min: the minimum root is ${H[mi].k}; delete it — its ${H[mi].c.length} children join the root list`, x: 'Now all deferred work is paid by consolidating.' });
      const ct = D.consolidateTrace(H.filter((_, j) => j !== mi), D.bLink);
      ct.steps.forEach((st, j) => f.push({ s: 4, kind: 'forest', trees: st.trees, hl: st.hl, combine: st.combine, t: `${st.msg}  (${ct.steps.slice(0, j + 1).filter(x => x.combine).length} combines so far)`, x: 'A table indexed by degree: equal degrees are linked, the larger root becoming a child.' }));
      const r2 = D.binomialRemoveMin(r.roots);
      f.push({ s: 5, kind: 'forest', trees: r2.roots, t: `second remove-min removes ${r2.min}: ${r2.log.length - 1} combines → ${r2.roots.map(t => 'B' + t.c.length).join(' + ')}; max degree ≤ log₂ n = ${Math.log2(n).toFixed(2)}`, x: 'Insert O(1) amortized; remove-min O(log n) amortized.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      const L = D.drawForest(ctx, fr.trees, { x: 30, y: 70, w: 940, h: 300 }, { r: fr.trees.length > 9 ? 15 : 17, maxDy: 62, color: n => n.k === fr.hl ? (fr.red ? RED : fr.combine ? PURPLE : GREEN) : BLUE, hl: n => n.k === fr.hl });
      L.forEach((nodes, j) => { const q = nodes[0]; plot.label(ctx, `B${fr.trees[j].c.length}`, q.px, q.py - 26, { size: 13, weight: 800, align: 'center', color: th.muted }); });
      const cnt = fr.trees.reduce((s, t) => s + D.bCount(t), 0);
      head.innerHTML = `<span class="ht-pill">${['SHAPES', 'FOREST', 'LAZY INSERT', 'REMOVE-MIN', 'COMBINE', 'AGAIN'][fr.s]}</span><span class="ht-pill b">${fr.trees.length} trees</span><span class="ht-pill g">${cnt} nodes</span>`;
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'keys inserted', 4, D.BSEQ.length, 1, n, v => { n = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
