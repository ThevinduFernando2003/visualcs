/* VisualCS content — Prescriptive analytics: the analytics ladder and linear programming by the graphical/corner-point method (sections A–M). Simulation: js/viz/prescriptive-analytics.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const EPS = 1e-9, BIG = 1e4;
  const ok = (c, p) => { const v = c.a[0] * p[0] + c.a[1] * p[1]; return c.op === '<=' ? v <= c.b + 1e-7 : c.op === '>=' ? v >= c.b - 1e-7 : Math.abs(v - c.b) < 1e-7; };
  /**
   * Solve a 2-variable LP by enumerating corner points.
   * P = {sense: 'max'|'min', c: [c1, c2], cons: [{a: [a1, a2], op, b, name}]}, with x, y ≥ 0.
   */
  function solve(P) {
    const all = [...P.cons, { a: [1, 0], op: '>=', b: 0, name: 'x ≥ 0', nn: true }, { a: [0, 1], op: '>=', b: 0, name: 'y ≥ 0', nn: true }];
    const box = [{ a: [1, 0], op: '<=', b: BIG, box: true }, { a: [0, 1], op: '<=', b: BIG, box: true }];
    const L = [...all, ...box], pts = [];
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
      const [a, b] = L[i].a, [c, d] = L[j].a, det = a * d - b * c; if (Math.abs(det) < EPS) continue;
      const x = (L[i].b * d - b * L[j].b) / det, y = (a * L[j].b - L[i].b * c) / det, p = [x, y];
      if (L.every(k => ok(k, p)) && !pts.some(q => Math.abs(q[0] - x) < 1e-7 && Math.abs(q[1] - y) < 1e-7)) pts.push(p);
    }
    if (!pts.length) return { feasible: false, corners: [], poly: [] };
    const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
    const poly = pts.slice().sort((p, q) => Math.atan2(p[1] - cy, p[0] - cx) - Math.atan2(q[1] - cy, q[0] - cx));
    const z = p => P.c[0] * p[0] + P.c[1] * p[1];
    const corners = pts.filter(p => p[0] < BIG - 1 && p[1] < BIG - 1).map(p => ({ x: p[0], y: p[1], z: z(p) }));
    const better = (u, v) => (P.sense === 'max' ? u > v + 1e-9 : u < v - 1e-9);
    let best = null; pts.forEach(p => { if (!best || better(z(p), z(best))) best = p; });
    const unbounded = best[0] >= BIG - 1 || best[1] >= BIG - 1;
    const optZ = z(best), ties = corners.filter(c => Math.abs(c.z - optZ) < 1e-7);
    const slack = P.cons.map(k => { const v = k.a[0] * best[0] + k.a[1] * best[1]; return { name: k.name, lhs: v, slack: k.op === '<=' ? k.b - v : k.op === '>=' ? v - k.b : 0, binding: Math.abs(v - k.b) < 1e-6 }; });
    return { feasible: true, unbounded, corners, poly, opt: { x: best[0], y: best[1], z: optZ }, multiple: !unbounded && ties.length > 1, ties, slack };
  }
  /** Shadow price: change in the optimal objective per extra unit of a constraint’s right-hand side. */
  function shadow(P) {
    const base = solve(P); if (!base.feasible || base.unbounded) return [];
    return P.cons.map((k, i) => { const Q = JSON.parse(JSON.stringify(P)); Q.cons[i].b += 1; const r = solve(Q); return r.feasible && !r.unbounded ? Math.round((r.opt.z - base.opt.z) * 1e6) / 1e6 : null; });
  }
  const presets = {
    bakery: { name: 'Bakery product mix', xl: 'cakes per day (x)', yl: 'loaves per day (y)', P: { sense: 'max', c: [30, 20], cons: [{ a: [2, 1], op: '<=', b: 40, name: 'Oven: 2x + y ≤ 40 h' }, { a: [1, 2], op: '<=', b: 50, name: 'Flour: x + 2y ≤ 50 kg' }, { a: [1, 0], op: '<=', b: 15, name: 'Demand: x ≤ 15 cakes' }] } },
    feed: { name: 'Cheapest feed blend', xl: 'bags of mix A (x)', yl: 'bags of mix B (y)', P: { sense: 'min', c: [4, 3], cons: [{ a: [3, 1], op: '>=', b: 12, name: 'Protein: 3x + y ≥ 12' }, { a: [1, 2], op: '>=', b: 10, name: 'Energy: x + 2y ≥ 10' }] } },
    ties: { name: 'Many optimal plans', xl: 'x', yl: 'y', P: { sense: 'max', c: [2, 4], cons: [{ a: [1, 2], op: '<=', b: 20, name: 'x + 2y ≤ 20' }, { a: [1, 0], op: '<=', b: 12, name: 'x ≤ 12' }] } },
    unbounded: { name: 'Unbounded', xl: 'x', yl: 'y', P: { sense: 'max', c: [1, 1], cons: [{ a: [1, -1], op: '<=', b: 4, name: 'x − y ≤ 4' }, { a: [0, 1], op: '>=', b: 2, name: 'y ≥ 2' }] } },
    infeasible: { name: 'Infeasible', xl: 'x', yl: 'y', P: { sense: 'max', c: [3, 2], cons: [{ a: [1, 1], op: '<=', b: 4, name: 'x + y ≤ 4' }, { a: [1, 1], op: '>=', b: 6, name: 'x + y ≥ 6' }] } }
  };
  VCS.lp = { solve, shadow, presets, ok };

  VCS.defineTopic('prescriptive-analytics', {
    tagline: 'Descriptive analytics says what happened, predictive what will happen — <b>prescriptive analytics</b> says <b>what to do</b>. Its engine is optimisation: write the decision as an objective and constraints, find the feasible region, and slide the objective to the best corner.',
    A: {
      what: 'Analytics matures from descriptive (what happened?) through diagnostic (why?) and predictive (what will happen?) to prescriptive (what should we do?). Prescriptive analytics outputs a decision rather than a report, using heuristics (business rules) or optimisation. Linear programming (LP) is the core optimisation model: choose decision variables to maximise or minimise a linear objective subject to linear constraints. With two variables it can be solved graphically: the optimum lies at a corner of the feasible region.',
      why: 'Many decisions allocate scarce resources — machine hours, budget, staff, beds. Optimisation evaluates every alternative implicitly and finds the best one, plus what-if insight: which constraints bind and what an extra unit of a resource is worth (shadow price).',
      problem: 'Turn data and goals into the best feasible course of action, and explain the trade-offs.',
      where: 'Product mix and production planning, supply-chain and logistics, staff scheduling, diet/blend problems, portfolio and pricing optimisation, hospital capacity planning, fraud response recommendations.',
      happens: 'Define decision variables → write the objective → write constraints → draw each constraint and shade the feasible side → find corner points → evaluate the objective at each corner (or slide the iso-objective line) → read the optimum, binding constraints and shadow prices → run what-if scenarios.',
      model: '<b>A bakery deciding tomorrow’s bake:</b> descriptive analytics reports yesterday’s sales; predictive forecasts tomorrow’s demand; prescriptive says “bake 10 cakes and 20 loaves — that uses all the oven time and flour and earns the most”.',
      outcomes: ['Place descriptive, diagnostic, predictive and prescriptive analytics on the maturity ladder.', 'Contrast heuristic and optimisation-based prescriptive analytics.', 'Formulate a two-variable LP (variables, objective, constraints).', 'Solve it graphically by corner points and iso-objective lines.', 'Interpret binding constraints, slack, shadow prices, multiple optima, unboundedness and infeasibility.']
    },
    B: {
      title: 'Tomorrow’s bake',
      story: 'A small bakery makes cakes (profit Rs 30) and loaves (Rs 20). Each cake needs 2 oven-hours and 1 kg of flour; each loaf 1 oven-hour and 2 kg. There are 40 oven-hours and 50 kg of flour, and at most 15 cakes sell. Every possible plan is a point (cakes, loaves); the constraints cut away impossible plans, leaving a polygon. Moving a “profit line” outward until it last touches the polygon lands on a corner: 10 cakes and 20 loaves, Rs 700.',
      life: [['🎂', 'Number of cakes and loaves', 'Decision variables x, y.'], ['💰', 'Profit per item', 'Objective coefficients.'], ['🔥', 'Oven hours, flour', 'Resource constraints.'], ['📉', 'Max demand', 'Bound constraint.'], ['🧩', 'All possible plans', 'Feasible region.'], ['🏆', 'Best plan', 'Optimal corner.']],
      tech: [['Objective', 'max 30x + 20y', ''], ['Constraint', '2x + y ≤ 40', ''], ['Corner point', 'Intersection of two boundaries', ''], ['Binding', 'Used up exactly', ''], ['Shadow price', 'Value of one more unit', '']],
      map: [['Ran out of oven time', 'Binding constraint', ''], ['Cake demand not reached', 'Slack', ''], ['One more oven hour worth Rs x', 'Shadow price', '']],
      reality: 'Real problems have thousands of variables, integer requirements (whole trucks) and uncertainty; solvers use the simplex or interior-point methods and branch-and-bound, but the corner-point idea is the same.'
    },
    C: {
      intro: 'The analytics ladder and the anatomy of a linear programme.',
      math: `<div class="formula">max (or min) z = c₁x + c₂y &nbsp; subject to &nbsp; aᵢ₁x + aᵢ₂y (≤, ≥, =) bᵢ, &nbsp; x, y ≥ 0</div>
        <div class="formula" style="font-size:1rem">Corner-point theorem: if an optimum exists, one occurs at a vertex of the feasible region &nbsp;&nbsp; Shadow price of constraint i = Δz* per +1 in bᵢ</div>`,
      diagram: {
        w: 1100, h: 240, title: 'From data to decision', desc: 'Descriptive analytics reports what happened, diagnostic explains why, predictive forecasts what will happen, and prescriptive recommends what to do. Prescriptive analytics combines data, forecasts and business rules in an optimisation model with an objective and constraints, solves it, and evaluates what-if scenarios before recommending a decision.',
        nodes: [['d', 20, 20, 170, 56, 'Descriptive', 'what happened?', 'slate'], ['g', 210, 20, 170, 56, 'Diagnostic', 'why?', 'slate'], ['p', 400, 20, 170, 56, 'Predictive', 'what will happen?', 'blue'], ['pr', 590, 20, 190, 56, 'Prescriptive', 'what should we do?', 'green'], ['m', 400, 150, 200, 64, 'Optimisation model', 'objective + constraints', 'purple'], ['s', 650, 150, 180, 64, 'Solve + what-if', 'corners, shadow prices', 'amber'], ['dec', 880, 85, 170, 64, 'Decision', 'recommended plan', 'green']],
        edges: [['d', 'g', ''], ['g', 'p', ''], ['p', 'pr', ''], ['p', 'm', 'forecasts'], ['m', 's', ''], ['s', 'dec', ''], ['pr', 'dec', '']]
      },
      legend: [['blue', 'Predict'], ['green', 'Prescribe'], ['purple', 'Model']]
    },
    D: {
      intro: 'Constraints are added one at a time — each line cuts away the infeasible side. Then the corner points are labelled with their objective values, and the iso-objective line (all plans with the same profit or cost) slides until it last touches the region. The final frame shows the optimum, which constraints bind, their slack and their shadow prices. Use the sliders for what-if analysis: change a profit coefficient or a resource limit and watch the optimal corner jump.',
      whatif: 'In “Bakery”, raise the cake profit above Rs 40: the optimum moves to (15, 10). Increase oven hours by 1 and compare the new profit with the shadow price. Try “Many optimal plans” (objective parallel to a constraint), “Unbounded” and “Infeasible”.',
      reality: 'The solver enumerates every intersection of two boundary lines and keeps the feasible ones (exact for two variables). Shadow prices are measured by re-solving with the right-hand side increased by one unit.'
    },
    E: [
      ['Formulate', 'Name the decision variables, write the objective and every constraint (including x, y ≥ 0).', 'The model is the decision.', 'Analyst', 'Business problem', 'LP', 'Graph.'],
      ['Plot constraints', 'Draw each boundary line and shade the feasible side.', 'Feasible region = intersection.', 'Analyst', 'Constraints', 'Region', 'Corners.'],
      ['Find corner points', 'Solve pairs of boundary equations; keep points satisfying all constraints.', 'Optimum is at a corner.', 'Analyst', 'Region', 'Vertices', 'Evaluate.'],
      ['Evaluate the objective', 'Compute z at each corner, or slide the iso-objective line.', 'Pick the best.', 'Analyst', 'Corners', 'z values', 'Optimum.'],
      ['Read the optimum', 'Best corner; detect ties (multiple optima), unboundedness, infeasibility.', 'Recommendation.', 'Analyst', 'z values', 'Plan', 'Sensitivity.'],
      ['Sensitivity and what-if', 'Binding constraints, slack, shadow prices; change coefficients and re-solve.', 'Decision support.', 'Manager', 'Plan', 'Insights', 'Decide.']
    ],
    F: [
      { term: 'Analytics maturity ladder', alias: ['descriptive analytics', 'diagnostic analytics', 'predictive analytics', 'prescriptive analytics', 'analytics maturity', 'cognitive analytics'], def: 'Descriptive (what happened), diagnostic (why), predictive (what will happen), prescriptive (what should we do); each adds value and difficulty.', purpose: 'Place a project on the ladder.', how: 'Reports → root-cause → models → optimisation.', example: 'Sales report → forecast → optimal stock plan.', related: 'Optimisation', deep: '<p>Cognitive analytics adds learning from unstructured data (text, images) with AI to suggest actions in context.</p>' },
      { term: 'Heuristics vs optimisation', alias: ['heuristic', 'business rules', 'optimization', 'optimisation', 'rule based'], def: 'Heuristic prescriptive models apply user-defined rules in sequence; optimisation models search all alternatives for the best one under constraints.', purpose: 'Choose the right approach.', how: 'Rules are simple but miss trade-offs.', example: '“Always serve the biggest customer first” vs an LP.', related: 'LP', deep: '<p>Optimisation can handle many simultaneous constraints and objectives that rules cannot.</p>' },
      { term: 'Linear programme', alias: ['linear programming', 'lp', 'objective function', 'decision variable', 'constraint', 'non negativity'], def: 'Maximise or minimise a linear objective subject to linear equality/inequality constraints.', purpose: 'Allocate scarce resources optimally.', how: 'Variables, objective, constraints.', example: 'max 30x + 20y s.t. 2x + y ≤ 40, x + 2y ≤ 50, x ≤ 15.', related: 'Feasible region', deep: '<p>Integer programmes require whole-number variables and are much harder.</p>' },
      { term: 'Feasible region and corner points', alias: ['feasible region', 'corner point', 'vertex', 'extreme point', 'graphical method', 'iso profit line', 'iso cost line'], def: 'All points satisfying every constraint form a convex polygon; the optimum (if any) is at a corner.', purpose: 'Reduce infinitely many plans to a few candidates.', how: 'Intersect boundary pairs; evaluate z.', example: 'Bakery corners: (0,0), (15,0), (15,10), (10,20), (0,25).', related: 'Simplex', deep: '<p>The simplex method walks from corner to adjacent corner, improving z each time.</p>' },
      { term: 'Binding constraints and slack', alias: ['binding', 'slack', 'surplus', 'non binding'], def: 'A constraint is binding if it holds with equality at the optimum; slack (≤) or surplus (≥) is the unused amount.', purpose: 'Find the bottlenecks.', how: 'Substitute the optimum.', example: 'Bakery: oven and flour bind; cake demand has slack 5.', related: 'Shadow price', deep: '<p>Only binding constraints can have non-zero shadow prices.</p>' },
      { term: 'Shadow price', alias: ['shadow price', 'dual value', 'marginal value', 'sensitivity analysis', 'what if analysis'], def: 'The change in the optimal objective per one-unit increase in a constraint’s right-hand side.', purpose: 'Value of extra resources.', how: 'Re-solve with bᵢ + 1, or read the dual.', example: 'One more oven hour adds Rs 13.33.', related: 'Sensitivity', deep: '<p>Valid only while the same constraints stay binding (the range of feasibility).</p>' },
      { term: 'Special cases', alias: ['multiple optima', 'alternative optima', 'unbounded', 'infeasible'], def: 'Multiple optima: objective parallel to a binding edge. Unbounded: the objective improves forever. Infeasible: no point satisfies all constraints.', purpose: 'Recognise modelling errors.', how: 'Check region and iso-line direction.', example: 'x + y ≤ 4 and x + y ≥ 6 is infeasible.', related: 'Feasible region', deep: '<p>Unboundedness in practice almost always means a missing constraint.</p>' }
    ],
    G: function () {
      const L = VCS.lp, P = presets.bakery.P, R = L.solve(P), sh = L.shadow(P), f = v => String(Math.round(v * 100) / 100);
      return {
        intro: 'Bakery: x cakes (Rs 30 profit), y loaves (Rs 20). Oven 2x + y ≤ 40 h, flour x + 2y ≤ 50 kg, cake demand x ≤ 15, x, y ≥ 0.',
        steps: [
          ['Formulate', '<div class="calc">max z = 30x + 20y\ns.t. 2x + y ≤ 40\n     x + 2y ≤ 50\n     x ≤ 15,  x, y ≥ 0</div>'],
          ['Corner points', `<div class="calc">${R.corners.map(c => `(${f(c.x)}, ${f(c.y)}) → z = ${f(c.z)}`).join('\n')}</div>`],
          ['Optimum', `<div class="calc">best corner (${f(R.opt.x)}, ${f(R.opt.y)}): 2x + y = 40 and x + 2y = 50 → z = <span class="hl">${f(R.opt.z)}</span></div>`],
          ['Binding and slack', `<div class="calc">${R.slack.map(s => `${s.name}: ${s.binding ? 'binding' : 'slack ' + f(s.slack)}`).join('\n')}</div>`],
          ['Shadow prices', `<div class="calc">${P.cons.map((c, i) => `${c.name.split(':')[0]}: ${sh[i] == null ? '—' : 'Rs ' + f(sh[i])} per extra unit`).join('\n')}</div>`]
        ],
        result: `<p>Bake <b>${f(R.opt.x)} cakes and ${f(R.opt.y)} loaves</b> for Rs <b>${f(R.opt.z)}</b>. Oven time and flour are the bottlenecks; one extra oven hour is worth Rs ${f(sh[0])}, one extra kg of flour Rs ${f(sh[1])}, and more cake demand is worth nothing right now.</p>`,
        interpret: 'The shadow prices tell the owner what to pay for: renting an extra oven hour for less than Rs 13.33 increases profit; raising cake demand with advertising does not help until the other constraints change.',
        tryit: ['If cake profit rises to Rs 45, where is the optimum?', '<p>Corners give (15, 10): 675 + 200 = <b>875</b> vs (10, 20): 450 + 400 = 850 → <b>15 cakes, 10 loaves</b>.</p>']
      };
    },
    H: {
      tables: [
        { title: 'Analytics types', head: ['Type', 'Question', 'Example output', 'Methods'], rows: [['Descriptive', 'What happened?', 'Sales report', 'Aggregation, charts'], ['Diagnostic', 'Why?', 'Drop explained by region', 'Drill-down, correlation'], ['Predictive', 'What will happen?', 'Demand forecast', 'Regression, ML'], ['Prescriptive', 'What should we do?', 'Optimal production plan', 'Optimisation, simulation, rules']] },
        { title: 'Heuristics vs optimisation', head: ['', 'Heuristic (rules)', 'Optimisation'], rows: [['Logic', 'Defined by users', 'Objective + constraints'], ['Constraints', 'Hard to combine', 'Many at once'], ['Optimality', 'Not guaranteed', 'Guaranteed (for LP)'], ['Explainability', 'Very easy', 'Needs sensitivity analysis']] }
      ],
      choose: { options: ['Descriptive', 'Predictive', 'Prescriptive'], questions: [['Recommend how many nurses to schedule each shift?', [0, 1, 3], [0, 0, 1], 'Decision.'], ['Forecast next month’s admissions?', [0, 3, 1], [0, 1, 0], 'Prediction.'], ['Monthly report of last year’s admissions?', [3, 0, 0], [1, 0, 0], 'Description.']] }
    },
    I: {
      adv: [['Best decision', 'Not just insight.'], ['Handles many constraints', 'At once.'], ['Sensitivity', 'Shadow prices, what-if.'], ['Automatable', 'Real-time decisions.']],
      dis: [['Model quality', 'Garbage model, garbage plan.'], ['Data hungry', 'Needs good forecasts.'], ['Adoption', 'People must trust it.']],
      lim: [['Linearity', 'Real costs can be non-linear.'], ['Integers', 'Harder problems.'], ['Uncertainty', 'Needs stochastic models.']],
      apps: [['Manufacturing', 'Product mix.'], ['Logistics', 'Routing, loading.'], ['Healthcare', 'Beds, staff.'], ['Retail', 'Pricing, promotions.']]
    },
    J: {
      defs: [['Prescriptive analytics', `Analytics that ${kw('recommends a course of action')}.`], ['Feasible region', `Set of points satisfying ${kw('all constraints')}.`], ['Shadow price', `${kw('Change in optimal objective')} per unit increase of a constraint’s RHS.`]],
      two: [['Where is the optimum of an LP?', `<p>At a ${kw('corner point')} of the feasible region.</p>`], ['What is a binding constraint?', `<p>One that holds with ${kw('equality')} at the optimum.</p>`], ['Give an infeasible example.', `<p>${kw('x + y ≤ 4 and x + y ≥ 6')}.</p>`]],
      five: [['Solve the bakery LP graphically.', '<p>Section G.</p>'], ['Compare heuristic and optimisation-based prescriptive analytics.', '<p>Section H.</p>']],
      ten: [['Explain the analytics ladder and solve and interpret a two-variable LP including sensitivity.', '<p>Ladder → formulation → graph → corners → optimum → binding/slack → shadow prices → what-if → limitations.</p>']],
      numerical: [['Corners (0,0), (4,0), (3,2), (0,3); max 5x + 4y?', '<div class="calc">0, 20, 23, 12 → <span class="hl">23 at (3, 2)</span></div>'], ['min 4x + 3y at corners (0,12), (2.8,3.6), (10,0)?', '<div class="calc">36, 22, 40 → <span class="hl">22 at (2.8, 3.6)</span></div>']],
      marks: '<ul class="mb-0"><li>Formulation: 3.</li><li>Graph and region: 3.</li><li>Corners and optimum: 2.</li><li>Interpretation: 2.</li></ul>',
      keywords: ['prescriptive', 'optimisation', 'linear programming', 'objective', 'constraint', 'feasible region', 'corner point', 'binding', 'slack', 'shadow price']
    },
    K: [
      { t: 'mcq', q: '“What should we do?” is answered by…', o: ['Descriptive analytics', 'Diagnostic analytics', 'Predictive analytics', 'Prescriptive analytics'], a: 3, why: 'Top of the ladder.', no: ['What happened.', 'Why.', 'What will happen.', null] },
      { t: 'num', q: 'max 3x + 2y at corners (0,0), (4,0), (2,3), (0,4). Optimal z?', a: 12, tol: 0, why: '12, 12, 8 → 12 (tie at (4,0) and (2,3)).' },
      { t: 'tf', q: 'True or false: the optimum of a bounded, feasible LP always occurs at a corner of the feasible region.', a: true, why: 'Corner-point theorem.' },
      { t: 'mcq', q: 'A constraint with slack 0 at the optimum is…', o: ['Redundant', 'Binding', 'Infeasible', 'Unbounded'], a: 1, why: 'Used exactly.', no: ['Not necessarily.', null, 'No.', 'No.'] },
      { t: 'num', q: 'Optimal profit is 700. With one more oven hour it becomes 713.33. Shadow price?', a: 13.33, tol: 0.01, why: 'Difference.' },
      { t: 'scn', q: 'Your LP says “profit can increase forever”. What does that usually mean?', o: ['Great business', 'A missing constraint', 'Infeasible model', 'Multiple optima'], a: 1, why: 'Unbounded models are mis-specified.', no: ['Unrealistic.', null, 'Opposite.', 'Different case.'] },
      { t: 'fill', q: 'The set of all points satisfying every constraint is the ____ region.', a: ['feasible'], why: 'Definition.' },
      { t: 'mcq', q: 'Multiple optimal solutions occur when…', o: ['The region is empty', 'The objective is parallel to a binding constraint edge', 'There are more than two variables', 'All constraints are ≥'], a: 1, why: 'A whole edge ties.', no: ['Infeasible.', null, 'No.', 'No.'] },
      { t: 'order', q: 'Order the graphical method.', o: ['Define variables, objective and constraints', 'Plot constraint lines', 'Shade the feasible region', 'Find corner points', 'Evaluate the objective and choose the best'], why: 'Method.' },
      { t: 'match', q: 'Match.', o: [['Unused resource', 'Slack'], ['Value of one more unit', 'Shadow price'], ['No feasible point', 'Infeasible'], ['Objective improves forever', 'Unbounded']], why: 'Definitions.' }
    ],
    L: { scenario: 'The bakery owner asks why the computer says to bake only 10 cakes when cakes are more profitable per item.', model: '<p>“Cakes earn more each, but they eat <b>two oven-hours</b> each. The plan has to fit your oven time <i>and</i> your flour, so the best mix is where both run out together: 10 cakes and 20 loaves, Rs 700. Pushing more cakes would leave flour unused but run out of oven time. The model also says each <b>extra oven hour is worth about Rs 13</b> — so if you can rent oven time for less than that, do it; advertising cakes won’t help until then.”</p>', checklist: ['Constraints', 'Binding resources', 'Corner optimum', 'Shadow price', 'What-if'] },
    M: {
      myths: [['Prescriptive analytics just means a better forecast.', 'It outputs a decision.', ''], ['Make as much of the most profitable item as possible.', 'Resources constrain the mix.', ''], ['The optimum is always unique.', 'Parallel objectives give ties.', ''], ['Any constraint has a shadow price.', 'Non-binding ones are worth 0.', ''], ['Unbounded profit is good news.', 'The model is missing a constraint.', '']],
      sheet: { def: 'Prescriptive analytics recommends actions, usually via optimisation such as linear programming.', flow: 'Formulate → plot → feasible region → corners → best z → sensitivity', points: ['Optimum at a corner.', 'Binding = equality.', 'Shadow price = Δz/Δb.', 'Ties, unbounded, infeasible.', 'Heuristics vs optimisation.'], keywords: ['LP', 'feasible region', 'corner point', 'shadow price', 'prescriptive'], formula: 'max z = c₁x + c₂y s.t. Ax ≤ b, x ≥ 0' }
    }
  });
})();
