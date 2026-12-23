/* VisualCS content — recurrent neural networks: unrolling over time, backpropagation through time and vanishing gradients, LSTM cells (forget, input, output gates and the cell state), GRUs (update and reset gates), attention over hidden states, and explaining word influence (sections A–M). Simulation: js/viz/rnn-lstm.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const sig = z => 1 / (1 + Math.exp(-z));
  /* Toy 3-D word vectors: [sentiment, intensity, contrast]. */
  const EMB = { the: [0, 0, 0], portion: [0, 0, 0], was: [0, 0, 0], were: [0, 0, 0], generous: [0.8, 0.8, 0], but: [0, 0, 1], taste: [0, 0, 0], bad: [-1, 1, 0], great: [0.9, 0.9, 0], and: [0, 0, 0], french: [0, 0, 0], fries: [0, 0, 0], too: [0, 0.3, 0], salty: [-0.6, 0.6, 0], oily: [-0.5, 0.5, 0], service: [0, 0, 0], slow: [-0.5, 0.5, 0] };
  const tok = s => s.toLowerCase().replace(/[^a-z ]/g, '').split(' ').filter(Boolean);
  const S1 = 'The portion was generous, but the taste was bad', S2 = 'The taste was bad, but the portion was generous', S3 = 'The French fries were too salty and oily';
  /** Vanilla RNN with a scalar state: hₜ = tanh(w_x·sₜ + w_h·hₜ₋₁). */
  function rnn(ws, wx = 1.5, wh = 0.8, over = {}) { let h = 0; return ws.map((w, t) => { const s = t in over ? over[t] : EMB[w][0]; h = Math.tanh(wx * s + wh * h); return { w, h }; }); }
  /** GRU: z = σ(4i + 3c − 2) update, r = σ(−4c + 2) reset, h̃ = tanh(2s + 0.8·r·h), h = (1 − z)h + z·h̃. */
  function gru(ws, over = {}, drop = -1) { let h = 0; return ws.map((w, t) => { if (t === drop) return { w, z: 0, r: 0, ht: h, h, dropped: true }; const e = EMB[w], s = t in over ? over[t] : e[0], z = sig(4 * e[1] + 3 * e[2] - 2), r = sig(-4 * e[2] + 2), ht = Math.tanh(2 * s + 0.8 * r * h); h = (1 - z) * h + z * ht; return { w, z, r, ht, h }; }); }
  /** LSTM: f = σ(5 − 6c), i = σ(4·intensity − 2), g = tanh(2s), o = σ(2); c = f·c + i·g, h = o·tanh(c). */
  function lstm(ws, over = {}) { let h = 0, c = 0; return ws.map((w, t) => { const e = EMB[w], s = t in over ? over[t] : e[0], f = sig(5 - 6 * e[2]), i = sig(4 * e[1] - 2), g = Math.tanh(2 * s), o = sig(2); c = f * c + i * g; h = o * Math.tanh(c); return { w, f, i, g, o, c, h }; }); }
  const bag = ws => ws.reduce((a, w) => a + EMB[w][0], 0) / ws.length;
  /** How strongly the first word still affects the state after T steps: ∂h_T/∂s₁ by central differences. */
  function memory(model, T = 30, eps = 1e-4) {
    const ws = ['bad', ...Array(T).fill('the')], f = model === 'rnn' ? (o) => rnn(ws, 1.5, 0.8, o) : model === 'gru' ? o => gru(ws, o) : o => lstm(ws, o);
    const up = f({ 0: -1 + eps }), dn = f({ 0: -1 - eps }); return up.map((x, t) => Math.abs((x.h - dn[t].h) / (2 * eps)));
  }
  /** Attention over GRU states: scores eₜ = 4|hₜ|, weights softmax(e), context Σ αₜhₜ. */
  function attention(ws) { const st = gru(ws), e = st.map(s => 4 * Math.abs(s.h)), m = Math.max(...e), ex = e.map(v => Math.exp(v - m)), Z = ex.reduce((a, b) => a + b, 0), a = ex.map(v => v / Z); return { st, e, a, ctx: st.reduce((q, s, t) => q + a[t] * s.h, 0) }; }
  const pPos = h => sig(4 * h);
  /** Occlusion: remove each word (skip its update) and measure the change in P(positive). */
  function occlusion(ws) { const base = pPos(gru(ws).slice(-1)[0].h); return ws.map((w, t) => ({ w, d: base - pPos(gru(ws, {}, t).slice(-1)[0].h) })); }
  VCS.rnn = { sig, EMB, tok, S1, S2, S3, rnn, gru, lstm, bag, memory, attention, pPos, occlusion };

  VCS.defineTopic('rnn-lstm', {
    tagline: 'Text, speech and sensor streams are <b>sequences</b>: meaning depends on order. A <b>recurrent network</b> reads one step at a time and carries a <b>hidden state</b>, but its gradients fade over long gaps. <b>LSTMs</b> and <b>GRUs</b> add <b>gates</b> that decide what to keep, forget and output, and <b>attention</b> lets the classifier look back at every step.',
    A: {
      what: 'A recurrent neural network (RNN) processes a sequence x₁ … x_T with the same weights at every step: hₜ = tanh(W_x xₜ + W_h hₜ₋₁ + b), and an output yₜ = g(W_y hₜ) at each step (sequence labelling) or only at the end (sequence classification, e.g. sentiment). Unrolled in time it is a very deep network with shared weights, trained by backpropagation through time (BPTT): gradients of the loss at step T flow back through every ∂hₜ/∂hₜ₋₁ = diag(1 − hₜ²)·W_h, a product of T factors, so they vanish (or explode) exponentially and plain RNNs struggle to learn dependencies more than ~10 steps apart; truncated BPTT and gradient clipping help with explosion only. The Long Short-Term Memory (LSTM) cell adds a cell state cₜ updated additively: forget gate fₜ = σ(W_f[hₜ₋₁, xₜ] + b_f), input gate iₜ = σ(…), candidate gₜ = tanh(…), cₜ = fₜ⊙cₜ₋₁ + iₜ⊙gₜ, output gate oₜ = σ(…), hₜ = oₜ⊙tanh(cₜ). Because ∂cₜ/∂cₜ₋₁ = fₜ, information and gradients can travel many steps when the forget gate stays near 1 (the “constant error carousel”). The Gated Recurrent Unit (GRU) merges cell and hidden state with two gates: update gate zₜ = σ(…) decides how much new information replaces the old, reset gate rₜ = σ(…) decides how much of the past is used to form the candidate h̃ₜ = tanh(W xₜ + U(rₜ⊙hₜ₋₁)), and hₜ = (1 − zₜ)⊙hₜ₋₁ + zₜ⊙h̃ₜ (some texts swap the roles of z and 1 − z). Unlike a bag-of-vectors model, which averages word vectors and ignores order, recurrent models know that “good, but bad” and “bad, but good” differ. Bidirectional RNNs read the sequence both ways; stacked RNNs add depth. Attention computes a score eₜ for every hidden state, normalises the scores with softmax into weights αₜ and feeds the weighted context Σαₜhₜ to the classifier, so the decision can draw directly on any step rather than only the last state; the weights also show which words mattered. Word influence can be measured by attention weights, by gradient × input, or by occlusion (remove a word and see how the prediction changes). Word embeddings feeding the RNN can be frozen (general-purpose, e.g. trained on Wikipedia) or fine-tuned on the task, which adapts them to domain-specific sentiment at the risk of overfitting small datasets.',
      why: 'Language, speech, music, time series and DNA are sequential. Gated RNNs powered machine translation, speech recognition and text classification before transformers, and they remain efficient for streaming and on-device sequence tasks; attention itself began as an add-on to RNNs.',
      problem: 'Model sequences where meaning depends on order and on events many steps apart.',
      where: 'Sentiment analysis, language modelling, speech recognition, handwriting, time-series forecasting, anomaly detection on sensor streams, sequence tagging (named entities).',
      happens: 'Embed each token → update the hidden state step by step (RNN / LSTM / GRU gates) → classify from the last state or from an attention-weighted context → train with BPTT, clipping gradients.',
      model: '<b>Reading a review with a notepad:</b> a plain RNN rewrites the whole note after every word, so early details soon blur. An LSTM keeps a separate notebook and has three habits: cross out what no longer matters (forget), write down what is important (input), and read out only what is needed now (output). A GRU has two habits: how much to overwrite (update) and how much of the old note to consult (reset). Attention is flipping back through every page before giving the verdict.',
      outcomes: ['Write the RNN recurrence and unroll it in time.', 'Explain BPTT and why plain RNNs have vanishing gradients.', 'Describe LSTM gates and the cell state and why they preserve information.', 'Describe GRU update and reset gates and interpret their values.', 'Explain attention over hidden states and how it improves classification.', 'Explain methods to measure each word’s influence.']
    },
    B: {
      title: 'A mixed food review',
      story: '“The portion was generous, but the taste was bad.” Averaging the word vectors (a bag of vectors) gives −0.02 — essentially neutral — and exactly the same for “The taste was bad, but the portion was generous”, although the two reviews mean opposite things. A recurrent model reads in order: after “generous” its state is positive (GRU 0.71); at “but” the reset gate drops to 0.12, so the old opinion is largely ignored when forming the new candidate, and the state falls to 0.24; at “bad” the update gate is 0.88, so most of the state is replaced by the strongly negative candidate, ending at −0.81 — negative. Reversing the sentence ends at +0.62. When the important word is far from the end, a plain RNN’s memory of it fades: 30 neutral words later, a change in the first word moves a plain RNN’s state 2 000 times less than it did at the start (1.2 × 10⁻⁴), while an LSTM whose forget gate stays at 0.99 feels it just as strongly as on the first step. Attention puts most weight on “generous” and “bad”, and removing “bad” flips the prediction to positive.',
      life: [['📝', 'Notes while reading', 'Hidden state.'], ['🗑️', 'Crossing out old notes', 'Forget gate.'], ['✍️', 'Writing important points', 'Input / update gate.'], ['🔙', 'Flipping back before deciding', 'Attention.'], ['🙈', 'Covering a word to see if it matters', 'Occlusion.']],
      tech: [['hₜ', 'Hidden state', ''], ['cₜ', 'LSTM cell state', ''], ['f, i, o', 'LSTM gates', ''], ['z, r', 'GRU update / reset', ''], ['αₜ', 'Attention weights', '']],
      map: [['Notepad', 'Hidden state', ''], ['Separate notebook', 'Cell state', ''], ['Cross out', 'Forget gate ≈ 0', ''], ['Overwrite a lot', 'Update gate ≈ 1', ''], ['Flip back', 'Attention', '']],
      reality: 'PyTorch nn.LSTM / nn.GRU implement exactly these equations with vector states (hundreds of units) and learned weights; transformers replaced recurrence with self-attention for most NLP, but RNNs remain common for streaming and small devices.'
    },
    C: {
      intro: 'Same cell applied at every step; gates control what flows along the sequence.',
      math: `<div class="formula">RNN: hₜ = tanh(W_x xₜ + W_h hₜ₋₁) &nbsp;&nbsp; LSTM: cₜ = fₜ⊙cₜ₋₁ + iₜ⊙gₜ, hₜ = oₜ⊙tanh cₜ</div>
        <div class="formula" style="font-size:1rem">GRU: hₜ = (1 − zₜ)⊙hₜ₋₁ + zₜ⊙h̃ₜ, h̃ₜ = tanh(Wxₜ + U(rₜ⊙hₜ₋₁)) &nbsp;&nbsp; attention: αₜ = softmax(eₜ), context = Σ αₜhₜ</div>`,
      diagram: {
        w: 1100, h: 200, title: 'Sentiment classifier with a recurrent encoder and attention', desc: 'Words are embedded and read by a GRU or LSTM step by step. Attention scores every hidden state, softmax turns scores into weights, and the weighted context vector feeds the classifier.',
        nodes: [['tok', 10, 70, 140, 60, 'Tokens', 'words', 'slate'], ['emb', 180, 70, 150, 60, 'Embeddings', 'frozen / fine-tuned', 'blue'], ['rnn', 370, 70, 180, 60, 'GRU / LSTM', 'h₁ … h_T', 'purple'], ['att', 590, 0, 180, 56, 'Attention', 'αₜ = softmax(eₜ)', 'amber'], ['ctx', 590, 140, 180, 56, 'Context', 'Σ αₜhₜ', 'amber'], ['cls', 820, 70, 260, 60, 'Classifier', 'positive / neutral / negative', 'green']],
        edges: [['tok', 'emb', ''], ['emb', 'rnn', ''], ['rnn', 'att', 'scores'], ['att', 'ctx', 'weights'], ['rnn', 'ctx', 'states'], ['ctx', 'cls', '']]
      },
      legend: [['blue', 'Input'], ['purple', 'Recurrent encoder'], ['amber', 'Attention'], ['green', 'Output']]
    },
    D: {
      intro: 'Read the review word by word with a plain RNN and compare with a bag of vectors, measure how long each cell remembers the first word, look inside an LSTM and a GRU at every gate, then see attention weights and occlusion explain the decision.',
      whatif: 'Change the RNN’s recurrent weight w_h: values near 1 remember longer but risk exploding; small values forget quickly.',
      reality: 'Gate values and states are computed exactly from the equations with small hand-set weights and 3-D word vectors (sentiment, intensity, contrast) so every number can be interpreted.'
    },
    E: [
      ['Unroll the RNN', 'Same weights at every step; state carries context.', 'Order matters, unlike a bag of vectors.', 'Recurrence', 'Token vectors', 'h₁ … h_T', 'Train with BPTT.'],
      ['BPTT and vanishing', 'Gradient = product of T Jacobians.', 'Long-range information is lost.', '∂hₜ/∂hₜ₋₁ = (1 − h²)W_h', 'Unrolled graph', 'Fading sensitivity', 'Add gates.'],
      ['LSTM cell', 'Forget, input, output gates; cell state.', 'Additive memory keeps gradients.', '∂cₜ/∂cₜ₋₁ = fₜ', 'xₜ, hₜ₋₁, cₜ₋₁', 'cₜ, hₜ', 'Simpler variant.'],
      ['GRU cell', 'Update and reset gates.', 'Fewer parameters, similar power.', 'Interpolate old and new', 'xₜ, hₜ₋₁', 'hₜ', 'Look back.'],
      ['Attention', 'Weighted sum of all hidden states.', 'Direct access to any step.', 'softmax(scores)', 'h₁ … h_T', 'Context, weights', 'Explain.'],
      ['Explaining decisions', 'Attention weights, gradients, occlusion.', 'Which words drove the prediction?', 'Remove-and-compare', 'Model, sentence', 'Word influence', 'Done.']
    ],
    F: [
      { term: 'Recurrent neural network', alias: ['rnn', 'recurrent neural network', 'hidden state', 'unrolling', 'elman network'], def: 'Network applying the same cell at each time step with a hidden state carried forward.', purpose: 'Model sequences of any length.', how: 'hₜ = tanh(W_x xₜ + W_h hₜ₋₁ + b).', example: 'State 0.83 after “generous”.', related: 'Transformer', deep: '<p>Variants: many-to-one (classification), many-to-many (tagging), encoder–decoder (translation).</p>' },
      { term: 'Backpropagation through time', alias: ['bptt', 'backpropagation through time', 'truncated bptt', 'gradient clipping'], def: 'Backprop on the unrolled network, summing gradients of the shared weights over time.', purpose: 'Train RNNs.', how: 'Gradient products of ∂hₜ/∂hₜ₋₁ over steps.', example: 'RNN sensitivity falls from 0.27 to 1.2 × 10⁻⁴ over 30 steps.', related: 'Vanishing gradient', deep: '<p>Clipping the gradient norm controls explosion; it does not fix vanishing.</p>' },
      { term: 'LSTM', alias: ['lstm', 'long short-term memory', 'cell state', 'forget gate', 'input gate', 'output gate'], def: 'Gated cell with an additive cell state: c = f⊙c + i⊙g, h = o⊙tanh c.', purpose: 'Long-range dependencies.', how: 'Gates are sigmoids of [hₜ₋₁, xₜ].', example: 'Forget gate 0.99 on neutral words, 0.27 on “but”.', related: 'GRU', deep: '<p>Initialising the forget-gate bias to about 1 helps early learning.</p>' },
      { term: 'GRU', alias: ['gru', 'gated recurrent unit', 'update gate', 'reset gate'], def: 'Gated cell with update gate z and reset gate r; no separate cell state.', purpose: 'Simpler, fewer parameters than LSTM.', how: 'h = (1 − z)h + z·h̃, h̃ = tanh(Wx + U(r⊙h)).', example: 'On “bad”: z = 0.88, r = 0.88.', related: 'LSTM', deep: '<p>Check the convention: some texts use h = z⊙h + (1 − z)⊙h̃.</p>' },
      { term: 'Bag of vectors', alias: ['bag of vectors', 'bag of words', 'average embedding', 'word embedding'], def: 'Represent a sentence by the average of its word vectors.', purpose: 'Simple, fast baseline.', how: 'Ignores word order.', example: 'Both orderings → −0.02.', related: 'Embeddings', deep: '<p>Fine-tuning embeddings adapts them to task-specific meaning (e.g. “sick” as praise) but can overfit small data.</p>' },
      { term: 'Attention', alias: ['attention', 'attention weights', 'context vector', 'alignment'], def: 'Softmax-normalised scores over hidden states, used to form a weighted context.', purpose: 'Use all steps, not only the last; interpretability.', how: 'eₜ = score(hₜ), αₜ = softmax(e), c = Σαₜhₜ.', example: 'Most weight on “generous” and “bad”.', related: 'Transformers', deep: '<p>Self-attention in transformers removes recurrence entirely.</p>' },
      { term: 'Occlusion and saliency', alias: ['occlusion', 'saliency', 'word influence', 'gradient times input', 'explainability'], def: 'Measure a word’s influence by removing it or by gradient × input.', purpose: 'Explain predictions.', how: 'Δ prediction when the word is skipped.', example: 'Removing “bad” flips the sentiment.', related: 'SHAP', deep: '<p>Integrated gradients and SHAP give more principled attributions.</p>' }
    ],
    G: function () {
      const R = VCS.rnn, w1 = R.tok(R.S1), w2 = R.tok(R.S2), g1 = R.gru(w1), l1 = R.lstm(w1), at = R.attention(w1), oc = R.occlusion(w1), f2 = v => v.toFixed(2), mem = m => R.memory(m)[30];
      return {
        intro: `“${R.S1}.” Word vectors [sentiment, intensity, contrast]: generous (0.8, 0.8, 0), but (0, 0, 1), bad (−1, 1, 0), others 0.`,
        steps: [
          ['Bag of vectors vs RNN', `<div class="calc">bag of vectors: sentence 1 ${R.bag(w1).toFixed(3)}, reversed sentence ${R.bag(w2).toFixed(3)} (identical)\nRNN states: ${R.rnn(w1).map(s => f2(s.h)).join(', ')}\nreversed: ${R.rnn(w2).map(s => f2(s.h)).join(', ')}</div>`],
          ['GRU gates', `<div class="calc">${g1.map(s => `${s.w.padEnd(9)} z ${f2(s.z)}  r ${f2(s.r)}  h̃ ${f2(s.ht)}  h ${f2(s.h)}`).join('\n')}</div>`],
          ['LSTM cell', `<div class="calc">${l1.filter(s => ['generous', 'but', 'bad'].includes(s.w)).map(s => `${s.w.padEnd(9)} f ${f2(s.f)}  i ${f2(s.i)}  g ${f2(s.g)}  o ${f2(s.o)}  c ${f2(s.c)}  h ${f2(s.h)}`).join('\n')}</div>`],
          ['Memory over 30 neutral steps', `<div class="calc">|∂h₃₁/∂s₁|: RNN ${mem('rnn').toExponential(1)}, GRU ${mem('gru').toExponential(1)}, LSTM ${mem('lstm').toExponential(1)}</div>`],
          ['Attention and occlusion', `<div class="calc">weights: ${at.a.map((a, t) => `${w1[t]} ${f2(a)}`).join(', ')}\nP(positive) = σ(4h_T) = ${f2(R.pPos(g1[g1.length - 1].h))}; without “bad”: ${f2(R.pPos(R.gru(w1, {}, w1.length - 1).slice(-1)[0].h))}\nocclusion Δ: ${oc.filter(o => Math.abs(o.d) > 0.01).map(o => `${o.w} ${o.d > 0 ? '+' : ''}${f2(o.d)}`).join(', ')}</div>`]
        ],
        result: `<p>The GRU ends at h = ${f2(g1[g1.length - 1].h)}: negative, because the update gate lets “bad” overwrite the earlier praise that “but” had already damped.</p>`,
        interpret: 'For a negative verdict on “bad”, the update gate should be near 1 (take the new information) and the candidate strongly negative; at “but” a low reset gate discards what came before.',
        tryit: ['RNN with w_x = 1.5, w_h = 0.8, h₀ = 0.5, input s = −1. New h?', '<div class="calc">tanh(−1.5 + 0.4) = tanh(−1.1) = <span class="hl">−0.80</span></div>']
      };
    },
    H: {
      tables: [
        { title: 'Recurrent cells compared', head: ['Cell', 'State', 'Gates', 'Parameters (n units, m inputs)', 'Long memory'], rows: [['Vanilla RNN', 'h', '—', 'n(n + m + 1)', 'Poor'], ['LSTM', 'h, c', 'forget, input, output (+ candidate)', '4n(n + m + 1)', 'Good'], ['GRU', 'h', 'update, reset (+ candidate)', '3n(n + m + 1)', 'Good']] },
        { title: 'Sequence models for text classification', head: ['Model', 'Uses order?', 'Long range', 'Explainability'], rows: [['Bag of vectors', 'No', '—', 'Word weights'], ['RNN / GRU last state', 'Yes', 'Limited', 'Gradients, occlusion'], ['GRU + attention', 'Yes', 'Good', 'Attention weights'], ['Transformer', 'Yes (positions)', 'Very good', 'Attention maps']] }
      ],
      choose: { options: ['Bag of vectors', 'GRU / LSTM', 'GRU + attention'], questions: [['Fast baseline, word order unimportant', [3, 0, 0], [1, 0, 0], 'Simplest.'], ['Streaming sensor data on a microcontroller', [0, 3, 1], [0, 1, 0], 'Constant memory per step.'], ['Long reviews where the key phrase can be anywhere', [0, 1, 3], [0, 0, 1], 'Direct access to every step.']] }
    },
    I: {
      adv: [['Any sequence length', 'Same cell each step.'], ['Order-aware', 'Unlike bags of words.'], ['Gates give long memory', 'LSTM/GRU.'], ['Streaming', 'Constant work per step.']],
      dis: [['Sequential computation', 'Hard to parallelise over time.'], ['Vanishing/exploding gradients', 'Plain RNNs.'], ['Long contexts still hard', 'Attention or transformers help.']],
      lim: [['Fixed-size state bottleneck', 'Without attention.'], ['Slow training on long sequences', 'BPTT memory.'], ['Gate conventions differ', 'Read the definition.']],
      apps: [['Sentiment analysis', ''], ['Speech recognition', ''], ['Time-series forecasting', ''], ['Handwriting recognition', '']]
    },
    J: {
      defs: [['LSTM', `A recurrent cell with an additive ${kw('cell state')} controlled by ${kw('forget, input and output gates')}.`], ['GRU', `A recurrent cell where the ${kw('update gate')} mixes old state and candidate and the ${kw('reset gate')} controls use of the past.`], ['Attention', `A ${kw('softmax-weighted')} combination of all hidden states used as the ${kw('context')} for prediction.`]],
      two: [['Main advantage of a GRU over a bag-of-vectors model for sentiment?', `<p>It uses ${kw('word order')} and context (e.g. “but”), not just an average.</p>`], ['Why do plain RNNs forget long-range information?', `<p>Gradients are ${kw('products of many Jacobians')} and shrink exponentially.</p>`], ['How does attention help classification?', `<p>The classifier can use ${kw('any step’s state')}, weighted by relevance, instead of only the last.</p>`]],
      five: [['For “The portion was generous, but the taste was bad”, what values should the GRU’s gates take when “bad” is read, to classify the review as negative? Explain.', '<p>Update gate z ≈ 1 so the new negative candidate replaces the (weakened) positive state; reset gate may be high so the candidate is formed with context, but the candidate must be strongly negative; at “but”, a low reset gate discards the earlier praise.</p>'], ['Explain the impact of fine-tuning word vectors during sentiment training.', '<p>Vectors adapt to task/domain sentiment (e.g. food slang), usually improving accuracy with enough data; with little data they can overfit and drift from words unseen in training.</p>']],
      ten: [['Describe RNN, LSTM and GRU cells with equations, explain vanishing gradients in BPTT and how gating solves them, and show how attention can be added to a sentiment classifier and used to explain its decisions.', '<p>Equations; ∂hₜ/∂hₜ₋₁ products; ∂cₜ/∂cₜ₋₁ = fₜ; GRU interpolation; attention eₜ, αₜ, context; influence by attention weights / occlusion / gradient × input.</p>']],
      numerical: [['LSTM: f = 0.9, c₋₁ = 2, i = 0.5, g = 0.4. New c?', '<div class="calc">0.9·2 + 0.5·0.4 = <span class="hl">2.0</span></div>'], ['GRU: z = 0.8, h₋₁ = 0.5, h̃ = −1. New h?', '<div class="calc">0.2·0.5 + 0.8·(−1) = <span class="hl">−0.7</span></div>']],
      marks: '<ul class="mb-0"><li>Equations: 3.</li><li>Gradient argument: 3.</li><li>Attention / explanation: 4.</li></ul>',
      keywords: ['recurrence', 'hidden state', 'BPTT', 'vanishing gradient', 'LSTM', 'cell state', 'forget gate', 'GRU', 'update gate', 'reset gate', 'attention', 'occlusion']
    },
    K: [
      { t: 'mcq', q: 'In an LSTM, which gate decides how much of the previous cell state is kept?', o: ['Input gate', 'Forget gate', 'Output gate', 'Reset gate'], a: 1, why: 'cₜ = fₜcₜ₋₁ + …', no: ['Controls new information.', null, 'Controls exposure of c.', 'GRU gate.'] },
      { t: 'num', q: 'GRU: z = 0.9, h₋₁ = 0.4, h̃ = −0.8. New h (h = (1 − z)h₋₁ + z h̃)?', a: -0.68, tol: 0.001, why: '0.04 − 0.72.' },
      { t: 'tf', q: 'True or false: a bag-of-vectors model gives the same representation for “good but bad” and “bad but good”.', a: true, why: 'Averages ignore order.' },
      { t: 'fill', q: 'Training an RNN by unrolling it and backpropagating is called backpropagation through ____.', a: ['time'], why: 'BPTT.' },
      { t: 'num', q: 'LSTM: f = 0.5, c₋₁ = 4, i = 1, g = −1. New c?', a: 1, tol: 0, why: '2 − 1.' },
      { t: 'scn', q: 'A sentiment model must handle long reviews where the key sentence may appear anywhere. Best addition?', o: ['Smaller hidden state', 'Attention over all hidden states', 'Remove gates', 'Bag of vectors'], a: 1, why: 'Direct access.', no: ['Worse.', null, 'Worse.', 'Loses order.'] },
      { t: 'order', q: 'Order one LSTM step.', o: ['Compute forget, input and output gates and candidate from hₜ₋₁ and xₜ', 'Update the cell: cₜ = f·cₜ₋₁ + i·g', 'Compute hₜ = o·tanh(cₜ)', 'Pass hₜ and cₜ to the next step'], why: 'Procedure.' },
      { t: 'match', q: 'Match.', o: [['Forget gate', 'Keep old cell content'], ['Update gate', 'Mix old state and candidate'], ['Reset gate', 'Use of past in candidate'], ['Attention weight', 'Relevance of a time step']], why: 'Roles.' },
      { t: 'tf', q: 'True or false: gradient clipping fixes vanishing gradients in RNNs.', a: false, why: 'It only limits explosion.' },
      { t: 'mcq', q: 'Which method measures a word’s influence by removing it?', o: ['Dropout', 'Occlusion', 'Batch norm', 'Teacher forcing'], a: 1, why: 'Remove and compare.', no: ['Regulariser.', null, 'Normaliser.', 'Training trick.'] },
      { t: 'mcq', q: 'Why can an LSTM carry information over many steps?', o: ['It has no non-linearities', 'Its cell state is updated additively with a forget gate near 1', 'It uses ReLU', 'It processes steps in parallel'], a: 1, why: '∂cₜ/∂cₜ₋₁ = fₜ.', no: ['It has.', null, 'No.', 'No.'] }
    ],
    L: { scenario: 'Explain how a GRU or LSTM-based model classifies the sentiment of a review and why it beats averaging word vectors.', model: '<p>“Each word is embedded and fed to a <b>recurrent cell</b> that updates a <b>hidden state</b> step by step, so the model knows <b>word order</b> — averaging vectors cannot tell “good but bad” from “bad but good”. Plain RNNs suffer <b>vanishing gradients</b> in <b>BPTT</b>, so we use <b>gated</b> cells: an LSTM’s <b>forget, input and output gates</b> control an additive <b>cell state</b>; a GRU’s <b>update gate</b> decides how much new information replaces the old and its <b>reset gate</b> how much of the past is used. With <b>attention</b>, the classifier takes a softmax-weighted sum of all hidden states, and the weights — or <b>occlusion</b> — show which words drove the decision.”</p>', checklist: ['Embedding + recurrence', 'Order vs bag of vectors', 'BPTT and vanishing', 'LSTM gates and cell', 'GRU gates', 'Attention', 'Word influence'] },
    M: {
      myths: [['RNNs remember everything they read.', 'Plain RNNs forget quickly; gates help.', ''], ['The GRU update gate always means “keep old”.', 'Conventions differ; read the equation.', ''], ['Gradient clipping solves vanishing gradients.', 'Only exploding ones.', ''], ['Attention replaces the RNN.', 'Here it is added on top; transformers remove recurrence.', ''], ['Attention weights are perfect explanations.', 'They are a hint; occlusion and gradients complement them.', '']],
      sheet: { def: 'Recurrent models for sequences.', flow: 'embed → RNN/LSTM/GRU over time → (attention) → classifier; train by BPTT', points: ['hₜ = tanh(W_x x + W_h hₜ₋₁).', 'LSTM: c = f c + i g, h = o tanh c.', 'GRU: h = (1 − z)h + z h̃.', 'BPTT: products of Jacobians → vanish.', 'Attention: α = softmax(e), c = Σαh.'], keywords: ['RNN', 'BPTT', 'LSTM', 'GRU', 'attention'], formula: 'cₜ = fₜcₜ₋₁ + iₜgₜ' }
    }
  });
})();
