/* VisualCS content — CNN architectures: output-size and parameter formulas, LeNet-5, AlexNet, VGG-16 (stacked 3×3 and receptive fields), Inception modules (1×1 bottlenecks), ResNet residual blocks (identity shortcuts and gradient flow), and transfer learning by freezing layers (sections A–M). Simulation: js/viz/cnn-architectures.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  /**
   * Walk a layer list from an input shape [C, H, W]. Layers: ['conv', out, k, stride, pad, bias, tag], ['pool', k, stride, pad],
   * ['bn'], ['gap'], ['adapt', size], ['fc', out], ['proj', in, out] (1×1 shortcut conv + BN, shape unchanged).
   * Returns per-layer output shape, parameters and multiply–accumulates (MACs).
   */
  function run(input, layers) {
    let [C, H, W] = input; const out = [];
    for (const L of layers) {
      let p = 0, m = 0; const t = L[0];
      if (t === 'conv') { const [, co, k, s = 1, pd = 0, bias = true] = L, Ho = Math.floor((H + 2 * pd - k) / s) + 1, Wo = Math.floor((W + 2 * pd - k) / s) + 1; p = co * C * k * k + (bias ? co : 0); m = co * C * k * k * Ho * Wo; C = co; H = Ho; W = Wo; }
      else if (t === 'pool') { const [, k, s = k, pd = 0] = L; H = Math.floor((H + 2 * pd - k) / s) + 1; W = Math.floor((W + 2 * pd - k) / s) + 1; }
      else if (t === 'bn') p = 2 * C;
      else if (t === 'gap') { H = 1; W = 1; }
      else if (t === 'adapt') { H = L[1]; W = L[1]; }
      else if (t === 'fc') { const n = C * H * W; p = n * L[1] + L[1]; m = n * L[1]; C = L[1]; H = 1; W = 1; }
      else if (t === 'proj') { p = L[1] * L[2] + 2 * L[2]; m = L[1] * L[2] * H * W; }
      out.push({ L, tag: L.tag || t, shape: [C, H, W], p, m });
    }
    return out;
  }
  const tag = (L, t) => { L.tag = t; return L; };
  function lenet() { return run([1, 32, 32], [tag(['conv', 6, 5], 'C1 conv 5×5'), tag(['pool', 2], 'S2 pool'), tag(['conv', 16, 5], 'C3 conv 5×5'), tag(['pool', 2], 'S4 pool'), tag(['conv', 120, 5], 'C5 conv 5×5'), tag(['fc', 84], 'F6 fc'), tag(['fc', 10], 'output')]); }
  function alexnet() { return run([3, 224, 224], [tag(['conv', 64, 11, 4, 2], 'conv1 11×11/4'), tag(['pool', 3, 2], 'pool'), tag(['conv', 192, 5, 1, 2], 'conv2 5×5'), tag(['pool', 3, 2], 'pool'), tag(['conv', 384, 3, 1, 1], 'conv3'), tag(['conv', 256, 3, 1, 1], 'conv4'), tag(['conv', 256, 3, 1, 1], 'conv5'), tag(['pool', 3, 2], 'pool'), tag(['adapt', 6], 'avgpool 6×6'), tag(['fc', 4096], 'fc6'), tag(['fc', 4096], 'fc7'), tag(['fc', 1000], 'fc8')]); }
  function vgg16() { const L = []; [[64, 2], [128, 2], [256, 3], [512, 3], [512, 3]].forEach(([c, n], b) => { for (let i = 0; i < n; i++) L.push(tag(['conv', c, 3, 1, 1], `block${b + 1} conv3×3`)); L.push(tag(['pool', 2], `pool${b + 1}`)); }); L.push(tag(['fc', 4096], 'fc6'), tag(['fc', 4096], 'fc7'), tag(['fc', 1000], 'fc8')); return run([3, 224, 224], L); }
  function resnet18(classes = 1000) {
    const L = [tag(['conv', 64, 7, 2, 3, false], 'stem'), tag(['bn'], 'stem'), tag(['pool', 3, 2, 1], 'stem')]; let cin = 64;
    [[64, 1], [128, 2], [256, 2], [512, 2]].forEach(([c, s], q) => { for (let b = 0; b < 2; b++) { const st = b ? 1 : s, nm = `layer${q + 1}`; L.push(tag(['conv', c, 3, st, 1, false], nm), tag(['bn'], nm), tag(['conv', c, 3, 1, 1, false], nm), tag(['bn'], nm)); if (!b && (st !== 1 || cin !== c)) L.push(tag(['proj', cin, c], nm)); cin = c; } });
    L.push(tag(['gap'], 'head'), tag(['fc', classes], 'fc')); return run([3, 224, 224], L);
  }
  const total = (o, k = 'p') => o.reduce((s, x) => s + x[k], 0);
  const byTag = o => { const g = {}; o.forEach(x => { g[x.tag] = (g[x.tag] || 0) + x.p; }); return g; };
  /** Inception (GoogLeNet 3a) on 28×28×192: naive branches vs 1×1 bottlenecks — output channels, parameters, MACs. */
  function inception() {
    const HW = 28 * 28, cin = 192, conv = (ci, co, k) => ({ p: ci * co * k * k + co, m: ci * co * k * k * HW });
    const naive = [conv(cin, 64, 1), conv(cin, 128, 3), conv(cin, 32, 5)], red = [conv(cin, 64, 1), conv(cin, 96, 1), conv(96, 128, 3), conv(cin, 16, 1), conv(16, 32, 5), conv(cin, 32, 1)];
    const s = a => ({ p: a.reduce((q, x) => q + x.p, 0), m: a.reduce((q, x) => q + x.m, 0) });
    return { naive: Object.assign(s(naive), { out: 64 + 128 + 32 + cin }), reduced: Object.assign(s(red), { out: 64 + 128 + 32 + 32 }), five: { naive: conv(cin, 32, 5), reduced: s([conv(cin, 16, 1), conv(16, 32, 5)]) } };
  }
  /** Receptive field of L stacked k×k stride-1 convolutions and the parameter cost vs one big kernel (C channels in and out). */
  const receptive = (L, k = 3) => 1 + L * (k - 1), stackParams = (L, C, k = 3) => L * k * k * C * C, bigParams = (K, C) => K * K * C * C;
  /** Gradient magnitude reaching layer 1 after L layers: plain (factor a per layer) vs residual (factor 1 + a·b per block). */
  const plainGrad = (L, a = 0.7) => Math.pow(a, L), residualGrad = (L, a = 0.7, b = 0.1) => Math.pow(1 + a * b, L);
  /** Output size of a convolution or pooling layer. */
  const outSize = (W, F, P, S) => Math.floor((W - F + 2 * P) / S) + 1;
  VCS.cnnArch = { run, lenet, alexnet, vgg16, resnet18, total, byTag, inception, receptive, stackParams, bigParams, plainGrad, residualGrad, outSize };

  const M = v => (v / 1e6).toFixed(2) + ' M', G = v => (v / 1e9).toFixed(2) + ' G';
  VCS.defineTopic('cnn-architectures', {
    tagline: 'Twenty-five years of image classifiers in one walk: <b>LeNet</b> reads digits, <b>AlexNet</b> wins ImageNet with ReLU and GPUs, <b>VGG</b> stacks small 3×3 filters, <b>Inception</b> runs parallel branches made cheap by <b>1×1 bottlenecks</b>, and <b>ResNet</b> adds <b>skip connections</b> so networks can be 100+ layers deep — then <b>transfer learning</b> reuses them for your own data.',
    A: {
      what: 'A convolutional layer with K filters of size F×F (stride S, padding P) on a W×W×C input produces a ((W − F + 2P)/S + 1)² × K output; it has K(F²C + 1) parameters (shared across positions) and K·F²·C multiply–accumulates per output position. Pooling reduces spatial size with no parameters. Fully connected layers are cheap in compute but expensive in parameters. LeNet-5 (1998) stacked conv–pool–conv–pool–fc for 32×32 digits (≈ 61.7 k parameters). AlexNet (2012) scaled this up for 224×224 colour images: 11×11 stride-4 first layer, ReLU activations (faster training than tanh), max pooling, dropout in the fully connected layers, data augmentation and GPU training; about 61 M parameters, most of them in the fc layers. VGG-16 (2014) used only 3×3 convolutions with stride 1 and padding 1 plus 2×2 pooling: two stacked 3×3 layers see a 5×5 receptive field and three see 7×7, with fewer parameters (27C² vs 49C²) and more non-linearities than one 7×7 layer; it has 138 M parameters and 15.5 G MACs. Inception/GoogLeNet (2014) runs 1×1, 3×3, 5×5 convolutions and pooling in parallel and concatenates them; 1×1 convolutions first reduce the channel count (bottleneck), cutting compute several-fold, and global average pooling replaces big fc layers. ResNet (2015) observed that simply stacking more layers made even training error worse (degradation). A residual block learns F(x) and outputs F(x) + x through an identity shortcut, so a block can easily represent the identity, and gradients flow back through the shortcut (∂(x + F)/∂x = I + ∂F/∂x) without vanishing; batch normalisation and He initialisation complete the recipe, enabling 50–152 layers (ResNet-18: 11.7 M parameters, ResNet-50 with 1×1 bottleneck blocks: 25.6 M). Later networks (DenseNet, MobileNet with depthwise-separable convolutions, EfficientNet with compound scaling) trade accuracy and cost further. Transfer learning reuses a network pre-trained on a large dataset (e.g. ImageNet): early layers learn generic edges and textures, later layers task-specific features. With little data, freeze the backbone and train only a new classifier head; with more data, fine-tune later blocks (or all layers) with a small learning rate. Self-supervised pre-training (autoencoders, contrastive learning) uses unlabelled images when labels are scarce.',
      why: 'Choosing or adapting an architecture is one of the most common deep-learning decisions, and exam questions often ask for output shapes, parameter counts and the reasons behind design choices such as 3×3 kernels, 1×1 convolutions and skip connections.',
      problem: 'Design networks that are accurate, trainable at great depth and affordable in parameters and compute — and reuse them when labelled data are scarce.',
      where: 'Image classification, backbones for object detection and segmentation, medical imaging, mobile vision, feature extraction for any image task.',
      happens: 'Stem (large-stride conv / pooling) → stages of conv blocks that halve spatial size and double channels → global pooling → classifier; residual or inception blocks inside stages; pre-train on a large dataset → replace the head → freeze or fine-tune.',
      model: '<b>Reading with layers of experts:</b> the first readers only spot strokes, the next combine strokes into letters, then words, then meaning. VGG uses many small, careful readers; Inception lets each reader look through several magnifying glasses at once; ResNet lets every reader pass the original page along with their notes, so nothing is lost if one of them adds nothing useful.',
      outcomes: ['Compute output shapes, parameters and MACs of conv, pool and fc layers.', 'Describe LeNet, AlexNet, VGG, Inception and ResNet and the innovations of each.', 'Explain why stacked 3×3 convolutions beat a single large kernel.', 'Compute the saving from 1×1 bottleneck convolutions.', 'Explain how residual connections solve degradation and vanishing gradients.', 'Plan transfer learning: freeze vs fine-tune.']
    },
    B: {
      title: 'From digits to ImageNet',
      story: 'LeNet-5 reads 32×32 handwritten digits with 61 706 parameters. AlexNet faces 224×224 colour photos of 1000 classes: its first layer alone sees 11×11 patches with stride 4, and its three fully connected layers hold 58.6 of its 61.1 million parameters. VGG-16 replaces every big filter with stacks of 3×3: two 3×3 layers cover a 5×5 area with 18C² weights instead of 25C², and three cover 7×7 with 27C² instead of 49C². Accuracy improves, but the bill is 138 million parameters and 15.5 billion multiply–adds per image. Inception keeps the cost down: running a 5×5 branch directly on 192 channels at 28×28 costs 120 M multiply–adds; squeezing to 16 channels with a 1×1 convolution first costs 12.4 M. ResNet-18 then goes deeper with only 11.7 M parameters: each block adds its input back to its output, so the gradient reaching the first layers does not fade. Finally, a hospital with 400 labelled x-rays freezes the pre-trained ResNet-18 and trains only a new 2-class head: 1 026 trainable weights instead of 11.2 million.',
      life: [['🔍', 'Strokes → letters → words', 'Feature hierarchy.'], ['🧱', 'Many small bricks instead of one big block', 'Stacked 3×3.'], ['🔭', 'Several magnifying glasses at once', 'Inception branches.'], ['🛗', 'An express lift between floors', 'Skip connection.'], ['🎓', 'A graduate learning a new job', 'Transfer learning.']],
      tech: [['Output size', '(W − F + 2P)/S + 1', ''], ['Conv parameters', 'K(F²C + 1)', ''], ['1×1 convolution', 'Mix channels cheaply', ''], ['Residual block', 'y = F(x) + x', ''], ['Freezing', 'requires_grad = False', '']],
      map: [['Small careful readers', '3×3 kernels', ''], ['Squeeze before the big lens', '1×1 bottleneck', ''], ['Express lift', 'Identity shortcut', ''], ['New job, old skills', 'Pre-trained backbone + new head', '']],
      reality: 'torchvision provides all these models with ImageNet weights; production systems favour ResNet/EfficientNet/ConvNeXt or vision transformers, and MobileNet-style depthwise convolutions on phones.'
    },
    C: {
      intro: 'Each architecture answers the limitation of the one before.',
      math: `<div class="formula">out = ⌊(W − F + 2P)/S⌋ + 1 &nbsp;&nbsp; params = K(F²C + 1) &nbsp;&nbsp; MACs = K·F²·C·H_out·W_out</div>
        <div class="formula" style="font-size:1rem">RF of L stacked 3×3 = 2L + 1 &nbsp;&nbsp; residual: y = F(x) + x, ∂y/∂x = I + ∂F/∂x</div>`,
      diagram: {
        w: 1100, h: 200, title: 'The CNN family tree', desc: 'LeNet introduced conv–pool stacks; AlexNet scaled them with ReLU, dropout and GPUs; VGG standardised small 3×3 filters; Inception added parallel branches with 1×1 bottlenecks; ResNet added identity shortcuts for very deep networks, which are then reused by transfer learning.',
        nodes: [['le', 10, 70, 150, 60, 'LeNet-5', '1998 · 61.7 k', 'slate'], ['al', 190, 70, 160, 60, 'AlexNet', '2012 · ReLU, GPU', 'blue'], ['vg', 380, 10, 160, 56, 'VGG-16', '3×3 stacks', 'purple'], ['in', 380, 140, 160, 56, 'Inception', '1×1 bottlenecks', 'amber'], ['rs', 580, 70, 170, 60, 'ResNet', 'skip connections', 'green'], ['tl', 790, 70, 290, 60, 'Transfer learning', 'freeze backbone · new head', 'red']],
        edges: [['le', 'al', 'scale up'], ['al', 'vg', 'deeper'], ['al', 'in', 'wider'], ['vg', 'rs', ''], ['in', 'rs', ''], ['rs', 'tl', 'reuse']]
      },
      legend: [['blue', 'Classic'], ['purple', 'Depth'], ['amber', 'Width'], ['green', 'Residual'], ['red', 'Reuse']]
    },
    D: {
      intro: 'Walk through each architecture layer by layer: feature-map shapes, parameters and compute per layer. Then see receptive fields grow with stacked 3×3 filters, the 1×1 bottleneck saving, gradient flow with and without shortcuts, and what freezing layers does to the trainable parameter count.',
      whatif: 'Set the number of classes for transfer learning: the new head grows, the frozen backbone does not.',
      reality: 'Shapes and counts are computed layer by layer and match the published / torchvision figures exactly (LeNet-5 61 706; AlexNet 61 100 840; VGG-16 138 357 544; ResNet-18 11 689 512).'
    },
    E: [
      ['LeNet and AlexNet', 'Conv–pool stacks, then ReLU, dropout, GPUs.', 'The template for every CNN.', 'Feature hierarchy', '32×32 / 224×224 images', 'Class scores', 'Go deeper.'],
      ['VGG and 3×3 stacks', 'Only 3×3 convs and 2×2 pools.', 'Large receptive fields cheaply.', 'RF = 2L + 1', 'Depth', '138 M params', 'Too expensive?'],
      ['Inception and 1×1', 'Parallel branches, bottlenecks.', 'Width without the cost.', 'Channel reduction', '28×28×192', 'Concatenated maps', 'Go much deeper.'],
      ['ResNet', 'y = F(x) + x.', 'Train 100+ layers.', 'Identity gradient path', 'Residual blocks', 'Deep, trainable net', 'Reuse it.'],
      ['Gradient flow', 'Plain vs residual through depth.', 'Why shortcuts work.', '1 + ∂F/∂x', 'Depth', 'Gradient at layer 1', 'Apply.'],
      ['Transfer learning', 'Freeze backbone, train a new head; fine-tune later.', 'Small labelled datasets.', 'Feature reuse', 'Pre-trained net', 'Task model', 'Done.']
    ],
    F: [
      { term: 'Output size and parameter formulas', alias: ['output size', 'feature map size', 'parameter count', 'conv parameters', 'macs', 'flops'], def: 'out = ⌊(W − F + 2P)/S⌋ + 1; params = K(F²C + 1).', purpose: 'Design and exam calculations.', how: 'Apply layer by layer.', example: '224, F = 11, P = 2, S = 4 → 55.', related: 'Receptive field', deep: '<p>FLOPs ≈ 2 × MACs.</p>' },
      { term: 'AlexNet', alias: ['alexnet'], def: '2012 ImageNet winner: 5 conv + 3 fc layers, ReLU, dropout, augmentation, GPUs.', purpose: 'Started the deep-learning era in vision.', how: 'Large first filters; most parameters in fc layers.', example: '61.1 M parameters.', related: 'LeNet', deep: '<p>Top-5 error 15.3 % vs 26.2 % for the runner-up.</p>' },
      { term: 'VGG', alias: ['vgg', 'vgg16', 'vgg-16', '3x3 convolution', 'stacked convolutions'], def: 'Very deep plain network of 3×3 convs and 2×2 pools.', purpose: 'Show depth with small filters works.', how: 'Stacks give large receptive fields with fewer weights.', example: '138 M params, 15.5 G MACs.', related: 'Receptive field', deep: '<p>Still a popular feature extractor (e.g. perceptual losses).</p>' },
      { term: '1×1 convolution and Inception', alias: ['1x1 convolution', '1×1 convolution', 'bottleneck', 'inception', 'googlenet', 'network in network'], def: 'A 1×1 conv mixes channels at each pixel; Inception runs 1×1, 3×3, 5×5 and pooling in parallel with 1×1 reductions.', purpose: 'Wide multi-scale features at low cost.', how: 'Reduce channels before expensive filters.', example: '5×5 branch: 120 M → 12.4 M MACs.', related: 'ResNet bottleneck', deep: '<p>GoogLeNet also used global average pooling and auxiliary classifiers.</p>' },
      { term: 'Residual connection', alias: ['residual', 'resnet', 'skip connection', 'shortcut', 'identity mapping', 'degradation'], def: 'Block output y = F(x) + x.', purpose: 'Avoid degradation and vanishing gradients.', how: 'Identity shortcut (1×1 projection when shapes change).', example: 'ResNet-18: 11.7 M params.', related: 'DenseNet', deep: '<p>Gradient through a block: I + ∂F/∂x — never smaller than the identity path.</p>' },
      { term: 'Receptive field', alias: ['receptive field', 'rf'], def: 'Region of the input that affects one output unit.', purpose: 'Context a feature can see.', how: 'Stacked stride-1 k×k: 1 + L(k − 1).', example: 'Three 3×3 → 7×7.', related: 'Dilated convolution', deep: '<p>Pooling and stride multiply the growth of later layers.</p>' },
      { term: 'Transfer learning', alias: ['transfer learning', 'fine tuning', 'fine-tuning', 'pretrained', 'pre-trained', 'feature extraction', 'freeze layers'], def: 'Reuse a network trained on a large dataset for a new task.', purpose: 'Good models from little labelled data.', how: 'Freeze backbone + train new head; or fine-tune with a small learning rate.', example: '400 x-rays: train 1 026 weights.', related: 'Autoencoders, self-supervised learning', deep: '<p>Fine-tune more layers as labelled data grow and as the new domain differs more from the original.</p>' }
    ],
    G: function () {
      const A = VCS.cnnArch, le = A.lenet(), al = A.alexnet(), vg = A.vgg16(), rs = A.resnet18(), inc = A.inception(), alFc = al.filter(x => x.L[0] === 'fc').reduce((s, x) => s + x.p, 0);
      return {
        intro: 'Inputs 32×32×1 (LeNet) and 224×224×3 (others); counts include biases and batch-norm parameters.',
        steps: [
          ['Output size example (AlexNet conv1)', `<div class="calc">(224 − 11 + 2·2)/4 + 1 = ${A.outSize(224, 11, 2, 4)} → 55×55×64\nparams 64·(11·11·3 + 1) = ${al[0].p.toLocaleString('en')}; MACs ${M(al[0].m)}</div>`],
          ['Totals', `<div class="calc">LeNet-5 ${A.total(le).toLocaleString('en')} params\nAlexNet ${A.total(al).toLocaleString('en')} params (fc layers ${(100 * alFc / A.total(al)).toFixed(1)} %), ${G(A.total(al, 'm'))} MACs\nVGG-16 ${A.total(vg).toLocaleString('en')} params, ${G(A.total(vg, 'm'))} MACs\nResNet-18 ${A.total(rs).toLocaleString('en')} params, ${G(A.total(rs, 'm'))} MACs</div>`],
          ['Stacked 3×3 vs big kernels (C channels)', `<div class="calc">two 3×3: RF ${A.receptive(2)}×${A.receptive(2)}, ${A.stackParams(2, 1)}C² vs one 5×5: ${A.bigParams(5, 1)}C²\nthree 3×3: RF ${A.receptive(3)}×${A.receptive(3)}, ${A.stackParams(3, 1)}C² vs one 7×7: ${A.bigParams(7, 1)}C²</div>`],
          ['Inception 3a on 28×28×192', `<div class="calc">5×5 branch direct: ${M(inc.five.naive.m)} MACs; with 1×1 → 16 first: ${M(inc.five.reduced.m)}\nwhole module naive: ${M(inc.naive.m)} MACs, ${inc.naive.out} output channels\nwith bottlenecks: ${M(inc.reduced.m)} MACs, ${inc.reduced.out} output channels</div>`],
          ['Residual gradient flow and transfer learning', `<div class="calc">gradient factor after 30 layers: plain 0.7³⁰ = ${A.plainGrad(30).toExponential(2)}; residual (1 + 0.07)³⁰ = ${A.residualGrad(30).toFixed(2)}\nResNet-18 frozen, new 2-class head: ${(512 * 2 + 2).toLocaleString('en')} trainable of ${A.total(A.resnet18(2)).toLocaleString('en')}</div>`]
        ],
        result: `<p>VGG-16 is ${(A.total(vg) / A.total(rs)).toFixed(1)}× larger than ResNet-18 and needs ${(A.total(vg, 'm') / A.total(rs, 'm')).toFixed(1)}× the compute, yet ResNet is deeper and more accurate.</p>`,
        interpret: 'Parameters live in fully connected layers; compute lives in early convolutional layers with large feature maps.',
        tryit: ['Input 56×56×64, 128 filters 3×3, stride 2, padding 1. Output size and parameters?', '<div class="calc">(56 − 3 + 2)/2 + 1 = 28 → 28×28×128; 128·(9·64 + 1) = <span class="hl">73 856</span></div>']
      };
    },
    H: {
      tables: [
        { title: 'Landmark architectures', head: ['Network', 'Year', 'Depth', 'Parameters', 'Key idea'], rows: [['LeNet-5', '1998', '5', '61.7 k', 'Conv–pool hierarchy'], ['AlexNet', '2012', '8', '61.1 M', 'ReLU, dropout, GPUs'], ['VGG-16', '2014', '16', '138.4 M', '3×3 stacks'], ['GoogLeNet', '2014', '22', '6.8 M', 'Inception + 1×1'], ['ResNet-18 / 50', '2015', '18 / 50', '11.7 / 25.6 M', 'Residual shortcuts'], ['MobileNetV2', '2018', '53', '3.5 M', 'Depthwise separable conv']] },
        { title: 'Transfer-learning strategy', head: ['Your data', 'Similar to pre-training data', 'Different domain'], rows: [['Small', 'Freeze backbone, train head', 'Freeze early layers, fine-tune later ones carefully'], ['Large', 'Fine-tune all with small η', 'Fine-tune all (or train from scratch)']] }
      ],
      choose: { options: ['VGG', 'ResNet', 'MobileNet'], questions: [['Very deep accurate backbone for detection', [0, 3, 1], [0, 1, 0], 'Residuals.'], ['Real-time on a phone', [0, 1, 3], [0, 0, 1], 'Depthwise convs.'], ['Simple feature extractor for a perceptual loss', [3, 1, 0], [1, 0, 0], 'Plain, well-studied features.']] }
    },
    I: {
      adv: [['Weight sharing', 'Far fewer parameters than fc nets.'], ['Hierarchical features', 'Edges → parts → objects.'], ['Residuals enable depth', '100+ layers.'], ['Reusable backbones', 'Transfer learning.']],
      dis: [['Compute-heavy', 'Billions of MACs per image.'], ['fc layers bloat parameters', 'AlexNet/VGG.'], ['Data-hungry from scratch', 'Need pre-training.']],
      lim: [['Local receptive fields', 'Global context needs depth or attention.'], ['Not rotation-invariant by design', 'Augmentation needed.'], ['Domain shift', 'Pre-trained features may not transfer.']],
      apps: [['Image classification', ''], ['Detection and segmentation backbones', ''], ['Medical imaging', ''], ['Mobile vision', '']]
    },
    J: {
      defs: [['Residual block', `A block computing ${kw('y = F(x) + x')}, letting gradients pass through an ${kw('identity shortcut')}.`], ['1×1 convolution', `A convolution that ${kw('mixes channels')} at each position, used to ${kw('reduce channels')} cheaply.`], ['Transfer learning', `Reusing a ${kw('pre-trained')} network, ${kw('freezing')} or fine-tuning its layers for a new task.`]],
      two: [['Advantages of convolutional layers over fully connected layers for images?', `<p>${kw('Weight sharing')} (far fewer parameters), ${kw('local connectivity')} and ${kw('translation equivariance')}.</p>`], ['Why use two 3×3 convolutions instead of one 5×5?', `<p>Same ${kw('5×5 receptive field')}, ${kw('fewer parameters')} (18C² vs 25C²) and an extra non-linearity.</p>`], ['What problem did ResNet solve?', `<p>${kw('Degradation')}: deeper plain nets had higher training error; shortcuts fix it.</p>`]],
      five: [['Compute the output shape and parameters of AlexNet’s first layer.', '<p>(224 − 11 + 4)/4 + 1 = 55 → 55×55×64; 64(11·11·3 + 1) = 23 296.</p>'], ['You have 400 labelled and 200 000 unlabelled x-rays. Describe two ways to build a good classifier.', '<p>Transfer learning from an ImageNet model (freeze, then fine-tune) with augmentation; or self-supervised / autoencoder pre-training on the unlabelled images, then fine-tune on the 400 labels.</p>']],
      ten: [['Trace the evolution from LeNet to ResNet, explaining each key innovation and its effect on accuracy, parameters and trainability, with calculations for receptive fields and 1×1 bottlenecks.', '<p>LeNet template; AlexNet ReLU/dropout/GPU (61 M); VGG 3×3 stacks (RF 2L + 1, 138 M); Inception bottlenecks (120 M → 12 M MACs per 5×5 branch); ResNet shortcuts (11.7 M, gradient I + ∂F/∂x).</p>']],
      numerical: [['32×32 input, 5×5 conv, no padding, stride 1. Output size?', '<div class="calc">32 − 5 + 1 = <span class="hl">28</span></div>'], ['Receptive field of 5 stacked 3×3 stride-1 convolutions?', '<div class="calc">1 + 5·2 = <span class="hl">11</span></div>']],
      marks: '<ul class="mb-0"><li>Architectures and ideas: 6.</li><li>Calculations: 3.</li><li>Comparison: 1.</li></ul>',
      keywords: ['weight sharing', 'receptive field', 'AlexNet', 'VGG', '3×3', 'Inception', '1×1 convolution', 'ResNet', 'skip connection', 'transfer learning']
    },
    K: [
      { t: 'num', q: 'Input 64×64, 3×3 conv, padding 1, stride 2. Output width?', a: 32, tol: 0, why: '(64 − 3 + 2)/2 + 1 = 32.5 → 32.' },
      { t: 'mcq', q: 'Where are most of AlexNet’s parameters?', o: ['First conv layer', 'Middle conv layers', 'Fully connected layers', 'Pooling layers'], a: 2, why: '≈ 96 %.', no: ['23 k only.', 'A few million.', null, 'No parameters.'] },
      { t: 'tf', q: 'True or false: three stacked 3×3 convolutions have the same receptive field as one 7×7 convolution.', a: true, why: '1 + 3·2 = 7.' },
      { t: 'fill', q: 'A residual block outputs F(x) + ____.', a: ['x'], why: 'Identity shortcut.' },
      { t: 'num', q: 'Parameters of a conv layer: 32 filters, 3×3, 16 input channels, with biases?', a: 4640, tol: 0, why: '32·(9·16 + 1).' },
      { t: 'mcq', q: 'The main purpose of 1×1 convolutions in Inception is to…', o: ['Increase resolution', 'Reduce channels before expensive convolutions', 'Replace pooling', 'Add dropout'], a: 1, why: 'Bottleneck.', no: ['No.', null, 'No.', 'No.'] },
      { t: 'scn', q: '300 labelled images of a new product. Best approach?', o: ['Train VGG-16 from scratch', 'Freeze a pre-trained backbone and train a new head, with augmentation', 'Use a fully connected network', 'Train for more epochs'], a: 1, why: 'Transfer learning.', no: ['Overfits.', null, 'Worse.', 'Overfits.'] },
      { t: 'order', q: 'Order these architectures by year.', o: ['LeNet-5', 'AlexNet', 'VGG-16', 'ResNet'], why: '1998, 2012, 2014, 2015.' },
      { t: 'match', q: 'Match the innovation.', o: [['AlexNet', 'ReLU + GPUs + dropout'], ['VGG', 'Stacked 3×3'], ['Inception', '1×1 bottleneck branches'], ['ResNet', 'Identity shortcuts']], why: 'Key ideas.' },
      { t: 'tf', q: 'True or false: in ResNet the gradient through a block is ∂F/∂x only.', a: false, why: 'It is I + ∂F/∂x.' },
      { t: 'mcq', q: 'Two 3×3 layers vs one 5×5 layer (C → C channels): parameter ratio?', o: ['18 : 25', '9 : 25', '1 : 1', '25 : 18'], a: 0, why: '2·9C² vs 25C².', no: [null, 'Only one 3×3.', 'No.', 'Reversed.'] }
    ],
    L: { scenario: 'Explain how CNN architectures evolved from AlexNet to ResNet and how you would reuse one for a small dataset.', model: '<p>“<b>AlexNet</b> scaled LeNet’s conv–pool design to ImageNet with <b>ReLU</b>, dropout, augmentation and GPUs. <b>VGG</b> showed depth matters, using only <b>3×3</b> filters: stacks give the same <b>receptive field</b> as large kernels with fewer parameters. <b>Inception</b> ran filters of several sizes in parallel and used <b>1×1 convolutions</b> to cut channels and compute. <b>ResNet</b> solved the <b>degradation</b> problem with <b>residual blocks</b> y = F(x) + x, whose identity path keeps gradients alive, allowing 100+ layers. For a small dataset I use <b>transfer learning</b>: take an ImageNet-pre-trained ResNet, <b>freeze</b> the backbone, train a new head, then <b>fine-tune</b> later layers with a small learning rate.”</p>', checklist: ['AlexNet ideas', '3×3 stacks and receptive field', '1×1 bottlenecks', 'Degradation', 'Residual block', 'Freeze vs fine-tune', 'Parameter reasoning'] },
    M: {
      myths: [['Bigger kernels always see more context better.', 'Stacked 3×3 see as much with fewer weights.', ''], ['Most parameters are in conv layers.', 'In AlexNet/VGG they are in the fc layers.', ''], ['Deeper plain networks are always better.', 'They degrade without shortcuts.', ''], ['Transfer learning only works for similar images.', 'Early generic features transfer widely.', ''], ['1×1 convolutions do nothing.', 'They mix and reduce channels.', '']],
      sheet: { def: 'Landmark CNN designs and reuse.', flow: 'LeNet → AlexNet → VGG (3×3) → Inception (1×1) → ResNet (F(x) + x) → transfer', points: ['out = (W − F + 2P)/S + 1.', 'params = K(F²C + 1).', 'RF of L 3×3 = 2L + 1.', '1×1 bottleneck cuts MACs ~10×.', 'Residual gradient = I + ∂F/∂x.'], keywords: ['VGG', 'Inception', 'ResNet', 'receptive field', 'transfer learning'], formula: 'y = F(x) + x' }
    }
  });
})();
