/* VisualCS content — Euler circuits, Fleury's algorithm & the Chinese postman problem (sections A–M). Simulation: js/viz/euler-paths.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const GK = VCS.G;

  /** Connected when ignoring isolated vertices. */
  function connectedEdges(G, alive) {
    const live = G.edges.filter(e => !alive || alive[e.id]);
    if (!live.length) return true;
    const A = {}; live.forEach(e => { (A[e.u] = A[e.u] || []).push(e.v); (A[e.v] = A[e.v] || []).push(e.u); });
    const start = live[0].u, seen = new Set([start]), st = [start];
    while (st.length) { const x = st.pop(); (A[x] || []).forEach(y => { if (!seen.has(y)) { seen.add(y); st.push(y); } }); }
    return Object.keys(A).every(v => seen.has(v));
  }
  function classify(G) {
    const d = GK.deg(G), odd = G.nodes.filter(n => d[n] % 2), conn = connectedEdges(G);
    const kind = !conn ? 'none' : odd.length === 0 ? 'circuit' : odd.length === 2 ? 'path' : 'none';
    return { d, odd, conn, kind };
  }
  /** Is edge e a bridge of the remaining graph (removing it disconnects its ends)? */
  function isBridge(G, alive, e) {
    const A = {}; G.edges.forEach(f => { if (!alive[f.id] || f.id === e.id) return; (A[f.u] = A[f.u] || []).push(f.v); (A[f.v] = A[f.v] || []).push(f.u); });
    const seen = new Set([e.u]), st = [e.u];
    while (st.length) { const x = st.pop(); (A[x] || []).forEach(y => { if (!seen.has(y)) { seen.add(y); st.push(y); } }); }
    return !seen.has(e.v);
  }
  /** Fleury: from the current vertex take a non-bridge edge whenever possible. Records every decision. */
  function fleury(G, start) {
    const alive = Object.fromEntries(G.edges.map(e => [e.id, true])), steps = [], route = [start];
    let cur = start;
    for (let k = 0; k < G.edges.length; k++) {
      const cands = G.edges.filter(e => alive[e.id] && (e.u === cur || e.v === cur)).sort((a, b) => { const oa = a.u === cur ? a.v : a.u, ob = b.u === cur ? b.v : b.u; return oa < ob ? -1 : oa > ob ? 1 : a.id - b.id; });
      if (!cands.length) break;
      const info = cands.map(e => ({ e, to: e.u === cur ? e.v : e.u, bridge: cands.length > 1 && isBridge(G, alive, e) }));
      const pick = info.find(c => !c.bridge) || info[0];
      steps.push({ at: cur, cands: info, pick, forced: info.every(c => c.bridge) || info.length === 1 });
      alive[pick.e.id] = false; cur = pick.to; route.push(cur);
    }
    return { route, steps, complete: steps.length === G.edges.length };
  }
  function dijkstra(G, s) {
    const A = GK.adj(G), dist = {}, prev = {}, done = new Set();
    G.nodes.forEach(n => { dist[n] = Infinity; }); dist[s] = 0;
    while (done.size < G.nodes.length) {
      let u = null; G.nodes.forEach(n => { if (!done.has(n) && (u == null || dist[n] < dist[u])) u = n; });
      if (u == null || dist[u] === Infinity) break; done.add(u);
      A[u].forEach(({ to, w, id }) => { if (dist[u] + w < dist[to]) { dist[to] = dist[u] + w; prev[to] = { from: u, id }; } });
    }
    return { dist, prev };
  }
  function pathEdges(sp, t) { const ids = []; for (let x = t; sp.prev[x]; x = sp.prev[x].from) ids.unshift(sp.prev[x].id); return ids; }
  /** All perfect matchings of a list. */
  function pairings(list) {
    if (!list.length) return [[]];
    const [a, ...rest] = list, out = [];
    rest.forEach((b, i) => { pairings(rest.filter((_, j) => j !== i)).forEach(p => out.push([[a, b], ...p])); });
    return out;
  }
  /** Chinese postman: cheapest closed walk using every edge at least once. */
  function postman(G) {
    const c = classify(G), base = G.edges.reduce((s, e) => s + e.w, 0);
    if (!c.conn) return { error: 'the graph is not connected', c };
    if (c.odd.length > 10) return { error: 'too many odd vertices to list every pairing here', c };
    const sp = Object.fromEntries(c.odd.map(o => [o, dijkstra(G, o)]));
    const options = pairings(c.odd).map(p => ({ pairs: p.map(([a, b]) => ({ a, b, d: sp[a].dist[b], path: pathEdges(sp[a], b) })) })).map(o => ({ ...o, cost: o.pairs.reduce((s, x) => s + x.d, 0) }));
    const best = options.reduce((m, o) => (o.cost < m.cost ? o : m), options[0]);
    const dup = best.pairs.flatMap(p => p.path);
    const H = { nodes: G.nodes, edges: [...G.edges.map(e => ({ ...e })), ...dup.map((id, i) => ({ ...G.edges[id], id: G.edges.length + i, dupOf: id }))], directed: false, pos: G.pos, weighted: G.weighted };
    const tour = fleury(H, G.nodes.includes('A') ? 'A' : G.nodes[0]);
    return { c, base, options, best, dup, H, tour, total: base + best.cost };
  }
  const presets = {
    bridges: { name: 'Seven bridges', text: `N A\nN A\nN E\nS A\nS A\nS E\nA E\n@N 300 60\n@A 140 200\n@E 460 200\n@S 300 340` },
    envelope: { name: 'Open envelope', text: `A B\nB C\nC D\nD A\nA C\nB D\nC E\nD E\n@A 160 340\n@B 440 340\n@C 440 170\n@D 160 170\n@E 300 50` },
    bowtie: { name: 'Bow tie', text: `A B\nB C\nC A\nC D\nD E\nE C\n@A 80 100\n@B 80 300\n@C 300 200\n@D 520 100\n@E 520 300` },
    streets: { name: 'Postman (weighted)', text: `A B 4\nA D 3\nB C 5\nB E 2\nC F 6\nD E 7\nE F 3\nD G 4\nE G 5\nF G 8\n@A 80 80\n@B 300 60\n@C 520 80\n@D 80 300\n@E 300 230\n@F 520 300\n@G 300 360` }
  };
  VCS.euler = { classify, isBridge, fleury, dijkstra, pairings, postman, presets, connectedEdges };

  VCS.defineTopic('euler-paths', {
    tagline: 'Can you draw the figure without lifting your pen or retracing a line? Count the <b>odd vertices</b>: zero means a closed Euler circuit, two means an open Euler trail, more means impossible — and then the postman repeats the cheapest streets.',
    A: {
      what: 'An Euler circuit is a closed trail using every edge exactly once; an Euler trail (path) is an open one. A connected graph has an Euler circuit iff every vertex has even degree, and an Euler trail iff exactly two vertices are odd (the trail starts at one and ends at the other). Fleury’s algorithm constructs the route; the Chinese postman problem extends it to graphs with odd vertices by repeating the cheapest set of edges.',
      why: 'Routes that must cover every street — mail delivery, snow ploughs, garbage trucks, road inspection, drawing machines — are edge-covering problems. Euler’s theorem decides feasibility instantly and the postman algorithm minimises the extra distance.',
      problem: 'Traverse every edge (street) of a network, returning to the start, with the minimum total length.',
      where: 'Postal and refuse routing, street sweeping, network cable inspection, pen plotters and CNC paths, DNA fragment assembly (Eulerian paths in de Bruijn graphs).',
      happens: 'Check connectivity and list odd vertices → 0 odd: circuit; 2 odd: trail from one to the other → Fleury: from the current vertex take any edge that is not a bridge of what is left (unless forced) → for the postman with odd vertices: compute shortest paths between them, choose the cheapest pairing, duplicate those paths, then find an Euler circuit of the augmented graph.',
      model: '<b>Every entrance needs an exit:</b> each time a route passes through a vertex it uses two edge-ends, so every vertex except the start and end must have even degree.',
      outcomes: ['State and justify Euler’s conditions for circuits and trails.', 'Apply Fleury’s algorithm and recognise bridges.', 'Explain the Königsberg bridges problem.', 'Solve the Chinese postman problem by pairing odd vertices.', 'Compare Euler (edges) with Hamilton (vertices) problems.']
    },
    B: {
      title: 'The postman’s morning round',
      story: 'A postman must walk down every street of a neighbourhood and get back to the depot. If every junction has an even number of streets, every time he walks into a junction there is an unused street to leave by — he never needs to repeat a street. But at a junction with three streets he will have to come back along one of them. Odd junctions come in pairs, so he plans which pairs to join with repeated walking, choosing the pairing that adds the fewest metres.',
      life: [['🏤', 'Depot', 'Start vertex.'], ['🛣️', 'Street', 'Edge (weight = length).'], ['🚦', 'Junction with 3 streets', 'Odd vertex.'], ['🔁', 'Walking a street twice', 'Duplicated edge.'], ['🧭', 'Never cut yourself off', 'Avoid bridges (Fleury).']],
      tech: [['deg(v) even ∀v', 'Euler circuit exists', 'Connected graph.'], ['Exactly 2 odd', 'Euler trail', 'Start/end at odd vertices.'], ['Bridge', 'Edge whose removal disconnects', 'Take last.'], ['Pairing', 'Perfect matching of odd vertices', 'Minimise total distance.'], ['Total route', 'Σ edges + best pairing', 'Postman length.']],
      map: [['Königsberg’s seven bridges', '4 odd vertices', 'No Euler trail.'], ['Drawing an envelope in one stroke', '2 odd vertices', 'Start at a bottom corner.'], ['Snow plough routes', 'Chinese postman', 'Repeat the cheapest streets.']],
      reality: 'For many odd vertices, the best pairing is found with a minimum-weight perfect matching algorithm (Edmonds) in polynomial time, not by listing all pairings.'
    },
    C: {
      intro: 'Decide, construct, and repair.',
      math: `<div class="formula">Euler circuit ⇔ connected and all degrees even &nbsp;&nbsp; Euler trail ⇔ connected and exactly 2 odd vertices</div>
        <div class="formula" style="font-size:1rem">Postman length = Σ w(e) + min over pairings of Σ d(oddᵢ, oddⱼ) &nbsp;&nbsp; number of pairings of 2k odd vertices = (2k − 1)!! = 1·3·5·…·(2k − 1)</div>`,
      diagram: {
        w: 1100, h: 250, title: 'Euler and Chinese postman decision flow', desc: 'Start by checking connectivity and counting odd vertices. With none, run Fleury for a circuit; with two, run Fleury from an odd vertex for a trail. Otherwise the postman pairs odd vertices by shortest paths, duplicates the cheapest pairing to make every degree even, and then finds an Euler circuit.',
        nodes: [['g', 20, 95, 150, 64, 'Graph', 'connected?', 'slate'], ['odd', 210, 95, 170, 64, 'Count odd vertices', 'always even', 'blue'], ['c', 440, 20, 170, 56, '0 odd', 'Euler circuit', 'green'], ['t', 440, 100, 170, 56, '2 odd', 'Euler trail', 'green'], ['p', 440, 180, 170, 56, '4+ odd', 'not Eulerian', 'amber'], ['pair', 660, 180, 200, 56, 'Cheapest pairing', 'shortest paths', 'purple'], ['fl', 900, 100, 180, 64, 'Fleury', 'avoid bridges', 'green']],
        edges: [['g', 'odd', ''], ['odd', 'c', ''], ['odd', 't', ''], ['odd', 'p', ''], ['p', 'pair', 'postman'], ['c', 'fl', ''], ['t', 'fl', ''], ['pair', 'fl', 'duplicate']]
      },
      legend: [['amber', 'Odd vertices block an Euler circuit'], ['purple', 'Repeating edges evens the degrees']]
    },
    D: {
      intro: '<b>Euler</b> mode classifies the graph and runs Fleury’s algorithm one edge at a time: the current vertex is ringed, candidate edges are highlighted (red dashed = bridge of the remaining graph, avoided unless forced), and used edges get their order number. <b>Chinese postman</b> mode lists every pairing of odd vertices with its shortest-path cost, duplicates the cheapest, and walks the resulting circuit. Click a vertex to start Fleury there.',
      whatif: 'Start the open envelope at a top vertex: Fleury cannot finish, because an Euler trail must start at an odd vertex. On “Seven bridges” every land mass is odd, so no trail exists — the postman would have to repeat two bridges.',
      reality: 'Fleury’s bridge test is done by a connectivity search after tentatively removing the edge (simple but O(m²) overall); Hierholzer’s algorithm splices cycles in O(m) and is used in practice.'
    },
    E: [
      ['Check connectivity', 'All edges must lie in one component (isolated vertices are ignored).', 'Otherwise no single route can cover everything.', 'Analyst', 'Graph', 'Connected?', 'Count degrees.'],
      ['Count odd vertices', 'List vertices of odd degree.', 'Decides circuit / trail / neither.', 'Analyst', 'Degrees', 'Odd set', 'Choose start.'],
      ['Choose the start', 'Circuit: any vertex. Trail: one of the two odd vertices.', 'A trail must start and end at the odd vertices.', 'Analyst', 'Odd set', 'Start', 'Fleury.'],
      ['Fleury step', 'From the current vertex, take an unused edge that is not a bridge of the remaining graph — unless it is the only option.', 'Never strands unused edges.', 'Algorithm', 'Remaining graph', 'Next edge', 'Repeat.'],
      ['Postman pairing', 'If 4+ odd vertices: shortest paths between them, choose the cheapest perfect pairing, duplicate those paths.', 'Makes every degree even at minimum cost.', 'Algorithm', 'Odd vertices', 'Augmented graph', 'Circuit.'],
      ['Report the route', 'Euler circuit of the (augmented) graph; length = Σ edges + pairing cost.', 'The optimal postman tour.', 'Analyst', 'Route', 'Tour + length', 'Done.']
    ],
    F: [
      { term: 'Euler circuit / trail', alias: ['euler circuit', 'euler trail', 'euler path', 'eulerian', 'semi-eulerian', 'unicursal'], def: 'Closed / open trail containing every edge exactly once.', purpose: 'Cover every edge with no repetition.', how: 'Degree conditions.', example: 'Bow tie has a circuit; open envelope a trail.', related: 'Fleury', deep: '<p>Directed version: in-degree = out-degree at every vertex.</p>' },
      { term: 'Euler’s theorem', alias: ['euler theorem', 'even degree', 'odd vertices', 'konigsberg', 'königsberg'], def: 'A connected graph has an Euler circuit iff all degrees are even.', purpose: 'Instant feasibility test.', how: 'Count odd vertices.', example: 'Königsberg: degrees 5, 3, 3, 3 → impossible.', related: 'Handshaking lemma', deep: '<p>Euler (1736) founded graph theory with this problem.</p>' },
      { term: 'Bridge (cut edge)', alias: ['bridge', 'cut edge', 'isthmus'], def: 'An edge whose removal increases the number of components.', purpose: 'Fleury must cross bridges last.', how: 'Remove the edge and test reachability.', example: 'In the bow tie, no edge is a bridge until the end.', related: 'Fleury', deep: '<p>Tarjan’s algorithm finds all bridges in O(n + m).</p>' },
      { term: 'Fleury’s algorithm', alias: ['fleury', 'fleury algorithm'], def: 'Build an Euler trail by never taking a bridge of the remaining graph unless forced.', purpose: 'Constructive proof.', how: 'Repeat: pick a non-bridge edge from the current vertex.', example: 'Simulation.', related: 'Hierholzer', deep: '<p>Simple to apply by hand; slower than Hierholzer.</p>' },
      { term: 'Hierholzer’s algorithm', alias: ['hierholzer'], def: 'Walk until stuck (a cycle), then splice in sub-cycles from vertices with unused edges.', purpose: 'O(m) Euler circuit.', how: 'Stack-based.', example: 'Used in DNA assembly.', related: 'Fleury', deep: '<p>No bridge tests needed.</p>' },
      { term: 'Chinese postman problem', alias: ['chinese postman', 'route inspection', 'postman'], def: 'Shortest closed walk traversing every edge at least once.', purpose: 'Minimal covering routes.', how: 'Pair odd vertices by shortest paths; duplicate the cheapest pairing.', example: 'Postman (weighted) preset.', related: 'Pairing', deep: '<p>Named after Kwan Mei-Ko (1962).</p>' },
      { term: 'Pairing odd vertices', alias: ['pairing', 'perfect matching', 'odd vertex pairing'], def: 'Partition odd vertices into pairs; each pair is joined by a shortest path.', purpose: 'Make all degrees even.', how: 'List (2k − 1)!! pairings and choose the minimum.', example: '4 odd vertices → 3 pairings.', related: 'Chinese postman', deep: '<p>Large instances use minimum-weight perfect matching.</p>' }
    ],
    G: function () {
      const E = VCS.euler, P = E.postman(GK.parse(presets.streets.text));
      const env = GK.parse(presets.envelope.text), ce = E.classify(env), fe = E.fleury(env, ce.odd[0]);
      return {
        intro: 'Weighted street network (preset “Postman”): edges AB 4, AD 3, BC 5, BE 2, CF 6, DE 7, EF 3, DG 4, EG 5, FG 8. Find the shortest closed route covering every street.',
        steps: [
          ['Degrees and odd vertices', `<div class="calc">${Object.entries(P.c.d).map(([v, d]) => `${v}:${d}`).join('  ')}\nodd: ${P.c.odd.join(', ')} → not Eulerian; total street length ${P.base}</div>`],
          ['All pairings', `<div class="calc">${P.options.map(o => `${o.pairs.map(p => `${p.a}${p.b}=${p.d}`).join(' + ')} = ${o.cost}${o === P.best ? '  ← min' : ''}`).join('\n')}</div>`],
          ['Duplicate the cheapest paths', `<div class="calc">${P.best.pairs.map(p => `${p.a}–${p.b}: repeat ${p.path.map(id => P.H.edges[id].u + P.H.edges[id].v).join(', ')}`).join('\n')}</div>`],
          ['Euler circuit of the augmented graph', `<div class="calc">${P.tour.route.join(' → ')}</div>`],
          ['Second example — open envelope', `<div class="calc">odd vertices ${ce.odd.join(', ')} → Euler trail from ${ce.odd[0]}\nFleury: ${fe.route.join(' → ')}</div>`]
        ],
        result: `<p>Minimum postman route length = ${P.base} + ${P.best.cost} = <b>${P.total}</b>. The envelope can be drawn in one stroke starting at ${ce.odd[0]} and ending at ${ce.odd[1]}.</p>`,
        interpret: 'Odd vertices are the only obstruction; the postman pays exactly the cheapest way to pair them up. Everything else is traversed once.',
        tryit: ['A graph has 6 odd vertices. How many pairings must be compared by listing?', '<p>5 × 3 × 1 = <b>15</b>.</p>']
      };
    },
    H: {
      tables: [{ title: 'Euler vs Hamilton', head: ['', 'Euler', 'Hamilton'], rows: [['Covers', 'Every edge once', 'Every vertex once'], ['Test', 'Degrees (easy)', 'No simple test (NP-complete)'], ['Construction', 'Fleury / Hierholzer, polynomial', 'Search / DP, exponential'], ['Optimisation', 'Chinese postman (polynomial)', 'TSP (NP-hard)']] },
        { title: 'Classification by odd vertices (connected graph)', head: ['Odd vertices', 'Result', 'Start'], rows: [['0', 'Euler circuit', 'Anywhere'], ['2', 'Euler trail', 'One odd vertex'], ['4, 6, …', 'Neither — postman repeats edges', '—']] }],
      choose: { options: ['Fleury', 'Hierholzer', 'Chinese postman'], questions: [['Working by hand on a small graph?', [3, 1, 1], [0, 0, 0], 'Fleury is intuitive.'], ['Large graph, all degrees even?', [0, 3, 1], [1, 0, 0], 'Linear time.'], ['Odd vertices and you must cover every edge?', [0, 0, 3], [1, 1, 0], 'Pair and duplicate.']] }
    },
    I: {
      adv: [['Instant test', 'Just count odd degrees.'], ['Polynomial', 'Postman solvable efficiently.'], ['Constructive', 'Algorithms give the route.'], ['Practical', 'Street-covering logistics.']],
      dis: [['Fleury is slow', 'Repeated bridge tests.'], ['Listing pairings explodes', '(2k − 1)!!.'], ['Undirected model', 'One-way streets need the directed version.']],
      lim: [['Mixed graphs', 'Mixed postman is NP-hard.'], ['Capacities', 'Multiple vehicles → arc routing problems.'], ['Time windows', 'Beyond the model.']],
      apps: [['Mail & refuse', 'Postman routes.'], ['Snow ploughs', 'Cover all roads.'], ['Plotters', 'Minimise pen-up moves.'], ['Genomics', 'Eulerian assembly.']]
    },
    J: {
      defs: [['Euler circuit', `A closed trail using ${kw('every edge exactly once')}.`], ['Bridge', `An edge whose removal ${kw('disconnects')} the graph.`], ['Chinese postman', `Shortest closed walk covering ${kw('every edge at least once')}.`]],
      two: [['Why must an Euler circuit have even degrees?', `<p>Every visit ${kw('enters and leaves')}, using two edge-ends.</p>`], ['Where does an Euler trail start?', `<p>At one of the ${kw('two odd vertices')}.</p>`], ['Why can’t Königsberg be toured?', `<p>${kw('Four odd vertices')}.</p>`]],
      five: [['Apply Fleury to the open envelope.', '<p>Start at an odd bottom corner; avoid bridges; finish at the other corner.</p>'], ['Solve a postman problem with 4 odd vertices.', '<p>Section G.</p>']],
      ten: [['Explain Euler’s theorem, Fleury’s algorithm and the Chinese postman problem with a worked example.', '<p>Definitions → theorem and proof idea → Königsberg → Fleury with bridges → postman: pairings, shortest paths, augmented graph → worked example → applications.</p>']],
      numerical: [['Pairings of 8 odd vertices?', '<div class="calc">7 × 5 × 3 × 1 = <span class="hl">105</span></div>'], ['Edges total 46, best pairing 9. Postman length?', '<div class="calc"><span class="hl">55</span></div>']],
      marks: '<ul class="mb-0"><li>Odd vertices: 2.</li><li>Pairings & costs: 3.</li><li>Augmented graph: 2.</li><li>Route & length: 3.</li></ul>',
      keywords: ['Euler circuit', 'Euler trail', 'even degree', 'odd vertices', 'bridge', 'Fleury', 'Hierholzer', 'Chinese postman', 'pairing', 'shortest path']
    },
    K: [
      { t: 'mcq', q: 'A connected graph has odd vertices B and E only. Which exists?', o: ['Euler circuit', 'Euler trail from B to E', 'Neither', 'Hamiltonian cycle'], a: 1, why: 'Exactly two odd vertices.', no: ['Needs 0 odd.', null, 'Trail exists.', 'Unrelated.'] },
      { t: 'tf', q: 'True or false: Fleury’s algorithm never crosses a bridge.', a: false, why: 'Only when no other choice remains.' },
      { t: 'num', q: 'How many ways can 6 odd vertices be paired?', a: 15, tol: 0, why: '5·3·1.' },
      { t: 'fill', q: 'An edge whose removal disconnects the graph is called a ____.', a: ['bridge', 'cut edge'], why: 'Definition.' },
      { t: 'mcq', q: 'In the Königsberg graph, how many vertices have odd degree?', o: ['0', '2', '4', '1'], a: 2, why: 'All four land masses.', no: ['No.', 'No.', null, 'Impossible.'] },
      { t: 'scn', q: 'A snow plough must clear every street and return. Streets total 30 km; the cheapest odd-vertex pairing adds 4 km. Minimum route?', o: ['30 km', '34 km', '38 km', '26 km'], a: 1, why: 'Σ edges + pairing.', no: ['Ignores repeats.', null, 'Double counting.', 'Too short.'] },
      { t: 'num', q: 'Postman route: streets total 46, pairing 9. Length?', a: 55, tol: 0, why: '46 + 9.' },
      { t: 'order', q: 'Order the Chinese postman method.', o: ['List odd vertices', 'Compute shortest paths between them', 'Choose the cheapest pairing', 'Duplicate those paths', 'Find an Euler circuit'], why: 'Algorithm.' },
      { t: 'match', q: 'Match the case.', o: [['0 odd vertices', 'Euler circuit'], ['2 odd vertices', 'Euler trail'], ['4 odd vertices', 'Repeat edges (postman)'], ['Disconnected edges', 'No covering trail']], why: 'Theorem.' },
      { t: 'tf', q: 'True or false: every graph has an even number of odd-degree vertices.', a: true, why: 'Handshaking lemma.' },
      { t: 'mcq', q: 'Euler problems concern edges; Hamilton problems concern…', o: ['Faces', 'Vertices', 'Bridges', 'Weights'], a: 1, why: 'Visit each vertex once.', no: ['No.', null, 'No.', 'No.'] }
    ],
    L: { scenario: 'A friend running a delivery route asks why some neighbourhoods force them to drive the same street twice.', model: '<p>“Think of each junction: every time you arrive you need an unused street to leave by. If every junction has an <b>even</b> number of streets, that always works and you can cover everything exactly once and get home — an Euler circuit. A junction with an <b>odd</b> number of streets will strand you once, and odd junctions always come in pairs. So you pick which pairs to join with repeat driving, choosing the pairing whose shortest connecting routes add the least distance. Your best route is the total street length plus that cheapest pairing.”</p>', checklist: ['Even vs odd junctions', 'Euler circuit', 'Odd vertices in pairs', 'Shortest paths between odd vertices', 'Cheapest pairing', 'Total length'] },
    M: {
      myths: [['Any connected graph can be drawn in one stroke.', 'Only with 0 or 2 odd vertices.', ''], ['Fleury can start anywhere for a trail.', 'Must start at an odd vertex.', ''], ['Euler and Hamilton are the same.', 'Edges vs vertices.', ''], ['The postman repeats every edge at odd vertices.', 'Only the cheapest pairing paths.', ''], ['Bridges can never be crossed.', 'Crossed when forced.', '']],
      sheet: { def: 'Euler circuit ⇔ connected, all even; trail ⇔ 2 odd. Postman = Σ w + cheapest odd pairing.', flow: 'odd vertices → (0: circuit, 2: trail, 4+: pair & duplicate) → Fleury', points: ['Odd vertices come in pairs.', 'Fleury avoids bridges.', 'Pairings: (2k − 1)!!.', 'Use shortest paths for pairing costs.', 'Hierholzer is O(m).'], keywords: ['Euler', 'odd vertex', 'bridge', 'Fleury', 'postman'], formula: 'L = Σ w(e) + min pairing' }
    }
  });
})();
