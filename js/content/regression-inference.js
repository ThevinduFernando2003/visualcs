/* VisualCS content — simple linear regression inference: least squares by Sxx and Sxy, residual standard error, t test and confidence interval for the slope, ANOVA table and F = t², R², confidence vs prediction intervals, residual checks and sampling variability of the slope (sections A–M). Simulation: js/viz/regression-inference.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const Dt = VCS.dist;
  /* Journey time (min) vs distance (km) for 14 trips. */
  const DATA = [[2.1, 9.5], [3.4, 13.2], [4.0, 13.1], [5.2, 18.4], [5.9, 17.6], [6.5, 21.9], [7.3, 22.0], [8.1, 26.3], [8.8, 24.9], [9.6, 30.2], [10.4, 29.1], [11.2, 33.8], [12.5, 35.0], [13.6, 39.9]];
  function fit(d = DATA, level = 0.95) {
    const n = d.length, xb = d.reduce((s, p) => s + p[0], 0) / n, yb = d.reduce((s, p) => s + p[1], 0) / n;
    const Sxx = d.reduce((s, p) => s + (p[0] - xb) ** 2, 0), Sxy = d.reduce((s, p) => s + (p[0] - xb) * (p[1] - yb), 0), Syy = d.reduce((s, p) => s + (p[1] - yb) ** 2, 0);
    const b1 = Sxy / Sxx, b0 = yb - b1 * xb, res = d.map(p => p[1] - (b0 + b1 * p[0])), SSE = res.reduce((s, e) => s + e * e, 0), SST = Syy, SSR = SST - SSE;
    const df = n - 2, MSE = SSE / df, s = Math.sqrt(MSE), seB1 = s / Math.sqrt(Sxx), seB0 = s * Math.sqrt(1 / n + xb * xb / Sxx), t = b1 / seB1, tc = Dt.t.inv(1 - (1 - level) / 2, df);
    const p = 2 * (1 - Dt.t.cdf(Math.abs(t), df)), F = SSR / MSE, R2 = SSR / SST, r = Sxy / Math.sqrt(Sxx * Syy);
    const band = (x0, pred) => { const yh = b0 + b1 * x0, se = s * Math.sqrt((pred ? 1 : 0) + 1 / n + (x0 - xb) ** 2 / Sxx); return [yh - tc * se, yh, yh + tc * se]; };
    return { n, xb, yb, Sxx, Sxy, Syy, b0, b1, res, SSE, SST, SSR, df, MSE, s, seB1, seB0, t, tc, p, F, R2, r, ci: [b1 - tc * seB1, b1 + tc * seB1], band, fitted: d.map(p => b0 + b1 * p[0]) };
  }
  const rng = seed => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const normal = r => { let u = 0; while (u === 0) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()); };
  /** Sampling variability: refit on new data generated from the fitted line plus noise with the fitted σ. */
  function resample(k = 40, seed = 6) {
    const F0 = fit(), r = rng(seed), out = [];
    for (let j = 0; j < k; j++) { const d = DATA.map(([x]) => [x, F0.b0 + F0.b1 * x + F0.s * normal(r)]), f = fit(d); out.push({ b0: f.b0, b1: f.b1, hit: f.ci[0] <= F0.b1 && F0.b1 <= f.ci[1] }); }
    return out;
  }
  VCS.reginf = { DATA, fit, resample };

  VCS.defineTopic('regression-inference', {
    tagline: 'Fit journey time against distance by <b>least squares</b>, then ask the statistical questions: is the slope really non-zero (<b>t test</b>), how precise is it (<b>confidence interval</b>), how much variation does the line explain (<b>R²</b>, <b>ANOVA</b> with F = t²), and how sure can we be about one new trip (<b>prediction interval</b>)?',
    A: {
      what: 'Simple linear regression models Y = β₀ + β₁x + ε with independent errors ε ~ N(0, σ²). Least squares gives b₁ = Sxy/Sxx and b₀ = ȳ − b₁x̄, where Sxx = Σ(x − x̄)², Sxy = Σ(x − x̄)(y − ȳ). Residuals eᵢ = yᵢ − ŷᵢ give SSE = Σeᵢ² and the residual standard error s = √(SSE/(n − 2)) (two parameters estimated). The slope’s standard error is s/√Sxx, so t = b₁/(s/√Sxx) with n − 2 df tests H₀: β₁ = 0, and b₁ ± t_{α/2, n−2} s/√Sxx is its confidence interval. The ANOVA decomposition SST = SSR + SSE (total = explained + unexplained) gives F = MSR/MSE = t² for one predictor, and R² = SSR/SST = r². The mean response at x₀ has interval ŷ₀ ± t s√(1/n + (x₀ − x̄)²/Sxx); a single new observation needs the wider prediction interval ŷ₀ ± t s√(1 + 1/n + (x₀ − x̄)²/Sxx). Both widen away from x̄; extrapolation is risky. Assumptions (LINE: Linearity, Independence, Normality, Equal variance) are checked with residual plots.',
      why: 'A fitted line is only an estimate from one sample. Inference says whether the relationship is real, how precisely it is known and how uncertain predictions are — the difference between “about 2.4 minutes per km” and “2.4 ± 0.2 minutes per km, 95% confident”.',
      problem: 'Estimate a linear relationship from data and quantify the uncertainty of its slope, its fit and its predictions.',
      where: 'Engineering calibration, cost and effort models, dose–response, economics, any “y depends on x” claim in a report; it is the basis for multiple regression.',
      happens: 'Scatter plot → least squares (Sxx, Sxy) → residuals, s → t test and CI for β₁ → ANOVA, F, R² → confidence and prediction bands → residual diagnostics → conclusion.',
      model: '<b>A ruler laid through a cloud of points:</b> least squares chooses the ruler’s angle and height; inference asks how much the angle would wobble if you collected a new cloud (standard error), whether it could really be flat (t test), and how far a single new point may land from the ruler (prediction interval — always wider than the wobble of the ruler itself).',
      outcomes: ['Compute b₀ and b₁ from Sxx and Sxy.', 'Compute the residual standard error.', 'Test H₀: β₁ = 0 and build a CI for β₁.', 'Build the ANOVA table; relate F, t² and R².', 'Distinguish confidence and prediction intervals.', 'Check assumptions with residuals.']
    },
    B: {
      title: 'Minutes per kilometre',
      story: 'Fourteen bus trips between 2 and 14 km take between 9.5 and 40 minutes. Least squares gives a line of about 3.9 + 2.6 × distance: roughly 2.6 extra minutes per kilometre. The residuals have a standard error of about 1.3 minutes, so the slope’s standard error is under 0.1 and its t statistic is enormous — the relationship is certainly real — with a 95% interval of roughly 2.4 to 2.8 minutes per km. The ANOVA table splits the total variation in journey times into the part explained by distance and the leftover: R² is about 0.98, and F equals t². For a 10 km trip, the average journey time is pinned down to within about ±0.9 minutes, but one particular trip could vary by about ±3 minutes — the prediction interval adds the trip’s own noise. Redrawing 40 new data sets from the fitted model shows the slope wobbling slightly from sample to sample, and about 95% of the 40 slope intervals contain the true value.',
      life: [['📏', 'A ruler through scattered points', 'Least squares.'], ['🎯', 'How much the ruler would wobble', 'Standard error.'], ['🌧️', 'Average rainfall vs tomorrow’s rain', 'CI vs PI.'], ['🧮', 'Explained vs leftover variation', 'ANOVA.'], ['🔍', 'Pattern in the leftovers', 'Residual checks.']],
      tech: [['Sxx, Sxy', 'Sums of squares/products', ''], ['s', 'Residual standard error', ''], ['t for slope', 'b₁/SE(b₁)', ''], ['R²', 'SSR/SST', ''], ['PI', 'Wider than CI', '']],
      map: [['Ruler angle', 'Slope b₁', ''], ['Wobble', 'SE(b₁)', ''], ['Next point', 'Prediction interval', ''], ['Leftovers', 'Residuals', '']],
      reality: 'Software prints this whole analysis as a coefficients table (estimate, SE, t, p), an ANOVA table and R²; the skill is reading it correctly — especially not confusing a narrow confidence band with the much wider spread of individual outcomes, and not extrapolating beyond the data.'
    },
    C: {
      intro: 'Estimate, then quantify uncertainty.',
      math: `<div class="formula">b₁ = Sxy/Sxx &nbsp; b₀ = ȳ − b₁x̄ &nbsp; s² = SSE/(n − 2) &nbsp; SE(b₁) = s/√Sxx &nbsp; t = b₁/SE(b₁), df = n − 2</div>
        <div class="formula" style="font-size:1rem">SST = SSR + SSE, R² = SSR/SST, F = MSR/MSE = t² &nbsp;&nbsp; mean at x₀: ŷ₀ ± t s√(1/n + (x₀ − x̄)²/Sxx) &nbsp;&nbsp; new y at x₀: ŷ₀ ± t s√(1 + 1/n + (x₀ − x̄)²/Sxx)</div>`,
      diagram: {
        w: 1100, h: 200, title: 'Regression analysis pipeline', desc: 'Data are summarised by Sxx and Sxy, giving the least-squares line and residuals; the residual standard error drives every test, interval and band; residual plots check the assumptions.',
        nodes: [['d', 10, 70, 140, 60, 'Data (x, y)', 'scatter plot', 'slate'], ['s', 190, 70, 160, 60, 'Sxx, Sxy, Syy', 'sums', 'blue'], ['l', 390, 70, 160, 60, 'Line', 'b₀, b₁', 'blue'], ['r', 590, 10, 170, 50, 'Residuals', 's = √(SSE/(n−2))', 'purple'], ['t', 590, 130, 170, 50, 'ANOVA', 'SSR, SSE, F, R²', 'amber'], ['i', 810, 10, 270, 50, 'Inference', 't test, CI for β₁', 'green'], ['p', 810, 130, 270, 50, 'Prediction', 'CI vs PI bands', 'red']],
        edges: [['d', 's', ''], ['s', 'l', ''], ['l', 'r', ''], ['l', 't', ''], ['r', 'i', ''], ['r', 'p', ''], ['t', 'i', 'F = t²']]
      },
      legend: [['blue', 'Fit'], ['purple', 'Error'], ['amber', 'Variance split'], ['green', 'Inference']]
    },
    D: {
      intro: 'Plot the fourteen trips, watch the least-squares line and residuals appear, build the slope t test and interval, see the ANOVA split of variation, compare confidence and prediction bands across distances (move x₀), check the residual plot, and redraw 40 data sets to see the slope’s sampling variability.',
      whatif: 'Move x₀ to the edge of the data: both bands widen, and the prediction band is always much wider than the confidence band. Extrapolate beyond 14 km and the uncertainty grows further (and the linear model may not hold).',
      reality: 'Every estimate, standard error, p-value and band is computed from the data shown.'
    },
    E: [
      ['Scatter and fit', 'Least squares via Sxx, Sxy.', 'Best straight line.', 'Least squares', 'Data', 'b₀, b₁', 'Errors.'],
      ['Residuals', 'eᵢ = yᵢ − ŷᵢ; s.', 'Size of the noise.', 'Residual standard error', 'Fit', 's', 'Test.'],
      ['Slope inference', 't test and CI for β₁.', 'Is the relation real? How precise?', 't distribution (n − 2)', 's, Sxx', 't, p, CI', 'ANOVA.'],
      ['ANOVA', 'SST = SSR + SSE; F = t²; R².', 'How much is explained.', 'Variance decomposition', 'Sums of squares', 'F, R²', 'Predict.'],
      ['Intervals for prediction', 'CI for the mean vs PI for a new y.', 'Honest forecasts.', 'Prediction interval', 'x₀', 'Bands', 'Check.'],
      ['Diagnostics and variability', 'Residual plot; resampled slopes.', 'Trust the model.', 'LINE assumptions', 'Residuals', 'Verdict', 'Report.']
    ],
    F: [
      { term: 'Least squares', alias: ['least squares', 'ols', 'sxx', 'sxy', 'regression line', 'fitted line'], def: 'Choose b₀, b₁ minimising Σ(y − b₀ − b₁x)².', purpose: 'Best-fitting line.', how: 'b₁ = Sxy/Sxx, b₀ = ȳ − b₁x̄.', example: '≈ 2.6 min per km.', related: 'Correlation', deep: '<p>The line passes through (x̄, ȳ).</p>' },
      { term: 'Residual standard error', alias: ['residual standard error', 'standard error of the estimate', 'mse', 'sse', 'residual'], def: 's = √(SSE/(n − 2)).', purpose: 'Typical size of errors.', how: 'n − 2 because two parameters are estimated.', example: 's ≈ 1.3 min.', related: 'σ', deep: '<p>Drives every standard error in the model.</p>' },
      { term: 'Slope t test', alias: ['t test for slope', 'test of significance of regression', 'standard error of slope', 'slope confidence interval'], def: 't = b₁/(s/√Sxx) with n − 2 df.', purpose: 'Is there a linear relationship?', how: 'Reject H₀: β₁ = 0 if |t| > t_{α/2}.', example: 't ≈ 25.', related: 'F test', deep: '<p>CI: b₁ ± t s/√Sxx.</p>' },
      { term: 'ANOVA and R²', alias: ['anova', 'analysis of variance', 'r squared', 'r²', 'coefficient of determination', 'ssr', 'sst', 'f statistic'], def: 'SST = SSR + SSE; R² = SSR/SST; F = MSR/MSE.', purpose: 'Explained variation.', how: 'For one predictor F = t² and R² = r².', example: 'R² ≈ 0.98.', related: 'Correlation', deep: '<p>High R² does not prove the model is right.</p>' },
      { term: 'Confidence vs prediction interval', alias: ['prediction interval', 'confidence interval for mean response', 'confidence band', 'prediction band', 'extrapolation'], def: 'CI: mean response; PI: one new observation (adds 1 under the root).', purpose: 'Honest forecasts.', how: 'Both widen with (x₀ − x̄)².', example: '±0.8 vs ±3 min at 10 km.', related: 'Extrapolation', deep: '<p>PI never shrinks below ±t·s however much data you have.</p>' },
      { term: 'Regression assumptions', alias: ['line assumptions', 'linearity', 'homoscedasticity', 'equal variance', 'normal errors', 'residual plot'], def: 'Linearity, Independence, Normal errors, Equal variance.', purpose: 'Validity of inference.', how: 'Residual vs fitted plot, normal plot.', example: 'No funnel or curve.', related: 'Diagnostics', deep: '<p>Patterns in residuals mean the model is missing something.</p>' }
    ],
    G: function () {
      const R = VCS.reginf, F = R.fit(), b10 = F.band(10, false), p10 = F.band(10, true), rs = R.resample(), f = (x, d = 3) => (+x).toFixed(d);
      return {
        intro: '14 trips: distance x (km), time y (min).',
        steps: [
          ['Sums', `<div class="calc">x̄ = ${f(F.xb)}, ȳ = ${f(F.yb)}\nSxx = ${f(F.Sxx)}, Sxy = ${f(F.Sxy)}, Syy = ${f(F.Syy)}</div>`],
          ['Line', `<div class="calc">b₁ = ${f(F.Sxy)}/${f(F.Sxx)} = ${f(F.b1, 4)}\nb₀ = ${f(F.yb)} − ${f(F.b1, 4)} × ${f(F.xb)} = ${f(F.b0, 4)}</div>`],
          ['Residual error', `<div class="calc">SSE = ${f(F.SSE)}, s² = SSE/${F.df} = ${f(F.MSE)}, s = ${f(F.s)}</div>`],
          ['Slope test and CI', `<div class="calc">SE(b₁) = ${f(F.s)}/√${f(F.Sxx)} = ${f(F.seB1, 4)}\nt = ${f(F.t, 2)}, df = ${F.df}, p = ${F.p.toExponential(2)}\n95% CI: ${f(F.b1, 4)} ± ${f(F.tc)} × ${f(F.seB1, 4)} = [${f(F.ci[0], 3)}, ${f(F.ci[1], 3)}]</div>`],
          ['ANOVA', `<div class="calc">SST ${f(F.SST, 2)} = SSR ${f(F.SSR, 2)} + SSE ${f(F.SSE, 2)}\nF = ${f(F.SSR, 2)}/${f(F.MSE)} = ${f(F.F, 1)} = t² (${f(F.t * F.t, 1)}); R² = ${f(F.R2, 4)} = r² (r = ${f(F.r, 4)})</div>`],
          ['At x₀ = 10 km', `<div class="calc">ŷ = ${f(b10[1], 2)}; mean: [${f(b10[0], 2)}, ${f(b10[2], 2)}]; one trip: [${f(p10[0], 2)}, ${f(p10[2], 2)}]</div>`],
          ['Resampling', `<div class="calc">40 new data sets: slopes ${f(Math.min(...rs.map(x => x.b1)))} … ${f(Math.max(...rs.map(x => x.b1)))}; ${rs.filter(x => x.hit).length}/40 intervals contain β₁</div>`]
        ],
        result: `<p>time ≈ ${f(F.b0, 2)} + ${f(F.b1, 3)} × distance; slope 95% CI [${f(F.ci[0], 2)}, ${f(F.ci[1], 2)}] min/km (p ≈ ${F.p.toExponential(0)}); R² = ${f(F.R2)}. A 10 km trip averages ${f(b10[1], 1)} min (±${f((b10[2] - b10[0]) / 2, 2)}) but a single trip ±${f((p10[2] - p10[0]) / 2, 2)}.</p>`,
        interpret: 'The confidence band is narrow because 14 points pin down the line; the prediction band stays wide because each trip carries its own ±s noise that more data cannot remove.',
        tryit: ['Sxx = 50, Sxy = 120, x̄ = 4, ȳ = 15. Line?', '<div class="calc">b₁ = 2.4, b₀ = 15 − 9.6 = <span class="hl">5.4</span></div>']
      };
    },
    H: {
      tables: [
        { title: 'ANOVA table for simple regression', head: ['Source', 'df', 'SS', 'MS', 'F'], rows: [['Regression', '1', 'SSR', 'MSR = SSR/1', 'MSR/MSE'], ['Error', 'n − 2', 'SSE', 'MSE = SSE/(n − 2)', ''], ['Total', 'n − 1', 'SST', '', '']] },
        { title: 'Confidence vs prediction intervals', head: ['', 'Mean response at x₀', 'New observation at x₀'], rows: [['Formula', 'ŷ₀ ± t s√(1/n + (x₀ − x̄)²/Sxx)', 'ŷ₀ ± t s√(1 + 1/n + (x₀ − x̄)²/Sxx)'], ['Shrinks to 0 as n → ∞', 'Yes', 'No (to ±z s)'], ['Narrowest at', 'x̄', 'x̄'], ['Use for', 'Average behaviour', 'One future case']] }
      ],
      choose: { options: ['Confidence interval for mean', 'Prediction interval', 'Slope CI'], questions: [['Average time of all 10 km trips', [3, 0, 0], [1, 0, 0], 'Mean response.'], ['How long will my 10 km trip tomorrow take?', [0, 3, 0], [0, 1, 0], 'One new trip.'], ['How many minutes does each km add?', [0, 0, 3], [0, 0, 1], 'Slope.']] }
    },
    I: {
      adv: [['Interpretable', 'Slope in real units.'], ['Exact inference', 'Under LINE assumptions.'], ['Prediction with uncertainty', 'CI and PI.'], ['Foundation', 'For multiple regression.']],
      dis: [['Assumes linearity', 'Curves missed.'], ['Outliers', 'Influential points.'], ['Correlation ≠ causation', 'Observational data.']],
      lim: [['Extrapolation', 'Unsafe.'], ['Heteroscedasticity', 'Breaks SEs.'], ['Dependence', 'Time series errors.']],
      apps: [['Calibration', ''], ['Cost models', ''], ['Forecasting', ''], ['Science and engineering', '']]
    },
    J: {
      defs: [['Least squares estimate of slope', `${kw('b₁ = Sxy/Sxx')}.`], ['Coefficient of determination', `${kw('R² = SSR/SST')}, proportion of variation explained.`], ['Prediction interval', `Interval for a ${kw('single new observation')}.`]],
      two: [['Why n − 2 df?', `<p>Two parameters (${kw('β₀, β₁')}) estimated.</p>`], ['Relation between F and t?', `<p>For one predictor, ${kw('F = t²')}.</p>`], ['Why is a PI wider than a CI?', `<p>It adds the ${kw('individual error variance')} (the “1 +”).</p>`]],
      five: [['Given n, Σx, Σy, Σx², Σxy, Σy², fit the line, test H₀: β₁ = 0 at 5% and state R².', '<p>Sxx, Sxy, b₁, b₀, SSE, s, t, compare, R².</p>'], ['Construct 95% CI and PI at a given x₀ and explain the difference.', '<p>Formulas with/without the 1.</p>']],
      ten: [['Perform a complete simple linear regression analysis on given data: fit, ANOVA, test, intervals, residual analysis and interpretation.', '<p>All steps with conclusions.</p>']],
      numerical: [['b₁ = 2.5, SE = 0.5, n = 12: t and df?', '<div class="calc">t = <span class="hl">5</span>, df = <span class="hl">10</span></div>'], ['SSR = 80, SST = 100: R²?', '<div class="calc"><span class="hl">0.80</span></div>']],
      marks: '<ul class="mb-0"><li>Fit: 3.</li><li>Test/CI: 3.</li><li>ANOVA/R²: 2.</li><li>Intervals/assumptions: 2.</li></ul>',
      keywords: ['least squares', 'Sxx', 'Sxy', 'residual', 'standard error', 't test', 'ANOVA', 'R²', 'confidence interval', 'prediction interval', 'assumptions']
    },
    K: [
      { t: 'num', q: 'Sxy = 60, Sxx = 20. Slope b₁?', a: 3, tol: 0, why: 'Sxy/Sxx.' },
      { t: 'num', q: 'x̄ = 5, ȳ = 20, b₁ = 3. Intercept b₀?', a: 5, tol: 0, why: 'ȳ − b₁x̄.' },
      { t: 'mcq', q: 'Degrees of freedom for the slope t test with n = 20?', o: ['20', '19', '18', '1'], a: 2, why: 'n − 2.', no: ['No.', 'n − 1 is for one mean.', null, 'Regression df.'] },
      { t: 'tf', q: 'True or false: the prediction interval at x₀ is always wider than the confidence interval for the mean at x₀.', a: true, why: 'It adds σ².' },
      { t: 'num', q: 'In simple regression t = 4. What is F?', a: 16, tol: 0, why: 'F = t².' },
      { t: 'mcq', q: 'R² = 0.81. The correlation r (for a positive slope) is…', o: ['0.81', '0.9', '0.656', '1.62'], a: 1, why: '√0.81.', no: ['That is R².', null, 'No.', 'No.'] },
      { t: 'fill', q: 'The sum of squared residuals is denoted ____.', a: ['SSE', 'sse'], why: 'Error sum of squares.' },
      { t: 'scn', q: 'A residual plot shows a funnel shape widening with x. Which assumption fails?', o: ['Linearity', 'Equal variance', 'Independence', 'None'], a: 1, why: 'Heteroscedasticity.', no: ['Would show a curve.', null, 'Patterns over time.', 'No.'] },
      { t: 'order', q: 'Order the analysis.', o: ['Scatter plot', 'Fit by least squares', 'Compute residuals and s', 'Test the slope', 'Intervals and diagnostics'], why: 'Pipeline.' },
      { t: 'match', q: 'Match.', o: [['SST', 'Total variation'], ['SSR', 'Explained by the line'], ['SSE', 'Unexplained'], ['MSE', 'SSE/(n − 2)']], why: 'ANOVA.' },
      { t: 'tf', q: 'True or false: a significant slope proves x causes y.', a: false, why: 'Association only.' }
    ],
    L: { scenario: 'Explain a regression printout of journey time vs distance to a non-statistician.', model: '<p>“Each extra km adds about <b>2.6 minutes</b> (the <b>slope</b>). Its <b>standard error</b> is tiny, so the <b>t test</b> says the relationship is real, and we’re 95% confident the true figure is between about 2.4 and 2.8. Distance explains about <b>98%</b> of the variation in times (<b>R²</b>). For planning, the <b>average</b> 10 km trip is known to within ±0.9 min (<b>confidence interval</b>), but <b>your</b> trip could be ±3 min (<b>prediction interval</b>). The <b>residuals</b> show no pattern, so the straight-line model and its assumptions look fine — but don’t extrapolate far beyond 14 km.”</p>', checklist: ['Slope meaning', 'SE and t', 'CI for slope', 'R²', 'CI vs PI', 'Residuals', 'No extrapolation'] },
    M: {
      myths: [['High R² means the model is correct.', 'Check residuals; curves can have high R².', ''], ['Narrow CI means precise individual predictions.', 'Use the PI for individuals.', ''], ['Significant slope means causation.', 'Association only.', ''], ['Extrapolation is as safe as interpolation.', 'Bands widen and linearity may fail.', ''], ['Residuals should all be zero.', 'They should be random, not zero.', '']],
      sheet: { def: 'Inference for y = β₀ + β₁x + ε.', flow: 'Sxx, Sxy → b₀, b₁ → s → t, CI → ANOVA, R² → CI/PI → residuals', points: ['b₁ = Sxy/Sxx.', 's² = SSE/(n − 2).', 't = b₁/(s/√Sxx).', 'F = t², R² = r².', 'PI adds “1 +”.'], keywords: ['least squares', 'SE', 't', 'R²', 'PI'], formula: 'ŷ₀ ± t s√(1 + 1/n + (x₀ − x̄)²/Sxx)' }
    }
  });
})();
