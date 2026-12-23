/* VisualCS content — loss functions, overfitting and regularisation for neural networks: MSE vs cross-entropy and softmax, the bias–variance picture of overfitting, L2 weight decay and L1 sparsity, early stopping, dropout (inverted dropout and test-time weight scaling), and data augmentation / more data (sections A–M). Simulation: js/viz/regularisation.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const truth = x => Math.sin(2 * Math.PI * x);
  /** 12 noisy training points and 40 validation points from sin(2πx) (seeded). */
  function data(nTrain = 12, seed = 11) {
    const r = VCS.rng(seed), tr = [...Array(nTrain)].map((_, i) => { const x = (i + 0.5) / nTrain + r.normal(0, 0.02); return [x, truth(x) + r.normal(0, 0.25)]; });
    const va = [...Array(40)].map(() => { const x = r.range(0, 1); return [x, truth(x) + r.normal(0, 0.25)]; });
    return { tr, va };
  }
  function solve(A, b) { const n = b.length, M = A.map((r, i) => [...r, b[i]]); for (let c = 0; c < n; c++) { let p = c; for (let i = c + 1; i < n; i++) if (Math.abs(M[i][c]) > Math.abs(M[p][c])) p = i; [M[c], M[p]] = [M[p], M[c]]; for (let i = 0; i < n; i++) if (i !== c) { const q = M[i][c] / M[c][c]; for (let j = c; j <= n; j++) M[i][j] -= q * M[c][j]; } } return M.map((r, i) => r[n] / r[i]); }
  const feat = (x, d) => [...Array(d + 1)].map((_, k) => Math.pow(2 * x - 1, k));
  /** Polynomial fit of degree d with L2 penalty λ‖w‖² (intercept not penalised). */
  function ridge(D, d, lam) { const X = D.map(p => feat(p[0], d)), A = X[0].map((_, i) => X[0].map((_, j) => X.reduce((s, r) => s + r[i] * r[j], 0) + (i === j && i > 0 ? lam : 0))), b = X[0].map((_, i) => X.reduce((s, r, k) => s + r[i] * D[k][1], 0)); return solve(A, b); }
  /** Lasso (L1) by coordinate descent: ½‖y − Xw‖² + λ‖w‖₁ (intercept not penalised). */
  function lasso(D, d, lam, iters = 3000) {
    const X = D.map(p => feat(p[0], d)), y = D.map(p => p[1]), w = new Array(d + 1).fill(0), nr = X[0].map((_, j) => X.reduce((s, r) => s + r[j] * r[j], 0));
    for (let it = 0; it < iters; it++) for (let j = 0; j <= d; j++) { let rho = 0; X.forEach((r, k) => { rho += r[j] * (y[k] - r.reduce((s, v, q) => s + (q === j ? 0 : v * w[q]), 0)); }); w[j] = j === 0 ? rho / nr[j] : Math.sign(rho) * Math.max(Math.abs(rho) - lam, 0) / nr[j]; }
    return w;
  }
  const pred = (w, x) => feat(x, w.length - 1).reduce((s, v, k) => s + v * w[k], 0), rmse = (w, D) => Math.sqrt(D.reduce((s, p) => s + (pred(w, p[0]) - p[1]) ** 2, 0) / D.length);
  /** Small tanh network (1-30-1) trained by full-batch gradient descent; records train / validation MSE. */
  const NETCACHE = {};
  function trainNet(D, epochs = 3000, lr = 0.05, seed = 3) {
    const key = D.tr.length + ':' + epochs + ':' + lr + ':' + seed; if (NETCACHE[key]) return NETCACHE[key];
    const H = 30, r = VCS.rng(seed), W1 = new Float64Array(H), b1 = new Float64Array(H), W2 = new Float64Array(H), hb = new Float64Array(H), gW1 = new Float64Array(H), gb1 = new Float64Array(H), gW2 = new Float64Array(H); let b2 = 0;
    for (let j = 0; j < H; j++) W1[j] = r.normal(0, 3); for (let j = 0; j < H; j++) b1[j] = r.normal(0, 1.5); for (let j = 0; j < H; j++) W2[j] = r.normal(0, 0.3);
    const out = x => { const u = 2 * x - 1; let y = b2; for (let j = 0; j < H; j++) { hb[j] = Math.tanh(W1[j] * u + b1[j]); y += hb[j] * W2[j]; } return y; };
    const mse = S => { let e = 0; for (const p of S) { const d = out(p[0]) - p[1]; e += d * d; } return e / S.length; }, hist = [], snaps = {};
    let best = { v: Infinity, ep: 0 };
    for (let ep = 0; ep <= epochs; ep++) {
      if (ep < 400 || ep % 20 === 0) { const tv = mse(D.va); if (tv < best.v) best = { v: tv, ep }; if (ep % 10 === 0 || ep < 10) hist.push([ep, mse(D.tr), tv]); }
      if ([0, 50, 149, 1000, 3000].includes(ep)) snaps[ep] = [...Array(101)].map((_, k) => [k / 100, out(k / 100)]);
      gW1.fill(0); gb1.fill(0); gW2.fill(0); let gb2 = 0;
      for (const p of D.tr) { const u = 2 * p[0] - 1, e = 2 * (out(p[0]) - p[1]) / D.tr.length; gb2 += e; for (let j = 0; j < H; j++) { gW2[j] += e * hb[j]; const dz = e * W2[j] * (1 - hb[j] * hb[j]); gW1[j] += dz * u; gb1[j] += dz; } }
      for (let j = 0; j < H; j++) { W1[j] -= lr * gW1[j]; b1[j] -= lr * gb1[j]; W2[j] -= lr * gW2[j]; } b2 -= lr * gb2;
    }
    return (NETCACHE[key] = { hist, best, snaps });
  }
  const softmax = z => { const m = Math.max(...z), e = z.map(v => Math.exp(v - m)), s = e.reduce((a, b) => a + b, 0); return e.map(v => v / s); };
  /** Dropout: retention probabilities p; test-time weights w·p (or inverted dropout scales by 1/p in training). */
  const testWeights = (w, p) => w.map((v, i) => v * p[i]);
  function dropoutMasks(n = 6, p = 0.5, iters = 4, seed = 5) { const r = VCS.rng(seed); return [...Array(iters)].map(() => [...Array(n)].map(() => (r.next() < p ? 1 : 0))); }
  VCS.overfit = { truth, data, ridge, lasso, pred, rmse, feat, trainNet, softmax, testWeights, dropoutMasks };

  VCS.defineTopic('regularisation', {
    tagline: 'A network with enough weights can memorise its training data — and fail on new data. Choose a <b>loss</b> that matches the task, then fight <b>overfitting</b>: shrink weights with <b>L2</b> (or prune them with <b>L1</b>), <b>stop early</b> when validation error turns up, randomly <b>drop units</b> during training, and get <b>more (or augmented) data</b>.',
    A: {
      what: 'The loss measures how wrong predictions are. Regression usually uses mean squared error (MSE) ½(y − t)² or its mean. Classification uses cross-entropy: for a sigmoid output, −[t ln o + (1 − t) ln(1 − o)]; for K classes a softmax pₖ = e^{zₖ}/Σe^{zⱼ} followed by −ln p_true. Cross-entropy pairs with sigmoid/softmax so that the output delta is simply o − t: a confidently wrong output gets a large gradient, whereas MSE multiplies by σ′(z) and learns slowly when the unit is saturated. Overfitting happens when a model fits noise in the training set: training error keeps falling while validation error rises (high variance); underfitting is high error on both (high bias). Regularisation adds constraints or noise that prefer simpler functions. L2 weight decay adds λ‖w‖² to the loss, shrinking all weights towards zero (in gradient descent, w ← (1 − 2ηλ)w − η∂E/∂w); L1 adds λ‖w‖₁ and drives many weights exactly to zero (sparse models). λ is chosen on validation data. Early stopping monitors validation loss during training and keeps the weights from the epoch with the lowest validation loss, stopping after it has failed to improve for a patience window; it acts like L2 because weights grow with training time. Dropout randomly removes each unit (with its connections) with probability 1 − p during every training step, so the network cannot rely on any single unit and in effect trains an ensemble of thinned networks that share weights. At test time all units are kept and outgoing weights are multiplied by the retention probability p so expected inputs match training (or, with inverted dropout, activations are divided by p during training and nothing changes at test time). More data — or data augmentation (flips, crops, rotations, noise, colour jitter for images) — reduces variance directly. Other regularisers: batch normalisation’s noise, label smoothing, weight sharing and smaller architectures, transfer learning from pre-trained networks.',
      why: 'Deep networks have millions of parameters and often more than the number of examples. Without regularisation they memorise; with it they generalise. Choosing the right loss also determines whether training is fast or stuck.',
      problem: 'Train a flexible model that performs well on unseen data, not just on the training set.',
      where: 'Every deep-learning project: image classifiers (augmentation, dropout, weight decay), language models (dropout, weight decay), medical models with small data (transfer learning, augmentation), any model selection with validation sets.',
      happens: 'Pick a loss (MSE / cross-entropy) → split train / validation → train while monitoring both losses → if validation rises: add L2 / L1, dropout, augmentation or stop early → tune λ, p and patience on validation → report on a held-out test set.',
      model: '<b>A student cramming past papers:</b> memorising every answer word for word gives full marks on those papers (training) and failure on a new paper (validation). A teacher who says “explain it simply” (L2), quizzes you with random notes hidden (dropout), stops you revising when practice tests stop improving (early stopping) and gives you new variations of questions (augmentation) makes you learn the ideas instead.',
      outcomes: ['Choose and compute MSE, binary and categorical cross-entropy with softmax.', 'Explain why cross-entropy trains faster than MSE for classification.', 'Recognise overfitting and underfitting from training and validation curves.', 'Apply L2 and L1 regularisation and explain their effects.', 'Find the early-stopping point on a loss curve.', 'Explain dropout and compute test-time weights from retention probabilities.']
    },
    B: {
      title: 'Twelve noisy points',
      story: 'Twelve measurements follow a sine wave with noise. A straight line misses the wave (training RMSE 0.55, validation 0.59: underfitting). A cubic follows it (0.22 and 0.34). A degree-9 polynomial threads every point (training 0.03) but swings wildly between them, and its validation error jumps to 0.66: overfitting. Adding an L2 penalty λ = 0.01 calms the swings — the weight norm drops from 108 to 4 — and validation error falls to 0.35. A 30-unit neural network trained on the same points shows the same story over time: validation loss is lowest at epoch 149 and climbs afterwards while training loss keeps falling, so early stopping keeps the epoch-149 weights. In a network trained with dropout where unit N1 was kept 30 % of the time and N2 50 %, their outgoing weights 0.7 and 0.4 become 0.21 and 0.20 at test time.',
      life: [['📚', 'Memorising past papers', 'Overfitting.'], ['✋', 'Stop revising when mock scores drop', 'Early stopping.'], ['🎲', 'Random teammates absent each practice', 'Dropout.'], ['🪶', 'Prefer simple explanations', 'L2 / L1.'], ['🔄', 'Practising with variations', 'Augmentation.']],
      tech: [['Cross-entropy', '−ln p_true', ''], ['L2 / weight decay', '+λ‖w‖²', ''], ['L1', '+λ‖w‖₁ → sparse', ''], ['Early stopping', 'Min validation loss', ''], ['Dropout', 'Keep units with prob. p', '']],
      map: [['Practice papers', 'Training set', ''], ['Mock exam', 'Validation set', ''], ['Final exam', 'Test set', ''], ['Simple explanation', 'Small weights', ''], ['Absent teammates', 'Dropped units', '']],
      reality: 'Typical recipes: AdamW (decoupled weight decay 0.01–0.1), dropout 0.1–0.5, early stopping with patience 5–20 epochs, heavy augmentation for vision, label smoothing 0.1 for classifiers.'
    },
    C: {
      intro: 'Regularisation trades a little training error for much better validation error.',
      math: `<div class="formula">MSE = (1/n)Σ(y − t)² &nbsp;&nbsp; CE = −Σ tₖ ln pₖ, pₖ = e^{zₖ}/Σe^{zⱼ} &nbsp;&nbsp; softmax + CE: ∂E/∂zₖ = pₖ − tₖ</div>
        <div class="formula" style="font-size:1rem">L2: E + λ‖w‖² &nbsp;&nbsp; L1: E + λ‖w‖₁ &nbsp;&nbsp; dropout test weights: w·p &nbsp;&nbsp; inverted dropout: a/p during training</div>`,
      diagram: {
        w: 1100, h: 200, title: 'Diagnosing and fixing overfitting', desc: 'Train while watching training and validation loss. A large gap means overfitting: add weight decay, dropout, augmentation or stop early; high error on both means underfitting: increase capacity or train longer.',
        nodes: [['loss', 10, 70, 150, 60, 'Choose loss', 'MSE / CE', 'blue'], ['train', 200, 70, 170, 60, 'Train + monitor', 'train & val loss', 'slate'], ['under', 430, 0, 190, 56, 'Both high', 'underfitting', 'amber'], ['over', 430, 140, 190, 56, 'Val ≫ train', 'overfitting', 'red'], ['cap', 680, 0, 190, 56, 'Bigger model', 'train longer', 'amber'], ['regs', 680, 140, 220, 56, 'L2 / L1 · dropout', 'augment · early stop', 'green'], ['ok', 940, 70, 150, 60, 'Generalises', 'test once', 'green']],
        edges: [['loss', 'train', ''], ['train', 'under', ''], ['train', 'over', ''], ['under', 'cap', ''], ['over', 'regs', ''], ['cap', 'train', 'retry'], ['regs', 'ok', '']]
      },
      legend: [['blue', 'Loss'], ['amber', 'Underfit'], ['red', 'Overfit'], ['green', 'Remedy']]
    },
    D: {
      intro: 'Compare MSE and cross-entropy gradients, watch polynomials go from underfitting to overfitting, tame them with L2 and L1, find the early-stopping epoch of a real training run, see dropout masks and test-time scaling, and watch more data shrink the gap.',
      whatif: 'Move the λ slider (log scale): too small overfits, too large underfits; the validation error is lowest in between.',
      reality: 'Fits are exact least-squares / coordinate-descent solutions; the network is trained by full-batch gradient descent; all curves are recomputed live.'
    },
    E: [
      ['Loss functions', 'MSE for regression, cross-entropy with sigmoid/softmax for classification.', 'Gradient size depends on the pairing.', 'δ = o − t for CE', 'Outputs, targets', 'Loss and gradient', 'Train.'],
      ['Overfitting', 'Training error falls, validation rises.', 'Model fits noise.', 'Bias–variance', 'Model capacity', 'Train/val gap', 'Regularise.'],
      ['L2 and L1', 'Penalise weight size.', 'Smoother or sparser models.', 'Weight decay / sparsity', 'λ', 'Smaller weights', 'Tune λ.'],
      ['Early stopping', 'Keep the weights at min validation loss.', 'Cheap, effective regulariser.', 'Patience', 'Loss curves', 'Stopping epoch', 'Or add noise.'],
      ['Dropout', 'Drop units with prob 1 − p; scale at test.', 'Prevents co-adaptation.', 'Ensemble of thinned nets', 'p per layer', 'Test weights w·p', 'More data.'],
      ['More data and augmentation', 'Add or synthesise examples.', 'Directly reduces variance.', 'Invariances', 'Training set', 'Smaller gap', 'Done.']
    ],
    F: [
      { term: 'Cross-entropy loss', alias: ['cross entropy', 'cross-entropy', 'log loss', 'categorical cross entropy', 'binary cross entropy', 'negative log likelihood'], def: '−Σ tₖ ln pₖ: penalises low probability on the true class.', purpose: 'Classification loss.', how: 'With softmax/sigmoid, gradient = p − t.', example: 'p_true = 0.659 → 0.417.', related: 'Softmax', deep: '<p>It is the negative log-likelihood of a categorical (or Bernoulli) model.</p>' },
      { term: 'Softmax', alias: ['softmax', 'logits', 'softmax function'], def: 'pₖ = e^{zₖ} / Σⱼ e^{zⱼ}.', purpose: 'Turn scores into probabilities.', how: 'Subtract max z for numerical stability.', example: '(2, 1, 0.1) → (0.659, 0.242, 0.099).', related: 'Cross-entropy', deep: '<p>Temperature T: softmax(z/T) — smaller T makes it sharper.</p>' },
      { term: 'Overfitting', alias: ['overfitting', 'overfit', 'underfitting', 'generalisation', 'generalization', 'high variance'], def: 'Low training error but high error on new data.', purpose: 'The main failure mode of flexible models.', how: 'Detect with a validation set.', example: 'Degree 9: 0.03 vs 0.66.', related: 'Bias–variance', deep: '<p>Underfitting: high error on both sets (high bias).</p>' },
      { term: 'L2 and L1 regularisation', alias: ['l2', 'l1', 'weight decay', 'ridge', 'lasso', 'regularization', 'regularisation', 'penalty'], def: 'Add λ‖w‖² (L2) or λ‖w‖₁ (L1) to the loss.', purpose: 'Prefer small (L2) or sparse (L1) weights.', how: 'Tune λ on validation data.', example: 'λ = 0.01: norm 108 → 4.', related: 'Early stopping', deep: '<p>L2 in gradient descent multiplies weights by (1 − 2ηλ) each step: “decay”.</p>' },
      { term: 'Early stopping', alias: ['early stopping', 'patience', 'validation loss', 'stopping point'], def: 'Stop training when validation loss stops improving; keep the best weights.', purpose: 'Avoid overtraining.', how: 'Patience window, restore best checkpoint.', example: 'Epoch 149.', related: 'L2', deep: '<p>For linear models with gradient descent, early stopping is approximately equivalent to L2.</p>' },
      { term: 'Dropout', alias: ['dropout', 'inverted dropout', 'retention probability', 'keep probability', 'drop rate'], def: 'Randomly remove units during each training step with probability 1 − p.', purpose: 'Prevent co-adaptation; ensemble effect.', how: 'Test: multiply weights by p (or scale by 1/p during training).', example: 'p = 0.3, w = 0.7 → 0.21.', related: 'Ensembles', deep: '<p>Monte Carlo dropout at test time gives uncertainty estimates.</p>' },
      { term: 'Data augmentation', alias: ['data augmentation', 'augmentation', 'flip', 'crop', 'more data'], def: 'Create new training examples by label-preserving transformations.', purpose: 'Reduce variance; teach invariances.', how: 'Flips, crops, rotations, noise, colour jitter, mixup.', example: 'More points shrink the gap.', related: 'Transfer learning', deep: '<p>Transformations must not change the label (a flipped “6” can become “9”).</p>' }
    ],
    G: function () {
      const R = VCS.overfit, D = R.data(), w1 = R.ridge(D.tr, 1, 0), w3 = R.ridge(D.tr, 3, 0), w9 = R.ridge(D.tr, 9, 0), w9r = R.ridge(D.tr, 9, 0.01), nrm = w => Math.sqrt(w.reduce((s, v) => s + v * v, 0)), p = R.softmax([2, 1, 0.1]), tn = R.trainNet(D), r3 = v => v.toFixed(3);
      return {
        intro: '12 training points and 40 validation points from y = sin(2πx) + noise (σ = 0.25); polynomials in (2x − 1); a 1-30-1 tanh network.',
        steps: [
          ['Loss functions', `<div class="calc">softmax(2, 1, 0.1) = (${p.map(r3).join(', ')}); true class 1 → CE = −ln ${r3(p[0])} = ${r3(-Math.log(p[0]))}\nsigmoid output o = 0.01 for t = 1: MSE gradient (o − t)o(1 − o) = ${(-0.99 * 0.01 * 0.99).toFixed(4)}; CE gradient o − t = −0.99</div>`],
          ['Under- and overfitting (RMSE train / validation)', `<div class="calc">degree 1: ${r3(R.rmse(w1, D.tr))} / ${r3(R.rmse(w1, D.va))}\ndegree 3: ${r3(R.rmse(w3, D.tr))} / ${r3(R.rmse(w3, D.va))}\ndegree 9: ${r3(R.rmse(w9, D.tr))} / ${r3(R.rmse(w9, D.va))}</div>`],
          ['L2 penalty on degree 9', `<div class="calc">λ = 0: ‖w‖ = ${nrm(w9).toFixed(1)}, validation ${r3(R.rmse(w9, D.va))}\nλ = 0.01: ‖w‖ = ${nrm(w9r).toFixed(1)}, validation ${r3(R.rmse(w9r, D.va))}</div>`],
          ['Early stopping (network)', `<div class="calc">minimum validation MSE ${tn.best.v.toFixed(4)} at epoch ${tn.best.ep}\nat epoch ${tn.hist[tn.hist.length - 1][0]}: train ${tn.hist[tn.hist.length - 1][1].toFixed(4)}, validation ${tn.hist[tn.hist.length - 1][2].toFixed(4)}</div>`],
          ['Dropout test-time weights', `<div class="calc">retention p = (0.3, 0.5), trained weights (0.7, 0.4)\ntest weights = w·p = (${R.testWeights([0.7, 0.4], [0.3, 0.5]).map(v => +v.toFixed(4)).join(', ')})\ninverted dropout instead: divide activations by p during training, use (0.7, 0.4) at test</div>`]
        ],
        result: `<p>Degree 9 without regularisation overfits (validation ${r3(R.rmse(w9, D.va))}); L2 with λ = 0.01 brings it to ${r3(R.rmse(w9r, D.va))}, close to the right-sized cubic; the network should stop at epoch ${tn.best.ep}.</p>`,
        interpret: 'Use the validation set to choose λ, dropout rate and the stopping epoch; touch the test set only once at the end.',
        tryit: ['Unit kept with probability 0.8 during training; outgoing weight 1.5. Test-time weight?', '<div class="calc">1.5 × 0.8 = <span class="hl">1.2</span></div>']
      };
    },
    H: {
      tables: [
        { title: 'Loss functions', head: ['Task', 'Output layer', 'Loss', 'Output delta'], rows: [['Regression', 'Linear', 'MSE', 'y − t'], ['Binary classification', 'Sigmoid', 'Binary cross-entropy', 'o − t'], ['Multi-class', 'Softmax', 'Categorical cross-entropy', 'p − t'], ['Classification with MSE (not advised)', 'Sigmoid', 'MSE', '(o − t)·o(1 − o) — vanishes when saturated'], ['Robust regression', 'Linear', 'Huber / MAE', 'Clipped']] },
        { title: 'Regularisers compared', head: ['Method', 'Effect', 'Hyper-parameter', 'Cost'], rows: [['L2 / weight decay', 'Shrinks all weights', 'λ', 'Free'], ['L1', 'Zeros some weights', 'λ', 'Free'], ['Early stopping', 'Limits training time', 'Patience', 'Saves time'], ['Dropout', 'Noise; implicit ensemble', 'Keep prob. p', 'Slower convergence'], ['Augmentation', 'More varied data', 'Transform set', 'More compute'], ['Transfer learning', 'Start from good features', 'Layers to freeze', 'Needs a pre-trained model']] }
      ],
      choose: { options: ['L2 / weight decay', 'Early stopping', 'Augmentation / more data'], questions: [['Validation loss starts rising after 30 epochs', [1, 3, 0], [0, 1, 0], 'Stop there.'], ['Image classifier with only 400 labelled images', [1, 1, 3], [0, 0, 1], 'Augment (and transfer-learn).'], ['Weights grow very large and outputs swing wildly', [3, 1, 0], [1, 0, 0], 'Penalise weights.']] }
    },
    I: {
      adv: [['Better generalisation', 'Smaller train–validation gap.'], ['Cheap', 'L2 and early stopping cost nothing.'], ['Composable', 'Use several together.'], ['Cross-entropy trains faster', 'No saturation slowdown.']],
      dis: [['Extra hyper-parameters', 'λ, p, patience.'], ['Too much underfits', 'Bias increases.'], ['Dropout slows training', 'Noisy gradients.']],
      lim: [['Needs a validation set', 'Less data for training.'], ['No substitute for data quality', 'Label noise remains.'], ['Augmentations must preserve labels', 'Domain knowledge needed.']],
      apps: [['Image classification', ''], ['Language models', ''], ['Medical imaging with small data', ''], ['Any model selection', '']]
    },
    J: {
      defs: [['Overfitting', `Fitting ${kw('noise')} in the training data so that ${kw('validation error')} rises while training error falls.`], ['Dropout', `Randomly ${kw('removing units')} during training with probability 1 − p; at test time weights are ${kw('scaled by p')}.`], ['Early stopping', `Ending training at the epoch of ${kw('minimum validation loss')}.`]],
      two: [['Why use cross-entropy rather than MSE with a sigmoid output?', `<p>Its gradient is ${kw('o − t')}; MSE multiplies by σ′, which is ${kw('tiny when saturated')}.</p>`], ['What does L1 do that L2 does not?', `<p>Sets many weights ${kw('exactly to zero')} (sparsity).</p>`], ['Why scale weights by p at test time?', `<p>So expected inputs to the next layer ${kw('match training')}, when only a fraction p of units were active.</p>`]],
      five: [['Explain overfitting using training and validation loss curves, and mark where early stopping would end training.', '<p>Both fall at first; validation then reaches a minimum and rises while training keeps falling; stop (restore weights) at the validation minimum, typically after a patience window confirms it.</p>'], ['Neurons N1 and N2 were retained in 30 % and 50 % of iterations; trained outgoing weights 0.7 and 0.4. Give the test-phase weights and explain.', '<p>0.7 × 0.3 = 0.21, 0.4 × 0.5 = 0.20; at test all units are present, so each weight is scaled by its retention probability to keep expected activation the same.</p>']],
      ten: [['Discuss the causes of overfitting in deep networks and compare L2, L1, early stopping, dropout and data augmentation, with the curves you would expect.', '<p>Capacity ≫ data; noise; train/val gap. L2 shrinks, L1 sparsifies, early stopping limits effective capacity, dropout injects noise/ensembles, augmentation adds data; λ-curve and epoch-curve U-shapes.</p>']],
      numerical: [['Softmax of (1, 1, 1)?', '<div class="calc">(<span class="hl">1/3, 1/3, 1/3</span>)</div>'], ['p_true = 0.25. Cross-entropy?', '<div class="calc">−ln 0.25 = <span class="hl">1.386</span></div>']],
      marks: '<ul class="mb-0"><li>Definition and curves: 4.</li><li>Methods compared: 4.</li><li>Example / calculation: 2.</li></ul>',
      keywords: ['cross-entropy', 'softmax', 'MSE', 'overfitting', 'validation', 'L2', 'L1', 'weight decay', 'early stopping', 'dropout', 'augmentation']
    },
    K: [
      { t: 'mcq', q: 'Validation loss rises while training loss keeps falling. This is…', o: ['Underfitting', 'Overfitting', 'A learning-rate bug', 'Normal convergence'], a: 1, why: 'Gap widens.', no: ['Both would be high.', null, 'Not necessarily.', 'No.'] },
      { t: 'num', q: 'Neuron kept 40 % of the time during training; outgoing weight 0.5. Test-time weight?', a: 0.2, tol: 0, why: '0.5 × 0.4.' },
      { t: 'tf', q: 'True or false: L1 regularisation tends to produce sparse weights.', a: true, why: 'Exact zeros.' },
      { t: 'fill', q: 'Softmax followed by cross-entropy gives the output gradient p − ____.', a: ['t', 'target', 'y'], why: 'Clean gradient.' },
      { t: 'num', q: 'Softmax probability of the true class is 0.5. Cross-entropy loss (3 d.p.)?', a: 0.693, tol: 0.001, why: '−ln 0.5.' },
      { t: 'scn', q: 'Only 400 labelled x-ray images. Best first steps?', o: ['Train a huge net from scratch', 'Transfer learning plus augmentation', 'Remove the validation set', 'Increase the learning rate'], a: 1, why: 'Reuse features, add variation.', no: ['Overfits.', null, 'Lose model selection.', 'Unrelated.'] },
      { t: 'order', q: 'Order early stopping.', o: ['Train one epoch', 'Evaluate validation loss', 'Save weights if it is the best so far', 'Stop when no improvement for “patience” epochs and restore the best weights'], why: 'Procedure.' },
      { t: 'match', q: 'Match.', o: [['L2', 'Shrinks all weights'], ['L1', 'Zeros some weights'], ['Dropout', 'Random unit removal'], ['Augmentation', 'Synthetic examples']], why: 'Regularisers.' },
      { t: 'tf', q: 'True or false: with inverted dropout, weights must still be scaled at test time.', a: false, why: 'Scaling happened during training.' },
      { t: 'mcq', q: 'Which choice of λ in L2 gives the lowest validation error?', o: ['Always λ = 0', 'Always very large λ', 'An intermediate λ chosen on validation data', 'λ equal to the learning rate'], a: 2, why: 'U-shaped validation curve.', no: ['Overfits.', 'Underfits.', null, 'Unrelated.'] },
      { t: 'mcq', q: 'For a sigmoid output stuck at 0.01 with target 1, which loss gives a larger gradient?', o: ['MSE', 'Cross-entropy', 'Both equal', 'Neither'], a: 1, why: 'CE: −0.99; MSE: ≈ −0.0098.', no: ['Saturated.', null, 'No.', 'No.'] }
    ],
    L: { scenario: 'Explain how you would stop a deep network from overfitting a small dataset.', model: '<p>“First I use the right <b>loss</b> — cross-entropy with softmax for classification — and split off a <b>validation set</b>. Overfitting shows as training loss falling while <b>validation loss rises</b>. I add <b>L2 weight decay</b> (or <b>L1</b> for sparsity), tuning λ on validation; I use <b>dropout</b>, which drops units at random during training and scales weights by the <b>keep probability</b> at test time; I apply <b>early stopping</b>, keeping the weights from the epoch with the lowest validation loss; and I get <b>more or augmented data</b>, or start from a pre-trained network. Finally I evaluate once on an untouched <b>test set</b>.”</p>', checklist: ['Loss choice', 'Validation set', 'Detect overfitting', 'L2 / L1', 'Dropout and test scaling', 'Early stopping', 'Data / augmentation'] },
    M: {
      myths: [['Lower training loss always means a better model.', 'Validation loss decides.', ''], ['Dropout is used at test time too.', 'All units are kept; weights scaled (unless inverted).', ''], ['MSE is fine for classification.', 'It learns slowly when outputs saturate.', ''], ['More regularisation is always safer.', 'Too much underfits.', ''], ['Early stopping wastes training.', 'It saves time and improves generalisation.', '']],
      sheet: { def: 'Losses and techniques for generalisation.', flow: 'loss → train + validate → detect gap → L2/L1, dropout, early stop, augment → test once', points: ['Softmax + CE: δ = p − t.', 'Overfit: val ↑ while train ↓.', 'L2 shrinks; L1 zeros.', 'Dropout test weight = w × p.', 'Stop at min validation loss.'], keywords: ['cross-entropy', 'overfitting', 'weight decay', 'dropout', 'early stopping'], formula: 'w_test = p · w' }
    }
  });
})();
