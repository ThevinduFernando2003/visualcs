/* VisualCS content — strongly connected components and cut structure: mutual reachability, Kosaraju's two-pass algorithm on the reversed graph, Tarjan's single-pass low-link algorithm, the condensation DAG, and bridges and articulation points in undirected graphs found with discovery times and low values, checked by removing each vertex and edge (sections A–M). Simulation: js/viz/scc-bridges.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('scc-bridges', {
    tagline: 'In a directed graph, a <b>strongly connected component</b> (SCC) is a largest group of vertices that can all reach one another. Collapsing each SCC to a single vertex always leaves a DAG. <b>Kosaraju’s algorithm</b> finds SCCs with two DFS passes, and <b>Tarjan’s algorithm</b> with one, using “low-link” values. The same low values find weak points in an undirected network. A <b>bridge</b> is an edge whose loss splits the network, and an <b>articulation point</b> is a vertex whose loss splits it. In a 9-router network of three triangles, links 1–3 and 4–6 are bridges, and routers 1, 3, 4 and 6 are articulation points.',
    A: {
      what: '<p><b>Strongly connected components.</b> In a directed graph, u and v are strongly connected when there are paths u ⇝ v and v ⇝ u. This relation splits the vertices into SCCs. Replacing each SCC with one vertex gives the <b>condensation</b>, which is always a DAG.</p><ul><li><b>Kosaraju:</b> run DFS and record finish times. Reverse every edge. Run DFS on the reversed graph, starting from vertices in decreasing finish time. Each tree of the second pass is one SCC.</li><li><b>Tarjan:</b> run one DFS with a stack. low[u] is the smallest discovery time reachable from u’s subtree through at most one edge to a vertex still on the stack. When low[u] = disc[u], u is the root of an SCC, so pop the stack down to u.</li></ul><p><b>Bridges and articulation points</b> (undirected graphs) come from one DFS with low values. A tree edge u–v is a <b>bridge</b> when low[v] &gt; disc[u], because nothing below v reaches back above it. A non-root u is an <b>articulation point</b> when some child v has low[v] ≥ disc[u]. The DFS root is one when it has two or more children. All of these run in O(V + E).</p>',
      why: 'SCCs reveal the cycles of mutual dependency inside a directed graph: modules that import each other, pages that link in loops, accounts that pay each other in circles. Bridges and articulation points are the single points of failure in a network: one cable or one router whose loss splits the network.',
      problem: 'Find the groups of mutually reachable vertices in a directed graph, and the edges and vertices whose removal disconnects an undirected graph, in linear time.',
      where: 'Dependency analysis in compilers and build tools, 2-SAT solvers (a variable and its negation in one SCC means unsatisfiable), web-graph and social-network structure, deadlock analysis, road and power-grid resilience, and network design.',
      happens: 'Directed: DFS for finish times → reverse edges → DFS in decreasing finish order, one tree per SCC (or Tarjan in one pass with low-links) → collapse SCCs into the condensation DAG. Undirected: DFS with disc and low → bridge if low[v] > disc[u] → cut vertex if low[v] ≥ disc[u] (root: two or more children).',
      model: '<b>Neighbourhoods with one-way streets:</b> an SCC is a neighbourhood where you can drive from any house to any other and back again. Between neighbourhoods the streets only go one way, so the map of neighbourhoods has no loops. A bridge is the only road onto an island, and an articulation point is the only roundabout connecting two districts.',
      outcomes: ['Define SCCs, the condensation, bridges and articulation points.', 'Trace Kosaraju’s two passes.', 'Explain Tarjan’s low-link values and when an SCC is popped.', 'Explain why the condensation is a DAG.', 'Apply the low[v] > disc[u] and low[v] ≥ disc[u] tests.', 'Use these tools for dependency loops and network resilience.']
    },
    B: {
      title: 'One cable away from two networks',
      story: 'A company’s office network lost half of its sites every time one particular fibre link was serviced. An engineer ran a bridge-finding DFS over the topology map. Three links and two switches came out as bridges and articulation points, including the serviced fibre. After two redundant links were added, no bridges were left, and later maintenance windows went unnoticed by users.',
      life: [['🏝️', 'The only causeway to an island', 'A bridge.'], ['🔁', 'Neighbourhood you can drive around in both directions', 'An SCC.'], ['🗺️', 'Map of neighbourhoods with one-way connections', 'The condensation DAG.'], ['🚦', 'The one roundabout joining two districts', 'Articulation point.'], ['🧩', 'Modules that all import each other', 'A dependency SCC.']],
      tech: [['networkx strongly_connected_components / bridges', 'Library implementations', ''], ['Compilers', 'Mutually recursive functions form SCCs', ''], ['2-SAT solvers', 'SCCs of the implication graph', ''], ['Network planning', 'Remove bridges for redundancy', '']],
      map: [['Two-way reachable neighbourhood', 'SCC', ''], ['Neighbourhood map', 'Condensation', ''], ['Only road to an island', 'Bridge', ''], ['Only junction between districts', 'Articulation point', '']],
      reality: 'Bridges and articulation points describe single failures only; surviving two failures at once needs higher connectivity (for example 3-edge-connected networks).'
    },
    C: {
      intro: 'One DFS with discovery times and low values answers all four questions.',
      math: `<div class="formula">low[u] = min( disc[u], disc[w] for back edges u → w, low[v] for tree children v )</div>
        <div class="formula">Tarjan: low[u] = disc[u] ⇒ u roots an SCC · Kosaraju: DFS on Gᵀ in decreasing f(u) · condensation is a DAG</div>
        <div class="formula">undirected: bridge u–v ⇔ low[v] &gt; disc[u] · cut vertex u (non-root) ⇔ some child v with low[v] ≥ disc[u] · root ⇔ ≥ 2 children</div>`,
      diagram: {
        w: 1100, h: 220, title: 'A directed graph and its condensation', desc: 'Each SCC collapses to one vertex; the result has no cycles.',
        nodes: [['a', 20, 20, 220, 60, 'SCC A = {0, 1, 2}', 'cycle 0 → 1 → 2 → 0', 'blue'], ['b', 330, 20, 220, 60, 'SCC B = {3, 4, 5}', 'cycle 3 → 4 → 5 → 3', 'green'], ['c', 640, 20, 180, 60, 'SCC C = {6}', 'single vertex', 'amber'], ['d', 900, 20, 180, 60, 'SCC D = {7}', 'single vertex', 'purple'], ['dag', 330, 150, 440, 56, 'Condensation: A → B → C → D and A → C', 'a DAG', 'slate']],
        edges: [['a', 'b', '1 → 3'], ['b', 'c', '4 → 6'], ['c', 'd', '6 → 7'], ['a', 'c', '2 → 6']]
      },
      legend: [['blue', 'SCC A'], ['green', 'SCC B'], ['amber', 'SCC C'], ['purple', 'SCC D']]
    },
    D: {
      intro: 'Run Kosaraju on an 8-vertex directed graph: the first DFS records finish times, then the reversed graph is searched in decreasing finish time and each tree lights up as one SCC. Compare with Tarjan’s single pass and its low-link values, then collapse the SCCs into the condensation DAG. Finally, find the bridges and articulation points of a 9-router network. The slider adds a redundant link to the network.',
      whatif: 'Add the link 2–7 to the router network. Which bridges and articulation points remain?',
      reality: 'Iterative versions of these DFS algorithms are used on large graphs, because recursion depth can reach V.'
    },
    E: [
      ['First pass', 'DFS finish times.', 'Order for pass two.', 'f = 16, 15, 8, 14, 13, 12, 7, 6', 'Directed graph', 'Finish order', 'Reverse.'],
      ['Second pass', 'DFS on reversed edges.', 'One tree per SCC.', '{0,1,2} {3,4,5} {6} {7}', 'Gᵀ, order', 'SCCs', 'Tarjan.'],
      ['Tarjan', 'Low-links, one pass.', 'Same SCCs, reverse topological order.', 'low = 1,1,1,6,6,6,4,5', 'Graph', 'SCCs', 'Condense.'],
      ['Condensation', 'Collapse SCCs.', 'Always a DAG.', 'A → B → C → D, A → C', 'SCCs', 'DAG', 'Undirected.'],
      ['Low values (undirected)', 'disc and low per vertex.', 'Find weak points.', 'low = 1,1,1,4,4,4,7,7,7', 'Network', 'disc / low', 'Test.'],
      ['Bridges and cut vertices', 'low[v] > disc[u]; ≥ for vertices.', 'Single points of failure.', 'bridges 1–3, 4–6 · cut 1, 3, 4, 6', 'Values', 'Weak points', 'Use.']
    ],
    F: [
      { term: 'Strongly connected component', alias: ['scc', 'strongly connected component', 'strongly connected', 'mutual reachability'], def: 'A maximal set of vertices in which every vertex reaches every other.', purpose: 'Find cycles of mutual dependency.', how: 'Kosaraju or Tarjan.', example: '{0, 1, 2} via 0 → 1 → 2 → 0.', related: 'Condensation', deep: '<p>Every vertex belongs to exactly one SCC; a vertex on no cycle is an SCC by itself.</p>' },
      { term: 'Kosaraju’s algorithm', alias: ['kosaraju', 'two pass scc', 'transpose graph', 'reverse graph'], def: 'Two DFS passes: finish times on G, then trees on Gᵀ in decreasing finish time.', purpose: 'Simple SCC algorithm.', how: 'The largest finish time lies in a source SCC; on Gᵀ that SCC cannot escape.', example: 'Pass two from 0 gives {0, 1, 2}.', related: 'Tarjan’s algorithm', deep: '<p>Gᵀ has exactly the same SCCs as G.</p>' },
      { term: 'Tarjan’s algorithm', alias: ['tarjan', 'low link', 'lowlink', 'tarjan scc'], def: 'One DFS with a stack and low-link values; pops an SCC when low[u] = disc[u].', purpose: 'SCCs in a single pass.', how: 'Track disc, low and on-stack flags.', example: 'Emits {7}, {6}, {3, 4, 5}, {0, 1, 2}.', related: 'Kosaraju’s algorithm', deep: '<p>SCCs come out in reverse topological order of the condensation.</p>' },
      { term: 'Condensation', alias: ['condensation', 'component graph', 'scc dag', 'kernel dag'], def: 'The graph with one vertex per SCC and an edge where any edge joins two SCCs.', purpose: 'See the DAG structure.', how: 'Map each edge to its SCC pair; drop self-loops and duplicates.', example: 'A → B → C → D, A → C.', related: 'Topological sort', deep: '<p>A cycle among SCCs would merge them into one SCC, so the condensation is acyclic.</p>' },
      { term: 'Low value', alias: ['low value', 'low', 'disc', 'discovery time', 'low[v]'], def: 'The smallest discovery time reachable from v’s DFS subtree using at most one back edge.', purpose: 'Detect escape routes above a vertex.', how: 'Min of own disc, back-edge targets and children’s low.', example: 'low[3] = 4 = disc[3]: nothing below 3 reaches above it.', related: 'Bridge', deep: '<p>In the undirected version the edge back to the parent is ignored.</p>' },
      { term: 'Bridge', alias: ['bridge', 'cut edge', 'isthmus', 'single point of failure link'], def: 'An edge whose removal increases the number of connected components.', purpose: 'Find fragile links.', how: 'Tree edge u–v with low[v] > disc[u].', example: '1–3 and 4–6 in the router network.', related: 'Articulation point', deep: '<p>An edge is a bridge exactly when it lies on no cycle.</p>' },
      { term: 'Articulation point', alias: ['articulation point', 'cut vertex', 'cut vertices', 'separation vertex'], def: 'A vertex whose removal increases the number of connected components.', purpose: 'Find fragile nodes.', how: 'Non-root: child with low ≥ disc; root: ≥ 2 children.', example: 'Routers 1, 3, 4 and 6.', related: 'Bridge', deep: '<p>Graphs with no articulation point are biconnected.</p>' }
    ],
    G: function () {
      const T = VCS.gt, D = T.D(), ko = T.kosaraju(D), ta = T.tarjan(D), cd = T.condense(D, ko.comp), N = T.NET(), cu = T.cuts(N), L = ['A', 'B', 'C', 'D'];
      const bruteA = [...Array(N.n).keys()].filter(v => T.countWithout(N, v) > 1), bruteB = N.edges.filter(e => T.countWithout(N, -1, e) > 1);
      return {
        intro: 'Directed graph: 0 → 1, 1 → 2, 2 → 0, 1 → 3, 3 → 4, 4 → 5, 5 → 3, 4 → 6, 6 → 7, 2 → 6. Router network (undirected): triangles 0–1–2, 3–4–5, 6–7–8 joined by links 1–3 and 4–6.',
        steps: [
          ['Kosaraju pass 1: finish times', `<div class="calc">${ko.f.map((f, v) => `${v}: ${f}`).join(' · ')} → decreasing order ${ko.byF.join(', ')}</div>`],
          ['Kosaraju pass 2 on reversed edges', `<div class="calc">${ko.groups.map((g, i) => `tree ${i + 1}: {${g.join(', ')}}`).join(' · ')}</div>`],
          ['Tarjan in one pass', `<div class="calc">disc ${ta.disc.join(', ')} · low ${ta.low.join(', ')} → pops ${ta.groups.map(g => '{' + g.join(', ') + '}').join(', ')}</div>`],
          ['Condensation', `<div class="calc">${cd.edges.map(([a, b]) => L[a] + ' → ' + L[b]).join(', ')} → a DAG (A = {0,1,2}, B = {3,4,5}, C = {6}, D = {7})</div>`],
          ['Router network: disc and low', `<div class="calc">disc ${cu.disc.join(', ')} · low ${cu.low.join(', ')}</div>`],
          ['Bridges and articulation points', `<div class="calc">bridges <span class="hl">${cu.bridges.map(e => e.join('–')).join(', ')}</span> · articulation points <span class="hl">${cu.art.join(', ')}</span> · brute force (remove each and count components): ${bruteB.map(e => e.join('–')).join(', ')} / ${bruteA.join(', ')}</div>`]
        ],
        result: `<p>${ko.groups.length} SCCs; the condensation has ${cd.edges.length} edges and no cycle. The network has ${cu.bridges.length} bridges and ${cu.art.length} articulation points, confirmed by brute force.</p>`,
        interpret: 'Linear-time DFS replaces the brute force of removing each vertex or edge and recounting, which costs O(V · (V + E)).',
        tryit: ['Add a link 2–7 to the router network. Is 1–3 still a bridge?', '<div class="calc">No: 1–3 now lies on the cycle 1–3–4–6–7–2–1, so <span class="hl">no bridge remains</span></div>'],
        verify: { scc: ko.groups, tarjan: ta.groups, low: ta.low, cond: cd.edges, bridges: cu.bridges, art: cu.art, brute: [bruteB, bruteA] }
      };
    },
    H: {
      tables: [
        { title: 'Kosaraju versus Tarjan', head: ['Property', 'Kosaraju', 'Tarjan'], rows: [['DFS passes', '2 (G and Gᵀ)', '1'], ['Extra memory', 'Reversed graph', 'Stack + low values'], ['Output order', 'Topological order of the condensation', 'Reverse topological order'], ['Ease of explanation', 'Simpler', 'Subtler'], ['Time', 'O(V + E)', 'O(V + E)']] },
        { title: 'Low-value tests (tree edge u → v)', head: ['Condition', 'Meaning'], rows: [['low[v] > disc[u]', 'u–v is a bridge'], ['low[v] ≥ disc[u], u not root', 'u is an articulation point'], ['root with ≥ 2 DFS children', 'root is an articulation point'], ['low[u] = disc[u] (directed, Tarjan)', 'u roots an SCC']] }
      ],
      choose: { options: ['SCC algorithm', 'Bridges / articulation points', 'Plain BFS/DFS components'], questions: [['Are the edges directed?', [3, 0, 0], [0, 2, 1], 'SCCs are about direction.'], ['Do you want single points of failure?', [0, 3, 0], [1, 0, 1], 'Low-value tests.'], ['Do you only need “which vertices are connected at all”?', [0, 0, 3], [1, 1, 0], 'Simple traversal.'], ['Do you need to detect mutual dependency loops?', [3, 0, 0], [0, 1, 0], 'Cycles = SCCs.']] }
    },
    I: {
      adv: [['Linear time', 'O(V + E).'], ['One DFS for many answers', 'disc and low values.'], ['Condensation simplifies', 'Turns any digraph into a DAG.'], ['Exact', 'No approximation.']],
      dis: [['Subtle invariants', 'Low values are easy to get wrong.'], ['Recursion depth', 'Iterative code is harder to write.'], ['Single failures only', 'Bridges say nothing about two failures.']],
      lim: [['Static graphs', 'Updates need recomputation or dynamic structures.'], ['Directed bridges', 'Need different definitions.'], ['Weights ignored', 'Capacity needs max-flow / min-cut.']],
      apps: [['Dependency cycles', ''], ['2-SAT', ''], ['Network resilience', ''], ['Web graph structure', '']]
    },
    J: {
      defs: [['SCC', `A maximal set of ${kw('mutually reachable')} vertices.`], ['Bridge', `An edge whose removal ${kw('disconnects')} the graph.`], ['Articulation point', `A vertex whose removal ${kw('disconnects')} the graph.`]],
      two: [['Why is the condensation a DAG?', '<p>A cycle between SCCs would make them mutually reachable, so they would be one SCC.</p>'], ['What does low[v] > disc[u] mean for a tree edge u–v?', '<p>Nothing in v’s subtree reaches u or above, so u–v is the only connection: a bridge.</p>'], ['Why does Kosaraju use the reversed graph?', '<p>It has the same SCCs, but edges between SCCs point the other way, so a search cannot leak into another SCC.</p>']],
      five: [['Trace Kosaraju on the 8-vertex graph.', '<p>Finish order 0, 1, 3, 4, 5, 2, 6, 7; on Gᵀ trees {0,1,2}, {3,4,5}, {6}, {7}.</p>'], ['Find the bridges and articulation points of the router network.', '<p>Low values 1,1,1,4,4,4,7,7,7: bridges 1–3 and 4–6; cut vertices 1, 3, 4, 6.</p>']],
      ten: [['Explain strongly connected components with Kosaraju and Tarjan, the condensation DAG, and how DFS low values find bridges and articulation points.', '']],
      numerical: [['A digraph is one big cycle of 12 vertices. How many SCCs?', '<div class="calc"><span class="hl">1</span></div>'], ['A DAG with 9 vertices: how many SCCs?', '<div class="calc"><span class="hl">9</span> (each vertex alone)</div>'], ['A tree with 10 vertices: how many bridges?', '<div class="calc">every edge: <span class="hl">9</span></div>']],
      marks: '<ul class="mb-0"><li>Definitions: 2.</li><li>Kosaraju / Tarjan: 3.</li><li>Condensation: 1.</li><li>Low-value tests and trace: 3.</li><li>Applications: 1.</li></ul>',
      keywords: ['strongly connected component', 'Kosaraju', 'transpose', 'finish time', 'Tarjan', 'low-link', 'condensation', 'DAG', 'bridge', 'articulation point', 'cut vertex', 'disc', 'low', 'O(V + E)']
    },
    K: [
      { t: 'mcq', q: 'What is always true of the condensation of a directed graph?', o: ['It is a DAG', 'It is a tree', 'It is strongly connected', 'It has V vertices'], a: 0, why: 'A cycle would merge SCCs.', no: [null, 'It can have several paths.', 'Usually not.', 'One vertex per SCC.'] },
      { t: 'tf', q: 'True or false: a graph and its reverse (all edges flipped) have the same SCCs.', a: true, why: 'Mutual reachability is symmetric.' },
      { t: 'fill', q: 'An edge whose removal disconnects a graph is called a ____.', a: ['bridge', 'cut edge'], why: 'Bridge.' },
      { t: 'num', q: 'A tree has 15 vertices. How many of its edges are bridges?', a: 14, tol: 0.001, why: 'No edge of a tree lies on a cycle.' },
      { t: 'mcq', q: 'In the undirected DFS, a tree edge u–v is a bridge when…', o: ['low[v] > disc[u]', 'low[v] ≥ disc[u]', 'low[u] = disc[u]', 'disc[v] > disc[u]'], a: 0, why: 'Strictly greater.', no: [null, 'That is the cut-vertex test.', 'That is the SCC-root test.', 'Always true for tree edges.'] },
      { t: 'order', q: 'Order Kosaraju’s algorithm.', o: ['Run DFS on G and record finish times', 'Reverse every edge', 'Take unvisited vertices in decreasing finish time', 'Each DFS tree on the reversed graph is one SCC'], why: 'Two passes.' },
      { t: 'tf', q: 'True or false: the DFS root is an articulation point whenever it has at least one child.', a: false, why: 'It needs two or more children.' },
      { t: 'match', q: 'Match the test to its meaning.', o: [['low[v] > disc[u]', 'Bridge'], ['low[v] ≥ disc[u] (non-root u)', 'Articulation point'], ['low[u] = disc[u] in Tarjan', 'SCC root'], ['Root with ≥ 2 children', 'Articulation point (root)']], why: 'Low tests.' },
      { t: 'scn', q: 'A 2-SAT solver finds x and ¬x in the same SCC of the implication graph. What does it conclude?', o: ['The formula is unsatisfiable', 'x must be true', 'x must be false', 'The graph is a DAG'], a: 0, why: 'x ⇒ ¬x and ¬x ⇒ x.', no: [null, 'Contradiction either way.', 'Contradiction either way.', 'It has a cycle.'] },
      { t: 'mcq', q: 'Which algorithm finds SCCs in a single DFS?', o: ['Tarjan', 'Kosaraju', 'Kahn', 'Prim'], a: 0, why: 'Low-links.', no: [null, 'Two passes.', 'Topological sort.', 'Spanning trees.'] }
    ],
    L: { scenario: 'Explain how to find the single points of failure in a network, and how the same idea finds cycles of dependency in a directed graph.', model: '<p>“I run one depth-first search and give each vertex a discovery time and a low value. The low value is the earliest discovery time its subtree can reach with one back edge. For a tree edge u–v, if low[v] &gt; disc[u], nothing under v has another way back, so u–v is a bridge. If low[v] ≥ disc[u], removing u cuts v’s subtree off, so u is an articulation point. The root counts only if it has two or more children. On a 9-router network built from three triangles, this found bridges 1–3 and 4–6 and articulation points 1, 3, 4 and 6. Removing each one and recounting the components confirmed it, but that check costs O(V · (V + E)), while the DFS is O(V + E). For directed graphs the same values give Tarjan’s SCC algorithm: when low[u] = disc[u], u roots a strongly connected component. Collapsing the components leaves a DAG, which shows exactly where the dependency loops are.”</p>', checklist: ['disc and low', 'Bridge test', 'Cut-vertex test', 'Root rule', 'Brute-force check', 'SCCs and condensation'] },
    M: {
      myths: [['SCCs exist in undirected graphs.', 'There they are just connected components; the term is for directed graphs.', ''], ['Every vertex on a bridge is a cut vertex.', 'Not if it is a leaf (degree 1).', ''], ['The root is a cut vertex if it has a child.', 'Only with two or more DFS children.', ''], ['Kosaraju’s second pass can use any order.', 'It must use decreasing finish time.', ''], ['The condensation can have cycles.', 'Never: it is always a DAG.', '']],
      sheet: { def: 'SCCs: mutual reachability in digraphs; bridges / cut vertices: single points of failure in undirected graphs.', flow: 'DFS with disc, low → Tarjan pops SCCs at low = disc → undirected: low[v] > disc[u] bridge, ≥ cut vertex', points: ['Kosaraju: DFS, reverse, DFS by finish time.', 'Tarjan: one pass, low-links.', 'Condensation is a DAG.', 'Bridge: low[v] > disc[u].', 'Cut vertex: low[v] ≥ disc[u]; root ≥ 2 kids.', 'All O(V + E).'], keywords: ['SCC', 'Kosaraju', 'Tarjan', 'bridge', 'articulation point'] }
    }
  });
})();
