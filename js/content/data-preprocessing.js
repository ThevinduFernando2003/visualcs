/* VisualCS content — Data cleaning and pre-processing: missing values, outliers, binning, normalisation, encoding (sections A–M). Simulation: js/viz/data-preprocessing.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const COLS = ['age', 'income', 'city', 'rating', 'buys'];
  const RATING = ['Poor', 'Ok', 'Good'];
  const RAW = [
    [23, 32, 'Colombo', 'Good', 'yes'], [35, 58, 'Kandy', 'Ok', 'no'], [41, null, 'Galle', 'Good', 'yes'], [null, 45, ' colombo', 'Poor', 'no'],
    [29, 38, 'Kandy', 'Ok', 'yes'], [52, 91, 'Colombo', 'Good', 'yes'], [210, 47, 'Galle', 'Ok', 'no'], [33, null, 'Kandy', 'Poor', 'no'],
    [47, 76, null, 'Good', 'yes'], [26, 34, 'Colombo', 'Ok', 'no'], [38, 62, 'KANDY', 'Good', 'yes'], [null, 29, 'Galle', 'Poor', 'no'],
    [44, 70, 'Colombo', 'Ok', 'yes'], [31, 41, 'Galle', null, 'no'], [29, 38, 'Kandy', 'Ok', 'yes'], [58, 120, 'Colombo', 'Good', 'yes']
  ].map((r, i) => ({ id: i + 1, age: r[0], income: r[1], city: r[2], rating: r[3], buys: r[4] }));

  const sortN = a => a.slice().sort((x, y) => x - y);
  const mean = a => a.reduce((s, x) => s + x, 0) / a.length;
  /** Quantile by the (n + 1)p position rule with linear interpolation. */
  function quantile(a, p) {
    const s = sortN(a), pos = (s.length + 1) * p;
    if (pos <= 1) return s[0]; if (pos >= s.length) return s[s.length - 1];
    const k = Math.floor(pos), f = pos - k; return s[k - 1] + f * (s[k] - s[k - 1]);
  }
  const median = a => quantile(a, 0.5);
  const sd = a => { const m = mean(a); return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1)); };
  function mode(a) { const c = {}; a.forEach(x => { c[x] = (c[x] || 0) + 1; }); return Object.entries(c).sort((p, q) => q[1] - p[1] || (p[0] < q[0] ? -1 : 1))[0][0]; }
  const r2 = x => Math.round(x * 100) / 100;
  const titleCase = s => s.trim().toLowerCase().replace(/^\w/, c => c.toUpperCase());

  /** IQR fences. */
  function fences(vals, k) { const q1 = quantile(vals, 0.25), q3 = quantile(vals, 0.75), iqr = q3 - q1; return { q1, q3, iqr, lo: q1 - k * iqr, hi: q3 + k * iqr }; }
  /** Equal-frequency binning and smoothing. */
  function binSmooth(vals, size, how) {
    const s = sortN(vals), bins = [];
    for (let i = 0; i < s.length; i += size) bins.push(s.slice(i, i + size));
    const map = bins.map(b => {
      if (how === 'means') return b.map(() => r2(mean(b)));
      if (how === 'medians') return b.map(() => median(b));
      return b.map(x => (x - b[0] <= b[b.length - 1] - x ? b[0] : b[b.length - 1]));
    });
    return { bins, smooth: map };
  }
  const minmax = (v, lo, hi, a, b) => (v - lo) / (hi - lo) * ((b == null ? 1 : b) - (a || 0)) + (a || 0);
  const zscore = (v, m, s) => (v - m) / s;
  const decimalJ = vals => { let j = 0; while (Math.max(...vals.map(Math.abs)) / Math.pow(10, j) >= 1) j++; return j; };

  /**
   * Run the whole pipeline. o: {k (IQR multiplier), impute: mean|median|class, bin: means|medians|boundaries, norm: minmax|z|decimal}.
   * Returns a list of stages, each with a table snapshot, the changed cells and an explanation.
   */
  function pipeline(o) {
    o = Object.assign({ k: 1.5, impute: 'median', bin: 'means', norm: 'minmax' }, o || {});
    let rows = RAW.map(r => Object.assign({}, r));
    const stages = [], snap = (title, cols, changed, removed, calc, note) => stages.push({ title, cols, rows: rows.map(r => Object.assign({}, r)), changed: new Set(changed), removed: new Set(removed || []), calc, note });
    const miss = c => rows.filter(r => r[c] == null).length;
    snap('Profile the raw table', COLS, [], [], COLS.map(c => `${c}: ${miss(c)} missing`).join(' · '), `${rows.length} rows. Types: age, income = metric; city = nominal; rating = ordinal (Poor < Ok < Good); buys = class label. Spot the problems: blanks, inconsistent spellings, a suspicious age and a duplicated row.`);
    // 1. consistency + duplicates
    const ch1 = [];
    rows.forEach(r => { if (r.city != null && r.city !== titleCase(r.city)) { r.city = titleCase(r.city); ch1.push(r.id + ':city'); } });
    const seen = new Map(), dup = [];
    rows.forEach(r => { const key = COLS.map(c => r[c]).join('|'); if (seen.has(key)) dup.push({ id: r.id, of: seen.get(key) }); else seen.set(key, r.id); });
    snap('Fix inconsistencies, drop duplicates', COLS, ch1, dup.map(d => d.id), `city spellings unified: ${ch1.length} · duplicate rows: ${dup.map(d => `#${d.id} = #${d.of}`).join(', ') || 'none'}`, '“ colombo”, “KANDY” become “Colombo”, “Kandy” (trim + one case). An exact duplicate would double-count a customer, so it is removed.');
    rows = rows.filter(r => !dup.some(d => d.id === r.id));
    // 2. outliers
    const ch2 = [], fen = {};
    ['age', 'income'].forEach(c => {
      const v = rows.map(r => r[c]).filter(x => x != null), F = fences(v, o.k); fen[c] = F;
      rows.forEach(r => { if (r[c] != null && (r[c] < F.lo || r[c] > F.hi)) { r[c] = null; ch2.push(r.id + ':' + c); } });
    });
    snap(`Detect outliers (IQR, k = ${o.k})`, COLS, ch2, [], ['age', 'income'].map(c => `${c}: Q1 = ${r2(fen[c].q1)}, Q3 = ${r2(fen[c].q3)}, IQR = ${r2(fen[c].iqr)}, fences [${r2(fen[c].lo)}, ${r2(fen[c].hi)}]`).join('\n'), ch2.length ? `Values outside Q1 − k·IQR … Q3 + k·IQR are flagged. An age of 210 is impossible — almost certainly a typo — so it is set to missing and handled with the other blanks.` : 'No value falls outside the fences at this k.');
    // 3. impute
    const ch3 = [], fill = {};
    ['age', 'income'].forEach(c => {
      const known = rows.filter(r => r[c] != null);
      const stat = (rs) => (o.impute === 'mean' ? r2(mean(rs.map(r => r[c]))) : median(rs.map(r => r[c])));
      fill[c] = o.impute === 'class' ? { yes: r2(mean(known.filter(r => r.buys === 'yes').map(r => r[c]))), no: r2(mean(known.filter(r => r.buys === 'no').map(r => r[c]))) } : stat(known);
      rows.forEach(r => { if (r[c] == null) { r[c] = o.impute === 'class' ? fill[c][r.buys] : fill[c]; ch3.push(r.id + ':' + c); } });
    });
    fill.city = mode(rows.filter(r => r.city != null).map(r => r.city));
    const rk = rows.filter(r => r.rating != null).map(r => RATING.indexOf(r.rating)); fill.rating = RATING[Math.round(median(rk))];
    rows.forEach(r => { if (r.city == null) { r.city = fill.city; ch3.push(r.id + ':city'); } if (r.rating == null) { r.rating = fill.rating; ch3.push(r.id + ':rating'); } });
    const fs = c => (typeof fill[c] === 'object' ? `yes → ${fill[c].yes}, no → ${fill[c].no}` : fill[c]);
    snap(`Impute missing values (${o.impute === 'class' ? 'class-conditional mean' : o.impute})`, COLS, ch3, [], `age ← ${fs('age')} · income ← ${fs('income')} · city ← mode “${fill.city}” · rating ← median “${fill.rating}”`, `Metric attributes get the ${o.impute === 'class' ? 'mean of rows with the same class label' : o.impute}; nominal gets the mode; ordinal gets the median category. ${o.impute === 'mean' ? 'The mean is pulled by skew — compare with the median.' : ''}`);
    // 4. binning (income)
    const B = binSmooth(rows.map(r => r.income), 3, o.bin), order = rows.map((r, i) => [r.income, i]).sort((a, b) => a[0] - b[0] || a[1] - b[1]), ch4 = [];
    order.forEach(([, i], j) => { const nv = B.smooth[Math.floor(j / 3)][j % 3]; if (nv !== rows[i].income) ch4.push(rows[i].id + ':income'); rows[i].income = nv; });
    snap(`Smooth income by binning (equal-frequency, by ${o.bin})`, COLS, ch4, [], B.bins.map((b, j) => `bin ${j + 1}: [${b.join(', ')}] → [${B.smooth[j].join(', ')}]`).join('\n'), `Sort the values, cut them into bins of 3, and replace each value by its bin ${o.bin === 'boundaries' ? 'boundary (min or max, whichever is closer)' : o.bin === 'means' ? 'mean' : 'median'}. Small random noise is averaged away.`);
    // 5. normalisation
    const ch5 = [], nn = {};
    ['age', 'income'].forEach(c => {
      const v = rows.map(r => r[c]), lo = Math.min(...v), hi = Math.max(...v), m = mean(v), s = sd(v), j = decimalJ(v);
      nn[c] = { lo, hi, m: r2(m), s: r2(s), j };
      rows.forEach(r => { const x = r[c]; r[c] = Math.round((o.norm === 'minmax' ? minmax(x, lo, hi) : o.norm === 'z' ? zscore(x, m, s) : x / Math.pow(10, j)) * 1000) / 1000; ch5.push(r.id + ':' + c); });
    });
    const nf = c => (o.norm === 'minmax' ? `(v − ${nn[c].lo}) / (${nn[c].hi} − ${nn[c].lo})` : o.norm === 'z' ? `(v − ${nn[c].m}) / ${nn[c].s}` : `v / 10^${nn[c].j}`);
    snap(`Normalise (${{ minmax: 'min–max to [0, 1]', z: 'z-score', decimal: 'decimal scaling' }[o.norm]})`, COLS, ch5, [], `age′ = ${nf('age')} · income′ = ${nf('income')}`, 'Age (tens) and income (thousands) now live on comparable scales, so neither dominates a distance-based method such as k-NN or k-means.');
    // 6. encoding
    const cities = [...new Set(rows.map(r => r.city))].sort(), ecols = ['age', 'income', ...cities.map(c => 'is_' + c), 'rating#', 'buys'], ch6 = [];
    rows.forEach(r => { cities.forEach(c => { r['is_' + c] = r.city === c ? 1 : 0; ch6.push(r.id + ':is_' + c); }); r['rating#'] = RATING.indexOf(r.rating); ch6.push(r.id + ':rating#'); });
    snap('Encode categories', ecols, ch6, [], `city → one-hot (${cities.map(c => 'is_' + c).join(', ')}) · rating → Poor 0, Ok 1, Good 2`, 'Nominal values get one binary column each (no false order); ordinal values become integers that keep their order. The table is now fully numeric and ready for a model.');
    return { stages, fences: fen, fill, bins: B, norm: nn, dup, opts: o };
  }
  VCS.prep = { RAW, COLS, RATING, quantile, median, mean, sd, mode, fences, binSmooth, minmax, zscore, decimalJ, pipeline };

  VCS.defineTopic('data-preprocessing', {
    tagline: 'Garbage in, garbage out. Before any model sees the data, it must be <b>integrated</b>, <b>cleaned</b> (missing values, noise, outliers, inconsistencies), <b>reduced</b> and <b>transformed</b> (normalised, discretised, encoded). Watch every cell change as a messy table becomes model-ready.',
    A: {
      what: 'Data pre-processing turns raw data into a form suitable for analysis. Its four major tasks are integration (merging sources), cleaning (handling missing values, smoothing noise, removing outliers and inconsistencies), reduction (aggregation, sampling, dimensionality reduction, attribute selection) and transformation (normalisation, discretisation, binarisation/encoding).',
      why: 'Real data is incomplete, noisy and inconsistent. Low-quality data leads to low-quality models; distance-based methods are distorted by unscaled attributes; most algorithms cannot read text categories.',
      problem: 'Make data correct, complete, consistent and comparable without inventing patterns that are not there.',
      where: 'Every data-science project; ETL pipelines in data warehouses; feature engineering before machine learning.',
      happens: 'Profile → fix inconsistencies and duplicates → detect outliers (IQR) → impute missing values (mean/median/mode/class-conditional) → smooth noise (binning) → normalise (min–max, z-score, decimal scaling) → encode categories (one-hot, ordinal integers).',
      model: '<b>Preparing vegetables:</b> wash off dirt (noise), throw away the rotten one (outlier), replace the missing carrot with a similar one (imputation), cut everything to the same size (normalisation) so it all cooks evenly (the model treats features fairly).',
      outcomes: ['List the four major pre-processing tasks with examples.', 'Choose a missing-value strategy by attribute type and distribution.', 'Detect outliers with IQR fences.', 'Smooth data by equal-frequency binning (means, medians, boundaries).', 'Normalise with min–max, z-score and decimal scaling; encode nominal and ordinal attributes.']
    },
    B: {
      title: 'The club membership spreadsheet',
      story: 'Three committee members each kept part of the membership list. Merged, it has “Colombo”, “ colombo” and “COLOMBO”; one member is listed twice; someone typed age 210; a few incomes are blank. Before you can find which members are likely to renew, you must tidy it: one spelling per city, one row per person, the impossible age treated as missing, blanks filled sensibly, and age and income put on a common scale so neither dominates.',
      life: [['📎', 'Merging three lists', 'Integration.'], ['✏️', 'One spelling per city', 'Inconsistency fix.'], ['👯', 'Same member twice', 'Duplicate tuple.'], ['🚫', 'Age 210', 'Outlier / error.'], ['🕳️', 'Blank income', 'Missing value.'], ['📐', 'Common scale', 'Normalisation.']],
      tech: [['Entity identification', 'Customer_ID = cus_number?', ''], ['Imputation', 'Fill missing values', ''], ['IQR rule', 'Outside Q1 − 1.5·IQR … Q3 + 1.5·IQR', ''], ['Binning', 'Smooth sorted values in bins', ''], ['One-hot', 'One 0/1 column per category', '']],
      map: [['Typos in names', 'Consistency rules', ''], ['Duplicates', 'Tuple de-duplication', ''], ['Blank answers', 'Mean/median/mode', ''], ['Different units', 'Normalisation', '']],
      reality: 'Missing values are not always errors (“no second phone number”). Record what you changed and why — cleaning decisions are part of the analysis and can bias it.'
    },
    C: {
      intro: 'The four major tasks and the formulas you will use most.',
      math: `<div class="formula">Min–max: v′ = (v − min)/(max − min)·(b − a) + a &nbsp;·&nbsp; z-score: v′ = (v − μ)/σ &nbsp;·&nbsp; decimal scaling: v′ = v/10ʲ, smallest j with max|v′| &lt; 1</div>
        <div class="formula" style="font-size:1rem">Outliers: IQR = Q3 − Q1, fences Q1 − k·IQR and Q3 + k·IQR (k = 1.5) &nbsp;&nbsp; Central tendency for imputation: nominal → mode, ordinal → median, metric → mean (or median if skewed/outliers)</div>`,
      diagram: {
        w: 1100, h: 240, title: 'Major tasks in data pre-processing', desc: 'Integration merges sources and resolves entity and redundancy problems. Cleaning handles missing values, noise, outliers and inconsistencies. Reduction shrinks the data by aggregation, sampling, dimensionality reduction or attribute selection. Transformation normalises, discretises and encodes attributes for the model.',
        nodes: [['raw', 20, 90, 140, 64, 'Raw sources', 'many, messy', 'slate'], ['int', 200, 90, 170, 64, 'Integration', 'merge, de-duplicate', 'blue'], ['cle', 410, 20, 190, 60, 'Cleaning', 'missing, noise, outliers', 'red'], ['red', 410, 150, 190, 60, 'Reduction', 'sample, PCA, select', 'amber'], ['tra', 640, 90, 190, 64, 'Transformation', 'normalise, bin, encode', 'purple'], ['ok', 880, 90, 170, 64, 'Model-ready data', 'numeric, scaled', 'green']],
        edges: [['raw', 'int', ''], ['int', 'cle', ''], ['int', 'red', ''], ['cle', 'tra', ''], ['red', 'tra', ''], ['tra', 'ok', '']]
      },
      legend: [['red', 'Fix errors'], ['amber', 'Make smaller'], ['purple', 'Make comparable']]
    },
    D: {
      intro: 'A 16-row membership table goes through a seven-stage pipeline. Highlighted cells changed in this step; struck-out rows were removed. Choose the imputation statistic, the binning method and the normaliser — and move the IQR multiplier k — then step through to see exactly which values change and why.',
      whatif: 'Switch imputation from median to mean: the filled ages and incomes shift, because the mean is pulled by the high incomes. Set k = 3: fewer values count as outliers. Try “boundaries” binning — values snap to the edge of their bin.',
      reality: 'Quartiles use the (n + 1)p position rule with interpolation; other tools (Excel, NumPy) use slightly different rules and may give different fences.'
    },
    E: [
      ['Profile', 'Count missing values, check types and ranges.', 'Know the problems first.', 'Analyst', 'Raw table', 'Problem list', 'Fix.'],
      ['Integrate and make consistent', 'Unify spellings and codes; remove duplicate tuples.', 'One entity, one representation.', 'ETL', 'Sources', 'Consistent table', 'Outliers.'],
      ['Detect outliers', 'IQR fences (or clustering); decide: error → missing, genuine → keep.', 'Errors distort everything.', 'Analyst', 'Metric columns', 'Flags', 'Impute.'],
      ['Impute missing values', 'Mean/median/mode, class-conditional, or model-predicted.', 'Most algorithms need complete rows.', 'Analyst', 'Gaps', 'Complete table', 'Smooth.'],
      ['Smooth and normalise', 'Bin to remove noise; scale to [0, 1] or z-scores.', 'Comparable features.', 'Pipeline', 'Numbers', 'Scaled numbers', 'Encode.'],
      ['Encode categories', 'One-hot for nominal, integers for ordinal.', 'Models need numbers.', 'Pipeline', 'Categories', 'Numeric matrix', 'Model.']
    ],
    F: [
      { term: 'Missing-value handling', alias: ['missing values', 'imputation', 'impute', 'mean imputation', 'median imputation', 'mode imputation', 'na'], def: 'Ignore the tuple, fill manually, use a global constant, a central-tendency measure (overall or per class), or the most probable value from a model.', purpose: 'Complete data without throwing much away.', how: 'Pick the statistic by attribute type.', example: 'Median age for skewed ages; mode for city.', related: 'Descriptive statistics', deep: '<p>Every imputation biases the data a little (variance shrinks); a model-based “most probable value” is usually best but slower.</p>' },
      { term: 'Outlier detection (IQR)', alias: ['outlier', 'outliers', 'iqr', 'interquartile range', 'fences', 'anomaly'], def: 'Values below Q1 − k·IQR or above Q3 + k·IQR (k usually 1.5).', purpose: 'Find errors and extreme cases.', how: 'Compute quartiles, then fences.', example: 'Age 210 is far above the upper fence.', related: 'Box plot', deep: '<p>Other methods: z-score > 3, clustering (points in tiny clusters), distance to neighbours.</p>' },
      { term: 'Smoothing by binning', alias: ['binning', 'smoothing', 'noisy data', 'equal frequency', 'equal width', 'bin means', 'bin boundaries'], def: 'Sort values, partition into bins, replace each value by the bin mean, median or nearest boundary.', purpose: 'Reduce random noise.', how: 'Equal-frequency (same count) or equal-width bins.', example: 'Bin [29, 32, 34] → 31.67 each (means).', related: 'Discretisation', deep: '<p>Wider bins smooth more but lose detail.</p>' },
      { term: 'Normalisation', alias: ['normalization', 'normalisation', 'min max', 'min-max scaling', 'z-score', 'standardization', 'decimal scaling', 'feature scaling'], def: 'Rescale attributes to comparable ranges: min–max to [a, b], z-score to mean 0 and SD 1, decimal scaling by a power of 10.', purpose: 'Equal weight for all attributes.', how: 'Formulas in section C.', example: 'Income 68k in [20k, 180k] → 0.3.', related: 'k-NN, k-means', deep: '<p>Min–max is sensitive to outliers; z-score handles them better and is unbounded.</p>' },
      { term: 'Discretisation and encoding', alias: ['discretization', 'discretisation', 'binarization', 'one hot', 'one-hot encoding', 'label encoding', 'dummy variables'], def: 'Discretisation turns continuous values into intervals; binarisation/one-hot turns categories into 0/1 columns; ordinal values map to ordered integers.', purpose: 'Algorithms need numbers (or categories).', how: 'Pick cut points; one column per category.', example: 'City → is_Colombo, is_Galle, is_Kandy.', related: 'Attribute types', deep: '<p>Do not give nominal values integers like 0, 1, 2 — that invents an order and distances.</p>' },
      { term: 'Data integration', alias: ['data integration', 'entity identification', 'redundancy', 'duplicate', 'tuple duplication', 'data value conflict'], def: 'Combining data from multiple sources, resolving entity identification, redundant attributes, duplicate tuples and value conflicts.', purpose: 'One consistent view.', how: 'Metadata, correlation analysis, keys.', example: 'Customer_ID vs cus_number.', related: 'Data warehousing', deep: '<p>Correlation (or χ² for categories) reveals redundant attributes.</p>' },
      { term: 'Data reduction', alias: ['data reduction', 'aggregation', 'dimensionality reduction', 'pca', 'attribute selection', 'feature selection', 'curse of dimensionality', 'forward selection', 'backward elimination'], def: 'Reduce rows (sampling, aggregation) or columns (attribute selection, PCA) while keeping the information.', purpose: 'Speed, fewer irrelevant features, avoid the curse of dimensionality.', how: 'Stepwise selection, decision-tree induction, PCA.', example: 'Drop a student ID column when predicting GPA.', related: 'Sampling', deep: '<p>PCA projects data onto a few orthogonal directions of maximum variance.</p>' }
    ],
    G: function () {
      const P = VCS.prep, R = P.pipeline({ k: 1.5, impute: 'median', bin: 'means', norm: 'minmax' }), M = P.pipeline({ impute: 'mean' });
      const F = R.fences.age, b = R.bins;
      return {
        intro: 'The membership table from the simulation (16 rows). Find the outliers in age, impute the gaps, smooth income by bin means and min–max normalise.',
        steps: [
          ['Duplicates', `<div class="calc">${R.dup.map(d => `row ${d.id} equals row ${d.of} → drop`).join('\n')}</div>`],
          ['Age quartiles and fences', `<div class="calc">Q1 = ${Math.round(F.q1 * 100) / 100}, Q3 = ${Math.round(F.q3 * 100) / 100}, IQR = ${Math.round(F.iqr * 100) / 100}\nfences: ${Math.round(F.lo * 100) / 100} … ${Math.round(F.hi * 100) / 100} → 210 is an outlier</div>`],
          ['Impute', `<div class="calc">median age = ${R.fill.age}, median income = ${R.fill.income}\n(mean would give ${M.fill.age} and ${M.fill.income})\ncity → mode ${R.fill.city}, rating → median ${R.fill.rating}</div>`],
          ['Bin income (size 3, means)', `<div class="calc">${b.bins.map((x, j) => `[${x.join(', ')}] → ${b.smooth[j][0]}`).join('\n')}</div>`],
          ['Min–max', `<div class="calc">age′ = (age − ${R.norm.age.lo}) / (${R.norm.age.hi} − ${R.norm.age.lo}); e.g. 35 → ${Math.round(P.minmax(35, R.norm.age.lo, R.norm.age.hi) * 1000) / 1000}</div>`]
        ],
        result: `<p>One duplicate removed, one impossible age flagged, ${R.stages[3].changed.size} gaps filled, income smoothed into ${b.bins.length} bins and both metric columns scaled to [0, 1]. The final table is fully numeric after one-hot encoding the city.</p>`,
        interpret: 'Median imputation is the safer default for skewed attributes such as income. Cleaning before outlier detection matters: the duplicate and the typo would both have distorted the quartiles and the mean.',
        tryit: ['Income range [20 000, 180 000]. Min–max normalise 68 000 to [0, 1].', '<p>(68 000 − 20 000)/(180 000 − 20 000) = <b>0.3</b>.</p>']
      };
    },
    H: {
      tables: [
        { title: 'Normalisation methods', head: ['Method', 'Formula', 'Range', 'Outliers'], rows: [['Min–max', '(v − min)/(max − min)', '[0, 1] (or [a, b])', 'Squash everything else'], ['z-score', '(v − μ)/σ', 'Unbounded, mean 0', 'More robust'], ['Decimal scaling', 'v/10ʲ', '(−1, 1)', 'Depends on max']] },
        { title: 'Which central value to impute', head: ['Attribute type', 'Best measure'], rows: [['Nominal', 'Mode'], ['Ordinal', 'Median'], ['Metric, symmetric', 'Mean'], ['Metric, skewed / outliers', 'Median']] }
      ],
      choose: { options: ['Mean', 'Median', 'Mode'], questions: [['Impute a missing city?', [0, 0, 3], [0, 0, 1], 'Nominal.'], ['Impute income (right-skewed)?', [1, 3, 0], [0, 1, 0], 'Robust to skew.'], ['Impute an exam mark (roughly symmetric, no outliers)?', [3, 2, 0], [1, 0, 0], 'Mean is fine.']] }
    },
    I: {
      adv: [['Better models', 'Less noise, fewer errors.'], ['Fair features', 'Scaling balances attributes.'], ['Faster', 'Reduction shrinks work.'], ['Usable by algorithms', 'Numeric, complete.']],
      dis: [['Can introduce bias', 'Imputation shrinks variance.'], ['Time-consuming', 'Often most of a project.'], ['Information loss', 'Binning and reduction.']],
      lim: [['Genuine extremes', 'Outlier ≠ error.'], ['Leakage', 'Fit scalers on training data only.'], ['Missing not at random', 'Simple imputation fails.']],
      apps: [['ML pipelines', 'Scalers and encoders.'], ['Data warehousing', 'ETL cleaning.'], ['Surveys', 'Non-response handling.'], ['Sensors', 'Smoothing noise.']]
    },
    J: {
      defs: [['Data cleaning', `Handling ${kw('missing values, noise, outliers and inconsistencies')}.`], ['Normalisation', `Rescaling attributes to a ${kw('common range')}.`], ['Binning', `${kw('Smoothing')} sorted values by their bin mean, median or boundaries.`]],
      two: [['Name the four major pre-processing tasks.', `<p>${kw('Integration, cleaning, reduction, transformation')}.</p>`], ['Why one-hot encode a nominal attribute?', `<p>Integer codes would invent an ${kw('order')}.</p>`], ['When should you avoid mean imputation?', `<p>With ${kw('outliers or skewed')} data.</p>`]],
      five: [['Explain IQR outlier detection with a numeric example.', '<p>Section G step 2.</p>'], ['Compare min–max and z-score normalisation.', '<p>Section H.</p>']],
      ten: [['Describe the data pre-processing pipeline and apply it to a small dataset.', '<p>Profile → integration → cleaning (missing, outliers, noise) → reduction → transformation, with worked numbers.</p>']],
      numerical: [['Values 4, 8, 9, 15, 21, 21, 24, 25, 26 in bins of 3. Smooth by means.', '<div class="calc">[7, 7, 7], [19, 19, 19], [25, 25, 25]</div>'], ['μ = 50 000, σ = 12 000. z-score of 71 000?', '<div class="calc">(71 000 − 50 000)/12 000 = <span class="hl">1.75</span></div>']],
      marks: '<ul class="mb-0"><li>Correct method chosen: 2.</li><li>Formula: 2.</li><li>Working: 4.</li><li>Interpretation: 2.</li></ul>',
      keywords: ['integration', 'cleaning', 'reduction', 'transformation', 'missing values', 'imputation', 'outlier', 'IQR', 'binning', 'min–max', 'z-score', 'one-hot']
    },
    K: [
      { t: 'mcq', q: 'Best value to impute a missing nominal attribute?', o: ['Mean', 'Median', 'Mode', 'Zero'], a: 2, why: 'Only the mode is defined for nominal data.', no: ['Not defined.', 'Needs order.', null, 'Invents a value.'] },
      { t: 'num', q: 'Q1 = 20, Q3 = 40. Upper outlier fence with k = 1.5?', a: 70, tol: 0, why: '40 + 1.5·20.' },
      { t: 'num', q: 'Min–max normalise 50 when min = 10 and max = 90 (to [0, 1]).', a: 0.5, tol: 0.001, why: '40/80.' },
      { t: 'num', q: 'Decimal scaling: maximum |v| is 986. What is j?', a: 3, tol: 0, why: '986/1000 < 1.' },
      { t: 'num', q: 'z-score of 70 with mean 60 and SD 5?', a: 2, tol: 0.001, why: '(70 − 60)/5.' },
      { t: 'tf', q: 'True or false: an outlier should always be deleted.', a: false, why: 'Genuine extremes may be the most interesting data.' },
      { t: 'fill', q: 'Replacing each value in a bin by the bin average is smoothing by bin ____.', a: ['means', 'mean'], why: 'Definition.' },
      { t: 'scn', q: 'k-NN gives almost all its weight to “annual salary” and ignores “age”. Fix?', o: ['More neighbours', 'Normalise the attributes', 'Drop age', 'Use the mode'], a: 1, why: 'Scales differ by orders of magnitude.', no: ['Does not fix scale.', null, 'Loses information.', 'Irrelevant.'] },
      { t: 'mcq', q: 'Which is a data-reduction technique?', o: ['One-hot encoding', 'PCA', 'Min–max', 'Mean imputation'], a: 1, why: 'Fewer dimensions.', no: ['Adds columns.', null, 'Transformation.', 'Cleaning.'] },
      { t: 'order', q: 'Order a typical cleaning pipeline.', o: ['Profile the data', 'Fix inconsistencies and duplicates', 'Detect outliers', 'Impute missing values', 'Normalise and encode'], why: 'Pipeline.' },
      { t: 'match', q: 'Match the problem to the fix.', o: [['“KANDY” vs “Kandy”', 'Consistency rule'], ['Blank income', 'Imputation'], ['Age 210', 'Outlier detection'], ['Different units', 'Normalisation']], why: 'Tasks.' }
    ],
    L: { scenario: 'A teammate wants to train a model straight from the exported spreadsheet “to save time”.', model: '<p>“The model will learn whatever is in the table, mistakes included. Right now ‘Kandy’ and ‘KANDY’ look like two cities, one member is counted twice, someone is 210 years old, and blanks will crash most algorithms. Let’s spend twenty minutes: unify spellings, drop duplicates, flag impossible values with the <b>IQR rule</b>, fill gaps with the <b>median</b> or <b>mode</b>, then <b>normalise</b> age and income so one doesn’t drown out the other, and <b>one-hot encode</b> the city. Garbage in, garbage out.”</p>', checklist: ['Inconsistencies', 'Duplicates', 'Outliers', 'Imputation', 'Normalisation', 'Encoding'] },
    M: {
      myths: [['Mean imputation is always fine.', 'Not for skewed data or categories.', ''], ['Outliers are always errors.', 'Some are real and important.', ''], ['Label-encoding cities as 0, 1, 2 is harmless.', 'It invents an order.', ''], ['Normalising changes the information.', 'It changes units, not relationships (for linear scaling).', ''], ['Cleaning is a one-off.', 'It is part of every pipeline run.', '']],
      sheet: { def: 'Pre-processing: integration, cleaning, reduction and transformation of raw data.', flow: 'Profile → consistency → outliers → impute → smooth → normalise → encode', points: ['Mode/median/mean by type.', 'IQR fences k = 1.5.', 'Binning: means/medians/boundaries.', 'Min–max, z-score, decimal.', 'One-hot for nominal.'], keywords: ['imputation', 'IQR', 'binning', 'normalisation', 'one-hot'], formula: "v′ = (v − min)/(max − min)" }
    }
  });
})();
