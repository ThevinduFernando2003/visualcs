/* VisualCS content — graph coverage: graphs as test models (initial and final nodes, test paths, syntactic and semantic reach), node, edge, edge-pair, prime path, round-trip, complete and specified path coverage, simple and prime paths computed by algorithm, touring directly, with sidetrips and with detours, best-effort touring, infeasible paths and the subsumption hierarchy (sections A–M). Simulation: js/viz/graph-coverage-prime-paths.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('graph-coverage-prime-paths', {
    tagline: 'Model the software as a graph and require tests to tour parts of it: every <b>node</b>, every <b>edge</b>, every <b>edge pair</b>, or every <b>prime path</b>. A prime path is a maximal simple path, and prime-path coverage exercises each loop zero times, once, and more than once.',
    A: {
      what: '<p>Graphs are the most widely used structure in testing. They come from control-flow graphs of source code, call graphs, finite state machines, UML activity diagrams and use cases. A graph has nodes N, a set of <b>initial nodes</b> N₀, <b>final nodes</b> N<sub>f</sub> and edges E. A <b>path</b> is a sequence of nodes linked by edges, and its <b>length</b> is the number of edges. A <b>test path</b> starts in N₀ and ends in N<sub>f</sub>, and represents the execution of one test case. A node or edge is <b>syntactically reachable</b> if a path to it exists in the graph, and <b>semantically reachable</b> if some test can actually execute that path. A test path <b>visits</b> a node or edge it contains, and <b>tours</b> a subpath q if q is a subpath of it.</p><p>The criteria, each a set of test requirements (TR), are:</p><ul><li><b>Node coverage (NC):</b> TR is every reachable node.</li><li><b>Edge coverage (EC):</b> every reachable path of length up to 1. “Up to” handles graphs with a single node.</li><li><b>Edge-pair coverage (EPC):</b> every reachable path of length up to 2.</li><li><b>Complete path coverage (CPC):</b> all paths. This is infeasible as soon as there is a loop.</li><li><b>Specified path coverage (SPC):</b> a tester-supplied set of paths. This is subjective.</li></ul><p>A <b>simple path</b> repeats no node, except that the first and last may be the same, which makes it a cycle. A <b>prime path</b> is a simple path that is not a proper subpath of any other simple path. It is maximal and has no internal loops. <b>Prime path coverage (PPC)</b> requires every prime path. On a loop, the prime paths force the body to run zero times, once, and more than once.</p><p>PPC subsumes node and edge coverage, but <i>not</i> edge-pair coverage. With a self-loop at n, EPC needs [n, n, m], which is not simple and so not prime. A <b>round trip</b> is a prime path that starts and ends at the same node. <b>Simple round trip coverage</b> needs at least one round trip per node that has one; <b>complete round trip coverage</b> needs them all.</p><p>Prime paths have no internal loops, but real test paths often do. A test path tours a subpath q <b>with sidetrips</b> if every <i>edge</i> of q appears in the test path in the same order: it may leave and come back to the <i>same</i> node. It tours q <b>with detours</b> if every <i>node</i> of q appears in the same order: it may leave and rejoin at a <i>later</i> node, skipping an edge of q. Requiring direct tours makes more requirements <b>infeasible</b> (dead code, or contradictory conditions). Allowing sidetrips weakens the criterion. The practical recipe is <b>best-effort touring</b>: satisfy as many requirements as possible directly, then use sidetrips for the rest.</p><p>The graph-coverage <b>subsumption</b> hierarchy:</p><ul><li>complete path ⊒ prime path ⊒ edge pair ⊒ edge ⊒ node (PPC does not subsume EPC when there are self-loops);</li><li>prime path ⊒ complete round trip ⊒ simple round trip;</li><li>complete path ⊒ all-du-paths ⊒ all-uses ⊒ all-defs, the data-flow side;</li><li>all-uses ⊒ edge.</li></ul>',
      why: 'Edge coverage alone never forces a loop to run twice or a particular pairing of branches; prime paths do, and the touring rules make those requirements practical on real executions.',
      problem: 'Choose test paths that tour a graph thoroughly with a finite, computable set of requirements.',
      where: 'Control-flow testing, state machines, GUI event flows, use-case scenarios, protocol testing.',
      happens: 'Build the graph → list TR (nodes, edges, edge pairs, prime paths) → find test paths that tour them (best effort, sidetrips if needed) → map paths to input values.',
      model: '<b>A city tour:</b> visit every landmark (nodes), walk every street (edges), every pair of consecutive streets (edge pairs), or every longest no-repeat route (prime paths). A sidetrip is stepping into a café and coming back out onto the same street corner.',
      outcomes: ['Define test path, reach, visit and tour.', 'List TR for NC, EC, EPC and PPC.', 'Enumerate simple and prime paths.', 'Distinguish sidetrips and detours.', 'Explain best-effort touring and infeasibility.', 'Draw the graph-coverage subsumption hierarchy.']
    },
    B: {
      title: 'Testing indexOf',
      story: 'A method indexOf(n) loops over a list and returns the index of the first match, or −1. Its control-flow graph has edges 1→2 (i = 0), 2→3 (i &lt; size), 3→2 (no match, i++), 3→4 (return i) and 2→5 (return −1). Node coverage needs [1, 2, 3, 4] and [1, 2, 5]. Edge-pair coverage generates 6 requirements: [1, 2, 3], [1, 2, 5], [2, 3, 2], [2, 3, 4], [3, 2, 3] and [3, 2, 5]. The test paths [1, 2, 5] (empty list), [1, 2, 3, 2, 5] (one non-matching element) and [1, 2, 3, 2, 3, 4] (match in the second position) tour all six. On a larger graph with a loop between nodes 5 and 6, the team computed 38 simple paths, of which only 9 are prime. The two round trips [5, 6, 5] and [6, 5, 6] forced tests that run the loop zero times, once, and more than once. One prime path could only be toured with a sidetrip around the loop, so they used best-effort touring and documented it.',
      life: [['🏙️', 'City tour', 'Nodes, edges, routes.'], ['🔁', 'Roundabout', 'Round trip.'], ['☕', 'Café stop', 'Sidetrip.'], ['🚧', 'Road closure', 'Detour.'], ['🗺️', 'Longest no-repeat route', 'Prime path.']],
      tech: [['Coverage tools', 'Statement/branch = NC/EC on CFGs', ''], ['Model-based test generators', 'FSM path coverage', ''], ['GUI ripping tools', 'Event-flow graphs', ''], ['Protocol testers', 'State machines', '']],
      map: [['Landmarks', 'Nodes', ''], ['Streets', 'Edges', ''], ['Longest no-repeat route', 'Prime path', ''], ['Café stop', 'Sidetrip', '']],
      reality: 'Prime path counts grow quickly with nested loops; tools compute them and testers prioritise.'
    },
    C: {
      intro: 'Extend, then keep the maximal.',
      math: `<div class="formula">simple path: no repeated node (first = last allowed) · prime path: simple and not a proper subpath of another simple path</div>
        <div class="formula">EPC TR = {[a, b, c] : (a, b), (b, c) ∈ E} · round trip = prime path with first = last</div>
        <div class="formula">tour with sidetrips: edges of q appear in order · with detours: nodes of q appear in order</div>`,
      diagram: {
        w: 1100, h: 240, title: 'Graph coverage subsumption', desc: 'Stronger criteria above.',
        nodes: [['cp', 450, 5, 200, 44, 'Complete path', '', 'red'], ['pp', 250, 75, 200, 44, 'Prime path', '', 'purple'], ['du', 650, 75, 200, 44, 'All-du-paths', '', 'amber'], ['ep', 150, 145, 180, 44, 'Edge-pair', '', 'blue'], ['rt', 360, 145, 200, 44, 'Complete round trip', '', 'purple'], ['au', 650, 145, 200, 44, 'All-uses', '', 'amber'], ['ec', 300, 200, 160, 36, 'Edge', '', 'green'], ['nc', 520, 200, 160, 36, 'Node', '', 'green']],
        edges: [['cp', 'pp', ''], ['cp', 'du', ''], ['pp', 'ep', ''], ['pp', 'rt', ''], ['du', 'au', ''], ['ep', 'ec', ''], ['au', 'ec', ''], ['ec', 'nc', '']]
      },
      legend: [['purple', 'Path-based'], ['amber', 'Data flow'], ['green', 'Basic']]
    },
    D: {
      intro: 'Build simple paths length by length, keep only the prime ones, list edge pairs, check whether test paths satisfy them, and compare direct touring, sidetrips and detours. The sliders pick the graph and a test path.',
      whatif: 'On the indexOf graph, which edge pair does the test path [1, 2, 3, 4] miss?',
      reality: 'Statement and branch coverage reported by tools are node and edge coverage on the control-flow graph.'
    },
    E: [
      ['Graph model', 'Nodes, edges, initial, final.', 'Abstraction.', 'CFG of indexOf', 'Artifact', 'Graph', 'Basic criteria.'],
      ['NC, EC, EPC', 'Length 0, 1, 2.', 'Growing strength.', '6 edge pairs', 'Graph', 'TR', 'Paths.'],
      ['Simple paths', 'No repeated node.', 'Building blocks.', '38 simple paths', 'Graph', 'Candidates', 'Prime.'],
      ['Prime paths', 'Maximal simple paths.', 'Loop 0/1/many.', '9 prime, 2 round trips', 'Simple paths', 'TR', 'Tour.'],
      ['Touring', 'Direct, sidetrip, detour.', 'Feasibility.', 'best effort', 'Test paths', 'Satisfaction', 'Rank.'],
      ['Subsumption', 'CPC ⊒ PPC ⊒ EPC ⊒ EC ⊒ NC.', 'Choose strength.', 'PPC ⋣ EPC (self-loop)', 'Criteria', 'Hierarchy', 'Done.']
    ],
    F: [
      { term: 'Test path', alias: ['test path', 'initial node', 'final node', 'path length', 'reach', 'syntactic reach', 'semantic reach'], def: 'A path from an initial node to a final node, representing one test execution.', purpose: 'Link tests to graphs.', how: 'Execute a test; record nodes.', example: '[1, 2, 3, 2, 5].', related: 'Tour', deep: '<p>Semantic reach needs a real input; syntactic reach only a graph path.</p>' },
      { term: 'Node and edge coverage', alias: ['node coverage', 'edge coverage', 'nc', 'ec', 'statement coverage', 'branch coverage'], def: 'Every reachable node; every reachable path of length up to 1.', purpose: 'Basic structural testing.', how: 'Tour each node / edge.', example: 'Statement and branch coverage.', related: 'Edge-pair coverage', deep: '<p>EC subsumes NC.</p>' },
      { term: 'Edge-pair coverage', alias: ['edge-pair coverage', 'epc', 'edge pair'], def: 'Every reachable path of length up to 2.', purpose: 'Exercise branch combinations.', how: 'List [a, b, c] for consecutive edges.', example: '6 pairs for indexOf.', related: 'Prime path coverage', deep: '<p>Not subsumed by PPC when there are self-loops.</p>' },
      { term: 'Simple path', alias: ['simple path', 'cycle'], def: 'A path with no repeated node, except first and last may coincide.', purpose: 'Bound path enumeration.', how: 'Extend until a repeat or dead end.', example: '[5, 6, 5].', related: 'Prime path', deep: '<p>The graph with a 5–6 loop has 38 simple paths.</p>' },
      { term: 'Prime path', alias: ['prime path', 'prime path coverage', 'ppc', 'maximal simple path'], def: 'A simple path that is not a proper subpath of any other simple path.', purpose: 'Finite, loop-aware TR.', how: 'Keep maximal simple paths.', example: '9 prime paths, including [1, 2, 3, 5, 6].', related: 'Round trip', deep: '<p>Forces loops 0, 1 and many times.</p>' },
      { term: 'Round trip', alias: ['round trip', 'simple round trip coverage', 'complete round trip coverage', 'srtc', 'crtc'], def: 'A prime path starting and ending at the same node.', purpose: 'Exercise cycles.', how: 'SRTC: one per node; CRTC: all.', example: '[5, 6, 5], [6, 5, 6].', related: 'Prime path', deep: '<p>Subsumed by PPC.</p>' },
      { term: 'Touring', alias: ['tour', 'sidetrip', 'detour', 'best effort touring', 'touring'], def: 'Direct: q is a subpath. Sidetrip: edges of q in order. Detour: nodes of q in order.', purpose: 'Make TR satisfiable.', how: 'Prefer direct; allow sidetrips.', example: '[1, 2, 3, 5, 6, 5, 7] tours [1, 2, 3, 5, 7] with a sidetrip.', related: 'Infeasible requirement', deep: '<p>Detours skip an edge of q, so they are rarely allowed.</p>' }
    ],
    G: function () {
      const Q = VCS.qe, G = Q.G7, sp = Q.simplePaths(G.N, G.E), pp = Q.primePaths(G.N, G.E), rt = Q.roundTrips(G.N, G.E);
      const ep = Q.edgePairs(Q.GIDX.E), cov = Q.graphCoverage([[1, 2, 5], [1, 2, 3, 2, 5], [1, 2, 3, 2, 3, 4]], ep);
      const ex = Q.graphCoverage([[1, 2, 4, 5, 6, 1, 7], [1, 2, 3, 2, 4, 6, 1, 7]], Q.edgePairs(Q.GEX.E));
      const t1 = Q.tours([1, 2, 3, 5, 6, 5, 7], [1, 2, 3, 5, 7]);
      return {
        intro: 'Graph G: edges 1→2, 1→3, 2→3, 3→4, 3→5, 4→7, 5→7, 5→6, 6→5; initial 1, final 7.',
        steps: [
          ['Simple paths', `<div class="calc">${sp.length} simple paths (lengths 0–4)</div>`],
          ['Prime paths', `<div class="calc">${pp.map(p => '[' + p.join(', ') + ']').join(' ')}</div>`],
          ['Round trips', `<div class="calc">${rt.map(p => '[' + p.join(', ') + ']').join(' ')}</div>`],
          ['indexOf EPC', `<div class="calc">${ep.length} pairs; 3 test paths tour ${cov.met}/${cov.total}</div>`],
          ['Sidetrip', `<div class="calc">[1, 2, 3, 5, 6, 5, 7] tours [1, 2, 3, 5, 7]: direct ${t1.direct}, sidetrip ${t1.sidetrip}</div>`]
        ],
        result: `<p>${pp.length} prime paths out of ${sp.length} simple paths; the indexOf tests satisfy edge-pair coverage. On the exercise graph, t0 and t1 miss ${ex.missing.map(p => '[' + p.join(', ') + ']').join(' and ')}.</p>`,
        interpret: 'Prime paths compress dozens of simple paths into a handful of loop-aware requirements.',
        tryit: ['Which indexOf edge pair does [1, 2, 3, 4] alone miss?', '<div class="calc">all but [1, 2, 3] and [2, 3, 4] → <span class="hl">4 missing</span></div>'],
        verify: { simple: sp.length, prime: pp.length, rt: rt.length, ep: ep.length, met: cov.met, exMiss: ex.missing, side: [t1.direct, t1.sidetrip] }
      };
    },
    H: {
      tables: [
        { title: 'Graph criteria', head: ['Criterion', 'Test requirements', 'Note'], rows: [['NC', 'Every reachable node', 'Statement coverage'], ['EC', 'Paths of length ≤ 1', 'Branch coverage'], ['EPC', 'Paths of length ≤ 2', 'Branch pairs'], ['PPC', 'Every prime path', 'Loops 0/1/many'], ['CPC', 'All paths', 'Infeasible with loops'], ['SPC', 'Given set of paths', 'Subjective']] },
        { title: 'Touring', head: ['Kind', 'Rule', 'Strength'], rows: [['Direct', 'q is a subpath of p', 'Strongest'], ['Sidetrip', 'Edges of q in order (return to same node)', 'Weaker'], ['Detour', 'Nodes of q in order (rejoin later)', 'Weakest']] },
        { title: 'Prime paths of G', head: ['Prime path', 'Role'], rows: [['[1, 2, 3, 4, 7], [1, 3, 4, 7]', 'Skip the loop'], ['[1, 2, 3, 5, 7], [1, 3, 5, 7]', 'Loop zero times'], ['[1, 2, 3, 5, 6], [1, 3, 5, 6]', 'Enter the loop'], ['[6, 5, 7]', 'Leave the loop'], ['[5, 6, 5], [6, 5, 6]', 'Round trips: loop repeats']] }
      ],
      choose: { options: ['Edge coverage', 'Edge-pair coverage', 'Prime path coverage'], questions: [['Each branch outcome at least once', [3, 0, 0], [1, 0, 0], 'Edges.'], ['Every combination of two consecutive branches', [0, 3, 0], [0, 1, 0], 'Pairs.'], ['Each loop executed 0, 1 and more than once', [0, 0, 3], [0, 0, 1], 'Prime paths.']] }
    },
    I: {
      adv: [['Universal', 'Any graph-shaped artifact.'], ['Finite PPC', 'Loop-aware yet bounded.'], ['Automatable', 'TR computed by algorithm.'], ['Clear hierarchy', 'Pick a strength.']],
      dis: [['Prime path explosion', 'Nested loops.'], ['Infeasible paths', 'Contradictory conditions.'], ['Mapping', 'Paths → input values is hard.']],
      lim: [['Sidetrips weaken', 'Best-effort compromise.'], ['PPC ⋣ EPC', 'Self-loops.'], ['Structure only', 'No data-flow insight.']],
      apps: [['Unit-level CFG testing', ''], ['State-machine testing', ''], ['GUI event flows', ''], ['Use-case scenarios', '']]
    },
    J: {
      defs: [['Simple path', `A path with ${kw('no repeated node')} (except first = last).`], ['Prime path', `A simple path ${kw('not a proper subpath')} of another simple path.`], ['Sidetrip', `Tour where ${kw('edges of q')} appear in order.`]],
      two: [['Why is complete path coverage infeasible?', '<p>Loops give infinitely many paths.</p>'], ['Why does PPC not subsume EPC?', '<p>Self-loops: [n, n, m] is not prime.</p>'], ['Distinguish sidetrip and detour.', '<p>Return to same node vs rejoin later.</p>']],
      five: [['List the prime paths of G.', '<p>Nine, including two round trips.</p>'], ['List the edge-pair TR for indexOf and give tests.', '<p>Six pairs; three test paths.</p>']],
      ten: [['Explain graph coverage criteria, prime paths and touring, with the subsumption hierarchy.', '<p>Full answer.</p>']],
      numerical: [['Prime paths of G?', '<div class="calc"><span class="hl">9</span></div>'], ['Simple paths of G?', '<div class="calc"><span class="hl">38</span></div>'], ['indexOf edge pairs?', '<div class="calc"><span class="hl">6</span></div>']],
      marks: '<ul class="mb-0"><li>Definitions: 3.</li><li>Prime paths and EPC: 4.</li><li>Touring and hierarchy: 3.</li></ul>',
      keywords: ['test path', 'node coverage', 'edge coverage', 'edge-pair coverage', 'simple path', 'prime path', 'prime path coverage', 'round trip', 'complete path coverage', 'specified path coverage', 'tour', 'sidetrip', 'detour', 'best effort touring', 'infeasible', 'subsumption']
    },
    K: [
      { t: 'num', q: 'Graph G (edges 1→2, 1→3, 2→3, 3→4, 3→5, 4→7, 5→7, 5→6, 6→5) has how many prime paths?', a: 9, tol: 0, why: 'Computed by enumeration.' },
      { t: 'num', q: 'How many edge-pair test requirements does the indexOf graph (1→2, 2→3, 3→2, 3→4, 2→5) have?', a: 6, tol: 0, why: '[1,2,3], [1,2,5], [2,3,2], [2,3,4], [3,2,3], [3,2,5].' },
      { t: 'mcq', q: 'Which is a prime path of G?', o: ['[1, 2, 3, 5, 6]', '[1, 2, 3, 5]', '[5, 6, 5, 7]', '[2, 3, 5]'], a: 0, why: 'Maximal simple path.', no: [null, 'Subpath of [1,2,3,5,7].', 'Not simple.', 'Subpath.'] },
      { t: 'tf', q: 'True or false: prime path coverage subsumes edge-pair coverage on every graph.', a: false, why: 'Self-loops break it.' },
      { t: 'tf', q: 'True or false: complete path coverage is infeasible for a graph with a loop.', a: true, why: 'Infinitely many paths.' },
      { t: 'fill', q: 'A prime path that starts and ends at the same node is a round ____.', a: ['trip'], why: 'Round trip.' },
      { t: 'match', q: 'Match the criterion to its TR.', o: [['NC', 'Every node'], ['EC', 'Paths of length ≤ 1'], ['EPC', 'Paths of length ≤ 2'], ['PPC', 'Every prime path']], why: 'Criteria.' },
      { t: 'scn', q: 'Test path [1, 2, 3, 5, 6, 5, 7] and requirement [1, 2, 3, 5, 7]. How is it toured?', o: ['With a sidetrip', 'Directly', 'With a detour only', 'Not at all'], a: 0, why: 'Edges of q appear in order; loop 5→6→5 is a sidetrip.', no: [null, 'Not contiguous.', 'Sidetrip also holds.', 'It is toured.'] },
      { t: 'mcq', q: 'Best-effort touring means…', o: ['Tour as many TR directly as possible, then use sidetrips', 'Always allow detours', 'Never allow sidetrips', 'Skip infeasible TR silently'], a: 0, why: 'Practical recommendation.', no: [null, 'Too weak.', 'Too many infeasible.', 'Document them.'] },
      { t: 'order', q: 'Order from weakest to strongest.', o: ['Node coverage', 'Edge coverage', 'Edge-pair coverage', 'Complete path coverage'], why: 'Subsumption chain.' }
    ],
    L: { scenario: 'Explain graph coverage and prime paths.', model: '<p>“Model the code as a graph with initial and final nodes. A <b>test path</b> runs from one to the other. <b>NC</b> needs every node, <b>EC</b> every path of length ≤ 1 and <b>EPC</b> every path of length ≤ 2 (6 pairs for indexOf, toured by [1,2,5], [1,2,3,2,5] and [1,2,3,2,3,4]). <b>CPC</b> is infeasible with loops. A <b>simple path</b> repeats no node, and a <b>prime path</b> is a maximal simple path. G has 38 simple paths but only 9 prime ones, including the round trips [5,6,5] and [6,5,6], which force the loop 0, 1 and many times. Tours may be direct, with <b>sidetrips</b> (edges in order) or with <b>detours</b> (nodes in order). Use <b>best-effort touring</b>. Hierarchy: CPC ⊒ PPC ⊒ EPC ⊒ EC ⊒ NC (PPC ⋣ EPC with self-loops).”</p>', checklist: ['Graph model', 'NC/EC/EPC', 'CPC infeasible', 'Simple vs prime', 'Example counts', 'Round trips', 'Touring', 'Hierarchy'] },
    M: {
      myths: [['Branch coverage tests loops.', 'Not 0/1/many.', ''], ['Prime paths subsume everything.', 'Not EPC with self-loops.', ''], ['Sidetrips and detours are the same.', 'Same node vs later node.', ''], ['All paths can be tested.', 'Loops make it infinite.', ''], ['Every TR is feasible.', 'Infeasible paths exist.', '']],
      sheet: { def: 'Tour graph elements with test paths.', flow: 'graph → TR → test paths → tours', points: ['NC ⊑ EC ⊑ EPC.', 'Simple: no repeat.', 'Prime: maximal simple.', 'Round trip: prime cycle.', 'Sidetrip: edges in order.', 'Best-effort touring.'], keywords: ['prime path', 'edge pair', 'sidetrip', 'tour'], formula: 'PPC ⊒ EC ⊒ NC' }
    }
  });
})();
