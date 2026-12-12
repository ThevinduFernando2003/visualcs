/* VisualCS content — boosting: gradient boosting with regression stumps fitted to residuals (shrinkage, rounds, overfitting) and AdaBoost with weighted decision stumps (sample weights, α, weighted vote) (sections A–M). Simulation: js/viz/gradient-boosting.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const ML = VCS.ml;
  const r4 = v => Math.round(v * 1e4) / 1e4;
  const GRID = [...Array(201)].map((_, i) => i / 200);
  const data = () => ML.makeData(40, 4, 0.25), test = () => ML.makeData(300, 99, 0.25);
  /** Best regression stump on residuals r: threshold, left mean, right mean (least squares). */
  function stumpR(xs, r) {
    const idx = xs.map((_, i) => i).sort((a, b) => xs[a] - xs[b]), n = xs.length, tot = r.reduce((a, b) => a + b, 0);
    let left = 0, best = null;
    for (let k = 1; k < n; k++) {
      left += r[idx[k - 1]]; if (xs[idx[k]] === xs[idx[k - 1]]) continue;
      const ml = left / k, mr = (tot - left) / (n - k), gain = k * ml * ml + (n - k) * mr * mr;
      if (!best || gain > best.gain) best = { th: (xs[idx[k - 1]] + xs[idx[k]]) / 2, ml, mr, gain };
    }
    return best;
  }
  /** Gradient boosting for squared error: F₀ = mean, then F ← F + ν·stump(residuals). */
  function boost(T = 100, nu = 0.3, D = data(), E = test()) {
    const f0 = ML.mean(D.ys); let F = D.xs.map(() => f0), Ft = E.xs.map(() => f0), Fg = GRID.map(() => f0);
    const rounds = [{ m: 0, F: F.slice(), Fg: Fg.slice(), train: r4(ML.mean(F.map((v, i) => (v - D.ys[i]) ** 2))), test: r4(ML.mean(Ft.map((v, i) => (v - E.ys[i]) ** 2))) }];
    for (let m = 1; m <= T; m++) {
      const res = D.ys.map((y, i) => y - F[i]), s = stumpR(D.xs, res), h = x => (x <= s.th ? s.ml : s.mr);
      F = F.map((v, i) => v + nu * h(D.xs[i])); Ft = Ft.map((v, i) => v + nu * h(E.xs[i])); Fg = Fg.map((v, i) => v + nu * h(GRID[i]));
      rounds.push({ m, stump: { th: r4(s.th), ml: r4(s.ml), mr: r4(s.mr) }, res, F: F.slice(), Fg: Fg.slice(), train: r4(ML.mean(F.map((v, i) => (v - D.ys[i]) ** 2))), test: r4(ML.mean(Ft.map((v, i) => (v - E.ys[i]) ** 2))) });
    }
    const best = rounds.slice(1).reduce((a, b) => (b.test < a.test ? b : a));
    return { D, f0: r4(f0), nu, rounds, best: { m: best.m, test: best.test, train: best.train } };
  }
  /** AdaBoost data: 10 positives in a central square, 18 negatives around it. */
  function adaData(seed = 5) {
    const g = VCS.rng(seed), P = [];
    while (P.length < 10) P.push([r4(0.34 + 0.32 * g.next()), r4(0.34 + 0.32 * g.next()), 1]);
    let k = 0; while (k < 18) { const x = r4(g.next()), y = r4(g.next()); if (x > 0.24 && x < 0.76 && y > 0.24 && y < 0.76) continue; P.push([x, y, -1]); k++; }
    return P;
  }
  /** Weighted decision stump: feature, threshold, sign minimising weighted error. */
  function stumpW(P, w) {
    let best = null;
    for (const f of [0, 1]) {
      const v = [...new Set(P.map(p => p[f]))].sort((a, b) => a - b), ths = [v[0] - 0.01, ...v.slice(1).map((x, i) => (v[i] + x) / 2), v[v.length - 1] + 0.01];
      for (const th of ths) for (const s of [1, -1]) { let e = 0; P.forEach((p, i) => { if ((p[f] > th ? s : -s) !== p[2]) e += w[i]; }); if (!best || e < best.e - 1e-12) best = { f, th, s, e }; }
    }
    return best;
  }
  const hStump = (s, p) => (p[s.f] > s.th ? s.s : -s.s);
  /** AdaBoost: α = ½ ln((1 − ε)/ε); wᵢ ← wᵢ·exp(−α yᵢ h(xᵢ)), normalise. */
  function ada(T = 6, P = adaData()) {
    let w = P.map(() => 1 / P.length); const H = [], rounds = [];
    for (let t = 0; t < T; t++) {
      const s = stumpW(P, w), eps = Math.max(1e-10, s.e), a = 0.5 * Math.log((1 - eps) / eps), before = w.slice();
      const wrong = P.map(p => hStump(s, p) !== p[2]);
      w = w.map((wi, i) => wi * Math.exp(-a * P[i][2] * hStump(s, P[i]))); const Z = w.reduce((x, y) => x + y, 0); w = w.map(x => x / Z);
      H.push({ ...s, a }); const F = p => H.reduce((acc, q) => acc + q.a * hStump(q, p), 0);
      rounds.push({ t: t + 1, stump: { f: s.f, th: r4(s.th), s: s.s }, eps: r4(eps), alpha: r4(a), before, after: w.slice(), wrong, trainErr: P.filter(p => Math.sign(F(p)) !== p[2]).length, Z: r4(Z) });
    }
    const score = p => H.reduce((acc, q) => acc + q.a * hStump(q, p), 0);
    return { P, H, rounds, score };
  }
  VCS.gb = { GRID, data, test, stumpR, boost, adaData, stumpW, hStump, ada, r4 };

  VCS.defineTopic('gradient-boosting', {
    tagline: '<b>Boosting</b> builds a strong model from many weak ones, each correcting the last. <b>Gradient boosting</b> fits each new small tree to the current <b>residuals</b> and adds a shrunken copy; <b>AdaBoost</b> re-weights the examples the committee still gets wrong. Watch the errors get fixed round by round — and see when it starts to overfit.',
    A: {
      what: 'Boosting is a sequential ensemble. Gradient boosting minimises a loss by adding functions: start with a constant F₀ (the mean, for squared error); in round m compute the negative gradient of the loss at each training point (for squared error, the residual yᵢ − F(xᵢ)), fit a small regression tree hₘ to it, and update F ← F + ν·hₘ, where ν ∈ (0, 1] is the learning rate (shrinkage). After M rounds the model is F₀ + ν Σ hₘ. AdaBoost (for classification with labels ±1) keeps a weight on every training example: each round fits a weak classifier (a decision stump) to the weighted data, gives it a vote α = ½ ln((1 − ε)/ε) based on its weighted error ε, then multiplies the weights of misclassified points by e^α and of correct ones by e^−α, so the next stump concentrates on the hard cases. The final classifier is sign(Σ αₜhₜ(x)).',
      why: 'Gradient-boosted trees (XGBoost, LightGBM, CatBoost) are the most successful method for tabular data — credit scoring, ranking, click prediction, many Kaggle wins. Boosting mainly reduces bias (each round fixes systematic errors), while random forests (bagging) mainly reduce variance; knowing the difference tells you which to try and how to tune it.',
      problem: 'Combine many weak, simple learners into one accurate model, controlling how fast it learns so that it does not memorise noise.',
      where: 'Tabular prediction (finance, insurance, healthcare risk), search and recommendation ranking, ad click-through, fraud detection, face detection (Viola–Jones used AdaBoost), competitions.',
      happens: 'Start simple → measure what is still wrong (residuals or weights) → fit a weak learner to exactly that → add it with a small weight → repeat → stop when validation error stops improving (early stopping).',
      model: '<b>A team of tutors:</b> the first tutor teaches the basics; the second looks only at the questions the student still gets wrong; the third at what is still wrong after that. Each tutor is mediocre, but each fixes the remaining mistakes. A small learning rate means each tutor only nudges, so no single one can over-correct.',
      outcomes: ['Explain boosting as sequential error correction.', 'Run gradient boosting by hand: residuals, stump, update.', 'Explain the learning rate (shrinkage) and number of rounds.', 'Use early stopping to avoid overfitting.', 'Compute AdaBoost α and weight updates.', 'Contrast boosting (bias) with bagging (variance).']
    },
    B: {
      title: 'Forty noisy points and a stack of tiny trees',
      story: 'A wavy signal is measured at 40 points. A single stump — one split, two flat levels — is a terrible model. Gradient boosting starts from the average, looks at what is left over (the residuals), and fits a stump to those: it learns “left of 0.5 is too low, right is too high”. Adding 30% of that stump makes the model slightly better. The next stump fits the new residuals, and so on. After about 50 rounds the staircase traces the wave closely and the error on 300 fresh points is near the noise floor. Keep going to 300 rounds with a learning rate of 1 and the staircase starts chasing individual noisy points: training error keeps falling, test error rises. In a second experiment, AdaBoost separates points inside a square from those around it using only vertical and horizontal cuts: three stumps, each focused on the previous mistakes, already classify everything.',
      life: [['👩‍🏫', 'Tutors fixing remaining mistakes', 'Sequential correction.'], ['🎨', 'Painting in layers', 'Additive model.'], ['🔍', 'Proof-reading only the flagged lines', 'Re-weighting.'], ['🐢', 'Small careful steps', 'Shrinkage.'], ['⏱️', 'Stop before you over-edit', 'Early stopping.']],
      tech: [['Weak learner', 'Stump / small tree', ''], ['Residual', 'Negative gradient', ''], ['ν', 'Learning rate', ''], ['α', 'Learner’s vote', ''], ['M', 'Rounds', '']],
      map: [['Tutor', 'Weak learner', ''], ['Remaining mistakes', 'Residuals / weights', ''], ['Nudge size', 'Learning rate', ''], ['Final grade', 'Weighted sum', '']],
      reality: 'Production libraries add second-order (Newton) steps, regularised leaf values, row and column subsampling, histogram-based split finding and native handling of missing values and categories, but the core loop is exactly this one.'
    },
    C: {
      intro: 'The two algorithms.',
      math: `<div class="formula">gradient boosting: F₀ = argmin_c Σ L(yᵢ, c); rᵢ = −∂L/∂F(xᵢ); hₘ ≈ r; Fₘ = Fₘ₋₁ + ν hₘ &nbsp;&nbsp; (squared error: rᵢ = yᵢ − F(xᵢ))</div>
        <div class="formula" style="font-size:1rem">AdaBoost: εₜ = Σ wᵢ[hₜ(xᵢ) ≠ yᵢ], αₜ = ½ ln((1 − εₜ)/εₜ), wᵢ ← wᵢ e^(−αₜ yᵢ hₜ(xᵢ)) / Zₜ, H(x) = sign Σ αₜ hₜ(x)</div>`,
      diagram: {
        w: 1100, h: 220, title: 'One boosting round', desc: 'The current ensemble is evaluated on the training data; its errors (residuals, or example weights) define the next weak learner’s target; the new learner is added with a small weight; validation error decides when to stop.',
        nodes: [['F', 20, 80, 170, 60, 'Ensemble Fₘ₋₁', 'sum of learners', 'blue'], ['err', 240, 80, 190, 60, 'What is still wrong?', 'residuals / weights', 'red'], ['h', 480, 80, 170, 60, 'Fit weak learner hₘ', 'stump / small tree', 'amber'], ['add', 700, 80, 170, 60, 'Fₘ = Fₘ₋₁ + ν·hₘ', 'or α-weighted', 'green'], ['val', 920, 80, 160, 60, 'Validation', 'early stopping', 'purple']],
        edges: [['F', 'err', ''], ['err', 'h', ''], ['h', 'add', ''], ['add', 'val', ''], ['add', 'F', 'next round']]
      },
      legend: [['red', 'Errors drive the next learner'], ['green', 'Additive update']]
    },
    D: {
      intro: 'Gradient boosting on 40 noisy points: start from the mean, fit a stump to the residuals, add a fraction of it, repeat — watch the staircase grow into the wave. Compare learning rates on train and test error. Then AdaBoost on a square pattern: see point weights grow when they are misclassified and the weighted committee carve out the square.',
      whatif: 'Set ν = 1 and 300 rounds: training error → 0 while the test curve rises (overfitting). Set ν = 0.1: slower, smoother, and a slightly better best test error. In AdaBoost, watch the stump in round 2 target the points round 1 got wrong.',
      reality: 'Every stump is found by exhaustive search of split points (least squares for regression, weighted error for AdaBoost); test error uses 300 fresh points from the same curve.'
    },
    E: [
      ['Start from a constant', 'F₀ = mean; residuals = y − F₀.', 'Base prediction.', 'Initialisation', 'Data', 'F₀, residuals', 'Fit.'],
      ['Fit residuals', 'Best stump on the residuals; add ν × stump.', 'Correct errors.', 'Gradient step', 'Residuals', 'F₁', 'Repeat.'],
      ['Many rounds', 'Staircase builds up the curve.', 'Additive model.', 'Ensemble', 'M, ν', 'F_M', 'Tune.'],
      ['Learning rate and early stopping', 'Train vs test error for ν = 1, 0.3, 0.1.', 'Avoid overfitting.', 'Regularisation', 'ν, M', 'Best round', 'AdaBoost.'],
      ['AdaBoost re-weighting', 'Weighted stump, α, weight update.', 'Focus on hard points.', 'Classification', 'Weights', 'αₜ, new weights', 'Vote.'],
      ['Weighted vote', 'sign Σ αₜhₜ(x) carves the region.', 'Strong from weak.', 'Committee', 'Stumps', 'Decision region', 'Compare.']
    ],
    F: [
      { term: 'Boosting', alias: ['boosting', 'sequential ensemble', 'weak learner', 'strong learner', 'additive model'], def: 'Build an ensemble sequentially, each learner correcting the errors of the current ensemble.', purpose: 'Turn weak learners into a strong one; mainly reduces bias.', how: 'Residuals or re-weighting.', example: 'Stumps → wave-shaped staircase.', related: 'Bagging', deep: '<p>Boosting is greedy stagewise optimisation of a loss in function space.</p>' },
      { term: 'Gradient boosting', alias: ['gradient boosting', 'gbm', 'gradient boosted trees', 'xgboost', 'lightgbm', 'catboost', 'residual fitting', 'functional gradient descent'], def: 'Fit each new tree to the negative gradient of the loss (residuals for squared error) and add it with shrinkage ν.', purpose: 'Flexible, accurate models for any differentiable loss.', how: 'F ← F + ν·tree(residuals).', example: 'Round 1 on the wave: split near x = 0.5.', related: 'Gradient descent', deep: '<p>For log-loss the targets are y − p; XGBoost uses second-order (Newton) steps and regularised leaves.</p>' },
      { term: 'Learning rate (shrinkage)', alias: ['shrinkage', 'learning rate', 'eta', 'nu', 'n_estimators', 'number of rounds'], def: 'Multiply each new learner by ν < 1 so the ensemble moves in small steps.', purpose: 'Better generalisation; needs more rounds.', how: 'Tune ν with the number of rounds.', example: 'ν = 0.3: best test MSE 0.0659 at round 50; ν = 1: 0.0756 at round 54.', related: 'Early stopping', deep: '<p>Rule of thumb: small ν (0.01–0.1) + many trees + early stopping.</p>' },
      { term: 'Early stopping', alias: ['early stopping', 'overfitting boosting', 'validation curve', 'patience'], def: 'Stop adding learners when validation error has not improved for a while.', purpose: 'Prevent memorising noise.', how: 'Monitor a validation set each round.', example: 'ν = 1: test error minimum near round 54, then rises.', related: 'Cross-validation', deep: '<p>Libraries keep the best iteration automatically.</p>' },
      { term: 'AdaBoost', alias: ['adaboost', 'adaptive boosting', 'sample weights', 'alpha', 'decision stump', 'exponential loss'], def: 'Re-weight examples each round; learner vote α = ½ ln((1 − ε)/ε); predict sign Σ αh.', purpose: 'Classic boosting for classification.', how: 'Misclassified weights × e^α, correct × e^−α, normalise.', example: 'ε = 0.25 → α = 0.5493.', related: 'Exponential loss', deep: '<p>Equivalent to forward-stagewise additive modelling with exponential loss; sensitive to label noise.</p>' },
      { term: 'Boosting vs bagging', alias: ['bagging vs boosting', 'random forest vs gradient boosting', 'bias reduction', 'variance reduction'], def: 'Bagging trains learners independently on bootstrap samples and averages (variance ↓); boosting trains them sequentially on errors (bias ↓).', purpose: 'Choose the right ensemble.', how: 'Deep trees + bagging; shallow trees + boosting.', example: 'Random forest of deep trees vs boosted stumps.', related: 'Random forest', deep: '<p>Boosting needs more careful tuning but often wins on tabular data.</p>' }
    ],
    G: function () {
      const W = VCS.gb, B1 = W.boost(3, 0.3), Bf = W.boost(300, 1), Bs = W.boost(300, 0.3), Bt = W.boost(300, 0.1), A = W.ada(3), R = B1.rounds, r = r4;
      const a1 = A.rounds[0], wrongIdx = a1.wrong.map((x, i) => (x ? i : -1)).filter(i => i >= 0);
      const neg = s => s.replace(/(^|[\s(=,→>])-(?=\d)/g, '$1−');
      const out = {
        intro: '40 points y = sin(2πx) + noise (σ = 0.25), regression stumps, squared error; then AdaBoost on 28 points (10 inside a square).',
        steps: [
          ['Round 0', `<div class="calc">F₀ = mean(y) = ${B1.f0}; training MSE ${R[0].train}</div>`],
          ['Round 1', `<div class="calc">best stump on residuals: x ≤ ${R[1].stump.th} → ${R[1].stump.ml}, else ${R[1].stump.mr}\nF₁ = F₀ + 0.3·h₁ → training MSE ${R[1].train}</div>`],
          ['Rounds 2–3', `<div class="calc">round 2 split at ${R[2].stump.th}, round 3 at ${R[3].stump.th}\ntraining MSE ${R[2].train} → ${R[3].train}</div>`],
          ['Learning rates (300 rounds)', `<div class="calc">ν = 1:   best test ${Bf.best.test} at round ${Bf.best.m}; at 300: train ${Bf.rounds[300].train}, test ${Bf.rounds[300].test}\nν = 0.3: best test ${Bs.best.test} at round ${Bs.best.m}\nν = 0.1: best test ${Bt.best.test} at round ${Bt.best.m}  (noise floor 0.0625)</div>`],
          ['AdaBoost round 1', `<div class="calc">weights 1/28 each; best stump on feature ${a1.stump.f ? 'y' : 'x'} at ${a1.stump.th}\nε₁ = ${a1.eps} (${wrongIdx.length} points wrong) → α₁ = ½ ln(${r(1 - a1.eps)}/${a1.eps}) = <span class="hl">${a1.alpha}</span>\nwrong points: weight 1/28 → ${r(a1.after[wrongIdx[0]])}; right points → ${r(a1.after[a1.wrong.indexOf(false)])}</div>`],
          ['AdaBoost rounds 2–3', `<div class="calc">ε₂ = ${A.rounds[1].eps}, α₂ = ${A.rounds[1].alpha};  ε₃ = ${A.rounds[2].eps}, α₃ = ${A.rounds[2].alpha}\ntraining errors after 1, 2, 3 rounds: ${A.rounds.map(q => q.trainErr).join(', ')}</div>`]
        ],
        result: `<p>Stumps fitted to residuals build the wave step by step; with ν = 0.3 the best test MSE is <b>${Bs.best.test}</b> (round ${Bs.best.m}), close to the noise floor 0.0625. AdaBoost needs <b>3</b> stumps to classify the square perfectly.</p>`,
        interpret: 'Each round fixes what is still wrong. Shrinkage and early stopping decide how much of the noise it also “fixes”.',
        tryit: ['AdaBoost learner with weighted error ε = 0.1. Its vote α?', '<div class="calc">½ ln(0.9/0.1) = ½ ln 9 = <span class="hl">1.0986</span></div>']
      };
      out.steps = out.steps.map(s => [s[0], neg(s[1])]);
      return out;
    },
    H: {
      tables: [
        { title: 'Bagging vs boosting', head: ['', 'Bagging / random forest', 'Boosting'], rows: [['Training', 'Parallel, independent', 'Sequential, dependent'], ['Data per learner', 'Bootstrap sample', 'All data, re-weighted / residuals'], ['Base learner', 'Deep trees (low bias)', 'Shallow trees (low variance)'], ['Reduces', 'Variance', 'Bias (and variance with shrinkage)'], ['Overfits with more learners?', 'Rarely', 'Yes — use early stopping'], ['Tuning effort', 'Low', 'Higher (ν, depth, rounds)']] },
        { title: 'Key hyperparameters', head: ['Parameter', 'Effect'], rows: [['Learning rate ν', 'Smaller = smoother, needs more rounds'], ['Number of rounds', 'Too many overfits; early stopping'], ['Tree depth', 'Interaction order; 1 = additive stumps'], ['Subsample (rows)', 'Stochastic boosting; less variance'], ['Min samples per leaf / L2 on leaves', 'Regularisation']] }
      ],
      choose: { options: ['Random forest', 'Gradient boosting', 'Single decision tree'], questions: [['Quick, robust baseline with little tuning', [3, 1, 0], [1, 0, 0], 'Forests are forgiving.'], ['Best possible accuracy on a tabular competition dataset', [1, 3, 0], [0, 1, 0], 'Tuned GBM usually wins.'], ['A model a regulator can read rule by rule', [0, 0, 3], [0, 0, 1], 'Interpretability.']] }
    },
    I: {
      adv: [['State of the art on tabular data', 'XGBoost/LightGBM.'], ['Any differentiable loss', 'Regression, classification, ranking.'], ['Handles mixed feature types', 'Trees.'], ['Feature importance', 'Built in.']],
      dis: [['Sequential training', 'Less parallel than forests.'], ['Overfits without early stopping', 'Many rounds.'], ['Sensitive to label noise (AdaBoost)', 'Exponential loss.']],
      lim: [['Many hyperparameters', 'Tuning cost.'], ['Extrapolation', 'Trees are flat outside the data.'], ['Less interpretable than one tree', 'Needs SHAP etc.']],
      apps: [['Credit scoring', ''], ['Search ranking', ''], ['Click prediction', ''], ['Face detection (AdaBoost)', '']]
    },
    J: {
      defs: [['Weak learner', `A model only ${kw('slightly better than chance')}.`], ['Shrinkage', `Scaling each new learner by ${kw('ν < 1')}.`], ['AdaBoost α', `${kw('½ ln((1 − ε)/ε)')}.`]],
      two: [['What does each gradient-boosting tree fit (squared error)?', `<p>The current ${kw('residuals')}.</p>`], ['Why use a small learning rate?', `<p>Smaller steps ${kw('generalise better')} (with more rounds).</p>`], ['Boosting vs bagging in one line?', `<p>Boosting reduces ${kw('bias')} sequentially; bagging reduces ${kw('variance')} in parallel.</p>`]],
      five: [['Perform two rounds of gradient boosting with stumps on a small dataset.', '<p>Section G steps 1–3.</p>'], ['Show one AdaBoost round: ε, α and the new weights.', '<p>Section G step 5.</p>']],
      ten: [['Explain gradient boosting as gradient descent in function space, describe AdaBoost’s weight updates, and discuss overfitting control and the comparison with random forests.', '<p>Sections A, C, H.</p>']],
      numerical: [['F₀ = 5, residual-tree prediction 2, ν = 0.1. F₁?', '<div class="calc">5 + 0.1 × 2 = <span class="hl">5.2</span></div>'], ['AdaBoost: weight 0.1 on a misclassified point, α = 0.5. Before normalising?', '<div class="calc">0.1 × e^0.5 = <span class="hl">0.1649</span></div>']],
      marks: '<ul class="mb-0"><li>Idea: 2.</li><li>Gradient boosting mechanics: 3.</li><li>AdaBoost mechanics: 3.</li><li>Tuning/comparison: 2.</li></ul>',
      keywords: ['boosting', 'weak learner', 'residual', 'gradient boosting', 'shrinkage', 'learning rate', 'early stopping', 'AdaBoost', 'alpha', 'bagging vs boosting']
    },
    K: [
      { t: 'mcq', q: 'For squared error, each new gradient-boosting tree is fitted to…', o: ['The original targets', 'The residuals y − F(x)', 'Random noise', 'The previous tree’s predictions'], a: 1, why: 'Negative gradient.', no: ['Only the first.', null, 'No.', 'No.'] },
      { t: 'num', q: 'F = 10, new tree predicts −4, ν = 0.25. Updated F?', a: 9, tol: 0, why: '10 − 1.' },
      { t: 'num', q: 'AdaBoost weighted error ε = 0.2. α (2 dp)?', a: 0.69, tol: 0.01, why: '½ ln 4 = 0.693.' },
      { t: 'tf', q: 'True or false: in AdaBoost, correctly classified points get larger weights in the next round.', a: false, why: 'Misclassified points get larger weights.' },
      { t: 'mcq', q: 'Training error keeps falling but validation error rises after round 120. You should…', o: ['Add more rounds', 'Use early stopping near round 120', 'Increase the learning rate', 'Use deeper trees'], a: 1, why: 'Overfitting.', no: ['Worse.', null, 'Worse.', 'Worse.'] },
      { t: 'mcq', q: 'Boosting mainly reduces…', o: ['Bias', 'Noise', 'Data size', 'Number of features'], a: 0, why: 'Sequential error correction.', no: [null, 'Irreducible.', 'No.', 'No.'] },
      { t: 'scn', q: 'Lowering ν from 0.3 to 0.03 without changing anything else will most likely…', o: ['Need about 10× more rounds for similar fit', 'Make training faster', 'Remove the need for validation', 'Change the loss function'], a: 0, why: 'Smaller steps.', no: [null, 'Slower.', 'Still needed.', 'No.'] },
      { t: 'fill', q: 'A one-split decision tree is called a decision ____.', a: ['stump'], why: 'Stump.' },
      { t: 'order', q: 'Order one gradient-boosting round.', o: ['Compute residuals of the current model', 'Fit a small tree to the residuals', 'Multiply its output by ν', 'Add it to the model'], why: 'Round.' },
      { t: 'match', q: 'Match.', o: [['Random forest', 'Bootstrap + average'], ['Gradient boosting', 'Fit residuals sequentially'], ['AdaBoost', 'Re-weight examples'], ['Early stopping', 'Pick the best round on validation']], why: 'Ensembles.' },
      { t: 'num', q: 'AdaBoost learner with ε = 0.5. α?', a: 0, tol: 0, why: 'ln 1 = 0: no better than chance, no vote.' }
    ],
    L: { scenario: 'A team’s gradient-boosting model scores 0.99 AUC on training data and 0.81 on validation. They used 2 000 trees, learning rate 0.5, depth 8. Advise.', model: '<p>“That gap is <b>overfitting</b>: boosting keeps fitting residuals, and with a large <b>learning rate</b> and deep trees it soon fits noise. Lower ν to around 0.05, use shallower trees (depth 3–6), add row/column <b>subsampling</b> and leaf regularisation, and turn on <b>early stopping</b> on a validation set so it keeps the best round instead of all 2 000. Compare with a <b>random forest</b> baseline, which reduces variance and is harder to overfit. Report the final score with cross-validation.”</p>', checklist: ['Overfitting diagnosis', 'Lower learning rate', 'Shallower trees', 'Subsampling/regularisation', 'Early stopping', 'Bagging baseline'] },
    M: {
      myths: [['More boosting rounds always help.', 'They eventually overfit.', ''], ['Boosting uses bootstrap samples like bagging.', 'It reweights or fits residuals.', ''], ['Weak learners must be stumps.', 'Small trees in general.', ''], ['A higher learning rate is just faster.', 'It also generalises worse.', ''], ['AdaBoost is robust to label noise.', 'Noisy labels get huge weights.', '']],
      sheet: { def: 'Sequentially add weak learners that fix the current errors: residuals (gradient boosting) or re-weighted examples (AdaBoost).', flow: 'F₀ → residuals → stump → F += ν·h → … → early stop', points: ['rᵢ = yᵢ − F(xᵢ).', 'Small ν + many rounds + early stopping.', 'α = ½ ln((1 − ε)/ε).', 'Wrong × e^α, right × e^−α.', 'Boosting ↓ bias; bagging ↓ variance.'], keywords: ['boosting', 'residual', 'shrinkage', 'AdaBoost', 'early stopping'], formula: 'Fₘ = Fₘ₋₁ + ν hₘ' }
    }
  });
})();
