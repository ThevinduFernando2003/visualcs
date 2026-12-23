/* VisualCS content — the assignment problem: one-to-one matching at minimum cost, the Hungarian method (row and column reduction, covering zeros with the fewest lines, adjusting by the smallest uncovered value), unbalanced problems with dummies, maximisation and prohibited assignments (sections A–M). Simulation: js/viz/assignment-problem.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const O = VCS.or;
  /* Four operators (rows) on four machines (columns): set-up time in minutes. */
  const COST = [[10, 19, 8, 15], [10, 18, 7, 17], [13, 16, 9, 14], [12, 19, 8, 18]];
  const ROWS = ['Ann', 'Ben', 'Cho', 'Dev'], COLS = ['M1', 'M2', 'M3', 'M4'];
  /* Maximisation: expected sales (thousands) of four reps in four territories. */
  const PROFIT = [[62, 78, 50, 101], [71, 84, 61, 73], [87, 92, 111, 71], [48, 64, 87, 77]];
  /* Unbalanced: three workers, four jobs → dummy worker with zero cost. */
  const UNBAL = [[9, 11, 14, 11], [6, 15, 13, 13], [12, 13, 6, 8]];
  const perms = n => (n === 1 ? [[0]] : perms(n - 1).flatMap(p => [...Array(n).keys()].map(k => [...p.slice(0, k), n - 1, ...p.slice(k)])));
  /** Brute force over all n! assignments (for checking). */
  const brute = (M, max) => perms(M.length).reduce((b, p) => { const v = p.reduce((s, j, i) => s + M[i][j], 0); return b === null || (max ? v > b : v < b) ? v : b; }, null);
  VCS.assignEx = { COST, ROWS, COLS, PROFIT, UNBAL, brute, perms };

  VCS.defineTopic('assignment-problem', {
    tagline: 'Give each worker exactly one job so the total cost is as low as possible. The <b>Hungarian method</b> subtracts row and column minima to create <b>zeros</b>, covers them with the <b>fewest lines</b>, and shifts the smallest uncovered value until there are n independent zeros — an optimal one-to-one assignment, found without trying all n! possibilities.',
    A: {
      what: 'The assignment problem assigns n agents to n tasks one-to-one to minimise total cost cᵢⱼ (or maximise total profit). It is a transportation problem with every supply and demand equal to 1, and an LP with xᵢⱼ ∈ {0, 1} whose relaxation is automatically integral. Because every basic solution is highly degenerate, the transportation algorithm is inefficient; the Hungarian method (Kuhn, building on Kőnig and Egerváry) exploits the fact that subtracting a constant from a whole row or column changes every assignment’s cost by the same amount and so does not change which assignment is optimal. Steps: (1) subtract each row’s minimum from that row; (2) subtract each column’s minimum from that column; (3) cover all zeros with the minimum number of horizontal and vertical lines; (4) if the number of lines equals n, an optimal assignment exists among the zeros — choose n zeros with exactly one in each row and column; (5) otherwise find the smallest uncovered value k, subtract it from every uncovered cell and add it to every cell covered twice (at the intersection of two lines), leaving singly covered cells unchanged, and return to step 3. The minimum number of covering lines equals the maximum number of independent zeros (Kőnig’s theorem), which is how the lines are drawn systematically. Unbalanced problems (more tasks than agents or vice versa) are squared up with a dummy row or column of zeros; a prohibited pairing gets cost M. A maximisation problem is converted to minimisation by subtracting every entry from the largest entry (an “opportunity loss” or regret matrix), or by negating all entries.',
      why: 'Matching people to jobs, machines to tasks, vehicles to customers or students to projects is a daily decision. Trying every assignment grows as n! (10 workers: 3.6 million options); the Hungarian method solves it in polynomial time by hand for small n and in O(n³) by computer.',
      problem: 'Find the cheapest (or most profitable) one-to-one assignment of agents to tasks.',
      where: 'Staff to shifts or tasks, machines to jobs, salespeople to territories, taxis to passengers, referees to matches, tracking objects between video frames, matching in computer vision and NLP.',
      happens: 'Square the matrix (dummy) and convert a maximisation → row reduction → column reduction → cover zeros with the fewest lines → if lines = n assign, else adjust by the smallest uncovered value and repeat.',
      model: '<b>Handicaps in a race:</b> if every runner on one team starts 5 seconds later, the team order does not change. Row and column reductions are handicaps that leave the best matching unchanged but make it visible as zeros. When enough zeros sit in different rows and columns, the best matching is simply “pick the zeros”.',
      outcomes: ['Formulate an assignment problem and relate it to the transportation model.', 'Apply row and column reduction.', 'Cover zeros with the minimum number of lines and decide whether an optimal assignment exists.', 'Perform the adjustment step correctly.', 'Make the final assignment and compute its cost.', 'Handle unbalanced, maximisation and prohibited cases.']
    },
    B: {
      title: 'Operators and machines',
      story: 'Four operators — Ann, Ben, Cho and Dev — must each run one of four machines, and the table gives each operator’s set-up time on each machine. Subtracting every row’s smallest time and then every column’s leaves zeros, but three lines cover them all: only three operators can be matched at zero cost. The smallest uncovered value is 1, so it is taken off every uncovered cell and added where two lines cross. Three lines still suffice, so the step is repeated with 2. Now four lines are needed, and four zeros sit in different rows and columns: Ann → M4 (15), Ben → M1 (10), Cho → M2 (16) and Dev → M3 (8), 49 minutes in total. Checking all 24 possible assignments confirms that none is faster.',
      life: [['👷', 'Workers to jobs', 'Classic assignment.'], ['🚕', 'Taxis to passengers', 'Nearest-match dispatch.'], ['🎓', 'Students to projects', 'Preference matching.'], ['🗺️', 'Sales reps to territories', 'Maximisation.'], ['🎥', 'Tracking objects between frames', 'Hungarian matching.']],
      tech: [['Cost matrix', 'n × n', ''], ['Row / column reduction', 'Subtract minima', ''], ['Line cover', 'Fewest lines over all zeros', ''], ['Adjustment', '−k uncovered, +k at crossings', ''], ['Independent zeros', 'One per row and column', '']],
      map: [['Handicap for a whole team', 'Row reduction', ''], ['A free pairing', 'Zero cell', ''], ['Not enough free pairings', 'Lines < n', ''], ['Make more free pairings', 'Adjustment step', ''], ['Final pairing', 'Independent zeros', '']],
      reality: 'Libraries (SciPy’s linear_sum_assignment) use O(n³) variants of the Hungarian or Jonker–Volgenant algorithm; Excel Solver solves it as a binary LP.'
    },
    C: {
      intro: 'Reductions create zeros without changing which assignment is optimal; the line test decides when to stop.',
      math: `<div class="formula">min Σ cᵢⱼxᵢⱼ &nbsp; s.t. Σⱼ xᵢⱼ = 1, Σᵢ xᵢⱼ = 1, xᵢⱼ ∈ {0, 1} &nbsp;&nbsp; optimal when min lines = n</div>
        <div class="formula" style="font-size:1rem">adjust: k = min uncovered; uncovered − k, doubly covered + k &nbsp;&nbsp; max → min: c′ᵢⱼ = max c − cᵢⱼ</div>`,
      diagram: {
        w: 1100, h: 200, title: 'Hungarian method', desc: 'Square and convert the matrix, reduce rows then columns, cover zeros with the fewest lines. If the lines equal n, assign along independent zeros; otherwise adjust by the smallest uncovered value and cover again.',
        nodes: [['sq', 10, 70, 160, 60, 'Prepare', 'dummy · max → min', 'slate'], ['rr', 210, 70, 150, 60, 'Row reduce', '− row min', 'blue'], ['cr', 400, 70, 150, 60, 'Column reduce', '− col min', 'blue'], ['cv', 590, 70, 170, 60, 'Cover zeros', 'fewest lines', 'amber'], ['ad', 590, 150, 170, 46, 'Adjust', '±k', 'red'], ['as', 810, 70, 170, 60, 'Lines = n', 'assign zeros', 'green']],
        edges: [['sq', 'rr', ''], ['rr', 'cr', ''], ['cr', 'cv', ''], ['cv', 'ad', 'lines < n'], ['ad', 'cv', 'repeat'], ['cv', 'as', 'lines = n']]
      },
      legend: [['blue', 'Reduction'], ['amber', 'Test'], ['red', 'Adjustment'], ['green', 'Assignment']]
    },
    D: {
      intro: 'Watch the matrix change: row and column reductions, lines covering the zeros, the adjustment step adding and subtracting the smallest uncovered value, and the final assignment. Then see a maximisation converted to a regret matrix and an unbalanced problem squared with a dummy.',
      whatif: 'Change Cho’s time on M2 with the slider: once it is high enough the optimal assignment changes and so do the lines.',
      reality: 'Lines are drawn from a maximum matching of the zeros (Kőnig’s theorem); every number is computed by the Hungarian engine and checked against all n! assignments.'
    },
    E: [
      ['Prepare the matrix', 'Square it; convert maximisation.', 'The method needs an n × n minimisation.', 'Dummy rows/columns, regret matrix', 'Cost or profit table', 'Square cost matrix', 'Reduce.'],
      ['Row reduction', 'Subtract each row’s minimum.', 'Creates a zero in every row.', 'Constant shift per row', 'Matrix', 'Row-reduced matrix', 'Columns.'],
      ['Column reduction', 'Subtract each column’s minimum.', 'Creates a zero in every column.', 'Constant shift per column', 'Row-reduced matrix', 'Reduced matrix', 'Cover zeros.'],
      ['Cover zeros', 'Fewest horizontal/vertical lines.', 'Tests whether n independent zeros exist.', 'Kőnig: lines = max matching', 'Reduced matrix', 'Number of lines', 'Adjust or assign.'],
      ['Adjust', 'k = smallest uncovered; −k uncovered, +k crossings.', 'Creates a new zero without losing needed ones.', 'Shift of a row/column cover', 'Covered matrix', 'New matrix', 'Cover again.'],
      ['Assign', 'Pick one zero per row and column.', 'Optimal assignment.', 'Independent zeros', 'Final matrix', 'Pairs and total cost', 'Done.']
    ],
    F: [
      { term: 'Assignment problem', alias: ['assignment problem', 'assignment model', 'linear assignment', 'matching'], def: 'Assign n agents to n tasks one-to-one at minimum total cost.', purpose: 'Matching decisions.', how: 'Binary xᵢⱼ with one per row and column.', example: '4 operators, 4 machines.', related: 'Transportation problem', deep: '<p>It is a transportation problem with all supplies and demands equal to 1; its LP relaxation has integer optima.</p>' },
      { term: 'Hungarian method', alias: ['hungarian method', 'hungarian algorithm', 'kuhn munkres', 'munkres'], def: 'Reduce rows and columns, cover zeros with the fewest lines, adjust until n lines are needed, then assign.', purpose: 'Solve assignment problems efficiently.', how: 'Steps 1–5.', example: 'Total 49.', related: 'Kőnig’s theorem', deep: '<p>Runs in O(n³) when implemented with potentials.</p>' },
      { term: 'Row and column reduction', alias: ['row reduction', 'column reduction', 'reduced matrix', 'reduce'], def: 'Subtract each row’s (then column’s) minimum.', purpose: 'Create zeros without changing the optimal assignment.', how: 'Every assignment uses one cell per row and column, so each shifts by the same total.', example: 'Row minima 8, 7, 9, 8.', related: 'Dual variables', deep: '<p>The subtracted amounts are dual variables; their sum is a lower bound on the optimum.</p>' },
      { term: 'Minimum line cover', alias: ['cover zeros', 'minimum lines', 'covering lines', 'line cover', 'konig', 'kőnig'], def: 'The fewest horizontal and vertical lines that cover all zeros.', purpose: 'Optimality test.', how: 'Equals the maximum number of independent zeros.', example: '3 lines < 4 → adjust.', related: 'Maximum matching', deep: '<p>Drawing lines by eye can give too many; the systematic method uses a maximum matching.</p>' },
      { term: 'Adjustment step', alias: ['adjustment', 'adjust step', 'smallest uncovered', 'modify matrix'], def: 'Subtract the smallest uncovered value from uncovered cells and add it at line intersections.', purpose: 'Create new zeros.', how: 'Singly covered cells unchanged.', example: 'k = 1, then k = 2.', related: 'Dual update', deep: '<p>It increases the lower bound (sum of reductions) by k × (n − lines).</p>' },
      { term: 'Unbalanced and maximisation problems', alias: ['unbalanced assignment', 'dummy row', 'dummy column', 'maximisation assignment', 'maximization', 'regret matrix', 'opportunity loss', 'prohibited assignment'], def: 'Square with dummy rows/columns of zeros; convert profit to regret (max − cᵢⱼ); forbid a pair with cost M.', purpose: 'Fit the standard method.', how: 'Then apply the Hungarian steps.', example: 'Sales 359 by regret matrix.', related: 'Transportation dummy', deep: '<p>A worker assigned to a dummy task is idle; a dummy worker means a task is left undone.</p>' },
      { term: 'Independent zeros', alias: ['independent zeros', 'zero assignment', 'final assignment'], def: 'Zeros with no two in the same row or column.', purpose: 'Read the optimal assignment.', how: 'Start with rows or columns that have a single zero.', example: 'Ann→M4, Ben→M1, Cho→M2, Dev→M3.', related: 'Perfect matching', deep: '<p>Several sets of independent zeros mean alternative optima with the same cost.</p>' }
    ],
    G: function () {
      const h = O.hungarian(COST), fmt = M => M.map((r, i) => `${ROWS[i]}: ${r.map(v => String(v).padStart(3)).join('')}`).join('\n'), mx = O.hungarian(PROFIT, true), sq = UNBAL.concat([[0, 0, 0, 0]]), ub = O.hungarian(sq);
      const st = k => h.steps.filter(s => s.k === k);
      return {
        intro: 'Set-up times (min): Ann (10, 19, 8, 15), Ben (10, 18, 7, 17), Cho (13, 16, 9, 14), Dev (12, 19, 8, 18) on M1–M4.',
        steps: [
          ['Row then column reduction', `<div class="calc">row minima (${st('rows')[0].sub.join(', ')}):\n${fmt(st('rows')[0].M)}\ncolumn minima (${st('cols')[0].sub.join(', ')}):\n${fmt(st('cols')[0].M)}</div>`],
          ['Cover and adjust', `<div class="calc">${h.steps.filter(s => s.k === 'cover' || s.k === 'adjust').map(s => (s.k === 'cover' ? `${s.lines} line(s): rows ${s.rows.map((v, i) => (v ? ROWS[i] : null)).filter(Boolean).join(', ') || '—'}; columns ${s.cols.map((v, j) => (v ? COLS[j] : null)).filter(Boolean).join(', ') || '—'}${s.lines < 4 ? ' → fewer than 4, adjust' : ' → 4 lines, assign'}` : `smallest uncovered k = ${s.min}:\n${fmt(s.M)}`)).join('\n')}</div>`],
          ['Assignment', `<div class="calc">${h.match.map((j, i) => `${ROWS[i]} → ${COLS[j]} (${COST[i][j]})`).join(', ')}\ntotal ${h.cost} min; brute force over 24 assignments: ${brute(COST)}</div>`],
          ['Maximisation (sales reps)', `<div class="calc">regret = 111 − sales; Hungarian on regrets → ${mx.match.map((j, i) => `R${i + 1}→T${j + 1}`).join(', ')}; total sales ${mx.cost} (brute force ${brute(PROFIT, true)})</div>`],
          ['Unbalanced (3 workers, 4 jobs)', `<div class="calc">add dummy worker with zero costs → ${ub.match.map((j, i) => (i < 3 ? `W${i + 1}→J${j + 1}` : `job ${j + 1} left undone`)).join(', ')}; cost ${ub.cost}</div>`]
        ],
        result: `<p>Optimal: ${h.match.map((j, i) => `${ROWS[i]}→${COLS[j]}`).join(', ')} for ${h.cost} minutes. The reductions (row minima ${st('rows')[0].sub.reduce((a, b) => a + b)} + column minima ${st('cols')[0].sub.reduce((a, b) => a + b)} + adjustments) add up to the optimal cost.</p>`,
        interpret: 'Ann does not get her fastest machine (M3, 8 min); giving it to Dev, for whom every other machine is much slower, is better for the team.',
        tryit: ['Row [5, 9, 3, 7]: reduced row?', '<div class="calc">[2, 6, <span class="hl">0</span>, 4]</div>']
      };
    },
    H: {
      tables: [
        { title: 'Assignment vs transportation', head: ['Feature', 'Assignment', 'Transportation'], rows: [['Supplies / demands', 'All 1', 'Any'], ['Variables', 'Binary', 'Continuous (integer if data are)'], ['Basic cells', 'n of 2n − 1 non-zero (degenerate)', 'm + n − 1'], ['Method', 'Hungarian', 'VAM + MODI'], ['Unbalanced', 'Dummy row / column of zeros', 'Dummy with the difference']] },
        { title: 'Converting special cases', head: ['Case', 'Conversion'], rows: [['Maximise profit', 'c′ = max c − c (regret) or negate'], ['More tasks than agents', 'Dummy agents (zero cost)'], ['Agent cannot do a task', 'Cost M'], ['Agent may do two tasks', 'Duplicate that agent’s row']] }
      ],
      choose: { options: ['Hungarian method', 'Transportation (MODI)', 'Brute force'], questions: [['10 drivers, 10 routes, one each', [3, 1, 0], [1, 0, 0], 'Assignment.'], ['3 plants supplying 4 cities with different quantities', [0, 3, 0], [0, 1, 0], 'Quantities vary.'], ['3 workers, 3 jobs, checking an exam answer', [2, 0, 2], [1, 0, 1], '3! = 6 is small enough to check.']] }
    },
    I: {
      adv: [['Polynomial time', 'O(n³), not n!.'], ['Simple matrix arithmetic', 'Hand-solvable for small n.'], ['Always integral', 'Each agent gets exactly one task.'], ['Handles variants', 'Dummies, maximisation, prohibitions.']],
      dis: [['Strictly one-to-one', 'No splitting of tasks.'], ['Drawing minimum lines by eye can mislead', 'Need a systematic method.'], ['Linear costs only', 'No interactions between assignments.']],
      lim: [['No side constraints', 'Budgets or skills limits need IP.'], ['Static data', 'Re-solve when costs change.'], ['Pairwise only', 'Three-way matching is NP-hard.']],
      apps: [['Workforce scheduling', ''], ['Ride-hailing dispatch', ''], ['Object tracking', ''], ['Project allocation', '']]
    },
    J: {
      defs: [['Assignment problem', `A ${kw('one-to-one')} allocation of n agents to n tasks minimising total cost — a transportation problem with ${kw('unit')} supplies and demands.`], ['Hungarian method', `Row and column ${kw('reduction')}, ${kw('minimum line cover')} of zeros, ${kw('adjustment')} by the smallest uncovered value, then assignment along independent zeros.`], ['Regret matrix', `For maximisation, ${kw('max c − cᵢⱼ')}, turning profits into opportunity losses.`]],
      two: [['Why does subtracting a row minimum not change the optimal assignment?', `<p>Every assignment uses ${kw('exactly one cell')} from that row, so all totals drop by the same amount.</p>`], ['When is the reduced matrix ready for assignment?', `<p>When the minimum number of covering lines ${kw('equals n')}.</p>`], ['How is an unbalanced problem handled?', `<p>Add ${kw('dummy')} rows or columns with zero cost.</p>`]],
      five: [['Describe the adjustment step and why it works.', '<p>k = smallest uncovered; subtract from uncovered cells, add to doubly covered cells; equivalent to subtracting k from uncovered rows and adding k to covered columns, so the optimal assignment is unchanged and a new zero appears.</p>'], ['Convert the sales matrix to a minimisation and explain the meaning of the new entries.', '<p>c′ᵢⱼ = 111 − salesᵢⱼ: the sales lost compared with the best single cell; minimising total regret maximises total sales.</p>']],
      ten: [['Solve the 4 × 4 operator–machine problem by the Hungarian method showing every matrix, line cover and adjustment, and verify optimality.', '<p>Row minima (8, 7, 9, 8) → column minima (2, 7, 0, 5) → 3 lines → k = 1 → 3 lines → k = 2 → 4 lines → Ann→M4, Ben→M1, Cho→M2, Dev→M3 = 49; the reductions add up to the same total, 32 + 14 + 1 × (4 − 3) + 2 × (4 − 3) = 49, and brute force confirms.</p>']],
      numerical: [['n = 8. How many possible assignments?', '<div class="calc">8! = <span class="hl">40 320</span></div>'], ['Max profit entry 111; profit 87. Regret?', '<div class="calc">111 − 87 = <span class="hl">24</span></div>']],
      marks: '<ul class="mb-0"><li>Reductions: 2.</li><li>Line covers and adjustments: 5.</li><li>Assignment and cost: 3.</li></ul>',
      keywords: ['assignment', 'Hungarian', 'row reduction', 'column reduction', 'minimum lines', 'smallest uncovered', 'independent zeros', 'dummy', 'regret matrix', 'prohibited']
    },
    K: [
      { t: 'mcq', q: 'After reductions, the zeros can be covered by 3 lines in a 4 × 4 matrix. Next step?', o: ['Assign now', 'Adjust by the smallest uncovered value', 'Reduce rows again', 'Add a dummy'], a: 1, why: 'Lines < n.', no: ['Not enough independent zeros.', null, 'Rows already have zeros.', 'Already square.'] },
      { t: 'tf', q: 'True or false: in the adjustment step, cells covered by exactly one line are unchanged.', a: true, why: 'Only uncovered (−k) and doubly covered (+k) change.' },
      { t: 'fill', q: 'A maximisation assignment is converted by subtracting every entry from the ____ entry.', a: ['largest', 'maximum', 'max', 'biggest'], why: 'Regret matrix.' },
      { t: 'num', q: 'Smallest uncovered value 3; a doubly covered cell holds 2. Its new value?', a: 5, tol: 0, why: '2 + 3.' },
      { t: 'mcq', q: 'A 5-agent, 4-task problem needs…', o: ['A dummy task column', 'A dummy agent row', 'Nothing', 'Two dummy columns'], a: 0, why: 'Make it 5 × 5.', no: [null, 'That adds agents.', 'Must be square.', 'One suffices.'] },
      { t: 'scn', q: 'Operator 3 is not qualified for machine 2. How do you model it?', o: ['Cost 0', 'Cost M (very large)', 'Delete row 3', 'Negative cost'], a: 1, why: 'Never chosen.', no: ['Encourages it.', null, 'Breaks the problem.', 'Encourages it.'] },
      { t: 'order', q: 'Order the Hungarian method.', o: ['Subtract row minima', 'Subtract column minima', 'Cover zeros with the fewest lines', 'If lines < n adjust, else assign along independent zeros'], why: 'Procedure.' },
      { t: 'match', q: 'Match.', o: [['Uncovered cell', '− k'], ['Doubly covered cell', '+ k'], ['Singly covered cell', 'unchanged'], ['Lines = n', 'assign']], why: 'Adjustment rules.' },
      { t: 'tf', q: 'True or false: the assignment problem is a special transportation problem.', a: true, why: 'Unit supplies and demands.' },
      { t: 'num', q: 'How many different one-to-one assignments exist for n = 5?', a: 120, tol: 0, why: '5!.' },
      { t: 'mcq', q: 'The minimum number of lines covering all zeros equals…', o: ['The number of zeros', 'The maximum number of independent zeros', 'n always', 'The smallest entry'], a: 1, why: 'Kőnig’s theorem.', no: ['No.', null, 'Only at the end.', 'No.'] }
    ],
    L: { scenario: 'Explain how the Hungarian method assigns four workers to four jobs at minimum cost.', model: '<p>“Subtracting a constant from a whole <b>row</b> or <b>column</b> shifts every assignment’s cost equally, so the best assignment is unchanged. I subtract each row’s minimum, then each column’s, to create <b>zeros</b>. Then I cover all zeros with the <b>fewest lines</b>. If the number of lines equals n, there are n <b>independent zeros</b> — one per row and column — and they form the optimal assignment. If not, I take the <b>smallest uncovered value</b>, subtract it from the uncovered cells and add it where lines cross, and cover again. <b>Dummy</b> rows or columns square an unbalanced problem, and a <b>regret matrix</b> handles maximisation.”</p>', checklist: ['Row/column reduction', 'Why reductions are safe', 'Minimum line cover', 'Lines vs n', 'Adjustment rules', 'Independent zeros', 'Dummies and maximisation'] },
    M: {
      myths: [['Give everyone their cheapest job.', 'Conflicts make the team total worse.', ''], ['Any set of lines works.', 'It must be the minimum number of lines.', ''], ['Adjustment subtracts k from every cell.', 'Only uncovered; crossings get +k.', ''], ['Maximisation needs a different algorithm.', 'Convert to a regret matrix.', ''], ['The transportation method is just as good.', 'Assignment solutions are very degenerate; Hungarian is far better.', '']],
      sheet: { def: 'One-to-one minimum-cost matching.', flow: 'square/convert → row reduce → column reduce → cover zeros → adjust or assign', points: ['Row then column minima.', 'Lines = n ⇒ assign.', 'k = min uncovered: −k uncovered, +k crossings.', 'Dummy rows/cols of zeros; cost M for forbidden.', 'Max: c′ = max − c.'], keywords: ['Hungarian', 'reduce', 'cover', 'adjust', 'assign'], formula: 'lines = n ⇔ optimal' }
    }
  });
})();
