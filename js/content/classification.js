/* VisualCS content — Classification & evaluation (sections A–M). Simulation: js/viz/classification.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  /** Metric helpers shared by worked example and simulation. */
  VCS.cls = {
    confusion(y, p, t) { let TP = 0, FP = 0, FN = 0, TN = 0; y.forEach((yi, i) => { const h = p[i] >= t ? 1 : 0; if (h && yi) TP++; else if (h && !yi) FP++; else if (!h && yi) FN++; else TN++; }); return { TP, FP, FN, TN }; },
    metrics(c) { const n = c.TP + c.FP + c.FN + c.TN; const prec = c.TP + c.FP ? c.TP / (c.TP + c.FP) : 0, rec = c.TP + c.FN ? c.TP / (c.TP + c.FN) : 0; return { acc: (c.TP + c.TN) / n, prec, rec, f1: prec + rec ? (2 * prec * rec) / (prec + rec) : 0, spec: c.TN + c.FP ? c.TN / (c.TN + c.FP) : 0, fpr: c.TN + c.FP ? c.FP / (c.TN + c.FP) : 0 }; },
    roc(y, p) {
      const ts = [Infinity, ...Array.from(new Set(p)).sort((a, b) => b - a), -Infinity];
      const pts = ts.map(t => { const m = VCS.cls.metrics(VCS.cls.confusion(y, p, t)); return [m.fpr, m.rec, t]; });
      let auc = 0; for (let i = 1; i < pts.length; i++) auc += (pts[i][0] - pts[i - 1][0]) * (pts[i][1] + pts[i - 1][1]) / 2;
      return { pts, auc };
    },
    example: { y: [1, 1, 1, 1, 0, 1, 0, 0, 0, 0], p: [0.95, 0.85, 0.80, 0.70, 0.65, 0.45, 0.40, 0.30, 0.20, 0.10] }
  };

  VCS.defineTopic('classification', {
    tagline: 'Learn from labelled examples to assign <b>categories</b> to new items — then measure honestly with a <b>held-out test set</b>, a <b>confusion matrix</b>, precision, recall and ROC.',
    A: {
      what: 'Classification is <b>supervised learning that predicts a discrete label</b> (spam / not spam, disease / healthy, digit 0–9) from input features, using a model trained on examples whose labels are known.',
      why: 'Many decisions are categorical and must be made at scale: filtering billions of emails, screening medical images, approving loans. Hand-written rules break down; learning from labelled history generalises better.',
      problem: 'Assign the correct class to unseen items and quantify how often — and how — the model is wrong, because different mistakes have different costs.',
      where: 'Gmail spam filtering, bank fraud and credit decisions, medical diagnosis support, image recognition (photos, number plates), sentiment analysis of reviews.',
      happens: 'Data is split into training and test sets; a model learns a decision rule from the training set; it scores test items; scores are thresholded into classes; a confusion matrix compares predictions with truth.',
      model: '<b>A trainee doctor.</b> They study many labelled cases (training), then are examined on new patients they have never seen (testing). We count not only how often they are right, but which mistakes they make.',
      outcomes: ['Explain the supervised classification workflow and why a test set must be held out.', 'Build a confusion matrix and compute accuracy, precision, recall, F1 and specificity.', 'Explain the precision–recall trade-off as the threshold moves.', 'Read an ROC curve and interpret AUC.', 'Recognise overfitting and class-imbalance traps.']
    },
    B: {
      title: 'Airport security screening',
      story: 'A scanner gives every bag a “suspicion score”. Officers choose a threshold: bags above it are opened. A low threshold opens many innocent bags (false positives) but misses almost no dangerous ones (few false negatives). A high threshold is fast but lets dangerous bags through. The right threshold depends on which mistake is worse.',
      life: [['🧳', 'Bags', 'Items to classify.'], ['📟', 'Suspicion score', 'Model output (probability).'], ['🚧', 'Threshold', 'Decision cut-off.'], ['🙅', 'Innocent bag opened', 'False positive.'], ['⚠️', 'Dangerous bag missed', 'False negative.']],
      tech: [['🏷️', 'Labels', 'Known classes for training data.'], ['🧪', 'Train/test split', 'Learn on one part, evaluate on unseen part.'], ['🧮', 'Confusion matrix', 'TP, FP, FN, TN.'], ['🎯', 'Precision / recall', 'Quality vs coverage of positive predictions.'], ['📈', 'ROC / AUC', 'Performance across all thresholds.']],
      map: [['Officers’ experience', 'Training data', 'The model only knows patterns present in its training data — new threat types are missed.'], ['Threshold choice', 'Decision threshold', 'Chosen after training based on costs; not learned by the model.'], ['Dangerous bag missed', 'False negative', 'In medicine, FNs are often far costlier than FPs; in spam filtering, FPs (lost real mail) may be worse.']],
      reality: 'Accuracy alone is misleading with imbalanced classes: if 1% of bags are dangerous, a scanner that never alarms is 99% accurate and completely useless.'
    },
    C: {
      intro: 'The workflow and the confusion matrix every metric comes from.',
      math: `<div class="table-wrap" style="max-width:520px"><table><thead><tr><th></th><th>Predicted positive</th><th>Predicted negative</th></tr></thead><tbody><tr><td><b>Actual positive</b></td><td class="yes">TP</td><td class="no">FN (Type II)</td></tr><tr><td><b>Actual negative</b></td><td class="no">FP (Type I)</td><td class="yes">TN</td></tr></tbody></table></div>
        <div class="fp-legend"><div class="c1"><b>Accuracy</b> (TP+TN)/N</div><div class="c3"><b>Precision</b> TP/(TP+FP)</div><div class="c4"><b>Recall / TPR</b> TP/(TP+FN)</div><div class="c5"><b>F1</b> 2PR/(P+R)</div><div class="c6"><b>Specificity</b> TN/(TN+FP)</div><div class="c2"><b>FPR</b> FP/(FP+TN) = 1 − specificity</div></div>`,
      diagram: {
        w: 1100, h: 210, title: 'Supervised classification workflow', desc: 'Labelled data is split into training and test sets; a model is trained on the training set; it scores the test set; a threshold converts scores to classes; the confusion matrix and metrics evaluate it; then the model is deployed.',
        nodes: [['data', 20, 60, 140, 80, 'Labelled data', 'features + class', 'slate'], ['split', 190, 60, 140, 80, 'Split', 'train / test', 'amber'], ['train', 360, 20, 150, 70, 'Train model', 'learn decision rule', 'blue'], ['score', 360, 120, 150, 70, 'Score test set', 'P(class | x)', 'cyan'], ['thr', 540, 60, 140, 80, 'Threshold', 'score → class', 'orange'], ['cm', 710, 60, 160, 80, 'Confusion matrix', 'TP FP FN TN', 'red'], ['met', 900, 60, 180, 80, 'Metrics', 'P, R, F1, ROC-AUC', 'green']],
        edges: [['data', 'split', ''], ['split', 'train', 'train'], ['split', 'score', 'test'], ['train', 'score', 'model'], ['score', 'thr', ''], ['thr', 'cm', ''], ['cm', 'met', '']]
      },
      legend: [['amber', 'Data split'], ['blue', 'Learning'], ['red', 'Evaluation']]
    },
    D: {
      intro: 'A spam filter has been trained; now it scores 40 test emails (▲ spam, ● not spam). Watch the confusion matrix fill one email at a time, then drag the threshold and watch precision, recall and the ROC point move.',
      whatif: 'Drag the threshold to 0.2: recall rises, precision falls. Drag to 0.8: the reverse. Try <b>Imbalanced</b> to see accuracy stay high while recall collapses.',
      reality: 'Use cross-validation for small datasets, stratified splits to keep class ratios, and a separate validation set for choosing thresholds so the test set stays untouched.'
    },
    E: [
      ['Collect labelled data', 'Gather examples with known classes.', 'Supervised learning needs ground truth.', 'Data collection / annotation', 'Raw examples', 'Labelled dataset', 'Split it.'],
      ['Split into train and test', 'Hold out (e.g. 30%) for testing; never train on it.', 'Measures generalisation to unseen data.', 'Train/test splitter (stratified)', 'Dataset', 'Training set, test set', 'Train.'],
      ['Train and score', 'Fit the model on training data; output a score/probability for each test item.', 'Scores allow any threshold later.', 'Classifier', 'Training set; test features', 'Test scores', 'Threshold and compare.'],
      ['Build the confusion matrix', 'Threshold scores and tally TP, FP, FN, TN.', 'Shows which kinds of mistakes occur.', 'Evaluation', 'Predictions + true labels', 'Confusion matrix', 'Compute metrics.'],
      ['Compute metrics', 'Accuracy, precision, recall, F1, specificity.', 'Different stakeholders care about different errors.', 'Metric functions', 'Confusion matrix', 'Metric values', 'Vary the threshold.'],
      ['Threshold sweep → ROC/AUC', 'Plot TPR vs FPR for every threshold; area under the curve summarises ranking quality.', 'Choose an operating point; compare models independent of threshold.', 'ROC analysis', 'Scores, labels', 'ROC curve, AUC', 'Choose threshold and deploy.']
    ],
    F: [
      { term: 'Supervised learning', alias: ['supervised'], def: 'Learning a mapping from inputs to known outputs using labelled examples.', purpose: 'Predict labels or values for new inputs.', how: 'Minimise error between predictions and labels on training data.', example: 'Emails labelled spam/ham.', related: 'Classification, regression', deep: '<p>Classification = discrete target; regression = continuous target. Both are supervised.</p>' },
      { term: 'Train/test split', alias: ['test set', 'validation', 'cross-validation'], def: 'Partitioning data into a training set (to learn) and a test set (to evaluate).', purpose: 'Estimate performance on unseen data.', how: 'Typically 70–80% train; stratify to keep class ratios; k-fold cross-validation rotates folds.', example: '1,000 emails → 800 train, 200 test.', related: 'Overfitting', deep: '<p>Data leakage — any information from the test set influencing training (including feature scaling fitted on all data) — makes results optimistic.</p>' },
      { term: 'Confusion matrix', def: 'A table of predicted vs actual classes.', purpose: 'Reveals error types.', how: 'Binary: TP, FP, FN, TN; multi-class: k × k.', example: 'TP 18, FP 4, FN 2, TN 16.', related: 'Precision, recall', deep: '<p>FP = Type I error (false alarm); FN = Type II error (miss).</p>' },
      { term: 'Precision', def: 'TP/(TP + FP): of items predicted positive, how many are positive.', purpose: 'Measures false-alarm cost.', how: 'Rises with a stricter threshold.', example: 'Spam filter precision 0.95 → 5% of “spam” is real mail.', related: 'Recall', deep: '<p>Precision is undefined when nothing is predicted positive; libraries return 0 with a warning.</p>' },
      { term: 'Recall (sensitivity, TPR)', alias: ['recall', 'sensitivity', 'tpr'], def: 'TP/(TP + FN): of actual positives, how many were found.', purpose: 'Measures miss cost.', how: 'Rises with a looser threshold.', example: 'Cancer screening recall 0.98.', related: 'Specificity', deep: '<p>Recall and precision trade off; the PR curve is preferred over ROC when positives are rare.</p>' },
      { term: 'F1 score', alias: ['f1'], def: 'Harmonic mean of precision and recall: 2PR/(P + R).', purpose: 'Single number balancing both.', how: 'Low if either is low.', example: 'P = 0.8, R = 0.5 → F1 = 0.615.', related: 'Fβ', deep: '<p>Fβ weights recall β times as much as precision; F2 favours recall.</p>' },
      { term: 'ROC curve & AUC', alias: ['roc', 'auc'], def: 'Plot of TPR vs FPR across thresholds; AUC is the area under it.', purpose: 'Threshold-independent comparison of classifiers.', how: 'Sort by score, sweep the threshold.', example: 'AUC 0.5 = random; 1.0 = perfect ranking.', related: 'Threshold', deep: '<p>AUC = probability that a random positive is scored higher than a random negative.</p>' },
      { term: 'Class imbalance', alias: ['imbalance'], def: 'One class is much rarer than another.', purpose: 'Explains misleading accuracy.', how: 'Use recall, precision, PR-AUC; resample or weight classes.', example: '1% fraud.', related: 'Accuracy paradox', deep: '<p>The “accuracy paradox”: the trivial majority classifier can beat useful models on accuracy.</p>' }
    ],
    G: function () {
      const { y, p } = VCS.cls.example, t = 0.5, f = x => VCS.fmt(x, 3);
      const c = VCS.cls.confusion(y, p, t), m = VCS.cls.metrics(c), roc = VCS.cls.roc(y, p);
      return {
        intro: 'Ten test emails with the model’s spam probability and the true label (1 = spam). Threshold 0.5. Computed live.',
        steps: [
          ['Scores and predictions', `<div class="table-wrap"><table class="data"><thead><tr><th>#</th><th class="num">score</th><th>predicted</th><th>actual</th><th>outcome</th></tr></thead><tbody>${p.map((s, i) => { const h = s >= t ? 1 : 0; return `<tr><td>${i + 1}</td><td class="num">${s}</td><td>${h}</td><td>${y[i]}</td><td>${h && y[i] ? 'TP' : h && !y[i] ? '<span class="bad">FP</span>' : !h && y[i] ? '<span class="bad">FN</span>' : 'TN'}</td></tr>`; }).join('')}</tbody></table></div>`],
          ['Confusion matrix', `<div class="calc">TP = ${c.TP}   FP = ${c.FP}\nFN = ${c.FN}   TN = ${c.TN}</div>`],
          ['Metrics', `<div class="calc">accuracy  = (${c.TP}+${c.TN})/10 = <span class="hl">${f(m.acc)}</span>\nprecision = ${c.TP}/(${c.TP}+${c.FP}) = <span class="hl">${f(m.prec)}</span>\nrecall    = ${c.TP}/(${c.TP}+${c.FN}) = <span class="hl">${f(m.rec)}</span>\nF1        = 2×${f(m.prec)}×${f(m.rec)}/(${f(m.prec)}+${f(m.rec)}) = <span class="hl">${f(m.f1)}</span>\nspecificity = ${c.TN}/(${c.TN}+${c.FP}) = ${f(m.spec)}</div>`],
          ['Threshold 0.6 instead', (() => { const c2 = VCS.cls.confusion(y, p, 0.6), m2 = VCS.cls.metrics(c2); return `<div class="calc">TP ${c2.TP} FP ${c2.FP} FN ${c2.FN} TN ${c2.TN}\nprecision ${f(m2.prec)}  recall ${f(m2.rec)}  F1 ${f(m2.f1)}</div>`; })()],
          ['ROC AUC', `<div class="calc">AUC (trapezoid over all thresholds) = <span class="hl">${f(roc.auc)}</span></div>`]
        ],
        result: `<p>At t = 0.5: accuracy ${f(m.acc)}, precision ${f(m.prec)}, recall ${f(m.rec)}, F1 ${f(m.f1)}; AUC ${f(roc.auc)}.</p>`,
        interpret: 'One legitimate email (score 0.65) would be wrongly blocked and one spam (0.45) missed. Raising the threshold to 0.6 does not fix this ranking problem; only a better model (higher AUC) would.',
        tryit: ['A model gives TP = 40, FP = 10, FN = 20, TN = 930. Compute accuracy, precision, recall and F1.', '<div class="calc">accuracy = 970/1000 = <span class="hl">0.970</span>\nprecision = 40/50 = <span class="hl">0.800</span>\nrecall = 40/60 = <span class="hl">0.667</span>\nF1 = 2×0.8×0.667/(1.467) = <span class="hl">0.727</span></div><p>High accuracy mostly comes from the 930 true negatives.</p>']
      };
    },
    H: {
      tables: [{ title: 'Classification vs regression vs clustering', head: ['Aspect', 'Classification', 'Regression', 'Clustering'], rows: [['Target', 'Discrete class', 'Continuous value', 'None'], ['Learning', 'Supervised', 'Supervised', 'Unsupervised'], ['Example', 'Spam or not', 'House price', 'Customer segments'], ['Metrics', 'Accuracy, P/R/F1, AUC', 'MSE, MAE, R²', 'Silhouette, WCSS']] }, { title: 'Which metric?', head: ['Situation', 'Prefer', 'Why'], rows: [['Balanced classes, equal costs', 'Accuracy', 'Simple and fair'], ['False alarms costly (spam filter)', 'Precision', 'Do not block real mail'], ['Misses costly (disease screening)', 'Recall', 'Do not miss patients'], ['Need balance', 'F1', 'Penalises either being low'], ['Compare models across thresholds', 'ROC-AUC (PR-AUC if rare positives)', 'Threshold-independent']] }],
      choose: { options: ['Accuracy', 'Precision', 'Recall', 'F1 / PR-AUC'], questions: [['Are classes heavily imbalanced?', [0, 1, 1, 3], [3, 1, 1, 0], 'Accuracy misleads with imbalance.'], ['Is missing a positive dangerous (e.g. cancer)?', [0, 0, 3, 1], [1, 1, 0, 1], 'Optimise recall.'], ['Is a false alarm very costly (e.g. blocking a real payment)?', [0, 3, 0, 1], [1, 0, 1, 1], 'Optimise precision.']] }
    },
    I: {
      adv: [['Automates decisions', 'Millions of items per second.'], ['Learns from data', 'No hand-written rules.'], ['Measurable', 'Clear metrics and error types.'], ['Tunable trade-offs', 'Threshold sets cost balance.']],
      dis: [['Needs labelled data', 'Labelling is expensive.'], ['Bias in data', 'Models learn historical bias.'], ['Overfitting', 'Memorises training data.'], ['Distribution shift', 'Performance drops when data changes.']],
      lim: [['No labels available', 'Use clustering or semi-supervised learning.'], ['Continuous targets', 'Use regression.'], ['Tiny datasets', 'High variance in metrics; use cross-validation.']],
      apps: [['Email (Gmail)', 'Spam and phishing filtering.'], ['Banking', 'Fraud and credit-risk classification.'], ['Healthcare', 'Diagnosis from images and records.'], ['Retail', 'Churn prediction.'], ['Vision', 'Face and object recognition.']]
    },
    J: {
      defs: [['Classification', `${kw('Supervised learning')} that assigns ${kw('discrete class labels')} to inputs.`], ['Precision / recall', `Precision = ${kw('TP/(TP+FP)')}; recall = ${kw('TP/(TP+FN)')}.`], ['ROC curve', `Plot of ${kw('TPR vs FPR')} over all thresholds; ${kw('AUC')} summarises it.`]],
      two: [['Why is a test set needed?', '<p>To estimate performance on <mark class="kw">unseen data</mark>; training-set accuracy is optimistic due to <mark class="kw">overfitting</mark>.</p>'], ['Define F1 score.', '<p>Harmonic mean of precision and recall: <mark class="kw">2PR/(P+R)</mark>.</p>'], ['What does AUC = 0.5 mean?', '<p>The model ranks no better than <mark class="kw">random guessing</mark>.</p>']],
      five: [['Explain the confusion matrix and derive four metrics.', '<p>Draw the 2×2 table, define TP/FP/FN/TN, then accuracy, precision, recall, F1 with a numeric example (Section G).</p>'], ['Explain the precision–recall trade-off with the threshold.', '<ul><li>Lower threshold → more positives → recall ↑, precision ↓.</li><li>Higher threshold → fewer positives → precision ↑, recall ↓.</li><li>Choose by cost of FP vs FN.</li><li>ROC/PR curves show all operating points.</li><li>Example values at 0.5 vs 0.6.</li></ul>']],
      ten: [['Describe the classification process and model evaluation in detail, including train/test split, confusion matrix, metrics and ROC analysis, with an example.', '<p>Introduction → workflow diagram (Section C) → split & leakage → confusion matrix & metrics with Section G numbers → threshold & ROC/AUC → imbalance & choosing metrics → conclusion.</p>']],
      compare: [['Compare classification and regression.', '<p>Target type, examples, algorithms, loss functions, metrics (Section H table).</p>']],
      numerical: [['TP = 30, FN = 10, FP = 20, TN = 140. Compute accuracy, precision, recall, specificity and F1.', '<div class="calc">accuracy = 170/200 = 0.85\nprecision = 30/50 = 0.60\nrecall = 30/40 = 0.75\nspecificity = 140/160 = 0.875\nF1 = 2×0.6×0.75/1.35 = 0.667</div>']],
      marks: '<ul class="mb-0"><li>Workflow: 2.</li><li>Confusion matrix: 2.</li><li>Metrics correctly computed: 4.</li><li>ROC/threshold discussion: 2.</li></ul>',
      keywords: ['supervised', 'class label', 'training set', 'test set', 'confusion matrix', 'TP/FP/FN/TN', 'precision', 'recall', 'F1', 'ROC', 'AUC', 'class imbalance', 'overfitting']
    },
    K: [
      { t: 'num', q: 'TP = 8, FP = 2. Precision?', a: 0.8, tol: 0.001, why: '8/(8 + 2) = 0.8.' },
      { t: 'num', q: 'TP = 8, FN = 8. Recall?', a: 0.5, tol: 0.001, why: '8/(8 + 8) = 0.5.' },
      { t: 'num', q: 'Precision 0.8 and recall 0.5. F1 (3 decimals)?', a: 0.615, tol: 0.002, why: '2 × 0.8 × 0.5 / 1.3 = 0.615.' },
      { t: 'mcq', q: 'In disease screening, which metric should usually be prioritised?', o: ['Precision', 'Recall', 'Accuracy', 'Specificity'], a: 1, why: 'Missing a sick patient (FN) is the costliest error.', no: ['Matters but secondary here.', null, 'Misleading with rare diseases.', 'About negatives.'] },
      { t: 'tf', q: 'True or false: a model with 99% accuracy on data with 1% positives must be good.', a: false, why: 'False. Predicting “negative” always gives 99% accuracy with 0 recall.' },
      { t: 'fill', q: 'A false positive is also called a Type ____ error.', a: ['I', '1', 'one'], why: 'Type I = false alarm; Type II = miss (FN).' },
      { t: 'scn', q: 'Your model gets 98% on the test set, but you tuned features after peeking at test results many times. What is wrong?', o: ['Nothing', 'Test-set leakage: the test set became part of model selection', 'Too few features', 'Wrong threshold'], a: 1, why: 'Use a separate validation set (or CV) for tuning; keep the test set for a final, single evaluation.', no: ['Estimates are now optimistic.', null, 'Unrelated.', 'Unrelated.'] },
      { t: 'match', q: 'Match each metric to its formula.', o: [['Precision', 'TP/(TP+FP)'], ['Recall', 'TP/(TP+FN)'], ['Specificity', 'TN/(TN+FP)'], ['Accuracy', '(TP+TN)/N'], ['FPR', 'FP/(FP+TN)']], why: 'Core metric formulas.' },
      { t: 'order', q: 'Order the classification workflow.', o: ['Collect labelled data', 'Split into train and test sets', 'Train the model on the training set', 'Predict on the test set', 'Build the confusion matrix and compute metrics'], why: 'Evaluation always happens on data the model did not train on.' },
      { t: 'mcq', q: 'Lowering the decision threshold usually…', o: ['Raises precision and recall', 'Raises recall, lowers precision', 'Lowers both', 'Changes nothing'], a: 1, why: 'More items are predicted positive: more TPs and more FPs.', no: ['Not both.', null, 'Recall rises.', 'It changes predictions.'] }
    ],
    L: { scenario: 'A friend built a model that predicts which students will fail a course and reports “95% accuracy”. Only 5% of students actually fail. What questions should you ask?', model: '<p>“95% accuracy sounds great, but if only 5% fail, a model that says ‘everyone passes’ also scores 95% — and catches nobody. Let’s see the <b>confusion matrix</b>: how many failing students did it catch (<b>recall</b>) and, of the students it flagged, how many really failed (<b>precision</b>)? For early help, missing a struggling student is the worst error, so recall matters most; we can <b>lower the threshold</b> to flag more students. Also check it was tested on students it <b>never trained on</b>, and look at the <b>ROC/AUC</b> to see how well it ranks students regardless of threshold.”</p>', checklist: ['Accuracy paradox with imbalance', 'Confusion matrix', 'Recall vs precision and costs', 'Threshold adjustment', 'Held-out test data', 'ROC/AUC'] },
    M: {
      myths: [['Accuracy is always the right metric.', 'With imbalance use recall/precision/F1/PR-AUC.', ''], ['The model learns the threshold.', 'The threshold is chosen after training.', ''], ['Training accuracy shows real performance.', 'Only held-out data shows generalisation.', ''], ['Precision and recall can both always be maximised.', 'They usually trade off.', ''], ['AUC depends on the threshold.', 'AUC summarises all thresholds.', '']],
      sheet: { def: 'Supervised learning predicting discrete labels; evaluated on held-out data with a confusion matrix and derived metrics.', flow: 'labelled data → stratified train/test split → train → score test → threshold → confusion matrix (TP FP FN TN) → accuracy · precision · recall · F1 → ROC/AUC', points: ['Precision = TP/(TP+FP); recall = TP/(TP+FN).', 'F1 = 2PR/(P+R).', 'Threshold trades precision vs recall.', 'AUC: 0.5 random, 1 perfect ranking.', 'Accuracy misleads under imbalance.'], keywords: ['confusion matrix', 'precision', 'recall', 'F1', 'ROC/AUC'] }
    }
  });
})();
