/* VisualCS content — bias–variance decomposition by repeated sampling, ridge regularisation, ridge vs lasso coefficient paths, L1/L2 constraint geometry and learning curves (sections A–M). Simulation: js/viz/bias-variance.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const ML = VCS.ml;
  const r4 = v => Math.round(v * 1e4) / 1e4;
  const GRID = [...Array(51)].map((_, i) => i / 50);
  /** Fixed design: n evenly spaced x, fresh noise for every dataset. */
  function data(n, seed, noise) { const r = VCS.rng(seed), xs = [...Array(n)].map((_, i) => i / (n - 1)); return { xs, ys: xs.map(x => ML.truth(x) + noise * r.normal()) }; }
  /** Fit R independent datasets; return predictions on GRID, average fit, bias², variance, noise and expected error. */
  function experiment(deg, lam = 0, o = {}) {
    const R = o.R || 30, n = o.n || 12, noise = o.noise == null ? 0.3 : o.noise;
    const fits = [...Array(R)].map((_, r) => { const D = data(n, 100 + r, noise), f = ML.polyFit(D.xs, D.ys, deg, lam); return GRID.map(f.predict); });
    const avg = GRID.map((_, j) => ML.mean(fits.map(p => p[j])));
    const bias2 = ML.mean(GRID.map((x, j) => (avg[j] - ML.truth(x)) ** 2)), variance = ML.mean(GRID.map((_, j) => ML.mean(fits.map(p => (p[j] - avg[j]) ** 2))));
    return { fits, avg, bias2: r4(bias2), variance: r4(variance), noise2: r4(noise * noise), total: r4(bias2 + variance + noise * noise) };
  }
  const sweepDegree = (maxD = 11, o) => [...Array(maxD + 1)].map((_, d) => ({ d, ...pick(experiment(d, 0, o)) }));
  const sweepLambda = (deg = 11, logs = [-8, -7, -6, -5, -4, -3, -2, -1, 0, 1, 2], o) => logs.map(l => ({ l, ...pick(experiment(deg, 10 ** l, o)) }));
  function pick(E) { return { bias2: E.bias2, variance: E.variance, total: E.total }; }
  /** Standardised polynomial features (degree d) for path plots. */
  function design(D, d) {
    const raw = D.xs.map(x => [...Array(d)].map((_, j) => (2 * x - 1) ** (j + 1))), n = raw.length;
    const mu = [...Array(d)].map((_, j) => ML.mean(raw.map(r => r[j]))), sdv = [...Array(d)].map((_, j) => Math.sqrt(ML.mean(raw.map(r => (r[j] - mu[j]) ** 2))));
    const X = raw.map(r => r.map((v, j) => (v - mu[j]) / sdv[j])), ym = ML.mean(D.ys);
    return { X, y: D.ys.map(v => v - ym), n, d };
  }
  /** Ridge on standardised features: (XᵀX/n + λI) β = Xᵀy/n. */
  function ridge(Z, lam) {
    const G = [...Array(Z.d)].map((_, a) => [...Array(Z.d)].map((__, b) => Z.X.reduce((s, r) => s + r[a] * r[b], 0) / Z.n + (a === b ? lam : 0)));
    const v = [...Array(Z.d)].map((_, a) => Z.X.reduce((s, r, i) => s + r[a] * Z.y[i], 0) / Z.n);
    return ML.solve(G, v);
  }
  /** Lasso by cyclic coordinate descent: minimise (1/2n)‖y − Xβ‖² + λ‖β‖₁. */
  function lasso(Z, lam, sweeps = 3000, warm) {
    const b = warm ? warm.slice() : Array(Z.d).fill(0), res = Z.y.map((v, i) => v - Z.X[i].reduce((s, x, j) => s + x * b[j], 0));
    for (let it = 0; it < sweeps; it++) {
      let delta = 0;
      for (let j = 0; j < Z.d; j++) {
        let rho = 0; for (let i = 0; i < Z.n; i++) rho += Z.X[i][j] * (res[i] + Z.X[i][j] * b[j]); rho /= Z.n;
        const nb = Math.sign(rho) * Math.max(0, Math.abs(rho) - lam), dj = nb - b[j];
        if (dj) { for (let i = 0; i < Z.n; i++) res[i] -= Z.X[i][j] * dj; b[j] = nb; delta = Math.max(delta, Math.abs(dj)); }
      }
      if (delta < 1e-10) break;
    }
    return b;
  }
  const PATH_LOGS = [...Array(33)].map((_, i) => -4 + i * 0.15625);
  /** Coefficient paths for ridge and lasso over log10 λ. */
  function paths(d = 6, seed = 5, n = 30, noise = 0.3) {
    const Z = design(data(n, seed, noise), d); let warm = null;
    const L = PATH_LOGS.map(l => { warm = lasso(Z, 10 ** l, 3000, warm); return warm.map(r4); });
    return { logs: PATH_LOGS, ridge: PATH_LOGS.map(l => ridge(Z, 10 ** l).map(r4)), lasso: L, nonzero: L.map(b => b.filter(v => Math.abs(v) > 1e-9).length) };
  }
  /** 2-D geometry: least-squares optimum bh with quadratic loss (b − bh)ᵀH(b − bh), constraint ‖b‖ ≤ s (L1 or L2). */
  const GEO = { bh: [2, 0.5], H: [[1, 0.6], [0.6, 1]] };
  const loss = b => { const d = [b[0] - GEO.bh[0], b[1] - GEO.bh[1]]; return d[0] * (GEO.H[0][0] * d[0] + GEO.H[0][1] * d[1]) + d[1] * (GEO.H[1][0] * d[0] + GEO.H[1][1] * d[1]); };
  function constrained(norm, s) {
    const inside = norm === 'l1' ? Math.abs(GEO.bh[0]) + Math.abs(GEO.bh[1]) <= s : Math.hypot(...GEO.bh) <= s;
    if (inside) return { b: GEO.bh.slice(), loss: 0 };
    let best = null;
    for (let k = 0; k < 7200; k++) { const a = k / 7200 * 2 * Math.PI, c = Math.cos(a), sn = Math.sin(a), sc = norm === 'l1' ? s / (Math.abs(c) + Math.abs(sn)) : s, b = [sc * c, sc * sn], L = loss(b); if (!best || L < best.loss) best = { b, loss: L }; }
    return { b: best.b.map(v => r4(v) + 0), loss: r4(best.loss) };
  }
  /** Learning curves: training and expected test error vs n for a model (deg, lam). */
  function learning(deg, lam = 0, ns = [12, 16, 20, 30, 40, 60, 80, 120], R = 20, noise = 0.3) {
    return ns.map(n => {
      let tr = 0, te = 0;
      for (let r = 0; r < R; r++) { const D = data(n, 500 + r * 7 + n, noise), f = ML.polyFit(D.xs, D.ys, deg, lam); tr += ML.mse(f.predict, D.xs, D.ys); te += ML.mean(GRID.map(x => (f.predict(x) - ML.truth(x)) ** 2)) + noise * noise; }
      return { n, train: r4(tr / R), test: r4(te / R) };
    });
  }
  VCS.bv = { GRID, data, experiment, sweepDegree, sweepLambda, design, ridge, lasso, paths, GEO, loss, constrained, learning, r4 };

  VCS.defineTopic('bias-variance', {
    tagline: 'Why does a more flexible model eventually do <b>worse</b>? Fit the same model to many fresh samples: a rigid model is <b>consistently wrong</b> (bias), a flexible one is <b>wildly inconsistent</b> (variance). <b>Regularisation</b> — ridge and lasso — trades a little bias for a big drop in variance, and lasso also switches features <b>off</b>.',
    A: {
      what: 'For squared error, the expected error of a learning method at a point x splits exactly into three parts: E[(y − f̂(x))²] = (E f̂(x) − f(x))² + Var f̂(x) + σ². Bias² measures how far the average fitted model is from the truth (too simple → large); variance measures how much the fitted model changes from one training sample to another (too flexible → large); σ² is irreducible noise. Regularisation adds a penalty to the training loss: ridge (L2) adds λΣβⱼ² and shrinks all coefficients smoothly; lasso (L1) adds λΣ|βⱼ| and drives some coefficients exactly to zero (feature selection). λ is chosen by cross-validation. Learning curves (error vs training-set size) diagnose which problem you have.',
      why: 'It explains overfitting and underfitting, why more data helps flexible models but not rigid ones, and why regularised models (ridge, lasso, elastic net, weight decay in neural networks, pruning in trees, early stopping) generalise better. It turns “try things until the score goes up” into a diagnosis: high bias → more features/flexibility; high variance → more data, regularisation, simpler model or averaging.',
      problem: 'Choose model complexity and regularisation so that the total expected error on new data is as small as possible.',
      where: 'Every supervised model: polynomial and linear regression, ridge/lasso in statistics and econometrics, weight decay and dropout in deep learning, tree depth and pruning, k in kNN, ensembles (bagging lowers variance, boosting lowers bias).',
      happens: 'Draw many training sets → fit → average fit vs truth = bias, spread of fits = variance → sum with noise = expected error → add a penalty λ → variance falls, bias rises → pick λ with the lowest total (by CV) → learning curves to decide if more data would help.',
      model: '<b>Darts:</b> a player with a bent dart hits a tight cluster in the wrong place (high bias, low variance); a shaky player scatters around the bullseye (low bias, high variance). Regularisation is steadying the hand at the cost of a slight aim offset — the total miss distance goes down.',
      outcomes: ['State and interpret the bias–variance decomposition.', 'Estimate bias² and variance by repeated sampling.', 'Explain how ridge shrinks coefficients and reduces variance.', 'Explain why lasso gives exact zeros (L1 geometry).', 'Choose λ via validation error.', 'Read learning curves for high bias vs high variance.']
    },
    B: {
      title: 'Twelve measurements, many possible curves',
      story: 'A sensor gives 12 readings of a smooth wave plus noise. Repeat the experiment 30 times: each time the noise is different. A straight line fitted to each run comes out almost the same every time — but it can never follow the wave (bias). A degree-11 polynomial passes through all 12 points every time, so it follows each run’s noise: the 30 curves disagree wildly between the points (variance), and its expected error is about 23 times that of a cubic. Adding a small ridge penalty tames the degree-11 curves: they become nearly as steady as the cubic while staying flexible. Lasso on the same features keeps only a few powers of x and sets the rest exactly to zero.',
      life: [['🎯', 'Bent dart vs shaky hand', 'Bias vs variance.'], ['📏', 'A ruler on a wavy line', 'Underfitting.'], ['✍️', 'Tracing every wobble', 'Overfitting.'], ['🧘', 'Steadying your hand', 'Regularisation.'], ['🧳', 'Packing only essentials', 'Lasso zeros.']],
      tech: [['Bias²', 'Average fit − truth', ''], ['Variance', 'Spread of fits', ''], ['σ²', 'Noise floor', ''], ['λ', 'Penalty strength', ''], ['L1 / L2', 'Lasso / ridge', '']],
      map: [['Wrong aim', 'Bias', ''], ['Shakiness', 'Variance', ''], ['Wind', 'Noise', ''], ['Steady hand', 'Penalty λ', '']],
      reality: 'The decomposition is computed here by simulation because the true curve is known. In practice you never see bias and variance separately; you see their sum through validation error and diagnose with learning curves.'
    },
    C: {
      intro: 'Decomposition and penalties.',
      math: `<div class="formula">E[(y − f̂(x))²] = (E f̂(x) − f(x))² + E[(f̂(x) − E f̂(x))²] + σ² = bias² + variance + noise</div>
        <div class="formula" style="font-size:1rem">ridge: min ‖y − Xβ‖² + λ‖β‖₂² → β̂ = (XᵀX + λI)⁻¹Xᵀy &nbsp;&nbsp; lasso: min (1/2n)‖y − Xβ‖² + λ‖β‖₁ → βⱼ ← S(ρⱼ, λ)/zⱼ</div>
        <div class="formula" style="font-size:1rem">soft threshold S(ρ, λ) = sign(ρ)·max(|ρ| − λ, 0) &nbsp;&nbsp; equivalent constraint form: ‖β‖ ≤ s</div>`,
      diagram: {
        w: 1100, h: 220, title: 'Diagnose, then treat', desc: 'Validation and training error together reveal the problem. High bias (both errors high and close) needs a more flexible model; high variance (big gap) needs more data, regularisation, a simpler model or averaging.',
        nodes: [['lc', 20, 80, 170, 60, 'Learning curves', 'train vs validation', 'slate'], ['hb', 250, 20, 190, 56, 'High bias', 'both high, small gap', 'amber'], ['hv', 250, 140, 190, 56, 'High variance', 'large gap', 'red'], ['fb', 500, 20, 260, 56, 'More features / flexibility', 'lower λ, deeper model, boosting', 'green'], ['fv', 500, 140, 260, 56, 'More data / regularise', 'raise λ, simpler model, bagging', 'green'], ['cv', 820, 80, 250, 60, 'Choose λ by CV', 'minimum total error', 'purple']],
        edges: [['lc', 'hb', ''], ['lc', 'hv', ''], ['hb', 'fb', ''], ['hv', 'fv', ''], ['fb', 'cv', ''], ['fv', 'cv', '']]
      },
      legend: [['amber', 'Underfit'], ['red', 'Overfit'], ['green', 'Treatment']]
    },
    D: {
      intro: 'Thirty fresh datasets of 12 noisy points from a sine wave. Watch the fits pile up one by one: their average shows bias, their spread shows variance. Sweep the degree to see the U-shaped total error, add a ridge penalty to calm a degree-11 model, compare ridge and lasso coefficient paths, see why the L1 diamond produces zeros, and read learning curves.',
      whatif: 'Set the degree to 0 or 1: thin lines bunch together but miss the wave. Set it to 11 with λ = 10⁻⁸: lines explode between points. Now raise log λ towards −2: the spread collapses. Shrink the constraint s in the geometry step: the lasso solution sits on a corner — one coefficient is exactly zero.',
      reality: 'Bias² and variance are measured, not assumed: 30 seeded datasets, each fitted by solving the normal equations; lasso is solved by coordinate descent with soft-thresholding.'
    },
    E: [
      ['Many training sets', 'Fit the same model to 30 fresh samples.', 'See bias and variance directly.', 'Simulation', 'Degree, λ', '30 fitted curves', 'Decompose.'],
      ['Decomposition', 'bias² + variance + σ² for every degree.', 'U-shaped total.', 'Theory', 'Degrees 0–11', 'Curves', 'Regularise.'],
      ['Ridge penalty', 'Add λΣβ²: variance falls, bias rises.', 'Tune λ.', 'Regularisation', 'log λ', 'Calmer fits', 'Paths.'],
      ['Ridge vs lasso paths', 'Coefficients as λ grows.', 'Shrinkage vs selection.', 'Optimisation', 'λ', 'β(λ)', 'Geometry.'],
      ['L1 vs L2 geometry', 'Loss ellipses touch a circle or a diamond.', 'Why zeros appear.', 'Geometry', 's', 'Constrained β', 'Diagnose.'],
      ['Learning curves', 'Train and test error vs n.', 'More data or more model?', 'Diagnosis', 'n', 'Gap and level', 'Decide.']
    ],
    F: [
      { term: 'Bias', alias: ['bias', 'underfitting', 'high bias', 'systematic error', 'approximation error'], def: 'Difference between the average prediction over many training sets and the true value.', purpose: 'Measures model rigidity.', how: '(E f̂(x) − f(x))², averaged over x.', example: 'Straight line on a sine wave: bias² ≈ 0.22.', related: 'Variance', deep: '<p>Reduced by richer models, more features, less regularisation, boosting.</p>' },
      { term: 'Variance', alias: ['variance', 'overfitting', 'high variance', 'estimation error', 'instability'], def: 'How much the fitted function changes between training samples.', purpose: 'Measures sensitivity to noise.', how: 'E[(f̂(x) − E f̂(x))²].', example: 'Degree 11 on 12 points: variance ≈ 2.7.', related: 'Bias', deep: '<p>Reduced by more data, regularisation, simpler models, bagging/averaging.</p>' },
      { term: 'Irreducible error', alias: ['irreducible error', 'noise', 'bayes error', 'sigma squared'], def: 'σ², the noise in y given x; no model can remove it.', purpose: 'Floor on expected error.', how: 'Known only in simulation.', example: 'σ = 0.3 → 0.09.', related: 'Bayes error', deep: '<p>Better features can lower it — the noise is relative to what x tells you.</p>' },
      { term: 'Ridge regression (L2)', alias: ['ridge', 'ridge regression', 'l2 regularisation', 'l2 regularization', 'weight decay', 'tikhonov', 'shrinkage'], def: 'Minimise squared error + λΣβⱼ²; closed form (XᵀX + λI)⁻¹Xᵀy.', purpose: 'Shrink coefficients, cut variance, handle collinearity.', how: 'Add λ to the diagonal of XᵀX.', example: 'Degree 11, λ = 10⁻³: expected error drops from ≈ 2.84 to ≈ 0.14.', related: 'Lasso', deep: '<p>Never exactly zero; equivalent to a Gaussian prior on β (MAP).</p>' },
      { term: 'Lasso (L1)', alias: ['lasso', 'l1 regularisation', 'l1 regularization', 'sparsity', 'feature selection', 'soft thresholding', 'coordinate descent', 'elastic net'], def: 'Minimise squared error + λΣ|βⱼ|; sets some coefficients exactly to zero.', purpose: 'Shrinkage plus automatic feature selection.', how: 'Coordinate descent with soft-thresholding.', example: 'Degree-6 features: as λ grows, coefficients drop out one by one.', related: 'Ridge', deep: '<p>Elastic net mixes L1 and L2 to keep groups of correlated features. Equivalent to a Laplace prior.</p>' },
      { term: 'Learning curve', alias: ['learning curve', 'training curve', 'more data', 'generalisation gap', 'generalization gap'], def: 'Training and validation error plotted against training-set size.', purpose: 'Diagnose bias vs variance.', how: 'Refit at increasing n.', example: 'Line: both errors plateau high → more data won’t help.', related: 'Cross-validation', deep: '<p>A large, closing gap means more data will help.</p>' }
    ],
    G: function () {
      const W = VCS.bv, D = W.sweepDegree(11), Lm = W.sweepLambda(11, [-8, -3, 0]), P = W.paths(), c1 = W.constrained('l1', 1), c2 = W.constrained('l2', 1), r = W.r4;
      const best = D.reduce((a, b) => (b.total < a.total ? b : a)), fz = P.nonzero, firstZeroIdx = fz.findIndex(z => z < 6);
      return {
        intro: 'Truth y = sin(2πx), 12 evenly spaced x, noise σ = 0.3, 30 independent datasets per setting.',
        steps: [
          ['Too simple', `<div class="calc">degree 1: bias² ${D[1].bias2}, variance ${D[1].variance}, expected error ${D[1].total}</div>`],
          ['About right', `<div class="calc">degree 3: bias² ${D[3].bias2}, variance ${D[3].variance}, total ${D[3].total}\nbest degree overall: <span class="hl">${best.d}</span> (total ${best.total})</div>`],
          ['Too flexible', `<div class="calc">degree 11 (passes through all 12 points): bias² ${D[11].bias2}, variance <span class="hl">${D[11].variance}</span>, total ${D[11].total}</div>`],
          ['Ridge rescue', `<div class="calc">degree 11 with λ = 10⁻⁸ / 10⁻³ / 1:\nvariance ${Lm[0].variance} / ${Lm[1].variance} / ${Lm[2].variance}\nbias² ${Lm[0].bias2} / ${Lm[1].bias2} / ${Lm[2].bias2}\ntotal ${Lm[0].total} / <span class="hl">${Lm[1].total}</span> / ${Lm[2].total}</div>`],
          ['Lasso zeros', `<div class="calc">degree-6 standardised features, 30 points: non-zero coefficients fall from ${fz[0]} to ${fz[fz.length - 1]} as log₁₀λ goes −4 → 1; first zero at log₁₀λ ≈ ${String(r(P.logs[firstZeroIdx])).replace("-", "−")}</div>`],
          ['Geometry (s = 1)', `<div class="calc">least-squares optimum (2, 0.5)\nL2 circle: β = (${c2.b.join(', ')})\nL1 diamond: β = (${c1.b.join(', ')}) ← second coefficient exactly 0</div>`]
        ],
        result: `<p>Expected error is U-shaped in complexity: <b>${D[1].total}</b> (degree 1) → <b>${D[3].total}</b> (degree 3) → <b>${D[11].total}</b> (degree 11). A ridge penalty of 10⁻³ brings degree 11 down to <b>${Lm[1].total}</b>.</p>`,
        interpret: 'Flexibility is not the enemy; unchecked variance is. Penalties keep the flexibility and remove most of the variance.',
        tryit: ['A model has training error 0.02 and validation error 0.40. Bias or variance problem?', '<div class="calc">large gap → <span class="hl">high variance</span>: regularise, simplify, or get more data</div>']
      };
    },
    H: {
      tables: [
        { title: 'Ridge vs lasso', head: ['', 'Ridge (L2)', 'Lasso (L1)'], rows: [['Penalty', 'λΣβ²', 'λΣ|β|'], ['Zeros?', 'No (shrinks)', 'Yes (selects)'], ['Solution', 'Closed form', 'Coordinate descent / LARS'], ['Correlated features', 'Shares weight', 'Picks one arbitrarily'], ['Bayesian view', 'Gaussian prior', 'Laplace prior'], ['Constraint shape', 'Circle / sphere', 'Diamond / cross-polytope']] },
        { title: 'Symptoms and remedies', head: ['Symptom', 'Diagnosis', 'Remedies'], rows: [['Train and validation error both high', 'High bias', 'More features, less λ, more flexible model, boosting'], ['Train low, validation high', 'High variance', 'More data, more λ, simpler model, bagging, dropout'], ['Validation stops improving with more data', 'Bias-limited', 'Change the model, not the data'], ['Gap shrinks as n grows', 'Variance-limited', 'Collect more data']] }
      ],
      choose: { options: ['Ridge', 'Lasso', 'Elastic net'], questions: [['200 genes, you want a short list of predictive ones', [1, 3, 2], [0, 1, 0], 'Sparsity.'], ['Many correlated sensors, all mildly useful', [3, 0, 2], [1, 0, 0], 'Shrink, keep all.'], ['Groups of correlated features, want sparsity too', [1, 1, 3], [0, 0, 1], 'Mix.']] }
    },
    I: {
      adv: [['Explains over- and underfitting', 'One framework.'], ['Regularisation is cheap', 'One hyperparameter.'], ['Lasso selects features', 'Interpretable.'], ['Ridge stabilises collinear fits', 'Well-conditioned.']],
      dis: [['Bias/variance not directly observable', 'Only in simulation.'], ['λ must be tuned', 'CV cost.'], ['Penalties need scaled features', 'Standardise first.']],
      lim: [['Squared-error decomposition', 'Other losses differ.'], ['Lasso unstable with correlated features', 'Elastic net.'], ['Double descent in over-parameterised models', 'Modern twist.']],
      apps: [['Genomics (lasso)', ''], ['Econometrics (ridge)', ''], ['Neural networks (weight decay)', ''], ['Model diagnosis', '']]
    },
    J: {
      defs: [['Bias', `Error from ${kw('wrong assumptions')}; average fit ≠ truth.`], ['Variance', `Error from ${kw('sensitivity')} to the training sample.`], ['Lasso', `${kw('L1 penalty')} that sets some coefficients to zero.`]],
      two: [['Why does lasso give exact zeros but ridge does not?', `<p>The L1 ball has ${kw('corners on the axes')}; loss contours usually touch a corner.</p>`], ['Effect of increasing λ?', `<p>${kw('Variance down, bias up')}.</p>`], ['Why standardise before regularising?', `<p>Penalties depend on ${kw('coefficient scale')}.</p>`]],
      five: [['Derive the bias–variance decomposition for squared error.', '<p>Add and subtract E f̂(x); cross terms vanish because the noise has mean zero and is independent of f̂.</p>'], ['Compare ridge and lasso.', '<p>Table H.</p>']],
      ten: [['Explain the bias–variance trade-off with a polynomial regression experiment, show how ridge and lasso change it, and describe how you would choose λ and diagnose a model with learning curves.', '<p>Sections D, G and the diagnosis diagram.</p>']],
      numerical: [['bias² 0.04, variance 0.06, σ² 0.09. Expected error?', '<div class="calc"><span class="hl">0.19</span></div>'], ['Soft-threshold S(0.7, 0.3)?', '<div class="calc"><span class="hl">0.4</span></div>']],
      marks: '<ul class="mb-0"><li>Decomposition: 3.</li><li>Regularisation: 3.</li><li>Geometry/selection: 2.</li><li>Diagnosis: 2.</li></ul>',
      keywords: ['bias', 'variance', 'irreducible error', 'overfitting', 'underfitting', 'ridge', 'lasso', 'L1', 'L2', 'learning curve']
    },
    K: [
      { t: 'mcq', q: 'A degree-1 fit to a sine wave mainly suffers from…', o: ['High variance', 'High bias', 'High noise', 'Leakage'], a: 1, why: 'Too rigid.', no: ['Fits barely change.', null, 'Noise is fixed.', 'Unrelated.'] },
      { t: 'num', q: 'bias² = 0.05, variance = 0.1, σ² = 0.25. Expected squared error?', a: 0.4, tol: 0.001, why: 'Sum.' },
      { t: 'tf', q: 'True or false: ridge regression sets some coefficients exactly to zero.', a: false, why: 'It shrinks; lasso zeros.' },
      { t: 'mcq', q: 'Increasing λ in ridge regression…', o: ['Raises variance, lowers bias', 'Lowers variance, raises bias', 'Changes only the noise', 'Has no effect on training error'], a: 1, why: 'Trade-off.', no: ['Opposite.', null, 'Noise is fixed.', 'Training error rises.'] },
      { t: 'num', q: 'Soft threshold S(−0.5, 0.2)?', a: -0.3, tol: 0.001, why: 'sign · (|ρ| − λ).' },
      { t: 'scn', q: 'Training error 0.30, validation error 0.32, target 0.10. What helps most?', o: ['More data', 'Stronger regularisation', 'A more flexible model / more features', 'Bagging'], a: 2, why: 'High bias: small gap, both high.', no: ['Won’t lower a plateau.', 'Increases bias.', null, 'Reduces variance only.'] },
      { t: 'mcq', q: 'Why does the L1 constraint produce sparse solutions?', o: ['It is smooth', 'Its corners lie on the axes', 'It is a circle', 'It ignores the loss'], a: 1, why: 'Contours touch corners.', no: ['Not smooth at corners.', null, 'That is L2.', 'No.'] },
      { t: 'fill', q: 'Error that no model can remove is called ____ error.', a: ['irreducible', 'bayes'], why: 'σ².' },
      { t: 'order', q: 'As polynomial degree rises from 0 on small data, order what happens.', o: ['Bias falls quickly', 'Total error reaches a minimum', 'Variance starts to dominate', 'Total error explodes near interpolation'], why: 'U-shape.' },
      { t: 'match', q: 'Match.', o: [['Bagging', 'Reduces variance'], ['Boosting', 'Reduces bias'], ['Lasso', 'Selects features'], ['Ridge', 'Shrinks without zeros']], why: 'Effects.' },
      { t: 'num', q: '12 points, polynomial degree d. Smallest d that can pass through all points exactly?', a: 11, tol: 0, why: 'n − 1 parameters + intercept = 12.' }
    ],
    L: { scenario: 'An analyst’s house-price model fits the training data almost perfectly but performs badly on new listings. They ask whether to collect more data or change the model.', model: '<p>“A near-perfect training fit with poor validation error is <b>high variance</b> — the model is following the noise. Plot <b>learning curves</b>: if the gap shrinks as we add data, more listings will help. Meanwhile add a <b>penalty</b>: <b>ridge</b> keeps all features but shrinks them (good with many correlated size measures); <b>lasso</b> also removes useless features. Standardise features first and choose <b>λ by cross-validation</b>. We trade a little <b>bias</b> for a large drop in variance, so the total error goes down.”</p>', checklist: ['High variance diagnosis', 'Learning curves', 'Ridge vs lasso', 'Standardise', 'λ by CV', 'Trade-off'] },
    M: {
      myths: [['More complex is always better with enough tuning.', 'Variance grows.', ''], ['Regularisation always hurts training error, so it’s bad.', 'It helps test error.', ''], ['More data fixes everything.', 'Not high bias.', ''], ['Lasso and ridge are interchangeable.', 'Only lasso selects.', ''], ['Bias and variance can both be driven to zero.', 'Trade-off (and noise floor).', '']],
      sheet: { def: 'Expected error = bias² + variance + σ²; penalties trade bias for variance.', flow: 'many samples → average & spread → U-curve → λ → paths → learning curves', points: ['Simple → bias; flexible → variance.', 'Ridge: (XᵀX + λI)⁻¹Xᵀy.', 'Lasso: soft-threshold, zeros.', 'Standardise first.', 'Gap → variance; plateau → bias.'], keywords: ['bias', 'variance', 'ridge', 'lasso', 'learning curve'], formula: 'E = bias² + var + σ²' }
    }
  });
})();
