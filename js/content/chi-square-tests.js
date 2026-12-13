/* VisualCS content — chi-square tests: contingency tables and the test of association (expected counts, contributions, residuals, Cramér’s V), goodness of fit to uniform and Poisson distributions (with bin merging and estimated parameters), and the null distribution checked by simulation (sections A–M). Simulation: js/viz/chi-square-tests.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const Dt = VCS.dist;
  /* Satisfaction survey of three bus routes (rows) × response (columns). */
  const ROWS = ['Route 1', 'Route 2', 'Route 3'], COLS = ['Satisfied', 'Neutral', 'Dissatisfied'];
  const OBS = [[62, 23, 15], [48, 30, 22], [35, 25, 40]];
  function independence(O = OBS) {
    const r = O.length, c = O[0].length, rs = O.map(row => row.reduce((s, x) => s + x, 0)), cs = O[0].map((_, j) => O.reduce((s, row) => s + row[j], 0)), N = rs.reduce((s, x) => s + x, 0);
    const E = O.map((row, i) => row.map((_, j) => rs[i] * cs[j] / N)), contrib = O.map((row, i) => row.map((o, j) => (o - E[i][j]) ** 2 / E[i][j]));
    const resid = O.map((row, i) => row.map((o, j) => (o - E[i][j]) / Math.sqrt(E[i][j] * (1 - rs[i] / N) * (1 - cs[j] / N))));
    const X2 = contrib.flat().reduce((s, x) => s + x, 0), df = (r - 1) * (c - 1), p = 1 - Dt.chi2.cdf(X2, df), crit = Dt.chi2.inv(0.95, df), V = Math.sqrt(X2 / (N * (Math.min(r, c) - 1)));
    return { O, E, rs, cs, N, contrib, resid, X2, df, p, crit, V, minE: Math.min(...E.flat()) };
  }
  /* Goodness of fit 1: boardings at a stop by weekday — uniform? */
  const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], BOARD = [118, 96, 101, 92, 133];
  function gofUniform(O = BOARD) {
    const N = O.reduce((s, x) => s + x, 0), E = O.map(() => N / O.length), contrib = O.map((o, i) => (o - E[i]) ** 2 / E[i]), X2 = contrib.reduce((s, x) => s + x, 0), df = O.length - 1;
    return { O, E, contrib, X2, df, p: 1 - Dt.chi2.cdf(X2, df), crit: Dt.chi2.inv(0.95, df) };
  }
  /* Goodness of fit 2: late buses per day over 120 days — Poisson? (λ estimated, sparse bins merged) */
  const LATE = [[0, 14], [1, 39], [2, 27], [3, 23], [4, 8], [5, 6], [6, 3]];
  function gofPoisson(data = LATE) {
    const N = data.reduce((s, d) => s + d[1], 0), lam = data.reduce((s, d) => s + d[0] * d[1], 0) / N;
    const pois = k => Math.exp(-lam + k * Math.log(lam) - Dt.lgamma(k + 1));
    let cells = data.map(([k, o], i) => ({ lab: i === data.length - 1 ? `${k}+` : String(k), o, p: i === data.length - 1 ? 1 - data.slice(0, -1).reduce((s, d) => s + pois(d[0]), 0) : pois(k) }));
    cells.forEach(c => { c.e = N * c.p; });
    const raw = cells.map(c => ({ ...c }));
    // merge from the right while expected < 5
    while (cells.length > 2 && cells[cells.length - 1].e < 5) { const a = cells.pop(), b = cells.pop(); cells.push({ lab: `${b.lab.replace('+', '')}+`, o: a.o + b.o, p: a.p + b.p, e: a.e + b.e }); }
    cells.forEach(c => { c.contrib = (c.o - c.e) ** 2 / c.e; });
    const X2 = cells.reduce((s, c) => s + c.contrib, 0), df = cells.length - 1 - 1;
    return { N, lam, raw, cells, X2, df, p: 1 - Dt.chi2.cdf(X2, df), crit: Dt.chi2.inv(0.95, df) };
  }
  /** Simulate the null distribution of X² for the contingency table: multinomial tables with the fitted independent probabilities. */
  function nullSim(runs = 2000, seed = 21, O = OBS) {
    let s = seed; const rand = () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const I = independence(O), probs = I.E.flat().map(e => e / I.N), cum = probs.map((p, k) => probs.slice(0, k + 1).reduce((a, b) => a + b, 0)), xs = [];
    for (let k = 0; k < runs; k++) {
      const cnt = new Array(probs.length).fill(0); for (let q = 0; q < I.N; q++) { const u = rand(); cnt[cum.findIndex(c => u <= c)]++; }
      const T = []; for (let i = 0; i < O.length; i++) T.push(cnt.slice(i * O[0].length, (i + 1) * O[0].length));
      if (T.some(r => r.every(x => x === 0))) continue; const tt = independence(T); if (Number.isFinite(tt.X2)) xs.push(tt.X2);
    }
    return { xs, pSim: xs.filter(x => x >= I.X2).length / xs.length, X2: I.X2 };
  }
  VCS.chisq = { ROWS, COLS, OBS, independence, DAYS, BOARD, gofUniform, LATE, gofPoisson, nullSim };

  VCS.defineTopic('chi-square-tests', {
    tagline: 'Are passenger satisfaction and route <b>associated</b>? Do boardings follow a <b>uniform</b> pattern across weekdays, or late buses a <b>Poisson</b> law? Compare <b>observed</b> with <b>expected</b> counts: χ² = Σ(O − E)²/E. See which cells drive the result, why expected counts must be at least 5, and check the χ² approximation by simulation.',
    A: {
      what: 'Chi-square tests compare observed frequencies O with frequencies E expected under a null hypothesis, using X² = Σ (O − E)²/E, which for large enough counts follows approximately a χ² distribution. In a test of association (independence) for an r × c contingency table, H₀ says the row and column variables are independent; expected counts are E_ij = (row total × column total)/N, the degrees of freedom are (r − 1)(c − 1), and a large X² (small p-value) indicates association. The cell contributions (O − E)²/E and the (adjusted) standardised residuals show where the association lies; Cramér’s V = √(X²/(N(min(r, c) − 1))) measures its strength from 0 to 1. A goodness-of-fit test asks whether one categorical variable follows a specified distribution (uniform, binomial, Poisson, normal…): E_i = N p_i, df = (number of cells − 1 − number of estimated parameters). The approximation needs expected counts of at least about 5, so sparse cells are merged (or an exact/simulation test is used). Association is not causation, and with huge N even trivial differences become significant — report effect size too.',
      why: 'Many real questions are about counts in categories: do preferences differ by group, do defects follow the expected pattern, is a random generator fair? Chi-square tests answer them without assuming normal data.',
      problem: 'Decide whether categorical data are consistent with a hypothesised distribution or with independence between two variables.',
      where: 'Surveys and market research (cross-tabulations), quality control (defect categories), genetics (Mendelian ratios), A/B tests with several outcomes, validating random number generators, checking model assumptions (Poisson arrivals).',
      happens: 'State H₀ → observed table → expected counts (check E ≥ 5, merge if needed) → X² = Σ (O − E)²/E → df → p-value or critical value → contributions/residuals → effect size → conclusion.',
      model: '<b>A seating chart vs where people actually sat:</b> if seats were taken at random (H₀), each section would fill in proportion to its size (expected). Big gaps between where people sat and where chance would put them — squared, scaled by how many were expected, and added up — say the choice was not random.',
      outcomes: ['Compute expected counts for a contingency table.', 'Compute X², degrees of freedom and p-value.', 'Interpret contributions, residuals and Cramér’s V.', 'Run goodness-of-fit tests for uniform and Poisson.', 'Merge cells with small expected counts.', 'Explain the χ² approximation and its limits.']
    },
    B: {
      title: 'Is satisfaction linked to the route?',
      story: 'A survey asks 300 passengers on three routes whether they are satisfied, neutral or dissatisfied. If satisfaction had nothing to do with the route, each route would show the same mix: e.g. 145 of 300 satisfied overall, so 48.3 expected among route 1’s 100 respondents — but 62 were satisfied. Adding up (O − E)²/E over the nine cells gives about 21.5 with 4 degrees of freedom, far beyond the 5% critical value 9.49 (p ≈ 0.0003), so satisfaction and route are associated. The biggest contributions come from route 3’s 40 dissatisfied passengers (25.7 expected) and route 1’s satisfied ones; Cramér’s V ≈ 0.19 says the association is real but modest. Two goodness-of-fit checks follow: boardings by weekday are not uniform (Friday is busy), but late buses per day fit a Poisson distribution once the sparse 5 and 6+ cells are merged and one degree of freedom is spent on estimating λ. A simulation of 2,000 tables under independence confirms that the χ² curve gives the right p-value.',
      life: [['💺', 'Where people choose to sit', 'Association.'], ['🎲', 'Checking a die is fair', 'Goodness of fit.'], ['🧬', 'Mendel’s 9:3:3:1 peas', 'Specified ratios.'], ['📊', 'Survey cross-tabs', 'Contingency table.'], ['🚌', 'Late buses per day', 'Poisson fit.']],
      tech: [['Contingency table', 'r × c counts', ''], ['Expected count', 'row × col / N', ''], ['X² statistic', 'Σ (O − E)²/E', ''], ['Degrees of freedom', '(r − 1)(c − 1)', ''], ['Cramér’s V', 'Effect size', '']],
      map: [['Seats taken', 'Observed', ''], ['Random seating', 'Expected', ''], ['Big gaps', 'Large X²', ''], ['Which section', 'Residuals', '']],
      reality: 'Statistical packages report Pearson’s X², often with Yates’ continuity correction for 2 × 2 tables, and Fisher’s exact test when expected counts are small. Large surveys need effect sizes because p-values alone will flag negligible associations.'
    },
    C: {
      intro: 'Observed vs expected, squared and scaled.',
      math: `<div class="formula">X² = Σ (O − E)² / E &nbsp;&nbsp; association: E<sub>ij</sub> = R<sub>i</sub>C<sub>j</sub>/N, df = (r − 1)(c − 1) &nbsp;&nbsp; fit: E<sub>i</sub> = Np<sub>i</sub>, df = k − 1 − m</div>
        <div class="formula" style="font-size:1rem">reject H₀ if X² > χ²<sub>α, df</sub> &nbsp;&nbsp; Cramér’s V = √(X² / (N(min(r, c) − 1))) &nbsp;&nbsp; rule of thumb: all E ≥ 5 (merge cells otherwise)</div>`,
      diagram: {
        w: 1100, h: 200, title: 'Chi-square test procedure', desc: 'Observed counts and a null hypothesis give expected counts; contributions add to X², which is compared with the chi-square distribution; residuals and effect size explain the result.',
        nodes: [['h', 10, 70, 150, 60, 'H₀', 'independence / fit', 'slate'], ['o', 200, 10, 170, 50, 'Observed O', 'counts', 'blue'], ['e', 200, 130, 170, 50, 'Expected E', 'R·C/N or Np', 'purple'], ['x', 420, 70, 190, 60, 'X² = Σ(O − E)²/E', 'check E ≥ 5', 'amber'], ['d', 660, 70, 170, 60, 'χ²(df)', 'p-value', 'green'], ['r', 880, 70, 200, 60, 'Explain', 'residuals, Cramér’s V', 'red']],
        edges: [['h', 'e', ''], ['o', 'x', ''], ['e', 'x', ''], ['x', 'd', ''], ['d', 'r', '']]
      },
      legend: [['blue', 'Data'], ['purple', 'Model'], ['amber', 'Statistic'], ['green', 'Decision']]
    },
    D: {
      intro: 'See the route × satisfaction table, compute every expected count from the margins, colour each cell by its contribution and residual sign, compare X² with 2,000 tables simulated under independence and with the χ² curve, then run two goodness-of-fit tests: weekday boardings vs uniform and late buses vs Poisson (with merged cells).',
      whatif: 'Edit a cell of the survey (e.g. make route 3’s dissatisfied count 25): X² drops and the association can vanish. Note that the p-value from simulation and from the χ² curve agree when expected counts are not too small.',
      reality: 'Expected counts, statistics, p-values, residuals and the simulated null distribution are all computed live.'
    },
    E: [
      ['Observed table', 'Counts with row and column totals.', 'Data layout.', 'Contingency table', 'Survey', 'O, margins', 'Expected.'],
      ['Expected counts', 'R × C / N for each cell.', 'What independence predicts.', 'Independence', 'Margins', 'E', 'Statistic.'],
      ['Contributions', '(O − E)²/E and residuals.', 'Where the evidence is.', 'Residual analysis', 'O, E', 'X², cell map', 'Null.'],
      ['Null distribution', 'Simulate tables under H₀ vs χ² curve.', 'Validate the approximation.', 'Sampling distribution', 'E', 'p-value', 'Fit.'],
      ['Goodness of fit: uniform', 'E = N/k.', 'Specified distribution.', 'GOF', 'Counts', 'X², df = k − 1', 'Poisson.'],
      ['Goodness of fit: Poisson', 'Estimate λ, merge small E, df = k − 2.', 'Parameter costs df.', 'Estimated parameters', 'Counts', 'Decision', 'Report.']
    ],
    F: [
      { term: 'Chi-square test of association', alias: ['chi-square test of independence', 'test of association', 'contingency table', 'cross tabulation', 'crosstab', 'independence'], def: 'Tests whether two categorical variables are independent.', purpose: 'Detect association.', how: 'E = R·C/N; df = (r − 1)(c − 1).', example: 'Route × satisfaction.', related: 'Cramér’s V', deep: '<p>Association ≠ causation.</p>' },
      { term: 'Goodness-of-fit test', alias: ['goodness of fit', 'gof', 'chi-square goodness of fit'], def: 'Tests whether counts follow a specified distribution.', purpose: 'Check models and fairness.', how: 'E = Np; df = k − 1 − m.', example: 'Late buses vs Poisson.', related: 'Distribution', deep: '<p>Each estimated parameter costs one degree of freedom.</p>' },
      { term: 'Expected count', alias: ['expected count', 'expected frequency', 'e ≥ 5', 'merging cells'], def: 'Count predicted by H₀.', purpose: 'Benchmark for O.', how: 'R·C/N or N·p.', example: '48.3 satisfied on route 1.', related: 'Approximation', deep: '<p>Merge cells or use exact tests when E < 5.</p>' },
      { term: 'Degrees of freedom', alias: ['degrees of freedom', 'df'], def: 'Number of free cells given the constraints.', purpose: 'Choose the χ² curve.', how: '(r − 1)(c − 1) or k − 1 − m.', example: '3 × 3 → 4.', related: 'Chi-square distribution', deep: '<p>Margins fix the last row and column.</p>' },
      { term: 'Standardised residual', alias: ['residual', 'standardised residual', 'standardized residual', 'adjusted residual', 'cell contribution'], def: '(O − E) scaled; |r| > 2 flags a cell.', purpose: 'Locate the association.', how: 'Adjusted residual uses margins.', example: 'Route 3 dissatisfied ≫ expected.', related: 'Contribution', deep: '<p>Signs show over- or under-representation.</p>' },
      { term: 'Cramér’s V', alias: ['cramers v', 'cramér\'s v', 'effect size', 'phi coefficient'], def: '√(X²/(N(min(r, c) − 1))).', purpose: 'Strength of association.', how: '0 none, 1 perfect.', example: 'V ≈ 0.19: modest.', related: 'Effect size', deep: '<p>For 2 × 2 it equals |φ|.</p>' }
    ],
    G: function () {
      const Q = VCS.chisq, I = Q.independence(), U = Q.gofUniform(), P = Q.gofPoisson(), S = Q.nullSim(), f = (x, d = 2) => (+x).toFixed(d);
      return {
        intro: '300 passengers on three routes; boardings by weekday; late buses per day over 120 days.',
        steps: [
          ['Margins and expected counts', `<div class="calc">row totals ${I.rs.join(', ')}; column totals ${I.cs.join(', ')}; N = ${I.N}\n${I.E.map((r, i) => `${Q.ROWS[i]}: ${r.map(x => f(x)).join(', ')}`).join('\n')}</div>`],
          ['Contributions', `<div class="calc">${I.contrib.map((r, i) => `${Q.ROWS[i]}: ${r.map(x => f(x, 3)).join(' + ')}`).join('\n')}\nX² = ${f(I.X2, 3)}, df = ${I.df}, χ²₀.₀₅ = ${f(I.crit, 3)}, p = ${I.p.toExponential(2)}</div>`],
          ['Residuals and effect size', `<div class="calc">${I.resid.map((r, i) => `${Q.ROWS[i]}: ${r.map(x => (x > 0 ? '+' : '') + f(x)).join(', ')}`).join('\n')}\nCramér’s V = ${f(I.V, 3)}</div>`],
          ['Simulated null', `<div class="calc">${S.xs.length} tables under independence: P(X² ≥ ${f(S.X2)}) = ${S.pSim.toFixed(4)} (χ² curve ${I.p.toFixed(4)})</div>`],
          ['Weekday boardings (uniform)', `<div class="calc">E = ${f(U.E[0], 1)} each; X² = ${f(U.X2, 3)}, df = 4, χ²₀.₀₅ = ${f(U.crit, 3)}, p = ${f(U.p, 4)}</div>`],
          ['Late buses (Poisson)', `<div class="calc">λ̂ = ${f(P.lam, 3)}; cells ${P.cells.map(c => `${c.lab}: O ${c.o}, E ${f(c.e)}`).join(' | ')}\nX² = ${f(P.X2, 3)}, df = ${P.cells.length} − 1 − 1 = ${P.df}, p = ${f(P.p, 4)}</div>`]
        ],
        result: `<p>Route and satisfaction are associated (X² = ${f(I.X2)}, df ${I.df}, p ≈ ${I.p.toExponential(1)}, V = ${f(I.V)}); weekday boardings are not uniform (p = ${f(U.p, 3)}); late buses fit a Poisson with λ ≈ ${f(P.lam)} (p = ${f(P.p, 2)}).</p>`,
        interpret: 'Rejecting independence only says “not independent”; the residuals point to route 3’s dissatisfied passengers and route 1’s satisfied ones as the pattern behind it.',
        tryit: ['A die rolled 60 times gives 5, 8, 9, 8, 10, 20. X²?', '<div class="calc">Σ(O − 10)²/10 = (25 + 4 + 1 + 4 + 0 + 100)/10 = <span class="hl">13.4</span> > 11.07 → not fair</div>']
      };
    },
    H: {
      tables: [
        { title: 'Two chi-square tests', head: ['', 'Association (independence)', 'Goodness of fit'], rows: [['Data', 'Two categorical variables (r × c)', 'One categorical variable (k cells)'], ['H₀', 'Variables independent', 'Data follow a given distribution'], ['Expected', 'R_i C_j / N', 'N p_i'], ['df', '(r − 1)(c − 1)', 'k − 1 − m (m estimated parameters)'], ['Follow-up', 'Residuals, Cramér’s V', 'Which cells deviate']] },
        { title: 'Small expected counts', head: ['Situation', 'Remedy'], rows: [['Some E < 5 in a GOF', 'Merge adjacent categories'], ['2 × 2 with small counts', 'Fisher’s exact test'], ['Larger sparse tables', 'Monte Carlo (simulated) p-value'], ['2 × 2, moderate counts', 'Yates’ continuity correction (optional)']] }
      ],
      choose: { options: ['Test of association', 'Goodness of fit', 'Neither (use t-test)'], questions: [['Is preferred payment method related to age group?', [3, 0, 0], [1, 0, 0], 'Two categorical variables.'], ['Do arrivals per minute follow a Poisson distribution?', [0, 3, 0], [0, 1, 0], 'One variable vs a model.'], ['Is the mean journey time different between two routes?', [0, 0, 3], [0, 0, 1], 'Means of a numeric variable.']] }
    },
    I: {
      adv: [['No normality needed', 'Counts only.'], ['Any number of categories', 'r × c.'], ['Simple to compute', 'Hand-calculable.'], ['Residuals explain', 'Where the effect is.']],
      dis: [['Large-sample approximation', 'Needs E ≥ 5.'], ['Ignores order', 'Ordinal information lost.'], ['p-value inflates with N', 'Report effect size.']],
      lim: [['Independence of observations', 'Required.'], ['Not causal', 'Association only.'], ['Binning choices', 'Affect GOF results.']],
      apps: [['Surveys', ''], ['Quality control', ''], ['Genetics', ''], ['Model checking', '']]
    },
    J: {
      defs: [['Test of association', `Tests ${kw('independence')} of two categorical variables.`], ['Expected count', `${kw('Row total × column total / N')}.`], ['Goodness of fit', `Compares counts with a ${kw('specified distribution')}.`]],
      two: [['df for a 4 × 3 table?', `<p>${kw('(4 − 1)(3 − 1) = 6')}.</p>`], ['Why merge cells?', `<p>The χ² approximation needs ${kw('E ≥ 5')}.</p>`], ['df when λ is estimated for a Poisson fit with 5 cells?', `<p>${kw('5 − 1 − 1 = 3')}.</p>`]],
      five: [['Test at 5% whether smoking status (yes/no) and exercise level (low/medium/high) are associated using a given table.', '<p>Expected, X², df 2, compare 5.991, conclude, residuals.</p>'], ['Test whether given defect counts per day follow a Poisson distribution.', '<p>Estimate λ, expected, merge, df = k − 2.</p>']],
      ten: [['Explain the chi-square tests of association and goodness of fit, perform both on given data, discuss assumptions, effect size and interpretation.', '<p>Full procedures and discussion.</p>']],
      numerical: [['Row total 80, column total 50, N = 200. Expected count?', '<div class="calc">80 × 50/200 = <span class="hl">20</span></div>'], ['O = 30, E = 20: contribution?', '<div class="calc">100/20 = <span class="hl">5</span></div>']],
      marks: '<ul class="mb-0"><li>Hypotheses: 1.</li><li>Expected counts: 3.</li><li>X², df, decision: 4.</li><li>Interpretation: 2.</li></ul>',
      keywords: ['contingency table', 'expected count', 'chi-square statistic', 'degrees of freedom', 'independence', 'goodness of fit', 'merge cells', 'residual', 'Cramér’s V', 'p-value']
    },
    K: [
      { t: 'num', q: 'Degrees of freedom for a 3 × 4 contingency table?', a: 6, tol: 0, why: '2 × 3.' },
      { t: 'num', q: 'Row total 60, column total 40, N = 120. Expected count?', a: 20, tol: 0, why: '60 × 40/120.' },
      { t: 'mcq', q: 'For a goodness-of-fit test with 6 cells and one estimated parameter, df =', o: ['6', '5', '4', '3'], a: 2, why: '6 − 1 − 1.', no: ['No.', 'Forgets the estimate.', null, 'No.'] },
      { t: 'tf', q: 'True or false: a significant chi-square test proves one variable causes the other.', a: false, why: 'Association only.' },
      { t: 'num', q: 'O = 15, E = 10. Contribution to X²?', a: 2.5, tol: 0.001, why: '25/10.' },
      { t: 'mcq', q: 'When some expected counts are below 5 in a goodness-of-fit test you should…', o: ['Ignore them', 'Merge adjacent categories', 'Square them', 'Use a t-test'], a: 1, why: 'Keep the approximation valid.', no: ['Invalidates p.', null, 'No.', 'No.'] },
      { t: 'fill', q: 'The effect size √(X²/(N(min(r, c) − 1))) is called ____’s V.', a: ['Cramér', 'Cramer', 'cramér', 'cramer'], why: 'Cramér’s V.' },
      { t: 'scn', q: 'X² = 3.2 with df = 4 (critical value 9.49). Conclusion at 5%?', o: ['Reject independence', 'Do not reject independence', 'Variables are identical', 'Need a t-test'], a: 1, why: '3.2 < 9.49.', no: ['No.', null, 'No.', 'No.'] },
      { t: 'order', q: 'Order the steps of a test of association.', o: ['State H₀ of independence', 'Compute expected counts', 'Compute X² and df', 'Compare with the critical value', 'Interpret with residuals'], why: 'Procedure.' },
      { t: 'match', q: 'Match.', o: [['Expected count', 'R·C/N'], ['Statistic', 'Σ(O − E)²/E'], ['df (r × c)', '(r − 1)(c − 1)'], ['Effect size', 'Cramér’s V']], why: 'Formulas.' },
      { t: 'tf', q: 'True or false: with a very large sample, even a tiny association can be statistically significant.', a: true, why: 'Report effect size.' }
    ],
    L: { scenario: 'A manager sees a cross-tab of route vs satisfaction and asks whether the differences are real.', model: '<p>“I’d run a <b>chi-square test of independence</b>. Under H₀ each cell’s <b>expected count</b> is row total × column total ÷ N. The statistic <b>Σ(O − E)²/E</b> here is about 21.5 with <b>(3 − 1)(3 − 1) = 4 df</b>, far above the 5% critical value 9.49, so satisfaction <b>depends on route</b>. The <b>residuals</b> show route 3 has far more dissatisfied passengers than expected; <b>Cramér’s V ≈ 0.19</b> says the effect is modest. All expected counts exceed 5, so the approximation is fine; it’s association, not proof of cause.”</p>', checklist: ['H₀ independence', 'Expected counts', 'X² and df', 'Decision', 'Residuals', 'Cramér’s V', 'Assumptions'] },
    M: {
      myths: [['Chi-square tests compare means.', 'They compare counts.', ''], ['Significance means a strong association.', 'Check Cramér’s V.', ''], ['Percentages can be used directly.', 'Use counts, not percentages.', ''], ['Small expected counts are fine.', 'Merge or use exact tests.', ''], ['Estimated parameters don’t affect df.', 'Each costs one df.', '']],
      sheet: { def: 'Compare observed and expected counts: X² = Σ(O − E)²/E.', flow: 'H₀ → E → X² → df → p → residuals → V', points: ['E = R·C/N.', 'df = (r − 1)(c − 1).', 'GOF df = k − 1 − m.', 'Need E ≥ 5.', 'Report Cramér’s V.'], keywords: ['contingency', 'expected', 'χ²', 'df', 'residual'], formula: 'X² = Σ (O − E)²/E' }
    }
  });
})();
