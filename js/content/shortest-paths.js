/* VisualCS content — Shortest paths: Dijkstra & Bellman–Ford (sections A–M). Simulation: js/viz/shortest-paths.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const GK = VCS.G;

  const arcs = G => G.edges.flatMap(e => (G.directed ? [{ u: e.u, v: e.v, w: e.w, id: e.id }] : [{ u: e.u, v: e.v, w: e.w, id: e.id }, { u: e.v, v: e.u, w: e.w, id: e.id }]));
  /** Dijkstra (label setting): make the smallest tentative label permanent, then relax its out-edges. */
  function dijkstra(G, s) {
    const A = arcs(G), dist = {}, prev = {}, perm = new Set(), steps = [];
    G.nodes.forEach(n => { dist[n] = Infinity; prev[n] = null; }); dist[s] = 0;
    while (perm.size < G.nodes.length) {
      let u = null; G.nodes.forEach(n => { if (!perm.has(n) && (u == null || dist[n] < dist[u])) u = n; });
      if (u == null || dist[u] === Infinity) break;
      perm.add(u);
      const relax = [];
      A.filter(a => a.u === u && !perm.has(a.v)).forEach(a => { const nd = dist[u] + a.w, better = nd < dist[a.v]; relax.push({ v: a.v, w: a.w, nd, old: dist[a.v], better, id: a.id }); if (better) { dist[a.v] = nd; prev[a.v] = { from: u, id: a.id }; } });
      steps.push({ u, du: dist[u], relax, dist: { ...dist }, prev: { ...prev }, perm: [...perm] });
    }
    return { dist, prev, steps };
  }
  /** Bellman–Ford: |V| − 1 rounds relaxing every edge; one more round detects a negative cycle. */
  function bellmanFord(G, s) {
    const A = arcs(G), dist = {}, prev = {}, rounds = [];
    G.nodes.forEach(n => { dist[n] = Infinity; prev[n] = null; }); dist[s] = 0;
    let negCycle = null;
    for (let r = 1; r <= G.nodes.length; r++) {
      const changes = [];
      A.forEach(a => { if (dist[a.u] === Infinity) return; const nd = dist[a.u] + a.w; if (nd < dist[a.v]) { changes.push({ u: a.u, v: a.v, old: dist[a.v], nd, id: a.id }); dist[a.v] = nd; prev[a.v] = { from: a.u, id: a.id }; } });
      rounds.push({ r, changes, dist: { ...dist }, prev: { ...prev }, check: r === G.nodes.length });
      if (!changes.length) break;
      if (r === G.nodes.length) {
        // follow predecessors |V| times to land inside the cycle, then collect it
        let x = changes[0].v; for (let i = 0; i < G.nodes.length; i++) x = prev[x].from;
        const cyc = [x]; for (let y = prev[x].from; y !== x; y = prev[y].from) cyc.unshift(y); cyc.unshift(x);
        negCycle = cyc;
      }
    }
    return { dist, prev, rounds, negCycle };
  }
  function pathTo(prev, t) { const p = [t]; let x = t, guard = 0; while (prev[x] && guard++ < 100) { x = prev[x].from; p.unshift(x); } return p; }
  const presets = {
    city: { name: 'Road network', text: `A B 4\nA C 2\nB C 5\nB D 10\nC E 3\nE D 4\nD F 11\nE F 9\nC F 15\n@A 70 200\n@B 230 70\n@C 230 330\n@D 400 70\n@E 400 330\n@F 540 200`, src: 'A' },
    neg: { name: 'Negative edge', text: `S->A 4\nS->B 5\nA->C 3\nB->A -3\nC->T 2\nB->T 9\n@S 70 200\n@A 270 80\n@B 270 320\n@C 450 80\n@T 520 280`, src: 'S' },
    cycle: { name: 'Negative cycle', text: `S->A 1\nA->B 2\nB->C 2\nC->A -5\nC->T 1\n@S 70 200\n@A 230 200\n@B 400 80\n@C 400 320\n@T 550 320`, src: 'S' }
  };
  VCS.sp = { dijkstra, bellmanFord, pathTo, presets, arcs };

  VCS.defineTopic('shortest-paths', {
    tagline: 'Dijkstra grows a set of vertices whose distances are <b>final</b>, always settling the closest next; Bellman–Ford keeps <b>relaxing every edge</b> until nothing improves. The first is faster, the second survives negative weights — and can detect negative cycles.',
    A: {
      what: 'The single-source shortest-path problem asks for the least total weight from a source s to every vertex. Dijkstra’s algorithm (non-negative weights) repeatedly makes the smallest tentative label permanent and relaxes its edges. Bellman–Ford relaxes all edges |V| − 1 times, works with negative weights, and an extra round reveals negative cycles. Predecessor links form a shortest-path tree.',
      why: 'Navigation, network routing (OSPF uses Dijkstra, RIP uses Bellman–Ford ideas), logistics and project scheduling all need cheapest routes. Knowing which algorithm is valid for which weights avoids silent wrong answers.',
      problem: 'Finding minimum-cost routes from one location to all others in a weighted network, possibly with negative costs.',
      where: 'GPS and map apps, internet routing protocols, currency arbitrage detection (negative cycles of −log rates), critical-path scheduling, game AI.',
      happens: 'Set d(s) = 0, others ∞ → Dijkstra: pick the unsettled vertex with the smallest d, settle it, and for each edge (u, v) set d(v) = min(d(v), d(u) + w) → Bellman–Ford: repeat the same relaxation on every edge, |V| − 1 rounds → if a further round still improves, a negative cycle is reachable.',
      model: '<b>Water spreading through pipes:</b> Dijkstra is a wavefront — the nearest unreached tap fills next and its time is final. Bellman–Ford is rumour-passing — every round each person updates their best estimate from neighbours until no news changes anything.',
      outcomes: ['Explain relaxation and the shortest-path tree.', 'Trace Dijkstra with a label table.', 'Trace Bellman–Ford rounds and detect negative cycles.', 'Explain why Dijkstra fails with negative edges.', 'Compare complexity and choose an algorithm.']
    },
    B: {
      title: 'Finding the quickest way across town',
      story: 'From home you know the time to each neighbouring junction. The junction you can reach soonest is settled — nothing can beat it, because every other route already takes longer before going anywhere. From there you update times to its neighbours, then settle the next soonest, and so on. But if some road paid you time back (a negative weight — say a shuttle that saves a fixed wait), a junction you settled early might later be beaten; then you need the slower method that keeps re-checking every road.',
      life: [['🏠', 'Home', 'Source s.'], ['⏱️', 'Best time found so far', 'Tentative label d(v).'], ['✅', 'Time you are sure about', 'Permanent label.'], ['🔁', 'Checking whether a road improves a time', 'Relaxation.'], ['🌳', 'Best route to every junction', 'Shortest-path tree.']],
      tech: [['d(v) ← min(d(v), d(u) + w)', 'Relaxation', 'Core step.'], ['Dijkstra', 'Label setting', 'O((V + E) log V) with a heap.'], ['Bellman–Ford', 'Label correcting', 'O(VE).'], ['Negative cycle', 'Unbounded below', 'No shortest path.'], ['prev[v]', 'Predecessor', 'Rebuild paths.']],
      map: [['Settling the soonest junction', 'Dijkstra', 'Correct only without negative edges.'], ['Re-checking every road each round', 'Bellman–Ford', 'Handles negatives.'], ['A loop that keeps saving time', 'Negative cycle', 'Detected by an extra round.']],
      reality: 'Map services add A*-style heuristics and precomputed hierarchies (contraction hierarchies) so a query touches thousands, not millions, of junctions.'
    },
    C: {
      intro: 'Both algorithms are built on relaxation; they differ in the order of relaxations.',
      math: `<div class="formula">relax(u, v): if d(u) + w(u, v) &lt; d(v) then d(v) ← d(u) + w(u, v), prev(v) ← u</div>
        <div class="formula" style="font-size:1rem">Dijkstra: O(V²) with an array, O((V + E) log V) with a heap; needs w ≥ 0 &nbsp;&nbsp; Bellman–Ford: O(VE); negative cycle ⇔ an edge can still be relaxed after V − 1 rounds</div>`,
      diagram: {
        w: 1100, h: 240, title: 'Dijkstra and Bellman–Ford', desc: 'Both start with the source at distance zero and all other vertices at infinity. Dijkstra repeatedly settles the closest unsettled vertex and relaxes its outgoing edges. Bellman–Ford relaxes every edge in rounds; after V − 1 rounds an extra round that still improves something proves a negative cycle. Predecessors form the shortest-path tree.',
        nodes: [['init', 20, 90, 150, 64, 'Initialise', 'd(s) = 0, others ∞', 'slate'], ['pick', 230, 20, 190, 56, 'Settle closest', 'Dijkstra', 'blue'], ['rel1', 470, 20, 180, 56, 'Relax its edges', 'w ≥ 0 only', 'blue'], ['round', 230, 170, 190, 56, 'Relax all edges', 'Bellman–Ford round', 'purple'], ['chk', 470, 170, 180, 56, 'Round V', 'still improving?', 'amber'], ['tree', 720, 90, 190, 64, 'Shortest-path tree', 'follow prev', 'green'], ['neg', 720, 190, 190, 50, 'Negative cycle', 'report', 'amber']],
        edges: [['init', 'pick', ''], ['pick', 'rel1', ''], ['rel1', 'tree', 'all settled'], ['init', 'round', ''], ['round', 'chk', 'V − 1 times'], ['chk', 'tree', 'no'], ['chk', 'neg', 'yes']]
      },
      legend: [['blue', 'Greedy, fast, non-negative weights'], ['purple', 'Exhaustive, handles negatives']]
    },
    D: {
      intro: 'Choose an algorithm and a network; click a vertex to make it the source. Step through: the side table shows each vertex’s current distance and predecessor, settled vertices are filled, and relaxations that improve a label are highlighted. The final frame draws the shortest-path tree.',
      whatif: 'On <b>Negative edge</b>, Dijkstra settles A at 4 before discovering S→B→A costs 2, so its answer for A, C and T is wrong; Bellman–Ford gets 2, 5 and 7. On <b>Negative cycle</b>, the V-th Bellman–Ford round still improves a distance and the cycle A→B→C→A (total −1) is reported.',
      reality: 'Dijkstra here is the textbook label-setting version: a settled vertex is never reopened, which is exactly why negative edges break it. Bellman–Ford stops early as soon as a round changes nothing.'
    },
    E: [
      ['Initialise', 'd(s) = 0, d(v) = ∞ otherwise; no predecessors.', 'Nothing is known except the source.', 'Algorithm', 'Graph, s', 'Labels', 'Choose order.'],
      ['Dijkstra: settle', 'Pick the unsettled vertex with the smallest d and make it permanent.', 'With w ≥ 0, no later path can be shorter.', 'Dijkstra', 'Labels', 'Settled vertex', 'Relax.'],
      ['Relax', 'For each edge (u, v): d(v) = min(d(v), d(u) + w).', 'Propagates improvements.', 'Both', 'Edge', 'Updated label', 'Repeat.'],
      ['Bellman–Ford: rounds', 'Relax every edge; repeat V − 1 times (stop early if nothing changes).', 'A shortest path has at most V − 1 edges.', 'Bellman–Ford', 'All edges', 'Labels', 'Check.'],
      ['Detect negative cycles', 'If round V still relaxes an edge, a negative cycle is reachable.', 'Shortest paths would be −∞.', 'Bellman–Ford', 'Labels', 'Cycle or OK', 'Tree.'],
      ['Build the tree', 'Follow prev pointers from each vertex back to s.', 'Gives the routes, not just distances.', 'Both', 'prev', 'Shortest-path tree', 'Done.']
    ],
    F: [
      { term: 'Relaxation', alias: ['relaxation', 'relax', 'edge relaxation'], def: 'Improve d(v) using edge (u, v) if d(u) + w(u, v) is smaller.', purpose: 'The single operation behind both algorithms.', how: 'Compare and update with predecessor.', example: 'd(B) = 9 becomes 7 via C.', related: 'Dijkstra', deep: '<p>Labels only decrease and always over-estimate or equal the true distance.</p>' },
      { term: 'Dijkstra’s algorithm', alias: ['dijkstra', 'label setting', 'permanent label'], def: 'Settle vertices in increasing distance; relax edges out of each settled vertex.', purpose: 'Fast single-source shortest paths with w ≥ 0.', how: 'Priority queue or table.', example: 'Road network preset.', related: 'Bellman–Ford', deep: '<p>Correctness relies on non-negative weights: once settled, a label is final.</p>' },
      { term: 'Bellman–Ford algorithm', alias: ['bellman ford', 'bellman-ford', 'label correcting'], def: 'Relax all edges V − 1 times.', purpose: 'Handles negative weights; detects negative cycles.', how: 'Rounds over the edge list.', example: 'Negative edge preset.', related: 'Negative cycle', deep: '<p>After round k, d(v) ≤ length of the best path using ≤ k edges.</p>' },
      { term: 'Negative edges & cycles', alias: ['negative weight', 'negative edge', 'negative cycle'], def: 'A cycle whose total weight is negative makes shortest paths undefined (−∞).', purpose: 'Validity check.', how: 'Extra Bellman–Ford round.', example: 'Currency arbitrage.', related: 'Bellman–Ford', deep: '<p>Undirected negative edges form a negative cycle by going back and forth.</p>' },
      { term: 'Shortest-path tree', alias: ['shortest path tree', 'predecessor', 'prev'], def: 'Tree formed by predecessor links; the path in the tree is a shortest path.', purpose: 'Routes to all vertices at once.', how: 'Follow prev.', example: 'Final frame.', related: 'MST', deep: '<p>Different from a minimum spanning tree.</p>' },
      { term: 'Complexity', alias: ['complexity', 'priority queue', 'binary heap'], def: 'Dijkstra O(V²) (array) or O((V + E) log V) (heap); Bellman–Ford O(VE).', purpose: 'Choose by graph size and weights.', how: 'Count operations.', example: 'Sparse road networks favour heap Dijkstra.', related: 'Dijkstra', deep: '<p>Fibonacci heaps give O(E + V log V).</p>' },
      { term: 'Single-source vs all-pairs', alias: ['all pairs', 'floyd warshall', 'single source'], def: 'Single source: from one s. All pairs: every pair (Floyd–Warshall O(V³) or V × Dijkstra).', purpose: 'Pick the right problem.', how: 'Repeat or use matrix DP.', example: 'Distance tables.', related: 'Bellman–Ford', deep: '<p>Johnson’s algorithm reweights with Bellman–Ford, then runs Dijkstra from each vertex.</p>' }
    ],
    G: function () {
      const S = VCS.sp, G = GK.parse(presets.city.text), D = S.dijkstra(G, 'A'), N = GK.parse(presets.neg.text), DN = S.dijkstra(N, 'S'), BN = S.bellmanFord(N, 'S');
      const f = x => (x === Infinity ? '∞' : x);
      return {
        intro: 'Road network: AB 4, AC 2, BC 5, BD 10, CE 3, ED 4, DF 11, EF 9, CF 15 (undirected). Source A.',
        steps: [
          ['Dijkstra table', `<div class="calc">${D.steps.map(st => `settle ${st.u} (${st.du})  →  ${G.nodes.map(n => `${n}:${f(st.dist[n])}`).join(' ')}`).join('\n')}</div>`],
          ['Shortest paths', `<div class="calc">${G.nodes.map(n => `${n}: ${f(D.dist[n])} via ${S.pathTo(D.prev, n).join('–')}`).join('\n')}</div>`],
          ['Negative edge: Dijkstra', `<div class="calc">settle order ${DN.steps.map(s => s.u).join(', ')}; d(A) = ${DN.dist.A}, d(T) = ${DN.dist.T}  ✘</div>`],
          ['Negative edge: Bellman–Ford', `<div class="calc">${BN.rounds.map(r => `round ${r.r}: ${r.changes.map(c => `${c.v} ${f(c.old)}→${c.nd}`).join(', ') || 'no change'}`).join('\n')}\nd(A) = ${BN.dist.A}, d(C) = ${BN.dist.C}, d(T) = ${BN.dist.T}  ✔</div>`]
        ],
        result: `<p>From A: D is ${D.dist.D} (A–C–E–D) and F is ${D.dist.F} (A–C–E–F). With the negative edge, Dijkstra reports d(T) = ${DN.dist.T} but the true value is ${BN.dist.T} (S→B→A→C→T).</p>`,
        interpret: 'Dijkstra’s settle-and-forget is only safe when an edge can never make a later path shorter. Bellman–Ford’s repeated passes fix early estimates, at a higher cost.',
        tryit: ['How many rounds can Bellman–Ford need on 6 vertices before the check round?', '<p>At most <b>5</b> (V − 1).</p>']
      };
    },
    H: {
      tables: [{ title: 'Dijkstra vs Bellman–Ford', head: ['', 'Dijkstra', 'Bellman–Ford'], rows: [['Weights', 'Non-negative only', 'Any (no negative cycle)'], ['Strategy', 'Label setting (greedy)', 'Label correcting (rounds)'], ['Time', 'O((V + E) log V)', 'O(VE)'], ['Negative cycle detection', 'No', 'Yes'], ['Typical use', 'Road maps, OSPF', 'Distance-vector routing, arbitrage']] }],
      choose: { options: ['Dijkstra', 'Bellman–Ford', 'Floyd–Warshall'], questions: [['Any negative edge weights?', [0, 3, 2], [2, 0, 0], 'Dijkstra breaks.'], ['Large sparse graph, single source?', [3, 1, 0], [0, 0, 2], 'Heap Dijkstra scales.'], ['Need all pairs on a small dense graph?', [1, 0, 3], [0, 1, 0], 'O(V³) matrix DP.']] }
    },
    I: {
      adv: [['Dijkstra is fast', 'Near-linear with a heap.'], ['Bellman–Ford is robust', 'Negative weights.'], ['Detects negative cycles', 'Bellman–Ford.'], ['Tree output', 'All routes from one run.']],
      dis: [['Dijkstra fails with negatives', 'Silently wrong.'], ['Bellman–Ford is slow', 'O(VE).'], ['Single source', 'Repeat for many sources.']],
      lim: [['Dynamic graphs', 'Changing weights need recomputation.'], ['Huge graphs', 'Need heuristics/hierarchies.'], ['Negative cycles', 'No answer exists.']],
      apps: [['Navigation', 'Routes.'], ['Networking', 'OSPF, RIP.'], ['Finance', 'Arbitrage detection.'], ['Scheduling', 'Longest/critical paths via negation on DAGs.']]
    },
    J: {
      defs: [['Relaxation', `Update ${kw('d(v) = min(d(v), d(u) + w)')}.`], ['Negative cycle', `A cycle with ${kw('total weight < 0')}.`], ['Shortest-path tree', `Tree of ${kw('predecessor links')} from the source.`]],
      two: [['Why does Dijkstra need non-negative weights?', `<p>A settled label must be ${kw('final')}; a negative edge could later lower it.</p>`], ['How many rounds does Bellman–Ford need?', `<p>${kw('V − 1')}, plus one to detect negative cycles.</p>`], ['Dijkstra’s complexity with a heap?', `<p>${kw('O((V + E) log V)')}.</p>`]],
      five: [['Trace Dijkstra on the road network from A.', '<p>Section G table.</p>'], ['Show Dijkstra failing on a negative edge and fix with Bellman–Ford.', '<p>Section G.</p>']],
      ten: [['Explain Dijkstra and Bellman–Ford, prove why relaxation works, and compare them with examples including negative weights.', '<p>Problem → relaxation → Dijkstra steps + correctness → example → negative edge failure → Bellman–Ford rounds + V − 1 argument → negative cycles → complexity table → conclusion.</p>']],
      numerical: [['d(u) = 7, w(u, v) = 3, d(v) = 12. After relaxation?', '<div class="calc">min(12, 10) = <span class="hl">10</span></div>'], ['Bellman–Ford on V = 100, E = 400: relaxations worst case?', '<div class="calc">99 × 400 = <span class="hl">39 600</span></div>']],
      marks: '<ul class="mb-0"><li>Initialisation: 1.</li><li>Correct table per step: 5.</li><li>Final distances & paths: 2.</li><li>Comment on validity: 2.</li></ul>',
      keywords: ['shortest path', 'relaxation', 'Dijkstra', 'Bellman–Ford', 'permanent label', 'negative weight', 'negative cycle', 'predecessor', 'shortest-path tree', 'priority queue']
    },
    K: [
      { t: 'mcq', q: 'Which algorithm handles negative edge weights?', o: ['Dijkstra', 'Bellman–Ford', 'Prim', 'Kruskal'], a: 1, why: 'Label correcting.', no: ['Fails.', null, 'MST.', 'MST.'] },
      { t: 'num', q: 'd(u) = 5, w(u, v) = 4, d(v) = 11. New d(v)?', a: 9, tol: 0, why: 'min(11, 9).' },
      { t: 'tf', q: 'True or false: in Dijkstra, once a vertex is settled its distance never changes.', a: true, why: 'Label setting.' },
      { t: 'fill', q: 'Bellman–Ford performs ____ rounds of relaxation before the negative-cycle check (in terms of V).', a: ['V − 1', 'V-1', 'v-1', 'n-1', 'n − 1'], why: 'Max path length.' },
      { t: 'scn', q: 'Currency exchange rates are converted to −log weights. Which algorithm detects an arbitrage loop?', o: ['Dijkstra', 'Bellman–Ford', 'Kruskal', 'BFS'], a: 1, why: 'Negative cycle.', no: ['Cannot.', null, 'MST.', 'Unweighted.'] },
      { t: 'mcq', q: 'Dijkstra with a binary heap runs in…', o: ['O(V³)', 'O(VE)', 'O((V + E) log V)', 'O(E)'], a: 2, why: 'Heap operations.', no: ['Floyd–Warshall.', 'Bellman–Ford.', null, 'Too fast.'] },
      { t: 'num', q: 'Bellman–Ford with V = 6: maximum rounds before the check round?', a: 5, tol: 0, why: 'V − 1.' },
      { t: 'order', q: 'Order Dijkstra.', o: ['Set d(s) = 0, others ∞', 'Pick the unsettled vertex with smallest d', 'Settle it', 'Relax its outgoing edges', 'Repeat until all settled'], why: 'Algorithm.' },
      { t: 'match', q: 'Match concept.', o: [['Label setting', 'Dijkstra'], ['Label correcting', 'Bellman–Ford'], ['prev pointers', 'Shortest-path tree'], ['Extra round improves', 'Negative cycle']], why: 'Definitions.' },
      { t: 'tf', q: 'True or false: a shortest-path tree is the same as a minimum spanning tree.', a: false, why: 'Different objectives.' },
      { t: 'mcq', q: 'An undirected edge of weight −2 means…', o: ['Nothing special', 'A negative cycle (go back and forth)', 'Dijkstra still works', 'The graph is a tree'], a: 1, why: 'u–v–u costs −4.', no: ['No.', null, 'No.', 'No.'] }
    ],
    L: { scenario: 'A friend asks how a map app finds the fastest route and why some algorithms “break” with weird roads.', model: '<p>“The app keeps a best-known time for every junction. <b>Dijkstra</b> repeatedly takes the junction with the smallest time that isn’t final yet, declares it final — nothing can beat it if roads only add time — and updates its neighbours. That’s fast. But if a road could <b>subtract</b> time, a junction declared final too early might later get a better route, and Dijkstra wouldn’t notice. <b>Bellman–Ford</b> instead re-checks every road in rounds until nothing improves; it’s slower but handles negative roads, and if things keep improving after enough rounds, there’s a loop that keeps saving time — a negative cycle — so no best route exists.”</p>', checklist: ['Labels', 'Settling closest', 'Non-negative requirement', 'Rounds of relaxation', 'Negative cycle detection'] },
    M: {
      myths: [['Dijkstra works with any weights.', 'Needs w ≥ 0.', ''], ['Bellman–Ford is always better.', 'Slower: O(VE).', ''], ['Shortest-path tree = MST.', 'Different trees.', ''], ['Negative edges always mean a negative cycle.', 'Only in undirected graphs or if a cycle sums < 0.', ''], ['More rounds always help.', 'After V − 1 rounds, improvement means a negative cycle.', '']],
      sheet: { def: 'Relax d(v) = min(d(v), d(u) + w). Dijkstra settles closest (w ≥ 0); Bellman–Ford relaxes all edges V − 1 times.', flow: 'init → (settle + relax)* | (relax all)^(V−1) → check → tree', points: ['Dijkstra O((V + E) log V).', 'Bellman–Ford O(VE).', 'Negative edge breaks Dijkstra.', 'Round V improvement ⇒ negative cycle.', 'prev → shortest-path tree.'], keywords: ['relaxation', 'Dijkstra', 'Bellman–Ford', 'negative cycle', 'tree'], formula: 'd(v) ← min(d(v), d(u) + w(u, v))' }
    }
  });
})();
