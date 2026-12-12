/* VisualCS content — Hamiltonian cycles & the travelling salesman problem (sections A–M). Simulation: js/viz/hamiltonian-tsp.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const GK = VCS.G;

  function matrix(G) {
    const n = G.nodes.length, idx = Object.fromEntries(G.nodes.map((v, i) => [v, i])), D = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 0 : Infinity)));
    G.edges.forEach(e => { const i = idx[e.u], j = idx[e.v]; if (e.w < D[i][j]) { D[i][j] = e.w; D[j][i] = e.w; } });
    return D;
  }
  /** Dirac, Ore and an exhaustive backtracking search for a Hamiltonian cycle. */
  function hamilton(G) {
    const n = G.nodes.length, D = matrix(G);
    const deg = D.map((r, i) => r.filter((x, j) => j !== i && isFinite(x)).length);
    const dirac = n >= 3 && deg.every(x => x >= n / 2);
    const oreFail = [];
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (!isFinite(D[i][j]) && deg[i] + deg[j] < n) oreFail.push([G.nodes[i], G.nodes[j], deg[i] + deg[j]]);
    const ore = n >= 3 && !oreFail.length;
    const path = [0], used = new Array(n).fill(false); used[0] = true; let found = null, tried = 0;
    const go = () => {
      if (found) return;
      if (path.length === n) { if (isFinite(D[path[n - 1]][0])) found = path.slice(); return; }
      for (let j = 1; j < n; j++) if (!used[j] && isFinite(D[path[path.length - 1]][j])) { tried++; used[j] = true; path.push(j); go(); path.pop(); used[j] = false; if (found) return; }
    };
    if (n >= 3) go();
    return { deg, dirac, ore, oreFail, cycle: found ? [...found, 0].map(i => G.nodes[i]) : null, tried };
  }
  const tourLen = (D, t) => t.slice(1).reduce((s, v, i) => s + D[t[i]][v], 0);
  /** Every tour from vertex 0, each undirected tour counted once (first vertex after 0 < last). */
  function brute(D) {
    const n = D.length, rest = [...Array(n).keys()].slice(1), tours = [];
    const perm = (a, k) => { if (k === a.length) { if (a[0] < a[a.length - 1]) { const t = [0, ...a, 0]; tours.push({ t, len: tourLen(D, t) }); } return; } for (let i = k; i < a.length; i++) { [a[k], a[i]] = [a[i], a[k]]; perm(a, k + 1); [a[k], a[i]] = [a[i], a[k]]; } };
    perm(rest.slice(), 0);
    tours.sort((x, y) => x.len - y.len);
    return { tours, best: tours[0] };
  }
  function nearest(D, s) {
    const n = D.length, t = [s], used = new Set([s]), steps = [];
    while (t.length < n) {
      const cur = t[t.length - 1], opts = [...Array(n).keys()].filter(j => !used.has(j)).map(j => [j, D[cur][j]]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
      if (!isFinite(opts[0][1])) { steps.push({ cur, opts, pick: null }); return { t, len: Infinity, steps, stuck: true }; }
      steps.push({ cur, opts, pick: opts[0][0] }); t.push(opts[0][0]); used.add(opts[0][0]);
    }
    t.push(s);
    return { t, len: tourLen(D, t), steps };
  }
  /** Bellman–Held–Karp: C(S, j) = min over k ∈ S∖{j} of C(S∖{j}, k) + d(k, j), with start 0. */
  function heldKarp(D) {
    const n = D.length, C = new Map(), parent = new Map(), rows = [];
    const key = (S, j) => S * 32 + j;
    for (let j = 1; j < n; j++) { const S = 1 << j; C.set(key(S, j), D[0][j]); parent.set(key(S, j), 0); rows.push({ S, j, val: D[0][j], from: 0, size: 1 }); }
    for (let size = 2; size < n; size++) {
      for (let S = 0; S < 1 << n; S++) {
        if (S & 1 || popcount(S) !== size) continue;
        for (let j = 1; j < n; j++) {
          if (!(S & (1 << j))) continue;
          const P = S & ~(1 << j); let best = Infinity, arg = -1;
          for (let k = 1; k < n; k++) if (P & (1 << k)) { const v = C.get(key(P, k)) + D[k][j]; if (v < best) { best = v; arg = k; } }
          C.set(key(S, j), best); parent.set(key(S, j), arg); rows.push({ S, j, val: best, from: arg, size });
        }
      }
    }
    const full = ((1 << n) - 1) & ~1; let best = Infinity, last = -1;
    for (let j = 1; j < n; j++) { const v = C.get(key(full, j)) + D[j][0]; if (v < best) { best = v; last = j; } }
    const t = [0]; let S = full, j = last;
    while (j > 0) { t.push(j); const p = parent.get(key(S, j)); S &= ~(1 << j); j = p; }
    t.push(0);
    const tour = [0, ...t.slice(1, -1).reverse(), 0];
    return { len: best, tour, rows, entries: rows.length };
  }
  const popcount = x => { let c = 0; while (x) { c += x & 1; x >>= 1; } return c; };
  const fact = n => (n <= 1 ? 1 : n * fact(n - 1));
  const presets = {
    five: { name: '5 towns', text: `A B 12\nA C 10\nA D 19\nA E 8\nB C 3\nB D 7\nB E 2\nC D 6\nC E 20\nD E 4\n@A 300 50\n@B 520 170\n@C 440 360\n@D 160 360\n@E 80 170` },
    six: { name: '6 depots', text: `A B 7\nA C 9\nA D 8\nA E 20\nA F 14\nB C 10\nB D 4\nB E 11\nB F 12\nC D 15\nC E 3\nC F 6\nD E 16\nD F 5\nE F 13\n@A 100 80\n@B 300 50\n@C 500 80\n@D 160 320\n@E 440 320\n@F 300 220` },
    trap: { name: 'Nearest-neighbour trap', text: `A B 1\nA C 2\nA D 9\nB C 1\nB D 10\nC D 30\n@A 120 300\n@B 300 340\n@C 300 160\n@D 520 80` }
  };
  const hamPresets = {
    dirac: { name: 'Dirac holds', text: `A B\nA C\nA E\nB C\nB D\nC D\nD E\nE F\nF A\nF C\nD F\nB E` },
    ore: { name: 'Hamiltonian, Dirac fails', text: `A B\nB C\nC D\nD E\nE A\nA C` },
    petal: { name: 'No Hamiltonian cycle', text: `A B\nB C\nC A\nC D\nD E\nE C` }
  };
  VCS.tsp = { matrix, hamilton, brute, nearest, heldKarp, presets, hamPresets, tourLen, fact };

  VCS.defineTopic('hamiltonian-tsp', {
    tagline: 'Visiting every <b>vertex</b> exactly once looks like Euler’s problem but is far harder: there is no simple test, and the cheapest such tour — the travelling salesman problem — explodes as (n − 1)!/2. Heuristics are fast but can be fooled; dynamic programming is exact but exponential.',
    A: {
      what: 'A Hamiltonian cycle visits every vertex exactly once and returns to the start. Dirac’s theorem (every degree ≥ n/2) and Ore’s theorem (deg u + deg v ≥ n for every non-adjacent pair) are sufficient conditions. The travelling salesman problem (TSP) asks for the minimum-weight Hamiltonian cycle in a weighted complete graph; it is solved exactly by brute force or the Bellman–Held–Karp dynamic program, or approximately by heuristics such as nearest neighbour.',
      why: 'Delivery rounds, drilling holes in circuit boards, scheduling machine set-ups and sequencing DNA are all “visit everything once, cheaply” problems. Understanding why they are hard tells you when to settle for a heuristic.',
      problem: 'Find a cheapest tour through all locations, or decide whether any tour exists, when the number of possible tours grows factorially.',
      where: 'Vehicle routing, PCB drilling, warehouse order picking, telescope scheduling, genome mapping, and as a benchmark for optimisation algorithms.',
      happens: 'Check sufficient conditions (Dirac/Ore) or search for a Hamiltonian cycle → for TSP: brute force lists all (n − 1)!/2 tours; nearest neighbour repeatedly goes to the closest unvisited vertex; Held–Karp fills a table C(S, j) = cheapest path from the start through set S ending at j, then closes the tour.',
      model: '<b>A salesman’s itinerary:</b> nearest neighbour is “always drive to the nearest town you haven’t visited” — quick, but it can leave a far-away town for last. Held–Karp is “for every set of towns and every last town, remember the best way to have done them” — exact, but the notebook grows as 2ⁿ.',
      outcomes: ['Distinguish Hamiltonian from Eulerian problems.', 'Apply Dirac’s and Ore’s theorems (and know they are only sufficient).', 'Count tours and explain the factorial growth.', 'Apply nearest neighbour and recognise when it fails.', 'Fill a Held–Karp table and reconstruct the optimal tour.']
    },
    B: {
      title: 'Planning a book tour',
      story: 'An author must visit five towns once each and come home. With five towns there are only 12 distinct round trips, so the publicist could list them all. With twenty towns there are about 6 × 10¹⁶ — more than a computer could list in years. The publicist’s shortcut, “always go to the nearest town next”, plans in seconds but can end with a long drive back from the last remote town. A cleverer planner keeps a notebook: the best way to visit any set of towns ending at a given town — and reuses those answers.',
      life: [['🏙️', 'Town', 'Vertex.'], ['🛣️', 'Driving distance', 'Edge weight.'], ['🔁', 'Round trip visiting each once', 'Hamiltonian cycle.'], ['🏃', '“Nearest next” shortcut', 'Greedy heuristic.'], ['📓', 'Notebook of best partial trips', 'Dynamic programming table.']],
      tech: [['(n − 1)!/2', 'Distinct tours', 'Symmetric TSP.'], ['Dirac', 'deg ≥ n/2', 'Sufficient.'], ['Ore', 'deg u + deg v ≥ n', 'Sufficient.'], ['NN', 'O(n²)', 'No guarantee.'], ['Held–Karp', 'O(n² 2ⁿ)', 'Exact.']],
      map: [['Listing every round trip', 'Brute force', 'Only for tiny n.'], ['Far town left for last', 'Nearest-neighbour trap', 'Greedy can be bad.'], ['Reusing partial plans', 'Held–Karp', 'Exponential but much less than n!.']],
      reality: 'Exact solvers (Concorde) use cutting-plane linear programming and have solved instances with tens of thousands of cities; practical routing uses local search (2-opt, Lin–Kernighan) and metaheuristics.'
    },
    C: {
      intro: 'Existence first, then optimisation.',
      math: `<div class="formula">Dirac: n ≥ 3 and deg(v) ≥ n/2 ∀v ⇒ Hamiltonian &nbsp;&nbsp; Ore: deg(u) + deg(v) ≥ n for all non-adjacent u, v ⇒ Hamiltonian</div>
        <div class="formula" style="font-size:1rem">tours = (n − 1)!/2 &nbsp;&nbsp; C(S, j) = min<sub>k∈S∖{j}</sub> [C(S∖{j}, k) + d(k, j)], &nbsp; C({j}, j) = d(1, j) &nbsp;&nbsp; OPT = min<sub>j</sub> C(V∖{1}, j) + d(j, 1)</div>`,
      diagram: {
        w: 1100, h: 240, title: 'Hamiltonian and TSP methods', desc: 'A graph is first checked with the sufficient conditions or by search for a Hamiltonian cycle. For a weighted complete graph, three TSP methods are compared: brute force lists every tour, nearest neighbour builds one greedily, and Held–Karp builds a dynamic-programming table over subsets.',
        nodes: [['g', 20, 90, 150, 64, 'Graph', 'n vertices', 'slate'], ['cond', 210, 20, 190, 56, 'Dirac / Ore', 'sufficient tests', 'blue'], ['bt', 210, 160, 190, 56, 'Backtracking', 'find a cycle', 'blue'], ['bf', 470, 20, 180, 56, 'Brute force', '(n − 1)!/2 tours', 'amber'], ['nn', 470, 100, 180, 56, 'Nearest neighbour', 'greedy O(n²)', 'purple'], ['hk', 470, 180, 180, 56, 'Held–Karp', 'DP over subsets', 'green'], ['out', 720, 100, 180, 56, 'Tour + length', 'compare', 'slate']],
        edges: [['g', 'cond', ''], ['g', 'bt', ''], ['g', 'bf', 'TSP'], ['g', 'nn', ''], ['g', 'hk', ''], ['bf', 'out', 'optimal'], ['nn', 'out', 'approx'], ['hk', 'out', 'optimal']]
      },
      legend: [['amber', 'Exact but factorial'], ['green', 'Exact, exponential but far smaller']]
    },
    D: {
      intro: 'Pick a TSP instance and a method. <b>Brute force</b> lists every distinct tour with its length; <b>Nearest neighbour</b> shows each greedy choice (click a vertex to change the start); <b>Held–Karp</b> fills the dynamic-programming table subset by subset and reconstructs the best tour. <b>Hamilton test</b> checks Dirac and Ore and searches for a Hamiltonian cycle in an unweighted graph.',
      whatif: 'On the “Nearest-neighbour trap”, greedy from A follows the cheap edges and is then forced to pay for the expensive one at the end; compare with the optimal tour. In the Hamilton test, “Hamiltonian, Dirac fails” shows the conditions are only sufficient.',
      reality: 'Missing edges count as infinite distance. Brute force fixes the start vertex and counts each direction once, so a complete graph on n vertices gives (n − 1)!/2 tours.'
    },
    E: [
      ['Model the problem', 'Vertices = locations; weights = costs; complete graph for TSP.', 'TSP assumes every pair is connected.', 'Planner', 'Map', 'Weighted graph', 'Check.'],
      ['Check existence', 'Dirac or Ore guarantee a Hamiltonian cycle; otherwise search.', 'Avoid searching for something impossible.', 'Analyst', 'Degrees', 'Yes / maybe / no', 'Optimise.'],
      ['Count tours', '(n − 1)!/2 for symmetric TSP.', 'Shows brute force is hopeless beyond ~12 cities.', 'Analyst', 'n', 'Tour count', 'Choose method.'],
      ['Nearest neighbour', 'From the start repeatedly go to the closest unvisited vertex, then return.', 'Fast upper bound.', 'Heuristic', 'Weights', 'Tour', 'Compare.'],
      ['Held–Karp table', 'For growing subsets S and end vertex j, compute C(S, j) from smaller subsets.', 'Each sub-result computed once.', 'Dynamic programming', 'Weights', 'Table', 'Close tour.'],
      ['Close the tour and compare', 'Add the return edge, take the minimum, backtrack parents; compare with heuristic.', 'Optimal tour and the heuristic’s gap.', 'Analyst', 'Table', 'Optimal tour', 'Done.']
    ],
    F: [
      { term: 'Hamiltonian cycle / path', alias: ['hamiltonian cycle', 'hamiltonian path', 'hamiltonian graph', 'hamilton'], def: 'Cycle (path) through every vertex exactly once.', purpose: 'Visit all locations.', how: 'Search; no simple characterisation.', example: 'Every Kₙ (n ≥ 3) is Hamiltonian.', related: 'TSP', deep: '<p>Deciding Hamiltonicity is NP-complete.</p>' },
      { term: 'Dirac’s theorem', alias: ['dirac', 'dirac theorem'], def: 'Simple graph, n ≥ 3, every degree ≥ n/2 ⇒ Hamiltonian.', purpose: 'Quick sufficient test.', how: 'Check minimum degree.', example: '“Dirac holds” preset.', related: 'Ore', deep: '<p>Not necessary: a cycle Cₙ has degrees 2 < n/2 yet is Hamiltonian.</p>' },
      { term: 'Ore’s theorem', alias: ['ore', 'ore theorem'], def: 'deg u + deg v ≥ n for every non-adjacent pair ⇒ Hamiltonian.', purpose: 'Weaker hypothesis than Dirac.', how: 'Check non-adjacent pairs.', example: 'Dirac ⇒ Ore.', related: 'Dirac', deep: '<p>Also only sufficient.</p>' },
      { term: 'Travelling salesman problem', alias: ['tsp', 'travelling salesman', 'traveling salesman', 'tour'], def: 'Minimum-weight Hamiltonian cycle in a weighted complete graph.', purpose: 'Cheapest round trip.', how: 'Exact or heuristic methods.', example: '5 towns → 12 tours.', related: 'NP-hard', deep: '<p>Metric TSP (triangle inequality) has a 1.5-approximation (Christofides).</p>' },
      { term: 'Brute force', alias: ['brute force', 'exhaustive search', 'factorial'], def: 'Enumerate all (n − 1)!/2 tours.', purpose: 'Guaranteed optimum.', how: 'Permutations with fixed start.', example: '10 cities → 181 440 tours.', related: 'Held–Karp', deep: '<p>Infeasible beyond about 12–13 cities.</p>' },
      { term: 'Nearest-neighbour heuristic', alias: ['nearest neighbour', 'nearest neighbor', 'greedy tour', 'heuristic'], def: 'Repeatedly move to the closest unvisited vertex.', purpose: 'Fast approximate tour.', how: 'O(n²).', example: 'Trap preset.', related: 'Brute force', deep: '<p>Can be arbitrarily bad in general; trying every start helps.</p>' },
      { term: 'Bellman–Held–Karp algorithm', alias: ['held karp', 'held-karp', 'bellman held karp', 'dynamic programming', 'subset dp'], def: 'DP over subsets: C(S, j) = best path from the start covering S ending at j.', purpose: 'Exact in O(n² 2ⁿ).', how: 'Fill by increasing |S|.', example: 'Simulation table.', related: 'TSP', deep: '<p>Memory O(n 2ⁿ) is the practical limit (~25 cities).</p>' },
      { term: 'NP-hardness', alias: ['np hard', 'np complete', 'intractable', 'exponential'], def: 'No known polynomial algorithm; solving one efficiently would solve all NP problems.', purpose: 'Explains why heuristics matter.', how: 'Reductions.', example: 'Hamiltonian cycle is NP-complete; TSP optimisation is NP-hard.', related: 'Heuristic', deep: '<p>Contrast: Euler circuit and Chinese postman are polynomial.</p>' }
    ],
    G: function () {
      const T = VCS.tsp, G = GK.parse(presets.five.text), D = T.matrix(G), B = T.brute(D), N = T.nearest(D, 0), H = T.heldKarp(D);
      const nm = t => t.map(i => G.nodes[i]).join('');
      const sub = S => '{' + G.nodes.filter((_, i) => S & (1 << i)).join(',') + '}';
      return {
        intro: 'Five towns A–E with distances AB 12, AC 10, AD 19, AE 8, BC 3, BD 7, BE 2, CD 6, CE 20, DE 4. Start and finish at A.',
        steps: [
          ['Count the tours', `<div class="calc">(5 − 1)!/2 = ${T.fact(4) / 2} distinct tours</div>`],
          ['Nearest neighbour from A', `<div class="calc">${N.steps.map(s => `${G.nodes[s.cur]} → ${G.nodes[s.pick]} (${D[s.cur][s.pick]})`).join(', ')}, back to A (${D[N.t[N.t.length - 2]][0]})\ntour ${nm(N.t)}, length ${N.len}</div>`],
          ['Brute force (best three)', `<div class="calc">${B.tours.slice(0, 3).map(x => `${nm(x.t)} = ${x.len}`).join('\n')}</div>`],
          ['Held–Karp, a few entries', `<div class="calc">${H.rows.filter(r => r.size === 2).slice(0, 4).map(r => `C(${sub(r.S)}, ${G.nodes[r.j]}) = ${r.val} via ${G.nodes[r.from]}`).join('\n')}\n… ${H.entries} entries in total</div>`],
          ['Close the tour', `<div class="calc">OPT = min_j C({B,C,D,E}, j) + d(j, A) = <span class="hl">${H.len}</span>\ntour ${nm(H.tour)}</div>`]
        ],
        result: `<p>Optimal tour <b>${nm(B.best.t)}</b> of length <b>${B.best.len}</b> (Held–Karp agrees: ${H.len}). Nearest neighbour from A gives ${N.len}${N.len > B.best.len ? `, ${Math.round((N.len / B.best.len - 1) * 100)}% longer` : ' — optimal here'}.</p>`,
        interpret: 'Brute force needs all 12 tours; Held–Karp needed only a small table that grows as n²2ⁿ instead of n!. Nearest neighbour is instant but carries no guarantee.',
        tryit: ['How many distinct tours do 8 cities have?', '<p>7!/2 = <b>2520</b>.</p>']
      };
    },
    H: {
      tables: [{ title: 'TSP methods', head: ['Method', 'Optimal?', 'Time', 'Practical n'], rows: [['Brute force', 'Yes', 'O(n!)', '≤ 12'], ['Held–Karp DP', 'Yes', 'O(n² 2ⁿ)', '≤ 25'], ['Nearest neighbour', 'No', 'O(n²)', 'Any'], ['2-opt / local search', 'No (local optimum)', 'Polynomial per pass', 'Thousands'], ['Branch & cut (Concorde)', 'Yes', 'Exponential worst', 'Tens of thousands in practice']] },
        { title: 'Tours grow factorially', head: ['n', '(n − 1)!/2'], rows: [['5', '12'], ['8', '2 520'], ['10', '181 440'], ['15', '43 589 145 600'], ['20', '6.08 × 10¹⁶']] }],
      choose: { options: ['Brute force', 'Held–Karp', 'Nearest neighbour'], questions: [['Fewer than 10 cities and you need the exact answer?', [3, 2, 0], [0, 0, 1], 'Small n.'], ['15–25 cities, exact needed?', [0, 3, 0], [2, 0, 0], 'DP still feasible.'], ['Hundreds of cities, quick plan?', [0, 0, 3], [2, 2, 0], 'Heuristics.']] }
    },
    I: {
      adv: [['Exact methods exist', 'Brute force and DP.'], ['Heuristics are fast', 'Good enough tours.'], ['Rich theory', 'Dirac/Ore, approximation bounds.'], ['Wide application', 'Routing, scheduling.']],
      dis: [['NP-hard', 'No efficient exact algorithm known.'], ['Greedy traps', 'Nearest neighbour can be poor.'], ['Memory', 'DP needs n·2ⁿ entries.']],
      lim: [['Conditions only sufficient', 'Failing Dirac/Ore proves nothing.'], ['Asymmetric costs', 'Doubles tours.'], ['Real constraints', 'Time windows, capacities.']],
      apps: [['Logistics', 'Delivery tours.'], ['Manufacturing', 'Drill paths.'], ['Astronomy', 'Telescope slews.'], ['Biology', 'Genome ordering.']]
    },
    J: {
      defs: [['Hamiltonian cycle', `Visits ${kw('every vertex exactly once')} and returns.`], ['Dirac’s theorem', `${kw('deg(v) ≥ n/2')} ⇒ Hamiltonian.`], ['TSP', `${kw('Minimum-weight Hamiltonian cycle')}.`]],
      two: [['Is Dirac’s condition necessary?', `<p>No — it is only ${kw('sufficient')} (e.g. Cₙ).</p>`], ['Why is brute force impractical?', `<p>${kw('(n − 1)!/2')} tours grow factorially.</p>`], ['Does nearest neighbour always find the optimum?', `<p>No — it is a ${kw('greedy heuristic')}.</p>`]],
      five: [['Apply nearest neighbour and brute force to the 5-town instance.', '<p>Section G.</p>'], ['Explain the Held–Karp recurrence.', '<p>C(S, j) = min C(S∖{j}, k) + d(k, j); fill by subset size; close with d(j, start).</p>']],
      ten: [['Compare Euler and Hamilton problems and discuss exact and heuristic methods for the TSP with a worked example.', '<p>Definitions → Euler easy vs Hamilton hard → Dirac/Ore → tour count → brute force → nearest neighbour → Held–Karp → worked example → NP-hardness → conclusion.</p>']],
      numerical: [['Tours for 7 cities?', '<div class="calc">6!/2 = <span class="hl">360</span></div>'], ['Held–Karp table entries (end vertex ≠ start) for n = 5?', '<div class="calc">Σ_{k=1}^{4} C(4,k)·k = 4 + 12 + 12 + 4 = <span class="hl">32</span></div>']],
      marks: '<ul class="mb-0"><li>Method stated: 2.</li><li>Correct steps/table: 5.</li><li>Tour & length: 2.</li><li>Comment on optimality: 1.</li></ul>',
      keywords: ['Hamiltonian cycle', 'Dirac', 'Ore', 'TSP', 'brute force', 'nearest neighbour', 'Held–Karp', 'dynamic programming', 'NP-hard', 'heuristic']
    },
    K: [
      { t: 'num', q: 'How many distinct tours does a symmetric TSP with 6 cities have?', a: 60, tol: 0, why: '5!/2.' },
      { t: 'tf', q: 'True or false: if Dirac’s condition fails, the graph has no Hamiltonian cycle.', a: false, why: 'Only sufficient.' },
      { t: 'mcq', q: 'Which method is exact?', o: ['Nearest neighbour', 'Held–Karp', '2-opt', 'Random restart'], a: 1, why: 'DP over subsets.', no: ['Heuristic.', null, 'Local optimum.', 'Heuristic.'] },
      { t: 'fill', q: 'Held–Karp runs in O(n² · ____).', a: ['2^n', '2ⁿ'], why: 'Subsets.' },
      { t: 'mcq', q: 'Euler circuits cover every edge; Hamiltonian cycles cover every…', o: ['face', 'vertex', 'bridge', 'odd vertex'], a: 1, why: 'Definition.', no: ['No.', null, 'No.', 'No.'] },
      { t: 'scn', q: 'You need a delivery plan for 300 shops within a second. Best approach?', o: ['Brute force', 'Held–Karp', 'Nearest neighbour then 2-opt', 'List all tours'], a: 2, why: 'Exact methods are infeasible.', no: ['300!.', '2³⁰⁰.', null, 'Impossible.'] },
      { t: 'num', q: 'n = 6, all degrees 3. Does Dirac guarantee a Hamiltonian cycle? Enter 1 for yes, 0 for no.', a: 1, tol: 0, why: '3 ≥ 6/2.' },
      { t: 'order', q: 'Order the Held–Karp procedure.', o: ['Initialise C({j}, j) = d(start, j)', 'Fill C(S, j) for |S| = 2, 3, …', 'Add the return edge d(j, start)', 'Take the minimum', 'Backtrack parents to get the tour'], why: 'Algorithm.' },
      { t: 'match', q: 'Match method and complexity.', o: [['Brute force', 'O(n!)'], ['Held–Karp', 'O(n² 2ⁿ)'], ['Nearest neighbour', 'O(n²)'], ['Euler circuit', 'O(m)']], why: 'Complexities.' },
      { t: 'tf', q: 'True or false: nearest neighbour can return different tours from different start vertices.', a: true, why: 'Greedy choices differ.' },
      { t: 'mcq', q: 'Which statement is Ore’s theorem?', o: ['Every degree ≥ n/2', 'deg u + deg v ≥ n for every non-adjacent pair', 'All degrees even', 'Exactly two odd vertices'], a: 1, why: 'Definition.', no: ['Dirac.', null, 'Euler.', 'Euler trail.'] }
    ],
    L: { scenario: 'A friend who runs deliveries asks why route-planning apps don’t just “try every route”.', model: '<p>“Visiting every stop once and coming home is the <b>travelling salesman problem</b>. With 5 stops there are only 12 round trips, but with 20 there are about 60 quadrillion — trying them all would take years. So apps use <b>heuristics</b>: for example ‘always go to the nearest unvisited stop’, then fix obvious detours. That is fast but not guaranteed best — it can leave a remote stop for last. For a couple of dozen stops you can be exact with a clever <b>dynamic-programming</b> method that remembers the best way to cover every subset of stops; beyond that, no one knows an efficient exact method.”</p>', checklist: ['Hamiltonian cycle', 'Factorial growth', 'Heuristic vs exact', 'Nearest neighbour weakness', 'Dynamic programming', 'NP-hard'] },
    M: {
      myths: [['Hamiltonian is as easy as Eulerian.', 'Euler is polynomial; Hamilton is NP-complete.', ''], ['Dirac failing means no cycle.', 'Sufficient, not necessary.', ''], ['Nearest neighbour is optimal on small graphs.', 'Trap preset shows otherwise.', ''], ['Held–Karp is polynomial.', 'It is exponential (2ⁿ), just much smaller than n!.', ''], ['There are n! tours.', '(n − 1)!/2 distinct symmetric tours.', '']],
      sheet: { def: 'Hamiltonian cycle: every vertex once. TSP: cheapest such cycle — NP-hard.', flow: 'existence (Dirac/Ore/search) → TSP: brute force | nearest neighbour | Held–Karp', points: ['Dirac: deg ≥ n/2.', 'Ore: deg u + deg v ≥ n (non-adjacent).', 'Tours: (n − 1)!/2.', 'NN: greedy, no guarantee.', 'Held–Karp: O(n²2ⁿ), exact.'], keywords: ['Hamiltonian', 'Dirac', 'Ore', 'TSP', 'Held–Karp'], formula: 'C(S, j) = min C(S∖{j}, k) + d(k, j)' }
    }
  });
})();
