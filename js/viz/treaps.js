/* VisualCS simulation — treaps: a sorted-order BST vs a random-order BST (height vs n slider), then a treap built from fixed priorities with C:25, D:9 and F:2 inserted one rotation at a time, and F deleted by rotating it down (all from VCS.treap) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('treaps', function (kit) {
    const T = VCS.treap, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'BST by key, heap by priority');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', AMBER = '#d97706', GREEN = '#16a34a', SLATE = '#475569';
    let n = 31;
    const clone = t => t ? { key: t.key, pri: t.pri, l: clone(t.l), r: clone(t.r) } : null;
    /** Insert but allow at most `max` rotations (rotations happen bottom-up). */
    function insertMax(t, key, pri, st) { if (!t) return T.node(key, pri); if (key < t.key) { t.l = insertMax(t.l, key, pri, st); if (t.l.pri < t.pri && st.n < st.max) { st.n++; t = T.rotR(t); } } else { t.r = insertMax(t.r, key, pri, st); if (t.r.pri < t.pri && st.n < st.max) { st.n++; t = T.rotL(t); } } return t; }
    function removeMax(t, key, st) { if (!t) return null; if (key < t.key) { t.l = removeMax(t.l, key, st); return t; } if (key > t.key) { t.r = removeMax(t.r, key, st); return t; } if (st.n >= st.max) return t; if (!t.l && !t.r) { st.n++; return null; } st.n++; if (!t.r || (t.l && t.l.pri < t.r.pri)) { t = T.rotR(t); t.r = removeMax(t.r, key, st); } else { t = T.rotL(t); t.l = removeMax(t.l, key, st); } return t; }
    const base = T.build(T.ITEMS);
    function build() {
      const f = [], r = T.rng(3), keys = Array.from({ length: n }, (_, i) => i + 1);
      const sorted = keys.reduce(T.bstInsert, null), rnd = T.shuffle(keys, r).reduce(T.bstInsert, null);
      f.push({ s: 0, ph: 'cmp', tree: sorted, t: `${n} keys in sorted order → height ${T.height(sorted)}`, x: 'Each new key is larger than all before it, so it always goes right: the BST degenerates into a list and every operation costs O(n).' });
      f.push({ s: 1, ph: 'cmp', tree: rnd, t: `Same ${n} keys in random order → height ${T.height(rnd)}`, x: 'A random insertion order gives expected height O(lg n). Move the slider to change n.' });
      f.push({ s: 2, ph: 'tree', tree: clone(base), t: 'A treap: BST order on keys, min-heap order on priorities', x: 'Each node shows key:priority. G has the smallest priority (4), so it is the root; smaller keys go left, larger right.' });
      let cur = clone(base);
      [T.NEW, T.NEW2, T.NEW3].forEach(([k, p]) => {
        const lg = []; T.insert(clone(cur), k, p, lg); const rots = lg.length - 1;
        for (let m = 0; m <= rots; m++) { const st = { n: 0, max: m }, tr = insertMax(clone(cur), k, p, st); f.push({ s: m === 0 ? 4 : 3, ph: 'tree', tree: tr, hi: k, t: m === 0 ? `Insert ${k}:${p} at a leaf by key` : `Rotation ${m}: ${lg[m]}`, x: m === 0 ? (rots ? `The BST property holds, but ${k}’s priority ${p} is smaller than its parent’s — heap order is broken.` : `Its priority ${p} is larger than its parent’s, so heap order already holds: no rotation.`) : 'A rotation moves the node up one level in O(1) while keeping keys in order.' }); }
        const st = { n: 0, max: 99 }; cur = insertMax(cur, k, p, st);
      });
      const dl = []; T.remove(clone(cur), 'F', dl);
      for (let m = 1; m <= dl.length; m++) { const st = { n: 0, max: m }, tr = removeMax(clone(cur), 'F', st); f.push({ s: 5, ph: 'tree', tree: tr, hi: 'F', t: `Delete F: ${dl[m - 1]}`, x: m < dl.length ? 'Rotate F down, lifting whichever child has the smaller priority so heap order holds above F.' : 'F is now a leaf and is clipped away: the treap is valid again.', end: m === dl.length }); }
      return f;
    }
    function layout(t) { const pos = new Map(); let i = 0; const go = (x, d) => { if (!x) return; go(x.l, d + 1); pos.set(x, [i++, d]); go(x.r, d + 1); }; go(t, 0); return { pos, n: i }; }
    function drawTree(ctx, t, hi, th, small) {
      const { pos, n: N } = layout(t), H = Math.max(1, T.height(t)), X = i => 50 + (N > 1 ? i / (N - 1) : 0.5) * 900, Y = d => 40 + d * Math.min(64, 320 / Math.max(1, H - 1));
      const edge = (x) => { if (!x) return; [x.l, x.r].forEach(c => { if (c) { const [a, b] = pos.get(x), [c1, d1] = pos.get(c); plot.line(ctx, [[X(a), Y(b)], [X(c1), Y(d1)]], VCS.rgba(th.axis, 0.7), 1.5); edge(c); } }); }; edge(t);
      pos.forEach(([i, d], x) => { const bad = (x.l && x.l.pri < x.pri) || (x.r && x.r.pri < x.pri); if (small) { plot.point(ctx, X(i), Y(d), 'circle', BLUE, 5); return; } plot.circle(ctx, X(i), Y(d), 22, x.key === hi ? RED : bad ? AMBER : BLUE, { fill: x.key === hi ? VCS.rgba(RED, 0.18) : VCS.rgba(BLUE, 0.1), lw: 2.5 }); plot.label(ctx, `${x.key}:${x.pri}`, X(i), Y(d) + 5, { size: 12.5, weight: 800, align: 'center' }); });
    }
    function draw(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      head.innerHTML = `<span class="ht-pill">height ${T.height(fr.tree)}</span><span class="ht-pill b">${T.inorder(fr.tree).length} nodes</span><span class="ht-pill g">${fr.ph === 'cmp' ? 'plain BST' : T.valid(fr.tree) ? 'valid treap' : 'heap order broken'}</span>`;
      drawTree(ctx, fr.tree, fr.hi, th, fr.ph === 'cmp');
      calc.textContent = fr.ph === 'cmp' ? `height ${T.height(fr.tree)} vs ⌈lg(${n}+1)⌉ = ${Math.ceil(Math.log2(n + 1))}` : `in-order: ${T.inorder(fr.tree).join(' ')} · pre-order: ${T.preorder(fr.tree).join(' ')}`;
    }
    function render(i, fr) { draw(i, fr); }
    kit.slider(ctrl, 'keys n (BST comparison)', 7, 63, 4, n, v => { n = Math.round(v); kit.setFrames(build(), true); }, v => `${Math.round(v)}`);
    return { frames: build(), render };
  });
})();
