/* VisualCS content — feature engineering: data types, ordinal/one-hot/target/frequency encoding, imputation with missing indicators, scaling (min-max, z-score, robust, log), why distance-based models need scaling, and constructed features (sections A–M). Simulation: js/viz/feature-engineering.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const r4 = v => Math.round(v * 1e4) / 1e4;
  const mean = a => a.reduce((s, x) => s + x, 0) / a.length;
  const median = a => { const b = a.slice().sort((x, y) => x - y), m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };
  const quant = (a, q) => { const b = a.slice().sort((x, y) => x - y), p = (b.length - 1) * q, lo = Math.floor(p), hi = Math.ceil(p); return b[lo] + (b[hi] - b[lo]) * (p - lo); };
  /** Twelve customers: nominal channel, ordinal size, numeric income (one outlier), age with gaps, target bought. */
  const ROWS = [
    ['Web', 'M', 42000, 25, 0], ['App', 'L', 55000, 34, 1], ['Store', 'S', 38000, null, 0], ['Web', 'XL', 61000, 45, 1],
    ['App', 'M', 47000, 29, 1], ['Web', 'S', 35000, 52, 0], ['Store', 'L', 52000, null, 0], ['App', 'M', 49000, 31, 1],
    ['Web', 'L', 58000, 38, 1], ['Store', 'S', 40000, 47, 0], ['App', 'XL', 250000, 41, 1], ['Web', 'M', 45000, 27, 0]
  ];
  const COLS = ['channel', 'size', 'income', 'age', 'bought'];
  const TYPES = ['nominal', 'ordinal', 'numeric', 'numeric (missing)', 'target'];
  const SIZE_ORDER = ['S', 'M', 'L', 'XL'];
  const col = j => ROWS.map(r => r[j]);
  /** Encodings of a categorical column against the target. */
  function encode(m = 2) {
    const ch = col(0), y = col(4), cats = [...new Set(ch)], g = mean(y);
    const stats = Object.fromEntries(cats.map(c => { const ys = y.filter((_, i) => ch[i] === c); return [c, { n: ys.length, mean: r4(mean(ys)), smooth: r4((ys.reduce((s, v) => s + v, 0) + m * g) / (ys.length + m)), freq: r4(ys.length / y.length) }]; }));
    const loo = ch.map((c, i) => { const others = y.filter((_, k) => k !== i && ch[k] === c); return others.length ? r4(mean(others)) : g; });
    return {
      cats, global: g, stats,
      ordinal: col(1).map(s => SIZE_ORDER.indexOf(s)),
      label: ch.map(c => cats.indexOf(c)),
      onehot: ch.map(c => cats.map(k => (k === c ? 1 : 0))),
      dummy: ch.map(c => cats.slice(1).map(k => (k === c ? 1 : 0))),
      target: ch.map(c => stats[c].smooth), loo, freq: ch.map(c => stats[c].freq)
    };
  }
  /** Imputation of the age column. */
  function impute() {
    const a = col(3), known = a.filter(v => v != null), mu = r4(mean(known)), med = median(known);
    return { raw: a, known, mean: mu, median: med, byMean: a.map(v => (v == null ? mu : v)), byMedian: a.map(v => (v == null ? med : v)), indicator: a.map(v => (v == null ? 1 : 0)), missing: a.filter(v => v == null).length };
  }
  /** Four scalers applied to income (with or without the outlier). */
  function scale(withOutlier = true) {
    const x = col(2).filter(v => withOutlier || v < 200000), mn = Math.min(...x), mx = Math.max(...x), mu = mean(x), sd = Math.sqrt(x.reduce((s, v) => s + (v - mu) ** 2, 0) / x.length);
    const med = median(x), q1 = quant(x, 0.25), q3 = quant(x, 0.75), iqr = q3 - q1;
    return { x, minmax: x.map(v => r4((v - mn) / (mx - mn))), z: x.map(v => r4((v - mu) / sd)), robust: x.map(v => r4((v - med) / iqr)), log: x.map(v => r4(Math.log10(v))), stats: { min: mn, max: mx, mean: r4(mu), sd: r4(sd), median: med, q1, q3, iqr } };
  }
  /** Nearest neighbour of a query by (income, age), raw vs z-scored (rows with known age). */
  const QUERY = [50000, 46];
  function nearest(scaled) {
    const P = ROWS.filter(r => r[3] != null && r[2] < 200000).map(r => [r[2], r[3], r[4]]);
    const mu = [0, 1].map(j => mean(P.map(p => p[j]))), sd = [0, 1].map(j => Math.sqrt(mean(P.map(p => (p[j] - mu[j]) ** 2))));
    const tf = p => (scaled ? [(p[0] - mu[0]) / sd[0], (p[1] - mu[1]) / sd[1]] : [p[0], p[1]]), q = tf(QUERY);
    const d = P.map(p => { const z = tf(p); return Math.hypot(z[0] - q[0], z[1] - q[1]); }), order = d.map((v, i) => i).sort((a, b) => d[a] - d[b]);
    return { P, mu, sd, dist: d.map(r4), nn: order[0], k3: order.slice(0, 3), vote: r4(mean(order.slice(0, 3).map(i => P[i][2]))) };
  }
  /** Ring data: inner class 1, outer class 0 — not linearly separable in (x₁, x₂), separable in r² = x₁² + x₂². */
  function rings(n = 30, seed = 9) {
    const g = VCS.rng(seed), P = [];
    for (let i = 0; i < n; i++) { const a = g.range(0, 2 * Math.PI), r = g.range(0, 1); P.push([r4(r * Math.cos(a)), r4(r * Math.sin(a)), 1]); }
    for (let i = 0; i < n; i++) { const a = g.range(0, 2 * Math.PI), r = g.range(1.5, 2.4); P.push([r4(r * Math.cos(a)), r4(r * Math.sin(a)), 0]); }
    const r2 = P.map(p => r4(p[0] ** 2 + p[1] ** 2)), inMax = Math.max(...r2.filter((_, i) => P[i][2] === 1)), outMin = Math.min(...r2.filter((_, i) => P[i][2] === 0));
    return { P, r2, threshold: r4((inMax + outMin) / 2), gap: [inMax, outMin] };
  }
  VCS.fe = { ROWS, COLS, TYPES, SIZE_ORDER, encode, impute, scale, nearest, QUERY, rings, mean, median, quant, r4 };

  VCS.defineTopic('feature-engineering', {
    tagline: 'Models only see numbers. <b>Feature engineering</b> decides which numbers: encode categories without inventing an order, fill gaps without hiding them, put features on comparable <b>scales</b>, and build new features that make the pattern easy. Often it matters more than the choice of algorithm.',
    A: {
      what: 'Feature engineering turns raw columns into model-ready features. Categorical data are encoded: ordinal encoding (integers in a meaningful order, for ordered categories like S &lt; M &lt; L), one-hot encoding (one 0/1 column per category, for nominal categories), target encoding (replace a category by the smoothed mean of the target in that category) and frequency encoding. Missing values are imputed (mean, median, most frequent, model-based) and usually flagged with a missing-indicator column. Numeric features are transformed: min-max scaling to [0, 1], standardisation (z = (x − μ)/σ), robust scaling ((x − median)/IQR) and log transforms for skewed data. New features are constructed from domain knowledge (ratios, interactions, polynomial terms, distances, dates). Every transformation is learned on training data only and then applied unchanged to validation and test data.',
      why: 'Algorithms make assumptions: linear models treat an integer code as a magnitude, distance-based models (kNN, k-means, SVM with RBF) are dominated by the feature with the largest units, gradient descent converges slowly on badly scaled features, and many libraries cannot handle missing values. Good features can turn a hard non-linear problem into an easy linear one. Badly done, feature engineering is also the most common source of data leakage.',
      problem: 'Represent each column so that the model can use its information without being misled by codes, units, gaps or outliers.',
      where: 'Tabular ML everywhere: credit scoring, churn, pricing, medical records, recommender features, sensor data; also text (bag of words, TF-IDF) and images (hand-crafted features before deep learning).',
      happens: 'Identify column types → encode categoricals (ordinal / one-hot / target) → impute missing values and add indicators → scale or transform numeric features → construct new features → fit all of this inside a pipeline on the training folds only.',
      model: '<b>Translating for a foreign judge:</b> the model only understands numbers. Calling colours 1, 2, 3 tells it blue is “between” red and green; measuring income in rupees and age in years tells it income matters a million times more. Feature engineering is a careful translation that keeps meaning and adds no false meaning.',
      outcomes: ['Classify columns as nominal, ordinal, numeric or target.', 'Choose ordinal, one-hot, target or frequency encoding.', 'Impute missing values and explain missing indicators.', 'Compare min-max, z-score, robust and log scaling, including outliers.', 'Explain why kNN and k-means need scaling.', 'Construct features that make a non-linear pattern linear, and avoid leakage.']
    },
    B: {
      title: 'Twelve customers and a purchase prediction',
      story: 'A shop records each customer’s sales channel (Web, App, Store), T-shirt size (S to XL), income, age (two missing) and whether they bought a new product. Coding channels as 0, 1, 2 would claim Store is “twice” App. One-hot gives three yes/no columns instead. Sizes do have an order, so S = 0 … XL = 3 is fine. One customer earns 250 000 — min-max scaling squeezes everyone else into the bottom fifth of the range, while robust scaling with the median and IQR is barely affected. A new customer with income 50 000 and age 46 asks for a recommendation: by raw numbers, the “nearest” customer is someone aged 31 with a similar income, because 1 000 in income outweighs 15 years of age; after standardising, the nearest customer is 47 years old — closer in a way that actually matters.',
      life: [['🌍', 'Translating a language', 'Encoding.'], ['📏', 'Mixing cm and km', 'Scaling.'], ['🕳️', 'Blank fields on a form', 'Imputation + indicator.'], ['🏷️', 'Clothing sizes', 'Ordinal encoding.'], ['🎯', 'Distance from centre of a dartboard', 'Constructed feature.']],
      tech: [['One-hot', 'k binary columns', ''], ['Target encoding', 'Smoothed category mean', ''], ['Imputation', 'Fill missing', ''], ['Standardisation', 'z-score', ''], ['Feature construction', 'New informative columns', '']],
      map: [['Words', 'Categories', ''], ['Units', 'Scales', ''], ['Blanks', 'Missing values', ''], ['Insight', 'Constructed features', '']],
      reality: 'Tree-based models (decision trees, random forests, gradient boosting) are insensitive to monotone scaling and can use ordinal codes for nominal data reasonably well; linear, distance and neural models are not. Deep learning learns features from raw data but still needs categorical embeddings and normalisation.'
    },
    C: {
      intro: 'Transformations and formulas.',
      math: `<div class="formula">min-max: (x − min)/(max − min) &nbsp;&nbsp; z-score: (x − μ)/σ &nbsp;&nbsp; robust: (x − median)/IQR &nbsp;&nbsp; log: log(x)</div>
        <div class="formula" style="font-size:1rem">target encoding (smoothed): (Σ y in category + m·ȳ) / (n_cat + m) &nbsp;&nbsp; frequency: n_cat / n</div>
        <div class="formula" style="font-size:1rem">one-hot: k categories → k columns (k − 1 with drop-first, avoids the dummy-variable trap in linear models)</div>`,
      diagram: {
        w: 1100, h: 230, title: 'A preprocessing pipeline (fit on training folds only)', desc: 'Columns are routed by type through their own transformers, then concatenated into the feature matrix. The whole pipeline is fitted on the training data and reused unchanged on validation and test data, which prevents leakage.',
        nodes: [['raw', 20, 85, 130, 60, 'Raw table', 'mixed types', 'slate'], ['nom', 210, 10, 180, 50, 'Nominal', 'one-hot / target', 'blue'], ['ord', 210, 70, 180, 50, 'Ordinal', 'ordered integers', 'blue'], ['num', 210, 130, 180, 50, 'Numeric', 'impute → scale', 'green'], ['miss', 210, 190, 180, 36, 'Missing flags', '0/1 columns', 'amber'], ['fe', 450, 85, 200, 60, 'Constructed features', 'ratios, r², interactions', 'purple'], ['X', 710, 85, 150, 60, 'Feature matrix X', 'all numeric', 'slate'], ['model', 920, 85, 160, 60, 'Model', 'fit / predict', 'red']],
        edges: [['raw', 'nom', ''], ['raw', 'ord', ''], ['raw', 'num', ''], ['raw', 'miss', ''], ['nom', 'fe', ''], ['ord', 'fe', ''], ['num', 'fe', ''], ['miss', 'X', ''], ['fe', 'X', ''], ['X', 'model', '']]
      },
      legend: [['blue', 'Categorical'], ['green', 'Numeric'], ['purple', 'Constructed']]
    },
    D: {
      intro: 'One small customer table, transformed step by step. Watch each column get its type, categories turn into one-hot and target-encoded columns, missing ages get filled and flagged, income get scaled four ways (with an outlier), a nearest neighbour change after scaling, and a circular pattern become a straight cut with one constructed feature.',
      whatif: 'Raise the smoothing m: target encodings move towards the overall mean 0.5 — rare categories are trusted less. Turn the outlier off: min-max stops squashing the other incomes. Switch scaling off in the kNN step: income dominates the distance.',
      reality: 'All encodings, statistics, distances and thresholds are computed live from the 12 rows (and 60 generated ring points); nothing is pre-drawn.'
    },
    E: [
      ['Column types', 'Label each column nominal, ordinal, numeric or target.', 'Decides the treatment.', 'Data understanding', 'Raw table', 'Types', 'Encode.'],
      ['Encode categories', 'Ordinal, one-hot, target, frequency.', 'Numbers without false order.', 'Encoding', 'Categories', 'Numeric columns', 'Impute.'],
      ['Impute and flag', 'Fill missing with median/mean; add an indicator.', 'Keep rows, keep the signal.', 'Missing data', 'Gaps', 'Complete column + flag', 'Scale.'],
      ['Scale and transform', 'Min-max, z-score, robust, log.', 'Comparable units.', 'Scaling', 'Numeric', 'Scaled values', 'Distances.'],
      ['Scaling changes neighbours', 'kNN distance before and after z-scoring.', 'Why scaling matters.', 'Distance models', 'Two features', 'Different nearest neighbour', 'Construct.'],
      ['Construct features', 'r² = x₁² + x₂² separates rings.', 'Make patterns linear.', 'Feature construction', 'Domain idea', 'Easy decision rule', 'Model.']
    ],
    F: [
      { term: 'One-hot encoding', alias: ['one hot', 'one-hot', 'dummy variables', 'dummy encoding', 'drop first', 'dummy variable trap', 'nominal encoding'], def: 'One 0/1 column per category (or k − 1 with drop-first).', purpose: 'Encode nominal data without implying an order.', how: 'Column c is 1 when the row’s category is c.', example: 'Web/App/Store → three columns.', related: 'Target encoding', deep: '<p>High cardinality (thousands of categories) makes very wide, sparse matrices; use target/frequency encoding, hashing or embeddings instead.</p>' },
      { term: 'Ordinal / label encoding', alias: ['ordinal encoding', 'label encoding', 'integer encoding', 'ordered categories'], def: 'Map categories to integers; meaningful only when the categories have a natural order.', purpose: 'Compact encoding for ordered data.', how: 'S → 0, M → 1, L → 2, XL → 3.', example: 'Sizes, education levels, ratings.', related: 'One-hot', deep: '<p>Fine for tree models even on nominal data; misleading for linear and distance models.</p>' },
      { term: 'Target (mean) encoding', alias: ['target encoding', 'mean encoding', 'likelihood encoding', 'smoothing', 'leave one out encoding', 'frequency encoding', 'count encoding'], def: 'Replace a category with the (smoothed) mean target value within it; frequency encoding uses its share of rows.', purpose: 'Compact, informative encoding for many categories.', how: '(Σy + m·ȳ)/(n + m), computed on training folds only.', example: 'App: 4/4 bought → 0.8333 with m = 2.', related: 'Leakage', deep: '<p>Without out-of-fold computation it leaks the target and overfits, especially for rare categories.</p>' },
      { term: 'Imputation and missing indicators', alias: ['imputation', 'missing values', 'mean imputation', 'median imputation', 'missing indicator', 'knn imputation', 'mcar', 'mar', 'mnar'], def: 'Fill missing values (mean, median, mode, model-based) and optionally add a 0/1 column marking which were missing.', purpose: 'Keep rows; keep the information that a value was missing.', how: 'Statistics from training data only.', example: 'Ages known: median 36 fills two gaps.', related: 'Data cleaning', deep: '<p>If missingness depends on the value (MNAR), the indicator itself can be predictive.</p>' },
      { term: 'Feature scaling', alias: ['feature scaling', 'normalisation', 'normalization', 'standardisation', 'standardization', 'min max scaling', 'z score', 'robust scaling', 'log transform'], def: 'Rescale numeric features: min-max to [0, 1], z-score to mean 0 / sd 1, robust with median and IQR, log for skew.', purpose: 'Comparable units for distances, penalties and gradient descent.', how: 'Fit the scaler on training data.', example: 'One income of 250 000 squashes min-max values of the rest into [0, 0.12].', related: 'kNN', deep: '<p>Robust scaling resists outliers; log turns multiplicative effects into additive ones.</p>' },
      { term: 'Feature construction', alias: ['feature construction', 'feature creation', 'interaction terms', 'polynomial features', 'binning', 'domain features', 'ratio features'], def: 'Create new columns from existing ones using domain knowledge or algebra.', purpose: 'Expose patterns simple models can use.', how: 'Ratios, differences, products, distances, date parts, bins.', example: 'r² = x₁² + x₂² separates concentric rings with one threshold.', related: 'Kernels', deep: '<p>Kernel methods and neural networks construct such features implicitly.</p>' }
    ],
    G: function () {
      const F = VCS.fe, E = F.encode(2), I = F.impute(), S = F.scale(true), S2 = F.scale(false), N0 = F.nearest(false), N1 = F.nearest(true), R = F.rings(), r = F.r4;
      const st = E.stats;
      return {
        intro: '12 customers: channel (nominal), size (ordinal), income (one outlier), age (2 missing), bought (target, 6 of 12).',
        steps: [
          ['Encode', `<div class="calc">size S, M, L, XL → 0, 1, 2, 3\nchannel one-hot (${E.cats.join(', ')}): row 1 = [${E.onehot[0].join(', ')}]</div>`],
          ['Target encoding (m = 2)', `<div class="calc">overall mean ȳ = ${E.global}\n${E.cats.map(c => `${c}: n = ${st[c].n}, mean ${st[c].mean} → (Σy + 2·0.5)/(n + 2) = ${st[c].smooth}`).join('\n')}</div>`],
          ['Impute', `<div class="calc">known ages: ${I.known.join(', ')}\nmean ${I.mean}, median <span class="hl">${I.median}</span> → fill ${I.missing} gaps, indicator column ${I.indicator.join('')}</div>`],
          ['Scale income', `<div class="calc">min-max with the outlier: 42 000 → ${S.minmax[0]}; without: ${S2.minmax[0]}\nrobust: median ${S.stats.median}, IQR ${S.stats.iqr} → 42 000 → ${S.robust[0]}</div>`],
          ['Nearest neighbour of (50 000, 46)', `<div class="calc">raw: nearest is (${N0.P[N0.nn][0]}, ${N0.P[N0.nn][1]}), distance ${N0.dist[N0.nn]}\nz-scored: nearest is (${N1.P[N1.nn][0]}, ${N1.P[N1.nn][1]}) — <span class="hl">a different customer</span>\n3-NN vote raw ${N0.vote}, scaled ${N1.vote}</div>`],
          ['Constructed feature', `<div class="calc">rings: inner r² ≤ ${r(R.gap[0])}, outer r² ≥ ${r(R.gap[1])}\nrule “class 1 if x₁² + x₂² &lt; ${R.threshold}” classifies all 60 points</div>`]
        ],
        result: `<p>Smoothed target encodings: Web <b>${st.Web.smooth}</b>, App <b>${st.App.smooth}</b>, Store <b>${st.Store.smooth}</b>. Median imputation fills age with <b>${I.median}</b>. Scaling changes the nearest customer of (50 000, 46) from age ${N0.P[N0.nn][1]} to age ${N1.P[N1.nn][1]}.</p>`,
        interpret: 'Every step changes what “similar” and “important” mean to the model. Fit each step on training data only, then apply it everywhere.',
        tryit: ['Values 10, 20, 30, 40, 100. Min-max value of 30? z-score of 30 (population sd)?', '<div class="calc">(30 − 10)/90 = <span class="hl">0.2222</span>; μ = 40, σ = 31.62 → <span class="hl">−0.3162</span></div>']
      };
    },
    H: {
      tables: [
        { title: 'Encoding choices', head: ['Encoding', 'Use for', 'Columns', 'Risk'], rows: [['Ordinal', 'Ordered categories', '1', 'False order if nominal'], ['One-hot', 'Nominal, few categories', 'k (or k − 1)', 'Wide with many categories'], ['Target', 'High-cardinality nominal', '1', 'Leakage, overfitting rare categories'], ['Frequency', 'When popularity matters', '1', 'Ties between categories'], ['Hashing / embeddings', 'Huge vocabularies', 'Fixed', 'Collisions / needs training']] },
        { title: 'Scaling choices', head: ['Scaler', 'Result', 'Outliers', 'Typical use'], rows: [['Min-max', '[0, 1]', 'Very sensitive', 'Images, bounded inputs, neural nets'], ['z-score', 'Mean 0, sd 1', 'Sensitive', 'Linear models, SVM, PCA, kNN'], ['Robust', 'Median 0, IQR 1', 'Resistant', 'Data with outliers'], ['Log', 'Compresses large values', 'Tames right skew', 'Incomes, counts, prices']] }
      ],
      choose: { options: ['One-hot', 'Ordinal', 'Target encoding'], questions: [['Education level: primary < secondary < degree', [0, 3, 0], [0, 1, 0], 'Ordered.'], ['Payment method: card, cash, wallet', [3, 0, 1], [1, 0, 0], 'Few nominal categories.'], ['Postcode with 8 000 values for a churn model', [0, 0, 3], [0, 0, 1], 'High cardinality (out-of-fold!).']] }
    },
    I: {
      adv: [['Often the biggest accuracy gain', 'Better inputs beat fancier models.'], ['Encodes domain knowledge', 'Interpretable features.'], ['Makes simple models work', 'Linear on good features.'], ['Speeds up training', 'Scaled gradients.']],
      dis: [['Manual and time-consuming', 'Trial and error.'], ['Easy to leak', 'Statistics from test data.'], ['Can explode dimensionality', 'One-hot on many categories.']],
      lim: [['Domain-specific', 'Hard to reuse.'], ['Distribution shift', 'New categories at test time.'], ['Imputation hides uncertainty', 'Use indicators / multiple imputation.']],
      apps: [['Credit scoring', ''], ['Churn prediction', ''], ['Pricing', ''], ['Clinical risk scores', '']]
    },
    J: {
      defs: [['One-hot encoding', `One ${kw('binary column per category')}.`], ['Standardisation', `${kw('(x − μ)/σ')}: mean 0, sd 1.`], ['Target encoding', `Category → ${kw('smoothed mean target')}.`]],
      two: [['Why not label-encode a nominal feature for a linear model?', `<p>It imposes a ${kw('false order and spacing')}.</p>`], ['Why add a missing indicator?', `<p>The fact of ${kw('missingness')} can be predictive.</p>`], ['Which scaler resists outliers?', `<p>${kw('Robust')} (median/IQR).</p>`]],
      five: [['Explain why kNN needs feature scaling, with an example.', '<p>Section G: the nearest neighbour changes.</p>'], ['Compare one-hot and target encoding.', '<p>Table H; leakage and smoothing.</p>']],
      ten: [['Design a preprocessing pipeline for a dataset with nominal, ordinal, numeric and missing values, and explain how to avoid leakage.', '<p>Type routing, imputation + indicators, scaling, construction, fitted inside CV.</p>']],
      numerical: [['Category with 3 rows, target sum 3; overall mean 0.4; m = 2. Smoothed encoding?', '<div class="calc">(3 + 0.8)/5 = <span class="hl">0.76</span></div>'], ['Median 50, IQR 20. Robust-scaled value of 80?', '<div class="calc">(80 − 50)/20 = <span class="hl">1.5</span></div>']],
      marks: '<ul class="mb-0"><li>Types/encoding: 3.</li><li>Missing values: 2.</li><li>Scaling: 3.</li><li>Construction/leakage: 2.</li></ul>',
      keywords: ['one-hot', 'ordinal', 'target encoding', 'imputation', 'missing indicator', 'min-max', 'standardisation', 'robust scaling', 'log transform', 'feature construction']
    },
    K: [
      { t: 'mcq', q: 'Best encoding for “colour: red, green, blue” in a logistic regression?', o: ['Label 0, 1, 2', 'One-hot', 'Min-max', 'Log'], a: 1, why: 'Nominal, few categories.', no: ['False order.', null, 'Not an encoding.', 'Not an encoding.'] },
      { t: 'num', q: 'Values 2, 4, 6, 8, 10. Min-max scaled value of 4?', a: 0.25, tol: 0.001, why: '(4 − 2)/8.' },
      { t: 'tf', q: 'True or false: decision trees need standardised features to work well.', a: false, why: 'Splits are invariant to monotone scaling.' },
      { t: 'num', q: 'μ = 60, σ = 8. z-score of 72?', a: 1.5, tol: 0.001, why: '12/8.' },
      { t: 'scn', q: 'Target encoding is computed on the full dataset before cross-validation. Effect?', o: ['None', 'Optimistic CV scores (leakage)', 'Slower training', 'More missing values'], a: 1, why: 'Validation targets influenced the feature.', no: ['There is one.', null, 'Not the issue.', 'Unrelated.'] },
      { t: 'mcq', q: 'Which scaler is least affected by one huge outlier?', o: ['Min-max', 'z-score', 'Robust (median/IQR)', 'None of them'], a: 2, why: 'Median and IQR ignore extremes.', no: ['Max moves.', 'Mean and sd move.', null, 'Robust is.'] },
      { t: 'num', q: 'A one-hot encoded feature with 5 categories and drop-first produces how many columns?', a: 4, tol: 0, why: 'k − 1.' },
      { t: 'fill', q: 'A 0/1 column that records whether a value was originally missing is a missing ____.', a: ['indicator', 'flag'], why: 'Missing indicator.' },
      { t: 'order', q: 'Order a leak-free preprocessing workflow.', o: ['Split off the test set', 'Fit imputers/encoders/scalers on training folds', 'Transform validation and test data with those fitted steps', 'Train and evaluate the model'], why: 'Fit on train, apply everywhere.' },
      { t: 'match', q: 'Match.', o: [['Clothing size', 'Ordinal encoding'], ['City (8 000 values)', 'Target or frequency encoding'], ['Income with right skew', 'Log transform'], ['Concentric rings', 'Construct r²']], why: 'Treatments.' },
      { t: 'mcq', q: 'kNN with income (tens of thousands) and age (tens) unscaled: distance is dominated by…', o: ['Age', 'Income', 'Both equally', 'Neither'], a: 1, why: 'Larger units.', no: ['Smaller range.', null, 'No.', 'No.'] }
    ],
    L: { scenario: 'A teammate’s kNN churn model ignores customer age entirely, and its validation score drops when a new city appears. Diagnose and fix.', model: '<p>“Income is in currency units and age in years, so income <b>dominates the distance</b>; we should <b>standardise</b> (or robust-scale, since incomes have outliers) inside the pipeline. The city column was label-encoded, which invents an order; for a few cities use <b>one-hot</b>, for many use <b>target</b> or <b>frequency encoding</b> computed <b>out-of-fold</b>, with smoothing for rare cities and a fallback for unseen ones. Missing ages should be <b>median-imputed with an indicator</b>. Fitting every step on the training folds only keeps the validation score honest.”</p>', checklist: ['Scale for distances', 'Robust to outliers', 'Nominal → one-hot/target', 'Unseen categories', 'Imputation + indicator', 'Fit on training folds'] },
    M: {
      myths: [['Label encoding is fine for any category.', 'Only for ordered ones (or trees).', ''], ['Scaling always improves every model.', 'Trees don’t care.', ''], ['Drop rows with missing values.', 'Loses data and signal.', ''], ['Compute scaling statistics on all data.', 'Leakage.', ''], ['More features is always better.', 'Noise, cost, overfitting.', '']],
      sheet: { def: 'Turn raw columns into honest numbers: encode, impute + flag, scale, construct — fitted on training data only.', flow: 'types → encode → impute → scale → construct → model', points: ['Nominal → one-hot / target.', 'Ordinal → ordered integers.', 'Median + indicator for gaps.', 'z-score, robust, log.', 'Pipelines prevent leakage.'], keywords: ['one-hot', 'target encoding', 'imputation', 'scaling', 'feature construction'], formula: 'z = (x − μ)/σ' }
    }
  });
})();
