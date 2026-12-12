/* VisualCS content — Sensor characteristics (sensitivity, offset, non-linearity, dead-band, saturation, hysteresis, noise), calibration, accuracy vs precision, filtering, and reliability (MTBF, availability, series/parallel) (sections A–M). Simulation: js/viz/sensors-reliability.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  /* A temperature sensor whose ideal output is 10 mV/°C over 0–100 °C. */
  const IDEAL = { gain: 0.01, offset: 0, bow: 0, dead: 0, sat: 5, hyst: 0, noise: 0 };
  const PRESET = { gain: 0.0104, offset: 0.05, bow: 0.000012, dead: 4, sat: 1.2, hyst: 3, noise: 0.006 };
  /** Output voltage for input x (°C). dir = +1 rising, −1 falling (hysteresis); r = rng for noise. */
  function out(x, P, dir = 1, r = null) {
    const xe = x - dir * P.hyst / 2, xd = Math.max(0, xe - P.dead);
    const xb = Math.min(xd, 100); let y = P.offset + P.gain * xd + P.bow * xb * (100 - xb);
    if (r && P.noise) y += r.normal() * P.noise;
    return Math.min(P.sat, y);
  }
  /** Two-point calibration from noise-free readings at x1 and x2: corrected x̂ = (y − b)/m. */
  function calibrate(P, x1, x2) {
    const Q = { ...P, noise: 0 }, y1 = out(x1, Q), y2 = out(x2, Q), m = (y2 - y1) / (x2 - x1), b = y1 - m * x1;
    const errs = []; for (let x = 0; x <= 100; x += 1) { const yr = out(x, Q), raw = yr / IDEAL.gain, cor = (yr - b) / m; errs.push({ x, raw: raw - x, cor: cor - x }); }
    const worst = k => errs.reduce((a, e) => Math.max(a, Math.abs(e[k])), 0);
    return { y1, y2, m, b, errs, rawMax: worst('raw'), corMax: worst('cor'), read: y => (y - b) / m };
  }
  /** Repeated readings of a constant input: accuracy (bias) and precision (spread). */
  function repeat(P, x, n, seed, k = 1) {
    const r = VCS.rng(seed || 9), raw = Array.from({ length: n }, () => out(x, P, 1, r) / IDEAL.gain);
    const flt = raw.map((_, i) => { const w = raw.slice(Math.max(0, i - k + 1), i + 1); return w.reduce((s, v) => s + v, 0) / w.length; });
    const stat = a => { const m = a.reduce((s, v) => s + v, 0) / a.length, sd = Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / (a.length - 1)); return { mean: m, sd, bias: m - x }; };
    return { raw, flt, r: stat(raw), f: stat(flt.slice(k - 1)) };
  }
  // Reliability
  const mtbf = (hours, failures) => hours / failures;
  const R = (t, m) => Math.exp(-t / m);
  const series = rs => rs.reduce((a, b) => a * b, 1);
  const parallel = rs => 1 - rs.reduce((a, b) => a * (1 - b), 1);
  const availability = (m, mttr) => m / (m + mttr);
  /** System = series of blocks, each block = n identical units in parallel. */
  function system(blocks, t) { const parts = blocks.map(b => ({ ...b, Ru: R(t, b.mtbf), Rb: parallel(Array(b.n).fill(R(t, b.mtbf))) })); return { parts, R: series(parts.map(p => p.Rb)) }; }
  const BLOCKS = [{ name: 'Temperature sensor', mtbf: 109500, n: 1 }, { name: 'Microcontroller', mtbf: 500000, n: 1 }, { name: 'Radio', mtbf: 250000, n: 1 }, { name: 'Power supply', mtbf: 150000, n: 1 }];
  VCS.sens = { IDEAL, PRESET, out, calibrate, repeat, mtbf, R, series, parallel, availability, system, BLOCKS };

  VCS.defineTopic('sensors-reliability', {
    tagline: 'A sensor turns a physical quantity into a voltage — but never perfectly. Its <b>transfer function</b> has offset, wrong slope, curvature, a dead-band, a ceiling, hysteresis and noise. <b>Calibration</b> removes systematic errors, <b>filtering</b> reduces random ones, and <b>reliability</b> maths (MTBF, series, parallel, availability) tells you how long the whole device keeps working.',
    A: {
      what: 'Sensors convert physical quantities (temperature, light, pressure, motion, chemistry) into electrical signals; actuators do the reverse. Sensors are classified as active or passive, continuous or discrete, primary or secondary, absolute or relative. A practical sensor’s transfer function deviates from the ideal straight line: sensitivity (slope) error, offset (bias), non-linearity, dead-band, saturation, hysteresis, limited repeatability and noise. Accuracy is closeness to the true value; precision is the spread of repeated readings. Sensor modules add amplification, filtering, ADC and calibration on board; MEMS sensors integrate mechanics and electronics on one chip. Reliability is described by MTBF/MTTF/MTTR and combined with redundancy (parallel) and dependency (series).',
      why: 'An IoT system is only as good as its measurements. Uncalibrated sensors give confidently wrong numbers; noisy ones trigger false alarms; a single failing sensor in a remote site can blind the whole system for weeks. Engineers must quantify and correct sensor errors and design for reliability.',
      problem: 'Turn imperfect sensor outputs into trustworthy measurements, and predict and improve how long the device keeps working.',
      where: 'Temperature/humidity and air-quality nodes, soil moisture probes, MEMS accelerometers and pressure sensors in phones and cars, medical vitals monitors, industrial pressure and flow transmitters, redundant sensors in aircraft fly-by-wire.',
      happens: 'Physical input → sensing element → conditioning (amplify, filter) → ADC → raw reading → apply calibration (gain and offset correction, maybe a look-up table for non-linearity) → filter noise (moving average) → engineering units. In parallel: field data gives MTBF; reliability R(t) = e<sup>−t/MTBF</sup>; redundancy multiplies failure probabilities.',
      model: '<b>A bathroom scale:</b> it reads 1 kg with nobody on it (offset), adds 2% to everyone (gain), barely moves for a cat (dead-band), stops at 150 kg (saturation), shows slightly different numbers if you step on slowly or jump on (hysteresis), and flickers by ±0.1 kg (noise). Check it with two known weights and you can correct the first two errors.',
      outcomes: ['Classify sensors (active/passive, continuous/discrete, primary/secondary, absolute/relative).', 'Identify sensitivity, offset, non-linearity, dead-band, saturation, hysteresis and noise on a transfer curve.', 'Perform a two-point calibration and evaluate the residual error.', 'Distinguish accuracy from precision and reduce noise by averaging.', 'Compute MTBF, MTTF, MTTR, R(t) and availability.', 'Compute series and parallel (redundant) system reliability.']
    },
    B: {
      title: 'The greenhouse thermometer that lied',
      story: 'A greenhouse controller opens vents above 30 °C. Its sensor should give 10 mV/°C, but this one gives 10.4 mV/°C with a 50 mV offset — at a true 26 °C it outputs 0.32 V, which the firmware reads as 32 °C and the vents open on a cool morning. Dipping the probe in iced water (0 °C) and boiling water (100 °C) gives two reference points; the firmware fits a line through them and corrects every reading, leaving only a small error from the sensor’s slight curvature. Readings also jitter by ±0.6 °C, so the firmware averages eight samples. Because a failed sensor would cook the plants, a second sensor is added in parallel: one-year reliability rises from 92% to over 99%.',
      life: [['⚖️', 'Bathroom scale reading 1 kg empty', 'Offset.'], ['📈', 'Adds 2% to everyone', 'Gain (sensitivity) error.'], ['🐈', 'Doesn’t notice the cat', 'Dead-band.'], ['🧱', 'Stops at 150 kg', 'Saturation.'], ['🎯', 'Darts grouped but off-centre', 'Precise, not accurate.'], ['🛞', 'Spare tyre', 'Redundancy (parallel).']],
      tech: [['Transfer function', 'Output vs input curve', ''], ['Calibration', 'Map readings to true values', ''], ['Accuracy / precision', 'Bias / spread', ''], ['MTBF', 'Operating hours ÷ failures', ''], ['Redundancy', 'Parallel units', '']],
      map: [['32 °C instead of 26 °C', 'Gain + offset error', ''], ['Ice and boiling water', 'Two-point calibration', ''], ['Average 8 samples', 'Noise filtering', ''], ['Second sensor', 'Parallel reliability', '']],
      reality: 'Calibration points must be traceable references; real sensors drift with age and temperature, so recalibration intervals matter. Constant failure rate (exponential reliability) applies to the useful-life part of the bathtub curve, not early failures or wear-out.'
    },
    C: {
      intro: 'From sensing element to a reliable measurement.',
      math: `<div class="formula">two-point calibration: m = (y₂ − y₁)/(x₂ − x₁), b = y₁ − m·x₁, x̂ = (y − b)/m &nbsp;&nbsp; averaging k samples: σ → σ/√k</div>
        <div class="formula" style="font-size:1rem">MTBF = operating time ÷ failures &nbsp; R(t) = e<sup>−t/MTBF</sup> &nbsp; series R = ∏Rᵢ &nbsp; parallel R = 1 − ∏(1 − Rᵢ) &nbsp; availability = MTBF/(MTBF + MTTR)</div>`,
      diagram: {
        w: 1100, h: 230, title: 'Sensor module signal chain', desc: 'The physical quantity acts on a sensing element. Its small signal is amplified and conditioned and filtered, then converted by an analog-to-digital converter. Calibration corrects gain and offset errors and a digital filter reduces noise, producing a measurement in engineering units that the application uses. Reference and control circuits support the chain.',
        nodes: [['ph', 20, 80, 130, 56, 'Physical input', '°C, Pa, lux', 'green'], ['se', 180, 80, 140, 56, 'Sensing element', 'thermistor, MEMS', 'amber'], ['amp', 350, 80, 150, 56, 'Amplify + filter', 'signal conditioning', 'purple'], ['adc', 530, 80, 110, 56, 'ADC', 'counts', 'blue'], ['cal', 670, 80, 150, 56, 'Calibrate', 'x̂ = (y − b)/m', 'blue'], ['flt', 850, 80, 110, 56, 'Filter', 'average', 'blue'], ['app', 990, 80, 100, 56, 'App', '°C', 'green'], ['ref', 350, 170, 150, 46, 'Reference / AGC', 'stable Vref', 'slate']],
        edges: [['ph', 'se', ''], ['se', 'amp', ''], ['amp', 'adc', ''], ['adc', 'cal', ''], ['cal', 'flt', ''], ['flt', 'app', ''], ['ref', 'amp', '']]
      },
      legend: [['amber', 'Sensor'], ['purple', 'Analog'], ['blue', 'Digital']]
    },
    D: {
      intro: 'Three views. <b>Transfer curve</b>: start from an ideal 10 mV/°C sensor and add one imperfection per frame — offset and gain error, curvature, dead-band and saturation, hysteresis, noise — then calibrate with two reference points and see the residual error. <b>Accuracy &amp; precision</b>: repeated readings of a constant 40 °C, before and after a moving-average filter. <b>Reliability</b>: a series chain of sensor, microcontroller, radio and power supply; add redundant sensors and watch R(t) and the weakest link.',
      whatif: 'Move the calibration points close together (e.g. 40 and 60 °C) — the curvature error at the ends grows. Increase the moving-average window to 16 and see the spread shrink by about 4×, but notice the filter cannot remove bias. Add a second and third sensor in parallel and see diminishing returns.',
      reality: 'The transfer function is computed from the model y = offset + gain·x + bow·x(100 − x) with dead-band, hysteresis shift, saturation and Gaussian noise; calibration and reliability use exactly the formulas above.'
    },
    E: [
      ['Characterise the sensor', 'Measure output vs input: slope, offset, linearity, dead-band, range, hysteresis, noise.', 'Know the errors.', 'Engineer', 'Test inputs', 'Transfer curve', 'Calibrate.'],
      ['Calibrate', 'Read known references (two points or more) and fit a correction.', 'Remove systematic error.', 'Engineer / firmware', 'Reference readings', 'Gain, offset (LUT)', 'Measure.'],
      ['Measure repeatedly', 'Assess accuracy (bias) and precision (spread) at fixed inputs.', 'Quantify uncertainty.', 'Engineer', 'Readings', 'Bias, σ', 'Filter.'],
      ['Filter noise', 'Average k samples (moving average), median filter, etc.', 'Reduce random error by ~√k.', 'Firmware', 'Noisy readings', 'Smoothed', 'Use.'],
      ['Estimate reliability', 'MTBF from field data; R(t) = e^(−t/MTBF); availability with MTTR.', 'Plan maintenance.', 'Engineer', 'Failure data', 'R(t), A', 'Design.'],
      ['Design for reliability', 'Combine blocks in series; add redundancy (parallel) where the weakest link is.', 'Meet the target.', 'Engineer', 'Block R', 'System R', 'Deploy.']
    ],
    F: [
      { term: 'Sensor classification', alias: ['sensor', 'transducer', 'active sensor', 'passive sensor', 'primary sensor', 'secondary sensor', 'absolute sensor', 'relative sensor', 'continuous sensor', 'discrete sensor', 'actuator'], def: 'Active sensors need external power; passive ones generate output themselves. Continuous vs discrete output; primary (direct to voltage/current) vs secondary (via another electrical property); absolute vs relative (to a reference).', purpose: 'Choose and interface sensors correctly.', how: 'Look at energy source, output type and conversion chain.', example: 'LDR: passive element in a powered divider, continuous, secondary (resistance), relative to the supply.', related: 'Transfer function', deep: '<p>Capacitive soil-moisture sensor: active, continuous, indirect (capacitance → timing → voltage).</p>' },
      { term: 'Sensitivity, offset and linearity', alias: ['sensitivity', 'gain error', 'offset', 'bias', 'zero error', 'linearity', 'non linearity', 'transfer function', 'span'], def: 'Sensitivity is the slope Δoutput/Δinput; offset is the output at zero input; non-linearity is the deviation from a straight line.', purpose: 'Describe systematic errors.', how: 'Fit a line to measured points; report max deviation as % of span.', example: '10.4 mV/°C instead of 10, plus 50 mV offset.', related: 'Calibration', deep: '<p>Non-linearity is often fixed with a look-up table or polynomial fit (e.g. Steinhart–Hart for thermistors).</p>' },
      { term: 'Dead-band, saturation and hysteresis', alias: ['dead band', 'deadband', 'dead zone', 'saturation', 'range', 'hysteresis', 'repeatability'], def: 'Dead-band: inputs that produce no output change. Saturation: output stops increasing beyond the range. Hysteresis: output depends on whether the input is rising or falling. Repeatability: same output for the same input under the same conditions.', purpose: 'Know the usable range and memory effects.', how: 'Sweep the input up and down.', example: 'A pressure sensor reading 2 kPa lower on the way down.', related: 'Transfer function', deep: '<p>Hysteresis comes from friction, magnetism or material relaxation.</p>' },
      { term: 'Noise and filtering', alias: ['noise', 'snr', 'signal to noise ratio', 'moving average', 'filter', 'median filter', 'averaging'], def: 'Random fluctuations on the output; SNR compares signal to noise. Averaging k independent samples reduces the standard deviation by √k.', purpose: 'Stable readings.', how: 'Moving average, median (for spikes), exponential smoothing.', example: '8-sample average: σ 0.6 °C → ~0.21 °C.', related: 'Precision', deep: '<p>Filtering adds lag and cannot remove bias.</p>' },
      { term: 'Accuracy vs precision', alias: ['accuracy', 'precision', 'trueness', 'resolution', 'uncertainty'], def: 'Accuracy: closeness of readings to the true value (low bias). Precision: closeness of repeated readings to each other (low spread).', purpose: 'Separate systematic and random error.', how: 'Mean − true = bias; standard deviation = spread.', example: 'Tightly grouped darts off the bull’s-eye: precise, inaccurate.', related: 'Calibration', deep: '<p>Calibration improves accuracy; filtering improves precision.</p>' },
      { term: 'Calibration', alias: ['calibration', 'two point calibration', 'one point calibration', 'look up table', 'lut', 'reference'], def: 'Measuring known references and computing a correction from readings to true values.', purpose: 'Remove gain and offset errors.', how: 'Two points give m and b; more points or a LUT handle non-linearity.', example: '0 °C → 0.050 V, 100 °C → 1.090 V → m = 10.4 mV/°C, b = 0.05 V.', related: 'Accuracy', deep: '<p>Place calibration points at the ends of the range used; recalibrate as sensors drift.</p>' },
      { term: 'MTBF, MTTF, MTTR and redundancy', alias: ['mtbf', 'mttf', 'mttr', 'failure rate', 'reliability', 'availability', 'series system', 'parallel system', 'redundancy', 'bathtub curve'], def: 'MTBF = operating time ÷ failures (repairable); MTTF for non-repairable parts; MTTR = mean repair time. R(t) = e^(−t/MTBF). Series systems need all parts (R = ∏Rᵢ); redundant parallel parts need one (R = 1 − ∏(1 − Rᵢ)). Availability = MTBF/(MTBF + MTTR).', purpose: 'Predict and improve uptime.', how: 'Find the weakest series block and add redundancy there.', example: 'Two sensors with R = 0.923 each in parallel: 1 − 0.077² = 0.994.', related: 'Fail-safe', deep: '<p>Redundancy only helps if failures are independent — a shared power supply is a common-mode failure.</p>' }
    ],
    G: function () {
      const S = VCS.sens, P = { ...S.PRESET, bow: 0, dead: 0, hyst: 0, noise: 0, sat: 5 }, cal = S.calibrate(P, 0, 100), y = S.out(26, P);
      const m = S.mtbf(50 * 8760, 4), r1 = S.R(8760, m), r2 = S.parallel([r1, r1]), mcu = S.R(8760, 500000), f = v => Math.round(v * 10000) / 10000, d = v => Math.round(v * 10) / 10;
      return {
        intro: 'A temperature sensor meant to give 10 mV/°C actually gives 10.4 mV/°C with a 0.05 V offset. Field data: 50 sensors ran a year (8 760 h each) with 4 failures.',
        steps: [
          ['Uncorrected reading', `<div class="calc">true 26 °C → y = 0.05 + 0.0104 × 26 = ${f(y)} V\nfirmware assumes 10 mV/°C → ${d(y / 0.01)} °C  (error ${d(y / 0.01 - 26)} °C)</div>`],
          ['Two-point calibration', `<div class="calc">0 °C → ${f(cal.y1)} V,  100 °C → ${f(cal.y2)} V\nm = (${f(cal.y2)} − ${f(cal.y1)}) / 100 = ${f(cal.m * 1000)} mV/°C,  b = ${f(cal.b)} V\nx̂ = (${f(y)} − ${f(cal.b)}) / ${f(cal.m)} = <span class="hl">${d(cal.read(y))} °C</span></div>`],
          ['MTBF and R(1 year)', `<div class="calc">MTBF = 50 × 8 760 / 4 = ${Math.round(m)} h\nR(8 760 h) = e^(−8760/${Math.round(m)}) = ${f(r1)}</div>`],
          ['Redundant pair', `<div class="calc">parallel: 1 − (1 − ${f(r1)})² = <span class="hl">${f(r2)}</span></div>`],
          ['With the microcontroller in series', `<div class="calc">MCU MTBF 500 000 h → R = ${f(mcu)}\nsystem = ${f(r2)} × ${f(mcu)} = ${f(r2 * mcu)}</div>`],
          ['Availability', `<div class="calc">MTTR 48 h: A = ${Math.round(m)} / (${Math.round(m)} + 48) = ${f(S.availability(m, 48))}</div>`]
        ],
        result: `<p>Calibration turns a ${d(y / 0.01 - 26)} °C error into ${d(cal.read(y) - 26)} °C. One sensor survives a year with probability ${f(r1)}; two in parallel ${f(r2)}. Now the microcontroller (${f(mcu)}) is the weakest link in the chain.</p>`,
        interpret: 'Systematic errors (gain, offset) are fixed by calibration; random errors by filtering; failures by redundancy where it buys the most — always re-check which block has become the weakest.',
        tryit: ['A sensor has MTBF 20 000 h. Probability it survives 1 000 h?', '<div class="calc">e^(−1000/20000) = e^(−0.05) = <span class="hl">0.951</span></div>']
      };
    },
    H: {
      tables: [
        { title: 'Error types and remedies', head: ['Error', 'Type', 'Symptom', 'Remedy'], rows: [['Offset', 'Systematic', 'Non-zero reading at zero', 'Calibration'], ['Gain', 'Systematic', 'Error grows with input', 'Calibration'], ['Non-linearity', 'Systematic', 'Curved response', 'Multi-point calibration / LUT'], ['Dead-band', 'Systematic', 'No response to small inputs', 'Choose another sensor / bias point'], ['Saturation', 'Range', 'Flat top', 'Range selection'], ['Hysteresis', 'Systematic (path)', 'Up ≠ down', 'Approach from one side; better sensor'], ['Noise', 'Random', 'Jitter', 'Filtering / averaging']] },
        { title: 'Reliability terms', head: ['Term', 'Meaning', 'Formula'], rows: [['MTBF', 'Mean time between failures (repairable)', 'operating time / failures'], ['MTTF', 'Mean time to failure (non-repairable)', 'operating time / failures'], ['MTTR', 'Mean time to repair', 'repair time / repairs'], ['R(t)', 'Probability of surviving to t', 'e^(−t/MTBF)'], ['Availability', 'Fraction of time working', 'MTBF/(MTBF + MTTR)']] }
      ],
      choose: { options: ['Calibrate', 'Filter', 'Add redundancy'], questions: [['Readings are steady but 3 °C too high', [3, 0, 0], [1, 0, 0], 'Bias.'], ['Readings jump ±1 °C around the right value', [0, 3, 0], [0, 1, 0], 'Noise.'], ['A single sensor failure would stop a safety system', [0, 0, 3], [0, 0, 1], 'Reliability.']] }
    },
    I: {
      adv: [['Calibration is cheap', 'Big accuracy gains.'], ['Averaging is free', 'Just code.'], ['MEMS sensors', 'Small, low power, robust.'], ['Redundancy', 'Large reliability gains.']],
      dis: [['Drift', 'Recalibration needed.'], ['Filter lag', 'Slower response.'], ['Redundancy cost', 'Weight, power, money.']],
      lim: [['Non-linearity', 'Two points are not enough.'], ['Common-mode failures', 'Shared causes defeat redundancy.'], ['Exponential model', 'Only in useful life.']],
      apps: [['Environmental monitoring', ''], ['Medical vitals', ''], ['Automotive MEMS', ''], ['Aircraft fly-by-wire', '']]
    },
    J: {
      defs: [['Sensitivity', `${kw('Change in output per unit change')} in input.`], ['Hysteresis', `Output depends on whether the input is ${kw('rising or falling')}.`], ['MTBF', `${kw('Operating time ÷ number of failures')}.`]],
      two: [['Distinguish accuracy and precision.', `<p>Accuracy: ${kw('closeness to true value')}; precision: ${kw('repeatability')} of readings.</p>`], ['Why does averaging reduce noise?', `<p>Random errors partly cancel; σ falls by ${kw('√k')}.</p>`], ['Series vs parallel reliability?', `<p>Series: ${kw('∏R')}; parallel: ${kw('1 − ∏(1 − R)')}.</p>`]],
      five: [['Perform a two-point calibration.', '<p>Section G.</p>'], ['Explain dead-band, saturation and hysteresis with sketches.', '<p>Section F, simulation frames.</p>']],
      ten: [['Analyse the measurement accuracy and reliability of a remote sensor node and propose improvements.', '<p>Error sources → calibration → filtering → MTBF/R(t) → weakest link → redundancy → availability.</p>']],
      numerical: [['Sensor reads 0.10 V at 0 and 2.10 V at 50 units. m, b, and x̂ for 1.30 V?', '<div class="calc">m = 0.04 V/unit, b = 0.10 → x̂ = 1.2/0.04 = <span class="hl">30</span></div>'], ['Three parts in series R = 0.99, 0.98, 0.95?', '<div class="calc"><span class="hl">0.9217</span></div>']],
      marks: '<ul class="mb-0"><li>Error identification: 3.</li><li>Calibration: 3.</li><li>Reliability: 3.</li><li>Recommendation: 1.</li></ul>',
      keywords: ['sensitivity', 'offset', 'linearity', 'hysteresis', 'dead-band', 'calibration', 'accuracy', 'precision', 'MTBF', 'redundancy']
    },
    K: [
      { t: 'mcq', q: 'A sensor reads 2 °C at 0 °C, 52 °C at 50 °C and 102 °C at 100 °C. The error is…', o: ['Gain', 'Offset', 'Hysteresis', 'Noise'], a: 1, why: 'Constant shift.', no: ['Slope correct.', null, 'No path effect.', 'Constant.'] },
      { t: 'num', q: 'Two-point calibration: 0 °C → 0.20 V, 100 °C → 1.20 V. True temperature for 0.65 V?', a: 45, tol: 0.1, why: 'm = 0.01, (0.65 − 0.2)/0.01.' },
      { t: 'tf', q: 'True or false: averaging many readings improves accuracy when the sensor has an offset.', a: false, why: 'Averaging reduces spread, not bias.' },
      { t: 'num', q: 'Averaging 16 independent samples reduces the noise standard deviation by what factor?', a: 4, tol: 0, why: '√16.' },
      { t: 'num', q: '200 units run 1 000 h each with 5 failures. MTBF in hours?', a: 40000, tol: 0, why: '200 000 / 5.' },
      { t: 'num', q: 'Two redundant sensors each with R = 0.9. System R?', a: 0.99, tol: 0.001, why: '1 − 0.1².' },
      { t: 'mcq', q: 'Darts tightly grouped but far from the centre show…', o: ['Accurate and precise', 'Precise but not accurate', 'Accurate but not precise', 'Neither'], a: 1, why: 'Low spread, high bias.', no: ['Not centred.', null, 'Not spread.', 'They are precise.'] },
      { t: 'fill', q: 'The range of small inputs that produces no output change is the dead-____.', a: ['band', 'zone'], why: 'Dead-band.' },
      { t: 'scn', q: 'Redundant sensors share one power supply. What threatens the benefit?', o: ['Hysteresis', 'Common-mode failure', 'Calibration', 'Noise'], a: 1, why: 'Shared cause defeats independence.', no: ['Unrelated.', null, 'Unrelated.', 'Unrelated.'] },
      { t: 'order', q: 'Order the measurement chain.', o: ['Physical quantity acts on sensing element', 'Amplify and condition', 'ADC converts', 'Apply calibration', 'Filter and report'], why: 'Signal chain.' },
      { t: 'match', q: 'Match.', o: [['Offset', 'Calibrate'], ['Noise', 'Average'], ['Single point of failure', 'Redundancy'], ['Non-linearity', 'Look-up table']], why: 'Remedies.' }
    ],
    L: { scenario: 'A farmer says the new soil sensors “are always 5% too wet and jumpy, and one died last month leaving a field unwatered”.', model: '<p>“Three separate problems. The constant 5% is a <b>calibration</b> issue — we’ll measure dry soil and saturated soil and correct each sensor. The jumpiness is <b>noise</b> — averaging several readings smooths it. The dead sensor is <b>reliability</b>: one sensor per field is a single point of failure, so we’ll fit two and water if either reads dry, and the system will alert us when one stops reporting.”</p>', checklist: ['Bias → calibration', 'Noise → filtering', 'Failure → redundancy', 'Monitoring'] },
    M: {
      myths: [['A digital reading is automatically accurate.', 'It inherits sensor errors.', ''], ['Averaging fixes everything.', 'Not bias.', ''], ['More decimal places = more accuracy.', 'Resolution ≠ accuracy.', ''], ['Two sensors = twice as reliable.', 'Parallel R = 1 − (1 − R)², and only if independent.', ''], ['Calibrate once, forever.', 'Sensors drift.', '']],
      sheet: { def: 'Sensors have systematic (offset, gain, non-linearity, hysteresis) and random (noise) errors; calibration, filtering and redundancy handle them.', flow: 'Characterise → calibrate → measure → filter → estimate R(t) → add redundancy', points: ['x̂ = (y − b)/m.', 'σ/√k.', 'Accuracy ≠ precision.', 'R = e^(−t/MTBF).', 'Series ∏R, parallel 1 − ∏(1 − R).'], keywords: ['calibration', 'hysteresis', 'noise', 'MTBF', 'redundancy'], formula: 'A = MTBF/(MTBF + MTTR)' }
    }
  });
})();
