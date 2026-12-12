/* VisualCS content — Trees & minimum spanning trees: Kruskal and Prim (sections A–M). Simulation: js/viz/minimum-spanning-trees.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const GK = VCS.G;

  /** Kruskal: edges in increasing weight; accept if the ends are in different union–find sets. */
  function kruskal(G) {
    const parent = Object.fromEntries(G.nodes.map(n => [n, n]));
    const find = x => (parent[x] === x ? x : (parent[x] = find(parent[x])));
    const sorted = G.edges.slice().sort((a, b) => a.w - b.w || a.id - b.id), steps = [], tree = [];
    for (const e of sorted) {
      if (tree.length === G.nodes.length - 1) break;
      const ru = find(e.u), rv = find(e.v);
      if (e.u === e.v || ru === rv) { steps.push({ e, ok: false, why: e.u === e.v ? 'loop' : `${e.u} and ${e.v} are already connected — would form a cycle` }); continue; }
      parent[ru] = rv; tree.push(e);
      const sets = {}; G.nodes.forEach(n => { (sets[find(n)] = sets[find(n)] || []).push(n); });
      steps.push({ e, ok: true, sets: Object.values(sets) });
    }
    return { tree, steps, sorted, total: tree.reduce((s, e) => s + e.w, 0), spanning: tree.length === G.nodes.length - 1 };
  }
  /** Prim: grow from a start vertex, always adding the cheapest edge leaving the tree. */
  function prim(G, start) {
    const inT = new Set([start]), tree = [], steps = [];
    while (inT.size < G.nodes.length) {
      const cut = G.edges.filter(e => inT.has(e.u) !== inT.has(e.v)).sort((a, b) => a.w - b.w || a.id - b.id);
      if (!cut.length) break;
      const e = cut[0], nv = inT.has(e.u) ? e.v : e.u;
      steps.push({ cut, e, nv, inT: [...inT] });
      inT.add(nv); tree.push(e);
    }
    return { tree, steps, total: tree.reduce((s, e) => s + e.w, 0), spanning: inT.size === G.nodes.length };
  }
  /** Matrix-tree theorem: number of spanning trees = any cofactor of the Laplacian L = D − A. */
  function countSpanning(G) {
    const n = G.nodes.length, idx = Object.fromEntries(G.nodes.map((v, i) => [v, i]));
    const L = Array.from({ length: n }, () => new Array(n).fill(0));
    G.edges.forEach(e => { if (e.u === e.v) return; const i = idx[e.u], j = idx[e.v]; L[i][i]++; L[j][j]++; L[i][j]--; L[j][i]--; });
    const M = L.slice(1).map(r => r.slice(1)); let det = 1;
    for (let c = 0; c < n - 1; c++) {
      let p = c; for (let r = c + 1; r < n - 1; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
      if (Math.abs(M[p][c]) < 1e-12) return 0;
      if (p !== c) { [M[p], M[c]] = [M[c], M[p]]; det = -det; }
      det *= M[c][c];
      for (let r = c + 1; r < n - 1; r++) { const f = M[r][c] / M[c][c]; for (let k = c; k < n - 1; k++) M[r][k] -= f * M[c][k]; }
    }
    return Math.round(det);
  }
  const isTree = G => GK.components(G).count === 1 && G.edges.length === G.nodes.length - 1;
  const presets = {
    campus: { name: 'Campus cabling', text: `Lib Eng 7\nLib Sci 5\nLib Hall 9\nEng Sci 8\nEng Lab 6\nSci Hall 4\nSci Lab 11\nHall Gym 3\nLab Gym 10\nSci Gym 12\n@Lib 100 90\n@Eng 330 60\n@Sci 270 220\n@Hall 110 330\n@Lab 520 180\n@Gym 400 350` },
    ties: { name: 'Equal weights', text: `A B 2\nB C 2\nC D 2\nD A 2\nA C 3\nB D 3` },
    lecture: { name: 'Seven towns', text: `A B 7\nA D 5\nB C 8\nB D 9\nB E 7\nC E 5\nD E 15\nD F 6\nE F 8\nE G 9\nF G 11\n@A 80 80\n@B 260 60\n@C 470 80\n@D 110 270\n@E 330 220\n@F 220 370\n@G 480 330` }
  };
  VCS.mst = { kruskal, prim, countSpanning, isTree, presets };

  VCS.defineTopic('minimum-spanning-trees', {
    tagline: 'A tree connects n vertices with exactly n − 1 edges and no cycles. The <b>minimum spanning tree</b> is the cheapest such skeleton of a weighted network — and two greedy algorithms find it: <b>Kruskal</b> adds the cheapest safe edge anywhere, <b>Prim</b> grows one tree outward.',
    A: {
      what: 'A tree is a connected acyclic graph; equivalently it has n − 1 edges and a unique path between any two vertices. A spanning tree of a connected graph uses all its vertices; a minimum spanning tree (MST) minimises the total edge weight. Kruskal’s algorithm sorts edges and adds each one that does not create a cycle (union–find); Prim’s algorithm grows a single tree by repeatedly adding the cheapest edge leaving it.',
      why: 'Connecting sites with the least cable, pipe or road — while guaranteeing every site is reachable — is an MST problem. MSTs also underpin clustering, approximation algorithms (e.g. TSP 2-approximation) and network design.',
      problem: 'Connect every vertex at minimum total cost without redundant links.',
      where: 'Telecom and power-grid design, road and pipeline planning, single-linkage clustering, image segmentation, approximating the TSP and Steiner trees.',
      happens: 'Kruskal: sort edges by weight → for each edge, if its ends are in different components, accept it and merge them, otherwise reject (it would close a cycle) → stop at n − 1 edges. Prim: start at any vertex → repeatedly add the cheapest edge with exactly one end in the tree → stop when all vertices are in.',
      model: '<b>Laying cables between buildings:</b> Kruskal buys the cheapest cable anywhere as long as it connects two not-yet-connected groups; Prim starts at the library and always buys the cheapest cable reaching a new building.',
      outcomes: ['State equivalent characterisations of trees (n − 1 edges, unique paths, minimally connected).', 'Apply Kruskal with cycle checks and Prim with cut edges.', 'Explain the cut and cycle properties that make greedy correct.', 'Recognise when the MST is not unique.', 'Count spanning trees with the matrix-tree theorem.']
    },
    B: {
      title: 'Wiring a campus',
      story: 'The campus needs every building on the network. Each possible cable has a cost. Any loop of cables is wasteful — remove its most expensive cable and everything stays connected. So the cheapest design has no loops: it is a tree. One engineer sorts all quotes from cheapest up and accepts a cable whenever it links two buildings that are not yet connected; another starts at the library and keeps adding the cheapest cable to a new building. Both reach the same total.',
      life: [['🏛️', 'Building', 'Vertex.'], ['🔌', 'Possible cable and its cost', 'Weighted edge.'], ['🔁', 'Redundant loop', 'Cycle — never in an MST.'], ['🧩', 'Groups already connected', 'Union–find components.'], ['🌐', 'Final network', 'Minimum spanning tree.']],
      tech: [['n − 1 edges', 'Tree property', ''], ['Kruskal', 'Sort + union–find', 'O(E log E).'], ['Prim', 'Grow + priority queue', 'O(E log V).'], ['Cut property', 'Cheapest edge across a cut is safe', ''], ['Cycle property', 'Heaviest edge on a cycle is not needed', '']],
      map: [['Cheapest quote anywhere', 'Kruskal', 'Forest merges into a tree.'], ['Grow from the library', 'Prim', 'One tree grows.'], ['Two cables with equal price', 'Ties', 'Several MSTs, same total.']],
      reality: 'Real network design adds reliability (no single point of failure) and capacity, so engineers start from an MST and then add redundant links.'
    },
    C: {
      intro: 'Trees, spanning trees and the two greedy MST algorithms.',
      math: `<div class="formula">Tree on n vertices ⇔ connected with n − 1 edges ⇔ acyclic with n − 1 edges ⇔ unique path between every pair</div>
        <div class="formula" style="font-size:1rem">Cut property: the lightest edge crossing any cut belongs to some MST &nbsp;&nbsp; τ(Kₙ) = nⁿ⁻² (Cayley) &nbsp;&nbsp; τ(G) = any cofactor of L = D − A</div>`,
      diagram: {
        w: 1100, h: 240, title: 'Kruskal and Prim', desc: 'Kruskal sorts all edges and accepts each one that joins two different components, using union–find to detect cycles. Prim starts from one vertex and repeatedly adds the cheapest edge crossing from the tree to a new vertex. Both stop with n − 1 edges and the same minimum total weight.',
        nodes: [['g', 20, 90, 150, 64, 'Weighted graph', 'connected', 'slate'], ['sort', 220, 20, 180, 56, 'Sort edges', 'ascending weight', 'blue'], ['uf', 450, 20, 200, 56, 'Union–find check', 'different sets? accept', 'blue'], ['start', 220, 170, 180, 56, 'Start vertex', 'tree = {s}', 'purple'], ['cut', 450, 170, 200, 56, 'Cheapest cut edge', 'add new vertex', 'purple'], ['mst', 720, 90, 180, 64, 'MST', 'n − 1 edges', 'green']],
        edges: [['g', 'sort', 'Kruskal'], ['sort', 'uf', ''], ['uf', 'mst', ''], ['g', 'start', 'Prim'], ['start', 'cut', ''], ['cut', 'mst', '']]
      },
      legend: [['blue', 'Global greedy (forest)'], ['purple', 'Local greedy (one tree)']]
    },
    D: {
      intro: 'Choose Kruskal or Prim and step through. Kruskal’s side table lists edges in sorted order with accept/reject (and why); the colours show the merging components. Prim’s table lists the edges crossing the cut from the tree, cheapest first. <b>Click a vertex</b> to start Prim there — the tree changes, the total does not.',
      whatif: 'On “Equal weights” several spanning trees tie: Kruskal and Prim may pick different edges but the same total. Try different Prim starts on “Seven towns” and compare the order edges are added with Kruskal’s.',
      reality: 'Ties are broken by edge order in the list. Union–find uses path compression; the count of spanning trees uses the matrix-tree theorem on the unweighted graph.'
    },
    E: [
      ['Check the input', 'The graph must be connected (else you get a spanning forest).', 'An MST spans everything.', 'Analyst', 'Graph', 'OK', 'Choose algorithm.'],
      ['Kruskal: sort', 'List edges by increasing weight.', 'Consider cheapest first.', 'Kruskal', 'Edges', 'Sorted list', 'Test edges.'],
      ['Kruskal: accept or reject', 'If the ends are in different components, accept and merge; otherwise reject (cycle).', 'Cycle property.', 'Union–find', 'Edge', 'Forest', 'Stop at n − 1.'],
      ['Prim: grow', 'From the tree, add the cheapest edge to a vertex not yet in the tree.', 'Cut property.', 'Prim', 'Tree', 'Bigger tree', 'Repeat.'],
      ['Stop', 'n − 1 edges (Kruskal) or all vertices included (Prim).', 'A tree on n vertices has n − 1 edges.', 'Both', 'Tree', 'MST', 'Total.'],
      ['Report', 'List the edges and the total weight; note ties.', 'Answer and uniqueness.', 'Analyst', 'MST', 'Cost', 'Done.']
    ],
    F: [
      { term: 'Tree & forest', alias: ['tree', 'forest', 'acyclic', 'leaf', 'leaves'], def: 'Tree: connected and acyclic. Forest: acyclic (components are trees).', purpose: 'Minimal connection structure.', how: 'n − 1 edges.', example: 'Every tree with ≥ 2 vertices has ≥ 2 leaves.', related: 'Spanning tree', deep: '<p>Adding any edge to a tree creates exactly one cycle; removing any edge disconnects it.</p>' },
      { term: 'Spanning tree', alias: ['spanning tree', 'spanning forest', 'cayley', 'matrix tree theorem', 'kirchhoff'], def: 'A subgraph that is a tree containing every vertex.', purpose: 'Skeleton of a connected graph.', how: 'BFS/DFS tree or MST algorithms.', example: 'K₄ has 4² = 16 spanning trees.', related: 'MST', deep: '<p>G is connected ⇔ it has a spanning tree.</p>' },
      { term: 'Minimum spanning tree', alias: ['minimum spanning tree', 'mst', 'minimal spanning tree'], def: 'Spanning tree with the least total weight.', purpose: 'Cheapest connection.', how: 'Kruskal or Prim.', example: 'Campus cabling preset.', related: 'Kruskal', deep: '<p>Unique if all weights are distinct.</p>' },
      { term: 'Kruskal’s algorithm', alias: ['kruskal', 'union find', 'disjoint set', 'union-find'], def: 'Add edges in increasing order unless they form a cycle.', purpose: 'MST via a growing forest.', how: 'Union–find detects cycles.', example: 'Simulation.', related: 'Prim', deep: '<p>O(E log E) — dominated by sorting.</p>' },
      { term: 'Prim’s algorithm', alias: ['prim', 'prim algorithm', 'jarnik'], def: 'Grow a tree by repeatedly adding the cheapest edge leaving it.', purpose: 'MST via one tree.', how: 'Priority queue on cut edges.', example: 'Simulation.', related: 'Kruskal', deep: '<p>O(E log V) with a heap; O(V²) with a matrix (good for dense graphs).</p>' },
      { term: 'Cut and cycle properties', alias: ['cut property', 'cycle property', 'safe edge'], def: 'Cut: the lightest edge across any cut is in some MST. Cycle: the heaviest edge on a cycle is in no MST (if unique).', purpose: 'Why greedy works.', how: 'Exchange argument.', example: 'Rejected Kruskal edges are heaviest on their cycle.', related: 'Kruskal', deep: '<p>Both algorithms are special cases of the generic “add a safe edge” method.</p>' },
      { term: 'MST vs shortest-path tree', alias: ['shortest path tree vs mst'], def: 'MST minimises total weight; a shortest-path tree minimises each distance from a source.', purpose: 'Avoid confusing them.', how: 'Different objectives.', example: 'They usually differ.', related: 'Dijkstra', deep: '<p>An MST path between two vertices need not be shortest.</p>' }
    ],
    G: function () {
      const M = VCS.mst, G = GK.parse(presets.lecture.text), K = M.kruskal(G), P = M.prim(G, 'A');
      return {
        intro: 'Seven towns: AB 7, AD 5, BC 8, BD 9, BE 7, CE 5, DE 15, DF 6, EF 8, EG 9, FG 11. Find the cheapest road network connecting all towns.',
        steps: [
          ['Kruskal: sorted edges', `<div class="calc">${K.sorted.map(e => `${e.u}${e.v} ${e.w}`).join(', ')}</div>`],
          ['Kruskal: decisions', `<div class="calc">${K.steps.map(s => `${s.e.u}${s.e.v} (${s.e.w}): ${s.ok ? 'accept' : 'reject — cycle'}`).join('\n')}</div>`],
          ['Prim from A', `<div class="calc">${P.steps.map(s => `add ${s.e.u}${s.e.v} (${s.e.w}) → ${s.nv}`).join('\n')}</div>`],
          ['Check', `<div class="calc">${K.tree.length} edges = n − 1 = ${G.nodes.length - 1}; Kruskal total ${K.total}, Prim total ${P.total}</div>`]
        ],
        result: `<p>MST weight <b>${K.total}</b> with edges ${K.tree.map(e => e.u + e.v).join(', ')}. Both algorithms agree (all weights distinct except ties that do not matter here).</p>`,
        interpret: 'Every rejected edge was the heaviest on the cycle it would close; every accepted edge was the cheapest crossing some cut. That is why both greedy methods are optimal.',
        tryit: ['How many spanning trees does K₅ have?', '<p>Cayley: 5³ = <b>125</b>.</p>']
      };
    },
    H: {
      tables: [{ title: 'Kruskal vs Prim', head: ['', 'Kruskal', 'Prim'], rows: [['Grows', 'Forest → tree', 'One tree'], ['Key structure', 'Sorted edges + union–find', 'Priority queue of cut edges'], ['Time', 'O(E log E)', 'O(E log V) heap / O(V²) matrix'], ['Best for', 'Sparse graphs, edge lists', 'Dense graphs, adjacency matrix'], ['Start vertex', 'Not needed', 'Needed (any)']] }],
      choose: { options: ['Kruskal', 'Prim (heap)', 'Prim (matrix)'], questions: [['Graph given as an edge list, sparse?', [3, 2, 0], [0, 0, 1], 'Sorting edges is natural.'], ['Dense graph given as a matrix?', [0, 1, 3], [1, 0, 0], 'O(V²) Prim.'], ['Need the MST forest of a disconnected graph?', [3, 1, 1], [0, 0, 0], 'Kruskal naturally gives a forest.']] }
    },
    I: {
      adv: [['Greedy and optimal', 'Provably correct.'], ['Fast', 'Near-linear.'], ['Simple by hand', 'Tables.'], ['Versatile', 'Clustering, approximation.']],
      dis: [['No redundancy', 'Single failures disconnect.'], ['Ignores path lengths', 'Not shortest paths.'], ['Ties', 'Non-unique answer.']],
      lim: [['Degree limits', 'Degree-constrained MST is NP-hard.'], ['Steiner points', 'Extra junctions not allowed.'], ['Directed graphs', 'Need arborescence algorithms.']],
      apps: [['Networks', 'Cabling, pipes.'], ['Clustering', 'Single linkage = cut the heaviest MST edges.'], ['TSP', '2-approximation via MST.'], ['Images', 'Segmentation.']]
    },
    J: {
      defs: [['Tree', `${kw('Connected and acyclic')} graph.`], ['Minimum spanning tree', `Spanning tree of ${kw('least total weight')}.`], ['Cut property', `The ${kw('lightest edge across a cut')} is safe.`]],
      two: [['How many edges in a tree with 12 vertices?', `<p>${kw('11')}.</p>`], ['Why does Kruskal reject an edge?', `<p>It would form a ${kw('cycle')}.</p>`], ['Is the MST unique?', `<p>Yes if all ${kw('weights are distinct')}.</p>`]],
      five: [['Apply Kruskal and Prim to the seven towns.', '<p>Section G.</p>'], ['Prove a tree with n vertices has n − 1 edges.', '<p>Induction: remove a leaf.</p>']],
      ten: [['Discuss tree properties and compare Kruskal and Prim with a worked example and correctness argument.', '<p>Definitions and equivalences → spanning trees → MST problem → Kruskal steps → Prim steps → cut/cycle properties → complexity → example → applications.</p>']],
      numerical: [['τ(K₄)?', '<div class="calc">4² = <span class="hl">16</span></div>'], ['A forest has 20 vertices and 3 components. Edges?', '<div class="calc">20 − 3 = <span class="hl">17</span></div>']],
      marks: '<ul class="mb-0"><li>Sorted list / cut edges: 2.</li><li>Correct decisions: 5.</li><li>Tree and total: 2.</li><li>Justification: 1.</li></ul>',
      keywords: ['tree', 'forest', 'spanning tree', 'minimum spanning tree', 'Kruskal', 'Prim', 'union–find', 'cut property', 'cycle property', 'Cayley']
    },
    K: [
      { t: 'num', q: 'Edges in a spanning tree of a connected graph with 9 vertices?', a: 8, tol: 0, why: 'n − 1.' },
      { t: 'mcq', q: 'Kruskal rejects an edge when…', o: ['It is the heaviest so far', 'Both ends are already in the same component', 'It touches a leaf', 'Its weight is odd'], a: 1, why: 'Would form a cycle.', no: ['No.', null, 'No.', 'No.'] },
      { t: 'tf', q: 'True or false: Prim’s algorithm needs a start vertex but the MST weight does not depend on it.', a: true, why: 'All MSTs have equal weight.' },
      { t: 'fill', q: 'Kruskal uses a ____–find structure to detect cycles.', a: ['union'], why: 'Disjoint sets.' },
      { t: 'num', q: 'Number of spanning trees of K₄?', a: 16, tol: 0, why: 'Cayley nⁿ⁻².' },
      { t: 'scn', q: 'A dense graph is stored as an adjacency matrix. Which MST algorithm suits it?', o: ['Kruskal', 'Prim (O(V²))', 'Bellman–Ford', 'Fleury'], a: 1, why: 'Matrix Prim.', no: ['Sorting E ≈ V² edges.', null, 'Not MST.', 'Not MST.'] },
      { t: 'mcq', q: 'Which statement is FALSE for a tree on n vertices?', o: ['It has n − 1 edges', 'There is a unique path between any two vertices', 'Adding an edge keeps it acyclic', 'Removing any edge disconnects it'], a: 2, why: 'Adding creates a cycle.', no: ['True.', 'True.', null, 'True.'] },
      { t: 'order', q: 'Order Kruskal.', o: ['Sort edges by weight', 'Take the next cheapest edge', 'Accept if it joins different components', 'Merge the components', 'Stop at n − 1 edges'], why: 'Algorithm.' },
      { t: 'match', q: 'Match.', o: [['Kruskal', 'Sorted edges, forest'], ['Prim', 'Grows one tree'], ['Cut property', 'Lightest crossing edge is safe'], ['Cayley', 'nⁿ⁻² trees of Kₙ']], why: 'Definitions.' },
      { t: 'tf', q: 'True or false: an MST also gives shortest paths from every vertex.', a: false, why: 'Different objective.' },
      { t: 'num', q: 'A forest with 15 vertices and 4 trees has how many edges?', a: 11, tol: 0, why: 'n − k.' }
    ],
    L: { scenario: 'A friend planning a village water network asks how to connect every house with the least pipe.', model: '<p>“Draw the houses as dots and every possible pipe as a line with its cost. A loop is always wasteful — you could remove its most expensive pipe and still reach every house — so the cheapest design is a <b>tree</b> with one fewer pipe than houses. To build it, sort the pipes from cheapest up and take each one unless it connects houses that are already connected (that would make a loop) — that’s <b>Kruskal</b>. Or start at one house and keep adding the cheapest pipe to a house not yet connected — that’s <b>Prim</b>. Both give the same minimum total.”</p>', checklist: ['Tree, n − 1 edges', 'No cycles', 'Kruskal', 'Prim', 'Same total'] },
    M: {
      myths: [['Prim and Kruskal can give different totals.', 'Same minimum weight.', ''], ['The MST is always unique.', 'Only with distinct weights.', ''], ['MST = shortest paths.', 'Different problems.', ''], ['Kruskal must start at a vertex.', 'It works on the whole edge list.', ''], ['Removing the heaviest edge overall is always right.', 'Only the heaviest on a cycle.', '']],
      sheet: { def: 'Tree: connected, acyclic, n − 1 edges. MST: minimum-weight spanning tree via Kruskal or Prim.', flow: 'Kruskal: sort → accept if no cycle | Prim: grow by cheapest cut edge', points: ['Kruskal O(E log E).', 'Prim O(E log V).', 'Cut property.', 'Cycle property.', 'Cayley: nⁿ⁻².'], keywords: ['tree', 'MST', 'Kruskal', 'Prim', 'union–find'], formula: '|E(tree)| = n − 1' }
    }
  });
})();
