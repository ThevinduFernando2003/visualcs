/* VisualCS content — all-pairs shortest paths: the distance matrix D and predecessor matrix Π, shortest paths in DAGs, the matrix-multiplication method (EXTEND-SHORTEST-PATHS, Θ(n⁴) and repeated squaring Θ(n³ lg n)), Floyd–Warshall's Θ(n³) dynamic programme over intermediate vertices, transitive closure, negative-cycle detection, and Johnson's reweighting for sparse graphs (sections A–M). Simulation: js/viz/all-pairs-shortest-paths.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const INF = Infinity;
  /** CLRS Figure 25.1 (vertices 1..5). */
  const EDGES = [[1, 2, 3], [1, 3, 8], [1, 5, -4], [2, 4, 1], [2, 5, 7], [3, 2, 4], [4, 1, 2], [4, 3, -5], [5, 4, 6]];
  const weights = (n, E) => { const W = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => i === j ? 0 : INF)); E.forEach(([u, v, w]) => { W[u - 1][v - 1] = w; }); return W; };
  /** EXTEND-SHORTEST-PATHS: (min, +) product. */
  const extend = (L, W) => L.map((row, i) => W[0].map((_, j) => { let m = INF; for (let k = 0; k < L.length; k++) m = Math.min(m, row[k] + W[k][j]); return m; }));
  function slow(W) { const n = W.length, Ls = [W]; let L = W; for (let m = 2; m <= n - 1; m++) { L = extend(L, W); Ls.push(L); } return { L, Ls, products: n - 2 }; }
  function fast(W) { const n = W.length; let L = W, m = 1, products = 0; const Ls = [[1, W]]; while (m < n - 1) { L = extend(L, L); m *= 2; products++; Ls.push([m, L]); } return { L, Ls, products }; }
  /** FLOYD-WARSHALL with predecessor matrix; snapshots D⁽ᵏ⁾. */
  function floyd(W) { const n = W.length; let D = W.map(r => r.slice()); let P = W.map((r, i) => r.map((w, j) => i !== j && w < INF ? i : null)); const snaps = [{ k: 0, D: D.map(r => r.slice()), changed: [] }]; for (let k = 0; k < n; k++) { const ch = []; const D2 = D.map(r => r.slice()), P2 = P.map(r => r.slice()); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (D[i][k] + D[k][j] < D[i][j]) { D2[i][j] = D[i][k] + D[k][j]; P2[i][j] = P[k][j]; ch.push([i, j]); } D = D2; P = P2; snaps.push({ k: k + 1, D: D.map(r => r.slice()), changed: ch }); } return { D, P, snaps, negCycle: D.some((r, i) => r[i] < 0) }; }
  const path = (P, i, j) => { if (i === j) return [i + 1]; if (P[i][j] == null) return null; const p = path(P, i, P[i][j]); return p && p.concat(j + 1); };
  /** Transitive closure (Warshall). */
  function closure(n, E) { let T = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => i === j)); E.forEach(([u, v]) => { T[u - 1][v - 1] = true; }); for (let k = 0; k < n; k++) T = T.map((r, i) => r.map((b, j) => b || (T[i][k] && T[k][j]))); return T; }
  /** Bellman–Ford from a source over 0-based adjacency. */
  function bellman(n, E, s) { const d = Array(n).fill(INF); d[s] = 0; for (let r = 0; r < n - 1; r++) E.forEach(([u, v, w]) => { if (d[u] + w < d[v]) d[v] = d[u] + w; }); const neg = E.some(([u, v, w]) => d[u] + w < d[v]); return { d, neg }; }
  function dijkstra(n, adj, s) { const d = Array(n).fill(INF), done = Array(n).fill(false); d[s] = 0; for (let it = 0; it < n; it++) { let u = -1; for (let v = 0; v < n; v++) if (!done[v] && (u < 0 || d[v] < d[u])) u = v; if (d[u] === INF) break; done[u] = true; adj[u].forEach(([v, w]) => { if (d[u] + w < d[v]) d[v] = d[u] + w; }); } return d; }
  /** JOHNSON: add s, Bellman–Ford for h, reweight, Dijkstra from each vertex, un-reweight. */
  function johnson(n, E) { const E0 = E.map(([u, v, w]) => [u - 1, v - 1, w]), Es = E0.concat(Array.from({ length: n }, (_, v) => [n, v, 0])); const bf = bellman(n + 1, Es, n); if (bf.neg) return { neg: true }; const h = bf.d.slice(0, n); const rw = E0.map(([u, v, w]) => [u, v, w + h[u] - h[v]]); const adj = Array.from({ length: n }, () => []); rw.forEach(([u, v, w]) => adj[u].push([v, w])); const D = Array.from({ length: n }, (_, u) => dijkstra(n, adj, u).map((d, v) => d === INF ? INF : d + h[v] - h[u])); return { h, rw, D, neg: false }; }
  const same = (A, B) => A.every((r, i) => r.every((v, j) => v === B[i][j]));
  VCS.apsp = { INF, EDGES, weights, extend, slow, fast, floyd, path, closure, bellman, dijkstra, johnson, same };

  VCS.defineTopic('all-pairs-shortest-paths', {
    tagline: '<b>All-pairs shortest paths</b> fills an n × n distance matrix. <b>Floyd–Warshall</b> lets vertices 1…k act as intermediates in turn — Θ(n³), negative edges allowed — and <b>Johnson</b> reweights edges to run Dijkstra from every vertex on sparse graphs.',
    A: {
      what: 'The all-pairs shortest-paths problem asks, for a weighted directed graph G = (V, E) with n vertices, for the shortest-path weight δ(i, j) between every ordered pair. Input is usually the n × n weight matrix W (wᵢⱼ = 0 if i = j, the edge weight if (i, j) ∈ E, ∞ otherwise); output is the distance matrix D = (dᵢⱼ) and a predecessor matrix Π, where πᵢⱼ is the vertex before j on a shortest path from i, so each row of Π is a shortest-path tree. Negative edges are allowed, but not negative cycles. One option is to run a single-source algorithm n times: Dijkstra (non-negative weights) gives O(V³) with an array, O(VE lg V) with a binary heap; Bellman–Ford gives O(V²E), which is O(V⁴) on dense graphs. For a DAG, single-source shortest paths take Θ(V + E) by topologically sorting the vertices and relaxing edges in that order, so all pairs take O(V(V + E)). The matrix-multiplication method is a dynamic programme on the number of edges: let lᵢⱼ⁽ᵐ⁾ be the minimum weight of an i→j path with at most m edges. Then l⁽¹⁾ = W and lᵢⱼ⁽ᵐ⁾ = min over k of (lᵢₖ⁽ᵐ⁻¹⁾ + wₖⱼ): ordinary matrix multiplication with + replaced by min and × by + (EXTEND-SHORTEST-PATHS, Θ(n³)). Since a shortest path has at most n − 1 edges, L⁽ⁿ⁻¹⁾ = D; computing it by n − 2 products takes Θ(n⁴). Because this (min, +) product is associative, repeated squaring computes L⁽¹⁾, L⁽²⁾, L⁽⁴⁾, … — only ⌈lg(n − 1)⌉ products, Θ(n³ lg n). Floyd–Warshall uses a different decomposition: dᵢⱼ⁽ᵏ⁾ is the weight of a shortest i→j path whose intermediate vertices all lie in {1, …, k}. Either the path avoids vertex k, giving dᵢⱼ⁽ᵏ⁻¹⁾, or it passes through k once, splitting into i→k and k→j paths with intermediates in {1, …, k − 1}: dᵢⱼ⁽ᵏ⁾ = min(dᵢⱼ⁽ᵏ⁻¹⁾, dᵢₖ⁽ᵏ⁻¹⁾ + dₖⱼ⁽ᵏ⁻¹⁾), with d⁽⁰⁾ = W and D⁽ⁿ⁾ = D. Three nested loops give Θ(n³) time with tiny constants, and Θ(n²) space since one matrix can be updated in place. The predecessor is updated alongside: πᵢⱼ⁽ᵏ⁾ = πₖⱼ⁽ᵏ⁻¹⁾ when the path through k is shorter. A negative value on the diagonal (dᵢᵢ < 0) reveals a negative-weight cycle. Replacing min and + by OR and AND gives Warshall’s transitive closure: tᵢⱼ is true if j is reachable from i. Johnson’s algorithm is best for sparse graphs. Add a new vertex s with zero-weight edges to every vertex, run Bellman–Ford from s to get h(v) = δ(s, v) (or detect a negative cycle), and reweight each edge: ŵ(u, v) = w(u, v) + h(u) − h(v) ≥ 0, by the triangle inequality. Reweighting preserves shortest paths, because every u→v path changes by the same h(u) − h(v). Then run Dijkstra from every vertex and convert back: δ(u, v) = δ̂(u, v) − h(u) + h(v). The total is O(VE lg V) with a binary heap (O(V² lg V + VE) with a Fibonacci heap), better than Floyd–Warshall when E is much less than V².',
      why: 'Routing tables, distance matrices for logistics and clustering, network analysis and reachability queries all need every pairwise distance, not just from one source.',
      problem: 'Compute shortest-path distances (and paths) between every ordered pair of vertices, allowing negative edges but detecting negative cycles.',
      where: 'Network routing, road distance tables, social-network centrality (closeness, betweenness), transitive closure in databases and compilers, game AI precomputation.',
      happens: 'W → (min, +) products or Floyd–Warshall over k = 1…n → D and Π; sparse: Bellman–Ford for h → reweight → n × Dijkstra.',
      model: '<b>A road atlas distance table:</b> start with direct road lengths, then allow travel via town 1, then via towns 1 or 2, and so on — each pass can only shorten entries, and after the last town the table is final.',
      outcomes: ['Define D and Π and read paths from Π.', 'Apply the (min, +) matrix-multiplication method and repeated squaring.', 'Derive and run Floyd–Warshall.', 'Detect negative cycles and compute transitive closure.', 'Explain Johnson’s reweighting.']
    },
    B: {
      title: 'Five towns, one table',
      story: 'A five-node network has some negative links, such as discounts or energy recovered on downhill runs: 1→5 costs −4 and 4→3 costs −5. Dijkstra cannot be trusted with these. Floyd–Warshall starts from the direct-link matrix and lets node 1, then 2, up to 5, serve as a stopover. After the pass for node 5, the cheapest 1→3 trip is −3, routed 1→5→4→3. No diagonal entry is negative, so there is no money-making loop. Johnson’s method gives the same table: it shifts every link by h(u) − h(v) with h = (0, −1, −5, 0, −4), so all links become non-negative, and then runs Dijkstra five times.',
      life: [['🗺️', 'Road-atlas distance table', 'All pairs.'], ['✈️', 'Connecting flights', 'Intermediate stops.'], ['🚇', 'Metro journey planner', 'Precomputed table.'], ['📦', 'Delivery depots', 'Distance matrix.'], ['👥', 'Degrees of separation', 'Reachability.']],
      tech: [['Floyd–Warshall', 'Dense graphs', ''], ['Johnson', 'Sparse graphs', ''], ['Repeated squaring', '(min, +) algebra', ''], ['Warshall', 'Transitive closure', '']],
      map: [['Distance table', 'D', ''], ['Via town k', 'Intermediate set {1..k}', ''], ['Route sheet', 'Π', ''], ['Loop that pays you', 'Negative cycle', '']],
      reality: 'For road networks with millions of nodes, full tables are too big; contraction hierarchies and hub labels precompute just enough to answer queries in microseconds.'
    },
    C: {
      intro: 'Grow the allowed set — of edges, or of intermediate vertices.',
      math: `<div class="formula">lᵢⱼ⁽ᵐ⁾ = minₖ (lᵢₖ⁽ᵐ⁻¹⁾ + wₖⱼ) &nbsp;·&nbsp; dᵢⱼ⁽ᵏ⁾ = min(dᵢⱼ⁽ᵏ⁻¹⁾, dᵢₖ⁽ᵏ⁻¹⁾ + dₖⱼ⁽ᵏ⁻¹⁾) &nbsp;·&nbsp; ŵ(u, v) = w(u, v) + h(u) − h(v)</div>
        <div class="formula">slow Θ(n⁴) · squaring Θ(n³ lg n) · Floyd–Warshall Θ(n³) · Johnson O(VE lg V)</div>`,
      diagram: {
        w: 1100, h: 200, title: 'Choosing an all-pairs algorithm', desc: 'Dense or sparse, negative edges or not.',
        nodes: [['g', 10, 70, 170, 60, 'Graph G', 'n vertices, m edges', 'slate'], ['n', 230, 70, 180, 60, 'Negative edges?', '', 'amber'], ['d', 470, 10, 250, 56, 'n × Dijkstra', 'non-negative', 'blue'], ['f', 470, 74, 250, 52, 'Floyd–Warshall', 'dense, Θ(n³)', 'purple'], ['j', 470, 136, 250, 56, 'Johnson', 'sparse, reweight', 'green'], ['o', 790, 70, 290, 60, 'D and Π', 'diag < 0 → neg. cycle', 'amber']],
        edges: [['g', 'n', ''], ['n', 'd', 'no'], ['n', 'f', 'dense'], ['n', 'j', 'sparse'], ['d', 'o', ''], ['f', 'o', ''], ['j', 'o', '']]
      },
      legend: [['blue', 'Dijkstra'], ['purple', 'Floyd–Warshall'], ['green', 'Johnson']]
    },
    D: {
      intro: 'Run Floyd–Warshall on the five-vertex example one intermediate vertex at a time — changed entries light up — then see Johnson’s reweighted edges.',
      whatif: 'Make the edge 4→1 weigh −8: what appears on the diagonal?',
      reality: 'Floyd–Warshall’s three loops are cache-friendly and vectorise well, so it wins on dense graphs up to thousands of vertices.'
    },
    E: [
      ['Problem', 'n × n distances.', 'D and Π.', 'Negative edges OK', 'W', 'D', 'Options.'],
      ['Repeat single source', 'n × Dijkstra / Bellman–Ford.', 'Baseline.', 'DAG: topological', 'Graph', 'D', 'Matrix method.'],
      ['(min, +) products', 'Paths with ≤ m edges.', 'Θ(n⁴) → Θ(n³ lg n).', 'Repeated squaring', 'W', 'L⁽ⁿ⁻¹⁾', 'Floyd.'],
      ['Floyd–Warshall', 'Intermediates {1..k}.', 'Θ(n³).', 'In-place', 'W', 'D, Π', 'Closure.'],
      ['Closure & cycles', 'OR/AND; diagonal < 0.', 'Reachability.', 'Warshall', 'Graph', 'T', 'Johnson.'],
      ['Johnson', 'Reweight with h, Dijkstra.', 'Sparse graphs.', 'Bellman–Ford once', 'Graph', 'D', 'Done.']
    ],
    F: [
      { term: 'All-pairs shortest paths', alias: ['all-pairs shortest paths', 'apsp', 'all pairs shortest path', 'distance matrix'], def: 'Shortest-path weights between every ordered pair of vertices.', purpose: 'Full distance table.', how: 'Floyd–Warshall, Johnson, products.', example: 'Routing table.', related: 'Single-source', deep: '<p>Output D and Π.</p>' },
      { term: 'Floyd–Warshall', alias: ['floyd–warshall', 'floyd-warshall', 'floyd warshall', 'floyd'], def: 'DP over allowed intermediate vertices: dᵢⱼ⁽ᵏ⁾ = min(dᵢⱼ⁽ᵏ⁻¹⁾, dᵢₖ⁽ᵏ⁻¹⁾ + dₖⱼ⁽ᵏ⁻¹⁾).', purpose: 'Θ(n³) APSP.', how: 'Three nested loops.', example: '5-vertex table.', related: 'Transitive closure', deep: '<p>Negative edges fine.</p>' },
      { term: 'Predecessor matrix', alias: ['predecessor matrix', 'π', 'pi matrix'], def: 'πᵢⱼ = the vertex before j on a shortest path from i.', purpose: 'Recover paths.', how: 'Update with D.', example: '1→5→4→3.', related: 'Shortest-path tree', deep: '<p>Each row is a tree.</p>' },
      { term: 'Repeated squaring', alias: ['repeated squaring', 'min-plus product', '(min, +) product', 'extend-shortest-paths', 'matrix multiplication method'], def: 'Compute L⁽¹⁾, L⁽²⁾, L⁽⁴⁾… by (min, +) squaring.', purpose: 'Θ(n³ lg n).', how: '⌈lg(n − 1)⌉ products.', example: 'n = 5: 2 squarings.', related: 'Matrix multiplication', deep: '<p>Semiring algebra.</p>' },
      { term: 'Johnson’s algorithm', alias: ['johnson', 'johnson’s algorithm', "johnson's algorithm", 'reweighting'], def: 'Reweight with h from Bellman–Ford so all edges are non-negative, then Dijkstra from each vertex.', purpose: 'Sparse APSP.', how: 'ŵ = w + h(u) − h(v).', example: 'h = (0, −1, −5, 0, −4).', related: 'Bellman–Ford', deep: '<p>O(VE lg V).</p>' },
      { term: 'Transitive closure', alias: ['transitive closure', 'warshall', 'reachability'], def: 'Matrix T with tᵢⱼ true iff j is reachable from i.', purpose: 'Reachability.', how: 'Floyd–Warshall with OR/AND.', example: 'Dependency graphs.', related: 'Floyd–Warshall', deep: '<p>Θ(n³) bits.</p>' },
      { term: 'Negative-weight cycle', alias: ['negative cycle', 'negative-weight cycle'], def: 'A cycle whose total weight is negative; shortest paths through it are undefined.', purpose: 'Must detect.', how: 'dᵢᵢ < 0 or Bellman–Ford.', example: 'Arbitrage loop.', related: 'Bellman–Ford', deep: '<p>Johnson aborts.</p>' }
    ],
    G: function () {
      const A = VCS.apsp, W = A.weights(5, A.EDGES), F = A.floyd(W), S = A.slow(W), Q = A.fast(W), J = A.johnson(5, A.EDGES);
      const p13 = A.path(F.P, 0, 2), T = A.closure(5, A.EDGES);
      const Wn = A.weights(5, A.EDGES.map(e => e[0] === 4 && e[1] === 1 ? [4, 1, -8] : e)), Fn = A.floyd(Wn);
      return {
        intro: 'CLRS Figure 25.1 with three methods.',
        steps: [
          ['Floyd–Warshall D', `<div class="calc">${F.D.map(r => r.join(' ')).join(' | ')}</div>`],
          ['Changes per k', `<div class="calc">${F.snaps.slice(1).map(s => `k=${s.k}: ${s.changed.length}`).join(' · ')}</div>`],
          ['Path 1 → 3', `<div class="calc">${p13.join(' → ')} = ${F.D[0][2]}</div>`],
          ['Matrix products', `<div class="calc">slow: ${S.products} products · squaring: ${Q.products} · both equal D: ${A.same(S.L, F.D) && A.same(Q.L, F.D)}</div>`],
          ['Johnson', `<div class="calc">h = (${J.h.join(', ')}) · min reweighted edge ${Math.min(...J.rw.map(e => e[2]))} · equals D: ${A.same(J.D, F.D)}</div>`],
          ['Negative cycle', `<div class="calc">with w(4,1) = −8: diagonal ${Fn.D.map((r, i) => r[i]).join(', ')} → negative cycle ${Fn.negCycle}</div>`]
        ],
        result: `<p>All three agree; δ(1, 3) = ${F.D[0][2]} via ${p13.join('→')}.</p>`,
        interpret: 'Each k-pass can only shorten entries; the reweighting keeps paths but removes negative edges.',
        tryit: ['How many (min, +) squarings for n = 100?', '<div class="calc">⌈lg 99⌉ = <span class="hl">7</span></div>'],
        verify: { D: F.D, ch: F.snaps.slice(1).map(s => s.changed.length), p13, sp: S.products, qp: Q.products, eqS: A.same(S.L, F.D), eqQ: A.same(Q.L, F.D), h: J.h, minrw: Math.min(...J.rw.map(e => e[2])), eqJ: A.same(J.D, F.D), neg: Fn.negCycle, allReach: T.every(r => r.every(b => b)) }
      };
    },
    H: {
      tables: [
        { title: 'All-pairs algorithms', head: ['Algorithm', 'Time', 'Negative edges', 'Best for'], rows: [['n × Dijkstra (heap)', 'O(VE lg V)', 'No', 'Sparse, non-negative'], ['n × Bellman–Ford', 'O(V²E)', 'Yes', 'Rarely'], ['(min, +) slow', 'Θ(n⁴)', 'Yes', 'Teaching'], ['Repeated squaring', 'Θ(n³ lg n)', 'Yes', 'Teaching'], ['Floyd–Warshall', 'Θ(n³)', 'Yes', 'Dense'], ['Johnson', 'O(VE lg V)', 'Yes', 'Sparse']] },
        { title: 'Matrix product analogy', head: ['', 'Ordinary product', 'Shortest paths'], rows: [['Combine', '×', '+'], ['Accumulate', '+', 'min'], ['Identity off-diagonal', '0', '∞'], ['Result', 'C = AB', 'L⁽ᵐ⁾ = L⁽ᵐ⁻¹⁾W']] }
      ],
      choose: { options: ['Floyd–Warshall', 'Johnson', 'n × Dijkstra'], questions: [['Dense graph, 500 vertices, some negative edges', [3, 1, 0], [1, 0, 0], 'Simple Θ(n³).'], ['Sparse graph, 100 000 vertices, negative edges', [0, 3, 0], [0, 1, 0], 'Reweight.'], ['Sparse road network, all weights positive', [0, 2, 3], [0, 0, 1], 'No reweighting needed.']] }
    },
    I: {
      adv: [['Simple code', 'Three loops.'], ['Negative edges', 'Handled.'], ['Detects negative cycles', 'Diagonal.'], ['Gives paths', 'Π matrix.']],
      dis: [['Θ(n³) even if sparse', 'Floyd–Warshall.'], ['Θ(n²) memory', 'Large graphs.'], ['Johnson more complex', 'Two algorithms.']],
      lim: [['Huge graphs', 'Table too big.'], ['Dynamic graphs', 'Recompute.'], ['Negative cycles', 'No answer.']],
      apps: [['Routing', ''], ['Distance matrices', ''], ['Centrality', ''], ['Reachability', '']]
    },
    J: {
      defs: [['APSP', `Shortest-path weights for ${kw('every ordered pair')} of vertices.`], ['Floyd–Warshall recurrence', `${kw('dᵢⱼ⁽ᵏ⁾ = min(dᵢⱼ⁽ᵏ⁻¹⁾, dᵢₖ⁽ᵏ⁻¹⁾ + dₖⱼ⁽ᵏ⁻¹⁾)')}.`], ['Reweighting', `${kw('ŵ(u, v) = w(u, v) + h(u) − h(v)')} ≥ 0.`]],
      two: [['Floyd–Warshall complexity?', `<p>${kw('Θ(n³)')} time, Θ(n²) space.</p>`], ['How to detect a negative cycle?', '<p>A negative diagonal entry.</p>'], ['Why does reweighting preserve shortest paths?', '<p>Every u→v path shifts by h(u) − h(v).</p>']],
      five: [['Derive the Floyd–Warshall recurrence.', '<p>Path avoids k or passes through k once.</p>'], ['Explain repeated squaring.', '<p>Associativity; ⌈lg(n − 1)⌉ products.</p>']],
      ten: [['Compare APSP algorithms and run Floyd–Warshall on a 5-vertex graph.', '<p>Table and D⁽ᵏ⁾ matrices.</p>']],
      numerical: [['Squarings for n = 5?', '<div class="calc">⌈lg 4⌉ = <span class="hl">2</span></div>'], ['Reweight w(1,5) = −4 with h(1) = 0, h(5) = −4.', '<div class="calc">−4 + 0 + 4 = <span class="hl">0</span></div>']],
      marks: '<ul class="mb-0"><li>Problem and options: 2.</li><li>Floyd–Warshall: 5.</li><li>Johnson / products: 3.</li></ul>',
      keywords: ['all-pairs shortest paths', 'distance matrix', 'predecessor matrix', 'EXTEND-SHORTEST-PATHS', '(min, +)', 'repeated squaring', 'Floyd–Warshall', 'intermediate vertex', 'transitive closure', 'negative cycle', 'Johnson', 'reweighting', 'Bellman–Ford', 'Dijkstra']
    },
    K: [
      { t: 'mcq', q: 'Floyd–Warshall runs in…', o: ['Θ(n³)', 'Θ(n²)', 'Θ(n⁴)', 'O(E lg V)'], a: 0, why: 'Three loops.', no: [null, 'Space.', 'Slow products.', 'Single-source.'] },
      { t: 'tf', q: 'True or false: Floyd–Warshall works with negative edge weights as long as there is no negative cycle.', a: true, why: 'Yes.' },
      { t: 'mcq', q: 'In Floyd–Warshall, dᵢⱼ⁽ᵏ⁾ is the shortest i→j path whose intermediate vertices are in…', o: ['{1, …, k}', '{k}', 'Any set of k vertices', 'At most k edges'], a: 0, why: 'Definition.', no: [null, 'No.', 'No.', 'Matrix method.'] },
      { t: 'num', q: 'How many (min, +) matrix products does repeated squaring need for n = 5?', a: 2, tol: 0, why: '⌈lg 4⌉.' },
      { t: 'mcq', q: 'A negative-weight cycle shows up in Floyd–Warshall as…', o: ['A negative diagonal entry', 'An ∞ entry', 'A zero row', 'Nothing'], a: 0, why: 'dᵢᵢ < 0.', no: [null, 'Unreachable.', 'No.', 'Detectable.'] },
      { t: 'order', q: 'Order Johnson’s algorithm.', o: ['Add vertex s with 0-weight edges', 'Run Bellman–Ford from s to get h', 'Reweight edges w + h(u) − h(v)', 'Run Dijkstra from every vertex', 'Convert distances back'], why: 'Johnson.' },
      { t: 'match', q: 'Match the method to its time.', o: [['Slow (min, +)', 'Θ(n⁴)'], ['Repeated squaring', 'Θ(n³ lg n)'], ['Floyd–Warshall', 'Θ(n³)'], ['Johnson (binary heap)', 'O(VE lg V)']], why: 'Bounds.' },
      { t: 'fill', q: 'Floyd–Warshall with OR and AND instead of min and + computes the transitive ____.', a: ['closure'], why: 'Warshall.' },
      { t: 'scn', q: 'A sparse graph with 10⁵ vertices and some negative edges needs all-pairs distances. Choose…', o: ['Johnson', 'Floyd–Warshall', 'n × Dijkstra on raw weights', 'Repeated squaring'], a: 0, why: 'Sparse + negative.', no: [null, '10¹⁵ ops.', 'Wrong with negatives.', 'Too slow.'] },
      { t: 'num', q: 'In the CLRS example, what is δ(1, 3)?', a: -3, tol: 0, why: '1→5→4→3: −4 + 6 − 5.' }
    ],
    L: { scenario: 'Explain how to compute all-pairs shortest paths.', model: '<p>“The <b>all-pairs</b> problem fills the distance matrix D and predecessor matrix Π. Running Dijkstra from every vertex works only for non-negative weights. The <b>matrix method</b> computes paths with at most m edges by the <b>(min, +) product</b> lᵢⱼ⁽ᵐ⁾ = minₖ(lᵢₖ⁽ᵐ⁻¹⁾ + wₖⱼ): Θ(n⁴), or Θ(n³ lg n) by <b>repeated squaring</b>. <b>Floyd–Warshall</b> lets intermediates come from {1…k}: dᵢⱼ⁽ᵏ⁾ = min(dᵢⱼ⁽ᵏ⁻¹⁾, dᵢₖ⁽ᵏ⁻¹⁾ + dₖⱼ⁽ᵏ⁻¹⁾), Θ(n³), negative edges allowed; a negative diagonal means a <b>negative cycle</b>, and OR/AND gives <b>transitive closure</b>. <b>Johnson</b> adds a source, runs Bellman–Ford for h, reweights ŵ = w + h(u) − h(v) ≥ 0 and runs Dijkstra from each vertex: O(VE lg V), best for sparse graphs.”</p>', checklist: ['D and Π', 'Repeat single-source', '(min, +) product', 'Repeated squaring', 'Floyd–Warshall recurrence', 'Θ(n³)', 'Negative cycle detection', 'Transitive closure', 'Johnson reweighting', 'Sparse vs dense'] },
    M: {
      myths: [['Floyd–Warshall fails with negative edges.', 'Only negative cycles.', ''], ['Johnson changes shortest paths.', 'Same paths, shifted weights.', ''], ['k is the number of edges.', 'It is the intermediate set.', ''], ['Dijkstra n times is always best.', 'Not with negatives.', ''], ['Matrix method needs n − 1 products always.', 'Squaring: lg n.', '']],
      sheet: { def: 'Shortest distances between all vertex pairs.', flow: 'W → for k = 1..n: dᵢⱼ = min(dᵢⱼ, dᵢₖ + dₖⱼ) → D, Π', points: ['Θ(n³) Floyd–Warshall.', '(min, +) squaring Θ(n³ lg n).', 'dᵢᵢ < 0 → negative cycle.', 'Johnson: reweight + Dijkstra.', 'Closure with OR/AND.'], keywords: ['Floyd–Warshall', 'Johnson', 'reweighting', 'closure'], formula: 'dᵢⱼ⁽ᵏ⁾ = min(dᵢⱼ⁽ᵏ⁻¹⁾, dᵢₖ⁽ᵏ⁻¹⁾ + dₖⱼ⁽ᵏ⁻¹⁾)' }
    }
  });
})();
