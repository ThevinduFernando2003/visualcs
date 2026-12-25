/* VisualCS simulation — graph databases: a property graph of nine people, a Cypher pattern, breadth-first traversal hop by hop (slider: start person), friends-of-friends ranked by mutual friends, and graph hops vs relational joins (slider: fan-out), from VCS.bda */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('graph-databases', function (kit) {
    const B = VCS.bda, plot = VCS.plot, P = B.PEOPLE, E = B.FRIENDS;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Graph databases');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#94a3b8';
    const POS = [[100, 210], [250, 100], [250, 320], [420, 50], [430, 210], [420, 360], [620, 120], [620, 330], [820, 220]];
    const LEVEL = [BLUE, GREEN, AMBER, PURPLE, RED];
    let start = 0, fan = 50;
    function build() {
      const d = B.hops(9, E, start, 0).dist, maxd = Math.max(...d), rec = B.recommend(9, E, start), f = [];
      f.push({ s: 0, kind: 'graph', t: 'Property graph: nine :Person nodes joined by FRIEND relationships; each node and relationship can carry properties', x: 'Labels group nodes; relationships are typed and directed (FRIEND is queried in both directions).' });
      f.push({ s: 1, kind: 'cypher', t: `Cypher: MATCH (a:Person {name:'${P[start]}'})-[:FRIEND]-(f)-[:FRIEND]-(fof) WHERE NOT (a)-[:FRIEND]-(fof) AND fof <> a RETURN fof.name, count(f) AS mutual`, x: 'The pattern is drawn as ASCII art: (node)-[:REL]-(node).' });
      for (let k = 0; k <= maxd; k++) f.push({ s: 2, kind: 'bfs', k, d, t: `Hop ${k} from ${P[start]}: ${d.map((x, i) => x === k ? P[i] : null).filter(Boolean).join(', ')}`, x: 'Each hop follows adjacency pointers from the current frontier: no index lookups.' });
      f.push({ s: 3, kind: 'rec', d, rec, t: `Friends of friends, not already friends: ${rec.map(([v, m]) => `${P[v]} (${m} mutual)`).join(', ')}`, x: 'Rank by the number of mutual friends: triadic closure.' });
      const cs = [1, 2, 3, 4].map(k => B.hopCost(1e6, fan, k));
      f.push({ s: 4, kind: 'cost', cs, t: `Fan-out ${fan}, 1 M rows: 3 hops touch ${cs[2].native.toLocaleString('en')} edges by pointers vs ≈ ${cs[2].relational.toLocaleString('en')} index probes through joins`, x: 'Each join adds a log₂(rows) ≈ 20 factor per row reached.' });
      f.push({ s: 5, kind: 'fit', t: 'Use a graph store for connected questions; a column store for bulk aggregates; a relational store for transactions', x: 'Watch for supernodes and the cost of sharding a graph.', end: true });
      return f;
    }
    function drawGraph(ctx, th, col, lab) {
      E.forEach(([a, b]) => plot.line(ctx, [POS[a], POS[b]], SLATE, 2));
      POS.forEach(([x, y], i) => { const c = col(i); plot.circle(ctx, x, y, 30, c, { fill: VCS.rgba(c, 0.18), lw: 2.5 }); plot.label(ctx, P[i], x, y + 5, { size: 13, weight: 800, align: 'center', color: th.text }); if (lab) { const l = lab(i); if (l) plot.label(ctx, l, x, y + 48, { size: 11, weight: 700, align: 'center', color: c }); } });
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'graph') {
        drawGraph(ctx, th, k => k === start ? BLUE : SLATE, null);
        plot.label(ctx, ':Person {name, age}', 900, 60, { size: 12, color: th.muted, align: 'center' }); plot.label(ctx, '-[:FRIEND {since}]-', 900, 80, { size: 12, color: th.muted, align: 'center' });
        head.innerHTML = '<span class="ht-pill">PROPERTY GRAPH</span><span class="ht-pill b">9 nodes</span><span class="ht-pill g">11 relationships</span>';
      } else if (fr.kind === 'cypher') {
        const parts = [[`(a:Person {name:'${P[start]}'})`, BLUE], ['-[:FRIEND]-', SLATE], ['(f)', GREEN], ['-[:FRIEND]-', SLATE], ['(fof)', PURPLE]];
        let x = 60; parts.forEach(([t, c]) => { plot.label(ctx, t, x, 120, { size: 17, weight: 800, color: c }); x += ctx.measureText(t).width + 10; });
        plot.label(ctx, 'WHERE NOT (a)-[:FRIEND]-(fof) AND fof <> a', 60, 175, { size: 15, weight: 700, color: th.text });
        plot.label(ctx, 'RETURN fof.name, count(f) AS mutual ORDER BY mutual DESC', 60, 215, { size: 15, weight: 700, color: th.text });
        [[120, 320, BLUE, 'a'], [400, 320, GREEN, 'f'], [680, 320, PURPLE, 'fof']].forEach(([cx, cy, c, t], k) => { plot.circle(ctx, cx, cy, 34, c, { fill: VCS.rgba(c, 0.18), lw: 2.5 }); plot.label(ctx, t, cx, cy + 5, { size: 15, weight: 800, align: 'center', color: th.text }); if (k < 2) plot.arrow(ctx, cx + 38, cy, cx + 242, cy, SLATE, { w: 2, label: 'FRIEND' }); });
        head.innerHTML = '<span class="ht-pill">CYPHER</span><span class="ht-pill b">pattern = ASCII art</span><span class="ht-pill g">declarative</span>';
      } else if (fr.kind === 'bfs') {
        drawGraph(ctx, th, k => fr.d[k] <= fr.k ? LEVEL[Math.min(4, fr.d[k])] : SLATE, k => fr.d[k] <= fr.k ? `hop ${fr.d[k]}` : '');
        head.innerHTML = `<span class="ht-pill">TRAVERSAL</span><span class="ht-pill b">hop ${fr.k}</span><span class="ht-pill g">BFS from ${P[start]}</span>`;
      } else if (fr.kind === 'rec') {
        const rv = new Map(fr.rec);
        drawGraph(ctx, th, k => k === start ? BLUE : fr.d[k] === 1 ? GREEN : rv.has(k) ? PURPLE : SLATE, k => rv.has(k) ? `${rv.get(k)} mutual` : '');
        fr.rec.forEach(([v, m], k) => plot.label(ctx, `${k + 1}. ${P[v]} — ${m}`, 880, 330 + k * 22, { size: 13, weight: 800, color: PURPLE }));
        head.innerHTML = `<span class="ht-pill">FRIENDS OF FRIENDS</span><span class="ht-pill b">${fr.rec.length} candidates</span><span class="ht-pill g">top: ${fr.rec.length ? P[fr.rec[0][0]] : '—'}</span>`;
      } else if (fr.kind === 'cost') {
        const mx = Math.log10(Math.max(...fr.cs.map(c => c.relational))), X = v => 200 + Math.log10(Math.max(1, v)) / mx * 700;
        fr.cs.forEach((c, k) => { const y = 50 + k * 85; [[c.native, GREEN, 'graph'], [c.relational, RED, 'joins']].forEach(([v, col, l], j) => { ctx.save(); ctx.fillStyle = VCS.rgba(col, 0.6); ctx.fillRect(200, y + j * 30, X(v) - 200, 26); ctx.restore(); plot.label(ctx, `${l}: ${Math.round(v).toLocaleString('en')}`, X(v) + 8, y + j * 30 + 18, { size: 12, weight: 700, color: col }); }); plot.label(ctx, `${k + 1} hop${k ? 's' : ''}`, 185, y + 34, { size: 13, weight: 800, align: 'right', color: th.text }); });
        plot.label(ctx, 'log scale', 900, 410, { size: 11, align: 'right', color: th.muted });
        head.innerHTML = `<span class="ht-pill">COST</span><span class="ht-pill b">fan-out ${fan}</span><span class="ht-pill g">×${Math.round(Math.log2(1e6))} per join</span>`;
      } else if (fr.kind === 'fit') {
        [['Graph DB', 'friends of friends, fraud rings, routes', GREEN], ['Column store', 'sum and average over billions of rows', AMBER], ['Relational', 'transactions on single records', BLUE]].forEach(([t, s, c], k) => { ctx.save(); ctx.fillStyle = VCS.rgba(c, 0.12); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.fillRect(40 + k * 320, 120, 290, 140); ctx.strokeRect(40 + k * 320, 120, 290, 140); ctx.restore(); plot.label(ctx, t, 185 + k * 320, 180, { size: 15, weight: 800, align: 'center', color: th.text }); plot.label(ctx, s, 185 + k * 320, 210, { size: 12, align: 'center', color: th.muted }); });
        plot.label(ctx, '⚠ supernodes · hard to shard', 500, 320, { size: 14, weight: 800, align: 'center', color: RED });
        head.innerHTML = '<span class="ht-pill">FIT</span><span class="ht-pill b">connected questions</span><span class="ht-pill g">right store</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'start person', 0, 8, 1, start, v => { start = Math.round(v); kit.setFrames(build(), true); }, v => P[Math.round(v)]);
    kit.slider(ctrl, 'fan-out', 5, 200, 5, fan, v => { fan = Math.round(v); kit.setFrames(build(), true); }, v => `${Math.round(v)}`);
    return { frames: build(), render };
  });
})();
