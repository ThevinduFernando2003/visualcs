/* VisualCS simulation — pairing heaps: a multiway heap-ordered tree built by compare-link inserts (slider: how many keys), then remove-min with pass 1 pairing the root’s children left to right and pass 2 folding the results right to left, each meld shown, from VCS.ads */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('pairing-heaps', function (kit) {
    const D = VCS.ads, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Pairing heaps');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', PURPLE = '#7c3aed', AMBER = '#d97706';
    let cnt = D.PSEQ.length;
    function build() {
      const f = [], keys = D.PSEQ.slice(0, cnt), B = D.pairingBuild(keys), r = D.pairingRemoveMin(B.h);
      f.push({ s: 0, kind: 'f', trees: [B.h], hl: B.h.k, t: `one heap-ordered multiway tree: root ${B.h.k} with ${B.h.c.length} children (newest leftmost)`, x: 'Children are a list; real implementations use left-child/right-sibling pointers.' });
      const s1 = B.snaps[1];
      f.push({ s: 1, kind: 'f', trees: [s1.h], hl: s1.h.k, t: `compare-link(${keys[0]}, ${keys[1]}): the larger root (${Math.max(keys[0], keys[1])}) becomes the leftmost child of the smaller (${s1.h.k})`, x: 'Meld is a single comparison: O(1).' });
      B.snaps.forEach((sn, j) => f.push({ s: 2, kind: 'f', trees: [sn.h], hl: sn.k, t: `insert ${sn.k} = link with a one-node heap → root ${sn.h.k}${sn.h.k === sn.k && j ? ' (new min: old root becomes its child)' : ''}`, x: 'Insert never restructures: O(1) actual.' }));
      f.push({ s: 3, kind: 'f', trees: B.h.c, red: true, log: r.log, cur: 0, t: `${r.log[0]}: ${B.h.c.map(t => t.k).join(', ')}`, x: 'Combining the subtrees one by one would cost O(n) later; two passes fix that.' });
      f.push({ s: 3, kind: 'f', trees: r.p1t, log: r.log, cur: r.log.filter(l => l.startsWith('pass 1') || l.startsWith('remove')).length - 1, t: `pass 1 pairs left to right → ${r.pass1.join(', ')}`, x: 'Meld children 1&2, 3&4, …; an odd last one is carried over.' });
      const p1n = r.log.filter(l => !l.startsWith('pass 2')).length;
      r.p2.forEach((fs, j) => f.push({ s: 4, kind: 'f', trees: fs, log: r.log, cur: p1n + j, t: r.log[p1n + j], x: 'Pass 2 melds from the right end into an accumulating tree.' }));
      if (!r.p2.length) f.push({ s: 4, kind: 'f', trees: r.h ? [r.h] : [], log: r.log, cur: r.log.length - 1, t: 'only one tree after pass 1: nothing to fold', x: 'Pass 2 is empty.' });
      f.push({ s: 5, kind: 'f', trees: r.h ? [r.h] : [], hl: r.h ? r.h.k : null, t: `new root ${r.h ? r.h.k : '—'} with ${r.h ? r.h.c.length : 0} children; insert/meld O(1), remove-min O(log n) amortized, decrease-key o(log n) amortized`, x: 'Simple and fast in practice, often beating Fibonacci heaps.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), w = fr.log ? 600 : 940;
      if (fr.trees.length) D.drawForest(ctx, fr.trees, { x: 20, y: 50, w, h: 340 }, { r: 17, maxDy: 65, gap: 0.6, color: n => n.k === fr.hl ? GREEN : fr.red && fr.trees.includes(n) ? AMBER : BLUE, hl: n => n.k === fr.hl });
      if (fr.log) D.drawLog(ctx, fr.log, fr.cur, 640, 80, { title: 'remove-min', size: 12, hl: PURPLE });
      head.innerHTML = `<span class="ht-pill">${['STRUCTURE', 'LINK', 'INSERT', 'PASS 1', 'PASS 2', 'RESULT'][fr.s]}</span><span class="ht-pill b">${fr.trees.length} tree${fr.trees.length === 1 ? '' : 's'}</span>`;
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'keys inserted', 3, D.PSEQ.length, 1, cnt, v => { cnt = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
