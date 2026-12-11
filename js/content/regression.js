/* VisualCS content — Linear & polynomial regression (sections A–M). Simulation: js/viz/regression.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  /** Least-squares helpers shared by worked example and simulation. */
  VCS.reg = {
    /** Ordinary least squares for one feature. */
    ols(x, y) {
      const n = x.length, mx = x.reduce((a, b) => a + b, 0) / n, my = y.reduce((a, b) => a + b, 0) / n;
      let sxy = 0, sxx = 0; x.forEach((xi, i) => { sxy += (xi - mx) * (y[i] - my); sxx += (xi - mx) ** 2; });
      const w = sxy / sxx; return { w, b: my - w * mx, mx, my, sxy, sxx };
    },
    mse: (x, y, f) => x.reduce((s, xi, i) => s + (y[i] - f(xi)) ** 2, 0) / x.length,
    r2(x, y, f) { const my = y.reduce((a, b) => a + b, 0) / y.length; const sse = x.reduce((s, xi, i) => s + (y[i] - f(xi)) ** 2, 0); const sst = y.reduce((s, yi) => s + (yi - my) ** 2, 0); return 1 - sse / sst; },
    /** Polynomial least squares (x scaled to [-1,1] internally); returns predictor f(x). */
    poly(x, y, deg, lo = 0, hi = 10) {
      const sc = v => (2 * (v - lo)) / (hi - lo) - 1; const m = deg + 1;
      const A = Array.from({ length: m }, () => new Array(m + 1).fill(0));
      x.forEach((xi, i) => { const p = []; for (let k = 0; k < m; k++) p.push(sc(xi) ** k); for (let r = 0; r < m; r++) { for (let c = 0; c < m; c++) A[r][c] += p[r] * p[c]; A[r][m] += p[r] * y[i]; } });
      for (let r = 0; r < m; r++) A[r][r] += 1e-9;
      for (let c = 0; c < m; c++) { let piv = c; for (let r = c + 1; r < m; r++) if (Math.abs(A[r][c]) > Math.abs(A[piv][c])) piv = r; [A[c], A[piv]] = [A[piv], A[c]]; for (let r = 0; r < m; r++) if (r !== c) { const f = A[r][c] / A[c][c]; for (let k = c; k <= m; k++) A[r][k] -= f * A[c][k]; } }
      const coef = A.map((row, r) => row[m] / row[r]);
      return v => coef.reduce((s, c, k) => s + c * sc(v) ** k, 0);
    },
    example: { x: [1, 2, 3, 4, 5], y: [52, 58, 65, 68, 77] }
  };

  VCS.defineTopic('regression', {
    tagline: 'Fit a line (or curve) that predicts a <b>number</b>, by choosing the parameters that make the <b>squared errors</b> as small as possible.',
    A: {
      what: 'Regression is <b>supervised learning for predicting a continuous value</b>. Linear regression models y ≈ w·x + b; multiple regression uses several features; polynomial regression adds powers of x to fit curves.',
      why: 'Scientists (Gauss and Legendre, early 1800s) needed the “best” line through noisy measurements of planets. The method of least squares gave a principled answer, and it remains the foundation of statistics and machine learning.',
      problem: 'Predict quantities — price, demand, temperature, exam score — and measure how strongly each feature affects the outcome.',
      where: 'House-price estimation (Zillow-style models), sales and demand forecasting, economics (effect of education on income), medicine (dose–response), as the baseline model in almost every ML project.',
      happens: 'For each candidate line, the vertical gaps (residuals) between points and the line are squared and averaged (MSE); the parameters that minimise MSE are found in closed form or by gradient descent.',
      model: '<b>A stretched rubber band through pins.</b> Each pin pulls the band towards itself with a force that grows with distance; the band settles where the total squared pull is smallest.',
      outcomes: ['Compute slope and intercept by least squares for a small dataset.', 'Compute residuals, MSE and R².', 'Explain gradient descent updates for w and b.', 'Recognise under- and overfitting with polynomial degree and train/test error.', 'State the main assumptions of linear regression.']
    },
    B: {
      title: 'Pricing used cars',
      story: 'A dealer notices older cars sell for less. She plots age against price for 50 cars and draws the straight line that best follows the cloud. For a new car to price, she reads the line. Some cars sit above the line (good condition), some below; the line minimises the overall squared distance to all of them.',
      life: [['🚗', 'Cars sold', 'Training examples.'], ['📅', 'Age', 'Feature x.'], ['💰', 'Price', 'Target y.'], ['📏', 'Best-fit line', 'Model ŷ = wx + b.'], ['↕️', 'Above/below the line', 'Residuals.']],
      tech: [['x', 'Feature(s)', 'Independent variables.'], ['y', 'Target', 'Continuous dependent variable.'], ['w, b', 'Slope and intercept', 'Learned parameters.'], ['MSE', 'Mean squared error', 'Average squared residual.'], ['R²', 'Coefficient of determination', 'Fraction of variance explained.']],
      map: [['Best-fit line', 'Least-squares solution', '“Best” means minimum squared vertical error, not shortest perpendicular distance.'], ['Reading a price off the line', 'Prediction ŷ', 'Predictions outside the data range (extrapolation) are unreliable.'], ['Cars above/below', 'Residuals', 'Patterns in residuals mean the model is missing structure (e.g. curvature).']],
      reality: 'Least squares is the maximum-likelihood solution if errors are independent, normally distributed with constant variance. Outliers have large squared residuals and can pull the line strongly; robust alternatives (Huber, MAE) reduce this.'
    },
    C: {
      intro: 'The model, the loss, and two ways to minimise it.',
      math: `<div class="formula"><span class="fp c5">ŷ</span> = <span class="fp c3">w</span>·x + <span class="fp c4">b</span>&nbsp;&nbsp;&nbsp; <span class="fp c6" data-tip="<b>Mean squared error</b>Average of squared residuals.">MSE</span> = (1/n) Σ (y<sub>i</sub> − ŷ<sub>i</sub>)²</div>
        <div class="grid g-2"><div class="formula" style="font-size:1.1rem"><b>Closed form (OLS)</b><br>w = Σ(x−x̄)(y−ȳ) / Σ(x−x̄)²,&nbsp; b = ȳ − w·x̄</div><div class="formula" style="font-size:1.1rem"><b>Gradient descent</b><br>w ← w − α·(−2/n)Σ x(y − ŷ)<br>b ← b − α·(−2/n)Σ (y − ŷ)</div></div>
        <div class="formula" style="font-size:1.1rem"><b>R²</b> = 1 − SSE/SST = 1 − Σ(y − ŷ)² / Σ(y − ȳ)² &nbsp;&nbsp; <b>Polynomial:</b> ŷ = b + w₁x + w₂x² + … + w<sub>d</sub>x<sup>d</sup></div>`,
      diagram: {
        w: 1100, h: 210, title: 'Regression training pipeline', desc: 'Training data feeds a model with parameters producing predictions; residuals give the MSE loss; either the normal equation or gradient descent updates parameters; the model is evaluated on test data with MSE and R squared.',
        nodes: [['d', 20, 60, 140, 80, 'Training data', '(x, y)', 'slate'], ['m', 190, 60, 150, 80, 'Model', 'ŷ = wx + b', 'blue'], ['r', 370, 60, 150, 80, 'Residuals', 'y − ŷ', 'red'], ['l', 550, 60, 150, 80, 'Loss', 'MSE', 'cyan'], ['o', 730, 60, 170, 80, 'Optimise', 'normal equation / GD', 'pink'], ['e', 930, 60, 150, 80, 'Evaluate', 'test MSE, R²', 'green']],
        edges: [['d', 'm', ''], ['m', 'r', 'ŷ'], ['r', 'l', ''], ['l', 'o', ''], ['o', 'm', 'new w, b', { via: [[815, 180], [265, 180]], dash: true }], ['o', 'e', '']]
      },
      legend: [['blue', 'Model'], ['red', 'Residuals'], ['pink', 'Optimiser'], ['green', 'Evaluation']]
    },
    D: {
      intro: 'Exam score vs hours studied. Watch residuals (red bars) and MSE as gradient descent moves the line, compare with the closed-form answer, then switch to the curved dataset and drag the polynomial degree to see <b>underfitting</b> and <b>overfitting</b> (train vs test error).',
      whatif: 'Set degree 9 on the curved data: training error almost vanishes while test error explodes — overfitting. Degree 1 underfits. The best test error is in between.',
      reality: 'Libraries solve OLS with QR/SVD decompositions (numerically stable) and add regularisation (Ridge = L2, Lasso = L1) to control overfitting.'
    },
    E: [
      ['Collect labelled data', 'Pairs (x, y): hours studied and exam score.', 'Supervised learning needs examples with answers.', 'Dataset', 'Observations', 'Training set (and a held-out test set)', 'Choose a model form.'],
      ['Choose a hypothesis', 'Start with a line ŷ = wx + b (initial guess).', 'The model family decides what shapes can be fitted.', 'Model', 'Parameters', 'Predictions ŷ', 'Measure error.'],
      ['Residuals and MSE', 'Residual eᵢ = yᵢ − ŷᵢ; MSE = mean of eᵢ².', 'Squaring penalises large errors and makes the loss smooth.', 'Loss function', 'y, ŷ', 'MSE', 'Reduce it.'],
      ['Gradient descent', 'Move w and b against the gradient of MSE, step size α.', 'Iteratively reaches the minimum (works for huge data).', 'Optimiser', 'Gradients', 'Updated w, b', 'Compare with closed form.'],
      ['Closed-form least squares', 'w = Sxy/Sxx, b = ȳ − w·x̄ (normal equation).', 'Exact minimum in one step for linear models.', 'OLS formula', 'Data sums', 'Optimal w, b', 'Evaluate.'],
      ['Evaluate with R²', 'R² = 1 − SSE/SST on test data.', 'Shows how much variance the model explains.', 'Metrics', 'Predictions', 'R², test MSE', 'Try more flexible models.'],
      ['Polynomial degree and overfitting', 'Add x², x³…; compare train vs test MSE as degree grows.', 'Flexibility trades bias for variance.', 'Model selection', 'Degrees 1…9', 'Best degree by test error', 'Regularise or choose.']
    ],
    F: [
      { term: 'Residual', def: 'The vertical difference between an observed value and the prediction: eᵢ = yᵢ − ŷᵢ.', purpose: 'Measures individual errors.', how: 'Positive when the point is above the line.', example: 'y = 65, ŷ = 64 → residual +1.', related: 'MSE, SSE', deep: '<p>For OLS with an intercept, residuals sum to exactly 0. Plot residuals vs ŷ: a curve suggests missing non-linearity; a funnel suggests non-constant variance (heteroscedasticity).</p>' },
      { term: 'Mean squared error', alias: ['mse', 'rmse', 'sse'], def: 'The average of squared residuals.', purpose: 'Loss minimised by least squares.', how: 'MSE = (1/n)Σ(yᵢ − ŷᵢ)²; RMSE = √MSE in the units of y.', example: 'Residuals 0, 0, 1, −2, 1 → MSE = 6/5 = 1.2.', related: 'MAE', deep: '<p>MAE (mean absolute error) is more robust to outliers; MSE is differentiable everywhere and gives the OLS closed form.</p>' },
      { term: 'Least squares (OLS)', alias: ['ols', 'normal equation', 'ordinary least squares'], def: 'Choosing parameters to minimise the sum of squared residuals.', purpose: 'Best-fit line in closed form.', how: 'w = Σ(x−x̄)(y−ȳ)/Σ(x−x̄)², b = ȳ − w·x̄; in matrix form θ = (XᵀX)⁻¹Xᵀy.', example: 'Slope 6, intercept 46 for the worked example.', related: 'Gradient descent', deep: '<p>The normal equation costs O(p³) for p features — fine for small p, but gradient descent scales better for very many features or rows.</p>' },
      { term: 'R² (coefficient of determination)', alias: ['r2', 'r squared', 'coefficient of determination'], def: 'Proportion of variance in y explained by the model.', purpose: 'Goodness of fit on a 0–1 scale (can be negative on test data).', how: 'R² = 1 − SSE/SST.', example: 'R² = 0.98 → the line explains 98% of score variation.', related: 'Adjusted R²', deep: '<p>Adding features never decreases training R², so use <b>adjusted R²</b> or test-set metrics to compare models with different numbers of features.</p>' },
      { term: 'Gradient descent', alias: ['learning rate'], def: 'Iterative minimisation by stepping against the gradient.', purpose: 'Fit models when closed forms are expensive or absent.', how: 'θ ← θ − α∇MSE.', example: 'α = 0.01, 200 iterations to converge.', related: 'Learning rate', deep: '<p>Feature scaling speeds convergence; too large α diverges. For linear regression MSE is convex, so GD reaches the global minimum.</p>' },
      { term: 'Polynomial regression', alias: ['polynomial'], def: 'Linear regression on powers of x: ŷ = b + w₁x + … + w_dx^d.', purpose: 'Fit curved relationships while staying linear in parameters.', how: 'Create features x, x², …, then use OLS.', example: 'Degree 2 captures a hump-shaped dose–response.', related: 'Overfitting', deep: '<p>High degrees oscillate wildly between and beyond data points (Runge’s phenomenon); regularise or choose degree by validation.</p>' },
      { term: 'Overfitting / underfitting', alias: ['overfitting', 'underfitting', 'bias-variance'], def: 'Overfitting: model fits noise (low train error, high test error). Underfitting: model too simple (both errors high).', purpose: 'Central trade-off of model complexity.', how: 'Compare training and validation/test error across complexity.', example: 'Degree 9 through 10 points: train MSE ≈ 0, test MSE huge.', related: 'Regularisation, cross-validation', deep: '<p>Bias–variance decomposition: expected test error = bias² + variance + irreducible noise.</p>' },
      { term: 'Assumptions', alias: ['linearity', 'homoscedasticity'], def: 'Linearity, independent errors, constant error variance (homoscedasticity), normally distributed errors (for inference), no perfect multicollinearity.', purpose: 'Justify inference and reliable predictions.', how: 'Check with residual plots, Q–Q plots, VIF.', example: 'Funnel-shaped residuals → heteroscedasticity.', related: 'Residual analysis', deep: '<p>Violations do not always hurt prediction, but they invalidate standard errors and p-values.</p>' }
    ],
    G: function () {
      const { x, y } = VCS.reg.example, r = VCS.reg.ols(x, y), f2 = v => VCS.fmt(v, 4);
      const yh = x.map(v => r.w * v + r.b), res = y.map((v, i) => v - yh[i]);
      const sse = res.reduce((s, e) => s + e * e, 0), sst = y.reduce((s, v) => s + (v - r.my) ** 2, 0);
      return {
        intro: 'Five students: hours studied (x) and exam score (y). Computed live.',
        steps: [
          ['Data and means', `<div class="calc">x: ${x.join(', ')}   y: ${y.join(', ')}\nx̄ = ${f2(r.mx)}   ȳ = ${f2(r.my)}</div>`],
          ['Sums of deviations', `<div class="table-wrap"><table class="data"><thead><tr><th>x</th><th>y</th><th class="num">x−x̄</th><th class="num">y−ȳ</th><th class="num">(x−x̄)(y−ȳ)</th><th class="num">(x−x̄)²</th></tr></thead><tbody>${x.map((v, i) => `<tr><td>${v}</td><td>${y[i]}</td><td class="num">${v - r.mx}</td><td class="num">${y[i] - r.my}</td><td class="num">${(v - r.mx) * (y[i] - r.my)}</td><td class="num">${(v - r.mx) ** 2}</td></tr>`).join('')}<tr><td colspan="4"><b>Σ</b></td><td class="num"><b>${r.sxy}</b></td><td class="num"><b>${r.sxx}</b></td></tr></tbody></table></div>`],
          ['Slope and intercept', `<div class="calc">w = Sxy / Sxx = ${r.sxy} / ${r.sxx} = <span class="hl">${f2(r.w)}</span>\nb = ȳ − w·x̄ = ${f2(r.my)} − ${f2(r.w)}×${f2(r.mx)} = <span class="hl">${f2(r.b)}</span>\nŷ = ${f2(r.w)}x + ${f2(r.b)}</div>`],
          ['Residuals, MSE, R²', `<div class="calc">ŷ: ${yh.map(f2).join(', ')}\nresiduals: ${res.map(f2).join(', ')}   (sum = ${f2(res.reduce((a, b) => a + b, 0))})\nSSE = ${f2(sse)}   MSE = ${f2(sse / x.length)}   RMSE = ${f2(Math.sqrt(sse / x.length))}\nSST = ${f2(sst)}   R² = 1 − ${f2(sse)}/${f2(sst)} = <span class="hl">${f2(1 - sse / sst)}</span></div>`],
          ['One gradient-descent step from w = 0, b = 0 (α = 0.01)', (() => { const n = x.length; const gw = (-2 / n) * x.reduce((s, v, i) => s + v * y[i], 0), gb = (-2 / n) * y.reduce((a, b) => a + b, 0); return `<div class="calc">∂MSE/∂w = (−2/n)Σx(y − 0) = ${f2(gw)}\n∂MSE/∂b = (−2/n)Σ(y − 0) = ${f2(gb)}\nw ← 0 − 0.01×(${f2(gw)}) = ${f2(-0.01 * gw)}\nb ← 0 − 0.01×(${f2(gb)}) = ${f2(-0.01 * gb)}</div><p>Many such steps converge to the same w, b as the closed form.</p>`; })()]
        ],
        result: `<p><b>ŷ = ${f2(r.w)}x + ${f2(r.b)}</b> with MSE ${f2(sse / x.length)} and R² ${f2(1 - sse / sst)}.</p>`,
        interpret: `Each extra hour of study is associated with about ${f2(r.w)} more marks; a student who studies 0 hours is predicted ${f2(r.b)} (extrapolation — treat with caution). The line explains about ${Math.round((1 - sse / sst) * 100)}% of the score variation.`,
        tryit: ['Using the fitted line, predict the score for 6 hours of study and give the residual if the student scored 80.', `<div class="calc">ŷ(6) = ${f2(r.w)}×6 + ${f2(r.b)} = <span class="hl">${f2(r.w * 6 + r.b)}</span>\nresidual = 80 − ${f2(r.w * 6 + r.b)} = <span class="hl">${f2(80 - r.w * 6 - r.b)}</span></div>`]
      };
    },
    H: {
      tables: [{ title: 'Linear vs polynomial vs logistic regression', head: ['Aspect', 'Linear', 'Polynomial', 'Logistic'], rows: [['Predicts', 'Number', 'Number', 'Class probability'], ['Form', 'wx + b', 'b + Σwₖxᵏ', 'σ(wx + b)'], ['Loss', 'MSE', 'MSE', 'Log-loss'], ['Shape', 'Straight line/plane', 'Curve', 'S-curve; linear boundary'], ['Risk', 'Underfitting curves', 'Overfitting at high degree', 'Linear boundary only']] }, { title: 'Closed form vs gradient descent', head: ['Aspect', 'Normal equation', 'Gradient descent'], rows: [['Iterations', 'None', 'Many'], ['Learning rate', 'Not needed', 'Must tune α'], ['Cost', 'O(p³) matrix inverse', 'O(np) per iteration'], ['Use when', 'Few features', 'Millions of rows/features, or no closed form']] }],
      choose: { options: ['Linear regression', 'Polynomial / feature terms', 'Tree ensemble'], questions: [['Does a scatter plot look roughly straight?', [3, 0, 1], [0, 2, 2], 'Use the simplest model that fits.'], ['Is the curve smooth and low-order (one bend)?', [0, 3, 1], [1, 0, 1], 'A degree-2/3 term captures it.'], ['Are there many interacting features and threshold effects?', [0, 0, 3], [2, 1, 0], 'Trees capture interactions automatically.'], ['Do you need interpretable coefficients?', [3, 1, 0], [0, 0, 2], 'Linear models are the most interpretable.']] }
    },
    I: {
      adv: [['Simple and interpretable', 'Coefficients are effects per unit.'], ['Fast', 'Closed form; scales well.'], ['Statistical theory', 'Confidence intervals and hypothesis tests.'], ['Strong baseline', 'Often surprisingly competitive.']],
      dis: [['Linear assumption', 'Misses curves unless features are engineered.'], ['Outlier-sensitive', 'Squared loss amplifies outliers.'], ['Multicollinearity', 'Correlated features → unstable coefficients.'], ['Extrapolation risk', 'Predictions beyond data range unreliable.']],
      lim: [['Classification targets', 'Use logistic regression or classifiers.'], ['Highly non-linear interactions', 'Use trees, ensembles, neural nets.'], ['Heavy outliers', 'Use robust regression.'], ['Time-dependent errors', 'Use time-series models.']],
      apps: [['Real estate', 'House-price models from size, location, age.'], ['Retail', 'Demand and price-elasticity estimation.'], ['Economics', 'Effect of education on wages.'], ['Engineering', 'Calibration curves.'], ['Medicine', 'Dose–response relationships.']]
    },
    J: {
      defs: [['Linear regression', `A ${kw('supervised')} method modelling a ${kw('continuous target')} as a ${kw('linear function')} of features, fitted by ${kw('least squares')}.`], ['R²', `${kw('Proportion of variance explained')}: 1 − SSE/SST.`], ['Overfitting', `Fitting ${kw('noise')} in training data: ${kw('low training error, high test error')}.`]],
      two: [['Write the least-squares formulas for slope and intercept.', '<p>w = Σ(x − x̄)(y − ȳ)/Σ(x − x̄)²; b = ȳ − w·x̄.</p>'], ['What is a residual?', '<p>yᵢ − ŷᵢ: the vertical distance between the observed value and the regression line.</p>'], ['Interpret R² = 0.85.', '<p>The model explains <mark class="kw">85% of the variance</mark> in the target.</p>']],
      five: [['Explain underfitting and overfitting using polynomial regression.', '<ul><li>Degree 1 on curved data: <mark class="kw">high bias</mark>, both errors high.</li><li>Degree 9: passes through points, <mark class="kw">high variance</mark>, test error high.</li><li>Moderate degree: lowest test error.</li><li>Detect with train/validation curves.</li><li>Fix with <mark class="kw">regularisation</mark>, more data, cross-validation.</li></ul>'], ['Compare the normal equation and gradient descent.', '<p>Use the Section H table (iterations, α, cost, when to use).</p>']],
      ten: [['Fit a least-squares regression line to the given data, compute MSE and R², and discuss assumptions and limitations.', '<p>Follow Section G (deviation table → w, b → residuals → MSE → R²), then list assumptions (linearity, independence, homoscedasticity, normality), discuss outliers/extrapolation, and conclude.</p>']],
      compare: [['Compare linear regression and logistic regression.', '<p>Task, output range, function, loss, solution method (see logistic-regression Section H).</p>']],
      numerical: [['x = 2, 4, 6, 8; y = 3, 7, 5, 9. Find the regression line.', (() => { const r = VCS.reg.ols([2, 4, 6, 8], [3, 7, 5, 9]); return `<div class="calc">x̄ = 5, ȳ = 6\nSxy = (−3)(−3) + (−1)(1) + (1)(−1) + (3)(3) = ${r.sxy}\nSxx = 9 + 1 + 1 + 9 = ${r.sxx}\nw = ${r.sxy}/${r.sxx} = <span class="hl">${VCS.fmt(r.w, 2)}</span>, b = 6 − ${VCS.fmt(r.w, 2)}×5 = <span class="hl">${VCS.fmt(r.b, 2)}</span></div>`; })()]],
      marks: '<ul class="mb-0"><li>Formulas: 2.</li><li>Correct w, b: 3.</li><li>MSE and R²: 3.</li><li>Assumptions/limitations: 2.</li></ul>',
      keywords: ['supervised', 'continuous target', 'least squares', 'residual', 'MSE', 'R²', 'gradient descent', 'normal equation', 'polynomial regression', 'overfitting', 'underfitting', 'assumptions']
    },
    K: [
      { t: 'num', q: 'Points (1,2), (2,4), (3,6). What is the least-squares slope?', a: 2, tol: 0.001, why: 'Perfect line y = 2x: Sxy = 4, Sxx = 2.' },
      { t: 'num', q: 'y = 10, 12, 14 with predictions 11, 12, 13. What is the MSE?', a: 0.6667, tol: 0.01, why: 'Residuals −1, 0, 1 → (1 + 0 + 1)/3 = 0.667.' },
      { t: 'mcq', q: 'R² = 0 means…', o: ['Perfect fit', 'The model is no better than predicting the mean', 'Negative slope', 'All residuals are zero'], a: 1, why: 'SSE = SST: the model explains none of the variance.', no: ['That is R² = 1.', null, 'R² does not encode sign.', 'That is R² = 1.'] },
      { t: 'tf', q: 'True or false: increasing polynomial degree always reduces test error.', a: false, why: 'False. It reduces training error, but test error eventually rises (overfitting).' },
      { t: 'fill', q: 'The vertical difference y − ŷ is called the ____.', a: ['residual', 'error'], why: 'Residuals are what least squares squares and sums.' },
      { t: 'scn', q: 'Training R² = 0.99 but test R² = 0.40 with a degree-12 polynomial. Best action?', o: ['Increase degree', 'Reduce degree or add regularisation and use cross-validation', 'Remove the test set', 'Use more iterations'], a: 1, why: 'Classic overfitting.', no: ['Worse.', null, 'Hides the problem.', 'Not the issue.'] },
      { t: 'order', q: 'Order one gradient-descent iteration for linear regression.', o: ['Predict ŷ for all points', 'Compute residuals y − ŷ', 'Compute gradients of MSE', 'Update w and b with learning rate α'], why: 'Forward pass, error, gradient, update.' },
      { t: 'match', q: 'Match the symptom to the issue.', o: [['Curved residual pattern', 'Missing non-linearity'], ['Funnel-shaped residuals', 'Heteroscedasticity'], ['Huge coefficient swings when adding a feature', 'Multicollinearity'], ['Low train error, high test error', 'Overfitting']], why: 'Residual diagnostics.' },
      { t: 'mcq', q: 'Which is more robust to outliers?', o: ['MSE', 'MAE', 'R²', 'SSE'], a: 1, why: 'Absolute errors grow linearly, squared errors quadratically.', no: ['Squares amplify outliers.', null, 'Derived from squared errors.', 'Squared.'] },
      { t: 'tf', q: 'True or false: OLS residuals (with an intercept) always sum to zero.', a: true, why: 'True; it follows from setting ∂SSE/∂b = 0.' }
    ],
    L: { scenario: 'A friend selling handmade candles wants to predict next month’s sales from the amount spent on Instagram ads.', model: '<p>“Plot ad spend against sales for past months and fit the <b>best straight line</b>. ‘Best’ means the line that makes the squared vertical gaps between your dots and the line — the <b>residuals</b> — as small as possible on average (that’s the <b>MSE</b>). The slope tells you roughly how many extra candles each extra rupee of ads brings. <b>R²</b> tells you how much of the ups and downs the line explains. Don’t trust it far outside the spend you’ve tried, and if the dots curve (ads stop helping after a point) a curved model fits better — but too wiggly a curve just memorises the past (<b>overfitting</b>), so test on a month you held back.”</p>', checklist: ['Best-fit line by least squares', 'Residuals and MSE', 'Slope interpretation', 'R²', 'Extrapolation caution', 'Over/underfitting with curves'] },
    M: {
      myths: [['Least squares minimises perpendicular distance.', 'It minimises vertical (y-direction) squared distances.', ''], ['High R² proves causation.', 'R² measures fit, not cause.', ''], ['Polynomial regression is non-linear regression.', 'It is linear in the parameters.', ''], ['More features always improve the model.', 'Training R² rises but test performance can fall.', ''], ['Gradient descent finds a different answer from OLS.', 'For linear regression both reach the same global minimum (MSE is convex).', '']],
      sheet: { def: 'Supervised prediction of a continuous target; linear model fitted by least squares (closed form or gradient descent).', flow: 'data → ŷ = wx + b → residuals → MSE → minimise (OLS w = Sxy/Sxx, b = ȳ − wx̄ | GD) → evaluate test MSE, R² → choose complexity', points: ['Residual = y − ŷ; MSE = mean squared residual.', 'R² = 1 − SSE/SST.', 'GD: θ ← θ − α∇MSE.', 'Polynomial = linear in parameters.', 'Overfitting: low train, high test error.'], keywords: ['least squares', 'residual', 'MSE', 'R²', 'overfitting'], formula: 'w = Σ(x−x̄)(y−ȳ)/Σ(x−x̄)²' }
    }
  });
})();
