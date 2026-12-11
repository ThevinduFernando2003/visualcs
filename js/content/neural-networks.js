/* VisualCS content — Neural networks (sections A–M). Simulation: js/viz/neural-networks.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  /** Tiny 2-H-1 multilayer perceptron with full-batch gradient descent (shared by example + simulation). */
  VCS.mlp = {
    acts: {
      sigmoid: { f: z => 1 / (1 + Math.exp(-z)), d: a => a * (1 - a) },
      tanh: { f: Math.tanh, d: a => 1 - a * a },
      relu: { f: z => Math.max(0, z), d: a => (a > 0 ? 1 : 0) }
    },
    init(H, seed) { const r = VCS.rng(seed); return { W1: Array.from({ length: H }, () => [(r.next() * 2 - 1) * 1.5, (r.next() * 2 - 1) * 1.5]), b1: Array.from({ length: H }, () => r.next() * 2 - 1), W2: Array.from({ length: H }, () => (r.next() * 2 - 1) * 1.5), b2: 0 }; },
    clone: n => JSON.parse(JSON.stringify(n)),
    /** Forward pass for one input; returns all intermediate values. */
    forward(n, x, act) {
      const A = VCS.mlp.acts[act];
      const z1 = n.W1.map((w, h) => w[0] * x[0] + w[1] * x[1] + n.b1[h]), a1 = z1.map(A.f);
      const z2 = n.W2.reduce((s, w, h) => s + w * a1[h], n.b2), p = 1 / (1 + Math.exp(-z2));
      return { z1, a1, z2, p };
    },
    /** One full-batch step; returns loss and gradients (before the update). */
    step(n, X, Y, act, lr) {
      const A = VCS.mlp.acts[act], H = n.W2.length, m = X.length;
      const g = { W1: n.W1.map(() => [0, 0]), b1: new Array(H).fill(0), W2: new Array(H).fill(0), b2: 0 }; let L = 0;
      X.forEach((x, i) => {
        const f = VCS.mlp.forward(n, x, act);
        L += -(Y[i] * Math.log(f.p + 1e-12) + (1 - Y[i]) * Math.log(1 - f.p + 1e-12));
        const d2 = f.p - Y[i]; g.b2 += d2;
        f.a1.forEach((a, h) => { g.W2[h] += d2 * a; const d1 = d2 * n.W2[h] * A.d(a); g.b1[h] += d1; g.W1[h][0] += d1 * x[0]; g.W1[h][1] += d1 * x[1]; });
      });
      for (let h = 0; h < H; h++) { n.W2[h] -= lr * g.W2[h] / m; n.b1[h] -= lr * g.b1[h] / m; n.W1[h][0] -= lr * g.W1[h][0] / m; n.W1[h][1] -= lr * g.W1[h][1] / m; }
      n.b2 -= lr * g.b2 / m;
      return { loss: L / m, g };
    },
    xor: { X: [[0, 0], [0, 1], [1, 0], [1, 1]], Y: [0, 1, 1, 0] }
  };

  VCS.defineTopic('neural-networks', {
    tagline: 'Layers of simple units: each computes a <b>weighted sum</b>, applies a non-linear <b>activation</b>, and passes it on. <b>Backpropagation</b> tells every weight how to change to reduce the loss.',
    A: {
      what: 'An artificial neural network is a function built from layers of <b>neurons</b>. Each neuron multiplies its inputs by weights, adds a bias, applies an activation function, and feeds the result to the next layer. A multilayer perceptron (MLP) stacks such layers.',
      why: 'Linear models and single perceptrons cannot learn simple non-linear patterns such as XOR (Minsky & Papert, 1969). Adding hidden layers with non-linear activations, trained with backpropagation (Rumelhart, Hinton & Williams, 1986), lets networks learn almost any function from data.',
      problem: 'Learn complex, non-linear mappings from raw-ish inputs to outputs — images to labels, audio to text, text to text — without hand-crafting features.',
      where: 'Image recognition (Google Photos), speech recognition (Siri, Google Assistant), machine translation, recommendation (YouTube), and large language models (ChatGPT, Claude) — all deep neural networks.',
      happens: 'Forward pass: inputs flow layer by layer to an output; a loss compares it with the target. Backward pass: the chain rule computes the gradient of the loss with respect to every weight; gradient descent updates them. Repeat over many examples.',
      model: '<b>A team passing a message through filters.</b> Each layer re-describes the data in more useful terms; training adjusts every filter slightly in whichever direction reduces the final mistake.',
      outcomes: ['Compute a neuron’s output: weighted sum + bias → activation.', 'Run a forward pass through a 2-layer network by hand.', 'Explain backpropagation with the chain rule and compute one gradient.', 'Explain why non-linear activations and hidden layers are needed (XOR).', 'Recognise overfitting, vanishing gradients and dead ReLUs.']
    },
    B: {
      title: 'A factory assembly line of inspectors',
      story: 'Products pass through rows of inspectors. Each first-row inspector looks at raw measurements, weighs them by how important they think each is, and shouts a score if it passes their personal threshold. Second-row inspectors listen to the first row’s shouts and combine them into a final verdict. When a verdict is wrong, the manager traces back how much each inspector contributed and asks each to adjust their weighting a little.',
      life: [['📏', 'Raw measurements', 'Inputs x.'], ['👂', 'How much an inspector trusts each signal', 'Weights w.'], ['📣', 'Shouting only above a threshold', 'Activation function.'], ['🧑‍⚖️', 'Final verdict', 'Output layer.'], ['🔁', 'Manager tracing blame backwards', 'Backpropagation.']],
      tech: [['x', 'Input layer', 'Feature values.'], ['w, b', 'Weights and biases', 'Learned parameters.'], ['σ, ReLU, tanh', 'Activation', 'Non-linearity.'], ['ŷ', 'Output', 'Prediction (e.g. probability).'], ['∂L/∂w', 'Gradient', 'Computed by the chain rule.']],
      map: [['Inspector', 'Neuron', 'A neuron is a simple formula, not an intelligent agent.'], ['Trusting a signal', 'Weight', 'Weights can be negative (signal counts against).'], ['Manager’s blame', 'Gradient', 'Blame is computed exactly via calculus for all weights simultaneously.']],
      reality: 'Biological neurons inspired the idea, but artificial networks are differentiable functions trained by gradient descent; they do not work like brains. Modern networks have millions to trillions of weights and are trained on GPUs with mini-batch SGD/Adam.'
    },
    C: {
      intro: 'One neuron, then a network.',
      math: `<div class="formula">neuron: a = <span class="fp c2">φ</span>( <span class="fp c3">w</span>·x + <span class="fp c4">b</span> )&nbsp;&nbsp;&nbsp; layer: a<sup>(l)</sup> = φ( W<sup>(l)</sup>a<sup>(l−1)</sup> + b<sup>(l)</sup> )</div>
        <div class="grid g-3"><div class="formula" style="font-size:1rem">sigmoid σ(z) = 1/(1+e⁻ᶻ)<br>σ′ = σ(1−σ)</div><div class="formula" style="font-size:1rem">tanh(z)<br>tanh′ = 1 − tanh²</div><div class="formula" style="font-size:1rem">ReLU(z) = max(0, z)<br>ReLU′ = 1 if z > 0 else 0</div></div>
        <div class="formula" style="font-size:1.05rem"><b>Backprop (output sigmoid + BCE):</b> δ<sub>out</sub> = p − y; ∂L/∂W₂ = δ<sub>out</sub>·a₁; δ<sub>hidden</sub> = δ<sub>out</sub>·W₂ ⊙ φ′(a₁); ∂L/∂W₁ = δ<sub>hidden</sub> xᵀ; w ← w − η∂L/∂w</div>`,
      diagram: {
        w: 1100, h: 330, title: 'Multilayer perceptron', desc: 'Two input neurons connect to three hidden neurons with weights; hidden neurons apply an activation and connect to one output neuron with a sigmoid giving a probability; the loss compares with the label; gradients flow backwards to update weights.',
        nodes: [['x1', 40, 70, 110, 60, 'x₁', 'input', 'slate'], ['x2', 40, 200, 110, 60, 'x₂', 'input', 'slate'], ['h1', 330, 30, 130, 60, 'h₁', 'Σ + φ', 'p'], ['h2', 330, 135, 130, 60, 'h₂', 'Σ + φ', 'p'], ['h3', 330, 240, 130, 60, 'h₃', 'Σ + φ', 'p'], ['o', 640, 135, 140, 60, 'ŷ', 'Σ + sigmoid', 'pink'], ['L', 880, 135, 180, 60, 'Loss', 'BCE(ŷ, y)', 'red']],
        edges: [['x1', 'h1', ''], ['x1', 'h2', ''], ['x1', 'h3', ''], ['x2', 'h1', ''], ['x2', 'h2', ''], ['x2', 'h3', ''], ['h1', 'o', ''], ['h2', 'o', ''], ['h3', 'o', ''], ['o', 'L', ''], ['L', 'h2', '∂L/∂w (backprop)', { dash: true, via: [[970, 315], [395, 315]] }]]
      },
      legend: [['slate', 'Inputs'], ['p', 'Hidden layer'], ['pink', 'Output'], ['red', 'Loss / gradients']]
    },
    D: {
      intro: 'A 2-3-1 network learns <b>XOR</b> — impossible for a single line. Edge thickness = |weight|, colour = sign (red +, blue −). Step through one forward pass, the loss, backpropagated gradients and the update, then watch training; the right panel shows the decision region.',
      whatif: 'Switch the hidden activation to ReLU and try a few seeds — sometimes all hidden units “die” (output 0 for every input) and the loss stays at ln 2 ≈ 0.693. Set hidden units to 1: one hidden neuron cannot solve XOR.',
      reality: 'Real networks train on mini-batches with optimisers like Adam, use initialisation schemes (Xavier/He), normalisation layers and regularisation (dropout, weight decay).'
    },
    E: [
      ['Architecture and initial weights', 'Define layers (2 inputs, H hidden, 1 output) and random initial weights.', 'Random starts break symmetry so neurons learn different features.', 'Network definition', 'Layer sizes, seed', 'W₁, b₁, W₂, b₂', 'Feed an input forward.'],
      ['Weighted sums', 'Each hidden neuron computes z = w·x + b.', 'Combines inputs linearly.', 'Hidden layer', 'x, W₁, b₁', 'z₁', 'Apply activation.'],
      ['Activation', 'a = φ(z) (sigmoid, tanh or ReLU).', 'Non-linearity — without it the network collapses to one linear model.', 'Activation function', 'z₁', 'a₁', 'Output layer.'],
      ['Output and loss', 'Output ŷ = σ(W₂·a₁ + b₂); loss = BCE(ŷ, y).', 'Measures how wrong the prediction is.', 'Output neuron + loss', 'a₁', 'ŷ, L', 'Backpropagate.'],
      ['Backpropagation', 'Chain rule: δ_out = ŷ − y, then δ_hidden = δ_out·W₂·φ′(a₁); gradients = δ × input of that layer.', 'Efficiently assigns blame to every weight.', 'Backprop', 'δ values, activations', '∂L/∂W for all weights', 'Update.'],
      ['Gradient-descent update', 'w ← w − η·∂L/∂w for every parameter.', 'Moves each weight downhill on the loss surface.', 'Optimiser', 'Gradients, η', 'New weights', 'Repeat.'],
      ['Training loop', 'Repeat forward + backward over the data for many epochs.', 'Loss decreases as the network learns useful hidden features.', 'Training loop', 'Data', 'Trained network', 'Evaluate.'],
      ['Result: non-linear boundary', 'Hidden units carve the plane; the output combines them into a non-linear region that solves XOR.', 'Shows why depth + non-linearity matter.', 'Whole network', 'Trained weights', 'Correct XOR outputs', 'Generalise to real data.']
    ],
    F: [
      { term: 'Neuron (perceptron)', alias: ['neuron', 'perceptron'], def: 'A unit computing φ(w·x + b).', purpose: 'Basic building block.', how: 'Weighted sum, bias, activation.', example: 'w = (0.5, −0.2), b = 0.1, x = (1, 2) → z = 0.2.', related: 'Activation', deep: '<p>Rosenblatt’s perceptron (1958) used a step activation and could only learn linearly separable functions.</p>' },
      { term: 'Activation function', alias: ['activation', 'relu', 'sigmoid', 'tanh'], def: 'Non-linear function applied to a neuron’s weighted sum.', purpose: 'Lets networks model non-linear functions.', how: 'Sigmoid (0–1), tanh (−1–1), ReLU (max(0, z)), softmax for multi-class outputs.', example: 'ReLU(−2) = 0, ReLU(3) = 3.', related: 'Vanishing gradient', deep: '<p>ReLU avoids saturation for positive z and is cheap; but units stuck at z &lt; 0 for all inputs stop learning (“dead ReLU”). Leaky ReLU keeps a small slope.</p>' },
      { term: 'Weights and biases', alias: ['weights', 'bias', 'parameters'], def: 'Learnable parameters scaling inputs (weights) and shifting sums (biases).', purpose: 'Store what the network has learned.', how: 'Updated by gradient descent.', example: 'GPT-3 has 175 billion parameters.', related: 'Initialisation', deep: '<p>Initialising all weights equal makes every hidden unit compute the same thing forever (symmetry problem).</p>' },
      { term: 'Forward pass', alias: ['forward propagation'], def: 'Computing outputs layer by layer from inputs.', purpose: 'Make a prediction; get values needed for backprop.', how: 'a⁽ˡ⁾ = φ(W⁽ˡ⁾a⁽ˡ⁻¹⁾ + b⁽ˡ⁾).', example: 'x → hidden → output probability 0.73.', related: 'Backprop', deep: '<p>Intermediate activations are stored for use in the backward pass — the main memory cost of training.</p>' },
      { term: 'Loss function', alias: ['loss', 'cross-entropy'], def: 'Measures prediction error; training minimises it.', purpose: 'Defines what “good” means.', how: 'BCE for binary, categorical cross-entropy for multi-class, MSE for regression.', example: 'y = 1, ŷ = 0.9 → BCE 0.105.', related: 'Gradient', deep: '<p>Sigmoid/softmax outputs paired with cross-entropy give the simple output gradient ŷ − y.</p>' },
      { term: 'Backpropagation', alias: ['backprop', 'chain rule'], def: 'Algorithm computing the gradient of the loss w.r.t. every weight using the chain rule, layer by layer backwards.', purpose: 'Efficient training of deep networks.', how: 'δ⁽ˡ⁾ = (W⁽ˡ⁺¹⁾ᵀδ⁽ˡ⁺¹⁾) ⊙ φ′(z⁽ˡ⁾); ∂L/∂W⁽ˡ⁾ = δ⁽ˡ⁾a⁽ˡ⁻¹⁾ᵀ.', example: 'δ_out = 0.8 − 1 = −0.2.', related: 'Automatic differentiation', deep: '<p>Backprop is reverse-mode automatic differentiation: cost ≈ one extra forward pass, regardless of the number of weights.</p>' },
      { term: 'Learning rate & epochs', alias: ['learning rate', 'epoch', 'sgd'], def: 'η scales each update; an epoch is one pass over the training data.', purpose: 'Control training speed and stability.', how: 'Too large η diverges; too small is slow.', example: 'η = 0.001 with Adam, 20 epochs.', related: 'Optimisers', deep: '<p>Mini-batch SGD uses small random batches per update; Adam adapts per-parameter step sizes.</p>' },
      { term: 'Vanishing gradient', alias: ['vanishing gradients'], def: 'Gradients shrink exponentially through many layers (e.g. sigmoid’s derivative ≤ 0.25).', purpose: 'Explains why deep sigmoid networks trained poorly.', how: 'Fixed with ReLU, good initialisation, normalisation, residual connections.', example: '0.25¹⁰ ≈ 10⁻⁶.', related: 'Activation choice', deep: '<p>Exploding gradients are the opposite problem; gradient clipping helps (common in RNNs).</p>' }
    ],
    G: function () {
      const M = VCS.mlp, f = v => VCS.fmt(v, 4);
      const n = { W1: [[0.5, -0.4], [0.3, 0.8]], b1: [0.1, -0.2], W2: [0.7, -0.6], b2: 0.05 };
      const x = [1, 0], y = 1, act = 'sigmoid';
      const fw = M.forward(n, x, act);
      const d2 = fw.p - y, gW2 = fw.a1.map(a => d2 * a), d1 = fw.a1.map((a, h) => d2 * n.W2[h] * a * (1 - a));
      const gW1 = d1.map(d => [d * x[0], d * x[1]]), eta = 0.5;
      const n2 = M.clone(n); n2.W2 = n.W2.map((w, h) => w - eta * gW2[h]); n2.b2 = n.b2 - eta * d2; n2.W1 = n.W1.map((w, h) => [w[0] - eta * gW1[h][0], w[1] - eta * gW1[h][1]]); n2.b1 = n.b1.map((b, h) => b - eta * d1[h]);
      const after = M.forward(n2, x, act);
      const L = p => -(y * Math.log(p) + (1 - y) * Math.log(1 - p));
      return {
        intro: 'A 2-2-1 network with sigmoid activations, one training example x = (1, 0) with target y = 1 (XOR(1,0) = 1), learning rate η = 0.5. Every number is computed live.',
        steps: [
          ['Weights', `<div class="calc">W₁ = [[0.5, −0.4], [0.3, 0.8]]   b₁ = [0.1, −0.2]\nW₂ = [0.7, −0.6]   b₂ = 0.05</div>`],
          ['Forward: hidden layer', `<div class="calc">z₁₁ = 0.5×1 + (−0.4)×0 + 0.1 = ${f(fw.z1[0])}  → a₁₁ = σ(${f(fw.z1[0])}) = <span class="hl">${f(fw.a1[0])}</span>\nz₁₂ = 0.3×1 + 0.8×0 − 0.2 = ${f(fw.z1[1])}  → a₁₂ = σ(${f(fw.z1[1])}) = <span class="hl">${f(fw.a1[1])}</span></div>`],
          ['Forward: output and loss', `<div class="calc">z₂ = 0.7×${f(fw.a1[0])} + (−0.6)×${f(fw.a1[1])} + 0.05 = ${f(fw.z2)}\nŷ = σ(${f(fw.z2)}) = <span class="hl">${f(fw.p)}</span>\nBCE = −ln(${f(fw.p)}) = <span class="hl">${f(L(fw.p))}</span></div>`],
          ['Backward: output layer', `<div class="calc">δ_out = ŷ − y = ${f(fw.p)} − 1 = ${f(d2)}\n∂L/∂W₂ = δ_out × a₁ = (${gW2.map(f).join(', ')})\n∂L/∂b₂ = ${f(d2)}</div>`],
          ['Backward: hidden layer (chain rule)', `<div class="calc">${d1.map((d, h) => `δ₁${h + 1} = δ_out × W₂[${h + 1}] × a₁${h + 1}(1 − a₁${h + 1}) = ${f(d2)} × ${n.W2[h]} × ${f(fw.a1[h] * (1 - fw.a1[h]))} = ${f(d)}`).join('\n')}\n∂L/∂W₁ = δ₁ ⊗ x = [[${gW1.map(r => r.map(f).join(', ')).join('], [')}]]</div>`],
          ['Update (η = 0.5) and re-check', `<div class="calc">W₂ ← (${n2.W2.map(f).join(', ')})   b₂ ← ${f(n2.b2)}\nW₁ ← [[${n2.W1.map(r => r.map(f).join(', ')).join('], [')}]]\nnew ŷ = ${f(after.p)}  → loss ${f(L(fw.p))} → <span class="ok">${f(L(after.p))}</span></div>`]
        ],
        result: `<p>One step of backprop raised the output from ${f(fw.p)} to ${f(after.p)} (towards the target 1) and lowered the loss from ${f(L(fw.p))} to ${f(L(after.p))}.</p>`,
        interpret: 'The gradient for W₂ is largest where the hidden activation is largest; hidden-layer gradients are scaled by σ′ ≤ 0.25 — the seed of the vanishing-gradient problem in deep sigmoid networks. Since x₂ = 0, the weights from x₂ received zero gradient.',
        tryit: ['A ReLU neuron has weights (2, −1), bias 0.5, input (1, 3). Compute z and its output. What is its gradient factor φ′?', '<div class="calc">z = 2×1 + (−1)×3 + 0.5 = <span class="hl">−0.5</span>\nReLU(−0.5) = <span class="hl">0</span>, φ′ = 0 → no gradient flows through this neuron for this input</div>']
      };
    },
    H: {
      tables: [{ title: 'Perceptron vs logistic regression vs MLP', head: ['Aspect', 'Perceptron', 'Logistic regression', 'MLP (neural network)'], rows: [['Layers', 'One', 'One', 'Several'], ['Activation', 'Step', 'Sigmoid', 'Non-linear per layer'], ['Boundary', 'Linear', 'Linear', 'Non-linear (universal approximator)'], ['Training', 'Perceptron rule', 'Gradient descent (convex)', 'Backprop (non-convex)'], ['XOR', 'Impossible', 'Impossible', 'Solvable with 1 hidden layer']] }, { title: 'Activation functions', head: ['Function', 'Range', 'Pros', 'Cons'], rows: [['Sigmoid', '(0, 1)', 'Probabilistic output', 'Saturates; vanishing gradients'], ['tanh', '(−1, 1)', 'Zero-centred', 'Saturates'], ['ReLU', '[0, ∞)', 'Fast, no saturation for z > 0', 'Dead units'], ['Softmax', 'Probabilities summing to 1', 'Multi-class output', 'Output layer only']] }],
      choose: { options: ['Neural network', 'Gradient-boosted trees', 'Logistic regression'], questions: [['Raw images, audio or text?', [3, 0, 0], [0, 2, 1], 'Deep networks learn features from raw signals.'], ['Small tabular dataset (thousands of rows)?', [0, 3, 1], [2, 0, 0], 'Trees usually win on small tabular data.'], ['Need full interpretability?', [0, 1, 3], [2, 1, 0], 'Linear models are transparent.']] }
    },
    I: {
      adv: [['Universal approximation', 'Can represent very complex functions.'], ['Feature learning', 'No manual feature engineering for raw data.'], ['Scales with data', 'Performance keeps improving with more data and compute.'], ['Flexible architectures', 'CNNs, RNNs, transformers for different data types.']],
      dis: [['Data hungry', 'Needs many labelled examples.'], ['Compute hungry', 'GPUs, long training.'], ['Black box', 'Hard to interpret.'], ['Many hyper-parameters', 'Architecture, learning rate, regularisation.']],
      lim: [['Small tabular datasets', 'Trees/linear models often better.'], ['Need for guarantees/explanations', 'Regulated decisions may require simpler models.'], ['Out-of-distribution inputs', 'Confidently wrong predictions.']],
      apps: [['Computer vision', 'Photo tagging, medical imaging.'], ['Speech', 'Voice assistants.'], ['Language', 'Translation, chatbots (LLMs).'], ['Recommendations', 'YouTube, Netflix ranking.'], ['Games/science', 'AlphaGo, AlphaFold protein structures.']]
    },
    J: {
      defs: [['Artificial neural network', `A network of ${kw('neurons')} computing ${kw('weighted sums')} followed by ${kw('non-linear activations')}, trained by ${kw('backpropagation')}.`], ['Backpropagation', `Computing ${kw('gradients of the loss')} for all weights using the ${kw('chain rule')} from output to input.`], ['Activation function', `A ${kw('non-linear')} function (sigmoid, tanh, ReLU) applied to a neuron’s net input.`]],
      two: [['Why are non-linear activations needed?', '<p>Without them, stacked layers collapse to a <mark class="kw">single linear transformation</mark> and cannot learn non-linear patterns like XOR.</p>'], ['Define an epoch.', '<p>One complete pass of the <mark class="kw">entire training set</mark> through the network.</p>'], ['What is the vanishing-gradient problem?', '<p>Gradients <mark class="kw">shrink</mark> as they are multiplied through many layers (e.g. σ′ ≤ 0.25), so early layers learn very slowly.</p>']],
      five: [['Explain the working of a perceptron and why it cannot solve XOR.', '<ul><li>y = step(w·x + b).</li><li>Linear decision boundary.</li><li>XOR points (0,1),(1,0) vs (0,0),(1,1) are not linearly separable.</li><li>A hidden layer creates two lines combined non-linearly.</li><li>Diagram of the four XOR points.</li></ul>'], ['Explain backpropagation.', '<p>Forward pass → loss → δ_out = ŷ − y → propagate δ backwards with weights and φ′ → gradients = δ × previous activation → update with η. Show formulas and one numeric δ (Section G).</p>']],
      ten: [['Explain the architecture and training of a multilayer perceptron with a worked forward and backward pass.', '<p>Introduction → neuron model → layers & activations → forward pass (Section G numbers) → loss → backpropagation (chain rule, δ values) → update → training loop & epochs → XOR example → issues (overfitting, vanishing gradients) → conclusion.</p>']],
      compare: [['Compare sigmoid, tanh and ReLU activations.', '<p>Use the Section H activation table.</p>']],
      numerical: [['A neuron has inputs (2, 3), weights (0.4, −0.2), bias 0.1 and sigmoid activation. Compute its output.', '<div class="calc">z = 0.8 − 0.6 + 0.1 = 0.3\nσ(0.3) = 1/(1 + e^−0.3) = <span class="hl">0.5744</span></div>']],
      marks: '<ul class="mb-0"><li>Neuron model and activations: 2.</li><li>Architecture diagram: 2.</li><li>Forward pass: 2.</li><li>Backpropagation with formulas: 3.</li><li>Issues/conclusion: 1.</li></ul>',
      keywords: ['neuron', 'weights', 'bias', 'activation function', 'hidden layer', 'forward propagation', 'loss function', 'backpropagation', 'chain rule', 'gradient descent', 'learning rate', 'epoch', 'XOR', 'vanishing gradient']
    },
    K: [
      { t: 'num', q: 'ReLU(−3) = ?', a: 0, tol: 0, why: 'max(0, −3) = 0.' },
      { t: 'num', q: 'Neuron: x = (1, 2), w = (0.5, 0.25), b = −1, linear activation. Output?', a: 0, tol: 0.001, why: '0.5 + 0.5 − 1 = 0.' },
      { t: 'mcq', q: 'Which problem can a single-layer perceptron NOT solve?', o: ['AND', 'OR', 'XOR', 'NOT'], a: 2, why: 'XOR is not linearly separable.', no: ['Linearly separable.', 'Linearly separable.', null, 'Linearly separable.'] },
      { t: 'tf', q: 'True or false: a deep network with only linear activations is equivalent to a single linear layer.', a: true, why: 'True. Composition of linear maps is linear.' },
      { t: 'fill', q: 'The algorithm that computes gradients using the chain rule from output to input is called ____.', a: ['backpropagation', 'backprop', 'back propagation'], why: 'Backpropagation = reverse-mode differentiation.' },
      { t: 'scn', q: 'Training loss stays at 0.693 and all hidden ReLU outputs are 0 for every input. Likely cause and fix?', o: ['Too many epochs; stop earlier', 'Dead ReLUs; use Leaky ReLU, better initialisation or a smaller learning rate', 'Too few classes', 'Missing softmax'], a: 1, why: 'Units with negative pre-activation for all inputs get zero gradient forever.', no: ['Not the cause.', null, 'Irrelevant.', 'Binary task uses sigmoid.'] },
      { t: 'order', q: 'Order one training iteration.', o: ['Forward pass to compute predictions', 'Compute the loss', 'Backpropagate gradients', 'Update weights with the optimiser'], why: 'Forward → loss → backward → update.' },
      { t: 'match', q: 'Match activation to range.', o: [['Sigmoid', '(0, 1)'], ['tanh', '(−1, 1)'], ['ReLU', '[0, ∞)'], ['Softmax', 'Probabilities summing to 1']], why: 'Activation ranges.' },
      { t: 'num', q: 'Output sigmoid ŷ = 0.8, target 1, BCE loss. What is δ_out = ŷ − y?', a: -0.2, tol: 0.001, why: '0.8 − 1 = −0.2.' },
      { t: 'mcq', q: 'Why initialise weights randomly rather than all zero?', o: ['Faster matrix multiplication', 'To break symmetry so hidden units learn different features', 'Required by ReLU', 'To avoid overfitting'], a: 1, why: 'Identical weights give identical gradients — units stay identical.', no: ['No.', null, 'Not specific.', 'Not the purpose.'] }
    ],
    L: { scenario: 'Your uncle hears “neural networks learn like brains” and asks what is really happening inside.', model: '<p>“It’s really a big formula with adjustable dials (<b>weights</b>). Each ‘neuron’ takes some numbers, multiplies each by a weight, adds them up, and passes the result through a simple bend (an <b>activation</b>, like ‘if negative, output zero’). Layers of these feed into each other and produce an answer. At first the dials are random and the answer is bad; we measure how bad (the <b>loss</b>), then <b>backpropagation</b> uses calculus to work out, for every dial, which way to turn it to make the answer a bit better. Repeat millions of times on examples and the network gets good. The bends matter — without them all those layers would be no smarter than a straight line. It’s inspired by brains, but it’s maths, not a brain.”</p>', checklist: ['Weighted sum + activation', 'Layers feed forward', 'Loss measures error', 'Backpropagation computes gradients', 'Gradient descent updates weights', 'Non-linearity is essential'] },
    M: {
      myths: [['Neural networks work like the human brain.', 'They are differentiable functions loosely inspired by neurons.', ''], ['More layers always help.', 'Deeper nets can be harder to train and overfit.', ''], ['Backprop is a learning rule separate from gradient descent.', 'Backprop computes gradients; the optimiser uses them.', ''], ['Sigmoid is the best hidden activation.', 'ReLU-family activations usually train faster.', ''], ['A network’s confidence equals correctness.', 'Networks can be confidently wrong.', '']],
      sheet: { def: 'Layered network of neurons computing φ(Wx + b), trained by backpropagation + gradient descent.', flow: 'x → z₁ = W₁x + b₁ → a₁ = φ(z₁) → z₂ = W₂a₁ + b₂ → ŷ = σ(z₂) → loss → δ_out = ŷ − y → δ_hidden = δ_out W₂ φ′ → ∇W → w ← w − η∇', points: ['Non-linear activations make depth useful.', 'Hidden layer solves XOR.', 'Backprop = chain rule, backwards.', 'Sigmoid σ′ ≤ 0.25 → vanishing gradients.', 'ReLU fast but can die.'], keywords: ['activation', 'backpropagation', 'hidden layer', 'gradient descent', 'loss'] }
    }
  });
})();
