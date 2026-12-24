/* VisualCS content — autoencoders and choosing a deep architecture: encoder, bottleneck code and decoder trained to reconstruct their input, undercomplete linear autoencoders recovering the PCA subspace, non-linear, sparse, denoising and convolutional autoencoders, variational autoencoders, uses (dimensionality reduction, pretraining for transfer, anomaly detection by reconstruction error, denoising), and matching tasks to MLP, CNN, RNN / seq2seq, autoencoder and GAN architectures (sections A–M). Simulation: js/viz/autoencoders.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('autoencoders', {
    tagline: 'An <b>autoencoder</b> squeezes its input through a narrow <b>code</b> and tries to rebuild it. The labels are the inputs themselves, so it learns from <b>unlabelled</b> data. A linear one rediscovers <b>PCA</b>. Deep ones give compact features, remove noise, flag <b>anomalies</b> by large reconstruction error, and provide pretrained encoders for transfer.',
    A: {
      what: '<p>An <b>autoencoder</b> is a network with an <b>encoder</b> h = f(x) that maps the input to a <b>code</b> (latent representation) and a <b>decoder</b> x̂ = g(h) that maps it back. It is trained to minimise <b>reconstruction error</b> ‖x − x̂‖². The target is the input itself, so this is <b>self-supervised</b> learning on unlabelled data.</p><p>To stop it learning the identity, the code is constrained:</p><ul><li><b>Undercomplete</b>: a bottleneck smaller than the input.</li><li><b>Sparse</b>: a penalty keeps most code units inactive.</li><li><b>Denoising</b>: corrupt the input and reconstruct the clean version.</li><li><b>Contractive</b>: penalise sensitivity to the input.</li></ul><p>A <b>linear</b> undercomplete autoencoder trained on squared error learns the same subspace as <b>PCA</b>: its decoder direction lines up with the top principal component. Non-linear (deep, convolutional) autoencoders find curved manifolds.</p><p>A <b>variational autoencoder</b> (VAE) makes the code a probability distribution. The encoder outputs μ and σ, a code is sampled with the reparameterisation z = μ + σ ε, and the loss adds a <b>KL term</b> that pulls q(z | x) towards N(0, I). Decoding random z then generates new data, which makes the VAE a generative model alongside GANs.</p><p>Uses include:</p><ul><li>dimensionality reduction and visualisation;</li><li><b>pretraining</b>: keep the encoder, drop the decoder, add a classifier head and fine-tune on few labels (self-taught transfer);</li><li><b>anomaly detection</b>: train on normal data, and flag inputs that reconstruct badly;</li><li>denoising and inpainting;</li><li>compression.</li></ul><p>Choosing an architecture is a core skill:</p><ul><li><b>MLP</b>: fixed-length tabular input.</li><li><b>CNN</b>: grid data (images, spectrograms) with an FC + softmax head for multi-class labels, or one sigmoid unit for yes/no.</li><li><b>RNN / LSTM / GRU</b>: sequences in, one output out.</li><li><b>seq2seq encoder–decoder</b>: sequence to sequence (translation, captioning with a CNN encoder).</li><li><b>Autoencoder</b>: unlabelled representation learning.</li><li><b>GAN</b>: generating realistic new images, video or sound.</li></ul>',
      why: 'Unlabelled data are plentiful and labels are expensive. Autoencoders turn unlabelled data into useful features, detect what is “not normal” without examples of failures, and explain how PCA, representation learning and generative models connect.',
      problem: 'Learn a compact representation of the data that keeps enough information to reconstruct it.',
      where: 'Fraud and fault detection, image denoising, pretraining encoders for small labelled sets, recommender embeddings, molecule and image generation (VAE), compression.',
      happens: 'Unlabelled x → encoder → code h (bottleneck) → decoder → x̂ → loss ‖x − x̂‖² (+ penalty / KL) → backprop → use the encoder (features), the error (anomalies) or the decoder (generation).',
      model: '<b>Summarising a book in one paragraph and rewriting it from the summary:</b> a good summary (code) keeps what matters, so the rewrite is close. A page that cannot be rebuilt from such a summary is unusual: an anomaly.',
      outcomes: ['Describe the encoder, code, decoder and reconstruction loss.', 'Explain why the code must be constrained.', 'Relate linear autoencoders to PCA.', 'Explain denoising, sparse and variational autoencoders.', 'Use reconstruction error for anomaly detection.', 'Choose MLP, CNN, RNN, seq2seq, autoencoder or GAN for a scenario.']
    },
    B: {
      title: 'Spotting faulty pumps from vibration sensors',
      story: 'A water board had years of vibration readings from healthy pumps and almost no records of failures. An engineer trained an autoencoder on the healthy readings only, with a narrow bottleneck. On new data it rebuilt healthy vibration patterns almost perfectly. When a bearing began to wear, the reconstruction error rose well above its usual range days before the pump failed, because the network had never learned to represent that pattern. The board set a threshold at the 99th percentile of the error on healthy data and sent alerts above it. In a test on two features, the linear version found the same main direction as PCA (to within a third of a degree). A point far off that line had a reconstruction error dozens of times the average.',
      life: [['📚', 'Book summary and rewrite', 'Encode and decode.'], ['🧳', 'Packing a small suitcase', 'Bottleneck.'], ['📻', 'Recognising a familiar song through static', 'Denoising.'], ['🚨', 'An unfamiliar sound in the engine', 'Anomaly.'], ['🎨', 'Sketch from a vague memory', 'VAE generation.']],
      tech: [['Keras / PyTorch autoencoders', 'Dense and convolutional', ''], ['VAE', 'Generative latent models', ''], ['PyOD', 'Anomaly detection toolkit', ''], ['Stable Diffusion', 'Works in a VAE latent space', '']],
      map: [['Summary', 'Code h', ''], ['Rewrite', 'Decoder output x̂', ''], ['Difference', 'Reconstruction error', ''], ['Suitcase size', 'Bottleneck width', ''], ['Unfamiliar sound', 'High error → anomaly', '']],
      reality: 'Overcomplete autoencoders without a penalty can copy the input perfectly and learn nothing useful. The constraint is what forces learning.'
    },
    C: {
      intro: 'Reconstruction, the PCA connection and the VAE loss.',
      math: `<div class="formula">h = f(Wₑx + bₑ), &nbsp; x̂ = g(W_d h + b_d), &nbsp; L = (1/N) Σ ‖x − x̂‖² &nbsp;(+ λ Ω(h) for sparse)</div>
        <div class="formula">linear AE, 1-D code: x̂ = d (eᵀx) &nbsp;⇒&nbsp; optimum spans the top eigenvector of the covariance (PCA)</div>
        <div class="formula">VAE: L = E<sub>q(z|x)</sub>[ −log p(x | z) ] + KL( q(z | x) ‖ N(0, I) ), &nbsp; z = μ + σ ⊙ ε</div>`,
      diagram: {
        w: 1100, h: 200, title: 'Autoencoder', desc: 'Encoder → bottleneck code → decoder; the input is its own target.',
        nodes: [['x', 10, 70, 150, 60, 'Input x', 'unlabelled', 'blue'], ['e', 200, 50, 180, 100, 'Encoder', 'Dense / Conv layers', 'purple'], ['h', 420, 75, 130, 50, 'Code h', 'bottleneck', 'amber'], ['d', 590, 50, 180, 100, 'Decoder', 'mirror of encoder', 'purple'], ['xh', 810, 70, 140, 60, 'x̂', 'reconstruction', 'blue'], ['l', 980, 70, 110, 60, 'Loss', '‖x − x̂‖²', 'red']],
        edges: [['x', 'e', ''], ['e', 'h', ''], ['h', 'd', ''], ['d', 'xh', ''], ['xh', 'l', ''], ['x', 'l', 'target']]
      },
      legend: [['purple', 'Networks'], ['amber', 'Code'], ['red', 'Training signal']]
    },
    D: {
      intro: 'Watch a linear 2 → 1 → 2 autoencoder train on correlated points: the reconstruction line rotates until it matches the first principal component. Then drag an outlier further out and watch its reconstruction error explode compared with normal points.',
      whatif: 'Move the outlier along the main direction instead of across it. Why does its reconstruction error stay small even though it is far from the others?',
      reality: 'Real autoencoders use many non-linear layers and codes of tens to hundreds of units. The anomaly threshold is set on a validation set of normal data.'
    },
    E: [
      ['Encoder–code–decoder', 'Input is the target.', 'Self-supervised.', '2 → 1 → 2', 'x', 'x̂', 'Train.'],
      ['Training by reconstruction', 'Gradient descent on ‖x − x̂‖².', 'Learning.', 'loss 0.14', 'Unlabelled data', 'Weights', 'PCA link.'],
      ['Linear AE = PCA', 'Same subspace.', 'Insight.', 'angle 0.3°', 'Covariance', 'Direction', 'Variants.'],
      ['Sparse, denoising, VAE', 'Constraints and sampling.', 'Better codes.', 'z = μ + σε', 'Penalty / noise / KL', 'Code', 'Anomaly.'],
      ['Anomaly detection', 'High error = unusual.', 'Use.', 'error ×66', 'New point', 'Flag', 'Choose nets.'],
      ['Choosing an architecture', 'CNN, RNN, seq2seq, AE, GAN.', 'Design.', 'image → CNN + softmax', 'Task', 'Network', 'Done.']
    ],
    F: [
      { term: 'Autoencoder', alias: ['autoencoder', 'auto-encoder', 'encoder', 'decoder', 'reconstruction', 'reconstruction error'], def: 'A network trained to reproduce its input through a code.', purpose: 'Unsupervised representation learning.', how: 'Minimise ‖x − x̂‖².', example: 'Image → 32-unit code → image.', related: 'PCA', deep: '<p>Training is self-supervised: the input supplies the target.</p>' },
      { term: 'Bottleneck code', alias: ['bottleneck', 'code', 'latent representation', 'latent space', 'undercomplete', 'overcomplete'], def: 'The narrow middle layer h.', purpose: 'Force compression.', how: 'Fewer units than the input (undercomplete).', example: '784 pixels → 32 numbers.', related: 'Dimensionality reduction', deep: '<p>Overcomplete codes need regularisation or they learn the identity.</p>' },
      { term: 'Linear AE and PCA', alias: ['linear autoencoder', 'pca equivalence'], def: 'A linear undercomplete AE with squared loss spans the principal subspace.', purpose: 'Connects AEs to PCA.', how: 'Optimal decoder direction = top eigenvector.', example: 'Learned direction within 0.3° of PC1.', related: 'SVD & PCA', deep: '<p>The weights need not be orthonormal; only the subspace matches.</p>' },
      { term: 'Denoising and sparse AEs', alias: ['denoising autoencoder', 'sparse autoencoder', 'contractive autoencoder', 'regularised autoencoder'], def: 'Regularised autoencoders: reconstruct clean from corrupted input, or keep codes sparse.', purpose: 'Robust, meaningful features.', how: 'Add noise / L1 or KL sparsity penalty.', example: 'Remove static from audio.', related: 'Regularisation', deep: '<p>Stacked denoising autoencoders were an early deep-pretraining method.</p>' },
      { term: 'Variational autoencoder', alias: ['vae', 'variational autoencoder', 'kl divergence', 'reparameterisation trick', 'reparameterization trick', 'elbo'], def: 'An autoencoder whose code is a distribution, trained with reconstruction + KL loss.', purpose: 'Generate new samples.', how: 'z = μ + σ ε; decode random z.', example: 'Generate new faces.', related: 'GANs', deep: '<p>The loss is the negative evidence lower bound (ELBO).</p>' },
      { term: 'Anomaly detection by reconstruction', alias: ['anomaly detection', 'novelty detection', 'outlier detection', 'reconstruction threshold'], def: 'Flag inputs whose reconstruction error exceeds a threshold learned on normal data.', purpose: 'Detect unseen faults.', how: 'Train on normal; threshold the error.', example: 'Pump vibration alert.', related: 'Outlier detection', deep: '<p>Points far along the main direction reconstruct well; points off the manifold do not.</p>' },
      { term: 'Architecture selection', alias: ['architecture selection', 'which neural network', 'cnn vs rnn', 'seq2seq', 'sequence to sequence', 'mlp', 'softmax head'], def: 'Matching data and task to MLP, CNN, RNN, seq2seq, autoencoder or GAN.', purpose: 'Design.', how: 'Grid → CNN; sequence → RNN; seq → seq → encoder–decoder; unlabelled → AE; generate → GAN.', example: 'Cat photo → breed: CNN + FC + softmax.', related: 'CNN', deep: '<p>Yes/no outputs use one sigmoid / threshold unit; many classes use softmax.</p>' }
    ],
    G: function () {
      const A = VCS.aml, X = A.corrData(), ae = A.linearAE(X), errs = X.map(ae.err), avg = errs.reduce((s, v) => s + v, 0) / errs.length, out = [1.5, -2.5], along = [4.5, 3.0], eo = ae.err(out), ea = ae.err(along);
      return {
        intro: '40 correlated 2-D points (main axis at 0.6 rad), a linear autoencoder 2 → 1 → 2 trained by gradient descent for 300 steps (η = 0.02).',
        steps: [
          ['Initial loss', `<div class="calc">random e, d → reconstruction MSE ${ae.snaps[0].loss.toFixed(3)}</div>`],
          ['Training', `<div class="calc">${ae.snaps.filter((_, k) => k % 4 === 0).map(s => `step ${s.it}: ${s.loss.toFixed(3)}`).join(' → ')}</div>`],
          ['Compare with PCA', `<div class="calc">covariance eigenvalues ${ae.lambda.map(v => v.toFixed(3)).join(', ')}; PC1 = (${ae.pc1.map(v => v.toFixed(3)).join(', ')}); decoder direction differs by ${ae.angle.toFixed(2)}°</div>`],
          ['Minimum possible loss', `<div class="calc">best 1-D linear reconstruction leaves λ₂ = ${ae.lambda[1].toFixed(3)}; reached ${ae.loss.toFixed(3)}</div>`],
          ['Anomaly scores', `<div class="calc">mean error on training points ${avg.toFixed(3)} · point (${out.join(', ')}) off the line: ${eo.toFixed(3)} (×${(eo / avg).toFixed(0)}) · point (${along.join(', ')}) along the line: ${ea.toFixed(3)}</div>`]
        ],
        result: `<p>The autoencoder discovers the principal direction on its own (${ae.angle.toFixed(1)}° from PC1), and its loss reaches the PCA limit λ₂. A point off the line has a reconstruction error ${(eo / avg).toFixed(0)} times the average and is flagged. A point far out but along the line is reconstructed well.</p>`,
        interpret: 'Reconstruction error measures distance from the learned subspace, not from the data’s centre. That is why autoencoders detect unusual patterns rather than just extreme values.',
        tryit: ['Image (photo of a cat) → breed among 12 classes. Architecture?', '<div class="calc"><span class="hl">CNN → fully connected → softmax</span></div>'],
        verify: { loss: +ae.loss.toFixed(4), l2: +ae.lambda[1].toFixed(4), angle: +ae.angle.toFixed(2), ratio: Math.round(eo / avg), along: +ea.toFixed(3) }
      };
    },
    H: {
      tables: [
        { title: 'Which network?', head: ['Task', 'Architecture'], rows: [['Cat photo → breed (12 classes)', 'CNN → FC → softmax'], ['Photo → is it a cat? (yes/no)', 'CNN → FC → single sigmoid / threshold unit'], ['Sensor sequence → fault type', 'RNN / LSTM / GRU → softmax'], ['Sentence → translation', 'seq2seq encoder–decoder (RNN or Transformer)'], ['Cat voice → text description', 'CNN or RNN encoder over audio → RNN decoder'], ['Learn features from 100K unlabelled images', 'Convolutional autoencoder'], ['Generate realistic new cat photos / videos', 'GAN (or VAE / diffusion)'], ['Tabular features → price', 'MLP → single linear unit']] },
        { title: 'Autoencoder variants', head: ['Variant', 'Constraint', 'Use'], rows: [['Undercomplete', 'Small code', 'Compression, PCA-like'], ['Sparse', 'Sparsity penalty', 'Interpretable features'], ['Denoising', 'Corrupted input', 'Robust features, cleaning'], ['Convolutional', 'Conv layers', 'Images'], ['Variational', 'KL to N(0, I)', 'Generation']] }
      ],
      choose: { options: ['Autoencoder', 'CNN classifier', 'GAN'], questions: [['Detect fraud with no labelled fraud cases', [3, 0, 1], [1, 0, 0], 'Reconstruction error.'], ['Label X-ray images as pneumonia / normal with 50K labels', [0, 3, 0], [0, 1, 0], 'Supervised images.'], ['Create new synthetic product photos', [1, 0, 3], [0, 0, 1], 'Generation.']] }
    },
    I: {
      adv: [['No labels needed', 'Self-supervised.'], ['Non-linear reduction', 'Beyond PCA.'], ['Anomaly detection', 'Learns only “normal”.'], ['Pretraining', 'Encoder reused.']],
      dis: [['Can learn identity', 'Without a constraint.'], ['Blurry reconstructions', 'Squared loss averages.'], ['Threshold choice', 'For anomalies.']],
      lim: [['Code not interpretable', 'Mixtures of features.'], ['Training cost', 'Deep models.'], ['Anomalies similar to normal', 'Reconstruct well, missed.']],
      apps: [['Fraud / fault detection', ''], ['Denoising', ''], ['Pretraining', ''], ['Generation (VAE)', '']]
    },
    J: {
      defs: [['Autoencoder', `A network trained to ${kw('reconstruct its input')} through a ${kw('bottleneck code')}.`], ['Denoising AE', `Reconstructs the ${kw('clean')} input from a ${kw('corrupted')} one.`], ['VAE', `Code is a ${kw('distribution')}; loss = reconstruction + ${kw('KL')}.`]],
      two: [['Why constrain the code?', '<p>Otherwise the network learns the identity.</p>'], ['How does an AE detect anomalies?', '<p>Trained on normal data; large reconstruction error flags unusual inputs.</p>'], ['Relation of a linear AE to PCA?', '<p>Same principal subspace.</p>']],
      five: [['Describe how to use 100K unlabelled images to improve a classifier with 1K labels.', '<p>Train a convolutional AE; keep the encoder (weights unlocked or locked); add FC and softmax; fine-tune on labelled data; discard the decoder.</p>'], ['Compare autoencoders, VAEs and GANs.', '<p>Reconstruction vs probabilistic code with KL vs adversarial generator/discriminator.</p>']],
      ten: [['Explain autoencoders, their variants and applications, and choose architectures for a set of scenarios.', '<p>Full answer.</p>']],
      numerical: [['Input 784, code 32: compression ratio?', '<div class="calc"><span class="hl">24.5×</span></div>'], ['Eigenvalues 3.4 and 0.14: best 1-D linear AE MSE?', '<div class="calc"><span class="hl">0.14</span></div>'], ['Errors on normal data have 99th percentile 0.2; new error 0.9: flag?', '<div class="calc"><span class="hl">yes</span></div>']],
      marks: '<ul class="mb-0"><li>Structure and loss: 2.</li><li>Constraint/variants: 3.</li><li>Uses (anomaly, pretraining): 3.</li><li>Architecture choice: 2.</li></ul>',
      keywords: ['autoencoder', 'encoder', 'decoder', 'code', 'bottleneck', 'reconstruction error', 'self-supervised', 'undercomplete', 'sparse', 'denoising', 'contractive', 'convolutional autoencoder', 'variational autoencoder', 'KL divergence', 'reparameterisation', 'anomaly detection', 'pretraining', 'CNN', 'RNN', 'seq2seq', 'GAN']
    },
    K: [
      { t: 'mcq', q: 'An autoencoder is trained to…', o: ['Reconstruct its input from a compressed code', 'Classify labelled images', 'Generate data by fooling a discriminator', 'Predict the next word'], a: 0, why: 'Reconstruction.', no: [null, 'Supervised classifier.', 'GAN.', 'Language model.'] },
      { t: 'tf', q: 'True or false: a linear autoencoder with squared error learns the same subspace as PCA.', a: true, why: 'Principal subspace.' },
      { t: 'mcq', q: 'Best network to learn features from 100,000 unlabelled cat images?', o: ['An autoencoder with CNNs as encoder and decoder', 'An RNN followed by softmax', 'A GAN followed by a threshold unit', 'An MLP with a single output'], a: 0, why: 'Unlabelled images.', no: [null, 'Not sequences.', 'Not for features here.', 'Needs labels.'] },
      { t: 'mcq', q: 'Cat image → one of 12 breeds. Most suitable?', o: ['A CNN followed by a fully connected layer and a softmax layer', 'An RNN followed by softmax', 'A GAN followed by softmax', 'A CNN followed by a single threshold neuron'], a: 0, why: 'Multi-class image.', no: [null, 'Not a sequence.', 'Not generation.', 'Binary only.'] },
      { t: 'fill', q: 'In a VAE the loss adds a ____ divergence term to the reconstruction error.', a: ['KL', 'kl', 'Kullback-Leibler', 'kullback–leibler'], why: 'KL to the prior.' },
      { t: 'num', q: 'Input 784 values, code 32: compression ratio?', a: 24.5, tol: 0.01, why: '784/32.' },
      { t: 'scn', q: 'You need to detect failing machines but have no failure examples. Approach?', o: ['Train an autoencoder on normal data and flag high reconstruction error', 'Train a CNN classifier', 'Use a GAN generator', 'Use k-means with k = 2 on labels'], a: 0, why: 'One-class.', no: [null, 'Needs both classes.', 'Generates, does not detect.', 'No labels.'] },
      { t: 'match', q: 'Match the variant.', o: [['Denoising', 'Reconstruct clean from corrupted input'], ['Sparse', 'Penalise active code units'], ['Variational', 'Code is a distribution with KL loss'], ['Undercomplete', 'Code smaller than input']], why: 'Variants.' },
      { t: 'order', q: 'Order reusing an autoencoder for classification.', o: ['Train the autoencoder on unlabelled data', 'Discard the decoder', 'Attach FC and softmax layers to the encoder', 'Fine-tune on labelled data'], why: 'Self-taught.' },
      { t: 'mcq', q: 'Which input is reconstructed well by a 1-D linear autoencoder?', o: ['A point far out along the main direction', 'A point far off the main direction', 'Any point equally', 'Only the mean'], a: 0, why: 'On the subspace.', no: [null, 'High error.', 'No.', 'No.'] },
      { t: 'tf', q: 'True or false: an overcomplete autoencoder without regularisation can learn the identity map.', a: true, why: 'Nothing forces compression.' }
    ],
    L: { scenario: 'Explain autoencoders and two practical uses.', model: '<p>“An autoencoder has an <b>encoder</b> to a <b>code</b> and a <b>decoder</b> back, and it is trained on unlabelled data to minimise <b>reconstruction error</b>. The code is constrained (bottleneck, sparsity, noise) so the network cannot copy its input. A linear undercomplete AE learns the <b>PCA</b> subspace; deep and convolutional AEs find non-linear manifolds; a <b>VAE</b> makes the code a distribution with a KL term and can generate data. First use: <b>pretraining</b>. Train a convolutional AE on many unlabelled images, keep the encoder, add FC and softmax layers, and fine-tune on the few labelled ones. Second use: <b>anomaly detection</b>. Train on normal data and flag inputs with high reconstruction error.”</p>', checklist: ['Encoder/code/decoder', 'Constraint', 'PCA link', 'VAE', 'Pretraining', 'Anomaly'] },
    M: {
      myths: [['Autoencoders need labels.', 'The input is the target.', ''], ['Bigger codes are always better.', 'They can learn the identity.', ''], ['Far points always have high error.', 'Not if they lie on the learned subspace.', ''], ['VAEs and GANs train the same way.', 'KL + reconstruction vs adversarial.', ''], ['Use an RNN for images.', 'Use a CNN.', '']],
      sheet: { def: 'Encoder → code → decoder trained to reconstruct the input.', flow: 'x → f → h → g → x̂ → ‖x − x̂‖²', points: ['Constrain the code.', 'Linear AE ≈ PCA.', 'Denoising, sparse, VAE.', 'Anomaly = high error.', 'Pretrain encoder for transfer.', 'Grid → CNN; sequence → RNN; generate → GAN.'], keywords: ['autoencoder', 'bottleneck', 'VAE', 'anomaly'], formula: 'L = ‖x − g(f(x))‖²' }
    }
  });
})();
