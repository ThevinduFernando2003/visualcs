/* VisualCS content — Support Vector Machines (sections A–M). Simulation: js/viz/svm.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  /**
   * Simplified SMO solver (Platt). Returns {alpha, b, f(x), sv indices}.
   * @param {number[][]} X points, @param {number[]} y labels ±1, @param {number} C, @param {function} K kernel
   */
  VCS.smo = function (X, y, C, K, seed = 1, tol = 1e-3, maxPasses = 12) {
    const n = X.length, a = new Array(n).fill(0); let b = 0;
    const Km = X.map(p => X.map(q => K(p, q)));
    const f = i => { let s = b; for (let j = 0; j < n; j++) if (a[j]) s += a[j] * y[j] * Km[j][i]; return s; };
    const r = VCS.rng(seed); let passes = 0, iter = 0;
    while (passes < maxPasses && iter < 4000) {
      iter++; let changed = 0;
      for (let i = 0; i < n; i++) {
        const Ei = f(i) - y[i];
        if ((y[i] * Ei < -tol && a[i] < C) || (y[i] * Ei > tol && a[i] > 0)) {
          let j = Math.floor(r.next() * (n - 1)); if (j >= i) j++;
          const Ej = f(j) - y[j], ai = a[i], aj = a[j];
          const L = y[i] !== y[j] ? Math.max(0, aj - ai) : Math.max(0, ai + aj - C);
          const H = y[i] !== y[j] ? Math.min(C, C + aj - ai) : Math.min(C, ai + aj);
          if (L === H) continue;
          const eta = 2 * Km[i][j] - Km[i][i] - Km[j][j]; if (eta >= 0) continue;
          a[j] = VCS.clamp(aj - (y[j] * (Ei - Ej)) / eta, L, H);
          if (Math.abs(a[j] - aj) < 1e-5) continue;
          a[i] = ai + y[i] * y[j] * (aj - a[j]);
          const b1 = b - Ei - y[i] * (a[i] - ai) * Km[i][i] - y[j] * (a[j] - aj) * Km[i][j];
          const b2 = b - Ej - y[i] * (a[i] - ai) * Km[i][j] - y[j] * (a[j] - aj) * Km[j][j];
          b = a[i] > 0 && a[i] < C ? b1 : a[j] > 0 && a[j] < C ? b2 : (b1 + b2) / 2;
          changed++;
        }
      }
      passes = changed === 0 ? passes + 1 : 0;
    }
    const sv = a.map((v, i) => (v > 1e-6 ? i : -1)).filter(i => i >= 0);
    return { alpha: a, b, sv, f: x => sv.reduce((s, i) => s + a[i] * y[i] * K(X[i], x), b) };
  };
  VCS.kernels = { linear: (p, q) => p[0] * q[0] + p[1] * q[1], rbf: g => (p, q) => Math.exp(-g * ((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2)) };

  VCS.defineTopic('svm', {
    tagline: 'Among all lines that separate two classes, choose the one with the <b>widest margin</b>. Only the closest points — the <b>support vectors</b> — matter. Kernels bend the boundary without leaving linear maths.',
    A: {
      what: 'A Support Vector Machine is a <b>supervised classifier</b> that finds the hyperplane separating two classes with the <b>maximum margin</b>. With soft margins it tolerates some errors; with kernels it learns non-linear boundaries.',
      why: 'Many lines can separate training data perfectly, but they generalise differently. Vapnik and colleagues (1960s–1990s) showed that maximising the margin controls model capacity, giving strong guarantees and excellent performance before deep learning dominated.',
      problem: 'Accurate classification with good generalisation, especially with many features and relatively few samples, and non-linear boundaries via the kernel trick.',
      where: 'Text classification and spam filtering, handwriting recognition, bioinformatics (protein and gene classification), image classification before CNNs, face detection pipelines.',
      happens: 'An optimiser finds weights w and bias b minimising ‖w‖ (maximising margin 2/‖w‖) subject to every point being on the correct side by at least 1 (or paying a penalty C·ξ). The solution depends only on support vectors.',
      model: '<b>The widest road between two villages.</b> Build the road so that it is as wide as possible without hitting any house; only the houses touching the road’s edges determine where it goes.',
      outcomes: ['Explain margin, hyperplane and support vectors.', 'Compute the decision function and margin width for given w, b.', 'Explain the soft-margin parameter C.', 'Explain the kernel trick and the RBF kernel’s γ.', 'Compare SVM with logistic regression.']
    },
    B: {
      title: 'Building the widest road',
      story: 'Two villages sit on either side of a valley. Engineers want a straight road that keeps as far as possible from both villages to reduce noise. The road’s position is fixed by the few houses closest to it; houses further away do not matter at all. If one house stands awkwardly in the way, they may decide to accept a little noise for that house (soft margin) rather than squeeze the road.',
      life: [['🏘️', 'Two villages', 'Two classes.'], ['🛣️', 'Road centre line', 'Decision boundary (hyperplane).'], ['↔️', 'Road width', 'Margin.'], ['🏠', 'Houses touching the edges', 'Support vectors.'], ['🤝', 'Accepting some noise', 'Soft margin (C).']],
      tech: [['w, b', 'Hyperplane parameters', 'w·x + b = 0.'], ['2/‖w‖', 'Margin width', 'Distance between the two margin lines.'], ['αᵢ > 0', 'Support vectors', 'Points with non-zero Lagrange multipliers.'], ['C', 'Penalty for violations', 'Large C → hard margin; small C → wide, tolerant margin.'], ['K(x, x′)', 'Kernel', 'Inner product in a transformed space.']],
      map: [['Road', 'Hyperplane', 'In n dimensions it is an (n−1)-dimensional flat surface.'], ['Houses on the edge', 'Support vectors', 'Moving any other point (without crossing the margin) does not change the solution.'], ['Curved road through hills', 'Kernel trick', 'The road is straight in a higher-dimensional feature space; it only looks curved in the original space.']],
      reality: 'Training is a convex quadratic programming problem (global optimum), typically solved with SMO (libsvm). Kernel SVMs cost O(n²)–O(n³), so they are used for thousands to hundreds of thousands of samples, not billions.'
    },
    C: {
      intro: 'Primal objective (soft margin) and decision function.',
      math: `<div class="formula">min<sub>w,b,ξ</sub>&nbsp; <span class="fp c3" data-tip="<b>Margin term</b>Smaller ‖w‖ = wider margin 2/‖w‖.">½‖w‖²</span> + <span class="fp c2" data-tip="<b>Penalty</b>C times total slack (margin violations).">C Σ ξ<sub>i</sub></span>&nbsp;&nbsp; s.t.&nbsp; y<sub>i</sub>(w·x<sub>i</sub> + b) ≥ 1 − ξ<sub>i</sub>, ξ<sub>i</sub> ≥ 0</div>
        <div class="formula">f(x) = sign( Σ<sub>i∈SV</sub> <span class="fp c4">α<sub>i</sub></span> y<sub>i</sub> <span class="fp c5" data-tip="<b>Kernel</b>Linear: x·x′. RBF: exp(−γ‖x − x′‖²).">K(x<sub>i</sub>, x)</span> + b )&nbsp;&nbsp;&nbsp; margin = 2 / ‖w‖</div>
        <div class="fp-legend"><div class="c3"><b>Hinge loss</b> max(0, 1 − y·f(x))</div><div class="c5"><b>RBF</b> K = exp(−γ‖x − x′‖²)</div><div class="c4"><b>Polynomial</b> K = (x·x′ + c)<sup>d</sup></div></div>`,
      diagram: {
        w: 1100, h: 200, title: 'SVM training and prediction', desc: 'Labelled data and a kernel feed a quadratic programming solver (SMO) that finds Lagrange multipliers; points with non-zero multipliers are support vectors; the decision function uses only them; the sign gives the class.',
        nodes: [['d', 20, 60, 150, 80, 'Labelled data', 'y ∈ {−1, +1}', 'slate'], ['k', 200, 60, 150, 80, 'Kernel K', 'linear / RBF / poly', 'purple'], ['qp', 380, 60, 170, 80, 'Solve QP (SMO)', 'maximise margin', 'blue'], ['sv', 580, 60, 160, 80, 'Support vectors', 'αᵢ > 0', 'red'], ['f', 770, 60, 160, 80, 'f(x) = Σαᵢyᵢ K + b', 'decision function', 'green'], ['y', 960, 60, 120, 80, 'sign(f)', 'class', 'p']],
        edges: [['d', 'k', ''], ['k', 'qp', ''], ['qp', 'sv', ''], ['sv', 'f', ''], ['f', 'y', '']]
      },
      legend: [['blue', 'Optimisation'], ['red', 'Support vectors'], ['purple', 'Kernel']]
    },
    D: {
      intro: 'Step from “many possible lines” to the maximum-margin line found by SMO. Support vectors are circled; dashed lines are the margins. Then add an outlier and drag <b>C</b>, and finally switch to ring-shaped data and the <b>RBF kernel</b> (drag γ).',
      whatif: 'Small C: wide margin that ignores the outlier. Huge C: the margin collapses to accommodate it. Large γ: the RBF boundary wraps around individual points (overfitting).',
      reality: 'Always scale features before SVMs; tune C and γ jointly with cross-validated grid search.'
    },
    E: [
      ['Labelled, scaled data', 'Two classes coded −1 and +1, features scaled.', 'Margins are distances, so scale matters.', 'Preprocessing', 'Raw data', 'Scaled X, y', 'Consider separating lines.'],
      ['Many separating hyperplanes', 'Infinitely many lines may separate the training data.', 'We need a principled choice.', 'Geometry', 'X, y', 'Candidate lines', 'Pick the widest margin.'],
      ['Maximise the margin', 'Solve the QP: minimise ½‖w‖² subject to yᵢ(w·xᵢ + b) ≥ 1.', 'A wide margin generalises better.', 'QP solver (SMO)', 'X, y, C', 'w, b, α', 'Identify support vectors.'],
      ['Support vectors define the boundary', 'Points with αᵢ > 0 lie on or inside the margin; all others have αᵢ = 0.', 'The model is sparse and robust to far-away points.', 'Solution structure', 'α', 'SV set', 'Handle noise.'],
      ['Soft margin with C', 'Allow violations ξᵢ with penalty C.', 'Real data overlaps or has outliers.', 'Regularisation', 'C', 'Trade-off margin vs errors', 'Handle non-linearity.'],
      ['Kernel trick', 'Replace dot products with K(x, x′) to work in a higher-dimensional feature space implicitly.', 'Linear separation in feature space = curved boundary in input space.', 'Kernel', 'K, γ', 'Non-linear decision function', 'Predict.']
    ],
    F: [
      { term: 'Hyperplane', def: 'A flat decision surface w·x + b = 0 (a line in 2-D).', purpose: 'Separates the classes.', how: 'Points with w·x + b > 0 → +1, < 0 → −1.', example: '2x₁ − x₂ − 3 = 0.', related: 'Margin', deep: '<p>w is perpendicular to the hyperplane; |w·x + b|/‖w‖ is a point’s distance to it.</p>' },
      { term: 'Margin', def: 'The distance between the hyperplane and the nearest points of either class (2/‖w‖ between the two margin lines).', purpose: 'Larger margin → better generalisation.', how: 'Maximised by minimising ‖w‖.', example: '‖w‖ = 0.5 → margin width 4.', related: 'Support vectors', deep: '<p>Statistical learning theory links the margin to VC-dimension bounds on generalisation error.</p>' },
      { term: 'Support vectors', alias: ['support vector'], def: 'Training points lying on or inside the margin (αᵢ > 0).', purpose: 'They alone determine the boundary.', how: 'Identified by the solver.', example: '3 of 60 points are support vectors.', related: 'Sparsity', deep: '<p>Prediction cost scales with the number of support vectors, not the training set size.</p>' },
      { term: 'Soft margin (C)', alias: ['c', 'soft margin', 'slack'], def: 'Allowing margin violations ξᵢ with penalty C.', purpose: 'Handle noise and overlap.', how: 'Large C: few violations, narrow margin (risk overfitting). Small C: wider margin, more violations.', example: 'C = 0.1 vs C = 100.', related: 'Regularisation', deep: '<p>Equivalent to minimising hinge loss + (1/(2C))‖w‖²: C is the inverse of the regularisation strength.</p>' },
      { term: 'Kernel trick', alias: ['kernel', 'rbf', 'gamma'], def: 'Computing inner products in a high-dimensional feature space via a kernel function, without computing the mapping.', purpose: 'Non-linear boundaries with linear-algebra efficiency.', how: 'Replace xᵢ·xⱼ with K(xᵢ, xⱼ) in the dual problem.', example: 'RBF: exp(−γ‖x − x′‖²).', related: 'Mercer’s theorem', deep: '<p>The RBF kernel corresponds to an infinite-dimensional feature space. Large γ = narrow bumps (complex boundary); small γ = smooth boundary.</p>' },
      { term: 'Hinge loss', def: 'max(0, 1 − y·f(x)).', purpose: 'Loss minimised by SVMs.', how: 'Zero for points beyond the margin on the correct side; grows linearly otherwise.', example: 'y·f = 0.4 → loss 0.6.', related: 'Log-loss', deep: '<p>Unlike log-loss, hinge loss is exactly zero for confidently correct points, which produces sparse solutions.</p>' },
      { term: 'Dual problem & SMO', alias: ['smo', 'dual'], def: 'Reformulation of the SVM in terms of α multipliers; SMO optimises two αs at a time analytically.', purpose: 'Enables kernels and efficient solving.', how: 'max Σα − ½ΣΣαᵢαⱼyᵢyⱼK(xᵢ, xⱼ), 0 ≤ αᵢ ≤ C, Σαᵢyᵢ = 0.', example: 'libsvm uses an SMO-type algorithm.', related: 'Lagrange multipliers', deep: '<p>KKT conditions: αᵢ = 0 (outside margin), 0 < αᵢ < C (on margin), αᵢ = C (inside margin/misclassified).</p>' }
    ],
    G: function () {
      const X = [[1, 1], [2, 1], [1, 2], [4, 4], [5, 4], [4, 5]], y = [-1, -1, -1, 1, 1, 1];
      const m = VCS.smo(X, y, 1000, VCS.kernels.linear, 3, 1e-6, 40);
      const w = [0, 1].map(d => m.sv.reduce((s, i) => s + m.alpha[i] * y[i] * X[i][d], 0));
      const nw = Math.hypot(w[0], w[1]), f = v => VCS.fmt(v, 3);
      return {
        intro: 'Six separable points (class −1 near the origin, +1 farther out). Hard margin (very large C). Solved live by SMO.',
        steps: [
          ['Data', `<div class="calc">${X.map((p, i) => `x${i + 1} = (${p.join(', ')}), y = ${y[i] > 0 ? '+1' : '−1'}`).join('\n')}</div>`],
          ['Solution', `<div class="calc">support vectors: ${m.sv.map(i => 'x' + (i + 1)).join(', ')}  (α = ${m.sv.map(i => f(m.alpha[i])).join(', ')})\nw = Σ αᵢ yᵢ xᵢ = (${f(w[0])}, ${f(w[1])})   b = ${f(m.b)}\nhyperplane: ${f(w[0])}x₁ + ${f(w[1])}x₂ + (${f(m.b)}) = 0</div>`],
          ['Margin', `<div class="calc">‖w‖ = ${f(nw)}   margin width = 2/‖w‖ = <span class="hl">${f(2 / nw)}</span></div>`],
          ['Check the constraints yᵢ(w·xᵢ + b) ≥ 1', `<div class="calc">${X.map((p, i) => `x${i + 1}: ${f(y[i] * (w[0] * p[0] + w[1] * p[1] + m.b))}${m.sv.includes(i) ? '  ← on the margin (support vector)' : ''}`).join('\n')}</div>`]
        ],
        result: `<p>Maximum-margin boundary ${f(w[0])}x₁ + ${f(w[1])}x₂ + ${f(m.b)} = 0 with width ${f(2 / nw)}; only ${m.sv.length} support vectors determine it.</p>`,
        interpret: 'By symmetry the boundary sits halfway between (2,1)/(1,2) and (4,4). Deleting x1 (not a support vector) would not change the solution at all.',
        tryit: ['Classify the new point (3, 3) with this SVM and give its functional margin y·f only if its true label is +1.', `<div class="calc">f(3,3) = ${f(w[0])}×3 + ${f(w[1])}×3 + (${f(m.b)}) = <span class="hl">${f(3 * w[0] + 3 * w[1] + m.b)}</span> → class ${3 * w[0] + 3 * w[1] + m.b >= 0 ? '+1' : '−1'} (inside the margin since |f| &lt; 1)</div>`]
      };
    },
    H: {
      tables: [{ title: 'SVM vs logistic regression vs KNN', head: ['Aspect', 'SVM', 'Logistic regression', 'KNN'], rows: [['Objective', 'Maximise margin (hinge loss)', 'Maximise likelihood (log-loss)', 'None (lazy)'], ['Output', 'Class (scores; probabilities need calibration)', 'Probabilities', 'Class / vote share'], ['Non-linear', 'Kernels', 'Feature engineering', 'Naturally'], ['Sparse model', 'Yes (support vectors)', 'No', 'No (stores all)'], ['Scaling needed', 'Yes', 'Recommended', 'Yes'], ['Large n (millions)', 'Kernel SVM slow; linear OK', 'Fast', 'Slow predictions']] }],
      choose: { options: ['Linear SVM', 'Kernel SVM (RBF)', 'Logistic regression'], questions: [['High-dimensional sparse data (text)?', [3, 0, 2], [0, 2, 1], 'Linear SVMs excel on text.'], ['Clearly non-linear boundary, moderate n (< 100k)?', [0, 3, 0], [2, 0, 2], 'RBF kernel captures curves.'], ['Need calibrated probabilities?', [0, 0, 3], [2, 2, 0], 'Logistic regression outputs probabilities directly.']] }
    },
    I: {
      adv: [['Max-margin generalisation', 'Strong performance with limited data.'], ['Effective in high dimensions', 'Even when features > samples.'], ['Kernel flexibility', 'Non-linear boundaries.'], ['Sparse solution', 'Only support vectors stored.'], ['Convex', 'Global optimum.']],
      dis: [['Slow for large n', 'Kernel matrix O(n²).'], ['Hyper-parameter sensitive', 'C and γ need tuning.'], ['No native probabilities', 'Needs Platt scaling.'], ['Less interpretable', 'Especially with kernels.']],
      lim: [['Millions of samples with kernels', 'Use linear SVM or neural nets.'], ['Heavily overlapping noisy classes', 'Many SVs, slow, mediocre.'], ['Unscaled features', 'Margins distorted.']],
      apps: [['Text classification', 'Spam, sentiment, topic labelling.'], ['Bioinformatics', 'Protein/gene classification.'], ['Handwriting recognition', 'Classic MNIST results.'], ['Image classification', 'HOG + SVM pedestrian detection.'], ['Finance', 'Credit and bankruptcy prediction.']]
    },
    J: {
      defs: [['SVM', `A ${kw('supervised')} classifier that finds the ${kw('maximum-margin hyperplane')}, defined by ${kw('support vectors')}.`], ['Kernel trick', `Using ${kw('K(x, x′)')} to compute inner products in a ${kw('higher-dimensional space')} implicitly.`], ['Soft margin', `Allowing ${kw('slack ξ')} with penalty ${kw('C')} for violations.`]],
      two: [['What are support vectors?', '<p>Training points <mark class="kw">on or inside the margin</mark> (αᵢ > 0) that determine the hyperplane.</p>'], ['Effect of large C?', '<p>Penalises violations heavily → <mark class="kw">narrow margin</mark>, risk of <mark class="kw">overfitting</mark>.</p>'], ['Name two kernels.', '<p><mark class="kw">RBF</mark> exp(−γ‖x − x′‖²) and <mark class="kw">polynomial</mark> (x·x′ + c)ᵈ.</p>']],
      five: [['Explain the maximum-margin hyperplane with a diagram.', '<pre>  +  +        ← margin line w·x+b = +1\n ──────────   ← hyperplane w·x+b = 0\n  −  −        ← margin line w·x+b = −1</pre><p>Explain margin = 2/‖w‖, support vectors, constraint yᵢ(w·xᵢ + b) ≥ 1, optimisation min ½‖w‖².</p>'], ['Explain the kernel trick with an example.', '<ul><li>Non-linear data (rings) cannot be split by a line.</li><li>Map φ(x) = (x₁, x₂, x₁² + x₂²): rings become separable by a plane.</li><li>The dual only needs φ(x)·φ(x′) = K(x, x′).</li><li>RBF kernel gives infinite-dimensional φ.</li><li>γ controls flexibility.</li></ul>']],
      ten: [['Explain SVM classification: hard and soft margin formulations, support vectors, the dual and kernel trick, with an example.', '<p>Introduction → geometry and margin → hard-margin QP → soft margin and C → dual + SMO → support vectors (KKT) → kernel trick (RBF, γ) → worked example (Section G) → comparison with logistic regression → conclusion.</p>']],
      compare: [['Compare SVM and logistic regression.', '<p>Use the Section H table: objective, output, non-linearity, sparsity, scalability.</p>']],
      numerical: [['An SVM has w = (2, −1), b = −3. Classify (3, 1) and (1, 2), and compute the margin width.', '<div class="calc">f(3,1) = 6 − 1 − 3 = 2 → <span class="hl">+1</span>\nf(1,2) = 2 − 2 − 3 = −3 → <span class="hl">−1</span>\n‖w‖ = √5 = 2.236 → margin = 2/2.236 = <span class="hl">0.894</span></div>']],
      marks: '<ul class="mb-0"><li>Margin/hyperplane definitions: 2.</li><li>Optimisation formulation: 2.</li><li>Support vectors + soft margin: 2.</li><li>Kernel trick: 2.</li><li>Example/comparison: 2.</li></ul>',
      keywords: ['hyperplane', 'margin', 'maximum margin', 'support vectors', 'soft margin', 'slack', 'C parameter', 'hinge loss', 'kernel trick', 'RBF', 'gamma', 'dual problem']
    },
    K: [
      { t: 'mcq', q: 'Which points determine an SVM’s decision boundary?', o: ['All training points equally', 'Only the support vectors', 'Only misclassified points', 'The class centroids'], a: 1, why: 'Points with αᵢ > 0 (support vectors) alone define w and b.', no: ['Most points have α = 0.', null, 'Support vectors also include points exactly on the margin.', 'SVMs do not use centroids.'] },
      { t: 'num', q: 'w = (3, 4). What is the margin width 2/‖w‖?', a: 0.4, tol: 0.001, why: '‖w‖ = 5 → 2/5 = 0.4.' },
      { t: 'tf', q: 'True or false: increasing C makes the margin wider.', a: false, why: 'False. Large C penalises violations, usually narrowing the margin.' },
      { t: 'fill', q: 'Using K(x, x′) instead of explicit feature maps is called the kernel ____.', a: ['trick'], why: 'The kernel trick.' },
      { t: 'scn', q: 'An RBF SVM has 100% training accuracy and poor test accuracy. Which change helps?', o: ['Increase γ', 'Decrease γ and/or C', 'Remove scaling', 'Use more support vectors'], a: 1, why: 'Large γ/C fit noise; smaller values smooth the boundary.', no: ['More overfitting.', null, 'Worse.', 'Not controllable directly.'] },
      { t: 'num', q: 'Hinge loss for a point with y·f(x) = 0.3?', a: 0.7, tol: 0.001, why: 'max(0, 1 − 0.3) = 0.7.' },
      { t: 'order', q: 'Order building a kernel SVM.', o: ['Scale features', 'Choose kernel and hyper-parameters (C, γ)', 'Solve the dual QP (e.g. SMO)', 'Keep support vectors (α > 0)', 'Predict with sign(Σαᵢyᵢ K(xᵢ, x) + b)'], why: 'Preprocess → configure → optimise → sparse model → predict.' },
      { t: 'match', q: 'Match parameter to effect.', o: [['Large C', 'Narrow margin, few violations'], ['Small C', 'Wide margin, more violations'], ['Large γ (RBF)', 'Wiggly boundary'], ['Small γ (RBF)', 'Smooth boundary']], why: 'Bias–variance controls for SVMs.' },
      { t: 'mcq', q: 'An SVM classifies x by…', o: ['Probability > 0.5', 'Sign of w·x + b (or kernel sum)', 'Nearest centroid', 'Majority of neighbours'], a: 1, why: 'Decision function sign.', no: ['Logistic regression.', null, 'Nearest centroid classifier.', 'KNN.'] },
      { t: 'tf', q: 'True or false: the SVM training problem is convex, so it has a global optimum.', a: true, why: 'True — a convex QP.' }
    ],
    L: { scenario: 'A friend classifying product reviews as positive/negative asks why their professor recommends an SVM.', model: '<p>“Many lines (or hyperplanes, with thousands of word features) can separate positive from negative reviews in your training data. An SVM picks the one with the <b>widest margin</b> — the biggest safety gap — because that tends to work best on new reviews. Only the reviews closest to the boundary, the <b>support vectors</b>, decide where it goes. If some reviews are ambiguous, a <b>soft margin</b> lets a few sit on the wrong side; the setting <b>C</b> controls how strict that is. If the pattern isn’t straight-line separable, a <b>kernel</b> lets it draw curved boundaries. For text, a linear SVM is fast and very accurate; just scale features and tune C.”</p>', checklist: ['Maximum margin idea', 'Support vectors', 'Soft margin and C', 'Kernel trick for non-linear', 'Works well in high dimensions (text)', 'Scaling/tuning needed'] },
    M: {
      myths: [['SVMs output probabilities.', 'They output scores; probabilities need calibration.', ''], ['All points affect the boundary.', 'Only support vectors do.', ''], ['Kernels compute the high-dimensional features explicitly.', 'They compute inner products directly.', ''], ['Large C = more regularisation.', 'Large C = less regularisation.', ''], ['SVMs scale to billions of samples.', 'Kernel SVMs are quadratic in n.', '']],
      sheet: { def: 'Supervised classifier finding the maximum-margin hyperplane; soft margin with C; non-linear via kernels.', flow: 'scale → choose kernel, C (γ) → solve QP / SMO → support vectors (α > 0) → f(x) = Σαᵢyᵢ K(xᵢ, x) + b → sign', points: ['Margin = 2/‖w‖; minimise ½‖w‖².', 'Support vectors alone define the boundary.', 'C: large → narrow margin; small → wide.', 'RBF γ: large → wiggly; small → smooth.', 'Hinge loss max(0, 1 − y·f).'], keywords: ['margin', 'support vectors', 'kernel trick', 'C', 'hyperplane'] }
    }
  });
})();
