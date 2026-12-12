/* VisualCS content — Exploratory analysis: association, Pearson and Spearman correlation, Cohen's kappa (sections A–M). Simulation: js/viz/correlation.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const mean = a => a.reduce((s, x) => s + x, 0) / a.length;
  /** Pearson's r with every intermediate quantity (population SDs and covariance, as in the 1/n definition). */
  function pearson(x, y) {
    const n = x.length, mx = mean(x), my = mean(y), dx = x.map(v => v - mx), dy = y.map(v => v - my);
    const sxy = dx.reduce((s, d, i) => s + d * dy[i], 0), sxx = dx.reduce((s, d) => s + d * d, 0), syy = dy.reduce((s, d) => s + d * d, 0);
    const cov = sxy / n, sx = Math.sqrt(sxx / n), sy = Math.sqrt(syy / n);
    return { n, mx, my, dx, dy, prod: dx.map((d, i) => d * dy[i]), sxy, sxx, syy, cov, sx, sy, r: sx && sy ? cov / (sx * sy) : 0 };
  }
  /** Average ranks (1 = smallest), ties share the mean of their positions. */
  function ranks(a) {
    const idx = a.map((v, i) => [v, i]).sort((p, q) => p[0] - q[0]), r = new Array(a.length);
    for (let i = 0; i < idx.length;) { let j = i; while (j + 1 < idx.length && idx[j + 1][0] === idx[i][0]) j++; const avg = (i + j) / 2 + 1; for (let k = i; k <= j; k++) r[idx[k][1]] = avg; i = j + 1; }
    return r;
  }
  /** Spearman: the d² shortcut and the exact value (Pearson on ranks, correct with ties). */
  function spearman(x, y) {
    const rx = ranks(x), ry = ranks(y), d = rx.map((v, i) => v - ry[i]), d2 = d.reduce((s, v) => s + v * v, 0), n = x.length;
    return { rx, ry, d, d2, n, shortcut: 1 - 6 * d2 / (n * (n * n - 1)), exact: pearson(rx, ry).r, ties: new Set(x).size < n || new Set(y).size < n };
  }
  /** Least-squares line, for drawing. */
  function fitLine(x, y) { const p = pearson(x, y), b = p.sxx ? p.sxy / p.sxx : 0; return { b, a: p.my - b * p.mx }; }
  /** Cohen's kappa for a k × k table of counts (rows = rater A, columns = rater B). */
  function kappa(T) {
    const k = T.length, n = T.flat().reduce((s, v) => s + v, 0), row = T.map(r => r.reduce((s, v) => s + v, 0)), col = T[0].map((_, j) => T.reduce((s, r) => s + r[j], 0));
    const agree = T.reduce((s, r, i) => s + r[i], 0), exp = row.map((rv, i) => rv * col[i] / n), eAgree = exp.reduce((s, v) => s + v, 0);
    const po = agree / n, pe = eAgree / n, kap = pe === 1 ? 1 : (po - pe) / (1 - pe);
    return { k, n, row, col, agree, exp, eAgree, po, pe, kappa: kap, strength: strength(kap) };
  }
  const strength = k => (k <= 0.2 ? 'poor' : k <= 0.4 ? 'fair' : k <= 0.6 ? 'moderate' : k <= 0.8 ? 'good' : 'very good');
  const verbal = r => { const a = Math.abs(r); return (a < 0.1 ? 'no' : a < 0.3 ? 'weak' : a < 0.7 ? 'moderate' : a < 0.9 ? 'strong' : 'very strong') + (a < 0.1 ? '' : r > 0 ? ' positive' : ' negative'); };
  const presets = {
    cars: { name: 'Car weight vs km per litre', xl: 'weight (tonnes)', yl: 'km per litre', pts: [[0.9, 19.5], [1.0, 18.2], [1.1, 17.6], [1.2, 15.1], [1.3, 15.8], [1.4, 13.4], [1.5, 13.9], [1.6, 11.8], [1.8, 11.2], [2.0, 9.1], [2.2, 8.7]] },
    curve: { name: 'Perfect curve, r ≈ 0', xl: 'x', yl: 'y', pts: [[1, 16], [2, 9], [3, 4], [4, 1], [5, 0], [6, 1], [7, 4], [8, 9], [9, 16]] },
    outlier: { name: 'One outlier', xl: 'x', yl: 'y', pts: [[2, 5], [3, 3], [4, 6], [5, 4], [6, 5], [3, 6], [5, 3], [4, 4], [6, 6], [2, 4], [18, 20]] },
    mono: { name: 'Monotonic, not linear', xl: 'hours practised', yl: 'skill score', pts: [[1, 2], [2, 2.6], [3, 3.5], [4, 4.8], [5, 6.5], [6, 9], [7, 12.5], [8, 17], [9, 24], [10, 33]] },
    ranks: { name: 'Small rank example', xl: 'study hours', yl: 'quiz score', pts: [[2, 52], [5, 61], [1, 48], [8, 70], [4, 66], [6, 58], [7, 81], [3, 55]] }
  };
  const kpresets = {
    yesno: { name: 'Two screeners (yes/no)', labels: ['Yes', 'No'], T: [[7, 2], [1, 10]] },
    grades: { name: 'Two markers (A/B/C)', labels: ['A', 'B', 'C'], T: [[9, 3, 0], [2, 11, 3], [0, 2, 10]] },
    chance: { name: 'Agreement by chance', labels: ['Yes', 'No'], T: [[9, 9], [1, 1]] }
  };
  VCS.corr = { mean, pearson, ranks, spearman, fitLine, kappa, strength, verbal, presets, kpresets };

  VCS.defineTopic('correlation', {
    tagline: 'Exploratory analysis asks how variables <b>relate</b>. Plot them, then quantify: <b>Pearson’s r</b> for linear trends, <b>Spearman’s ρ</b> for monotonic ones, and <b>Cohen’s κ</b> for how far two raters agree beyond chance. And remember: correlation is not causation.',
    A: {
      what: 'Association: do changes in X coincide with changes in Y? For metric data use scatter plots, for categories contingency tables. Correlation quantifies the association: Pearson’s r = cov(X, Y)/(σₓσᵧ) measures linear association (−1 to 1); Spearman’s rank correlation ρₛ applies Pearson to the ranks and detects any monotonic trend. Agreement asks whether two raters give the same label; Cohen’s kappa corrects the observed agreement for the agreement expected by chance.',
      why: 'Relationships drive models: they suggest predictors, expose redundant attributes and reveal data problems. But summary numbers can hide curves and outliers, so the plot always comes first.',
      problem: 'Detect and measure how strongly two variables move together, using a method that matches their types and shape.',
      where: 'Feature selection, redundancy checks in data integration, finance (asset co-movement), medicine (rater agreement), surveys (ordinal ratings), quality control.',
      happens: 'Plot → compute means → deviations → covariance → standard deviations → r. For Spearman: rank each variable → differences d → ρₛ = 1 − 6Σd²/(n(n² − 1)). For kappa: observed agreement pₒ → expected agreement pₑ from row and column totals → κ = (pₒ − pₑ)/(1 − pₑ).',
      model: '<b>Dancing partners:</b> r measures how often both step the same direction at the same time (and by proportional amounts); ρₛ only cares that whenever one moves forward, the other does too; κ asks whether two judges agree more often than coin-flipping would.',
      outcomes: ['Describe positive, negative and no association from a scatter plot.', 'Compute Pearson’s r step by step and interpret its size and sign.', 'Compute Spearman’s ρₛ with ranks (and handle ties).', 'Explain why r fails for curves and outliers.', 'Compute Cohen’s kappa and interpret its strength.']
    },
    B: {
      title: 'Heavier cars, fewer kilometres',
      story: 'Plot eleven cars: weight on the x-axis, kilometres per litre on the y-axis. The cloud slopes down — heavier cars travel less per litre. Pearson’s r ≈ −0.98 says the downward trend is almost perfectly straight. A second dataset — practice hours and skill — curves upward; r is high but Spearman is exactly 1 because more practice <i>always</i> meant more skill. A third looks like a U: r ≈ 0, yet y is perfectly determined by x. The lesson: compute, but look first.',
      life: [['🚗', 'One car', 'One (x, y) point.'], ['↘️', 'Downward cloud', 'Negative association.'], ['📏', 'How straight the cloud is', '|r|.'], ['🏅', 'Order of finishers', 'Ranks for Spearman.'], ['👩‍⚕️👨‍⚕️', 'Two doctors diagnosing', 'Raters for kappa.']],
      tech: [['Covariance', 'Average product of deviations', ''], ['Pearson r', 'cov/(σₓσᵧ)', 'Linear.'], ['Spearman ρₛ', 'Pearson on ranks', 'Monotonic.'], ['Kappa κ', '(pₒ − pₑ)/(1 − pₑ)', 'Chance-corrected.']],
      map: [['Straight cloud', 'High |r|', ''], ['Curved but always rising', 'ρₛ = 1, r < 1', ''], ['U-shape', 'r ≈ 0 but strong relation', ''], ['One extreme car', 'Can create or destroy r', '']],
      reality: 'Ice-cream sales and drownings are correlated because both rise in summer. A third variable (a confounder) can create correlation without causation.'
    },
    C: {
      intro: 'Which measure for which pair of attributes, and the formulas.',
      math: `<div class="formula">r = cov(X, Y)/(σₓσᵧ) = Σ(xᵢ − x̄)(yᵢ − ȳ) / √(Σ(xᵢ − x̄)² · Σ(yᵢ − ȳ)²) &nbsp;·&nbsp; −1 ≤ r ≤ 1</div>
        <div class="formula" style="font-size:1rem">Spearman ρₛ = 1 − 6Σdᵢ²/(n(n² − 1)) (no ties; otherwise Pearson on ranks) &nbsp;&nbsp; Cohen κ = (pₒ − pₑ)/(1 − pₑ), pₑ = Σ rowᵢ·colᵢ/n²</div>`,
      diagram: {
        w: 1100, h: 240, title: 'Choosing an association measure', desc: 'For two metric variables use a scatter plot with Pearson correlation for linear trends or Spearman for monotonic trends. For two ordinal variables use Spearman or Kendall rank correlation. For two nominal variables use a contingency table and the chi-squared test. For agreement between raters on the same nominal scale, use Cohen kappa.',
        nodes: [['q', 20, 90, 150, 64, 'Two attributes', 'what types?', 'slate'], ['mm', 230, 10, 220, 56, 'Metric × metric', 'scatter plot', 'blue'], ['oo', 230, 80, 220, 56, 'Ordinal × ordinal', 'ranks', 'purple'], ['nn', 230, 150, 220, 56, 'Nominal × nominal', 'contingency table', 'amber'], ['p', 520, 10, 240, 56, 'Pearson r / Spearman ρₛ', 'linear / monotonic', 'blue'], ['s', 520, 80, 240, 56, 'Spearman / Kendall', 'monotonic', 'purple'], ['c', 520, 150, 240, 56, 'χ² test · Cohen κ', 'association · agreement', 'amber'], ['w', 830, 80, 220, 64, 'Interpret', 'size, sign, not causation', 'green']],
        edges: [['q', 'mm', ''], ['q', 'oo', ''], ['q', 'nn', ''], ['mm', 'p', ''], ['oo', 's', ''], ['nn', 'c', ''], ['p', 'w', ''], ['s', 'w', ''], ['c', 'w', '']]
      },
      legend: [['blue', 'Metric'], ['purple', 'Ordinal'], ['amber', 'Nominal']]
    },
    D: {
      intro: '<b>Correlation</b>: drag any point (or click empty space to add one, double-click to delete). The frames build r from the deviations — points in green quadrants push r up, red ones push it down — then rank both variables for Spearman. <b>Agreement</b>: two raters’ contingency table; step through observed agreement, expected agreement and kappa. Edit any cell.',
      whatif: 'On “Perfect curve”, r ≈ 0 even though y is a function of x. On “One outlier”, drag the far point into the cloud and watch r collapse. On “Monotonic, not linear”, Spearman stays at 1 while r is lower. In “Agreement by chance”, 50% raw agreement gives κ = 0.',
      reality: 'Pearson here uses the 1/n definition of covariance and SD (the n cancels, so r is identical with 1/(n − 1)). Spearman’s shortcut formula is exact only without ties; the simulation shows both.'
    },
    E: [
      ['Plot the data', 'Scatter plot (metric) or contingency table (categorical).', 'See shape, outliers, clusters.', 'Analyst', 'Two attributes', 'Picture', 'Centre.'],
      ['Centre: deviations from the means', 'xᵢ − x̄ and yᵢ − ȳ; quadrants around (x̄, ȳ).', 'Same-sign deviations mean co-movement.', 'Analyst', 'Data', 'Deviations', 'Covariance.'],
      ['Covariance and r', 'Average the products; divide by σₓσᵧ.', 'Unit-free, −1…1.', 'Analyst', 'Deviations', 'r', 'Ranks.'],
      ['Rank for Spearman', 'Rank each variable (ties averaged); differences d.', 'Monotonic, robust.', 'Analyst', 'Data', 'Ranks', 'ρₛ.'],
      ['Agreement: kappa', 'pₒ from the diagonal, pₑ from margins, κ.', 'Removes chance agreement.', 'Analyst', 'Table', 'κ', 'Interpret.'],
      ['Interpret carefully', 'Size, sign, linear vs monotonic; never causation by itself.', 'Avoid wrong conclusions.', 'Analyst', 'Coefficients', 'Statement', 'Report.']
    ],
    F: [
      { term: 'Association and scatter plots', alias: ['association', 'scatter plot', 'scatterplot', 'pair plot', 'positive association', 'negative association', 'contingency table', 'cross tab'], def: 'Two variables are associated if changes in one coincide with changes in the other; scatter plots show metric pairs, contingency tables categorical pairs.', purpose: 'First look at relationships.', how: 'Plot X vs Y; cross-tabulate categories.', example: 'Heavier cars ↔ lower km/l.', related: 'Correlation', deep: '<p>Marker size, shape and colour can show extra attributes; pair plots show all pairs at once.</p>' },
      { term: 'Covariance', alias: ['covariance', 'cov'], def: 'Average product of deviations from the means.', purpose: 'Sign of co-movement.', how: 'Σ(x − x̄)(y − ȳ)/n.', example: 'Negative for the car data.', related: 'Pearson', deep: '<p>Its size depends on units, so it is standardised into r.</p>' },
      { term: 'Pearson correlation', alias: ['pearson', 'pearson correlation', 'correlation coefficient', 'r', 'linear correlation', 'product moment'], def: 'r = cov(X, Y)/(σₓσᵧ), between −1 and 1; measures linear association.', purpose: 'Strength and direction of a straight-line trend.', how: 'Means → deviations → covariance → SDs.', example: 'Cars: r ≈ −0.98.', related: 'Regression', deep: '<p>Fails for non-linear relations and is sensitive to outliers; r² is the share of variance explained by a linear fit.</p>' },
      { term: 'Spearman rank correlation', alias: ['spearman', 'rank correlation', 'spearman rho', 'monotonic', 'ranks', 'kendall'], def: 'Pearson’s r applied to ranks; with no ties ρₛ = 1 − 6Σd²/(n(n² − 1)).', purpose: 'Monotonic trends; ordinal data; robustness.', how: 'Rank, differences, formula.', example: 'Practice vs skill: ρₛ = 1.', related: 'Pearson', deep: '<p>Kendall’s τ is another rank measure based on concordant and discordant pairs.</p>' },
      { term: 'Correlation vs causation', alias: ['causation', 'confounder', 'confounding', 'spurious correlation'], def: 'A correlation does not show that X causes Y; a third variable or chance may explain it.', purpose: 'Avoid false conclusions.', how: 'Experiments, controls, domain knowledge.', example: 'Ice cream and drownings (summer).', related: 'Hypothesis testing', deep: '<p>Randomised experiments break confounding.</p>' },
      { term: 'Cohen’s kappa', alias: ['kappa', 'cohen kappa', 'cohens kappa', 'agreement', 'inter rater', 'inter-rater reliability', 'chance agreement'], def: 'κ = (pₒ − pₑ)/(1 − pₑ): agreement between two raters beyond what chance would give.', purpose: 'Reliability of labels and diagnoses.', how: 'Diagonal for pₒ; row × column totals for pₑ.', example: '70% raw, 50% by chance → κ = 0.4.', related: 'Contingency table', deep: '<p>Strength: ≤ .20 poor, .21–.40 fair, .41–.60 moderate, .61–.80 good, .81–1 very good. More raters: Fleiss’ kappa; ordinal: weighted kappa; metric: ICC.</p>' }
    ],
    G: function () {
      const Cr = VCS.corr, P = Cr.presets.ranks.pts, x = P.map(p => p[0]), y = P.map(p => p[1]), p = Cr.pearson(x, y), s = Cr.spearman(x, y), K = Cr.kappa(Cr.kpresets.yesno.T);
      const f = v => String(Math.round(v * 1000) / 1000).replace('-', '−');
      return {
        intro: `Eight students: study hours x = ${x.join(', ')} and quiz scores y = ${y.join(', ')}. Then two screeners labelling 20 cases.`,
        steps: [
          ['Means and deviations', `<div class="calc">x̄ = ${f(p.mx)}, ȳ = ${f(p.my)}\nΣ(x − x̄)(y − ȳ) = ${f(p.sxy)}\nΣ(x − x̄)² = ${f(p.sxx)}, Σ(y − ȳ)² = ${f(p.syy)}</div>`],
          ['Pearson r', `<div class="calc">r = ${f(p.sxy)} / √(${f(p.sxx)} × ${f(p.syy)}) = <span class="hl">${f(p.r)}</span></div>`],
          ['Ranks and d²', `<div class="calc">rank x: ${s.rx.join(' ')}\nrank y: ${s.ry.join(' ')}\nd: ${s.d.map(f).join(' ')}\nΣd² = ${s.d2}</div>`],
          ['Spearman', `<div class="calc">ρₛ = 1 − 6·${s.d2}/(8·63) = <span class="hl">${f(s.shortcut)}</span></div>`],
          ['Cohen’s kappa (Yes/No screeners)', `<div class="calc">pₒ = (${K.agree})/${K.n} = ${f(K.po)}\npₑ = (${K.row[0]}·${K.col[0]} + ${K.row[1]}·${K.col[1]})/${K.n}² = ${f(K.pe)}\nκ = (${f(K.po)} − ${f(K.pe)})/(1 − ${f(K.pe)}) = <span class="hl">${f(K.kappa)}</span> (${K.strength})</div>`]
        ],
        result: `<p>r = <b>${f(p.r)}</b> (${Cr.verbal(p.r)}), ρₛ = <b>${f(s.shortcut)}</b>; the screeners agree on ${Math.round(K.po * 100)}% of cases, κ = <b>${f(K.kappa)}</b> after removing chance agreement.</p>`,
        interpret: 'Both coefficients show a strong positive relationship: more study hours go with higher scores. Kappa is lower than the raw agreement because some agreement would happen even if the screeners guessed according to their own yes/no rates.',
        tryit: ['Ranks differ by d = 1, −1, 0, 2, −2 for n = 5. Spearman?', '<p>Σd² = 10 → 1 − 60/(5·24) = <b>0.5</b>.</p>']
      };
    },
    H: {
      tables: [
        { title: 'Pearson vs Spearman', head: ['', 'Pearson r', 'Spearman ρₛ'], rows: [['Detects', 'Linear trends', 'Monotonic trends'], ['Data', 'Metric', 'Ordinal or metric'], ['Outliers', 'Sensitive', 'Robust'], ['Assumptions', 'Roughly normal, linear', 'Distribution-free'], ['Computed on', 'Values', 'Ranks']] },
        { title: 'Which measure for which pair', head: ['Pair of types', 'Method', 'Example'], rows: [['Metric × metric', 'Pearson / Spearman / mutual information', 'Height vs weight'], ['Nominal × metric', 'ANOVA', 'Blood type vs cholesterol'], ['Binary × metric', 'Point-biserial', 'Smoker vs blood pressure'], ['Ordinal × ordinal', 'Spearman / Kendall', 'Two 1–5 ratings'], ['Nominal × nominal', 'χ² test', 'Gender vs product choice'], ['Two raters, same labels', 'Cohen κ', 'Two doctors']] }
      ],
      choose: { options: ['Pearson', 'Spearman', 'Cohen κ'], questions: [['Two 1–5 satisfaction ratings from the same customers?', [0, 3, 1], [0, 1, 0], 'Ordinal × ordinal.'], ['Do two radiologists give the same diagnosis?', [0, 0, 3], [0, 0, 1], 'Agreement.'], ['Height and weight, roughly linear, no outliers?', [3, 2, 0], [1, 0, 0], 'Linear metric.']] }
    },
    I: {
      adv: [['Single number', 'Easy comparison.'], ['Unit-free', 'Scale-independent.'], ['Rank version', 'Robust, monotonic.'], ['Kappa', 'Honest agreement.']],
      dis: [['Pearson linear only', 'Misses curves.'], ['Outliers', 'Distort r.'], ['Not causation', 'Confounders.']],
      lim: [['Restricted range', 'Weakens r.'], ['Aggregated data', 'Can inflate r.'], ['Kappa paradox', 'Skewed margins lower κ.']],
      apps: [['Feature selection', 'Drop redundant attributes.'], ['Finance', 'Diversification.'], ['Medicine', 'Rater reliability.'], ['Surveys', 'Ordinal ratings.']]
    },
    J: {
      defs: [['Pearson correlation', `${kw('cov(X, Y)/(σₓσᵧ)')}, measures linear association.`], ['Spearman correlation', `Pearson correlation of the ${kw('ranks')}; detects monotonic trends.`], ['Cohen’s kappa', `${kw('Chance-corrected')} agreement between two raters.`]],
      two: [['What does r = 0 mean?', `<p>No ${kw('linear')} relationship — there may still be a curved one.</p>`], ['When prefer Spearman?', `<p>${kw('Ordinal')} data, ${kw('monotonic')} non-linear trends, or outliers.</p>`], ['Why is kappa below raw agreement?', `<p>It subtracts ${kw('expected chance agreement')}.</p>`]],
      five: [['Compute Pearson and Spearman for the study-hours data.', '<p>Section G.</p>'], ['Explain three ways Pearson’s r can mislead.', '<p>Curves, outliers, confounders (and restricted range).</p>']],
      ten: [['Discuss exploratory analysis of relationships: plots, Pearson, Spearman, kappa, with calculations and limitations.', '<p>Association → measures by type → formulas → worked example → pitfalls → causation.</p>']],
      numerical: [['Raters agree on 14 of 20 items; pₑ = 0.5. κ?', '<div class="calc">(0.7 − 0.5)/(1 − 0.5) = <span class="hl">0.4</span></div>'], ['n = 10, Σd² = 33. ρₛ?', '<div class="calc">1 − 198/990 = <span class="hl">0.8</span></div>']],
      marks: '<ul class="mb-0"><li>Means/ranks: 2.</li><li>Deviation table: 3.</li><li>Coefficient: 2.</li><li>Interpretation (incl. not causation): 3.</li></ul>',
      keywords: ['association', 'scatter plot', 'covariance', 'Pearson', 'Spearman', 'rank', 'monotonic', 'kappa', 'agreement', 'causation']
    },
    K: [
      { t: 'mcq', q: 'r = −0.92 means…', o: ['No relationship', 'Strong negative linear relationship', 'Weak positive', 'X causes Y to fall'], a: 1, why: 'Sign and size.', no: ['Strong.', null, 'Negative and strong.', 'Not causation.'] },
      { t: 'tf', q: 'True or false: r = 0 proves X and Y are unrelated.', a: false, why: 'Only no linear relation (think U-shape).' },
      { t: 'num', q: 'n = 5, Σd² = 4. Spearman ρₛ?', a: 0.8, tol: 0.001, why: '1 − 24/120.' },
      { t: 'num', q: 'pₒ = 0.8, pₑ = 0.6. Cohen’s κ?', a: 0.5, tol: 0.001, why: '0.2/0.4.' },
      { t: 'num', q: 'cov(X, Y) = 6, σₓ = 2, σᵧ = 5. r?', a: 0.6, tol: 0.001, why: '6/10.' },
      { t: 'mcq', q: 'Best measure for two ordinal ratings?', o: ['Pearson', 'Spearman', 'Covariance', 'Mean difference'], a: 1, why: 'Ranks.', no: ['Assumes metric.', null, 'Unit-dependent.', 'Not association.'] },
      { t: 'fill', q: 'Spearman’s correlation is Pearson’s correlation applied to the ____.', a: ['ranks', 'rank'], why: 'Definition.' },
      { t: 'scn', q: 'A city finds a strong correlation between ice-cream sales and drownings. Correct conclusion?', o: ['Ice cream causes drowning', 'Ban ice cream', 'A confounder (hot weather) likely drives both', 'The data is wrong'], a: 2, why: 'Correlation ≠ causation.', no: ['Causal claim.', 'Causal claim.', null, 'Not necessarily.'] },
      { t: 'mcq', q: 'Kappa of 0.75 indicates…', o: ['Poor', 'Fair', 'Good', 'Perfect'], a: 2, why: '0.61–0.80.', no: ['≤ 0.20.', '0.21–0.40.', null, '1.'] },
      { t: 'order', q: 'Order the Pearson computation.', o: ['Compute the means', 'Compute deviations', 'Sum the products of deviations', 'Compute the standard deviations', 'Divide covariance by σₓσᵧ'], why: 'Steps.' },
      { t: 'match', q: 'Match.', o: [['Linear trend', 'Pearson r'], ['Monotonic trend', 'Spearman ρₛ'], ['Rater agreement', 'Cohen κ'], ['Two nominal variables', 'χ² test']], why: 'Section H.' }
    ],
    L: { scenario: 'A friend says: “r is almost zero, so hours of sleep don’t matter for my grades.”', model: '<p>“r only measures a <b>straight-line</b> pattern. If grades are best around 7–8 hours and worse with too little <i>or</i> too much sleep, the plot is an upside-down U and r comes out near zero even though sleep clearly matters. Always <b>plot first</b>. If the trend only goes one way but bends, use <b>Spearman</b>. And even a big r wouldn’t prove sleep causes good grades — something else, like stress, could drive both.”</p>', checklist: ['Linear only', 'Plot first', 'Curved relationships', 'Spearman', 'Not causation'] },
    M: {
      myths: [['Correlation implies causation.', 'Confounders and chance.', ''], ['r = 0 means independent.', 'Only no linear relation.', ''], ['A big r means a steep slope.', 'r measures tightness, not slope.', ''], ['Spearman needs normal data.', 'It is distribution-free.', ''], ['70% agreement is good agreement.', 'Check κ — chance may explain most of it.', '']],
      sheet: { def: 'Pearson r: linear association. Spearman ρₛ: monotonic (ranks). Cohen κ: chance-corrected agreement.', flow: 'Plot → deviations → covariance → r | ranks → d² → ρₛ | pₒ, pₑ → κ', points: ['−1 ≤ r ≤ 1.', 'ρₛ = 1 − 6Σd²/(n(n²−1)).', 'κ = (pₒ − pₑ)/(1 − pₑ).', 'Outliers distort r.', 'Not causation.'], keywords: ['Pearson', 'Spearman', 'kappa', 'covariance', 'monotonic'], formula: 'r = cov(X, Y)/(σₓσᵧ)' }
    }
  });
})();
