/* VisualCS content — Graph representations, walks, connectivity & isomorphism (sections A–M). Simulation: js/viz/graph-representations.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const GK = VCS.G;

  function adjMatrix(G) {
    const idx = Object.fromEntries(G.nodes.map((n, i) => [n, i])), n = G.nodes.length, A = Array.from({ length: n }, () => new Array(n).fill(0));
    G.edges.forEach(e => { const i = idx[e.u], j = idx[e.v]; A[i][j]++; if (!G.directed && i !== j) A[j][i]++; });
    return A;
  }
  /** Incidence matrix (n × m): 1 at each end of an edge, 2 for a loop; for digraphs +1 at the tail and −1 at the head. */
  function incidence(G) {
    const idx = Object.fromEntries(G.nodes.map((n, i) => [n, i]));
    const M = G.nodes.map(() => new Array(G.edges.length).fill(0));
    G.edges.forEach((e, k) => { if (e.u === e.v) M[idx[e.u]][k] = G.directed ? 0 : 2; else if (G.directed) { M[idx[e.u]][k] = 1; M[idx[e.v]][k] = -1; } else { M[idx[e.u]][k] = 1; M[idx[e.v]][k] = 1; } });
    return M;
  }
  const mul = (A, B) => A.map((r, i) => B[0].map((_, j) => r.reduce((s, x, k) => s + x * B[k][j], 0)));
  const pow = (A, k) => { let R = A; for (let i = 1; i < k; i++) R = mul(R, A); return R; };
  const add = (A, B) => A.map((r, i) => r.map((x, j) => x + B[i][j]));
  /** S = A + A² + … + A^(n−1); the graph is connected iff every off-diagonal entry is positive. */
  function reach(G) {
    const A = adjMatrix(G), n = A.length; let S = A, P = A;
    for (let k = 2; k <= n - 1; k++) { P = mul(P, A); S = add(S, P); }
    const zeros = []; S.forEach((r, i) => r.forEach((x, j) => { if (i !== j && !x) zeros.push([i, j]); }));
    return { S, connected: !zeros.length, zeros };
  }
  /** Enumerate walks of length k from u to v (for small counts). */
  function walks(G, u, v, k, limit) {
    const A = GK.adj(G), out = [];
    const go = (x, path) => { if (out.length >= (limit || 20)) return; if (path.length === k + 1) { if (x === v) out.push(path.slice()); return; } A[x].forEach(({ to }) => { path.push(to); go(to, path); path.pop(); }); };
    go(u, [u]); return out;
  }
  function invariants(G) {
    const d = GK.deg(G), seq = Object.values(d).sort((a, b) => b - a), A = adjMatrix(G), n = A.length;
    let tri = 0; // vertex triples that are pairwise adjacent (= trace(A³)/6 for simple graphs)
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (let k = j + 1; k < n; k++) if ((A[i][j] || A[j][i]) && (A[j][k] || A[k][j]) && (A[i][k] || A[k][i])) tri++;
    return { n: G.nodes.length, m: G.edges.length, seq: seq.join(','), comps: GK.components(G).count, loops: G.edges.filter(e => e.u === e.v).length, triangles: tri };
  }
  /** Decide isomorphism: compare invariants, then backtrack over degree-compatible bijections. */
  function isomorphic(G1, G2) {
    const i1 = invariants(G1), i2 = invariants(G2);
    for (const [k, name] of [['n', 'number of vertices'], ['m', 'number of edges'], ['seq', 'degree sequence'], ['comps', 'number of components'], ['loops', 'number of loops'], ['triangles', 'number of triangles']]) if (i1[k] !== i2[k]) return { iso: false, reason: `${name} differs (${i1[k]} vs ${i2[k]})`, i1, i2, tried: 0 };
    const A = adjMatrix(G1), B = adjMatrix(G2), n = A.length, d1 = A.map(r => r.reduce((a, b) => a + b, 0)), d2 = B.map(r => r.reduce((a, b) => a + b, 0));
    const map = new Array(n).fill(-1), used = new Array(n).fill(false); let tried = 0;
    const go = i => {
      if (i === n) return true;
      for (let j = 0; j < n; j++) {
        if (used[j] || d1[i] !== d2[j]) continue;
        tried++;
        let ok = A[i][i] === B[j][j];
        for (let p = 0; p < i && ok; p++) if (A[i][p] !== B[j][map[p]]) ok = false;
        if (!ok) continue;
        map[i] = j; used[j] = true;
        if (go(i + 1)) return true;
        used[j] = false; map[i] = -1;
      }
      return false;
    };
    const iso = go(0);
    return { iso, map: iso ? Object.fromEntries(map.map((j, i) => [G1.nodes[i], G2.nodes[j]])) : null, reason: iso ? 'a bijection preserving every adjacency exists' : 'all invariants match, but no bijection preserves adjacency', i1, i2, tried };
  }
  const presets = {
    house: { name: 'House', text: `A B\nB C\nC D\nD E\nE A\nB E\n@A 300 60\n@B 180 160\n@E 420 160\n@C 180 320\n@D 420 320` },
    multi: { name: 'Bridges (multigraph)', text: `N A\nN A\nN E\nS A\nS A\nS E\nA E\n@N 300 60\n@A 140 200\n@E 460 200\n@S 300 340` },
    loop: { name: 'Loop & isolated', text: `P Q\nQ R\nR P\nR R\nS T\nU\n@P 120 100\n@Q 260 100\n@R 190 230\n@S 400 120\n@T 520 220\n@U 420 330` },
    digraph: { name: 'Digraph', text: `A->B\nB->C\nC->A\nC->D\nD->B\n@A 150 100\n@B 400 100\n@C 270 250\n@D 470 300` }
  };
  const isoPairs = {
    same: { name: 'Two drawings of one graph', a: `1 2\n2 3\n3 4\n4 1\n1 5\n2 6\n3 7\n4 8\n5 6\n6 7\n7 8\n8 5\n@1 200 100\n@2 400 100\n@3 400 300\n@4 200 300\n@5 260 160\n@6 340 160\n@7 340 240\n@8 260 240`, b: `a b\nb c\nc d\nd a\ne f\nf g\ng h\nh e\na e\nb h\nc g\nd f` },
    chord: { name: 'Same degrees, different chord', a: `1 2\n2 3\n3 4\n4 5\n5 6\n6 1\n1 4`, b: `a b\nb c\nc d\nd e\ne f\nf a\na c` },
    split: { name: 'Hexagon vs two triangles', a: `1 2\n2 3\n3 4\n4 5\n5 6\n6 1`, b: `a b\nb c\nc a\nd e\ne f\nf d\n@a 140 120\n@b 260 120\n@c 200 230\n@d 360 200\n@e 480 200\n@f 420 310` }
  };
  VCS.grep = { adjMatrix, incidence, mul, pow, add, reach, walks, invariants, isomorphic, presets, isoPairs };

  VCS.defineTopic('graph-representations', {
    tagline: 'A graph is just dots and lines — but once you write it as a <b>matrix</b>, ordinary arithmetic answers graph questions: powers of the adjacency matrix count walks, sums reveal connectivity, and invariants tell you when two drawings cannot be the same graph.',
    A: {
      what: 'A graph G = (V, E) has vertices and edges joining pairs of vertices. It can be stored as an adjacency matrix A (a_ij = number of edges between vᵢ and vⱼ) or an incidence matrix (rows vertices, columns edges). Degrees, walks, connectivity and isomorphism are the basic structural questions.',
      why: 'Networks are everywhere — roads, molecules, friendships, circuits, web links. Matrix representations let a computer reason about them, and the theory tells you which questions are easy (connectivity) and which hide subtleties (isomorphism).',
      problem: 'Representing a network precisely, counting routes, deciding whether it is all in one piece, and recognising when two networks have the same structure.',
      where: 'Social-network analysis, chemistry (molecule isomers), circuit design, routing tables, PageRank (powers of a link matrix), compilers (dependency graphs).',
      happens: 'List V and E → compute degrees (Σ deg = 2|E|) → fill A or the incidence matrix → raise A to the k-th power: entry (i, j) counts walks of length k → add A + … + A^(n−1): zeros mean no connection → compare invariants and search for a bijection to test isomorphism.',
      model: '<b>A table of direct flights:</b> A says which cities have direct flights; A² counts two-leg trips, A³ three-leg trips. If some pair still has zero after n − 1 legs, they are in different parts of the network.',
      outcomes: ['Use the vocabulary: simple, multi-, pseudo-graph, loop, degree, digraph, in/out-degree.', 'State and apply the handshaking lemma.', 'Build adjacency and incidence matrices.', 'Count walks using powers of A and test connectivity.', 'Use invariants to disprove isomorphism and give a bijection to prove it.']
    },
    B: {
      title: 'Two maps of the same metro',
      story: 'A city publishes a neat schematic metro map; a tourist sketches a messy one by hand. Are they the same network? Counting stations and lines is a first check, then how many lines meet at each station. If everything matches you still need to pair up stations so that every connection on one map is a connection on the other. If one map has a little triangle of stations and the other does not, they cannot be the same.',
      life: [['🚉', 'Station', 'Vertex.'], ['🛤️', 'Track between stations', 'Edge.'], ['🔀', 'Lines meeting at a station', 'Degree.'], ['🎫', 'Trip with k hops', 'Walk of length k.'], ['🗺️', 'Same network, different drawing', 'Isomorphic graphs.']],
      tech: [['A', 'Adjacency matrix', 'n × n.'], ['I', 'Incidence matrix', 'n × m.'], ['Aᵏ', 'Matrix power', 'Counts walks.'], ['Σ deg = 2m', 'Handshaking', 'Every edge has two ends.'], ['Invariant', 'Preserved by isomorphism', 'Degree sequence, cycles…']],
      map: [['Counting stations and tracks', 'n and m', 'Cheapest invariant.'], ['Lines per station', 'Degree sequence', 'Must match.'], ['Matching stations one-to-one', 'Bijection', 'Proof of isomorphism.']],
      reality: 'No polynomial-time algorithm is known for graph isomorphism in general, but practical tools (refinement by degrees and neighbourhoods) solve almost all real instances quickly.'
    },
    C: {
      intro: 'From a drawing to matrices to answers.',
      math: `<div class="formula">Σ<sub>v</sub> deg(v) = 2|E| &nbsp;&nbsp; (digraph: Σ deg⁻ = Σ deg⁺ = |E|)</div>
        <div class="formula" style="font-size:1rem">(Aᵏ)<sub>ij</sub> = number of walks of length k from vᵢ to vⱼ &nbsp;&nbsp; G connected ⇔ A + A² + … + A<sup>n−1</sup> has no zero off the diagonal &nbsp;&nbsp; triangles = trace(A³)/6</div>`,
      diagram: {
        w: 1100, h: 240, title: 'Graph to matrix to answers', desc: 'The vertex and edge lists give degrees and the two matrices. Powers of the adjacency matrix count walks and their sum tests connectivity. Invariants such as the degree sequence and number of triangles screen pairs of graphs before a bijection search decides isomorphism.',
        nodes: [['g', 20, 90, 150, 64, 'G = (V, E)', 'vertices, edges', 'slate'], ['deg', 210, 20, 170, 56, 'Degrees', 'Σ = 2|E|', 'blue'], ['adj', 210, 100, 170, 56, 'Adjacency A', 'n × n counts', 'purple'], ['inc', 210, 180, 170, 56, 'Incidence I', 'n × m', 'purple'], ['pow', 440, 100, 170, 56, 'Powers Aᵏ', 'walk counts', 'amber'], ['con', 660, 100, 180, 56, 'Σ Aᵏ (k < n)', 'connected?', 'green'], ['iso', 880, 100, 190, 56, 'Isomorphism', 'invariants + bijection', 'green']],
        edges: [['g', 'deg', ''], ['g', 'adj', ''], ['g', 'inc', ''], ['adj', 'pow', ''], ['pow', 'con', ''], ['con', 'iso', '']]
      },
      legend: [['purple', 'Two standard representations'], ['amber', 'Matrix arithmetic answers walk questions']]
    },
    D: {
      intro: 'Edit the edge list (one edge per line: <code>A B</code>, <code>A-&gt;B</code> for a directed edge, <code>@A x y</code> to place a vertex) or choose a preset, then step through degrees, the adjacency and incidence matrices, walk counts and the connectivity test. <b>Click two vertices</b> to choose the pair whose walks are counted and listed. The <b>Isomorphism</b> mode compares two graphs: invariants first, then a backtracking search for a vertex mapping.',
      whatif: 'In “Same degrees, different chord” both graphs have degree sequence 3,3,2,2,2,2 and are connected — yet one has a triangle and the other does not, so they are not isomorphic. Remove the edge <code>S T</code> from “Loop &amp; isolated” and watch more zeros appear in the connectivity sum.',
      reality: 'Loops add 1 to the diagonal of A and 2 to their incidence entry (each loop contributes 2 to the degree). For digraphs, A counts directed edges and the incidence matrix uses +1 at the tail and −1 at the head.'
    },
    E: [
      ['Describe the graph', 'List V, E, degrees; check Σ deg = 2|E|.', 'Basic facts and sanity check.', 'Student', 'Drawing', 'V, E, degrees', 'Matrices.'],
      ['Adjacency matrix', 'a_ij = number of edges between vᵢ and vⱼ (symmetric for undirected graphs).', 'Compact for dense graphs; enables algebra.', 'Representation', 'E', 'A', 'Incidence.'],
      ['Incidence matrix', 'Row per vertex, column per edge; entries mark the edge’s ends.', 'Distinguishes parallel edges.', 'Representation', 'E', 'I', 'Walks.'],
      ['Count walks', '(Aᵏ)_ij counts walks of length k from vᵢ to vⱼ.', 'Matrix multiplication sums over intermediate vertices.', 'Algebra', 'A', 'Aᵏ', 'Connectivity.'],
      ['Test connectivity', 'S = A + … + A^(n−1); a zero off the diagonal means no walk at all.', 'A path, if any, has at most n − 1 edges.', 'Algebra', 'A', 'Connected or components', 'Compare.'],
      ['Test isomorphism', 'Compare invariants; if all equal, search for a bijection preserving adjacency.', 'Invariants disprove; a bijection proves.', 'Student / algorithm', 'Two graphs', 'Isomorphic or not', 'Done.']
    ],
    F: [
      { term: 'Graph types', alias: ['simple graph', 'multigraph', 'pseudograph', 'loop', 'parallel edges', 'digraph', 'directed graph', 'complete graph', 'bipartite', 'regular graph'], def: 'Simple: no loops or parallel edges. Multigraph: parallel edges. Pseudograph: also loops. Digraph: directed edges.', purpose: 'Choose the right model.', how: 'Check loops and parallel edges.', example: 'Kₙ has all n(n − 1)/2 edges; K_{m,n} is complete bipartite.', related: 'Degree', deep: '<p>A k-regular graph has every degree equal to k.</p>' },
      { term: 'Degree & handshaking lemma', alias: ['degree', 'handshaking', 'in-degree', 'out-degree', 'odd vertices', 'degree sequence'], def: 'deg(v) = number of edge ends at v (loops count 2). Σ deg(v) = 2|E|.', purpose: 'Sanity checks and existence proofs.', how: 'Add all degrees.', example: 'House graph: 2+3+2+2+3 = 12 = 2 × 6.', related: 'Euler circuits', deep: '<p>Corollary: the number of odd-degree vertices is even.</p>' },
      { term: 'Adjacency matrix', alias: ['adjacency matrix', 'a(g)'], def: 'n × n matrix with a_ij = number of edges from vᵢ to vⱼ.', purpose: 'Algebraic representation.', how: 'Fill counts; symmetric if undirected.', example: 'Row sums give degrees (loops counted once here).', related: 'Walks', deep: '<p>Its eigenvalues (spectrum) are another family of invariants.</p>' },
      { term: 'Incidence matrix', alias: ['incidence matrix', 'i(g)'], def: 'n × m matrix: entry is 1 if the vertex is an end of the edge (2 for a loop).', purpose: 'Distinguishes edges.', how: 'One column per edge.', example: 'Each column of a loop-free graph sums to 2.', related: 'Adjacency', deep: '<p>Directed version uses ±1, used in network-flow formulations.</p>' },
      { term: 'Walk, trail, path, cycle', alias: ['walk', 'trail', 'path', 'cycle', 'circuit', 'length'], def: 'Walk: any sequence of adjacent vertices. Trail: no repeated edge. Path: no repeated vertex. Cycle: closed path.', purpose: 'Language of connectivity.', how: 'Check repetitions.', example: 'A–B–A–C is a walk but not a trail if A–B is used twice.', related: 'Aᵏ', deep: '<p>Aᵏ counts walks, not paths.</p>' },
      { term: 'Connectedness', alias: ['connected', 'disconnected', 'component', 'connected component', 'strongly connected'], def: 'Connected: a path between every pair of vertices.', purpose: 'Is the network in one piece?', how: 'BFS/DFS or Σ Aᵏ.', example: 'Loop & isolated preset has 3 components.', related: 'Isomorphism', deep: '<p>For digraphs distinguish weakly and strongly connected.</p>' },
      { term: 'Graph isomorphism', alias: ['isomorphism', 'isomorphic', 'bijection'], def: 'A bijection f: V₁ → V₂ such that u–v is an edge iff f(u)–f(v) is an edge (with multiplicities).', purpose: 'Same structure, different labels/drawing.', how: 'Exhibit f, check every edge.', example: 'Cube drawings.', related: 'Invariants', deep: '<p>Graph isomorphism is in quasi-polynomial time (Babai, 2015).</p>' },
      { term: 'Graph invariants', alias: ['invariant', 'graph invariant'], def: 'Properties preserved by isomorphism: n, m, degree sequence, components, cycles of each length, bipartiteness.', purpose: 'Quick disproof of isomorphism.', how: 'Compute and compare.', example: 'Hexagon vs two triangles: components differ.', related: 'Isomorphism', deep: '<p>Equal invariants do not prove isomorphism.</p>' }
    ],
    G: function () {
      const GR = VCS.grep, G = GK.parse(presets.house.text), A = GR.adjMatrix(G), A2 = GR.pow(A, 2), A3 = GR.pow(A, 3), d = GK.deg(G);
      const fm = M => M.map(r => r.join(' ')).join('\n');
      const pair = isoPairs.chord, r = GR.isomorphic(GK.parse(pair.a), GK.parse(pair.b));
      return {
        intro: 'House graph: square B–C–D–E with roof A joined to B and E (edges AB, BC, CD, DE, EA, BE). Order A, B, C, D, E.',
        steps: [
          ['Degrees', `<div class="calc">${G.nodes.map(n => `deg(${n}) = ${d[n]}`).join(', ')}\nΣ = ${Object.values(d).reduce((a, b) => a + b, 0)} = 2 × ${G.edges.length} ✓</div>`],
          ['Adjacency matrix', `<div class="calc">${fm(A)}</div>`],
          ['A² and A³', `<div class="calc">A² =\n${fm(A2)}\n\nA³ =\n${fm(A3)}</div>`],
          ['Read off walks', `<div class="calc">(A²)_AA = ${A2[0][0]} = deg(A): walks A–x–A\n(A³)_AB = ${A3[0][1]}: walks of length 3 from A to B\ntrace(A³)/6 = ${A3.reduce((s, r, i) => s + r[i], 0) / 6} triangle(s) (A–B–E)</div>`],
          ['Isomorphism check', `<div class="calc">hexagon + chord 1–4 vs hexagon + chord a–c\nn, m, degree sequence, components: equal\ntriangles: ${r.i1.triangles} vs ${r.i2.triangles} → <span class="hl">not isomorphic</span></div>`]
        ],
        result: `<p>The house graph has degree sum 12, (A³)<sub>AB</sub> = ${A3[0][1]} walks of length 3 from A to B, and exactly one triangle. The two hexagons-with-a-chord share every simple invariant except the triangle count, which is enough to prove they are <b>not isomorphic</b>.</p>`,
        interpret: 'Matrix powers turn “count the routes” into multiplication. For isomorphism, cheap invariants rule out most pairs; only when all agree do you need to search for (or prove there is no) mapping.',
        tryit: ['How many edges does a graph with degree sequence 4, 3, 3, 2, 2 have?', '<p>(4 + 3 + 3 + 2 + 2)/2 = <b>7</b>.</p>']
      };
    },
    H: {
      tables: [{ title: 'Adjacency matrix vs incidence matrix vs adjacency list', head: ['', 'Adjacency matrix', 'Incidence matrix', 'Adjacency list'], rows: [['Size', 'n²', 'n·m', 'n + m'], ['Edge query u–v', 'O(1)', 'O(m)', 'O(deg u)'], ['Parallel edges', 'Counts only', 'Each edge separate', 'Each edge separate'], ['Best for', 'Dense graphs, algebra', 'Edge-centred theory, flows', 'Sparse graphs, traversal']] },
        { title: 'Common invariants', head: ['Invariant', 'Example check'], rows: [['|V|, |E|', 'Count'], ['Degree sequence', 'Sort degrees'], ['Components', 'BFS'], ['Cycles of length k', 'trace(Aᵏ) for small k'], ['Bipartite?', '2-colour by BFS']] }],
      choose: { options: ['Adjacency matrix', 'Adjacency list', 'Incidence matrix'], questions: [['Is the graph dense (m close to n²)?', [3, 1, 0], [0, 1, 1], 'Matrix wastes little.'], ['Do you need walk counts or spectra?', [3, 0, 1], [0, 1, 0], 'Algebra needs A.'], ['Is it large and sparse?', [0, 3, 0], [2, 0, 2], 'Lists scale.']] }
    },
    I: {
      adv: [['Precise', 'No ambiguity of drawings.'], ['Algebraic', 'Powers and eigenvalues answer questions.'], ['Invariants', 'Fast non-isomorphism proofs.'], ['Universal', 'Models any pairwise relation.']],
      dis: [['Matrix size', 'n² memory.'], ['Isomorphism', 'No known polynomial algorithm in general.'], ['Aᵏ counts walks', 'Not paths.']],
      lim: [['Weights / attributes', 'Need extended models.'], ['Huge graphs', 'Need sparse formats.'], ['Equal invariants', 'Do not prove isomorphism.']],
      apps: [['Chemistry', 'Isomers.'], ['Web', 'Link matrices.'], ['Networks', 'Connectivity checks.'], ['Compilers', 'Dependency graphs.']]
    },
    J: {
      defs: [['Handshaking lemma', `${kw('Σ deg(v) = 2|E|')}.`], ['Isomorphism', `${kw('Adjacency-preserving bijection')} between vertex sets.`], ['Adjacency matrix', `a_ij = ${kw('number of edges')} between vᵢ and vⱼ.`]],
      two: [['Why is the number of odd-degree vertices even?', `<p>Σ deg is ${kw('even')}; even-degree vertices contribute an even amount.</p>`], ['What does (A³)_ij count?', `<p>${kw('Walks of length 3')} from vᵢ to vⱼ.</p>`], ['Give one invariant.', `<p>${kw('Degree sequence')}.</p>`]],
      five: [['Show the two hexagon-with-chord graphs are not isomorphic.', '<p>Same n, m, degree sequence; one contains a triangle, the other does not.</p>'], ['Use A + A² + A³ to test connectivity of a 4-vertex graph.', '<p>Compute the sum; any zero off the diagonal → disconnected.</p>']],
      ten: [['Explain graph representations and how matrices answer walk, connectivity and isomorphism questions, with examples.', '<p>Definitions → degrees & handshaking → adjacency & incidence matrices → Aᵏ theorem → connectivity theorem → invariants & isomorphism → worked example → conclusion.</p>']],
      numerical: [['Kₙ edges for n = 7?', '<div class="calc">7 × 6 / 2 = <span class="hl">21</span></div>'], ['Degree sum of a graph with 15 edges?', '<div class="calc">2 × 15 = <span class="hl">30</span></div>']],
      marks: '<ul class="mb-0"><li>Correct matrix: 3.</li><li>Power / walk count: 3.</li><li>Conclusion with theorem: 2.</li><li>Notation: 2.</li></ul>',
      keywords: ['vertex', 'edge', 'degree', 'handshaking lemma', 'adjacency matrix', 'incidence matrix', 'walk', 'path', 'connected', 'component', 'isomorphism', 'invariant']
    },
    K: [
      { t: 'num', q: 'A graph has degrees 3, 3, 2, 2, 2. How many edges?', a: 6, tol: 0, why: '12 / 2.' },
      { t: 'tf', q: 'True or false: a graph can have exactly three vertices of odd degree.', a: false, why: 'The number of odd vertices is even.' },
      { t: 'mcq', q: '(A²)_ii for a simple graph equals…', o: ['0', 'deg(vᵢ)', 'n − 1', 'number of triangles'], a: 1, why: 'Walks out and back.', no: ['No.', null, 'No.', 'That is A³/2.'] },
      { t: 'fill', q: '(Aᵏ)_ij counts ____ of length k from vᵢ to vⱼ.', a: ['walks', 'walk'], why: 'Not paths.' },
      { t: 'mcq', q: 'Which property is NOT an isomorphism invariant?', o: ['Degree sequence', 'Number of triangles', 'The vertex labels', 'Number of components'], a: 2, why: 'Labels change.', no: ['Invariant.', 'Invariant.', null, 'Invariant.'] },
      { t: 'num', q: 'How many edges does K₆ have?', a: 15, tol: 0, why: '6·5/2.' },
      { t: 'scn', q: 'Two graphs have the same n, m and degree sequence. What can you conclude?', o: ['They are isomorphic', 'They are not isomorphic', 'Nothing yet — search for a bijection or another invariant', 'Both are trees'], a: 2, why: 'Invariants only disprove.', no: ['Not guaranteed.', 'Not guaranteed.', null, 'No.'] },
      { t: 'order', q: 'Order the isomorphism test.', o: ['Compare n and m', 'Compare degree sequences', 'Compare other invariants (cycles, components)', 'Search for an adjacency-preserving bijection'], why: 'Cheapest first.' },
      { t: 'match', q: 'Match representation to its size.', o: [['Adjacency matrix', 'n × n'], ['Incidence matrix', 'n × m'], ['Adjacency list', 'n + m entries'], ['Edge list', 'm pairs']], why: 'Definitions.' },
      { t: 'tf', q: 'True or false: a connected graph on n vertices has a path of length at most n − 1 between any two vertices.', a: true, why: 'A path visits each vertex at most once.' },
      { t: 'mcq', q: 'In a digraph, Σ in-degrees equals…', o: ['2|E|', '|E|', 'Σ out-degrees / 2', '|V|'], a: 1, why: 'Each edge has one head.', no: ['Undirected.', null, 'No.', 'No.'] }
    ],
    L: { scenario: 'A friend asks how a computer can tell whether two drawings of a network are “the same”.', model: '<p>“The computer ignores the drawing and stores the network as a <b>table</b>: the adjacency matrix says how many lines join each pair of dots. First it checks cheap facts that never change when you redraw or relabel — number of dots and lines, how many lines meet at each dot (degree sequence), whether it is in one piece, how many triangles there are. If any differ, the networks are different. If they all match, it searches for a way to <b>pair up</b> the dots so every line on one maps to a line on the other; finding that pairing proves they are the same. The same matrix also counts routes: squaring it counts two-step trips.”</p>', checklist: ['Matrix representation', 'Invariants', 'Degree sequence', 'Bijection', 'Walk counting', 'Connectivity'] },
    M: {
      myths: [['Same degree sequence ⇒ isomorphic.', 'Counter-example: hexagon with different chords.', ''], ['Aᵏ counts paths.', 'It counts walks (repeats allowed).', ''], ['A loop adds 1 to the degree.', 'It adds 2.', ''], ['Drawings with crossings are different graphs.', 'Drawing is irrelevant.', ''], ['Adjacency matrices are always symmetric.', 'Not for digraphs.', '']],
      sheet: { def: 'Graphs as matrices: degrees, walks (Aᵏ), connectivity (Σ Aᵏ) and isomorphism (invariants + bijection).', flow: 'G → degrees → A, I → Aᵏ → Σ Aᵏ → invariants → bijection', points: ['Σ deg = 2|E|.', 'Odd vertices come in pairs.', '(Aᵏ)_ij = walks of length k.', 'Connected ⇔ Σ_{k<n} Aᵏ has no off-diagonal zero.', 'Invariants disprove isomorphism.'], keywords: ['adjacency', 'incidence', 'walk', 'invariant', 'isomorphism'], formula: 'Σ deg(v) = 2|E|' }
    }
  });
})();
