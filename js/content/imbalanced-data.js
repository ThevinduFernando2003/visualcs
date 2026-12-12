/* VisualCS content — imbalanced classification: accuracy paradox, class weights, random over/under-sampling, SMOTE, threshold moving, precision–recall trade-off and the right metrics (sections A–M). Simulation: js/viz/imbalanced-data.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const r4 = v => Math.round(v * 1e4) / 1e4;
  /** Majority class 0 around (0, 0), minority class 1 around (1.7, 1.3), ratio 10 : 1. */
  function gen(n0, n1, seed) { const g = VCS.rng(seed), P = []; for (let i = 0; i < n0; i++) P.push([r4(g.normal(0, 1)), r4(g.normal(0, 1)), 0]); for (let i = 0; i < n1; i++) P.push([r4(g.normal(1.7, 0.8)), r4(g.normal(1.3, 0.8)), 1]); return P; }
  const train = () => gen(200, 20, 31), test = () => gen(2000, 200, 77);
  const sig = z => 1 / (1 + Math.exp(-z));
  /** Weighted logistic regression by gradient descent: minimise Σ wᵢ·logloss / Σ wᵢ. */
  function logreg(P, w, iters = 3000, lr = 0.5) {
    const W = w || P.map(() => 1), S = W.reduce((a, b) => a + b, 0); let b = [0, 0, 0];
    for (let it = 0; it < iters; it++) {
      const g = [0, 0, 0];
      P.forEach((p, i) => { const e = (sig(b[0] + b[1] * p[0] + b[2] * p[1]) - p[2]) * W[i] / S; g[0] += e; g[1] += e * p[0]; g[2] += e * p[1]; });
      b = b.map((v, j) => v - lr * g[j]);
    }
    return { b: b.map(r4), prob: p => sig(b[0] + b[1] * p[0] + b[2] * p[1]) };
  }
  /** Confusion counts and metrics at threshold t. */
  function metrics(model, P, t = 0.5) {
    let tp = 0, fp = 0, tn = 0, fn = 0;
    P.forEach(p => { const yhat = model.prob(p) >= t ? 1 : 0; if (yhat && p[2]) tp++; else if (yhat) fp++; else if (p[2]) fn++; else tn++; });
    const prec = tp + fp ? tp / (tp + fp) : 0, rec = tp + fn ? tp / (tp + fn) : 0, spec = tn / (tn + fp);
    return { tp, fp, tn, fn, acc: r4((tp + tn) / P.length), prec: r4(prec), rec: r4(rec), f1: r4(prec + rec ? 2 * prec * rec / (prec + rec) : 0), bal: r4((rec + spec) / 2), spec: r4(spec) };
  }
  const majority = { prob: () => 0 };
  /** Random undersampling of the majority class to ratio 1 : k. */
  function undersample(P, k = 1, seed = 5) { const g = VCS.rng(seed), maj = P.filter(p => !p[2]), min = P.filter(p => p[2]); const keep = maj.map(p => [g.next(), p]).sort((a, b) => a[0] - b[0]).slice(0, min.length * k).map(q => q[1]); return { set: [...keep, ...min], dropped: maj.filter(p => !keep.includes(p)) }; }
  /** Random oversampling: duplicate minority points. */
  function oversample(P, seed = 6) { const g = VCS.rng(seed), maj = P.filter(p => !p[2]), min = P.filter(p => p[2]), extra = []; while (min.length + extra.length < maj.length) extra.push(min[Math.floor(g.next() * min.length)]); return { set: [...P, ...extra], extra }; }
  /** SMOTE: new point = x + u·(neighbour − x), neighbour among the k nearest minority points. */
  function smote(P, k = 5, seed = 7) {
    const g = VCS.rng(seed), maj = P.filter(p => !p[2]), min = P.filter(p => p[2]), syn = [];
    while (min.length + syn.length < maj.length) {
      const a = min[Math.floor(g.next() * min.length)], nb = min.filter(q => q !== a).map(q => [Math.hypot(q[0] - a[0], q[1] - a[1]), q]).sort((x, y) => x[0] - y[0]).slice(0, k).map(q => q[1]);
      const b = nb[Math.floor(g.next() * nb.length)], u = g.next(); syn.push([r4(a[0] + u * (b[0] - a[0])), r4(a[1] + u * (b[1] - a[1])), 1, a, b]);
    }
    return { set: [...P, ...syn.map(s => [s[0], s[1], 1])], syn };
  }
  /** Fit every strategy on the training set, evaluate on the test set. */
  function compare() {
    const P = train(), Q = test(), n0 = P.filter(p => !p[2]).length, n1 = P.length - n0;
    const plain = logreg(P), weighted = logreg(P, P.map(p => (p[2] ? P.length / (2 * n1) : P.length / (2 * n0))));
    const U = undersample(P), O = oversample(P), Sm = smote(P);
    const models = { majority, plain, weighted, under: logreg(U.set), over: logreg(O.set), smote: logreg(Sm.set) };
    const out = {}; Object.entries(models).forEach(([k, m]) => { out[k] = metrics(m, Q); });
    return { P, Q, models, res: out, U, O, Sm, n0, n1 };
  }
  /** Precision, recall, F1 over thresholds; ROC and PR points. */
  function sweep(model, Q, steps = 50) {
    const pts = [...Array(steps + 1)].map((_, i) => { const t = i / steps, m = metrics(model, Q, t); return { t: r4(t), prec: m.prec, rec: m.rec, f1: m.f1, fpr: r4(1 - m.spec), tp: m.tp, fp: m.fp }; });
    const best = pts.reduce((a, b) => (b.f1 > a.f1 ? b : a));
    const roc = pts.slice().sort((a, b) => a.fpr - b.fpr || a.rec - b.rec); let auc = 0; for (let i = 1; i < roc.length; i++) auc += (roc[i].fpr - roc[i - 1].fpr) * (roc[i].rec + roc[i - 1].rec) / 2;
    return { pts, best, auc: r4(auc), base: r4(Q.filter(p => p[2]).length / Q.length) };
  }
  VCS.imb = { gen, train, test, logreg, metrics, majority, undersample, oversample, smote, compare, sweep, r4 };

  VCS.defineTopic('imbalanced-data', {
    tagline: 'When only 1 case in 11 is the one you care about, a model that never finds it still scores <b>91% accuracy</b>. Handle imbalance with the right <b>metrics</b> (precision, recall, F1, PR curves), <b>class weights</b>, <b>resampling</b> (under-sampling, over-sampling, <b>SMOTE</b>) and by <b>moving the threshold</b> — and know what each one really changes.',
    A: {
      what: 'A classification problem is imbalanced when one class (usually the interesting one: fraud, disease, churn, defects) is much rarer than the other. Standard learners minimise average loss, so they are pulled towards the majority and may ignore the minority entirely. Remedies act at three levels: data (random under-sampling of the majority, random over-sampling of the minority, SMOTE which creates synthetic minority points by interpolating between a minority point and one of its k nearest minority neighbours), algorithm (class weights that make each minority error cost more, e.g. weight n/(2·n_c)), and decision (moving the probability threshold away from 0.5). Evaluation must use metrics that see the minority: recall (sensitivity), precision, F1, balanced accuracy, and precision–recall curves, rather than accuracy.',
      why: 'Many of the most valuable ML problems are imbalanced. Reporting accuracy hides failure; training without adjustment produces models that miss most positive cases. Knowing that weighting, resampling and threshold moving often shift the same trade-off — rather than creating new information — prevents false hopes and leakage (resampling must happen inside the training folds only).',
      problem: 'Detect a rare class well, measure that honestly, and choose the trade-off between catching positives (recall) and raising false alarms (precision).',
      where: 'Fraud and anomaly detection, medical screening, churn and default prediction, manufacturing defects, intrusion detection, rare-event forecasting, information retrieval.',
      happens: 'Measure the imbalance → pick minority-aware metrics → train a baseline → try class weights / resampling (inside CV) → tune the threshold on validation data to the required recall or precision → report PR-AUC, F1 and the confusion matrix.',
      model: '<b>Finding counterfeit notes:</b> if 1 in 11 notes is fake, a cashier who accepts everything is “91% right” and useless. Training them on a pile with more fakes (resampling), telling them a missed fake costs ten times more (class weights) or making them flag anything slightly suspicious (lower threshold) all make them catch more fakes — at the price of more genuine notes being questioned.',
      outcomes: ['Explain the accuracy paradox.', 'Compute precision, recall, F1 and balanced accuracy.', 'Apply class weights, under-sampling, over-sampling and SMOTE.', 'Explain how SMOTE generates synthetic points.', 'Tune the decision threshold using precision–recall curves.', 'Avoid leakage when resampling.']
    },
    B: {
      title: '220 loan applications, 20 defaults',
      story: 'A lender trains a model on 200 repaid loans and 20 defaults. Predicting “repays” for everyone is 90.9% accurate on new data and catches no defaults at all. A plain logistic regression does better, but at the usual 0.5 threshold it still misses about a third of the defaults, because the model rarely becomes that confident about a rare class. Weighting each default ten times more, under-sampling repaid loans, or synthesising extra defaults with SMOTE all move the decision boundary towards the majority: recall jumps, precision falls. Simply lowering the plain model’s threshold to 0.1 lands almost exactly where class weighting does — recall 0.91, precision 0.45 — without retraining. The lender picks the threshold that meets its policy (“catch at least 75% of defaults”) on validation data, and reports precision, recall and the PR curve rather than accuracy.',
      life: [['💵', 'Spotting counterfeit notes', 'Rare positives.'], ['🩺', 'Rare-disease screening', 'Recall first.'], ['📨', 'Spam that must not hide real mail', 'Precision matters too.'], ['⚖️', 'A heavier penalty for missing', 'Class weights.'], ['🧪', 'Practising on extra hard cases', 'Over-sampling.']],
      tech: [['Recall', 'TP/(TP + FN)', ''], ['Precision', 'TP/(TP + FP)', ''], ['F1', 'Harmonic mean', ''], ['SMOTE', 'Synthetic minority points', ''], ['Threshold', 'Cut on predicted probability', '']],
      map: [['Fakes caught', 'Recall', ''], ['Alarms that were real', 'Precision', ''], ['Strictness', 'Threshold', ''], ['Extra practice fakes', 'Over-sampling / SMOTE', '']],
      reality: 'Resampling changes the class prior the model sees, so its probabilities are no longer calibrated to the real world; re-calibrate or adjust the threshold if probabilities are used for decisions. Collecting more minority examples or better features usually helps more than any rebalancing trick.'
    },
    C: {
      intro: 'Metrics and remedies.',
      math: `<div class="formula">precision = TP/(TP + FP) &nbsp;&nbsp; recall = TP/(TP + FN) &nbsp;&nbsp; F1 = 2PR/(P + R) &nbsp;&nbsp; balanced acc = (recall + specificity)/2</div>
        <div class="formula" style="font-size:1rem">class weight w_c = n / (k · n_c) &nbsp;&nbsp; SMOTE: x_new = x + u·(x_nn − x), u ~ U(0, 1) &nbsp;&nbsp; predict 1 iff p̂ ≥ t</div>`,
      diagram: {
        w: 1100, h: 220, title: 'Where each remedy acts', desc: 'Data-level remedies change the training set (inside each training fold only); algorithm-level remedies change the loss; decision-level remedies change the threshold after training. Evaluation always uses the untouched, imbalanced test data with minority-aware metrics.',
        nodes: [['d', 20, 80, 150, 60, 'Imbalanced data', '10 : 1', 'slate'], ['rs', 220, 10, 230, 56, 'Data level', 'under / over / SMOTE', 'blue'], ['cw', 220, 90, 230, 56, 'Algorithm level', 'class weights', 'purple'], ['m', 510, 80, 150, 60, 'Model', 'p̂(x)', 'slate'], ['th', 220, 165, 230, 50, 'Decision level', 'move threshold t', 'amber'], ['ev', 720, 80, 360, 60, 'Evaluate on untouched test data', 'precision, recall, F1, PR-AUC', 'green']],
        edges: [['d', 'rs', ''], ['d', 'cw', ''], ['rs', 'm', ''], ['cw', 'm', ''], ['m', 'th', ''], ['th', 'ev', ''], ['m', 'ev', '']]
      },
      legend: [['blue', 'Changes data'], ['purple', 'Changes loss'], ['amber', 'Changes decision']]
    },
    D: {
      intro: '220 training points (200 majority, 20 minority) and 2 200 test points with the same 10 : 1 ratio. See the majority-only model’s 91% accuracy, then a plain logistic regression, class weights, SMOTE and under-sampling, a threshold slider with live precision, recall and F1 curves, and a side-by-side comparison.',
      whatif: 'Drag the threshold down from 0.5: recall climbs, precision falls; F1 peaks in between. Compare the weighted model at t = 0.5 with the plain model at a lower threshold — the boundaries look much alike. Watch SMOTE draw a new point on the segment between two minority neighbours.',
      reality: 'Each model is a logistic regression trained by gradient descent on the (weighted / resampled) training data; all metrics are counted on the 2 200 untouched test points.'
    },
    E: [
      ['Accuracy paradox', 'Predict the majority for everyone.', 'Why accuracy misleads.', 'Metrics', 'Imbalanced data', '91% accuracy, 0 recall', 'Baseline.'],
      ['Plain model', 'Logistic regression, threshold 0.5.', 'Starting point.', 'Baseline', 'Training data', 'Boundary, confusion matrix', 'Weights.'],
      ['Class weights', 'Minority errors cost n/(2n₁).', 'Shift the boundary.', 'Algorithm level', 'Weights', 'Higher recall', 'Resample.'],
      ['Resampling and SMOTE', 'Under-sample majority; synthesise minority.', 'Rebalance the data.', 'Data level', 'k neighbours', 'Balanced training set', 'Threshold.'],
      ['Threshold moving', 'Precision/recall/F1 vs t; pick t on validation.', 'Choose the trade-off.', 'Decision level', 't', 'Operating point', 'Compare.'],
      ['Compare honestly', 'Same untouched test set, minority-aware metrics.', 'Pick a strategy.', 'Evaluation', 'All models', 'Table', 'Deploy.']
    ],
    F: [
      { term: 'Class imbalance', alias: ['class imbalance', 'imbalanced data', 'imbalanced dataset', 'rare class', 'minority class', 'majority class', 'skewed classes'], def: 'One class is far more frequent than another.', purpose: 'Recognise when standard training and metrics fail.', how: 'Check class counts and the ratio.', example: '200 repaid vs 20 defaulted loans (10 : 1).', related: 'Base rate', deep: '<p>Imbalance itself is not the problem; overlap plus imbalance is.</p>' },
      { term: 'Accuracy paradox', alias: ['accuracy paradox', 'majority classifier', 'null accuracy', 'baseline accuracy'], def: 'A useless classifier that always predicts the majority can have very high accuracy.', purpose: 'Use minority-aware metrics.', how: 'Compare with the majority baseline.', example: 'Always “repays”: 90.9% accuracy, 0% recall.', related: 'Balanced accuracy', deep: '<p>Report the confusion matrix and the baseline alongside any score.</p>' },
      { term: 'Precision, recall, F1', alias: ['precision', 'recall', 'sensitivity', 'f1 score', 'f score', 'balanced accuracy', 'specificity', 'pr curve', 'pr auc', 'average precision'], def: 'Precision = TP/(TP + FP); recall = TP/(TP + FN); F1 = harmonic mean; PR curve plots them across thresholds.', purpose: 'Measure minority performance.', how: 'From the confusion matrix.', example: 'TP 150, FP 300, FN 50 → P = 0.333, R = 0.75, F1 = 0.462.', related: 'Classification metrics', deep: '<p>ROC-AUC can look good under heavy imbalance; PR-AUC is more informative because its baseline is the positive rate.</p>' },
      { term: 'Class weights', alias: ['class weight', 'class weights', 'cost sensitive learning', 'balanced weights', 'sample weights'], def: 'Multiply each example’s loss by a weight that is larger for the minority, e.g. n/(k·n_c).', purpose: 'Make minority errors count more without changing the data.', how: 'Weighted loss.', example: 'Minority weight 5.5, majority 0.55.', related: 'Cost matrix', deep: '<p>For many models, weighting ≈ over-sampling by the same factor but cheaper.</p>' },
      { term: 'Resampling and SMOTE', alias: ['smote', 'oversampling', 'over sampling', 'undersampling', 'under sampling', 'random oversampling', 'synthetic minority oversampling', 'adasyn', 'tomek links'], def: 'Under-sampling drops majority points; over-sampling duplicates minority points; SMOTE creates synthetic minority points on segments to k nearest minority neighbours.', purpose: 'Balance the training set.', how: 'Only on training folds.', example: 'x = (1.2, 0.8), neighbour (2.0, 1.6), u = 0.5 → (1.6, 1.2).', related: 'Leakage', deep: '<p>Under-sampling discards information; duplicates encourage overfitting; SMOTE can create points in majority regions.</p>' },
      { term: 'Threshold moving', alias: ['threshold', 'decision threshold', 'threshold tuning', 'threshold moving', 'operating point', 'cut off'], def: 'Predict positive when p̂ ≥ t with t chosen for the required trade-off, not fixed at 0.5.', purpose: 'Cheapest remedy; no retraining.', how: 'Pick t on validation data (max F1, or a recall target).', example: 'Lower t from 0.5 to 0.1: recall 0.65 → 0.91, precision 0.70 → 0.45.', related: 'Bayes decision rule', deep: '<p>With costs, the optimal posterior threshold is c_FP/(c_FP + c_FN).</p>' }
    ],
    G: function () {
      const I = VCS.imb, Cm = I.compare(), R = Cm.res, Sw = I.sweep(Cm.models.plain, Cm.Q), s0 = Cm.Sm.syn[0], r = r4;
      const row = (k, name) => `${name.padEnd(14)} acc ${R[k].acc.toFixed(3)}  P ${R[k].prec.toFixed(3)}  R ${R[k].rec.toFixed(3)}  F1 ${R[k].f1.toFixed(3)}`;
      return {
        intro: 'Training: 200 class 0, 20 class 1. Test: 2 000 vs 200. Logistic regression on (x₁, x₂).',
        steps: [
          ['Majority baseline', `<div class="calc">predict 0 always: accuracy ${R.majority.acc}, recall ${R.majority.rec} — the accuracy paradox</div>`],
          ['Plain model (t = 0.5)', `<div class="calc">TP ${R.plain.tp}, FP ${R.plain.fp}, FN ${R.plain.fn}, TN ${R.plain.tn}\nprecision ${R.plain.prec}, recall <span class="hl">${R.plain.rec}</span>, F1 ${R.plain.f1}</div>`],
          ['Class weights', `<div class="calc">w₁ = 220/(2·20) = 5.5, w₀ = 220/(2·200) = 0.55\nrecall ${R.weighted.rec}, precision ${R.weighted.prec}, F1 ${R.weighted.f1}</div>`],
          ['SMOTE', `<div class="calc">first synthetic point: (${s0[3][0]}, ${s0[3][1]}) + u·((${s0[4][0]}, ${s0[4][1]}) − (${s0[3][0]}, ${s0[3][1]})) = (${s0[0]}, ${s0[1]})\n${Cm.Sm.syn.length} synthetic points → 200 : 200; recall ${R.smote.rec}, precision ${R.smote.prec}</div>`],
          ['Threshold moving', `<div class="calc">plain model, best F1 threshold t = ${Sw.best.t}: precision ${Sw.best.prec}, recall ${Sw.best.rec}, F1 <span class="hl">${Sw.best.f1}</span>\nROC-AUC ${Sw.auc} (threshold-free); PR baseline = positive rate ${Sw.base}</div>`],
          ['Comparison (test set)', `<div class="calc">${[['plain', 'plain t=0.5'], ['weighted', 'class weights'], ['under', 'under-sample'], ['over', 'over-sample'], ['smote', 'SMOTE']].map(([k, n]) => row(k, n)).join('\n')}</div>`]
        ],
        result: `<p>Accuracy rewards ignoring the minority (${r(R.majority.acc * 100)}%). Class weights, resampling and SMOTE raise recall from <b>${R.plain.rec}</b> to about <b>${R.weighted.rec}</b> at the cost of precision; tuning the plain model’s threshold reaches a comparable or better F1 (${Sw.best.f1} at t = ${Sw.best.t}) without retraining, and at t = 0.1 it reproduces the weighted model (recall ${I.metrics(Cm.models.plain, Cm.Q, 0.1).rec}).</p>`,
        interpret: 'Most remedies move along the same precision–recall trade-off; pick the operating point the application needs, on validation data, and report minority-aware metrics.',
        tryit: ['TP = 40, FP = 60, FN = 10. Precision, recall, F1?', '<div class="calc">P = 0.4, R = 0.8, F1 = 2·0.32/1.2 = <span class="hl">0.5333</span></div>']
      };
    },
    H: {
      tables: [
        { title: 'Remedies', head: ['Remedy', 'Acts on', 'Pros', 'Cons'], rows: [['Class weights', 'Loss', 'No data change, cheap', 'Probabilities skewed'], ['Random under-sampling', 'Data', 'Fast, small training set', 'Throws away information'], ['Random over-sampling', 'Data', 'Keeps all data', 'Duplicates → overfitting'], ['SMOTE', 'Data', 'New, varied minority points', 'Can invade majority regions; not for categorical-only data'], ['Threshold moving', 'Decision', 'No retraining, any trade-off', 'Needs calibrated scores / validation'], ['More minority data / features', 'Information', 'Real improvement', 'Costly']] },
        { title: 'Metrics under imbalance', head: ['Metric', 'Sees minority?', 'Note'], rows: [['Accuracy', 'Poorly', 'Dominated by majority'], ['Recall', 'Yes', 'Missed positives'], ['Precision', 'Yes', 'False alarms'], ['F1', 'Yes', 'Single number, ignores TN'], ['Balanced accuracy', 'Yes', 'Average of recalls'], ['ROC-AUC', 'Partly', 'Optimistic with many negatives'], ['PR-AUC', 'Yes', 'Baseline = positive rate']] }
      ],
      choose: { options: ['Lower the threshold', 'Class weights / SMOTE', 'Collect more minority data'], questions: [['A trained model already outputs good probabilities; the business wants higher recall tomorrow', [3, 1, 0], [1, 0, 0], 'No retraining needed.'], ['Retraining is cheap and the model ignores the minority completely', [1, 3, 1], [0, 1, 0], 'Change the training signal.'], ['Only 12 positive examples exist and every method overfits them', [0, 1, 3], [0, 0, 1], 'Information is missing.']] }
    },
    I: {
      adv: [['Simple, effective remedies', 'Weights, thresholds.'], ['Better minority detection', 'Higher recall.'], ['Explicit trade-off', 'PR curves.'], ['Works with any classifier', 'Model-agnostic.']],
      dis: [['Precision usually falls', 'More false alarms.'], ['Resampling distorts probabilities', 'Recalibrate.'], ['Easy to leak', 'Resample inside folds only.']],
      lim: [['No new information', 'Except collecting data.'], ['SMOTE in high dimensions', 'Interpolation may be meaningless.'], ['Shifting base rates', 'Thresholds need monitoring.']],
      apps: [['Fraud detection', ''], ['Medical screening', ''], ['Churn and default prediction', ''], ['Defect detection', '']]
    },
    J: {
      defs: [['Accuracy paradox', `High accuracy from ${kw('always predicting the majority')}.`], ['SMOTE', `${kw('Synthetic minority')} points by interpolation to nearest neighbours.`], ['Threshold moving', `Changing the ${kw('probability cut-off')} t.`]],
      two: [['Why is accuracy misleading with a 99 : 1 ratio?', `<p>The ${kw('majority baseline')} already scores 99%.</p>`], ['Why resample only inside training folds?', `<p>Otherwise synthetic/duplicated points ${kw('leak')} into validation.</p>`], ['Effect of lowering the threshold?', `<p>${kw('Recall up, precision down')}.</p>`]],
      five: [['Compute precision, recall, F1 and balanced accuracy from a confusion matrix.', '<p>Formulas in C.</p>'], ['Explain how SMOTE creates a synthetic sample.', '<p>Pick a minority point, a minority neighbour, interpolate.</p>']],
      ten: [['Design an approach to a fraud-detection problem with 0.5% positives: metrics, training remedies, threshold selection and evaluation protocol.', '<p>PR-AUC/recall at precision, class weights or SMOTE inside CV, threshold from costs, untouched test set.</p>']],
      numerical: [['1 000 negatives, 50 positives. Class weight of positives with n/(2·n_c)?', '<div class="calc">1050/100 = <span class="hl">10.5</span></div>'], ['Recall 0.6, specificity 0.9. Balanced accuracy?', '<div class="calc"><span class="hl">0.75</span></div>']],
      marks: '<ul class="mb-0"><li>Metrics: 3.</li><li>Remedies: 3.</li><li>SMOTE/threshold: 2.</li><li>Protocol: 2.</li></ul>',
      keywords: ['imbalance', 'accuracy paradox', 'precision', 'recall', 'F1', 'PR curve', 'class weights', 'under-sampling', 'SMOTE', 'threshold']
    },
    K: [
      { t: 'num', q: '950 negatives, 50 positives. Accuracy of always predicting negative?', a: 0.95, tol: 0.001, why: '950/1000.' },
      { t: 'mcq', q: 'Which metric is most misleading under heavy imbalance?', o: ['Recall', 'Precision', 'Accuracy', 'F1'], a: 2, why: 'Dominated by the majority.', no: ['Focuses on positives.', 'Focuses on positives.', null, 'Focuses on positives.'] },
      { t: 'num', q: 'TP 30, FN 20. Recall?', a: 0.6, tol: 0.001, why: '30/50.' },
      { t: 'tf', q: 'True or false: SMOTE should be applied before splitting data into training and test sets.', a: false, why: 'Leakage; apply to training folds only.' },
      { t: 'mcq', q: 'SMOTE creates a new sample by…', o: ['Duplicating a minority point', 'Interpolating between a minority point and a minority neighbour', 'Removing majority points', 'Adding Gaussian noise to majority points'], a: 1, why: 'Definition.', no: ['Random over-sampling.', null, 'Under-sampling.', 'No.'] },
      { t: 'scn', q: 'Lowering the threshold from 0.5 to 0.2 will typically…', o: ['Raise precision and recall', 'Raise recall, lower precision', 'Lower recall, raise precision', 'Change nothing'], a: 1, why: 'More positives predicted.', no: ['Trade-off.', null, 'Opposite.', 'It changes.'] },
      { t: 'num', q: 'Precision 0.5, recall 0.8. F1 (3 dp)?', a: 0.615, tol: 0.002, why: '0.8/1.3.' },
      { t: 'fill', q: 'Giving minority errors a larger loss multiplier is called class ____.', a: ['weights', 'weighting'], why: 'Class weights.' },
      { t: 'order', q: 'Order a sound workflow for an imbalanced problem.', o: ['Split off an untouched test set', 'Resample / weight inside training folds', 'Choose the threshold on validation data', 'Report precision, recall and PR-AUC on the test set'], why: 'No leakage.' },
      { t: 'match', q: 'Match.', o: [['Under-sampling', 'Drops majority points'], ['Over-sampling', 'Duplicates minority points'], ['SMOTE', 'Interpolates new minority points'], ['Class weights', 'Changes the loss, not the data']], why: 'Remedies.' },
      { t: 'mcq', q: 'For a 1% positive rate, the baseline of a precision–recall curve (random classifier) is at precision…', o: ['0.5', '0.01', '0.99', '1'], a: 1, why: 'Positive rate.', no: ['ROC diagonal idea.', null, 'No.', 'No.'] }
    ],
    L: { scenario: 'A hospital model for a rare complication (2% of patients) reports 98% accuracy, and clinicians say it never raises an alert. Diagnose and propose a fix.', model: '<p>“98% is the <b>accuracy paradox</b> — predicting ‘no complication’ for everyone scores the same. We should report <b>recall</b>, <b>precision</b> and the <b>PR curve</b>. To make the model notice the minority, retrain with <b>class weights</b> (or <b>SMOTE</b> applied only inside the training folds), and choose the <b>threshold</b> on validation data to meet the clinical target, say 80% recall, accepting more false alarms that a nurse can review. Keep the test set untouched, and re-check calibration because resampling distorts probabilities.”</p>', checklist: ['Accuracy paradox', 'Recall/precision/PR curve', 'Class weights or SMOTE', 'Inside training folds', 'Threshold from target', 'Calibration'] },
    M: {
      myths: [['High accuracy means a good model.', 'Not with imbalance.', ''], ['SMOTE adds new information.', 'It interpolates existing points.', ''], ['Always balance to 50 : 50.', 'Often a milder ratio or threshold works better.', ''], ['Resample the whole dataset first.', 'Leakage.', ''], ['ROC-AUC tells the whole story.', 'Check PR-AUC.', '']],
      sheet: { def: 'Measure the minority, then rebalance (weights, resampling, SMOTE) or move the threshold — all inside training/validation only.', flow: 'baseline → metrics → weights / resample → threshold → untouched test', points: ['Accuracy paradox.', 'P = TP/(TP+FP), R = TP/(TP+FN).', 'w_c = n/(k·n_c).', 'SMOTE: x + u(x_nn − x).', 'Lower t → recall ↑, precision ↓.'], keywords: ['imbalance', 'recall', 'SMOTE', 'class weights', 'threshold'], formula: 'F1 = 2PR/(P + R)' }
    }
  });
})();
