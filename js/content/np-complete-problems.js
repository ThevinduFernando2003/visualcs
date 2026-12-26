/* VisualCS content — the NP-complete family: Karp’s reduction tree, 3-SAT → Subset Sum with digit columns, the pseudo-polynomial subset-sum DP, weak versus strong NP-completeness, and the Hamiltonian cycle, 3-colouring, TSP, knapsack, partition and bin-packing relatives (sections A–M). Simulation: js/viz/np-complete-problems.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('np-complete-problems', {
    tagline: 'Starting from SAT, a <b>tree of reductions</b> shows that thousands of problems are NP-complete: clique, vertex cover, Hamiltonian cycle, 3-colouring, <b>subset sum</b>, knapsack, partition, TSP. A 3-SAT formula becomes a list of decimal numbers whose <b>digit columns</b> encode variables and clauses. Yet subset sum has an O(n·T) <b>dynamic program</b>. That is only <b>pseudo-polynomial</b>: T can be exponential in the number of bits.',
    A: {
      what: '<p><b>Karp’s tree (1972).</b> From SAT:</p><ul><li>SAT → <b>3-SAT</b>.</li><li>3-SAT → <b>independent set</b> → <b>vertex cover</b> and <b>clique</b>.</li><li>Vertex cover → <b>set cover</b> and → <b>Hamiltonian cycle</b> → <b>TSP</b> (decision version).</li><li>3-SAT → <b>3-colouring</b>.</li><li>3-SAT → <b>subset sum</b> → <b>knapsack</b> and <b>partition</b> → <b>bin packing</b>.</li></ul><p>Each arrow is a polynomial reduction, so every problem in the tree is NP-hard. Each also has an easy certificate, so each is NP-complete.</p><p><b>3-SAT ≤<sub>p</sub> Subset Sum.</b> For n variables and k clauses, write numbers with n + k decimal digits:</p><ul><li>For each variable x<sub>i</sub> make <b>y<sub>i</sub></b> (x<sub>i</sub> true) and <b>z<sub>i</sub></b> (x<sub>i</sub> false). Both have a 1 in variable digit i. y<sub>i</sub> also has a 1 in clause digit j for every clause containing x<sub>i</sub>; z<sub>i</sub> has one for every clause containing ¬x<sub>i</sub>.</li><li>For each clause j add two <b>slack</b> numbers g<sub>j</sub> and h<sub>j</sub>, each with a 1 in clause digit j only.</li><li>The <b>target</b> T is 1 in every variable digit and 3 in every clause digit.</li><li>No column sum exceeds 5, so there are never carries.</li></ul><p>Why it works:</p><ul><li>Each variable digit forces exactly one of y<sub>i</sub>, z<sub>i</sub>, which is an assignment.</li><li>A clause digit reaches 3 only if the chosen literals give it at least 1, because the slacks add at most 2.</li><li>So T is reachable iff φ is satisfiable.</li></ul><p>For φ = (x1 ∨ ¬x2 ∨ x3)(¬x1 ∨ x2 ∨ x3)(x1 ∨ x2 ∨ ¬x3)(¬x1 ∨ ¬x2 ∨ ¬x3) this gives 14 seven-digit numbers and T = 1113333.</p><p><b>Pseudo-polynomial time.</b> Subset sum with integers x₁…x<sub>n</sub> and target T has a DP: R[i][s] = R[i−1][s] ∨ R[i−1][s − x<sub>i</sub>], filling (n + 1)(T + 1) cells in <b>O(nT)</b> time.</p><ul><li>This is polynomial in the <b>value</b> T but exponential in its <b>length</b> log T. Doubling the number of digits of T squares the table.</li><li>Problems with such algorithms are <b>weakly NP-complete</b> (subset sum, knapsack, partition).</li><li>Problems that stay NP-complete even when all numbers are bounded by a polynomial in n are <b>strongly NP-complete</b> (3-partition, bin packing, TSP). These have no pseudo-polynomial algorithm unless P = NP.</li></ul><p>Example: {5, 8, 3, 11, 6} with T = 17 needs a 6 × 18 table; tracing back picks 8 + 3 + 6.</p><p><b>Other members:</b></p><ul><li><b>Hamiltonian cycle</b>: visit every vertex exactly once.</li><li><b>TSP</b>: a tour of cost ≤ L. Hamiltonian cycle reduces to it with weights 1 for edges and 2 for non-edges, and L = n.</li><li><b>3-colouring</b>: reduced from 3-SAT with a palette triangle and OR-gadgets. 2-colouring is in P (bipartite test).</li></ul>',
      why: 'Recognising a problem as a disguised member of this family — packing, covering, routing, colouring, partitioning — immediately tells you which algorithms and approximation results already exist.',
      problem: 'Map out which problems are NP-complete and how they connect, and understand when numeric problems become practical anyway.',
      where: 'Budget selection (knapsack), load balancing (partition, bin packing), timetabling (colouring), delivery routing (TSP), DNA sequencing (Hamiltonian path), cryptography (knapsack cryptosystems, now broken).',
      happens: 'Spot the problem’s family → reduce from its relative to prove hardness → check whether numbers are small (pseudo-polynomial DP) → otherwise approximate or search.',
      model: '<b>A family tree:</b> SAT is the ancestor; every child problem inherits “hardness” from its parent through a reduction. Some children (subset sum) have a weak spot: if their numbers are small, a table solves them quickly.',
      outcomes: ['Sketch Karp’s reduction tree.', 'Build the 3-SAT → subset-sum digit table.', 'Explain why the digit columns never carry.', 'Run the subset-sum DP and trace back a solution.', 'Distinguish pseudo-polynomial from polynomial time.', 'Classify problems as weakly or strongly NP-complete.']
    },
    B: {
      title: 'The grant that had to be spent exactly',
      story: 'A research group had a grant of exactly 1 700 units to spend on equipment from a list of 30 items, and the funder required the total to match. Trying all 2³⁰ combinations was out. Because the amounts were whole units and the target small, a table of “can I reach s using the first i items?” with 30 × 1 701 cells answered in milliseconds and traced back the purchase list. When a colleague asked to do the same with prices in hundredths of a cent, the table grew a million-fold, which is what pseudo-polynomial means.',
      life: [['💰', 'Spend exactly a budget', 'Subset sum.'], ['🎒', 'Pack the most value', 'Knapsack.'], ['⚖️', 'Split loot equally', 'Partition.'], ['📦', 'Fewest boxes', 'Bin packing.'], ['🗺️', 'Shortest round trip', 'TSP.']],
      tech: [['Capital budgeting', 'Knapsack', ''], ['Cloud scheduling', 'Bin packing', ''], ['Register allocation', 'Colouring', ''], ['Genome assembly', 'Hamiltonian/Eulerian paths', '']],
      map: [['Family tree', 'Reduction tree', ''], ['Digit columns', 'Variables and clauses', ''], ['Small numbers', 'Pseudo-polynomial DP', ''], ['Numbers with many digits', 'Exponential table', '']],
      reality: 'A standard 1979 catalogue already listed over 300 NP-complete problems; the list now runs to thousands.'
    },
    C: {
      intro: 'Digits for the reduction, cells for the DP.',
      math: `<div class="formula">y_i = 10^{n+k−i} + Σ_{j: x_i ∈ C_j} 10^{k−j} · z_i likewise for ¬x_i · g_j = h_j = 10^{k−j}</div>
        <div class="formula">T = 1…1 (n digits) 3…3 (k digits) · column sums ≤ 5 ⇒ no carries</div>
        <div class="formula">R[i][s] = R[i−1][s] ∨ R[i−1][s − x_i] · time O(nT) = O(n·2^{log T})</div>`,
      diagram: {
        w: 1100, h: 230, title: 'Weak vs strong NP-completeness', desc: 'What happens when numbers are small.',
        nodes: [['n', 10, 85, 200, 60, 'Numeric NPC problem', '', 'slate'], ['w', 300, 10, 300, 70, 'Weakly NPC', 'subset sum, knapsack, partition', 'amber'], ['s', 300, 150, 300, 70, 'Strongly NPC', '3-partition, bin packing, TSP', 'red'], ['d', 690, 10, 400, 70, 'Pseudo-polynomial DP O(nT)', 'fast when T is small', 'green'], ['h', 690, 150, 400, 70, 'Hard even with small numbers', 'unless P = NP', 'purple']],
        edges: [['n', 'w', ''], ['n', 's', ''], ['w', 'd', ''], ['s', 'h', '']]
      },
      legend: [['amber', 'Weak'], ['red', 'Strong'], ['green', 'Practical DP'], ['purple', 'No DP']]
    },
    D: {
      intro: 'Walk Karp’s tree from SAT down to TSP and bin packing. Turn a 3-SAT formula into 14 seven-digit numbers row by row, choose rows for a satisfying assignment, and add the columns to hit T = 1113333 with no carries. Then fill the subset-sum DP table for {5, 8, 3, 11, 6} cell by cell, trace back a solution, and plot table size against the number of digits of T. The slider sets the DP target.',
      whatif: 'Set the target to 2. The table says no; which row would have to contain a 2 for the answer to be yes?',
      reality: 'Knapsack has a fully polynomial-time approximation scheme (FPTAS) by rounding values; strongly NP-complete problems cannot have one unless P = NP.'
    },
    E: [
      ['Karp tree', 'Reductions from SAT.', 'Map the family.', '21 problems in 1972', 'SAT', 'NPC problems', 'Numbers.'],
      ['Digit encoding', '3-SAT → subset sum rows.', 'Numeric hardness.', '14 rows, 7 digits', 'φ', 'Numbers, T', 'Check.'],
      ['Column check', 'Assignment → subset hits T.', 'Correctness.', 'sum = 1113333', 'Assignment', 'Subset', 'DP.'],
      ['DP table', 'R[i][s] fill.', 'Solve small T.', '6 × 18 cells', 'Items, T', 'Table', 'Trace.'],
      ['Traceback', 'Recover items.', 'Certificate.', '8 + 3 + 6', 'Table', 'Subset', 'Scale.'],
      ['Pseudo-polynomial', 'O(nT) vs bits of T.', 'Weak vs strong.', '+1 digit → ×10 cells', 'log T', 'Cells', 'Approximation.']
    ],
    F: [
      { term: 'Subset sum', alias: ['subset sum', 'subset-sum'], def: 'Is there a subset of integers summing to T?', purpose: 'Canonical numeric NPC problem.', how: 'Reduce from 3-SAT with digit columns.', example: '{5, 8, 3, 11, 6}, T = 17.', related: 'Knapsack', deep: '<p>Weakly NP-complete.</p>' },
      { term: 'Knapsack', alias: ['knapsack', '0/1 knapsack'], def: 'Maximise value within a weight limit.', purpose: 'Budgeted selection.', how: 'DP O(nW); FPTAS.', example: 'Capital budgeting.', related: 'Subset sum', deep: '<p>Subset sum = knapsack with value = weight.</p>' },
      { term: 'Pseudo-polynomial time', alias: ['pseudo-polynomial', 'pseudopolynomial', 'pseudo polynomial'], def: 'Polynomial in the numeric value, not in its bit length.', purpose: 'Explain why some NPC problems are easy in practice.', how: 'O(nT) with T up to 2^{bits}.', example: 'Subset-sum DP.', related: 'Weakly NP-complete', deep: '<p>Unary encoding would make it polynomial.</p>' },
      { term: 'Weakly NP-complete', alias: ['weakly np-complete', 'weak np-completeness'], def: 'NPC but solvable in pseudo-polynomial time.', purpose: 'Classify numeric problems.', how: 'Exhibit a DP.', example: 'Partition.', related: 'Strongly NP-complete', deep: '<p>Hardness relies on large numbers.</p>' },
      { term: 'Strongly NP-complete', alias: ['strongly np-complete', 'strong np-completeness'], def: 'NPC even with numbers polynomial in n.', purpose: 'Rule out pseudo-polynomial algorithms.', how: 'Reduce with small numbers.', example: 'Bin packing, 3-partition, TSP.', related: 'Weakly NP-complete', deep: '<p>No FPTAS unless P = NP.</p>' },
      { term: 'Hamiltonian cycle', alias: ['hamiltonian cycle', 'hamiltonian path', 'ham cycle'], def: 'A cycle visiting every vertex once.', purpose: 'Routing hardness.', how: 'Reduced from vertex cover.', example: 'Feeds TSP.', related: 'TSP', deep: '<p>Euler tours (every edge once) are in P.</p>' },
      { term: '3-colouring', alias: ['3-colouring', '3-coloring', 'graph colouring', 'k-colouring'], def: 'Colour vertices with 3 colours, neighbours differ.', purpose: 'Scheduling/allocation hardness.', how: 'Reduce from 3-SAT with gadgets.', example: 'Exam timetabling.', related: 'Karp tree', deep: '<p>2-colouring is bipartiteness, in P.</p>' }
    ],
    G: function () {
      const X = VCS.cx, F = X.RED_F, R = X.sat2subset(F, 3), a = X.bruteSAT(F, 3).first, pick = X.subsetFromAsg(F, 3, R, a), sum = pick.reduce((s, i) => s + R.rows[i].v, 0), dp = X.subsetDP(X.SS, X.SS_T);
      const colMax = R.td.map((_, c) => R.rows.reduce((s, r) => s + r.d[c], 0));
      return {
        intro: `φ = ${X.cnfStr(F)}; items {${X.SS.join(', ')}}, T = ${X.SS_T}.`,
        steps: [
          ['Rows', `<div class="calc">${R.rows.map(r => `${r.name} = ${r.d.join('')}`).join(' · ')}<br>T = ${R.target}</div>`],
          ['No carries', `<div class="calc">column totals over all rows: ${colMax.join(', ')} (all ≤ 9)</div>`],
          ['Assignment → subset', `<div class="calc">a = (${[1, 2, 3].map(i => a[i] ? 'T' : 'F').join(', ')}) → ${pick.map(i => R.rows[i].name).join(' + ')} = ${sum}</div>`],
          ['DP', `<div class="calc">${dp.cells} cells; R[5][17] = ${dp.ok} → items ${dp.pick.map(i => X.SS[i]).join(' + ')} = ${X.SS_T}</div>`],
          ['Pseudo-polynomial', `<div class="calc">T with d digits → up to 10^d columns: d = 2 → 100, d = 6 → 10⁶, d = 20 → 10²⁰</div>`]
        ],
        result: '<p>The digit construction hits T exactly when φ is satisfiable; the DP solves small targets instantly.</p>',
        interpret: 'Subset sum is NP-complete only because T may have many digits.',
        tryit: ['Digits per number for 10 variables and 40 clauses?', '<div class="calc"><span class="hl">50</span></div>'],
        verify: { rows: R.rows.length, digits: R.D, target: R.target, sum, colMax, dpOk: dp.ok, dpPick: dp.pick, cells: dp.cells }
      };
    },
    H: {
      tables: [
        { title: 'NP-complete problems and their certificates', head: ['Problem', 'Certificate', 'Reduced from'], rows: [['3-SAT', 'Assignment', 'SAT'], ['Vertex cover', 'Vertex set', 'Independent set'], ['Hamiltonian cycle', 'Vertex order', 'Vertex cover'], ['3-colouring', 'Colouring', '3-SAT'], ['Subset sum', 'Subset', '3-SAT'], ['Bin packing', 'Assignment to bins', 'Partition / 3-partition']] },
        { title: 'Weak vs strong', head: ['Problem', 'Type', 'Pseudo-poly DP?'], rows: [['Subset sum', 'Weak', 'Yes, O(nT)'], ['0/1 knapsack', 'Weak', 'Yes, O(nW)'], ['Partition', 'Weak', 'Yes'], ['3-partition', 'Strong', 'No'], ['Bin packing', 'Strong', 'No'], ['TSP', 'Strong', 'No']] },
        { title: 'Easy cousins', head: ['NP-complete', 'In P'], rows: [['Hamiltonian cycle', 'Euler tour'], ['3-colouring', '2-colouring'], ['0/1 knapsack', 'Fractional knapsack'], ['Longest path', 'Shortest path']] }
      ],
      choose: { options: ['Pseudo-polynomial DP', 'Approximation / heuristic', 'Polynomial algorithm'], questions: [['Subset sum, target ≤ 10⁵', [3, 0, 0], [1, 0, 0], 'Table fits.'], ['Bin packing with 10⁴ items', [0, 3, 0], [0, 1, 0], 'Strongly NPC.'], ['Fractional knapsack', [0, 0, 3], [0, 0, 1], 'Greedy by ratio.']] }
    },
    I: {
      adv: [['Shared toolkit', 'Results transfer across the family.'], ['Small-number escape', 'DP for weak problems.'], ['Clear certificates', 'All easy to verify.'], ['Catalogues exist', 'Hundreds of problems already classified.']],
      dis: [['Disguises', 'Hard to recognise.'], ['Worst case only', 'Real data may be easy.'], ['DP memory', 'O(nT) space.']],
      lim: [['Decision versions', 'Optimisation via search.'], ['Number encoding matters', 'Binary vs unary.'], ['Not all reductions preserve approximation', 'Gap matters.']],
      apps: [['Budgeting', ''], ['Packing and loading', ''], ['Timetabling', ''], ['Routing', '']]
    },
    J: {
      defs: [['Subset sum', `Subset of integers ${kw('summing to T')}.`], ['Pseudo-polynomial', `Polynomial in ${kw('numeric value')}, not ${kw('bit length')}.`], ['Strongly NPC', `Hard even with ${kw('small numbers')}.`]],
      two: [['Why no carries in the 3-SAT → subset-sum reduction?', '<p>Column totals ≤ 5 &lt; 10.</p>'], ['Why is O(nT) not polynomial?', '<p>T is exponential in its bit length.</p>'], ['Name a strongly NPC problem.', '<p>Bin packing, 3-partition or TSP.</p>']],
      five: [['Reduce 3-SAT to subset sum and justify correctness.', '<p>Digit table; both directions.</p>'], ['Solve subset sum by DP and discuss its complexity.', '<p>Table, traceback, pseudo-polynomial.</p>']],
      ten: [['Describe the family of NP-complete problems via reductions from SAT, including a numeric reduction and the distinction between weak and strong NP-completeness.', '<p>Full answer.</p>']],
      numerical: [['Numbers in the reduction for n = 3, k = 4?', '<div class="calc"><span class="hl">14</span></div>'], ['DP cells for 5 items, T = 17?', '<div class="calc"><span class="hl">108</span></div>'], ['Target digits for n = 3, k = 4?', '<div class="calc"><span class="hl">7</span></div>']],
      marks: '<ul class="mb-0"><li>Tree: 2.</li><li>Reduction: 4.</li><li>DP and pseudo-polynomial: 4.</li></ul>',
      keywords: ['Karp', 'reduction tree', 'subset sum', 'digit columns', 'slack numbers', 'no carries', 'knapsack', 'partition', 'bin packing', 'Hamiltonian cycle', 'TSP', '3-colouring', 'pseudo-polynomial', 'weakly NP-complete', 'strongly NP-complete']
    },
    K: [
      { t: 'mcq', q: 'The subset-sum DP runs in O(nT). This is…', o: ['pseudo-polynomial', 'polynomial in the input length', 'exponential in n', 'linear'], a: 0, why: 'T is exponential in its bits.', no: [null, 'Not in log T.', 'In T, not n.', 'No.'] },
      { t: 'tf', q: 'True or false: assuming P ≠ NP, bin packing has a pseudo-polynomial algorithm.', a: false, why: 'It is strongly NP-complete, so it has none unless P = NP.' },
      { t: 'tf', q: 'True or false: in the 3-SAT → subset-sum reduction, each variable digit forces exactly one of y_i or z_i.', a: true, why: 'Target digit 1, no carries.' },
      { t: 'fill', q: 'NP-complete problems solvable in O(nT) are called ____ NP-complete.', a: ['weakly'], why: 'Weak.' },
      { t: 'num', q: 'How many numbers does the 3-SAT → subset-sum reduction create for 3 variables and 4 clauses?', a: 14, tol: 0, why: '2n + 2k.' },
      { t: 'num', q: 'How many DP cells for 5 items and T = 17?', a: 108, tol: 0, why: '6 × 18.' },
      { t: 'mcq', q: 'Which is in P?', o: ['Euler tour', 'Hamiltonian cycle', '3-colouring', 'Subset sum'], a: 0, why: 'Degree test.', no: [null, 'NPC.', 'NPC.', 'NPC.'] },
      { t: 'match', q: 'Match the problem to its parent in Karp’s tree.', o: [['3-SAT', 'SAT'], ['Clique', 'Independent set'], ['TSP', 'Hamiltonian cycle'], ['Knapsack', 'Subset sum']], why: 'Tree.' },
      { t: 'scn', q: 'Prices are given in cents up to 10⁶ and there are 200 items. Exact subset sum?', o: ['DP with 200 × 10⁶ cells is feasible', 'Impossible: NP-complete', 'Brute force 2²⁰⁰', 'Greedy is exact'], a: 0, why: 'Pseudo-polynomial.', no: [null, 'Weak NPC.', 'Hopeless.', 'No.'] },
      { t: 'order', q: 'Order the 3-SAT → subset-sum construction.', o: ['Create y_i and z_i per variable', 'Set clause digits for each literal occurrence', 'Add two slack numbers per clause', 'Set target 1…1 3…3', 'Argue no carries'], why: 'Construction.' }
    ],
    L: { scenario: 'Explain why subset sum is NP-complete yet often solved quickly.', model: '<p>“Subset sum is in NP: the subset is the certificate. It is NP-hard by reduction from 3-SAT: each number has a digit per variable and per clause; y<sub>i</sub>/z<sub>i</sub> put a 1 in variable digit i and in the clause digits where x<sub>i</sub>/¬x<sub>i</sub> occurs; two slack numbers per clause add up to 2; the target is 1 per variable digit and 3 per clause digit. Columns never carry, so hitting T means choosing exactly one of y<sub>i</sub>, z<sub>i</sub> (an assignment) and giving each clause at least one true literal. Yet the DP R[i][s] = R[i−1][s] ∨ R[i−1][s − x<sub>i</sub>] runs in O(nT). That is <b>pseudo-polynomial</b>: fast when T is small, exponential in T’s digits. Subset sum is therefore weakly NP-complete, unlike bin packing or TSP, which are strongly NP-complete.”</p>', checklist: ['In NP', 'Digit encoding', 'Slacks', 'No carries', 'Both directions', 'DP recurrence', 'Pseudo-polynomial', 'Weak vs strong'] },
    M: {
      myths: [['O(nT) proves P = NP.', 'Exponential in input length.', ''], ['Every NPC problem has a DP.', 'Strong NPC ones do not.', ''], ['Hamiltonian and Euler tours are equally hard.', 'Euler is in P.', ''], ['Large numbers make DP impossible in all cases.', 'Depends on T.', ''], ['Reductions only go SAT → graph problems.', 'Numeric ones too.', '']],
      sheet: { def: 'Karp tree: SAT → 3-SAT → IS/VC/Clique, Ham, 3-COL, Subset sum…', flow: 'φ → digit rows + slacks → T = 1…13…3', points: ['2n + 2k numbers.', 'Columns ≤ 5: no carries.', 'DP O(nT).', 'Pseudo-poly ≠ poly.', 'Weak: subset sum, knapsack.', 'Strong: bin packing, TSP.'], keywords: ['Karp', 'subset sum', 'pseudo-polynomial', 'strong NPC'], formula: 'R[i][s] = R[i−1][s] ∨ R[i−1][s−xᵢ]' }
    }
  });
})();
