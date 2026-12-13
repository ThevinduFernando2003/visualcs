/* VisualCS content — Search Algorithms (sections A–M). Simulation: js/viz/search-algorithms.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  const ALGS = {
    bfs: { name: 'BFS', long: 'Breadth-first search', frontier: 'FIFO queue', key: 'depth (insertion order)' },
    dfs: { name: 'DFS', long: 'Depth-first search', frontier: 'LIFO stack', key: 'newest first' },
    ucs: { name: 'UCS', long: 'Uniform-cost search', frontier: 'priority queue on g', key: 'g(n)' },
    greedy: { name: 'Greedy', long: 'Greedy best-first', frontier: 'priority queue on h', key: 'h(n)' },
    astar: { name: 'A*', long: 'A* search', frontier: 'priority queue on f = g + h', key: 'f(n) = g(n) + h(n)' }
  };
  /**
   * Generic graph search. succ(n) → [[m, cost]], h(n) → estimate. Goal test when a node is removed from the frontier.
   * Records every expansion so the simulation can replay it.
   */
  function search(alg, start, isGoal, succ, h) {
    const open = [], g = new Map([[start, 0]]), parent = new Map([[start, null]]), explored = [], closed = new Set();
    let ctr = 0, maxF = 1;
    const pri = n => (alg === 'ucs' ? g.get(n) : alg === 'greedy' ? h(n) : alg === 'astar' ? g.get(n) + h(n) : 0);
    const push = n => open.push({ n, c: ctr++ });
    push(start);
    const steps = [];
    const snap = () => open.map(e => ({ n: e.n, g: g.get(e.n), h: h(e.n), f: g.get(e.n) + h(e.n) }));
    let found = null;
    while (open.length) {
      let bi = 0;
      for (let i = 1; i < open.length; i++) {
        const a = open[i], b = open[bi];
        if (alg === 'bfs') { if (a.c < b.c) bi = i; continue; }
        if (alg === 'dfs') { if (a.c > b.c) bi = i; continue; }
        const pa = pri(a.n), pb = pri(b.n);
        if (pa < pb - 1e-12 || (Math.abs(pa - pb) < 1e-12 && (alg === 'astar' ? h(a.n) < h(b.n) || (h(a.n) === h(b.n) && a.c < b.c) : a.c < b.c))) bi = i;
      }
      const before = snap();
      const { n } = open.splice(bi, 1)[0];
      if (closed.has(n)) continue;
      closed.add(n); explored.push(n);
      const st = { cur: n, g: g.get(n), h: h(n), frontierBefore: before, gen: [], goal: isGoal(n) };
      if (st.goal) { found = n; st.frontier = snap(); st.parent = new Map(parent); st.gmap = new Map(g); steps.push(st); break; }
      for (const [m, c] of succ(n)) {
        const ng = g.get(n) + c, inOpen = open.findIndex(e => e.n === m);
        if (closed.has(m)) { st.gen.push([m, 'explored']); continue; }
        if (alg === 'bfs') { if (inOpen >= 0) { st.gen.push([m, 'in frontier']); continue; } g.set(m, ng); parent.set(m, n); push(m); st.gen.push([m, 'added']); continue; }
        if (alg === 'dfs') { if (inOpen >= 0) open.splice(inOpen, 1); g.set(m, ng); parent.set(m, n); push(m); st.gen.push([m, inOpen >= 0 ? 'moved to top' : 'added']); continue; }
        if (inOpen < 0) { g.set(m, ng); parent.set(m, n); push(m); st.gen.push([m, 'added']); }
        else if (ng < g.get(m) - 1e-12) { g.set(m, ng); parent.set(m, n); st.gen.push([m, 'cheaper path']); }
        else st.gen.push([m, 'kept old']);
      }
      maxF = Math.max(maxF, open.length);
      st.frontier = snap(); st.parent = new Map(parent); st.gmap = new Map(g);
      steps.push(st);
    }
    const path = [];
    if (found != null) { for (let x = found; x != null; x = parent.get(x)) path.unshift(x); }
    return { steps, path, found: found != null, cost: found != null ? g.get(found) : Infinity, expanded: explored.length, explored, maxFrontier: maxF };
  }

  /* ---- Grid worlds ---- */
  const COST = { '.': 1, '~': 5, S: 1, G: 1 };
  function parseGrid(text) {
    const rows = text.trim().split('\n').map(r => r.trim());
    const H = rows.length, W = Math.max(...rows.map(r => r.length));
    const cells = []; let start = 0, goal = 0;
    rows.forEach((r, y) => { for (let x = 0; x < W; x++) { const ch = r[x] || '.'; cells.push(ch === '#' ? '#' : ch === '~' ? '~' : '.'); if (ch === 'S') start = y * W + x; if (ch === 'G') goal = y * W + x; } });
    return { W, H, cells, start, goal };
  }
  const HEUR = {
    manhattan: { name: 'Manhattan', f: (a, b, W) => Math.abs(a % W - b % W) + Math.abs(Math.floor(a / W) - Math.floor(b / W)), adm: true },
    euclid: { name: 'Euclidean', f: (a, b, W) => Math.hypot(a % W - b % W, Math.floor(a / W) - Math.floor(b / W)), adm: true },
    zero: { name: 'h = 0', f: () => 0, adm: true },
    double: { name: '2 × Manhattan', f: (a, b, W) => 2 * (Math.abs(a % W - b % W) + Math.abs(Math.floor(a / W) - Math.floor(b / W))), adm: false }
  };
  function gridSearch(G, alg, heur) {
    const { W, H, cells, start, goal } = G, hf = HEUR[heur || 'zero'].f;
    const succ = n => { const x = n % W, y = Math.floor(n / W), out = []; [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(([dx, dy]) => { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) return; const m = ny * W + nx; if (cells[m] === '#') return; out.push([m, COST[cells[m]]]); }); return out; };
    return search(alg, start, n => n === goal, succ, n => hf(n, goal, W));
  }
  const presets = {
    open: { name: 'Open field', text: `
..............
..............
..S.....#.....
........#.....
........#...G.
........#.....
..............
..............` },
    trap: { name: 'Greedy trap', text: `
..............
.....#####....
.........#....
.........#..G.
.........#....
.S.......#....
.....#####....
..............` },
    mud: { name: 'Mud (costs 5)', text: `
..............
..~~~~~~~~~~..
..~~~~~~~~~~..
S.~~~~~~~~~~.G
..~~~~~~~~~~..
..~~~~~~~~~~..
..............
..............` },
    maze: { name: 'Maze', text: `
S.#.....#......
..#.###.#.####.
..#...#...#....
.####.#####.###
......#.....#..
.####.#.###.#..
....#...#...#..
###.#####.###..
........#.....G` }
  };
  /* ---- Small weighted graph for worked examples ---- */
  const GRAPH = {
    edges: [['S', 'A', 1], ['S', 'B', 4], ['A', 'B', 2], ['A', 'C', 5], ['B', 'C', 1], ['B', 'D', 5], ['C', 'G', 3], ['D', 'G', 2]],
    h: { S: 6, A: 5, B: 3, C: 2, D: 1, G: 0 }
  };
  function graphSearch(alg) {
    const adj = {};
    GRAPH.edges.forEach(([a, b, c]) => { (adj[a] = adj[a] || []).push([b, c]); (adj[b] = adj[b] || []).push([a, c]); });
    Object.values(adj).forEach(l => l.sort((x, y) => (x[0] < y[0] ? -1 : 1)));
    return search(alg, 'S', n => n === 'G', n => adj[n], n => GRAPH.h[n]);
  }
  VCS.searchAlg = { ALGS, search, parseGrid, gridSearch, HEUR, presets, GRAPH, graphSearch, COST };

  VCS.defineTopic('search-algorithms', {
    tagline: 'Every search algorithm is the same loop — take a node off the <b>frontier</b>, test it, expand its neighbours — and the only difference is <b>which node you take next</b>. That one choice decides completeness, optimality and how much work you do.',
    A: {
      what: 'State-space search finds a sequence of actions from a start state to a goal state. Uninformed strategies (BFS, DFS, uniform-cost) use only the problem definition; informed strategies (greedy best-first, A*) also use a heuristic h(n) that estimates the remaining cost to a goal.',
      why: 'Route finding, puzzle solving, game AI, robot motion and planning are all search problems. Choosing the right strategy is the difference between an instant optimal answer and exploring the whole state space.',
      problem: 'Find a path (ideally the cheapest) through a graph that may be huge or implicit, using as little time and memory as possible.',
      where: 'GPS navigation, games (unit path-finding), puzzle solvers (8-puzzle), network routing, planners (forward search over states), compilers (register allocation search).',
      happens: 'Put the start node in the frontier → repeatedly remove the "best" node by the algorithm’s rule → if it is a goal, stop and reconstruct the path via parent pointers → otherwise mark it explored and add each unexplored neighbour (or a cheaper path to one already in the frontier).',
      model: '<b>A to-do list of places to visit:</b> BFS works through it in order of discovery, DFS always picks the newest note, UCS picks the closest by distance travelled, greedy the one that looks nearest the goal, and A* the one with the best travelled-plus-remaining estimate.',
      outcomes: ['Formulate a search problem (states, actions, goal test, path cost).', 'Trace BFS, DFS, UCS, greedy and A* by hand, showing frontier and explored set.', 'Explain completeness, optimality, time and space complexity (b, d, m, C*).', 'Decide whether a heuristic is admissible and consistent, and why that matters for A*.', 'Choose a strategy for a given problem.']
    },
    B: {
      title: 'Finding the exit of an unfamiliar building',
      story: 'You are in a building and need the exit. A cautious friend checks every room one door away, then every room two doors away (BFS). An impatient one runs down the first corridor until it dead-ends, then backtracks (DFS). A tired one always walks to the nearest unexplored doorway by footsteps so far (UCS). Someone with a compass heads for whichever door points toward the exit sign (greedy) — and can walk into a dead-end courtyard. The smart one adds "steps walked so far" to "straight-line distance left" and picks the smallest (A*).',
      life: [['🚪', 'Rooms', 'States / nodes.'], ['📝', 'Doors you know about but haven’t opened', 'Frontier.'], ['✅', 'Rooms already checked', 'Explored set.'], ['🧭', 'Compass to the exit', 'Heuristic h(n).'], ['👣', 'Footsteps so far', 'Path cost g(n).']],
      tech: [['BFS', 'FIFO queue', 'Fewest steps.'], ['DFS', 'LIFO stack', 'Little memory, no guarantees.'], ['UCS', 'Priority on g', 'Cheapest path.'], ['Greedy', 'Priority on h', 'Fast, not optimal.'], ['A*', 'Priority on g + h', 'Optimal with admissible h.']],
      map: [['Checking rooms by distance in doors', 'BFS layers', 'Optimal only when every step costs the same.'], ['Compass leading into a courtyard', 'Greedy trap preset', 'h alone ignores cost and walls.'], ['Mud corridor vs dry long way round', 'Mud preset', 'BFS minimises steps, UCS/A* minimise cost.']],
      reality: 'Real path-finders use A* (or variants like Jump Point Search, D* Lite) with precomputed heuristics; map apps add hierarchical "highway" graphs so they never search the whole country.'
    },
    C: {
      intro: 'The general graph-search loop. Only the frontier ordering changes between algorithms.',
      math: `<div class="formula">f(n) = g(n) + h(n) &nbsp;&nbsp; admissible: h(n) ≤ h*(n) &nbsp;&nbsp; consistent: h(n) ≤ c(n, n′) + h(n′)</div>
        <div class="formula" style="font-size:1rem">BFS: time/space O(b^d) &nbsp;·&nbsp; DFS: time O(b^m), space O(bm) &nbsp;·&nbsp; UCS: O(b^(1 + ⌊C*/ε⌋)) &nbsp;·&nbsp; A*: exponential in the error of h</div>`,
      diagram: {
        w: 1100, h: 260, title: 'Graph search loop', desc: 'The frontier holds discovered but unexpanded nodes. The algorithm removes the best node by its ordering rule, tests it against the goal, moves it to the explored set and generates successors back into the frontier. When a goal is removed the path is reconstructed from parent pointers.',
        nodes: [['init', 20, 95, 150, 64, 'Frontier ← {start}', 'g(start) = 0', 'slate'], ['pop', 220, 95, 170, 64, 'Remove best node', 'by FIFO / LIFO / g / h / f', 'blue'], ['test', 440, 95, 150, 64, 'Goal test', 'is n a goal?', 'amber'], ['exp', 640, 95, 170, 64, 'Expand', 'mark explored, successors', 'purple'], ['upd', 860, 95, 220, 64, 'Update frontier', 'add new / cheaper paths', 'green'], ['path', 440, 200, 150, 50, 'Path', 'follow parents', 'slate']],
        edges: [['init', 'pop', ''], ['pop', 'test', ''], ['test', 'exp', 'no'], ['exp', 'upd', ''], ['upd', 'pop', 'loop', { via: [[970, 50], [305, 50]] }], ['test', 'path', 'yes']]
      },
      legend: [['blue', 'The only line that differs between algorithms'], ['amber', 'Testing on removal makes UCS and A* optimal']]
    },
    D: {
      intro: 'Choose an algorithm and a heuristic and step through the search. Light cells are explored, ringed cells are in the frontier, the yellow cell is being expanded, and the line is the path found. For UCS, greedy and A* the frontier cells show their g, h or f values. <b>Click cells</b> to draw walls or mud (pick the brush below), then run again. The table compares every algorithm on the current map.',
      whatif: 'On <b>Mud</b>, BFS walks straight through the mud (13 steps but cost 53) while UCS and A* go round (19 steps, cost 19). On <b>Greedy trap</b>, greedy charges into the cup and returns a path of cost 19 instead of the optimal 17. Switch A* to <b>2 × Manhattan</b>: it expands far fewer cells but is no longer guaranteed optimal, because the heuristic overestimates.',
      reality: 'Moves are 4-connected; dry cells cost 1 to enter, mud costs 5. All runs are graph search (no node is expanded twice) with the goal test when a node leaves the frontier, and ties are broken by insertion order (A* breaks ties on smaller h first).'
    },
    E: [
      ['Initialise', 'Frontier ← {start}; g(start) = 0; explored ← ∅.', 'Everything starts from the initial state.', 'Search', 'Problem', 'Frontier', 'Loop.'],
      ['Select', 'Remove the node with the best key: oldest (BFS), newest (DFS), lowest g (UCS), lowest h (greedy) or lowest f = g + h (A*).', 'The ordering rule is the whole strategy.', 'Frontier', 'Frontier', 'Current node n', 'Goal test.'],
      ['Goal test', 'If n is a goal, stop. Testing here (not when generated) is what makes UCS and A* optimal.', 'A cheaper path might still be in the frontier until n is selected.', 'Search', 'n', 'Stop or continue', 'Expand.'],
      ['Expand', 'Add n to explored and generate each successor n′ with cost g(n) + c(n, n′).', 'Explored set prevents loops and repeated work.', 'Successor function', 'n', 'Successors', 'Update.'],
      ['Update frontier', 'New node → add with parent n. Already in frontier with a higher g → replace (UCS/A*). Explored → ignore.', 'Keeps the best known path to each state.', 'Search', 'Successors', 'New frontier', 'Select again.'],
      ['Reconstruct path', 'Follow parent pointers from the goal back to the start.', 'Returns the actual plan, not just its cost.', 'Search', 'Goal node', 'Path + cost', 'Done.']
    ],
    F: [
      { term: 'State space & search problem', alias: ['state space', 'search problem', 'successor function', 'goal test', 'path cost', 'problem formulation'], def: 'Initial state, actions/successor function, transition model, goal test and step costs.', purpose: 'Turns a task into a graph to search.', how: 'Define states abstractly enough to be small but complete.', example: '8-puzzle: states = tile arrangements, actions = slide blank.', related: 'Frontier', deep: '<p>The graph is usually implicit — generated on demand by the successor function.</p>' },
      { term: 'Frontier and explored set', alias: ['frontier', 'fringe', 'open list', 'closed list', 'explored set', 'graph search', 'tree search'], def: 'Frontier: generated but not expanded nodes. Explored (closed): nodes already expanded.', purpose: 'Graph search avoids re-expanding states.', how: 'Data structure decides the algorithm.', example: 'BFS frontier is a queue.', related: 'BFS', deep: '<p>Tree search (no explored set) can loop forever on graphs with cycles.</p>' },
      { term: 'Breadth-first search', alias: ['bfs', 'breadth first'], def: 'Expands the shallowest node first using a FIFO queue.', purpose: 'Fewest-steps path.', how: 'Queue; complete if b is finite.', example: 'Shortest path in an unweighted grid.', related: 'UCS', deep: '<p>Optimal only when all steps cost the same; time and space O(b^d) — memory is the real limit.</p>' },
      { term: 'Depth-first search', alias: ['dfs', 'depth first', 'iterative deepening', 'depth limited'], def: 'Expands the deepest node first using a LIFO stack.', purpose: 'Low memory.', how: 'Stack; backtracks at dead ends.', example: 'Maze exploration.', related: 'Iterative deepening', deep: '<p>Not optimal; incomplete in infinite spaces. Iterative deepening DFS combines DFS memory with BFS optimality for unit costs.</p>' },
      { term: 'Uniform-cost search', alias: ['ucs', 'uniform cost', 'dijkstra', 'cheapest first'], def: 'Expands the node with the lowest path cost g(n).', purpose: 'Optimal with any positive step costs.', how: 'Priority queue; goal test on removal.', example: 'Mud preset: goes round the mud.', related: 'A*', deep: '<p>Equivalent to Dijkstra’s algorithm stopped at the goal.</p>' },
      { term: 'Heuristic function', alias: ['heuristic', 'h(n)', 'manhattan', 'euclidean', 'admissible', 'consistent', 'monotone', 'dominance'], def: 'h(n) estimates the cheapest cost from n to a goal.', purpose: 'Guides informed search.', how: 'Admissible: never overestimates. Consistent: h(n) ≤ c(n, n′) + h(n′).', example: 'Manhattan distance on a 4-connected grid.', related: 'A*', deep: '<p>Consistent ⇒ admissible. If h₂ ≥ h₁ everywhere (both admissible), h₂ dominates and A* with h₂ expands no more nodes.</p>' },
      { term: 'Greedy best-first search', alias: ['greedy', 'best first', 'greedy best first'], def: 'Expands the node with the lowest h(n).', purpose: 'Fast when h is good.', how: 'Ignores cost so far.', example: 'Greedy trap preset.', related: 'A*', deep: '<p>Not optimal; can be incomplete in tree search.</p>' },
      { term: 'A* search', alias: ['a*', 'a star', 'astar', 'f(n)'], def: 'Expands the node with the lowest f(n) = g(n) + h(n).', purpose: 'Optimal and efficient.', how: 'Priority queue on f.', example: 'Game path-finding.', related: 'Heuristic', deep: '<p>Optimal with admissible h (tree search) or consistent h (graph search); expands every node with f < C*.</p>' }
    ],
    G: function () {
      const S = VCS.searchAlg, u = S.graphSearch('ucs'), a = S.graphSearch('astar'), b = S.graphSearch('bfs'), gr = S.graphSearch('greedy');
      const row = st => `${st.cur} (g=${st.g}${a.steps.includes(st) ? `, f=${st.g + st.h}` : ''})  frontier → ${st.frontier.map(e => `${e.n}:${a.steps.includes(st) ? e.f : e.g}`).join(' ') || '∅'}`;
      return {
        intro: 'Graph: S–A 1, S–B 4, A–B 2, A–C 5, B–C 1, B–D 5, C–G 3, D–G 2. Heuristic h: S 6, A 5, B 3, C 2, D 1, G 0. Find a path from S to G.',
        steps: [
          ['Check the heuristic', `<div class="calc">true costs h*: S 7, A 6, B 4, C 3, D 2, G 0 → h ≤ h* everywhere: admissible\nconsistency e.g. h(A) = 5 ≤ c(A,B) + h(B) = 2 + 3 ✓, h(B) = 3 ≤ 1 + 2 ✓</div>`],
          ['BFS (fewest edges)', `<div class="calc">expansion order: ${b.explored.join(', ')}\npath ${b.path.join('–')}, cost ${b.cost}</div>`],
          ['Uniform-cost search', `<div class="calc">${u.steps.map(row).join('\n')}\npath <span class="hl">${u.path.join('–')}</span>, cost ${u.cost}, ${u.expanded} expansions</div>`],
          ['A* with h', `<div class="calc">${a.steps.map(row).join('\n')}\npath <span class="hl">${a.path.join('–')}</span>, cost ${a.cost}, ${a.expanded} expansions</div>`],
          ['Greedy best-first', `<div class="calc">expansion order: ${gr.explored.join(', ')}\npath ${gr.path.join('–')}, cost ${gr.cost}</div>`]
        ],
        result: `<p>BFS returns ${b.path.join('–')} (cost ${b.cost}) — fewest edges, not cheapest. UCS and A* both return <b>${u.path.join('–')}</b> with cost <b>${u.cost}</b>; A* needed ${a.expanded} expansions against UCS’s ${u.expanded}. Greedy finds ${gr.path.join('–')} (cost ${gr.cost}).</p>`,
        interpret: 'The heuristic lets A* skip nodes whose f exceeds the optimal cost, and because h is admissible it never discards the optimal path. Greedy and BFS answer different questions (looks-closest, fewest-steps) and are not cost-optimal.',
        tryit: ['If h(D) were 6, is the heuristic still admissible?', '<p>No — the true cost from D is 2, so h(D) = 6 overestimates; A* might then delay expanding a node on the optimal path.</p>']
      };
    },
    H: {
      tables: [{ title: 'Properties (b = branching, d = depth of shallowest goal, m = max depth, C* = optimal cost, ε = min step cost)', head: ['Algorithm', 'Complete?', 'Optimal?', 'Time', 'Space'], rows: [['BFS', 'Yes (finite b)', 'Yes if step costs equal', 'O(b^d)', 'O(b^d)'], ['DFS', 'No (infinite / loops)', 'No', 'O(b^m)', 'O(bm)'], ['Iterative deepening', 'Yes', 'Yes if equal costs', 'O(b^d)', 'O(bd)'], ['UCS', 'Yes (ε > 0)', 'Yes', 'O(b^(1+⌊C*/ε⌋))', 'same'], ['Greedy', 'No (tree) / yes (finite graph)', 'No', 'O(b^m) worst', 'O(b^m)'], ['A*', 'Yes', 'Yes (admissible / consistent h)', 'Exponential worst', 'Keeps all nodes']] }],
      choose: { options: ['BFS', 'UCS / Dijkstra', 'A*'], questions: [['Do actions have different costs?', [0, 2, 3], [2, 0, 0], 'BFS ignores costs.'], ['Is a good admissible heuristic available?', [0, 0, 3], [1, 2, 0], 'A* needs h.'], ['Are all steps equal and the graph small?', [3, 1, 1], [0, 0, 0], 'BFS is simplest.']] }
    },
    I: {
      adv: [['One framework', 'Swap the frontier, get a new algorithm.'], ['Guarantees', 'BFS/UCS/A* optimality conditions are provable.'], ['Heuristics', 'A* exploits domain knowledge safely.'], ['Graph search', 'No repeated states.']],
      dis: [['Memory', 'BFS/A* store the whole frontier.'], ['Heuristic design', 'Needs insight; bad h ≈ UCS.'], ['DFS pitfalls', 'Loops, long paths.']],
      lim: [['State explosion', 'b^d grows fast.'], ['Full observability assumed', 'Deterministic, known map.'], ['Static world', 'Re-planning needs D* etc.']],
      apps: [['Navigation', 'Road networks.'], ['Games', 'Unit path-finding.'], ['Puzzles', '8-puzzle, Rubik’s cube.'], ['Planning', 'Forward state-space search.']]
    },
    J: {
      defs: [['Admissible heuristic', `Never ${kw('overestimates')} the true cost to the goal.`], ['Consistent heuristic', `${kw('h(n) ≤ c(n, n′) + h(n′)')} for every edge.`], ['Frontier', `The set of ${kw('generated but unexpanded')} nodes.`]],
      two: [['Why is BFS not optimal with weighted edges?', `<p>It minimises the ${kw('number of steps')}, not the total cost.</p>`], ['Why test the goal on removal in UCS?', `<p>A ${kw('cheaper path')} may still be in the frontier when the goal is first generated.</p>`], ['What is the space complexity of DFS?', `<p>${kw('O(bm)')} — one path plus siblings.</p>`]],
      five: [['Trace UCS and A* on the Section G graph.', '<p>Show the frontier after each expansion with g / f values, then the path S–A–B–C–G cost 7.</p>'], ['Compare greedy and A*.', '<p>Greedy orders by h only — fast but not optimal; A* adds g, optimal with admissible h.</p>']],
      ten: [['Explain uninformed and informed search, their properties and when to use each, with a traced example.', '<p>Problem formulation → general loop → BFS/DFS/UCS → heuristics (admissible, consistent, dominance) → greedy and A* → property table → traced example → conclusion.</p>']],
      numerical: [['b = 10, d = 5: nodes generated by BFS?', '<div class="calc">1 + 10 + … + 10⁵ ≈ <span class="hl">111 111</span></div>'], ['A node has g = 4 and h = 3. f?', '<div class="calc">f = g + h = <span class="hl">7</span></div>']],
      marks: '<ul class="mb-0"><li>Correct frontier per step: 4.</li><li>Order and tie-breaking: 2.</li><li>Path and cost: 2.</li><li>Properties / justification: 2.</li></ul>',
      keywords: ['state space', 'frontier', 'explored set', 'BFS', 'DFS', 'UCS', 'greedy', 'A*', 'heuristic', 'admissible', 'consistent', 'complete', 'optimal', 'branching factor']
    },
    K: [
      { t: 'mcq', q: 'Which frontier structure gives BFS?', o: ['Stack', 'FIFO queue', 'Priority queue on h', 'Hash set'], a: 1, why: 'Oldest first.', no: ['That is DFS.', null, 'That is greedy.', 'Not an ordering.'] },
      { t: 'tf', q: 'True or false: A* with an admissible heuristic returns an optimal path (tree search).', a: true, why: 'It never overestimates, so the optimal path is not pruned.' },
      { t: 'fill', q: 'A* orders the frontier by f(n) = g(n) + ____.', a: ['h(n)', 'h'], why: 'Cost so far plus estimate.' },
      { t: 'num', q: 'g = 6 and h = 4. What is f?', a: 10, tol: 0, why: '6 + 4.' },
      { t: 'mcq', q: 'Which heuristic is admissible on a 4-connected grid with unit costs?', o: ['2 × Manhattan', 'Manhattan distance', 'Number of walls × 10', 'Squared Euclidean'], a: 1, why: 'Never exceeds the true number of moves.', no: ['Overestimates.', null, 'Unrelated.', 'Overestimates.'] },
      { t: 'scn', q: 'Moving through mud costs 5, dry ground 1. Which algorithm guarantees the cheapest route without a heuristic?', o: ['BFS', 'DFS', 'Uniform-cost search', 'Greedy'], a: 2, why: 'UCS orders by path cost.', no: ['Minimises steps.', 'No guarantee.', null, 'Needs h, not optimal.'] },
      { t: 'mcq', q: 'Space complexity of DFS?', o: ['O(b^d)', 'O(bm)', 'O(d)', 'O(b^m)'], a: 1, why: 'One path and its siblings.', no: ['BFS.', null, 'Too small.', 'Time.'] },
      { t: 'order', q: 'Order the graph-search loop.', o: ['Put start in the frontier', 'Remove the best node', 'Goal test', 'Mark explored and generate successors', 'Add new or cheaper successors to the frontier'], why: 'Section E.' },
      { t: 'match', q: 'Match algorithm and priority.', o: [['BFS', 'insertion order (oldest)'], ['UCS', 'g(n)'], ['Greedy', 'h(n)'], ['A*', 'g(n) + h(n)']], why: 'Frontier ordering.' },
      { t: 'tf', q: 'True or false: every consistent heuristic is admissible.', a: true, why: 'Induction along the optimal path.' },
      { t: 'mcq', q: 'Why might greedy best-first return a longer path?', o: ['It ignores the cost already travelled', 'It uses a stack', 'It never stops', 'It tests the goal late'], a: 0, why: 'h only.', no: [null, 'No.', 'It stops.', 'Irrelevant.'] }
    ],
    L: { scenario: 'A friend making a game asks how enemies find the player and why some path-finders "cut corners into dead ends".', model: '<p>“The map is a graph of tiles. Every search keeps a <b>to-do list</b> of tiles it has seen but not checked. BFS checks them in the order found, so it gets the fewest steps but ignores mud or roads. Uniform-cost picks the tile reached most cheaply so far — always the cheapest route, but it spreads out in all directions. Greedy picks the tile that <i>looks</i> closest to the player, which is fast but walks into dead ends because it ignores how far it has already come. <b>A*</b> adds both: cost so far plus a guess of what is left. As long as the guess never overestimates — straight-line or Manhattan distance does that — A* still finds the cheapest path while checking far fewer tiles.”</p>', checklist: ['Graph of states', 'Frontier / to-do list', 'BFS = fewest steps', 'UCS = cheapest', 'Greedy uses h only', 'A* = g + h, admissible h'] },
    M: {
      myths: [['BFS always finds the cheapest path.', 'Only when every step costs the same.', ''], ['A* is optimal with any heuristic.', 'h must be admissible (consistent for graph search).', ''], ['A bigger heuristic is always better.', 'Only while it stays admissible.', ''], ['DFS is useless.', 'Low memory; iterative deepening builds on it.', ''], ['Greedy is just A* with g = 0.', 'Yes — which is exactly why it loses optimality.', '']],
      sheet: { def: 'Search = repeatedly pick a frontier node, goal-test, expand. The pick rule defines the algorithm.', flow: 'start → frontier → pick best → goal? → expand → update frontier → … → path', points: ['BFS: queue, fewest steps.', 'DFS: stack, O(bm) memory.', 'UCS: lowest g, optimal.', 'Greedy: lowest h.', 'A*: lowest g + h, optimal with admissible h.'], keywords: ['frontier', 'admissible', 'consistent', 'optimal', 'complete'], formula: 'f(n) = g(n) + h(n)' }
    }
  });
})();
