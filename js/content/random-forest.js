/* VisualCS content — Random forest (sections A–M). Simulation: js/viz/random-forest.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  VCS.defineTopic('random-forest', {
    tagline: 'Train many <b>different</b> decision trees — each on a <b>bootstrap sample</b> and using <b>random feature subsets</b> — then let them <b>vote</b>. Many noisy experts beat one overconfident expert.',
    A: {
      what: 'A random forest is an <b>ensemble</b> of decision trees. Each tree is trained on a random bootstrap sample of the data and considers only a random subset of features at each split; predictions are combined by majority vote (classification) or averaging (regression).',
      why: 'Single decision trees are interpretable but <b>high-variance</b>: a small change in data gives a very different tree and they overfit. Leo Breiman (2001) combined bagging (1996) with random feature selection to decorrelate trees, so averaging them cancels much of the variance.',
      problem: 'Accurate, robust predictions on tabular data with little tuning, plus built-in error estimates (out-of-bag) and feature importance.',
      where: 'Credit scoring and fraud detection in banks, customer churn, medical risk prediction, remote sensing (land-cover classification), Kinect body-part recognition (Microsoft), and a default baseline in Kaggle-style tabular problems.',
      happens: 'For b = 1…B: draw n rows with replacement, grow a deep tree choosing the best split among m random features at each node. To predict, every tree votes and the majority wins.',
      model: '<b>Wisdom of a diverse crowd.</b> Ask 100 people who each studied a slightly different set of past cases and looked at different clues; their mistakes are partly independent, so the majority is right more often than any one of them.',
      outcomes: ['Explain bootstrap sampling and why ~36.8% of rows are out-of-bag.', 'Explain random feature selection (max_features) and why it decorrelates trees.', 'Combine tree predictions by majority vote and average.', 'Compute and interpret OOB error and feature importance.', 'Contrast bagging with boosting.']
    },
    B: {
      title: 'A panel of doctors',
      story: 'A hospital asks 50 doctors for a diagnosis. Each doctor trained on a different random selection of past patient files (some files seen twice, some never), and each is only allowed to look at a few randomly chosen test results when reasoning. Individually they make different mistakes; the majority diagnosis is far more reliable than any single doctor.',
      life: [['🩺', 'Doctors', 'Individual trees.'], ['📂', 'Random selection of past files', 'Bootstrap sample.'], ['🔬', 'Only some test results allowed', 'Random feature subset per split.'], ['🗳️', 'Majority diagnosis', 'Voting.'], ['📋', 'Files a doctor never saw', 'Out-of-bag samples for honest testing.']],
      tech: [['🌲', 'Decision tree', 'Base learner, grown deep.'], ['🎲', 'Bootstrap', 'n draws with replacement.'], ['🔀', 'max_features (m)', '√p features per split for classification.'], ['🗳️', 'Aggregation', 'Majority vote / mean.'], ['📊', 'OOB error', 'Each row predicted by trees that did not train on it.']],
      map: [['Different training files', 'Bootstrap samples', 'Samples are drawn with replacement, so duplicates are normal.'], ['Different test results considered', 'Random feature subsets', 'Re-drawn at every split, not once per tree.'], ['Majority diagnosis', 'Voting', 'Soft voting averages class probabilities rather than counting votes.']],
      reality: 'Averaging B trees with pairwise correlation ρ and variance σ² gives variance ρσ² + (1 − ρ)σ²/B. More trees shrink the second term; random features shrink ρ. Bias stays about the same as one deep tree.'
    },
    C: {
      intro: 'Bagging + random feature selection.',
      math: `<div class="formula">ŷ(x) = majority{ T₁(x), T₂(x), …, T<sub>B</sub>(x) }&nbsp;&nbsp;&nbsp; (regression: ŷ = (1/B) Σ T<sub>b</sub>(x))</div>
        <div class="formula" style="font-size:1.1rem">P(row not in a bootstrap sample) = (1 − 1/n)<sup>n</sup> → e<sup>−1</sup> ≈ 0.368</div>`,
      diagram: {
        w: 1100, h: 300, title: 'Random forest architecture', desc: 'The training set is resampled with replacement into B bootstrap samples; each grows a tree using random feature subsets at each split; for a new input every tree predicts and the votes are aggregated into the final prediction; out-of-bag rows estimate error.',
        nodes: [['d', 20, 110, 150, 80, 'Training data', 'n rows, p features', 'slate'], ['b1', 220, 20, 150, 60, 'Bootstrap 1', 'n draws w/ replacement', 'amber'], ['b2', 220, 120, 150, 60, 'Bootstrap 2', '', 'amber'], ['bB', 220, 220, 150, 60, 'Bootstrap B', '', 'amber'], ['t1', 410, 20, 160, 60, 'Tree 1', 'random m features / split', 'green'], ['t2', 410, 120, 160, 60, 'Tree 2', '', 'green'], ['tB', 410, 220, 160, 60, 'Tree B', '', 'green'], ['x', 610, 120, 130, 60, 'New input x', '', 'blue'], ['vote', 780, 110, 140, 80, 'Aggregate', 'vote / average', 'purple'], ['y', 960, 110, 120, 80, 'Prediction', '+ OOB error', 'p']],
        edges: [['d', 'b1', ''], ['d', 'b2', ''], ['d', 'bB', ''], ['b1', 't1', ''], ['b2', 't2', ''], ['bB', 'tB', ''], ['t1', 'vote', '', { via: [[760, 50]] }], ['t2', 'x', '', { dash: true }], ['x', 'vote', ''], ['tB', 'vote', '', { via: [[760, 250]] }], ['vote', 'y', '']]
      },
      legend: [['amber', 'Bootstrap samples'], ['green', 'Trees'], ['purple', 'Aggregation']]
    },
    D: {
      intro: 'Six trees are grown on six bootstrap samples (big dots = in the sample, faded = out-of-bag). Each tree’s decision regions differ. Then all six vote on a query point ✚, and the forest’s combined boundary and OOB accuracy are shown.',
      whatif: 'Turn <b>random features</b> off (plain bagging) and compare how similar the trees become. Increase the number of trees with the slider and watch the boundary smooth out.',
      reality: 'Typical forests use 100–1,000 trees, max_features = √p for classification (p/3 for regression), and fully grown trees (scikit-learn RandomForestClassifier).'
    },
    E: [
      ['Training data', 'Start with n labelled rows.', 'The forest will resample them.', 'Dataset', 'Rows', 'Training set', 'Bootstrap.'],
      ['Bootstrap sample', 'Draw n rows with replacement for each tree.', 'Different data → different trees.', 'Sampler', 'Training set', 'Sample + OOB rows', 'Grow a tree.'],
      ['Grow a tree with random features', 'At each split choose the best split among m randomly chosen features.', 'Decorrelates trees.', 'Tree learner', 'Bootstrap sample', 'Deep tree', 'Repeat.'],
      ['Repeat for B trees', 'Build many trees independently (parallelisable).', 'Averaging many decorrelated trees reduces variance.', 'Ensemble builder', 'B samples', 'B trees', 'Predict.'],
      ['Aggregate predictions', 'Each tree votes; majority (or mean probability) wins.', 'Errors of individual trees cancel.', 'Voting', 'New x', 'Final class', 'Estimate error.'],
      ['OOB error & importance', 'Predict each row with trees that did not see it; sum impurity decreases per feature.', 'Free validation and interpretability.', 'OOB evaluator', 'Trees + OOB rows', 'OOB accuracy, importances', 'Tune / deploy.']
    ],
    F: [
      { term: 'Ensemble learning', alias: ['ensemble'], def: 'Combining several models to get better predictions than any one.', purpose: 'Reduce variance (bagging) or bias (boosting).', how: 'Average, vote or weight member predictions.', example: '100 trees voting.', related: 'Bagging, boosting', deep: '<p>Ensembles work when members are accurate and <b>diverse</b> (errors not perfectly correlated).</p>' },
      { term: 'Bagging', alias: ['bootstrap aggregating'], def: 'Bootstrap AGGregatING: train models on bootstrap samples and average them.', purpose: 'Reduce variance of unstable learners.', how: 'B samples with replacement → B models → vote/average.', example: 'Bagged trees.', related: 'Bootstrap', deep: '<p>Breiman (1996). Works best for high-variance, low-bias learners like deep trees; does little for stable models like linear regression.</p>' },
      { term: 'Bootstrap sample', alias: ['bootstrap', 'out-of-bag', 'oob'], def: 'A sample of n rows drawn with replacement from n rows.', purpose: 'Creates different training sets.', how: 'About 63.2% unique rows; 36.8% left out (out-of-bag).', example: 'Row 7 appears 3 times, row 12 never.', related: 'OOB error', deep: '<p>OOB error is nearly as good as cross-validation and comes for free.</p>' },
      { term: 'Random feature subset', alias: ['max_features', 'feature bagging'], def: 'At each split only m randomly chosen features are considered.', purpose: 'Decorrelates trees by stopping the strongest feature from dominating every tree.', how: 'm ≈ √p (classification), p/3 (regression).', example: 'p = 16 → consider 4 features per split.', related: 'Correlation', deep: '<p>Without it (plain bagging), all trees tend to split on the same strong features first and remain correlated.</p>' },
      { term: 'Majority voting', alias: ['voting', 'soft voting'], def: 'Final class = most common class among tree predictions.', purpose: 'Aggregate classification.', how: 'Hard voting counts labels; soft voting averages probabilities.', example: '4 of 6 trees say “spam” → spam.', related: 'Averaging', deep: '<p>scikit-learn averages class probabilities (soft voting).</p>' },
      { term: 'Feature importance', alias: ['importance'], def: 'How much each feature reduces impurity across all trees (or how much accuracy drops when it is permuted).', purpose: 'Interpretability.', how: 'Mean decrease in impurity (MDI) or permutation importance.', example: 'Income 0.42, age 0.21…', related: 'Gini', deep: '<p>MDI is biased toward high-cardinality features; permutation importance on held-out data is more reliable.</p>' },
      { term: 'Boosting', alias: ['gradient boosting', 'adaboost', 'xgboost'], def: 'Sequential ensemble where each model focuses on the errors of the previous ones.', purpose: 'Reduce bias.', how: 'AdaBoost reweights samples; gradient boosting fits residuals.', example: 'XGBoost, LightGBM.', related: 'Bagging', deep: '<p>Bagging = parallel, independent, variance reduction; boosting = sequential, dependent, bias reduction, more prone to overfitting noise without regularisation.</p>' }
    ],
    G: function () {
      const n = 10, f = x => VCS.fmt(x, 4);
      const r = VCS.rng(5); const sample = Array.from({ length: n }, () => r.int(1, n));
      const uniq = Array.from(new Set(sample)).sort((a, b) => a - b), oob = Array.from({ length: n }, (_, i) => i + 1).filter(i => !uniq.includes(i));
      const votes = ['Yes', 'No', 'Yes', 'Yes', 'No', 'Yes', 'Yes'];
      return {
        intro: 'A tiny dataset of 10 loan applications (rows 1–10) and a forest of 7 trees.',
        steps: [
          ['One bootstrap sample', `<div class="calc">draw 10 rows with replacement: ${sample.join(', ')}\nunique rows in sample: ${uniq.join(', ')}  (${uniq.length} of 10)\nout-of-bag rows: <span class="hl">${oob.join(', ') || 'none'}</span></div>`],
          ['Expected out-of-bag fraction', `<div class="calc">P(row never drawn) = (1 − 1/10)¹⁰ = ${f(Math.pow(0.9, 10))}\nas n → ∞: (1 − 1/n)ⁿ → e⁻¹ = ${f(Math.exp(-1))}</div>`],
          ['Random features', '<p>With p = 9 features and max_features = √9 = 3, each split in each tree examines only 3 random features — e.g. tree 1’s root considers {income, age, loan amount}, tree 2’s root {credit score, employment, region}.</p>'],
          ['Voting for a new applicant', `<div class="calc">tree votes: ${votes.join(', ')}\nYes = ${votes.filter(v => v === 'Yes').length}, No = ${votes.filter(v => v === 'No').length} → prediction <span class="hl">Yes (approve)</span>  (vote share ${f(votes.filter(v => v === 'Yes').length / votes.length)})</div>`],
          ['OOB error', '<p>Suppose OOB predictions are correct for 852 of 1,000 rows (each row voted on only by trees that did not train on it): OOB accuracy = 0.852, OOB error = 0.148 — an honest estimate without a separate test set.</p>']
        ],
        result: '<p>The forest approves the applicant with 5 of 7 votes; about 37% of rows are out-of-bag for any tree, giving a free validation estimate.</p>',
        interpret: 'Disagreement between trees (5 vs 2) also indicates uncertainty: a 5/7 vote is less certain than 7/7.',
        tryit: ['With n = 4 rows, what is the probability that a particular row is out-of-bag for one tree? And how many features per split for p = 25 (classification)?', `<div class="calc">(1 − 1/4)⁴ = 0.75⁴ = <span class="hl">${f(Math.pow(0.75, 4))}</span>\nm = √25 = <span class="hl">5</span></div>`]
      };
    },
    H: {
      tables: [{ title: 'Decision tree vs random forest vs gradient boosting', head: ['Aspect', 'Single tree', 'Random forest (bagging)', 'Gradient boosting'], rows: [['Training', 'One tree', 'Many independent trees (parallel)', 'Trees in sequence on residuals'], ['Reduces', '—', 'Variance', 'Bias (and variance with shrinkage)'], ['Overfitting risk', 'High', 'Low; more trees never hurt accuracy', 'Medium; needs learning rate/early stopping'], ['Tuning effort', 'Low', 'Low', 'Higher'], ['Interpretability', 'High', 'Low (importances)', 'Low (importances, SHAP)']] }, { title: 'Bagging vs boosting', head: ['Aspect', 'Bagging', 'Boosting'], rows: [['Order', 'Parallel', 'Sequential'], ['Sample weighting', 'Uniform bootstrap', 'Focus on previous errors'], ['Goal', 'Lower variance', 'Lower bias'], ['Example', 'Random forest', 'AdaBoost, XGBoost']] }],
      choose: { options: ['Random forest', 'Gradient boosting', 'Single tree'], questions: [['Do you want strong accuracy with almost no tuning?', [3, 1, 0], [0, 2, 1], 'Forests work well with defaults.'], ['Are you willing to tune carefully for the last bit of accuracy?', [1, 3, 0], [2, 0, 1], 'Boosting often wins with tuning.'], ['Must the model be explained as a few rules?', [0, 0, 3], [2, 2, 0], 'Only a single small tree is readable.']] }
    },
    I: {
      adv: [['High accuracy', 'Strong default for tabular data.'], ['Robust to overfitting', 'Averaging reduces variance.'], ['Little preprocessing', 'No scaling; handles mixed features.'], ['OOB estimate', 'Free validation.'], ['Parallel training', 'Trees are independent.']],
      dis: [['Less interpretable', 'Hundreds of trees.'], ['Memory/latency', 'Large models, slower predictions.'], ['Extrapolation', 'Cannot predict beyond training range.'], ['Biased importances', 'MDI favours high-cardinality features.']],
      lim: [['Very high-dimensional sparse data (text)', 'Linear models often better.'], ['Need for extrapolation/trends', 'Use regression models.'], ['Strict real-time on tiny devices', 'Model size may be too large.']],
      apps: [['Banking', 'Credit risk and fraud detection.'], ['Healthcare', 'Disease risk from patient records.'], ['Remote sensing', 'Land-cover classification from satellite bands.'], ['E-commerce', 'Churn and propensity models.'], ['Microsoft Kinect', 'Body-part recognition from depth images.']]
    },
    J: {
      defs: [['Random forest', `An ${kw('ensemble')} of ${kw('decision trees')} trained on ${kw('bootstrap samples')} with ${kw('random feature subsets')}, combined by ${kw('majority voting')}.`], ['Bagging', `${kw('Bootstrap aggregating')}: averaging models trained on resampled data to ${kw('reduce variance')}.`], ['OOB error', `Error estimated on ${kw('out-of-bag')} rows not used to train each tree.`]],
      two: [['Why does a random forest reduce overfitting compared to one tree?', '<p>Averaging many <mark class="kw">decorrelated</mark> high-variance trees <mark class="kw">reduces variance</mark>.</p>'], ['What fraction of rows is out-of-bag on average?', '<p>(1 − 1/n)ⁿ ≈ <mark class="kw">e⁻¹ ≈ 36.8%</mark>.</p>'], ['Differentiate bagging and boosting (one line).', '<p>Bagging trains models <mark class="kw">independently in parallel</mark>; boosting trains them <mark class="kw">sequentially on previous errors</mark>.</p>']],
      five: [['Explain the random forest algorithm with a diagram.', '<p>Draw data → B bootstrap samples → B trees (random m features per split) → votes → prediction. Explain each step and OOB error (1 mark each).</p>'], ['Explain how random feature selection helps.', '<ul><li>Strong features would dominate every bagged tree.</li><li>Random m features force different splits.</li><li>Lower correlation ρ between trees.</li><li>Ensemble variance ρσ² + (1 − ρ)σ²/B falls.</li><li>m = √p classification, p/3 regression.</li></ul>']],
      ten: [['Discuss ensemble methods with emphasis on random forests, including bootstrapping, random feature selection, voting, OOB error, feature importance and comparison with boosting.', '<p>Introduction to ensembles → bagging and bootstrap (63.2/36.8%) → random features → voting → OOB → importance → bias–variance explanation → comparison with boosting → applications → conclusion.</p>']],
      compare: [['Compare bagging and boosting.', '<p>Use the Section H table.</p>']],
      numerical: [['A forest of 9 trees outputs P(class = 1) of 0.9, 0.8, 0.4, 0.7, 0.3, 0.6, 0.55, 0.2, 0.65 for an input. Give the hard-vote and soft-vote predictions (threshold 0.5).', '<div class="calc">hard: trees with p ≥ 0.5 → 0.9, 0.8, 0.7, 0.6, 0.55, 0.65 = 6 votes for 1, 3 for 0 → <span class="hl">class 1</span>\nsoft: mean = (0.9+0.8+0.4+0.7+0.3+0.6+0.55+0.2+0.65)/9 = 5.1/9 = <span class="hl">0.567</span> → class 1</div>']],
      marks: '<ul class="mb-0"><li>Definition: 2.</li><li>Bootstrap + random features: 3.</li><li>Voting + OOB: 3.</li><li>Comparison/limitations: 2.</li></ul>',
      keywords: ['ensemble', 'bagging', 'bootstrap sample', 'random feature subset', 'max_features', 'majority voting', 'out-of-bag error', 'feature importance', 'variance reduction', 'decorrelation', 'boosting']
    },
    K: [
      { t: 'mcq', q: 'Random forests mainly reduce…', o: ['Bias', 'Variance', 'Training time', 'Number of features'], a: 1, why: 'Averaging decorrelated deep trees reduces variance.', no: ['Bias stays similar to one deep tree.', null, 'They take longer than one tree.', 'All features remain.'] },
      { t: 'num', q: 'Approximate percentage of rows that are out-of-bag for a tree (large n)?', a: 36.8, tol: 0.5, unit: '%', why: 'e⁻¹ ≈ 0.368.' },
      { t: 'num', q: 'Classification forest with 36 features: default number of features tried per split?', a: 6, tol: 0, why: '√36 = 6.' },
      { t: 'tf', q: 'True or false: adding more trees to a random forest increases overfitting.', a: false, why: 'False. Test error typically plateaus; more trees only cost time and memory.' },
      { t: 'fill', q: 'Sampling n rows with replacement is called ____ sampling.', a: ['bootstrap'], why: 'The “b” in bagging.' },
      { t: 'scn', q: 'All trees in your bagged ensemble look almost identical because one feature is very strong. What fixes this?', o: ['Use fewer trees', 'Use random feature subsets at each split (random forest)', 'Remove bootstrapping', 'Increase tree depth'], a: 1, why: 'Random features decorrelate trees.', no: ['Does not add diversity.', null, 'Less diversity.', 'Same splits.'] },
      { t: 'order', q: 'Order random-forest training and prediction.', o: ['Draw a bootstrap sample', 'Grow a tree using random feature subsets at each split', 'Repeat for B trees', 'Every tree predicts for a new input', 'Aggregate by majority vote'], why: 'Sample → grow → repeat → predict → vote.' },
      { t: 'match', q: 'Match term to meaning.', o: [['Bootstrap', 'Sampling with replacement'], ['OOB', 'Rows not drawn for a tree'], ['max_features', 'Features tried per split'], ['Boosting', 'Sequential error-correcting ensemble']], why: 'Ensemble vocabulary.' },
      { t: 'mcq', q: '5 of 9 trees predict “fraud”. The forest predicts…', o: ['Not fraud', 'Fraud', 'Undecided', 'Need more trees'], a: 1, why: 'Majority (5 > 4) wins.', no: ['Minority.', null, 'There is a majority.', 'Not required.'] },
      { t: 'tf', q: 'True or false: OOB error requires a separate test set.', a: false, why: 'False. It uses rows each tree did not see, so it is built in.' }
    ],
    L: { scenario: 'A colleague’s single decision tree for predicting loan defaults gives different results every time new data is added and overfits. Explain why a random forest helps.', model: '<p>“A single deep tree is very sensitive: change a few rows and it changes completely — that’s high <b>variance</b>. A random forest trains hundreds of trees, each on a <b>bootstrap sample</b> (rows picked at random with repeats) and each split only looks at a <b>random subset of features</b>, so the trees make different mistakes. To predict, they <b>vote</b>; random errors cancel out and the result is stable and accurate. Rows a tree didn’t see (<b>out-of-bag</b>) give a free accuracy check, and you get <b>feature importances</b>. You lose the simple rule-book explanation, though.”</p>', checklist: ['Single tree = high variance/overfitting', 'Bootstrap samples', 'Random feature subsets', 'Majority voting', 'OOB error', 'Trade-off: less interpretable'] },
    M: {
      myths: [['More trees cause overfitting.', 'Accuracy plateaus; more trees do not overfit.', ''], ['Each tree sees all rows.', 'Each sees a bootstrap sample (~63% unique rows).', ''], ['Features are chosen once per tree.', 'They are re-sampled at every split.', ''], ['Random forests reduce bias.', 'They mainly reduce variance; boosting targets bias.', ''], ['Feature importance shows causation.', 'It shows usefulness to the model, possibly biased.', '']],
      sheet: { def: 'Ensemble of decision trees trained on bootstrap samples with random feature subsets per split, aggregated by majority vote/average.', flow: 'data → B bootstrap samples → B deep trees (m = √p features per split) → each tree predicts → vote/average → prediction; OOB rows → error estimate', points: ['Bagging reduces variance; random features decorrelate trees.', '~36.8% rows out-of-bag per tree.', 'm = √p (class.), p/3 (regr.).', 'More trees do not overfit.', 'Boosting = sequential, reduces bias.'], keywords: ['bagging', 'bootstrap', 'random features', 'majority vote', 'OOB error'] }
    }
  });
})();
