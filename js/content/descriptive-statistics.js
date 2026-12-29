/* VisualCS content — Descriptive statistics: centre, spread, quartiles, box plots, histograms, frequency tables (sections A–M). Simulation: js/viz/descriptive-statistics.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const r = (x, d) => Math.round(x * Math.pow(10, d == null ? 2 : d)) / Math.pow(10, d == null ? 2 : d);

  /** Quantile by the (n + 1)p position rule with linear interpolation. Returns {pos, value}. */
  function quant(s, p) {
    const pos = (s.length + 1) * p;
    if (pos <= 1) return { pos, v: s[0] }; if (pos >= s.length) return { pos, v: s[s.length - 1] };
    const k = Math.floor(pos), f = pos - k; return { pos, v: s[k - 1] + f * (s[k] - s[k - 1]) };
  }
  /** Every numeric summary of a metric sample. */
  function stats(vals) {
    const s = vals.slice().sort((a, b) => a - b), n = s.length, sum = s.reduce((a, b) => a + b, 0), mean = sum / n;
    const cnt = {}; s.forEach(x => { cnt[x] = (cnt[x] || 0) + 1; }); const top = Math.max(...Object.values(cnt));
    const modes = top > 1 ? Object.keys(cnt).filter(k => cnt[k] === top).map(Number) : [];
    const ss = s.reduce((a, x) => a + (x - mean) ** 2, 0), varS = n > 1 ? ss / (n - 1) : 0, varP = ss / n;
    const q1 = quant(s, 0.25), q2 = quant(s, 0.5), q3 = quant(s, 0.75), iqr = q3.v - q1.v;
    const m3 = s.reduce((a, x) => a + (x - mean) ** 3, 0) / n, skew = varP ? m3 / Math.pow(varP, 1.5) : 0;
    const lo = q1.v - 1.5 * iqr, hi = q3.v + 1.5 * iqr, inside = s.filter(x => x >= lo && x <= hi);
    return { s, n, sum, mean, median: q2.v, medPos: q2.pos, modes, modeCount: top, min: s[0], max: s[n - 1], range: s[n - 1] - s[0], ss, varS, varP, sdS: Math.sqrt(varS), sdP: Math.sqrt(varP), q1: q1.v, q1Pos: q1.pos, q3: q3.v, q3Pos: q3.pos, iqr, skew, pearson2: varS ? 3 * (mean - q2.v) / Math.sqrt(varS) : 0, fence: [lo, hi], whisker: [Math.min(...inside), Math.max(...inside)], outliers: s.filter(x => x < lo || x > hi) };
  }
  /** Equal-width grouped frequency table with k bins. */
  function freqTable(vals, k) {
    const s = vals.slice().sort((a, b) => a - b), lo = s[0], hi = s[s.length - 1], w = (hi - lo) / k || 1, rows = [];
    for (let j = 0; j < k; j++) rows.push({ a: lo + j * w, b: lo + (j + 1) * w, f: 0 });
    s.forEach(x => { const j = Math.min(k - 1, Math.floor((x - lo) / w)); rows[j].f++; });
    let c = 0; rows.forEach(rw => { c += rw.f; rw.rel = rw.f / s.length; rw.cum = c; rw.crel = c / s.length; });
    return { rows, w };
  }
  /** Categorical (ordinal) frequency table: counts, normalised, cumulative, mode and median category. */
  function catTable(labels, counts, ordinal) {
    const n = counts.reduce((a, b) => a + b, 0); let c = 0;
    const rows = labels.map((l, i) => { c += counts[i]; return { l, f: counts[i], rel: counts[i] / n, cum: c, crel: c / n }; });
    const mode = labels[counts.indexOf(Math.max(...counts))];
    const median = ordinal ? rows.find(rw => rw.cum >= (n + 1) / 2).l : null;
    return { rows, n, mode, median };
  }
  const shape = st => (Math.abs(st.skew) < 0.3 ? 'roughly symmetric' : st.skew > 0 ? 'right (positively) skewed' : 'left (negatively) skewed');
  const presets = {
    commute: { name: 'Commute times', unit: 'min', text: '12 15 18 20 22 22 25 25 25 28 30 30 32 35 35 38 40 42 45 50 55 60 75 90 120' },
    heights: { name: 'Heights', unit: 'cm', text: '158 161 163 164 166 167 168 169 170 170 171 172 172 173 174 175 176 177 178 180 181 183 185 189' },
    exam: { name: 'Exam marks', unit: 'marks', text: '28 41 52 58 63 66 69 71 73 75 76 78 80 81 83 85 86 88 90 94' }
  };
  const ordinal = { name: 'Coffee habit (ordinal)', labels: ['Never', 'Rarely', 'Sometimes', 'Often', 'Always'], counts: [6, 11, 18, 9, 4] };
  function parse(text) { const v = text.split(/[\s,;]+/).filter(Boolean).map(Number); if (v.length < 4 || v.some(x => !isFinite(x))) throw new Error('type at least 4 numbers separated by spaces or commas'); return v; }
  VCS.desc = { quant, stats, freqTable, catTable, shape, presets, ordinal, parse, r };

  VCS.defineTopic('descriptive-statistics', {
    tagline: 'Before you model data, <b>describe</b> it: where is the centre (mean, median, mode), how spread out is it (range, variance, IQR), what shape does it have (histogram, box plot, skew) — and which of these even make sense for the attribute’s type.',
    A: {
      what: 'Descriptive analysis summarises the properties of a dataset, numerically and visually. Numeric descriptions include frequencies (normalised and cumulative), measures of central tendency (mode, median, mean), measures of spread (range, variance, standard deviation, interquartile range) and the five-number summary. Visual descriptions include bar and pie charts for categories and histograms, cumulative histograms and box plots for metric data.',
      why: 'It is the first step of every analysis: it exposes errors, outliers and skew, answers simple questions directly (“what proportion…?”, “what is the typical…?”) and decides which later methods are valid.',
      problem: 'Summarise many values with a few honest numbers and pictures, choosing summaries that fit the data type.',
      where: 'Reports and dashboards, exploratory analysis, quality control, every results section of a study, data-cleaning checks.',
      happens: 'Identify the data type → sort the values → find the median and quartiles (five-number summary) → compute mean, variance, standard deviation → group into a frequency table and histogram → describe the shape (symmetric or skewed) and outliers.',
      model: '<b>Describing a class’s commute:</b> “Most people take about half an hour (median 32 min), the middle half take 23–48 min, but a few travel over an hour, which pulls the average up to 40 min.”',
      outcomes: ['Pick valid summaries for nominal, ordinal, discrete and continuous data.', 'Compute mean, median, mode, range, variance (sample vs population) and SD.', 'Find quartiles, IQR and the five-number summary; draw a box plot.', 'Build grouped, normalised and cumulative frequency tables and histograms.', 'Describe skewness and the effect of outliers on mean vs median.']
    },
    B: {
      title: 'Describing your class in one paragraph',
      story: 'Your team lead asks: “How long do students take to get here?” Reading out all 25 times helps nobody. Instead you sort them, say the middle value (the median), the range in which the middle half lie (the IQR), and point out that a few very long journeys make the mean bigger than the median — the distribution has a long right tail. A histogram and a box plot show all of that at a glance.',
      life: [['📋', 'All 25 answers', 'Raw data.'], ['🔢', 'Sorted list', 'Order statistics.'], ['🎯', 'Middle answer', 'Median.'], ['📦', 'Middle half', 'IQR / box.'], ['🐢', 'Very long journeys', 'Right tail / outliers.']],
      tech: [['Mean', 'Σx / n', 'Sensitive to outliers.'], ['Median', 'Middle of sorted data', 'Robust.'], ['Mode', 'Most frequent', 'Works for nominal.'], ['SD', '√variance', 'Typical distance from the mean.'], ['IQR', 'Q3 − Q1', 'Robust spread.']],
      map: [['“Typical journey”', 'Median', ''], ['“How varied?”', 'IQR or SD', ''], ['“Any extreme ones?”', 'Box-plot outliers', ''], ['“What shape?”', 'Histogram + skew', '']],
      reality: 'Statistics software uses several quartile conventions; small samples can give slightly different Q1/Q3 depending on the tool. State your method.'
    },
    C: {
      intro: 'Which summary for which type, and the key formulas.',
      math: `<div class="formula">x̄ = Σxᵢ/n &nbsp;·&nbsp; s² = Σ(xᵢ − x̄)²/(n − 1) (sample) &nbsp;·&nbsp; σ² = Σ(xᵢ − μ)²/N (population) &nbsp;·&nbsp; median at position (n + 1)/2</div>
        <div class="formula" style="font-size:1rem">Q1 at (n + 1)/4, Q3 at 3(n + 1)/4 &nbsp;·&nbsp; IQR = Q3 − Q1 &nbsp;·&nbsp; five-number summary: min, Q1, median, Q3, max &nbsp;·&nbsp; skewness g₁ = m₃/m₂^{3/2}</div>`,
      diagram: {
        w: 1100, h: 240, title: 'Choosing descriptive methods by data type', desc: 'Nominal data allows frequencies and the mode, shown with bar or pie charts. Ordinal data adds the median and cumulative frequencies, shown with bar and step charts. Metric data allows the mean, variance, standard deviation, quartiles and the five-number summary, shown with histograms and box plots.',
        nodes: [['t', 20, 90, 150, 64, 'Data type?', 'classify first', 'slate'], ['nom', 230, 10, 220, 60, 'Nominal', 'frequency, mode', 'blue'], ['ord', 230, 90, 220, 60, 'Ordinal', '+ median, cumulative', 'purple'], ['met', 230, 170, 220, 60, 'Metric', '+ mean, SD, quartiles', 'green'], ['bar', 520, 10, 230, 60, 'Bar / pie chart', 'counts per label', 'blue'], ['step', 520, 90, 230, 60, 'Bar + step chart', 'cumulative share', 'purple'], ['hist', 520, 170, 230, 60, 'Histogram + box plot', 'shape, outliers', 'green'], ['sum', 820, 90, 220, 64, 'Summary', 'centre · spread · shape', 'amber']],
        edges: [['t', 'nom', ''], ['t', 'ord', ''], ['t', 'met', ''], ['nom', 'bar', ''], ['ord', 'step', ''], ['met', 'hist', ''], ['bar', 'sum', ''], ['step', 'sum', ''], ['hist', 'sum', '']]
      },
      legend: [['blue', 'Categories'], ['purple', 'Ordered categories'], ['green', 'Numbers']]
    },
    D: {
      intro: 'Step through a full description of a metric sample: sort, median, quartiles and box plot, mean and variance (with every deviation), grouped frequency table and histogram, then shape. <b>Click the axis</b> to add a value — drop a huge one and watch the mean chase it while the median barely moves. The ordinal dataset shows the categorical version: frequencies, cumulative share, mode and median category.',
      whatif: 'Add a value of 300 to “Commute times”: the mean jumps, SD balloons, the median moves one half-step, and the box plot marks it as an outlier. Change the number of histogram bins — too few hides shape, too many shows noise.',
      reality: 'Quartiles use the (n + 1)p position rule. Box-plot whiskers reach the furthest values inside the 1.5·IQR fences; points beyond are drawn individually as outliers.'
    },
    E: [
      ['Identify the data type', 'Nominal, ordinal, discrete or continuous.', 'Decides valid summaries.', 'Analyst', 'Attribute', 'Type', 'Sort.'],
      ['Sort and find the median', 'Order the values; median at position (n + 1)/2.', 'Robust centre.', 'Analyst', 'Values', 'Median', 'Quartiles.'],
      ['Quartiles and box plot', 'Q1, Q3, IQR, fences; five-number summary.', 'Robust spread and outliers.', 'Analyst', 'Sorted values', 'Box plot', 'Mean.'],
      ['Mean, variance, SD', 'Sum of squared deviations ÷ (n − 1).', 'Classic centre and spread.', 'Analyst', 'Values', 'x̄, s', 'Group.'],
      ['Frequency table and histogram', 'Equal-width bins; counts, relative and cumulative.', 'See the distribution.', 'Analyst', 'Values', 'Table, histogram', 'Shape.'],
      ['Describe the shape', 'Symmetric or skewed; mean vs median; outliers.', 'Choose later methods.', 'Analyst', 'All summaries', 'Description', 'Report.']
    ],
    F: [
      { term: 'Measures of central tendency', alias: ['mean', 'median', 'mode', 'average', 'central tendency', 'arithmetic mean'], def: 'Mean: Σx/n. Median: middle value of sorted data. Mode: most frequent value.', purpose: 'A single “typical” value.', how: 'Pick by type and skew.', example: 'Commute: median 32, mean 40.', related: 'Skewness', deep: '<p>In right-skewed data, mode < median < mean (roughly).</p>' },
      { term: 'Measures of spread', alias: ['range', 'variance', 'standard deviation', 'sd', 'spread', 'dispersion', 'sample variance', 'population variance'], def: 'Range: max − min. Variance: mean squared deviation (÷ n − 1 for samples). SD: √variance.', purpose: 'How much values differ.', how: 'Sum squared deviations.', example: 'Heights SD ≈ 7.7 cm.', related: 'IQR', deep: '<p>Dividing by n − 1 (Bessel’s correction) makes s² an unbiased estimate of σ².</p>' },
      { term: 'Quartiles and the five-number summary', alias: ['quartile', 'quartiles', 'percentile', 'iqr', 'interquartile range', 'five number summary', 'q1', 'q3'], def: 'Q1, Q2 (median), Q3 cut the sorted data into quarters; five-number summary = min, Q1, median, Q3, max.', purpose: 'Robust spread and shape.', how: 'Positions (n + 1)/4, (n + 1)/2, 3(n + 1)/4.', example: 'IQR = Q3 − Q1.', related: 'Box plot', deep: '<p>The p-th percentile is at position (n + 1)p.</p>' },
      { term: 'Box plot', alias: ['box plot', 'boxplot', 'box and whisker', 'whisker', 'outliers'], def: 'A box from Q1 to Q3 with a median line, whiskers to the furthest non-outlier values, and outliers as points.', purpose: 'Compare distributions at a glance.', how: 'Fences Q1 − 1.5·IQR, Q3 + 1.5·IQR.', example: 'Commute: 120 min is an outlier.', related: 'Quartiles', deep: '<p>Side-by-side box plots compare groups quickly.</p>' },
      { term: 'Frequency tables and histograms', alias: ['frequency', 'relative frequency', 'normalized frequency', 'cumulative frequency', 'histogram', 'cumulative histogram', 'grouped data', 'bin'], def: 'Counts per value or interval, as proportions (normalised) and running totals (cumulative); a histogram plots grouped counts as touching bars.', purpose: 'See the whole distribution.', how: 'Equal-width bins.', example: 'Heights in 5 cm bins.', related: 'Bar chart', deep: '<p>Bin width changes the picture; try several.</p>' },
      { term: 'Skewness', alias: ['skewness', 'skew', 'symmetric', 'right skewed', 'left skewed', 'positively skewed', 'negatively skewed'], def: 'Asymmetry of a distribution: right (positive) skew has a long right tail; left (negative) a long left tail.', purpose: 'Decide mean vs median and transformations.', how: 'g₁ = m₃/m₂^{3/2} or 3(x̄ − median)/s.', example: 'Commute is right-skewed.', related: 'Mean vs median', deep: '<p>Income, house prices and waiting times are usually right-skewed.</p>' },
      { term: 'Summaries by data type', alias: ['nominal', 'ordinal', 'categorical', 'metric', 'pie chart', 'bar chart', 'step chart', 'tag cloud'], def: 'Nominal: frequencies, mode. Ordinal: + median, cumulative. Metric: + mean, SD, quartiles.', purpose: 'Avoid meaningless statistics.', how: 'Classify first.', example: 'The mean of “Never/Rarely/…” is not defined.', related: 'Sampling', deep: '<p>Coding ordinal labels 1–5 and averaging them is common but treats gaps as equal.</p>' }
    ],
    G: function () {
      const D = VCS.desc, v = D.parse(D.presets.commute.text), st = D.stats(v), ft = D.freqTable(v, 6), f = x => String(D.r(x)).replace('-', '−');
      return {
        intro: `Commute times (minutes) of 25 students: ${v.join(', ')}.`,
        steps: [
          ['Median', `<div class="calc">position (25 + 1)/2 = ${st.medPos} → median = <span class="hl">${f(st.median)}</span>\nmodes: ${st.modes.join(', ')} (×${st.modeCount})</div>`],
          ['Quartiles', `<div class="calc">Q1 at position ${st.q1Pos} → ${f(st.q1)}\nQ3 at position ${st.q3Pos} → ${f(st.q3)}\nIQR = ${f(st.iqr)}; fences ${f(st.fence[0])} and ${f(st.fence[1])}</div>`],
          ['Five-number summary', `<div class="calc">${st.min}, ${f(st.q1)}, ${f(st.median)}, ${f(st.q3)}, ${st.max}\noutliers: ${st.outliers.join(', ') || 'none'}</div>`],
          ['Mean and spread', `<div class="calc">x̄ = ${st.sum}/25 = ${f(st.mean)}\nΣ(x − x̄)² = ${f(st.ss)}\ns² = ${f(st.ss)}/24 = ${f(st.varS)}, s = ${f(st.sdS)}\nrange = ${st.max} − ${st.min} = ${st.range}</div>`],
          ['Grouped frequency (6 bins)', `<div class="calc">${ft.rows.map(rw => `${f(rw.a)}–${f(rw.b)}: ${rw.f} (${f(rw.rel * 100)}%, cum ${rw.cum})`).join('\n')}</div>`]
        ],
        result: `<p>Median ${f(st.median)} min, mean ${f(st.mean)} min, IQR ${f(st.iqr)} min, SD ${f(st.sdS)} min; skewness ${f(st.skew)} — ${D.shape(st)}.</p>`,
        interpret: 'The mean is pulled above the median by a few very long commutes (the right tail), so the median is the better “typical” value and the IQR the better spread. Report both pairs, and show the box plot so the outliers are visible.',
        tryit: ['Find the median and range of 7, 3, 9, 4, 12, 8.', '<p>Sorted 3, 4, 7, 8, 9, 12 → median (7 + 8)/2 = <b>7.5</b>; range 12 − 3 = <b>9</b>.</p>']
      };
    },
    H: {
      tables: [
        { title: 'Valid summaries by type', head: ['Summary', 'Nominal', 'Ordinal', 'Metric'], rows: [['Frequency / normalised', '✔', '✔', '✔ (grouped)'], ['Cumulative frequency', '✘', '✔', '✔'], ['Mode', '✔', '✔', '✔'], ['Median', '✘', '✔', '✔'], ['Mean, SD', '✘', '✘', '✔'], ['Five-number summary', '✘', '(✔)', '✔']] },
        { title: 'Charts', head: ['Chart', 'Use for', 'Avoid when'], rows: [['Pie', 'Few nominal labels', 'Many labels'], ['Bar / clustered / stacked', 'Categories, comparisons', '—'], ['Step (cumulative)', 'Ordinal shares, median', 'Nominal'], ['Histogram', 'Metric distribution', 'Categories'], ['Box plot', 'Comparing groups, outliers', 'Very small n']] }
      ],
      choose: { options: ['Mean ± SD', 'Median & IQR', 'Mode'], questions: [['House prices in a city (long right tail)?', [1, 3, 0], [0, 1, 0], 'Robust.'], ['Heights of adults (symmetric)?', [3, 2, 0], [1, 0, 0], 'Mean and SD summarise a symmetric distribution well.'], ['Favourite programming language?', [0, 0, 3], [0, 0, 1], 'Nominal.']] }
    },
    I: {
      adv: [['Fast insight', 'A few numbers.'], ['Finds errors', 'Outliers and impossible values.'], ['Guides modelling', 'Shape decides methods.'], ['Communicates', 'Anyone can read a box plot.']],
      dis: [['Loses detail', 'A summary hides structure.'], ['Mean is fragile', 'Outliers distort.'], ['Bin choice', 'Histograms can mislead.']],
      lim: [['Descriptive only', 'No inference about populations.'], ['Same stats, different data', 'Always plot (Anscombe).'], ['Quartile conventions', 'Tools differ.']],
      apps: [['Reports', 'KPIs and summaries.'], ['Data cleaning', 'Outlier checks.'], ['Quality control', 'Process spread.'], ['Research', 'Results tables.']]
    },
    J: {
      defs: [['Median', `The ${kw('middle value')} of the sorted data.`], ['Interquartile range', `${kw('Q3 − Q1')}: the spread of the middle 50%.`], ['Five-number summary', `${kw('Min, Q1, median, Q3, max')}.`]],
      two: [['Why divide by n − 1 for a sample variance?', `<p>It makes s² an ${kw('unbiased')} estimate of σ².</p>`], ['Which centre for nominal data?', `<p>The ${kw('mode')}.</p>`], ['What does a long right tail do to the mean?', `<p>Pulls it ${kw('above the median')}.</p>`]],
      five: [['Compute the five-number summary and draw a box plot for the commute data.', '<p>Section G.</p>'], ['Compare mean/SD with median/IQR.', '<p>Robustness to outliers and skew; use by data type.</p>']],
      ten: [['Describe a dataset fully: type, centre, spread, shape, frequency table and charts, with interpretation.', '<p>All steps of section E with numbers and charts.</p>']],
      numerical: [['Values 4, 7, 7, 9, 13. Sample variance?', '<div class="calc">x̄ = 8; Σ(x − 8)² = 16 + 1 + 1 + 1 + 25 = 44; s² = 44/4 = <span class="hl">11</span></div>'], ['n = 19. Position of Q3?', '<div class="calc">3·20/4 = <span class="hl">15</span></div>']],
      marks: '<ul class="mb-0"><li>Correct ordering/positions: 2.</li><li>Calculations: 4.</li><li>Chart: 2.</li><li>Interpretation: 2.</li></ul>',
      keywords: ['mean', 'median', 'mode', 'variance', 'standard deviation', 'quartile', 'IQR', 'five-number summary', 'box plot', 'histogram', 'skewness', 'frequency']
    },
    K: [
      { t: 'num', q: 'Median of 3, 8, 1, 9, 5?', a: 5, tol: 0, why: 'Sorted 1, 3, 5, 8, 9.' },
      { t: 'num', q: 'Mean of 2, 4, 6, 8?', a: 5, tol: 0, why: '20/4.' },
      { t: 'num', q: 'Sample variance of 2, 4, 6?', a: 4, tol: 0.001, why: 'Σ(x − 4)² = 8, ÷2.' },
      { t: 'num', q: 'Q1 = 18, Q3 = 30. IQR?', a: 12, tol: 0, why: 'Q3 − Q1.' },
      { t: 'mcq', q: 'Which measure is most affected by one extreme value?', o: ['Median', 'Mode', 'Mean', 'IQR'], a: 2, why: 'Uses every value’s size.', no: ['Robust.', 'Unaffected.', null, 'Robust.'] },
      { t: 'tf', q: 'True or false: in a right-skewed distribution the mean is usually greater than the median.', a: true, why: 'The tail pulls the mean.' },
      { t: 'mcq', q: 'The median of an ordinal variable is found using…', o: ['The mean of the codes', 'The cumulative frequency reaching 50%', 'The most frequent label', 'The range'], a: 1, why: 'Middle position.', no: ['Not valid.', null, 'That is the mode.', 'Not a centre.'] },
      { t: 'fill', q: 'The five-number summary is min, Q1, ____, Q3, max.', a: ['median'], why: 'Definition.' },
      { t: 'scn', q: 'You must report a “typical” household income for a town with a few billionaires. Which?', o: ['Mean', 'Median', 'Range', 'Maximum'], a: 1, why: 'Robust to the extreme tail.', no: ['Inflated.', null, 'Spread.', 'Extreme.'] },
      { t: 'order', q: 'Order the box-plot construction.', o: ['Sort the data', 'Find the median', 'Find Q1 and Q3', 'Compute IQR and fences', 'Draw whiskers and outliers'], why: 'Procedure.' },
      { t: 'match', q: 'Match chart to data.', o: [['Histogram', 'Continuous values'], ['Pie chart', 'Few nominal labels'], ['Step chart', 'Cumulative ordinal share'], ['Box plot', 'Comparing distributions']], why: 'Section H.' }
    ],
    L: { scenario: 'Your manager asks why the “average delivery time” in the report looks worse than what customers say.', model: '<p>“Most deliveries take about 2 days — that’s the <b>median</b>. But a handful of parcels got stuck for weeks, and the <b>mean</b> adds up every day of those delays, so it’s pulled up to 4 days. The distribution is <b>right-skewed</b>. For ‘what does a typical customer experience?’ the median and the IQR are the honest numbers; the box plot shows the stuck parcels as separate outliers we can investigate.”</p>', checklist: ['Median', 'Mean', 'Skew', 'IQR', 'Box plot', 'Outliers'] },
    M: {
      myths: [['Average always means the mean.', 'Median and mode are averages too.', ''], ['SD and IQR measure the same thing.', 'Both measure spread; IQR is robust.', ''], ['A histogram is a bar chart.', 'Histogram bars touch and represent intervals.', ''], ['More decimal places = more accurate.', 'Report sensible precision.', ''], ['Identical statistics mean identical data.', 'Plot it (Anscombe’s quartet).', '']],
      sheet: { def: 'Descriptive statistics summarise data by centre, spread and shape, numerically and visually.', flow: 'Type → sort → median/quartiles → mean/SD → frequency/histogram → shape', points: ['Median at (n + 1)/2.', 'IQR = Q3 − Q1.', 's² ÷ (n − 1).', 'Fences 1.5·IQR.', 'Skew: mean vs median.'], keywords: ['mean', 'median', 'IQR', 'box plot', 'histogram'], formula: 's² = Σ(x − x̄)²/(n − 1)' }
    }
  });
})();
