/* VisualCS simulation — graph coverage: a graph with initial and final nodes, node and edge requirements, simple paths grown length by length, prime paths highlighted one at a time, a test path touring prime paths directly or with sidetrips plus its edge-pair coverage (sliders: graph, test path), and the subsumption hierarchy, from VCS.qe */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('graph-coverage-prime-paths', function (kit) {
    const Q = VCS.qe, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Graph coverage and prime paths');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#94a3b8';
    const GRAPHS = [
      { name: 'loop graph G', g: Q.G7, pos: { 1: [60, 200], 2: [170, 100], 3: [280, 200], 4: [400, 100], 5: [400, 300], 6: [560, 370], 7: [560, 200] }, tps: [[1, 2, 3, 5, 6, 5, 7], [1, 3, 4, 7], [1, 2, 3, 5, 7], [1, 3, 5, 6, 5, 6, 5, 7]] },
      { name: 'indexOf', g: Q.GIDX, pos: { 1: [60, 200], 2: [220, 200], 3: [400, 200], 4: [560, 110], 5: [220, 350] }, tps: [[1, 2, 5], [1, 2, 3, 2, 5], [1, 2, 3, 2, 3, 4], [1, 2, 3, 4]] },
      { name: 'exercise graph', g: Q.GEX, pos: { 1: [60, 220], 2: [220, 130], 3: [220, 40], 4: [380, 130], 5: [540, 60], 6: [540, 220], 7: [60, 370] }, tps: [[1, 2, 4, 5, 6, 1, 7], [1, 2, 3, 2, 4, 6, 1, 7], [1, 2, 3, 2, 4, 6, 1, 2, 4, 5, 6, 1, 7]] }
    ];
    let gi = 0, ti = 0;
    const P = s => '[' + s.join(', ') + ']';
    function drawGraph(ctx, th, G, hl, hc, nodeOn) {
      const { g, pos } = G, onE = new Set(), on = new Set(hl || []);
      if (hl) for (let k = 1; k < hl.length; k++) onE.add(hl[k - 1] + '>' + hl[k]);
      g.E.forEach(([a, b]) => { const [x1, y1] = pos[a], [x2, y2] = pos[b], rev = g.E.some(e => e[0] === b && e[1] === a), dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), ox = rev ? -dy / L * 7 : 0, oy = rev ? dx / L * 7 : 0, ux = dx / L * 22, uy = dy / L * 22; const hit = onE.has(a + '>' + b); plot.arrow(ctx, x1 + ux + ox, y1 + uy + oy, x2 - ux + ox, y2 - uy + oy, hit ? (hc || PURPLE) : SLATE, { w: hit ? 4 : 2 }); });
      g.N.forEach(n => { const [x, y] = pos[n], ini = g.init.includes(n), fin = g.fin.includes(n), lit = nodeOn ? nodeOn.has(n) : on.has(n); plot.circle(ctx, x, y, 20, lit ? (hc || PURPLE) : BLUE, { fill: VCS.rgba(lit ? (hc || PURPLE) : BLUE, lit ? 0.5 : 0.12), lw: fin ? 4 : 2 }); plot.label(ctx, String(n), x, y + 5, { size: 14, weight: 800, align: 'center', color: th.text }); if (ini) plot.label(ctx, 'start', x, y - 28, { size: 10, align: 'center', color: GREEN }); if (fin) plot.label(ctx, 'final', x, y + 36, { size: 10, align: 'center', color: RED }); });
    }
    function build() {
      const G = GRAPHS[gi], g = G.g, tp = G.tps[Math.min(ti, G.tps.length - 1)], f = [];
      f.push({ s: 0, kind: 'graph', t: `${G.name}: ${g.N.length} nodes, ${g.E.length} edges; initial ${P(g.init)}, final ${P(g.fin)}`, x: 'A test path runs from an initial node to a final node.' });
      f.push({ s: 1, kind: 'ncec', t: `Node coverage: ${g.N.length} TR · Edge coverage: ${g.E.length} TR · Edge-pair coverage: ${Q.edgePairs(g.E).length} TR`, x: 'Paths of length 0, up to 1, and up to 2.' });
      const sp = Q.simplePaths(g.N, g.E), maxL = Math.max(...sp.map(p => p.length - 1));
      for (let L = 0; L <= maxL; L++) { const these = sp.filter(p => p.length - 1 === L); f.push({ s: 2, kind: 'simple', L, these, total: sp.filter(p => p.length - 1 <= L).length, t: `Simple paths of length ${L}: ${these.length} (running total ${sp.filter(p => p.length - 1 <= L).length})`, x: 'Extend each path by one edge unless a node would repeat; a cycle back to the start ends it.' }); }
      const pp = Q.primePaths(g.N, g.E);
      pp.forEach((p, k) => f.push({ s: 3, kind: 'prime', p, k, pp, t: `Prime path ${k + 1}/${pp.length}: ${P(p)}${p.length > 1 && p[0] === p[p.length - 1] ? ' (round trip)' : ''}`, x: `${pp.length} prime paths out of ${sp.length} simple paths.` }));
      const tours = pp.map(q => ({ q, ...Q.tours(tp, q) })), ep = Q.edgePairs(g.E), epc = Q.graphCoverage([tp], ep);
      f.push({ s: 4, kind: 'tour', tp, tours, epc, t: `Test path ${P(tp)}: prime paths toured directly ${tours.filter(x => x.direct).length}, with sidetrips ${tours.filter(x => x.sidetrip).length} of ${pp.length}; edge pairs ${epc.met}/${epc.total}`, x: 'Best effort: tour directly where possible, then allow sidetrips.' });
      f.push({ s: 5, kind: 'hier', t: 'Subsumption: complete path ⊒ prime path ⊒ edge pair ⊒ edge ⊒ node; prime path ⊒ round trips; all-uses ⊒ edge', x: 'PPC does not subsume EPC when a node has a self-loop.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), G = GRAPHS[gi];
      const panel = (lines, title) => { plot.label(ctx, title, 640, 34, { size: 13, weight: 800, color: th.text }); lines.slice(0, 15).forEach(([t, c], k) => plot.label(ctx, t, 640, 60 + k * 24, { size: 12, color: c || th.text })); if (lines.length > 15) plot.label(ctx, `… ${lines.length - 15} more`, 640, 60 + 15 * 24, { size: 12, color: th.muted }); };
      if (fr.kind === 'graph') { drawGraph(ctx, th, G); panel(G.g.E.map(e => [`${e[0]} → ${e[1]}`]), 'Edges'); head.innerHTML = `<span class="ht-pill">GRAPH</span><span class="ht-pill b">${G.name}</span><span class="ht-pill g">${G.g.N.length} nodes</span>`; }
      else if (fr.kind === 'ncec') { drawGraph(ctx, th, G, null, null, new Set(G.g.N)); panel(Q.edgePairs(G.g.E).map(p => [P(p), AMBER]), 'Edge-pair TR'); head.innerHTML = '<span class="ht-pill">NC · EC · EPC</span><span class="ht-pill b">length 0, 1, 2</span><span class="ht-pill g">TR</span>'; }
      else if (fr.kind === 'simple') { drawGraph(ctx, th, G, fr.these[0]); panel(fr.these.map(p => [P(p) + (p.length > 1 && p[0] === p[p.length - 1] ? '  cycle' : ''), BLUE]), `Length ${fr.L} (${fr.these.length})`); head.innerHTML = `<span class="ht-pill">SIMPLE PATHS</span><span class="ht-pill b">length ${fr.L}</span><span class="ht-pill g">total ${fr.total}</span>`; }
      else if (fr.kind === 'prime') { const rt = fr.p.length > 1 && fr.p[0] === fr.p[fr.p.length - 1]; drawGraph(ctx, th, G, fr.p, rt ? AMBER : PURPLE); panel(fr.pp.map((p, k) => [P(p), k === fr.k ? (rt ? AMBER : PURPLE) : th.muted]), `Prime paths (${fr.pp.length})`); head.innerHTML = `<span class="ht-pill">PRIME PATHS</span><span class="ht-pill b">${fr.k + 1}/${fr.pp.length}</span><span class="ht-pill g">${rt ? 'round trip' : 'maximal'}</span>`; }
      else if (fr.kind === 'tour') { drawGraph(ctx, th, G, fr.tp, GREEN); panel(fr.tours.map(x => [`${P(x.q)}  ${x.direct ? 'direct' : x.sidetrip ? 'sidetrip' : x.detour ? 'detour' : '—'}`, x.direct ? GREEN : x.sidetrip ? AMBER : x.detour ? PURPLE : th.muted]), 'Prime path touring'); plot.label(ctx, `edge pairs ${fr.epc.met}/${fr.epc.total}`, 60, 415, { size: 13, weight: 800, color: th.text }); head.innerHTML = `<span class="ht-pill">TOURING</span><span class="ht-pill b">${fr.tours.filter(x => x.direct).length} direct</span><span class="ht-pill g">EPC ${fr.epc.met}/${fr.epc.total}</span>`; }
      else if (fr.kind === 'hier') {
        const N = { cp: [500, 40, 'Complete path', RED], pp: [300, 120, 'Prime path', PURPLE], du: [700, 120, 'All-du-paths', AMBER], rt: [470, 200, 'Complete round trip', PURPLE], srt: [620, 290, 'Simple round trip', PURPLE], ep: [180, 200, 'Edge-pair', BLUE], au: [760, 200, 'All-uses', AMBER], ad: [860, 280, 'All-defs', AMBER], ec: [300, 300, 'Edge', GREEN], nc: [300, 380, 'Node', GREEN] };
        [['cp', 'pp'], ['cp', 'du'], ['pp', 'ep'], ['pp', 'rt'], ['rt', 'srt'], ['du', 'au'], ['au', 'ad'], ['au', 'ec'], ['ep', 'ec'], ['ec', 'nc']].forEach(([a, b]) => plot.arrow(ctx, N[a][0], N[a][1] + 16, N[b][0], N[b][1] - 16, th.muted, { w: 1.8 }));
        Object.values(N).forEach(([x, y, t, c]) => { ctx.save(); ctx.fillStyle = VCS.rgba(c, 0.15); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.fillRect(x - 85, y - 16, 170, 32); ctx.strokeRect(x - 85, y - 16, 170, 32); ctx.restore(); plot.label(ctx, t, x, y + 5, { size: 12, weight: 800, align: 'center', color: th.text }); });
        head.innerHTML = '<span class="ht-pill">SUBSUMPTION</span><span class="ht-pill b">graph</span><span class="ht-pill g">data flow</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'graph', 0, 2, 1, gi, v => { gi = Math.round(v); kit.setFrames(build(), true); }, v => GRAPHS[Math.round(v)].name);
    kit.slider(ctrl, 'test path', 0, 3, 1, ti, v => { ti = Math.round(v); kit.setFrames(build(), true); }, v => { const G = GRAPHS[gi]; return P(G.tps[Math.min(Math.round(v), G.tps.length - 1)]); });
    return { frames: build(), render };
  });
})();
