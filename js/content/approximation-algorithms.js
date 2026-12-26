/* VisualCS content — coping with NP-hardness: approximation ratios, the maximal-matching 2-approximation for vertex cover and why greedy-by-degree is not constant-factor, greedy set cover and its H(n) ≈ ln n bound, the MST double-tree 2-approximation for metric TSP, Christofides, nearest-neighbour and 2-opt heuristics, PTAS/FPTAS and inapproximability (sections A–M). Simulation: js/viz/approximation-algorithms.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('approximation-algorithms', {
    tagline: 'When a problem is NP-hard, you can still get a <b>guaranteed</b> near-optimal answer in polynomial time. Take both ends of a maximal matching and you have a vertex cover at most <b>2× optimal</b>. Walking a minimum spanning tree twice and shortcutting gives a metric TSP tour at most <b>2× optimal</b>. Greedy set cover is within <b>ln n</b>. Some problems cannot be approximated at all unless P = NP.',
    A: {
      what: '<p><b>Approximation ratio.</b> An algorithm is a <b>ρ-approximation</b> for a minimisation problem if, on every instance, it returns a solution with cost ≤ ρ · OPT. For maximisation the condition is ≥ OPT/ρ. The proof always compares the algorithm with a <b>lower bound</b> on OPT, because OPT itself is unknown.</p><p><b>Vertex cover, 2-approximation.</b></p><ul><li>Repeatedly pick any uncovered edge (u, v) and add <b>both</b> u and v. The picked edges form a <b>maximal matching</b> M.</li><li>Any cover must contain at least one endpoint of each matching edge, and these edges share no vertices, so OPT ≥ |M|.</li><li>The algorithm uses 2|M| ≤ 2·OPT vertices.</li><li>On the 8-vertex example the matching takes 4 edges and all 8 vertices, while the optimum is 5. That is a ratio of 1.6 ≤ 2.</li><li>The intuitive “pick the highest-degree vertex” greedy has <b>no constant</b> ratio: it can be Θ(log n) off.</li></ul><p><b>Set cover, greedy.</b></p><ul><li>Repeatedly choose the set covering the most still-uncovered elements.</li><li>Its cost is at most <b>H(n) = 1 + 1/2 + … + 1/n ≈ ln n</b> times OPT. Charge each element 1/(number newly covered) and compare with OPT’s sets.</li><li>Example: U = {1..10}, A = {1–5}, B = {6–10}, C = {1, 2, 3, 6, 7, 8}, D = {4, 9}, E = {5, 10}. Greedy takes C (6 new), then A, then B: 3 sets, while OPT = {A, B} is 2.</li><li>Doing better than (1 − ε) ln n is NP-hard.</li></ul><p><b>Metric TSP, double tree.</b> When distances obey the <b>triangle inequality</b>:</p><ul><li>MST weight ≤ OPT, since deleting one edge of the optimal tour leaves a spanning tree.</li><li>Walking around the MST (each edge twice) costs 2·MST.</li><li><b>Shortcutting</b> repeated vertices never increases cost, thanks to the triangle inequality.</li><li>So the tour ≤ 2·MST ≤ 2·OPT.</li><li><b>Christofides</b> (1976) adds a minimum-weight perfect matching on odd-degree MST vertices to get <b>1.5</b>.</li><li><b>Without</b> the triangle inequality, no constant-factor approximation exists unless P = NP: one would decide Hamiltonian cycle using weights 1 and ρn + 1.</li></ul><p><b>Heuristics</b> have no worst-case guarantee but work well in practice:</p><ul><li><b>Nearest neighbour</b>: always go to the closest unvisited city.</li><li><b>2-opt</b>: reverse a segment whenever that shortens the tour.</li></ul><p><b>Schemes:</b></p><ul><li>A <b>PTAS</b> gives (1 + ε)·OPT in time polynomial in n for each fixed ε, e.g. Euclidean TSP.</li><li>An <b>FPTAS</b> is also polynomial in 1/ε, e.g. knapsack by rounding values and running the DP.</li><li>Strongly NP-hard problems have no FPTAS unless P = NP.</li></ul>',
      why: 'NP-hardness rules out fast exact algorithms, not good answers: approximation gives provable quality, so engineers can promise “within 2×” instead of hoping.',
      problem: 'Find near-optimal solutions to NP-hard optimisation problems in polynomial time with a provable bound on how far from optimal they can be.',
      where: 'Network monitoring (vertex cover), facility location and sensor placement (set cover), vehicle routing and PCB drilling (TSP), cloud bin packing, ad allocation (online matching).',
      happens: 'Find a lower bound on OPT (matching, MST, LP relaxation) → build a solution charged against it → prove cost ≤ ρ·bound ≤ ρ·OPT → improve with local search in practice.',
      model: '<b>Packing for a trip with a promise:</b> you cannot find the lightest possible bag in time, but your method guarantees it is never more than twice the lightest. You prove it by comparing with something you know the lightest bag must at least weigh.',
      outcomes: ['Define the approximation ratio.', 'Prove the matching-based vertex cover is a 2-approximation.', 'Explain why greedy-by-degree is not constant-factor.', 'Run greedy set cover and state its ln n bound.', 'Build the double-tree TSP tour and prove the factor 2.', 'Distinguish heuristics, PTAS, FPTAS and inapproximability.']
    },
    B: {
      title: 'Cameras on every corridor',
      story: 'A campus security team needed cameras at junctions so that every corridor was watched. The map had 300 junctions, and finding the true minimum would take longer than the budget meeting. A student took any corridor not yet watched, put cameras at both ends, and repeated. The plan used 92 cameras. Because the chosen corridors shared no junctions, at least 46 cameras were unavoidable, so the plan was provably within 2× of the best, and a quick local pass trimmed it to 71.',
      life: [['📹', 'Cameras on corridors', 'Vertex cover.'], ['📡', 'Towers covering towns', 'Set cover.'], ['🚚', 'Delivery round', 'Metric TSP.'], ['📦', 'Boxes for parcels', 'Bin packing.'], ['🎒', 'Value within weight', 'Knapsack FPTAS.']],
      tech: [['OR-Tools', 'Routing with local search', ''], ['Concorde / LKH', 'TSP heuristics', ''], ['LP rounding', 'Many approximations', ''], ['Online algorithms', 'Competitive ratios', '']],
      map: [['Both ends of a corridor', 'Matching edge', ''], ['Unavoidable minimum', 'Lower bound on OPT', ''], ['Within 2×', 'Ratio ρ', ''], ['Local trimming', 'Local search heuristic', '']],
      reality: 'In 2020 Karlin, Klein and Oveis Gharan improved Christofides’ 1.5 for metric TSP — by about 10⁻³⁶, the first improvement in over 40 years.'
    },
    C: {
      intro: 'The double-tree argument.',
      math: `<div class="formula">ρ-approx (min): ALG ≤ ρ·OPT on every instance</div>
        <div class="formula">VC: OPT ≥ |M| (matching) ⇒ ALG = 2|M| ≤ 2·OPT · Set cover: ALG ≤ H(n)·OPT ≈ ln n·OPT</div>
        <div class="formula">TSP (metric): MST ≤ OPT ⇒ tour ≤ walk = 2·MST ≤ 2·OPT · Christofides ≤ 1.5·OPT</div>`,
      diagram: {
        w: 1100, h: 220, title: 'Metric TSP by double tree', desc: 'Lower bound, walk, shortcut.',
        nodes: [['p', 10, 80, 160, 60, 'Cities', 'metric distances', 'slate'], ['m', 230, 80, 200, 60, 'MST', '≤ OPT', 'blue'], ['w', 490, 80, 200, 60, 'Euler walk', '= 2·MST', 'amber'], ['s', 750, 80, 170, 60, 'Shortcut', 'triangle ineq.', 'purple'], ['t', 980, 80, 110, 60, 'Tour', '≤ 2·OPT', 'green']],
        edges: [['p', 'm', 'Prim'], ['m', 'w', 'double'], ['w', 's', ''], ['s', 't', '']]
      },
      legend: [['blue', 'Lower bound'], ['amber', 'Doubled'], ['purple', 'Shortcut'], ['green', 'Guarantee']]
    },
    D: {
      intro: 'Cover an 8-vertex graph by taking both ends of uncovered edges, compare with the brute-force optimum, and run the degree-greedy rival. Run greedy set cover on a small instance where it takes 3 sets instead of 2. Then place random cities, build the minimum spanning tree, walk it twice, shortcut to a tour, and compare with nearest neighbour, 2-opt and the true optimum. The sliders choose the city layout and the number of cities.',
      whatif: 'Can you find a city layout where the double-tree tour is exactly optimal? Why can it never be worse than 2×?',
      reality: 'Real routing solvers combine construction heuristics, 2-opt/Or-opt moves and metaheuristics, and report a lower bound so users know the remaining gap.'
    },
    E: [
      ['Vertex cover', 'Both ends of a maximal matching.', '2-approximation.', '8 vs OPT 5', 'Graph', 'Cover', 'Bound.'],
      ['Ratio proof', 'OPT ≥ |M|.', 'Why ≤ 2.', '|M| = 4 ⇒ OPT ≥ 4', 'Matching', 'Guarantee', 'Set cover.'],
      ['Set cover', 'Most new elements first.', 'ln n approx.', '3 sets vs 2', 'Sets', 'Cover', 'TSP.'],
      ['MST bound', 'MST ≤ OPT.', 'Lower bound.', 'Prim', 'Cities', 'Tree', 'Walk.'],
      ['Double tree', 'Walk + shortcut.', '2-approx tour.', 'tour ≤ 2·MST', 'Tree', 'Tour', 'Compare.'],
      ['Compare', 'NN, 2-opt, OPT.', 'Practice vs theory.', 'ratios ≈ 1.0–1.1', 'Tours', 'Gaps', 'Schemes.']
    ],
    F: [
      { term: 'Approximation ratio', alias: ['approximation ratio', 'approximation factor', 'ρ-approximation', 'performance guarantee'], def: 'Worst-case ALG/OPT over all instances.', purpose: 'Quantify quality.', how: 'Compare with a lower bound on OPT.', example: '2 for vertex cover.', related: 'Lower bound', deep: '<p>For maximisation use OPT/ALG.</p>' },
      { term: 'Maximal matching', alias: ['maximal matching', 'matching', 'vertex cover 2-approximation'], def: 'Edges sharing no endpoints, none addable.', purpose: 'Lower bound for vertex cover.', how: 'Greedily take uncovered edges.', example: '4 edges → cover of 8.', related: 'Approximation ratio', deep: '<p>Maximal ≠ maximum; either works for the bound.</p>' },
      { term: 'Greedy set cover', alias: ['greedy set cover', 'set cover', 'h(n)', 'harmonic'], def: 'Pick the set covering most uncovered elements.', purpose: 'ln n approximation.', how: 'Repeat until covered.', example: 'C, A, B vs A, B.', related: 'Approximation ratio', deep: '<p>Essentially optimal unless P = NP.</p>' },
      { term: 'Double-tree algorithm', alias: ['double tree', 'mst heuristic', 'tsp 2-approximation'], def: 'MST, walk twice, shortcut.', purpose: '2-approx for metric TSP.', how: 'Preorder of the MST.', example: 'tour ≤ 2·MST.', related: 'Christofides', deep: '<p>Needs the triangle inequality.</p>' },
      { term: 'Christofides algorithm', alias: ['christofides', 'christofides-serdyukov', '1.5-approximation'], def: 'MST + min perfect matching on odd vertices + Euler tour + shortcut.', purpose: '1.5-approx for metric TSP.', how: 'Matching ≤ OPT/2.', example: 'Classic bound.', related: 'Double-tree algorithm', deep: '<p>Slightly improved in 2020.</p>' },
      { term: '2-opt', alias: ['2-opt', 'local search', 'nearest neighbour', 'nearest neighbor'], def: 'Reverse a tour segment when it shortens the tour.', purpose: 'Practical improvement.', how: 'Repeat until no improving move.', example: 'Removes crossings.', related: 'Double-tree algorithm', deep: '<p>No constant worst-case ratio, excellent in practice.</p>' },
      { term: 'PTAS / FPTAS', alias: ['ptas', 'fptas', 'approximation scheme'], def: '(1 + ε)-approx in poly(n) time (FPTAS: also poly in 1/ε).', purpose: 'Arbitrarily good approximations.', how: 'Rounding + DP, or shifting.', example: 'Knapsack FPTAS.', related: 'Inapproximability', deep: '<p>Strongly NP-hard ⇒ no FPTAS unless P = NP.</p>' }
    ],
    G: function () {
      const X = VCS.cx, V = X.VCG, mv = X.matchingVC(V.n, V.E), gv = X.greedyVC(V.n, V.E), ov = X.minVC(V.n, V.E), sc = X.greedySetCover(X.SETS.U, X.SETS.S), so = X.optSetCover(X.SETS.U, X.SETS.S);
      const P = X.randPts(7, 5), dt = X.doubleTree(P), nn = X.nearestNeighbour(P), to = X.twoOpt(P, nn.tour), op = X.optTour(P);
      return {
        intro: `Graph with ${V.n} vertices, ${V.E.length} edges; set cover on {1..10}; 7 cities.`,
        steps: [
          ['Vertex cover', `<div class="calc">matching edges ${mv.M.map(i => V.E[i].join('–')).join(', ')} → cover of ${mv.cover.length}; OPT = ${ov.length} {${ov.join(', ')}}; ratio ${(mv.cover.length / ov.length).toFixed(2)} ≤ 2</div>`],
          ['Lower bound', `<div class="calc">|M| = ${mv.M.length} ⇒ OPT ≥ ${mv.M.length}; degree-greedy gives ${gv.cover.length}</div>`],
          ['Set cover', `<div class="calc">greedy: ${sc.steps.map(s => `${X.SETS.S[s.i][0]} (+${s.covered.length})`).join(' → ')} = ${sc.pick.length} sets; OPT = ${so.map(i => X.SETS.S[i][0]).join(', ')} (${so.length})</div>`],
          ['Metric TSP', `<div class="calc">MST = ${dt.mst.w.toFixed(1)} · walk = ${dt.walkLen.toFixed(1)} · double-tree tour = ${dt.len.toFixed(1)} · OPT = ${op.len.toFixed(1)} (ratio ${(dt.len / op.len).toFixed(3)})</div>`],
          ['Heuristics', `<div class="calc">nearest neighbour = ${nn.len.toFixed(1)} · after 2-opt (${to.moves} moves) = ${to.len.toFixed(1)}</div>`]
        ],
        result: '<p>Every guarantee held with room to spare; the bounds are worst-case promises, not typical gaps.</p>',
        interpret: 'The proofs need only a lower bound on OPT: a matching for vertex cover, the MST for TSP.',
        tryit: ['H(10) bound for greedy set cover?', '<div class="calc">1 + 1/2 + … + 1/10 ≈ <span class="hl">2.93</span></div>'],
        verify: { mv: mv.cover.length, m: mv.M.length, opt: ov.length, gv: gv.cover.length, isCover: X.isCover(V.E, mv.cover), sc: sc.pick.length, so: so.length, mst: +dt.mst.w.toFixed(4), dt: +dt.len.toFixed(4), op: +op.len.toFixed(4), nn: +nn.len.toFixed(4), to: +to.len.toFixed(4), walk: +dt.walkLen.toFixed(4) }
      };
    },
    H: {
      tables: [
        { title: 'Best known guarantees', head: ['Problem', 'Ratio', 'Hardness'], rows: [['Vertex cover', '2', '√2 − ε (2 under UGC)'], ['Set cover', 'ln n', '(1 − ε) ln n'], ['Metric TSP', '1.5 (Christofides)', '123/122'], ['General TSP', '—', 'No constant'], ['Knapsack', '1 + ε (FPTAS)', '—'], ['Bin packing', '≈ 11/9 OPT + 6/9 (FFD)', '3/2 (absolute)']] },
        { title: 'TSP methods', head: ['Method', 'Guarantee', 'Practice'], rows: [['Nearest neighbour', 'O(log n)', '~25 % above'], ['Double tree', '2', '~10–30 % above'], ['Christofides', '1.5', '~10 % above'], ['2-opt / LK', 'none', '~2–5 % above'], ['Exact (Concorde)', '1', 'Exponential worst case']] },
        { title: 'Kinds of coping', head: ['Approach', 'Guarantee', 'Speed'], rows: [['Exact exponential', 'Optimal', 'Slow'], ['Approximation', 'Within ρ', 'Polynomial'], ['Heuristic', 'None', 'Fast'], ['Parameterised (FPT)', 'Optimal', 'f(k)·poly(n)']] }
      ],
      choose: { options: ['Approximation algorithm', 'Exact solver', 'Local-search heuristic'], questions: [['Need a provable bound for a contract', [3, 1, 0], [1, 0, 0], 'Guarantee.'], ['Instance is small (n = 15)', [0, 3, 1], [0, 1, 0], 'Solve exactly.'], ['10⁵ cities, best quality in a minute', [1, 0, 3], [0, 0, 1], 'Local search.']] }
    },
    I: {
      adv: [['Provable quality', 'Worst-case bound.'], ['Polynomial time', 'Scales.'], ['Simple algorithms', 'Matching, MST, greedy.'], ['Bounds certify heuristics', 'Gap to lower bound.']],
      dis: [['Worst-case factor can be loose', '2× may be too much.'], ['Needs structure', 'Metric TSP only.'], ['Some problems inapproximable', 'General TSP, clique.']],
      lim: [['Ratios are worst case', 'Typical gaps smaller.'], ['Constants hide cost', 'PTAS can be impractical.'], ['Problem-specific proofs', 'No universal method.']],
      apps: [['Network monitoring', ''], ['Facility location', ''], ['Vehicle routing', ''], ['Cloud packing', '']]
    },
    J: {
      defs: [['ρ-approximation', `Always within ${kw('ρ × OPT')}.`], ['Maximal matching', `Edges with ${kw('no shared endpoints')}, none addable.`], ['Metric TSP', `TSP with the ${kw('triangle inequality')}.`]],
      two: [['Why is OPT ≥ |M| for vertex cover?', '<p>Each matching edge needs its own endpoint.</p>'], ['Why is MST ≤ OPT for TSP?', '<p>Tour minus an edge is a spanning tree.</p>'], ['Why does shortcutting not increase cost?', '<p>Triangle inequality.</p>']],
      five: [['Prove the matching algorithm is a 2-approximation for vertex cover.', '<p>Lower bound argument.</p>'], ['Describe and analyse the double-tree algorithm for metric TSP.', '<p>MST, walk, shortcut, ≤ 2·OPT.</p>']],
      ten: [['Discuss approximation algorithms for NP-hard problems with vertex cover, set cover and TSP examples, including inapproximability.', '<p>Full answer.</p>']],
      numerical: [['Matching of 6 edges: cover size and OPT bound?', '<div class="calc"><span class="hl">12; OPT ≥ 6</span></div>'], ['H(4)?', '<div class="calc"><span class="hl">2.083</span></div>'], ['MST = 40: double-tree tour at most?', '<div class="calc"><span class="hl">80</span></div>']],
      marks: '<ul class="mb-0"><li>Algorithm: 3.</li><li>Lower bound: 3.</li><li>Ratio proof: 4.</li></ul>',
      keywords: ['approximation ratio', 'lower bound', 'vertex cover', 'maximal matching', '2-approximation', 'greedy set cover', 'H(n)', 'ln n', 'metric TSP', 'triangle inequality', 'MST', 'double tree', 'Christofides', '2-opt', 'PTAS', 'FPTAS', 'inapproximability']
    },
    K: [
      { t: 'mcq', q: 'The matching-based vertex cover algorithm has approximation ratio…', o: ['2', '1.5', 'ln n', 'unbounded'], a: 0, why: '2|M| ≤ 2·OPT.', no: [null, 'Christofides.', 'Set cover.', 'No.'] },
      { t: 'tf', q: 'True or false: the double-tree TSP algorithm is a 2-approximation even without the triangle inequality.', a: false, why: 'Shortcutting needs it.' },
      { t: 'tf', q: 'True or false: choosing the highest-degree vertex repeatedly gives a constant-factor vertex cover.', a: false, why: 'Θ(log n) worst case.' },
      { t: 'fill', q: 'Greedy set cover achieves ratio H(n), roughly ____ n.', a: ['ln', 'log'], why: 'Harmonic number.' },
      { t: 'num', q: 'A maximal matching has 7 edges. How many vertices does the 2-approximation cover use?', a: 14, tol: 0, why: '2|M|.' },
      { t: 'num', q: 'The MST weighs 55. Upper bound on the double-tree tour?', a: 110, tol: 0, why: '2·MST.' },
      { t: 'mcq', q: 'Which ratio does Christofides achieve for metric TSP?', o: ['1.5', '2', '1 + ε', 'ln n'], a: 0, why: 'MST + matching.', no: [null, 'Double tree.', 'Euclidean PTAS.', 'Set cover.'] },
      { t: 'match', q: 'Match the problem to its lower bound used in the proof.', o: [['Vertex cover', 'Maximal matching size'], ['Metric TSP', 'MST weight'], ['Set cover', 'Charging per element'], ['Knapsack FPTAS', 'Rounded DP optimum']], why: 'Proof tools.' },
      { t: 'scn', q: 'Distances violate the triangle inequality. What can you promise for TSP?', o: ['No constant factor unless P = NP', 'Factor 2', 'Factor 1.5', 'Optimal with 2-opt'], a: 0, why: 'Reduction from Ham. cycle.', no: [null, 'Needs metric.', 'Needs metric.', 'Heuristic.'] },
      { t: 'order', q: 'Order the double-tree algorithm.', o: ['Compute an MST', 'Double every edge', 'Walk the Euler tour', 'Shortcut repeated vertices', 'Return the tour'], why: 'Steps.' }
    ],
    L: { scenario: 'Explain approximation algorithms with two examples and their proofs.', model: '<p>“An algorithm is a <b>ρ-approximation</b> if its cost is always ≤ ρ·OPT. Proofs bound OPT from below. <b>Vertex cover</b>: repeatedly take an uncovered edge and add both endpoints; the chosen edges form a matching M, and any cover needs a distinct vertex for each, so OPT ≥ |M| while we use 2|M|, a 2-approximation. <b>Metric TSP</b>: removing an edge from the optimal tour leaves a spanning tree, so MST ≤ OPT; walking the MST twice costs 2·MST, and shortcutting repeated vertices cannot add cost by the triangle inequality, giving ≤ 2·OPT; Christofides improves this to 1.5. Greedy set cover achieves H(n) ≈ ln n, which is essentially best possible. Without the triangle inequality TSP has no constant-factor approximation unless P = NP. Heuristics like 2-opt have no guarantee but work well; knapsack even has an FPTAS.”</p>', checklist: ['Ratio definition', 'Lower bound idea', 'VC algorithm + proof', 'TSP algorithm + proof', 'Christofides', 'Set cover ln n', 'Inapproximability', 'Heuristics/schemes'] },
    M: {
      myths: [['Approximation means no guarantee.', 'That is a heuristic.', ''], ['Greedy by degree is a 2-approximation.', 'Θ(log n).', ''], ['Any TSP has a 2-approximation.', 'Only metric.', ''], ['A ratio of 2 means answers are usually 2× off.', 'Worst case; typical is far better.', ''], ['Every NP-hard problem has a PTAS.', 'Clique does not.', '']],
      sheet: { def: 'ρ-approx: ALG ≤ ρ·OPT always.', flow: 'lower bound on OPT → build solution → compare', points: ['VC: matching endpoints, ≤ 2.', 'Set cover: greedy, ≤ H(n).', 'Metric TSP: double tree ≤ 2.', 'Christofides ≤ 1.5.', 'General TSP: inapproximable.', 'Knapsack: FPTAS.'], keywords: ['ratio', 'matching', 'MST', 'Christofides'], formula: 'tour ≤ 2·MST ≤ 2·OPT' }
    }
  });
})();
