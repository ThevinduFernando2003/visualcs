/* VisualCS content — dynamic programming: optimal substructure and overlapping subproblems, the four-step method, top-down memoisation vs bottom-up tables, rod cutting, matrix-chain multiplication with its m and s tables, 0/1 knapsack, and the comparison with greedy algorithms (greedy-choice property; fractional vs 0/1 knapsack) (sections A–M). Simulation: js/viz/dynamic-programming.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const PRICES = [1, 5, 8, 9, 10, 17, 17, 20, 24, 30];
  /** Bottom-up rod cutting: r[j] best revenue, s[j] first piece. */
  function rod(p, n) { const r = [0], s = [0]; for (let j = 1; j <= n; j++) { let q = -Infinity; for (let i = 1; i <= j && i <= p.length; i++) if (p[i - 1] + r[j - i] > q) { q = p[i - 1] + r[j - i]; s[j] = i; } r[j] = q; } const cuts = []; let k = n; while (k > 0) { cuts.push(s[k]); k -= s[k]; } return { r, s, cuts, best: r[n] }; }
  /** Calls made by naive recursive CUT-ROD(n): 2ⁿ. With memoisation: calls counted. */
  function naiveCalls(n) { let c = 0; const go = m => { c++; for (let i = 1; i <= m; i++) go(m - i); }; go(n); return c; }
  function memoCalls(n) { let c = 0; const memo = {}; const go = m => { c++; if (m in memo) return memo[m]; let q = m ? -Infinity : 0; for (let i = 1; i <= m; i++) q = Math.max(q, PRICES[Math.min(i, 10) - 1] + go(m - i)); return (memo[m] = q); }; go(n); return c; }
  /** MATRIX-CHAIN-ORDER (CLRS): p = dimensions p0..pn. */
  function matrixChain(p) { const n = p.length - 1, m = [], s = []; for (let i = 1; i <= n; i++) { m[i] = []; s[i] = []; m[i][i] = 0; } const order = []; for (let l = 2; l <= n; l++) for (let i = 1; i <= n - l + 1; i++) { const j = i + l - 1; m[i][j] = Infinity; for (let k = i; k < j; k++) { const q = m[i][k] + m[k + 1][j] + p[i - 1] * p[k] * p[j]; if (q < m[i][j]) { m[i][j] = q; s[i][j] = k; } } order.push([i, j, l]); } const paren = (i, j) => i === j ? 'A' + i : '(' + paren(i, s[i][j]) + paren(s[i][j] + 1, j) + ')'; return { m, s, n, cost: m[1][n], paren: paren(1, n), order }; }
  const leftToRight = p => { let c = 0, rows = p[0]; for (let k = 1; k < p.length - 1; k++) c += rows * p[k] * p[k + 1]; return c; };
  /** 0/1 knapsack table K[i][w]; items [{w, v}]. */
  function knapsack(items, W) { const n = items.length, K = Array.from({ length: n + 1 }, () => Array(W + 1).fill(0)); for (let i = 1; i <= n; i++) for (let w = 0; w <= W; w++) { K[i][w] = K[i - 1][w]; if (items[i - 1].w <= w) K[i][w] = Math.max(K[i][w], K[i - 1][w - items[i - 1].w] + items[i - 1].v); } const take = []; let w = W; for (let i = n; i > 0; i--) if (K[i][w] !== K[i - 1][w]) { take.unshift(i); w -= items[i - 1].w; } return { K, best: K[n][W], take }; }
  /** Greedy by value/weight: 0/1 version and fractional version. */
  function greedy(items, W) { const idx = items.map((it, i) => i).sort((a, b) => items[b].v / items[b].w - items[a].v / items[a].w); let w = 0, v = 0, fv = 0, fw = 0; const take = []; idx.forEach(i => { if (w + items[i].w <= W) { w += items[i].w; v += items[i].v; take.push(i + 1); } }); idx.forEach(i => { const room = W - fw; if (room <= 0) return; const t = Math.min(room, items[i].w); fw += t; fv += items[i].v * t / items[i].w; }); return { v, take, frac: fv }; }
  const ITEMS = [{ w: 10, v: 60 }, { w: 20, v: 100 }, { w: 30, v: 120 }];
  const CHAIN = [30, 35, 15, 5, 10, 20, 25];
  VCS.dp = { PRICES, rod, naiveCalls, memoCalls, matrixChain, leftToRight, knapsack, greedy, ITEMS, CHAIN };

  VCS.defineTopic('dynamic-programming', {
    tagline: '<b>Dynamic programming</b> solves an optimisation problem by solving each <b>overlapping subproblem once</b> and storing the answer in a table. It needs <b>optimal substructure</b>; it turns 2ⁿ recursive calls for rod cutting into n²/2 steps and finds the best way to multiply a chain of matrices.',
    A: {
      what: 'Dynamic programming is typically applied to optimisation problems: we need a solution with an optimal (minimum or maximum) value. Like divide-and-conquer it combines solutions to subproblems, but divide-and-conquer partitions a problem into independent subproblems, while dynamic programming applies when subproblems are not independent — they share sub-subproblems. A divide-and-conquer approach would solve the common pieces again and again; dynamic programming solves every sub-subproblem only once and stores its answer for reuse. (“Programming” means a tabular method, not writing code.) A dynamic-programming solution follows four steps: (1) characterise the structure of an optimal solution; (2) recursively define the value of an optimal solution; (3) compute that value, typically bottom-up; (4) construct an optimal solution from the computed information (omit this if only the value is needed). Two properties are required. Optimal substructure: an optimal solution contains within it optimal solutions to subproblems (this can also mean a greedy strategy applies). Overlapping subproblems: the space of distinct subproblems is small, so the same subproblems recur. There are two equivalent implementations with the same asymptotic time. Top-down with memoisation: write the natural recursion, but save each subproblem’s result in a table and check the table first. Bottom-up: order subproblems by size and solve the smallest first, filling a table — usually less overhead because there is no recursion. Rod cutting: given a rod of length n and prices pᵢ for pieces of length i, cut it to maximise revenue. There are 2ⁿ⁻¹ ways to cut; the recurrence rₙ = max over 1 ≤ i ≤ n of (pᵢ + rₙ₋ᵢ) cuts a first piece of length i and solves the remainder optimally. Naive recursion makes 2ⁿ calls because it re-solves the same lengths; memoised or bottom-up it takes Θ(n²). With the classic prices 1, 5, 8, 9, 10, 17, 17, 20, 24, 30, a rod of length 4 earns 10 as 2 + 2 and length 7 earns 18 as 1 + 6 (or 2 + 2 + 3). Matrix-chain multiplication: multiplying a p×q by a q×r matrix costs pqr scalar multiplications; the product A₁A₂…Aₙ can be parenthesised in exponentially many ways (Catalan numbers), with very different costs. If the optimal parenthesisation of Aᵢ…Aⱼ splits between Aₖ and Aₖ₊₁, both halves must be optimal, giving m[i, j] = 0 if i = j and min over i ≤ k < j of m[i, k] + m[k + 1, j] + pᵢ₋₁pₖpⱼ otherwise, with s[i, j] recording the best k. MATRIX-CHAIN-ORDER fills the table for chain lengths l = 2, 3, …, n in Θ(n³) time and Θ(n²) space; PRINT-OPTIMAL-PARENS reads s. For dimensions 30×35, 35×15, 15×5, 5×10, 10×20, 20×25 the minimum is 15 125 multiplications with ((A₁(A₂A₃))((A₄A₅)A₆)), against 40 500 for left-to-right. Greedy algorithms make the choice that looks best now and never reconsider; they need the greedy-choice property (a globally optimal solution can be reached by a locally optimal choice) as well as optimal substructure. The knapsack problem shows the difference. In the fractional knapsack you may take parts of items, and taking items in order of value per weight is optimal. In the 0/1 knapsack each item is taken whole or not at all and greedy fails: with capacity 50 and items (10 kg, 60), (20 kg, 100), (30 kg, 120), greedy by ratio takes items 1 and 2 for 160, but the optimum is items 2 and 3 for 220 (fractional greedy gets 240). Dynamic programming solves 0/1 knapsack with K[i][w] = max(K[i−1][w], vᵢ + K[i−1][w − wᵢ]) in Θ(nW) time — pseudo-polynomial, since W can be exponential in its number of digits.',
      why: 'Dynamic programming turns exponential searches into polynomial table-filling and underlies sequence alignment, shortest paths, parsing, speech recognition and reinforcement learning.',
      problem: 'Find an optimal solution when the problem decomposes into overlapping subproblems with optimal substructure.',
      where: 'Bioinformatics (sequence alignment), spell checkers (edit distance), Floyd–Warshall and Bellman–Ford, CYK parsing, Viterbi decoding, query optimisers (join order), resource allocation.',
      happens: 'Define subproblems → write the recurrence → fill a table smallest-first (or memoise) → trace back the choices.',
      model: '<b>Climbing stairs with a notebook:</b> to know the cheapest way to reach step 10 you need the cheapest ways to steps 9 and 8 — write each answer down once instead of re-walking every route.',
      outcomes: ['Recognise optimal substructure and overlapping subproblems.', 'Apply the four-step method.', 'Implement memoised and bottom-up solutions.', 'Solve rod cutting, matrix-chain and 0/1 knapsack.', 'Explain when greedy works and when it fails.']
    },
    B: {
      title: 'Same matrices, 2.7× the work',
      story: 'A graphics pipeline multiplies six matrices of sizes 30×35, 35×15, 15×5, 5×10, 10×20 and 20×25. Done left to right it costs 40 500 scalar multiplications. A dynamic-programming table of 15 entries, filled for chains of length 2, then 3, up to 6, finds the split ((A₁(A₂A₃))((A₄A₅)A₆)) costing 15 125 — the same product with 2.7 times less work. Trying all 42 parenthesisations would also work for six matrices, but for 20 there are 1.77 billion; the table needs only 190 entries.',
      life: [['🪜', 'Stairs with a notebook', 'Store sub-answers.'], ['🪵', 'Cutting timber to sell', 'Rod cutting.'], ['🎒', 'Packing a backpack', '0/1 knapsack.'], ['🗺️', 'Best route via waypoints', 'Shortest paths.'], ['✍️', 'Spell-check suggestions', 'Edit distance.']],
      tech: [['Sequence alignment', 'Needleman–Wunsch', ''], ['Floyd–Warshall', 'All-pairs paths', ''], ['Viterbi', 'HMM decoding', ''], ['Query optimisers', 'Join order', '']],
      map: [['Notebook', 'Table / memo', ''], ['Sub-route', 'Subproblem', ''], ['Best of options', 'Recurrence max/min', ''], ['Retracing', 'Reconstruct solution', '']],
      reality: 'The term was coined by Richard Bellman in the 1950s; he chose “programming” in the sense of planning, and “dynamic” partly because it sounded impressive.'
    },
    C: {
      intro: 'A recurrence over subproblems, evaluated once each.',
      math: `<div class="formula">rₙ = max₁≤ᵢ≤ₙ (pᵢ + rₙ₋ᵢ) &nbsp;·&nbsp; m[i, j] = minᵢ≤ₖ<ⱼ (m[i, k] + m[k+1, j] + pᵢ₋₁pₖpⱼ) &nbsp;·&nbsp; K[i][w] = max(K[i−1][w], vᵢ + K[i−1][w−wᵢ])</div>
        <div class="formula">rod: Θ(n²) vs 2ⁿ naive · matrix chain: Θ(n³) time, Θ(n²) space · knapsack: Θ(nW)</div>`,
      diagram: {
        w: 1100, h: 200, title: 'The four steps of dynamic programming', desc: 'From structure to recurrence to table to solution.',
        nodes: [['a', 10, 70, 200, 60, '1. Structure', 'optimal substructure', 'blue'], ['b', 260, 70, 200, 60, '2. Recurrence', 'value of optimum', 'purple'], ['c', 510, 10, 220, 56, '3a. Bottom-up', 'smallest first', 'green'], ['d', 510, 134, 220, 56, '3b. Memoise', 'top-down + table', 'green'], ['e', 790, 70, 290, 60, '4. Reconstruct', 'follow stored choices', 'amber']],
        edges: [['a', 'b', ''], ['b', 'c', ''], ['b', 'd', ''], ['c', 'e', ''], ['d', 'e', '']]
      },
      legend: [['blue', 'Analyse'], ['purple', 'Recurrence'], ['green', 'Compute'], ['amber', 'Solution']]
    },
    D: {
      intro: 'Fill the rod-cutting array, then the matrix-chain table diagonal by diagonal, then the knapsack table; change the capacity to see the optimum shift.',
      whatif: 'Set the knapsack capacity to 30: does greedy by value per kilogram still lose?',
      reality: 'Real DP solvers compress tables to one or two rows when only the value is needed.'
    },
    E: [
      ['Idea', 'Overlapping subproblems.', 'Solve once, store.', 'vs divide & conquer', 'Problem', 'Table', 'Steps.'],
      ['Four steps', 'Structure, recurrence, compute, build.', 'Method.', 'Memo vs bottom-up', 'Problem', 'Solution', 'Rod.'],
      ['Rod cutting', 'rₙ = max(pᵢ + rₙ₋ᵢ).', '2ⁿ → n².', 'Prices', 'n', 'Revenue', 'Matrices.'],
      ['Matrix chain', 'm[i, j] by split k.', 'Θ(n³).', 's table', 'Dimensions', 'Parens', 'Greedy.'],
      ['Greedy vs DP', 'Greedy-choice property.', 'When greedy works.', 'Fractional knapsack', 'Items', 'Choice', 'Knapsack.'],
      ['0/1 knapsack', 'K[i][w].', 'Θ(nW).', 'Pseudo-polynomial', 'Items, W', 'Best value', 'Done.']
    ],
    F: [
      { term: 'Dynamic programming', alias: ['dynamic programming', 'dp', 'tabulation'], def: 'Solving overlapping subproblems once each and storing their answers to build an optimal solution.', purpose: 'Avoid recomputation.', how: 'Recurrence + table.', example: 'Rod cutting.', related: 'Memoisation', deep: '<p>Bellman, 1950s.</p>' },
      { term: 'Optimal substructure', alias: ['optimal substructure'], def: 'An optimal solution contains optimal solutions to its subproblems.', purpose: 'Makes a recurrence valid.', how: 'Cut-and-paste argument.', example: 'Halves of an optimal chain split.', related: 'Greedy', deep: '<p>Longest simple path lacks it.</p>' },
      { term: 'Overlapping subproblems', alias: ['overlapping subproblems'], def: 'The recursion revisits the same small set of subproblems.', purpose: 'Makes tables pay off.', how: 'Count distinct subproblems.', example: 'CUT-ROD(2) called many times.', related: 'Memoisation', deep: '<p>Merge sort lacks it.</p>' },
      { term: 'Memoisation', alias: ['memoisation', 'memoization', 'top-down', 'bottom-up'], def: 'Recursive solution that caches each subproblem result.', purpose: 'Top-down DP.', how: 'Check table, else compute and store.', example: 'Memoised CUT-ROD.', related: 'Bottom-up', deep: '<p>Same asymptotics as bottom-up.</p>' },
      { term: 'Matrix-chain multiplication', alias: ['matrix-chain multiplication', 'matrix chain', 'parenthesization', 'parenthesisation'], def: 'Choose the parenthesisation of A₁…Aₙ minimising scalar multiplications.', purpose: 'Classic DP.', how: 'm and s tables by chain length.', example: '15 125 vs 40 500.', related: 'Catalan numbers', deep: '<p>Θ(n³).</p>' },
      { term: 'Greedy-choice property', alias: ['greedy-choice property', 'greedy', 'greedy algorithm'], def: 'A global optimum can be reached by making locally optimal choices.', purpose: 'When greedy works.', how: 'Exchange argument.', example: 'Fractional knapsack.', related: 'Optimal substructure', deep: '<p>Fails for 0/1 knapsack.</p>' },
      { term: '0/1 knapsack', alias: ['0/1 knapsack', 'knapsack', 'knapsack problem', 'fractional knapsack'], def: 'Choose whole items under a weight limit to maximise value.', purpose: 'DP vs greedy.', how: 'K[i][w].', example: 'W = 50: 220.', related: 'Pseudo-polynomial', deep: '<p>NP-hard in general.</p>' }
    ],
    G: function () {
      const D = VCS.dp, R = D.rod(D.PRICES, 10), M = D.matrixChain(D.CHAIN), L = D.leftToRight(D.CHAIN), Kn = D.knapsack(D.ITEMS, 50), G = D.greedy(D.ITEMS, 50);
      return {
        intro: 'Rod cutting, the CLRS matrix chain and the knapsack counter-example.',
        steps: [
          ['Rod revenues r₁…r₁₀', `<div class="calc">${R.r.slice(1).join(', ')} · r₇ cuts ${D.rod(D.PRICES, 7).cuts.join(' + ')}</div>`],
          ['Calls for n = 10', `<div class="calc">naive ${D.naiveCalls(10)} · memoised ${D.memoCalls(10)}</div>`],
          ['Matrix chain', `<div class="calc">m[1,6] = ${M.cost} · ${M.paren} · left-to-right ${L} · m[2,5] = ${M.m[2][5]}</div>`],
          ['0/1 knapsack W = 50', `<div class="calc">DP: items ${Kn.take.join(', ')} → ${Kn.best} · greedy by ratio: items ${G.take.join(', ')} → ${G.v}</div>`],
          ['Fractional knapsack', `<div class="calc">greedy by ratio → ${G.frac}</div>`]
        ],
        result: `<p>Optimal chain cost ${M.cost} (${(L / M.cost).toFixed(1)}× cheaper); knapsack ${Kn.best} vs greedy ${G.v}.</p>`,
        interpret: 'DP explores every split once; greedy commits early and can miss the optimum.',
        tryit: ['Best revenue for a rod of length 4?', `<div class="calc">2 + 2 → <span class="hl">${R.r[4]}</span></div>`],
        verify: { r: R.r, cuts7: D.rod(D.PRICES, 7).cuts, naive: D.naiveCalls(10), memo: D.memoCalls(10), cost: M.cost, paren: M.paren, L, m25: M.m[2][5], kb: Kn.best, kt: Kn.take, gv: G.v, gf: G.frac }
      };
    },
    H: {
      tables: [
        { title: 'Dynamic programming vs divide-and-conquer vs greedy', head: ['', 'Divide & conquer', 'Dynamic programming', 'Greedy'], rows: [['Subproblems', 'Independent', 'Overlapping', 'One after the choice'], ['Choice', '—', 'Try all, keep best', 'Best-looking now'], ['Needs', '—', 'Optimal substructure', '+ greedy-choice property'], ['Example', 'Merge sort', 'Matrix chain', 'Fractional knapsack']] },
        { title: 'Classic problems', head: ['Problem', 'Recurrence', 'Time'], rows: [['Rod cutting', 'max(pᵢ + rₙ₋ᵢ)', 'Θ(n²)'], ['Matrix chain', 'min(m[i,k] + m[k+1,j] + pᵢ₋₁pₖpⱼ)', 'Θ(n³)'], ['0/1 knapsack', 'max(K[i−1][w], vᵢ + K[i−1][w−wᵢ])', 'Θ(nW)'], ['LCS', 'c[i−1,j−1]+1 or max', 'Θ(mn)']] }
      ],
      choose: { options: ['Dynamic programming', 'Greedy', 'Divide & conquer'], questions: [['0/1 knapsack with small integer weights', [3, 0, 1], [1, 0, 0], 'Table.'], ['Fractional knapsack', [1, 3, 0], [0, 1, 0], 'Ratio order.'], ['Sorting an array', [0, 0, 3], [0, 0, 1], 'Independent halves.']] }
    },
    I: {
      adv: [['Exponential → polynomial', 'Each subproblem once.'], ['Exact optimum', 'Not heuristic.'], ['Systematic', 'Four steps.'], ['Reconstructible', 'Store choices.']],
      dis: [['Memory', 'Tables can be large.'], ['Needs structure', 'Optimal substructure required.'], ['Pseudo-polynomial', 'Knapsack Θ(nW).']],
      lim: [['State explosion', 'Many dimensions.'], ['Designing subproblems', 'Creative step.'], ['Not for every problem', 'Longest simple path.']],
      apps: [['Bioinformatics', ''], ['Shortest paths', ''], ['Parsing and NLP', ''], ['Resource allocation', '']]
    },
    J: {
      defs: [['Dynamic programming', `Solving ${kw('overlapping subproblems')} once each, storing results in a ${kw('table')}.`], ['Optimal substructure', `An optimal solution contains ${kw('optimal sub-solutions')}.`], ['Memoisation', `${kw('Top-down')} recursion with a cache of results.`]],
      two: [['Two properties needed for DP?', `<p>${kw('Optimal substructure')} and ${kw('overlapping subproblems')}.</p>`], ['Memoised vs bottom-up?', '<p>Same asymptotics; bottom-up avoids recursion.</p>'], ['Why does greedy fail on 0/1 knapsack?', '<p>No greedy-choice property.</p>']],
      five: [['Give the matrix-chain recurrence and fill a small table.', '<p>m and s tables.</p>'], ['Solve rod cutting for n = 4.', '<p>r₄ = 10, 2 + 2.</p>']],
      ten: [['Explain dynamic programming with matrix-chain multiplication and compare with greedy using knapsack.', '<p>Full answer.</p>']],
      numerical: [['Cost of multiplying 10×100 by 100×5?', '<div class="calc"><span class="hl">5000</span></div>'], ['Matrix chain 10×100, 100×5, 5×50: optimal cost?', '<div class="calc">((A₁A₂)A₃): 5000 + 2500 = <span class="hl">7500</span></div>']],
      marks: '<ul class="mb-0"><li>Concept and properties: 3.</li><li>Recurrence and table: 4.</li><li>Greedy comparison: 3.</li></ul>',
      keywords: ['dynamic programming', 'optimal substructure', 'overlapping subproblems', 'memoisation', 'bottom-up', 'recurrence', 'rod cutting', 'matrix-chain', 'parenthesisation', 's table', 'greedy-choice property', 'fractional knapsack', '0/1 knapsack', 'pseudo-polynomial']
    },
    K: [
      { t: 'mcq', q: 'Dynamic programming applies when subproblems are…', o: ['Overlapping', 'Independent', 'Random', 'Unbounded'], a: 0, why: 'Shared sub-subproblems.', no: [null, 'Divide & conquer.', 'No.', 'No.'] },
      { t: 'num', q: 'Best revenue for a rod of length 4 with prices 1, 5, 8, 9?', a: 10, tol: 0, why: '5 + 5.' },
      { t: 'num', q: 'Scalar multiplications to multiply a 30×35 by a 35×15 matrix?', a: 15750, tol: 0, why: 'pqr.' },
      { t: 'tf', q: 'True or false: greedy by value per weight is optimal for the 0/1 knapsack.', a: false, why: 'Fractional only.' },
      { t: 'mcq', q: 'Time complexity of MATRIX-CHAIN-ORDER?', o: ['Θ(n³)', 'Θ(n²)', 'Θ(2ⁿ)', 'Θ(n lg n)'], a: 0, why: 'n² entries × n splits.', no: [null, 'Space.', 'Brute force.', 'No.'] },
      { t: 'order', q: 'Order the four steps of dynamic programming.', o: ['Characterise optimal structure', 'Define the value recursively', 'Compute values bottom-up', 'Construct an optimal solution'], why: 'CLRS.' },
      { t: 'match', q: 'Match the problem to its best method.', o: [['0/1 knapsack', 'Dynamic programming'], ['Fractional knapsack', 'Greedy'], ['Merge sort', 'Divide & conquer'], ['Naive CUT-ROD', 'Exponential recursion']], why: 'Methods.' },
      { t: 'fill', q: 'Top-down DP that caches subproblem results is called ____.', a: ['memoisation', 'memoization'], why: 'Memo.' },
      { t: 'scn', q: 'W = 50, items (10, 60), (20, 100), (30, 120). Greedy by ratio earns 160. The optimum is…', o: ['220', '160', '240', '280'], a: 0, why: 'Items 2 + 3.', no: [null, 'Greedy.', 'Fractional.', 'Too heavy.'] },
      { t: 'num', q: 'How many calls does naive recursive CUT-ROD(n) make for n = 5 (including the first)?', a: 32, tol: 0, why: '2ⁿ.' }
    ],
    L: { scenario: 'Explain dynamic programming and contrast it with greedy algorithms.', model: '<p>“<b>Dynamic programming</b> solves optimisation problems whose subproblems <b>overlap</b>: each is solved once and stored. It needs <b>optimal substructure</b>. The four steps: characterise the structure, define the value recursively, compute bottom-up (or <b>memoise</b> top-down), and reconstruct the solution. <b>Rod cutting</b> uses rₙ = max(pᵢ + rₙ₋ᵢ), cutting 2ⁿ naive calls to Θ(n²). <b>Matrix-chain</b> multiplication fills m[i, j] = min(m[i, k] + m[k+1, j] + pᵢ₋₁pₖpⱼ) by chain length in Θ(n³); for the CLRS chain the optimum is 15 125 with ((A₁(A₂A₃))((A₄A₅)A₆)). <b>Greedy</b> algorithms also need the <b>greedy-choice property</b>: fractional knapsack is solved by value per weight, but for <b>0/1 knapsack</b> greedy gets 160 where DP’s K[i][w] table finds 220.”</p>', checklist: ['Optimisation', 'Overlapping subproblems', 'Optimal substructure', 'Four steps', 'Memoisation vs bottom-up', 'Rod cutting', 'Matrix chain', 'm and s tables', 'Θ(n³)', 'Greedy-choice', 'Fractional vs 0/1', 'Knapsack DP'] },
    M: {
      myths: [['DP means writing code dynamically.', '“Programming” = tables.', ''], ['Memoisation is slower asymptotically.', 'Same bounds.', ''], ['Greedy works whenever DP does.', 'Needs greedy-choice.', ''], ['Knapsack DP is polynomial.', 'Pseudo-polynomial.', ''], ['Any recursion benefits from DP.', 'Only overlapping ones.', '']],
      sheet: { def: 'Solve overlapping subproblems once; store in a table.', flow: 'structure → recurrence → table (bottom-up/memo) → reconstruct', points: ['Optimal substructure.', 'Overlapping subproblems.', 'Rod Θ(n²).', 'Matrix chain Θ(n³).', 'Knapsack Θ(nW).'], keywords: ['DP', 'memoisation', 'matrix chain', 'knapsack'], formula: 'm[i,j] = min(m[i,k] + m[k+1,j] + pᵢ₋₁pₖpⱼ)' }
    }
  });
})();
