/* VisualCS content — training deep networks well: why initialisation matters (vanishing / saturating activations), Xavier and He initialisation, batch normalisation, learning-rate schedules and warm-up, the learning-rate range test, and hyper-parameter search (grid vs random) (sections A–M). Simulation: js/viz/deep-training.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const SCHEMES = { small: { name: 'N(0, 0.01²)', sd: () => 0.01 }, large: { name: 'N(0, 1)', sd: () => 1 }, xavier: { name: 'Xavier N(0, 1/n)', sd: n => Math.sqrt(1 / n) }, he: { name: 'He N(0, 2/n)', sd: n => Math.sqrt(2 / n) } };
  const CACHE = {};
  /** Push a batch through a deep MLP; per layer: activation std, saturated/dead fraction and a 24-bin histogram. */
  function layerStats(scheme, act, bn = false, depth = 10, width = 64, batch = 100, seed = 1) {
    const key = [scheme, act, bn, depth, width, batch, seed].join('|'); if (CACHE[key]) return CACHE[key];
    const r = VCS.rng(seed), sd = SCHEMES[scheme].sd(width), f = act === 'tanh' ? Math.tanh : z => Math.max(0, z), out = [];
    let A = [...Array(batch)].map(() => [...Array(width)].map(() => r.normal(0, 1)));
    for (let l = 0; l < depth; l++) {
      const W = [...Array(width)].map(() => [...Array(width)].map(() => r.normal(0, sd))), Z = A.map(a => W.map(row => { let s = 0; for (let i = 0; i < width; i++) s += row[i] * a[i]; return s; }));
      if (bn) for (let j = 0; j < width; j++) { let m = 0, v = 0; Z.forEach(z => { m += z[j]; }); m /= batch; Z.forEach(z => { v += (z[j] - m) ** 2; }); v /= batch; Z.forEach(z => { z[j] = (z[j] - m) / Math.sqrt(v + 1e-5); }); }
      A = Z.map(z => z.map(f));
      const all = A.flat(), m = all.reduce((s, v) => s + v, 0) / all.length, s = Math.sqrt(all.reduce((q, v) => q + (v - m) ** 2, 0) / all.length);
      const sat = act === 'tanh' ? all.filter(v => Math.abs(v) > 0.99).length / all.length : all.filter(v => v === 0).length / all.length;
      const hist = new Array(24).fill(0); all.forEach(v => { const k = Math.floor((v + 1.2) / 2.4 * 24); if (k >= 0 && k < 24) hist[k]++; });
      out.push({ std: s, sat, hist: hist.map(h => h / all.length) });
    }
    return (CACHE[key] = out);
  }
  /** Batch normalisation of one unit over a mini-batch. */
  function batchNorm(x = [4, 8, 6, 2], gamma = 2, beta = 1, eps = 0) { const m = x.reduce((s, v) => s + v, 0) / x.length, v = x.reduce((s, q) => s + (q - m) ** 2, 0) / x.length, xh = x.map(q => (q - m) / Math.sqrt(v + eps)); return { x, m, v, xh, y: xh.map(q => gamma * q + beta), gamma, beta }; }
  /** Learning-rate schedules over E epochs. */
  function schedule(kind, E = 100, lr0 = 0.1) {
    return [...Array(E + 1)].map((_, e) => [e, kind === 'constant' ? lr0 : kind === 'step' ? lr0 * Math.pow(0.1, Math.floor(e / 30)) : kind === 'exp' ? lr0 * Math.pow(0.96, e) : kind === 'cosine' ? (e < 5 ? lr0 * (e + 1) / 5 : 0.5 * lr0 * (1 + Math.cos(Math.PI * (e - 5) / (E - 5)))) : lr0]);
  }
  /** Learning-rate range test on logistic regression with two seeded blobs: loss while lr grows exponentially. */
  function lrRangeTest(steps = 120, lo = 1e-4, hi = 1000, seed = 4) {
    const r = VCS.rng(seed), X = [...Array(200)].map((_, i) => { const c = i % 2; return [r.normal(c ? 1.2 : -1.2, 1), r.normal(c ? 0.8 : -0.8, 1), c]; });
    let w = [0, 0, 0]; const out = []; let avg = null;
    for (let k = 0; k < steps; k++) {
      const lr = lo * Math.pow(hi / lo, k / (steps - 1)), b = X.slice((k * 20) % 200, (k * 20) % 200 + 20); let loss = 0; const g = [0, 0, 0];
      b.forEach(([x1, x2, y]) => { const p = 1 / (1 + Math.exp(-(w[0] + w[1] * x1 + w[2] * x2))); loss -= y ? Math.log(Math.max(p, 1e-12)) : Math.log(Math.max(1 - p, 1e-12)); g[0] += p - y; g[1] += (p - y) * x1; g[2] += (p - y) * x2; });
      loss /= b.length; avg = avg === null ? loss : 0.9 * avg + 0.1 * loss; out.push([lr, Math.min(avg, 5)]); w = w.map((v, q) => v - lr * g[q] / b.length);
    }
    return out;
  }
  /* Validation accuracy surface: depends strongly on the learning rate, weakly on weight decay. */
  const acc = (lgLr, lgWd) => 0.92 - 0.09 * (lgLr + 2.7) ** 2 - 0.004 * (lgWd + 4) ** 2;
  /** Nine trials: 3 × 3 grid vs 9 random points in the same box (lg lr ∈ [−4, 0], lg wd ∈ [−6, −2]). */
  function search(seed = 9) {
    const grid = []; [-4, -2, 0].forEach(a => [-6, -4, -2].forEach(b => grid.push([a, b, acc(a, b)])));
    const r = VCS.rng(seed), rnd = [...Array(9)].map(() => { const a = r.range(-4, 0), b = r.range(-6, -2); return [a, b, acc(a, b)]; });
    const best = s => s.reduce((m, p) => (p[2] > m[2] ? p : m));
    return { grid, rnd, bestGrid: best(grid), bestRnd: best(rnd), distinctGrid: new Set(grid.map(p => p[0])).size, distinctRnd: new Set(rnd.map(p => p[0].toFixed(6))).size };
  }
  VCS.train = { SCHEMES, layerStats, batchNorm, schedule, lrRangeTest, acc, search };

  VCS.defineTopic('deep-training', {
    tagline: 'A deep network can fail before it learns anything: start the weights too small and signals <b>fade to zero</b>, too large and units <b>saturate</b>. <b>Xavier</b> and <b>He</b> initialisation keep activations healthy, <b>batch normalisation</b> re-centres them every layer, and a good <b>learning-rate schedule</b> plus <b>random search</b> over hyper-parameters does the rest.',
    A: {
      what: 'In a deep network each layer multiplies the signal by a weight matrix. If weights have variance σ², a unit with n inputs gets pre-activation variance ≈ nσ²·Var(input), so after L layers the scale changes by (nσ²)^L: too small and activations (and gradients) shrink to zero; too large and they explode or, with tanh/sigmoid, saturate at ±1 where derivatives vanish. Xavier/Glorot initialisation sets Var(w) = 1/n_in (or 2/(n_in + n_out)) to keep variance constant for tanh-like units; He/Kaiming initialisation sets Var(w) = 2/n_in for ReLU, compensating for ReLU zeroing half its inputs. Biases start at 0; all weights must not be equal (symmetry breaking). Batch normalisation normalises each unit over the mini-batch: x̂ = (x − μ_B)/√(σ²_B + ε), then y = γx̂ + β with learned γ, β. It keeps activations in a healthy range whatever the weights, allows larger learning rates, reduces sensitivity to initialisation and adds mild regularising noise; at inference it uses running averages of μ and σ² collected during training. Layer normalisation does the same across a layer’s units per example (used in transformers and RNNs). The learning rate η is the most important hyper-parameter: too small is slow, too large diverges. Schedules lower it over time — step decay (÷10 every k epochs), exponential decay, cosine annealing — often after a short linear warm-up; the learning-rate range test increases η exponentially over a few hundred steps and picks a value somewhat below where the loss is falling fastest. Other hyper-parameters (batch size, weight decay, dropout, width, depth) are tuned on validation data: grid search tries every combination of a few values, random search samples combinations at random — for the same budget it tries many more distinct values of the hyper-parameters that matter most, so it usually finds better settings; Bayesian optimisation and early-stopping schedulers (Hyperband) are smarter still. Sanity checks before long runs: the initial loss should be ≈ ln K for K balanced classes, and the network should be able to overfit one small batch.',
      why: 'Many failed deep-learning projects are not bad ideas but bad training: dead or saturated units, a learning rate off by 10×, or untuned settings. These techniques make deep networks train reliably and quickly.',
      problem: 'Make a deep network start in a trainable state and choose training settings that converge to a good solution.',
      where: 'Every modern architecture: He init + BatchNorm in CNNs (ResNet), LayerNorm + warm-up + cosine schedules in transformers, random/Bayesian search in AutoML.',
      happens: 'Choose init matching the activation (He for ReLU, Xavier for tanh) → add normalisation layers → run a learning-rate range test → train with warm-up and a decay schedule → tune remaining hyper-parameters by random search on validation data → monitor activations and gradients.',
      model: '<b>A long line of people passing a message:</b> if everyone whispers a little quieter (small weights) the message fades; if everyone shouts louder (large weights) it becomes a distorted roar. Xavier and He tell each person exactly how loudly to speak for their audience size; batch norm is a sound engineer who re-levels the volume at every hop.',
      outcomes: ['Explain how weight scale affects activations and gradients through depth.', 'Apply Xavier and He initialisation.', 'Compute batch-normalised outputs and explain training vs inference behaviour.', 'Compare learning-rate schedules and use a range test.', 'Compare grid and random search.', 'Apply sanity checks before training.']
    },
    B: {
      title: 'Ten layers, four starting points',
      story: 'A 10-layer network with 64 units per layer is fed 100 random inputs. With tiny weights N(0, 0.01²) the activations shrink a hundredfold per layer and are essentially zero by layer 4 — nothing downstream can learn. With N(0, 1) weights, tanh units are pinned at ±1: 72 % are saturated, where their derivative is almost zero. Xavier initialisation keeps the tanh signal alive (standard deviation 0.63 at layer 1, 0.22 at layer 10), but with ReLU it fades because half the units output zero; He initialisation doubles the variance and keeps ReLU activations near 1 throughout. Adding batch normalisation to the badly initialised tanh network re-centres every layer: the spread stays at 0.63 and saturation drops to 0.3 %. With the network healthy, a learning-rate range test on a logistic model shows the loss falling fastest between about 0.1 and 1, flattening near 20 and blowing up past about 50, and a cosine schedule with warm-up finishes training smoothly.',
      life: [['📢', 'Passing a message down a line', 'Signal scale through depth.'], ['🎚️', 'Sound engineer re-levelling', 'Batch normalisation.'], ['🚗', 'Slow down near the destination', 'Learning-rate decay.'], ['🔥', 'Warm up before sprinting', 'Warm-up.'], ['🎯', 'Random darts vs a fixed grid', 'Random search.']],
      tech: [['Xavier init', 'Var(w) = 1/n', ''], ['He init', 'Var(w) = 2/n', ''], ['Batch norm', '(x − μ)/σ · γ + β', ''], ['Cosine schedule', 'η decays smoothly', ''], ['Random search', 'Sample hyper-parameters', '']],
      map: [['Whisper fades', 'Vanishing activations', ''], ['Distorted shout', 'Saturation / explosion', ''], ['Right volume', 'Variance-preserving init', ''], ['Re-levelling', 'Normalisation layer', '']],
      reality: 'PyTorch uses Kaiming-uniform by default for Linear/Conv layers; ResNets use BatchNorm, transformers use LayerNorm with linear warm-up and cosine or inverse-square-root decay; tools like Optuna and Ray Tune do random/Bayesian search.'
    },
    C: {
      intro: 'Healthy signals forward mean healthy gradients backward.',
      math: `<div class="formula">Var(z) ≈ n · Var(w) · Var(a) &nbsp;&nbsp; Xavier: Var(w) = 1/n &nbsp;&nbsp; He: Var(w) = 2/n</div>
        <div class="formula" style="font-size:1rem">BN: x̂ = (x − μ_B)/√(σ²_B + ε), y = γx̂ + β &nbsp;&nbsp; cosine: η = ½η₀(1 + cos(πt/T)) &nbsp;&nbsp; step: η₀·0.1^⌊t/k⌋</div>`,
      diagram: {
        w: 1100, h: 200, title: 'A reliable training set-up', desc: 'Initialise to match the activation, normalise activations, find a learning rate with a range test, schedule it with warm-up and decay, and tune the remaining hyper-parameters by random search on validation data.',
        nodes: [['init', 10, 70, 160, 60, 'Initialise', 'He / Xavier', 'blue'], ['norm', 210, 70, 170, 60, 'Normalise', 'BatchNorm / LayerNorm', 'purple'], ['chk', 420, 0, 170, 56, 'Sanity checks', 'loss ≈ ln K, overfit 1 batch', 'slate'], ['lr', 420, 140, 170, 56, 'LR range test', 'pick η', 'amber'], ['sch', 640, 70, 180, 60, 'Schedule', 'warm-up + decay', 'amber'], ['hp', 870, 70, 210, 60, 'Random search', 'validate settings', 'green']],
        edges: [['init', 'norm', ''], ['norm', 'chk', ''], ['norm', 'lr', ''], ['lr', 'sch', ''], ['chk', 'sch', ''], ['sch', 'hp', '']]
      },
      legend: [['blue', 'Initialisation'], ['purple', 'Normalisation'], ['amber', 'Learning rate'], ['green', 'Tuning']]
    },
    D: {
      intro: 'Watch activation histograms collapse, saturate or stay healthy through 10 layers for each initialisation, see batch norm rescue a bad start, compute a batch-norm example, compare learning-rate schedules, run a range test, and compare grid with random search.',
      whatif: 'Change the network depth with the slider: the effect of a bad initialisation compounds layer after layer.',
      reality: 'Statistics come from a real forward pass of 100 random inputs through seeded random weights; the range test trains a real logistic regression.'
    },
    E: [
      ['Initialisation problems', 'Too small → vanish; too large → saturate.', 'Untrainable from the start.', 'Variance multiplies per layer', 'Weight scale, depth', 'Activation statistics', 'Fix the scale.'],
      ['Xavier and He', 'Var(w) = 1/n (tanh) or 2/n (ReLU).', 'Variance preserved through depth.', 'Fan-in scaling', 'Layer width, activation', 'Healthy activations', 'Keep it so.'],
      ['Batch normalisation', 'Normalise per unit over the batch, then γ, β.', 'Robust to init, faster training.', 'Mini-batch statistics', 'Batch activations', 'Normalised activations', 'Choose η.'],
      ['Learning-rate schedules', 'Warm-up, step, exponential, cosine.', 'Fast early, precise late.', 'Decay over time', 'η₀, epochs', 'η per epoch', 'Find η₀.'],
      ['Range test', 'Increase η exponentially, watch loss.', 'Choose η₀ quickly.', 'Steepest descent before divergence', 'Model, data', 'Good η₀', 'Tune the rest.'],
      ['Hyper-parameter search', 'Grid vs random (vs Bayesian).', 'Best settings for a budget.', 'Effective dimensionality', 'Search space, budget', 'Best configuration', 'Train final model.']
    ],
    F: [
      { term: 'Xavier (Glorot) initialisation', alias: ['xavier', 'glorot', 'xavier initialization', 'glorot initialization'], def: 'Weights with variance 1/n_in (or 2/(n_in + n_out)).', purpose: 'Keep activation variance constant for tanh/sigmoid.', how: 'w ~ N(0, 1/n) or uniform ±√(6/(n_in + n_out)).', example: 'n = 64 → σ = 0.125.', related: 'He init', deep: '<p>Derived by requiring Var(z) = Var(a) forward and equal gradient variance backward.</p>' },
      { term: 'He (Kaiming) initialisation', alias: ['he initialization', 'he init', 'kaiming', 'kaiming initialization'], def: 'Weights with variance 2/n_in.', purpose: 'ReLU zeroes half its inputs; double the variance to compensate.', how: 'w ~ N(0, 2/n).', example: 'n = 64 → σ ≈ 0.177.', related: 'ReLU', deep: '<p>Default for ReLU CNNs; enabled training of very deep VGG-style networks.</p>' },
      { term: 'Saturation and dead units', alias: ['saturation', 'saturated', 'dead relu', 'dying relu', 'dead neurons'], def: 'tanh/sigmoid stuck near ±1 (zero gradient); ReLU stuck at 0 for all inputs.', purpose: 'Diagnose training failure.', how: 'Monitor activation histograms.', example: '72 % saturated with N(0, 1) weights.', related: 'Vanishing gradient', deep: '<p>Leaky ReLU / GELU and good initialisation reduce dead units.</p>' },
      { term: 'Batch normalisation', alias: ['batch normalization', 'batch normalisation', 'batchnorm', 'bn', 'layer normalization', 'layernorm'], def: 'Normalise each unit over the mini-batch, then scale by γ and shift by β.', purpose: 'Stable activations, larger learning rates.', how: 'Training: batch μ, σ²; inference: running averages.', example: '(4, 8, 6, 2) → (0.11, 3.68, 1.89, −1.68) with γ = 2, β = 1.', related: 'LayerNorm', deep: '<p>LayerNorm normalises across features per example — independent of batch size, used in transformers.</p>' },
      { term: 'Learning-rate schedule', alias: ['learning rate schedule', 'lr schedule', 'step decay', 'cosine annealing', 'warm-up', 'warmup', 'exponential decay'], def: 'A rule that changes η during training.', purpose: 'Large steps early, small steps late.', how: 'Step ÷10, exponential, cosine, with linear warm-up.', example: 'Cosine from 0.1 to 0 over 100 epochs.', related: 'Optimisers', deep: '<p>Warm-up avoids instability while Adam’s statistics and BN/LN are still noisy at the start.</p>' },
      { term: 'Learning-rate range test', alias: ['lr range test', 'learning rate finder', 'lr finder'], def: 'Train briefly while increasing η exponentially and plot loss vs η.', purpose: 'Choose η₀ in minutes.', how: 'Pick about one-tenth of the η where loss is lowest / before it explodes.', example: 'Loss falls fastest between 0.1 and 1, explodes beyond ~50.', related: 'Schedules', deep: '<p>Introduced with cyclical learning rates (Smith, 2017).</p>' },
      { term: 'Grid vs random search', alias: ['grid search', 'random search', 'hyperparameter tuning', 'hyperparameter search', 'bayesian optimisation'], def: 'Try every combination of fixed values vs sample combinations randomly.', purpose: 'Tune hyper-parameters on validation data.', how: 'Random search covers each important axis with more distinct values.', example: '9 trials: grid tries 3 learning rates, random tries 9.', related: 'Cross-validation', deep: '<p>Bergstra & Bengio (2012): random search beats grid when few hyper-parameters matter.</p>' }
    ],
    G: function () {
      const T = VCS.train, s = k => T.layerStats(...k), r = [['small', 'tanh'], ['large', 'tanh'], ['xavier', 'tanh'], ['xavier', 'relu'], ['he', 'relu'], ['large', 'tanh', true]].map(k => [k, s(k)]), bn = T.batchNorm(), hs = T.search(), f3 = v => v.toFixed(3);
      return {
        intro: '10 layers × 64 units, 100 random inputs N(0, 1); activation standard deviation and saturated (tanh, |a| > 0.99) or dead (ReLU, a = 0) fraction at layer 10.',
        steps: [
          ['Activation scale through depth', `<div class="calc">${r.map(([k, st]) => `${T.SCHEMES[k[0]].name.padEnd(17)} ${k[1].padEnd(4)}${k[2] ? ' + BN' : '     '}: std L1 ${f3(st[0].std)}, L10 ${f3(st[9].std)}, ${k[1] === 'tanh' ? 'saturated' : 'dead'} ${(100 * st[9].sat).toFixed(1)} %`).join('\n')}</div>`],
          ['Batch normalisation of one unit', `<div class="calc">batch x = (${bn.x.join(', ')}): μ = ${bn.m}, σ² = ${bn.v}\nx̂ = (${bn.xh.map(f3).join(', ')})\ny = γx̂ + β with γ = ${bn.gamma}, β = ${bn.beta}: (${bn.y.map(f3).join(', ')})</div>`],
          ['Schedules (η₀ = 0.1, 100 epochs)', `<div class="calc">step ÷10 every 30: epoch 50 → ${T.schedule('step')[50][1].toFixed(4)}\nexponential 0.96ᵉ: epoch 50 → ${T.schedule('exp')[50][1].toFixed(4)}\ncosine with 5-epoch warm-up: epoch 2 → ${T.schedule('cosine')[2][1].toFixed(3)}, epoch 50 → ${T.schedule('cosine')[50][1].toFixed(4)}</div>`],
          ['Grid vs random search (9 trials)', `<div class="calc">grid: ${hs.distinctGrid} distinct learning rates, best accuracy ${f3(hs.bestGrid[2])} at lr 10^${hs.bestGrid[0]}\nrandom: ${hs.distinctRnd} distinct learning rates, best accuracy ${f3(hs.bestRnd[2])} at lr 10^${hs.bestRnd[0].toFixed(2)}</div>`]
        ],
        result: '<p>Match the initialisation to the activation (He for ReLU, Xavier for tanh), normalise activations, and spend the tuning budget on random search around a learning rate found by a range test.</p>',
        interpret: 'If the first loss of a 10-class classifier is far from ln 10 ≈ 2.30, or the network cannot overfit a single batch, fix the set-up before tuning anything else.',
        tryit: ['Layer with 256 inputs and ReLU. He standard deviation?', '<div class="calc">√(2/256) = <span class="hl">0.088</span></div>']
      };
    },
    H: {
      tables: [
        { title: 'Initialisation schemes', head: ['Scheme', 'Var(w)', 'Best with', 'Problem if misused'], rows: [['Small constant scale', '≈ 10⁻⁴', '—', 'Activations vanish'], ['N(0, 1)', '1', '—', 'Saturation / explosion'], ['Xavier / Glorot', '1/n_in', 'tanh, sigmoid', 'ReLU signals fade'], ['He / Kaiming', '2/n_in', 'ReLU, leaky ReLU', 'tanh may saturate slightly'], ['All zeros', '0', 'Never (weights)', 'Symmetry: all units identical']] },
        { title: 'Normalisation layers', head: ['Layer', 'Normalises over', 'Typical use'], rows: [['BatchNorm', 'Batch (per feature)', 'CNNs'], ['LayerNorm', 'Features (per example)', 'Transformers, RNNs'], ['GroupNorm', 'Groups of channels', 'Small-batch vision'], ['InstanceNorm', 'Spatial (per channel, per example)', 'Style transfer']] }
      ],
      choose: { options: ['He init', 'Xavier init', 'LayerNorm'], questions: [['Deep ReLU CNN', [3, 0, 0], [1, 0, 0], 'ReLU.'], ['tanh MLP', [0, 3, 0], [0, 1, 0], 'tanh.'], ['Transformer with variable batch sizes', [0, 0, 3], [0, 0, 1], 'Per-example normalisation.']] }
    },
    I: {
      adv: [['Trainable deep networks', 'Signals survive many layers.'], ['Faster convergence', 'BN allows larger η.'], ['Less sensitivity to settings', 'Normalisation is forgiving.'], ['Efficient tuning', 'Random search, range tests.']],
      dis: [['BN depends on batch size', 'Small batches → noisy statistics.'], ['Train/inference mismatch', 'Running averages must be maintained.'], ['More hyper-parameters', 'Schedules, warm-up length.']],
      lim: [['No guarantee of good minima', 'Only a good start.'], ['Search cost', 'Each trial is a training run.'], ['Interactions', 'Optimal η changes with batch size.']],
      apps: [['ResNets (He + BN)', ''], ['Transformers (LayerNorm + warm-up)', ''], ['AutoML tuning', ''], ['Large-batch training', '']]
    },
    J: {
      defs: [['He initialisation', `Initialise weights with ${kw('Var(w) = 2/n_in')} so ReLU layers ${kw('preserve variance')}.`], ['Batch normalisation', `Normalise each unit to ${kw('zero mean, unit variance')} over the mini-batch, then apply learned ${kw('γ and β')}.`], ['Random search', `Sample hyper-parameter combinations ${kw('at random')}, covering important axes with more distinct values than a grid.`]],
      two: [['Why not initialise all weights to zero?', `<p>Every unit would compute the same thing and get the same gradient — ${kw('symmetry')} is never broken.</p>`], ['What does BN use at inference time?', `<p>${kw('Running averages')} of mean and variance from training.</p>`], ['Why warm up the learning rate?', `<p>Early ${kw('statistics are unstable')}; a large step at the start can diverge.</p>`]],
      five: [['Explain, with variance arguments, why N(0, 1) weights fail in a deep tanh network and how Xavier initialisation fixes it.', '<p>Var(z) ≈ n·Var(w)·Var(a) = 64 for n = 64 → tanh saturates, derivatives ≈ 0; Var(w) = 1/n makes Var(z) ≈ Var(a).</p>'], ['Batch-normalise x = (4, 8, 6, 2) with γ = 2, β = 1.', '<p>μ = 5, σ² = 5, x̂ = (−0.447, 1.342, 0.447, −1.342), y = (0.106, 3.683, 1.894, −1.683).</p>']],
      ten: [['Discuss the practical steps you would take to make a deep ReLU network train reliably, covering initialisation, normalisation, learning rate selection and scheduling, and hyper-parameter search.', '<p>He init; BatchNorm; sanity checks (ln K, overfit one batch); range test; warm-up + cosine/step decay; random search over lr, wd, dropout with validation; monitor activations/gradients.</p>']],
      numerical: [['Layer with 100 inputs, tanh. Xavier σ?', '<div class="calc">√(1/100) = <span class="hl">0.1</span></div>'], ['Step decay ÷10 every 30 epochs from 0.1. η at epoch 65?', '<div class="calc">0.1 × 0.1² = <span class="hl">0.001</span></div>']],
      marks: '<ul class="mb-0"><li>Problem explained: 3.</li><li>Methods: 5.</li><li>Calculation / example: 2.</li></ul>',
      keywords: ['initialisation', 'Xavier', 'He', 'saturation', 'batch normalisation', 'layer normalisation', 'learning rate', 'warm-up', 'cosine', 'random search']
    },
    K: [
      { t: 'mcq', q: 'He initialisation uses Var(w) = …', o: ['1/n', '2/n', '1', 'n'], a: 1, why: 'ReLU halves variance.', no: ['Xavier.', null, 'Too large.', 'Far too large.'] },
      { t: 'tf', q: 'True or false: initialising all weights to the same value lets units learn different features.', a: false, why: 'Symmetry is never broken.' },
      { t: 'fill', q: 'Batch norm output is y = γx̂ + ____.', a: ['β', 'beta', 'b'], why: 'Learned shift.' },
      { t: 'num', q: 'Batch (1, 3, 5, 7): batch-normalised value of 7 (ε = 0, 3 d.p.)?', a: 1.342, tol: 0.001, why: 'μ = 4, σ² = 5, (7 − 4)/√5.' },
      { t: 'mcq', q: 'A deep tanh net with N(0, 1) weights trains extremely slowly because…', o: ['Activations vanish', 'Units saturate so derivatives ≈ 0', 'The learning rate is too small', 'BN is missing in the output'], a: 1, why: 'Saturation.', no: ['They explode in z, saturate in a.', null, 'Not the cause.', 'No.'] },
      { t: 'scn', q: 'Nine training runs to tune learning rate and weight decay; only the learning rate really matters. Better plan?', o: ['3 × 3 grid', 'Nine random points', 'Nine runs at the same setting', 'Tune weight decay only'], a: 1, why: 'Nine distinct learning rates instead of three.', no: ['Only 3 lr values.', null, 'Wasteful.', 'Wrong axis.'] },
      { t: 'order', q: 'Order a sensible training set-up.', o: ['Choose He/Xavier initialisation', 'Add normalisation layers', 'Run a learning-rate range test', 'Train with warm-up and decay, tuning the rest by random search'], why: 'Procedure.' },
      { t: 'match', q: 'Match.', o: [['ReLU network', 'He init'], ['tanh network', 'Xavier init'], ['Transformer', 'LayerNorm'], ['CNN with large batches', 'BatchNorm']], why: 'Typical pairings.' },
      { t: 'tf', q: 'True or false: at inference BatchNorm uses running averages, not the current batch.', a: true, why: 'Deterministic outputs.' },
      { t: 'num', q: 'Cosine schedule η = ½η₀(1 + cos(πt/T)) with η₀ = 0.2 at t = T/2. η?', a: 0.1, tol: 0, why: 'cos(π/2) = 0.' },
      { t: 'mcq', q: 'Expected initial cross-entropy for a 10-class balanced problem with a well-initialised network?', o: ['0', 'ln 10 ≈ 2.30', '10', '1'], a: 1, why: 'Uniform predictions.', no: ['Perfect model.', null, 'No.', 'No.'] }
    ],
    L: { scenario: 'Explain why initialisation and normalisation matter when training deep networks, and how you would choose a learning rate.', model: '<p>“Each layer multiplies the variance of the signal by roughly n·Var(w). With <b>small weights</b> activations and gradients <b>vanish</b>; with <b>large weights</b> tanh units <b>saturate</b> and derivatives vanish too. <b>Xavier</b> initialisation (Var = 1/n) preserves variance for tanh and <b>He</b> (Var = 2/n) for ReLU. <b>Batch normalisation</b> re-centres and rescales each unit over the mini-batch with learned γ and β, making training robust and allowing larger learning rates; at inference it uses <b>running averages</b>. I pick η with a <b>range test</b>, train with <b>warm-up</b> and a <b>cosine or step schedule</b>, and tune the rest with <b>random search</b> on validation data.”</p>', checklist: ['Variance through depth', 'Vanish vs saturate', 'Xavier / He', 'Batch norm formula', 'Train vs inference BN', 'Range test and schedules', 'Random search'] },
    M: {
      myths: [['Small random weights are always safe.', 'They make deep signals vanish.', ''], ['Batch norm needs no care at inference.', 'It must switch to running statistics.', ''], ['A constant learning rate is best.', 'Decay improves final accuracy.', ''], ['Grid search is the most thorough.', 'Random search covers important axes better.', ''], ['Zero initialisation is fine for weights.', 'Symmetry is never broken.', '']],
      sheet: { def: 'Getting deep networks to train.', flow: 'init (He/Xavier) → normalise → sanity checks → range test → schedule → random search', points: ['Var(z) ≈ n·Var(w)·Var(a).', 'Xavier 1/n (tanh); He 2/n (ReLU).', 'BN: (x − μ)/σ, then γ, β; running stats at test.', 'Warm-up + cosine/step decay.', 'Random > grid for the same budget.'], keywords: ['Xavier', 'He', 'BatchNorm', 'schedule', 'random search'], formula: 'Var(w) = 2/n_in' }
    }
  });
})();
