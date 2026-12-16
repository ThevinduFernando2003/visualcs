/* VisualCS content — numerical methods for initial value problems: Euler, Heun (improved Euler), RK4, Adams–Bashforth and Adams–Moulton predictor–corrector, orders of accuracy, stability and systems (predator–prey) (sections A–M). Simulation: js/viz/ode-ivp.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  /* Test problem y′ = y − t² + 1, y(0) = 0.5, exact y = (t + 1)² − 0.5eᵗ on [0, 2]. */
  const f = (t, y) => y - t * t + 1, exact = t => (t + 1) ** 2 - 0.5 * Math.exp(t);
  const STEP = {
    euler: (f, t, y, h) => y + h * f(t, y),
    heun: (f, t, y, h) => { const k1 = f(t, y), k2 = f(t + h, y + h * k1); return y + h / 2 * (k1 + k2); },
    midpoint: (f, t, y, h) => y + h * f(t + h / 2, y + h / 2 * f(t, y)),
    rk4: (f, t, y, h) => { const k1 = f(t, y), k2 = f(t + h / 2, y + h / 2 * k1), k3 = f(t + h / 2, y + h / 2 * k2), k4 = f(t + h, y + h * k3); return y + h / 6 * (k1 + 2 * k2 + 2 * k3 + k4); }
  };
  function solve(method, h = 0.2, T = 2, y0 = 0.5, F = f) {
    const n = Math.round(T / h), ts = [0], ys = [y0];
    if (method === 'ab4' || method === 'pc') {
      for (let i = 0; i < 3 && i < n; i++) { ys.push(STEP.rk4(F, ts[i], ys[i], h)); ts.push((i + 1) * h); }
      for (let i = 3; i < n; i++) { const fs = [0, 1, 2, 3].map(j => F(ts[i - j], ys[i - j])), p = ys[i] + h / 24 * (55 * fs[0] - 59 * fs[1] + 37 * fs[2] - 9 * fs[3]), t1 = (i + 1) * h;
        ys.push(method === 'ab4' ? p : ys[i] + h / 24 * (9 * F(t1, p) + 19 * fs[0] - 5 * fs[1] + fs[2])); ts.push(t1); }
    } else for (let i = 0; i < n; i++) { ys.push(STEP[method](F, ts[i], ys[i], h)); ts.push((i + 1) * h); }
    return { ts, ys, err: ys.map((y, i) => Math.abs(y - exact(ts[i]))) };
  }
  const METHODS = [['euler', 'Euler', 1], ['heun', 'Heun (improved Euler)', 2], ['rk4', 'Runge–Kutta 4', 4], ['ab4', 'Adams–Bashforth 4', 4], ['pc', 'AB4–AM3 predictor–corrector', 4]];
  /** Global error at t = 2 for several h; slopes ≈ method order. */
  function orders() { const hs = [0.2, 0.1, 0.05, 0.025]; return METHODS.map(([k, nm, p]) => { const e = hs.map(h => { const s = solve(k, h); return s.err[s.err.length - 1]; }); return { k, nm, p, hs, e, slope: e.slice(1).map((v, i) => Math.log2(e[i] / v)) }; }); }
  /** RK4 slopes at one step (for drawing). */
  function rk4Stages(t = 0, y = 0.5, h = 0.5) { const k1 = f(t, y), y2 = y + h / 2 * k1, k2 = f(t + h / 2, y2), y3 = y + h / 2 * k2, k3 = f(t + h / 2, y3), y4 = y + h * k3, k4 = f(t + h, y4); return { t, y, h, k: [k1, k2, k3, k4], pts: [[t, y], [t + h / 2, y2], [t + h / 2, y3], [t + h, y4]], next: y + h / 6 * (k1 + 2 * k2 + 2 * k3 + k4) }; }
  /** Stiff decay y′ = −λy with Euler: stable iff |1 − hλ| ≤ 1. */
  function stiff(lam = 15, h = 0.15, T = 1.5) { const n = Math.round(T / h), ys = [1], ts = [0], yr = [1]; for (let i = 0; i < n; i++) { ys.push(ys[i] * (1 - h * lam)); yr.push(STEP.rk4((t, y) => -lam * y, 0, yr[i], h)); ts.push((i + 1) * h); } return { ts, ys, yr, factor: 1 - h * lam, stable: Math.abs(1 - h * lam) <= 1 }; }
  /** Predator–prey (Lotka–Volterra) with RK4 on a vector. */
  function lotka(h = 0.05, T = 30, x0 = 10, y0 = 5, a = 1.1, b = 0.4, c = 0.4, d = 0.1) {
    const F = (t, [x, y]) => [a * x - b * x * y, d * x * y - c * y], add = (u, v, s) => u.map((ui, i) => ui + s * v[i]);
    let u = [x0, y0]; const out = [u.slice()];
    for (let t = 0; t < T - 1e-9; t += h) { const k1 = F(t, u), k2 = F(t + h / 2, add(u, k1, h / 2)), k3 = F(t + h / 2, add(u, k2, h / 2)), k4 = F(t + h, add(u, k3, h)); u = u.map((ui, i) => ui + h / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i])); out.push(u.slice()); }
    return out;
  }
  VCS.ivp = { f, exact, STEP, solve, METHODS, orders, rk4Stages, stiff, lotka };

  VCS.defineTopic('ode-ivp', {
    tagline: 'Step a differential equation forward in time: <b>Euler</b> follows the slope, <b>Heun</b> averages two slopes, <b>RK4</b> blends four, and <b>Adams</b> methods reuse past steps with a <b>predictor–corrector</b> pair. Measure each method’s <b>order</b>, see Euler blow up on a <b>stiff</b> problem, and simulate <b>predator–prey</b> cycles.',
    A: {
      what: 'An initial value problem (IVP) y′ = f(t, y), y(t₀) = y₀ has a unique solution when f is continuous and Lipschitz in y. Numerical methods produce approximations wᵢ ≈ y(tᵢ) on a grid tᵢ = t₀ + ih. One-step methods use only the current point: Euler’s method wᵢ₊₁ = wᵢ + h f(tᵢ, wᵢ) follows the tangent and has local truncation error O(h²), global error O(h) (first order). Runge–Kutta methods sample the slope at extra points within the step: Heun (improved Euler) averages the slopes at the start and at an Euler-predicted end (second order); the classical RK4 combines four slopes, (k₁ + 2k₂ + 2k₃ + k₄)/6, for global error O(h⁴) with four function evaluations per step. Multistep methods reuse previous values: Adams–Bashforth methods are explicit (AB4 uses f at four past points), Adams–Moulton methods are implicit (they also use f at the new point); in a predictor–corrector scheme an explicit AB step predicts and an AM step corrects, giving high order with only two function evaluations per step after start-up (the first values come from RK4). The order p means halving h divides the global error by about 2ᵖ. Stability matters too: for y′ = −λy, Euler multiplies the solution by (1 − hλ) each step and blows up if h > 2/λ — stiff problems (fast decaying components) force tiny steps on explicit methods and call for implicit ones. Systems of ODEs (and higher-order ODEs rewritten as first-order systems) are solved by applying the same formulas to vectors, as in the Lotka–Volterra predator–prey model.',
      why: 'Almost every dynamic model — motion, circuits, chemistry, epidemics, populations, control — is an ODE without a closed-form solution. Choosing method, step size and accuracy is everyday engineering.',
      problem: 'Approximate y(t) for an IVP accurately and efficiently, with control over error and stability.',
      where: 'Physics and game engines, circuit simulators, orbital mechanics, pharmacokinetics, epidemiology (SIR), climate models, control systems; library solvers like ode45 (Dormand–Prince RK45) and LSODA.',
      happens: 'Write the IVP (as a first-order system) → choose method and h → step from t₀ to T → estimate error (compare h and h/2, or embedded pairs) → check stability → refine.',
      model: '<b>Driving with a sat-nav that only shows your current heading:</b> Euler drives straight in the current direction for a whole block; Heun peeks at the heading at the end of the block and averages; RK4 checks four headings along the block before committing. Adams methods remember the headings of the last few blocks.',
      outcomes: ['Apply Euler, Heun and RK4 by hand.', 'Explain local vs global error and order.', 'Apply Adams–Bashforth and a predictor–corrector.', 'Estimate order from errors at several h.', 'Explain stability and stiffness with y′ = −λy.', 'Solve a system of ODEs with RK4.']
    },
    B: {
      title: 'Same problem, five methods',
      story: 'The test problem y′ = y − t² + 1, y(0) = 0.5 has exact solution y = (t + 1)² − 0.5eᵗ, so every error can be measured. With h = 0.2, Euler ends at t = 2 about 0.44 below the true value 5.3055; Heun is off by about 0.07; RK4 by only 0.0001. Halving h halves Euler’s error, quarters Heun’s and divides RK4’s by about 16 — orders 1, 2 and 4. Adams–Bashforth 4, started with three RK4 steps, is off by about 0.002 using just one new function evaluation per step, and adding an Adams–Moulton corrector brings it to RK4’s accuracy with two evaluations per step. Then a warning: y′ = −15y decays to zero, but Euler with h = 0.15 multiplies the solution by −1.25 every step and it explodes in oscillations — the step is beyond the stability limit 2/15. Finally RK4 on the predator–prey equations shows rabbits and foxes cycling forever: a closed loop in the phase plane.',
      life: [['🧭', 'Driving by current heading', 'Euler.'], ['🔭', 'Peeking ahead before turning', 'Runge–Kutta.'], ['📒', 'Using the last few readings', 'Multistep.'], ['🎢', 'Too big a step on a steep drop', 'Instability.'], ['🐇', 'Rabbits and foxes', 'Predator–prey system.']],
      tech: [['Step size h', 'Grid spacing', ''], ['Local truncation error', 'Error per step', ''], ['Global error', 'Accumulated error', ''], ['Order p', 'Error ∝ hᵖ', ''], ['Stiffness', 'Stability limits h', '']],
      map: [['Current heading', 'f(tᵢ, wᵢ)', ''], ['Peeks ahead', 'k₂, k₃, k₄', ''], ['Memory of headings', 'Past f values', ''], ['Overshooting a turn', 'Instability', '']],
      reality: 'Production solvers adapt h automatically using embedded Runge–Kutta pairs (error estimate from two orders at once) and switch to implicit BDF methods for stiff problems.'
    },
    C: {
      intro: 'Sample slopes, advance, repeat.',
      math: `<div class="formula">Euler: wᵢ₊₁ = wᵢ + h f(tᵢ, wᵢ) &nbsp;&nbsp; RK4: k₁ = f(t, w), k₂ = f(t + h/2, w + hk₁/2), k₃ = f(t + h/2, w + hk₂/2), k₄ = f(t + h, w + hk₃); w + h(k₁ + 2k₂ + 2k₃ + k₄)/6</div>
        <div class="formula" style="font-size:1rem">AB4: w + h(55fᵢ − 59fᵢ₋₁ + 37fᵢ₋₂ − 9fᵢ₋₃)/24 &nbsp;&nbsp; AM3: w + h(9fᵢ₊₁ + 19fᵢ − 5fᵢ₋₁ + fᵢ₋₂)/24 &nbsp;&nbsp; Euler stable for y′ = −λy iff h ≤ 2/λ</div>`,
      diagram: {
        w: 1100, h: 200, title: 'IVP method families', desc: 'One-step Runge–Kutta methods sample slopes within the step; multistep Adams methods reuse past slopes, explicit (Bashforth) or implicit (Moulton), combined as predictor–corrector; stiffness pushes towards implicit methods.',
        nodes: [['p', 10, 70, 150, 60, 'y′ = f(t, y)', 'y(t₀) = y₀', 'slate'], ['e', 200, 10, 170, 50, 'Euler', 'order 1', 'blue'], ['h', 200, 75, 170, 50, 'Heun / midpoint', 'order 2', 'blue'], ['r', 200, 140, 170, 50, 'RK4', 'order 4', 'blue'], ['a', 430, 40, 200, 56, 'Adams–Bashforth', 'explicit multistep', 'purple'], ['m', 430, 120, 200, 56, 'Adams–Moulton', 'implicit corrector', 'purple'], ['s', 690, 70, 180, 60, 'Stiff problems', 'implicit / BDF', 'amber'], ['o', 910, 70, 170, 60, 'Solution', 'wᵢ ≈ y(tᵢ)', 'green']],
        edges: [['p', 'e', ''], ['p', 'h', ''], ['p', 'r', ''], ['r', 'a', 'start-up'], ['a', 'm', 'predict → correct'], ['m', 's', ''], ['r', 'o', ''], ['m', 'o', '']]
      },
      legend: [['blue', 'One-step'], ['purple', 'Multistep'], ['amber', 'Stability'], ['green', 'Result']]
    },
    D: {
      intro: 'See Euler’s steps drift from the exact curve, the four RK4 slopes inside one step, all five methods side by side, their errors on a log–log plot against h (slopes = orders), Euler exploding on a stiff decay when h is too large (move the slider), and RK4 tracing predator–prey cycles.',
      whatif: 'Change h: Euler’s error halves with h, RK4’s falls sixteenfold. In the stiff frame, push h above 2/15 ≈ 0.133 and watch Euler oscillate and grow.',
      reality: 'Every point is computed with the method’s formula; errors are against the exact solution.'
    },
    E: [
      ['Euler', 'Follow the tangent for one step.', 'Simplest method.', 'Order 1', 'f, h', 'wᵢ', 'Improve.'],
      ['Runge–Kutta', 'Several slopes per step.', 'Higher accuracy.', 'RK4', 'k₁…k₄', 'wᵢ₊₁', 'Compare.'],
      ['Comparison', 'Five methods on one problem.', 'Choose a method.', 'Global error', 'h', 'Errors', 'Orders.'],
      ['Order of accuracy', 'Errors vs h on log–log.', 'Step-size planning.', 'Order p', 'Several h', 'Slopes', 'Stability.'],
      ['Stability', 'y′ = −λy with Euler.', 'Avoid blow-up.', 'Stiffness', 'λ, h', 'Stable or not', 'Systems.'],
      ['Systems', 'RK4 on vectors.', 'Real models.', 'Phase plane', 'Lotka–Volterra', 'Cycles', 'Use.']
    ],
    F: [
      { term: 'Euler’s method', alias: ['euler method', 'euler\'s method', 'forward euler', 'explicit euler'], def: 'wᵢ₊₁ = wᵢ + h f(tᵢ, wᵢ).', purpose: 'Simplest IVP method.', how: 'Follow the tangent.', example: 'Error 0.5 at t = 2 with h = 0.2.', related: 'Taylor series', deep: '<p>Local error O(h²), global O(h).</p>' },
      { term: 'Runge–Kutta methods', alias: ['runge kutta', 'runge-kutta', 'rk4', 'heun', 'improved euler', 'midpoint method', 'modified euler'], def: 'One-step methods combining slopes at several points in the step.', purpose: 'High accuracy without derivatives of f.', how: 'RK4: (k₁ + 2k₂ + 2k₃ + k₄)/6.', example: 'Error 5×10⁻⁵ with h = 0.2.', related: 'Adams methods', deep: '<p>RK4: 4 evaluations per step, order 4.</p>' },
      { term: 'Adams methods', alias: ['adams bashforth', 'adams moulton', 'adams-bashforth', 'adams-moulton', 'multistep method', 'multi-step'], def: 'Multistep methods using past f values; Bashforth explicit, Moulton implicit.', purpose: 'Fewer evaluations per step.', how: 'Polynomial through past slopes, integrated.', example: 'AB4 coefficients 55, −59, 37, −9 /24.', related: 'Predictor–corrector', deep: '<p>Need a one-step method to start.</p>' },
      { term: 'Predictor–corrector', alias: ['predictor corrector', 'predictor-corrector', 'pece'], def: 'Predict with an explicit formula, correct with an implicit one using the prediction.', purpose: 'Implicit accuracy without solving equations.', how: 'AB4 predicts, AM3 corrects.', example: 'Smaller error than AB4 alone.', related: 'Adams', deep: '<p>The difference between predictor and corrector estimates the error.</p>' },
      { term: 'Order of accuracy', alias: ['order of accuracy', 'local truncation error', 'global error', 'convergence order'], def: 'Global error ∝ hᵖ.', purpose: 'Predict effect of h.', how: 'Halve h: error ÷ 2ᵖ.', example: 'Euler 1, Heun 2, RK4 4.', related: 'Error analysis', deep: '<p>Local error O(hᵖ⁺¹) accumulates over T/h steps.</p>' },
      { term: 'Stability and stiffness', alias: ['stability', 'stiff', 'stiffness', 'stability region', 'implicit method', 'blow up'], def: 'Whether errors stay bounded; stiff problems need tiny steps for explicit methods.', purpose: 'Avoid blow-up.', how: 'Euler stable for y′ = −λy if |1 − hλ| ≤ 1.', example: 'h = 0.15, λ = 15 → unstable.', related: 'Implicit Euler, BDF', deep: '<p>Implicit methods have much larger stability regions.</p>' }
    ],
    G: function () {
      const I = VCS.ivp, h = 0.2, res = I.METHODS.map(([k, nm]) => ({ nm, s: I.solve(k, h) })), O = I.orders(), st = I.rk4Stages(0, 0.5, 0.2), sf = I.stiff();
      const last = s => s.ys[s.ys.length - 1];
      return {
        intro: 'y′ = y − t² + 1, y(0) = 0.5, exact y(2) = (3)² − 0.5e² = 5.305472.',
        steps: [
          ['Euler, first steps (h = 0.2)', `<div class="calc">w₁ = 0.5 + 0.2(0.5 − 0 + 1) = 0.8\nw₂ = 0.8 + 0.2(0.8 − 0.04 + 1) = 1.152\nexact y(0.2) = ${I.exact(0.2).toFixed(6)}, y(0.4) = ${I.exact(0.4).toFixed(6)}</div>`],
          ['RK4, first step', `<div class="calc">k₁ = ${st.k[0].toFixed(4)}, k₂ = ${st.k[1].toFixed(4)}, k₃ = ${st.k[2].toFixed(4)}, k₄ = ${st.k[3].toFixed(4)}\nw₁ = 0.5 + 0.2/6 (k₁ + 2k₂ + 2k₃ + k₄) = ${st.next.toFixed(7)} (exact ${I.exact(0.2).toFixed(7)})</div>`],
          ['At t = 2, h = 0.2', `<div class="calc">${res.map(r => `${r.nm.padEnd(28)} ${last(r.s).toFixed(6)}  error ${Math.abs(last(r.s) - I.exact(2)).toExponential(2)}`).join('\n')}</div>`],
          ['Orders from h = 0.2 … 0.025', `<div class="calc">${O.map(o => `${o.nm.padEnd(28)} log₂ ratios ${o.slope.map(x => x.toFixed(2)).join(', ')}`).join('\n')}</div>`],
          ['Stiff test', `<div class="calc">y′ = −15y, h = 0.15: Euler factor 1 − hλ = ${sf.factor.toFixed(2)} → |·| > 1, unstable\nEuler after 10 steps ${sf.ys[10].toFixed(2)} (exact ${Math.exp(-15 * 1.5).toExponential(1)})</div>`]
        ],
        result: `<p>Errors at t = 2 with h = 0.2: Euler ${Math.abs(last(res[0].s) - I.exact(2)).toFixed(3)}, Heun ${Math.abs(last(res[1].s) - I.exact(2)).toFixed(4)}, RK4 ${Math.abs(last(res[2].s) - I.exact(2)).toExponential(1)}; measured orders ≈ 1, 2, 4, 4, 4. Euler is unstable for y′ = −15y unless h ≤ 0.133.</p>`,
        interpret: 'Order determines how fast accuracy improves with smaller steps, but stability sets an upper limit on the step size regardless of accuracy.',
        tryit: ['One Euler step for y′ = 2y, y(0) = 1, h = 0.1?', '<div class="calc">1 + 0.1 × 2 = <span class="hl">1.2</span> (exact 1.2214)</div>']
      };
    },
    H: {
      tables: [
        { title: 'Methods compared', head: ['Method', 'Order', 'f evaluations / step', 'Explicit?', 'Self-starting?'], rows: [['Euler', '1', '1', 'Yes', 'Yes'], ['Heun / midpoint', '2', '2', 'Yes', 'Yes'], ['RK4', '4', '4', 'Yes', 'Yes'], ['Adams–Bashforth 4', '4', '1', 'Yes', 'No (needs 3 starts)'], ['Adams–Moulton 3', '4', '1 (+ solve)', 'No (implicit)', 'No'], ['AB4–AM3 predictor–corrector', '4', '2', 'Effectively yes', 'No']] },
        { title: 'Choosing h', head: ['Concern', 'Rule of thumb'], rows: [['Accuracy', 'Error ∝ hᵖ: halve h for 2ᵖ× smaller error'], ['Stability (explicit)', 'h small enough for |amplification| ≤ 1 (Euler: h ≤ 2/λ)'], ['Cost', 'Fewer, larger steps with higher-order methods'], ['Stiffness', 'Use implicit methods (backward Euler, BDF)']] }
      ],
      choose: { options: ['RK4', 'Adams predictor–corrector', 'Implicit method'], questions: [['General smooth problem, need a reliable self-starting method', [3, 1, 0], [1, 0, 0], 'RK4.'], ['Long integration where f is very expensive to evaluate', [1, 3, 0], [0, 1, 0], 'Few evaluations.'], ['Chemical kinetics with reactions on very different time scales', [0, 0, 3], [0, 0, 1], 'Stiff.']] }
    },
    I: {
      adv: [['General purpose', 'Any f.'], ['Controllable accuracy', 'Order and h.'], ['Systems for free', 'Vector formulas.'], ['Efficient high order', 'RK4, Adams.']],
      dis: [['Error accumulates', 'Long runs.'], ['Stability limits', 'Explicit methods on stiff problems.'], ['Start-up', 'Multistep methods.']],
      lim: [['Fixed h wasteful', 'Use adaptive steps.'], ['Chaos', 'Sensitive dependence.'], ['Conservation', 'Not preserved exactly.']],
      apps: [['Physics engines', ''], ['Circuits', ''], ['Epidemiology', ''], ['Orbits', '']]
    },
    J: {
      defs: [['Euler’s method', `${kw('wᵢ₊₁ = wᵢ + h f(tᵢ, wᵢ)')}.`], ['Order of a method', `Global error ${kw('∝ hᵖ')}.`], ['Stiff problem', `One where ${kw('stability, not accuracy')}, limits the step size.`]],
      two: [['Why is RK4 popular?', `<p>${kw('Order 4')}, self-starting, simple.</p>`], ['Explicit vs implicit multistep?', `<p>Implicit uses ${kw('f at the new point')}.</p>`], ['How to start AB4?', `<p>Compute w₁, w₂, w₃ with a ${kw('one-step method')} (RK4).</p>`]],
      five: [['Use RK4 with h = 0.2 to approximate y(0.4) for y′ = y − t² + 1, y(0) = 0.5.', '<p>Two steps of k₁…k₄.</p>'], ['Apply the AB4–AM3 predictor–corrector for one step given w₀…w₃.', '<p>Predict, evaluate, correct.</p>']],
      ten: [['Compare Euler, Heun, RK4 and Adams methods: derivation idea, order, cost, stability, with a numerical example and error table.', '<p>Theory + table + conclusions.</p>']],
      numerical: [['Euler, y′ = −10y: largest stable h?', '<div class="calc">2/10 = <span class="hl">0.2</span></div>'], ['RK4 error 3.2e-5 at h = 0.2. At h = 0.1?', '<div class="calc">÷16 ≈ <span class="hl">2e-6</span></div>']],
      marks: '<ul class="mb-0"><li>Formulas: 3.</li><li>Computation: 5.</li><li>Discussion: 2.</li></ul>',
      keywords: ['IVP', 'Euler', 'Heun', 'Runge–Kutta', 'RK4', 'Adams–Bashforth', 'Adams–Moulton', 'predictor–corrector', 'order', 'stability', 'stiff']
    },
    K: [
      { t: 'num', q: 'One Euler step for y′ = y − t² + 1, y(0) = 0.5, h = 0.2?', a: 0.8, tol: 0.0001, why: '0.5 + 0.2 × 1.5.' },
      { t: 'mcq', q: 'The global error of RK4 is…', o: ['O(h)', 'O(h²)', 'O(h⁴)', 'O(h⁵)'], a: 2, why: 'Fourth order.', no: ['Euler.', 'Heun.', null, 'Local error.'] },
      { t: 'tf', q: 'True or false: Adams–Bashforth methods are self-starting.', a: false, why: 'Need previous values.' },
      { t: 'num', q: 'Euler on y′ = −20y: largest stable step size?', a: 0.1, tol: 0.0001, why: '2/λ.' },
      { t: 'fill', q: 'A method that uses f at the new time level, like Adams–Moulton, is called ____.', a: ['implicit'], why: 'Implicit.' },
      { t: 'mcq', q: 'How many function evaluations does classical RK4 need per step?', o: ['1', '2', '4', '8'], a: 2, why: 'k₁ … k₄.', no: ['Euler.', 'Heun.', null, 'No.'] },
      { t: 'scn', q: 'Halving h reduces a method’s error from 4e-3 to 1e-3. Its order is…', o: ['1', '2', '3', '4'], a: 1, why: 'Ratio 4 = 2².', no: ['Ratio 2.', null, 'Ratio 8.', 'Ratio 16.'] },
      { t: 'order', q: 'Order one predictor–corrector step.', o: ['Predict with Adams–Bashforth', 'Evaluate f at the predicted value', 'Correct with Adams–Moulton', 'Advance to the next time'], why: 'PECE.' },
      { t: 'match', q: 'Match method to order.', o: [['Euler', '1'], ['Heun', '2'], ['RK4', '4'], ['AB4', '4']], why: 'Orders.' },
      { t: 'tf', q: 'True or false: a second-order ODE can be solved by rewriting it as a system of two first-order ODEs.', a: true, why: 'Introduce y′ as a variable.' },
      { t: 'num', q: 'Euler’s amplification factor for y′ = −15y with h = 0.15?', a: -1.25, tol: 0.0001, why: '1 − hλ.' }
    ],
    L: { scenario: 'A developer’s physics simulation drifts and sometimes explodes. Explain what is happening and how to fix it.', model: '<p>“It is probably using <b>explicit Euler</b>, which is only <b>first order</b>: errors shrink only linearly with the step, so energy drifts. Switching to <b>RK4</b> (fourth order) gives far more accuracy per unit of work; <b>Adams predictor–corrector</b> methods save function evaluations. The explosions are <b>stability</b>, not accuracy: for fast-decaying (<b>stiff</b>) components, Euler needs h ≤ 2/λ. Either reduce or adapt the step, or use an <b>implicit</b> method designed for stiff systems.”</p>', checklist: ['Euler first order', 'RK4', 'Adams/PC', 'Order and h', 'Stability limit', 'Stiff → implicit'] },
    M: {
      myths: [['Smaller h always fixes everything.', 'Cost and rounding grow; stiffness needs implicit methods.', ''], ['Higher order is always better.', 'Not for non-smooth or stiff problems.', ''], ['Euler is accurate enough for small h.', 'Only first order.', ''], ['Multistep methods can start themselves.', 'Need start-up values.', ''], ['Stable means accurate.', 'Separate properties.', '']],
      sheet: { def: 'Step y′ = f(t, y) forward with one-step or multistep formulas.', flow: 'choose method, h → step → error check → stability check', points: ['Euler order 1.', 'Heun 2, RK4 4.', 'AB explicit, AM implicit.', 'Halve h → error ÷ 2ᵖ.', 'Euler stable: h ≤ 2/λ.'], keywords: ['Euler', 'RK4', 'Adams', 'order', 'stiff'], formula: 'w + h(k₁ + 2k₂ + 2k₃ + k₄)/6' }
    }
  });
})();
