/* VisualCS content — Time series (sections A–M). Simulation: js/viz/time-series.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  /** Classical additive decomposition helpers shared by the worked example and the simulation. */
  VCS.ts = {
    /** Centered moving average for an even period p (2×p-MA) or odd p. Returns array with nulls at the ends. */
    cma(y, p) {
      const n = y.length, out = new Array(n).fill(null), h = Math.floor(p / 2);
      for (let t = h; t < n - h; t++) {
        if (p % 2) { let s = 0; for (let k = -h; k <= h; k++) s += y[t + k]; out[t] = s / p; }
        else { let s = y[t - h] / 2 + y[t + h] / 2; for (let k = -h + 1; k <= h - 1; k++) s += y[t + k]; out[t] = s / p; }
      }
      return out;
    },
    /** Additive decomposition y = T + S + R. */
    decompose(y, p) {
      const T = VCS.ts.cma(y, p);
      const sums = new Array(p).fill(0), cnt = new Array(p).fill(0);
      y.forEach((v, t) => { if (T[t] != null) { sums[t % p] += v - T[t]; cnt[t % p]++; } });
      let S = sums.map((s, i) => (cnt[i] ? s / cnt[i] : 0));
      const mean = S.reduce((a, b) => a + b, 0) / p; S = S.map(s => s - mean);
      const seasonal = y.map((_, t) => S[t % p]);
      const R = y.map((v, t) => (T[t] == null ? null : v - T[t] - seasonal[t]));
      // linear trend fitted to the moving average for forecasting
      const pts = T.map((v, t) => [t, v]).filter(q => q[1] != null);
      const mx = pts.reduce((s, q) => s + q[0], 0) / pts.length, my = pts.reduce((s, q) => s + q[1], 0) / pts.length;
      const slope = pts.reduce((s, q) => s + (q[0] - mx) * (q[1] - my), 0) / pts.reduce((s, q) => s + (q[0] - mx) ** 2, 0);
      const icpt = my - slope * mx;
      return { T, S, seasonal, R, slope, icpt, forecast: h => Array.from({ length: h }, (_, k) => { const t = y.length + k; return icpt + slope * t + S[t % p]; }) };
    },
    /** Seeded monthly sales series: trend + seasonality + noise. */
    series(seed, n = 48) {
      const r = VCS.rng(seed); const pat = [-10, -12, -4, 0, 3, 6, 10, 12, 5, -2, -6, -2];
      return Array.from({ length: n }, (_, t) => Math.round((100 + 1.8 * t + pat[t % 12] + r.normal(0, 3.5)) * 10) / 10);
    },
    quarterly: [120, 95, 110, 160, 130, 104, 121, 175, 142, 112, 131, 188]
  };

  VCS.defineTopic('time-series', {
    tagline: 'Observations ordered in time hide a <b>trend</b>, a repeating <b>seasonal</b> pattern and random <b>residuals</b>. Separate them, then <b>forecast</b> the future.',
    A: {
      what: 'A time series is a sequence of observations recorded at successive, usually equally spaced, points in time. Time-series analysis studies its structure (trend, seasonality, cycles, noise) and uses it to forecast.',
      why: 'Ordinary statistics assumes observations are independent, but today’s sales depend on yesterday’s and on the season. Businesses, economists and engineers needed methods that respect time order to plan stock, staff and budgets.',
      problem: 'Understand how a quantity evolves and predict future values with quantified uncertainty: demand, prices, traffic, energy load.',
      where: 'Retail demand forecasting (Walmart, Amazon), electricity load forecasting, stock and exchange-rate analysis, weather and climate, website traffic and server capacity planning, epidemiology.',
      happens: 'Observations are ordered; a moving average estimates the trend; averaging the detrended values by season gives seasonal indices; what is left is residual noise; trend + seasonality are projected forward.',
      model: '<b>A song with a rising volume.</b> The volume slider is the trend, the chorus that repeats every verse is seasonality, and the crackle is noise. Forecasting = keep turning the volume and keep the chorus.',
      outcomes: ['Identify trend, seasonality, cycles and irregular components.', 'Compute simple and centred moving averages.', 'Perform additive decomposition and compute seasonal indices.', 'Make a trend + seasonal forecast.', 'Explain stationarity, differencing and the intuition of ARIMA.']
    },
    B: {
      title: 'Ice-cream shop sales',
      story: 'An ice-cream shop’s sales grow every year as the town grows (trend), spike every summer and dip every winter (seasonality), and jump randomly on unexpected hot days or a nearby festival (irregular). To plan next summer’s stock, the owner needs to separate the growth from the summer spike from the random noise.',
      life: [['📈', 'Town growing every year', 'Trend.'], ['☀️', 'Summer peak, winter dip', 'Seasonality (fixed period).'], ['🎪', 'Random festival day', 'Irregular / residual.'], ['🏗️', 'Multi-year boom and bust', 'Cycle (no fixed period).'], ['🔮', 'Planning next summer', 'Forecast.']],
      tech: [['T', 'Trend Tₜ', 'Long-run movement.'], ['S', 'Seasonal Sₜ', 'Repeats every period p (12 months, 4 quarters, 7 days).'], ['R', 'Residual Rₜ', 'What remains: ideally random.'], ['MA', 'Moving average', 'Smooths out seasonality and noise to reveal trend.'], ['∇', 'Differencing', 'yₜ − yₜ₋₁ removes trend; yₜ − yₜ₋ₚ removes seasonality.']],
      map: [['Growth of the town', 'Trend component', 'Trends can change direction; a straight line is only an approximation.'], ['Every summer', 'Seasonal component with period p', 'Seasonality has a fixed, known period; business cycles do not.'], ['Random festival days', 'Residual', 'Residuals should look like white noise; patterns left in them mean the model missed something.']],
      reality: 'Classical decomposition is simple but rigid. Modern practice uses STL decomposition, exponential smoothing (Holt-Winters), ARIMA/SARIMA, Prophet, or machine-learning models — always validated on later, held-out time periods.'
    },
    C: {
      intro: 'The two classical decomposition models.',
      math: `<div class="grid g-2"><div class="formula"><b>Additive</b><br>y<sub>t</sub> = <span class="fp c1">T<sub>t</sub></span> + <span class="fp c3">S<sub>t</sub></span> + <span class="fp c2">R<sub>t</sub></span></div><div class="formula"><b>Multiplicative</b><br>y<sub>t</sub> = <span class="fp c1">T<sub>t</sub></span> × <span class="fp c3">S<sub>t</sub></span> × <span class="fp c2">R<sub>t</sub></span></div></div>
        <div class="formula" style="font-size:1.1rem"><b>Centred 2×4 moving average (quarterly):</b> T<sub>t</sub> = ( ½y<sub>t−2</sub> + y<sub>t−1</sub> + y<sub>t</sub> + y<sub>t+1</sub> + ½y<sub>t+2</sub> ) / 4</div>
        <div class="callout">Use <b>additive</b> when seasonal swings stay the same size as the level rises; <b>multiplicative</b> when they grow in proportion to the level (log-transform turns it additive).</div>`,
      diagram: {
        w: 1100, h: 230, title: 'Decomposition and forecasting pipeline', desc: 'Observed series goes to a moving average to estimate trend, the detrended series is averaged by season to get seasonal indices, residual is what remains; trend and seasonality are projected to forecast; differencing checks stationarity for ARIMA.',
        nodes: [['y', 20, 70, 130, 80, 'Observed yₜ', 'ordered data', 'slate'], ['ma', 180, 20, 160, 70, 'Moving average', '→ trend Tₜ', 'blue'], ['dt', 180, 130, 160, 70, 'Detrend', 'yₜ − Tₜ', 'teal'], ['si', 370, 130, 160, 70, 'Seasonal indices', 'average per season', 'green'], ['r', 560, 130, 160, 70, 'Residual', 'yₜ − Tₜ − Sₜ', 'red'], ['fc', 560, 20, 160, 70, 'Forecast', 'trend line + Sₜ', 'purple'], ['st', 760, 70, 160, 80, 'Stationarity', 'differencing ∇', 'amber'], ['ar', 950, 70, 130, 80, 'ARIMA', '(p, d, q)', 'pink']],
        edges: [['y', 'ma', ''], ['y', 'dt', ''], ['ma', 'dt', ''], ['dt', 'si', ''], ['si', 'r', ''], ['ma', 'fc', 'extrapolate'], ['si', 'fc', ''], ['y', 'st', '', { via: [[85, 215], [840, 215]] }], ['st', 'ar', '']]
      },
      legend: [['blue', 'Trend'], ['green', 'Seasonality'], ['red', 'Residual'], ['purple', 'Forecast']]
    },
    D: {
      intro: 'Four years of monthly sales appear point by point. Then the 2×12 centred moving average extracts the trend, monthly averages of the detrended values give seasonal indices, the remainder is residual, and trend + seasonality produce a 12-month forecast. Finally, differencing shows how to make the series stationary.',
      whatif: 'Click <b>New random data</b> to change the noise and see the decomposition adapt. Watch the residual panel: if it still showed a wave, the model would have missed structure.',
      reality: 'Forecast accuracy must be measured on a hold-out period after the training data (never a random split), with metrics such as MAE, RMSE or MAPE.'
    },
    E: [
      ['Collect ordered observations', 'Record values at equal time intervals and plot them in order.', 'Order is the information; shuffling would destroy it.', 'Data collection', 'Timestamps + values', 'Time series yₜ', 'Smooth to find trend.'],
      ['Estimate the trend', 'Compute a centred moving average over one full season (2×12 for monthly data).', 'Averaging a full season cancels seasonality and much noise.', 'Moving average', 'yₜ', 'Tₜ (missing at the ends)', 'Detrend.'],
      ['Estimate seasonality', 'Average yₜ − Tₜ for each month across years; centre the indices to sum to 0.', 'Isolates the repeating pattern.', 'Seasonal averaging', 'Detrended series', 'Seasonal indices Sₘ', 'Compute residuals.'],
      ['Compute residuals', 'Rₜ = yₜ − Tₜ − Sₜ.', 'What remains should be unpredictable noise.', 'Subtraction', 'yₜ, Tₜ, Sₜ', 'Rₜ', 'Forecast.'],
      ['Forecast', 'Fit a line to the trend, extrapolate, add the seasonal index of each future month.', 'Projects the systematic parts forward.', 'Trend model + seasonal indices', 'Tₜ, Sₘ', 'ŷ for future months', 'Check stationarity for ARIMA.'],
      ['Stationarity and differencing', 'Difference the series (∇yₜ = yₜ − yₜ₋₁, seasonal ∇₁₂) until its mean and variance are stable.', 'ARIMA models require (approximately) stationary input.', 'Differencing / tests (ADF)', 'yₜ', 'Stationary series', 'Fit ARIMA(p,d,q).']
    ],
    F: [
      { term: 'Trend', def: 'The long-term increase or decrease in the series.', purpose: 'Shows the underlying direction.', how: 'Estimated by moving averages, regression or smoothing.', example: 'Sales growing ~1.8 units per month.', related: 'Moving average', deep: '<p>A trend may be linear, exponential or change direction; local methods (LOESS in STL) capture changing trends.</p>' },
      { term: 'Seasonality', alias: ['seasonal'], def: 'A pattern that repeats with a fixed, known period.', purpose: 'Explains predictable ups and downs.', how: 'Seasonal indices = average deviation from trend for each season.', example: 'Peak every August, trough every February.', related: 'Cycle', deep: '<p>Cycles are rises and falls <b>without</b> a fixed period (business cycles), usually longer than a year — do not confuse them with seasonality.</p>' },
      { term: 'Residual (irregular)', alias: ['residual', 'irregular', 'noise'], def: 'What remains after removing trend and seasonality.', purpose: 'Checks model adequacy; captures random shocks.', how: 'Rₜ = yₜ − Tₜ − Sₜ (additive).', example: '+8 in a month with an unexpected promotion.', related: 'White noise', deep: '<p>Residuals should be uncorrelated with zero mean (white noise); autocorrelation left in residuals means more structure can be modelled.</p>' },
      { term: 'Moving average', alias: ['ma', 'centred moving average'], def: 'The average of a sliding window of consecutive observations.', purpose: 'Smooth noise and seasonality to reveal trend.', how: 'Odd window: centred directly; even window (e.g. 4, 12): 2×k-MA to centre.', example: '3-month MA of 10, 14, 12 = 12.', related: 'Exponential smoothing', deep: '<p>Not to be confused with the MA(q) term in ARIMA, which models the series as a combination of past forecast errors.</p>' },
      { term: 'Stationarity', alias: ['stationary'], def: 'A series whose mean, variance and autocorrelation do not change over time.', purpose: 'Required by ARIMA-type models.', how: 'Check with plots/ADF test; achieve by differencing or transforming.', example: 'Daily changes of a stock price are closer to stationary than prices.', related: 'Differencing', deep: '<p>Trend and seasonality make a series non-stationary. The <b>d</b> in ARIMA(p,d,q) is the number of differences applied.</p>' },
      { term: 'Differencing', def: 'Replacing yₜ with yₜ − yₜ₋₁ (or yₜ − yₜ₋ₚ for seasonal differencing).', purpose: 'Remove trend/seasonality to achieve stationarity.', how: 'Apply once or twice; seasonal differencing at lag p.', example: 'A linear trend becomes a constant after one difference.', related: 'ARIMA', deep: '<p>Over-differencing introduces artificial negative autocorrelation; difference only as much as needed.</p>' },
      { term: 'ARIMA', alias: ['sarima', 'autoregressive'], def: 'AutoRegressive Integrated Moving Average model ARIMA(p, d, q).', purpose: 'General-purpose forecasting for stationary-after-differencing series.', how: 'AR(p): regress on past values; I(d): differencing; MA(q): regress on past errors.', example: 'ARIMA(1,1,1); SARIMA adds seasonal terms.', related: 'Box-Jenkins', deep: '<p>Order selection uses ACF/PACF plots and AIC; the Box-Jenkins method iterates identification, estimation and diagnostic checking.</p>' },
      { term: 'Autocorrelation', alias: ['acf', 'lag'], def: 'Correlation of a series with a lagged copy of itself.', purpose: 'Reveals dependence and seasonality.', how: 'ACF at lag k = corr(yₜ, yₜ₋ₖ).', example: 'Strong ACF at lag 12 for monthly sales.', related: 'PACF', deep: '<p>PACF measures the correlation at lag k after removing shorter lags — used to pick p in AR models.</p>' }
    ],
    G: function () {
      const y = VCS.ts.quarterly, d = VCS.ts.decompose(y, 4), f = x => VCS.fmt(x, 2);
      const Q = i => `Y${Math.floor(i / 4) + 1}Q${(i % 4) + 1}`;
      const fc = d.forecast(4);
      return {
        intro: 'Quarterly sales (units) for 3 years. Additive model, period p = 4. All values computed live.',
        steps: [
          ['Data', `<div class="calc">${y.map((v, i) => `${Q(i)}:${v}`).join('  ')}</div>`],
          ['Centred 2×4 moving average (trend)', `<div class="calc">T(Y1Q3) = (½·120 + 95 + 110 + 160 + ½·130)/4 = ${f(d.T[2])}\n${d.T.map((v, i) => (v == null ? '' : `${Q(i)}: T = ${f(v)}`)).filter(Boolean).join('\n')}</div>`],
          ['Detrended values and seasonal indices', `<div class="calc">${y.map((v, i) => (d.T[i] == null ? '' : `${Q(i)}: ${v} − ${f(d.T[i])} = ${f(v - d.T[i])}`)).filter(Boolean).join('\n')}\n\nSeasonal indices (averaged per quarter, centred to sum 0):\nQ1 = ${f(d.S[0])}   Q2 = ${f(d.S[1])}   Q3 = ${f(d.S[2])}   Q4 = ${f(d.S[3])}</div>`],
          ['Residuals', `<div class="calc">${y.map((v, i) => (d.R[i] == null ? '' : `${Q(i)}: R = ${v} − ${f(d.T[i])} − (${f(d.S[i % 4])}) = ${f(d.R[i])}`)).filter(Boolean).join('\n')}</div>`],
          ['Forecast year 4', `<div class="calc">trend line fitted to Tₜ: T(t) = ${f(d.icpt)} + ${f(d.slope)}·t   (t = 0 for Y1Q1)\n${fc.map((v, k) => `Y4Q${k + 1}: ${f(d.icpt)} + ${f(d.slope)}×${12 + k} + (${f(d.S[k])}) = <span class="hl">${f(v)}</span>`).join('\n')}</div>`]
        ],
        result: `<p>Trend grows about <b>${f(d.slope)} units per quarter</b>; Q4 is the strongest season (+${f(d.S[3])}), Q2 the weakest (${f(d.S[1])}). Forecast for year 4: ${fc.map(v => Math.round(v)).join(', ')}.</p>`,
        interpret: 'Seasonal indices sum to zero in an additive model, so they shift the level up or down without changing the yearly total. Residuals are small relative to the seasonal swings, so the decomposition explains most of the variation.',
        tryit: ['Compute a simple (not centred) 3-period moving average for 10, 14, 12, 18, 16 and the first difference of the series.', '<div class="calc">MA(3): (10+14+12)/3 = 12, (14+12+18)/3 = 14.67, (12+18+16)/3 = 15.33\n∇y: 4, −2, 6, −2</div>']
      };
    },
    H: {
      tables: [{ title: 'Forecasting approaches', head: ['Method', 'Idea', 'Handles', 'Notes'], rows: [['Naive / seasonal naive', 'Next = last value (or same season last year)', 'Baseline', 'Always compare against it'], ['Moving average', 'Average of recent values', 'Level, smoothing', 'Lags behind trends'], ['Exponential smoothing (Holt-Winters)', 'Weighted average, recent weighted more', 'Level, trend, seasonality', 'Simple and strong'], ['ARIMA / SARIMA', 'Autoregression + differencing + error terms', 'Stationarised series', 'Needs order selection'], ['Regression with time features / ML', 'Predict from lags, calendar, external variables', 'Complex effects, covariates', 'Must respect time order']] }, { title: 'Time-series data vs cross-sectional data', head: ['Aspect', 'Time series', 'Cross-sectional'], rows: [['Order', 'Matters', 'Does not matter'], ['Independence', 'Observations correlated', 'Often assumed independent'], ['Validation', 'Train on past, test on future', 'Random split OK'], ['Example', 'Monthly sales of one shop', 'Sales of 100 shops in one month']] }],
      choose: { options: ['Seasonal naive', 'Holt-Winters', 'SARIMA', 'ML regression'], questions: [['Do you just need a quick baseline?', [3, 1, 0, 0], [0, 1, 1, 1], 'Seasonal naive is the benchmark everything must beat.'], ['Clear trend and seasonality, little else?', [0, 3, 2, 0], [1, 0, 1, 1], 'Holt-Winters models level, trend and season directly.'], ['Do external drivers (price, promotions, weather) matter?', [0, 0, 1, 3], [1, 1, 1, 0], 'Regression/ML can include covariates (ARIMAX too).']] }
    },
    I: {
      adv: [['Uses temporal structure', 'Exploits dependence other methods ignore.'], ['Interpretable decomposition', 'Trend and seasonal indices are easy to explain.'], ['Supports planning', 'Stock, staffing, budgets.'], ['Mature methods', 'Well-understood statistical theory.']],
      dis: [['Assumes past patterns continue', 'Structural breaks (e.g. COVID) break forecasts.'], ['End-point problem', 'Moving averages are missing at the ends.'], ['Rigid seasonality', 'Classical decomposition assumes constant seasonal pattern.'], ['Uncertainty grows', 'Long horizons are unreliable.']],
      lim: [['Sudden regime changes', 'Need intervention models or human judgement.'], ['Very short series', 'Not enough seasons to estimate seasonality.'], ['Random-split validation', 'Leaks future information — invalid.']],
      apps: [['Retail', 'Demand forecasting for replenishment.'], ['Energy', 'Electricity load forecasting.'], ['Finance', 'Volatility and price analysis.'], ['Web operations', 'Traffic and capacity planning.'], ['Public health', 'Seasonal illness tracking.']]
    },
    J: {
      defs: [['Time series', `A sequence of observations ${kw('ordered in time')} at ${kw('regular intervals')}.`], ['Components', `${kw('Trend')}, ${kw('seasonality')}, ${kw('cyclical')} and ${kw('irregular (residual)')} variation.`], ['Stationarity', `${kw('Constant mean, variance and autocorrelation')} over time.`]],
      two: [['Differentiate seasonal and cyclical variation.', '<p>Seasonal: <mark class="kw">fixed, known period</mark> (e.g. 12 months). Cyclical: rises and falls with <mark class="kw">no fixed period</mark>, usually longer than a year.</p>'], ['Why use a centred moving average for quarterly data?', '<p>A 4-period average is centred between quarters; averaging two consecutive 4-period MAs (<mark class="kw">2×4 MA</mark>) centres it on a quarter.</p>'], ['What is differencing?', '<p>yₜ − yₜ₋₁ (or yₜ − yₜ₋ₚ) to remove <mark class="kw">trend/seasonality</mark> and achieve <mark class="kw">stationarity</mark>.</p>']],
      five: [['Explain the components of a time series with a sketch.', '<p>Sketch a rising zig-zag line; label the overall slope (trend), the repeating waves (seasonality), a long slow wave (cycle) and jitter (irregular). Give one example of each.</p>'], ['Explain additive vs multiplicative decomposition.', '<ul><li>Additive: y = T + S + R; constant seasonal amplitude.</li><li>Multiplicative: y = T × S × R; amplitude grows with level.</li><li>Seasonal indices sum to 0 (additive) or average 1 (multiplicative).</li><li>Log transform converts multiplicative to additive.</li><li>Choose by inspecting the plot.</li></ul>']],
      ten: [['Using the given quarterly data, decompose the series by the moving-average method and forecast the next four quarters. Discuss limitations.', '<p>Reproduce Section G: centred MA, detrended values, seasonal indices, residuals, trend line and forecast, then discuss end-point loss, constant seasonality assumption, structural breaks and the need for hold-out validation.</p>']],
      compare: [['Compare moving averages and exponential smoothing.', '<div class="table-wrap"><table><thead><tr><th>Point</th><th>Moving average</th><th>Exponential smoothing</th></tr></thead><tbody><tr><td>Weights</td><td>Equal within window</td><td>Exponentially decaying</td></tr><tr><td>Memory</td><td>Last k values</td><td>All past values</td></tr><tr><td>Parameter</td><td>Window k</td><td>α (and β, γ in Holt-Winters)</td></tr><tr><td>Responsiveness</td><td>Lags trends</td><td>Tunable via α</td></tr></tbody></table></div>']],
      numerical: [['Sales: 20, 24, 22, 28, 26, 30. Compute 3-period moving averages, and the first differences.', '<div class="calc">MA(3): 22.00, 24.67, 25.33, 28.00\n∇y: 4, −2, 6, −2, 4</div>']],
      marks: '<ul class="mb-0"><li>Components defined: 2.</li><li>Correct MA/trend: 3.</li><li>Seasonal indices + residuals: 3.</li><li>Forecast + limitations: 2.</li></ul>',
      keywords: ['trend', 'seasonality', 'cyclical', 'irregular / residual', 'moving average', 'additive model', 'multiplicative model', 'seasonal index', 'stationarity', 'differencing', 'ARIMA', 'forecast']
    },
    K: [
      { t: 'mcq', q: 'Ice-cream sales peak every July. This is…', o: ['Trend', 'Seasonality', 'Cycle', 'Residual'], a: 1, why: 'A repeating pattern with a fixed annual period.', no: ['Trend is long-run direction.', null, 'Cycles have no fixed period.', 'Residual is unexplained.'] },
      { t: 'num', q: '3-period simple moving average of 30, 36, 42?', a: 36, tol: 0, why: '(30 + 36 + 42)/3 = 36.' },
      { t: 'num', q: 'First difference of the series 5, 8, 12 at t = 3 (i.e. y₃ − y₂)?', a: 4, tol: 0, why: '12 − 8 = 4.' },
      { t: 'tf', q: 'True or false: in an additive model the seasonal indices sum to zero over one period.', a: true, why: 'True. They only redistribute the level within a year.' },
      { t: 'fill', q: 'A series with constant mean and variance over time is called ____.', a: ['stationary'], why: 'Stationarity is required by ARIMA-type models.' },
      { t: 'scn', q: 'You split monthly sales randomly into train/test and get excellent accuracy, but forecasts fail in production. Why?', o: ['Too few features', 'Random splits leak future information; test on the most recent period instead', 'The model is too simple', 'Seasonality does not exist'], a: 1, why: 'Time order must be respected: train on the past, test on the future.', no: ['Not the main issue.', null, 'Not the cause.', 'Not the cause.'] },
      { t: 'order', q: 'Order classical decomposition.', o: ['Plot the series', 'Compute centred moving average (trend)', 'Detrend: y − T', 'Average by season → seasonal indices', 'Residual = y − T − S', 'Extrapolate trend + add seasonal index'], why: 'Trend first, then season, then residual, then forecast.' },
      { t: 'match', q: 'Match ARIMA letters to meaning.', o: [['AR (p)', 'Regression on past values'], ['I (d)', 'Number of differences'], ['MA (q)', 'Regression on past forecast errors'], ['S in SARIMA', 'Seasonal terms']], why: 'Box-Jenkins model structure.' },
      { t: 'mcq', q: 'Seasonal swings get larger as sales grow. Which model fits?', o: ['Additive', 'Multiplicative', 'Neither', 'Only ARIMA'], a: 1, why: 'Proportional seasonality → multiplicative (or log + additive).', no: ['Assumes constant amplitude.', null, 'Multiplicative fits.', 'Not required.'] },
      { t: 'tf', q: 'True or false: a 2×12 centred moving average loses 6 values at each end of a monthly series.', a: true, why: 'True. Half a window on each side has no complete average.' }
    ],
    L: { scenario: 'A friend running a tuition centre sees enrolments rising every year but always dropping in December, and wants to plan teacher hiring for next year.', model: '<p>“Your enrolments have three parts. There’s a <b>trend</b> — the steady growth year on year — which we can see by averaging over a whole year at a time (a <b>moving average</b>), because that cancels the monthly ups and downs. There’s <b>seasonality</b>: every December drops and every exam season peaks by about the same amount — we measure that by averaging each month’s difference from the trend. What’s left is random noise. To <b>forecast</b>, we extend the trend line into next year and add each month’s seasonal effect, so you hire for the predicted peaks. Check the forecast against this year’s actual months, and remember a sudden change — like a new competitor — breaks the pattern.”</p>', checklist: ['Trend via moving average', 'Seasonality as repeating monthly effect', 'Residual / noise', 'Forecast = trend + seasonal', 'Validate on later data', 'Structural breaks limitation'] },
    M: {
      myths: [['Seasonality and cycles are the same.', 'Seasonality has a fixed period; cycles do not.', ''], ['A moving average forecasts the future well by itself.', 'It lags trends and cannot extrapolate seasonality alone.', ''], ['Random train/test splits are fine.', 'Always test on the future.', ''], ['Residuals should be zero.', 'They should be random (white noise), not zero.', ''], ['More differencing is always better.', 'Over-differencing adds artificial patterns.', '']],
      sheet: { def: 'Analysis of observations ordered in time: decompose into trend, seasonality, cycle and residual; forecast forward.', flow: 'yₜ → centred MA (trend) → detrend → seasonal indices → residual → forecast = trend line + Sₘ ; stationarity via ∇ → ARIMA(p,d,q)', points: ['Additive y = T + S + R; multiplicative y = T × S × R.', '2×p centred MA for even periods.', 'Seasonal indices sum to 0 (additive).', 'Stationary: constant mean/variance; difference to achieve.', 'Validate on future data only.'], keywords: ['trend', 'seasonality', 'moving average', 'stationarity', 'forecast'], formula: 'yₜ = Tₜ + Sₜ + Rₜ' }
    }
  });
})();
