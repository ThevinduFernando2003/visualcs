/* VisualCS content — the perceptron and the least-mean-square (LMS, Widrow–Hoff, delta) rule: Rosenblatt's error-correction update on thresholded output, the perceptron convergence theorem for linearly separable data, why XOR fails and how a hidden layer fixes it, the linear adaptive filter, steepest descent on a cost function, deriving LMS from the instantaneous squared error, and its features (simple, robust, slow) (sections A–M). Simulation: js/viz/perceptron-lms.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('perceptron-lms', {
    tagline: 'The <b>perceptron</b> corrects its weights only when its thresholded answer is wrong, and stops once the data are separated. If the data are not linearly separable (<b>XOR</b>), it never stops. The <b>LMS</b> (Widrow–Hoff, delta) rule uses the raw linear output instead, and takes a small gradient step on every example to reduce the squared error.',
    A: {
      what: '<p>A single neuron computes v = w·x (with a bias input x₀ = +1) and, in Rosenblatt’s <b>perceptron</b>, outputs y = 1 if v ≥ 0, else 0. The <b>perceptron learning rule</b> is error correction: w ← w + η (t − y) x. If the answer is right, nothing changes. If it is wrong, the weight vector is pushed towards (or away from) x. The <b>perceptron convergence theorem</b> says that if the classes are <b>linearly separable</b>, this reaches a separating line in a finite number of updates. For XOR no line exists, so the weights cycle for ever. A single perceptron cannot learn XOR, and stacking hand-wired perceptrons only works with a learning rule for hidden layers, which is backpropagation.</p><p>The <b>least-mean-square</b> (LMS) algorithm of Widrow and Hoff, also called the <b>delta rule</b> or Adaline, removes the threshold from learning. The neuron is a <b>linear adaptive filter</b> with two processes: <b>filtering</b> computes y = w·x and the error e = d − y; <b>adaptation</b> adjusts w. Learning is <b>unconstrained optimisation</b> of a cost E(w). <b>Steepest descent</b> moves against the gradient, w(n+1) = w(n) − η ∇E, and a first-order Taylor expansion shows E decreases for small positive η. LMS uses the <b>instantaneous</b> cost E = ½ e²(n). Its gradient is −e(n) x(n), so</p><p class="formula">w(n+1) = w(n) + η e(n) x(n).</p><p>LMS is <b>computationally simple</b> (linear in the number of weights, a few lines of code), <b>robust</b> (model-independent, especially for small η) and <b>slow to converge</b> (sensitive to how the inputs are spread). Applied to a multilayer network through the chain rule, the same delta idea becomes backpropagation.</p>',
      why: 'These two rules are where neural-network learning began. The perceptron shows what one linear unit can and cannot represent, and LMS is gradient descent in its simplest form: the same update, scaled up, trains every deep network.',
      problem: 'Learn weights for a linear unit from labelled examples, one example at a time.',
      where: 'Adaptive filters (echo cancellation, channel equalisation, noise cancelling), online linear classifiers, the output layer of larger networks, and as the base case of backpropagation.',
      happens: 'Present x → compute v = w·x → (perceptron: threshold and compare) / (LMS: error d − v) → update w by η × error × x → next example → repeat for epochs.',
      model: '<b>Adjusting a shower:</b> the perceptron only turns the tap when the water is clearly the wrong temperature, by a fixed amount. LMS turns it a little every second, in proportion to how far the temperature is from what you want.',
      outcomes: ['Apply the perceptron rule step by step.', 'State the convergence theorem and why XOR fails.', 'Derive LMS from steepest descent on ½e².', 'Contrast perceptron and LMS updates.', 'Explain the effect of the learning rate.', 'List LMS features.']
    },
    B: {
      title: 'Cancelling the hum on a phone line',
      story: 'A call-centre line picked up a 50 Hz hum from nearby power cables. An engineer added an adaptive filter. A reference microphone near the cables gave the input x(n). The filter’s output y(n) = w·x(n) was subtracted from the line signal d(n), and whatever was left, e(n), was what callers heard. After every sample the filter applied the LMS update w ← w + η e x. Within a fraction of a second the weights matched the hum, and e(n) became just the voice. When the building’s air conditioning switched on and the hum changed, the filter followed it, because LMS never stops adapting. Earlier, a junior engineer had tried a perceptron-style rule that only updated when the error crossed a threshold. That version left a faint residual hum, because small errors never triggered a correction.',
      life: [['🚿', 'Shower tap', 'Small continuous corrections.'], ['🎯', 'Adjust aim after a miss', 'Perceptron.'], ['📉', 'Walking downhill in fog', 'Steepest descent.'], ['❎', 'Two light switches for one bulb', 'XOR.'], ['🎚️', 'Volume knob step size', 'Learning rate.']],
      tech: [['Echo cancellers', 'LMS / NLMS filters', ''], ['Channel equalisers', 'Adaptive filters in modems', ''], ['Online linear classifiers', 'Perceptron, passive-aggressive', ''], ['Deep learning', 'SGD = delta rule + chain rule', '']],
      map: [['Tap adjustment', 'Weight update', ''], ['Temperature error', 'e = d − y', ''], ['Turn size', 'η', ''], ['Clearly wrong / always', 'Perceptron / LMS', ''], ['Two-switch bulb', 'XOR', '']],
      reality: 'Practical filters use normalised LMS, which divides the step by ‖x‖², so the speed does not depend on the input power.'
    },
    C: {
      intro: 'The two updates and the steepest-descent argument.',
      math: `<div class="formula">perceptron: y = 1[w·x ≥ 0], &nbsp; w ← w + η (t − y) x &nbsp;·&nbsp; LMS: y = w·x, &nbsp; e = d − y, &nbsp; w ← w + η e x</div>
        <div class="formula">steepest descent: w(n+1) = w(n) − η ∇E(w) &nbsp;·&nbsp; E(w(n+1)) ≈ E(w(n)) − η ‖∇E‖² &lt; E(w(n))</div>
        <div class="formula">LMS cost E = ½ e²(n) &nbsp;⇒&nbsp; ∂E/∂w = e(n) · ∂e/∂w = −e(n) x(n)</div>`,
      diagram: {
        w: 1100, h: 200, title: 'Linear adaptive filter', desc: 'Filtering computes y and e; adaptation updates w.',
        nodes: [['x', 10, 70, 150, 60, 'Inputs x(n)', '+1, x₁, x₂', 'blue'], ['w', 200, 70, 170, 60, 'Weights w', 'Σ wᵢ xᵢ', 'purple'], ['y', 410, 70, 150, 60, 'Output y(n)', 'linear (LMS)', 'purple'], ['th', 410, 150, 150, 44, 'Threshold', 'perceptron only', 'amber'], ['e', 600, 70, 170, 60, 'Error e = d − y', 'desired d(n)', 'red'], ['u', 810, 70, 180, 60, 'Update', 'w += η e x', 'green']],
        edges: [['x', 'w', ''], ['w', 'y', ''], ['y', 'th', ''], ['y', 'e', ''], ['e', 'u', ''], ['u', 'w', 'adapt']]
      },
      legend: [['purple', 'Filtering'], ['green', 'Adaptation'], ['amber', 'Perceptron output']]
    },
    D: {
      intro: 'Pick a logic gate and a rule. Watch each example update the weights and move the decision line, epoch by epoch, with the number of mistakes or the mean squared error plotted underneath. XOR never settles.',
      whatif: 'Switch to XOR with the perceptron rule. Does the number of mistakes ever reach zero? Now try LMS on XOR: what does the squared error converge to, and what line does it settle on?',
      reality: 'Real data are rarely perfectly separable, so the plain perceptron is replaced by averaged or margin-based versions. LMS-style stochastic gradient descent is used everywhere.'
    },
    E: [
      ['Neuron & threshold', 'v = w·x, y = 1[v ≥ 0].', 'Model.', 'bias x₀ = 1', 'x, w', 'y', 'Learn.'],
      ['Perceptron update', 'Only on mistakes.', 'Error correction.', 'w += η(t − y)x', 'Wrong example', 'New w', 'Converge?'],
      ['Convergence & XOR', 'Separable → stops.', 'Limits.', 'XOR cycles', 'Data', 'Line or none', 'Gradient view.'],
      ['Steepest descent', '−η∇E.', 'Optimisation.', 'Taylor: E drops', 'Cost', 'Direction', 'LMS.'],
      ['LMS / delta rule', 'Instantaneous ½e².', 'Every example.', 'w += η e x', 'Linear output', 'Smaller error', 'Compare.'],
      ['Features & learning rate', 'Simple, robust, slow.', 'Trade-offs.', 'η too big → diverge', 'η', 'Speed vs stability', 'Done.']
    ],
    F: [
      { term: 'Perceptron', alias: ['perceptron', 'rosenblatt', 'threshold unit', 'linear threshold', 'single layer perceptron'], def: 'A linear unit with a hard threshold output.', purpose: 'Binary classification by a hyperplane.', how: 'y = 1[w·x ≥ 0].', example: 'AND gate with w = (−0.2, 0.2, 0.1).', related: 'LMS', deep: '<p>Rosenblatt (1958) built it in hardware as the Mark I Perceptron.</p>' },
      { term: 'Perceptron learning rule', alias: ['perceptron rule', 'error correction', 'perceptron update'], def: 'w ← w + η (t − y) x.', purpose: 'Fix mistakes.', how: 'No change when correct.', example: 'Missed positive: add η x.', related: 'Convergence theorem', deep: '<p>The update is a subgradient step on the perceptron criterion Σ −t·v over mistakes.</p>' },
      { term: 'Convergence theorem', alias: ['perceptron convergence theorem', 'linearly separable', 'linear separability', 'novikoff'], def: 'For separable data the perceptron makes a finite number of mistakes (at most (R/γ)²).', purpose: 'Guarantee.', how: 'R = max ‖x‖, γ = margin.', example: 'AND converges in 4 epochs at η = 0.1.', related: 'XOR', deep: '<p>Novikoff (1962) gave the (R/γ)² bound.</p>' },
      { term: 'XOR problem', alias: ['xor', 'exclusive or', 'not linearly separable', 'minsky papert'], def: 'XOR’s positive points (0,1), (1,0) cannot be split from (0,0), (1,1) by one line.', purpose: 'Shows single-layer limits.', how: 'Needs a hidden layer.', example: 'Perceptron accuracy stuck at 50%.', related: 'Backpropagation', deep: '<p>Minsky & Papert (1969) popularised the limitation.</p>' },
      { term: 'Steepest descent', alias: ['steepest descent', 'gradient descent', 'unconstrained optimization', 'cost function', 'taylor expansion'], def: 'w(n+1) = w(n) − η ∇E(w(n)).', purpose: 'Minimise a differentiable cost.', how: 'Move against the gradient.', example: 'First-order Taylor shows E decreases for small η.', related: 'LMS', deep: '<p>Too large an η overshoots and diverges.</p>' },
      { term: 'LMS (delta rule)', alias: ['lms', 'least mean square', 'least mean squares', 'widrow hoff', 'delta rule', 'adaline', 'adaptive filter', 'linear adaptive filter'], def: 'w(n+1) = w(n) + η e(n) x(n) with e = d − w·x.', purpose: 'Online linear regression / filtering.', how: 'Gradient of instantaneous ½e².', example: 'AND with ±1 targets → w ≈ (−1.5, 1.08, 1.02).', related: 'Backpropagation', deep: '<p>Normalised LMS uses η/‖x‖² for input-power independence.</p>' },
      { term: 'Learning rate', alias: ['learning rate', 'eta', 'step size'], def: 'The step size η.', purpose: 'Speed vs stability.', how: 'Small: slow but stable; large: fast or divergent.', example: 'LMS on unit inputs diverges for η above about 2/λ_max.', related: 'Steepest descent', deep: '<p>For LMS, stability needs 0 &lt; η &lt; 2/λ_max of the input correlation matrix.</p>' }
    ],
    G: function () {
      const A = VCS.aml, P = A.trainNeuron(A.GATES.AND, { eta: 0.1 }), X = A.trainNeuron(A.GATES.XOR, { eta: 0.1, epochs: 20 }), L = A.trainNeuron(A.GATES.AND, { rule: 'lms', eta: 0.1, epochs: 50 });
      const s = P.steps.slice(0, 4);
      return {
        intro: 'Perceptron on AND with η = 0.1 from w = (0, 0, 0) (bias, w₁, w₂); then XOR; then LMS on AND with targets ±1.',
        steps: [
          ['Epoch 1, example by example', `<div class="calc">${s.map(q => `x = (${q.x.join(', ')}), t = ${q.t}: v = ${q.v.toFixed(2)}, y = ${q.y}${q.e ? ` → w = (${q.w.map(v => v.toFixed(1)).join(', ')})` : ' ✓'}`).join('<br>')}</div>`],
          ['Converged', `<div class="calc">mistakes per epoch: ${P.hist.slice(1).map(h => h.errors).join(', ')} → w = (${P.w.map(v => v.toFixed(1)).join(', ')}), accuracy ${P.acc * 100}%</div>`],
          ['Decision line', `<div class="calc">${P.w[1].toFixed(1)} x₁ + ${P.w[2].toFixed(1)} x₂ ${P.w[0].toFixed(1)} ≥ 0 → only (1, 1) is positive</div>`],
          ['XOR', `<div class="calc">mistakes per epoch: ${X.hist.slice(1, 9).map(h => h.errors).join(', ')}, … never 0; final accuracy ${X.acc * 100}%</div>`],
          ['LMS update', '<div class="calc">e = d − w·x; w += η e x for every example, even correctly classified ones</div>'],
          ['LMS on AND', `<div class="calc">after 50 epochs w = (${L.w.map(v => v.toFixed(3)).join(', ')}), MSE ${L.hist[50].mse.toFixed(4)}, accuracy ${L.acc * 100}%</div>`]
        ],
        result: `<p>The perceptron separates AND after ${P.hist.length - 1} epochs and stops changing. On XOR it keeps making mistakes for ever. LMS also separates AND, but it never stops adjusting: it settles where the squared error is smallest (MSE ${L.hist[50].mse.toFixed(2)}), not where the mistakes stop.</p>`,
        interpret: 'LMS minimises a squared error that never reaches zero for ±1 targets with a linear output, so it keeps working on every example. That makes it robust to noise but slower to settle.',
        tryit: ['w = (0.5, −1, 1), x = (1, 2, 1) including bias, d = 1, η = 0.1. LMS new w?', '<div class="calc">y = 0.5 − 2 + 1 = −0.5, e = 1.5 → w = (0.5, −1, 1) + 0.15·(1, 2, 1) = <span class="hl">(0.65, −0.7, 1.15)</span></div>'],
        verify: { andW: P.w.map(v => +v.toFixed(4)), andEpochs: P.hist.length - 1, xorAcc: X.acc, xorConv: X.converged, lmsW: L.w.map(v => +v.toFixed(3)), lmsMSE: +L.hist[50].mse.toFixed(4), lmsAcc: L.acc }
      };
    },
    H: {
      tables: [
        { title: 'Perceptron vs LMS', head: ['', 'Perceptron', 'LMS / delta rule'], rows: [['Output used in learning', 'Thresholded (0/1)', 'Linear v = w·x'], ['When it updates', 'Only on mistakes', 'Every example'], ['Objective', 'Separate the classes', 'Minimise mean squared error'], ['Non-separable data', 'Never converges', 'Converges to the least-squares line'], ['Origin', 'Rosenblatt 1958', 'Widrow & Hoff 1960']] },
        { title: 'LMS features', head: ['Feature', 'Why'], rows: [['Computationally simple', 'O(number of weights) per update'], ['Robust', 'No model of the input statistics needed'], ['Slow convergence', 'Rate depends on the eigenvalue spread of the inputs'], ['Tracks changes', 'Adapts continuously']] }
      ],
      choose: { options: ['Perceptron', 'LMS', 'Multilayer network'], questions: [['Separable two-class data, want zero training mistakes', [3, 1, 1], [1, 0, 0], 'Converges.'], ['Cancel a slowly changing noise signal', [0, 3, 1], [0, 1, 0], 'Adaptive filter.'], ['Learn XOR', [0, 0, 3], [0, 0, 1], 'Needs a hidden layer.']] }
    },
    I: {
      adv: [['Simple', 'A few lines of code.'], ['Online', 'One example at a time.'], ['Guarantee (perceptron)', 'Finite mistakes if separable.'], ['Tracking (LMS)', 'Follows changing signals.']],
      dis: [['Linear only', 'No XOR.'], ['Perceptron oscillates', 'On non-separable data.'], ['LMS slow', 'Sensitive to input scaling.']],
      lim: [['One layer', 'Hidden layers need backprop.'], ['Choice of η', 'Stability vs speed.'], ['No probability output', 'Unlike logistic regression.']],
      apps: [['Echo cancellation', ''], ['Equalisers', ''], ['Online classification', ''], ['Teaching gradient descent', '']]
    },
    J: {
      defs: [['Perceptron rule', `${kw('w ← w + η(t − y)x')}, applied only on ${kw('mistakes')}.`], ['LMS', `${kw('w ← w + η e x')} from the ${kw('instantaneous squared error')}.`], ['Linear separability', `Classes can be split by a ${kw('hyperplane')}.`]],
      two: [['Why can a perceptron not learn XOR?', '<p>No single line separates XOR’s classes.</p>'], ['Difference between perceptron and LMS updates?', '<p>Thresholded vs linear output; mistakes only vs every example.</p>'], ['What does steepest descent guarantee for small η?', '<p>The cost decreases each step (first-order Taylor).</p>']],
      five: [['Derive the LMS update from steepest descent.', '<p>E = ½e², e = d − wᵀx, ∇E = −e x, so w(n+1) = w(n) + η e x.</p>'], ['Train a perceptron on AND for one epoch from w = 0, η = 0.1.', '<p>Updates at (0,0)? no: v = 0 → y = 1 wrong → w = (−0.1, 0, 0); … see worked example.</p>']],
      ten: [['Explain the perceptron and LMS algorithms, their derivations, convergence behaviour and limitations, and how they lead to backpropagation.', '<p>Full answer.</p>']],
      numerical: [['w = (0, 0, 0), x = (1, 0, 0) with bias, t = 0, η = 0.1: perceptron w?', '<div class="calc">v = 0 → y = 1, e = −1 → <span class="hl">(−0.1, 0, 0)</span></div>'], ['LMS: w = (0.2, 0.5), x = (1, 1), d = 1, η = 0.5: new w?', '<div class="calc">e = 0.3 → <span class="hl">(0.35, 0.65)</span></div>'], ['R = 2, margin γ = 0.5: perceptron mistake bound?', '<div class="calc">(R/γ)² = <span class="hl">16</span></div>']],
      marks: '<ul class="mb-0"><li>Perceptron rule & convergence: 3.</li><li>XOR: 2.</li><li>LMS derivation: 3.</li><li>Features: 2.</li></ul>',
      keywords: ['perceptron', 'threshold', 'bias', 'error correction', 'learning rate', 'linearly separable', 'convergence theorem', 'XOR', 'linear adaptive filter', 'filtering process', 'adaptive process', 'steepest descent', 'Taylor expansion', 'LMS', 'Widrow–Hoff', 'delta rule', 'instantaneous cost', 'Adaline']
    },
    K: [
      { t: 'mcq', q: 'The perceptron updates its weights…', o: ['Only when its thresholded output is wrong', 'On every example', 'Only at the end of an epoch', 'Never after initialisation'], a: 0, why: 'Error correction.', no: [null, 'That is LMS.', 'Batch rule.', 'No.'] },
      { t: 'mcq', q: 'LMS is also known as…', o: ['The delta rule (Widrow–Hoff)', 'The Hebbian rule', 'The perceptron convergence rule', 'Backpropagation through time'], a: 0, why: 'Widrow & Hoff 1960.', no: [null, 'Different rule.', 'No.', 'For RNNs.'] },
      { t: 'tf', q: 'True or false: a single perceptron can learn XOR if trained for long enough.', a: false, why: 'Not linearly separable.' },
      { t: 'num', q: 'LMS: w = (0.2, 0.5), x = (1, 1), d = 1, η = 0.5. New first weight?', a: 0.35, tol: 0.001, why: 'e = 0.3; 0.2 + 0.5·0.3.' },
      { t: 'num', q: 'Perceptron mistake bound with R = 2, margin 0.5?', a: 16, tol: 0, why: '(R/γ)².' },
      { t: 'fill', q: 'LMS uses the ____ value of the squared-error cost, ½e²(n).', a: ['instantaneous'], why: 'One sample at a time.' },
      { t: 'mcq', q: 'Which is a feature of LMS?', o: ['Slow to converge and sensitive to input variations', 'Needs matrix inversion', 'Converges in one step', 'Requires a model of the input distribution'], a: 0, why: 'Simple, robust, slow.', no: [null, 'No.', 'No.', 'Model-independent.'] },
      { t: 'order', q: 'Order one LMS iteration.', o: ['Compute output y = w·x', 'Compute error e = d − y', 'Update w ← w + η e x', 'Take the next sample'], why: 'Filter then adapt.' },
      { t: 'match', q: 'Match the term.', o: [['Filtering process', 'Computes output and error'], ['Adaptive process', 'Adjusts the weights'], ['Steepest descent', 'Moves against the gradient'], ['Learning rate', 'Step size η']], why: 'Definitions.' },
      { t: 'scn', q: 'Your LMS filter’s error grows without bound. Most likely cause?', o: ['Learning rate too large', 'Too few inputs', 'Threshold missing', 'Bias input set to 1'], a: 0, why: 'Divergence.', no: [null, 'No.', 'LMS has none.', 'Standard.'] },
      { t: 'mcq', q: 'Learning in a perceptron is…', o: ['Supervised', 'Unsupervised', 'Reinforcement', 'Semi-supervised'], a: 0, why: 'Needs target labels.', no: [null, 'No.', 'No.', 'No.'] }
    ],
    L: { scenario: 'Compare the perceptron and LMS learning rules.', model: '<p>“Both train one linear unit v = w·x online. The <b>perceptron</b> thresholds v and updates only on mistakes, w ← w + η(t − y)x. By the <b>convergence theorem</b> it stops in finitely many steps if the data are linearly separable, but cycles on XOR. <b>LMS</b> (Widrow–Hoff, delta rule) treats the unit as a <b>linear adaptive filter</b>: it computes e = d − y and applies <b>steepest descent</b> to the instantaneous cost ½e². The gradient is −e x, so w ← w + η e x on every example. LMS is simple and robust but slow, and η must be small enough to be stable. Extending the delta rule to hidden layers with the chain rule gives backpropagation, which solves XOR.”</p>', checklist: ['Neuron model', 'Perceptron rule', 'Convergence/XOR', 'Steepest descent', 'LMS derivation', 'Features'] },
    M: {
      myths: [['The perceptron minimises squared error.', 'It only corrects mistakes.', ''], ['LMS stops when all examples are correct.', 'It keeps reducing squared error.', ''], ['Bigger η always learns faster.', 'Too big diverges.', ''], ['Many perceptrons can learn XOR by themselves.', 'Only with a hidden-layer learning rule.', ''], ['LMS needs the input statistics.', 'It is model-independent.', '']],
      sheet: { def: 'Online learning rules for a linear unit.', flow: 'x → v = w·x → (threshold | linear) → error → w += η·error·x', points: ['Perceptron: w += η(t − y)x on mistakes.', 'Converges iff separable.', 'XOR needs a hidden layer.', 'Steepest descent: −η∇E.', 'LMS: w += η e x.', 'Simple, robust, slow.'], keywords: ['perceptron', 'LMS', 'delta rule', 'XOR'], formula: 'w(n+1) = w(n) + η e(n) x(n)' }
    }
  });
})();
