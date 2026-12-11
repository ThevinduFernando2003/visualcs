/* VisualCS content — Convolutional neural networks (sections A–M). Simulation: js/viz/cnn.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  /** Convolution helpers shared by worked example and simulation. */
  VCS.conv = {
    image: [
      [0, 0, 0, 0, 0, 0, 0, 0], [0, 9, 9, 9, 9, 9, 9, 0], [0, 0, 0, 0, 0, 9, 0, 0], [0, 0, 0, 0, 9, 0, 0, 0],
      [0, 0, 0, 9, 0, 0, 0, 0], [0, 0, 9, 0, 0, 0, 0, 0], [0, 9, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0]],
    kernels: {
      'vertical edge': [[1, 0, -1], [1, 0, -1], [1, 0, -1]],
      'horizontal edge': [[1, 1, 1], [0, 0, 0], [-1, -1, -1]],
      'diagonal ↙': [[0, 1, 2], [-1, 0, 1], [-2, -1, 0]],
      'blur (mean)': [[1 / 9, 1 / 9, 1 / 9], [1 / 9, 1 / 9, 1 / 9], [1 / 9, 1 / 9, 1 / 9]]
    },
    outSize: (n, k, p, s) => Math.floor((n + 2 * p - k) / s) + 1,
    /** Cross-correlation (what deep-learning libraries call convolution). */
    run(img, K, stride = 1, pad = 0) {
      const n = img.length, k = K.length, o = VCS.conv.outSize(n, k, pad, stride);
      const at = (r, c) => (r < 0 || c < 0 || r >= n || c >= n ? 0 : img[r][c]);
      return Array.from({ length: o }, (_, i) => Array.from({ length: o }, (_, j) => { let s = 0; for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) s += K[a][b] * at(i * stride - pad + a, j * stride - pad + b); return Math.round(s * 100) / 100; }));
    },
    relu: m => m.map(r => r.map(v => Math.max(0, v))),
    maxpool(m, s = 2) { const o = Math.floor(m.length / s); return Array.from({ length: o }, (_, i) => Array.from({ length: o }, (_, j) => { let mx = -Infinity; for (let a = 0; a < s; a++) for (let b = 0; b < s; b++) mx = Math.max(mx, m[i * s + a][j * s + b]); return mx; })); }
  };

  VCS.defineTopic('cnn', {
    tagline: 'Slide a small <b>learned filter</b> across an image, multiplying and summing at every position to build a <b>feature map</b>. Stack convolutions, activations and <b>pooling</b> to go from edges to shapes to objects.',
    A: {
      what: 'A Convolutional Neural Network is a neural network whose layers apply <b>convolution</b>: the same small set of weights (a kernel/filter) is applied at every position of the input, detecting local patterns wherever they occur.',
      why: 'A fully connected layer on a 224×224×3 image needs ~150,000 weights per neuron and ignores that nearby pixels are related. Inspired by the visual cortex (Hubel & Wiesel) and Fukushima’s Neocognitron, LeCun’s LeNet (1989–98) used shared local filters; AlexNet (2012) showed CNNs on GPUs could crush image benchmarks.',
      problem: 'Learn visual (and other grid-structured) features efficiently, with translation equivariance and far fewer parameters than fully connected networks.',
      where: 'Photo tagging and face recognition, medical imaging (tumour detection), self-driving perception (Tesla, Waymo), document OCR, quality inspection in factories, audio spectrograms.',
      happens: 'Each filter slides over the input; at every position the overlapping values are multiplied element-wise and summed (plus bias) into one output value; ReLU keeps positive responses; pooling downsamples; later layers combine simpler features into complex ones; a classifier head outputs class probabilities.',
      model: '<b>A torch scanning a dark wall for a specific shape.</b> The filter is a stencil; wherever the wall matches the stencil, the response is bright. Many stencils give many maps of “where is this pattern?”.',
      outcomes: ['Compute one convolution output value by hand.', 'Compute output size (n + 2p − k)/s + 1 for given stride and padding.', 'Apply ReLU and 2×2 max pooling.', 'Explain parameter sharing, local connectivity and receptive fields.', 'Count parameters of a convolutional layer.']
    },
    B: {
      title: 'Searching a photo with a stencil',
      story: 'You are given a large photo and a small transparent stencil showing a vertical line. You slide the stencil across the photo, left to right, top to bottom. At each spot you score how well the photo matches the stencil and write the score on a grid. The grid lights up wherever vertical lines appear. Use another stencil for horizontal lines, another for corners — and later stencils that look for combinations of lines (shapes).',
      life: [['🖼️', 'Photo', 'Input image (pixel grid).'], ['🔲', 'Stencil', 'Kernel / filter (learned weights).'], ['↔️', 'Sliding step size', 'Stride.'], ['🗺️', 'Grid of match scores', 'Feature map.'], ['🔍', 'Shrinking the score grid', 'Pooling.']],
      tech: [['n×n×c', 'Input tensor', 'Height × width × channels (RGB = 3).'], ['k×k×c', 'Kernel', 'Weights shared across positions.'], ['s, p', 'Stride and padding', 'Step size and border zeros.'], ['ReLU', 'Activation', 'Keeps positive responses.'], ['max pool', 'Downsampling', 'Keeps the strongest response per window.']],
      map: [['Stencil', 'Kernel', 'Kernels are learned by backpropagation, not designed by hand.'], ['Match score', 'Sum of element-wise products (+ bias)', 'Libraries compute cross-correlation (no kernel flip), still called convolution.'], ['One stencil', 'One output channel', 'Each kernel spans all input channels; a layer has many kernels → many feature maps.']],
      reality: 'Modern CNNs (ResNet, EfficientNet) are deep stacks with batch normalisation and residual connections. Vision Transformers now compete with CNNs, but convolutions remain standard in efficient and on-device vision.'
    },
    C: {
      intro: 'Classic CNN pipeline (LeNet/VGG style).',
      math: `<div class="formula">y[i, j] = Σ<sub>a</sub>Σ<sub>b</sub> <span class="fp c3">K[a, b]</span> · <span class="fp c1">x[i·s + a − p, j·s + b − p]</span> + <span class="fp c4">b</span></div>
        <div class="formula" style="font-size:1.1rem">output size = ⌊(n + 2p − k)/s⌋ + 1&nbsp;&nbsp;&nbsp; parameters per conv layer = (k·k·c<sub>in</sub> + 1)·c<sub>out</sub></div>`,
      diagram: {
        w: 1100, h: 250, title: 'CNN architecture', desc: 'An input image passes through convolution layers producing feature maps, ReLU activations and pooling layers repeatedly, then is flattened into fully connected layers ending in a softmax over classes.',
        nodes: [['in', 20, 70, 120, 100, 'Input', '28×28×1 image', 'slate'], ['c1', 170, 60, 130, 120, 'Conv 3×3 ×8', '+ ReLU → 26×26×8', 'p'], ['p1', 330, 75, 120, 90, 'Max pool 2×2', '13×13×8', 'teal'], ['c2', 480, 60, 130, 120, 'Conv 3×3 ×16', '+ ReLU → 11×11×16', 'p'], ['p2', 640, 75, 120, 90, 'Max pool 2×2', '5×5×16', 'teal'], ['fl', 790, 75, 110, 90, 'Flatten', '400', 'amber'], ['fc', 930, 75, 150, 90, 'Dense + softmax', '10 classes', 'pink']],
        edges: [['in', 'c1', ''], ['c1', 'p1', ''], ['p1', 'c2', ''], ['c2', 'p2', ''], ['p2', 'fl', ''], ['fl', 'fc', '']],
        texts: [[170, 230, 'Early layers: edges · middle: textures/parts · late: objects. Spatial size shrinks, channels grow.', { size: 12 }]]
      },
      legend: [['p', 'Convolution'], ['teal', 'Pooling'], ['pink', 'Classifier']]
    },
    D: {
      intro: 'An 8×8 image of the digit “7” is convolved with a 3×3 kernel. Watch the window slide, see the 9 multiplications and their sum for each output cell, then apply ReLU and 2×2 max pooling. Change the kernel, stride and padding.',
      whatif: 'Switch to <b>horizontal edge</b>: the top bar of the 7 lights up instead of its diagonal. Set stride 2: the output shrinks to about a quarter. Padding 1 keeps the output 8×8.',
      reality: 'Real layers convolve over all input channels at once (e.g. 3×3×64 kernels) and learn 64–512 kernels per layer from data.'
    },
    E: [
      ['Input and kernel', 'Image as a grid of numbers; a k×k kernel of weights.', 'Images are arrays; kernels detect local patterns.', 'Input layer + conv weights', 'Pixels', 'Image tensor + kernel', 'Place kernel at top-left.'],
      ['Multiply and sum at one position', 'Element-wise multiply the window by the kernel and add (plus bias).', 'High value = window matches the pattern.', 'Convolution operation', 'k×k window', 'One output value', 'Slide.'],
      ['Slide across the image', 'Move by stride s, row by row, filling the feature map.', 'Same weights everywhere = parameter sharing + translation equivariance.', 'Convolution layer', 'Whole image', 'Feature map ((n+2p−k)/s+1)²', 'Activate.'],
      ['ReLU activation', 'Replace negatives with 0.', 'Non-linearity; keeps strong positive responses.', 'Activation', 'Feature map', 'Rectified map', 'Pool.'],
      ['Max pooling', 'Take the max of each 2×2 window (stride 2).', 'Downsample, add small translation invariance, reduce computation.', 'Pooling layer', 'Rectified map', 'Smaller map', 'Stack more layers.'],
      ['Stack and classify', 'Many filters → many maps; deeper layers combine them; flatten → dense → softmax.', 'Hierarchy from edges to objects.', 'Deep CNN + classifier head', 'Feature maps', 'Class probabilities', 'Train with backprop.']
    ],
    F: [
      { term: 'Convolution (kernel/filter)', alias: ['kernel', 'filter', 'convolution'], def: 'A small weight matrix slid over the input, computing a weighted sum at each position.', purpose: 'Detect local patterns anywhere.', how: 'Element-wise multiply + sum + bias.', example: 'Vertical-edge kernel [[1,0,−1]×3].', related: 'Feature map', deep: '<p>Deep-learning “convolution” is mathematically cross-correlation (no kernel flip); since kernels are learned, the distinction does not matter.</p>' },
      { term: 'Feature map', alias: ['activation map'], def: 'The output grid of one filter.', purpose: 'Shows where the pattern appears.', how: 'One value per kernel position.', example: '6×6 map from an 8×8 image with a 3×3 kernel.', related: 'Channels', deep: '<p>A layer with c_out filters outputs a c_out-channel tensor.</p>' },
      { term: 'Stride', def: 'Step size of the sliding window.', purpose: 'Controls output size and computation.', how: 'Output = ⌊(n + 2p − k)/s⌋ + 1.', example: 'n = 8, k = 3, s = 2, p = 0 → 3×3.', related: 'Padding', deep: '<p>Strided convolutions are often used instead of pooling to downsample.</p>' },
      { term: 'Padding', def: 'Adding a border of zeros around the input.', purpose: 'Preserve spatial size; let edges be processed.', how: '“Same” padding p = (k − 1)/2 for stride 1.', example: '8×8 with p = 1, k = 3 → 8×8.', related: 'Stride', deep: '<p>“Valid” = no padding; “same” = output size equals input size.</p>' },
      { term: 'Pooling', alias: ['max pooling', 'average pooling'], def: 'Downsampling by summarising each window (max or average).', purpose: 'Reduce size, add small translation invariance.', how: '2×2 window, stride 2 halves height and width.', example: 'max(0, 9, 3, 1) = 9.', related: 'Global average pooling', deep: '<p>Pooling has no learnable parameters. Global average pooling reduces each map to one number before the classifier.</p>' },
      { term: 'Parameter sharing', alias: ['weight sharing', 'local connectivity'], def: 'The same kernel weights are used at every position.', purpose: 'Huge reduction in parameters; equivariance.', how: 'One kernel per output channel.', example: '3×3×3 kernel = 27 weights + 1 bias regardless of image size.', related: 'Local connectivity', deep: '<p>Each output unit connects only to a local k×k region (local connectivity) — unlike dense layers.</p>' },
      { term: 'Receptive field', def: 'The region of the input that influences one unit.', purpose: 'Explains how deep layers see larger patterns.', how: 'Grows with depth, kernel size, stride and pooling.', example: 'Two stacked 3×3 convs → 5×5 receptive field.', related: 'Depth', deep: '<p>Stacking small kernels (VGG) achieves large receptive fields with fewer parameters than one large kernel.</p>' }
    ],
    G: function () {
      const C = VCS.conv, K = C.kernels['vertical edge'], img = C.image;
      const out = C.run(img, K), rel = C.relu(out), pool = C.maxpool(rel);
      const win = [0, 1, 2].map(a => [0, 1, 2].map(b => img[1 + a][3 + b]));
      const prods = win.map((r, a) => r.map((v, b) => `${v}×${K[a][b]}`).join(' + ')).join('\n  + ');
      const m = M => `<div class="calc">${M.map(r => r.map(v => String(v).padStart(4)).join(' ')).join('\n')}</div>`;
      return {
        intro: '8×8 image of a “7” (9 = ink, 0 = background), 3×3 vertical-edge kernel, stride 1, no padding. Computed live.',
        steps: [
          ['Input image', m(img)],
          ['Kernel', m(K)],
          ['Output size', `<div class="calc">(n + 2p − k)/s + 1 = (8 + 0 − 3)/1 + 1 = <span class="hl">6</span> → 6×6 feature map</div>`],
          ['One output cell: position (row 1, col 3)', `<div class="calc">window rows 1–3, cols 3–5:\n${win.map(r => r.join(' ')).join('\n')}\nsum = ${prods}\n    = <span class="hl">${out[1][3]}</span></div>`],
          ['Full feature map', m(out)],
          ['ReLU', m(rel)],
          ['2×2 max pooling (stride 2)', m(pool)]
        ],
        result: `<p>The 8×8 image became a 6×6 feature map, then a ${pool.length}×${pool.length} pooled map. Large positive values mark places where ink lies to the <b>left</b> of background (a vertical-edge response).</p>`,
        interpret: 'Negative responses (ink on the right) are zeroed by ReLU; a second kernel [[−1,0,1]…] would detect the opposite edge. Pooling keeps the strongest response in each region, so a slight shift of the 7 changes the pooled map little.',
        tryit: ['A 32×32×3 image goes through a conv layer with 16 filters of size 5×5, stride 1, padding 2. What is the output size and how many parameters does the layer have?', '<div class="calc">output = (32 + 4 − 5)/1 + 1 = <span class="hl">32×32×16</span>\nparameters = (5×5×3 + 1) × 16 = 76 × 16 = <span class="hl">1,216</span></div>']
      };
    },
    H: {
      tables: [{ title: 'Dense (fully connected) vs convolutional layer', head: ['Aspect', 'Dense layer', 'Convolutional layer'], rows: [['Connectivity', 'Every input to every output', 'Local k×k window'], ['Weights', 'Separate per connection', 'Shared across positions'], ['Parameters for 224×224×3 → 64 units/filters', '≈ 9.6 million', '(3×3×3+1)×64 = 1,792'], ['Spatial structure', 'Ignored', 'Exploited'], ['Translation', 'Must relearn at each location', 'Equivariant']] }, { title: 'CNN vs Vision Transformer', head: ['Aspect', 'CNN', 'ViT'], rows: [['Inductive bias', 'Locality, translation equivariance', 'Few built-in biases'], ['Data needs', 'Works with moderate data', 'Needs large data / pre-training'], ['Global context', 'Grows with depth', 'From the first layer (attention)'], ['Efficiency', 'Very efficient, on-device', 'Heavier']] }],
      choose: { options: ['CNN', 'Dense network', 'Vision Transformer'], questions: [['Images or other grid data?', [3, 0, 2], [0, 2, 0], 'Convolutions exploit spatial structure.'], ['Limited labelled data / small device?', [3, 0, 0], [1, 0, 2], 'CNNs’ inductive bias helps with less data and compute.'], ['Huge pre-training dataset and global context matters?', [1, 0, 3], [2, 0, 0], 'ViTs scale well with data.']] }
    },
    I: {
      adv: [['Parameter efficient', 'Weight sharing slashes parameters.'], ['Learns hierarchies', 'Edges → textures → parts → objects.'], ['Translation equivariant', 'Detects patterns anywhere.'], ['Mature tooling', 'Pre-trained models (ResNet) for transfer learning.']],
      dis: [['Data and compute', 'Training from scratch needs many images and GPUs.'], ['Not rotation/scale invariant by default', 'Needs augmentation.'], ['Black box', 'Explanations need saliency maps (Grad-CAM).'], ['Adversarial examples', 'Tiny pixel changes can fool them.']],
      lim: [['Non-grid data (tables, graphs)', 'Use trees or graph neural networks.'], ['Very long-range dependencies', 'Attention models may be better.'], ['Tiny datasets without pre-training', 'Overfit easily.']],
      apps: [['Healthcare', 'Detecting tumours in scans.'], ['Automotive', 'Lane and pedestrian detection.'], ['Social media', 'Face recognition, content moderation.'], ['Retail', 'Visual search and shelf monitoring.'], ['Agriculture', 'Crop disease detection from leaf photos.']]
    },
    J: {
      defs: [['CNN', `A neural network using ${kw('convolution layers')} with ${kw('shared kernels')} over ${kw('local regions')}, plus ${kw('pooling')} and ${kw('fully connected')} layers.`], ['Feature map', `The ${kw('output of one filter')} across all positions.`], ['Pooling', `${kw('Downsampling')} by max or average over windows.`]],
      two: [['Give the output-size formula of a convolution.', '<p>⌊(n + 2p − k)/s⌋ + 1.</p>'], ['What is parameter sharing?', '<p>Using the <mark class="kw">same kernel weights at every position</mark>, reducing parameters.</p>'], ['Purpose of max pooling?', '<p><mark class="kw">Downsample</mark> and add small <mark class="kw">translation invariance</mark>.</p>']],
      five: [['Explain convolution with a numerical example.', '<p>Show a 3×3 window, kernel, element-wise products and sum (Section G), output size, then stride/padding effects.</p>'], ['Describe the layers of a CNN.', '<p>Input → conv (+ReLU) → pool → conv → pool → flatten → dense → softmax; role of each with sizes (Section C).</p>']],
      ten: [['Explain the architecture and working of a CNN for image classification, including convolution, stride, padding, activation, pooling and fully connected layers, with calculations.', '<p>Introduction → why not dense layers → convolution maths + worked example → stride/padding and output size → ReLU → pooling → stacking & receptive field → classifier → training by backprop → applications → conclusion.</p>']],
      compare: [['Compare dense and convolutional layers.', '<p>Use the Section H table.</p>']],
      numerical: [['Input 64×64×3; conv: 32 filters 3×3, stride 1, padding 1; then 2×2 max pool. Give each output shape and the conv parameter count.', '<div class="calc">conv: (64 + 2 − 3)/1 + 1 = 64 → 64×64×32\npool: 32×32×32\nparams = (3×3×3 + 1) × 32 = <span class="hl">896</span></div>']],
      marks: '<ul class="mb-0"><li>Layer descriptions: 3.</li><li>Convolution calculation: 3.</li><li>Output size/params: 2.</li><li>Diagram + applications: 2.</li></ul>',
      keywords: ['convolution', 'kernel / filter', 'feature map', 'stride', 'padding', 'ReLU', 'max pooling', 'parameter sharing', 'local connectivity', 'receptive field', 'fully connected layer', 'softmax']
    },
    K: [
      { t: 'num', q: 'Output width: input 10, kernel 3, stride 1, padding 0?', a: 8, tol: 0, why: '(10 − 3)/1 + 1 = 8.' },
      { t: 'num', q: 'Output width: input 10, kernel 3, stride 2, padding 1?', a: 5, tol: 0, why: '⌊(10 + 2 − 3)/2⌋ + 1 = 4 + 1 = 5.' },
      { t: 'num', q: 'Parameters of a conv layer with 10 filters of 3×3 on a 1-channel input (with biases)?', a: 100, tol: 0, why: '(3×3×1 + 1) × 10 = 100.' },
      { t: 'mcq', q: 'max-pooling the window [[1, 4], [7, 2]] gives…', o: ['1', '3.5', '7', '14'], a: 2, why: 'The maximum is 7.', no: ['Minimum.', 'Average.', null, 'Sum.'] },
      { t: 'tf', q: 'True or false: a convolutional layer has more parameters than a dense layer on the same image size.', a: false, why: 'False. Parameter sharing makes it far smaller.' },
      { t: 'fill', q: 'Adding a border of zeros around the input is called ____.', a: ['padding', 'zero padding'], why: 'Padding preserves size and edge information.' },
      { t: 'scn', q: 'Your cat detector fails when cats appear upside-down. Best fix?', o: ['Remove pooling', 'Data augmentation with rotations', 'Use a bigger stride', 'Fewer filters'], a: 1, why: 'CNNs are not rotation-invariant by default; augmentation teaches it.', no: ['Does not add rotation invariance.', null, 'Loses detail.', 'Reduces capacity.'] },
      { t: 'order', q: 'Order a typical CNN.', o: ['Input image', 'Convolution + ReLU', 'Pooling', 'Flatten', 'Fully connected + softmax'], why: 'Feature extraction then classification.' },
      { t: 'match', q: 'Match concept to effect.', o: [['Stride 2', 'Roughly halves output size'], ['Padding “same”', 'Keeps output size'], ['ReLU', 'Zeroes negative responses'], ['Max pool', 'Keeps strongest value per window']], why: 'Core CNN operations.' },
      { t: 'mcq', q: 'Two stacked 3×3 convolutions (stride 1) have a receptive field of…', o: ['3×3', '5×5', '6×6', '9×9'], a: 1, why: 'Each adds 2 → 3 + 2 = 5.', no: ['One layer.', null, 'No.', 'No.'] }
    ],
    L: { scenario: 'A friend wonders how their phone recognises faces in photos and why it’s called a “convolutional” network.', model: '<p>“A photo is just a grid of numbers. The network slides tiny grids of weights — <b>filters</b> — across it, and at every spot multiplies and adds up the numbers it covers: that’s a <b>convolution</b>. Each filter lights up where its pattern appears, like an edge or a curve, making a <b>feature map</b>. Then it keeps only the strongest responses in each little area (<b>pooling</b>) to shrink things down. The next layers combine edges into eyes and noses, and the last layers decide ‘this is a face’. Because the same filter is reused everywhere, it needs far fewer weights and can spot a face anywhere in the photo. The filters aren’t programmed — they’re learned from millions of labelled photos.”</p>', checklist: ['Image as grid of numbers', 'Filters slide (convolution: multiply + sum)', 'Feature maps', 'Pooling downsamples', 'Hierarchy edges → parts → objects', 'Learned weights, parameter sharing'] },
    M: {
      myths: [['Kernels are designed by hand.', 'They are learned by backpropagation.', 'Hand-designed kernels here only illustrate.'], ['Pooling has weights.', 'Pooling has no learnable parameters.', ''], ['CNNs are rotation invariant.', 'Mostly translation-equivariant only; use augmentation.', ''], ['Padding adds information.', 'It adds zeros to preserve size/edges.', ''], ['Each filter looks at one channel.', 'A filter spans all input channels.', '']],
      sheet: { def: 'Neural network using shared local filters (convolutions), activations and pooling to learn hierarchical spatial features.', flow: 'image → [conv k×k (shared weights) → ReLU → max pool]×L → flatten → dense → softmax', points: ['Output size ⌊(n + 2p − k)/s⌋ + 1.', 'Params = (k·k·c_in + 1)·c_out.', 'Parameter sharing + local connectivity.', 'Pooling downsamples, no parameters.', 'Receptive field grows with depth.'], keywords: ['convolution', 'kernel', 'stride', 'padding', 'pooling'], formula: 'out = ⌊(n + 2p − k)/s⌋ + 1' }
    }
  });
})();
