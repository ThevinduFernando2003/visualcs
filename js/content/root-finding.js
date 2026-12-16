/* VisualCS content — root finding: bisection, fixed-point iteration, Newton’s method and the secant method with measured orders of convergence, Newton’s method for nonlinear systems (Jacobian) and Newton basins of attraction (sections A–M). Simulation: js/viz/root-finding.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const f = x => x * x * x - 2 * x - 5, df = x => 3 * x * x - 2, g = x => Math.cbrt(2 * x + 5);
  const ROOT = 2.0945514815423265;
  function bisection(a = 2, b = 3, tol = 1e-10, max = 60) { const it = []; let fa = f(a); for (let k = 0; k < max; k++) { const m = (a + b) / 2, fm = f(m); it.push({ a, b, x: m }); if (Math.abs(b - a) / 2 < tol || fm === 0) break; if (fa * fm < 0) b = m; else { a = m; fa = fm; } } return it; }
  function fixedPoint(x = 2, tol = 1e-10, max = 60) { const it = [{ x }]; for (let k = 0; k < max; k++) { const xn = g(x); it.push({ x: xn }); if (Math.abs(xn - x) < tol) break; x = xn; } return it; }
  function newton(x = 3, tol = 1e-12, max = 30) { const it = [{ x }]; for (let k = 0; k < max; k++) { const xn = x - f(x) / df(x); it.push({ x: xn, from: x }); if (Math.abs(xn - x) < tol) break; x = xn; } return it; }
  function secant(x0 = 3, x1 = 2.5, tol = 1e-12, max = 40) { const it = [{ x: x0 }, { x: x1 }]; for (let k = 0; k < max; k++) { const x2 = x1 - f(x1) * (x1 - x0) / (f(x1) - f(x0)); it.push({ x: x2, a: x0, b: x1 }); if (Math.abs(x2 - x1) < tol) break; x0 = x1; x1 = x2; } return it; }
  /** Errors and the estimated order p_k = ln(e_{k+1}/e_k) / ln(e_k/e_{k-1}). */
  function order(it) { const e = it.map(s => Math.abs(s.x - ROOT)); const p = []; for (let k = 2; k < e.length; k++) if (e[k] > 1e-14 && e[k - 1] > 1e-14 && e[k - 2] > 1e-14) p.push(Math.log(e[k] / e[k - 1]) / Math.log(e[k - 1] / e[k - 2])); return { e, p }; }
  /* Newton for the system x² + y² = 4, eˣ + y = 1 */
  const F = ([x, y]) => [x * x + y * y - 4, Math.exp(x) + y - 1], J = ([x, y]) => [[2 * x, 2 * y], [Math.exp(x), 1]];
  function newtonSystem(v = [1, -1.5], max = 12) {
    const it = [{ v, F: F(v) }];
    for (let k = 0; k < max; k++) { const [[a, b], [c, d]] = J(v), [f1, f2] = F(v), det = a * d - b * c, dx = (d * f1 - b * f2) / det, dy = (-c * f1 + a * f2) / det; v = [v[0] - dx, v[1] - dy]; it.push({ v, F: F(v), det }); if (Math.hypot(dx, dy) < 1e-12) break; }
    return it;
  }
  /** Newton on z³ = 1 in the complex plane: which root does each start reach, and how fast? */
  function basins(nx = 120, ny = 80, lo = -2, hi = 2) {
    const roots = [[1, 0], [-0.5, Math.sqrt(3) / 2], [-0.5, -Math.sqrt(3) / 2]], out = [];
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      let x = lo + (hi - lo) * (i + 0.5) / nx, y = (lo + (hi - lo) * (j + 0.5) / ny) * ny / nx * 1.5, k = 0, r = -1;
      for (; k < 40; k++) { const x2 = x * x - y * y, y2 = 2 * x * y, x3 = x2 * x - y2 * y, y3 = x2 * y + y2 * x, dx = 3 * x2, dy = 3 * y2, den = dx * dx + dy * dy; if (den < 1e-12) break; const nx2 = x3 - 1, ny2 = y3, qx = (nx2 * dx + ny2 * dy) / den, qy = (ny2 * dx - nx2 * dy) / den; x -= qx; y -= qy; r = roots.findIndex(([a, b]) => Math.hypot(x - a, y - b) < 1e-6); if (r >= 0) break; }
      out.push({ i, j, r, k });
    }
    return { nx, ny, cells: out };
  }
  VCS.roots = { f, df, g, ROOT, bisection, fixedPoint, newton, secant, order, F, J, newtonSystem, basins };

  VCS.defineTopic('root-finding', {
    tagline: 'Solve f(x) = 0 when algebra cannot. <b>Bisection</b> halves a bracket (slow but sure), <b>fixed-point iteration</b> converges if |g′| < 1, <b>Newton’s method</b> rides tangents and doubles its correct digits each step, <b>secant</b> needs no derivative. Measure each method’s <b>order of convergence</b>, extend Newton to <b>systems</b> with the Jacobian, and see Newton’s fractal <b>basins of attraction</b>.',
    A: {
      what: 'Root-finding methods compute approximate solutions of f(x) = 0 by iteration. Bisection needs a bracket [a, b] with f(a)·f(b) < 0 (intermediate value theorem) and halves it each step: guaranteed convergence, linear rate, error ≤ (b − a)/2ⁿ. Fixed-point iteration rewrites the equation as x = g(x) and iterates xₖ₊₁ = g(xₖ); it converges to the fixed point if g maps an interval into itself with |g′(x)| ≤ K < 1 (contraction), linearly with rate K. Newton’s method xₖ₊₁ = xₖ − f(xₖ)/f′(xₖ) follows the tangent line; near a simple root it converges quadratically (eₖ₊₁ ≈ C eₖ²), but it can diverge, cycle or jump to a different root from a poor start, and it fails when f′ ≈ 0. The secant method replaces f′ by the slope through the last two iterates and converges superlinearly with order (1 + √5)/2 ≈ 1.618. The order p is estimated from consecutive errors: p ≈ ln(eₖ₊₁/eₖ)/ln(eₖ/eₖ₋₁). For nonlinear systems F(x) = 0, Newton’s method solves J(x⁽ᵏ⁾) Δ = −F(x⁽ᵏ⁾) with the Jacobian matrix J of partial derivatives, and updates x⁽ᵏ⁺¹⁾ = x⁽ᵏ⁾ + Δ — again quadratically convergent near a solution; fixed-point iteration for systems converges when G is a contraction. The set of starting points that converge to a given root is its basin of attraction; for polynomials in the complex plane these basins have fractal boundaries.',
      why: 'Most equations in engineering — equilibrium, design sizing, implicit time stepping, optimisation conditions — have no closed-form solution. Knowing the speed and the failure modes of each method lets you pick the right one and trust the answer.',
      problem: 'Find x with f(x) = 0 (or F(x) = 0 for vectors) to a given tolerance, efficiently and reliably.',
      where: 'Circuit and structural analysis, chemical equilibrium, implicit ODE solvers, optimisation (Newton on ∇f = 0), computer graphics (ray–surface intersection), finance (internal rate of return), square-root and division routines in hardware.',
      happens: 'Choose a method (bracketing for safety, Newton/secant for speed) → starting point(s) → iterate → monitor |xₖ₊₁ − xₖ| and |f(xₖ)| → stop at tolerance → check convergence order and conditioning.',
      model: '<b>Finding where a road crosses sea level:</b> bisection keeps halving the stretch known to contain the crossing; Newton looks at the slope where you stand and walks straight to where that slope would hit zero — very fast on a smooth road, but a nearly flat stretch can send you miles away.',
      outcomes: ['Apply bisection and bound its error.', 'Check the contraction condition for fixed-point iteration.', 'Apply Newton’s and the secant method.', 'Estimate the order of convergence from data.', 'Apply Newton’s method to a 2 × 2 system with the Jacobian.', 'Explain failure modes and basins of attraction.']
    },
    B: {
      title: 'Solving x³ − 2x − 5 = 0',
      story: 'Newton himself used this equation. Its only real root is about 2.0945515. Bisection on [2, 3] needs about 34 halvings to reach 10⁻¹⁰ — each step gains one binary digit. Rewriting as x = ∛(2x + 5) gives a fixed-point iteration whose slope at the root is about 0.15, so each step shrinks the error about sevenfold. Newton from x₀ = 3 needs only about 5 steps: the errors go 0.9, 0.27, 0.03, 6×10⁻⁴, 2×10⁻⁷, 2×10⁻¹⁴ — once close, the number of correct digits roughly doubles each time, and the measured order is close to 2. The secant method, without any derivative, takes a few more steps with measured order near 1.6. Then two equations at once — the circle x² + y² = 4 and the curve eˣ + y = 1 — are solved by Newton’s method using the 2 × 2 Jacobian in four iterations. Finally Newton’s method for z³ = 1 in the complex plane colours each starting point by the root it reaches: three basins with an infinitely intricate shared boundary.',
      life: [['🗺️', 'Halving the search area for lost keys', 'Bisection.'], ['📐', 'Following the slope to sea level', 'Newton.'], ['🔁', 'Repeating a rule until nothing changes', 'Fixed point.'], ['📉', 'Two-point slope estimate', 'Secant.'], ['❄️', 'Fractal coastlines', 'Basins of attraction.']],
      tech: [['Bracket', 'f(a)f(b) < 0', ''], ['Contraction', '|g′| < 1', ''], ['Newton step', 'x − f/f′', ''], ['Order p', 'eₖ₊₁ ≈ C eₖᵖ', ''], ['Jacobian', 'Matrix of ∂Fᵢ/∂xⱼ', '']],
      map: [['Search area', 'Bracket', ''], ['Slope', 'Derivative', ''], ['Same rule each step', 'g(x)', ''], ['Where you end up', 'Basin', '']],
      reality: 'Production solvers (e.g. Brent’s method) combine bisection’s safety with secant/inverse-quadratic speed; for systems, quasi-Newton methods (Broyden) avoid recomputing the Jacobian, and damping/line search keeps Newton from overshooting.'
    },
    C: {
      intro: 'Iterate, measure, stop.',
      math: `<div class="formula">bisection: eₙ ≤ (b − a)/2ⁿ &nbsp;&nbsp; fixed point: xₖ₊₁ = g(xₖ), converges if |g′| ≤ K < 1 &nbsp;&nbsp; Newton: xₖ₊₁ = xₖ − f(xₖ)/f′(xₖ)</div>
        <div class="formula" style="font-size:1rem">secant: xₖ₊₁ = xₖ − f(xₖ)(xₖ − xₖ₋₁)/(f(xₖ) − f(xₖ₋₁)) &nbsp;&nbsp; order p ≈ ln(eₖ₊₁/eₖ)/ln(eₖ/eₖ₋₁) &nbsp;&nbsp; systems: J(x)Δ = −F(x)</div>`,
      diagram: {
        w: 1100, h: 200, title: 'Choosing a root finder', desc: 'Bracketing methods are safe but slow; open methods (fixed point, Newton, secant) are fast near the root but need good starting points; Newton extends to systems through the Jacobian.',
        nodes: [['p', 10, 70, 150, 60, 'f(x) = 0', 'or F(x) = 0', 'slate'], ['b', 200, 10, 180, 56, 'Bisection', 'linear, guaranteed', 'green'], ['g', 200, 130, 180, 56, 'Fixed point', 'linear if |g′| < 1', 'blue'], ['n', 430, 10, 180, 56, 'Newton', 'quadratic, needs f′', 'purple'], ['s', 430, 130, 180, 56, 'Secant', 'order 1.618', 'amber'], ['j', 660, 70, 190, 60, 'Newton for systems', 'Jacobian solve', 'purple'], ['r', 890, 70, 190, 60, 'Stop', '|Δx|, |f| < tol', 'red']],
        edges: [['p', 'b', ''], ['p', 'g', ''], ['p', 'n', ''], ['p', 's', ''], ['n', 'j', ''], ['j', 'r', ''], ['b', 'r', '']]
      },
      legend: [['green', 'Bracketing'], ['blue', 'Fixed point'], ['purple', 'Newton family'], ['amber', 'Derivative-free']]
    },
    D: {
      intro: 'Watch bisection shrink its bracket, the fixed-point cobweb spiral in, Newton’s tangents and the secant’s chords approach the root of x³ − 2x − 5, compare their errors on a log scale with the measured orders, follow Newton for a 2 × 2 nonlinear system, and colour the plane by Newton’s basins for z³ = 1.',
      whatif: 'Start Newton at x₀ = 0.82: f′ is nearly zero there and the first step jumps far away before coming back. Move Newton’s start in the slider and watch the step count change.',
      reality: 'Every iterate is computed by the formula shown; orders are measured from the actual errors.'
    },
    E: [
      ['Bisection', 'Halve the bracket by sign.', 'Guaranteed.', 'IVT', 'Bracket', 'Shrinking interval', 'Fixed point.'],
      ['Fixed point', 'xₖ₊₁ = g(xₖ); cobweb.', 'Simple iteration.', 'Contraction', 'g, x₀', 'Linear convergence', 'Newton.'],
      ['Newton and secant', 'Tangents vs chords.', 'Speed.', 'Quadratic / superlinear', 'f, f′, x₀', 'Fast convergence', 'Compare.'],
      ['Convergence order', 'Log errors; p estimates.', 'Quantify speed.', 'Order of convergence', 'Errors', 'p ≈ 1, 1.6, 2', 'Systems.'],
      ['Newton for systems', 'Solve JΔ = −F.', 'Many equations.', 'Jacobian', 'F, J, x₀', 'Solution vector', 'Basins.'],
      ['Basins of attraction', 'Which root from which start.', 'Sensitivity to x₀.', 'Fractal boundaries', 'Grid of starts', 'Coloured plane', 'Use.']
    ],
    F: [
      { term: 'Bisection method', alias: ['bisection', 'interval halving', 'bracketing method', 'intermediate value theorem'], def: 'Repeatedly halve an interval where f changes sign.', purpose: 'Guaranteed convergence.', how: 'Keep the half with a sign change.', example: '[2, 3] → 34 steps to 10⁻¹⁰.', related: 'False position', deep: '<p>n ≥ log₂((b − a)/tol) steps.</p>' },
      { term: 'Fixed-point iteration', alias: ['fixed point iteration', 'fixed point', 'contraction', 'functional iteration', 'cobweb'], def: 'Iterate xₖ₊₁ = g(xₖ) for an equivalent equation x = g(x).', purpose: 'Simple iteration.', how: 'Converges if |g′| ≤ K < 1 near the root.', example: 'g(x) = ∛(2x + 5).', related: 'Newton (special g)', deep: '<p>Error shrinks by about |g′(p)| per step.</p>' },
      { term: 'Newton’s method', alias: ['newton', 'newton raphson', 'newton-raphson', 'tangent method', 'quadratic convergence'], def: 'xₖ₊₁ = xₖ − f(xₖ)/f′(xₖ).', purpose: 'Fast root finding.', how: 'Intersect the tangent with the axis.', example: '5 steps for 10⁻¹⁰.', related: 'Secant', deep: '<p>Quadratic for simple roots; linear for multiple roots.</p>' },
      { term: 'Secant method', alias: ['secant', 'secant method', 'golden ratio order', 'derivative-free'], def: 'Newton with f′ replaced by a two-point slope.', purpose: 'No derivative needed.', how: 'Chord through the last two iterates.', example: 'Order ≈ 1.618.', related: 'Regula falsi', deep: '<p>One function evaluation per step — often more efficient than Newton.</p>' },
      { term: 'Order of convergence', alias: ['order of convergence', 'rate of convergence', 'linear convergence', 'superlinear', 'error ratio'], def: 'p with eₖ₊₁ ≈ C eₖᵖ.', purpose: 'Compare method speed.', how: 'p ≈ ln(eₖ₊₁/eₖ)/ln(eₖ/eₖ₋₁).', example: 'Newton p ≈ 2.', related: 'Error analysis', deep: '<p>Quadratic: correct digits double per step.</p>' },
      { term: 'Jacobian matrix', alias: ['jacobian', 'newton for systems', 'nonlinear system', 'multivariate newton'], def: 'Matrix of partial derivatives ∂Fᵢ/∂xⱼ.', purpose: 'Newton for systems.', how: 'Solve J Δ = −F each step.', example: '[[2x, 2y], [eˣ, 1]].', related: 'Linear solve', deep: '<p>Each step costs a linear solve; quasi-Newton approximates J.</p>' }
    ],
    G: function () {
      const R = VCS.roots, B = R.bisection(), P = R.fixedPoint(), N = R.newton(), S = R.secant(), oN = R.order(N), oS = R.order(S), oP = R.order(P), NS = R.newtonSystem();
      const e = x => x.toExponential(2);
      return {
        intro: 'f(x) = x³ − 2x − 5, root p ≈ 2.0945514815.',
        steps: [
          ['Bisection on [2, 3]', `<div class="calc">${B.slice(0, 6).map((s, k) => `k=${k + 1}: [${s.a.toFixed(5)}, ${s.b.toFixed(5)}] m = ${s.x.toFixed(6)}`).join('\n')}\n… ${B.length} steps to 10⁻¹⁰</div>`],
          ['Fixed point g(x) = ∛(2x + 5)', `<div class="calc">g′(p) = 2/(3(2p + 5)^(2/3)) ≈ ${(2 / (3 * Math.pow(2 * R.ROOT + 5, 2 / 3))).toFixed(4)} < 1\n${P.slice(0, 6).map(s => s.x.toFixed(10)).join(' → ')} … (${P.length - 1} steps)</div>`],
          ['Newton from 3', `<div class="calc">${N.map((s, k) => `x${k} = ${s.x.toFixed(12)}  e = ${e(oN.e[k])}`).join('\n')}</div>`],
          ['Secant from 3, 2.5', `<div class="calc">${S.map((s, k) => `x${k} = ${s.x.toFixed(12)}`).join('\n')}</div>`],
          ['Measured orders', `<div class="calc">fixed point: ${oP.p.slice(0, 4).map(x => x.toFixed(2)).join(', ')}\nsecant: ${oS.p.map(x => x.toFixed(2)).join(', ')}\nNewton: ${oN.p.map(x => x.toFixed(2)).join(', ')}</div>`],
          ['Newton for x² + y² = 4, eˣ + y = 1', `<div class="calc">${NS.map((s, k) => `x⁽${k}⁾ = (${s.v[0].toFixed(8)}, ${s.v[1].toFixed(8)})  |F| = ${e(Math.hypot(...s.F))}`).join('\n')}</div>`]
        ],
        result: `<p>Root ${R.ROOT.toFixed(10)}: bisection ${B.length} steps, fixed point ${P.length - 1}, secant ${S.length - 2}, Newton ${N.length - 1}. The system solution is (${NS[NS.length - 1].v.map(v => v.toFixed(6)).join(', ')}).</p>`,
        interpret: 'Measured orders match theory: fixed point ≈ 1, secant ≈ 1.6, Newton ≈ 2 (the last few estimates are distorted by rounding near machine precision).',
        tryit: ['One Newton step for f(x) = x² − 2 from x₀ = 1.5?', '<div class="calc">1.5 − 0.25/3 = <span class="hl">1.41667</span></div>']
      };
    },
    H: {
      tables: [
        { title: 'Root-finding methods', head: ['Method', 'Needs', 'Order', 'Guaranteed?'], rows: [['Bisection', 'Sign-change bracket', '1 (halves error)', 'Yes'], ['False position', 'Bracket', '1 (often faster)', 'Yes'], ['Fixed point', 'g with |g′| < 1', '1 (rate |g′|)', 'If contraction'], ['Newton', 'f and f′, good start', '2', 'No'], ['Secant', 'Two starts', '≈ 1.618', 'No'], ['Newton (systems)', 'F, Jacobian', '2', 'No']] },
        { title: 'Failure modes', head: ['Problem', 'Effect', 'Remedy'], rows: [['f′(x) ≈ 0', 'Huge Newton step', 'Damping, bisection fallback'], ['Multiple root', 'Newton only linear', 'Use modified Newton'], ['Bad starting point', 'Wrong root or divergence', 'Bracket first'], ['|g′| > 1', 'Fixed point diverges', 'Rearrange equation'], ['Singular Jacobian', 'Cannot solve', 'Regularise, restart']] }
      ],
      choose: { options: ['Bisection', 'Newton', 'Secant'], questions: [['Must be guaranteed to converge; derivative unknown; bracket known', [3, 0, 1], [1, 0, 0], 'Safe.'], ['Derivative cheap, good starting guess, need speed', [0, 3, 1], [0, 1, 0], 'Quadratic.'], ['Derivative expensive or unavailable, good starting guesses', [1, 0, 3], [0, 0, 1], 'Superlinear without f′.']] }
    },
    I: {
      adv: [['Works on any continuous f', 'No closed form needed.'], ['Fast options', 'Newton quadratic.'], ['Safe options', 'Bisection.'], ['Extends to systems', 'Jacobian.']],
      dis: [['Newton may diverge', 'Start matters.'], ['Derivatives needed', 'Newton.'], ['Slow bisection', 'Linear.']],
      lim: [['One root at a time', 'Need deflation or many starts.'], ['Multiple roots slow', 'Order drops.'], ['Rounding floor', 'Machine precision.']],
      apps: [['Equilibrium equations', ''], ['Implicit solvers', ''], ['Optimisation', ''], ['Finance (IRR)', '']]
    },
    J: {
      defs: [['Bisection', `Halve a bracket with a ${kw('sign change')} each step.`], ['Newton’s method', `${kw('xₖ₊₁ = xₖ − f(xₖ)/f′(xₖ)')}.`], ['Order of convergence', `p with ${kw('eₖ₊₁ ≈ C eₖᵖ')}.`]],
      two: [['Condition for fixed-point convergence?', `<p>${kw('|g′(x)| ≤ K < 1')} on an interval mapped into itself.</p>`], ['Why can Newton fail?', `<p>${kw('f′ ≈ 0')}, poor start, multiple roots.</p>`], ['Order of the secant method?', `<p>${kw('(1 + √5)/2 ≈ 1.618')}.</p>`]],
      five: [['Use Newton’s method to find a root of x³ − 2x − 5 to 6 decimal places from x₀ = 2 and comment on convergence.', '<p>Table of iterates; quadratic convergence.</p>'], ['Apply one step of Newton’s method for a given 2 × 2 nonlinear system.', '<p>Evaluate F, J; solve JΔ = −F; update.</p>']],
      ten: [['Compare bisection, fixed-point, Newton and secant methods: derivation, convergence conditions and orders, with numerical results for a given equation.', '<p>Theory + table + discussion.</p>']],
      numerical: [['Bisection on an interval of length 1: steps for error < 10⁻⁶?', '<div class="calc">2⁻ⁿ < 10⁻⁶ ⇒ <span class="hl">n = 20</span></div>'], ['Newton for √5 (f = x² − 5) from 2: x₁?', '<div class="calc">2 + 1/4 = <span class="hl">2.25</span></div>']],
      marks: '<ul class="mb-0"><li>Method: 3.</li><li>Iterations: 5.</li><li>Convergence discussion: 2.</li></ul>',
      keywords: ['bisection', 'fixed point', 'contraction', 'Newton', 'secant', 'order of convergence', 'quadratic', 'Jacobian', 'tolerance', 'basin of attraction']
    },
    K: [
      { t: 'num', q: 'Bisection on [0, 1]: interval length after 10 steps?', a: 0.0009765625, tol: 1e-9, why: '2⁻¹⁰.' },
      { t: 'num', q: 'One Newton step for f(x) = x² − 3 from x₀ = 2 (4 dp)?', a: 1.75, tol: 0.0001, why: '2 − 1/4.' },
      { t: 'mcq', q: 'Newton’s method near a simple root converges…', o: ['Linearly', 'Quadratically', 'Cubically', 'Not at all'], a: 1, why: 'eₖ₊₁ ≈ C eₖ².', no: ['Bisection.', null, 'No.', 'It does.'] },
      { t: 'tf', q: 'True or false: fixed-point iteration converges whenever g is continuous.', a: false, why: 'Needs a contraction (|g′| < 1).' },
      { t: 'fill', q: 'The matrix of partial derivatives used in Newton’s method for systems is the ____.', a: ['Jacobian', 'jacobian'], why: 'Jacobian.' },
      { t: 'mcq', q: 'Order of convergence of the secant method?', o: ['1', '1.618', '2', '3'], a: 1, why: 'Golden ratio.', no: ['Bisection.', null, 'Newton.', 'No.'] },
      { t: 'scn', q: 'Newton’s method oscillates wildly because f′(x₀) ≈ 0. Best fix?', o: ['More iterations', 'Use a bracket/bisection first or damp the step', 'Increase tolerance', 'Use a higher-degree polynomial'], a: 1, why: 'Globalise.', no: ['No.', null, 'No.', 'No.'] },
      { t: 'num', q: 'Errors 1e-2, 1e-4, 1e-8. Estimated order?', a: 2, tol: 0.01, why: 'ln(1e-4)/ln(1e-2).' },
      { t: 'order', q: 'Order one Newton-for-systems step.', o: ['Evaluate F(x) and J(x)', 'Solve J Δ = −F(x)', 'Update x ← x + Δ', 'Check ‖Δ‖ against tolerance'], why: 'Step.' },
      { t: 'match', q: 'Match.', o: [['Bisection', 'Guaranteed, linear'], ['Newton', 'Quadratic, needs f′'], ['Secant', 'Order 1.618'], ['Fixed point', '|g′| < 1']], why: 'Methods.' },
      { t: 'tf', q: 'True or false: different starting points can make Newton’s method converge to different roots.', a: true, why: 'Basins of attraction.' }
    ],
    L: { scenario: 'An engineer’s solver sometimes fails to converge. Explain how you would choose and safeguard a root-finding method.', model: '<p>“If I can <b>bracket</b> the root (sign change), <b>bisection</b> always works but only gains a bit per step. <b>Newton</b> is <b>quadratic</b> near a simple root but needs f′ and a good start; when f′ ≈ 0 or the start is poor it can diverge or jump to another root — the <b>basins of attraction</b> can be fractal. The <b>secant</b> method avoids derivatives with order ≈ 1.6. In practice I’d combine them (Brent-style: bracket + fast steps), monitor |Δx| and |f|, and for systems use Newton with the <b>Jacobian</b> plus damping or a line search.”</p>', checklist: ['Bracket', 'Bisection', 'Newton', 'Secant', 'Order', 'Safeguards', 'Jacobian'] },
    M: {
      myths: [['Newton always converges.', 'Needs a good start and f′ ≠ 0.', ''], ['Faster order means fewer total operations.', 'Cost per step matters (secant often wins).', ''], ['Any rearrangement x = g(x) works.', 'Needs |g′| < 1.', ''], ['Small |f(x)| means x is close to the root.', 'Not if f is flat.', ''], ['Bisection is useless.', 'It is the safe fallback.', '']],
      sheet: { def: 'Iterative methods for f(x) = 0 and F(x) = 0.', flow: 'choose method → start → iterate → check |Δx|, |f| → stop', points: ['Bisection: (b − a)/2ⁿ.', 'Fixed point: |g′| < 1.', 'Newton: x − f/f′, p = 2.', 'Secant: p ≈ 1.618.', 'Systems: J Δ = −F.'], keywords: ['bisection', 'Newton', 'secant', 'order', 'Jacobian'], formula: 'xₖ₊₁ = xₖ − f(xₖ)/f′(xₖ)' }
    }
  });
})();
