/* VisualCS simulation — red-black trees: inserting 41, 38, 31, 12, 19, 8 with every fix-up step (red leaf, case 1 recolour, case 2 and case 3 rotations, root recolour) drawn as coloured trees, then sorted insertion of n keys compared with the 2·lg(n+1) bound via a slider (all from VCS.rbt) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('red-black-trees', function (kit) {
    const R = VCS.rbt, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Colours keep every path within a factor of two');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const RED = '#dc2626', DARK = '#1f2937', AMBER = '#d97706';
    let n = 31;
    const snapT = (T) => { const go = x => x === T.NIL ? null : { key: x.key, red: x.red, l: go(x.l), r: go(x.r) }; return go(T.root); };
    function build() {
      const f = [], T = R.makeTree();
      R.KEYS.forEach(k => T.insert(k, (msg, focus) => {
        const s = /^Case 1/.test(msg) ? 4 : /^Case [23]/.test(msg) ? 4 : /^Colour the root/.test(msg) ? 5 : 4;
        f.push({ s: /^Insert/.test(msg) ? 4 : s, tree: snapT(T), focus, t: msg, x: /^Insert/.test(msg) ? 'New nodes are red so black-heights stay equal; only “root is black” or “no red-red” can now fail.' : /^Case 1/.test(msg) ? 'Recolouring keeps black-heights equal but may create a red-red pair two levels up, so the loop continues there.' : /^Case 2/.test(msg) ? 'A zig-zag is first straightened by rotating at the parent, which turns it into case 3.' : /^Case 3/.test(msg) ? 'One rotation at the grandparent with a recolour removes the red-red pair; the loop ends.' : 'Property 2: the root is always black.' });
      }));
      f.splice(0, 0, { s: 1, tree: snapT(T), t: 'Target: all five properties hold', x: 'Red/black nodes; black root; black NIL leaves; red nodes have black children; equal black counts on every downward path.' });
      const S = R.makeTree(); for (let k = 1; k <= n; k++) S.insert(k);
      f.push({ s: 2, tree: snapT(S), small: true, t: `${n} keys inserted in sorted order → height ${R.height(S)} ≤ 2·lg(${n + 1}) = ${R.bound(n).toFixed(1)}`, x: 'A plain BST would have height n. Move the slider: the red-black height grows only logarithmically.', end: true, T: S });
      return f;
    }
    function layout(t) { const pos = new Map(); let i = 0, H = 0; const go = (x, d) => { if (!x) return; H = Math.max(H, d); go(x.l, d + 1); pos.set(x, [i++, d]); go(x.r, d + 1); }; go(t, 0); return { pos, N: i, H }; }
    function draw(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), { pos, N, H } = layout(fr.tree);
      const X = k => 50 + (N > 1 ? k / (N - 1) : 0.5) * 900, Y = d => 40 + d * Math.min(70, 320 / Math.max(1, H));
      const edge = x => { if (!x) return; [x.l, x.r].forEach(c => { if (c) { const [a, b] = pos.get(x), [c1, d1] = pos.get(c); plot.line(ctx, [[X(a), Y(b)], [X(c1), Y(d1)]], VCS.rgba(th.axis, 0.7), 1.5); edge(c); } }); }; edge(fr.tree);
      let reds = 0; pos.forEach(([k, d], x) => { if (x.red) reds++; const r = fr.small ? 9 : 22; plot.circle(ctx, X(k), Y(d), r, x.key === fr.focus ? AMBER : x.red ? RED : DARK, { fill: x.red ? RED : DARK, lw: x.key === fr.focus ? 4 : 1.5 }); if (!fr.small) plot.label(ctx, String(x.key), X(k), Y(d) + 5, { size: 13, weight: 800, align: 'center', color: '#fff' }); });
      const h = H + 1;
      head.innerHTML = `<span class="ht-pill">${N} nodes · height ${h}</span><span class="ht-pill b">${reds} red · ${N - reds} black</span><span class="ht-pill g">bound ${R.bound(N).toFixed(1)}</span>`;
      const inord = []; const io = x => { if (x) { io(x.l); inord.push(`${x.key}${x.red ? 'R' : 'B'}`); io(x.r); } }; io(fr.tree);
      calc.textContent = fr.small ? `height ${h} vs plain BST ${N} · 2·lg(${N + 1}) = ${R.bound(N).toFixed(2)}` : `in-order: ${inord.join(' ')}`;
    }
    function render(i, fr) { draw(i, fr); }
    kit.slider(ctrl, 'sorted keys n', 7, 127, 8, n, v => { n = Math.round(v); kit.setFrames(build(), true); }, v => `${Math.round(v)}`);
    return { frames: build(), render };
  });
})();
