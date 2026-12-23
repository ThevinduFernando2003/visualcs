/* VisualCS content — maximum flow: flow networks, capacity and conservation, residual networks with reverse edges, augmenting paths, Ford–Fulkerson and Edmonds–Karp, the max-flow min-cut theorem, multiple sources and sinks, and bipartite matching (sections A–M). Simulation: js/viz/max-flow.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const O = VCS.or;
  /* Pipeline network: source s, sink t, capacities in thousand litres per hour. */
  const NET = { nodes: ['s', 'a', 'b', 'c', 'd', 't'], edges: [[0, 1, 10], [0, 2, 10], [1, 2, 2], [1, 3, 4], [1, 4, 8], [2, 4, 9], [3, 5, 10], [4, 3, 6], [4, 5, 10]] };
  /* Diamond with unit capacities: a bad first path is undone through a reverse edge. */
  const DIAMOND = { nodes: ['s', 'a', 'b', 't'], edges: [[0, 1, 1], [0, 2, 1], [1, 2, 1], [1, 3, 1], [2, 3, 1]] };
  /* Bipartite matching as flow: workers W1–W3, jobs J1–J3, edges = qualified. */
  const MATCH = { nodes: ['s', 'W1', 'W2', 'W3', 'J1', 'J2', 'J3', 't'], edges: [[0, 1, 1], [0, 2, 1], [0, 3, 1], [1, 4, 1], [1, 5, 1], [2, 4, 1], [3, 5, 1], [3, 6, 1], [4, 7, 1], [5, 7, 1], [6, 7, 1]] };
  /** Push flow along given node paths in the residual network (Ford–Fulkerson with a chosen path order). */
  function augmentPaths(net, paths) {
    const n = net.nodes.length, cap = [...Array(n)].map(() => new Array(n).fill(0)), F = [...Array(n)].map(() => new Array(n).fill(0)), out = [];
    net.edges.forEach(([a, b, c]) => { cap[a][b] += c; });
    paths.forEach(p => { const e = p.slice(1).map((b, k) => [p[k], b]), push = Math.min(...e.map(([a, b]) => cap[a][b] - F[a][b])); e.forEach(([a, b]) => { F[a][b] += push; F[b][a] -= push; }); out.push({ path: e, push, F: F.map(r => r.slice()), reverse: e.filter(([a, b]) => cap[a][b] === 0) }); });
    return out;
  }
  VCS.flowEx = { NET, DIAMOND, MATCH, augmentPaths };

  VCS.defineTopic('max-flow', {
    tagline: 'How much can a network carry from <b>source</b> to <b>sink</b>? Keep finding an <b>augmenting path</b> with spare capacity in the <b>residual network</b> — including <b>reverse edges</b> that undo earlier choices — and push its bottleneck. When no path remains, the flow equals the capacity of the smallest <b>cut</b>: the <b>max-flow min-cut</b> theorem.',
    A: {
      what: 'A flow network is a directed graph with a source s, a sink t and a capacity c(u, v) ≥ 0 on each edge. A flow f assigns each edge an amount with 0 ≤ f(u, v) ≤ c(u, v) (capacity constraint) and, at every node except s and t, inflow = outflow (conservation). The value of the flow is the net amount leaving s. The maximum-flow problem asks for the largest value. Given a flow, the residual network has, for each edge, a forward residual capacity c(u, v) − f(u, v) (room to send more) and a reverse residual capacity f(u, v) on (v, u) (flow that could be cancelled). An augmenting path is an s–t path in the residual network; its bottleneck is the smallest residual capacity on it, and pushing that amount along the path (adding on forward edges, cancelling on reverse ones) increases the flow. The Ford–Fulkerson method repeats this until no augmenting path exists. With integer capacities it terminates with an integer maximum flow, but with a poor path choice it can take as many iterations as the flow value; Edmonds–Karp always chooses a shortest augmenting path by breadth-first search and runs in O(VE²). An s–t cut (S, T) splits the nodes with s ∈ S and t ∈ T; its capacity is the sum of capacities of edges from S to T (edges from T to S do not count). Every flow is at most every cut’s capacity, and the max-flow min-cut theorem states that the maximum flow equals the minimum cut capacity; when the algorithm stops, the nodes reachable from s in the residual network form a minimum cut. Several sources or sinks are handled with a super-source and super-sink. Many problems reduce to maximum flow: bipartite matching (unit capacities between a super-source, workers, jobs and a super-sink), edge-disjoint paths, and project selection; minimum-cost flow generalises it and contains the transportation, assignment and shortest-path problems.',
      why: 'Capacities limit pipelines, roads, data networks, supply chains and evacuation routes. Max-flow tells you the throughput, and the minimum cut tells you exactly which links are the bottleneck — the ones worth upgrading or protecting.',
      problem: 'Send as much as possible from a source to a sink through a network of capacity-limited links, and find the bottleneck.',
      where: 'Oil and water pipelines, traffic and evacuation planning, network bandwidth, airline and supply-chain throughput, bipartite matching (jobs, schools), image segmentation (graph cuts), sports elimination problems.',
      happens: 'Start with zero flow → build the residual network → find an augmenting path (BFS) → push its bottleneck, updating forward and reverse residual capacities → repeat until t is unreachable → the reachable set gives the minimum cut, whose capacity equals the flow.',
      model: '<b>Water through pipes:</b> each pipe has a maximum rate. You keep looking for a route from the reservoir to the city that still has room, and open it as wide as its narrowest pipe allows. Sometimes the best new route is to send less water down a pipe you used earlier — that is a reverse edge. When no route has room, look at the set of places water can still reach: the pipes leaving that set are all full, and their total is the city’s maximum supply.',
      outcomes: ['Define a flow network, capacity and conservation constraints and flow value.', 'Build the residual network including reverse edges.', 'Find augmenting paths and bottlenecks and apply Ford–Fulkerson / Edmonds–Karp.', 'Explain why reverse edges are needed.', 'Find a minimum cut and state the max-flow min-cut theorem.', 'Model bipartite matching and multi-source problems as maximum flow.']
    },
    B: {
      title: 'Pipes to the city',
      story: 'Water flows from a reservoir s to a city t through junctions a, b, c and d, with pipe capacities in thousand litres per hour. Breadth-first search finds the short route s→a→c→t; its narrowest pipe, a→c, takes 4. Next s→a→d→t carries 6, filling s→a. Then s→b→d→t carries 4, filling d→t, and finally the longer route s→b→d→c→t adds 5. Now nothing reachable from s connects to t. The reservoir can reach only b (through s→b, which still has 1 spare). The pipes leaving {s, b} — s→a (10) and b→d (9) — are full, and 10 + 9 = 19 is exactly the flow: these two pipes are the city’s bottleneck, and widening any other pipe would not help.',
      life: [['🚰', 'Water mains', 'Throughput.'], ['🚗', 'Roads out of a city', 'Evacuation capacity.'], ['🌐', 'Internet links', 'Bandwidth.'], ['🎓', 'Students to schools', 'Bipartite matching.'], ['✂️', 'Weakest links to protect', 'Minimum cut.']],
      tech: [['Capacity c(u, v)', 'Edge limit', ''], ['Residual capacity', 'c − f forward, f backward', ''], ['Augmenting path', 's–t path in the residual network', ''], ['Bottleneck', 'Min residual on the path', ''], ['Cut (S, T)', 'Edges S → T', '']],
      map: [['Pipe size', 'Capacity', ''], ['Unused room', 'Residual capacity', ''], ['Turning down a pipe', 'Reverse edge', ''], ['Narrowest pipe on a route', 'Bottleneck', ''], ['Full pipes leaving the reachable area', 'Minimum cut', '']],
      reality: 'Production solvers use push–relabel or Dinic’s algorithm; image segmentation uses specialised graph-cut solvers; min-cost flow (network simplex) handles costs as well as capacities.'
    },
    C: {
      intro: 'Flow, residual network and cut are three views of the same network.',
      math: `<div class="formula">0 ≤ f(u,v) ≤ c(u,v), &nbsp; Σ in = Σ out (u ≠ s, t) &nbsp;&nbsp; residual: c − f forward, f backward &nbsp;&nbsp; |f| ≤ c(S, T)</div>
        <div class="formula" style="font-size:1rem">max |f| = min c(S, T) &nbsp;&nbsp; Edmonds–Karp: shortest augmenting path (BFS), O(VE²)</div>`,
      diagram: {
        w: 1100, h: 200, title: 'Ford–Fulkerson / Edmonds–Karp loop', desc: 'Starting from zero flow, build the residual network, search for an augmenting path with BFS, push the bottleneck and update residual capacities. When the sink is unreachable, the reachable set defines a minimum cut equal to the flow.',
        nodes: [['z', 10, 70, 140, 60, 'Zero flow', 'f = 0', 'slate'], ['r', 190, 70, 170, 60, 'Residual network', 'c − f, reverse f', 'blue'], ['p', 400, 70, 170, 60, 'BFS for s–t path', 'augmenting path', 'amber'], ['u', 400, 150, 170, 46, 'Push bottleneck', 'update f', 'purple'], ['c', 620, 70, 190, 60, 't unreachable', 'reachable set S', 'red'], ['m', 860, 70, 200, 60, 'Max flow = min cut', 'c(S, T)', 'green']],
        edges: [['z', 'r', ''], ['r', 'p', ''], ['p', 'u', 'found'], ['u', 'r', 'repeat'], ['p', 'c', 'none'], ['c', 'm', '']]
      },
      legend: [['blue', 'Residual'], ['amber', 'Search'], ['purple', 'Augment'], ['red', 'Cut'], ['green', 'Optimal']]
    },
    D: {
      intro: 'Edges show flow / capacity. Watch Edmonds–Karp find each shortest augmenting path and push its bottleneck, the minimum cut appear when the sink becomes unreachable, a reverse edge undo a bad choice on a small diamond, and job matching solved as a flow.',
      whatif: 'Change the capacity of pipe b→d: while it is part of the minimum cut, every extra unit adds one to the maximum flow; once another cut becomes smaller, the flow stops growing.',
      reality: 'Paths, bottlenecks, residual capacities and the cut are computed by the Edmonds–Karp engine and checked against every possible cut.'
    },
    E: [
      ['Flow network', 'Capacities, source, sink, conservation.', 'Defines what a feasible flow is.', 'Capacity and conservation', 'Graph + capacities', 'Feasible flow (zero)', 'Residuals.'],
      ['Augmenting path', 'BFS for an s–t path with residual room.', 'Find where more flow can go.', 'Shortest path first (Edmonds–Karp)', 'Residual network', 'Path and bottleneck', 'Push.'],
      ['Push the bottleneck', 'Add on forward edges, cancel on reverse.', 'Increase the flow value.', 'Residual update', 'Path, bottleneck', 'Larger flow', 'Repeat.'],
      ['Reverse edges', 'Residual f(u, v) on (v, u).', 'Undo earlier choices.', 'Flow cancellation', 'Current flow', 'Rerouted flow', 'Until no path.'],
      ['Minimum cut', 'Reachable set S from s.', 'Proves optimality; finds the bottleneck.', 'Max-flow min-cut theorem', 'Final residual network', 'Cut edges, capacity = flow', 'Apply.'],
      ['Matching as flow', 'Unit capacities through workers and jobs.', 'Many problems reduce to max flow.', 'Integrality', 'Bipartite graph', 'Maximum matching', 'Done.']
    ],
    F: [
      { term: 'Flow network', alias: ['flow network', 'network flow', 'source', 'sink', 'capacity', 'conservation'], def: 'Directed graph with edge capacities, a source s and a sink t.', purpose: 'Model throughput.', how: '0 ≤ f ≤ c; inflow = outflow at inner nodes.', example: 'Pipes s → t.', related: 'Transportation problem', deep: '<p>Max flow is an LP; its dual is the minimum cut.</p>' },
      { term: 'Residual network', alias: ['residual network', 'residual graph', 'residual capacity', 'reverse edge', 'back edge'], def: 'For each edge: forward room c − f and backward capacity f.', purpose: 'Shows every way the flow can change.', how: 'Rebuild after each augmentation.', example: 'After 4 on a→c: a→c 0, c→a 4.', related: 'Augmenting path', deep: '<p>Without reverse edges a greedy method can get stuck below the maximum.</p>' },
      { term: 'Augmenting path', alias: ['augmenting path', 'bottleneck', 'bottleneck capacity'], def: 's–t path in the residual network; its bottleneck is the smallest residual capacity on it.', purpose: 'Increase the flow.', how: 'Push the bottleneck along it.', example: 's→a→c→t, bottleneck 4.', related: 'BFS', deep: '<p>A flow is maximum iff no augmenting path exists.</p>' },
      { term: 'Ford–Fulkerson and Edmonds–Karp', alias: ['ford fulkerson', 'ford-fulkerson', 'edmonds karp', 'edmonds-karp'], def: 'Repeat augmenting paths until none exists; Edmonds–Karp uses BFS shortest paths.', purpose: 'Compute maximum flow.', how: 'BFS → bottleneck → update.', example: '4 paths reach 19.', related: 'Dinic, push–relabel', deep: '<p>Edmonds–Karp runs in O(VE²) regardless of capacities; plain Ford–Fulkerson depends on the flow value.</p>' },
      { term: 'Minimum cut', alias: ['min cut', 'minimum cut', 's-t cut', 'cut capacity', 'max flow min cut'], def: 'Partition (S, T) with s ∈ S, t ∈ T minimising the capacity of edges from S to T.', purpose: 'Bottleneck and optimality certificate.', how: 'S = nodes reachable from s in the final residual network.', example: '{s, b}: 10 + 9 = 19.', related: 'Duality', deep: '<p>Edges from T back to S are not counted in the cut capacity.</p>' },
      { term: 'Super source and super sink', alias: ['super source', 'super sink', 'multiple sources', 'multiple sinks'], def: 'Extra nodes joined to all sources / sinks with capacities equal to supplies / demands.', purpose: 'Reduce multi-terminal problems to one source and sink.', how: 'Add s* → sᵢ and tⱼ → t*.', example: 'Several plants and markets.', related: 'Transportation', deep: '<p>If max flow = total demand, all demands can be met.</p>' },
      { term: 'Bipartite matching via flow', alias: ['bipartite matching', 'maximum matching', 'matching as flow'], def: 'Unit capacities s → left, left → right (allowed pairs), right → t.', purpose: 'Maximum number of pairs.', how: 'Integer max flow = matching size.', example: '3 workers, 3 jobs.', related: 'Assignment problem', deep: '<p>With costs it becomes the assignment problem (min-cost flow).</p>' }
    ],
    G: function () {
      const r = O.maxFlow(NET), N = NET.nodes, d = augmentPaths(DIAMOND, [[0, 1, 2, 3], [0, 2, 1, 3]]), m = O.maxFlow(MATCH);
      return {
        intro: 'Edges (capacity): s→a 10, s→b 10, a→b 2, a→c 4, a→d 8, b→d 9, c→t 10, d→c 6, d→t 10.',
        steps: [
          ['Augmenting paths (BFS)', `<div class="calc">${r.steps.filter(s => s.path).map((s, k) => `path ${k + 1}: ${s.path.map(e => N[e[0]]).join('→')}→t, residuals (${s.residual.join(', ')}) → push ${s.push}, flow ${s.total + s.push}`).join('\n')}</div>`],
          ['Final flows', `<div class="calc">${NET.edges.map(([a, b, c]) => `${N[a]}→${N[b]}: ${r.F[a][b]}/${c}`).join('   ')}</div>`],
          ['Minimum cut', `<div class="calc">reachable from s: {${N.filter((_, k) => r.S[k]).join(', ')}}\ncut edges: ${r.cut.map(([a, b, c]) => `${N[a]}→${N[b]} (${c})`).join(' + ')} = ${r.cutCap} = max flow ${r.total}</div>`],
          ['Reverse edge (unit diamond)', `<div class="calc">bad first path s→a→b→t pushes ${d[0].push}; no forward path left\nresidual b→a = 1 (reverse): path s→b→a→t pushes ${d[1].push}, cancelling a→b\nfinal flow 2: s→a→t and s→b→t</div>`],
          ['Matching as flow', `<div class="calc">max flow ${m.total} = maximum matching: ${[1, 2, 3].map(w => { const j = [4, 5, 6].find(k => m.F[w][k] > 0); return j ? `${MATCH.nodes[w]}–${MATCH.nodes[j]}` : null; }).filter(Boolean).join(', ')}</div>`]
        ],
        result: `<p>The maximum flow is ${r.total} thousand litres per hour, limited by the full pipes s→a and b→d.</p>`,
        interpret: 'To raise capacity, enlarge a pipe in the minimum cut; enlarging any other pipe (e.g. c→t) changes nothing.',
        tryit: ['Cut S = {s, a, b}: which edges count and what is its capacity?', '<div class="calc">a→c 4 + a→d 8 + b→d 9 = <span class="hl">21</span> ≥ 19</div>']
      };
    },
    H: {
      tables: [
        { title: 'Max-flow algorithms', head: ['Algorithm', 'Path choice', 'Running time', 'Notes'], rows: [['Ford–Fulkerson', 'Any augmenting path (often DFS)', 'O(E·|f*|)', 'May not terminate with irrational capacities'], ['Edmonds–Karp', 'Shortest path (BFS)', 'O(VE²)', 'Simple and polynomial'], ['Dinic', 'Blocking flows in level graphs', 'O(V²E)', 'Fast in practice'], ['Push–relabel', 'Local pushes with heights', 'O(V³)', 'Used in large solvers']] },
        { title: 'Problems that reduce to network flow', head: ['Problem', 'Model'], rows: [['Maximum bipartite matching', 'Unit-capacity max flow'], ['Transportation', 'Min-cost flow with supplies and demands'], ['Assignment', 'Min-cost flow with unit supplies'], ['Shortest path', 'Min-cost flow of one unit'], ['Edge-disjoint paths', 'Unit-capacity max flow']] }
      ],
      choose: { options: ['Max flow', 'Min-cost flow / transportation', 'Shortest path'], questions: [['Most vehicles per hour out of a city', [3, 0, 0], [1, 0, 0], 'Throughput.'], ['Cheapest way to meet all demands', [0, 3, 0], [0, 1, 0], 'Costs matter.'], ['Fastest single route for one ambulance', [0, 0, 3], [0, 0, 1], 'One path.']] }
    },
    I: {
      adv: [['Exact and polynomial', 'Edmonds–Karp O(VE²).'], ['Finds the bottleneck', 'Minimum cut.'], ['Integral', 'Integer capacities ⇒ integer flow.'], ['Very general', 'Matching, disjoint paths, cuts.']],
      dis: [['No costs', 'Use min-cost flow.'], ['Static capacities', 'Time-varying networks need expansions.'], ['Single commodity', 'Multi-commodity flow is an LP.']],
      lim: [['Naive Ford–Fulkerson can be slow', 'Path choice matters.'], ['Capacities must be known', 'Uncertain networks need robust models.'], ['Directed edges', 'Undirected edges become two arcs.']],
      apps: [['Pipeline and traffic capacity', ''], ['Matching students and jobs', ''], ['Network reliability', ''], ['Image segmentation', '']]
    },
    J: {
      defs: [['Residual network', `For each edge, forward capacity ${kw('c − f')} and reverse capacity ${kw('f')}, showing how the flow can still change.`], ['Augmenting path', `An ${kw('s–t path')} in the residual network; pushing its ${kw('bottleneck')} increases the flow.`], ['Max-flow min-cut theorem', `The ${kw('maximum flow')} value equals the ${kw('minimum capacity')} of an s–t cut.`]],
      two: [['Why are reverse edges needed?', `<p>To ${kw('cancel')} flow sent on a poor path so it can be rerouted.</p>`], ['Which edges count in a cut’s capacity?', `<p>Only edges from ${kw('S to T')}.</p>`], ['How does Edmonds–Karp choose paths?', `<p>By ${kw('BFS')}: the shortest augmenting path.</p>`]],
      five: [['Explain how to find a minimum cut after running Edmonds–Karp.', '<p>BFS from s in the final residual network; reachable nodes form S, the rest T; S → T edges are saturated and their capacities sum to the flow.</p>'], ['Model three workers and three jobs with qualifications as a max-flow problem.', '<p>Super source → workers (cap 1), worker → qualified job (cap 1), job → sink (cap 1); max flow = maximum number of matched pairs.</p>']],
      ten: [['Find the maximum flow for the pipeline network using Edmonds–Karp, showing each augmenting path and bottleneck, the final flows, and a minimum cut that proves optimality.', '<p>s→a→c→t 4; s→a→d→t 6; s→b→d→t 4; s→b→d→c→t 5 → 19; reachable {s, b}; cut s→a 10 + b→d 9 = 19.</p>']],
      numerical: [['Path residuals 7, 3, 9. Bottleneck?', '<div class="calc"><span class="hl">3</span></div>'], ['Edge capacity 8 with flow 5: forward and reverse residuals?', '<div class="calc">forward <span class="hl">3</span>, reverse <span class="hl">5</span></div>']],
      marks: '<ul class="mb-0"><li>Paths and bottlenecks: 5.</li><li>Final flow: 2.</li><li>Min cut proof: 3.</li></ul>',
      keywords: ['capacity', 'conservation', 'residual network', 'reverse edge', 'augmenting path', 'bottleneck', 'Ford–Fulkerson', 'Edmonds–Karp', 'minimum cut', 'max-flow min-cut']
    },
    K: [
      { t: 'mcq', q: 'The bottleneck of an augmenting path is…', o: ['The largest residual capacity on it', 'The smallest residual capacity on it', 'The number of edges', 'The capacity of the source'], a: 1, why: 'It limits the push.', no: ['No.', null, 'No.', 'No.'] },
      { t: 'tf', q: 'True or false: an edge from T back to S adds to the cut capacity.', a: false, why: 'Only S → T edges count.' },
      { t: 'fill', q: 'Edmonds–Karp finds augmenting paths with ____ (search).', a: ['bfs', 'breadth first search', 'breadth-first search', 'breadth first'], why: 'Shortest paths.' },
      { t: 'num', q: 'Edge capacity 12 carries 7. Reverse residual capacity?', a: 7, tol: 0, why: 'Equal to the flow.' },
      { t: 'mcq', q: 'No augmenting path exists. The flow is…', o: ['Maximum', 'Infeasible', 'Possibly improvable with DFS', 'Zero'], a: 0, why: 'Augmenting path theorem.', no: [null, 'It is feasible.', 'No path in any search.', 'No.'] },
      { t: 'scn', q: 'A city wants more water. Which pipe should it widen?', o: ['The longest pipe', 'Any pipe in the minimum cut', 'The pipe into the city', 'The pipe with most flow'], a: 1, why: 'Only cut edges limit the flow.', no: ['Irrelevant.', null, 'Only if in the cut.', 'Not necessarily.'] },
      { t: 'order', q: 'Order one Edmonds–Karp iteration.', o: ['Build the residual network', 'BFS from s for a path to t', 'Compute the bottleneck', 'Push it: add forward, subtract reverse'], why: 'Procedure.' },
      { t: 'match', q: 'Match.', o: [['c − f', 'Forward residual'], ['f', 'Reverse residual'], ['Reachable set', 'Minimum cut side S'], ['Unit capacities', 'Bipartite matching']], why: 'Definitions.' },
      { t: 'tf', q: 'True or false: with integer capacities there is an integer maximum flow.', a: true, why: 'Augmentations stay integral.' },
      { t: 'num', q: 'Cut edges have capacities 6, 4 and 9. Upper bound on the flow?', a: 19, tol: 0, why: 'Any cut bounds the flow.' },
      { t: 'mcq', q: 'Several sources and sinks are handled by…', o: ['Running max flow once per pair', 'Adding a super source and super sink', 'Removing extra sources', 'It cannot be done'], a: 1, why: 'Standard reduction.', no: ['Wrong answer.', null, 'Loses flow.', 'It can.'] }
    ],
    L: { scenario: 'Explain how to find the maximum flow through a network and how you know it is maximum.', model: '<p>“Each edge has a <b>capacity</b>; flow must respect it and be <b>conserved</b> at inner nodes. From zero flow I build the <b>residual network</b> — remaining room c − f forward and the current flow f as a <b>reverse edge</b> that lets me undo choices. I find an <b>augmenting path</b> from s to t with <b>BFS</b> (Edmonds–Karp), push its <b>bottleneck</b>, update the residuals and repeat. When no path exists, the nodes still reachable from s form a set S; every edge from S to the rest is full, so the flow equals that <b>cut’s capacity</b>. Since no flow can exceed any cut, this proves the flow is maximum — the <b>max-flow min-cut theorem</b>.”</p>', checklist: ['Capacity and conservation', 'Residual network', 'Reverse edges', 'Augmenting path and bottleneck', 'BFS / Edmonds–Karp', 'Reachable set → cut', 'Max-flow min-cut'] },
    M: {
      myths: [['Greedy path filling always reaches the maximum.', 'Not without reverse edges.', ''], ['The cut capacity includes edges in both directions.', 'Only S → T.', ''], ['Widening any pipe increases the flow.', 'Only minimum-cut pipes matter.', ''], ['Max flow considers costs.', 'That is min-cost flow.', ''], ['Ford–Fulkerson is always fast.', 'Bad path choices can take |f*| iterations; use BFS.', '']],
      sheet: { def: 'Largest s–t flow under capacities.', flow: 'residual → BFS path → bottleneck → push → repeat → reachable set = min cut', points: ['0 ≤ f ≤ c; conservation.', 'Residual: c − f forward, f backward.', 'Bottleneck = min residual on path.', 'Edmonds–Karp: BFS, O(VE²).', 'max flow = min cut (S → T edges only).'], keywords: ['residual', 'augmenting path', 'bottleneck', 'BFS', 'min cut'], formula: 'max |f| = min c(S, T)' }
    }
  });
})();
