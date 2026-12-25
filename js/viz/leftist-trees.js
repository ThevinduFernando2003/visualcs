/* VisualCS simulation — leftist trees: build a min leftist tree key by key with s-values under every node, the right spine and leftist property highlighted, Insert(k) as a meld down the right spine with each meld and child swap logged (slider: key), and Delete-min as the meld of the root’s two subtrees, from VCS.ads */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('leftist-trees', function (kit) {
    const D = VCS.ads, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Leftist trees');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706';
    let key = 4;
    const spine = t => { const s = new Set(); while (t) { s.add(t.k); t = t.r; } return s; };
    function build() {
      const f = [], T = D.leftistBuild(D.LSEQ);
      D.LSEQ.forEach((k, i) => { const t = D.leftistBuild(D.LSEQ.slice(0, i + 1)); f.push({ s: 0, kind: 'tree', T: t, hl: k, t: `insert ${k} (meld with a one-node tree): root ${t.k}, s(root) = ${t.s}, ${i + 1} nodes`, x: 's(x) = length of the shortest path from x to an external node.' }); });
      f.push({ s: 1, kind: 'prop', T, t: `right spine ${[...spine(T)].join(' → ')} has length ${D.rightPath(T)} = s(root); every node has s(left) ≥ s(right)`, x: 'The right path is the shortest, so it has at most log₂(n + 1) nodes.' });
      const ins = D.leftistInsert(T, key); let sw = false;
      ins.log.forEach((line, j) => { const isSwap = line.startsWith('s(left)'); sw = sw || isSwap; f.push({ s: isSwap ? 3 : 2, kind: 'meld', T, log: ins.log, cur: j, t: line, x: isSwap ? 'On the way back up, restore s(left) ≥ s(right) by swapping children.' : 'Keep the smaller root; meld its right subtree with the other tree.' }); });
      if (!sw) f.push({ s: 3, kind: 'meld', T, log: ins.log, cur: ins.log.length, t: 'no child swaps were needed on the way back up', x: 'Swaps happen only where the right side became taller.' });
      f.push({ s: 4, kind: 'tree', T: ins.t, hl: key, t: `after Insert(${key}): root ${ins.t.k}, s(root) = ${ins.t.s}, ${D.size(ins.t)} nodes, ${ins.log.length} steps`, x: 'Insert is a meld with a single node: O(log n).' });
      const del = D.leftistDeleteMin(T);
      f.push({ s: 5, kind: 'del0', T, t: `Delete-min removes root ${T.k}, leaving subtrees rooted at ${T.l ? T.l.k : '—'} and ${T.r ? T.r.k : '—'}`, x: 'The two subtrees are leftist trees themselves.' });
      f.push({ s: 5, kind: 'del1', T: del.t, log: del.log, t: `meld the subtrees: new root ${del.t.k}, s(root) = ${del.t.s}, leftist ${D.lCheck(del.t)}`, x: 'Delete-min is one meld: O(log n).', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      const opt = (T, hl) => ({ r: 18, sub: n => 's=' + n.s, color: n => spine(T).has(n.k) ? AMBER : BLUE, hl: n => n.k === hl });
      if (fr.kind === 'tree' || fr.kind === 'prop') {
        D.drawBin(ctx, fr.T, { x: 60, y: 30, w: 880, h: 340 }, opt(fr.T, fr.hl));
        plot.label(ctx, 'amber = right spine', 60, 410, { size: 13, weight: 800, color: AMBER });
        head.innerHTML = `<span class="ht-pill">${fr.kind === 'prop' ? 'LEFTIST PROPERTY' : 'BUILD'}</span><span class="ht-pill b">root ${fr.T.k}</span><span class="ht-pill g">s = ${fr.T.s}</span>`;
      } else if (fr.kind === 'meld') {
        D.drawBin(ctx, fr.T, { x: 20, y: 40, w: 520, h: 320 }, opt(fr.T, null));
        plot.circle(ctx, 280, 400, 18, GREEN, { fill: VCS.rgba(GREEN, 0.2), lw: 2 }); plot.label(ctx, String(key), 280, 405, { size: 13, weight: 800, align: 'center', color: GREEN });
        plot.label(ctx, 'new node', 310, 405, { size: 13, color: th.muted });
        D.drawLog(ctx, fr.log, fr.cur, 560, 70, { title: `Insert(${key}) = meld`, size: 12, max: 14 });
        head.innerHTML = `<span class="ht-pill">${fr.s === 3 ? 'CHILD SWAPS' : 'MELD'}</span><span class="ht-pill b">down the right spine</span><span class="ht-pill g">step ${Math.min(fr.cur + 1, fr.log.length)}/${fr.log.length}</span>`;
      } else if (fr.kind === 'del0') {
        D.drawBin(ctx, fr.T, { x: 60, y: 30, w: 880, h: 340 }, Object.assign(opt(fr.T, fr.T.k), { color: n => n.k === fr.T.k ? RED : BLUE }));
        head.innerHTML = `<span class="ht-pill">DELETE-MIN</span><span class="ht-pill b">remove ${fr.T.k}</span>`;
      } else {
        D.drawBin(ctx, fr.T, { x: 20, y: 40, w: 560, h: 330 }, opt(fr.T, null));
        D.drawLog(ctx, fr.log, fr.log.length - 1, 600, 70, { title: 'Delete-min', size: 12, max: 14 });
        head.innerHTML = `<span class="ht-pill">DELETE-MIN</span><span class="ht-pill b">root ${fr.T.k}</span><span class="ht-pill g">s = ${fr.T.s}</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'insert key', 1, 30, 1, key, v => { key = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
