/* VisualCS content — backtracking: the choose–explore–unchoose template, the state-space tree, pruning partial solutions early (n-queens), include/exclude search with bounds (subset sum), counting nodes with and without pruning, and when to switch to dynamic programming or constraint solvers (sections A–M). Simulation: js/viz/backtracking.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('backtracking', {
    tagline: '<b>Backtracking</b> builds a solution one choice at a time and abandons a partial solution as soon as it cannot be completed, then undoes the last choice and tries the next. For 8 queens it finds all 92 solutions after placing a queen 2 056 times. Placing every queen without checking first would mean about 19 million placements. Searching for subsets of [8, 6, 7, 5, 3, 10, 9] that sum to 15 with bound checks visits 51 of the 255 nodes in the full include/exclude tree.',
    A: {
      what: '<p><b>Backtracking</b> is depth-first search over a <b>state-space tree</b>. Each level makes one decision (where to put the next queen, whether to include the next number). A path from the root is a partial solution. The template is:</p><ul><li><b>choose</b> a candidate for the next decision;</li><li>check it is still <b>feasible</b>, and <b>prune</b> the whole subtree if not;</li><li><b>explore</b> recursively;</li><li><b>unchoose</b> (undo) and try the next candidate.</li></ul><p>Pruning is where the speed comes from. A conflict found at row 3 removes every completion of that partial board at once. <b>Bounds</b> do the same for numbers: if the sum so far plus everything left is still below the target, stop. In the worst case the work is still exponential, because these are often NP-hard problems. Good pruning and a good choice order make many real instances fast.</p>',
      why: 'Puzzles (Sudoku, crosswords, n-queens), configuration problems (timetables, seating, product options), parsing with alternatives, and generating all permutations, combinations or subsets all need a systematic way to try choices and undo them. Backtracking is that way, and it is the basis of SAT solvers and constraint programming.',
      problem: 'Search a huge space of combinations for one, all, or the best valid solution, without generating combinations that are already known to fail.',
      where: 'Sudoku and puzzle solvers, timetabling and rostering, regular-expression engines, Prolog execution, SAT and constraint solvers (with learning added), generating test inputs, and combinatorial enumeration.',
      happens: 'Start with an empty partial solution → pick the next decision → for each candidate: if it violates a constraint or bound, skip it; else apply it, recurse, then undo it → record complete solutions → return when all candidates at this level are tried.',
      model: '<b>A maze with chalk:</b> at each junction take the first untried passage. At a dead end, walk back to the last junction and try the next passage. Pruning is a sign at a junction saying “no exit this way”: you don’t walk down that passage at all.',
      outcomes: ['Describe the state-space tree and the choose–explore–unchoose template.', 'Trace n-queens backtracking and its conflict checks.', 'Explain pruning and bounds, and estimate the nodes saved.', 'Generate subsets, permutations and combinations.', 'Recognise exponential worst cases.', 'Know when to use DP, branch and bound or a solver instead.']
    },
    B: {
      title: 'A timetable that would not fit',
      story: 'A training centre had 40 sessions to place into rooms and time slots, with trainers who cannot be in two places at once and rooms of limited size. Trying every assignment was impossible. A backtracking scheduler placed the most constrained session first. It checked conflicts as soon as each session was placed and undid the last placement whenever a later session had no legal slot left. The first full timetable arrived in under a second. Adding a “fewest late slots” bound then improved it further.',
      life: [['🧩', 'Solving a Sudoku with a pencil and eraser', 'Choose, check, erase.'], ['🗺️', 'Maze with chalk marks', 'Depth-first, undo at dead ends.'], ['👔', 'Trying outfits', 'Skip combinations that clash early.'], ['🔐', 'Combination lock with feedback', 'Prune wrong prefixes.'], ['🪑', 'Seating guests who must not sit together', 'Constraint checks.']],
      tech: [['Regex engines (backtracking style)', 'Try alternatives, undo on failure', ''], ['Prolog', 'Backtracking is the execution model', ''], ['SAT / CP solvers', 'Backtracking + propagation + learning', ''], ['itertools.permutations / combinations', 'Enumeration', '']],
      map: [['Pencil mark', 'Choose', ''], ['Eraser', 'Unchoose', ''], ['“No exit” sign', 'Pruning', ''], ['All marks consistent', 'Feasible partial solution', '']],
      reality: 'Backtracking on badly ordered or poorly pruned problems can run for astronomically long; real solvers add propagation, heuristics and learned constraints.'
    },
    C: {
      intro: 'A depth-first walk over partial solutions, cutting branches that cannot succeed.',
      math: `<div class="formula">template: solve(partial): if complete → record; for c in candidates: if feasible(partial + c): apply c; solve; undo c</div>
        <div class="formula">n-queens: queen (r, c) is safe ⇔ no earlier (r′, c′) with c′ = c or |c − c′| = r − r′ · unpruned tree: Σₖ nᵏ nodes</div>
        <div class="formula">subset-sum bound: stop if sum &gt; T or sum + (remaining total) &lt; T · full include/exclude tree: 2ⁿ⁺¹ − 1 nodes</div>`,
      diagram: {
        w: 1100, h: 210, title: 'State-space tree with pruning', desc: 'Depth-first; a failed check removes a whole subtree.',
        nodes: [['r', 470, 10, 160, 46, 'empty board', 'root', 'slate'], ['a', 150, 90, 180, 46, 'queen at (0, 0)', 'feasible', 'blue'], ['b', 460, 90, 180, 46, 'queen at (0, 1)', 'feasible', 'blue'], ['c', 770, 90, 180, 46, '…', 'more choices', 'slate'], ['x', 40, 165, 180, 42, '(1, 0) clash', 'pruned', 'red'], ['y', 260, 165, 180, 42, '(1, 2) ok', 'go deeper', 'green'], ['s', 480, 165, 220, 42, '… → solution', 'record, undo', 'amber']],
        edges: [['r', 'a', ''], ['r', 'b', ''], ['r', 'c', ''], ['a', 'x', ''], ['a', 'y', ''], ['b', 's', '']]
      },
      legend: [['blue', 'Partial solution'], ['red', 'Pruned'], ['green', 'Explore'], ['amber', 'Complete']]
    },
    D: {
      intro: 'Watch backtracking place queens row by row: each queen is checked against the earlier ones, conflicts are skipped, and a dead end undoes the last queen. Then compare how many placements are made with and without pruning, and run an include/exclude search for subsets that hit a target sum. The slider sets the board size n.',
      whatif: 'Set n = 6. Why are there fewer solutions (4) than for n = 5 (10)?',
      reality: 'Solvers choose the most constrained decision next (“fail first”); that ordering alone can shrink the tree by orders of magnitude.'
    },
    E: [
      ['State-space tree', 'One decision per level.', 'Organise the search.', 'row r gets a column', 'Problem', 'Tree', 'Place.'],
      ['Choose and check', 'Feasibility test.', 'Avoid bad partials.', 'column and diagonal checks', 'Partial board', 'Safe / unsafe', 'Dead ends.'],
      ['Backtrack', 'Undo the last choice.', 'Try alternatives.', '4-queens: first solution [1, 3, 0, 2]', 'Dead end', 'Previous level', 'Count.'],
      ['Pruning payoff', 'Count placements.', 'Why checks matter.', 'n = 6: 152 vs 55 986 placements', 'n', 'Nodes', 'Subsets.'],
      ['Bounds', 'Sum and remaining total.', 'Cut numeric branches.', 'sum 15 from 7 numbers: 51 of 255 nodes', 'Numbers, T', 'Subsets', 'Scale.'],
      ['Scale', 'Still exponential.', 'Know the limits.', '8 queens: 92 solutions, 2 056 placements', 'n', 'All solutions', 'Use.']
    ],
    F: [
      { term: 'Backtracking', alias: ['backtracking', 'backtrack', 'choose explore unchoose', 'recursive search'], def: 'Depth-first construction of solutions that undoes choices on failure.', purpose: 'Search combinatorial spaces systematically.', how: 'Choose, check, recurse, undo.', example: '8 queens: 92 solutions.', related: 'Pruning', deep: '<p>It enumerates every solution exactly once if the decisions are ordered (no duplicates).</p>' },
      { term: 'State-space tree', alias: ['state space tree', 'search tree', 'decision tree search'], def: 'Tree whose nodes are partial solutions and whose edges are choices.', purpose: 'Visualise and count work.', how: 'Root = empty; depth = decisions made.', example: 'n-queens: depth n, branching n.', related: 'Backtracking', deep: '<p>Backtracking explores it depth-first, so memory is only the current path.</p>' },
      { term: 'Pruning', alias: ['pruning', 'prune', 'feasibility check', 'cut off'], def: 'Skipping a subtree because its partial solution already fails.', purpose: 'Avoid hopeless work.', how: 'Check constraints as soon as possible.', example: '6-queens: 152 placements instead of 55 986.', related: 'Bounding', deep: '<p>Checks must be safe: never prune a subtree that contains a solution.</p>' },
      { term: 'Bounding', alias: ['bound', 'bounding function', 'branch and bound', 'upper bound', 'lower bound'], def: 'Cutting a branch whose best possible outcome cannot reach the target or beat the best so far.', purpose: 'Prune numeric and optimisation searches.', how: 'Compare optimistic estimates with the target or incumbent.', example: 'sum + remaining &lt; 15 → stop.', related: 'Pruning', deep: '<p>Branch and bound uses this to find optimal solutions, not just feasible ones.</p>' },
      { term: 'N-queens', alias: ['n queens', 'eight queens', '8 queens', 'n-queens'], def: 'Place n queens on an n × n board so none attack each other.', purpose: 'Classic backtracking benchmark.', how: 'One queen per row; check columns and diagonals.', example: 'n = 8: 92 solutions.', related: 'Backtracking', deep: '<p>Solutions exist for every n except 2 and 3.</p>' },
      { term: 'Subset generation', alias: ['subsets', 'power set', 'include exclude', 'combinations', 'permutations'], def: 'Enumerating subsets by deciding include or exclude for each item.', purpose: 'Search all combinations.', how: 'Two branches per item; depth n.', example: '7 numbers: 128 subsets.', related: 'Bounding', deep: '<p>Permutations branch n, n − 1, …, giving n! leaves.</p>' },
      { term: 'Fail-first heuristic', alias: ['fail first', 'most constrained variable', 'mrv', 'variable ordering'], def: 'Choose next the decision with the fewest remaining options.', purpose: 'Find dead ends early.', how: 'Count legal values for each open decision.', example: 'Fill the Sudoku cell with one candidate first.', related: 'Pruning', deep: '<p>Also called the minimum-remaining-values heuristic in constraint solving.</p>' }
    ],
    G: function () {
      const Q = VCS.tq, q4 = Q.queens(4), q4u = Q.queens(4, false, false), q6 = Q.queens(6, true, false), q6u = Q.queens(6, false, false), q8 = Q.queens(8, true, false), ss = Q.subsetSum([8, 6, 7, 5, 3, 10, 9], 15);
      const firstSteps = q4.trace.slice(0, 14).map(([k, r, c]) => k === 'place' ? `place (${r}, ${c})` : k === 'x' ? `(${r}, ${c}) attacked` : `undo (${r}, ${c})`);
      return {
        intro: 'n-queens: one queen per row, columns tried left to right; subset sum: numbers [8, 6, 7, 5, 3, 10, 9], target 15, largest first.',
        steps: [
          ['4-queens, first moves', `<div class="calc">${firstSteps.join(' → ')} …</div>`],
          ['First 4-queens solution', `<div class="calc">columns by row [${q4.first.join(', ')}] · all solutions: ${q4.count}</div>`],
          ['Pruning payoff', `<div class="calc">n = 4: ${q4.nodes} placements vs ${q4u.nodes} without checks · n = 6: ${q6.nodes} vs ${q6u.nodes.toLocaleString('en')}</div>`],
          ['8 queens', `<div class="calc">${q8.count} solutions after ${q8.nodes.toLocaleString('en')} placements · without checks Σ 8ᵏ = ${(19173960).toLocaleString('en')}</div>`],
          ['Subset sum = 15', `<div class="calc">${ss.sols.map(s => '{' + s.join(', ') + '}').join(' · ')}</div>`],
          ['Bounds payoff', `<div class="calc">${ss.nodes} nodes visited of ${ss.full} in the full include/exclude tree</div>`]
        ],
        result: `<p>4-queens: ${q4.count} solutions; 8-queens: ${q8.count}; ${ss.sols.length} subsets sum to 15. Pruning cut 6-queens from ${q6u.nodes.toLocaleString('en')} placements to ${q6.nodes}.</p>`,
        interpret: 'The checks cost a little per node but remove whole subtrees; that trade is the entire point of backtracking.',
        tryit: ['How many leaves does a permutation backtracker have for 5 items, and how many for 6?', '<div class="calc">5! = 120 · 6! = <span class="hl">720</span> (growth by the factor n)</div>'],
        verify: { q4: [q4.count, q4.first, q4.nodes, q4u.nodes], q6: [q6.count, q6.nodes, q6u.nodes], q8: [q8.count, q8.nodes], subsets: ss.sols, nodes: [ss.nodes, ss.full] }
      };
    },
    H: {
      tables: [
        { title: 'n-queens: placements made', head: ['n', 'Solutions', 'With checks', 'Without checks'], rows: [['4', '2', '16', '340'], ['5', '10', '53', '3 905'], ['6', '4', '152', '55 986'], ['8', '92', '2 056', '19 173 960']] },
        { title: 'Backtracking and its relatives', head: ['Method', 'Goal', 'Key idea'], rows: [['Backtracking', 'Any / all feasible solutions', 'Prune infeasible partials'], ['Branch and bound', 'Optimal solution', 'Prune by bound vs best so far'], ['Dynamic programming', 'Optimal, overlapping subproblems', 'Reuse results instead of re-searching'], ['SAT / CP solver', 'Feasible, large instances', 'Propagation + learning + restarts']] }
      ],
      choose: { options: ['Backtracking', 'Dynamic programming', 'Greedy'], questions: [['Do you need all solutions or any valid one under constraints?', [3, 0, 0], [0, 1, 1], 'Enumerate with pruning.'], ['Do subproblems repeat with the same state?', [0, 3, 0], [1, 0, 0], 'Memoise instead.'], ['Does a simple local choice provably lead to the optimum?', [0, 0, 3], [1, 1, 0], 'Greedy.'], ['Are there hard “cannot be together” constraints?', [3, 0, 0], [0, 1, 0], 'Checks prune early.']] }
    },
    I: {
      adv: [['General', 'Works for almost any constraint problem.'], ['Memory-light', 'Only the current path.'], ['Finds all solutions', 'Systematic enumeration.'], ['Easy to add pruning', 'Checks slot into the template.']],
      dis: [['Exponential worst case', 'Can run for ages.'], ['Sensitive to ordering', 'Bad orders explode the tree.'], ['Repeats work', 'Same subproblem explored many times.']],
      lim: [['Large instances', 'Need solvers or heuristics.'], ['Optimisation', 'Needs bounds to be practical.'], ['Recursion depth', 'Deep decisions may overflow.']],
      apps: [['Puzzles and games', ''], ['Timetabling and rostering', ''], ['Regex and parsing alternatives', ''], ['Combinatorial generation', '']]
    },
    J: {
      defs: [['Backtracking', `Build a solution ${kw('incrementally')} and ${kw('undo')} on failure.`], ['Pruning', `Skip a ${kw('subtree')} that cannot contain a solution.`], ['State-space tree', `Tree of ${kw('partial solutions')}.`]],
      two: [['Why is pruning safe?', '<p>Only partial solutions that already violate a constraint are cut; no completion can repair them.</p>'], ['Why does backtracking use little memory?', '<p>It is depth-first: only the current path is stored.</p>'], ['When is dynamic programming better?', '<p>When the same subproblems recur, so results can be reused instead of re-searched.</p>']],
      five: [['Trace the first moves of 4-queens.', '<p>(0,0); (1,0),(1,1) attacked; (1,2); row 2 all attacked → undo (1,2); (1,3); (2,1); row 3 fails → undo … first solution [1, 3, 0, 2].</p>'], ['Explain the subset-sum bounds.', '<p>Stop when sum &gt; T or sum + remaining &lt; T: 51 nodes instead of 255.</p>']],
      ten: [['Explain backtracking with the state-space tree, pruning and bounds, using n-queens and subset sum, and discuss complexity and alternatives.', '']],
      numerical: [['Unpruned n-queens tree for n = 3: nodes below the root?', '<div class="calc">3 + 9 + 27 = <span class="hl">39</span></div>'], ['Subsets of 10 items?', '<div class="calc">2¹⁰ = <span class="hl">1 024</span></div>'], ['Permutations of 7 items?', '<div class="calc">7! = <span class="hl">5 040</span></div>']],
      marks: '<ul class="mb-0"><li>Template and tree: 3.</li><li>n-queens trace: 3.</li><li>Pruning and bounds: 2.</li><li>Complexity and alternatives: 2.</li></ul>',
      keywords: ['backtracking', 'state-space tree', 'choose', 'explore', 'unchoose', 'feasibility', 'pruning', 'bound', 'n-queens', 'subset sum', 'permutations', 'exponential', 'branch and bound']
    },
    K: [
      { t: 'mcq', q: 'What does backtracking do when a partial solution violates a constraint?', o: ['Abandons it and undoes the last choice', 'Keeps going to the end anyway', 'Restarts from the beginning', 'Switches to greedy'], a: 0, why: 'Prune and undo.', no: [null, 'Wastes work.', 'Loses progress.', 'Different method.'] },
      { t: 'tf', q: 'True or false: the 8-queens problem has 92 solutions.', a: true, why: 'Counting reflections and rotations separately.' },
      { t: 'fill', q: 'Skipping a subtree because its partial solution already fails is called ____.', a: ['pruning'], why: 'Pruning.' },
      { t: 'num', q: 'How many subsets does a set of 8 items have?', a: 256, tol: 0.001, why: '2⁸.' },
      { t: 'mcq', q: 'Two queens at (r, c) and (r′, c′) attack diagonally when…', o: ['|c − c′| = |r − r′|', 'c = r′', 'r + c is even', 'c − c′ = 1'], a: 0, why: 'Equal row and column distance.', no: [null, 'Meaningless.', 'Colour, not attack.', 'Only adjacent columns.'] },
      { t: 'order', q: 'Order the backtracking template.', o: ['Pick the next decision', 'Try a candidate and check feasibility', 'Apply it and recurse', 'Undo it and try the next candidate'], why: 'Choose–explore–unchoose.' },
      { t: 'tf', q: 'True or false: good pruning makes backtracking polynomial in the worst case.', a: false, why: 'Worst case stays exponential.' },
      { t: 'match', q: 'Match the technique to its idea.', o: [['Backtracking', 'Undo on failure'], ['Branch and bound', 'Cut by optimistic bound'], ['Dynamic programming', 'Reuse subproblem results'], ['Fail-first', 'Most constrained decision next']], why: 'Ideas.' },
      { t: 'scn', q: 'A Sudoku solver tries cells in reading order and is slow. What change usually helps most?', o: ['Fill the cell with the fewest legal digits next', 'Try digits 9 to 1 instead of 1 to 9', 'Remove the conflict checks', 'Use breadth-first search'], a: 0, why: 'Fail-first ordering.', no: [null, 'Rarely matters.', 'Explodes the tree.', 'Huge memory.'] },
      { t: 'mcq', q: 'Subset sum with bounds visited 51 nodes. The full include/exclude tree for 7 numbers has how many nodes?', o: ['255', '128', '49', '5 040'], a: 0, why: '2⁸ − 1.', no: [null, 'That is the number of leaves.', 'Too few.', 'That is 7!.'] }
    ],
    L: { scenario: 'Explain how you would place n queens so none attack each other, and why checking early matters.', model: '<p>“I place one queen per row, so a partial solution is the list of columns chosen so far. For the next row I try each column. Before placing, I check it against every earlier queen: not the same column, and not the same diagonal, meaning the column distance isn’t equal to the row distance. If it is safe I place it and recurse to the next row. When I come back I remove it and try the next column. If no column works, the call returns, which undoes the previous row’s choice. Checking early is what makes this practical. For 6 queens it makes 152 placements instead of 55 986, and for 8 queens it finds all 92 solutions after 2 056 placements rather than about 19 million. The worst case is still exponential, so for big constraint problems I’d add a fail-first ordering or use a constraint solver.”</p>', checklist: ['One queen per row', 'Safety check', 'Recurse and undo', 'Counts', 'Exponential caveat', 'Heuristics'] },
    M: {
      myths: [['Backtracking tries every combination.', 'Pruning skips whole subtrees.', ''], ['It is the same as brute force.', 'Brute force checks only complete candidates.', ''], ['Good pruning makes it polynomial.', 'The worst case stays exponential.', ''], ['Order of choices does not matter.', 'Fail-first can shrink the tree enormously.', ''], ['Backtracking needs lots of memory.', 'It stores only the current path.', '']],
      sheet: { def: 'Depth-first search over partial solutions with undo and pruning.', flow: 'choose → check (prune) → recurse → undo → next candidate', points: ['State-space tree, depth = decisions.', 'Queens: column and |Δc| = Δr checks.', 'Bounds: sum > T or sum + rest < T.', '8 queens: 92 solutions, 2 056 placements.', 'Worst case exponential.', 'Fail-first ordering.'], keywords: ['backtracking', 'pruning', 'bound', 'n-queens', 'subset sum'] }
    }
  });
})();
