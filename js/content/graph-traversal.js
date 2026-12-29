/* VisualCS content — graph traversal: adjacency lists, breadth-first search (queue, levels, shortest unweighted paths, parent pointers, bipartite test, grid mazes), depth-first search (stack or recursion, discovery and finish times, tree/back/forward/cross edges, connected components), costs and pitfalls (sections A–M). Simulation: js/viz/graph-traversal.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('graph-traversal', {
    tagline: '<b>Breadth-first search</b> explores a graph ring by ring with a queue, so the first time it reaches a vertex is by the fewest edges. <b>Depth-first search</b> goes as deep as it can with a stack (or recursion) and backs up, stamping each vertex with a discovery and a finish time. Both visit every vertex and edge once, in O(V + E). In a 7 × 10 maze, BFS finds the 19-step shortest route. DFS also reaches the exit, but by a 35-step route.',
    A: {
      what: '<p>A <b>graph traversal</b> visits every vertex reachable from a start vertex, following edges. The two basic orders differ only in the container that holds the “to visit” vertices:</p><ul><li><b>Breadth-first search (BFS)</b> uses a <b>queue</b> (first in, first out). It visits all vertices at distance 1, then distance 2, and so on. The parent pointers it records form a tree of <b>shortest paths</b> (fewest edges).</li><li><b>Depth-first search (DFS)</b> uses a <b>stack</b>, or recursion. It follows one path as far as possible, then backtracks. Each vertex gets a <b>discovery time</b> and a <b>finish time</b>, and every edge can be classified as tree, back, forward or cross.</li></ul><p>With adjacency lists, both take O(V + E) time and O(V) extra memory. They are the building blocks for connected components, bipartite testing, cycle detection, topological sorting and strongly connected components.</p>',
      why: 'Almost every graph question starts with “what can I reach, and how?”. BFS answers shortest-hop questions (fewest moves in a puzzle, degrees of separation, the nearest exit in a maze). DFS exposes structure (cycles, components, the order of dependencies, cut vertices).',
      problem: 'Visit every reachable vertex exactly once, in an order that answers the question: by distance (BFS) or by depth (DFS).',
      where: 'Web crawlers, social-network “friends of friends”, maze and puzzle solvers, garbage collectors (marking reachable objects), network broadcast, flood fill in image editors, build systems and compilers (dependency and control-flow graphs).',
      happens: 'Mark the start as seen and put it in the container → take a vertex out → for each neighbour not yet seen, mark it, record its parent and put it in → repeat until the container is empty → BFS: distances and the shortest-path tree; DFS: times, edge classes and the DFS forest.',
      model: '<b>Ripples versus a cave explorer:</b> BFS is a stone dropped in a pond, where the ripple reaches everything 1 metre away before anything 2 metres away. DFS is an explorer with a ball of string who takes the first unexplored tunnel every time, and walks back along the string at a dead end.',
      outcomes: ['Store a graph as adjacency lists and explain O(V + E).', 'Trace BFS with a queue and read off levels and shortest paths.', 'Trace DFS and record discovery and finish times.', 'Classify edges as tree, back, forward or cross.', 'Use BFS for bipartite tests and grid shortest paths; DFS for components and cycles.', 'Choose between BFS and DFS for a given question.']
    },
    B: {
      title: 'Finding the nearest open charging point',
      story: 'A delivery robot in a warehouse grid had to find the nearest free charging point, where every move to an adjacent cell costs the same. The first version used DFS and often drove along a long winding route to a far charger while one sat two cells away. Switching to BFS from the robot’s cell found the nearest charger every time, because BFS reaches all cells at distance d before any at distance d + 1. Starting BFS from all chargers at once (multi-source BFS) gave every cell its distance to the closest charger in a single pass.',
      life: [['🌊', 'Ripples on a pond', 'BFS levels.'], ['🧵', 'Explorer with a ball of string', 'DFS backtracking.'], ['👥', 'Friends of friends', 'BFS distance 2.'], ['🪣', 'Paint-bucket fill', 'Flood fill traversal.'], ['🗺️', 'Fewest stops on a metro map', 'Unweighted shortest path.']],
      tech: [['networkx bfs_tree / dfs_tree', 'Library traversals', ''], ['Garbage collectors', 'Mark phase = traversal from roots', ''], ['Web crawlers', 'BFS over links, by depth', ''], ['Image flood fill', 'BFS or DFS on pixels', '']],
      map: [['Pond ripple', 'BFS level', ''], ['String back to the entrance', 'DFS call stack', ''], ['Chalk mark on a visited room', 'seen[] flag', ''], ['“How did I get here?” note', 'Parent pointer', '']],
      reality: 'When moves have different costs, BFS is no longer correct for shortest paths: use Dijkstra’s algorithm (or 0-1 BFS when costs are only 0 and 1).'
    },
    C: {
      intro: 'One loop, two containers: a queue gives BFS, a stack gives DFS.',
      math: `<div class="formula">BFS: dist[s] = 0; for each edge u → v with v unseen: dist[v] = dist[u] + 1, parent[v] = u · dist[v] = fewest edges from s</div>
        <div class="formula">DFS parenthesis theorem: for any u, v, the intervals [d(u), f(u)] and [d(v), f(v)] are either disjoint or nested</div>
        <div class="formula">time O(V + E) with adjacency lists, O(V²) with a matrix · memory O(V) · undirected graph: only tree and back edges</div>`,
      diagram: {
        w: 1100, h: 220, title: 'The same graph traversed two ways', desc: 'Queue → levels; stack → deep paths with discovery/finish times.',
        nodes: [['g', 20, 80, 170, 60, 'Graph', 'adjacency lists', 'slate'], ['q', 260, 10, 190, 56, 'Queue (FIFO)', 'BFS', 'blue'], ['s', 260, 150, 190, 56, 'Stack / recursion', 'DFS', 'purple'], ['b1', 530, 10, 230, 56, 'Levels 0, 1, 2 …', 'shortest hops', 'blue'], ['d1', 530, 150, 230, 56, 'd / f times', 'edge classes', 'purple'], ['b2', 840, 10, 230, 56, 'Bipartite, grids', 'nearest X', 'green'], ['d2', 840, 150, 230, 56, 'Cycles, components', 'topological order', 'green']],
        edges: [['g', 'q', ''], ['g', 's', ''], ['q', 'b1', ''], ['s', 'd1', ''], ['b1', 'b2', 'use'], ['d1', 'd2', 'use']]
      },
      legend: [['blue', 'Breadth-first'], ['purple', 'Depth-first'], ['green', 'Applications']]
    },
    D: {
      intro: 'Run BFS from vertex 0 on an 8-vertex graph and watch the queue, the levels and the parent tree form. Run DFS on the same graph and watch discovery and finish times appear as each edge is classified. Then race BFS against DFS on a maze. The slider sets the start vertex.',
      whatif: 'Start BFS at vertex 6. Which vertices are never reached, and what does that tell you about the graph?',
      reality: 'Real graphs with millions of vertices use iterative DFS with an explicit stack, because deep recursion overflows the call stack.'
    },
    E: [
      ['Represent', 'Adjacency lists.', 'O(V + E) memory.', '0: [1, 2] · 2: [0, 3, 4]', 'Edges', 'Lists', 'BFS.'],
      ['BFS', 'Queue, mark when enqueued.', 'Levels by distance.', 'order 0, 1, 2, 3, 4, 5', 'Start', 'dist, parent', 'Path.'],
      ['Shortest path', 'Follow parents back.', 'Fewest edges.', '0 → 1 → 3 → 5 (3 edges)', 'Parents', 'Path', 'DFS.'],
      ['DFS', 'Go deep, then backtrack.', 'Times and edge classes.', 'd = [1, 2, 4, 3, 5, 6, 13, 14]', 'Graph', 'd / f, classes', 'Components.'],
      ['Components & colours', 'Restart from unseen; 2-colour.', 'Structure.', '2 components · bipartite', 'Graph', 'Labels', 'Grids.'],
      ['Grid maze', 'BFS on cells.', 'Shortest route.', 'BFS 19 steps vs DFS 35', 'Maze', 'Route', 'Use.']
    ],
    F: [
      { term: 'Adjacency list', alias: ['adjacency list', 'adjacency lists', 'adjacency matrix', 'graph representation'], def: 'For each vertex, the list of its neighbours.', purpose: 'O(V + E) memory and fast neighbour loops.', how: 'Array of lists (or hash map of sets).', example: '2: [0, 3, 4].', related: 'BFS', deep: '<p>A matrix uses O(V²) memory but answers “is u–v an edge?” in O(1); lists suit sparse graphs.</p>' },
      { term: 'Breadth-first search', alias: ['bfs', 'breadth first search', 'breadth-first', 'level order'], def: 'Traversal in order of distance from the start, using a queue.', purpose: 'Shortest paths in unweighted graphs.', how: 'Dequeue u; enqueue unseen neighbours with dist + 1.', example: 'Levels {0}, {1, 2}, {3, 4}, {5}.', related: 'Depth-first search', deep: '<p>Mark a vertex as seen when it is enqueued, not when dequeued, or it can be queued many times.</p>' },
      { term: 'Depth-first search', alias: ['dfs', 'depth first search', 'depth-first', 'backtracking traversal'], def: 'Traversal that follows one path as deep as possible before backtracking.', purpose: 'Structure: cycles, components, orderings.', how: 'Recursion or an explicit stack.', example: '0 → 1 → 3 → 2 → 4 → 5.', related: 'Discovery and finish times', deep: '<p>Pre-order (on entry) and post-order (on exit) actions give different algorithms; topological sort uses post-order.</p>' },
      { term: 'Discovery and finish times', alias: ['discovery time', 'finish time', 'd f times', 'parenthesis theorem', 'pre post numbers'], def: 'Counters stamped when DFS enters and leaves a vertex.', purpose: 'Classify edges and order vertices.', how: 'One clock, incremented on entry and exit.', example: 'vertex 0: d = 1, f = 12.', related: 'Edge classification', deep: '<p>v is a descendant of u exactly when d(u) &lt; d(v) &lt; f(v) &lt; f(u).</p>' },
      { term: 'Edge classification', alias: ['tree edge', 'back edge', 'forward edge', 'cross edge', 'edge types'], def: 'Tree edges discover a vertex; back edges go to an ancestor; forward to a descendant; cross to neither.', purpose: 'Detect cycles and structure.', how: 'Compare states and times when the edge is examined.', example: 'Directed graph has a cycle ⇔ DFS finds a back edge.', related: 'Discovery and finish times', deep: '<p>In an undirected graph DFS produces only tree and back edges.</p>' },
      { term: 'Bipartite graph', alias: ['bipartite', 'two colouring', '2-colouring', 'odd cycle'], def: 'A graph whose vertices split into two sides with every edge crossing between them.', purpose: 'Matching, scheduling, conflict checks.', how: 'BFS colouring; a same-colour edge proves an odd cycle.', example: 'Adding edge 1–2 creates a triangle 0–1–2: not bipartite.', related: 'Breadth-first search', deep: '<p>A graph is bipartite exactly when it has no cycle of odd length.</p>' },
      { term: 'Connected component', alias: ['connected component', 'components', 'flood fill', 'reachability'], def: 'A maximal set of vertices that can all reach each other (undirected).', purpose: 'Count and label groups.', how: 'Traverse from each unseen vertex; one traversal per component.', example: '{0 … 5} and {6, 7}.', related: 'Union–find', deep: '<p>For directed graphs the analogue is the strongly connected component.</p>' }
    ],
    G: function () {
      const T = VCS.gt, U = T.U(), b = T.bfs(U, 0), d = T.dfs(U), comp = T.components(U), bp = T.bipartite(U), odd = T.bipartite(T.graph(8, U.edges.concat([[1, 2]]))), M = T.grid(T.MAZE), gb = T.gridBfs(M), gd = T.gridDfs(M);
      return {
        intro: 'Undirected graph on 0–7 with edges 0–1, 0–2, 1–3, 2–3, 2–4, 3–5, 4–5, 6–7 (neighbours visited in increasing order); then a 7 × 10 maze.',
        steps: [
          ['BFS from 0: queue trace', `<div class="calc">${b.trace.map(t => `take ${t.u} → add [${t.found.join(', ')}] → queue [${t.queue.join(', ')}]`).join('<br>')}</div>`],
          ['Levels and a shortest path', `<div class="calc">levels ${b.levels.map((l, i) => `${i}: {${l.join(', ')}}`).join(' · ')} · path to 5 by parents: <span class="hl">${T.path(b.par, 5).join(' → ')}</span> (${b.dist[5]} edges) · 6 and 7 unreached (dist −1)</div>`],
          ['DFS: discovery / finish times', `<div class="calc">${U.adj.map((_, v) => `${v}: ${d.d[v]}/${d.f[v]}`).join(' · ')}</div>`],
          ['DFS edge classes', `<div class="calc">${d.cls.map(([u, v, c]) => `${u}–${v} ${c}`).join(' · ')} → back edges mean cycles (0–1–3–2 and 2–3–5–4)</div>`],
          ['Components and bipartite test', `<div class="calc">${comp.k} components: {${U.adj.map((_, v) => v).filter(v => !comp.c[v]).join(', ')}} and {6, 7} · 2-colouring ${bp.ok ? 'succeeds' : 'fails'} (sides {${bp.col.map((c, v) => c ? -1 : v).filter(v => v >= 0).join(', ')}} / {${bp.col.map((c, v) => c ? v : -1).filter(v => v >= 0).join(', ')}}) · add edge 1–2 → clash on ${odd.clash.join('–')}: odd cycle</div>`],
          ['Maze', `<div class="calc">BFS: shortest route <span class="hl">${gb.len}</span> steps after visiting ${gb.order.length} cells · DFS: route of ${gd.len} steps after visiting ${gd.order.length} cells</div>`]
        ],
        result: `<p>BFS gives levels and shortest paths (5 is ${b.dist[5]} edges from 0); DFS gives times, edge classes and cycles; both run in O(V + E).</p>`,
        interpret: 'Choose the container for the question: a queue for “how few steps?”, a stack for “what is the structure?”.',
        tryit: ['A graph has 1 000 vertices and 3 000 edges stored as adjacency lists. Roughly how many basic steps does one BFS take?', '<div class="calc">V + 2E for an undirected graph (each edge appears in two lists) = 1 000 + 6 000 = <span class="hl">7 000</span></div>'],
        verify: { order: b.order, dist: b.dist, path: T.path(b.par, 5), d: d.d, f: d.f, back: d.cls.filter(e => e[2] === 'back').length, comps: comp.k, bip: [bp.ok, odd.ok], maze: [gb.len, gb.order.length, gd.len, gd.order.length] }
      };
    },
    H: {
      tables: [
        { title: 'BFS versus DFS', head: ['Property', 'BFS', 'DFS'], rows: [['Container', 'Queue', 'Stack / recursion'], ['Order', 'By distance', 'By depth'], ['Shortest unweighted path', 'Yes', 'No'], ['Memory on wide graphs', 'Large frontier', 'Small'], ['Memory on deep graphs', 'Small', 'Deep stack'], ['Typical uses', 'Nearest X, levels, bipartite', 'Cycles, topological order, SCC, bridges']] },
        { title: 'Representation costs (V vertices, E edges)', head: ['Operation', 'Adjacency list', 'Adjacency matrix'], rows: [['Memory', 'O(V + E)', 'O(V²)'], ['Is u–v an edge?', 'O(deg u)', 'O(1)'], ['Loop over neighbours', 'O(deg u)', 'O(V)'], ['Full traversal', 'O(V + E)', 'O(V²)']] }
      ],
      choose: { options: ['BFS', 'DFS', 'Dijkstra'], questions: [['Do you need the fewest edges or moves?', [3, 0, 1], [0, 1, 0], 'BFS levels.'], ['Do edges have different weights?', [0, 0, 3], [1, 1, 0], 'BFS assumes equal costs.'], ['Do you need cycles, finish order or structure?', [0, 3, 0], [1, 0, 0], 'DFS times.'], ['Is the graph very wide (huge frontier) but not deep?', [0, 2, 0], [1, 0, 0], 'DFS memory.']] }
    },
    I: {
      adv: [['Linear time', 'O(V + E).'], ['Simple', 'One loop, one container.'], ['Foundational', 'Components, cycles, orders, shortest hops.'], ['Works on implicit graphs', 'Grids, puzzle states.']],
      dis: [['BFS ignores weights', 'Wrong for weighted paths.'], ['DFS paths are not shortest', 'Any path, not the best.'], ['Recursion depth', 'Deep graphs overflow the stack.']],
      lim: [['Huge implicit graphs', 'May not fit in memory.'], ['Order depends on neighbour order', 'Results differ by representation.'], ['Directed reachability', 'Not symmetric.']],
      apps: [['Maze and puzzle solving', ''], ['Network broadcast and crawling', ''], ['Garbage-collector marking', ''], ['Flood fill', '']]
    },
    J: {
      defs: [['BFS', `Traversal by ${kw('distance')} with a ${kw('queue')}.`], ['DFS', `Traversal by ${kw('depth')} with a ${kw('stack')}.`], ['Back edge', `An edge to an ${kw('ancestor')} in the DFS tree.`]],
      two: [['Why does BFS find shortest unweighted paths?', '<p>It finishes all vertices at distance d before any at d + 1, so the first discovery uses the fewest edges.</p>'], ['Why is traversal O(V + E)?', '<p>Each vertex is enqueued once and each adjacency list is scanned once.</p>'], ['How does DFS detect a cycle in a directed graph?', '<p>An edge to a vertex that is still on the recursion stack (a back edge).</p>']],
      five: [['Trace BFS from 0 on the sample graph and give each vertex’s distance.', '<p>Queue 0 → 1, 2 → 3, 4 → 5. Distances 0, 1, 1, 2, 2, 3; 6 and 7 unreachable.</p>'], ['Explain how BFS tests whether a graph is bipartite.', '<p>Colour the start 0, neighbours the opposite colour; an edge between equal colours proves an odd cycle.</p>']],
      ten: [['Explain BFS and DFS, their data structures, complexity and properties, and the problems each solves best.', '']],
      numerical: [['V = 500, E = 2 000 undirected: total adjacency-list entries?', '<div class="calc">2E = <span class="hl">4 000</span></div>'], ['A BFS level has 3 vertices, each with 4 new neighbours. Next level size?', '<div class="calc">3 × 4 = <span class="hl">12</span> (at most)</div>'], ['DFS on 6 vertices: largest finish time?', '<div class="calc">2V = <span class="hl">12</span></div>']],
      marks: '<ul class="mb-0"><li>Algorithms and containers: 3.</li><li>Traces: 3.</li><li>Complexity and properties: 2.</li><li>Applications and choice: 2.</li></ul>',
      keywords: ['graph traversal', 'adjacency list', 'BFS', 'queue', 'levels', 'shortest path', 'DFS', 'stack', 'recursion', 'discovery time', 'finish time', 'back edge', 'connected component', 'bipartite', 'O(V + E)']
    },
    K: [
      { t: 'mcq', q: 'Which container makes a traversal breadth-first?', o: ['Queue', 'Stack', 'Priority queue keyed by degree', 'Set'], a: 0, why: 'FIFO gives distance order.', no: [null, 'That gives DFS.', 'Not BFS.', 'No order.'] },
      { t: 'tf', q: 'True or false: BFS finds shortest paths in a graph with different positive edge weights.', a: false, why: 'Only for equal (unweighted) costs.' },
      { t: 'fill', q: 'In DFS, an edge from a vertex to one of its ancestors is called a ____ edge.', a: ['back'], why: 'Back edges signal cycles.' },
      { t: 'num', q: 'An undirected graph has 10 vertices and 15 edges. How many entries do its adjacency lists hold in total?', a: 30, tol: 0.001, why: 'Each edge appears twice.' },
      { t: 'mcq', q: 'What is the time complexity of BFS with adjacency lists?', o: ['O(V + E)', 'O(V²)', 'O(E log V)', 'O(V · E)'], a: 0, why: 'Each vertex and edge once.', no: [null, 'That is the matrix version.', 'That is Dijkstra with a heap.', 'Far too large.'] },
      { t: 'order', q: 'Order one round of BFS.', o: ['Dequeue the front vertex u', 'Look at each neighbour v of u', 'If v is unseen, mark it and set dist[v] = dist[u] + 1', 'Record parent[v] = u and enqueue v'], why: 'Mark when enqueuing.' },
      { t: 'tf', q: 'True or false: a graph is bipartite exactly when it has no odd-length cycle.', a: true, why: 'Standard characterisation.' },
      { t: 'match', q: 'Match the question to the traversal.', o: [['Fewest moves to the exit', 'BFS'], ['Does this directed graph have a cycle?', 'DFS'], ['Everything within 2 hops', 'BFS'], ['Reverse finish order of tasks', 'DFS']], why: 'Distance versus structure.' },
      { t: 'scn', q: 'A recursive DFS crashes on a path-shaped graph with 1 000 000 vertices. What is the usual fix?', o: ['Use an explicit stack instead of recursion', 'Switch to an adjacency matrix', 'Sort the neighbour lists', 'Mark vertices when they are dequeued'], a: 0, why: 'The call stack overflows.', no: [null, 'Uses 10¹² cells.', 'Does not change depth.', 'Irrelevant.'] },
      { t: 'mcq', q: 'In an undirected graph, DFS can produce which edge types?', o: ['Tree and back edges only', 'All four types', 'Tree and cross edges only', 'Only tree edges'], a: 0, why: 'Forward and cross edges cannot occur.', no: [null, 'Only in directed graphs.', 'Cross edges cannot occur.', 'Cycles give back edges.'] }
    ],
    L: { scenario: 'Explain how you would find the fewest moves through a maze, and why DFS is not enough.', model: '<p>“I treat each open cell as a vertex, with edges to its four neighbours, and run breadth-first search from the start. A queue makes BFS finish every cell at distance d before any cell at distance d + 1. So the first time it reaches the exit, it has used the fewest moves, and following the parent pointers back gives the route. Each cell enters the queue once and each edge is checked once, so it is O(V + E). On a 7 × 10 maze it found a 19-step route after visiting 36 cells. Depth-first search also reaches the exit, but it commits to the first tunnel it tries. On the same maze it returned a 35-step route. DFS is the right tool for structural questions such as cycles, components or a dependency order. If moves had different costs I would use Dijkstra’s algorithm instead.”</p>', checklist: ['Graph model', 'Queue and levels', 'Parent pointers', 'O(V + E)', 'DFS contrast', 'Weighted caveat'] },
    M: {
      myths: [['DFS finds shortest paths too.', 'Only BFS does, and only for unweighted graphs.', ''], ['Mark a vertex when it is dequeued.', 'Mark when enqueued, or duplicates fill the queue.', ''], ['BFS always uses more memory.', 'Only on wide graphs; DFS uses more on deep ones.', ''], ['Traversal visits the whole graph.', 'Only what is reachable; restart for other components.', ''], ['Recursion is always fine.', 'Deep graphs overflow the call stack.', '']],
      sheet: { def: 'Visit every reachable vertex once: BFS by distance (queue), DFS by depth (stack).', flow: 'mark start → take from container → add unseen neighbours (mark, parent) → repeat', points: ['O(V + E) with lists.', 'BFS: levels, shortest hops, bipartite.', 'DFS: d/f times, back edges = cycles.', 'Undirected DFS: tree + back only.', 'Restart from unseen vertices for components.', 'Weighted → Dijkstra.'], keywords: ['BFS', 'DFS', 'queue', 'stack', 'O(V + E)'] }
    }
  });
})();
