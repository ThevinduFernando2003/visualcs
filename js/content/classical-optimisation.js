/* VisualCS content — Classical optimisation: one-variable first- and second-order conditions, multivariable critical points and the Hessian test (minimum, maximum, saddle), equality constraints by substitution and Lagrange multipliers (λ as a shadow price, bordered Hessian), economic dispatch by equal incremental cost, inequality constraints and the Karush–Kuhn–Tucker conditions, and extreme values on closed bounded regions (sections A–M). Simulation: js/viz/classical-optimisation.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('classical-optimisation', {
    tagline: 'Calculus finds the best. Set the <b>gradient</b> to zero, then use the <b>Hessian</b> to tell a minimum from a maximum or a saddle. Add a constraint and <b>Lagrange multipliers</b> line the gradients up, with λ as the price of the constraint. Make it an inequality and the <b>KKT conditions</b> decide whether it binds.',
    A: {
      what: '<p><b>Classical optimisation</b> uses derivatives to find extrema of smooth functions.</p><ul><li><b>One variable</b>: at an interior extremum f′(x) = 0. Then f″(x) &gt; 0 means a minimum, &lt; 0 a maximum, and = 0 is inconclusive (use higher derivatives). On a closed interval, also check the endpoints.</li><li><b>Several variables</b>: <b>critical points</b> solve ∇f = 0. The <b>Hessian</b> H = [∂²f/∂x<sub>i</sub>∂x<sub>j</sub>] classifies them. In two variables, with D = f<sub>xx</sub>f<sub>yy</sub> − f<sub>xy</sub>², D &gt; 0 and f<sub>xx</sub> &gt; 0 gives a minimum, D &gt; 0 and f<sub>xx</sub> &lt; 0 a maximum, D &lt; 0 a <b>saddle point</b>, and D = 0 is inconclusive. In general, positive definite H means a minimum (all leading principal minors &gt; 0), negative definite means a maximum (minors alternate in sign, starting negative), and indefinite means a saddle.</li><li><b>Equality constraints</b> g(x) = b: substitute if possible, or form the <b>Lagrangian</b> L = f − λ(g − b) and solve ∇f = λ∇g with g = b. At the optimum the objective’s contour is tangent to the constraint. <b>λ is the shadow price</b>: df*/db, the rate the optimum improves as the constraint is relaxed. The second-order check uses the <b>bordered Hessian</b>.</li><li><b>Economic dispatch</b>: share a load among generators with costs C<sub>i</sub>(P<sub>i</sub>). The Lagrange condition says all generators run at equal <b>incremental cost</b> dC<sub>i</sub>/dP<sub>i</sub> = λ.</li><li><b>Inequality constraints</b> g(x) ≤ b: the <b>Karush–Kuhn–Tucker (KKT)</b> conditions are stationarity ∇f = λ∇g, primal feasibility g ≤ b, dual feasibility λ ≥ 0 (for a maximum), and <b>complementary slackness</b> λ(g − b) = 0. Either the constraint is slack (λ = 0, unconstrained optimum feasible) or it binds (g = b, λ &gt; 0). For a concave objective and convex constraints, KKT points are global optima.</li><li><b>Closed bounded regions</b>: the extreme value theorem guarantees a max and a min. Check interior critical points, the extrema along each boundary piece, and the corners.</li></ul>',
      why: 'Design, economics and engineering are full of smooth trade-offs: box dimensions, product mixes, generator schedules, energy use. Calculus gives exact optima and, through λ, tells you how much a scarce resource is worth.',
      problem: 'Find and classify the extrema of a differentiable function, with or without equality and inequality constraints.',
      where: 'Profit and revenue maximisation, minimum-cost design (boxes, beams), power-system economic dispatch, portfolio optimisation, utility maximisation, machine-learning training (SVM duals use KKT).',
      happens: 'Formulate f and the constraints → unconstrained: solve ∇f = 0 and classify with the Hessian → equality: Lagrange system, λ = shadow price → inequality: KKT, test which constraints bind → check boundaries and corners for bounded regions.',
      model: '<b>A hiker on a hillside path:</b> without a path the hiker climbs until the ground is flat (∇f = 0). Restricted to a path, the hiker stops where the path runs along a contour line, so the uphill direction is perpendicular to the path (∇f ∥ ∇g). λ says how much higher the hiker could get if the path moved one step uphill.',
      outcomes: ['Apply first- and second-order conditions in one variable.', 'Find and classify multivariable critical points with the Hessian.', 'Solve equality-constrained problems with Lagrange multipliers.', 'Interpret λ as a shadow price and apply equal incremental cost.', 'Apply KKT conditions with complementary slackness.', 'Find extrema on closed bounded regions.']
    },
    B: {
      title: 'Dispatching three power stations',
      story: 'A grid operator must supply 800 MW from three thermal generators. Their hourly fuel costs are quadratic in output: C₁ = 500 + 5.3P + 0.004P², C₂ = 400 + 5.5P + 0.006P², C₃ = 200 + 5.8P + 0.009P². Running them equally would waste money, because the cheapest megawatt from one station may cost more than from another. The Lagrange condition says to raise output until every generator’s marginal cost, 5.3 + 0.008P and so on, equals the same λ. That gives λ = 8.5 $/MWh and outputs of 400, 250 and 150 MW. λ also tells the operator that one more MW of demand would cost about $8.50 per hour. The same ideas size a lidless box with the least material, find a product mix with maximum profit, and show when a budget constraint actually binds.',
      life: [['🥾', 'Hiker on a path', 'Lagrange tangency.'], ['⚡', 'Sharing load between power stations', 'Equal incremental cost.'], ['📦', 'Cheapest box for a given volume', 'Constrained design.'], ['🐎', 'A saddle: up one way, down another', 'Saddle point.'], ['💰', 'What is one more unit of budget worth?', 'Shadow price λ.']],
      tech: [['SciPy optimize (SLSQP, trust-constr)', 'Numerical constrained optimisation', ''], ['SymPy', 'Symbolic gradients and Hessians', ''], ['Excel Solver (GRG)', 'Non-linear programming', ''], ['CVXPY', 'Convex problems with duals', '']],
      map: [['Height', 'f(x, y)', ''], ['Path', 'g(x, y) = b', ''], ['Flat ground', '∇f = 0', ''], ['Path along a contour', '∇f = λ∇g', ''], ['Gain per step of path', 'λ = df*/db', '']],
      reality: 'Real dispatch adds generator limits (P_min ≤ P ≤ P_max, handled by KKT) and transmission losses. Numerical solvers do this, but they use exactly these optimality conditions.'
    },
    C: {
      intro: 'The conditions for each case.',
      math: `<div class="formula">∇f = 0 &nbsp;·&nbsp; D = f<sub>xx</sub>f<sub>yy</sub> − f<sub>xy</sub>²: D &gt; 0, f<sub>xx</sub> &gt; 0 → min; D &gt; 0, f<sub>xx</sub> &lt; 0 → max; D &lt; 0 → saddle</div>
        <div class="formula">L(x, λ) = f(x) − λ(g(x) − b) &nbsp;·&nbsp; ∇f = λ∇g, g(x) = b &nbsp;·&nbsp; λ = ∂f*/∂b &nbsp;·&nbsp; dispatch: dC<sub>i</sub>/dP<sub>i</sub> = λ for all i, ΣP<sub>i</sub> = load</div>
        <div class="formula">KKT (max f s.t. g ≤ b): ∇f = λ∇g, g ≤ b, λ ≥ 0, λ(g − b) = 0</div>`,
      diagram: {
        w: 1100, h: 200, title: 'Which method?', desc: 'From unconstrained to inequality-constrained.',
        nodes: [['u', 10, 70, 200, 60, 'Unconstrained', '∇f = 0, Hessian', 'blue'], ['e', 290, 70, 220, 60, 'Equality g = b', 'Lagrange, ∇f = λ∇g', 'purple'], ['i', 590, 70, 220, 60, 'Inequality g ≤ b', 'KKT, λ ≥ 0, λ(g − b) = 0', 'amber'], ['r', 890, 70, 200, 60, 'Closed region', 'interior + boundary + corners', 'green'], ['s', 290, 160, 520, 36, 'λ = shadow price: gain per unit of relaxed constraint', '', 'red']],
        edges: [['u', 'e', 'add g = b'], ['e', 'i', 'relax to ≤'], ['i', 'r', 'several bounds'], ['e', 's', ''], ['i', 's', '']]
      },
      legend: [['blue', 'Unconstrained'], ['purple', 'Equality'], ['amber', 'Inequality'], ['green', 'Bounded region']]
    },
    D: {
      intro: 'See the contour map of f(x, y) = x³ + y³ − 3xy with its saddle at (0, 0) and minimum at (1, 1). Then maximise −x² − y² + 8x + 10y under 3x + 2y ≤ b. Move b and watch the KKT point slide along the constraint with ∇f parallel to ∇g, until the constraint becomes slack and λ drops to 0. Finally dispatch 800 MW among three generators at equal incremental cost.',
      whatif: 'Raise b above 22: what happens to λ and why? Change the load in the dispatch: does λ rise linearly?',
      reality: 'For non-convex problems KKT points can be local optima or saddles. Practitioners run several starts or use global solvers, and still check second-order conditions.'
    },
    E: [
      ['Critical points', '∇f = 0.', 'Candidates.', 'x³ + y³ − 3xy', 'f', 'Points', 'Classify.'],
      ['Hessian test', 'D and f_xx.', 'Min / max / saddle.', 'D(0,0) = −9, D(1,1) = 27', 'H', 'Type', 'Constraints.'],
      ['Lagrange multipliers', '∇f = λ∇g.', 'Tangency.', 'x + y + z = 27 → 9, 9, 9', 'f, g', 'x*, λ', 'KKT.'],
      ['KKT conditions', 'Complementary slackness.', 'Inequalities.', 'λ = 2.46 > 0 binds', 'g ≤ b', 'Active or slack', 'Shadow price.'],
      ['Shadow price', 'λ = df*/db.', 'Value of resource.', 'b → b + 1', 'λ', 'Gain', 'Dispatch.'],
      ['Economic dispatch', 'Equal incremental cost.', 'Application.', 'λ = 8.5 $/MWh', 'Cost curves', 'Schedule', 'Done.']
    ],
    F: [
      { term: 'Critical point', alias: ['critical point', 'stationary point', 'gradient', 'first-order condition', 'first derivative test', 'turning point'], def: 'A point where the gradient is zero (or undefined).', purpose: 'Candidate extrema.', how: 'Solve ∂f/∂x_i = 0 simultaneously.', example: 'x³ + y³ − 3xy: (0, 0) and (1, 1).', related: 'Derivatives', deep: '<p>Necessary but not sufficient: saddles are critical points too.</p>' },
      { term: 'Hessian test', alias: ['hessian', 'hessian matrix', 'second derivative test', 'second-order condition', 'saddle point', 'positive definite', 'leading principal minors', 'discriminant'], def: 'Classify critical points by the matrix of second derivatives.', purpose: 'Min, max or saddle.', how: 'Two variables: D = f_xx f_yy − f_xy².', example: '(1, 1): D = 27 > 0, f_xx = 6 > 0 → minimum.', related: 'Eigenvalues', deep: '<p>Positive definite ⇔ all eigenvalues > 0 ⇔ all leading principal minors > 0 (Sylvester).</p>' },
      { term: 'Lagrange multiplier', alias: ['lagrange', 'lagrangian', 'lagrange multiplier', 'equality constraint', 'tangency', 'bordered hessian'], def: 'Extra variable λ turning a constrained problem into stationarity of L = f − λ(g − b).', purpose: 'Equality-constrained optima.', how: 'Solve ∇f = λ∇g and g = b.', example: 'Minimise x² + y² + z² with x + y + z = 27 → 9, 9, 9; λ = 18.', related: 'Duality', deep: '<p>Second-order: the bordered Hessian’s minors decide max vs min on the constraint surface.</p>' },
      { term: 'Shadow price', alias: ['shadow price', 'marginal value', 'lambda interpretation', 'sensitivity', 'marginal utility of money'], def: 'λ = df*/db: change in the optimal value per unit relaxation of the constraint.', purpose: 'Value scarce resources.', how: 'Read λ from the solution.', example: 'Dispatch λ = 8.5 $/MWh for one more MW.', related: 'LP duality', deep: '<p>In utility maximisation λ is the marginal utility of money.</p>' },
      { term: 'KKT conditions', alias: ['kkt', 'karush-kuhn-tucker', 'kuhn-tucker', 'complementary slackness', 'inequality constraint', 'active constraint', 'binding constraint', 'dual feasibility'], def: 'Necessary optimality conditions with inequality constraints.', purpose: 'Decide which constraints bind.', how: 'Stationarity, feasibility, λ ≥ 0, λ(g − b) = 0.', example: 'Unconstrained (4, 5) violates 3x + 2y ≤ 6 → binds; λ = 2.46.', related: 'SVM', deep: '<p>Sufficient for global optimality when the problem is convex (concave max).</p>' },
      { term: 'Economic dispatch', alias: ['economic dispatch', 'equal incremental cost', 'incremental cost', 'generation schedule', 'load dispatch'], def: 'Splitting a load among generators to minimise total cost.', purpose: 'Power-system operation.', how: 'All units at equal dC/dP = λ.', example: '800 MW → 400, 250, 150 MW at λ = 8.5.', related: 'Lagrange', deep: '<p>With limits, units at their bound are excluded from the equal-λ set (KKT).</p>' },
      { term: 'Extreme value on a region', alias: ['closed bounded region', 'extreme value theorem', 'boundary', 'absolute maximum', 'absolute minimum', 'global extremum'], def: 'A continuous function on a closed bounded set attains a max and min.', purpose: 'Global answers on regions.', how: 'Interior critical points + boundary pieces + corners; compare values.', example: 'Highest point of a triangular field.', related: 'Calculus', deep: '<p>Parameterise each boundary segment and reduce to one variable.</p>' }
    ],
    G: function () {
      const A = VCS.aor, cr = A.cubicCrit(), qp = A.eqQP([[2, 0, 0], [0, 2, 0], [0, 0, 2]], [0, 0, 0], [[1, 1, 1]], [27]), k = A.kktOne(), k7 = A.kktOne({ b: 7 }), dp = A.dispatch(A.DATA.dispatch.gens, A.DATA.dispatch.load);
      return {
        intro: 'Classify the critical points of x³ + y³ − 3xy; minimise x² + y² + z² with x + y + z = 27; maximise −x² − y² + 8x + 10y with 3x + 2y ≤ 6; dispatch 800 MW.',
        steps: [
          ['Critical points', '<div class="calc">f_x = 3x² − 3y = 0, f_y = 3y² − 3x = 0 → y = x², x⁴ = x → (0, 0), (1, 1)</div>'],
          ['Hessian test', `<div class="calc">H = [[6x, −3], [−3, 6y]]<br>(0, 0): D = ${cr[0].D} &lt; 0 → <span class="hl">${cr[0].type}</span> · (1, 1): D = ${cr[1].D} &gt; 0, f_xx = 6 &gt; 0 → <span class="hl">${cr[1].type}</span>, f = ${cr[1].f}</div>`],
          ['Lagrange', `<div class="calc">2x = λ, 2y = λ, 2z = λ, x + y + z = 27 → x = y = z = ${qp.x[0].toFixed(0)}, λ = ${qp.lambda[0].toFixed(0)}</div>`],
          ['KKT: test the unconstrained point', `<div class="calc">unconstrained max (4, 5): 3·4 + 2·5 = ${k.lhs} &gt; 6 → constraint must bind</div>`],
          ['KKT: binding case', `<div class="calc">−2x + 8 = 3λ, −2y + 10 = 2λ, 3x + 2y = 6 → λ = 16/6.5 = <span class="hl">${k.lambda.toFixed(4)}</span> ≥ 0 ✓<br>x = ${k.x[0].toFixed(4)}, y = ${k.x[1].toFixed(4)}, f* = ${k.f.toFixed(4)}</div>`],
          ['Shadow price check', `<div class="calc">b = 7: f* = ${k7.f.toFixed(4)} → gain ${(k7.f - k.f).toFixed(3)} ≈ λ</div>`],
          ['Economic dispatch', `<div class="calc">5.3 + 0.008P₁ = 5.5 + 0.012P₂ = 5.8 + 0.018P₃ = λ, ΣP = 800<br>λ = <span class="hl">${dp.lam.toFixed(2)}</span>, P = (${dp.P.map(v => v.toFixed(0)).join(', ')}) MW, cost ${dp.cost.toFixed(1)} $/h</div>`]
        ],
        result: `<p>(0, 0) is a saddle point and (1, 1) a local minimum with f = −1. The equal split 9, 9, 9 minimises the sum of squares. The KKT optimum (${k.x.map(v => v.toFixed(3)).join(', ')}) lies on the binding constraint with λ = ${k.lambda.toFixed(3)}. The dispatch runs all generators at ${dp.lam.toFixed(2)} $/MWh.</p>`,
        interpret: 'λ measures how much the constraint is worth. If λ had come out negative in the KKT problem, the constraint would not really bind and the unconstrained optimum would be feasible. Equal incremental cost is the Lagrange condition in engineering clothes.',
        tryit: ['Maximise xy subject to x + y = 10.', '<div class="calc">y = λ, x = λ → x = y = 5, f = 25, λ = 5</div>'],
        verify: { cubic: cr.map(c => [c.D, c.type]), qp: [qp.x.map(v => +v.toFixed(6)), +qp.lambda[0].toFixed(6)], kkt: [k.x.map(v => +v.toFixed(4)), +k.lambda.toFixed(4), +k.f.toFixed(4)], dispatch: [+dp.lam.toFixed(4), dp.P.map(v => +v.toFixed(3))] }
      };
    },
    H: {
      tables: [
        { title: 'Second-order tests', head: ['Situation', 'Test', 'Minimum', 'Maximum'], rows: [['One variable', 'f″(x*)', '> 0', '< 0'], ['Two variables', 'D = f_xx f_yy − f_xy²', 'D > 0, f_xx > 0', 'D > 0, f_xx < 0'], ['n variables', 'Leading principal minors of H', 'All > 0', 'Alternate −, +, −, …'], ['Equality constrained', 'Bordered Hessian minors', 'Sign (−1)^m', 'Alternating']] },
        { title: 'KKT cases (max f, g ≤ b)', head: ['Case', 'λ', 'g(x)', 'Meaning'], rows: [['Slack', '0', '< b', 'Unconstrained optimum is feasible'], ['Binding', '> 0', '= b', 'Constraint limits the optimum'], ['Invalid', '< 0', '= b', 'Not optimal: drop the constraint']] }
      ],
      choose: { options: ['Hessian test', 'Lagrange multipliers', 'KKT conditions'], questions: [['Classify the stationary points of a profit function of two products', [3, 0, 0], [1, 0, 0], 'Unconstrained.'], ['Maximise utility subject to a fixed budget equation', [0, 3, 1], [0, 1, 0], 'Equality.'], ['Maximise profit with a budget that need not be fully spent', [0, 1, 3], [0, 0, 1], 'Inequality.']] }
    },
    I: {
      adv: [['Exact, analytic answers', 'Closed form.'], ['Shadow prices for free', 'λ.'], ['Foundation of numerical methods', 'Newton, SQP use these conditions.'], ['Clear geometry', 'Tangency of contours.']],
      dis: [['Needs differentiability', 'Kinks break it.'], ['Systems can be hard to solve', 'Non-linear equations.'], ['Local, not global', 'Unless convex.']],
      lim: [['Integer variables', 'Not handled.'], ['Many constraints', 'Combinatorial active sets.'], ['Inconclusive tests', 'D = 0.']],
      apps: [['Engineering design', ''], ['Economics', ''], ['Power systems', ''], ['Machine learning', '']]
    },
    J: {
      defs: [['Saddle point', `A critical point that is ${kw('neither max nor min')}: the Hessian is ${kw('indefinite')} (D < 0).`], ['Lagrange multiplier', `λ with ${kw('∇f = λ∇g')} at a constrained optimum; the ${kw('shadow price')} of the constraint.`], ['Complementary slackness', `${kw('λ(g − b) = 0')}: either the constraint ${kw('binds')} or its multiplier is zero.`]],
      two: [['Interpret λ in a budget-constrained utility problem.', '<p>Marginal utility of money: extra utility per extra unit of budget.</p>'], ['Why check corners in a closed region?', '<p>Extrema can occur where boundary pieces meet; they are not critical points of either piece.</p>'], ['What does equal incremental cost mean?', '<p>At the cheapest schedule every generator’s marginal cost is equal to λ.</p>']],
      five: [['Find and classify critical points of x³ + y³ − 3xy.', '<p>(0, 0) saddle (D = −9); (1, 1) minimum (D = 27).</p>'], ['Solve max −x² − y² + 8x + 10y s.t. 3x + 2y ≤ 6 using KKT.', '<p>Binding; λ = 2.4615; x = 0.308, y = 2.538.</p>']],
      ten: [['Explain classical optimisation: unconstrained conditions, Hessian, Lagrange multipliers with interpretation, KKT and an engineering application.', '<p>Full answer.</p>']],
      numerical: [['Three positive numbers sum to 27; minimise the sum of squares.', '<div class="calc">9, 9, 9 → <span class="hl">243</span></div>'], ['Box with L + W + H ≤ 96 and maximum volume?', '<div class="calc">32 × 32 × 32 = <span class="hl">32,768</span></div>'], ['f = x² + 4y² − 4x: critical point and type?', '<div class="calc">(2, 0), D = 2·8 = 16 &gt; 0, f_xx &gt; 0 → <span class="hl">minimum</span></div>']],
      marks: '<ul class="mb-0"><li>First-order conditions: 2.</li><li>Second-order classification: 2.</li><li>Lagrange / KKT set-up: 3.</li><li>Solution + interpretation of λ: 3.</li></ul>',
      keywords: ['critical point', 'gradient', 'Hessian', 'discriminant', 'saddle point', 'positive definite', 'leading principal minors', 'Lagrangian', 'Lagrange multiplier', 'tangency', 'shadow price', 'bordered Hessian', 'KKT', 'complementary slackness', 'binding constraint', 'dual feasibility', 'economic dispatch', 'incremental cost', 'extreme value theorem', 'boundary', 'convexity']
    },
    K: [
      { t: 'mcq', q: 'At a critical point D = f_xx f_yy − f_xy² < 0. The point is…', o: ['A saddle point', 'A minimum', 'A maximum', 'Undetermined'], a: 0, why: 'Indefinite Hessian.', no: [null, 'Needs D > 0.', 'Needs D > 0.', 'Only D = 0.'] },
      { t: 'num', q: 'f = x³ + y³ − 3xy. D at (1, 1)?', a: 27, tol: 0, why: '6·6 − 9.' },
      { t: 'tf', q: 'True or false: at a Lagrange optimum the gradient of f is parallel to the gradient of the constraint.', a: true, why: '∇f = λ∇g.' },
      { t: 'mcq', q: 'The Lagrange multiplier λ measures…', o: ['The change in the optimal value per unit relaxation of the constraint', 'The slope of f at the origin', 'The number of constraints', 'The Hessian determinant'], a: 0, why: 'Shadow price.', no: [null, 'No.', 'No.', 'No.'] },
      { t: 'fill', q: 'The KKT condition λ(g − b) = 0 is called complementary ____.', a: ['slackness'], why: 'Slackness.' },
      { t: 'num', q: 'Dispatch: dC₁/dP = 5.3 + 0.008P₁ at λ = 8.5. P₁ (MW)?', a: 400, tol: 0.5, why: '(8.5 − 5.3)/0.008.' },
      { t: 'mcq', q: 'Maximise f subject to g ≤ b. The unconstrained maximum satisfies g < b. Then…', o: ['It is the answer and λ = 0', 'The constraint must bind', 'λ must be negative', 'No solution exists'], a: 0, why: 'Slack.', no: [null, 'Only if infeasible.', 'No.', 'No.'] },
      { t: 'order', q: 'Order a KKT solution for one inequality.', o: ['Find the unconstrained optimum', 'Check feasibility', 'If infeasible, impose g = b', 'Solve for x and λ', 'Check λ ≥ 0'], why: 'Procedure.' },
      { t: 'match', q: 'Match the test.', o: [['One variable minimum', 'f″ > 0'], ['Two-variable maximum', 'D > 0, f_xx < 0'], ['Saddle', 'D < 0'], ['Inconclusive', 'D = 0']], why: 'Tests.' },
      { t: 'scn', q: 'Maximising profit over a closed triangular region, you find one interior critical point. Are you done?', o: ['No: also check the boundary edges and the corners', 'Yes: interior points are always global', 'Yes if D > 0', 'No: use LP instead'], a: 0, why: 'Extreme value theorem.', no: [null, 'No.', 'Local only.', 'Non-linear.'] },
      { t: 'tf', q: 'True or false: for a concave objective with convex constraints, a KKT point is a global maximum.', a: true, why: 'Convexity.' }
    ],
    L: { scenario: 'Explain how calculus solves unconstrained and constrained optimisation problems.', model: '<p>“For a smooth f, I set the <b>gradient</b> to zero and classify each critical point with the <b>Hessian</b>. In two variables, D &gt; 0 with f<sub>xx</sub> &gt; 0 is a minimum, with f<sub>xx</sub> &lt; 0 a maximum, and D &lt; 0 is a saddle. For x³ + y³ − 3xy, (0, 0) is a saddle and (1, 1) a minimum. With an equality constraint I use <b>Lagrange multipliers</b>, ∇f = λ∇g. The contour is tangent to the constraint and λ is the <b>shadow price</b>. In economic dispatch this becomes equal incremental cost, λ = 8.5 $/MWh. With inequalities I use <b>KKT</b>: stationarity, feasibility, λ ≥ 0 and <b>complementary slackness</b>. If the unconstrained optimum violates the constraint, the constraint binds and λ &gt; 0. On closed regions I also compare boundaries and corners.”</p>', checklist: ['∇f = 0', 'Hessian', 'Lagrange', 'λ meaning', 'KKT', 'Boundaries'] },
    M: {
      myths: [['∇f = 0 means a maximum or minimum.', 'Saddles too.', ''], ['λ is just an algebra trick.', 'It is the shadow price.', ''], ['Inequality constraints always bind.', 'Check complementary slackness.', ''], ['Interior critical points give the global answer.', 'Check boundaries.', ''], ['D = 0 means a saddle.', 'Inconclusive.', '']],
      sheet: { def: 'Calculus conditions for optima with and without constraints.', flow: '∇f = 0 → Hessian → Lagrange (=) → KKT (≤) → boundaries', points: ['D test in 2D.', 'Principal minors in nD.', '∇f = λ∇g.', 'λ = df*/db.', 'λ(g − b) = 0, λ ≥ 0.', 'Equal incremental cost.'], keywords: ['Hessian', 'Lagrange', 'KKT', 'shadow price'], formula: 'L = f − λ(g − b); ∇f = λ∇g' }
    }
  });
})();
