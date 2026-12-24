/* VisualCS simulation — splay trees: a chain built by sorted insertion (slider n), then a search for the deepest key replayed one splay step at a time (zig-zig folds the chain), a repeat search, an insertion and a deletion via join, from VCS.splay */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('splay-trees', function (kit) {
    const S = VCS.splay, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Splaying the accessed node to the root');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', AMBER = '#d97706', GREEN = '#16a34a';
    let n = 11;
    const clone = x => x ? { key: x.key, l: clone(x.l), r: clone(x.r) } : null;
    function build() {
      const T = S.chain(n), f = [];
      const step = (s, x) => (msg, focus) => f.push({ s, root: clone(T.root), focus, t: msg, x, rot: T.rot });
      f.push({ s: 0, root: clone(T.root), focus: 1, t: `Inserting 1…${n} in order leaves a chain: key 1 is at depth ${n - 1}`, x: 'Each insert splays the new maximum to the root, so the previous keys hang down the left. No balance information is stored.', rot: T.rot });
      T.find(1, step(2, 'Same-side grandchild: rotate the parent about the grandparent first, then x about the parent. Each zig-zig roughly halves the depth of the nodes on the path.'));
      f[f.length - 1].t += ` — height now ${S.height(T.root)}`;
      T.find(1, step(1, 'The key is already the root: the second search costs one visit and no rotations (temporal locality).'));
      f.push({ s: 1, root: clone(T.root), focus: 1, t: 'Search 1 again: it is the root — cost 1', x: 'Recently used keys stay at the top.', rot: T.rot });
      const mid = Math.ceil(n / 2) + 0.5;
      T.insert(mid, step(4, 'Insert as in a BST, then splay the new node to the root with the same three cases.'));
      T.remove(mid, step(4, 'Delete: splay x to the root, remove it, then join the two subtrees by splaying the left tree’s maximum.'));
      const last = f[f.length - 1]; last.s = 5; last.end = true; last.x += ` Total rotations so far: ${T.rot}; any m operations cost O(m lg n).`;
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      const pos = new Map(); let idx = 0, maxd = 0; const go = (x, d) => { if (!x) return; go(x.l, d + 1); pos.set(x, [idx++, d]); maxd = Math.max(maxd, d); go(x.r, d + 1); }; go(fr.root, 0);
      const N = idx, sx = k => 60 + (N > 1 ? k * 880 / (N - 1) : 440), dy = Math.min(60, 320 / Math.max(1, maxd)), sy = d => 40 + d * dy;
      pos.forEach(([k, d], x) => [x.l, x.r].forEach(c => { if (c) { const [k2, d2] = pos.get(c); plot.line(ctx, [[sx(k), sy(d)], [sx(k2), sy(d2)]], VCS.rgba(th.axis, 0.8), 1.5); } }));
      pos.forEach(([k, d], x) => { const hot = x.key === fr.focus; plot.circle(ctx, sx(k), sy(d), 16, hot ? AMBER : BLUE, { fill: VCS.rgba(hot ? AMBER : BLUE, hot ? 0.85 : 0.15), lw: 2 }); plot.label(ctx, String(x.key), sx(k), sy(d) + 5, { size: 12, weight: 800, align: 'center', color: hot ? '#fff' : th.text }); });
      if (fr.focus != null && pos.size) { const fk = [...pos.keys()].find(x => x.key === fr.focus); if (fk) { const [k, d] = pos.get(fk); plot.label(ctx, `depth ${d}`, sx(k) + 22, sy(d) - 14, { size: 12, weight: 700, color: AMBER }); } }
      head.innerHTML = `<span class="ht-pill">n = ${N}</span><span class="ht-pill b">height ${maxd + 1}</span><span class="ht-pill g">rotations ${fr.rot}</span>`;
      calc.textContent = `${fr.t} · a single access may cost O(n); m accesses cost O(m lg n) amortised`;
      void GREEN;
    }
    kit.slider(ctrl, 'chain length n', 5, 21, 1, n, v => { n = Math.round(v); kit.setFrames(build(), true); }, v => `${Math.round(v)}`);
    return { frames: build(), render };
  });
})();
