/* VisualCS simulation — BDDs: the decision tree of f = z(x + y) reduced bottom-up one rule at a time (merge terminals, remove redundant tests, merge isomorphic nodes) to the 5-node ROBDD, then a₁b₁ + … + aₙbₙ drawn under the interleaved and the separated variable order (slider n), from VCS.bdd */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('binary-decision-diagrams', function (kit) {
    const B = VCS.bdd, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Reduce, share, and order');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', PURPLE = '#7c3aed', GREEN = '#16a34a', AMBER = '#d97706';
    const VARS = ['x', 'y', 'z'];
    let n = 3;
    const snap = (G) => ({ root: G.root, nodes: Object.fromEntries(Object.entries(G.nodes).map(([k, v]) => [k, { ...v }])) });
    function reduceFrames() {
      const G = { nodes: {}, root: null }; let next = 0;
      const mk = (lv, lo, hi, t) => { const id = 'n' + next++; G.nodes[id] = { id, lv, lo, hi, t }; return id; };
      const asg = {}; const rec = lv => { if (lv === 3) return mk(3, null, null, B.F1(asg)); asg[VARS[lv]] = 0; const lo = rec(lv + 1); asg[VARS[lv]] = 1; const hi = rec(lv + 1); return mk(lv, lo, hi); };
      G.root = rec(0);
      const f = [{ s: 1, g: snap(G), t: `Shannon expansion on x, then y, then z: the full decision tree has ${Object.keys(G.nodes).length} nodes`, x: 'Each internal node tests one variable (dashed = 0, solid = 1); the 8 leaves are the truth table 0 0 0 1 0 1 0 1 of z(x + y).' }];
      const redirect = (from, to) => { Object.values(G.nodes).forEach(v => { if (v.lo === from) v.lo = to; if (v.hi === from) v.hi = to; }); if (G.root === from) G.root = to; delete G.nodes[from]; };
      // merge terminals
      const term = {}; Object.values(G.nodes).filter(v => v.lv === 3).forEach(v => { if (term[v.t] == null) term[v.t] = v.id; else redirect(v.id, term[v.t]); });
      f.push({ s: 3, g: snap(G), hot: Object.values(term), t: 'Rule 1 on the leaves: keep one terminal 0 and one terminal 1', x: 'Identical leaves are isomorphic subgraphs, so all edges point at a single copy of each.' });
      for (let lv = 2; lv >= 0; lv--) {
        const red = Object.values(G.nodes).filter(v => v.lv === lv && v.lo === v.hi);
        if (red.length) { const ids = red.map(v => v.lo); red.forEach(v => redirect(v.id, v.lo)); f.push({ s: 2, g: snap(G), hot: ids, t: `Rule 2 at ${VARS[lv]}: ${red.length} test${red.length > 1 ? 's' : ''} with equal children removed`, x: `A ${VARS[lv]}-node whose 0- and 1-edges lead to the same place does not depend on ${VARS[lv]}: its parent points straight to the child.` }); }
        const seen = {}, merged = []; Object.values(G.nodes).filter(v => v.lv === lv).forEach(v => { const k = v.lo + ',' + v.hi; if (seen[k] == null) seen[k] = v.id; else { merged.push(seen[k]); redirect(v.id, seen[k]); } });
        if (merged.length) f.push({ s: 3, g: snap(G), hot: [...new Set(merged)], t: `Rule 1 at ${VARS[lv]}: ${merged.length} duplicate node${merged.length > 1 ? 's' : ''} merged`, x: `Nodes testing ${VARS[lv]} with the same 0-child and 1-child compute the same subfunction, so they become one shared node.` });
      }
      f.push({ s: 4, g: snap(G), t: `ROBDD of z(x + y): ${Object.keys(G.nodes).length} nodes — canonical for the order x < y < z`, x: 'Any formula for the same function (xz + yz, (x + y)·z, …) reduces to exactly this graph, so equivalence is a pointer comparison. Satisfying assignments: 3 of 8.' });
      return f;
    }
    function build() {
      const f = reduceFrames();
      const I = B.pairs(n, true), S = B.pairs(n, false);
      f.push({ s: 5, ord: { I, S }, t: `a₁b₁ + … + a${n}b${n}: ${I.size} nodes interleaved vs ${S.size} separated`, x: `Interleaving keeps each pair together (2n + 2 = ${2 * n + 2}); putting all a’s first forces the diagram to remember every a before seeing any b (2ⁿ⁺¹ = ${2 ** (n + 1)}).`, end: true });
      return f;
    }
    function drawGraph(ctx, nodes, root, levels, x0, w, top, h, label, hot, r) {
      const th = plot.theme(), byLv = []; const order = []; const seen = new Set(); const dfs = id => { if (id == null || seen.has(id)) return; seen.add(id); order.push(id); const v = nodes[id]; if (v.lo != null) { dfs(v.lo); dfs(v.hi); } }; dfs(root);
      order.forEach(id => { const v = nodes[id]; (byLv[v.lv] = byLv[v.lv] || []).push(id); });
      const pos = {}, dy = h / Math.max(1, levels);
      byLv.forEach((ids, lv) => { if (!ids) return; ids.sort((a, b) => (nodes[a].lv === levels ? nodes[a].t - nodes[b].t : 0)); ids.forEach((id, k) => { pos[id] = [x0 + (k + 1) * w / (ids.length + 1), top + lv * dy]; }); });
      order.forEach(id => { const v = nodes[id]; if (v.lo == null) return; const [ax, ay] = pos[id]; [[v.lo, true], [v.hi, false]].forEach(([c, dash]) => { const [bx, by] = pos[c]; plot.line(ctx, [[ax, ay], [bx, by]], dash ? VCS.rgba(th.axis, 0.9) : BLUE, dash ? 1.2 : 1.8, dash ? [4, 3] : null); }); });
      order.forEach(id => { const v = nodes[id], [x, y] = pos[id], isT = v.lv === levels, hh = hot && hot.includes(id); if (isT) { ctx.save(); ctx.fillStyle = VCS.rgba(v.t ? GREEN : '#64748b', 0.85); ctx.fillRect(x - r, y - r, 2 * r, 2 * r); ctx.restore(); plot.label(ctx, String(v.t), x, y + 4, { size: r > 10 ? 13 : 10, weight: 800, align: 'center', color: '#fff' }); } else { plot.circle(ctx, x, y, r, hh ? AMBER : PURPLE, { fill: VCS.rgba(hh ? AMBER : PURPLE, hh ? 0.8 : 0.15), lw: 2 }); plot.label(ctx, label(v.lv), x, y + 4, { size: r > 10 ? 13 : 9, weight: 800, align: 'center', color: hh ? '#fff' : th.text }); } });
      return order.length;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.g) {
        const cnt = drawGraph(ctx, fr.g.nodes, fr.g.root, 3, 0, 1000, 40, 300, lv => VARS[lv], fr.hot, 15);
        plot.label(ctx, 'dashed = 0-edge · solid = 1-edge', 20, 385, { size: 12, color: th.muted });
        head.innerHTML = `<span class="ht-pill">f = z(x + y)</span><span class="ht-pill b">${cnt} nodes</span><span class="ht-pill g">order x &lt; y &lt; z</span>`;
      } else {
        const { I, S } = fr.ord, lab = M => lv => M.M.vars[lv] || '';
        const conv = M => M.M.nodes.map(nd => ({ lv: nd.v, lo: nd.lo, hi: nd.hi, t: nd.t }));
        plot.label(ctx, `interleaved a₁ < b₁ < a₂ < …  (${I.size} nodes)`, 245, 20, { size: 13, weight: 700, align: 'center', color: GREEN });
        plot.label(ctx, `separated a₁ < … < a${n} < b₁ < …  (${S.size} nodes)`, 750, 20, { size: 13, weight: 700, align: 'center', color: AMBER });
        drawGraph(ctx, conv(I), I.root, 2 * n, 0, 490, 45, 330, lab(I), null, n > 3 ? 9 : 11);
        drawGraph(ctx, conv(S), S.root, 2 * n, 510, 490, 45, 330, lab(S), null, n > 3 ? 8 : 11);
        plot.line(ctx, [[500, 30], [500, 390]], VCS.rgba(th.axis, 0.5), 1);
        head.innerHTML = `<span class="ht-pill">n = ${n}</span><span class="ht-pill g">${I.size} interleaved</span><span class="ht-pill b">${S.size} separated</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'pairs n (ordering demo)', 2, 4, 1, n, v => { n = Math.round(v); kit.setFrames(build(), true); }, v => `${Math.round(v)}`);
    return { frames: build(), render };
  });
})();
