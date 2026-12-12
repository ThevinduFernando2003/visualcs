/* VisualCS content — ML experiments: train/validation/test splits, hold-out variance, k-fold cross-validation, model selection with the one-standard-error rule, stratification, and paired comparison of two models (sections A–M). Simulation: js/viz/cross-validation.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const ML = VCS.ml;
  const r4 = v => Math.round(v * 1e4) / 1e4;
  /** Development data (noisy sine) with a locked test set. */
  function setup(n = 40, seed = 3, noise = 0.3, test = 0.25) {
    const D = ML.makeData(n, seed, noise), idx = ML.shuffle(n, seed + 11), nt = Math.round(n * test);
    const te = idx.slice(0, nt), tr = idx.slice(nt);
    return { ...D, noise, test: te, train: tr, tx: tr.map(i => D.xs[i]), ty: tr.map(i => D.ys[i]), ex: te.map(i => D.xs[i]), ey: te.map(i => D.ys[i]) };
  }
  const fitter = d => (x, y) => ML.polyFit(x, y, d);
  /** Several random 70/30 hold-out splits of the training data: one score each. */
  function holdout(S, d = 3, splits = 8) {
    return [...Array(splits)].map((_, s) => { const sh = ML.shuffle(S.tx.length, s + 1), cut = Math.round(S.tx.length * 0.7), a = sh.slice(0, cut), b = sh.slice(cut), f = ML.polyFit(a.map(i => S.tx[i]), a.map(i => S.ty[i]), d); return r4(ML.mse(f.predict, b.map(i => S.tx[i]), b.map(i => S.ty[i]))); });
  }
  const kfold = (S, d, k = 5, seed = 1) => ML.crossVal(S.tx, S.ty, k, fitter(d), seed);
  /** Train error and CV error for degrees 1..maxD; best and one-standard-error choice. */
  function select(S, k = 5, maxD = 10, seed = 1) {
    const rows = [...Array(maxD)].map((_, j) => { const d = j + 1, cv = kfold(S, d, k, seed), f = ML.polyFit(S.tx, S.ty, d); return { d, train: r4(ML.mse(f.predict, S.tx, S.ty)), cv: r4(cv.mean), se: r4(cv.se) }; });
    const best = rows.reduce((a, b) => (b.cv < a.cv ? b : a)), oneSE = rows.find(r => r.cv <= best.cv + best.se);
    return { rows, best: best.d, oneSE: oneSE.d };
  }
  /** Refit the chosen degree on all training data; score once on the locked test set and against the true curve. */
  function final(S, d) {
    const f = ML.polyFit(S.tx, S.ty, d), grid = [...Array(401)].map((_, i) => i / 400);
    const trueErr = ML.mean(grid.map(x => (f.predict(x) - ML.truth(x)) ** 2)) + S.noise ** 2;
    return { f, train: r4(ML.mse(f.predict, S.tx, S.ty)), test: r4(ML.mse(f.predict, S.ex, S.ey)), trueErr: r4(trueErr) };
  }
  /** Paired comparison on the same folds: per-fold differences and a t-test (k − 1 df). */
  function paired(S, dA, dB, k = 10, seed = 1) {
    const A = kfold(S, dA, k, seed), B = kfold(S, dB, k, seed), diff = A.scores.map((a, i) => B.scores[i] - a);
    const m = ML.mean(diff), s = ML.sd(diff), t = m / (s / Math.sqrt(k)), p = 2 * (1 - VCS.dist.t.cdf(Math.abs(t), k - 1));
    return { A: A.scores.map(r4), B: B.scores.map(r4), diff: diff.map(r4), mean: r4(m), sd: r4(s), t: r4(t), p: r4(p), wins: diff.filter(x => x > 0).length };
  }
  /** Positives per fold: plain shuffled folds vs stratified folds. */
  const LABELS = [0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1];
  function strat(k = 4, seed = 2) {
    const count = F => F.map(f => f.filter(i => LABELS[i] === 1).length);
    return { plain: count(ML.folds(LABELS.length, k, seed)), strat: count(ML.stratified(LABELS, k, seed)) };
  }
  VCS.cv = { setup, holdout, kfold, select, final, paired, strat, LABELS, r4 };

  VCS.defineTopic('cross-validation', {
    tagline: 'A model is only as good as its score on data it has <b>never seen</b>. Lock away a <b>test set</b>, choose models with <b>k-fold cross-validation</b> on the rest, compare candidates on the <b>same folds</b>, and touch the test set exactly once. Every step of a fair ML experiment, animated.',
    A: {
      what: 'An ML experiment estimates how well a model will do on new data from the same source. The data are split into a training part (to fit and tune) and a test part that is locked away. Within the training part, k-fold cross-validation (CV) splits the data into k folds; each fold takes one turn as the validation set while the model is trained on the other k − 1, giving k scores whose mean estimates the generalisation error and whose standard error shows its uncertainty. Hyperparameters (a polynomial degree, a tree depth, k in kNN, a regularisation strength) are chosen by CV, the final model is refitted on all training data, and only then is it scored once on the test set.',
      why: 'Training error always falls as models get more flexible, so it cannot choose between them. A single hold-out split is noisy: on small data a lucky split can make a poor model look good. Reusing the test set for decisions leaks information and makes the reported score optimistic. CV uses every point for both training and validation, gives an error bar, and lets two models be compared fairly with a paired test.',
      problem: 'Estimate the future error of a model honestly and choose between models or settings without fooling yourself.',
      where: 'Every ML project: hyperparameter tuning (grid/random search), feature selection, comparing algorithms, Kaggle-style leaderboards, clinical prediction models, A/B decisions about models.',
      happens: 'Split off a test set → k-fold CV on the training data for each candidate → pick the best (or simplest within one standard error) → refit on all training data → score once on the test set → compare models on identical folds with a paired test.',
      model: '<b>Mock exams before the final:</b> a student who practises only on the questions they will be marked on learns the answers, not the subject. Practise on past papers (training), test yourself on a few papers you have not seen (validation, rotated k times), and sit the real exam (test set) once.',
      outcomes: ['Explain train, validation and test sets and data leakage.', 'Show why a single hold-out estimate is noisy.', 'Run k-fold CV and report mean ± standard error.', 'Choose a hyperparameter with CV and the one-SE rule.', 'Use stratified folds for imbalanced classes.', 'Compare two models with a paired t-test on the same folds.']
    },
    B: {
      title: 'Choosing how flexible a curve should be',
      story: 'A team has 40 measurements of a wavy signal plus noise. They put 10 aside and do not look at them. On the other 30 they try straight lines up to degree-10 polynomials. The training error keeps falling — degree 10 almost passes through every point — but 5-fold CV tells a different story: the error is lowest at degree 3 and explodes from degree 6 on, because high-degree curves swing wildly between and beyond the points they were fitted to. They refit degree 3 on all 30 points and score it once on the 10 locked points: the test error (0.067) is even lower than the CV estimate (0.157) — a reminder that a 10-point test set is itself noisy, so its score should be reported with that caveat. When a colleague proposes degree 5 instead, they compare both on the same ten folds and find no significant difference — so they keep the simpler model.',
      life: [['📝', 'Mock exams', 'Validation folds.'], ['🔒', 'Sealed final exam', 'Test set touched once.'], ['🎲', 'One lucky practice paper', 'Noisy hold-out.'], ['🔄', 'Rotating who marks whom', 'k-fold rotation.'], ['⚖️', 'Same exam for both students', 'Paired comparison.']],
      tech: [['Training set', 'Fit and tune', ''], ['Validation fold', 'Score during tuning', ''], ['Test set', 'Final, once', ''], ['CV mean ± SE', 'Estimate and uncertainty', ''], ['One-SE rule', 'Prefer simpler', '']],
      map: [['Practice papers', 'Training data', ''], ['Self-tests', 'Validation folds', ''], ['Final exam', 'Test set', ''], ['Learning the answers', 'Overfitting / leakage', '']],
      reality: 'With large datasets a single validation split is often enough; CV matters most when data are small or expensive. Time series need forward-chaining splits (train on the past, validate on the future), and grouped data (several rows per patient) need group k-fold so that one patient never appears on both sides.'
    },
    C: {
      intro: 'The experiment protocol.',
      math: `<div class="formula">CV(k) = (1/k) Σᵢ MSEᵢ &nbsp;&nbsp; SE = sd(MSE₁…MSEₖ)/√k &nbsp;&nbsp; one-SE rule: simplest model with CV ≤ CV_min + SE_min</div>
        <div class="formula" style="font-size:1rem">paired test: dᵢ = errorᴮᵢ − errorᴬᵢ, &nbsp; t = d̄ / (s_d/√k), &nbsp; df = k − 1</div>`,
      diagram: {
        w: 1100, h: 230, title: 'A leak-free experiment', desc: 'The test set is split off first and never used for any decision. All fitting, scaling, feature selection and tuning happen inside the cross-validation loop on the training data. The chosen model is refitted on all training data and evaluated once.',
        nodes: [['all', 20, 85, 130, 60, 'All data', 'n rows', 'slate'], ['test', 200, 165, 150, 54, 'Test set', 'locked away', 'red'], ['train', 200, 20, 150, 56, 'Training set', 'fit + tune here', 'blue'], ['cv', 400, 20, 190, 56, 'k-fold CV', 'k fits per candidate', 'purple'], ['pick', 640, 20, 180, 56, 'Pick setting', 'min CV / one-SE', 'green'], ['refit', 640, 120, 180, 56, 'Refit on all train', 'final model', 'green'], ['score', 870, 140, 200, 60, 'Score once on test', 'report this', 'amber']],
        edges: [['all', 'train', '75%'], ['all', 'test', '25%'], ['train', 'cv', ''], ['cv', 'pick', ''], ['pick', 'refit', ''], ['refit', 'score', ''], ['test', 'score', 'once']]
      },
      legend: [['purple', 'Tuning loop'], ['red', 'Never used for decisions']]
    },
    D: {
      intro: 'Forty noisy points from a sine wave. Watch the locked test set get split off, see how much a single hold-out score jumps between random splits, then watch k-fold CV rotate the validation fold and build its error bar. CV then picks a polynomial degree, the final model is scored once, and two models are compared fold by fold.',
      whatif: 'Raise the noise: CV favours simpler curves. Use k = 2 versus k = 10: fewer folds train on less data and give a more pessimistic estimate. Change the degree in the k-fold step to 9 and watch single folds explode — the fitted curve swings wildly near the edges of the training range.',
      reality: 'Every number is a real least-squares fit (normal equations solved by Gaussian elimination) on seeded data; the “true error” in the final step is computed against the known sine curve, which is only possible in a simulation.'
    },
    E: [
      ['Lock a test set', 'Shuffle, split off 25%, do not look at it.', 'Honest final score.', 'Protocol', 'All data', 'Train / test', 'Hold-out.'],
      ['Single hold-out', 'Split train 70/30 several ways.', 'See the variance.', 'Estimation', 'Train', 'Spread of scores', 'k-fold.'],
      ['k-fold rotation', 'Each fold validates once; average the k scores.', 'Stable estimate + SE.', 'Resampling', 'k', 'Mean ± SE', 'Select.'],
      ['Model selection', 'CV error for every candidate; min or one-SE.', 'Choose complexity.', 'Tuning', 'Degrees 1–10', 'Chosen degree', 'Refit.'],
      ['Final test', 'Refit on all training data; score once.', 'Report.', 'Evaluation', 'Chosen model', 'Test error', 'Compare.'],
      ['Compare models', 'Same folds, per-fold differences, paired t-test; stratify classes.', 'Fair decisions.', 'Statistics', 'Two models', 't, p', 'Ship.']
    ],
    F: [
      { term: 'Train / validation / test split', alias: ['train test split', 'validation set', 'test set', 'hold out', 'holdout', 'development set', 'dev set'], def: 'Training data fit the model, validation data guide choices, the test set is used once for the final estimate.', purpose: 'Unbiased final score.', how: 'Split before any analysis.', example: '40 rows → 30 train/validate, 10 test.', related: 'Data leakage', deep: '<p>Typical splits: 60/20/20 or 80/20 with CV inside the 80.</p>' },
      { term: 'k-fold cross-validation', alias: ['k fold', 'cross validation', 'cv', 'cross-validation', 'leave one out', 'loocv', 'repeated cross validation'], def: 'Split training data into k folds; train on k − 1, validate on the remaining one; repeat k times and average.', purpose: 'Use all data for both roles; get an error bar.', how: 'Mean and standard error of the k scores.', example: '5-fold, degree 3: CV MSE ≈ 0.157 ± 0.035.', related: 'Bootstrap', deep: '<p>Small k: pessimistic (less training data); LOOCV (k = n): nearly unbiased but high variance and costly.</p>' },
      { term: 'Model selection and the one-SE rule', alias: ['hyperparameter tuning', 'grid search', 'model selection', 'one standard error rule', '1se rule', 'random search'], def: 'Pick the setting with the lowest CV error, or the simplest setting within one standard error of it.', purpose: 'Avoid chasing noise.', how: 'Plot CV ± SE against complexity.', example: 'Lowest CV at degree 3; nothing simpler is within one SE.', related: 'Bias–variance', deep: '<p>The CV score of the winner is optimistic (it won partly by luck); nested CV removes this bias.</p>' },
      { term: 'Data leakage', alias: ['data leakage', 'leakage', 'target leakage', 'train test contamination', 'nested cross validation', 'preprocessing leakage'], def: 'Information from validation/test data influences training (scaling, feature selection, tuning on the test set, duplicates, future data).', purpose: 'Recognise optimistic scores.', how: 'Put every data-dependent step inside the CV loop (pipelines).', example: 'Standardising with the mean of all data before splitting.', related: 'Pipelines', deep: '<p>Nested CV: an outer loop estimates error, an inner loop tunes.</p>' },
      { term: 'Stratified and grouped folds', alias: ['stratified k fold', 'stratification', 'group k fold', 'time series split', 'forward chaining'], def: 'Stratified folds keep class proportions; grouped folds keep all rows of one entity together; time-series splits validate on later data only.', purpose: 'Folds that resemble deployment.', how: 'Deal each class round-robin into folds.', example: '4 positives in 20 → one per fold, instead of 0–2.', related: 'Imbalanced data', deep: '<p>A fold with no positives cannot measure recall at all.</p>' },
      { term: 'Paired comparison of models', alias: ['paired t test', 'compare classifiers', 'statistical significance', '5x2 cv', 'mcnemar test', 'corrected resampled t test'], def: 'Score both models on identical folds and test the mean per-fold difference.', purpose: 'Decide if a difference is real.', how: 't = d̄/(s_d/√k), df k − 1.', example: 'Degree 5 vs 3 over 10 folds: not significant → keep 3.', related: 'Hypothesis testing', deep: '<p>Fold scores share training data, so the plain t-test is optimistic; Nadeau–Bengio’s correction or 5×2 CV are safer.</p>' }
    ],
    G: function () {
      const W = VCS.cv, S = W.setup(), H = W.holdout(S), K = W.kfold(S, 3), Sel = W.select(S), F = W.final(S, Sel.best), P = W.paired(S, 3, 5), St = W.strat(), r = W.r4;
      const row = d => Sel.rows[d - 1];
      return {
        intro: '40 points y = sin(2πx) + noise (σ = 0.3); 10 locked as test; polynomial models of degree 1–10.',
        steps: [
          ['Hold-out variance', `<div class="calc">8 random 70/30 splits, degree 3: MSE = ${H.join(', ')}\nrange ${r(Math.min(...H))} … ${r(Math.max(...H))} — one split is not reliable</div>`],
          ['5-fold CV, degree 3', `<div class="calc">fold MSEs ${K.scores.map(r).join(', ')}\nmean <span class="hl">${r(K.mean)}</span>, SE ${r(K.se)}</div>`],
          ['Training vs CV error', `<div class="calc">degree 1: train ${row(1).train}, CV ${row(1).cv}\ndegree 3: train ${row(3).train}, CV ${row(3).cv}\ndegree 9: train ${row(9).train}, CV ${row(9).cv}</div>`],
          ['Choose', `<div class="calc">lowest CV at degree <span class="hl">${Sel.best}</span>; one-SE rule → degree ${Sel.oneSE}</div>`],
          ['Final test', `<div class="calc">refit degree ${Sel.best} on 30 points: train ${F.train}, test (10 locked points) ${F.test}, true error ${F.trueErr}</div>`],
          ['Paired comparison', `<div class="calc">10 folds, degree 5 − degree 3: mean diff ${P.mean}, sd ${P.sd}\nt = ${P.t}, p = <span class="hl">${P.p}</span>; stratified positives per fold ${St.strat.join(', ')} vs plain ${St.plain.join(', ')}</div>`]
        ],
        result: `<p>CV picks degree <b>${Sel.best}</b> (CV MSE ${row(Sel.best).cv} ± ${row(Sel.best).se}); its one-time test error is <b>${F.test}</b>. Degree 5 is not significantly different (p = ${P.p}), so the simpler model stays.</p>`,
        interpret: 'Training error chooses the most complex model; cross-validation chooses the one that generalises. The test set confirms the choice — it does not make it.',
        tryit: ['k = 5 folds, fold MSEs 0.2, 0.3, 0.1, 0.2, 0.2. CV estimate and SE?', '<div class="calc">mean 0.2, sd 0.0707 → SE = 0.0707/√5 = <span class="hl">0.0316</span></div>']
      };
    },
    H: {
      tables: [
        { title: 'Validation strategies', head: ['Method', 'Fits', 'Bias', 'Variance', 'Use when'], rows: [['Hold-out', '1', 'Pessimistic', 'High', 'Lots of data'], ['k-fold (5–10)', 'k', 'Small', 'Moderate', 'Default'], ['LOOCV', 'n', 'Very small', 'High', 'Tiny data, cheap models'], ['Repeated k-fold', 'r·k', 'Small', 'Lower', 'Stable comparisons'], ['Nested CV', 'k_out·k_in', 'Unbiased', 'Moderate', 'Tuning + honest estimate'], ['Time-series split', 'k', '—', '—', 'Temporal data']] },
        { title: 'Common leaks', head: ['Leak', 'Fix'], rows: [['Scaling/imputing on all data', 'Fit scaler inside each fold (pipeline)'], ['Feature selection before CV', 'Select inside the loop'], ['Tuning on the test set', 'Tune with CV, test once'], ['Same patient in train and test', 'Group k-fold'], ['Future data in training', 'Forward-chaining split']] }
      ],
      choose: { options: ['Hold-out', 'k-fold CV', 'Time-series split'], questions: [['2 million labelled images', [3, 1, 0], [1, 0, 0], 'One large validation set is precise and cheap.'], ['300 patient records, choose a regularisation strength', [0, 3, 0], [0, 1, 0], 'k-fold.'], ['Forecast next month’s sales from 5 years of history', [0, 0, 3], [0, 0, 1], 'Never validate on the past.']] }
    },
    I: {
      adv: [['Uses every row for training and validation', 'Efficient.'], ['Gives an error bar', 'Mean ± SE.'], ['Model-agnostic', 'Any learner.'], ['Supports fair comparisons', 'Same folds.']],
      dis: [['k times the compute', 'k fits per candidate.'], ['Fold scores are correlated', 'Naive t-tests overconfident.'], ['Winner’s score is optimistic', 'Selection bias.']],
      lim: [['Assumes i.i.d. rows', 'Breaks for time/groups.'], ['Distribution shift', 'CV cannot predict a changed world.'], ['Small test sets', 'Wide uncertainty.']],
      apps: [['Hyperparameter search', ''], ['Feature selection', ''], ['Algorithm benchmarking', ''], ['Clinical model validation', '']]
    },
    J: {
      defs: [['k-fold CV', `Each of ${kw('k folds')} validates once; average the scores.`], ['Test set', `Data used ${kw('once')}, for the final estimate only.`], ['Data leakage', `${kw('Validation/test information')} reaching training.`]],
      two: [['Why not choose the model with the lowest training error?', `<p>Training error ${kw('always decreases')} with complexity.</p>`], ['Why stratify folds?', `<p>To keep ${kw('class proportions')} in each fold.</p>`], ['What does the one-SE rule do?', `<p>Picks the ${kw('simplest')} model within one SE of the best.</p>`]],
      five: [['Describe a leak-free experimental protocol for tuning and evaluating a classifier.', '<p>Section C diagram.</p>'], ['Compare hold-out, k-fold and LOOCV.', '<p>Bias, variance, cost table in H.</p>']],
      ten: [['Design an experiment to compare two learning algorithms on a small dataset, including tuning, error estimation and a significance test; discuss pitfalls.', '<p>Nested CV, identical folds, paired/corrected t-test, stratification, leakage.</p>']],
      numerical: [['n = 200, k = 5: rows used for training in each fit?', '<div class="calc"><span class="hl">160</span></div>'], ['Paired differences over 5 folds: mean 0.02, sd 0.01. t?', '<div class="calc">0.02/(0.01/√5) = <span class="hl">4.47</span></div>']],
      marks: '<ul class="mb-0"><li>Protocol: 3.</li><li>CV mechanics: 3.</li><li>Selection/leakage: 2.</li><li>Comparison: 2.</li></ul>',
      keywords: ['training set', 'validation', 'test set', 'k-fold', 'LOOCV', 'stratified', 'one-SE rule', 'leakage', 'nested CV', 'paired t-test']
    },
    K: [
      { t: 'mcq', q: 'In 5-fold CV, how many models are trained for one setting?', o: ['1', '4', '5', '10'], a: 2, why: 'One per fold.', no: ['Hold-out.', 'No.', null, 'No.'] },
      { t: 'tf', q: 'True or false: the test set may be used to pick the best hyperparameter as long as it is only used once per setting.', a: false, why: 'Any decision based on the test set leaks.' },
      { t: 'num', q: 'n = 100, 10-fold CV. Rows in each validation fold?', a: 10, tol: 0, why: '100/10.' },
      { t: 'mcq', q: 'As polynomial degree rises, training error usually…', o: ['Falls (or stays)', 'Rises', 'Is U-shaped', 'Is constant'], a: 0, why: 'More flexibility.', no: [null, 'Validation error eventually rises.', 'That is CV error.', 'No.'] },
      { t: 'num', q: 'Fold MSEs 0.4, 0.2, 0.3, 0.3. CV estimate?', a: 0.3, tol: 0.001, why: 'Mean.' },
      { t: 'scn', q: 'You standardise all features using the mean and SD of the whole dataset, then run CV. Problem?', o: ['None', 'Leakage: validation folds influenced the scaling', 'CV becomes slower', 'Classes become imbalanced'], a: 1, why: 'Fit the scaler inside each fold.', no: ['There is one.', null, 'Not the issue.', 'Unrelated.'] },
      { t: 'mcq', q: 'Best choice for predicting next week from daily data?', o: ['Shuffled k-fold', 'Forward-chaining time-series split', 'LOOCV', 'Stratified k-fold'], a: 1, why: 'Validate on the future only.', no: ['Leaks the future.', null, 'Leaks the future.', 'Ignores time.'] },
      { t: 'fill', q: 'Picking the simplest model within one standard error of the best is the one-____ rule.', a: ['se', 'standard error', 'standard-error'], why: 'One-SE rule.' },
      { t: 'order', q: 'Order a leak-free experiment.', o: ['Split off a test set', 'Cross-validate candidates on the training set', 'Refit the chosen model on all training data', 'Score once on the test set'], why: 'Protocol.' },
      { t: 'match', q: 'Match.', o: [['Stratified k-fold', 'Imbalanced classes'], ['Group k-fold', 'Several rows per patient'], ['Nested CV', 'Tune and estimate honestly'], ['LOOCV', 'k = n']], why: 'Variants.' },
      { t: 'num', q: 'Paired differences over 4 folds: mean 0.05, sd 0.02. t statistic?', a: 5, tol: 0.01, why: '0.05/(0.02/2).' }
    ],
    L: { scenario: 'A teammate reports 98% accuracy for a new model; they tuned 200 settings and kept the one with the best test score. Respond.', model: '<p>“That 98% is <b>optimistic</b>: with 200 tries, the best test score is partly <b>luck</b>, and the test set has been used to <b>choose</b> the model — that is <b>leakage</b>. Let’s tune with <b>k-fold cross-validation</b> on the training data only (stratified, since classes are unbalanced), pick the best setting or the simplest within <b>one standard error</b>, refit, and score the <b>locked test set once</b>. If we want an honest estimate of the whole tuning procedure, use <b>nested CV</b>. And to claim it beats the old model, compare both on the <b>same folds</b> with a paired test.”</p>', checklist: ['Selection bias', 'Leakage', 'CV for tuning', 'Test once', 'Nested CV', 'Paired comparison'] },
    M: {
      myths: [['Low training error means a good model.', 'Overfitting.', ''], ['The test set is for tuning.', 'Only for the final score.', ''], ['More folds is always better.', 'Variance and cost rise.', ''], ['A 0.5% better CV score is a real improvement.', 'Check SE/paired test.', ''], ['Shuffle time series like any data.', 'Leaks the future.', '']],
      sheet: { def: 'Lock a test set; tune with k-fold CV (mean ± SE); refit; test once; compare on the same folds.', flow: 'split → CV per candidate → min / one-SE → refit → test once', points: ['CV = mean of k fold scores.', 'SE = sd/√k.', 'One-SE rule → simpler.', 'Stratify / group / time-split.', 'All preprocessing inside the loop.'], keywords: ['k-fold', 'test set', 'leakage', 'one-SE', 'paired t-test'], formula: 't = d̄/(s_d/√k)' }
    }
  });
})();
