/* VisualCS simulation — AVL trees: balance factors under every node, the minimum-node recurrence N(h) = N(h−1) + N(h−2) + 1 as a table, inserts with the first ±2 node detected on the unbalanced BST and the LL/RR single or LR/RL double rotation applied, plus an extra key of your choice (slider), from VCS.ads */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('avl-trees', function (kit) {
    const D = VCS.ads, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'AVL trees');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', PURPLE = '#7c3aed';
    let extra = 34;
    const h = t => t ? t.h : 0, bf = t => h(t.l) - h(t.r);
    const fix = t => { if (!t) return 0; t.h = 1 + Math.max(fix(t.l), fix(t.r)); return t.h; };
    const bst = (t, k) => { if (!t) return { k, l: null, r: null, h: 1 }; if (k < t.k) t.l = bst(t.l, k); else if (k > t.k) t.r = bst(t.r, k); return t; };
    function build() {
      const f = [], keys = D.AVLSEQ.includes(extra) ? D.AVLSEQ : D.AVLSEQ.concat([extra]), b = D.avlBuild(keys), base = D.avlBuild(D.AVLSEQ).t;
      f.push({ s: 0, kind: 't', T: base, t: `balance factor = height(left) − height(right); every node of the final tree has bf ∈ {−1, 0, 1}`, x: 'Insertion only changes balance factors on the path to the new node.' });
      f.push({ s: 1, kind: 'tab', t: `N(h) = N(h−1) + N(h−2) + 1: ${[1, 2, 3, 4, 5, 6, 7, 8].map(D.avlMin).join(', ')} → height < 1.44 log₂(n + 2)`, x: 'Sparsest AVL trees are Fibonacci trees, so height stays logarithmic.' });
      let s = 2;
      b.steps.forEach(st => {
        if (!st.rot) { f.push({ s, kind: 't', T: st.after, hl: st.k, t: `insert ${st.k}: all balance factors stay within ±1`, x: 'No rotation needed.' }); return; }
        s = Math.max(s, st.rot.type === 'LL' || st.rot.type === 'RR' ? 3 : 4);
        const U = bst(D.clone(st.before), st.k); fix(U);
        f.push({ s, kind: 't', T: U, hl: st.rot.at, bad: true, t: `insert ${st.k}: node ${st.rot.at} has bf ${bf((function find(t) { return t.k === st.rot.at ? t : find(st.rot.at < t.k ? t.l : t.r); })(U))} → ${st.rot.type} case`, x: st.rot.type.length && st.rot.type[0] === st.rot.type[1] ? 'Single rotation at the unbalanced node.' : 'Double rotation: first at the child, then at the node.' });
        f.push({ s, kind: 't', T: st.after, hl: st.k, t: `${st.rot.type} rotation at ${st.rot.at} → subtree height restored`, x: 'One (single or double) rotation fixes an insertion.' });
      });
      f.push({ s: 5, kind: 't', T: b.t, t: `final: height ${b.t.h}, in-order ${D.inorder(b.t).join(' ')}; delete may need O(log n) rotations, red-black trees fewer`, x: 'AVL trees are more rigidly balanced than red-black trees: faster lookups, more rotations.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'tab') {
        const rows = [['h', 'N(h) min nodes', 'Fibonacci F(h+2) − 1']].concat([1, 2, 3, 4, 5, 6, 7, 8].map(x => { let a = 0, c = 1; for (let j = 0; j < x + 2; j++) [a, c] = [c, a + c]; return [x, D.avlMin(x), a - 1]; }));
        plot.table(ctx, 260, 30, rows, { colW: [80, 200, 220], rowH: 38, head: true, size: 15 });
        head.innerHTML = '<span class="ht-pill">HEIGHT BOUND</span><span class="ht-pill b">N(h) = F(h+2) − 1</span><span class="ht-pill g">h &lt; 1.44 log₂ n</span>';
      } else {
        fix(fr.T);
        D.drawBin(ctx, fr.T, { x: 60, y: 30, w: 880, h: 340 }, { r: 19, sub: n => { const v = bf(n); return 'bf ' + (v > 0 ? '+' : '') + v; }, color: n => n.k === fr.hl ? (fr.bad ? RED : GREEN) : Math.abs(bf(n)) > 1 ? RED : BLUE, hl: n => n.k === fr.hl });
        head.innerHTML = `<span class="ht-pill">${['BALANCE', '', 'INSERT', 'SINGLE ROTATION', 'DOUBLE ROTATION', 'RESULT'][fr.s]}</span><span class="ht-pill b">height ${fr.T.h}</span><span class="ht-pill g">root ${fr.T.k}</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'extra key', 1, 50, 1, extra, v => { extra = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
