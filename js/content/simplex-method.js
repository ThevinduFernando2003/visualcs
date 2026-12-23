/* VisualCS content — the simplex method: standard form, the tableau and pivoting, Big-M and two-phase methods for ≥ and = constraints, the dual simplex method and special cases (sections A–M). Simulation: js/viz/simplex-method.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const O = VCS.or, f = O.frac;
  /* Paint mix (all ≤): max 5x₁ + 4x₂. */
  const PAINT = { names: ['x1', 'x2'], sense: 'max', c: [5, 4], A: [[6, 4], [1, 2], [-1, 1], [0, 1]], ops: ['<=', '<=', '<=', '<='], b: [24, 6, 1, 2] };
  /* Mixed constraints: min 4x₁ + x₂ with an equality and a ≥ row (needs artificials). */
  const MIXED = { names: ['x1', 'x2'], sense: 'min', c: [4, 1], A: [[3, 1], [4, 3], [1, 2]], ops: ['=', '>=', '<='], b: [3, 6, 4] };
  /* Dual simplex: min 3x₁ + 2x₂, every cost ≥ 0 so the slack basis is already optimal but infeasible. */
  const DUALEX = { names: ['x1', 'x2'], sense: 'min', c: [3, 2], A: [[3, 1], [4, 3], [1, 1]], ops: ['>=', '>=', '<='], b: [3, 6, 3] };
  const SPECIAL = {
    unbounded: { names: ['x1', 'x2'], sense: 'max', c: [2, 1], A: [[1, -1], [2, -1]], ops: ['<=', '<='], b: [10, 40] },
    infeasible: { names: ['x1', 'x2'], sense: 'max', c: [3, 2], A: [[2, 1], [3, 4]], ops: ['<=', '>='], b: [2, 12] },
    alternative: { names: ['x1', 'x2'], sense: 'max', c: [2, 4], A: [[1, 2], [1, 1]], ops: ['<=', '<='], b: [5, 4] },
    degenerate: { names: ['x1', 'x2'], sense: 'max', c: [3, 9], A: [[1, 4], [1, 2]], ops: ['<=', '<='], b: [8, 4] }
  };
  /** One row of text per tableau line: Basic | columns | RHS. */
  function rows(res, st) {
    const cols = res.cols.filter((_, j) => st.active[j]), idx = res.cols.map((_, j) => j).filter(j => st.active[j]);
    const out = [['Basic', ...cols.map(c => c.name), 'RHS']];
    out.push(['z', ...idx.map(j => O.fmtP(st.r[j])), O.fmtP(st.z)]);
    st.basis.forEach((b, i) => out.push([res.cols[b].name, ...idx.map(j => f(st.T[i][j])), f(st.rhs[i])]));
    return out;
  }
  const show = (res, st) => rows(res, st).map(r => r.map(v => String(v).padStart(8)).join('')).join('\n');
  VCS.simplexEx = { PAINT, MIXED, DUALEX, SPECIAL, rows, show };

  VCS.defineTopic('simplex-method', {
    tagline: 'The graphical method stops at two variables; the <b>simplex method</b> does not. It walks from <b>corner to corner</b> of the feasible region, one <b>pivot</b> at a time, always uphill. <b>Big-M</b> and the <b>two-phase method</b> handle ≥ and = constraints with <b>artificial variables</b>, and the <b>dual simplex</b> starts optimal but infeasible and repairs feasibility.',
    A: {
      what: 'A linear programme maximises or minimises cᵀx subject to linear constraints and x ≥ 0. Its optimum, when one exists, is at a corner point (extreme point) of the feasible region. Algebraically a corner is a basic feasible solution: put every constraint in equation form (add a slack sᵢ to a ≤ row, subtract a surplus eᵢ from a ≥ row), choose m basic variables for the m equations, set the other n non-basic variables to zero and solve. The simplex method stores the system in a tableau whose objective row holds the reduced costs zⱼ − cⱼ. For a maximisation, if any reduced cost is negative, increasing that non-basic variable improves z: it is the entering variable (Dantzig’s rule picks the most negative). The minimum-ratio test RHSᵢ / aᵢⱼ over positive entries of the entering column decides how far it can increase before a basic variable hits zero: that row’s variable leaves. A pivot (Gauss–Jordan elimination on the pivot element) moves to the adjacent corner. When every reduced cost is ≥ 0 the tableau is optimal. If the entering column has no positive entry the problem is unbounded. For ≥ and = rows there is no obvious starting basis, so artificial variables Rᵢ are added. The Big-M method gives each a huge penalty −M in a maximisation (or +M in a minimisation) so that the simplex drives them out; the two-phase method first minimises the sum of artificials (Phase I) and, if that minimum is zero, drops them and optimises the real objective from the feasible basis found (Phase II). If an artificial stays positive at the optimum, the problem is infeasible. The dual simplex method starts from a basis that is optimal (all reduced costs ≥ 0) but infeasible (some RHS negative): the most negative RHS row leaves, and the entering column is chosen by the minimum ratio |zⱼ − cⱼ| / |aᵣⱼ| over negative row entries, which keeps optimality while restoring feasibility.',
      why: 'Simplex solves problems with thousands of variables and constraints — production mixes, blending, scheduling, logistics — and its tableau also delivers shadow prices and sensitivity ranges. It is the engine inside Excel Solver’s LP mode and every commercial LP solver.',
      problem: 'Find the best corner of a feasible region in many dimensions without enumerating all corners.',
      where: 'Production planning, diet and blending, refinery operations, transport and staffing, portfolio and budgeting models, and as the inner solver in integer programming.',
      happens: 'Standard form → initial basic feasible solution (slacks, or artificials with Big-M / Phase I) → choose entering variable (most negative reduced cost) → ratio test chooses the leaving variable → pivot → repeat until no reduced cost is negative.',
      model: '<b>Climbing a gem’s edges:</b> the feasible region is a cut gemstone. You stand on a corner and look along each edge. If some edge goes uphill, walk along it to the next corner — that is one pivot. When no edge goes up, you are at the top. Artificial variables are a temporary ladder that gets you onto the gem when you start in mid-air.',
      outcomes: ['Convert an LP to standard (equation) form with slack, surplus and artificial variables.', 'Build the initial simplex tableau and identify the basic feasible solution.', 'Apply the entering-variable and minimum-ratio rules and pivot.', 'Solve problems with ≥ and = constraints by Big-M and by the two-phase method.', 'Apply the dual simplex method.', 'Recognise unbounded, infeasible, degenerate and alternative-optima tableaux.']
    },
    B: {
      title: 'Mixing paint',
      story: 'A paint company makes exterior paint (x₁ tons) and interior paint (x₂ tons) at profits of 5 and 4 (thousand rupees per ton). Raw material 1 allows 6x₁ + 4x₂ ≤ 24, raw material 2 allows x₁ + 2x₂ ≤ 6, interior can exceed exterior by at most one ton (−x₁ + x₂ ≤ 1) and interior demand is at most 2 tons. The first tableau has all four slacks basic: nothing is produced and z = 0. x₁ has the most negative reduced cost (−5), and the ratio test (24/6 = 4 against 6/1 = 6) says raw material 1 runs out first, so s₁ leaves: the company now makes 4 tons of exterior paint for z = 20. In the new tableau x₂ still has reduced cost −2/3; the ratio test picks raw material 2, and the next pivot reaches x₁ = 3, x₂ = 1.5 with z = 21. Every reduced cost is now ≥ 0 — the plan is optimal, and the slack-column entries 3/4 and 1/2 are the values of one extra ton of each raw material.',
      life: [['🧗', 'Climbing edge to edge', 'Pivots move to adjacent corners.'], ['🎛️', 'Swapping one worker for another', 'Entering and leaving variables.'], ['🪜', 'A temporary ladder', 'Artificial variables.'], ['💰', 'What is one more ton worth?', 'Shadow prices in the final tableau.'], ['🏭', 'Production plan', 'The optimal basis.']],
      tech: [['Tableau', 'Equations in a grid', ''], ['Reduced cost zⱼ − cⱼ', 'Rate of change of z', ''], ['Ratio test', 'Keeps x ≥ 0', ''], ['Pivot', 'Gauss–Jordan step', ''], ['Artificial variable', 'Starting basis for ≥ / =', '']],
      map: [['Corner of the region', 'Basic feasible solution', ''], ['Walking an edge', 'Pivot', ''], ['Slope of the edge', 'Reduced cost', ''], ['Running out of a resource', 'Ratio test winner', ''], ['Top of the gem', 'Optimal tableau', '']],
      reality: 'Real solvers use the revised simplex method with LU factorisations, bound handling and anti-cycling rules, or interior-point methods for very large models; Excel Solver uses “Simplex LP”.'
    },
    C: {
      intro: 'From formulation to optimal tableau: every path starts with a basis and ends with non-negative reduced costs.',
      math: `<div class="formula">entering: most negative zⱼ − cⱼ &nbsp;&nbsp; leaving: min { RHSᵢ / aᵢₑ : aᵢₑ &gt; 0 } &nbsp;&nbsp; optimal: all zⱼ − cⱼ ≥ 0 (max)</div>
        <div class="formula" style="font-size:1rem">Big-M: max z − Σ M·Rᵢ &nbsp;&nbsp; Phase I: min r = Σ Rᵢ (must reach 0) &nbsp;&nbsp; dual simplex: leave most negative RHS, enter min |zⱼ − cⱼ| / |aᵣⱼ|</div>`,
      diagram: {
        w: 1100, h: 210, title: 'The simplex workflow', desc: 'An LP is put in standard form. With only ≤ rows the slacks form the first basis; ≥ and = rows need artificial variables handled by Big-M or Phase I. Iterations choose an entering and a leaving variable and pivot until the tableau is optimal, unbounded or shows infeasibility.',
        nodes: [['lp', 10, 75, 150, 60, 'LP model', 'max/min cᵀx', 'slate'], ['sf', 200, 75, 170, 60, 'Standard form', '+ slack / − surplus', 'blue'], ['sl', 420, 10, 180, 56, 'Slack basis', 'all ≤ rows', 'green'], ['ar', 420, 140, 180, 56, 'Artificials', 'Big-M or Phase I', 'amber'], ['it', 650, 75, 190, 60, 'Iterate', 'enter → ratio → pivot', 'purple'], ['op', 890, 10, 200, 56, 'Optimal', 'all zⱼ − cⱼ ≥ 0', 'green'], ['sp', 890, 140, 200, 56, 'Unbounded / infeasible', 'no ratio / R > 0', 'red']],
        edges: [['lp', 'sf', ''], ['sf', 'sl', '≤ only'], ['sf', 'ar', '≥ or ='], ['sl', 'it', ''], ['ar', 'it', ''], ['it', 'it', 'repeat'], ['it', 'op', ''], ['it', 'sp', '']]
      },
      legend: [['blue', 'Modelling'], ['amber', 'Starting basis'], ['purple', 'Iterations'], ['green', 'Optimal'], ['red', 'Special case']]
    },
    D: {
      intro: 'Each frame is a real tableau. The left panel shows where the current basic solution sits in the (x₁, x₂) plane — filled when it is feasible, hollow when artificials are still positive or a RHS is negative. Watch the paint problem climb corner to corner, Big-M and two-phase reach the same answer from outside the region, and the dual simplex approach from the infeasible side.',
      whatif: 'Move the profit of exterior paint (c₁) slider: the simplex path and the optimal corner change once the objective line becomes steeper than a constraint.',
      reality: 'Every number is computed by the tableau engine: Dantzig’s entering rule, the minimum-ratio test, Gauss–Jordan pivots, symbolic M in the objective row.'
    },
    E: [
      ['Standard form', 'Add slack, surplus and artificial variables.', 'Equations give a starting basis.', 'Slack = unused resource', 'LP', 'Equations + initial basis', 'Tabulate.'],
      ['Tableau and pivots', 'Enter most negative, ratio test, pivot.', 'Move to a better adjacent corner.', 'Gauss–Jordan', 'Tableau', 'New basis', 'Repeat until optimal.'],
      ['Big-M method', 'Penalise artificials by M.', 'Handles ≥ and = rows in one pass.', 'Symbolic M row', 'Artificial basis', 'Optimum, R = 0', 'Or use two phases.'],
      ['Two-phase method', 'Phase I minimises ΣR; Phase II optimises z.', 'Avoids choosing a numeric M.', 'Feasibility first', 'Artificial basis', 'Feasible then optimal basis', 'Same optimum.'],
      ['Dual simplex', 'Leave most negative RHS; ratio on costs.', 'Start optimal, restore feasibility.', 'Optimality kept', 'Optimal-infeasible basis', 'Feasible optimum', 'Used after adding constraints.'],
      ['Special cases', 'Unbounded, infeasible, alternative, degenerate.', 'Interpret what the tableau says.', 'Tableau signals', 'Final tableau', 'Diagnosis', 'Check the model.']
    ],
    F: [
      { term: 'Basic feasible solution', alias: ['basic feasible solution', 'bfs', 'basic solution', 'basic variable', 'non-basic variable', 'basis'], def: 'Solution with m basic variables solved from the equations and the rest set to zero, all ≥ 0.', purpose: 'Algebraic form of a corner point.', how: 'Choose m columns; set others to 0; solve.', example: 'Slack basis: x = 0, s = b.', related: 'Extreme point', deep: '<p>Each basic feasible solution is a vertex of the feasible polyhedron; adjacent vertices differ in one basic variable.</p>' },
      { term: 'Slack, surplus and artificial variables', alias: ['slack variable', 'surplus variable', 'artificial variable', 'slack', 'surplus', 'artificial'], def: 'Slack: unused amount in a ≤ row. Surplus: excess above a ≥ row. Artificial: a temporary basic variable for ≥ and = rows.', purpose: 'Turn inequalities into equations with a starting basis.', how: '≤: +s. ≥: −e + R. =: +R.', example: '4x₁ + 3x₂ − e₂ + R₂ = 6.', related: 'Standard form', deep: '<p>Artificials have no physical meaning and must be zero in any feasible solution.</p>' },
      { term: 'Reduced cost', alias: ['reduced cost', 'zj - cj', 'zj-cj', 'objective row', 'relative cost'], def: 'zⱼ − cⱼ: the change in z per unit increase of a non-basic variable (sign depends on convention).', purpose: 'Chooses the entering variable; signals optimality.', how: 'cᴮB⁻¹aⱼ − cⱼ.', example: '−5 for x₁ in the first paint tableau.', related: 'Shadow price', deep: '<p>In the optimal tableau the reduced costs of slack columns are the shadow prices.</p>' },
      { term: 'Minimum-ratio test', alias: ['ratio test', 'minimum ratio test', 'leaving variable', 'pivot row'], def: 'Choose the leaving row by the smallest RHSᵢ / aᵢₑ with aᵢₑ > 0.', purpose: 'Keeps every basic variable non-negative.', how: 'Ignore zero and negative entries.', example: '24/6 = 4 beats 6/1 = 6.', related: 'Degeneracy', deep: '<p>A tie in the ratio test produces a degenerate basic variable equal to zero in the next tableau.</p>' },
      { term: 'Big-M method', alias: ['big m', 'big-m', 'big m method', 'penalty method'], def: 'Add artificials with a huge penalty M in the objective so the simplex removes them.', purpose: 'One-pass start for ≥ and = rows.', how: 'Max: −MRᵢ; min: +MRᵢ; eliminate R from the z-row first.', example: 'Initial z-row −7M + 4 for x₁ (max −z form).', related: 'Two-phase', deep: '<p>Keep M symbolic (a·M + b) to avoid rounding problems with a numeric big number.</p>' },
      { term: 'Two-phase method', alias: ['two phase', 'two-phase method', 'phase i', 'phase ii', 'phase 1', 'phase 2'], def: 'Phase I minimises the sum of artificials; Phase II optimises the real objective from the basis found.', purpose: 'Feasibility first, no M.', how: 'r = ΣRᵢ → 0, drop R columns, restore objective.', example: 'Phase I ends at (3/5, 6/5).', related: 'Big-M', deep: '<p>If the Phase I optimum is positive, no feasible solution exists.</p>' },
      { term: 'Dual simplex method', alias: ['dual simplex', 'dual simplex method'], def: 'Keeps the tableau optimal while removing negative RHS values.', purpose: 'Start from an optimal-infeasible basis; re-optimise after adding a constraint or lowering a RHS.', how: 'Leave most negative RHS; enter min |zⱼ − cⱼ / aᵣⱼ| over aᵣⱼ < 0.', example: 'min 3x₁ + 2x₂ with ≥ rows.', related: 'Duality', deep: '<p>It is the primal simplex applied to the dual problem, carried out on the primal tableau.</p>' }
    ],
    G: function () {
      const r1 = O.simplex(PAINT, 'bigM'), s1 = r1.phases[0].steps, bm = O.simplex(MIXED, 'bigM'), tp = O.simplex(MIXED, 'twoPhase'), ds = O.simplex(DUALEX, 'dual');
      const name = (res, j) => res.cols[j].name;
      return {
        intro: 'Paint mix: max z = 5x₁ + 4x₂ s.t. 6x₁ + 4x₂ ≤ 24, x₁ + 2x₂ ≤ 6, −x₁ + x₂ ≤ 1, x₂ ≤ 2. Mixed: min z = 4x₁ + x₂ s.t. 3x₁ + x₂ = 3, 4x₁ + 3x₂ ≥ 6, x₁ + 2x₂ ≤ 4.',
        steps: [
          ['Initial tableau (slack basis)', `<div class="calc">${show(r1, s1[0])}\nentering ${name(r1, s1[0].enter)} (most negative), ratios ${s1[0].ratios.map(q => q === null ? '—' : f(q)).join(', ')} → leaving ${name(r1, s1[0].basis[s1[0].leave])}</div>`],
          ['After pivots', `<div class="calc">${show(r1, s1[1])}\nentering ${name(r1, s1[1].enter)}, leaving ${name(r1, s1[1].basis[s1[1].leave])}\n\n${show(r1, s1[2])}\nall reduced costs ≥ 0 → optimal x₁ = ${f(r1.x[0])}, x₂ = ${f(r1.x[1])}, z = ${f(r1.Z)}</div>`],
          ['Big-M (as max −z)', `<div class="calc">${bm.phases[0].steps.map((st, k) => `tableau ${k}: z-row RHS ${O.fmtP(st.z)}${st.enter !== undefined ? `, enter ${name(bm, st.enter)}, leave ${name(bm, st.basis[st.leave])}` : ' (optimal)'}`).join('\n')}\nx₁ = ${f(bm.x[0])}, x₂ = ${f(bm.x[1])}, min z = ${f(bm.Z)}</div>`],
          ['Two-phase', `<div class="calc">Phase I: ${tp.phases[0].steps.length - 1} pivots, r = ${f(-tp.phases[0].steps[tp.phases[0].steps.length - 1].z.c)} → feasible basis {${tp.phases[0].steps[tp.phases[0].steps.length - 1].basis.map(b => name(tp, b)).join(', ')}}\nPhase II: ${tp.phases[1].steps.length - 1} pivot(s) → x₁ = ${f(tp.x[0])}, x₂ = ${f(tp.x[1])}, min z = ${f(tp.Z)} (same as Big-M)</div>`],
          ['Dual simplex: min 3x₁ + 2x₂, 3x₁ + x₂ ≥ 3, 4x₁ + 3x₂ ≥ 6, x₁ + x₂ ≤ 3', `<div class="calc">${ds.phases[0].steps.map((st, k) => `tableau ${k}: RHS (${st.rhs.map(f).join(', ')})${st.leave !== undefined ? ` → leave ${name(ds, st.basis[st.leave])}, enter ${name(ds, st.enter)}` : ' all ≥ 0 → optimal'}`).join('\n')}\nx₁ = ${f(ds.x[0])}, x₂ = ${f(ds.x[1])}, min z = ${f(ds.Z)}</div>`]
        ],
        result: `<p>The paint company should make ${f(r1.x[0])} tons of exterior and ${f(r1.x[1])} tons of interior paint for a profit of ${f(r1.Z)} thousand. Big-M and two-phase both give x = (${bm.x.map(f).join(', ')}), z = ${f(bm.Z)}.</p>`,
        interpret: 'Binding constraints have zero slack (raw materials 1 and 2 here); the slack-column reduced costs 3/4 and 1/2 in the final paint tableau are how much z rises per extra ton of each raw material.',
        tryit: ['First tableau: z-row (−3, −2, 0, 0), x₁ column (2, 1), RHS (8, 5). Entering and leaving?', '<div class="calc">enter x₁ (−3); ratios 8/2 = 4, 5/1 = 5 → row 1 leaves</div>']
      };
    },
    H: {
      tables: [
        { title: 'Starting a simplex: which method?', head: ['Situation', 'Method', 'Starting basis', 'Watch out for'], rows: [['All ≤ rows, b ≥ 0', 'Primal simplex', 'Slacks', '—'], ['≥ or = rows', 'Big-M', 'Slacks + artificials', 'Eliminate R from the z-row first'], ['≥ or = rows', 'Two-phase', 'Artificials (Phase I)', 'Drop R before Phase II'], ['Costs optimal, RHS negative', 'Dual simplex', 'Slacks after multiplying ≥ rows by −1', 'Needs all zⱼ − cⱼ ≥ 0'], ['Constraint added to a solved LP', 'Dual simplex', 'Previous optimal basis', 'New row violates feasibility']] },
        { title: 'Reading a tableau', head: ['Signal', 'Meaning'], rows: [['All zⱼ − cⱼ ≥ 0 (max)', 'Optimal'], ['Entering column has no positive entry', 'Unbounded'], ['Artificial basic and positive at the optimum', 'Infeasible'], ['Non-basic variable with zⱼ − cⱼ = 0 at the optimum', 'Alternative optima'], ['A basic variable equal to 0', 'Degenerate (ties in the ratio test)']] }
      ],
      choose: { options: ['Primal simplex', 'Big-M / two-phase', 'Dual simplex'], questions: [['Every constraint is ≤ with non-negative RHS', [3, 0, 0], [1, 0, 0], 'Slacks start it.'], ['A demand constraint must be met exactly', [0, 3, 1], [0, 1, 0], 'Needs an artificial.'], ['A new cut is added to an already optimal tableau', [0, 0, 3], [0, 0, 1], 'Optimality is kept; feasibility is repaired.']] }
    },
    I: {
      adv: [['Handles many variables', 'Thousands of constraints routinely.'], ['Exact corner solution', 'No approximation.'], ['Sensitivity for free', 'Shadow prices in the final tableau.'], ['Detects special cases', 'Unbounded, infeasible, alternative optima.']],
      dis: [['Worst case exponential', 'Klee–Minty cubes.'], ['Manual work is error-prone', 'Many fractions.'], ['Big-M needs care', 'A numeric M causes rounding errors.']],
      lim: [['Linear only', 'No curved objectives or constraints.'], ['Continuous variables', 'Integer decisions need branch and bound.'], ['Deterministic data', 'Uncertain coefficients need sensitivity or stochastic models.']],
      apps: [['Production mix', ''], ['Blending and diet', ''], ['Staff scheduling', ''], ['Transport and logistics', '']]
    },
    J: {
      defs: [['Basic feasible solution', `A solution with m ${kw('basic variables')} from the constraint equations and the rest zero, all non-negative — a ${kw('corner point')}.`], ['Minimum-ratio test', `Leaving row = ${kw('smallest RHS / positive pivot-column entry')}, which keeps the next solution feasible.`], ['Artificial variable', `A temporary variable giving ≥ and = rows a ${kw('starting basis')}; it must be ${kw('zero')} in a feasible solution.`]],
      two: [['When is a maximisation tableau optimal?', `<p>When every ${kw('zⱼ − cⱼ ≥ 0')}.</p>`], ['How does the tableau show unboundedness?', `<p>The entering column has ${kw('no positive entry')}, so no ratio limits the increase.</p>`], ['Why are artificials penalised by M?', `<p>So that any solution with ${kw('R > 0')} is worse than every feasible one, forcing them out.</p>`]],
      five: [['Explain the two-phase method and how infeasibility is detected.', '<p>Phase I minimises ΣRᵢ from the artificial basis; if the minimum is 0, drop R columns and optimise z in Phase II; a positive Phase I optimum means infeasible.</p>'], ['Explain the dual simplex rules and when the method is used.', '<p>Requires optimal reduced costs; leaving = most negative RHS; entering = min |zⱼ − cⱼ| / |aᵣⱼ| for aᵣⱼ < 0; used when ≥ constraints have positive costs or after adding a constraint / reducing a RHS.</p>']],
      ten: [['Solve min z = 4x₁ + x₂ s.t. 3x₁ + x₂ = 3, 4x₁ + 3x₂ ≥ 6, x₁ + 2x₂ ≤ 4 by the Big-M method and by the two-phase method, showing every tableau, and interpret the binding constraints.', '<p>Standard form with R₁, e₂, R₂, s₃ → Big-M three pivots → x = (2/5, 9/5), z = 17/5; Phase I two pivots to r = 0, Phase II one pivot → same; rows 1 and 3 are binding (3x₁ + x₂ = 3, x₁ + 2x₂ = 4) and row 2 has surplus e₂ = 1 (4x₁ + 3x₂ = 7).</p>']],
      numerical: [['z-row entries −3, −1, 2; which enters (max)?', '<div class="calc"><span class="hl">the −3 column</span></div>'], ['Pivot column (4, 0, 2), RHS (12, 5, 6): leaving row?', '<div class="calc">12/4 = 3, 6/2 = 3 → tie; pick row 1 (degenerate next)</div>']],
      marks: '<ul class="mb-0"><li>Standard form: 2.</li><li>Tableaux and pivots: 5.</li><li>Answer and interpretation: 3.</li></ul>',
      keywords: ['standard form', 'slack', 'surplus', 'artificial', 'basic feasible solution', 'entering variable', 'ratio test', 'pivot', 'Big-M', 'two-phase', 'dual simplex', 'degenerate', 'unbounded']
    },
    K: [
      { t: 'mcq', q: 'In a maximisation tableau, the entering variable (Dantzig’s rule) is the one with…', o: ['The largest RHS', 'The most negative zⱼ − cⱼ', 'The smallest ratio', 'The largest cⱼ among basic variables'], a: 1, why: 'Fastest rate of improvement.', no: ['That is for nothing.', null, 'That picks the leaving row.', 'Basic variables cannot enter.'] },
      { t: 'tf', q: 'True or false: a ≥ constraint gets a surplus variable and an artificial variable.', a: true, why: '−e + R.' },
      { t: 'fill', q: 'The leaving variable is chosen by the minimum ____ test.', a: ['ratio', 'minimum ratio'], why: 'RHS / positive column entry.' },
      { t: 'num', q: 'Entering column (2, 5, −1), RHS (10, 20, 4). What is the minimum ratio?', a: 4, tol: 0, why: '10/2 = 5, 20/5 = 4; −1 is ignored.' },
      { t: 'mcq', q: 'The entering column has no positive entry. The LP is…', o: ['Infeasible', 'Unbounded', 'Degenerate', 'Optimal'], a: 1, why: 'Nothing limits the increase.', no: ['Infeasible shows as R > 0.', null, 'Degenerate is a zero basic variable.', 'Not optimal — something can still enter.'] },
      { t: 'scn', q: 'Phase I ends with r = 2 > 0. What do you conclude?', o: ['Go to Phase II', 'The LP is unbounded', 'The LP has no feasible solution', 'Increase M'], a: 2, why: 'Artificials cannot all be zero.', no: ['Only if r = 0.', 'Unrelated.', null, 'There is no M in two-phase.'] },
      { t: 'order', q: 'Order one simplex iteration.', o: ['Check the z-row for a negative reduced cost', 'Choose the entering column', 'Do the minimum-ratio test to choose the leaving row', 'Pivot so the entering column becomes a unit vector'], why: 'Procedure.' },
      { t: 'match', q: 'Match the constraint to what you add.', o: [['≤', '+ slack'], ['≥', '− surplus + artificial'], ['=', '+ artificial'], ['Objective (Big-M, max)', '− M per artificial']], why: 'Standard form.' },
      { t: 'tf', q: 'True or false: the dual simplex method needs all RHS values non-negative at the start.', a: false, why: 'It needs optimal reduced costs; RHS may be negative.' },
      { t: 'mcq', q: 'In the dual simplex method, the leaving variable is the basic variable with…', o: ['The most negative RHS', 'The largest reduced cost', 'The smallest positive ratio', 'The largest RHS'], a: 0, why: 'Most infeasible.', no: [null, 'No.', 'That is primal.', 'No.'] },
      { t: 'tf', q: 'True or false: a zero reduced cost for a non-basic variable in the optimal tableau signals alternative optimal solutions.', a: true, why: 'It can enter without changing z.' },
      { t: 'num', q: 'Optimal paint tableau: profit z = 21 with shadow price 3/4 for raw material 1. Approximate profit with one extra ton of it?', a: 21.75, tol: 0.001, why: '21 + 0.75 (within the range).' }
    ],
    L: { scenario: 'Explain how the simplex method finds the optimum of a linear programme, including how it starts when there are ≥ or = constraints.', model: '<p>“The optimum of an LP lies at a <b>corner</b>, and each corner is a <b>basic feasible solution</b> of the constraints in equation form, with <b>slack</b> and <b>surplus</b> variables. Starting from a basis, the <b>reduced costs</b> in the objective row show whether increasing a non-basic variable improves z; the most negative one <b>enters</b>. The <b>minimum-ratio test</b> decides which basic variable <b>leaves</b> so that everything stays non-negative, and a <b>pivot</b> moves to the adjacent corner. When no reduced cost is negative the tableau is optimal. For ≥ and = rows I add <b>artificial variables</b> and either penalise them with <b>Big-M</b> or remove them in <b>Phase I</b>; if they cannot reach zero the problem is <b>infeasible</b>. If no ratio exists the problem is <b>unbounded</b>.”</p>', checklist: ['Corner points / basic solutions', 'Slack and surplus', 'Entering rule', 'Ratio test', 'Pivot', 'Artificials with Big-M or two-phase', 'Optimality and special cases'] },
    M: {
      myths: [['The simplex method checks every corner.', 'It only visits improving adjacent corners — usually a small fraction.', ''], ['Artificial variables are part of the answer.', 'They must be zero; a positive artificial means infeasible.', ''], ['Big-M and two-phase can give different optima.', 'They reach the same optimum by different paths.', ''], ['A tie in the ratio test is an error.', 'It just creates a degenerate basic variable.', ''], ['The leaving variable is the one with the smallest RHS.', 'It is the smallest RHS / positive column entry ratio.', '']],
      sheet: { def: 'Corner-to-corner pivoting to solve LPs.', flow: 'standard form → basis → enter (most −) → ratio test → pivot → optimal (all ≥ 0)', points: ['≤: +s; ≥: −e + R; =: +R.', 'Entering: most negative zⱼ − cⱼ (max).', 'Leaving: min RHS / aᵢₑ, aᵢₑ > 0.', 'Big-M: −M·R (max); two-phase: Phase I min ΣR.', 'Dual simplex: leave most negative RHS, enter min |zⱼ − cⱼ| / |aᵣⱼ|.'], keywords: ['tableau', 'pivot', 'ratio test', 'Big-M', 'two-phase'], formula: 'min RHSᵢ / aᵢₑ (aᵢₑ > 0)' }
    }
  });
})();
