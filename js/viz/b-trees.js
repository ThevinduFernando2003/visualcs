/* VisualCS simulation — B-trees: letters inserted one at a time into a B-tree of minimum degree t (slider), each split and leaf insertion drawn as boxes of keys with the promoted median highlighted, then a search path (all from VCS.bt) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('b-trees', function (kit) {
    const B = VCS.bt, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Wide nodes, level leaves, splits at the top');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706';
    let t = 2;
    const clone = x => ({ keys: x.keys.slice(), leaf: x.leaf, kids: x.leaf ? [] : x.kids.map(clone) });
    function build() {
      const T = B.makeTree(t), f = [], keys = B.LETTERS.slice(0, 16);
      keys.forEach(k => T.insert(k, (msg, focus) => f.push({ s: /Root is full/.test(msg) ? 5 : /split/.test(msg) ? 4 : 4, root: clone(T.root), focus, t: msg, x: /Root is full/.test(msg) ? `A full root (2t − 1 = ${2 * t - 1} keys) splits; its median becomes the new root, so every leaf moves down together.` : /split/.test(msg) ? 'Splitting before descending guarantees the parent has room for a promoted median — one downward pass suffices.' : `Leaves may hold ${t - 1}–${2 * t - 1} keys; all leaves stay at the same depth.` })));
      f.unshift({ s: 2, root: clone(B.makeTree(t).root), t: `Minimum degree t = ${t}: nodes hold ${t - 1}–${2 * t - 1} keys, ${t}–${2 * t} children`, x: t === 2 ? 'With t = 2 this is a 2-3-4 tree.' : 'Larger t means wider, shorter trees — in practice t is chosen so a node fills a disk page.' });
      const path = []; let x = T.root; const key = 'R'; for (;;) { path.push(x.keys.join('')); let i = 0; while (i < x.keys.length && key > x.keys[i]) i++; if (x.keys[i] === key || x.leaf) break; x = x.kids[i]; }
      f.push({ s: 3, root: clone(T.root), search: key, t: `Search for ${key}: ${path.length} node reads, height ${B.height(T)}`, x: 'In each node, find the first key ≥ the target and descend into that child: O(log_t n) disk reads.', end: true });
      return f;
    }
    function draw(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      const levels = []; const go = (x, d) => { (levels[d] = levels[d] || []).push(x); if (!x.leaf) x.kids.forEach(c => go(c, d + 1)); }; go(fr.root, 0);
      const cw = t <= 2 ? 22 : 18, pos = new Map();
      levels.forEach((row, d) => { const widths = row.map(x => Math.max(1, x.keys.length) * cw + 10), gap = 14, tot = widths.reduce((a, b) => a + b, 0) + gap * (row.length - 1); let x0 = 500 - tot / 2; row.forEach((x, k) => { pos.set(x, [x0, 40 + d * 100, widths[k]]); x0 += widths[k] + gap; }); });
      const onPath = new Set(); if (fr.search) { let x = fr.root; for (;;) { onPath.add(x); let i = 0; while (i < x.keys.length && fr.search > x.keys[i]) i++; if (x.keys[i] === fr.search || x.leaf) break; x = x.kids[i]; } }
      pos.forEach(([x0, y, w], x) => { if (!x.leaf) x.kids.forEach((c, k) => { const [cx, cy, cw2] = pos.get(c); plot.line(ctx, [[x0 + 5 + k * cw, y + 34], [cx + cw2 / 2, cy]], onPath.has(c) ? AMBER : VCS.rgba(th.axis, 0.7), onPath.has(c) ? 2.5 : 1.2); }); });
      pos.forEach(([x0, y, w], x) => { const hot = onPath.has(x); ctx.save(); ctx.fillStyle = VCS.rgba(hot ? AMBER : BLUE, 0.12); ctx.strokeStyle = hot ? AMBER : BLUE; ctx.lineWidth = 2; ctx.fillRect(x0, y, w, 34); ctx.strokeRect(x0, y, w, 34); ctx.restore(); x.keys.forEach((k, j) => plot.label(ctx, k, x0 + 5 + j * cw + cw / 2, y + 23, { size: 14, weight: 800, align: 'center', color: k === fr.focus ? RED : k === fr.search ? GREEN : th.text })); });
      let nk = 0, nn = 0; pos.forEach((_, x) => { nn++; nk += x.keys.length; });
      head.innerHTML = `<span class="ht-pill">t = ${t}</span><span class="ht-pill b">${nk} keys · ${nn} nodes</span><span class="ht-pill g">height ${levels.length - 1}</span>`;
      calc.textContent = `keys per node ${t - 1}–${2 * t - 1} · height ${levels.length - 1} ≤ log_${t}((${nk}+1)/2) = ${nk ? B.hBound(nk, t).toFixed(2) : '—'}`;
    }
    function render(i, fr) { draw(i, fr); }
    kit.slider(ctrl, 'minimum degree t', 2, 4, 1, t, v => { t = Math.round(v); kit.setFrames(build(), true); }, v => `${Math.round(v)}`);
    return { frames: build(), render };
  });
})();
