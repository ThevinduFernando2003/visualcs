/* VisualCS content — Data collection, attribute types and sampling methods (sections A–M). Simulation: js/viz/sampling.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const COLS = 20, ROWS = 10, N = COLS * ROWS;
  /** Strata are horizontal bands of the grid (rows), clusters are its columns. */
  const BANDS = [{ name: 'A', rows: [0, 1] }, { name: 'B', rows: [2, 3, 4, 5] }, { name: 'C', rows: [6, 7, 8] }, { name: 'D', rows: [9] }];
  const stratumOf = i => BANDS.findIndex(b => b.rows.includes(Math.floor(i / COLS)));

  /** Build a seeded population of 200 units for a preset. */
  function population(kind, seed) {
    const r = VCS.rng(seed || 7), y = [];
    for (let i = 0; i < N; i++) {
      const row = Math.floor(i / COLS), col = i % COLS, h = stratumOf(i);
      let v;
      if (kind === 'strata') v = [12, 20, 30, 45][h] + r.normal(0, 3);
      else if (kind === 'periodic') v = 25 + 10 * Math.cos(2 * Math.PI * col / 10) + r.normal(0, 2) + row * 0.2;
      else v = 18 + ((col * 7919) % 23) + r.normal(0, 1.5);
      y.push(Math.max(0, Math.round(v * 10) / 10));
    }
    return y;
  }
  const mean = a => a.reduce((s, x) => s + x, 0) / a.length;
  const sd = (a, pop) => { const m = mean(a); return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - (pop ? 0 : 1))); };

  /** Proportional allocation with largest remainders. */
  function allocate(n) {
    const sizes = BANDS.map(b => b.rows.length * COLS), raw = sizes.map(s => n * s / N), base = raw.map(Math.floor);
    let left = n - base.reduce((a, b) => a + b, 0);
    raw.map((x, h) => [x - Math.floor(x), h]).sort((a, b) => b[0] - a[0]).forEach(([, h]) => { if (left > 0) { base[h]++; left--; } });
    return { sizes, alloc: base };
  }
  /** Draw one sample of indices. */
  function draw(method, n, r) {
    const pickWOR = (pool, k) => { const p = pool.slice(), out = []; for (let j = 0; j < k && p.length; j++) out.push(p.splice(Math.floor(r.next() * p.length), 1)[0]); return out; };
    const all = Array.from({ length: N }, (_, i) => i);
    if (method === 'srswor') return pickWOR(all, n);
    if (method === 'srswr') return Array.from({ length: n }, () => Math.floor(r.next() * N));
    if (method === 'systematic') { const k = Math.floor(N / n), s = Math.floor(r.next() * k); return Array.from({ length: n }, (_, j) => s + j * k); }
    if (method === 'stratified') { const A = allocate(n).alloc; return BANDS.flatMap((b, h) => pickWOR(all.filter(i => stratumOf(i) === h), A[h])); }
    if (method === 'cluster') { const m = Math.max(1, Math.round(n / ROWS)), cols = pickWOR(Array.from({ length: COLS }, (_, c) => c), m); return cols.flatMap(c => Array.from({ length: ROWS }, (_, rr) => rr * COLS + c)); }
    return all.slice(0, n); // convenience: the first n units "nearest the door"
  }
  /** Repeat a design many times: the sampling distribution of the sample mean. */
  function repeat(y, method, n, reps, seed) {
    const r = VCS.rng(seed || 11), means = [];
    for (let k = 0; k < reps; k++) means.push(mean(draw(method, n, r).map(i => y[i])));
    const mu = mean(y);
    return { means, avg: mean(means), bias: mean(means) - mu, se: sd(means, true), rmse: Math.sqrt(means.reduce((s, m) => s + (m - mu) ** 2, 0) / reps) };
  }
  /** Textbook standard errors for comparison. */
  function theorySE(y, n) {
    const S2 = sd(y) ** 2, fpc = 1 - n / N;
    const A = allocate(n), strat = BANDS.reduce((s, b, h) => { const yh = y.filter((_, i) => stratumOf(i) === h), Wh = A.sizes[h] / N, nh = A.alloc[h]; return s + (nh ? Wh * Wh * (1 - nh / A.sizes[h]) * sd(yh) ** 2 / nh : 0); }, 0);
    return { srswor: Math.sqrt(fpc * S2 / n), srswr: Math.sqrt((N - 1) / N * S2 / n), stratified: Math.sqrt(strat) };
  }
  const METHODS = { srswor: 'Simple random (without replacement)', srswr: 'Simple random (with replacement)', systematic: 'Systematic (every k-th)', stratified: 'Stratified (proportional)', cluster: 'Cluster (whole columns)', convenience: 'Convenience (first n)' };
  const presets = { strata: { name: 'Strata differ', note: 'Four regions with very different averages — stratifying should help.' }, periodic: { name: 'Hidden period', note: 'Values repeat every 10 columns — systematic sampling with k = 10 hits the same phase every time.' }, clusters: { name: 'Clustered columns', note: 'Each column (cluster) has its own level — whole-cluster samples vary a lot.' } };
  VCS.samp = { COLS, ROWS, N, BANDS, stratumOf, population, mean, sd, allocate, draw, repeat, theorySE, METHODS, presets };

  VCS.defineTopic('sampling', {
    tagline: 'Good analysis starts with good data. Know what <b>type</b> each attribute is, where the data came from, and — when you cannot measure everyone — how to pick a <b>sample</b> that tells the truth about the population: simple random, stratified, systematic or cluster.',
    A: {
      what: 'Data collection is the planned gathering of data for a question. Each data object (row) is described by attributes (columns) that are nominal, ordinal, discrete or continuous. Data are primary (collected by you for this purpose) or secondary (collected by others). Sampling selects a subset of the population; a probability sample gives every unit a known chance of selection, so we can quantify how far the sample estimate is likely to be from the truth (the standard error).',
      why: 'Measuring everyone is usually too slow or expensive, and the wrong sample gives confidently wrong answers. The type of each attribute decides which summaries and tests are even meaningful.',
      problem: 'Estimate population facts accurately and without bias from a small, affordable subset.',
      where: 'Surveys and polls, quality inspection, clinical trials, A/B tests, auditing, data-mining on huge tables (sampling for speed), train/test splits.',
      happens: 'Define the objective → choose sources (primary/secondary) and method → document attributes in a data dictionary → choose a sampling design and size → draw the sample → estimate and report with its standard error.',
      model: '<b>Tasting soup:</b> one well-stirred spoonful (random sample) tells you the whole pot. If you only taste the top (convenience), you miss the salt that sank. If the pot has layers, take a spoon from each layer (stratified).',
      outcomes: ['Classify attributes as nominal, ordinal, discrete or continuous.', 'Compare primary and secondary data and common collection methods.', 'Describe SRSWOR, SRSWR, systematic, stratified and cluster sampling.', 'Explain bias vs variance of an estimator using the sampling distribution.', 'Compute proportional allocation and the standard error of a mean.']
    },
    B: {
      title: 'Asking a city how long it commutes',
      story: 'You want the average commute time in a city of 200 neighbourhoods. Standing outside one train station (convenience) only reaches people near that line. Picking 20 neighbourhoods by lottery (simple random) is fair. Noticing that the city has four districts with very different commutes, you pick a proportional number from each district (stratified) — and your estimate barely changes from one survey to the next. Picking two whole streets and asking everyone on them (cluster) is cheap but risky if streets are alike inside and different from each other.',
      life: [['🏙️', 'Every neighbourhood', 'Population (N units).'], ['📋', 'The list you draw from', 'Sampling frame.'], ['🎲', 'Lottery draw', 'Simple random sampling.'], ['🗺️', 'Districts', 'Strata.'], ['🛣️', 'Whole streets', 'Clusters.'], ['🚉', 'Asking at one station', 'Convenience sample — biased.']],
      tech: [['Parameter', 'True population value (μ)', ''], ['Statistic', 'Value computed from the sample (x̄)', ''], ['Sampling distribution', 'How x̄ varies across repeated samples', ''], ['Standard error', 'SD of the sampling distribution', ''], ['Bias', 'Average of x̄ minus μ', '']],
      map: [['Lottery', 'SRS', 'Unbiased, SE ≈ σ/√n.'], ['Each district', 'Stratified', 'Removes between-strata variation.'], ['Every 10th house', 'Systematic', 'Easy; dangerous with periodic lists.'], ['Whole streets', 'Cluster', 'Cheap; larger SE.']],
      reality: 'Real surveys also fight non-response (people who do not answer differ from those who do), coverage errors (the frame misses people) and measurement error (badly worded questions).'
    },
    C: {
      intro: 'Attribute types, the collection process, and the main sampling designs.',
      math: `<div class="formula">SE(x̄)<sub>SRSWOR</sub> = √((1 − n/N) · S²/n) &nbsp;·&nbsp; SE(x̄)<sub>SRSWR</sub> = σ/√n &nbsp;·&nbsp; proportional allocation n<sub>h</sub> = n · N<sub>h</sub>/N</div>
        <div class="formula" style="font-size:1rem">Stratified: Var(x̄<sub>st</sub>) = Σ W<sub>h</sub>² (1 − n<sub>h</sub>/N<sub>h</sub>) S<sub>h</sub>²/n<sub>h</sub>, W<sub>h</sub> = N<sub>h</sub>/N &nbsp;&nbsp; Systematic: k = ⌊N/n⌋, start r ∈ {0,…,k−1}, take r, r + k, r + 2k, …</div>`,
      diagram: {
        w: 1100, h: 240, title: 'Data collection and sampling designs', desc: 'Define the objective, identify primary or secondary sources, choose a collection method and document the attributes in a data dictionary. Then pick a probability sampling design: simple random, stratified, systematic or cluster. The estimate comes with a standard error from the sampling distribution.',
        nodes: [['obj', 20, 90, 150, 64, 'Objective', 'what & why', 'slate'], ['src', 210, 90, 170, 64, 'Sources', 'primary / secondary', 'blue'], ['dd', 420, 90, 170, 64, 'Data dictionary', 'attributes & types', 'blue'], ['srs', 650, 10, 190, 50, 'Simple random', 'equal chance', 'green'], ['str', 650, 70, 190, 50, 'Stratified', 'SRS in each stratum', 'green'], ['sys', 650, 130, 190, 50, 'Systematic', 'every k-th', 'amber'], ['clu', 650, 190, 190, 46, 'Cluster', 'whole groups', 'amber'], ['est', 900, 90, 170, 64, 'Estimate ± SE', 'x̄, standard error', 'purple']],
        edges: [['obj', 'src', ''], ['src', 'dd', ''], ['dd', 'srs', ''], ['dd', 'str', ''], ['dd', 'sys', ''], ['dd', 'clu', ''], ['srs', 'est', ''], ['str', 'est', ''], ['sys', 'est', ''], ['clu', 'est', '']]
      },
      legend: [['green', 'Usually precise'], ['amber', 'Cheap but riskier'], ['purple', 'Report uncertainty']]
    },
    D: {
      intro: 'A population of 200 units in a 20 × 10 grid: colour bands are four strata (A–D), columns are clusters, and the darkness of each cell is its value. Pick a design and step through five individual samples — each one’s mean drops into the histogram — then the last frame repeats the design 1000 times and compares <b>bias</b> and <b>standard error</b> for every method.',
      whatif: 'On “Strata differ”, compare simple random with stratified: same n, much narrower histogram. On “Hidden period” set n = 20 so k = 10 — systematic sampling lands on the same phase each time. On “Clustered columns” whole-column samples (cluster, and systematic, which also walks down fixed columns) spread far wider than SRS — yet on “Strata differ” cluster sampling does well, because every column cuts across all four strata. Convenience is “precise” but wrong: a single spike far from μ.',
      reality: 'All numbers are computed from a seeded population, so they are reproducible. Stratified uses proportional allocation; cluster sampling takes round(n/10) whole columns, so its sample size is a multiple of 10.'
    },
    E: [
      ['Define the objective', 'Write the question, the population and the parameter (e.g., mean commute).', 'Everything else follows from it.', 'Analyst', 'Business problem', 'Target parameter', 'Choose sources.'],
      ['Choose sources and method', 'Primary (survey, experiment, sensors, scraping) or secondary (databases, open data).', 'Cost vs control vs accuracy.', 'Team', 'Objective', 'Plan', 'Document.'],
      ['Document a data dictionary', 'For each attribute: name, type (nominal/ordinal/discrete/continuous), description, values, units.', 'Shared understanding.', 'Team', 'Attributes', 'Dictionary', 'Sample.'],
      ['Pick a sampling design', 'SRS, stratified, systematic or cluster — based on structure and cost.', 'Precision vs cost.', 'Statistician', 'Frame', 'Design', 'Draw.'],
      ['Draw and measure', 'Select units at random according to the design; collect values.', 'Randomness removes selection bias.', 'Field team', 'Design', 'Sample', 'Estimate.'],
      ['Estimate with uncertainty', 'Compute x̄ and its standard error; check for bias sources.', 'An estimate without SE is incomplete.', 'Analyst', 'Sample', 'x̄ ± SE', 'Analyse.']
    ],
    F: [
      { term: 'Attribute types', alias: ['nominal', 'ordinal', 'discrete', 'continuous', 'categorical', 'metric', 'quantitative', 'qualitative', 'attribute', 'data type'], def: 'Categorical: nominal (labels, no order) or ordinal (ordered labels). Metric: discrete (counts) or continuous (measurements).', purpose: 'Decides valid summaries and tests.', how: 'Ask: is there an order? are differences meaningful? is it counted or measured?', example: 'Blood type nominal; satisfaction 1–5 ordinal; number of children discrete; height continuous.', related: 'Descriptive statistics', deep: '<p>Binary (two-category) nominal attributes are often called Boolean.</p>' },
      { term: 'Primary vs secondary data', alias: ['primary data', 'secondary data', 'data source', 'open data'], def: 'Primary: collected first-hand for this purpose. Secondary: collected by someone else, possibly for another purpose.', purpose: 'Trade-off of control vs cost.', how: 'Survey/experiment vs databases/open data.', example: 'Your own questionnaire vs a national census table.', related: 'Data collection methods', deep: '<p>Secondary data is quick and cheap but may be outdated or not quite fit the question.</p>' },
      { term: 'Data dictionary', alias: ['data dictionary', 'metadata', 'codebook'], def: 'A document describing a dataset and each attribute (name, type, meaning, allowed values, units, source, privacy).', purpose: 'A shared reference for the team and others.', how: 'Dataset description + attribute table.', example: 'Attribute “trip_minutes”: continuous, minutes, ≥ 0.', related: 'Attribute types', deep: '<p>Also records ownership, access rights and known quality issues.</p>' },
      { term: 'Simple random sampling', alias: ['simple random sampling', 'srs', 'srswor', 'srswr', 'with replacement', 'without replacement', 'random sample'], def: 'Every unit (and every subset of size n, for SRSWOR) has the same chance of selection.', purpose: 'Unbiased baseline design.', how: 'Random numbers from a complete frame.', example: 'Lottery of 20 out of 200.', related: 'Standard error', deep: '<p>Without replacement the SE has the finite population correction √(1 − n/N).</p>' },
      { term: 'Stratified sampling', alias: ['stratified sampling', 'strata', 'stratum', 'proportional allocation'], def: 'Split the population into homogeneous groups (strata) and take an SRS within each.', purpose: 'Higher precision; guaranteed coverage of small groups.', how: 'nₕ = n·Nₕ/N for proportional allocation.', example: 'Districts in the commute survey.', related: 'SRS', deep: '<p>Precision improves most when strata differ a lot from each other and are similar inside.</p>' },
      { term: 'Systematic and cluster sampling', alias: ['systematic sampling', 'cluster sampling', 'every kth', 'periodicity'], def: 'Systematic: every k-th unit after a random start. Cluster: randomly select whole groups and measure everyone in them.', purpose: 'Convenience and lower cost.', how: 'k = ⌊N/n⌋; or choose m clusters.', example: 'Every 10th invoice; two whole schools.', related: 'Bias', deep: '<p>Systematic samples fail when the list has a period matching k; cluster samples have large SE when clusters are internally similar.</p>' },
      { term: 'Bias, standard error and sampling distribution', alias: ['sampling bias', 'selection bias', 'non-response bias', 'convenience sampling', 'standard error', 'sampling distribution', 'sampling error'], def: 'Sampling distribution: distribution of a statistic over repeated samples. Bias: its mean minus the true value. SE: its standard deviation.', purpose: 'Separate systematic error from random error.', how: 'Simulate or use formulas.', example: 'Convenience samples are biased; larger n shrinks SE.', related: 'Hypothesis testing', deep: '<p>Mean-squared error = bias² + SE². A biased design does not improve with larger n.</p>' }
    ],
    G: function () {
      const S = VCS.samp, y = S.population('strata', 7), n = 20, A = S.allocate(n), th = S.theorySE(y, n);
      const sim = ['srswor', 'stratified', 'cluster', 'convenience'].map(m => [m, S.repeat(y, m, n, 1000, 3)]);
      const f = x => VCS.fmt(x, 2).replace('-', '−');
      return {
        intro: 'The “Strata differ” population: N = 200 units in four strata of sizes 40, 80, 60 and 20. We want the mean with a sample of n = 20.',
        steps: [
          ['Population facts', `<div class="calc">μ = ${f(S.mean(y))}, S = ${f(S.sd(y))}\nstratum means: ${S.BANDS.map((b, h) => `${b.name} ${f(S.mean(y.filter((_, i) => S.stratumOf(i) === h)))}`).join(', ')}</div>`],
          ['SRSWOR standard error', `<div class="calc">SE = √((1 − 20/200) · ${f(S.sd(y) ** 2)} / 20) = <span class="hl">${f(th.srswor)}</span></div>`],
          ['Proportional allocation', `<div class="calc">nₕ = 20 · Nₕ/200 → ${S.BANDS.map((b, h) => `${b.name}: 20·${A.sizes[h]}/200 = ${A.alloc[h]}`).join(', ')}</div>`],
          ['Stratified standard error', `<div class="calc">Var = Σ Wₕ²(1 − nₕ/Nₕ)Sₕ²/nₕ → SE = <span class="hl">${f(th.stratified)}</span></div>`],
          ['Check by simulation (1000 samples each)', `<div class="calc">${sim.map(([m, r]) => `${m.padEnd(11)} bias ${f(r.bias).padStart(6)}  SE ${f(r.se)}`).join('\n')}</div>`]
        ],
        result: `<p>Stratifying cuts the standard error from about <b>${f(th.srswor)}</b> to <b>${f(th.stratified)}</b> with the same 20 units, because almost all the variation in this population is <i>between</i> strata. Convenience sampling is the worst: bias ${f(sim[3][1].bias)} that no sample size can fix.</p>`,
        interpret: 'Random designs are unbiased (bias ≈ 0) and differ only in spread. A biased design can look precise — a tight histogram in the wrong place — which is why “we asked lots of people” is no defence against a bad sampling method.',
        tryit: ['A population has 5000 students in 3 faculties of 2500, 1500 and 1000. Allocate a sample of 200 proportionally.', '<p>200·2500/5000 = <b>100</b>, 200·1500/5000 = <b>60</b>, 200·1000/5000 = <b>40</b>.</p>']
      };
    },
    H: {
      tables: [
        { title: 'Sampling designs', head: ['Design', 'How', 'Strength', 'Risk'], rows: [['SRS', 'Lottery from a full frame', 'Simple, unbiased', 'Can miss small groups'], ['Stratified', 'SRS inside each stratum', 'Smaller SE, covers groups', 'Needs stratum info'], ['Systematic', 'Every k-th after random start', 'Easy in the field', 'Periodic lists'], ['Cluster', 'Whole randomly chosen groups', 'Cheap travel', 'Larger SE'], ['Convenience', 'Whoever is easy', 'Fast', 'Biased']] },
        { title: 'Primary vs secondary data', head: ['', 'Primary', 'Secondary'], rows: [['Collected by', 'You, for this question', 'Someone else'], ['Cost/time', 'High', 'Low'], ['Fit to question', 'Exact', 'May not match'], ['Control over quality', 'High', 'Low; may be outdated']] }
      ],
      choose: { options: ['Simple random', 'Stratified', 'Cluster'], questions: [['Groups are known and differ a lot from each other?', [1, 3, 0], [0, 1, 0], 'Stratify.'], ['Units are spread geographically and travel is expensive?', [0, 1, 3], [0, 0, 1], 'Visit whole clusters.'], ['A complete list exists and nothing else is known?', [3, 0, 1], [1, 0, 0], 'SRS.']] }
    },
    I: {
      adv: [['Cheaper than a census', 'Fraction of the cost.'], ['Quantified uncertainty', 'Standard error.'], ['Faster', 'Timely decisions.'], ['Stratification', 'More precision for free.']],
      dis: [['Sampling error', 'Never exact.'], ['Needs a frame', 'Complete list of units.'], ['Non-response', 'Breaks randomness.']],
      lim: [['Bias does not shrink with n', 'Fix the design, not the size.'], ['Rare subgroups', 'Need oversampling.'], ['Changing populations', 'Samples age.']],
      apps: [['Polls & surveys', 'Elections, census follow-ups.'], ['Quality control', 'Inspect batches.'], ['Big data', 'Sample before heavy computing.'], ['ML', 'Stratified train/test splits.']]
    },
    J: {
      defs: [['Sampling frame', `The ${kw('list of units')} the sample is drawn from.`], ['Stratified sampling', `${kw('SRS within each stratum')}, usually with proportional allocation.`], ['Standard error', `The ${kw('standard deviation of the sampling distribution')} of a statistic.`]],
      two: [['Nominal vs ordinal?', `<p>Ordinal categories have a ${kw('natural order')}; nominal do not.</p>`], ['What is a convenience sample and why is it bad?', `<p>Units chosen because they are easy to reach; ${kw('selection bias')}.</p>`], ['When does systematic sampling fail?', `<p>When the list has a ${kw('period')} matching k.</p>`]],
      five: [['Compare SRS, stratified and cluster sampling with an example.', '<p>Section H table and the commute story.</p>'], ['Explain bias and standard error using sampling distributions.', '<p>Bias = centre offset; SE = spread; MSE = bias² + SE².</p>']],
      ten: [['Describe the data collection process and sampling designs; justify a design for a national survey and compute its allocation and SE.', '<p>Objectives → sources → dictionary → designs → allocation → SE formulas → bias sources → recommendation.</p>']],
      numerical: [['N = 1000, n = 100, S = 12. SE of x̄ (SRSWOR)?', '<div class="calc">√((1 − 0.1)·144/100) = <span class="hl">1.138</span></div>'], ['N = 600, n = 40 systematic. Interval k?', '<div class="calc">⌊600/40⌋ = <span class="hl">15</span></div>']],
      marks: '<ul class="mb-0"><li>Correct design definitions: 3.</li><li>Formula and substitution: 3.</li><li>Answer with units: 2.</li><li>Discussion of bias: 2.</li></ul>',
      keywords: ['population', 'sample', 'sampling frame', 'SRS', 'stratified', 'systematic', 'cluster', 'bias', 'standard error', 'primary', 'secondary', 'nominal', 'ordinal']
    },
    K: [
      { t: 'mcq', q: 'Customer satisfaction rated “poor, fair, good, excellent” is…', o: ['Nominal', 'Ordinal', 'Discrete', 'Continuous'], a: 1, why: 'Ordered categories.', no: ['Has order.', null, 'Not counts.', 'Not measured.'] },
      { t: 'mcq', q: 'The number of cars in a household is…', o: ['Nominal', 'Ordinal', 'Discrete', 'Continuous'], a: 2, why: 'A count.', no: ['Numeric.', 'Numeric count.', null, 'Only whole numbers.'] },
      { t: 'num', q: 'Strata of 300, 500 and 200 people; total sample 50, proportional allocation. How many from the 500 stratum?', a: 25, tol: 0, why: '50·500/1000.' },
      { t: 'num', q: 'N = 1200, n = 60. Systematic sampling interval k?', a: 20, tol: 0, why: '1200/60.' },
      { t: 'tf', q: 'True or false: doubling the sample size of a biased convenience sample removes the bias.', a: false, why: 'Bias does not depend on n.' },
      { t: 'scn', q: 'Patients in a hospital list are ordered by ward, 10 beds per ward, and bed 1 is always nearest the nurses. You sample every 10th patient. Problem?', o: ['None', 'Periodicity — you always get the same bed position', 'Too small sample', 'Non-response'], a: 1, why: 'k matches the period.', no: ['There is.', null, 'Not the issue.', 'Not the issue.'] },
      { t: 'fill', q: 'Data collected by someone else for a different purpose is called ____ data.', a: ['secondary'], why: 'Definition.' },
      { t: 'mcq', q: 'Stratified sampling gives the biggest gain when…', o: ['Strata are similar to each other', 'Strata differ a lot but are uniform inside', 'n is very large', 'The frame is incomplete'], a: 1, why: 'Removes between-strata variance.', no: ['Little gain.', null, 'Not the condition.', 'Breaks all designs.'] },
      { t: 'num', q: 'SRS with replacement, σ = 20, n = 100. SE of the mean?', a: 2, tol: 0.001, why: 'σ/√n.' },
      { t: 'order', q: 'Order the data collection process.', o: ['Define objectives', 'Identify data sources', 'Select collection methods', 'Gather data', 'Store and evaluate quality'], why: 'Process.' },
      { t: 'match', q: 'Match the design.', o: [['Lottery from a full list', 'Simple random'], ['Random sample in each district', 'Stratified'], ['Every 15th invoice', 'Systematic'], ['Two whole schools', 'Cluster']], why: 'Definitions.' }
    ],
    L: { scenario: 'A friend running an online poll for their club asks why the results might be wrong even with 2000 replies.', model: '<p>“Size isn’t the problem — <b>who</b> answers is. Your poll only reaches people who follow the page and bother to click, so it’s a convenience sample with built-in <b>bias</b>, and a bigger number just makes you more confident about the wrong answer. If you pick members at random from the full membership list, even 100 replies give an unbiased estimate with a known margin of error. And if you know the club has groups that think differently — say juniors and seniors — sample each group in proportion (<b>stratified</b>) to make it even more precise.”</p>', checklist: ['Bias vs size', 'Random selection', 'Sampling frame', 'Stratified', 'Standard error'] },
    M: {
      myths: [['A huge sample is always accurate.', 'Bias does not shrink with n.', ''], ['Random means haphazard.', 'Random means a known, equal chance by a mechanism.', ''], ['Stratified sampling is biased because it is not purely random.', 'It is random inside each stratum and unbiased.', ''], ['Numbers are always metric.', 'Codes like postcodes are nominal.', ''], ['Secondary data is worse.', 'It is cheaper; check fitness for purpose.', '']],
      sheet: { def: 'Sampling: choosing a subset to estimate population values. Probability designs give unbiased estimates with a known SE.', flow: 'Objective → sources → dictionary → design → draw → estimate ± SE', points: ['SRS: SE = √((1 − n/N)S²/n).', 'Stratified: nₕ = n·Nₕ/N.', 'Systematic: k = ⌊N/n⌋.', 'Cluster: cheap, larger SE.', 'Bias ≠ variance.'], keywords: ['nominal', 'ordinal', 'SRS', 'stratified', 'standard error'], formula: 'SE = √((1 − n/N)·S²/n)' }
    }
  });
})();
