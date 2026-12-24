/* VisualCS content — transfer learning as a learning paradigm: why deep models are data-hungry, the taxonomy by labelled source / target data (inductive: fine-tuning and multi-task; transductive: domain adaptation and covariate shift; self-taught and unsupervised transfer), which layers to copy and when to freeze or fine-tune, conservative training, domain-adversarial training, zero-shot learning by attribute embeddings, and negative transfer (sections A–M). Simulation: js/viz/transfer-learning.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('transfer-learning', {
    tagline: 'Do not start from zero. Reuse a model trained on a big <b>source</b> task as the starting point for a small <b>target</b> task. You can <b>freeze</b> its body and retrain the head, <b>fine-tune</b> everything gently, train <b>several tasks</b> together, <b>adapt</b> to a shifted domain, or reach unseen classes <b>zero-shot</b> through attributes.',
    A: {
      what: '<p>Deep networks are <b>data-hungry</b>: often more than 50K labelled items. The target task rarely has that many, and its data may be distributed differently from any large dataset. <b>Transfer learning</b> reuses a model developed for one task or domain as the starting point for another.</p><p>The <b>taxonomy</b> depends on what is labelled:</p><ul><li><b>Labelled source and labelled target</b> (inductive transfer):<ul><li><b>Model fine-tuning</b>: pre-train on the source, then continue on the target. With very little target data this is one-shot or few-shot learning.</li><li><b>Multi-task learning</b>: share lower layers across tasks, such as multilingual speech recognition.</li></ul></li><li><b>Labelled source, unlabelled target</b> (transductive transfer):<ul><li><b>Domain adaptation</b>: same task, different domain. For example, <b>domain-adversarial training</b> learns features that fool a domain classifier while still predicting labels, much like a GAN.</li><li><b>Covariate shift</b>: P(x) changes between training and use while P(y | x) stays the same, e.g. new lighting, accents or demographics.</li><li><b>Zero-shot learning</b>: unseen classes are reached through shared <b>attributes</b> or word embeddings. Predict the attributes (furry, 4 legs, stripes, …) and pick the nearest class.</li></ul></li><li><b>Unlabelled source</b>:<ul><li><b>self-taught learning</b>: learn a representation (e.g. with an autoencoder) from unlabelled source data;</li><li><b>unsupervised transfer</b> when both are unlabelled.</li></ul></li></ul><p><b>Which layers to copy?</b> For images, copy the <b>first</b> layers (edges and textures are general). For speech, often the <b>last</b> layers (the first ones are speaker-specific). Then either <b>freeze</b> the copied layers and train only the new head (feature extraction, which avoids overfitting with tiny data), or <b>fine-tune</b> the whole network at a small learning rate when there is enough data. <b>Conservative training</b> keeps the new model close to the old one, through a small learning rate or a penalty on the weight change. Transfer can hurt when the tasks are unrelated: <b>negative transfer</b>.</p>',
      why: 'Almost every practical vision, speech and language system starts from a pretrained model. Transfer turns a few hundred labelled examples into a working model, and saves enormous compute.',
      problem: 'Learn a good target model from little target data by exploiting a related source task or domain.',
      where: 'Medical imaging from ImageNet models, speaker adaptation, sentiment in a new product category, low-resource languages, defect detection with few faulty samples, LLM fine-tuning.',
      happens: 'Source data → pretrain → copy layers → (freeze body, train head) or (fine-tune all, small η) or (multi-task / domain-adversarial training) → evaluate on target → watch for negative transfer.',
      model: '<b>A violinist learning the viola:</b> finger technique and reading music transfer directly (frozen layers). The bigger body and alto clef need adjusting (the new head). Practising slowly at first keeps old skills intact (conservative fine-tuning).',
      outcomes: ['Explain why transfer helps data-hungry models.', 'Place fine-tuning, multi-task, domain adaptation, covariate shift, zero-shot and self-taught learning in the taxonomy.', 'Choose which layers to copy, freeze or fine-tune.', 'Describe domain-adversarial training.', 'Classify unseen classes by attributes.', 'Recognise negative transfer.']
    },
    B: {
      title: 'Classifying cat breeds from 1,000 labelled photos',
      story: 'A pet app had only 1,000 labelled cat photos across a dozen breeds. A CNN trained from scratch on them overfitted badly. A friend offered 100,000 similar cat photos, all unlabelled. The team first trained a convolutional <b>autoencoder</b> on the unlabelled set (self-taught learning). They kept the encoder, dropped the decoder, added fully connected and softmax layers, and fine-tuned on the 1,000 labelled photos. Accuracy jumped. Later they tried starting from an ImageNet model instead: freezing the first convolutional blocks and fine-tuning the rest gave the best result. A request to recognise a newly registered breed with no photos at all was handled zero-shot. The model predicted attributes such as coat pattern, ear shape and tail, and matched them against the breed standard’s description.',
      life: [['🎻', 'Violin → viola', 'Skill transfer.'], ['🧳', 'Moving countries, same job', 'Domain adaptation.'], ['💡', 'New lighting in the shop', 'Covariate shift.'], ['🦓', '“A horse with stripes”', 'Zero-shot.'], ['🏋️', 'Cross-training sports', 'Multi-task.']],
      tech: [['torchvision / timm', 'Pretrained CNNs', ''], ['Hugging Face', 'Pretrained transformers to fine-tune', ''], ['DANN', 'Domain-adversarial neural networks', ''], ['CLIP', 'Zero-shot via text embeddings', '']],
      map: [['Old instrument skills', 'Pretrained layers', ''], ['New instrument specifics', 'New head', ''], ['Practise slowly', 'Small fine-tuning η', ''], ['Description of an unseen animal', 'Attribute vector', ''], ['Skills that clash', 'Negative transfer', '']],
      reality: 'With very small target sets, freezing more layers is safer. As target data grows, fine-tuning more layers wins.'
    },
    C: {
      intro: 'Taxonomy and the domain-adversarial objective.',
      math: `<div class="formula">covariate shift: P<sub>S</sub>(x) ≠ P<sub>T</sub>(x), &nbsp; P<sub>S</sub>(y | x) = P<sub>T</sub>(y | x) &nbsp;·&nbsp; importance weight w(x) = P<sub>T</sub>(x) / P<sub>S</sub>(x)</div>
        <div class="formula">domain-adversarial: min<sub>features, label</sub> max<sub>domain</sub> &nbsp; L<sub>label</sub> − λ L<sub>domain</sub> &nbsp;(gradient reversal layer)</div>
        <div class="formula">zero-shot: ŷ = argmax<sub>c</sub> cos( f(x), a<sub>c</sub> ) over class attribute vectors a<sub>c</sub></div>`,
      diagram: {
        w: 1100, h: 220, title: 'Transfer learning taxonomy', desc: 'By whether source and target data are labelled.',
        nodes: [['sl', 10, 20, 230, 54, 'Labelled source', '', 'blue'], ['su', 10, 140, 230, 54, 'Unlabelled source', '', 'amber'], ['ft', 300, 0, 220, 50, 'Fine-tuning', 'labelled target', 'purple'], ['mt', 300, 60, 220, 50, 'Multi-task learning', 'labelled target', 'purple'], ['da', 560, 0, 250, 50, 'Domain adaptation / covariate shift', 'unlabelled target', 'green'], ['zs', 560, 60, 250, 50, 'Zero-shot learning', 'unseen classes', 'green'], ['st', 300, 140, 220, 50, 'Self-taught learning', 'labelled target', 'amber'], ['ut', 560, 140, 250, 50, 'Unsupervised transfer', 'unlabelled target', 'amber']],
        edges: [['sl', 'ft', ''], ['sl', 'mt', ''], ['sl', 'da', ''], ['sl', 'zs', ''], ['su', 'st', ''], ['su', 'ut', '']]
      },
      legend: [['purple', 'Inductive'], ['green', 'Transductive'], ['amber', 'Unlabelled source']]
    },
    D: {
      intro: 'A small network learns sin(x) from plenty of source data. The target task is 1.3·sin(x) + 0.4, with only five points on the left half. Compare training from scratch, freezing the pretrained body and retraining the head, and fine-tuning everything. Then classify an unseen animal zero-shot from its attributes.',
      whatif: 'Raise the number of target points and widen their range. When does training from scratch catch up with the pretrained model?',
      reality: 'With realistic networks the same pattern holds: pretrained features win when target data are few or cover only part of the input space.'
    },
    E: [
      ['Why transfer', 'Data-hungry models.', 'Motivation.', '> 50K items', 'Small target', 'Need prior', 'Taxonomy.'],
      ['Taxonomy', 'Labelled? source/target.', 'Choose approach.', 'inductive vs transductive', 'Data labels', 'Approach', 'Fine-tune.'],
      ['Pretrain on source', 'Learn general features.', 'Body.', 'source MSE 0.003', 'Source data', 'Pretrained net', 'Copy.'],
      ['Scratch vs frozen vs fine-tune', 'Few target points.', 'Compare.', '1.34 / 0.11 / 0.08', 'Target data', 'Test error', 'Shift.'],
      ['Domain adaptation & covariate shift', 'Same task, new P(x).', 'Unlabelled target.', 'gradient reversal', 'Two domains', 'Invariant features', 'Zero-shot.'],
      ['Zero-shot by attributes', 'Unseen classes.', 'No examples.', 'zebra 0.996', 'Attributes', 'Nearest class', 'Done.']
    ],
    F: [
      { term: 'Transfer learning', alias: ['transfer learning', 'source task', 'target task', 'pretraining', 'pre-training', 'source domain', 'target domain'], def: 'Reusing a model from one task or domain as the starting point for another.', purpose: 'Learn from little target data.', how: 'Copy parameters, then adapt.', example: 'ImageNet CNN → X-ray classifier.', related: 'Fine-tuning', deep: '<p>Pre-training means training on a (large) source task before the target task.</p>' },
      { term: 'Fine-tuning and freezing', alias: ['fine tuning', 'fine-tuning', 'freeze', 'frozen layers', 'feature extraction', 'conservative training', 'layer transfer'], def: 'Continue training copied layers (fine-tune) or keep them fixed (freeze).', purpose: 'Control overfitting.', how: 'Freeze with tiny data; fine-tune all with more data, small η.', example: 'Image: copy first layers; speech: often last layers.', related: 'Negative transfer', deep: '<p>Yosinski et al. (2014) measured how transferable each layer is.</p>' },
      { term: 'Multi-task learning', alias: ['multi-task learning', 'multitask learning', 'shared layers', 'hard parameter sharing'], def: 'Train one network on several tasks with shared layers.', purpose: 'Tasks regularise each other.', how: 'Shared body, task-specific heads.', example: 'Multilingual speech recognition.', related: 'Fine-tuning', deep: '<p>Low-resource languages gain most from sharing.</p>' },
      { term: 'Domain adaptation', alias: ['domain adaptation', 'domain-adversarial training', 'dann', 'gradient reversal', 'domain classifier'], def: 'Same task, different input domain, usually unlabelled target.', purpose: 'Handle dataset shift.', how: 'Learn features the domain classifier cannot separate.', example: 'Digits: MNIST → coloured digits.', related: 'GANs', deep: '<p>Ganin & Lempitsky (2015) used a gradient reversal layer.</p>' },
      { term: 'Covariate shift', alias: ['covariate shift', 'dataset shift', 'distribution shift', 'importance weighting'], def: 'P(x) changes, P(y | x) stays the same.', purpose: 'Explain accuracy drops in deployment.', how: 'Reweight by P_T(x)/P_S(x) or adapt.', example: 'New lighting, new accents.', related: 'Concept drift', deep: '<p>Contrast with concept drift, where P(y | x) itself changes.</p>' },
      { term: 'Zero-shot learning', alias: ['zero-shot learning', 'zero shot', 'attribute embedding', 'semantic embedding', 'devise', 'conse', 'one-shot', 'few-shot'], def: 'Recognise classes never seen in training via attributes or embeddings.', purpose: 'Open-ended label sets.', how: 'Map x to attribute / word-vector space; nearest class.', example: 'Stripes + hooves + mane → zebra.', related: 'Embeddings', deep: '<p>One-shot and few-shot learning use one or a few examples instead of none.</p>' },
      { term: 'Self-taught and negative transfer', alias: ['self-taught learning', 'unsupervised transfer learning', 'negative transfer', 'representation learning'], def: 'Self-taught: learn representations from unlabelled source data. Negative transfer: transfer that hurts.', purpose: 'Use unlabelled data; know the risk.', how: 'Autoencoder pretraining; check against a scratch baseline.', example: 'Autoencoder on 100K unlabelled cats.', related: 'Autoencoders', deep: '<p>Negative transfer is likely when source and target tasks are unrelated.</p>' }
    ],
    G: function () {
      const A = VCS.aml, T = A.transferExperiment(), Z = A.zeroShot(A.DATA.zsl.classes, A.DATA.zsl.pred);
      return {
        intro: 'Source: y = sin x on [−3, 3]. Target: y = 1.3 sin x + 0.4 with 5 noisy points on [−3, 0]; test on all of [−3, 3]. Network: 1 input, 10 tanh units, 1 output.',
        steps: [
          ['Pretrain on source', `<div class="calc">source MSE after training ${T.srcOnSource.toFixed(4)}; on the target task without adaptation: test MSE ${T.src.test.toFixed(3)}</div>`],
          ['From scratch', `<div class="calc">train MSE ${T.scratch.train.toFixed(4)}, test MSE ${T.scratch.test.toFixed(3)}: fits 5 points, guesses wildly on the right half</div>`],
          ['Freeze body, retrain head', `<div class="calc">train ${T.frozen.train.toFixed(4)}, test ${T.frozen.test.toFixed(3)}: the sine-shaped features are scaled and shifted</div>`],
          ['Fine-tune all (small η)', `<div class="calc">train ${T.fine.train.toFixed(4)}, test ${T.fine.test.toFixed(3)}</div>`],
          ['Zero-shot', `<div class="calc">predicted attributes ${A.DATA.zsl.pred.join(', ')} (${A.DATA.zsl.attrs.join(', ')})<br>${Z.scores.map(s => `${s.name} ${s.s.toFixed(3)}`).join(' · ')} → ${Z.best}</div>`]
        ],
        result: `<p>All three fit the five training points, but on unseen inputs the pretrained models are far better: test MSE ${T.frozen.test.toFixed(2)} (frozen) and ${T.fine.test.toFixed(2)} (fine-tuned) against ${T.scratch.test.toFixed(2)} from scratch. Zero-shot picks “${Z.best}” without a single zebra example.</p>`,
        interpret: 'The pretrained hidden units already represent sine-shaped features, so the target needs only a rescale and shift. From scratch, nothing constrains the right half of the curve.',
        tryit: ['Attributes (furry, 4 legs, tail, stripes, mane, hooves) predicted as (1, 1, 1, 0, 1, 1). Which class?', '<div class="calc">exact match: <span class="hl">horse</span></div>'],
        verify: { src: +T.srcOnSource.toFixed(4), scratch: +T.scratch.test.toFixed(3), frozen: +T.frozen.test.toFixed(3), fine: +T.fine.test.toFixed(3), zs: Z.best, zsTop: +Z.scores[1].s.toFixed(4) }
      };
    },
    H: {
      tables: [
        { title: 'How much to transfer', head: ['Target data', 'Similar to source', 'Different from source'], rows: [['Small', 'Freeze body, train new head', 'Freeze early layers only, train the rest carefully'], ['Large', 'Fine-tune all layers (small η)', 'Fine-tune all, or train from scratch']] },
        { title: 'Approach by labels', head: ['Source', 'Target', 'Approach'], rows: [['Labelled', 'Labelled', 'Fine-tuning, multi-task'], ['Labelled', 'Unlabelled', 'Domain adaptation, zero-shot'], ['Unlabelled', 'Labelled', 'Self-taught learning'], ['Unlabelled', 'Unlabelled', 'Unsupervised transfer']] }
      ],
      choose: { options: ['Freeze + new head', 'Domain adaptation', 'Zero-shot'], questions: [['200 labelled X-rays, ImageNet model available', [3, 0, 0], [1, 0, 0], 'Few labels.'], ['Labelled studio photos, unlabelled phone photos to classify', [1, 3, 0], [0, 1, 0], 'Unlabelled target domain.'], ['New product category with only a text description', [0, 0, 3], [0, 0, 1], 'No examples.']] }
    },
    I: {
      adv: [['Less labelled data', 'Pretrained prior.'], ['Faster training', 'Start near a solution.'], ['Better generalisation', 'General features.'], ['Unseen classes', 'Zero-shot.']],
      dis: [['Negative transfer', 'Unrelated source hurts.'], ['Inherited bias', 'From source data.'], ['Large models', 'Memory and compute.']],
      lim: [['Needs a related source', 'Otherwise no gain.'], ['Catastrophic forgetting', 'Fine-tuning erases source skills.'], ['Terminology varies', 'Different papers, different names.']],
      apps: [['Medical imaging', ''], ['Speaker adaptation', ''], ['NLP fine-tuning', ''], ['Industrial inspection', '']]
    },
    J: {
      defs: [['Transfer learning', `Reusing a ${kw('source')} model as the start for a ${kw('target')} task.`], ['Covariate shift', `${kw('P(x)')} changes while ${kw('P(y | x)')} stays the same.`], ['Zero-shot learning', `Recognising ${kw('unseen classes')} via ${kw('attributes')} or embeddings.`]],
      two: [['Freeze or fine-tune with 100 target images?', '<p>Freeze most layers and train the head to avoid overfitting.</p>'], ['Which layers transfer for images?', '<p>Early layers (edges, textures).</p>'], ['What is domain-adversarial training?', '<p>Features that predict labels but fool a domain classifier.</p>']],
      five: [['Draw the transfer-learning taxonomy by source/target labels.', '<p>Labelled/labelled: fine-tuning, multi-task; labelled/unlabelled: domain adaptation, zero-shot; unlabelled source: self-taught, unsupervised.</p>'], ['Describe using 100K unlabelled and 1K labelled cat images.', '<p>Autoencoder on unlabelled → keep encoder → add FC + softmax → fine-tune on labelled.</p>']],
      ten: [['Discuss transfer learning: motivation, taxonomy, layer transfer and fine-tuning, domain adaptation, zero-shot learning, and risks.', '<p>Full answer.</p>']],
      numerical: [['Attributes (1,1,1,1,0,0): nearest of cat (1,1,1,0,0,0), tiger (1,1,1,1,0,0)?', '<div class="calc"><span class="hl">tiger</span></div>'], ['Layers 1–3 frozen out of 5, each 10K params: trainable?', '<div class="calc"><span class="hl">20K</span></div>'], ['Importance weight with P_T(x) = 0.3, P_S(x) = 0.1?', '<div class="calc"><span class="hl">3</span></div>']],
      marks: '<ul class="mb-0"><li>Motivation: 1.</li><li>Taxonomy: 3.</li><li>Layer choice / fine-tuning: 2.</li><li>Domain adaptation / covariate shift: 2.</li><li>Zero-shot: 2.</li></ul>',
      keywords: ['transfer learning', 'source', 'target', 'pre-training', 'fine-tuning', 'freezing', 'conservative training', 'inductive', 'transductive', 'multi-task learning', 'domain adaptation', 'domain-adversarial', 'covariate shift', 'zero-shot', 'one-shot', 'attribute embedding', 'self-taught learning', 'negative transfer']
    },
    K: [
      { t: 'mcq', q: 'In transfer learning, “pre-training” refers to…', o: ['Training a model on a (large) source task first', 'Training on the target task', 'Labelling the data', 'Tuning hyper-parameters'], a: 0, why: 'Source first.', no: [null, 'That is fine-tuning.', 'No.', 'No.'] },
      { t: 'mcq', q: 'Domain adaptation means…', o: ['Adapting a model trained on one dataset to a different but related dataset for the same task', 'Learning a completely different task', 'Handling multiple data types', 'Removing domain experts'], a: 0, why: 'Same task, new domain.', no: [null, 'Different task.', 'Multimodal.', 'No.'] },
      { t: 'tf', q: 'True or false: under covariate shift, P(y | x) changes between training and deployment.', a: false, why: 'Only P(x) changes.' },
      { t: 'mcq', q: 'For image models, which layers are usually copied as general features?', o: ['The first few layers', 'Only the output layer', 'Random layers', 'None'], a: 0, why: 'Edges and textures.', no: [null, 'Task-specific.', 'No.', 'No.'] },
      { t: 'scn', q: 'You have 100,000 unlabelled and 1,000 labelled cat images. Best way to use the unlabelled ones?', o: ['Train a convolutional autoencoder, keep its encoder, add FC + softmax, fine-tune on labelled', 'Ignore them', 'Train an RNN on them', 'Label them randomly'], a: 0, why: 'Self-taught learning.', no: [null, 'Wastes data.', 'Wrong model.', 'Noise.'] },
      { t: 'fill', q: 'Recognising classes with no training examples via attributes is called ____-shot learning.', a: ['zero'], why: 'Zero-shot.' },
      { t: 'match', q: 'Match the setting to the approach.', o: [['Labelled source, labelled target', 'Fine-tuning'], ['Labelled source, unlabelled target', 'Domain adaptation'], ['Unlabelled source, labelled target', 'Self-taught learning'], ['Several related labelled tasks', 'Multi-task learning']], why: 'Taxonomy.' },
      { t: 'mcq', q: 'Domain-adversarial training trains the feature extractor to…', o: ['Help the label predictor and fool the domain classifier', 'Help the domain classifier', 'Ignore labels', 'Generate images'], a: 0, why: 'Domain-invariant features.', no: [null, 'Opposite.', 'No.', 'No.'] },
      { t: 'num', q: 'Importance weight for covariate shift when P_T(x) = 0.3 and P_S(x) = 0.1?', a: 3, tol: 0.001, why: '0.3/0.1.' },
      { t: 'order', q: 'Order fine-tuning with a pretrained network.', o: ['Pretrain (or download) on the source task', 'Copy the layers', 'Replace the output head', 'Freeze some layers', 'Train on target data with a small learning rate'], why: 'Workflow.' },
      { t: 'tf', q: 'True or false: transfer can make performance worse when tasks are unrelated.', a: true, why: 'Negative transfer.' }
    ],
    L: { scenario: 'Explain transfer learning and how you would build a classifier from few labelled images.', model: '<p>“Deep models are <b>data-hungry</b>, so we reuse a model trained on a <b>source</b> task. By labels, the options are: <b>fine-tuning</b> or <b>multi-task</b> learning when both sides are labelled; <b>domain adaptation</b> (domain-adversarial features), handling <b>covariate shift</b>, or <b>zero-shot</b> learning by attributes when the target is unlabelled; <b>self-taught</b> learning when the source is unlabelled. For images I copy the early convolutional layers, which hold general edge and texture features. With little target data I freeze them and train a new head; with more data I fine-tune all layers at a small learning rate (conservative training). I compare against a from-scratch baseline to detect <b>negative transfer</b>.”</p>', checklist: ['Data hunger', 'Taxonomy', 'Layer choice', 'Freeze vs fine-tune', 'Domain shift', 'Zero-shot', 'Negative transfer'] },
    M: {
      myths: [['Always fine-tune every layer.', 'With tiny data, freeze.', ''], ['Transfer always helps.', 'Negative transfer exists.', ''], ['Covariate shift changes the labelling rule.', 'Only the input distribution.', ''], ['Zero-shot needs a few examples.', 'That is few-shot.', ''], ['Speech and vision copy the same layers.', 'Often first for vision, last for speech.', '']],
      sheet: { def: 'Reuse a source model for a target task.', flow: 'pretrain → copy → freeze / fine-tune → evaluate', points: ['Inductive: fine-tune, multi-task.', 'Transductive: domain adaptation, zero-shot.', 'Self-taught: unlabelled source.', 'Small data → freeze.', 'Covariate shift: P(x) only.', 'Beware negative transfer.'], keywords: ['fine-tuning', 'domain adaptation', 'zero-shot', 'covariate shift'], formula: 'ŷ = argmax_c cos(f(x), a_c)' }
    }
  });
})();
