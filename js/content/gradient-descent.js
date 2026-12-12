/* VisualCS content — gradient descent: learning rate and convergence, ill-conditioning, momentum / RMSprop / Adam, batch vs mini-batch vs stochastic updates, feature scaling and local minima (sections A–M). Simulation: js/viz/gradient-descent.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const r4 = v => Math.round(v * 1e4) / 1e4;
  /** Loss surfaces with analytic gradients. */
  const SURF = {
    bowl: { name: 'Narrow bowl', f: (x, y) => 0.5 * (x * x + 10 * y * y), g: (x, y) => [x, 10 * y], xr: [-4.5, 1.5], yr: [-2, 2], start: [-4, 1.5], min: [0, 0] },
    rosen: { name: 'Curved valley', f: (x, y) => (1 - x) ** 2 + 5 * (y - x * x) ** 2, g: (x, y) => [-2 * (1 - x) - 20 * x * (y - x * x), 10 * (y - x * x)], xr: [-2, 2], yr: [-1, 3], start: [-1.5, 2], min: [1, 1] },
    two: { name: 'Two minima', f: (x, y) => (x * x - 1) ** 2 + 0.5 * y * y + 0.3 * x, g: (x, y) => [4 * x * (x * x - 1) + 0.3, y], xr: [-2, 2], yr: [-1.5, 1.5], start: [1.8, 1], min: [-1.0356, 0] }
  };
  /** Run an optimiser from p0 for n steps. Methods: gd, mom (heavy ball), rms (RMSprop), adam. */
  function run(method, s, p0, lr, n, o = {}) {
    let [x, y] = p0, vx = 0, vy = 0, sx = 0, sy = 0, mx = 0, my = 0;
    const b = o.beta == null ? 0.9 : o.beta, b1 = 0.9, b2 = 0.999, e = 1e-8, P = [[x, y, s.f(x, y)]];
    for (let t = 1; t <= n; t++) {
      const [gx, gy] = s.g(x, y);
      if (method === 'gd') { x -= lr * gx; y -= lr * gy; }
      else if (method === 'mom') { vx = b * vx + gx; vy = b * vy + gy; x -= lr * vx; y -= lr * vy; }
      else if (method === 'rms') { sx = 0.9 * sx + 0.1 * gx * gx; sy = 0.9 * sy + 0.1 * gy * gy; x -= lr * gx / (Math.sqrt(sx) + e); y -= lr * gy / (Math.sqrt(sy) + e); }
      else { mx = b1 * mx + (1 - b1) * gx; my = b1 * my + (1 - b1) * gy; sx = b2 * sx + (1 - b2) * gx * gx; sy = b2 * sy + (1 - b2) * gy * gy; const c1 = 1 - b1 ** t, c2 = 1 - b2 ** t; x -= lr * (mx / c1) / (Math.sqrt(sx / c2) + e); y -= lr * (my / c1) / (Math.sqrt(sy / c2) + e); }
      if (!isFinite(x) || !isFinite(y) || Math.abs(x) > 1e6 || Math.abs(y) > 1e6) { P.push([x, y, Infinity]); break; }
      P.push([x, y, s.f(x, y)]);
    }
    return P;
  }
  /** Tuned rates for the curved-valley comparison. */
  const RATES = { gd: 0.02, mom: 0.01, rms: 0.02, adam: 0.05 };
  const NAMES = { gd: 'Gradient descent', mom: 'Momentum', rms: 'RMSprop', adam: 'Adam' };
  /** 1-D: f(x) = x², x ← x − η·2x = (1 − 2η)x. */
  const lr1d = (eta, x0 = 4, n = 8) => { const P = [x0]; for (let i = 0; i < n; i++) P.push(r4(P[P.length - 1] * (1 - 2 * eta))); return P; };
  /** Linear-regression data y = 2x + 1 + noise. */
  function lineData(n = 40, seed = 11) { const g = VCS.rng(seed), xs = [], ys = []; for (let i = 0; i < n; i++) { const x = g.range(0, 2); xs.push(x); ys.push(2 * x + 1 + 0.5 * g.normal()); } return { xs, ys }; }
  /** MSE and its gradient for parameters (w, b), optionally on a batch. */
  function mseGrad(D, w, b, idx) { const I = idx || D.xs.map((_, i) => i); let L = 0, gw = 0, gb = 0; I.forEach(i => { const e = w * D.xs[i] + b - D.ys[i]; L += e * e; gw += 2 * e * D.xs[i]; gb += 2 * e; }); const n = I.length; return { L: L / n, gw: gw / n, gb: gb / n }; }
  /** Closed-form least squares for reference. */
  function ols(D) { const n = D.xs.length, mx = D.xs.reduce((a, v) => a + v, 0) / n, my = D.ys.reduce((a, v) => a + v, 0) / n; let sxy = 0, sxx = 0; D.xs.forEach((x, i) => { sxy += (x - mx) * (D.ys[i] - my); sxx += (x - mx) ** 2; }); const w = sxy / sxx; return { w: r4(w), b: r4(my - w * mx) }; }
  /** Batch / mini-batch / stochastic GD for a number of epochs: every update recorded, plus full loss per epoch. */
  function sgd(D, batch, lr, epochs = 10, start = [-1, -1], seed = 3) {
    const n = D.xs.length, g = VCS.rng(seed); let [w, b] = start; const path = [[w, b]], epochLoss = [r4(mseGrad(D, w, b).L)];
    for (let ep = 0; ep < epochs; ep++) {
      const order = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(g.next() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
      for (let s = 0; s < n; s += batch) { const G = mseGrad(D, w, b, order.slice(s, s + batch)); w -= lr * G.gw; b -= lr * G.gb; path.push([w, b]); }
      epochLoss.push(r4(mseGrad(D, w, b).L));
    }
    return { path, epochLoss, w: r4(w), b: r4(b), updates: path.length - 1 };
  }
  /** Feature scaling: GD on least squares with raw x in [0, 10] vs standardised x; steps to reach the optimum within tol. */
  function scaling(tol = 1e-3, frac = 0.9) {
    const g = VCS.rng(21), xs = [], ys = []; for (let i = 0; i < 30; i++) { const x = g.range(0, 10); xs.push(x); ys.push(0.8 * x + 3 + g.normal()); }
    const mu = xs.reduce((a, v) => a + v, 0) / 30, sd = Math.sqrt(xs.reduce((a, v) => a + (v - mu) ** 2, 0) / 30);
    const one = X => {
      const n = X.length, sxx = X.reduce((a, v) => a + v * v, 0), sx = X.reduce((a, v) => a + v, 0), H = [[2 * sxx / n, 2 * sx / n], [2 * sx / n, 2]];
      const tr = H[0][0] + H[1][1], det = H[0][0] * H[1][1] - H[0][1] ** 2, l1 = tr / 2 + Math.sqrt(tr * tr / 4 - det), l2 = tr / 2 - Math.sqrt(tr * tr / 4 - det);
      const Dd = { xs: X, ys }, opt = ols(Dd); let w = 0, b = 0; const path = [[w, b]]; let k = 0;
      while (k < 5000) { const G = mseGrad(Dd, w, b); w -= frac / l1 * G.gw; b -= frac / l1 * G.gb; path.push([w, b]); k++; if (Math.hypot(w - opt.w, b - opt.b) < tol) break; }
      return { H: H.map(r => r.map(r4)), lmax: r4(l1), lmin: r4(l2), cond: r4(l1 / l2), lr: r4(frac / l1), steps: k, path, opt };
    };
    return { raw: one(xs), std: one(xs.map(v => (v - mu) / sd)), mu: r4(mu), sd: r4(sd) };
  }
  VCS.gd = { SURF, run, RATES, NAMES, lr1d, lineData, mseGrad, ols, sgd, scaling, r4 };

  VCS.defineTopic('gradient-descent', {
    tagline: 'Training a model means rolling downhill on a <b>loss surface</b>. <b>Gradient descent</b> steps against the slope; the <b>learning rate</b> decides whether it creeps, converges or explodes. <b>Momentum</b>, <b>RMSprop</b> and <b>Adam</b> fix zig-zags in narrow valleys, <b>mini-batches</b> make it fast on big data, and <b>feature scaling</b> turns a long valley into a round bowl.',
    A: {
      what: 'Gradient descent minimises a differentiable loss L(θ) by repeating θ ← θ − η∇L(θ): move a small step η (the learning rate) in the direction of steepest descent. For a quadratic bowl it converges when η &lt; 2/λ_max (λ_max = largest curvature) and its speed depends on the condition number κ = λ_max/λ_min: long, narrow valleys make it zig-zag. Momentum accumulates a velocity v ← βv + ∇L to smooth zig-zags and roll through flat regions; RMSprop divides each coordinate’s step by a running root-mean-square of its gradients; Adam combines both with bias correction. Stochastic gradient descent (SGD) estimates the gradient from one example or a mini-batch, trading noisy steps for many cheap updates per epoch.',
      why: 'Almost every modern model — linear and logistic regression at scale, neural networks, matrix factorisation, word embeddings — is trained by some form of gradient descent. Choosing the learning rate, optimiser, batch size and feature scaling decides whether training takes minutes, days or never converges.',
      problem: 'Find parameters that minimise a loss when there is no closed-form solution or the data are too large to process at once.',
      where: 'Deep learning (Adam, SGD with momentum), large-scale linear models, recommender systems, reinforcement learning (policy gradients), any differentiable programming.',
      happens: 'Start somewhere → compute the gradient (on all data or a mini-batch) → step against it → optionally update velocity / squared-gradient averages → repeat until the loss stops falling → tune η, β and batch size; scale features first.',
      model: '<b>Walking down a foggy hill:</b> you only feel the slope under your feet. Big strides get you down fast but may overshoot the valley floor and climb the other side; tiny strides take forever. Momentum is a heavy sledge that keeps moving in the consistent direction; Adam is a walker who shortens steps on steep, shaky ground and lengthens them on gentle ground.',
      outcomes: ['Write the gradient-descent update and compute steps by hand.', 'Explain convergence, oscillation and divergence from the learning rate.', 'Relate zig-zagging to the condition number.', 'Compare momentum, RMSprop and Adam.', 'Contrast batch, mini-batch and stochastic updates.', 'Explain why feature scaling speeds up training and why local minima matter.']
    },
    B: {
      title: 'Fitting a line by walking downhill',
      story: 'Forty points scatter around y = 2x + 1. The best line can be computed directly, but the team wants to understand how neural networks learn, so they start from w = −1, b = −1 and walk downhill on the mean-squared-error surface. Full-batch gradient descent takes one careful step per pass through the data. Stochastic gradient descent takes 40 small, jittery steps per pass — it gets close much sooner but never quite stops wobbling. Mini-batches of 8 sit in between. Later, on an input measured in metres from 0 to 10, plain gradient descent needs more than a thousand steps because the loss surface is a long thin valley; standardising the input makes it round and the same method finishes in four.',
      life: [['⛰️', 'Walking down a foggy hill', 'Gradient = local slope.'], ['🛷', 'Heavy sledge', 'Momentum.'], ['👟', 'Adjusting stride to terrain', 'Adam / RMSprop.'], ['🎲', 'Asking a few people instead of everyone', 'Mini-batch gradient.'], ['📐', 'Using comparable units', 'Feature scaling.']],
      tech: [['∇L', 'Gradient', ''], ['η', 'Learning rate', ''], ['β', 'Momentum coefficient', ''], ['Batch size', 'Examples per update', ''], ['Epoch', 'One pass over the data', '']],
      map: [['Slope underfoot', 'Gradient', ''], ['Stride length', 'Learning rate', ''], ['Sledge weight', 'Momentum', ''], ['Valley shape', 'Condition number', '']],
      reality: 'Real neural-network loss surfaces have millions of dimensions, saddle points and plateaus rather than a few clean minima. Learning-rate schedules (warm-up, decay), gradient clipping and normalisation layers are standard additions.'
    },
    C: {
      intro: 'Update rules.',
      math: `<div class="formula">GD: θ ← θ − η∇L(θ) &nbsp;&nbsp; quadratic: converges iff 0 &lt; η &lt; 2/λ_max; error shrinks by max|1 − ηλᵢ| per step</div>
        <div class="formula" style="font-size:1rem">momentum: v ← βv + ∇L, θ ← θ − ηv &nbsp;&nbsp; RMSprop: s ← ρs + (1−ρ)g², θ ← θ − ηg/(√s + ε)</div>
        <div class="formula" style="font-size:1rem">Adam: m ← β₁m + (1−β₁)g, s ← β₂s + (1−β₂)g², m̂ = m/(1−β₁ᵗ), ŝ = s/(1−β₂ᵗ), θ ← θ − η m̂/(√ŝ + ε)</div>`,
      diagram: {
        w: 1100, h: 220, title: 'One training iteration', desc: 'A mini-batch is sampled, the loss and its gradient are computed (back-propagation in a network), the optimiser turns the gradient into a step using its internal state, and the parameters are updated. One epoch is one pass over all mini-batches.',
        nodes: [['data', 20, 80, 140, 60, 'Mini-batch', 'B examples', 'slate'], ['loss', 210, 80, 160, 60, 'Loss L(θ)', 'forward pass', 'blue'], ['grad', 420, 80, 160, 60, 'Gradient ∇L', 'backward pass', 'purple'], ['opt', 630, 80, 190, 60, 'Optimiser', 'momentum / Adam state', 'amber'], ['upd', 870, 80, 200, 60, 'θ ← θ − step', 'next iteration', 'green']],
        edges: [['data', 'loss', ''], ['loss', 'grad', ''], ['grad', 'opt', ''], ['opt', 'upd', ''], ['upd', 'data', 'repeat']]
      },
      legend: [['purple', 'Gradient'], ['amber', 'Optimiser state']]
    },
    D: {
      intro: 'Watch a ball roll down a parabola with three learning rates, then follow gradient descent zig-zag down a narrow bowl, race four optimisers through a curved valley, fit a line with batch, mini-batch and stochastic updates, see feature scaling round off a valley, and test which minimum you land in.',
      whatif: 'Push the learning rate past 0.2 on the narrow bowl: the steep direction overshoots more every step and the path explodes. In the race, double the rates: plain GD and momentum blow up first. On the two-minima surface, raise momentum β: the ball sometimes rolls over the bump into the deeper minimum.',
      reality: 'Every path is computed step by step with exact gradients (or exact mini-batch gradients for the line fit); nothing is pre-recorded.'
    },
    E: [
      ['Learning rate in 1-D', 'x ← (1 − 2η)x on f = x².', 'Converge, oscillate, diverge.', 'Stability', 'η', 'Sequence', '2-D.'],
      ['Narrow bowl', 'GD path on an ill-conditioned quadratic.', 'Zig-zag; η < 2/λ_max.', 'Conditioning', 'η, start', 'Path, loss curve', 'Optimisers.'],
      ['Optimiser race', 'GD, momentum, RMSprop, Adam on a curved valley.', 'Speed and robustness.', 'Optimisers', 'Rates, β', 'Four paths', 'Data.'],
      ['Batch vs mini-batch vs SGD', 'Fit a line: updates per epoch vs noise.', 'Scale to big data.', 'Stochastic', 'Batch size', 'Paths, epoch loss', 'Scaling.'],
      ['Feature scaling', 'Raw vs standardised input.', 'Round bowl → few steps.', 'Preconditioning', 'Data', 'Condition number, steps', 'Non-convex.'],
      ['Local minima', 'Different starts / momentum on a two-well surface.', 'Non-convex losses.', 'Landscape', 'Start, β', 'Which minimum', 'Practice.']
    ],
    F: [
      { term: 'Gradient descent', alias: ['gradient descent', 'batch gradient descent', 'steepest descent', 'gradient', 'update rule'], def: 'Iterate θ ← θ − η∇L(θ).', purpose: 'Minimise a differentiable loss.', how: 'Compute the gradient, step against it.', example: 'f = x², η = 0.1: x = 4 → 3.2 → 2.56.', related: 'Newton’s method', deep: '<p>Converges for convex smooth losses with η ≤ 1/L (L = Lipschitz constant of the gradient).</p>' },
      { term: 'Learning rate', alias: ['learning rate', 'step size', 'eta', 'learning rate schedule', 'divergence', 'oscillation', 'learning rate decay', 'warm up'], def: 'Scale of each step; too small is slow, too large oscillates or diverges.', purpose: 'Main tuning knob.', how: 'Quadratic: stable iff η < 2/λ_max.', example: 'f = x²: η = 0.9 oscillates, η = 1.1 diverges.', related: 'Condition number', deep: '<p>Schedules lower η over time; warm-up raises it at the start for stability.</p>' },
      { term: 'Condition number and zig-zag', alias: ['condition number', 'ill conditioned', 'zig zag', 'narrow valley', 'curvature', 'hessian'], def: 'κ = λ_max/λ_min of the Hessian; large κ means a long narrow valley and slow, zig-zagging GD.', purpose: 'Explains slow training.', how: 'Steps needed ∝ κ·ln(1/ε).', example: 'Bowl ½(x² + 10y²): κ = 10.', related: 'Feature scaling', deep: '<p>Preconditioning (scaling, Adam, second-order methods) reduces the effective κ.</p>' },
      { term: 'Momentum', alias: ['momentum', 'heavy ball', 'nesterov', 'velocity', 'beta'], def: 'Keep a running velocity v ← βv + ∇L and step along it.', purpose: 'Damp zig-zags, speed up along consistent directions, roll over small bumps.', how: 'β ≈ 0.9.', example: 'Curved valley: momentum reaches (1, 1) where plain GD is still creeping.', related: 'Adam', deep: '<p>Nesterov momentum evaluates the gradient at the look-ahead point.</p>' },
      { term: 'Adaptive optimisers (RMSprop, Adam)', alias: ['adam', 'rmsprop', 'adagrad', 'adaptive learning rate', 'bias correction', 'adamw'], def: 'Per-parameter step sizes from running averages of squared gradients; Adam adds momentum and bias correction.', purpose: 'Robust defaults across scales.', how: 'η·m̂/(√ŝ + ε).', example: 'Adam with η = 0.05 solves the curved valley in a few hundred steps.', related: 'Momentum', deep: '<p>AdamW decouples weight decay; plain SGD + momentum sometimes generalises better.</p>' },
      { term: 'Stochastic and mini-batch GD', alias: ['sgd', 'stochastic gradient descent', 'mini batch', 'minibatch', 'batch size', 'epoch', 'iteration'], def: 'Estimate the gradient from one example (SGD) or a small batch; many cheap, noisy updates per epoch.', purpose: 'Scale to big data; noise can help escape poor regions.', how: 'Shuffle, split into batches, update per batch.', example: '40 points: batch GD 1 update/epoch, mini-batch 8 → 5, SGD → 40.', related: 'Learning-rate decay', deep: '<p>Noise keeps SGD bouncing near the minimum unless η is decayed.</p>' }
    ],
    G: function () {
      const G = VCS.gd, a = G.lr1d(0.1, 4, 3), b = G.lr1d(0.9, 4, 3), c = G.lr1d(1.1, 4, 3), B = G.SURF.bowl, P = G.run('gd', B, B.start, 0.15, 2), D = G.lineData(), O = G.ols(D), full = G.sgd(D, 40, 0.3), mini = G.sgd(D, 8, 0.1), one = G.sgd(D, 1, 0.02), Sc = G.scaling(), r = v => String(r4(v)).replace("-", "−"), seq = s => s.map(r).join(" → ");
      return {
        intro: 'Hand-computable gradient steps first, then the line fit and the effect of feature scaling.',
        steps: [
          ['1-D steps on f = x² from x = 4', `<div class="calc">x ← (1 − 2η)x\nη = 0.1: ${seq(a)}  (converges)\nη = 0.9: ${seq(b)}  (oscillates, shrinking)\nη = 1.1: ${seq(c)}  (diverges)</div>`],
          ['Narrow bowl ½(x² + 10y²), η = 0.15', `<div class="calc">∇ = (x, 10y); start (−4, 1.5)\nstep 1: (${r(P[1][0])}, ${r(P[1][1])});  step 2: (${r(P[2][0])}, ${r(P[2][1])})\ny-factor 1 − 10η = −0.5 (sign flips → zig-zag); stable only for η < 2/10 = 0.2</div>`],
          ['Momentum rule', '<div class="calc">v ← 0.9v + ∇L,  θ ← θ − ηv\nconsistent directions add up; alternating ones cancel</div>'],
          ['Line fit after 10 epochs', `<div class="calc">least squares: w = ${O.w}, b = ${O.b}\nbatch (40/batch): w = ${full.w}, b = ${full.b}, ${full.updates} updates\nmini-batch 8: w = ${mini.w}, b = ${mini.b}, ${mini.updates} updates\nSGD (1/batch): w = ${one.w}, b = ${one.b}, ${one.updates} updates</div>`],
          ['Feature scaling', `<div class="calc">raw x ∈ [0, 10]: Hessian eigenvalues ${Sc.raw.lmax}, ${Sc.raw.lmin} → κ = ${Sc.raw.cond} → <span class="hl">${Sc.raw.steps} steps</span>\nstandardised x: κ = ${Sc.std.cond} → <span class="hl">${Sc.std.steps} steps</span> (η = 0.9/λ_max in both)</div>`],
          ['Epoch losses', `<div class="calc">full-data MSE after each epoch\nbatch: ${full.epochLoss.slice(0, 6).join(', ')} …\nSGD:   ${one.epochLoss.slice(0, 6).join(', ')} …</div>`]
        ],
        result: `<p>The learning rate must stay below 2/λ_max (here 0.2 for the bowl). On the same data, standardising the input cuts gradient descent from <b>${Sc.raw.steps}</b> to <b>${Sc.std.steps}</b> steps; SGD reaches a good line in fewer epochs than full-batch GD but keeps jittering.</p>`,
        interpret: 'Learning rate sets stability, curvature sets speed, the optimiser and scaling reshape the curvature, and batching trades accuracy per step for steps per second.',
        tryit: ['f(x) = 3x², η = 0.1, x₀ = 2. Next two iterates?', '<div class="calc">x ← x − 0.1·6x = 0.4x → <span class="hl">0.8, 0.32</span></div>']
      };
    },
    H: {
      tables: [
        { title: 'Optimisers', head: ['Optimiser', 'State', 'Strength', 'Weakness'], rows: [['GD / SGD', 'None', 'Simple, good generalisation', 'Slow in narrow valleys; η sensitive'], ['Momentum', 'Velocity', 'Damps zig-zag, faster', 'Can overshoot'], ['RMSprop', 'Squared-gradient average', 'Per-parameter scaling', 'No momentum'], ['Adam', 'Both + bias correction', 'Robust default', 'Sometimes generalises worse; tune decay'], ['Newton / L-BFGS', 'Curvature', 'Very few steps', 'Costly per step, small problems']] },
        { title: 'Batch size', head: ['', 'Batch GD', 'Mini-batch', 'SGD (1)'], rows: [['Updates per epoch', '1', 'n/B', 'n'], ['Gradient noise', 'None', 'Moderate', 'High'], ['Hardware use', 'Memory-heavy', 'Efficient (GPU)', 'Poor'], ['Typical use', 'Small data', 'Deep learning default', 'Online learning']] }
      ],
      choose: { options: ['Lower the learning rate', 'Scale the features', 'Add momentum / use Adam'], questions: [['Loss goes up and becomes NaN after a few steps', [3, 1, 0], [1, 0, 0], 'Diverging: η too large.'], ['One feature is in metres (0–10 000), another is 0–1; training crawls', [1, 3, 1], [0, 1, 0], 'Ill-conditioned by units.'], ['Loss falls steadily but very slowly with a zig-zag', [0, 1, 3], [0, 0, 1], 'Momentum/Adam.']] }
    },
    I: {
      adv: [['Works for any differentiable loss', 'General.'], ['Scales to huge data', 'Mini-batches.'], ['Cheap per step', 'One gradient.'], ['Easy to extend', 'Momentum, Adam, schedules.']],
      dis: [['Sensitive to η', 'Tuning needed.'], ['Slow on ill-conditioned problems', 'Zig-zag.'], ['Only local information', 'Local minima, saddles.']],
      lim: [['Non-convex losses', 'No global guarantee.'], ['Noisy gradients', 'Need decay to settle.'], ['Requires gradients', 'Non-differentiable losses need subgradients.']],
      apps: [['Neural network training', ''], ['Large-scale logistic regression', ''], ['Matrix factorisation', ''], ['Embedding learning', '']]
    },
    J: {
      defs: [['Learning rate', `The ${kw('step size')} η in θ ← θ − η∇L.`], ['Momentum', `A ${kw('running velocity')} of past gradients.`], ['Epoch', `One ${kw('full pass')} over the training data.`]],
      two: [['Why does GD zig-zag in a narrow valley?', `<p>The steep direction ${kw('overshoots')} while the shallow one barely moves (large κ).</p>`], ['Why scale features before GD?', `<p>To make the loss ${kw('round')} (small condition number).</p>`], ['SGD vs batch GD?', `<p>SGD: ${kw('many noisy, cheap')} updates; batch: few exact ones.</p>`]],
      five: [['Show that GD on f = ax² converges iff 0 < η < 1/a.', '<p>x ← (1 − 2aη)x; need |1 − 2aη| < 1.</p>'], ['Compare momentum and Adam.', '<p>Table H; update rules in C.</p>']],
      ten: [['Explain gradient descent and its variants, analyse the effect of the learning rate and conditioning on a quadratic, and justify practical choices (optimiser, batch size, scaling) for training a model.', '<p>Sections C, E and G.</p>']],
      numerical: [['f(x, y) = x² + 4y², η = 0.1, start (1, 1). One GD step?', '<div class="calc">∇ = (2, 8) → <span class="hl">(0.8, 0.2)</span></div>'], ['1 000 examples, batch size 50. Updates per epoch?', '<div class="calc"><span class="hl">20</span></div>']],
      marks: '<ul class="mb-0"><li>Update rule: 2.</li><li>Learning-rate analysis: 3.</li><li>Variants: 3.</li><li>Practice: 2.</li></ul>',
      keywords: ['gradient', 'learning rate', 'convergence', 'condition number', 'momentum', 'RMSprop', 'Adam', 'SGD', 'mini-batch', 'epoch']
    },
    K: [
      { t: 'num', q: 'f(x) = x², η = 0.25, x₀ = 8. x₁?', a: 4, tol: 0, why: 'x − 0.25·2x = 0.5x.' },
      { t: 'mcq', q: 'For f(x) = x², which learning rate diverges?', o: ['0.1', '0.5', '0.9', '1.2'], a: 3, why: '|1 − 2η| > 1 iff η > 1.', no: ['Converges.', 'Jumps to 0 in one step.', 'Oscillates but converges.', null] },
      { t: 'tf', q: 'True or false: momentum can help gradient descent move faster along a long, gently sloping valley.', a: true, why: 'Consistent gradients accumulate.' },
      { t: 'num', q: 'Quadratic with Hessian eigenvalues 10 and 1. Largest stable learning rate (supremum)?', a: 0.2, tol: 0.001, why: '2/λ_max.' },
      { t: 'num', q: '6 000 examples, batch size 32 (last batch partial). Updates per epoch?', a: 188, tol: 0, why: '⌈6000/32⌉.' },
      { t: 'mcq', q: 'Adam keeps running averages of…', o: ['Parameters only', 'Gradients and squared gradients', 'Losses', 'Learning rates of other models'], a: 1, why: 'm and s.', no: ['No.', null, 'No.', 'No.'] },
      { t: 'scn', q: 'Training loss explodes to NaN in the first epoch. First fix to try?', o: ['Increase the learning rate', 'Decrease the learning rate', 'Add more layers', 'Remove the validation set'], a: 1, why: 'Divergence.', no: ['Worse.', null, 'Unrelated.', 'Unrelated.'] },
      { t: 'fill', q: 'One full pass over the training data is called an ____.', a: ['epoch'], why: 'Epoch.' },
      { t: 'order', q: 'Order one mini-batch training step.', o: ['Sample a mini-batch', 'Forward pass: compute the loss', 'Backward pass: compute the gradient', 'Optimiser updates the parameters'], why: 'Iteration.' },
      { t: 'match', q: 'Match.', o: [['Large condition number', 'Zig-zag, slow'], ['η too large', 'Oscillation / divergence'], ['Mini-batches', 'Noisy but cheap updates'], ['Standardising features', 'Rounder loss surface']], why: 'Causes and effects.' },
      { t: 'mcq', q: 'On a non-convex loss, where gradient descent ends up depends on…', o: ['Nothing — always the global minimum', 'The starting point (and optimiser settings)', 'Only the batch size', 'Only the number of epochs'], a: 1, why: 'Basins of attraction.', no: ['Only for convex.', null, 'Partly.', 'Partly.'] }
    ],
    L: { scenario: 'A junior engineer’s network trains extremely slowly; the inputs are raw pixel values 0–255 and house areas in square feet, plain SGD with η = 10⁻⁵. Advise.', model: '<p>“The features have wildly different <b>scales</b>, so the loss surface is a long narrow valley with a huge <b>condition number</b>; the only stable <b>learning rate</b> is tiny, hence the crawl. First <b>standardise</b> inputs (or divide pixels by 255). Then use <b>mini-batches</b> of, say, 32–256 and an adaptive optimiser like <b>Adam</b> (or SGD with <b>momentum</b> 0.9). Try a learning-rate range test, and add a <b>decay</b> or warm-up schedule. Watch the training loss per epoch: if it explodes, lower η; if it zig-zags slowly, add momentum.”</p>', checklist: ['Scaling / conditioning', 'Learning-rate stability', 'Mini-batches', 'Momentum / Adam', 'Schedules', 'Monitor loss curves'] },
    M: {
      myths: [['A bigger learning rate is always faster.', 'Beyond 2/λ_max it diverges.', ''], ['Gradient descent finds the global minimum.', 'Only for convex losses.', ''], ['SGD is just a worse version of GD.', 'Many cheap updates win on big data.', ''], ['Adam needs no tuning.', 'η still matters.', ''], ['Scaling features only matters for kNN.', 'It matters for GD too.', '']],
      sheet: { def: 'Step against the gradient; η sets stability, curvature sets speed, momentum/Adam and scaling reshape the path.', flow: 'batch → loss → gradient → optimiser → update → repeat', points: ['η < 2/λ_max (quadratic).', 'κ large → zig-zag.', 'Momentum: v ← βv + g.', 'Adam: m̂/(√ŝ + ε).', 'Mini-batch: n/B updates per epoch.'], keywords: ['gradient', 'learning rate', 'momentum', 'Adam', 'SGD'], formula: 'θ ← θ − η∇L(θ)' }
    }
  });
})();
