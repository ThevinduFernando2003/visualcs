/* VisualCS content — integer programming: pure, mixed and binary models, formulation tricks (fixed charge, either-or, at most k of n, if-then, facility selection), LP relaxation and why rounding fails, branch and bound with bounding and pruning, and cutting planes (sections A–M). Simulation: js/viz/integer-programming.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const O = VCS.or, f = O.frac;
  /* Two-variable pure integer programme: max 5x₁ + 8x₂, x₁ + x₂ ≤ 6, 5x₁ + 9x₂ ≤ 45. */
  const IP = { names: ['x1', 'x2'], sense: 'max', c: [5, 8], A: [[1, 1], [5, 9]], ops: ['<=', '<='], b: [6, 45] };
  /* Capital budgeting with binaries: factory LA (x₁), factory SF (x₂), warehouse LA (x₃), warehouse SF (x₄). */
  const CAP = { names: ['x1', 'x2', 'x3', 'x4'], sense: 'max', c: [9, 5, 6, 4], A: [[6, 3, 5, 2], [0, 0, 1, 1], [-1, 0, 1, 0], [0, -1, 0, 1], [1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]], ops: ['<=', '<=', '<=', '<=', '<=', '<=', '<=', '<='], b: [10, 1, 0, 0, 1, 1, 1, 1] };
  /** All integer points of the IP’s feasible region and the best one (brute force, for checking). */
  function lattice(budget = 45) { const pts = []; for (let a = 0; a <= 9; a++) for (let b = 0; b <= 6; b++) if (a + b <= 6 && 5 * a + 9 * b <= budget) pts.push([a, b, 5 * a + 8 * b]); return pts; }
  VCS.ipEx = { IP, CAP, lattice };

  VCS.defineTopic('integer-programming', {
    tagline: 'Real decisions are often <b>whole numbers</b> or <b>yes/no</b>: build 2 machines, not 2.25; open this plant or not. Integer programming adds these restrictions to an LP, and <b>rounding the LP answer</b> can be infeasible or far from optimal. <b>Branch and bound</b> splits the problem on fractional variables, uses LP values as <b>bounds</b>, and <b>prunes</b> whole subtrees.',
    A: {
      what: 'An integer programme (IP) is a linear programme in which some or all variables must take integer values: pure IP (all integer), mixed-integer programme (MIP, some continuous) and binary (0–1) programme. Binary variables model logical decisions: yⱼ = 1 if a project is chosen, a plant opened or a product launched. Standard formulation devices: mutually exclusive choices (y₁ + y₂ + y₃ ≤ 1), exactly one (Σyⱼ = 1, e.g. a single plant as sole producer), at most k of n (Σyⱼ ≤ k), contingent decisions (y₂ ≤ y₁: build the warehouse only where a factory is built), fixed charge (cost K·y + c·x with x ≤ M·y, so producing anything forces y = 1 and pays the set-up cost), either-or constraints (g₁(x) ≤ b₁ + M·y and g₂(x) ≤ b₂ + M(1 − y), so one of the two must hold), and k of N constraints with Σ(1 − yᵢ) ≥ k. The LP relaxation drops integrality; its optimum is an upper bound (for a max) on the IP optimum. Rounding the relaxation can violate constraints or miss the optimum by a wide margin. Branch and bound solves the IP exactly: solve the relaxation; if a variable xⱼ = v is fractional, branch into two subproblems with xⱼ ≤ ⌊v⌋ and xⱼ ≥ ⌈v⌉, which together keep every integer point but cut away the fractional optimum. Each subproblem’s LP value bounds everything beneath it. A node is fathomed (pruned) when its LP is infeasible, when its LP solution is integer (it becomes the incumbent if better), or when its bound is no better than the incumbent. The search ends when no live nodes remain; the incumbent is optimal. Cutting planes (e.g. Gomory cuts) instead add valid inequalities that remove the fractional point but no integer points; modern solvers combine both (branch and cut).',
      why: 'Many of the most valuable optimisation problems — facility location, scheduling, routing, capital budgeting, crew rostering, production with set-up costs — need integer or logical decisions that LP alone cannot represent.',
      problem: 'Optimise when decisions are indivisible or yes/no, and do it without enumerating every combination.',
      where: 'Plant and warehouse location, product selection, capital budgeting, scheduling and rostering, vehicle routing, network design, cutting stock, Excel Solver’s int and bin constraints.',
      happens: 'Formulate with integer/binary variables and linking constraints → solve the LP relaxation → if fractional, branch on a variable → solve both children → prune by infeasibility, integrality or bound → keep the best integer solution (incumbent) → stop when no live nodes remain.',
      model: '<b>Searching a library with a catalogue:</b> instead of opening every book (enumeration), you check the catalogue for each shelf (LP bound). If a shelf’s best possible match is worse than the book already in your hand (incumbent), you skip the whole shelf (prune). You only walk down aisles that could still beat what you have.',
      outcomes: ['Distinguish pure, mixed and binary integer programmes.', 'Formulate logical conditions with binary variables (fixed charge, either-or, at most k, contingent, single plant).', 'Explain why rounding the LP relaxation can fail.', 'Apply branch and bound: branching, bounding, fathoming and the incumbent.', 'Interpret the optimality gap between relaxation and incumbent.', 'Describe cutting planes and branch and cut.']
    },
    B: {
      title: 'Machines on a factory floor',
      story: 'A workshop chooses how many machines of type 1 (x₁, profit 5) and type 2 (x₂, profit 8) to install: at most 6 machines fit (x₁ + x₂ ≤ 6) and the budget allows 5x₁ + 9x₂ ≤ 45. The LP says 2.25 and 3.75 for a profit of 41.25 — but nobody installs a quarter machine. Rounding to (2, 4) breaks the budget; rounding down to (2, 3) earns only 34; even the best nearby point (3, 3) earns 39. Branch and bound splits on x₁ = 2.25 into x₁ ≤ 2 and x₁ ≥ 3. Searching the x₁ ≤ 2 side first, it finds (2, 3) with 34, then (1, 4) with 37, and finally (0, 5) with 40 — a point nobody would have guessed by rounding. The x₁ ≥ 3 node’s LP value is only 39, below the incumbent 40, so it is pruned without further work. The optimum is 0 type-1 and 5 type-2 machines, profit 40, within 1.25 of the LP bound.',
      life: [['🏭', 'Open a plant or not', 'Binary decision.'], ['🚚', 'Number of trucks to buy', 'General integer.'], ['💡', 'Pay a set-up cost only if you produce', 'Fixed charge.'], ['📚', 'Skip a shelf that cannot beat your book', 'Pruning by bound.'], ['🌳', 'Decision tree of yes/no splits', 'Branching.']],
      tech: [['LP relaxation', 'Drop integrality', ''], ['Branching', 'x ≤ ⌊v⌋ or x ≥ ⌈v⌉', ''], ['Bound', 'LP value of a node', ''], ['Incumbent', 'Best integer so far', ''], ['Fathoming', 'Infeasible, integer or dominated', '']],
      map: [['Quarter machine', 'Fractional LP value', ''], ['Splitting the search', 'Branching', ''], ['Best possible on a shelf', 'LP bound', ''], ['Book in hand', 'Incumbent', ''], ['Skip the shelf', 'Prune', '']],
      reality: 'Commercial MIP solvers (Gurobi, CPLEX, HiGHS, CBC, Excel Solver’s “Simplex LP” with integer constraints) use branch and cut with presolve, heuristics and strong branching, and report the optimality gap.'
    },
    C: {
      intro: 'Branch and bound as a tree: every node is an LP with extra bounds.',
      math: `<div class="formula">IP: max cᵀx, Ax ≤ b, x ≥ 0, xⱼ ∈ ℤ &nbsp;&nbsp; z<sub>IP</sub> ≤ z<sub>LP</sub> &nbsp;&nbsp; branch: xⱼ ≤ ⌊v⌋ ∨ xⱼ ≥ ⌈v⌉</div>
        <div class="formula" style="font-size:1rem">fixed charge: x ≤ M·y, cost K·y &nbsp;&nbsp; either-or: g₁ ≤ b₁ + My, g₂ ≤ b₂ + M(1 − y) &nbsp;&nbsp; prune if z<sub>node</sub> ≤ z<sub>incumbent</sub></div>`,
      diagram: {
        w: 1100, h: 210, title: 'Branch and bound loop', desc: 'Pick a live node and solve its LP relaxation. Infeasible nodes, integer solutions and nodes whose bound cannot beat the incumbent are fathomed; otherwise branch on a fractional variable into two children. When no live nodes remain the incumbent is optimal.',
        nodes: [['f', 10, 75, 150, 60, 'Formulate', 'integer / binary', 'blue'], ['lp', 200, 75, 170, 60, 'Solve node LP', 'relaxation', 'slate'], ['inf', 430, 0, 170, 50, 'Infeasible', 'fathom', 'red'], ['int', 430, 80, 170, 50, 'Integer', 'update incumbent', 'green'], ['bd', 430, 160, 170, 50, 'Bound ≤ incumbent', 'prune', 'red'], ['br', 660, 75, 190, 60, 'Branch', 'x ≤ ⌊v⌋ | x ≥ ⌈v⌉', 'amber'], ['opt', 910, 75, 170, 60, 'No live nodes', 'incumbent optimal', 'green']],
        edges: [['f', 'lp', ''], ['lp', 'inf', ''], ['lp', 'int', ''], ['lp', 'bd', ''], ['lp', 'br', 'fractional'], ['br', 'lp', 'children'], ['int', 'opt', ''], ['br', 'opt', 'done']]
      },
      legend: [['blue', 'Model'], ['amber', 'Branch'], ['green', 'Integer / optimal'], ['red', 'Fathomed']]
    },
    D: {
      intro: 'See the LP optimum sitting between integer points, rounding fail, and branch and bound slice the feasible region node by node while the tree grows on the right. Then watch a binary capital-budgeting model solved the same way.',
      whatif: 'Move the budget slider (RHS of 5x₁ + 9x₂ ≤ b): the LP optimum moves continuously, the integer optimum jumps between lattice points, and the tree changes shape.',
      reality: 'Every node is a real LP solved with the Big-M simplex engine with the branching bounds added as constraints; branching picks the most fractional variable and the search is depth-first.'
    },
    E: [
      ['Formulate', 'Integer and binary variables with linking constraints.', 'Model indivisible and logical decisions.', 'Binary tricks', 'Problem', 'IP / MIP model', 'Relax.'],
      ['LP relaxation', 'Drop integrality; solve the LP.', 'Upper bound; rounding is unreliable.', 'z_IP ≤ z_LP', 'IP', 'Fractional optimum, bound', 'Branch.'],
      ['Branch', 'Split on a fractional variable.', 'Remove the fractional point, keep all integer points.', 'x ≤ ⌊v⌋ | x ≥ ⌈v⌉', 'Node LP', 'Two child LPs', 'Solve children.'],
      ['Bound and prune', 'Fathom infeasible, integer or dominated nodes.', 'Avoid exploring hopeless subtrees.', 'Incumbent comparison', 'Child LP values', 'Live / fathomed nodes', 'Continue.'],
      ['Optimal solution', 'No live nodes left.', 'Incumbent is proven optimal.', 'Gap closes', 'Tree', 'Optimal integer plan', 'Interpret.'],
      ['Binary model', 'Capital budgeting with contingent and exclusive choices.', 'Logical constraints in practice.', '0–1 branch and bound', 'Binary IP', 'Chosen projects', 'Done.']
    ],
    F: [
      { term: 'Integer programme', alias: ['integer programming', 'integer program', 'ip', 'mip', 'milp', 'mixed integer', 'binary programming', '0-1 programming'], def: 'LP with some (MIP) or all (pure IP) variables restricted to integers; binary when restricted to 0/1.', purpose: 'Indivisible and logical decisions.', how: 'Add integrality to an LP.', example: 'Number of machines; open plant y ∈ {0, 1}.', related: 'LP', deep: '<p>Integer programming is NP-hard in general; LP is solvable in polynomial time.</p>' },
      { term: 'LP relaxation', alias: ['lp relaxation', 'relaxation', 'relaxed problem'], def: 'The IP with integrality removed.', purpose: 'Gives a bound and a starting point.', how: 'Solve with simplex.', example: '(2.25, 3.75), 41.25 ≥ 40.', related: 'Bound', deep: '<p>If the relaxation’s optimum happens to be integer, it is the IP optimum (e.g. transportation and assignment problems with integer data).</p>' },
      { term: 'Branch and bound', alias: ['branch and bound', 'b&b', 'branching', 'bounding', 'fathom', 'fathoming', 'prune'], def: 'Exact method that splits on fractional variables and prunes subproblems using LP bounds.', purpose: 'Avoids full enumeration.', how: 'Branch x ≤ ⌊v⌋ / x ≥ ⌈v⌉; fathom infeasible, integer or dominated nodes.', example: '9 nodes solve the machine problem.', related: 'Incumbent', deep: '<p>Node selection (depth-first vs best-bound) and branching variable choice greatly affect speed.</p>' },
      { term: 'Incumbent and optimality gap', alias: ['incumbent', 'optimality gap', 'mip gap', 'gap'], def: 'Incumbent: best integer solution found so far. Gap: (best bound − incumbent) / incumbent.', purpose: 'Pruning and stopping.', how: 'Prune nodes with bound ≤ incumbent.', example: 'Bound 41.25 vs 40: gap 3.1 % at the root.', related: 'Bound', deep: '<p>Solvers can stop at a small gap (e.g. 1 %) for large problems.</p>' },
      { term: 'Fixed-charge constraint', alias: ['fixed charge', 'set up cost', 'setup cost', 'big m constraint', 'linking constraint'], def: 'x ≤ M·y with cost K·y: producing x > 0 forces y = 1 and pays K.', purpose: 'Set-up / activation costs.', how: 'Choose M as a valid upper bound of x.', example: 'Plant activation cost.', related: 'Big-M', deep: '<p>Too large an M weakens the LP relaxation and slows branch and bound.</p>' },
      { term: 'Either-or and k-of-n constraints', alias: ['either or', 'either-or constraint', 'disjunctive constraint', 'k of n', 'at most k', 'mutually exclusive', 'contingent'], def: 'Binary switches that relax all but the required constraints; Σyⱼ ≤ k for choices; y₂ ≤ y₁ for contingent decisions.', purpose: 'Logic in linear form.', how: 'g₁ ≤ b₁ + My, g₂ ≤ b₂ + M(1 − y).', example: 'Exactly one plant: y_A + y_B + y_C = 1.', related: 'Binary variable', deep: '<p>If-then: if x > 0 then constraint g ≤ b must hold — use x ≤ My and g ≤ b + M(1 − y).</p>' },
      { term: 'Cutting plane', alias: ['cutting plane', 'gomory cut', 'valid inequality', 'branch and cut'], def: 'A constraint that removes the fractional LP optimum but no integer point.', purpose: 'Tighten the relaxation.', how: 'Derive from the tableau row (Gomory) or structure.', example: 'x₁ + 2x₂ ≤ 10 is valid for all integer points here.', related: 'Branch and cut', deep: '<p>Branch and cut adds cuts at every node of the branch-and-bound tree.</p>' }
    ],
    G: function () {
      const bb = O.branchBound(IP), cap = O.branchBound(CAP), root = bb.nodes[0];
      return {
        intro: 'max z = 5x₁ + 8x₂ s.t. x₁ + x₂ ≤ 6, 5x₁ + 9x₂ ≤ 45, x₁, x₂ ≥ 0 and integer.',
        steps: [
          ['LP relaxation and rounding', `<div class="calc">LP optimum (${root.x.map(f).join(', ')}), z = ${f(root.Z)} (upper bound)\nround (2, 4): 5·2 + 9·4 = 46 &gt; 45 infeasible\nround down (2, 3): z = 34;  (3, 3): z = 39</div>`],
          ['Branch and bound (depth-first, most fractional variable)', `<div class="calc">${bb.nodes.map(n => `node ${n.id}${n.parent === null ? '' : ` (child of ${n.parent}: ${n.label})`}: ${n.fate === 'infeasible' ? 'LP infeasible' : `x = (${n.x.map(v => f(+v.toFixed(6))).join(', ')}), z = ${f(+n.Z.toFixed(6))}`} → ${n.fate}${n.incumbent ? ' ★ incumbent' : ''}`).join('\n')}</div>`],
          ['Optimum', `<div class="calc">x = (${bb.best.x.map(v => f(+v.toFixed(6))).join(', ')}), z = ${f(+bb.best.Z.toFixed(6))}; ${bb.nodes.length} nodes; gap at the root (41.25 − 40)/40 = 3.1 %</div>`],
          ['Binary capital budgeting', `<div class="calc">max 9x₁ + 5x₂ + 6x₃ + 4x₄ (NPV)\n6x₁ + 3x₂ + 5x₃ + 2x₄ ≤ 10 (capital)\nx₃ + x₄ ≤ 1 (at most one warehouse)\nx₃ ≤ x₁, x₄ ≤ x₂ (warehouse only with a factory), xⱼ ∈ {0, 1}\nLP bound ${f(+cap.nodes[0].Z.toFixed(6))} → ${cap.nodes.length} nodes → x = (${cap.best.x.map(v => Math.round(v)).join(', ')}), NPV = ${f(+cap.best.Z.toFixed(6))}</div>`]
        ],
        result: `<p>Install ${Math.round(bb.best.x[0])} type-1 and ${Math.round(bb.best.x[1])} type-2 machines for profit ${Math.round(bb.best.Z)}; the binary model builds both factories and no warehouse, NPV ${Math.round(cap.best.Z)}.</p>`,
        interpret: 'The integer optimum is not next to the LP optimum: integer solutions must be searched for, not rounded.',
        tryit: ['A node’s LP value is 38 and the incumbent is 39. What happens?', '<div class="calc">38 ≤ 39 → <span class="hl">prune</span> (no integer point below can beat 39)</div>']
      };
    },
    H: {
      tables: [
        { title: 'Formulation devices with binary variables', head: ['Situation', 'Constraint'], rows: [['At most k of n projects', 'Σ yⱼ ≤ k'], ['Exactly one plant', 'y_A + y_B + y_C = 1'], ['B only if A (contingent)', 'y_B ≤ y_A'], ['Fixed charge', 'x ≤ M·y, cost K·y'], ['Either g₁ ≤ b₁ or g₂ ≤ b₂', 'g₁ ≤ b₁ + My, g₂ ≤ b₂ + M(1 − y)'], ['Production only at the chosen plant', 'hours at plant p ≤ capacity_p · y_p']] },
        { title: 'Ways to get integer answers', head: ['Approach', 'Guarantee', 'Effort'], rows: [['Round the LP', 'None (may be infeasible)', 'Trivial'], ['Complete enumeration', 'Optimal', 'Exponential'], ['Branch and bound', 'Optimal', 'Usually far fewer nodes'], ['Cutting planes', 'Optimal (in theory)', 'Many cuts'], ['Branch and cut (solvers)', 'Optimal or gap', 'Practical standard']] }
      ],
      choose: { options: ['LP is enough', 'Integer variables', 'Binary variables'], questions: [['Litres of paint to mix', [3, 0, 0], [1, 0, 0], 'Divisible.'], ['Number of buses to buy', [0, 3, 0], [0, 1, 0], 'Indivisible quantity.'], ['Whether to open a warehouse', [0, 1, 3], [0, 0, 1], 'Yes/no.']] }
    },
    I: {
      adv: [['Models logic and indivisibility', 'Set-ups, selections, sequences.'], ['Exact with branch and bound', 'Proven optimum.'], ['Bounds measure quality', 'Optimality gap.'], ['Supported by Excel Solver and solvers', 'int / bin constraints.']],
      dis: [['Can be very slow', 'NP-hard in general.'], ['Weak big-M formulations', 'Poor bounds.'], ['Little sensitivity information', 'No shadow prices as in LP.']],
      lim: [['Size', 'Many binaries explode the tree.'], ['Formulation matters', 'Tight vs weak models.'], ['Linear only', 'Nonlinear integer problems are harder.']],
      apps: [['Facility location', ''], ['Capital budgeting', ''], ['Scheduling and rostering', ''], ['Network and supply chain design', '']]
    },
    J: {
      defs: [['LP relaxation', `The IP without ${kw('integrality')}; its value is a ${kw('bound')} on the IP optimum.`], ['Branch and bound', `Split on a ${kw('fractional variable')}, solve child LPs, ${kw('prune')} by infeasibility, integrality or bound.`], ['Fixed-charge constraint', `${kw('x ≤ M·y')} with cost K·y so any production pays the set-up cost.`]],
      two: [['Why not just round the LP solution?', `<p>Rounded points may be ${kw('infeasible')} or far from optimal.</p>`], ['When is a node fathomed?', `<p>LP ${kw('infeasible')}, LP solution ${kw('integer')}, or bound ${kw('≤ incumbent')} (max).</p>`], ['What does the incumbent do?', `<p>It is the best integer solution so far and is used to ${kw('prune')} nodes.</p>`]],
      five: [['Formulate: three products, at most two produced, exactly one of three plants as sole producer, with plant hour limits.', '<p>xⱼ ≥ 0 production, yⱼ ∈ {0,1} product chosen, zₚ ∈ {0,1} plant chosen; xⱼ ≤ Mⱼyⱼ; Σyⱼ ≤ 2; Σzₚ = 1; Σⱼ hₚⱼxⱼ ≤ Hₚ + M(1 − zₚ) for each plant; max profit.</p>'], ['Explain branching on x₁ = 2.25.', '<p>Children x₁ ≤ 2 and x₁ ≥ 3; the strip 2 < x₁ < 3 contains no integer points, so nothing is lost.</p>']],
      ten: [['Solve max 5x₁ + 8x₂ s.t. x₁ + x₂ ≤ 6, 5x₁ + 9x₂ ≤ 45, x integer by branch and bound, drawing the tree and explaining each fathoming decision.', '<p>Root (2.25, 3.75) 41.25 → x₁ ≤ 2: (2, 3.89) 41.11 → x₂ ≤ 3: (2, 3) 34 incumbent; x₂ ≥ 4: (1.8, 4) 41 → x₁ ≤ 1: (1, 4.44) 40.56 → x₂ ≤ 4: (1, 4) 37 incumbent; x₂ ≥ 5: (0, 5) 40 incumbent; x₁ ≥ 2 (with x₂ ≥ 4): infeasible; x₁ ≥ 3: (3, 3) 39 ≤ 40 pruned. Optimum (0, 5), 40.</p>']],
      numerical: [['LP bound 120, incumbent 114. Gap?', '<div class="calc">(120 − 114)/114 = <span class="hl">5.3 %</span></div>'], ['How many 0/1 combinations does complete enumeration of 30 binaries check?', '<div class="calc">2³⁰ ≈ <span class="hl">1.07 × 10⁹</span></div>']],
      marks: '<ul class="mb-0"><li>Formulation: 3.</li><li>Tree with LP values: 5.</li><li>Fathoming reasons and answer: 2.</li></ul>',
      keywords: ['integer', 'binary', 'LP relaxation', 'branch and bound', 'incumbent', 'fathom', 'prune', 'fixed charge', 'either-or', 'cutting plane']
    },
    K: [
      { t: 'mcq', q: 'For a maximisation IP, the LP relaxation value is…', o: ['A lower bound', 'An upper bound', 'Always equal to the IP optimum', 'Unrelated'], a: 1, why: 'Relaxing can only help.', no: ['Reversed.', null, 'Only sometimes.', 'No.'] },
      { t: 'tf', q: 'True or false: rounding the LP optimum always gives a feasible integer solution.', a: false, why: '(2, 4) violates the budget.' },
      { t: 'fill', q: 'The best integer solution found so far is called the ____.', a: ['incumbent'], why: 'Used for pruning.' },
      { t: 'num', q: 'Branching on x₂ = 3.75. What is the RHS of the “≥” branch?', a: 4, tol: 0, why: '⌈3.75⌉.' },
      { t: 'mcq', q: 'A node’s LP value is 37 and the incumbent is 40 (max). The node is…', o: ['Branched', 'Pruned by bound', 'The new incumbent', 'Infeasible'], a: 1, why: '37 ≤ 40.', no: ['Not worth it.', null, 'Worse.', 'It has a value.'] },
      { t: 'scn', q: 'Plant activation costs 100,000 only if the plant produces anything. Model?', o: ['Add 100,000 to every unit cost', 'x ≤ M·y and cost 100,000·y with y binary', 'Integer x only', 'Ignore it'], a: 1, why: 'Fixed charge.', no: ['Wrong scaling.', null, 'Does not trigger the charge.', 'Changes the answer.'] },
      { t: 'order', q: 'Order a branch-and-bound step.', o: ['Select a live node', 'Solve its LP relaxation', 'Fathom if infeasible, integer or dominated', 'Otherwise branch on a fractional variable into two children'], why: 'Procedure.' },
      { t: 'match', q: 'Match the logic to the constraint.', o: [['At most two of three', 'y₁ + y₂ + y₃ ≤ 2'], ['Exactly one plant', 'z_A + z_B + z_C = 1'], ['B only if A', 'y_B ≤ y_A'], ['Set-up cost', 'x ≤ M·y']], why: 'Formulation devices.' },
      { t: 'tf', q: 'True or false: branching x ≤ 2 and x ≥ 3 removes no integer points.', a: true, why: 'Only the open strip (2, 3) is removed.' },
      { t: 'num', q: 'LP bound 50, incumbent 48. Optimality gap in percent (relative to incumbent, 2 d.p.)?', a: 4.17, tol: 0.01, why: '2/48.' },
      { t: 'mcq', q: 'A Gomory cut…', o: ['Removes some integer solutions', 'Removes the fractional LP optimum but no integer point', 'Changes the objective', 'Is only for binary problems'], a: 1, why: 'Valid inequality.', no: ['Must not.', null, 'No.', 'General.'] }
    ],
    L: { scenario: 'Explain how branch and bound finds the optimal integer solution and why simply rounding the LP solution is not enough.', model: '<p>“Integer programmes restrict some variables to whole numbers or to <b>0–1</b> decisions. Their <b>LP relaxation</b> drops this and gives a <b>bound</b>, but <b>rounding</b> its answer can be <b>infeasible</b> or poor. <b>Branch and bound</b> solves the relaxation, picks a fractional variable xⱼ = v and <b>branches</b> into xⱼ ≤ ⌊v⌋ and xⱼ ≥ ⌈v⌉, which removes the fractional point but no integer points. Each child is an LP whose value bounds its subtree. A node is <b>fathomed</b> if it is infeasible, if its solution is integer — updating the <b>incumbent</b> — or if its bound cannot beat the incumbent. When no live nodes remain, the incumbent is optimal.”</p>', checklist: ['Integer / binary', 'Relaxation bound', 'Rounding fails', 'Branching rule', 'Three fathoming tests', 'Incumbent', 'Termination'] },
    M: {
      myths: [['Round the LP and you are done.', 'May be infeasible or suboptimal.', ''], ['The integer optimum is near the LP optimum.', '(0, 5) vs (2.25, 3.75).', ''], ['Branch and bound enumerates everything.', 'Bounds prune most of the tree.', ''], ['Bigger M is safer.', 'It weakens the relaxation and slows the search.', ''], ['IPs have shadow prices like LPs.', 'Sensitivity is much weaker for integer problems.', '']],
      sheet: { def: 'Optimisation with integer or binary decisions.', flow: 'formulate → LP relaxation → branch on fractional → bound → prune → incumbent optimal', points: ['z_IP ≤ z_LP (max).', 'Branch: x ≤ ⌊v⌋ | x ≥ ⌈v⌉.', 'Fathom: infeasible, integer, or bound ≤ incumbent.', 'Fixed charge: x ≤ My.', 'Either-or: + My and + M(1 − y).'], keywords: ['relaxation', 'branch', 'bound', 'incumbent', 'binary'], formula: 'x ≤ ⌊v⌋ ∨ x ≥ ⌈v⌉' }
    }
  });
})();
