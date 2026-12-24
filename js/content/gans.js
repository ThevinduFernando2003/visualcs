/* VisualCS content — generative adversarial networks: discriminative vs generative models, maximum likelihood and KL / JS divergence, generator G(z) from noise and discriminator D(x) as a real/fake classifier, the minimax value function and optimal discriminator, alternating training, the non-saturating generator loss for vanishing gradients, non-convergence (simultaneous gradient play oscillates), mode collapse and minibatch discrimination, variants (DCGAN, conditional, CycleGAN, video and audio GANs), and composing custom GAN losses (sections A–M). Simulation: js/viz/gans.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('gans', {
    tagline: 'Two networks play a game. The <b>generator</b> turns random noise into fake samples, and the <b>discriminator</b> tries to tell fake from real. Each improves by beating the other, until the fakes are indistinguishable from real data, D = ½ everywhere. Training is famously unstable: the players can <b>oscillate</b> without converging, or the generator can <b>collapse</b> to a few outputs.',
    A: {
      what: '<p><b>Discriminative</b> models learn P(y | x), e.g. image → label. They cannot model P(x), so they cannot sample new images. <b>Generative</b> models learn the data distribution P(x) so they can create new samples. Classic maximum-likelihood fitting of, say, a Gaussian mixture can only produce a few blobs. A <b>GAN</b> (Goodfellow et al. 2014) instead learns an implicit distribution through a deep network.</p><p>A GAN has two parts:</p><ul><li>The <b>generator</b> G maps noise z ~ N(0, I) (a latent code) to a sample G(z). It never sees the training data directly.</li><li>The <b>discriminator</b> D(x) is a binary classifier that outputs the probability that x is real. Its real-class data are the training set, and its fake-class data come from G.</li></ul><p>They play a <b>minimax game</b>:</p><p class="formula">min_G max_D V(D, G) = E_x[log D(x)] + E_z[log(1 − D(G(z)))].</p><p>For a fixed G, the best discriminator is D*(x) = p_data(x) / (p_data(x) + p_g(x)). At the global optimum p_g = p_data, D* = ½ everywhere and V = −log 4. At that point the generator minimises the Jensen–Shannon divergence between the two distributions.</p><p><b>Training</b> alternates minibatch SGD steps:</p><ol><li>Sample m real examples and m noise vectors.</li><li>Ascend V in D’s parameters, possibly for k steps so D stays ahead.</li><li>Update G with D frozen, back-propagating through D.</li></ol><p>Early on, D easily rejects fakes and log(1 − D(G(z))) saturates, so the gradient vanishes. The fix is the <b>non-saturating</b> loss: G maximises log D(G(z)) instead.</p><p><b>Problems</b>:</p><ul><li><b>Non-convergence</b>: SGD was not designed to find a Nash equilibrium, and simultaneous gradient play on V = xy spirals outwards.</li><li><b>Mode collapse</b>: G produces only a few kinds of output that fool D. Minibatch discrimination, which lets D look at a whole batch’s diversity, pushes back.</li><li>Evaluation is hard, because the probability is implicit.</li></ul><p>Variants include DCGAN (convolutional), <b>conditional</b> GANs (G and D both see a label), CycleGAN (unpaired image translation), and GANs for video and audio. Exam-style questions build custom losses by weighting real and fake error terms and adding constraints, such as making a generated image equidistant from two parents.</p>',
      why: 'GANs made photorealistic image synthesis possible and introduced adversarial training, which reappears in domain adaptation and robustness. Understanding the game explains why they are powerful and why they are hard to train.',
      problem: 'Learn to sample from a data distribution without writing down its density.',
      where: 'Image synthesis and super-resolution, style transfer, data augmentation for small datasets, image-to-image translation, synthetic medical images, video and voice generation, and deepfakes (with the ethical issues they raise).',
      happens: 'Noise z → G → fake; real x from data → D scores both → update D to separate them → update G (through D) to fool it → repeat → hopefully D → ½ and fakes ≈ real.',
      model: '<b>A forger and an art inspector:</b> the forger paints fakes and the inspector judges them. Each round, the inspector learns new tell-tale signs and the forger learns to avoid them. A forger who only ever paints one perfect fake has mode-collapsed.',
      outcomes: ['Contrast discriminative and generative models.', 'Write the GAN minimax objective and the optimal discriminator.', 'Describe alternating training and the non-saturating loss.', 'Explain non-convergence and mode collapse.', 'Name GAN variants and uses.', 'Build a weighted custom GAN loss.']
    },
    B: {
      title: 'Generating new cat-breed images from two parents',
      story: 'A pet-breeding start-up wanted to show customers what a kitten from two parent cats might look like. They trained a DCGAN on cat photos. The generator took 100 random numbers and produced a 64 × 64 image, and the discriminator learned to separate real photos from fakes. Early on, D won easily and G’s gradient vanished; switching to the non-saturating loss fixed it. Later, G started producing almost the same grey tabby every time: mode collapse. Minibatch discrimination and a smaller learning rate restored variety. For the “kitten from two parents” feature they wrote a custom loss. Each real parent image got error weight 0.2, the generated image 0.3, and a further 0.3 term penalised the difference between the generated image’s distances to each parent, so the kitten sits halfway between them.',
      life: [['🖼️', 'Forger vs inspector', 'Adversarial game.'], ['🎭', 'Actor who always plays one role', 'Mode collapse.'], ['🔁', 'Two people pushing a revolving door', 'Oscillation.'], ['🎲', 'Dice → painting', 'Noise to sample.'], ['🧪', 'Taste test blind', 'Discriminator.']],
      tech: [['DCGAN', 'Convolutional GAN', ''], ['StyleGAN', 'High-resolution faces', ''], ['Pix2Pix / CycleGAN', 'Image-to-image translation', ''], ['WGAN', 'Wasserstein loss for stability', '']],
      map: [['Forger', 'Generator G', ''], ['Inspector', 'Discriminator D', ''], ['Blank canvas inspiration', 'Noise z', ''], ['Inspector fooled half the time', 'D = ½', ''], ['Only one painting style', 'Mode collapse', '']],
      reality: 'Diffusion models have overtaken GANs for most image generation, but GANs remain faster at sampling and are still used for super-resolution and real-time tasks.'
    },
    C: {
      intro: 'Value function, optimal discriminator and losses.',
      math: `<div class="formula">min<sub>G</sub> max<sub>D</sub> V(D, G) = E<sub>x∼p<sub>data</sub></sub>[log D(x)] + E<sub>z∼p<sub>z</sub></sub>[log(1 − D(G(z)))]</div>
        <div class="formula">D*(x) = p<sub>data</sub>(x) / (p<sub>data</sub>(x) + p<sub>g</sub>(x)) &nbsp;·&nbsp; at p<sub>g</sub> = p<sub>data</sub>: D* = ½, V = −log 4 = −1.386</div>
        <div class="formula">non-saturating G loss: −E<sub>z</sub>[log D(G(z))] &nbsp;·&nbsp; simple error form: E = ½ E<sub>x</sub>[1 − D(x)] + ½ E<sub>z</sub>[D(G(z))]</div>`,
      diagram: {
        w: 1100, h: 200, title: 'GAN', desc: 'G turns noise into fakes; D judges real vs fake; gradients flow back to both.',
        nodes: [['z', 10, 130, 140, 54, 'Noise z', 'N(0, I)', 'amber'], ['g', 190, 130, 170, 54, 'Generator G', 'deconv / MLP', 'purple'], ['f', 400, 130, 150, 54, 'Fake G(z)', '', 'red'], ['r', 400, 20, 150, 54, 'Real x', 'training data', 'blue'], ['d', 600, 70, 180, 60, 'Discriminator D', 'binary classifier', 'green'], ['o', 830, 70, 240, 60, 'P(real)', 'loss → update D, then G', 'green']],
        edges: [['z', 'g', ''], ['g', 'f', ''], ['f', 'd', ''], ['r', 'd', ''], ['d', 'o', ''], ['o', 'g', 'gradient through D']]
      },
      legend: [['purple', 'Generator'], ['green', 'Discriminator'], ['blue', 'Real data']]
    },
    D: {
      intro: 'Train a tiny 1-D GAN. The generator is G(z) = a·z + b and the discriminator is a logistic curve. Watch the fake histogram slide onto the real one while D’s curve flattens towards ½. Give the discriminator more steps per round and the generator’s spread shrinks, a loss of diversity. Try a two-peaked target. Finally, see how simultaneous gradient play on V = xy spirals away from the equilibrium.',
      whatif: 'Set discriminator steps to 3. What happens to a, the generator’s spread? Why is that a problem even if the samples look plausible?',
      reality: 'Real GANs have millions of parameters on both sides. Stabilisers such as spectral normalisation, the Wasserstein loss and two-time-scale learning rates matter more than the basic algorithm.'
    },
    E: [
      ['Generative vs discriminative', 'Learn P(x).', 'Why GANs.', 'sample new data', 'Data', 'Sampler', 'Game.'],
      ['Minimax game', 'V(D, G).', 'Objective.', 'D* = p/(p + p_g)', 'Real, fake', 'Value', 'Train.'],
      ['Alternating training', 'k D-steps, 1 G-step.', 'Algorithm.', 'fakes move to real', 'Minibatches', 'Updated G, D', 'Equilibrium.'],
      ['Equilibrium & non-saturating loss', 'D → ½.', 'Goal and fix.', 'V → −1.386', 'p_g = p_data', 'D = ½', 'Problems.'],
      ['Mode collapse & capacity', 'Low diversity.', 'Failure.', 'a 0.6 → 0.18', 'Strong D', 'Narrow G', 'Oscillation.'],
      ['Non-convergence & custom losses', 'Spiral; weighted terms.', 'Theory and design.', 'radius × √(1+η²)', 'Simultaneous steps', 'Divergence', 'Done.']
    ],
    F: [
      { term: 'Generative model', alias: ['generative model', 'discriminative model', 'p(x)', 'maximum likelihood', 'kl divergence', 'jensen shannon'], def: 'A model of the data distribution P(x) that can produce new samples.', purpose: 'Synthesis.', how: 'Explicit density (VAE, flows) or implicit sampler (GAN).', example: 'Generate cat photos.', related: 'VAE', deep: '<p>Maximum likelihood minimises KL(p_data ‖ p_model); the GAN optimum minimises JS divergence.</p>' },
      { term: 'Generator', alias: ['generator', 'g(z)', 'latent noise', 'latent vector', 'noise vector'], def: 'A network mapping noise z to a sample.', purpose: 'Produce fakes.', how: 'Trained by gradients through D.', example: '100-D z → 64×64 image.', related: 'Discriminator', deep: '<p>It never sees training data directly, which reduces overfitting.</p>' },
      { term: 'Discriminator', alias: ['discriminator', 'd(x)', 'critic', 'real or fake'], def: 'A binary classifier: real vs generated.', purpose: 'Training signal for G.', how: 'Maximise log D(x) + log(1 − D(G(z))).', example: 'CNN outputting P(real).', related: 'Generator', deep: '<p>Its only job is to make G work harder; it is discarded after training.</p>' },
      { term: 'Minimax objective', alias: ['minimax', 'value function', 'zero-sum game', 'nash equilibrium', 'optimal discriminator'], def: 'min_G max_D E[log D(x)] + E[log(1 − D(G(z)))].', purpose: 'Formalise the game.', how: 'Equilibrium at p_g = p_data, D = ½.', example: 'V = −log 4 at the optimum.', related: 'Game theory', deep: '<p>D*(x) = p_data/(p_data + p_g) for a fixed G.</p>' },
      { term: 'Non-saturating loss', alias: ['non-saturating loss', 'vanishing gradient gan', 'log d trick'], def: 'G maximises log D(G(z)) instead of minimising log(1 − D(G(z))).', purpose: 'Strong gradients early in training.', how: 'Same fixed point, better gradients.', example: 'D(G(z)) ≈ 0 early: −log D is steep.', related: 'Vanishing gradients', deep: '<p>Recommended in the original paper.</p>' },
      { term: 'Mode collapse', alias: ['mode collapse', 'mode dropping', 'minibatch discrimination', 'lack of diversity'], def: 'G produces only a small variety of outputs.', purpose: 'Key failure mode.', how: 'Counter with minibatch discrimination, unrolled GANs, WGAN.', example: 'Every generated cat is the same tabby.', related: 'Non-convergence', deep: '<p>Happens when G exploits a specific weakness of the current D.</p>' },
      { term: 'Non-convergence and variants', alias: ['non-convergence', 'oscillation', 'dcgan', 'conditional gan', 'cgan', 'cyclegan', 'wgan', 'stylegan'], def: 'Gradient play can oscillate or diverge; many variants improve stability or control.', purpose: 'Practical training.', how: 'TTUR, spectral norm, Wasserstein loss; conditioning on labels.', example: 'V = xy: radius grows ×√(1 + η²) per step.', related: 'Optimisation', deep: '<p>Conditional GANs feed the label to both G and D.</p>' }
    ],
    G: function () {
      const A = VCS.aml, g = A.gan1d(), g3 = A.gan1d({ kD: 3 }), bi = A.bilinearGame(1, 0, 0.2, 40), last = g.snaps[g.snaps.length - 1];
      const Dx1 = 0.9, Dx2 = 0.8, DGz = 0.4, v1 = 2, v2 = 6, vz = 3, E = 0.2 * (1 - Dx1) + 0.2 * (1 - Dx2) + 0.3 * DGz + 0.3 * Math.abs(Math.abs(v1 - vz) - Math.abs(v2 - vz));
      return {
        intro: 'Real data N(4, 0.6²); G(z) = a z + b starting at a = 1, b = 0; D(x) = σ(w₁x′ + w₂x′² + c) with x′ = x/4; minibatches of 32; learning rate 0.02 for both.',
        steps: [
          ['Optimal D and value', `<div class="calc">if p_g = p_data: D* = ${A.optimalD(1, 1)}, V = log ½ + log ½ = ${A.ganValue([0.5], [0.5]).toFixed(3)} = −log 4</div>`],
          ['Training trajectory', `<div class="calc">${g.snaps.filter((_, k) => k % 3 === 0).map(s => `it ${s.it}: b ${s.b.toFixed(2)}, a ${s.a.toFixed(2)}`).join(' · ')}</div>`],
          ['End state (1 D-step per G-step)', `<div class="calc">G(z) ≈ N(${last.b.toFixed(2)}, ${last.a.toFixed(2)}²) vs real N(4, 0.6²); V = ${last.V.toFixed(3)}</div>`],
          ['Strong discriminator (3 D-steps)', `<div class="calc">final a = ${g3.a.toFixed(3)}, b = ${g3.b.toFixed(2)}: the generator’s spread shrinks well below 0.6, so diversity is lost</div>`],
          ['Simultaneous play on V = xy', `<div class="calc">x ← x − ηy, y ← y + ηx with η = 0.2: radius 1 → ${bi.r.toFixed(3)} after 40 steps (= (√1.04)⁴⁰)</div>`],
          ['Custom loss example', `<div class="calc">E = 0.2[1 − D(x₁)] + 0.2[1 − D(x₂)] + 0.3[D(G(z))] + 0.3 | |v_x₁ − v_z| − |v_x₂ − v_z| |<br>= 0.2·0.1 + 0.2·0.2 + 0.3·0.4 + 0.3·|1 − 3| = ${E.toFixed(2)}</div>`]
        ],
        result: `<p>The fake distribution moves from N(0, 1) onto the real one and keeps overshooting around it, as adversarial games do. Making D too strong shrinks G’s spread to ${g3.a.toFixed(2)}, a small-scale version of mode collapse. Plain simultaneous gradient steps on a bilinear game spiral outwards, which is why GAN training does not simply converge.</p>`,
        interpret: 'The generator only ever receives D’s opinion. If D over-rewards one region, G piles its samples there, regardless of how much of the real data it covers.',
        tryit: ['D(x) = 0.7 on a real sample and D(G(z)) = 0.2 on a fake. Value contribution log D(x) + log(1 − D(G(z)))?', '<div class="calc">ln 0.7 + ln 0.8 = <span class="hl">−0.580</span></div>'],
        verify: { opt: A.optimalD(1, 1), v4: +A.ganValue([0.5], [0.5]).toFixed(4), b: +last.b.toFixed(2), a: +last.a.toFixed(2), a3: +g3.a.toFixed(3), spiral: +bi.r.toFixed(3), E: +E.toFixed(2) }
      };
    },
    H: {
      tables: [
        { title: 'Generative model families', head: ['Model', 'Density', 'Training', 'Weakness'], rows: [['GAN', 'Implicit', 'Adversarial minimax', 'Unstable, mode collapse'], ['VAE', 'Explicit lower bound', 'Reconstruction + KL', 'Blurry samples'], ['Diffusion', 'Explicit (via denoising)', 'Denoising score matching', 'Slow sampling'], ['Autoregressive', 'Exact', 'Maximum likelihood', 'Sequential generation']] },
        { title: 'GAN variants', head: ['Variant', 'Idea'], rows: [['DCGAN', 'Convolutional G and D with batch norm'], ['Conditional GAN', 'Feed class label to G and D'], ['CycleGAN', 'Unpaired translation with cycle-consistency'], ['WGAN', 'Wasserstein distance critic, smoother gradients'], ['Video / audio GANs', 'Spatio-temporal or waveform generators']] }
      ],
      choose: { options: ['GAN', 'Autoencoder', 'CNN classifier'], questions: [['Generate realistic new faces', [3, 1, 0], [1, 0, 0], 'Synthesis.'], ['Compress images to features without labels', [0, 3, 0], [0, 1, 0], 'Representation.'], ['Decide if a photo shows a cat', [0, 0, 3], [0, 0, 1], 'Discriminative.']] }
    },
    I: {
      adv: [['Sharp samples', 'No blurry averaging.'], ['No explicit density', 'Flexible.'], ['G never sees data', 'Less memorisation.'], ['Captures modes well', 'When stable.']],
      dis: [['Unstable training', 'Oscillation.'], ['Mode collapse', 'Low diversity.'], ['No likelihood', 'Hard to evaluate.']],
      lim: [['Hyper-parameter sensitive', 'Learning rates, k.'], ['Evaluation metrics', 'FID, IS are imperfect.'], ['Misuse', 'Deepfakes.']],
      apps: [['Image synthesis', ''], ['Super-resolution', ''], ['Data augmentation', ''], ['Image translation', '']]
    },
    J: {
      defs: [['GAN', `A ${kw('generator')} and a ${kw('discriminator')} trained in a ${kw('minimax game')}.`], ['Mode collapse', `The generator produces ${kw('limited diversity')}.`], ['Optimal discriminator', `${kw('D* = p_data / (p_data + p_g)')}.`]],
      two: [['Why the non-saturating loss?', '<p>Early on log(1 − D(G(z))) saturates and gives tiny gradients.</p>'], ['What is D at the global optimum?', '<p>½ everywhere.</p>'], ['Why might GANs not converge?', '<p>SGD does not find Nash equilibria; gradient play can oscillate.</p>']],
      five: [['Write the GAN objective and describe one training iteration.', '<p>Sample m real and m noise; update D to maximise V; update G (D frozen) to fool D.</p>'], ['Build a loss with two real images (weight 0.2 each), one fake (0.3) and an equidistance term (0.3).', '<p>E = 0.2E[1 − D(x₁)] + 0.2E[1 − D(x₂)] + 0.3E[D(G(z))] + 0.3||v_x₁ − v_z| − |v_x₂ − v_z||.</p>']],
      ten: [['Explain GANs: architecture, objective, training, optimum, problems and remedies, and variants.', '<p>Full answer.</p>']],
      numerical: [['p_data = 0.6, p_g = 0.2 at x: D*(x)?', '<div class="calc"><span class="hl">0.75</span></div>'], ['D(x) = 0.7, D(G(z)) = 0.2: log D(x) + log(1 − D(G(z)))?', '<div class="calc"><span class="hl">−0.580</span></div>'], ['Simple error ½[1 − D(x)] + ½[D(G(z))] with D(x) = 0.9, D(G(z)) = 0.3?', '<div class="calc"><span class="hl">0.2</span></div>']],
      marks: '<ul class="mb-0"><li>Components: 2.</li><li>Objective and optimum: 3.</li><li>Training: 2.</li><li>Problems: 3.</li></ul>',
      keywords: ['generative', 'discriminative', 'generator', 'discriminator', 'latent noise', 'minimax', 'value function', 'zero-sum', 'Nash equilibrium', 'optimal discriminator', 'Jensen–Shannon', 'non-saturating loss', 'vanishing gradient', 'mode collapse', 'minibatch discrimination', 'non-convergence', 'DCGAN', 'conditional GAN', 'CycleGAN', 'WGAN']
    },
    K: [
      { t: 'mcq', q: 'Mode collapse in GANs refers to…', o: ['The generator producing limited diversity of samples', 'Training instability of both networks', 'The discriminator failing completely', 'Samples resembling real data'], a: 0, why: 'Low diversity.', no: [null, 'That is non-convergence.', 'Not the definition.', 'That is the goal.'] },
      { t: 'mcq', q: 'Components of a GAN are…', o: ['Generator and discriminator', 'Encoder and decoder', 'Encoder and adversary only', 'Two discriminators'], a: 0, why: 'G and D.', no: [null, 'Autoencoder.', 'No.', 'No.'] },
      { t: 'num', q: 'At a point where p_data = 0.6 and p_g = 0.2, the optimal D(x) is?', a: 0.75, tol: 0.001, why: '0.6/0.8.' },
      { t: 'num', q: 'Value of V at the global optimum (natural log, 3 d.p.)?', a: -1.386, tol: 0.002, why: '−log 4.' },
      { t: 'tf', q: 'True or false: the generator is trained directly on the training images.', a: false, why: 'It learns only through D.' },
      { t: 'fill', q: 'Replacing min log(1 − D(G(z))) by max log D(G(z)) is the ____ loss.', a: ['non-saturating', 'nonsaturating', 'non saturating'], why: 'Avoids vanishing gradients.' },
      { t: 'num', q: 'E = 0.2[1 − D(x₁)] + 0.2[1 − D(x₂)] + 0.3 D(G(z)) with D(x₁) = 0.9, D(x₂) = 0.8, D(G(z)) = 0.4?', a: 0.18, tol: 0.001, why: '0.02 + 0.04 + 0.12.' },
      { t: 'order', q: 'Order one GAN training iteration.', o: ['Sample m real examples and m noise vectors', 'Generate fakes G(z)', 'Update D to better separate real and fake', 'Freeze D and update G to fool it'], why: 'Alternating.' },
      { t: 'match', q: 'Match the variant.', o: [['Conditional GAN', 'Label given to G and D'], ['CycleGAN', 'Unpaired image translation'], ['DCGAN', 'Convolutional architecture'], ['WGAN', 'Wasserstein critic']], why: 'Variants.' },
      { t: 'scn', q: 'Your GAN produces nearly identical images every time. Which helps?', o: ['Minibatch discrimination so D sees batch diversity', 'Train G for more steps with D frozen for ever', 'Remove the noise input', 'Increase D’s learning rate a lot'], a: 0, why: 'Penalise lack of diversity.', no: [null, 'Worse.', 'Removes randomness.', 'Can worsen collapse.'] },
      { t: 'mcq', q: 'Why can GAN training fail to converge?', o: ['Gradient descent is not designed to find a Nash equilibrium of a two-player game', 'The loss is convex', 'There is no discriminator', 'Noise is Gaussian'], a: 0, why: 'Game dynamics.', no: [null, 'Not convex in the game sense.', 'There is.', 'Irrelevant.'] }
    ],
    L: { scenario: 'Explain how GANs work and why they are hard to train.', model: '<p>“A GAN pairs a <b>generator</b> G, which maps noise z to samples, with a <b>discriminator</b> D, a real/fake classifier. They play <b>min_G max_D</b> E[log D(x)] + E[log(1 − D(G(z)))]. For fixed G the best D is p_data/(p_data + p_g); at the optimum p_g = p_data and D = ½. Training alternates: update D on real and fake minibatches, then update G through the frozen D. G uses the <b>non-saturating</b> loss −log D(G(z)) to avoid vanishing gradients. Gradient descent seeks minima, not <b>Nash equilibria</b>, so play can oscillate, as V = xy spirals out. G can also <b>mode-collapse</b> onto a few outputs that fool D; minibatch discrimination, Wasserstein losses and careful learning rates help.”</p>', checklist: ['G and D', 'Minimax', 'D* and ½', 'Alternating training', 'Non-saturating', 'Non-convergence', 'Mode collapse'] },
    M: {
      myths: [['The discriminator is the useful output.', 'It is discarded; G is kept.', ''], ['GAN training converges like normal SGD.', 'It can oscillate.', ''], ['Mode collapse means bad-looking samples.', 'Samples can look fine but lack variety.', ''], ['G learns from the dataset directly.', 'Only through D’s gradients.', ''], ['GANs give likelihoods.', 'Density is implicit.', '']],
      sheet: { def: 'Generator vs discriminator in a minimax game.', flow: 'z → G → fake; real & fake → D → update D, then G', points: ['V = E log D(x) + E log(1 − D(G(z))).', 'D* = p/(p + p_g); optimum D = ½.', 'Non-saturating G loss.', 'Mode collapse: low diversity.', 'Non-convergence: oscillation.', 'Variants: DCGAN, cGAN, CycleGAN, WGAN.'], keywords: ['generator', 'discriminator', 'minimax', 'mode collapse'], formula: 'min_G max_D V(D, G)' }
    }
  });
})();
