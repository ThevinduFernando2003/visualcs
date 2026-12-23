/* VisualCS content — backpropagation in depth: computational graphs and the chain rule, forward and backward messages through modules, a full numerical pass on a 2-2-2 sigmoid network, gradient checking, gradients of a 1-D convolution module, and vanishing gradients with depth (sections A–M). Simulation: js/viz/backpropagation.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const sig = z => 1 / (1 + Math.exp(-z));
  /* The classic 2-2-2 network: inputs (0.05, 0.10), targets (0.01, 0.99), learning rate 0.5. */
  const NET = { W: [[[0.15, 0.2], [0.25, 0.3]], [[0.4, 0.45], [0.5, 0.55]]], b: [[0.35, 0.35], [0.6, 0.6]] }, X = [0.05, 0.1], T = [0.01, 0.99], ETA = 0.5;
  const clone = N => ({ W: N.W.map(L => L.map(r => r.slice())), b: N.b.map(r => r.slice()) });
  /** Forward pass: z and a = σ(z) for every layer. */
  function forward(N, x) { const a = [x], z = [null]; N.W.forEach((W, l) => { const zz = W.map((row, j) => row.reduce((s, w, i) => s + w * a[l][i], N.b[l][j])); z.push(zz); a.push(zz.map(sig)); }); return { a, z }; }
  /** Backward pass for E = Σ ½(t − o)²: deltas δ = ∂E/∂z and weight gradients δⱼ·aᵢ. */
  function backward(N, x, t) {
    const { a, z } = forward(N, x), L = N.W.length, d = [], o = a[L];
    d[L - 1] = o.map((v, k) => (v - t[k]) * v * (1 - v));
    for (let l = L - 2; l >= 0; l--) d[l] = a[l + 1].map((h, j) => N.W[l + 1].reduce((s, row, k) => s + d[l + 1][k] * row[j], 0) * h * (1 - h));
    const gW = N.W.map((W, l) => W.map((row, j) => row.map((_, i) => d[l][j] * a[l][i]))), gb = d.map(r => r.slice());
    return { a, z, d, gW, gb, E: o.reduce((s, v, k) => s + 0.5 * (t[k] - v) ** 2, 0) };
  }
  /** One gradient-descent step on all weights and biases. */
  function step(N, x = X, t = T, eta = ETA) { const r = backward(N, x, t), M = clone(N); M.W.forEach((W, l) => W.forEach((row, j) => row.forEach((_, i) => { row[i] -= eta * r.gW[l][j][i]; }))); M.b.forEach((B, l) => B.forEach((_, j) => { B[j] -= eta * r.gb[l][j]; })); return M; }
  /** Train for n steps; returns the error after each. */
  function train(n, N = NET) { let M = clone(N); const E = [backward(M, X, T).E]; for (let k = 0; k < n; k++) { M = step(M); E.push(backward(M, X, T).E); } return { E, N: M }; }
  /** Central-difference check of ∂E/∂w for one weight. */
  function gradCheck(l, j, i, h = 1e-5) { const P = clone(NET), M = clone(NET); P.W[l][j][i] += h; M.W[l][j][i] -= h; return (backward(P, X, T).E - backward(M, X, T).E) / (2 * h); }
  /** 1-D convolution module with weights (w₁, w₂): yᵢ = w₁xᵢ + w₂xᵢ₊₁ and its backward messages. */
  function conv1d(x = [1, 2, -1, 3], w = [0.5, -1], g = [0.2, -0.4, 0.1]) {
    const y = x.slice(0, -1).map((_, i) => w[0] * x[i] + w[1] * x[i + 1]);
    const dw = [g.reduce((s, gi, i) => s + gi * x[i], 0), g.reduce((s, gi, i) => s + gi * x[i + 1], 0)];
    const dx = x.map((_, j) => (j < g.length ? w[0] * g[j] : 0) + (j >= 1 ? w[1] * g[j - 1] : 0));
    return { x, w, g, y, dw, dx };
  }
  /** Mean |δ| per layer for a deep, narrow network: sigmoid vs ReLU (seeded weights). */
  function vanishing(depth = 10, width = 16, act = 'sigmoid', seed = 7) {
    const r = VCS.rng(seed), f = act === 'sigmoid' ? sig : z => Math.max(0, z), df = act === 'sigmoid' ? a => a * (1 - a) : a => (a > 0 ? 1 : 0), sd = act === 'sigmoid' ? Math.sqrt(1 / width) : Math.sqrt(2 / width);
    const W = [...Array(depth)].map(() => [...Array(width)].map(() => [...Array(width)].map(() => r.normal(0, sd)))), a = [[...Array(width)].map(() => r.normal(0, 1))];
    W.forEach((M, l) => a.push(M.map(row => f(row.reduce((s, w, i) => s + w * a[l][i], 0)))));
    let d = a[depth].map((v, k) => (v - (k % 2)) * df(v)); const mag = [];
    for (let l = depth - 1; l >= 0; l--) { mag[l] = d.reduce((s, v) => s + Math.abs(v), 0) / width; if (l) d = a[l].map((h, i) => W[l].reduce((s, row, k) => s + d[k] * row[i], 0) * df(h)); }
    return mag;
  }
  VCS.backprop = { sig, NET, X, T, ETA, clone, forward, backward, step, train, gradCheck, conv1d, vanishing };

  const n4 = v => v.toFixed(4), n6 = v => v.toFixed(6);
  VCS.defineTopic('backpropagation', {
    tagline: 'A network learns by asking, for every weight, “if I nudge you, how much does the error change?” <b>Backpropagation</b> answers all those questions in one <b>backward pass</b>: each module receives a <b>backward message</b> ∂E/∂(output), multiplies by its <b>local derivative</b> (the chain rule) and passes the result on — the same cost as the forward pass.',
    A: {
      what: 'Training minimises an error E(w) by gradient descent, w ← w − η ∂E/∂w, so every weight needs its partial derivative. A network is a composition of simple modules (linear layers, activations, convolutions, losses) forming a computational graph. The forward pass computes each module’s output from its input and stores what it needs. The backward pass starts with ∂E/∂E = 1 and visits the modules in reverse; a module with input x, output y = f(x; w) receives the backward message ∂E/∂y and produces ∂E/∂w = ∂E/∂y · ∂y/∂w (for its parameters) and ∂E/∂x = ∂E/∂y · ∂y/∂x (the backward message for the module before it). Where a value feeds several modules, the incoming messages are summed (multivariate chain rule). For a fully connected layer with sigmoid units this gives the delta rule: δ = ∂E/∂z; at the output δₖ = (oₖ − tₖ)·oₖ(1 − oₖ) for squared error; at a hidden unit δⱼ = (Σₖ δₖwₖⱼ)·hⱼ(1 − hⱼ); and ∂E/∂wⱼᵢ = δⱼ·aᵢ (delta at the receiving end × activation at the sending end). For a 1-D convolution yᵢ = w₁xᵢ + w₂xᵢ₊₁ the shared weights collect gradients from every position: ∂E/∂w₁ = Σᵢ gᵢxᵢ, ∂E/∂w₂ = Σᵢ gᵢxᵢ₊₁, and the input messages are ∂E/∂xⱼ = w₁gⱼ + w₂gⱼ₋₁ (a “full” convolution with the flipped kernel). Backpropagation is reverse-mode automatic differentiation: one backward pass gives the gradient with respect to all parameters at about the cost of one forward pass, versus one extra forward pass per parameter for finite differences — which are still used to check an implementation (gradient checking). Because messages are multiplied by local derivatives layer after layer, they can shrink (vanishing gradients: sigmoid derivatives are at most 0.25) or grow (exploding gradients) exponentially with depth; ReLU, careful initialisation, batch normalisation and residual connections keep them healthy.',
      why: 'Every deep-learning framework (PyTorch, TensorFlow, JAX) is built on backpropagation. Understanding the messages explains why training stalls (vanishing gradients), why some layers learn faster, and how to write custom layers correctly.',
      problem: 'Compute ∂E/∂w for millions of weights efficiently and exactly.',
      where: 'Training every neural network: MLPs, CNNs, RNNs (as backpropagation through time), transformers; also differentiable physics and optimisation.',
      happens: 'Forward pass (store activations) → loss → backward message 1 at the loss → each module: parameter gradient and input message via local derivatives → sum messages at branches → gradient-descent update → repeat.',
      model: '<b>Blame passed down a chain of command:</b> the final result is off by some amount. The manager at the end works out how much each of their inputs contributed and passes that share of the blame back to each supplier, who does the same with their own suppliers. Everyone learns how much to change from one sweep backwards, instead of re-running the whole factory for every possible tweak.',
      outcomes: ['Draw a computational graph and apply the chain rule along it.', 'Compute forward and backward messages for a module.', 'Carry out a full forward and backward pass with the delta rule and update the weights.', 'Derive gradients for a shared-weight 1-D convolution.', 'Verify gradients numerically.', 'Explain vanishing and exploding gradients and their remedies.']
    },
    B: {
      title: 'Two inputs, two outputs',
      story: 'A tiny network takes (0.05, 0.10) and should output (0.01, 0.99). With its starting weights the forward pass gives hidden activations 0.5933 and 0.5969 and outputs 0.7514 and 0.7729 — the error is 0.2984. The backward pass starts at the outputs: output 1 is far too high, so its delta is (0.7514 − 0.01) × 0.7514 × (1 − 0.7514) = 0.1385. The gradient of the weight from hidden 1 to output 1 is that delta times hidden 1’s activation, 0.0822, so with learning rate 0.5 the weight drops from 0.40 to 0.3589. Hidden units receive blame from both outputs, weighted by the connecting weights; the first-layer weight 0.15 becomes 0.14978. After one step (updating biases too) the error is 0.2805; after 10 000 steps it is about 0.0000024.',
      life: [['⛓️', 'Blame passed down a chain', 'Backward messages.'], ['🧮', 'Chain rule from calculus', 'Local derivatives multiply.'], ['🔁', 'Recipe adjusted after tasting', 'Gradient update.'], ['📉', 'Whispers fading down a long line', 'Vanishing gradients.'], ['🔍', 'Double-checking with a calculator', 'Gradient checking.']],
      tech: [['Forward message', 'Activation a', ''], ['Backward message', '∂E/∂output', ''], ['Delta δ', '∂E/∂z', ''], ['Weight gradient', 'δⱼ · aᵢ', ''], ['Update', 'w − η∂E/∂w', '']],
      map: [['Share of blame', 'Backward message', ''], ['How sensitive a step is', 'Local derivative', ''], ['Blame from several bosses', 'Sum at a branch', ''], ['Fading whisper', 'Vanishing gradient', '']],
      reality: 'Frameworks record the graph during the forward pass (autograd tape) and run reverse-mode differentiation automatically; they store activations, which is why training uses much more memory than inference.'
    },
    C: {
      intro: 'Forward values flow left to right; gradients flow right to left through the same graph.',
      math: `<div class="formula">δₖ = (oₖ − tₖ)·oₖ(1 − oₖ) &nbsp;&nbsp; δⱼ = (Σₖ δₖwₖⱼ)·hⱼ(1 − hⱼ) &nbsp;&nbsp; ∂E/∂wⱼᵢ = δⱼ aᵢ &nbsp;&nbsp; w ← w − η ∂E/∂w</div>
        <div class="formula" style="font-size:1rem">module: ∂E/∂w = ∂E/∂y · ∂y/∂w, &nbsp; ∂E/∂x = ∂E/∂y · ∂y/∂x &nbsp;&nbsp; conv: ∂E/∂w₁ = Σ gᵢxᵢ, ∂E/∂xⱼ = w₁gⱼ + w₂gⱼ₋₁</div>`,
      diagram: {
        w: 1100, h: 200, title: 'Forward and backward passes through modules', desc: 'Inputs pass forward through a linear layer, an activation and a loss; the backward pass sends ∂E/∂(output) messages in reverse, producing parameter gradients at each module, followed by an update.',
        nodes: [['x', 10, 70, 120, 60, 'Input x', 'data', 'slate'], ['lin', 180, 70, 170, 60, 'Linear', 'z = Wx + b', 'blue'], ['act', 400, 70, 160, 60, 'Activation', 'a = σ(z)', 'blue'], ['loss', 610, 70, 170, 60, 'Loss', 'E = ½Σ(t − a)²', 'amber'], ['gW', 180, 150, 170, 46, '∂E/∂W = δ xᵀ', 'parameter gradient', 'red'], ['upd', 840, 70, 240, 60, 'Update', 'W ← W − η∂E/∂W', 'green']],
        edges: [['x', 'lin', 'forward'], ['lin', 'act', ''], ['act', 'loss', ''], ['loss', 'act', '∂E/∂a'], ['act', 'lin', 'δ = ∂E/∂z'], ['lin', 'gW', ''], ['gW', 'upd', ''], ['loss', 'upd', 'E']]
      },
      legend: [['blue', 'Modules'], ['amber', 'Loss'], ['red', 'Gradients'], ['green', 'Update']]
    },
    D: {
      intro: 'Step through the 2-2-2 network: activations appear forward, deltas and weight gradients appear backward, then every weight is updated and the error falls. Then see the gradients of a shared-weight 1-D convolution, a numerical gradient check, and how gradients vanish in a deep sigmoid network but not with ReLU.',
      whatif: 'Change the learning rate: small values decrease the error slowly, larger ones faster — the training curve on the update frame redraws.',
      reality: 'Every number is computed by the backprop engine and matches central finite differences to about 10⁻¹⁰.'
    },
    E: [
      ['Forward pass', 'Compute z and a = σ(z) layer by layer.', 'Activations are needed for the gradients.', 'Store activations', 'x, W, b', 'Outputs, error E', 'Start backward.'],
      ['Output deltas', 'δₖ = (oₖ − tₖ)oₖ(1 − oₖ).', 'How the error changes with each output’s input.', 'Chain rule at the loss', 'o, t', 'δ at output', 'Send back.'],
      ['Hidden deltas', 'δⱼ = (Σ δₖwₖⱼ)hⱼ(1 − hⱼ).', 'Blame for hidden units, summed over paths.', 'Backward message', 'Output δ, weights', 'δ at hidden', 'Gradients.'],
      ['Gradients and update', '∂E/∂wⱼᵢ = δⱼaᵢ; w ← w − η∂E/∂w.', 'Every weight moves downhill.', 'Delta rule', 'δ, a', 'New weights, lower E', 'Repeat.'],
      ['Modules and checks', 'Conv messages; finite-difference check.', 'Custom layers and debugging.', 'Shared weights sum gradients', 'g, x, w', 'dw, dx; error ~10⁻¹⁰', 'Go deeper.'],
      ['Vanishing gradients', 'Message size per layer in deep nets.', 'Why deep sigmoid nets train slowly.', 'σ′ ≤ 0.25 per layer', 'Depth, activation', '|δ| per layer', 'Use ReLU, init, BN, residuals.']
    ],
    F: [
      { term: 'Computational graph', alias: ['computational graph', 'compute graph', 'autograd', 'automatic differentiation', 'reverse mode'], def: 'Graph of elementary operations from inputs to the loss.', purpose: 'Organises forward values and backward gradients.', how: 'Topological order forward, reverse order backward.', example: 'x → Wx + b → σ → loss.', related: 'Chain rule', deep: '<p>Backprop is reverse-mode automatic differentiation: cost ≈ one forward pass for all gradients.</p>' },
      { term: 'Backward message', alias: ['backward message', 'upstream gradient', 'error signal', 'forward message'], def: '∂E/∂(output) received by a module from the module after it.', purpose: 'Lets each module compute its gradients locally.', how: 'Multiply by the local derivative, pass ∂E/∂(input) back.', example: 'gᵢ = ∂E/∂yᵢ for the conv module.', related: 'Delta', deep: '<p>A module needs only its input, its parameters and the incoming message.</p>' },
      { term: 'Delta (δ)', alias: ['delta', 'delta rule', 'error term', 'dE/dz'], def: '∂E/∂z for a unit’s pre-activation.', purpose: 'Compact form of backprop for dense layers.', how: 'Output: (o − t)σ′; hidden: (Σδw)σ′.', example: 'δ₀ = 0.1385.', related: 'Weight gradient', deep: '<p>With softmax + cross-entropy the output delta simplifies to o − t.</p>' },
      { term: 'Chain rule', alias: ['chain rule', 'multivariate chain rule', 'local derivative'], def: '∂E/∂x = Σ ∂E/∂y · ∂y/∂x over all paths.', purpose: 'Combines local derivatives into global gradients.', how: 'Multiply along a path, sum over paths.', example: 'Hidden unit gets blame from both outputs.', related: 'Jacobian', deep: '<p>For vectors the local derivative is a Jacobian; backprop multiplies by its transpose.</p>' },
      { term: 'Gradient checking', alias: ['gradient check', 'gradient checking', 'finite differences', 'numerical gradient'], def: 'Compare backprop gradients with (E(w + h) − E(w − h)) / 2h.', purpose: 'Debug implementations.', how: 'Relative error ≈ 10⁻⁷ or smaller is good.', example: 'Agreement to ~10⁻¹¹ here.', related: 'Testing', deep: '<p>Too slow for training (two passes per parameter) but ideal for unit tests.</p>' },
      { term: 'Vanishing and exploding gradients', alias: ['vanishing gradient', 'vanishing gradients', 'exploding gradient', 'exploding gradients'], def: 'Gradients shrink or grow exponentially with depth as local derivatives multiply.', purpose: 'Explains training difficulty of deep nets.', how: 'σ′ ≤ 0.25 shrinks messages; large weights grow them.', example: 'Sigmoid layer-1 |δ| about 10⁵ times smaller than layer 10.', related: 'ReLU, BN, ResNet', deep: '<p>Remedies: ReLU, Xavier/He initialisation, batch normalisation, residual connections, gradient clipping, LSTM gates.</p>' },
      { term: 'Weight sharing gradient', alias: ['weight sharing', 'shared weights', 'convolution gradient', 'conv backward'], def: 'A weight used at many positions accumulates the sum of their gradients.', purpose: 'Backprop for convolutions and RNNs.', how: '∂E/∂w₁ = Σᵢ gᵢxᵢ.', example: 'dw₁ = −0.7 in the conv frame.', related: 'BPTT', deep: '<p>The input gradient of a convolution is a full convolution of the messages with the flipped kernel.</p>' }
    ],
    G: function () {
      const B = VCS.backprop, r = B.backward(B.NET, B.X, B.T), N1 = B.step(B.NET), c = B.conv1d(), tr = B.train(10000);
      return {
        intro: 'x = (0.05, 0.10), t = (0.01, 0.99); W¹ = [[0.15, 0.20], [0.25, 0.30]], b¹ = 0.35; W² = [[0.40, 0.45], [0.50, 0.55]], b² = 0.60; sigmoid units; E = Σ½(t − o)²; η = 0.5.',
        steps: [
          ['Forward pass', `<div class="calc">z₁ = 0.15·0.05 + 0.20·0.10 + 0.35 = ${n4(r.z[1][0])} → h₁ = σ(z₁) = ${n6(r.a[1][0])}\nh₂ = ${n6(r.a[1][1])}\no₁ = ${n6(r.a[2][0])}, o₂ = ${n6(r.a[2][1])}\nE = ½(0.01 − o₁)² + ½(0.99 − o₂)² = ${r.E.toFixed(9)}</div>`],
          ['Output deltas', `<div class="calc">δ₁ = (o₁ − t₁)·o₁(1 − o₁) = ${n6(r.d[1][0])}\nδ₂ = ${n6(r.d[1][1])}\n∂E/∂w(h₁→o₁) = δ₁·h₁ = ${r.gW[1][0][0].toFixed(9)}</div>`],
          ['Hidden deltas', `<div class="calc">δh₁ = (δ₁·0.40 + δ₂·0.50)·h₁(1 − h₁) = ${r.d[0][0].toFixed(9)}\n∂E/∂w(x₁→h₁) = δh₁·x₁ = ${r.gW[0][0][0].toFixed(9)}</div>`],
          ['Update (η = 0.5)', `<div class="calc">w(h₁→o₁): 0.40 → ${N1.W[1][0][0].toFixed(8)}\nw(x₁→h₁): 0.15 → ${N1.W[0][0][0].toFixed(9)}\nE: ${r.E.toFixed(6)} → ${B.backward(N1, B.X, B.T).E.toFixed(6)} after 1 step; ${tr.E[10000].toExponential(2)} after 10 000</div>`],
          ['Gradient check and 1-D conv module', `<div class="calc">finite difference ∂E/∂w(x₁→h₁) = ${B.gradCheck(0, 0, 0).toFixed(9)} (backprop ${r.gW[0][0][0].toFixed(9)})\nconv x = (${c.x.join(', ')}), w = (${c.w.join(', ')}): y = (${c.y.join(', ')})\nmessages g = (${c.g.join(', ')}) → ∂E/∂w = (${c.dw.map(v => +v.toFixed(6)).join(', ')}), ∂E/∂x = (${c.dx.map(v => +v.toFixed(6)).join(', ')})</div>`]
        ],
        result: `<p>One backward pass gives all 12 gradients; one update lowers the error from ${r.E.toFixed(4)} to ${B.backward(N1, B.X, B.T).E.toFixed(4)}.</p>`,
        interpret: 'Weights into an output with a big error and from a strongly active hidden unit change most: gradient = delta × activation.',
        tryit: ['Output o = 0.8, target 1, sigmoid unit, incoming activation 0.5. ∂E/∂w?', '<div class="calc">δ = (0.8 − 1)·0.8·0.2 = −0.032; ∂E/∂w = −0.032 × 0.5 = <span class="hl">−0.016</span></div>']
      };
    },
    H: {
      tables: [
        { title: 'Local derivatives of common modules', head: ['Module', 'Forward', 'Backward (∂E/∂input)', 'Parameter gradient'], rows: [['Linear', 'y = Wx + b', 'Wᵀg', '∂E/∂W = g xᵀ, ∂E/∂b = g'], ['Sigmoid', 'a = σ(z)', 'g · a(1 − a)', '—'], ['tanh', 'a = tanh z', 'g · (1 − a²)', '—'], ['ReLU', 'a = max(0, z)', 'g if z > 0 else 0', '—'], ['Squared error', '½(t − o)²', 'o − t', '—'], ['1-D conv (w₁, w₂)', 'yᵢ = w₁xᵢ + w₂xᵢ₊₁', 'w₁gⱼ + w₂gⱼ₋₁', 'Σgᵢxᵢ, Σgᵢxᵢ₊₁']] },
        { title: 'Ways to get gradients', head: ['Method', 'Cost for P parameters', 'Exact?', 'Use'], rows: [['Finite differences', '2P forward passes', 'Approximate', 'Gradient checks'], ['Symbolic differentiation', 'Expression swell', 'Exact', 'Small formulas'], ['Backpropagation (reverse mode)', '≈ 1 forward + 1 backward', 'Exact (to rounding)', 'Training'], ['Forward-mode AD', 'P forward passes', 'Exact', 'Few inputs, many outputs']] }
      ],
      choose: { options: ['Backprop', 'Finite differences', 'Both'], questions: [['Training a network with a million weights', [3, 0, 0], [1, 0, 0], 'Efficient.'], ['Testing a new custom layer', [1, 1, 3], [0, 0, 1], 'Compare them.'], ['Black-box simulator with no derivatives', [0, 3, 0], [0, 1, 0], 'Only values available.']] }
    },
    I: {
      adv: [['All gradients in one pass', 'Cost ≈ forward pass.'], ['Modular', 'Each layer needs only local rules.'], ['Exact', 'Not an approximation.'], ['Automatic in frameworks', 'Autograd.']],
      dis: [['Memory for activations', 'Must store the forward pass.'], ['Vanishing / exploding gradients', 'Deep or recurrent nets.'], ['Needs differentiable modules', 'Discrete steps need tricks.']],
      lim: [['Local minima and saddle points', 'Gradient only gives direction.'], ['Sequential in depth', 'Layers wait for each other.'], ['Biological plausibility', 'Brains probably do not do it exactly.']],
      apps: [['Training any neural network', ''], ['Custom layers', ''], ['Differentiable programming', ''], ['Sensitivity analysis of models', '']]
    },
    J: {
      defs: [['Backpropagation', `Efficient computation of ${kw('∂E/∂w')} for all weights by applying the ${kw('chain rule')} backwards through the network.`], ['Delta', `${kw('∂E/∂z')} of a unit; weight gradient = ${kw('δ × incoming activation')}.`], ['Vanishing gradient', `Gradients ${kw('shrink exponentially')} through many layers because local derivatives are small.`]],
      two: [['Why is backpropagation cheaper than finite differences?', `<p>One ${kw('backward pass')} gives every gradient; finite differences need ${kw('two forward passes per parameter')}.</p>`], ['What happens at a node that feeds two modules?', `<p>Its backward messages are ${kw('summed')}.</p>`], ['Why does a sigmoid network suffer from vanishing gradients?', `<p>σ′(z) ≤ ${kw('0.25')}, so messages shrink at every layer.</p>`]],
      five: [['For a 1-D conv module yᵢ = w₁xᵢ + w₂xᵢ₊₁, derive ∂E/∂w₁, ∂E/∂w₂ and ∂E/∂xⱼ in terms of the backward messages gᵢ = ∂E/∂yᵢ.', '<p>∂E/∂w₁ = Σᵢ gᵢxᵢ; ∂E/∂w₂ = Σᵢ gᵢxᵢ₊₁; ∂E/∂xⱼ = w₁gⱼ + w₂gⱼ₋₁ (terms outside the range are 0).</p>'], ['Explain how gradient checking works and when to use it.', '<p>Perturb one weight by ±h, compute (E₊ − E₋)/2h, compare with backprop by relative error; use on small networks when implementing layers.</p>']],
      ten: [['For the 2-2-2 sigmoid network with the given weights, perform one forward pass, compute all output and hidden deltas, the gradients of w(h₁→o₁) and w(x₁→h₁), and their updated values with η = 0.5.', '<p>h = (0.593270, 0.596884), o = (0.751365, 0.772928), E = 0.298371; δo₁ = 0.138499, ∂E/∂w₅ = 0.082167 → 0.358916; δh₁ = 0.008771, ∂E/∂w₁ = 0.000439 → 0.149781.</p>']],
      numerical: [['Sigmoid output 0.6, target 1, squared error. δ?', '<div class="calc">(0.6 − 1)·0.6·0.4 = <span class="hl">−0.096</span></div>'], ['Ten sigmoid layers, each multiplying the gradient by at most 0.25. Largest factor?', '<div class="calc">0.25¹⁰ ≈ <span class="hl">9.5 × 10⁻⁷</span></div>']],
      marks: '<ul class="mb-0"><li>Forward pass: 3.</li><li>Deltas: 4.</li><li>Gradients and updates: 3.</li></ul>',
      keywords: ['chain rule', 'computational graph', 'forward pass', 'backward message', 'delta', 'local derivative', 'weight sharing', 'gradient check', 'vanishing gradient', 'learning rate']
    },
    K: [
      { t: 'mcq', q: 'The gradient of a weight from unit i to unit j is…', o: ['δᵢ · aⱼ', 'δⱼ · aᵢ', 'aᵢ · aⱼ', 'δⱼ / aᵢ'], a: 1, why: 'Delta at the receiving end × activation at the sending end.', no: ['Reversed.', null, 'No delta.', 'No.'] },
      { t: 'tf', q: 'True or false: a value used by two later modules receives the sum of their backward messages.', a: true, why: 'Multivariate chain rule.' },
      { t: 'fill', q: 'The derivative of the sigmoid in terms of its output a is a(1 − ____).', a: ['a'], why: 'σ′ = σ(1 − σ).' },
      { t: 'num', q: 'Sigmoid output 0.75, target 0, squared error ½(t − o)². Output δ (3 d.p.)?', a: 0.141, tol: 0.001, why: '0.75 × 0.75 × 0.25.' },
      { t: 'mcq', q: 'Backpropagation computes all P gradients at a cost of about…', o: ['P forward passes', '2P forward passes', 'One forward plus one backward pass', 'P² operations'], a: 2, why: 'Reverse mode.', no: ['Forward mode.', 'Finite differences.', null, 'No.'] },
      { t: 'scn', q: 'Your custom layer trains badly. What do you check first?', o: ['Increase depth', 'Compare its gradients with finite differences', 'Use a larger learning rate', 'Add dropout'], a: 1, why: 'Gradient check.', no: ['No.', null, 'May hide bugs.', 'Unrelated.'] },
      { t: 'order', q: 'Order one training step.', o: ['Forward pass storing activations', 'Compute the loss', 'Backward pass: deltas and gradients', 'Update weights w ← w − η∂E/∂w'], why: 'Procedure.' },
      { t: 'match', q: 'Match module to backward rule.', o: [['ReLU', 'pass g where z > 0'], ['Sigmoid', 'g · a(1 − a)'], ['Linear y = Wx', 'Wᵀg'], ['Squared error', 'o − t']], why: 'Local derivatives.' },
      { t: 'num', q: 'Conv yᵢ = w₁xᵢ + w₂xᵢ₊₁ with x = (1, 2, 3), messages g = (1, −1). ∂E/∂w₁?', a: -1, tol: 0, why: '1·1 + (−1)·2.' },
      { t: 'tf', q: 'True or false: ReLU units never pass any gradient.', a: false, why: 'They pass it unchanged where z > 0.' },
      { t: 'mcq', q: 'Which does NOT help with vanishing gradients?', o: ['ReLU activations', 'Residual connections', 'More sigmoid layers', 'He initialisation'], a: 2, why: 'Makes it worse.', no: ['Helps.', 'Helps.', null, 'Helps.'] }
    ],
    L: { scenario: 'Explain how a neural network computes the gradient of its error with respect to every weight.', model: '<p>“The network is a <b>computational graph</b> of modules. In the <b>forward pass</b> each module computes its output and stores its activations. The <b>backward pass</b> starts at the loss: each module receives a <b>backward message</b> ∂E/∂(its output), multiplies by its <b>local derivative</b> — the <b>chain rule</b> — to get the gradient of its own parameters and the message for the module before it; messages from several branches are <b>summed</b>. For sigmoid layers this is the <b>delta rule</b>: δ = (o − t)σ′ at the output, (Σδw)σ′ in hidden layers, gradient = δ × incoming activation. One backward pass costs about as much as the forward pass. Because local derivatives multiply, gradients can <b>vanish</b> in deep sigmoid nets, which ReLU, good initialisation and residual connections avoid.”</p>', checklist: ['Computational graph', 'Forward pass stores activations', 'Backward messages', 'Chain rule / local derivative', 'Delta rule', 'Summing at branches', 'Vanishing gradients'] },
    M: {
      myths: [['Backprop is a separate learning algorithm from gradient descent.', 'It only computes gradients; gradient descent uses them.', ''], ['Each weight needs its own backward pass.', 'One pass gives all gradients.', ''], ['Gradients of shared weights are averaged.', 'They are summed over positions.', ''], ['Deep sigmoid networks train as easily as shallow ones.', 'Gradients vanish with depth.', ''], ['Finite differences are good enough for training.', 'Far too slow; use them only to check.', '']],
      sheet: { def: 'Chain rule applied backwards through the network.', flow: 'forward (store) → loss → δ output → δ hidden → ∂E/∂w = δa → update', points: ['δₖ = (o − t)o(1 − o).', 'δⱼ = (Σδₖwₖⱼ)h(1 − h).', '∂E/∂w = δ × incoming activation.', 'Branches sum; shared weights sum.', 'σ′ ≤ 0.25 → vanishing.'], keywords: ['chain rule', 'delta', 'message', 'gradient check', 'vanishing'], formula: '∂E/∂wⱼᵢ = δⱼ aᵢ' }
    }
  });
})();
