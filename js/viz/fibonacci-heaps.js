/* VisualCS simulation — Fibonacci heaps: a root list with marked (ChildCut true) and unmarked nodes, decrease-key of a deep node with the cut and every cascading cut replayed (slider: new key), the first unmarked ancestor getting marked, then delete-min with its pairwise combines by degree, from VCS.ads */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('fibonacci-heaps', function (kit) {
    const D = VCS.ads, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Fibonacci heaps');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', SLATE = '#64748b', PURPLE = '#7c3aed';
    let nk = 3;
    function build() {
      const f = [], F0 = D.fibExample(), dk = D.fibDecrease(F0, 23, nk);
      f.push({ s: 0, kind: 'f', trees: F0, t: `roots ${F0.map(t => t.k).join(', ')}; min pointer at ${Math.min(...F0.map(t => t.k))}; T = ChildCut true (lost a child), F = false`, x: 'A Fibonacci heap is a lazy collection of heap-ordered trees.' });
      dk.log.forEach((line, j) => f.push({ s: j === 0 ? 1 : 2, kind: 'f', trees: dk.snaps[j], hl: nk, log: dk.log, cur: j, t: `decrease 23 → ${nk}: ${line}`, x: j === 0 ? 'Cut the node if heap order breaks: it becomes a new root.' : 'A marked parent is cut too (cascading); the first unmarked one is marked.' }));
      if (dk.log.length === 1) f.push({ s: 2, kind: 'f', trees: dk.roots, hl: nk, log: dk.log, cur: 0, t: 'no cut, so no cascading cut either', x: 'Decrease-key is O(1) when the order still holds.' });
      const R = D.clone(dk.roots), mi = R.reduce((b, r, j) => r.k < R[b].k ? j : b, 0), m = R[mi]; m.c.forEach(c => { c.cut = null; });
      const pre = R.filter((_, j) => j !== mi).concat(m.c);
      f.push({ s: 3, kind: 'f', trees: R, hl: m.k, red: true, t: `delete-min removes ${m.k}; its ${m.c.length} children join the root list → ${pre.length} roots`, x: 'Children become roots and their ChildCut fields are reset.' });
      const ct = D.consolidateTrace(pre, D.fibLink);
      ct.steps.forEach(st => f.push({ s: 4, kind: 'f', trees: st.trees, hl: st.hl, comb: st.combine, t: st.msg, x: 'Link trees of equal degree until all degrees differ; the loser is marked false.' }));
      const n = D.fKeys(ct.roots).length;
      f.push({ s: 5, kind: 'f', trees: ct.roots, t: `final roots ${ct.roots.map(t => `${t.k}(deg ${t.c.length})`).join(', ')}; heap-ordered ${D.heapOrdered(ct.roots)}; degree ≤ log_φ n = ${(Math.log(n) / Math.log((1 + Math.sqrt(5)) / 2)).toFixed(2)}`, x: 'Decrease-key O(1) amortized; delete-min O(log n) amortized.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      const w = fr.log ? 620 : 940;
      D.drawForest(ctx, fr.trees, { x: 20, y: 50, w, h: 340 }, { r: 16, maxDy: 58, gap: 0.5,
        color: n => n.k === fr.hl ? (fr.red ? RED : fr.comb ? PURPLE : GREEN) : n.cut === true ? RED : n.cut === false ? BLUE : SLATE,
        hl: n => n.k === fr.hl, sub: n => n.cut === true ? 'T' : n.cut === false ? 'F' : '' });
      if (fr.log) D.drawLog(ctx, fr.log, fr.cur, 660, 80, { title: `decrease 23 → ${nk}`, size: 12 });
      plot.label(ctx, 'red = marked (T) · blue = unmarked (F) · grey = root', 20, 420, { size: 12, color: th.muted });
      head.innerHTML = `<span class="ht-pill">${['STRUCTURE', 'CUT', 'CASCADE', 'DELETE-MIN', 'COMBINE', 'BOUNDS'][fr.s]}</span><span class="ht-pill b">${fr.trees.length} roots</span><span class="ht-pill g">min ${Math.min(...fr.trees.map(t => t.k))}</span>`;
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'new key for 23', 1, 22, 1, nk, v => { nk = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
