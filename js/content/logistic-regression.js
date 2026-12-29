/* VisualCS content — Logistic Regression (sections A–M). Simulation: js/viz/logistic-regression.js */
(function () {
  const VCS = window.VCS;
  const f4 = x => VCS.fmt(x, 4);

  /** Shared logistic-regression maths (used by the worked example AND the simulation). */
  VCS.lr = {
    sigmoid: z => 1 / (1 + Math.exp(-z)),
    /** z = w·x + b */
    z: (w, b, x) => w.reduce((s, wi, i) => s + wi * x[i], b),
    /** Binary cross-entropy for one point (clipped for numerical safety). */
    loss(p, y) { const e = 1e-12; p = Math.min(1 - e, Math.max(e, p)); return -(y * Math.log(p) + (1 - y) * Math.log(1 - p)); },
    /**
     * One full-batch pass: predictions, mean loss and gradients.
     * @param {Array<{x:number[], y:number}>} data
     * @param {number[]} w weights
     * @param {number} b bias
     * @param {number} [lambda] L2 regularisation strength
     */
    pass(data, w, b, lambda = 0) {
      const m = data.length; const gw = w.map(() => 0); let gb = 0, L = 0;
      const rows = data.map(d => {
        const z = VCS.lr.z(w, b, d.x), p = VCS.lr.sigmoid(z), l = VCS.lr.loss(p, d.y), e = p - d.y;
        d.x.forEach((xi, i) => { gw[i] += e * xi; }); gb += e; L += l;
        return { z, p, l, e };
      });
      const reg = (lambda / (2 * m)) * w.reduce((s, wi) => s + wi * wi, 0);
      return { rows, loss: L / m + reg, gw: gw.map((g, i) => g / m + (lambda / m) * w[i]), gb: gb / m };
    }
  };

  const students = [[1, 1, 0], [2, 1, 0], [4, 2, 1], [5, 3, 1]];
  VCS.lr.students = students;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('logistic-regression', {
    tagline: 'Turn a weighted score <b>z = wᵀx + b</b> into a probability with the <b>sigmoid</b>, draw a straight decision boundary, and learn the weights by minimising <b>log-loss</b>.',

    A: {
      what: 'Logistic regression is a <b>supervised classification</b> model that predicts the <b>probability</b> that an input belongs to class 1 (e.g. “will pass”), then turns that probability into a yes/no answer with a threshold.',
      why: 'Linear regression was being used for yes/no outcomes, but it predicts values below 0 and above 1 (impossible probabilities) and is pulled around by extreme points. Statisticians needed a model whose output is always a valid probability and whose coefficients are interpretable.',
      problem: 'Binary decisions from features: given hours studied and practice tests, what is the probability a student passes? It outputs a calibrated-ish probability <i>and</i> a decision, and its weights say how each feature changes the odds.',
      where: '<b>Credit scoring</b> at banks, <b>spam</b> and click-through-rate prediction in online advertising, medical risk scores (e.g. disease presence), customer churn prediction — and as the final layer of many neural networks.',
      happens: 'Each input is turned into a weighted sum z, squashed into a probability between 0 and 1 by the sigmoid, and compared with a threshold; during training, gradient descent nudges the weights to reduce the log-loss.',
      model: '<b>Score → squash → decide.</b> A straight line (in 2-D) or flat plane (in n-D) splits the space; how far a point is from that line decides how confident the model is.',
      outcomes: [
        'Compute z, σ(z), ŷ and the log-loss for any point by hand.',
        'Explain why the decision boundary is the straight line where z = 0 (p = 0.5) — and how moving the threshold moves it.',
        'Perform one full gradient-descent update and explain each gradient term.',
        'Use a confusion matrix, precision and recall to see when accuracy is misleading (class imbalance).',
        'Recognise non-linear datasets (circles, XOR) where logistic regression fails as-is, and fix them with feature engineering.'
      ],
      prior: 'You should know what a straight line y = mx + c is and what a probability is. Linear regression helps but is not required.'
    },

    B: {
      title: 'An exam-board pass predictor',
      story: 'A teacher scores each student: <b>+0.5 points per hour studied</b>, <b>+0.8 per practice test</b>, then subtracts a <b>3-point bar</b>. The raw score could be anything from −3 to +10, so the teacher converts it with a “confidence dial” that maps big negative scores to “almost certainly fails” (near 0%), zero to “coin flip” (50%) and big positive scores to “almost certainly passes” (near 100%). Students above 50% are predicted to pass. After results come out, the teacher adjusts the points per hour and per test to make fewer confident mistakes.',
      life: [
        ['🧮', 'Points per hour / per test', 'How much each habit counts towards passing.'],
        ['🚧', 'The 3-point bar', 'A fixed offset that every student must overcome.'],
        ['🎛️', 'The confidence dial', 'Turns any score into a percentage between 0 and 100.'],
        ['✂️', 'The 50% cut-off', 'Decides pass/fail from the percentage.'],
        ['🔧', 'Adjusting points after results', 'Bigger adjustments when the teacher was confidently wrong.']
      ],
      tech: [
        ['⚖️', 'Weights w₁, w₂', 'Coefficients multiplying each feature; ∂z/∂xⱼ = wⱼ.'],
        ['➖', 'Bias b', 'The intercept: shifts the boundary without rotating it.'],
        ['〰️', 'Sigmoid σ(z) = 1/(1+e⁻ᶻ)', 'Maps ℝ → (0, 1); σ(0) = 0.5.'],
        ['🎚️', 'Threshold t', 'Predict ŷ = 1 if σ(z) ≥ t (default 0.5).'],
        ['📉', 'Log-loss + gradient descent', 'w ← w − α·∂L/∂w, with ∂L/∂wⱼ = (1/m)Σ(pᵢ − yᵢ)xᵢⱼ.']
      ],
      map: [
        ['Points per hour / test', 'Weights w₁, w₂', 'Weights act on the <b>log-odds</b>, not directly on the probability: +1 hour multiplies the odds by e^{w₁}.'],
        ['3-point bar', 'Bias b', 'b can be positive or negative and is learned, not fixed.'],
        ['Confidence dial', 'Sigmoid function', 'The dial is a specific smooth S-curve, never exactly 0 or 1.'],
        ['50% cut-off', 'Classification threshold', 'The threshold is chosen <b>after</b> training to balance precision and recall; it is not part of the learned model.'],
        ['“Confidently wrong” adjustments', 'Gradient of the log-loss', 'Updates use <b>all</b> training points at once (batch) and the error p − y, scaled by a learning rate α.']
      ],
      reality: 'The output is a probability only if the model is well-specified and calibrated; logistic regression often is reasonably calibrated, but heavy regularisation, class imbalance or missing features distort it. And the model can only draw a <b>straight</b> boundary in the space of the features you give it.'
    },

    C: {
      intro: 'The mathematical model, part by part. Hover each coloured part; the diagram below shows the training loop.',
      math: `<div class="formula" role="img" aria-label="p equals sigma of z, where z equals w1 x1 plus w2 x2 plus b, and sigma of z equals 1 over 1 plus e to the minus z">
        <span class="fp c5" data-tip="<b>Predicted probability</b>P(y = 1 | x), always between 0 and 1.">p</span> =
        <span class="fp c2" data-tip="<b>Sigmoid</b>Squashes any real number into (0, 1). σ(0)=0.5, σ(4)≈0.982, σ(−4)≈0.018.">σ</span>(
        <span class="fp c1" data-tip="<b>Linear score (log-odds)</b>z = ln(p / (1 − p)). Positive z → class 1 more likely.">z</span>),&nbsp;&nbsp;
        <span class="fp c1">z</span> = <span class="fp c3" data-tip="<b>Weights</b>How strongly each feature pushes the log-odds up or down.">w₁</span>x₁ + <span class="fp c3">w₂</span>x₂ + <span class="fp c4" data-tip="<b>Bias</b>Shifts the boundary; equals the log-odds when all features are 0.">b</span>,&nbsp;&nbsp;
        <span class="fp c2">σ(z)</span> = 1 / (1 + e<sup>−z</sup>)</div>
        <div class="formula" role="img" aria-label="Loss L equals minus one over m times the sum of y log p plus one minus y times log of one minus p">
        <span class="fp c6" data-tip="<b>Binary cross-entropy (log-loss)</b>Average penalty; −ln(p) when y=1, −ln(1−p) when y=0. Confidently wrong predictions cost a lot.">L</span> = −(1/m) Σ [ y·ln(p) + (1 − y)·ln(1 − p) ]&nbsp;&nbsp;&nbsp;
        <span class="fp c7" data-tip="<b>Gradient</b>The direction of steepest increase of L; we step the opposite way.">∂L/∂wⱼ</span> = (1/m) Σ (pᵢ − yᵢ)·xᵢⱼ&nbsp;&nbsp; ∂L/∂b = (1/m) Σ (pᵢ − yᵢ)</div>
        <div class="fp-legend"><div class="c1"><b>z</b> linear score = log-odds</div><div class="c3"><b>w</b> weights (slope/orientation)</div><div class="c4"><b>b</b> bias (offset)</div><div class="c2"><b>σ</b> sigmoid squashing</div><div class="c6"><b>L</b> log-loss to minimise</div><div class="c7"><b>∇L</b> gradient used by gradient descent</div></div>
        <div class="callout"><b>💡 Decision boundary:</b> ŷ = 1 ⇔ σ(z) ≥ 0.5 ⇔ z ≥ 0. So the boundary is the set of points where <span class="math">w₁x₁ + w₂x₂ + b = 0</span> — a straight line. For a threshold t, it is <span class="math">w₁x₁ + w₂x₂ + b = ln(t/(1−t))</span>: still a line, shifted parallel.</div>`,
      diagram: {
        w: 1100, h: 300, title: 'Logistic regression training loop',
        desc: 'Features x1 and x2 with weights and bias feed a linear combination z, which goes through the sigmoid to produce probability p. A threshold turns p into a predicted class. During training p and the true label y produce the log-loss, whose gradients update the weights and bias by gradient descent, closing the loop.',
        nodes: [
          ['x', 20, 40, 150, 70, 'Features x', 'x₁ = hours, x₂ = tests', 'slate', { d: 'The input vector for one example.', o: 'numbers x₁, x₂' }],
          ['w', 20, 170, 150, 70, 'Parameters', 'w₁, w₂, b', 'green', { d: 'Learned by training. Start small/random, updated every iteration.', o: 'current w, b' }],
          ['z', 230, 100, 170, 70, 'Linear score', 'z = w₁x₁ + w₂x₂ + b', 'blue', { d: 'A weighted sum = the log-odds of class 1.', i: 'x, w, b', o: 'z ∈ (−∞, ∞)' }],
          ['sig', 460, 100, 160, 70, 'Sigmoid', 'p = 1/(1+e⁻ᶻ)', 'red', { d: 'Squashes z into a probability.', i: 'z', o: 'p ∈ (0, 1)' }],
          ['thr', 690, 30, 170, 70, 'Threshold', 'ŷ = 1 if p ≥ t', 'amber', { d: 'Turns a probability into a decision. Default t = 0.5; tune it for precision/recall.', i: 'p, t', o: 'ŷ ∈ {0, 1}' }],
          ['loss', 690, 170, 170, 70, 'Log-loss', '−[y ln p + (1−y) ln(1−p)]', 'cyan', { d: 'Compares p with the true label y. Only used while training.', i: 'p, y', o: 'loss L' }],
          ['grad', 920, 170, 160, 70, 'Gradient descent', 'w ← w − α ∂L/∂w', 'pink', { d: 'Computes ∂L/∂w = (1/m)Σ(p − y)x and steps against it.', i: 'L, data', o: 'new w, b' }],
          ['out', 920, 30, 160, 70, 'Prediction', 'class + probability', 'purple', { d: 'What the deployed model returns.', i: 'ŷ, p' }]
        ],
        edges: [['x', 'z', 'x'], ['w', 'z', 'w, b'], ['z', 'sig', 'z'], ['sig', 'thr', 'p'], ['sig', 'loss', 'p'], ['thr', 'out', 'ŷ'], ['loss', 'grad', '∇L'], ['grad', 'w', 'update', { via: [[1000, 275], [95, 275]], dash: true }]]
      },
      legend: [['blue', 'Linear part'], ['red', 'Non-linear squashing'], ['amber', 'Decision'], ['cyan', 'Training signal'], ['pink', 'Optimiser']]
    },

    D: {
      intro: '<b>Left:</b> the data (● y = 0, ▲ y = 1) with the probability heat-map and decision boundary. <b>Right:</b> every point placed on the sigmoid at its z value, with error bars showing its log-loss. Drag the sliders, pick a preset, or press ▶ Play to watch gradient descent train. Click any point to inspect its maths.',
      whatif: 'Try <b>Imbalanced</b> and lower the threshold — recall rises, precision falls. Try <b>Circles</b> or <b>XOR</b>: accuracy stalls near 50% because no straight line works — then tick <b>Add engineered features</b> and train again. On <b>Clean</b>, train for long with λ = 0 and watch the weights keep growing (perfect separation); raise λ to stop it.',
      reality: 'Libraries such as scikit-learn use second-order or quasi-Newton solvers (lbfgs, liblinear) with L2 regularisation by default, standardise features first, and handle multiple classes with softmax (multinomial) or one-vs-rest.'
    },

    E: [
      ['Inputs and initial parameters', 'The dataset (x, y) is loaded and the weights and bias start at initial values.', 'Gradient descent needs a starting point; small values give a nearly flat sigmoid.', 'Training set + initialiser', 'Feature vectors, labels', 'w, b (e.g. 0.5, 0.8, −3.0)', 'Compute a score for every point.'],
      ['Linear combination z', 'For each point, z = w₁x₁ + w₂x₂ + b.', 'z is the log-odds: a single number summarising the evidence for class 1.', 'Linear layer', 'x, w, b', 'z per point', 'Squash z into a probability.'],
      ['Sigmoid squashing', 'p = σ(z) = 1/(1 + e⁻ᶻ).', 'Probabilities must lie in (0, 1); the sigmoid is monotonic, so larger z → larger p.', 'Sigmoid function', 'z', 'p ∈ (0, 1)', 'Compare p with the threshold.'],
      ['Threshold → predicted class', 'ŷ = 1 if p ≥ t, else 0. Build the confusion matrix.', 'A decision is needed; the threshold sets the trade-off between false positives and false negatives.', 'Decision rule', 'p, t', 'ŷ, TP/FP/FN/TN, accuracy', 'Measure how wrong the probabilities were.'],
      ['Log-loss (binary cross-entropy)', 'Each point costs −ln p if y = 1 or −ln(1 − p) if y = 0; average them.', 'Penalises confident mistakes heavily; it is convex in w, so gradient descent finds the global minimum.', 'Loss function', 'p, y', 'Scalar loss L', 'Compute its gradient.'],
      ['Gradients', '∂L/∂wⱼ = (1/m)Σ(pᵢ − yᵢ)xᵢⱼ and ∂L/∂b = (1/m)Σ(pᵢ − yᵢ).', 'Shows which way each parameter should move to reduce the loss.', 'Back-propagated derivative', 'errors pᵢ − yᵢ, features', 'Gradient vector', 'Take a step.'],
      ['Gradient-descent update', 'w ← w − α·∂L/∂w, b ← b − α·∂L/∂b; repeat for many iterations.', 'Small steps downhill steadily lower the loss and move the boundary.', 'Optimiser', 'w, b, gradients, α', 'New w, b', 'Repeat until the loss stops falling.'],
      ['Convergence & evaluation', 'Loss flattens; evaluate accuracy, precision, recall; choose the threshold.', 'Training error alone is not enough — check class balance and test data.', 'Evaluation', 'Final model, data', 'Metrics, chosen t', 'Deploy or improve features.']
    ],

    F: [
      { term: 'Sigmoid function', alias: ['sigmoid', 'logistic function'], def: 'σ(z) = 1/(1 + e⁻ᶻ): an S-shaped curve mapping any real number into (0, 1).', purpose: 'Converts an unbounded score into a probability.', how: 'σ(0) = 0.5; σ(z) → 1 as z → ∞ and → 0 as z → −∞. Its derivative is σ(z)(1 − σ(z)).', example: 'z = 0.6 → σ = 0.6457 (64.6% chance of passing).', related: 'Log-odds, decision boundary', deep: '<p>The sigmoid is the inverse of the <b>logit</b> function ln(p/(1−p)). The derivative σ′ = σ(1−σ) peaks at 0.25 when z = 0 — this is also why sigmoid hidden layers cause vanishing gradients in deep networks.</p>' },
      { term: 'Log-odds (logit)', alias: ['logit', 'odds'], def: 'z = ln(p / (1 − p)) — the quantity logistic regression models as a linear function of the features.', purpose: 'Makes the model linear in its parameters, so weights are interpretable.', how: 'Increasing xⱼ by 1 adds wⱼ to the log-odds, i.e. multiplies the odds by e^{wⱼ}.', example: 'w₁ = 0.5 → each extra hour multiplies the odds of passing by e^0.5 ≈ 1.65.', related: 'Odds ratio, weights', deep: '<p>Odds = p/(1−p). The <b>odds ratio</b> e^{wⱼ} is the standard way to report coefficients in medicine and social science.</p>' },
      { term: 'Decision boundary', alias: ['boundary'], def: 'The set of inputs where the model is exactly at the threshold; with t = 0.5 it is w₁x₁ + w₂x₂ + b = 0.', purpose: 'Separates the region predicted as class 1 from class 0.', how: 'Linear in the features: a line in 2-D, a hyperplane in n-D. Changing b shifts it; changing w rotates and sharpens it.', example: '0.5x₁ + 0.8x₂ − 3 = 0 → x₂ = 3.75 − 0.625x₁.', related: 'Linear separability, threshold', deep: '<p>For threshold t the boundary is wᵀx + b = ln(t/(1−t)), a parallel line. The distance of a point from the boundary is |z|/‖w‖; larger ‖w‖ makes the sigmoid steeper across the boundary.</p>' },
      { term: 'Threshold', alias: ['classification threshold'], def: 'The probability cut-off t above which we predict class 1.', purpose: 'Converts probabilities into decisions to suit the cost of errors.', how: 'Lower t → more positives → higher recall, lower precision. Higher t → the opposite.', example: 'Cancer screening may use t = 0.2 so very few true cases are missed.', related: 'Precision, recall, ROC curve', deep: '<p>The threshold is not learned by gradient descent. Plotting TPR vs FPR for all thresholds gives the <b>ROC curve</b>; its area (AUC) measures ranking quality independent of t.</p>' },
      { term: 'Binary cross-entropy (log-loss)', alias: ['log loss', 'log-loss', 'cross-entropy', 'bce'], def: 'L = −(1/m)Σ[y ln p + (1 − y) ln(1 − p)].', purpose: 'The training objective; it is the negative log-likelihood of the labels under the model.', how: 'Cost near 0 for confident correct predictions; grows without bound as a wrong prediction approaches certainty.', example: 'y = 1, p = 0.6457 → −ln(0.6457) = 0.4375.', related: 'Maximum likelihood, gradient', deep: '<p>Minimising log-loss = <b>maximum likelihood estimation</b> for a Bernoulli model. It is <b>convex</b> in (w, b), so there are no bad local minima. MSE with a sigmoid is non-convex — one reason log-loss is used instead.</p>' },
      { term: 'Gradient descent', alias: ['gradient', 'learning rate'], def: 'An iterative optimiser: repeatedly step the parameters in the direction that most decreases the loss.', purpose: 'Finds the weights that minimise log-loss (no closed-form solution exists).', how: 'w ← w − α∇L. α is the learning rate: too small = slow; too large = overshooting/divergence.', example: 'α = 0.1, ∂L/∂w₁ = −0.3626 → w₁: 0.5 → 0.5363.', related: 'Learning rate, convergence, SGD', deep: '<p>Batch GD uses all m points per step; stochastic GD uses one; mini-batch uses a few. The gradient (p − y)x has the same form as linear regression’s — a consequence of the sigmoid + cross-entropy pairing.</p>' },
      { term: 'Regularisation', alias: ['l2', 'lambda', 'regularization'], def: 'A penalty λ‖w‖² (L2) or λ‖w‖₁ (L1) added to the loss.', purpose: 'Prevents huge weights and overfitting; essential when data are perfectly separable.', how: 'Adds (λ/m)w to each weight’s gradient, pulling weights toward 0.', example: 'scikit-learn uses L2 with C = 1/λ = 1.0 by default.', related: 'Overfitting, separability', deep: '<p>On linearly separable data the unregularised MLE does not exist: the loss keeps decreasing as ‖w‖ → ∞ (the sigmoid becomes a step). L1 drives some weights exactly to zero (feature selection).</p>' },
      { term: 'Confusion matrix', alias: ['precision', 'recall'], def: 'A 2×2 table of TP, FP, FN, TN counts for a given threshold.', purpose: 'Shows <i>which</i> errors the model makes.', how: 'Precision = TP/(TP+FP); Recall = TP/(TP+FN); Accuracy = (TP+TN)/m.', example: '95% accuracy on 95/5 imbalanced data can mean recall = 0.', related: 'Threshold, F1, ROC', deep: '<p>F1 = 2PR/(P+R). With class imbalance, report precision/recall or PR-AUC, and consider class weights or resampling.</p>' },
      { term: 'Linear separability', alias: ['non-linear', 'feature engineering'], def: 'Two classes are linearly separable if a single straight line (hyperplane) can divide them perfectly.', purpose: 'Determines whether plain logistic regression can classify well.', how: 'Concentric circles and XOR are not linearly separable in (x₁, x₂). Adding features such as x₁² + x₂² or x₁x₂ can make them separable in the new space.', example: 'Circles: with r² = x₁² + x₂² the boundary becomes a circle in the original plot.', related: 'Kernel trick (SVM), neural networks', deep: '<p>Feature engineering keeps the model linear <b>in the parameters</b> while the boundary becomes curved in the original space. Neural networks learn such features automatically; SVMs use kernels.</p>' }
    ],

    G: function () {
      const w = [0.5, 0.8], b = -3.0, alpha = 0.1, t = 0.5;
      const data = students.map(r => ({ x: [r[0], r[1]], y: r[2] }));
      const res = VCS.lr.pass(data, w, b);
      const nw = w.map((wi, i) => wi - alpha * res.gw[i]), nb = b - alpha * res.gb;
      const after = VCS.lr.pass(data, nw, nb);
      const rows = res.rows;
      const sum = (f) => rows.map(f).reduce((a, c) => a + c, 0);
      return {
        intro: 'Four students. Features: x₁ = hours studied, x₂ = practice tests taken; label y = 1 if they passed. Initial parameters w₁ = 0.5, w₂ = 0.8, b = −3.0; learning rate α = 0.1; threshold t = 0.5. These are exactly the numbers in the simulation’s “Worked example” preset — every value below is computed live.',
        steps: [
          ['The dataset', `<div class="table-wrap"><table class="data"><thead><tr><th>Student</th><th class="num">x₁ hours</th><th class="num">x₂ tests</th><th class="num">y (pass)</th></tr></thead><tbody>${students.map((r, i) => `<tr><td>S${i + 1}</td><td class="num">${r[0]}</td><td class="num">${r[1]}</td><td class="num">${r[2]}</td></tr>`).join('')}</tbody></table></div>`],
          ['Linear score z = w₁x₁ + w₂x₂ + b', `<div class="calc">${data.map((d, i) => `S${i + 1}: z = 0.5×${d.x[0]} + 0.8×${d.x[1]} − 3.0 = ${f4(0.5 * d.x[0])} + ${f4(0.8 * d.x[1])} − 3.0 = <span class="hl">${f4(rows[i].z)}</span>`).join('\n')}</div>`],
          ['Sigmoid p = 1 / (1 + e^(−z))', `<div class="calc">${rows.map((r, i) => `S${i + 1}: e^(${f4(-r.z)}) = ${f4(Math.exp(-r.z))}   →  p = 1 / (1 + ${f4(Math.exp(-r.z))}) = <span class="hl">${f4(r.p)}</span>`).join('\n')}</div>`],
          ['Threshold: ŷ = 1 if p ≥ 0.5', `<div class="calc">${rows.map((r, i) => `S${i + 1}: p = ${f4(r.p)} ${r.p >= t ? '≥' : '<'} 0.5 → ŷ = ${r.p >= t ? 1 : 0}   (y = ${data[i].y}) ${(r.p >= t ? 1 : 0) === data[i].y ? '<span class="ok">✔ correct</span>' : '<span class="bad">✘ wrong</span>'}`).join('\n')}</div>
            <p>Accuracy = ${rows.filter((r, i) => (r.p >= t ? 1 : 0) === data[i].y).length}/4. Note S3: correct, but only 64.6% confident.</p>`],
          ['Log-loss for each student, then the average', `<div class="calc">${rows.map((r, i) => data[i].y === 1 ? `S${i + 1} (y=1): −ln(p)     = −ln(${f4(r.p)})       = <span class="hl">${f4(r.l)}</span>` : `S${i + 1} (y=0): −ln(1 − p) = −ln(${f4(1 - r.p)}) = <span class="hl">${f4(r.l)}</span>`).join('\n')}
Average BCE = (${rows.map(r => f4(r.l)).join(' + ')}) / 4 = <span class="hl">${f4(res.loss)}</span></div>
            <p>S3 contributes the most loss: it is correct but least confident.</p>`],
          ['Gradients', `<p>Errors eᵢ = pᵢ − yᵢ:</p><div class="calc">${rows.map((r, i) => `e${i + 1} = ${f4(r.p)} − ${data[i].y} = ${f4(r.e)}`).join('\n')}

∂L/∂w₁ = (1/4)Σ eᵢ·x₁ᵢ = (${rows.map((r, i) => `${f4(r.e)}×${data[i].x[0]}`).join(' + ')}) / 4
       = ${f4(sum((r, i) => r.e * data[i].x[0]))} / 4 = <span class="hl">${f4(res.gw[0])}</span>
∂L/∂w₂ = (1/4)Σ eᵢ·x₂ᵢ = ${f4(sum((r, i) => r.e * data[i].x[1]))} / 4 = <span class="hl">${f4(res.gw[1])}</span>
∂L/∂b  = (1/4)Σ eᵢ      = ${f4(sum(r => r.e))} / 4 = <span class="hl">${f4(res.gb)}</span></div>`],
          ['One gradient-descent update (α = 0.1)', `<div class="calc">w₁ ← 0.5 − 0.1 × (${f4(res.gw[0])}) = <span class="hl">${f4(nw[0])}</span>
w₂ ← 0.8 − 0.1 × (${f4(res.gw[1])}) = <span class="hl">${f4(nw[1])}</span>
b  ← −3.0 − 0.1 × (${f4(res.gb)}) = <span class="hl">${f4(nb)}</span>

New average loss = <span class="ok">${f4(after.loss)}</span>  (was ${f4(res.loss)})</div>
            <p>All three gradients are negative, so every parameter increases: the model becomes more willing to predict “pass”, mainly to raise S3’s and S4’s probabilities.</p>`]
        ],
        result: `<p>After one update: <b>w₁ = ${f4(nw[0])}, w₂ = ${f4(nw[1])}, b = ${f4(nb)}</b>; the log-loss fell from <b>${f4(res.loss)}</b> to <b>${f4(after.loss)}</b>. Predictions are still 4/4 correct, but more confident.</p>`,
        interpret: `The weights say an extra unit of study multiplies the odds of passing by e^${f4(nw[0])} ≈ ${f4(Math.exp(nw[0]))}, and an extra practice test by e^${f4(nw[1])} ≈ ${f4(Math.exp(nw[1]))}. Because these four points are perfectly separable, repeating the update forever would keep increasing the weights — in practice we stop early or add L2 regularisation.`,
        tryit: (() => {
          const x = [3, 2]; const z = VCS.lr.z(w, b, x), p = VCS.lr.sigmoid(z);
          return ['Using the <b>initial</b> parameters (w₁ = 0.5, w₂ = 0.8, b = −3.0), predict for a new student with x₁ = 3, x₂ = 2. If this student actually failed (y = 0), what is their log-loss?',
            `<div class="calc">z = 0.5×3 + 0.8×2 − 3.0 = ${f4(z)}
p = 1/(1 + e^(${f4(-z)})) = <span class="hl">${f4(p)}</span>  → ŷ = ${p >= 0.5 ? 1 : 0} (pass, barely)
loss (y = 0) = −ln(1 − ${f4(p)}) = <span class="hl">${f4(VCS.lr.loss(p, 0))}</span></div>`];
        })(),
        verify: { loss: res.loss, gw1: res.gw[0], gw2: res.gw[1], gb: res.gb, w1: nw[0], w2: nw[1], b: nb }
      };
    },

    H: {
      intro: 'Four models that all draw boundaries — in very different ways.',
      tables: [
        {
          title: 'Logistic regression vs linear regression vs decision trees vs SVM vs Naive Bayes',
          head: ['Aspect', 'Logistic regression', 'Linear regression', 'Decision tree', 'SVM', 'Naive Bayes'],
          rows: [
            ['Task', 'Classification (probability)', 'Regression (number)', 'Both', 'Classification (+ regression)', 'Classification'],
            ['Output', 'p ∈ (0, 1)', 'Any real value', 'Class / leaf mean', 'Class (scores, no native probability)', 'Posterior probabilities'],
            ['Boundary', 'Linear (in features)', 'n/a (fits a line to y)', 'Axis-aligned rectangles', 'Max-margin; non-linear with kernels', 'Linear/quadratic depending on likelihood'],
            ['Loss', 'Log-loss (convex)', 'Mean squared error', 'Impurity (Gini/entropy), greedy', 'Hinge loss', 'None (counting / MLE)'],
            ['Interpretability', 'High (odds ratios)', 'High', 'High (rules) if small', 'Low with kernels', 'Medium'],
            ['Weakness', 'Only linear boundaries', 'Predicts p &lt; 0 or &gt; 1; outlier-sensitive', 'Overfits; unstable', 'Slow on huge data; tuning C, γ', 'Independence assumption']
          ]
        },
        {
          title: 'Why not just use linear regression for yes/no?',
          head: ['Problem', 'Linear regression', 'Logistic regression'],
          rows: [
            ['Range', 'Predictions like −0.3 or 1.4 are not probabilities', 'Always in (0, 1)'],
            ['Extreme x values', 'One student with 100 hours drags the whole line, moving the 0.5 crossing', 'Sigmoid saturates; far points barely move the boundary'],
            ['Error model', 'Assumes Gaussian noise around a line', 'Assumes Bernoulli labels (correct for 0/1)'],
            ['Extension', '—', 'Multinomial / softmax regression for K classes']
          ]
        }
      ],
      choose: {
        options: ['Logistic regression', 'Decision tree', 'SVM (kernel)', 'Naive Bayes'],
        questions: [
          ['Do you need a probability and explainable coefficients (e.g. for a bank regulator)?', [3, 1, 0, 1], [0, 1, 1, 0], 'Logistic regression gives odds ratios and well-behaved probabilities.'],
          ['Is the boundary clearly non-linear (rings, XOR-like interactions)?', [0, 2, 3, 0], [2, 0, 0, 1], 'Trees and kernel SVMs capture non-linear boundaries; plain logistic regression cannot.'],
          ['Is it text with thousands of word features and little training data?', [2, 0, 1, 3], [0, 1, 1, 0], 'Naive Bayes trains instantly and works well on sparse word counts; logistic regression is a strong second.'],
          ['Do you need simple if-then rules non-experts can follow?', [0, 3, 0, 0], [1, 0, 1, 1], 'Small decision trees are readable rule sets.']
        ]
      }
    },

    I: {
      adv: [
        ['Probabilistic output', 'Gives P(y = 1 | x), useful for ranking and risk scores.'],
        ['Interpretable', 'Each weight is a change in log-odds; e^{w} is an odds ratio.'],
        ['Fast and convex', 'Training has a single global minimum; scales to millions of rows.'],
        ['Strong baseline', 'Often competitive on well-engineered features; few hyper-parameters.'],
        ['Extends naturally', 'Regularisation (L1/L2), softmax for multiple classes.']
      ],
      dis: [
        ['Linear boundary only', 'Needs manual feature engineering for curved boundaries.'],
        ['Sensitive to feature scaling', 'Gradient descent converges slowly on unscaled features.'],
        ['Multicollinearity', 'Correlated features make coefficients unstable and hard to interpret.'],
        ['Perfect separation', 'Weights diverge without regularisation.'],
        ['Assumes independent observations', 'Not suited to raw sequences or images.']
      ],
      lim: [
        ['Concentric circles / XOR', 'A single line achieves ≈ 50% accuracy — use engineered features, kernels, trees or neural nets.'],
        ['Raw images, audio, text order', 'Needs learned representations (CNNs, transformers).'],
        ['Heavy class imbalance with default threshold', 'Accuracy looks high while recall is near zero.'],
        ['Predicting quantities', 'Use regression (linear, Poisson…), not logistic.'],
        ['Many interacting features with complex effects', 'Tree ensembles usually win.']
      ],
      apps: [
        ['Banking — credit scoring', 'Probability of default with explainable reasons (regulators require it).'],
        ['Online advertising', 'Click-through-rate prediction on huge sparse feature sets.'],
        ['Healthcare', 'Risk scores for disease presence from patient measurements.'],
        ['Email providers', 'Spam vs not-spam on word features.'],
        ['Telecom / SaaS', 'Customer churn prediction for retention campaigns.']
      ]
    },

    J: {
      defs: [
        ['Logistic regression', `A ${kw('supervised')} ${kw('classification')} algorithm that models the ${kw('log-odds')} of class 1 as a ${kw('linear function')} of the features and maps it to a ${kw('probability')} with the ${kw('sigmoid function')}.`],
        ['Sigmoid', `σ(z) = 1/(1 + e⁻ᶻ), mapping any real number to ${kw('(0, 1)')}, with σ(0) = 0.5.`],
        ['Decision boundary', `The ${kw('hyperplane')} wᵀx + b = 0 where p = 0.5; logistic regression boundaries are ${kw('linear')} in the features.`],
        ['Log-loss', `${kw('Binary cross-entropy')}: −(1/m)Σ[y ln p + (1−y) ln(1−p)], the ${kw('negative log-likelihood')}, minimised by ${kw('gradient descent')}.`]
      ],
      two: [
        ['Why is the sigmoid function used in logistic regression?', '<p>It maps the unbounded linear score z to a value in <mark class="kw">(0, 1)</mark>, so the output can be read as a <mark class="kw">probability</mark>; it is <mark class="kw">monotonic</mark> and differentiable, with σ(0) = 0.5.</p>'],
        ['Write the logistic regression decision rule and its decision boundary.', '<p>ŷ = 1 if σ(wᵀx + b) ≥ 0.5, else 0. Equivalently ŷ = 1 if wᵀx + b ≥ 0, so the <mark class="kw">decision boundary</mark> is the <mark class="kw">hyperplane wᵀx + b = 0</mark>.</p>'],
        ['Why is log-loss preferred to mean squared error for logistic regression?', '<p>With a sigmoid, MSE is <mark class="kw">non-convex</mark> (local minima, flat gradients). Log-loss is <mark class="kw">convex</mark>, equals the <mark class="kw">negative log-likelihood</mark>, and heavily penalises confident wrong predictions.</p>']
      ],
      five: [
        ['With a neat sketch, explain how logistic regression converts input features into a class prediction.', `<h4>Diagram cue</h4><pre>x₁,x₂ ─► z = w₁x₁ + w₂x₂ + b ─► σ(z) ─► p ─► [p ≥ t?] ─► ŷ
                                   S-curve: p
                                   1 ┤        ____
                                 0.5 ┤      /
                                   0 ┤____/
                                       -6   0   +6  z</pre>
          <ul><li>Compute the <mark class="kw">linear combination</mark> z = wᵀx + b (log-odds) (1 mark).</li><li>Apply the <mark class="kw">sigmoid</mark> to obtain p ∈ (0, 1) (1 mark).</li><li>Apply the <mark class="kw">threshold</mark> (default 0.5) to get ŷ (1 mark).</li><li>The <mark class="kw">decision boundary</mark> wᵀx + b = 0 is linear (1 mark).</li><li>Worked number, e.g. z = 0.6 → p = 0.6457 → ŷ = 1 (1 mark).</li></ul>`],
        ['Explain, with an example, why accuracy can be misleading for logistic regression on imbalanced data, and how the threshold helps.', `<ul><li>With 95 negatives and 5 positives, predicting “negative” always gives <mark class="kw">95% accuracy</mark> but <mark class="kw">recall = 0</mark>.</li><li>Use the <mark class="kw">confusion matrix</mark>: precision = TP/(TP+FP), recall = TP/(TP+FN).</li><li><mark class="kw">Lowering the threshold</mark> (e.g. 0.5 → 0.2) predicts more positives: recall ↑, precision ↓.</li><li>Choose t from the cost of FN vs FP; also consider <mark class="kw">class weights</mark> or resampling.</li><li>Report F1 / PR-AUC instead of accuracy.</li></ul>`]
      ],
      ten: [
        ['Explain logistic regression in detail: model, sigmoid, decision boundary, cost function and training by gradient descent. Illustrate with a numerical example.', `<h4>Introduction</h4><p>Logistic regression is a <mark class="kw">supervised</mark>, <mark class="kw">discriminative</mark> classifier that predicts P(y = 1 | x).</p>
          <h4>Model</h4><p>z = wᵀx + b is the <mark class="kw">log-odds</mark>; p = σ(z) = 1/(1 + e⁻ᶻ).</p>
          <h4>Decision boundary</h4><p>ŷ = 1 iff p ≥ 0.5 iff z ≥ 0 → boundary wᵀx + b = 0 (<mark class="kw">linear</mark>).</p>
          <h4>Cost</h4><p><mark class="kw">Binary cross-entropy</mark> L = −(1/m)Σ[y ln p + (1−y) ln(1−p)] — convex, the negative log-likelihood.</p>
          <h4>Training</h4><p><mark class="kw">Gradient descent</mark>: ∂L/∂wⱼ = (1/m)Σ(pᵢ − yᵢ)xᵢⱼ, ∂L/∂b = (1/m)Σ(pᵢ − yᵢ); update w ← w − α∇L until convergence.</p>
          <h4>Diagram</h4><p>Draw the scatter plot with the straight boundary and the S-shaped sigmoid of p against z.</p>
          <h4>Numerical example</h4><p>w₁ = 0.5, w₂ = 0.8, b = −3, student (4, 2), y = 1: z = 0.6, p = 0.6457, loss = 0.4375. Over the 4-student set: ∂L/∂w₁ = −0.3626, so w₁ → 0.5363 with α = 0.1 (Section G).</p>
          <h4>Advantages & limitations</h4><p>Interpretable, fast, probabilistic; but linear boundary only, needs scaling, diverges on separable data without <mark class="kw">regularisation</mark>.</p>
          <h4>Conclusion</h4><p>Logistic regression is the standard baseline for binary classification and the building block of neural network output layers.</p>`],
        ['“Logistic regression can classify any two-class dataset.” Discuss with reference to linear separability, giving examples where it fails and how such failures can be addressed.', `<h4>Introduction</h4><p>The statement is false: logistic regression produces a <mark class="kw">linear decision boundary</mark> in its input feature space.</p>
          <h4>Linear separability</h4><p>Classes are linearly separable if a hyperplane divides them. Logistic regression performs well when classes are (nearly) linearly separable.</p>
          <h4>Failure cases</h4><ul><li><mark class="kw">Concentric circles</mark>: class 1 inside a ring of class 0 — every line cuts both → ≈ 50% accuracy.</li><li><mark class="kw">XOR</mark>: positives in opposite quadrants — no single line works.</li><li>Heavy overlap: the best line still misclassifies many points (an irreducible-error issue, not a model bug).</li></ul>
          <h4>Diagram</h4><p>Sketch the rings with an attempted straight boundary, then the circular boundary after adding r² = x₁² + x₂².</p>
          <h4>Fixes</h4><ul><li><mark class="kw">Feature engineering</mark>: add x₁², x₂², x₁x₂ (polynomial features) — boundary becomes curved in the original space while the model stays linear in parameters.</li><li>Kernel methods (SVM), decision trees, or <mark class="kw">neural networks</mark> with hidden layers.</li></ul>
          <h4>Conclusion</h4><p>Logistic regression classifies any dataset that is linearly separable <i>in the features provided</i>; choosing the right features is therefore crucial.</p>`]
      ],
      compare: [
        ['Distinguish between linear regression and logistic regression (any five points).', '<div class="table-wrap"><table><thead><tr><th>Point</th><th>Linear</th><th>Logistic</th></tr></thead><tbody><tr><td>Task</td><td>Predict continuous value</td><td>Predict class probability</td></tr><tr><td>Output range</td><td>(−∞, ∞)</td><td>(0, 1)</td></tr><tr><td>Function</td><td>ŷ = wᵀx + b</td><td>p = σ(wᵀx + b)</td></tr><tr><td>Loss</td><td>MSE</td><td>Log-loss</td></tr><tr><td>Solution</td><td>Closed form (normal equation) or GD</td><td>Iterative (GD, Newton)</td></tr><tr><td>Assumed noise</td><td>Gaussian</td><td>Bernoulli</td></tr></tbody></table></div>']
      ],
      numerical: [
        ['Given w₁ = 0.5, w₂ = 0.8, b = −3.0 and the point (x₁ = 2, x₂ = 1) with y = 0, compute z, p, ŷ and the log-loss.', (() => { const z = VCS.lr.z([0.5, 0.8], -3, [2, 1]), p = VCS.lr.sigmoid(z); return `<div class="calc">z = 0.5×2 + 0.8×1 − 3.0 = <span class="hl">${f4(z)}</span>
p = 1/(1 + e^${f4(-z)}) = 1/(1 + ${f4(Math.exp(-z))}) = <span class="hl">${f4(p)}</span>
ŷ = 0 (p &lt; 0.5) ✔ correct
loss = −ln(1 − ${f4(p)}) = <span class="hl">${f4(VCS.lr.loss(p, 0))}</span></div><p class="exam-tip">1 mark each for z, p, ŷ, loss; 1 for showing the formula.</p>`; })()]
      ],
      marks: '<ul class="mb-0"><li>Correct <b>model equations</b> (z, σ) and symbols defined: 2 marks.</li><li><b>Sigmoid sketch</b> with 0, 0.5, 1 marked and the boundary diagram: 2 marks.</li><li><b>Log-loss</b> and why it is used: 2 marks.</li><li><b>Gradient-descent</b> update with gradients: 2 marks.</li><li>Worked <b>numerical example</b> and a limitation (linear boundary): 2 marks.</li></ul>',
      keywords: ['supervised classification', 'sigmoid / logistic function', 'log-odds', 'linear decision boundary', 'threshold', 'binary cross-entropy / log-loss', 'gradient descent', 'learning rate', 'regularisation', 'linear separability']
    },

    K: [
      { t: 'mcq', q: 'What is σ(0) for the sigmoid function?', o: ['0', '0.5', '1', 'e'], a: 1, why: 'σ(0) = 1/(1 + e⁰) = 1/2. This is why z = 0 is the decision boundary at threshold 0.5.', no: ['σ approaches 0 only as z → −∞.', null, 'σ approaches 1 only as z → +∞.', 'e is not even in (0, 1).'] },
      { t: 'num', q: 'w₁ = 0.5, w₂ = 0.8, b = −3, x = (4, 2). Compute p = σ(z) to 2 decimal places.', a: 0.65, tol: 0.006, why: 'z = 2 + 1.6 − 3 = 0.6; p = 1/(1 + e^−0.6) = 1/1.5488 ≈ 0.6457.' },
      { t: 'tf', q: 'True or false: logistic regression’s decision boundary is linear in the input features.', a: true, why: 'True. p ≥ t ⇔ wᵀx + b ≥ ln(t/(1−t)), which is a hyperplane. Curves only appear if you engineer non-linear features.' },
      { t: 'fill', q: 'The loss function minimised by logistic regression is called binary ____ (also called log-loss).', a: ['cross-entropy', 'cross entropy', 'crossentropy'], why: 'Binary cross-entropy = negative log-likelihood of Bernoulli labels; it is convex in the parameters.' },
      { t: 'mcq', q: 'For one point, the gradient of the log-loss with respect to wⱼ is:', o: ['(y − p)²·xⱼ', '(p − y)·xⱼ', 'p(1 − p)', 'xⱼ / p'], a: 1, why: 'Sigmoid + cross-entropy simplifies beautifully: ∂L/∂wⱼ = (p − y)xⱼ. Averaged over m points gives (1/m)Σ(pᵢ − yᵢ)xᵢⱼ.', no: ['That is a squared error, not this derivative.', null, 'That is σ′(z), only part of the chain.', 'Not a derivative of log-loss.'] },
      { t: 'scn', q: 'A fraud model trained on 99% legitimate / 1% fraud transactions shows 99% accuracy but catches no fraud. What is the best first fix?', o: ['Train longer', 'Lower the threshold and evaluate with recall/precision (or use class weights)', 'Remove the bias term', 'Switch to linear regression'], a: 1, why: 'Accuracy hides that recall = 0. Lowering t predicts more positives; class weights increase the cost of missing fraud. Evaluate with precision/recall or PR-AUC.', no: ['More iterations converge to the same majority-leaning solution.', null, 'The bias is needed to fit the base rate.', 'Linear regression is worse for probabilities.'] },
      { t: 'scn', q: 'Your two classes form two concentric rings. Training accuracy is stuck around 50%. Which change helps most while still using logistic regression?', o: ['Increase the learning rate', 'Add the feature x₁² + x₂² (on centred data)', 'Lower the threshold to 0.1', 'Collect more of the same data'], a: 1, why: 'Rings are not linearly separable in (x₁, x₂). In the space including r² = x₁² + x₂², a plane separates them, which is a circle in the original plot.', no: ['Optimisation is not the problem; the model family is.', null, 'Threshold moves a straight line; it stays wrong.', 'More data does not change separability.'] },
      { t: 'order', q: 'Order one training iteration of logistic regression.', o: ['Compute z = wᵀx + b for every point', 'Apply the sigmoid to get p', 'Compute the log-loss', 'Compute gradients (1/m)Σ(p − y)x', 'Update w ← w − α∇L'], why: 'Forward pass (z → p → loss), backward pass (gradients), then the optimiser step.' },
      { t: 'match', q: 'Match each symbol to its meaning.', o: [['z', 'Log-odds (linear score)'], ['σ(z)', 'Predicted probability of class 1'], ['b', 'Bias / intercept'], ['α', 'Learning rate'], ['t', 'Classification threshold']], why: 'These five symbols cover the whole model: score, probability, offset, optimiser step size and decision cut-off.' },
      { t: 'tf', q: 'True or false: on perfectly linearly separable data, unregularised gradient descent converges to finite optimal weights.', a: false, why: 'False. The loss keeps decreasing as ‖w‖ grows (the sigmoid becomes a step), so the weights diverge. L2 regularisation or early stopping is needed.' },
      { t: 'num', q: 'For a point with y = 1 and p = 0.25, what is its log-loss (natural log)? Give 3 decimals.', a: 1.386, tol: 0.002, why: '−ln(0.25) = ln 4 ≈ 1.3863. A wrong-leaning prediction costs much more than a confident correct one (−ln 0.95 ≈ 0.051).' }
    ],

    L: {
      scenario: 'A friend in the admissions office wants to predict which applicants will complete the first year. Their spreadsheet has “hours of prep classes attended” and “entrance test score”. They ask: “Why can’t I just draw a line through the points with Excel’s trendline, and what would logistic regression do differently?”',
      model: '<p>“A trendline (linear regression) predicts a <b>number</b> and can give answers like 1.3 or −0.2, which aren’t probabilities. Logistic regression first builds a <b>score</b> — weight × prep hours + weight × test score + a constant — then passes it through an <b>S-shaped curve</b> so the answer is always between 0% and 100%. Anyone with a score of 0 sits at 50%. We then pick a <b>cut-off</b> (say 50%, or lower if we don’t want to miss anyone at risk). The weights are learned by repeatedly nudging them to reduce a penalty called <b>log-loss</b>, which is harsh on confident mistakes. Each weight tells you how much an extra hour changes the <b>odds</b> of completing. One caution: it can only separate the groups with a <b>straight line</b> in your features, so if the pattern is curved you need extra features or a different model.”</p>',
      checklist: ['Linear regression outputs unbounded numbers, not probabilities', 'Weighted score z (log-odds) → sigmoid → probability', 'Threshold turns probability into a decision (and can be tuned)', 'Training minimises log-loss with gradient descent', 'Weights interpret as changes in odds', 'Limitation: linear boundary / needs feature engineering for curves']
    },

    M: {
      myths: [
        ['Logistic regression is a regression algorithm, so it predicts numbers.', 'It is a classification algorithm; “regression” refers to regressing the log-odds on the features.', 'Examiners frequently test this naming trap.'],
        ['The 0.5 threshold is part of the trained model.', 'The threshold is chosen after training based on error costs.', 'Changing t shifts the boundary without retraining.'],
        ['The sigmoid makes the decision boundary curved.', 'The boundary wᵀx + b = 0 is a straight line/hyperplane.', 'The sigmoid only changes confidence, not the boundary shape.'],
        ['High accuracy means a good classifier.', 'On imbalanced data accuracy can be high with zero recall.', 'Use the confusion matrix, precision, recall, F1.'],
        ['Training longer always helps.', 'On separable data weights blow up; use regularisation or early stopping.', 'Probabilities become over-confident.'],
        ['Logistic regression outputs perfectly calibrated probabilities.', 'Calibration can be distorted by regularisation, imbalance and missing features.', 'Check with a reliability diagram if probabilities matter.']
      ],
      sheet: {
        def: 'Supervised binary classifier modelling log-odds linearly and mapping them to probabilities with the sigmoid; trained by minimising log-loss with gradient descent.',
        flow: 'x → z = wᵀx + b → p = σ(z) = 1/(1+e^−z) → ŷ = [p ≥ t] ;  train: L = −mean[y ln p + (1−y) ln(1−p)] → ∇L = mean((p−y)x) → w ← w − α∇L',
        points: ['σ(0) = 0.5; boundary is wᵀx + b = 0 (linear).', 'Weights change log-odds; e^w is an odds ratio.', 'Log-loss is convex = negative log-likelihood.', 'Threshold trades precision for recall; accuracy misleads on imbalance.', 'Fails on circles/XOR unless you add features (x₁², x₁x₂) or use non-linear models.'],
        keywords: ['sigmoid', 'log-odds', 'decision boundary', 'log-loss', 'gradient descent'],
        formula: 'p = 1/(1 + e^−(wᵀx+b));  ∂L/∂w = (1/m)Σ(p − y)x'
      }
    }
  });
})();
