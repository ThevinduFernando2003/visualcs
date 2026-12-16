/* VisualCS content — numerical optimisation: golden-section search, parabolic interpolation and Newton’s method in one dimension; steepest ascent with an exact line search, fixed-step gradient ascent and Newton’s method in two dimensions (sections A–M). Simulation: js/viz/numerical-optimisation.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  /* 1-D test function: f(x) = 3 sin x − x²/4 on [0, 4] (single maximum near x ≈ 1.345). */
  const f = x => 3 * Math.sin(x) - x * x / 4, d1 = x => 3 * Math.cos(x) - x / 2, d2 = x => -3 * Math.sin(x) - 0.5;
  const R = (Math.sqrt(5) - 1) / 2;
  /** Golden-section search for a maximum on [xl, xu]: one new evaluation per step, bracket shrinks by 0.618. */
  function golden(xl = 0, xu = 4, tol = 1e-4) {
    const st = []; let d = R * (xu - xl), x1 = xl + d, x2 = xu - d, f1 = f(x1), f2 = f(x2);
    for (let k = 0; k < 80; k++) {
      st.push({ xl, xu, x1, x2, f1, f2 }); if (xu - xl < tol) break;
      if (f1 > f2) { xl = x2; x2 = x1; f2 = f1; x1 = xl + R * (xu - xl); f1 = f(x1); } else { xu = x1; x1 = x2; f1 = f2; x2 = xu - R * (xu - xl); f2 = f(x2); }
    }
    const b = st[st.length - 1]; return { steps: st, x: b.f1 > b.f2 ? b.x1 : b.x2 };
  }
  /** Parabolic interpolation: fit a parabola through three points and jump to its vertex. */
  function parabolic(x0 = 0, x1 = 1, x2 = 4, n = 10) {
    const st = [];
    for (let k = 0; k < n; k++) {
      const f0 = f(x0), f1 = f(x1), f2 = f(x2);
      const x3 = (f0 * (x1 * x1 - x2 * x2) + f1 * (x2 * x2 - x0 * x0) + f2 * (x0 * x0 - x1 * x1)) / (2 * f0 * (x1 - x2) + 2 * f1 * (x2 - x0) + 2 * f2 * (x0 - x1));
      st.push({ x0, x1, x2, x3 }); const f3 = f(x3); if (Math.abs(x3 - x1) < 1e-9) break;
      if (x3 > x1) { if (f3 > f1) { x0 = x1; x1 = x3; } else x2 = x3; } else { if (f3 > f1) { x2 = x1; x1 = x3; } else x0 = x3; }
    }
    return st;
  }
  /** Newton’s method for an optimum: root of f′ using f″. */
  function newton1(x = 2.5, n = 10) { const st = [x]; for (let k = 0; k < n; k++) { x -= d1(x) / d2(x); st.push(x); if (Math.abs(st[k + 1] - st[k]) < 1e-13) break; } return st; }
  const XSTAR = newton1(1.3, 20).pop();
  /* 2-D concave quadratic: F(x, y) = 4x + 2y + 1.5xy − x² − 2y², maximum at (76/23, 40/23). */
  const H = [[-2, 1.5], [1.5, -4]], F2 = ([x, y]) => 4 * x + 2 * y + 1.5 * x * y - x * x - 2 * y * y, grad = ([x, y]) => [4 + 1.5 * y - 2 * x, 2 + 1.5 * x - 4 * y];
  const P = [76 / 23, 40 / 23], FSTAR = F2(P), Hv = v => [H[0][0] * v[0] + H[0][1] * v[1], H[1][0] * v[0] + H[1][1] * v[1]];
  /** Steepest ascent with an exact line search: step h* = gᵀg / gᵀ(−H)g for a quadratic. */
  function steepest(p = [-1, -1], n = 40, tol = 1e-6) {
    const st = [{ p: p.slice(), g: grad(p), h: 0 }];
    for (let k = 0; k < n; k++) { const g = grad(p), gg = g[0] ** 2 + g[1] ** 2; if (Math.sqrt(gg) < tol) break; const Hg = Hv(g), h = gg / -(g[0] * Hg[0] + g[1] * Hg[1]); p = [p[0] + h * g[0], p[1] + h * g[1]]; st[st.length - 1].h = h; st.push({ p: p.slice(), g: grad(p), h: 0 }); }
    return st;
  }
  /** Gradient ascent with a fixed step α: converges only if α < 2/|λmax| ≈ 0.416. */
  function fixedStep(alpha = 0.2, p = [-1, -1], n = 40) { const st = [p.slice()]; for (let k = 0; k < n; k++) { const g = grad(p); p = [p[0] + alpha * g[0], p[1] + alpha * g[1]]; st.push(p.slice()); if (Math.hypot(p[0], p[1]) > 1e3) break; } return st; }
  /** Newton in 2-D: p − H⁻¹∇F (one step for a quadratic). */
  function newton2(p = [-1, -1]) { const g = grad(p), det = H[0][0] * H[1][1] - H[0][1] * H[1][0], s = [(H[1][1] * g[0] - H[0][1] * g[1]) / det, (-H[1][0] * g[0] + H[0][0] * g[1]) / det]; return [p, [p[0] - s[0], p[1] - s[1]]]; }
  const eig = (() => { const tr = H[0][0] + H[1][1], dt = H[0][0] * H[1][1] - H[0][1] ** 2, r = Math.sqrt(tr * tr / 4 - dt); return [tr / 2 + r, tr / 2 - r]; })();
  /** Error vs iteration for each method (1-D errors in x, 2-D distance to the optimum). */
  function history() {
    const g = golden(0, 4, 1e-12).steps.map(s => Math.abs((s.f1 > s.f2 ? s.x1 : s.x2) - XSTAR)), pa = parabolic(0, 1, 4, 12).map(s => Math.abs(s.x3 - XSTAR)), nw = newton1(2.5, 12).map(x => Math.abs(x - XSTAR)), sa = steepest([-1, -1], 60, 1e-13).map(s => Math.hypot(s.p[0] - P[0], s.p[1] - P[1]));
    const cut = a => { let m = 0; a.forEach((v, i) => { if (v < a[m]) m = i; }); return a.slice(0, m + 1); };
    return { golden: cut(g), parabolic: cut(pa), newton: cut(nw), steepest: cut(sa) };
  }
  VCS.numopt = { f, d1, d2, R, golden, parabolic, newton1, XSTAR, H, F2, grad, P, FSTAR, steepest, fixedStep, newton2, eig, history };

  VCS.defineTopic('numerical-optimisation', {
    tagline: 'Find the <b>top of the hill</b> without a formula: shrink a bracket by the <b>golden ratio</b>, jump to the vertex of a <b>fitted parabola</b>, or use <b>Newton’s method</b> on f′. In two dimensions climb along the <b>gradient</b> with a line search, watch it <b>zigzag</b>, and see Newton land on a quadratic’s peak in one step.',
    A: {
      what: 'Numerical optimisation finds x that maximises (or minimises — maximising f is minimising −f) a function using only evaluations and possibly derivatives. In one dimension, for a unimodal function on [xl, xu], golden-section search evaluates two interior points x₁ = xl + d and x₂ = xu − d with d = R(xu − xl), R = (√5 − 1)/2 ≈ 0.618; if f(x₁) > f(x₂) the optimum cannot lie in [xl, x₂], so xl ← x₂, otherwise xu ← x₁. Because R² = 1 − R, one old interior point is reused and each step costs one new evaluation while shrinking the bracket by 0.618 — linear convergence that is guaranteed. Parabolic interpolation fits a quadratic through three points and moves to its vertex x₃ = [f₀(x₁² − x₂²) + f₁(x₂² − x₀²) + f₂(x₀² − x₁²)] / [2f₀(x₁ − x₂) + 2f₁(x₂ − x₀) + 2f₂(x₀ − x₁)], converging superlinearly near the optimum (Brent’s method combines it with golden-section safeguards). Newton’s method treats optimisation as root finding of f′: xᵢ₊₁ = xᵢ − f′(xᵢ)/f″(xᵢ), quadratic convergence but needing second derivatives and a good start (it finds any stationary point, maximum or minimum). In several dimensions the gradient ∇f points uphill most steeply. Steepest ascent moves along it: x ← x + h∇f, with h chosen by a one-dimensional line search g(h) = f(x + h∇f); with an exact line search successive directions are orthogonal, giving a characteristic zigzag whose speed depends on the condition number of the Hessian. A fixed step α converges only if α < 2/|λmax(H)|. Newton’s method in n dimensions uses the Hessian: x ← x − H⁻¹∇f, reaching the optimum of a quadratic in one step; quasi-Newton methods (BFGS) and conjugate gradients approximate this behaviour without forming H. A maximum requires ∇f = 0 and a negative-definite Hessian.',
      why: 'Optimisation is everywhere: fitting models (least squares, maximum likelihood), training neural networks (gradient descent), engineering design, economics and operations. These methods are the building blocks of every optimiser library.',
      problem: 'Find the maximiser of a function of one or several variables numerically.',
      where: 'Machine learning training, curve fitting, structural and process design, portfolio choice, control, maximum-likelihood estimation.',
      happens: '1-D: bracket → evaluate interior points → discard the part that cannot hold the maximum (or fit a parabola / Newton step) → repeat. n-D: compute gradient → choose a direction → line search along it (or Newton step with the Hessian) → repeat until the gradient is near zero.',
      model: '<b>Climbing a hill in fog:</b> you can only feel the slope under your feet. Steepest ascent walks straight uphill until the path stops rising, then turns to the new steepest direction — always at right angles, so it zigzags up a long ridge. Newton’s method also feels the curvature of the ground and can stride straight to the summit when the hill is a perfect bowl.',
      outcomes: ['Explain unimodality and bracketing.', 'Apply golden-section search and explain the reuse of a point.', 'Apply parabolic interpolation.', 'Apply Newton’s method for optimisation.', 'Apply steepest ascent with a line search and explain the zigzag.', 'Compare convergence rates and the role of the Hessian.']
    },
    B: {
      title: 'Finding the peak',
      story: 'f(x) = 3 sin x − x²/4 has one maximum on [0, 4]. Golden-section search starts with interior points 2.472 and 1.528; f is larger at 1.528, so [2.472, 4] is discarded, and so on — 24 brackets later the interval is below 10⁻⁴ and the maximum is at x ≈ 1.34475 with f ≈ 2.4716. Parabolic interpolation through 0, 1 and 4 jumps straight to 1.388 and then refines to the same point in a few steps. Newton’s method from 2.5 first lands at 0.908, then 1.394, 1.34495 and 1.344751 — the number of correct digits doubles each step. In two dimensions F(x, y) = 4x + 2y + 1.5xy − x² − 2y² peaks at (76/23, 40/23) ≈ (3.304, 1.739). From (−1, −1) the gradient is (4.5, 4.5); an exact line search moves to (2, 2), the new gradient is at right angles, and the path zigzags in towards the summit over about 17 steps. One Newton step from the same start lands exactly on the peak.',
      life: [['⛰️', 'Walking uphill in fog', 'Steepest ascent.'], ['🔍', 'Zooming in on a camera focus', 'Bracket shrinking.'], ['🎚️', 'Tuning a knob for the best signal', '1-D search.'], ['🧠', 'Training a neural network', 'Gradient descent.'], ['📈', 'Maximising profit', 'Optimisation.']],
      tech: [['Golden section', 'Bracket × 0.618', ''], ['Parabolic interpolation', 'Vertex of fitted quadratic', ''], ['Newton 1-D', 'x − f′/f″', ''], ['Steepest ascent', 'Gradient + line search', ''], ['Newton n-D', 'x − H⁻¹∇f', '']],
      map: [['Feeling the slope', 'Gradient', ''], ['Feeling the curvature', 'Hessian', ''], ['How far to walk', 'Line-search step h', ''], ['Summit', 'Optimum x*', '']],
      reality: 'Libraries use Brent’s method in 1-D and quasi-Newton (BFGS, L-BFGS), conjugate gradients or trust-region methods in n-D; deep learning uses stochastic gradient variants (Adam).'
    },
    C: {
      intro: 'Derivative-free bracketing, curve fitting and gradient-based climbing.',
      math: `<div class="formula">golden: d = R(xu − xl), R = (√5 − 1)/2 ≈ 0.618 &nbsp;&nbsp; Newton: xᵢ₊₁ = xᵢ − f′(xᵢ)/f″(xᵢ)</div>
        <div class="formula" style="font-size:1rem">steepest ascent: x ← x + h*∇f, h* = argmax f(x + h∇f) &nbsp;&nbsp; Newton n-D: x ← x − H⁻¹∇f</div>`,
      diagram: {
        w: 1100, h: 200, title: 'Optimisation methods by the information they use', desc: 'Golden-section search uses only function values; parabolic interpolation uses values to fit a curve; gradient methods use first derivatives; Newton uses first and second derivatives for the fastest convergence.',
        nodes: [['v', 10, 10, 200, 56, 'Values only', 'golden section', 'slate'], ['p', 10, 130, 200, 56, 'Values + fit', 'parabolic', 'blue'], ['g', 300, 10, 220, 56, 'Gradient', 'steepest ascent', 'amber'], ['l', 300, 130, 220, 56, 'Line search', '1-D along ∇f', 'amber'], ['n', 610, 70, 220, 60, 'Gradient + Hessian', 'Newton', 'purple'], ['o', 920, 70, 160, 60, 'x*', '∇f = 0, H < 0', 'green']],
        edges: [['v', 'o', 'linear'], ['p', 'o', 'superlinear'], ['g', 'l', ''], ['l', 'g', 'repeat'], ['g', 'o', 'linear'], ['n', 'o', 'quadratic']]
      },
      legend: [['slate', 'Derivative-free'], ['amber', 'First order'], ['purple', 'Second order'], ['green', 'Optimum']]
    },
    D: {
      intro: 'Watch the golden-section bracket shrink, parabolas home in on the peak, Newton’s tangent steps on f′, steepest ascent zigzag across the contours of a 2-D hill, fixed-step gradient ascent converge or blow up, and all methods’ errors compared on a log scale.',
      whatif: 'Change the fixed step α in the gradient stage: below about 0.416 the path converges; above it the iterates oscillate and diverge.',
      reality: 'Every point is a real evaluation; line-search steps are exact for the quadratic; the stability limit is 2/|λmax| of the actual Hessian.'
    },
    E: [
      ['Bracket', 'Find xl < x* < xu.', 'Unimodal interval.', 'Bracketing', 'f values', '[xl, xu]', 'Shrink.'],
      ['Golden section', 'Discard the side that cannot hold the max.', 'Guaranteed progress.', 'Golden ratio reuse', 'Two interior points', 'Bracket × 0.618', 'Accelerate.'],
      ['Parabolic step', 'Vertex of quadratic fit.', 'Faster near x*.', 'Interpolation', 'Three points', 'x₃', 'Use derivatives.'],
      ['Newton 1-D', 'Root of f′.', 'Quadratic convergence.', 'f″ curvature', 'f′, f″', 'xᵢ₊₁', 'Go to n-D.'],
      ['Steepest ascent', 'Gradient direction + line search.', 'n-D climbing.', 'Orthogonal zigzag', '∇f, h*', 'New point', 'Use curvature.'],
      ['Newton n-D', 'x − H⁻¹∇f.', 'One step for quadratics.', 'Hessian', '∇f, H', 'x*', 'Check H < 0.']
    ],
    F: [
      { term: 'Unimodal function', alias: ['unimodal', 'unimodal function', 'single peak'], def: 'Has exactly one maximum (or minimum) on the interval.', purpose: 'Makes bracketing methods valid.', how: 'Rises then falls.', example: '3 sin x − x²/4 on [0, 4].', related: 'Bracket', deep: '<p>For multimodal functions search methods find a local optimum only.</p>' },
      { term: 'Golden-section search', alias: ['golden section', 'golden-section search', 'golden ratio search', 'golden ratio'], def: 'Bracketing search that shrinks the interval by R ≈ 0.618 per step.', purpose: 'Derivative-free, guaranteed.', how: 'Compare f(x₁), f(x₂); discard; reuse a point.', example: '24 brackets to reach 10⁻⁴ from width 4.', related: 'Bisection', deep: '<p>R satisfies R² = 1 − R, which lets one interior point be reused.</p>' },
      { term: 'Parabolic interpolation', alias: ['parabolic interpolation', 'quadratic interpolation', 'brent'], def: 'Fit a parabola through three points and move to its vertex.', purpose: 'Superlinear convergence.', how: 'x₃ formula.', example: '0, 1, 4 → 1.388.', related: 'Brent’s method', deep: '<p>Brent safeguards it with golden-section steps.</p>' },
      { term: 'Newton’s method (optimisation)', alias: ['newton optimisation', 'newton optimization', "newton's method for optimization", 'newton step'], def: 'Root finding applied to f′: x − f′/f″; in n-D x − H⁻¹∇f.', purpose: 'Quadratic convergence.', how: 'Needs second derivatives.', example: 'One step for a quadratic.', related: 'Hessian', deep: '<p>Can converge to minima or saddles; check the sign of f″ or H.</p>' },
      { term: 'Steepest ascent', alias: ['steepest ascent', 'steepest descent', 'gradient ascent', 'gradient descent', 'gradient method'], def: 'Move along the gradient, the direction of fastest increase.', purpose: 'Simple n-D optimiser.', how: 'x + h∇f with a line search or fixed step.', example: 'Zigzag in 17 steps.', related: 'Gradient descent in ML', deep: '<p>Exact line search makes successive gradients orthogonal; speed depends on the Hessian’s condition number.</p>' },
      { term: 'Hessian matrix', alias: ['hessian', 'hessian matrix', 'second derivatives', 'negative definite'], def: 'Matrix of second partial derivatives.', purpose: 'Curvature, optimum type.', how: 'Negative definite at a maximum.', example: '[[−2, 1.5], [1.5, −4]].', related: 'Eigenvalues', deep: '<p>Eigenvalues −1.20 and −4.80 here; fixed steps must be below 2/4.80.</p>' }
    ],
    G: function () {
      const O = VCS.numopt, g = O.golden(), pa = O.parabolic(), nw = O.newton1(), sa = O.steepest(), fx = O.fixedStep(0.2), fd = O.fixedStep(0.45);
      return {
        intro: 'f(x) = 3 sin x − x²/4 on [0, 4]; F(x, y) = 4x + 2y + 1.5xy − x² − 2y² from (−1, −1).',
        steps: [
          ['Golden-section search', `<div class="calc">${g.steps.slice(0, 4).map((s, k) => `step ${k}: [${s.xl.toFixed(4)}, ${s.xu.toFixed(4)}], x₂ = ${s.x2.toFixed(4)} (f ${s.f2.toFixed(4)}), x₁ = ${s.x1.toFixed(4)} (f ${s.f1.toFixed(4)})`).join('\n')}\n… ${g.steps.length} brackets: x* ≈ ${g.x.toFixed(5)}, f ≈ ${O.f(g.x).toFixed(5)}</div>`],
          ['Parabolic interpolation', `<div class="calc">${pa.slice(0, 5).map((s, k) => `fit ${k}: (${s.x0.toFixed(4)}, ${s.x1.toFixed(4)}, ${s.x2.toFixed(4)}) → x₃ = ${s.x3.toFixed(6)}`).join('\n')}</div>`],
          ['Newton’s method from 2.5', `<div class="calc">${nw.map((x, k) => `x${k} = ${x.toFixed(10)}`).join('\n')}</div>`],
          ['Steepest ascent', `<div class="calc">${sa.slice(0, 4).map((s, k) => `x${k} = (${s.p[0].toFixed(4)}, ${s.p[1].toFixed(4)}), ∇F = (${s.g[0].toFixed(4)}, ${s.g[1].toFixed(4)}), h* = ${s.h.toFixed(4)}`).join('\n')}\n… ${sa.length - 1} steps to |∇F| &lt; 10⁻⁶ at (${sa[sa.length - 1].p[0].toFixed(5)}, ${sa[sa.length - 1].p[1].toFixed(5)})</div>`],
          ['Newton and fixed steps in 2-D', `<div class="calc">Newton: (−1, −1) → (${O.newton2()[1].map(v => v.toFixed(5)).join(', ')}) = (76/23, 40/23), F = ${O.FSTAR.toFixed(5)}\nHessian eigenvalues ${O.eig.map(v => v.toFixed(3)).join(', ')} → fixed step stable for α &lt; ${(2 / Math.abs(O.eig[1])).toFixed(3)}\nα = 0.2 after 40 steps: (${fx[fx.length - 1].map(v => v.toFixed(4)).join(', ')}); α = 0.45 after ${fd.length - 1} steps: (${fd[fd.length - 1].map(v => v.toExponential(1)).join(', ')})</div>`]
        ],
        result: `<p>All 1-D methods find x* ≈ ${O.XSTAR.toFixed(6)} — golden section in ${g.steps.length} brackets, Newton in ${nw.length - 2} steps; in 2-D steepest ascent zigzags in ${sa.length - 1} line searches while Newton needs one step.</p>`,
        interpret: 'Use golden section when derivatives are unavailable or unreliable; Newton when derivatives are cheap and you are close; gradient methods with line searches for many variables.',
        tryit: ['Golden section on [0, 10]: width after 5 steps?', '<div class="calc">10 × 0.618⁵ ≈ 0.90</div>']
      };
    },
    H: {
      tables: [
        { title: 'Optimisation methods compared', head: ['Method', 'Needs', 'Convergence', 'Notes'], rows: [['Golden section', 'f values, bracket', 'Linear (×0.618)', 'Guaranteed for unimodal'], ['Parabolic interpolation', 'f values', 'Superlinear', 'Can stall; use Brent'], ['Newton 1-D', 'f′, f″', 'Quadratic', 'Needs good start'], ['Steepest ascent', '∇f + line search', 'Linear, zigzags', 'Condition-number sensitive'], ['Newton n-D', '∇f, H', 'Quadratic', 'Solve with H each step']] },
        { title: 'Classifying a stationary point (∇f = 0)', head: ['Hessian', 'Point'], rows: [['Negative definite', 'Local maximum'], ['Positive definite', 'Local minimum'], ['Indefinite', 'Saddle point'], ['Singular', 'Test inconclusive']] }
      ],
      choose: { options: ['Golden section', 'Newton', 'Gradient with line search'], questions: [['1-D, noisy or unavailable derivatives', [3, 0, 0], [1, 0, 0], 'Derivative-free.'], ['Few variables, cheap Hessian, good starting point', [0, 3, 1], [0, 1, 0], 'Quadratic convergence.'], ['Thousands of variables, gradient available', [0, 1, 3], [0, 0, 1], 'Scales.']] }
    },
    I: {
      adv: [['Golden section is robust', 'No derivatives.'], ['Newton is fast', 'Quadratic.'], ['Gradients scale', 'Many variables.'], ['Line search guarantees ascent', 'Each step improves.']],
      dis: [['Golden section is slow', 'Linear.'], ['Newton needs f″/H', 'Costly, may diverge.'], ['Steepest ascent zigzags', 'Ill-conditioned problems.']],
      lim: [['Local optima only', 'Multimodal functions.'], ['Constraints need extra methods', 'Lagrange, penalties, LP.'], ['Noise breaks derivatives', 'Use derivative-free methods.']],
      apps: [['Model fitting', ''], ['Neural network training', ''], ['Engineering design', ''], ['Maximum likelihood', '']]
    },
    J: {
      defs: [['Golden-section search', `Bracketing search that shrinks the interval by the ${kw('golden ratio')} 0.618 per evaluation.`], ['Steepest ascent', `Iterate x ← x + h${kw('∇f')} with h chosen by a ${kw('line search')}.`], ['Newton’s method for optimisation', `x ← x − ${kw('f′/f″')} (n-D: x − H⁻¹∇f).`]],
      two: [['Why 0.618?', `<p>R² = 1 − R lets one interior point be ${kw('reused')}.</p>`], ['Why does steepest ascent zigzag?', `<p>With exact line search successive gradients are ${kw('orthogonal')}.</p>`], ['Condition for a maximum?', `<p>∇f = 0 and ${kw('negative-definite')} Hessian.</p>`]],
      five: [['Perform three golden-section steps to maximise f(x) = 2x − x² on [0, 3].', '<p>Interior points 1.854, 1.146; discard; reuse.</p>'], ['Perform one steepest-ascent step with exact line search on f = 2xy + 2x − x² − 2y² from (−1, 1).', '<p>Gradient (6, −6); maximise along it; h* = 0.2 → (0.2, −0.2).</p>']],
      ten: [['Compare golden-section, parabolic interpolation and Newton’s method in one dimension, and steepest ascent and Newton in two dimensions, with worked iterations and convergence discussion.', '<p>All methods + numbers + rates.</p>']],
      numerical: [['Bracket width 8; width after 3 golden steps?', '<div class="calc">8 × 0.618³ ≈ <span class="hl">1.89</span></div>'], ['f′(x) = 2, f″(x) = −4: Newton step?', '<div class="calc">x − 2/(−4) = x + <span class="hl">0.5</span></div>']],
      marks: '<ul class="mb-0"><li>Method: 3.</li><li>Iterations: 5.</li><li>Discussion: 2.</li></ul>',
      keywords: ['unimodal', 'golden ratio', 'bracket', 'parabolic interpolation', 'Newton', 'gradient', 'line search', 'Hessian', 'zigzag', 'convergence rate']
    },
    K: [
      { t: 'mcq', q: 'Golden-section search shrinks the bracket each step by a factor of about…', o: ['0.5', '0.618', '0.382', '0.9'], a: 1, why: 'R = (√5 − 1)/2.', no: ['Bisection.', null, 'That is 1 − R.', 'No.'] },
      { t: 'num', q: 'Bracket [0, 10]. Width after 4 golden-section steps (2 d.p.)?', a: 1.46, tol: 0.01, why: '10 × 0.618⁴.' },
      { t: 'tf', q: 'True or false: golden-section search needs derivatives.', a: false, why: 'Function values only.' },
      { t: 'fill', q: 'Newton’s method for optimisation iterates x ← x − f′(x)/____.', a: ['f″(x)', "f''(x)", 'f″', "f''"], why: 'Second derivative.' },
      { t: 'mcq', q: 'With an exact line search, successive steepest-ascent directions are…', o: ['Parallel', 'Orthogonal', 'Random', 'Identical'], a: 1, why: 'Zigzag.', no: ['No.', null, 'No.', 'No.'] },
      { t: 'num', q: 'f′(x) = 3 and f″(x) = −6 at x = 1. Newton’s next x?', a: 1.5, tol: 0, why: '1 − 3/(−6).' },
      { t: 'scn', q: 'A quadratic in 2 variables with a known Hessian. Fewest steps to the optimum?', o: ['Golden section', 'Steepest ascent', 'Newton’s method — one step', 'Random search'], a: 2, why: 'Exact for quadratics.', no: ['1-D.', 'Zigzags.', null, 'No.'] },
      { t: 'order', q: 'Order one golden-section step (maximisation).', o: ['Compute d = 0.618(xu − xl)', 'Set x₁ = xl + d and x₂ = xu − d', 'Compare f(x₁) and f(x₂)', 'Discard [xl, x₂] or [x₁, xu] and reuse the surviving interior point'], why: 'Procedure.' },
      { t: 'match', q: 'Match.', o: [['Golden section', 'Values only'], ['Steepest ascent', 'Gradient'], ['Newton n-D', 'Hessian'], ['Parabolic interpolation', 'Quadratic fit']], why: 'Information used.' },
      { t: 'tf', q: 'True or false: a stationary point with a negative-definite Hessian is a local maximum.', a: true, why: 'Second-order condition.' },
      { t: 'num', q: 'Hessian eigenvalues −1 and −5. Largest stable fixed step for gradient ascent?', a: 0.4, tol: 0, why: '2/5.' }
    ],
    L: { scenario: 'Explain how you would find the maximum of a function numerically in one and in many variables.', model: '<p>“In one variable with a <b>unimodal</b> bracket, <b>golden-section search</b> compares two interior points and discards the part that cannot contain the peak, reusing one point so each step costs one evaluation and shrinks the interval by <b>0.618</b>. <b>Parabolic interpolation</b> fits a quadratic and jumps to its vertex, and <b>Newton</b> uses x − f′/f″ for <b>quadratic</b> convergence. In many variables <b>steepest ascent</b> follows the <b>gradient</b> with a <b>line search</b>, zigzagging because successive directions are orthogonal; <b>Newton</b> uses the <b>Hessian</b> and solves a quadratic in one step. A maximum has zero gradient and a negative-definite Hessian.”</p>', checklist: ['Unimodal', 'Golden section', 'Parabolic', 'Newton', 'Gradient', 'Line search', 'Hessian'] },
    M: {
      myths: [['Golden section and bisection are the same.', 'Bisection finds roots; golden section compares two function values.', ''], ['Newton always finds a maximum.', 'It finds stationary points of any kind.', ''], ['Steepest ascent is the fastest method.', 'It zigzags.', ''], ['Bigger fixed steps are always faster.', 'Beyond 2/|λmax| they diverge.', ''], ['These methods find the global optimum.', 'Local only.', '']],
      sheet: { def: 'Find x maximising f numerically.', flow: 'bracket → golden / parabolic / Newton; n-D: gradient + line search / Newton', points: ['R = 0.618, one new evaluation per step.', 'Parabola vertex x₃.', 'Newton x − f′/f″.', 'Steepest ascent zigzags.', 'Newton n-D x − H⁻¹∇f.'], keywords: ['golden', 'parabolic', 'Newton', 'gradient', 'Hessian'], formula: 'x ← x − H⁻¹∇f' }
    }
  });
})();
