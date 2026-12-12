/* VisualCS content — Graph colouring, chromatic number & chromatic polynomial (sections A–M). Simulation: js/viz/graph-coloring.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const GK = VCS.G;

  function nbrs(G) { const N = {}; G.nodes.forEach(n => { N[n] = new Set(); }); G.edges.forEach(e => { if (e.u !== e.v) { N[e.u].add(e.v); N[e.v].add(e.u); } }); return N; }
  const smallest = used => { let c = 0; while (used.has(c)) c++; return c; };
  /** Greedy in a given order: each vertex gets the smallest colour not used by an already-coloured neighbour. */
  function greedy(G, order) {
    const N = nbrs(G), col = {}, steps = [];
    (order || G.nodes).forEach(v => { const used = new Set([...N[v]].filter(u => col[u] != null).map(u => col[u])); col[v] = smallest(used); steps.push({ v, c: col[v], blocked: [...used].sort() }); });
    return { col, steps, k: Math.max(...Object.values(col)) + 1 };
  }
  /** Welsh–Powell: sort by degree (desc), then sweep the list once per colour. */
  function welshPowell(G) {
    const N = nbrs(G), order = G.nodes.slice().sort((a, b) => N[b].size - N[a].size || (a < b ? -1 : 1)), col = {}, steps = [];
    let c = 0;
    while (order.some(v => col[v] == null)) {
      const cls = [];
      order.forEach(v => { if (col[v] != null) return; const clash = [...N[v]].find(u => col[u] === c); if (clash == null) { col[v] = c; cls.push(v); steps.push({ v, c, pass: c }); } else steps.push({ v, c: null, pass: c, skip: clash }); });
      c++;
    }
    return { col, steps: steps, order, k: c };
  }
  /** DSatur: pick the uncoloured vertex with most distinct neighbour colours (ties: higher degree, then name). */
  function dsatur(G) {
    const N = nbrs(G), col = {}, steps = [];
    while (Object.keys(col).length < G.nodes.length) {
      let best = null, bs = -1, bd = -1;
      G.nodes.forEach(v => { if (col[v] != null) return; const sat = new Set([...N[v]].filter(u => col[u] != null).map(u => col[u])).size, d = N[v].size; if (sat > bs || (sat === bs && d > bd)) { best = v; bs = sat; bd = d; } });
      const used = new Set([...N[best]].filter(u => col[u] != null).map(u => col[u]));
      col[best] = smallest(used); steps.push({ v: best, c: col[best], sat: bs, deg: bd });
    }
    return { col, steps, k: Math.max(...Object.values(col)) + 1 };
  }
  /** Exact chromatic number by backtracking with k = 1, 2, … */
  function chromatic(G) {
    const N = nbrs(G), order = G.nodes.slice().sort((a, b) => N[b].size - N[a].size), tries = [];
    for (let k = 1; k <= G.nodes.length; k++) {
      const col = {}; let nodes = 0;
      const go = i => { if (i === order.length) return true; const v = order[i]; for (let c = 0; c < k; c++) { nodes++; if ([...N[v]].some(u => col[u] === c)) continue; col[v] = c; if (go(i + 1)) return true; delete col[v]; } return false; };
      const ok = go(0); tries.push({ k, ok, nodes });
      if (ok) return { k, col: { ...col }, tries };
    }
    return { k: G.nodes.length, col: {}, tries };
  }
  /* ---- Chromatic polynomial by deletion–contraction ---- */
  const padd = (a, b) => Array.from({ length: Math.max(a.length, b.length) }, (_, i) => (a[i] || 0) + (b[i] || 0));
  const pneg = a => a.map(x => -x);
  function simple(nodes, edges) { const seen = new Set(), out = []; edges.forEach(([u, v]) => { if (u === v) return; const k = u < v ? u + '|' + v : v + '|' + u; if (!seen.has(k)) { seen.add(k); out.push(u < v ? [u, v] : [v, u]); } }); return { nodes, edges: out }; }
  function chromPoly(nodes, edges, memo) {
    memo = memo || new Map();
    const g = simple(nodes, edges), key = g.nodes.length + ':' + g.edges.map(e => e.join('-')).sort().join(',') + '/' + g.nodes.slice().sort().join(',');
    if (memo.has(key)) return memo.get(key);
    let res;
    if (!g.edges.length) { res = new Array(g.nodes.length + 1).fill(0); res[g.nodes.length] = 1; }
    else {
      const [u, v] = g.edges[0];
      const del = chromPoly(g.nodes, g.edges.slice(1), memo);
      const con = chromPoly(g.nodes.filter(x => x !== v), g.edges.slice(1).map(([a, b]) => [a === v ? u : a, b === v ? u : b]), memo);
      res = padd(del, pneg(con));
    }
    memo.set(key, res); return res;
  }
  function polyOf(G) { const g = simple(G.nodes, G.edges.map(e => [e.u, e.v])); return chromPoly(g.nodes, g.edges); }
  const pval = (p, k) => p.reduce((s, c, i) => s + c * Math.pow(k, i), 0);
  function pstr(p) {
    const t = []; for (let i = p.length - 1; i >= 0; i--) { const c = p[i]; if (!c) continue; const m = Math.abs(c), pw = i === 0 ? '' : i === 1 ? 'k' : `k${String(i).split('').map(d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d]).join('')}`; t.push(`${c < 0 ? '− ' : '+ '}${m === 1 && i ? '' : m}${pw}`); }
    const s = t.join(' '); return s.startsWith('+ ') ? s.slice(2) : '−' + s.slice(2);
  }
  const crown = (() => { const e = []; for (let i = 1; i <= 4; i++) for (let j = 1; j <= 4; j++) if (i !== j) e.push(`u${i} v${j}`); return e.join('\n') + '\n@u1 100 80\n@v1 100 320\n@u2 230 80\n@v2 230 320\n@u3 360 80\n@v3 360 320\n@u4 490 80\n@v4 490 320'; })();
  const presets = {
    exams: { name: 'Exam timetable', text: `DB OS\nDB SE\nDB AI\nOS SE\nOS NW\nSE ML\nAI ML\nAI NW\nML NW\nDB ML\n@DB 120 90\n@OS 300 50\n@SE 480 110\n@AI 140 320\n@ML 320 250\n@NW 470 330` },
    wheel: { name: 'Wheel W5', text: `H A\nH B\nH C\nH D\nH E\nA B\nB C\nC D\nD E\nE A\n@H 300 200\n@A 300 50\n@B 450 150\n@C 390 340\n@D 210 340\n@E 150 150` },
    crown: { name: 'Crown (order trap)', text: crown, order: ['u1', 'v1', 'u2', 'v2', 'u3', 'v3', 'u4', 'v4'] },
    cycle: { name: 'Cycle C5', text: `A B\nB C\nC D\nD E\nE A` }
  };
  VCS.colour = { nbrs, greedy, welshPowell, dsatur, chromatic, polyOf, chromPoly, pval, pstr, presets };

  VCS.defineTopic('graph-coloring', {
    tagline: 'Give every vertex a colour so that adjacent vertices differ, using as few colours as possible. Clashing exams, radio frequencies and map regions are the same puzzle — and simple greedy rules can be fooled by the order you visit vertices.',
    A: {
      what: 'A proper vertex colouring assigns colours so that no edge joins two vertices of the same colour. The chromatic number χ(G) is the fewest colours needed. Greedy, Welsh–Powell (largest degree first) and DSatur (most-constrained first) give quick colourings; backtracking finds χ exactly for small graphs. The chromatic polynomial P(G, k) counts proper colourings with k colours and is computed by deletion–contraction.',
      why: 'Scheduling with conflicts (exams, meetings, register allocation, frequency assignment) is graph colouring: vertices are tasks, edges are conflicts, colours are time slots or resources. Fewer colours = fewer slots.',
      problem: 'Assigning the minimum number of resources (slots, frequencies, registers) so that conflicting items never share one.',
      where: 'Exam and course timetabling, compiler register allocation, mobile frequency planning, map colouring, Sudoku, task scheduling in parallel computing.',
      happens: 'Build the conflict graph → choose an order (given, by degree, or by saturation) → give each vertex the smallest colour not used by its coloured neighbours → the number of colours used is an upper bound on χ → a clique or odd cycle gives a lower bound → backtracking closes the gap.',
      model: '<b>Seating guests who argue:</b> each guest (vertex) needs a table (colour) where none of the people they argue with (neighbours) sit. Seat the most quarrelsome first and you usually need fewer tables.',
      outcomes: ['Define proper colouring and χ(G); find bounds from cliques and odd cycles.', 'Apply greedy, Welsh–Powell and DSatur by hand.', 'Show that greedy depends on vertex order.', 'Compute chromatic polynomials by deletion–contraction and standard formulas.', 'Model timetabling as colouring.']
    },
    B: {
      title: 'Scheduling the exam week',
      story: 'Six exams must be scheduled; some students take both DB and OS, so those two cannot be at the same time. Draw each exam as a dot and join clashing exams with a line. Each time slot is a colour. The registrar starts with the exam that clashes with the most others, gives it slot 1, then gives slot 1 to every exam that does not clash with anything already in slot 1, and so on. The number of slots used is the number of colours.',
      life: [['📝', 'Exam', 'Vertex.'], ['⚔️', 'Shared students', 'Edge (conflict).'], ['🕘', 'Time slot', 'Colour.'], ['📅', 'Fewest slots', 'Chromatic number χ.'], ['👥', 'Exams that all clash', 'Clique — needs that many slots.']],
      tech: [['χ(G)', 'Chromatic number', 'Minimum colours.'], ['ω(G) ≤ χ(G) ≤ Δ + 1', 'Bounds', 'Clique size, max degree.'], ['Welsh–Powell', 'Degree order', 'Heuristic.'], ['DSatur', 'Saturation order', 'Exact on bipartite graphs.'], ['P(G, k)', 'Chromatic polynomial', 'Counts colourings.']],
      map: [['Most-clashing exam first', 'Welsh–Powell', 'Usually fewer slots.'], ['Unlucky order', 'Crown graph trap', 'Greedy uses n/2 colours on a bipartite graph.'], ['Three exams that all clash', 'Triangle', 'Needs 3 slots.']],
      reality: 'Finding χ(G) is NP-hard, so large timetables use heuristics plus local search; real timetables also weigh room capacities and student preferences.'
    },
    C: {
      intro: 'Upper bounds from heuristics, lower bounds from structure.',
      math: `<div class="formula">ω(G) ≤ χ(G) ≤ Δ(G) + 1 &nbsp;&nbsp; P(G, k) = P(G − e, k) − P(G / e, k)</div>
        <div class="formula" style="font-size:1rem">P(Kₙ, k) = k(k − 1)…(k − n + 1) &nbsp;&nbsp; P(tree on n vertices, k) = k(k − 1)ⁿ⁻¹ &nbsp;&nbsp; P(Cₙ, k) = (k − 1)ⁿ + (−1)ⁿ(k − 1) &nbsp;&nbsp; χ(G) = smallest k with P(G, k) > 0</div>`,
      diagram: {
        w: 1100, h: 240, title: 'Colouring workflow', desc: 'The conflict graph is coloured by a heuristic — greedy in some order, Welsh–Powell by degree, or DSatur by saturation — giving an upper bound on the chromatic number. Cliques and odd cycles give lower bounds, and an exact backtracking search or the chromatic polynomial settles χ.',
        nodes: [['g', 20, 90, 150, 64, 'Conflict graph', 'vertices = tasks', 'slate'], ['gr', 220, 20, 170, 56, 'Greedy', 'given order', 'blue'], ['wp', 220, 100, 170, 56, 'Welsh–Powell', 'by degree', 'blue'], ['ds', 220, 180, 170, 56, 'DSatur', 'by saturation', 'blue'], ['ub', 450, 100, 170, 56, 'Upper bound', 'colours used', 'amber'], ['lb', 450, 180, 170, 56, 'Lower bound', 'clique / odd cycle', 'amber'], ['ex', 680, 140, 180, 64, 'Exact χ', 'backtracking / P(G,k)', 'green']],
        edges: [['g', 'gr', ''], ['g', 'wp', ''], ['g', 'ds', ''], ['gr', 'ub', ''], ['wp', 'ub', ''], ['ds', 'ub', ''], ['ub', 'ex', ''], ['lb', 'ex', '']]
      },
      legend: [['blue', 'Fast heuristics'], ['green', 'Exact, exponential in the worst case']]
    },
    D: {
      intro: 'Choose a graph and a method and step through the colouring. Each step shows which colours are blocked by neighbours. <b>Exact χ</b> tries k = 1, 2, … colours with backtracking; <b>Chromatic polynomial</b> computes P(G, k) by deletion–contraction and tabulates the number of proper colourings. In <b>Greedy</b> mode, click vertices to build your own order.',
      whatif: 'On the <b>Crown</b> graph (bipartite, χ = 2), greedy in the order u1, v1, u2, v2, … uses 4 colours; DSatur finds 2. The odd <b>Wheel W5</b> needs 4 colours even though it has no K₄ — the odd rim needs 3 and the hub a fourth.',
      reality: 'Colours are numbered 1, 2, 3, … and every method assigns the smallest colour allowed. The chromatic polynomial treats the graph as simple (parallel edges and loops ignored).'
    },
    E: [
      ['Build the conflict graph', 'Vertices = items; edge = cannot share a resource.', 'Turns the constraint into structure.', 'Modeller', 'Conflicts', 'Graph', 'Order.'],
      ['Choose an order', 'Given order, decreasing degree (Welsh–Powell) or dynamic saturation (DSatur).', 'Order decides heuristic quality.', 'Algorithm', 'Graph', 'Sequence', 'Colour.'],
      ['Colour the next vertex', 'Give the smallest colour not used by an already-coloured neighbour.', 'Greedy choice.', 'Algorithm', 'Vertex', 'Colour', 'Repeat.'],
      ['Read the upper bound', 'Colours used ≥ χ(G).', 'A feasible schedule.', 'Analyst', 'Colouring', 'Upper bound', 'Lower bound.'],
      ['Find a lower bound', 'Largest clique, or odd cycle (≥ 3).', 'If it matches, the colouring is optimal.', 'Analyst', 'Graph', 'Lower bound', 'Exact if needed.'],
      ['Exact methods', 'Backtracking on k = 1, 2, …; or smallest k with P(G, k) > 0.', 'Certifies χ.', 'Algorithm', 'Graph', 'χ(G)', 'Done.']
    ],
    F: [
      { term: 'Proper colouring & χ(G)', alias: ['colouring', 'coloring', 'proper colouring', 'chromatic number', 'k-colourable', 'χ'], def: 'Adjacent vertices get different colours; χ(G) is the minimum number of colours.', purpose: 'Minimum resources.', how: 'Upper bound by construction, lower bound by structure.', example: 'χ(C₅) = 3, χ(Kₙ) = n.', related: 'Clique', deep: '<p>Bipartite ⇔ χ ≤ 2 ⇔ no odd cycle.</p>' },
      { term: 'Bounds', alias: ['clique', 'clique number', 'brooks theorem', 'max degree', 'lower bound', 'upper bound'], def: 'ω(G) ≤ χ(G) ≤ Δ(G) + 1.', purpose: 'Bracket χ.', how: 'Find a big clique; greedy gives Δ + 1.', example: 'W5: ω = 3 but χ = 4.', related: 'χ', deep: '<p>Brooks: χ ≤ Δ unless G is complete or an odd cycle.</p>' },
      { term: 'Greedy colouring', alias: ['greedy', 'greedy colouring', 'first fit'], def: 'Colour vertices in some order with the smallest allowed colour.', purpose: 'Fast feasible colouring.', how: 'O(n + m).', example: 'Crown trap.', related: 'Welsh–Powell', deep: '<p>Some order always gives χ — but finding it is as hard as the problem.</p>' },
      { term: 'Welsh–Powell algorithm', alias: ['welsh powell', 'welsh-powell', 'largest degree first'], def: 'Sort by decreasing degree; assign colour 1 down the list to non-conflicting vertices, then colour 2, …', purpose: 'Better greedy order.', how: 'One pass per colour.', example: 'Exam timetable preset.', related: 'Greedy', deep: '<p>Guarantees ≤ max over i of min(dᵢ + 1, i) colours.</p>' },
      { term: 'DSatur', alias: ['dsatur', 'saturation degree'], def: 'Next colour the vertex whose neighbours already use the most distinct colours.', purpose: 'Most-constrained first.', how: 'Ties by degree.', example: 'Optimal on bipartite graphs.', related: 'Welsh–Powell', deep: '<p>Brélaz (1979).</p>' },
      { term: 'Chromatic polynomial', alias: ['chromatic polynomial', 'p(g,k)', 'deletion contraction', 'deletion-contraction'], def: 'P(G, k) = number of proper colourings using at most k colours.', purpose: 'Counts colourings; χ = smallest k with P > 0.', how: 'P(G) = P(G − e) − P(G / e).', example: 'P(K₃, k) = k(k − 1)(k − 2).', related: 'χ', deep: '<p>Coefficients alternate in sign; leading term kⁿ; coefficient of kⁿ⁻¹ is −m.</p>' },
      { term: 'Edge colouring & chromatic index', alias: ['edge colouring', 'edge coloring', 'chromatic index', 'vizing'], def: 'Colour edges so edges sharing a vertex differ; χ′(G) is the minimum.', purpose: 'Scheduling pairwise meetings / matches.', how: 'Vizing: Δ ≤ χ′ ≤ Δ + 1.', example: 'χ′(Kₙ) = n − 1 (n even), n (n odd).', related: 'Meeting scheduling', deep: '<p>Round-robin tournaments are edge colourings of Kₙ.</p>' },
      { term: 'Four colour theorem', alias: ['four colour theorem', 'four color theorem', 'planar', 'map colouring'], def: 'Every planar map can be coloured with at most four colours.', purpose: 'Bound for planar graphs.', how: 'Computer-assisted proof (1976).', example: 'Countries on a map.', related: 'Planarity', deep: '<p>Five colours is easy to prove by hand.</p>' }
    ],
    G: function () {
      const Cg = VCS.colour, G = GK.parse(presets.exams.text), W = Cg.welshPowell(G), X = Cg.chromatic(G), N = Cg.nbrs(G);
      const p5 = Cg.polyOf(GK.parse(presets.cycle.text)), pW = Cg.polyOf(GK.parse(presets.wheel.text));
      const slot = c => c + 1;
      return {
        intro: 'Exams DB, OS, SE, AI, ML, NW with clashes DB–OS, DB–SE, DB–AI, DB–ML, OS–SE, OS–NW, SE–ML, AI–ML, AI–NW, ML–NW. Find the fewest time slots.',
        steps: [
          ['Degrees and order', `<div class="calc">${W.order.map(v => `${v}:${N[v].size}`).join('  ')}  (Welsh–Powell order)</div>`],
          ['Welsh–Powell passes', `<div class="calc">${[...Array(W.k).keys()].map(c => `slot ${slot(c)}: ${W.order.filter(v => W.col[v] === c).join(', ')}`).join('\n')}</div>`],
          ['Lower bound', '<div class="calc">DB, SE, ML are pairwise clashing → triangle → at least 3 slots</div>'],
          ['Exact search', `<div class="calc">${X.tries.map(t => `k = ${t.k}: ${t.ok ? 'colouring found' : 'impossible'} (${t.nodes} trials)`).join('\n')}</div>`],
          ['Chromatic polynomials', `<div class="calc">P(C₅, k) = ${Cg.pstr(p5)}   → P(C₅, 3) = ${Cg.pval(p5, 3)}\nP(W₅, k) = ${Cg.pstr(pW)}   → P(W₅, 3) = ${Cg.pval(pW, 3)}, P(W₅, 4) = ${Cg.pval(pW, 4)}</div>`]
        ],
        result: `<p>Welsh–Powell uses <b>${W.k}</b> slots and the triangle DB–SE–ML shows ${X.k} is necessary, so χ = <b>${X.k}</b>. For the wheel, P(W₅, 3) = 0 but P(W₅, 4) = ${Cg.pval(pW, 4)}, so χ(W₅) = 4.</p>`,
        interpret: 'A heuristic gives a schedule; a matching lower bound proves it optimal. When the bounds disagree, an exact method (backtracking or the chromatic polynomial) decides.',
        tryit: ['P(K₄, k) at k = 4?', '<p>4 · 3 · 2 · 1 = <b>24</b> proper colourings.</p>']
      };
    },
    H: {
      tables: [{ title: 'Colouring heuristics', head: ['Method', 'Order', 'Guarantee', 'Cost'], rows: [['Greedy', 'Given', '≤ Δ + 1', 'O(n + m)'], ['Welsh–Powell', 'Decreasing degree', '≤ max min(dᵢ + 1, i)', 'O(n² )'], ['DSatur', 'Max saturation, dynamic', 'Optimal on bipartite, cycles, wheels', 'O(n²)'], ['Backtracking', 'Search', 'Exact χ', 'Exponential']] },
        { title: 'Chromatic numbers and polynomials', head: ['Graph', 'χ', 'P(G, k)'], rows: [['Kₙ', 'n', 'k(k − 1)…(k − n + 1)'], ['Tree, n vertices', '2 (n ≥ 2)', 'k(k − 1)ⁿ⁻¹'], ['Cₙ', '2 (even), 3 (odd)', '(k − 1)ⁿ + (−1)ⁿ(k − 1)'], ['Bipartite', '≤ 2', 'depends'], ['Planar', '≤ 4', 'depends']] }],
      choose: { options: ['Welsh–Powell', 'DSatur', 'Exact search'], questions: [['Need a quick hand-computed schedule?', [3, 2, 0], [0, 0, 1], 'Simple to apply.'], ['Graph might be bipartite or adversarially ordered?', [1, 3, 1], [0, 0, 0], 'DSatur adapts.'], ['Small graph and you must prove optimality?', [0, 0, 3], [0, 0, 0], 'Backtracking certifies χ.']] }
    },
    I: {
      adv: [['Models conflicts', 'Many scheduling problems.'], ['Fast heuristics', 'Good schedules quickly.'], ['Bounds', 'Certify optimality when they meet.'], ['Counting', 'Chromatic polynomial.']],
      dis: [['NP-hard', 'Exact χ is expensive.'], ['Order-sensitive', 'Greedy can be very poor.'], ['Polynomial blow-up', 'Deletion–contraction is exponential.']],
      lim: [['Extra constraints', 'Rooms, preferences need richer models.'], ['Weighted conflicts', 'Soft constraints.'], ['Dynamic changes', 'Re-colouring.']],
      apps: [['Timetables', 'Exams, courses.'], ['Compilers', 'Register allocation.'], ['Telecom', 'Frequency assignment.'], ['Puzzles', 'Sudoku.']]
    },
    J: {
      defs: [['Chromatic number', `The ${kw('minimum number of colours')} in a proper colouring.`], ['Chromatic polynomial', `${kw('Number of proper colourings')} with k colours.`], ['Welsh–Powell', `Greedy colouring in ${kw('decreasing degree')} order.`]],
      two: [['Give a lower bound for χ.', `<p>The size of the ${kw('largest clique')}.</p>`], ['Why can greedy be bad?', `<p>Its result ${kw('depends on the order')}.</p>`], ['State deletion–contraction.', `<p>${kw('P(G) = P(G − e) − P(G / e)')}.</p>`]],
      five: [['Schedule the six exams with Welsh–Powell and justify optimality.', '<p>Section G.</p>'], ['Find P(C₄, k) and χ(C₄).', '<p>(k − 1)⁴ + (k − 1) = k⁴ − 4k³ + 6k² − 3k; P(C₄, 2) = 2 > 0 → χ = 2.</p>']],
      ten: [['Explain graph colouring algorithms, bounds and the chromatic polynomial with a scheduling application.', '<p>Definitions → bounds → greedy and order sensitivity → Welsh–Powell → DSatur → exact search → chromatic polynomial and deletion–contraction → timetable example → conclusion.</p>']],
      numerical: [['P(K₃, k) at k = 5?', '<div class="calc">5 · 4 · 3 = <span class="hl">60</span></div>'], ['P(tree with 4 vertices, 3)?', '<div class="calc">3 · 2³ = <span class="hl">24</span></div>']],
      marks: '<ul class="mb-0"><li>Graph model: 2.</li><li>Algorithm steps: 4.</li><li>Bound / optimality: 2.</li><li>Interpretation: 2.</li></ul>',
      keywords: ['proper colouring', 'chromatic number', 'clique', 'greedy', 'Welsh–Powell', 'DSatur', 'backtracking', 'chromatic polynomial', 'deletion–contraction', 'four colour theorem']
    },
    K: [
      { t: 'num', q: 'χ(K₅)?', a: 5, tol: 0, why: 'All pairs adjacent.' },
      { t: 'num', q: 'χ of a cycle with 7 vertices?', a: 3, tol: 0, why: 'Odd cycle.' },
      { t: 'tf', q: 'True or false: greedy colouring always uses χ(G) colours.', a: false, why: 'Order-dependent.' },
      { t: 'mcq', q: 'Welsh–Powell orders vertices by…', o: ['Name', 'Decreasing degree', 'Saturation', 'Random'], a: 1, why: 'Largest degree first.', no: ['No.', null, 'DSatur.', 'No.'] },
      { t: 'fill', q: 'P(G, k) = P(G − e, k) − P(G / e, k) is called ____–contraction.', a: ['deletion'], why: 'Recurrence.' },
      { t: 'num', q: 'P(K₃, k) at k = 4?', a: 24, tol: 0, why: '4·3·2.' },
      { t: 'scn', q: 'Four exams all share students pairwise. Minimum slots?', o: ['2', '3', '4', '5'], a: 2, why: 'K₄.', no: ['No.', 'No.', null, 'Too many.'] },
      { t: 'order', q: 'Order Welsh–Powell.', o: ['Sort vertices by decreasing degree', 'Give colour 1 to the first uncoloured vertex', 'Give colour 1 to each later vertex not adjacent to a colour-1 vertex', 'Repeat with the next colour'], why: 'Algorithm.' },
      { t: 'match', q: 'Match graph and χ.', o: [['Tree (n ≥ 2)', '2'], ['Odd cycle', '3'], ['K₆', '6'], ['Wheel with odd rim', '4']], why: 'Standard results.' },
      { t: 'tf', q: 'True or false: a graph is bipartite iff it has no odd cycle.', a: true, why: 'König.' },
      { t: 'mcq', q: 'χ(G) equals the smallest k such that…', o: ['P(G, k) = 0', 'P(G, k) > 0', 'k = Δ', 'k = ω'], a: 1, why: 'At least one colouring.', no: ['No colouring.', null, 'Upper bound.', 'Lower bound.'] }
    ],
    L: { scenario: 'A friend organising exams asks how to use the fewest exam slots.', model: '<p>“Draw each exam as a dot and connect two dots if some student takes both — those can’t be at the same time. Each slot is a colour, and connected dots need different colours. Start with the exam that clashes with the most others, give it slot 1, and keep giving slot 1 to any exam that doesn’t clash with one already there; then do slot 2, and so on (that’s <b>Welsh–Powell</b>). To know you can’t do better, look for a group of exams that all clash with each other: if three all clash, you need at least three slots. When your schedule matches that bound, it’s optimal.”</p>', checklist: ['Conflict graph', 'Colour = slot', 'Largest degree first', 'Lower bound from clique', 'Optimality argument'] },
    M: {
      myths: [['χ equals the largest clique.', 'W5 has ω = 3, χ = 4.', ''], ['Greedy is optimal if you are careful.', 'Only in some order — hard to find.', ''], ['Bipartite graphs are easy for every heuristic.', 'Crown graph breaks naïve greedy.', ''], ['P(G, k) only works for trees.', 'Deletion–contraction works for any graph.', ''], ['Maps may need 5 colours.', 'Four suffice for planar maps.', '']],
      sheet: { def: 'Proper colouring; χ(G) = min colours; heuristics bound above, cliques/odd cycles below.', flow: 'conflict graph → order → smallest colour → bounds → exact', points: ['ω ≤ χ ≤ Δ + 1.', 'Welsh–Powell: degree order.', 'DSatur: saturation order.', 'P(G) = P(G − e) − P(G / e).', 'χ = min k with P > 0.'], keywords: ['chromatic number', 'Welsh–Powell', 'DSatur', 'clique', 'chromatic polynomial'], formula: 'P(Cₙ, k) = (k − 1)ⁿ + (−1)ⁿ(k − 1)' }
    }
  });
})();
