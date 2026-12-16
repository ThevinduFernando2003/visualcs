/* VisualCS content — boundary value problems: linear shooting (two IVPs combined), nonlinear shooting with the secant method, finite-difference discretisation into a tridiagonal system, and error orders compared with exact solutions (sections A–M). Simulation: js/viz/bvp-methods.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  /* Linear BVP: y″ = p(x)y′ + q(x)y + r(x), y(1) = 1, y(2) = 2 with p = −2/x, q = 2/x², r = sin(ln x)/x². */
  const LIN = { a: 1, b: 2, alpha: 1, beta: 2, p: x => -2 / x, q: x => 2 / (x * x), r: x => Math.sin(Math.log(x)) / (x * x) };
  const c2 = (8 - 12 * Math.sin(Math.log(2)) - 4 * Math.cos(Math.log(2))) / 70, c1 = 11 / 10 - c2;
  const exactLin = x => c1 * x + c2 / (x * x) - 0.3 * Math.sin(Math.log(x)) - 0.1 * Math.cos(Math.log(x));
  /** RK4 for a first-order system u′ = F(x, u). */
  function rk4sys(F, a, b, u0, N) { const h = (b - a) / N, xs = [a], us = [u0.slice()]; let u = u0.slice(), x = a; const add = (v, w, s) => v.map((vi, i) => vi + s * w[i]);
    for (let i = 0; i < N; i++) { const k1 = F(x, u), k2 = F(x + h / 2, add(u, k1, h / 2)), k3 = F(x + h / 2, add(u, k2, h / 2)), k4 = F(x + h, add(u, k3, h)); u = u.map((ui, j) => ui + h / 6 * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j])); x = a + (i + 1) * h; xs.push(x); us.push(u.slice()); } return { xs, us }; }
  /** Linear shooting: y = y₁ + [(β − y₁(b))/y₂(b)] y₂. */
  function linearShooting(P = LIN, N = 10) {
    const F1 = (x, [y, v]) => [v, P.p(x) * v + P.q(x) * y + P.r(x)], F2 = (x, [y, v]) => [v, P.p(x) * v + P.q(x) * y];
    const s1 = rk4sys(F1, P.a, P.b, [P.alpha, 0], N), s2 = rk4sys(F2, P.a, P.b, [0, 1], N), y1b = s1.us[N][0], y2b = s2.us[N][0], k = (P.beta - y1b) / y2b;
    const ys = s1.us.map((u, i) => u[0] + k * s2.us[i][0]);
    return { xs: s1.xs, y1: s1.us.map(u => u[0]), y2: s2.us.map(u => u[0]), ys, k, err: ys.map((y, i) => Math.abs(y - exactLin(s1.xs[i]))) };
  }
  /** Finite differences: −(1 + h pᵢ/2)wᵢ₋₁ + (2 + h²qᵢ)wᵢ − (1 − h pᵢ/2)wᵢ₊₁ = −h² rᵢ. */
  function finiteDiff(P = LIN, N = 9) {
    const h = (P.b - P.a) / (N + 1), xs = Array.from({ length: N }, (_, i) => P.a + (i + 1) * h), A = [], B = [], C = [], D = [];
    xs.forEach((x, i) => { A.push(-(1 + h / 2 * P.p(x))); B.push(2 + h * h * P.q(x)); C.push(-(1 - h / 2 * P.p(x))); D.push(-h * h * P.r(x)); });
    D[0] -= A[0] * P.alpha; D[N - 1] -= C[N - 1] * P.beta;
    const thomas = (a, b, c, d) => { const n = b.length, cp = [], dp = [], x = new Array(n); cp[0] = c[0] / b[0]; dp[0] = d[0] / b[0]; for (let i = 1; i < n; i++) { const m = b[i] - a[i] * cp[i - 1]; cp[i] = c[i] / m; dp[i] = (d[i] - a[i] * dp[i - 1]) / m; } x[n - 1] = dp[n - 1]; for (let i = n - 2; i >= 0; i--) x[i] = dp[i] - cp[i] * x[i + 1]; return x; };
    const ws = thomas(A, B, C, D), allX = [P.a, ...xs, P.b], allW = [P.alpha, ...ws, P.beta];
    return { h, xs: allX, ws: allW, sys: { A, B, C, D }, err: allW.map((v, i) => Math.abs(v - exactLin(allX[i]))) };
  }
  /* Nonlinear BVP: y″ = (32 + 2x³ − y y′)/8, y(1) = 17, y(3) = 43/3; exact y = x² + 16/x. */
  const NL = { a: 1, b: 3, alpha: 17, beta: 43 / 3, f: (x, y, v) => (32 + 2 * x ** 3 - y * v) / 8, exact: x => x * x + 16 / x };
  function nonlinearShooting(t0 = 0, t1 = -20, N = 40, tol = 1e-8) {
    const shoot = t => rk4sys((x, [y, v]) => [v, NL.f(x, y, v)], NL.a, NL.b, [NL.alpha, t], N), shots = [];
    let s0 = shoot(t0), s1 = shoot(t1); shots.push({ t: t0, s: s0, miss: s0.us[N][0] - NL.beta }, { t: t1, s: s1, miss: s1.us[N][0] - NL.beta });
    for (let k = 0; k < 15; k++) { const a = shots[shots.length - 2], b = shots[shots.length - 1]; const t = b.t - b.miss * (b.t - a.t) / (b.miss - a.miss), s = shoot(t); shots.push({ t, s, miss: s.us[N][0] - NL.beta }); if (Math.abs(shots[shots.length - 1].miss) < tol) break; }
    const best = shots[shots.length - 1]; return { shots, best, err: best.s.us.map((u, i) => Math.abs(u[0] - NL.exact(best.s.xs[i]))) };
  }
  /** Max error vs h for both methods on the linear problem. */
  function orders() { return [5, 10, 20, 40].map(N => ({ N, h: 1 / N, shoot: Math.max(...linearShooting(LIN, N).err), fd: Math.max(...finiteDiff(LIN, N - 1).err) })); }
  VCS.bvp = { LIN, exactLin, rk4sys, linearShooting, finiteDiff, NL, nonlinearShooting, orders };

  VCS.defineTopic('bvp-methods', {
    tagline: 'When conditions are given at <b>both ends</b> — a beam fixed at two supports, a rod held at two temperatures — you cannot just march forward. <b>Shoot</b>: guess the missing slope, integrate, and correct the aim with the secant method; or <b>discretise</b>: replace derivatives by finite differences and solve one <b>tridiagonal</b> system. Compare their accuracy against exact solutions.',
    A: {
      what: 'A two-point boundary value problem (BVP) is a second-order ODE y″ = f(x, y, y′) on [a, b] with conditions y(a) = α and y(b) = β. For the linear case y″ = p(x)y′ + q(x)y + r(x) a unique solution exists if p, q, r are continuous and q(x) > 0 on [a, b]. The shooting method turns the BVP into initial value problems. Linear shooting solves two IVPs — y₁ with y₁(a) = α, y₁′(a) = 0 for the full equation, and y₂ with y₂(a) = 0, y₂′(a) = 1 for the homogeneous equation — and combines them: y = y₁ + [(β − y₁(b))/y₂(b)]·y₂, exactly satisfying both boundary conditions because of linearity. For nonlinear problems, choose an initial slope t, solve the IVP y(a) = α, y′(a) = t (e.g. by RK4), measure the miss y(b; t) − β, and adjust t by a root finder — the secant method or Newton’s method (which needs the sensitivity ∂y/∂t from an extra IVP) — until the shot hits the target. The finite-difference method divides [a, b] into N + 1 intervals of width h, replaces y″ by (wᵢ₊₁ − 2wᵢ + wᵢ₋₁)/h² and y′ by (wᵢ₊₁ − wᵢ₋₁)/(2h), and obtains a linear system for the interior values — tridiagonal, and diagonally dominant when h < 2/max|p| and q ≥ 0 — solved in O(N) by the Thomas algorithm; its error is O(h²) (Richardson extrapolation raises the order). Nonlinear BVPs give a nonlinear system solved by Newton’s method with a tridiagonal Jacobian. Shooting with RK4 inherits fourth-order accuracy but can be unstable for problems with rapidly growing solutions; finite differences are robust and extend naturally to PDEs.',
      why: 'Many steady-state engineering problems — beam deflection, heat conduction, electrostatic potential, chemical reactor profiles, optimal control — are BVPs. Both methods recur throughout scientific computing.',
      problem: 'Approximate the solution of a second-order ODE with conditions at both ends of an interval.',
      where: 'Structural mechanics (beams, cables), heat transfer (fins, rods), fluid boundary layers, quantum mechanics (eigenvalue BVPs), trajectory and optimal-control problems.',
      happens: 'Shooting: guess slope → integrate IVP → measure miss at b → update slope (exact combination if linear, secant/Newton if nonlinear) → repeat. Finite differences: grid → difference equations → tridiagonal system → solve → refine h.',
      model: '<b>Aiming a cannon at a target on a hill:</b> fire at one angle, see where the ball lands, fire at another, then interpolate the angle that should hit — that is shooting with the secant method. Finite differences instead pin the trajectory down at many points at once and solve for all of them together.',
      outcomes: ['State the BVP and existence conditions.', 'Apply linear shooting with two IVPs.', 'Apply nonlinear shooting with the secant method.', 'Derive the finite-difference equations and tridiagonal system.', 'Compare accuracy and orders of the methods.', 'Choose a method for a given BVP.']
    },
    B: {
      title: 'Hitting both ends',
      story: 'The linear BVP y″ = −(2/x)y′ + (2/x²)y + sin(ln x)/x², y(1) = 1, y(2) = 2 has a known exact solution. Linear shooting solves two IVPs with RK4 (h = 0.1): y₁ starts flat at height 1, y₂ starts at 0 with slope 1. Since y₁(2) ≈ 1.465 and y₂(2) ≈ 0.583, the combination y₁ + k·y₂ with k ≈ 0.918 lands exactly on 2, and the result matches the exact solution to about 10⁻⁷. Finite differences with the same h form a 9 × 9 tridiagonal system whose solution is accurate to about 4 × 10⁻⁵ — second order, so halving h only quarters the error. For the nonlinear problem y″ = (32 + 2x³ − yy′)/8 with y(1) = 17, y(3) = 43/3, the first shots with slopes 0 and −20 miss in opposite directions; the secant method corrects the aim and within a few shots the trajectory lands on 14.333…, matching the exact solution y = x² + 16/x.',
      life: [['🎯', 'Aiming a cannon at a target', 'Shooting.'], ['🌉', 'A cable between two towers', 'Two-point BVP.'], ['🔥', 'A rod held at two temperatures', 'Heat conduction.'], ['🧵', 'A string pinned at both ends', 'Finite differences.'], ['📏', 'A beam on two supports', 'Deflection.']],
      tech: [['BVP', 'Conditions at a and b', ''], ['Shooting', 'IVP + aim correction', ''], ['Secant on slope', 'Nonlinear shooting', ''], ['Finite differences', 'Grid equations', ''], ['Tridiagonal system', 'Thomas algorithm', '']],
      map: [['Cannon angle', 'Initial slope t', ''], ['Landing point', 'y(b; t)', ''], ['Pins along the string', 'Grid values wᵢ', ''], ['Target', 'β', '']],
      reality: 'Library BVP solvers (e.g. bvp4c/solve_bvp) use collocation with adaptive meshes; multiple shooting splits the interval to tame unstable IVPs.'
    },
    C: {
      intro: 'Shoot or discretise.',
      math: `<div class="formula">linear shooting: y = y₁ + [(β − y₁(b))/y₂(b)]·y₂ &nbsp;&nbsp; nonlinear: tₖ₊₁ = tₖ − (y(b; tₖ) − β)(tₖ − tₖ₋₁)/(y(b; tₖ) − y(b; tₖ₋₁))</div>
        <div class="formula" style="font-size:1rem">FD: −(1 + h pᵢ/2)wᵢ₋₁ + (2 + h²qᵢ)wᵢ − (1 − h pᵢ/2)wᵢ₊₁ = −h²rᵢ &nbsp;&nbsp; error O(h²); RK4 shooting O(h⁴)</div>`,
      diagram: {
        w: 1100, h: 200, title: 'Two strategies for BVPs', desc: 'Shooting converts the BVP into initial value problems and corrects the unknown initial slope; finite differences convert it into one (tri)diagonal algebraic system on a grid.',
        nodes: [['p', 10, 70, 170, 60, 'BVP', 'y(a) = α, y(b) = β', 'slate'], ['s', 230, 10, 190, 56, 'Shooting', 'guess y′(a) = t', 'blue'], ['i', 470, 10, 170, 56, 'IVP (RK4)', 'integrate to b', 'blue'], ['c', 690, 10, 180, 56, 'Correct t', 'linear combo / secant', 'purple'], ['f', 230, 130, 190, 56, 'Finite differences', 'grid, h', 'amber'], ['t', 470, 130, 200, 56, 'Tridiagonal system', 'Thomas O(N)', 'amber'], ['o', 920, 70, 160, 60, 'y(x)', 'compare errors', 'green']],
        edges: [['p', 's', ''], ['s', 'i', ''], ['i', 'c', ''], ['c', 'i', 'repeat'], ['p', 'f', ''], ['f', 't', ''], ['c', 'o', ''], ['t', 'o', '']]
      },
      legend: [['blue', 'Shooting'], ['purple', 'Aim correction'], ['amber', 'Discretisation'], ['green', 'Solution']]
    },
    D: {
      intro: 'See the two IVPs of linear shooting and their exact combination, watch the cannon-style secant iteration home in on the right slope for a nonlinear BVP, see the finite-difference grid and its tridiagonal matrix, and compare the errors of both methods as h shrinks.',
      whatif: 'Change the number of grid intervals: finite-difference errors fall by about 4 per halving of h (order 2), shooting errors with RK4 by about 16 (order 4).',
      reality: 'Shots are real RK4 integrations; the FD system is solved exactly by the Thomas algorithm; errors are against exact solutions.'
    },
    E: [
      ['The BVP', 'ODE with conditions at both ends.', 'Steady-state problems.', 'Existence', 'p, q, r', 'Problem', 'Shoot.'],
      ['Linear shooting', 'Two IVPs combined.', 'Exact use of linearity.', 'Superposition', 'IVPs', 'y on the grid', 'Nonlinear.'],
      ['Nonlinear shooting', 'Secant on the initial slope.', 'General problems.', 'Root finding on t', 'Shots', 'Converged slope', 'Discretise.'],
      ['Finite differences', 'Central differences on a grid.', 'Robust alternative.', 'Discretisation', 'Grid', 'Tridiagonal system', 'Solve.'],
      ['Solve the system', 'Thomas algorithm.', 'O(N) work.', 'Tridiagonal solve', 'System', 'wᵢ', 'Compare.'],
      ['Error comparison', 'Errors vs h.', 'Choose method and h.', 'Order h² vs h⁴', 'Several h', 'Orders', 'Use.']
    ],
    F: [
      { term: 'Boundary value problem', alias: ['boundary value problem', 'bvp', 'two-point boundary value problem', 'dirichlet conditions'], def: 'ODE with conditions at both ends of an interval.', purpose: 'Model steady states.', how: 'y(a) = α, y(b) = β.', example: 'Deflection of a beam.', related: 'IVP', deep: '<p>Linear case unique if q > 0 and coefficients continuous.</p>' },
      { term: 'Linear shooting', alias: ['linear shooting', 'shooting method', 'superposition'], def: 'Solve two IVPs and combine them to meet both boundary conditions.', purpose: 'Exact use of linearity.', how: 'y = y₁ + [(β − y₁(b))/y₂(b)] y₂.', example: 'k ≈ 0.918 here.', related: 'Superposition', deep: '<p>Can suffer cancellation if y₁ and y₂ grow quickly.</p>' },
      { term: 'Nonlinear shooting', alias: ['nonlinear shooting', 'secant shooting', 'newton shooting'], def: 'Find the initial slope t with y(b; t) = β by a root finder.', purpose: 'Nonlinear BVPs.', how: 'Secant or Newton on t.', example: 'Slopes 0 and −20, then secant.', related: 'Root finding', deep: '<p>Newton needs ∂y/∂t from a variational IVP.</p>' },
      { term: 'Finite-difference method', alias: ['finite difference', 'finite-difference method', 'central difference', 'discretisation', 'discretization'], def: 'Replace derivatives by difference quotients on a grid.', purpose: 'Turn the BVP into algebra.', how: 'y″ ≈ (wᵢ₊₁ − 2wᵢ + wᵢ₋₁)/h².', example: '9 interior points for h = 0.1.', related: 'Tridiagonal system', deep: '<p>Local truncation error O(h²).</p>' },
      { term: 'Tridiagonal system', alias: ['tridiagonal', 'thomas algorithm', 'banded matrix'], def: 'Matrix with non-zeros only on three diagonals.', purpose: 'Efficient FD solves.', how: 'Thomas algorithm O(N).', example: 'FD matrix.', related: 'LU', deep: '<p>Diagonal dominance when h|p|/2 < 1 and q ≥ 0.</p>' },
      { term: 'Richardson extrapolation', alias: ['richardson extrapolation', 'extrapolation', 'order improvement'], def: 'Combine results at h and h/2 to cancel the leading error term.', purpose: 'Higher accuracy cheaply.', how: '(4w(h/2) − w(h))/3 for O(h²) methods.', example: 'FD → O(h⁴).', related: 'Romberg', deep: '<p>Works because the error expands in powers of h².</p>' }
    ],
    G: function () {
      const B = VCS.bvp, L = B.linearShooting(), F = B.finiteDiff(), N = B.nonlinearShooting(), O = B.orders(), e = x => x.toExponential(2);
      return {
        intro: 'Linear: y″ = −(2/x)y′ + (2/x²)y + sin(ln x)/x², y(1) = 1, y(2) = 2. Nonlinear: y″ = (32 + 2x³ − yy′)/8, y(1) = 17, y(3) = 43/3.',
        steps: [
          ['Linear shooting (RK4, h = 0.1)', `<div class="calc">y₁(2) = ${L.y1[10].toFixed(6)}, y₂(2) = ${L.y2[10].toFixed(6)}\nk = (2 − y₁(2))/y₂(2) = ${L.k.toFixed(6)}\ny(1.5) = ${L.ys[5].toFixed(8)} (exact ${B.exactLin(1.5).toFixed(8)}), max error ${e(Math.max(...L.err))}</div>`],
          ['Finite differences (h = 0.1)', `<div class="calc">row i: ${F.sys.A[0].toFixed(4)} w₀ + ${F.sys.B[0].toFixed(4)} w₁ + ${F.sys.C[0].toFixed(4)} w₂ = ${F.sys.D[0].toFixed(6)} (after moving w₀ = 1)\nw(1.5) = ${F.ws[5].toFixed(8)}, max error ${e(Math.max(...F.err))}</div>`],
          ['Nonlinear shooting', `<div class="calc">${N.shots.map((s, k) => `shot ${k}: t = ${s.t.toFixed(6)}, y(3) = ${s.s.us[s.s.us.length - 1][0].toFixed(6)}, miss ${s.miss.toExponential(2)}`).join('\n')}\nexact slope y′(1) = 2 − 16 = −14; max error ${e(Math.max(...N.err))}</div>`],
          ['Errors vs h', `<div class="calc">${O.map(o => `h = ${o.h}: shooting ${e(o.shoot)}, FD ${e(o.fd)}`).join('\n')}</div>`]
        ],
        result: `<p>Linear shooting is accurate to ${e(Math.max(...L.err))} and finite differences to ${e(Math.max(...F.err))} with h = 0.1; the nonlinear shot converges to slope ${N.best.t.toFixed(5)} (exact −14) in ${N.shots.length - 2} secant steps.</p>`,
        interpret: 'Shooting inherits RK4’s fourth order; finite differences are second order but simpler, more stable for stiff growth, and generalise to PDEs.',
        tryit: ['FD equation for y″ = y with h = 0.5?', '<div class="calc">wᵢ₋₁ − (2 + 0.25)wᵢ + wᵢ₊₁ = 0</div>']
      };
    },
    H: {
      tables: [
        { title: 'Shooting vs finite differences', head: ['', 'Shooting', 'Finite differences'], rows: [['Idea', 'Convert to IVPs', 'Convert to algebraic system'], ['Accuracy', 'From the IVP method (RK4: h⁴)', 'h² (h⁴ with Richardson)'], ['Nonlinear', 'Secant/Newton on slope', 'Newton on a nonlinear system'], ['Stability', 'Can fail for fast-growing modes', 'Robust'], ['Extends to PDEs', 'Poorly', 'Naturally']] },
        { title: 'Difference formulas', head: ['Derivative', 'Central difference', 'Error'], rows: [['y′(xᵢ)', '(wᵢ₊₁ − wᵢ₋₁)/(2h)', 'O(h²)'], ['y″(xᵢ)', '(wᵢ₊₁ − 2wᵢ + wᵢ₋₁)/h²', 'O(h²)'], ['y′ forward', '(wᵢ₊₁ − wᵢ)/h', 'O(h)']] }
      ],
      choose: { options: ['Linear shooting', 'Nonlinear shooting', 'Finite differences'], questions: [['Linear BVP, smooth well-behaved solutions, need high accuracy', [3, 0, 1], [1, 0, 0], 'Exact combination, RK4 order.'], ['Nonlinear BVP with a good guess for the initial slope', [0, 3, 1], [0, 1, 0], 'Secant on t.'], ['Solutions with rapidly growing modes, or a PDE in 2D', [0, 0, 3], [0, 0, 1], 'Robust.']] }
    },
    I: {
      adv: [['Shooting reuses IVP solvers', 'High order.'], ['Linear shooting exact combination', 'No iteration.'], ['FD robust', 'Tridiagonal O(N).'], ['FD extends to PDEs', 'Grids.']],
      dis: [['Shooting instability', 'Growing modes.'], ['Nonlinear shooting needs a good guess', 'May not converge.'], ['FD only O(h²)', 'Without extrapolation.']],
      lim: [['Existence/uniqueness', 'Not guaranteed generally.'], ['Singular coefficients', 'Special care.'], ['Boundary layers', 'Need fine meshes.']],
      apps: [['Beams and cables', ''], ['Heat conduction', ''], ['Boundary layers', ''], ['Optimal control', '']]
    },
    J: {
      defs: [['BVP', `ODE with conditions at ${kw('both ends')}.`], ['Shooting method', `Turn the BVP into an ${kw('IVP')} and adjust the initial slope.`], ['Finite-difference method', `Replace derivatives by ${kw('difference quotients')} on a grid.`]],
      two: [['Linear shooting formula?', `<p>${kw('y = y₁ + [(β − y₁(b))/y₂(b)] y₂')}.</p>`], ['Order of central differences?', `<p>${kw('O(h²)')}.</p>`], ['Why tridiagonal?', `<p>Each equation links only ${kw('neighbours')} wᵢ₋₁, wᵢ, wᵢ₊₁.</p>`]],
      five: [['Set up the finite-difference system for y″ = 4y, y(0) = 0, y(1) = 2 with h = 0.25 and solve it.', '<p>3 unknowns; tridiagonal; compare with exact sinh.</p>'], ['Describe nonlinear shooting with the secant method.', '<p>Two guesses, miss function, secant update, stop.</p>']],
      ten: [['Compare shooting and finite-difference methods for linear and nonlinear BVPs, with derivations, a worked example and error discussion.', '<p>Both methods + example + errors.</p>']],
      numerical: [['FD with h = 0.1 has error 4e-5 (order 2). With h = 0.05?', '<div class="calc"><span class="hl">1e-5</span></div>'], ['y₁(b) = 1.2, y₂(b) = 0.5, β = 2: k?', '<div class="calc">0.8/0.5 = <span class="hl">1.6</span></div>']],
      marks: '<ul class="mb-0"><li>Formulation: 3.</li><li>Computation: 5.</li><li>Discussion: 2.</li></ul>',
      keywords: ['BVP', 'shooting', 'linear shooting', 'secant', 'finite differences', 'central difference', 'tridiagonal', 'Thomas', 'order', 'Richardson']
    },
    K: [
      { t: 'mcq', q: 'A boundary value problem specifies…', o: ['y and y′ at the start', 'Conditions at both ends of the interval', 'Only y′′', 'Nothing'], a: 1, why: 'Two-point conditions.', no: ['That is an IVP.', null, 'No.', 'No.'] },
      { t: 'num', q: 'Linear shooting: y₁(b) = 3, y₂(b) = 2, β = 7. The factor k?', a: 2, tol: 0, why: '(7 − 3)/2.' },
      { t: 'tf', q: 'True or false: finite differences with central differences give an O(h²) error.', a: true, why: 'Central difference error.' },
      { t: 'fill', q: 'In nonlinear shooting, the initial ____ is adjusted until the solution hits the right boundary value.', a: ['slope', 'derivative'], why: 'y′(a) = t.' },
      { t: 'mcq', q: 'The finite-difference matrix for a second-order BVP is…', o: ['Dense', 'Tridiagonal', 'Diagonal', 'Triangular'], a: 1, why: 'Neighbour coupling.', no: ['No.', null, 'No.', 'No.'] },
      { t: 'num', q: 'Interval [0, 1] with h = 0.1: number of interior unknowns?', a: 9, tol: 0, why: '1/h − 1.' },
      { t: 'scn', q: 'Shooting fails because the IVP solutions grow like e^{50x}. Better choice?', o: ['Smaller tolerance', 'Finite differences (or multiple shooting)', 'Larger h', 'Euler’s method'], a: 1, why: 'Robust.', no: ['No.', null, 'Worse.', 'Worse.'] },
      { t: 'order', q: 'Order linear shooting.', o: ['Solve IVP for y₁ (full equation, y₁(a) = α, y₁′(a) = 0)', 'Solve IVP for y₂ (homogeneous, y₂(a) = 0, y₂′(a) = 1)', 'Compute k = (β − y₁(b))/y₂(b)', 'Form y = y₁ + k y₂'], why: 'Procedure.' },
      { t: 'match', q: 'Match.', o: [['y″', '(wᵢ₊₁ − 2wᵢ + wᵢ₋₁)/h²'], ['y′ (central)', '(wᵢ₊₁ − wᵢ₋₁)/(2h)'], ['Secant on slope', 'Nonlinear shooting'], ['Thomas algorithm', 'Tridiagonal solve']], why: 'Formulas.' },
      { t: 'tf', q: 'True or false: linear shooting needs an iterative root finder.', a: false, why: 'Linearity gives the exact combination.' },
      { t: 'num', q: 'Richardson for an O(h²) method: combine w(h) = 1.04 and w(h/2) = 1.01. Extrapolated value?', a: 1, tol: 0.0001, why: '(4 × 1.01 − 1.04)/3.' }
    ],
    L: { scenario: 'Explain how you would compute the deflection of a beam supported at both ends numerically.', model: '<p>“It is a <b>boundary value problem</b>: conditions at both supports. With <b>shooting</b> I guess the unknown initial slope, integrate as an IVP with <b>RK4</b>, see how far the end misses, and correct — for a <b>linear</b> equation two IVPs combined give the exact fit; for a <b>nonlinear</b> one the <b>secant method</b> updates the slope. Alternatively <b>finite differences</b> replace derivatives on a grid, giving a <b>tridiagonal</b> system solved in O(N). Shooting is fourth order but can be unstable; finite differences are second order (improvable with <b>Richardson</b>) and robust.”</p>', checklist: ['BVP', 'Shooting', 'Linear combination', 'Secant', 'Finite differences', 'Tridiagonal', 'Orders'] },
    M: {
      myths: [['A BVP can be solved by marching forward from a.', 'The slope at a is unknown.', ''], ['Finite differences need dense solves.', 'Tridiagonal, O(N).', ''], ['Shooting is always stable.', 'Growing modes cause trouble.', ''], ['Linear shooting needs iteration.', 'One combination.', ''], ['FD is as accurate as RK4 shooting.', 'O(h²) vs O(h⁴).', '']],
      sheet: { def: 'Solve y″ = f(x, y, y′) with y(a) = α, y(b) = β.', flow: 'shoot (IVP + correct slope) or discretise (tridiagonal)', points: ['y = y₁ + k y₂.', 'Secant on t.', 'Central differences O(h²).', 'Thomas O(N).', 'Richardson for O(h⁴).'], keywords: ['BVP', 'shooting', 'finite difference', 'tridiagonal', 'order'], formula: 'k = (β − y₁(b))/y₂(b)' }
    }
  });
})();
