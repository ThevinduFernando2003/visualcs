/* VisualCS content — triangle counting: wedges (open triplets), closed triplets and triangles, the global and local clustering coefficients for undirected and directed graphs, counting by trace(A³)/6, the node-iterator and degree-ordered forward (edge-iterator) algorithms with their costs, and applications in social networks, spam detection and community structure (sections A–M). Simulation: js/viz/triangle-counting.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const adjOf = (n, E) => { const a = Array.from({ length: n }, () => new Set()); E.forEach(([u, v]) => { a[u].add(v); a[v].add(u); }); return a; };
  /** trace(A³)/6 with the cubic matrix products counted. */
  function matrix(n, E) { const A = Array.from({ length: n }, () => Array(n).fill(0)); E.forEach(([u, v]) => { A[u][v] = A[v][u] = 1; }); const mul = (X, Y) => X.map((r, i) => Y[0].map((_, j) => { let s = 0; for (let k = 0; k < n; k++) s += r[k] * Y[k][j]; return s; })); const A3 = mul(mul(A, A), A); let tr = 0; for (let i = 0; i < n; i++) tr += A3[i][i]; return { tri: tr / 6, trace: tr, diag: A3.map((r, i) => r[i]), ops: 2 * n ** 3 }; }
  /** Node iterator: for every node, test every pair of neighbours. */
  function nodeIterator(adj) { let t = 0, ops = 0; adj.forEach(nb => { const a = [...nb]; for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) { ops++; if (adj[a[i]].has(a[j])) t++; } }); return { tri: t / 3, ops }; }
  /** Forward / degree-ordered edge iterator: orient edges low→high rank, intersect out-lists. */
  function forward(adj) { const n = adj.length, rank = [...Array(n).keys()].sort((a, b) => adj[a].size - adj[b].size || a - b), pos = Array(n); rank.forEach((v, i) => { pos[v] = i; }); const out = adj.map((nb, v) => new Set([...nb].filter(u => pos[u] > pos[v]))); let t = 0, ops = 0; out.forEach((nb, v) => nb.forEach(u => { const [small, big] = out[v].size < out[u].size ? [out[v], out[u]] : [out[u], out[v]]; small.forEach(w => { ops++; if (big.has(w)) t++; }); })); return { tri: t, ops }; }
  /** Triplets, wedges and clustering coefficients. */
  function clustering(adj) { const n = adj.length; let triplets = 0, closed = 0; const local = adj.map((nb, v) => { const k = nb.size, a = [...nb]; let e = 0; for (let i = 0; i < k; i++) for (let j = i + 1; j < k; j++) if (adj[a[i]].has(a[j])) e++; triplets += k * (k - 1) / 2; closed += e; return k < 2 ? 0 : 2 * e / (k * (k - 1)); }); return { triplets, closed, open: triplets - closed, global: triplets ? closed / triplets : 0, local, avgLocal: local.reduce((a, b) => a + b, 0) / n }; }
  const rng = seed => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const gnp = (n, p, seed) => { const r = rng(seed), E = []; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (r() < p) E.push([i, j]); return E; };
  /** Ring lattice: each node linked to k/2 neighbours on each side. */
  const ring = (n, k) => { const E = []; for (let i = 0; i < n; i++) for (let d = 1; d <= k / 2; d++) E.push([i, (i + d) % n]); return E; };
  /** The worked example: A–E, 5 triangles and 4 open triplets. */
  const NAMES = ['A', 'B', 'C', 'D', 'E'];
  const EX = [[0, 1], [0, 4], [1, 2], [1, 3], [1, 4], [2, 3], [2, 4], [3, 4]];
  const listTriangles = adj => { const out = []; const n = adj.length; for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) for (let c = b + 1; c < n; c++) if (adj[a].has(b) && adj[b].has(c) && adj[a].has(c)) out.push([a, b, c]); return out; };
  VCS.tri = { adjOf, matrix, nodeIterator, forward, clustering, gnp, ring, NAMES, EX, listTriangles };

  VCS.defineTopic('triangle-counting', {
    tagline: '<b>Triangles</b> measure how tightly a network knits together. The <b>clustering coefficient</b> is the fraction of connected triplets that close into triangles — globally, or around one node. Count them with <b>trace(A³)/6</b>, or faster by intersecting neighbour lists.',
    A: {
      what: 'In an undirected graph, a triplet is three nodes connected by two edges (an open triplet, or wedge) or by three edges (a closed triplet). A triangle is a cycle of three edges; it contains three closed triplets, one centred on each of its nodes. The number of triplets centred at node v is kᵥ(kᵥ − 1)/2, where kᵥ is its degree, so the total number of triplets is Σ kᵥ(kᵥ − 1)/2. The clustering coefficient measures how much nodes tend to cluster together. The global clustering coefficient (transitivity) is C = (number of closed triplets) / (total number of triplets) = 3 × (number of triangles) / (number of connected triplets): the probability that two neighbours of a node are themselves neighbours. The local clustering coefficient of node i quantifies how close its neighbourhood Nᵢ is to a clique: with kᵢ = |Nᵢ| neighbours there could be kᵢ(kᵢ − 1)/2 undirected edges between them, so Cᵢ = 2eᵢ / (kᵢ(kᵢ − 1)), where eᵢ is the number of edges actually present among them; in a directed graph, where (u, v) and (v, u) are different, kᵢ(kᵢ − 1) links are possible and Cᵢ = eᵢ / (kᵢ(kᵢ − 1)). The average of the local coefficients (Watts–Strogatz) is a second global measure; it weights low-degree nodes more heavily than the transitivity does. For example, take nodes A–E with edges AB, AE, BC, BD, BE, CD, CE, DE: B, C, D, E form a 4-clique (4 triangles) and A closes one more with B and E, so there are 5 triangles = 15 closed triplets and 4 open ones (ABC, ABD, ACE, ADE), giving C = 15/19 ≈ 0.79; node C’s neighbours B, D, E are all linked, so C_C = 2·3/(3·2) = 1, while node B has 4 of 6 possible links among its neighbours, C_B = 2/3. A simple algorithm uses the adjacency matrix A: entry (A³)ᵢᵢ counts closed walks of length 3 from i to i; each triangle through i is walked twice (two directions), and each triangle has three vertices, so the number of triangles is trace(A³)/6. It is elegant but costs Θ(n³) time (or Θ(n^ω) with fast matrix multiplication) and Θ(n²) memory, hopeless for sparse graphs with millions of nodes. The node-iterator checks, for every node, every pair of its neighbours for an edge: O(Σ kᵥ²), which is dominated by high-degree hubs. The edge-iterator intersects the neighbour lists of the two ends of each edge. The forward (degree-ordered) algorithm orients every edge from the lower-degree to the higher-degree endpoint and intersects only these out-lists, so each triangle is found exactly once and the total cost is O(m^1.5) — optimal in the worst case and fast on skewed real-world degree distributions. Large-scale systems also use approximate counting by sampling wedges or edges, and streaming algorithms. Applications include the community structure of social graphs (Facebook’s friend graph has high clustering), features for classifying web pages as spam or non-spam (spam hosts have unusual triangle counts), thematic structure of the web through reciprocal links, and measuring the cohesiveness of communities. Random graphs G(n, p) have C ≈ p, tiny for sparse graphs, while real networks and ring lattices have high clustering — the “small-world” signature when combined with short paths.',
      why: 'Clustering is one of the defining properties of real networks; triangle counts feed community detection, link prediction, spam detection and graph-database statistics.',
      problem: 'Count triangles and compute clustering coefficients efficiently on large sparse graphs.',
      where: 'Social-network analysis, web spam detection, biological networks, graph databases and benchmarks (GraphChallenge), recommendation and link prediction.',
      happens: 'Count triplets per node (k(k − 1)/2) → count closed ones (triangles) → C = closed/all; local Cᵢ = 2eᵢ/(kᵢ(kᵢ − 1)).',
      model: '<b>Friends of friends:</b> if two of your friends know each other, your trio is a closed triangle. The clustering coefficient asks what fraction of your friend-pairs are also friends.',
      outcomes: ['Define wedges, triplets and triangles.', 'Compute global and local clustering coefficients.', 'Count triangles with trace(A³)/6 and explain why.', 'Compare node-iterator and forward algorithms.', 'Interpret clustering in real networks.']
    },
    B: {
      title: 'The friend group that almost closes',
      story: 'Five colleagues: Bea, Chen, Dev and Eli all know each other, and Ari knows only Bea and Eli, who are friends. There are five triangles: the four inside the clique, plus Ari–Bea–Eli. There are four “almost” triangles, where Ari and Chen or Ari and Dev share a friend but have never met. The team’s clustering coefficient is 15/19 ≈ 0.79, far above a random group’s. A link-prediction system would suggest introducing Ari to Chen and Dev, because each pair closes two of the open wedges.',
      life: [['👥', 'Friends of friends', 'Triadic closure.'], ['🏢', 'Office cliques', 'Dense communities.'], ['🔗', 'Mutual follows', 'Reciprocal links.'], ['📧', 'Spam networks', 'Unusual triangles.'], ['🧬', 'Protein complexes', 'Dense modules.']],
      tech: [['trace(A³)/6', 'Matrix method', ''], ['Forward algorithm', 'O(m^1.5)', ''], ['Wedge sampling', 'Approximation', ''], ['NetworkX transitivity', 'Library', '']],
      map: [['Two of your friends know each other', 'Closed triplet', ''], ['They don’t', 'Wedge', ''], ['Trio of mutual friends', 'Triangle', ''], ['Share of closed pairs', 'Clustering coefficient', '']],
      reality: 'Real social networks have clustering around 0.1–0.6, while random graphs with the same density have clustering near 0.0001 — triangles are a signature of social structure.'
    },
    C: {
      intro: 'Closed triplets over all triplets.',
      math: `<div class="formula">C = closed triplets / all triplets = 3·T / Σ kᵥ(kᵥ − 1)/2 &nbsp;·&nbsp; Cᵢ = 2eᵢ / (kᵢ(kᵢ − 1)) (undirected), eᵢ / (kᵢ(kᵢ − 1)) (directed)</div>
        <div class="formula">T = trace(A³)/6 · node iterator O(Σ k²) · forward O(m^1.5)</div>`,
      diagram: {
        w: 1100, h: 200, title: 'Ways to count triangles', desc: 'Matrix algebra, per-node pair checks, or degree-ordered list intersection.',
        nodes: [['g', 10, 70, 170, 60, 'Graph G', 'n nodes, m edges', 'slate'], ['m', 240, 10, 250, 56, 'trace(A³)/6', 'Θ(n³), dense', 'purple'], ['n', 240, 74, 250, 52, 'Node iterator', 'neighbour pairs', 'blue'], ['f', 240, 136, 250, 56, 'Forward', 'orient by degree', 'green'], ['t', 560, 70, 200, 60, 'Triangles T', 'exact', 'amber'], ['c', 820, 70, 260, 60, 'C = 3T / triplets', 'clustering', 'amber']],
        edges: [['g', 'm', ''], ['g', 'n', ''], ['g', 'f', ''], ['m', 't', ''], ['n', 't', ''], ['f', 't', ''], ['t', 'c', '']]
      },
      legend: [['purple', 'Matrix'], ['blue', 'Node iterator'], ['green', 'Forward']]
    },
    D: {
      intro: 'Find the triangles and open wedges in the five-node example, read local coefficients, then compare clustering and counting cost on random vs lattice graphs.',
      whatif: 'Add the edge A–C: how do the triangle count and C change?',
      reality: 'Billion-edge graphs are counted with distributed forward algorithms or estimated by sampling a few million wedges.'
    },
    E: [
      ['Triplets', 'Open (wedge) or closed.', 'Building block.', 'k(k − 1)/2 per node', 'Graph', 'Counts', 'Triangles.'],
      ['Triangles', '3 closed triplets each.', 'Cohesion.', 'Cycle of 3', 'Graph', 'T', 'Global C.'],
      ['Global C', 'Closed / all triplets.', 'Transitivity.', '3T / triplets', 'Counts', 'C', 'Local.'],
      ['Local Cᵢ', 'Edges among neighbours.', 'Per node.', '2eᵢ / kᵢ(kᵢ − 1)', 'Node', 'Cᵢ', 'Matrix.'],
      ['trace(A³)/6', 'Closed 3-walks.', 'Simple, Θ(n³).', 'Matrix power', 'A', 'T', 'Faster.'],
      ['Faster counting', 'Node iterator, forward.', 'O(m^1.5).', 'Degree order', 'Lists', 'T', 'Done.']
    ],
    F: [
      { term: 'Triangle', alias: ['triangle', 'triangles', 'closed triplet'], def: 'Three nodes all connected — a cycle of length 3.', purpose: 'Measures cohesion.', how: 'Contains 3 closed triplets.', example: 'B–C–D.', related: 'Clique', deep: '<p>A 3-clique.</p>' },
      { term: 'Wedge', alias: ['wedge', 'open triplet', 'triplet', 'connected triplet'], def: 'Three nodes connected by exactly two edges.', purpose: 'Potential triangle.', how: 'Centred at the middle node.', example: 'A–B–C.', related: 'Triadic closure', deep: '<p>Triplets per node: k(k − 1)/2.</p>' },
      { term: 'Global clustering coefficient', alias: ['global clustering coefficient', 'transitivity', 'clustering coefficient'], def: 'Closed triplets divided by all triplets.', purpose: 'Overall clustering.', how: '3T / Σ k(k − 1)/2.', example: '15/19.', related: 'Local coefficient', deep: '<p>Random graph ≈ p.</p>' },
      { term: 'Local clustering coefficient', alias: ['local clustering coefficient', 'local clustering', 'ci'], def: 'Fraction of possible edges among a node’s neighbours that exist.', purpose: 'Per-node cohesion.', how: '2eᵢ / (kᵢ(kᵢ − 1)).', example: 'Node C: 1.', related: 'Average clustering', deep: '<p>Directed: eᵢ / (kᵢ(kᵢ − 1)).</p>' },
      { term: 'trace(A³)/6', alias: ['trace(a^3)/6', 'trace', 'matrix method', 'adjacency matrix cube'], def: 'Triangle count from the diagonal of the cubed adjacency matrix.', purpose: 'Simple formula.', how: 'Each triangle: 3 vertices × 2 directions.', example: '30/6 = 5.', related: 'Matrix multiplication', deep: '<p>Θ(n³) time, Θ(n²) memory.</p>' },
      { term: 'Node iterator', alias: ['node iterator', 'edge iterator'], def: 'For each node, check every pair of neighbours for an edge.', purpose: 'List-based counting.', how: 'O(Σ k²).', example: 'Hubs dominate.', related: 'Forward algorithm', deep: '<p>Each triangle found 3 times.</p>' },
      { term: 'Forward algorithm', alias: ['forward algorithm', 'degree ordering', 'degree-ordered'], def: 'Orient edges from lower to higher degree; intersect out-neighbour lists.', purpose: 'Fast exact counting.', how: 'O(m^1.5).', example: 'Social graphs.', related: 'Node iterator', deep: '<p>Each triangle once.</p>' }
    ],
    G: function () {
      const T = VCS.tri, adj = T.adjOf(5, T.EX), M = T.matrix(5, T.EX), cl = T.clustering(adj), tris = T.listTriangles(adj);
      const g = T.gnp(400, 0.03, 11), ga = T.adjOf(400, g), gc = T.clustering(ga), ni = T.nodeIterator(ga), fw = T.forward(ga), gm = T.matrix(400, g);
      const r = T.ring(400, 12), ra = T.adjOf(400, r), rc = T.clustering(ra);
      const adj2 = T.adjOf(5, T.EX.concat([[0, 2]])), c2 = T.clustering(adj2);
      return {
        intro: 'The A–E example, then random and lattice graphs with 400 nodes.',
        steps: [
          ['Triangles', `<div class="calc">${tris.map(t => t.map(v => T.NAMES[v]).join('')).join(', ')} → ${tris.length}</div>`],
          ['trace(A³)', `<div class="calc">diagonal ${M.diag.join(', ')} · trace ${M.trace} → ${M.trace}/6 = ${M.tri}</div>`],
          ['Clustering', `<div class="calc">triplets ${cl.triplets} · closed ${cl.closed} · open ${cl.open} · C = ${cl.global.toFixed(3)} · local ${cl.local.map((c, i) => T.NAMES[i] + '=' + c.toFixed(2)).join(' ')}</div>`],
          ['G(400, 0.03)', `<div class="calc">${g.length} edges · T = ${fw.tri} · C = ${gc.global.toFixed(3)} (≈ p) · ops: matrix ${gm.ops.toExponential(1)}, node-iter ${ni.ops}, forward ${fw.ops}</div>`],
          ['Ring lattice k = 12', `<div class="calc">C = ${rc.global.toFixed(3)} (theory 3(k − 2)/(4(k − 1)) = ${(3 * 10 / 44).toFixed(3)})</div>`],
          ['Add A–C', `<div class="calc">triangles ${c2.closed / 3} · C = ${c2.global.toFixed(3)}</div>`]
        ],
        result: `<p>5 triangles, C = ${cl.global.toFixed(2)}; the forward algorithm did ${fw.ops} checks versus ${ni.ops} for the node iterator.</p>`,
        interpret: 'High clustering signals community structure; random graphs have almost none.',
        tryit: ['Local coefficient of a node with 4 neighbours and 2 edges among them?', '<div class="calc">2·2/(4·3) = <span class="hl">0.33</span></div>'],
        verify: { tri: tris.length, trace: M.trace, mt: M.tri, trip: cl.triplets, closed: cl.closed, open: cl.open, C: cl.global, local: cl.local, gT: fw.tri, gT2: ni.tri, gT3: gm.tri, gC: gc.global, niops: ni.ops, fwops: fw.ops, rC: rc.global, c2t: c2.closed / 3, c2: c2.global }
      };
    },
    H: {
      tables: [
        { title: 'Triangle counting methods', head: ['Method', 'Time', 'Memory', 'Notes'], rows: [['trace(A³)/6', 'Θ(n³)', 'Θ(n²)', 'Simple; dense only'], ['Node iterator', 'O(Σ kᵥ²)', 'O(m)', 'Hubs hurt'], ['Forward (degree order)', 'O(m^1.5)', 'O(m)', 'Each triangle once'], ['Wedge sampling', 'Sub-linear', 'Small', 'Approximate']] },
        { title: 'Clustering of graph types', head: ['Graph', 'Clustering C', 'Why'], rows: [['Random G(n, p)', '≈ p', 'Edges independent'], ['Ring lattice', '≈ 3/4 for large k', 'Local neighbourhoods'], ['Social network', '0.1 – 0.6', 'Triadic closure'], ['Tree / bipartite', '0', 'No triangles']] }
      ],
      choose: { options: ['Forward algorithm', 'trace(A³)/6', 'Wedge sampling'], questions: [['Exact count on a 50M-edge social graph', [3, 0, 1], [1, 0, 0], 'O(m^1.5).'], ['Classroom example with 6 nodes', [1, 3, 1], [0, 1, 0], 'Simple.'], ['Quick estimate of C on a 10B-edge graph', [1, 0, 3], [0, 0, 1], 'Sampling.']] }
    },
    I: {
      adv: [['Simple measures', 'Easy to interpret.'], ['Community signal', 'Detects cohesion.'], ['Useful features', 'Spam, link prediction.'], ['Fast algorithms', 'O(m^1.5).']],
      dis: [['Matrix method costly', 'Θ(n³), Θ(n²).'], ['Hub sensitivity', 'Node iterator.'], ['Global vs average differ', 'Two definitions.']],
      lim: [['Only 3-cycles', 'Larger motifs ignored.'], ['Directed nuance', 'Several definitions.'], ['Dynamic graphs', 'Maintain counts.']],
      apps: [['Social networks', ''], ['Spam detection', ''], ['Web structure', ''], ['Biology', '']]
    },
    J: {
      defs: [['Triangle', `Three nodes ${kw('all mutually connected')}.`], ['Global clustering coefficient', `${kw('Closed triplets')} ÷ ${kw('all triplets')}.`], ['Local clustering coefficient', `${kw('2eᵢ / (kᵢ(kᵢ − 1))')} for an undirected node i.`]],
      two: [['Why divide trace(A³) by 6?', '<p>3 vertices × 2 directions per triangle.</p>'], ['Wedge vs triangle?', '<p>Two edges vs three.</p>'], ['C of a random graph?', '<p>≈ p.</p>']],
      five: [['Compute C and local coefficients for a 5-node graph.', '<p>Triplets, closed, ratio.</p>'], ['Compare counting algorithms.', '<p>Matrix, node iterator, forward.</p>']],
      ten: [['Discuss triangle counting and clustering coefficients with algorithms and applications.', '<p>Full answer.</p>']],
      numerical: [['Triplets centred at a node of degree 4?', '<div class="calc">4·3/2 = <span class="hl">6</span></div>'], ['5 triangles, 4 open triplets: C?', '<div class="calc">15/19 = <span class="hl">0.79</span></div>']],
      marks: '<ul class="mb-0"><li>Definitions: 3.</li><li>Coefficients: 4.</li><li>Algorithms: 3.</li></ul>',
      keywords: ['triangle', 'wedge', 'open triplet', 'closed triplet', 'triplet', 'global clustering coefficient', 'transitivity', 'local clustering coefficient', 'trace(A³)/6', 'node iterator', 'forward algorithm', 'degree ordering', 'triadic closure', 'community']
    },
    K: [
      { t: 'mcq', q: 'The number of triangles in an undirected graph equals…', o: ['trace(A³)/6', 'trace(A³)/3', 'trace(A²)/2', 'det(A)'], a: 0, why: '3 vertices × 2 directions.', no: [null, 'Missing direction.', 'Edges.', 'No.'] },
      { t: 'num', q: 'Global clustering coefficient with 5 triangles and 4 open triplets (2 d.p.)?', a: 0.79, tol: 0.01, why: '15/19.' },
      { t: 'num', q: 'Local clustering coefficient of a node with 3 neighbours that are all linked?', a: 1, tol: 0, why: '2·3/(3·2).' },
      { t: 'tf', q: 'True or false: each triangle contains three closed triplets.', a: true, why: 'One per vertex.' },
      { t: 'mcq', q: 'A wedge is…', o: ['Three nodes joined by two edges', 'A triangle', 'A 4-cycle', 'A star'], a: 0, why: 'Open triplet.', no: [null, 'Three edges.', 'No.', 'No.'] },
      { t: 'order', q: 'Order the forward algorithm.', o: ['Rank nodes by degree', 'Orient each edge to the higher-ranked end', 'For each edge (u, v), intersect out-lists', 'Count common out-neighbours'], why: 'Algorithm.' },
      { t: 'match', q: 'Match the method and cost.', o: [['trace(A³)/6', 'Θ(n³)'], ['Node iterator', 'O(Σ k²)'], ['Forward', 'O(m^1.5)'], ['Wedge sampling', 'Approximate']], why: 'Costs.' },
      { t: 'fill', q: 'For a directed graph the local coefficient is eᵢ divided by kᵢ(kᵢ − ____).', a: ['1'], why: 'Ordered pairs.' },
      { t: 'scn', q: 'A random graph has C = 0.003 and density 0.003; a social graph of the same density has C = 0.3. This indicates…', o: ['Strong community structure / triadic closure', 'An error', 'No triangles', 'A tree'], a: 0, why: 'Clustering ≫ p.', no: [null, 'Typical.', 'Many.', 'No.'] },
      { t: 'num', q: 'How many triplets are centred at a node of degree 5?', a: 10, tol: 0, why: '5·4/2.' }
    ],
    L: { scenario: 'Explain triangle counting and clustering coefficients.', model: '<p>“A <b>triplet</b> is three nodes joined by two edges (<b>wedge</b>) or three (<b>closed</b>); a <b>triangle</b> holds three closed triplets. The <b>global clustering coefficient</b> is closed ÷ all triplets = 3T / Σ k(k − 1)/2; the <b>local coefficient</b> of node i is 2eᵢ / (kᵢ(kᵢ − 1)), or eᵢ / (kᵢ(kᵢ − 1)) for directed graphs. In the A–E example 5 triangles and 4 wedges give C = 15/19 ≈ 0.79. Triangles equal <b>trace(A³)/6</b> — each is a closed 3-walk from each of 3 vertices in 2 directions — but that costs Θ(n³). The <b>node iterator</b> checks neighbour pairs in O(Σ k²); the <b>forward algorithm</b> orients edges by degree and intersects lists in O(m^1.5). Clustering reveals communities, helps spam detection and link prediction; random graphs have C ≈ p, social graphs far more.”</p>', checklist: ['Triplet', 'Wedge', 'Triangle', 'Global C', 'Local Cᵢ', 'Directed variant', 'Worked example', 'trace(A³)/6', 'Why 6', 'Node iterator', 'Forward O(m^1.5)', 'Applications'] },
    M: {
      myths: [['trace(A³) counts triangles directly.', 'Divide by 6.', ''], ['Global C equals average local C.', 'Different weighting.', ''], ['Matrix method scales.', 'Θ(n³).', ''], ['Random graphs cluster.', 'C ≈ p.', ''], ['Wedges are triangles.', 'Missing third edge.', '']],
      sheet: { def: 'Count 3-cliques; clustering = closed/all triplets.', flow: 'triplets k(k−1)/2 → closed → C; Cᵢ = 2eᵢ/(kᵢ(kᵢ−1))', points: ['Triangle = 3 closed triplets.', 'T = trace(A³)/6.', 'Node iterator O(Σk²).', 'Forward O(m^1.5).', 'Random C ≈ p.'], keywords: ['triangle', 'wedge', 'clustering', 'trace'], formula: 'C = 3T / Σ kᵥ(kᵥ − 1)/2' }
    }
  });
})();
