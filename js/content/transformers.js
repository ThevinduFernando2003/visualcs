/* VisualCS content — Transformers & self-attention (sections A–M). Simulation: js/viz/transformers.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  /** Toy single-head self-attention with hand-set, interpretable weights (d = 4). */
  VCS.attn = {
    tokens: ['the', 'cat', 'sat', 'on', 'the', 'mat'],
    dims: ['animal', 'action', 'place', 'function'],
    emb: { the: [0, 0, 0, 1], cat: [1, 0, 0, 0.1], sat: [0, 1, 0, 0], on: [0, 0.2, 0.4, 0.8], mat: [0, 0, 1, 0.1] },
    Wq: [[0, 0, 0.3, 0], [2, 0, 1.2, 0], [0, 0.6, 0, 0], [0, 0, 0, 0.4]],
    Wk: [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]],
    Wv: [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 0.5]],
    pos(i) { return [0, 1, 2, 3].map(k => 0.1 * (k % 2 ? Math.cos(i / Math.pow(100, (k - 1) / 4)) : Math.sin(i / Math.pow(100, k / 4)))); },
    mul(v, W) { return W[0].map((_, c) => v.reduce((s, x, r) => s + x * W[r][c], 0)); },
    softmax(a) { const m = Math.max(...a.filter(isFinite)); const e = a.map(x => (isFinite(x) ? Math.exp(x - m) : 0)); const s = e.reduce((p, q) => p + q, 0); return e.map(x => x / s); },
    /** Full computation; causal=true masks future tokens. */
    run(causal) {
      const A = VCS.attn, X = A.tokens.map((t, i) => A.emb[t].map((v, k) => v + A.pos(i)[k]));
      const Q = X.map(x => A.mul(x, A.Wq)), K = X.map(x => A.mul(x, A.Wk)), V = X.map(x => A.mul(x, A.Wv));
      const d = 4, S = Q.map((q, i) => K.map((k, j) => (causal && j > i ? -Infinity : q.reduce((s, v, m) => s + v * k[m], 0) / Math.sqrt(d))));
      const W = S.map(r => A.softmax(r));
      const O = W.map(w => [0, 1, 2, 3].map(m => w.reduce((s, a, j) => s + a * V[j][m], 0)));
      return { X, Q, K, V, S, W, O };
    }
  };

  VCS.defineTopic('transformers', {
    tagline: 'Every token looks at every other token and decides <b>how much to pay attention</b> to each — computed with <b>queries, keys and values</b>. Stack this with feed-forward layers and you get GPT, BERT and modern LLMs.',
    A: {
      what: 'A transformer is a neural-network architecture built around <b>self-attention</b>: each position in a sequence builds its new representation as a weighted mix of all positions, with weights computed from how well its query matches their keys.',
      why: 'Recurrent networks (RNNs/LSTMs) processed text one word at a time, so they were slow to train and struggled with long-range dependencies. “Attention Is All You Need” (Vaswani et al., Google, 2017) removed recurrence entirely, enabling massive parallel training on GPUs.',
      problem: 'Model relationships between any two positions in a sequence directly, in parallel, at scale — for translation, text generation, code, images (ViT) and more.',
      where: 'Large language models (GPT-4, Claude, Gemini, Llama), Google Search (BERT), machine translation, GitHub Copilot, protein structure (AlphaFold 2 uses attention), image models (ViT), speech (Whisper).',
      happens: 'Text is tokenised and embedded, positions are encoded, each layer computes Q, K, V, attention weights softmax(QKᵀ/√d), mixes the values, applies a feed-forward network with residual connections and normalisation; the final layer predicts the next token.',
      model: '<b>A meeting where everyone can hear everyone.</b> Each word asks a question (query), every word advertises what it offers (key), and each word collects the useful information (values) from the words whose answers best match its question.',
      outcomes: ['Explain tokens, embeddings and positional encoding.', 'Compute Q, K, V, scaled scores, softmax weights and the attention output for a toy example.', 'Explain causal masking and multi-head attention.', 'Describe a transformer block (attention + FFN + residual + layer norm).', 'Explain next-token prediction and compare with RNNs.']
    },
    B: {
      title: 'A library research desk',
      story: 'You (a word) arrive with a question card: “who performed the action?” Every book on the desk has a label on its spine (key) and content inside (value). You compare your card with every label, give each book a relevance score, turn the scores into percentages that add up to 100%, and copy that percentage of each book’s content into your notes. Everyone does this at the same time.',
      life: [['❓', 'Your question card', 'Query vector q.'], ['🏷️', 'Spine labels', 'Key vectors k.'], ['📖', 'Book contents', 'Value vectors v.'], ['💯', 'Relevance percentages', 'Softmax attention weights.'], ['📝', 'Your notes', 'Output = Σ weight × value.']],
      tech: [['🔤', 'Tokens', 'Sub-word pieces of text.'], ['🧭', 'Embeddings + positions', 'Vectors with order information.'], ['Q K V', 'Linear projections', 'q = xW_Q, k = xW_K, v = xW_V.'], ['softmax(QKᵀ/√d)', 'Attention weights', 'Each row sums to 1.'], ['FFN, residual, norm', 'Rest of the block', 'Repeated N times.']],
      map: [['Question card', 'Query', 'Queries are learned projections; nobody writes them — training shapes W_Q.'], ['Spine label', 'Key', 'Keys and queries live in the same space so their dot product measures match.'], ['Copying content', 'Weighted sum of values', 'It is a soft mixture of all values, not a hard lookup of one.']],
      reality: 'Real models use dimensions of 768–12,288, dozens to hundreds of layers, many heads per layer, learned or rotary positional encodings, and billions of parameters. Attention cost grows with the square of sequence length, which limits context windows.'
    },
    C: {
      intro: 'Scaled dot-product attention and the transformer block.',
      math: `<div class="formula">Attention(Q, K, V) = <span class="fp c2" data-tip="<b>Softmax</b>Turns each row of scores into weights that sum to 1.">softmax</span>( <span class="fp c1" data-tip="<b>Scores</b>Dot products: how well each query matches each key.">QKᵀ</span> / <span class="fp c4" data-tip="<b>Scaling</b>Keeps scores from growing with dimension d_k.">√d<sub>k</sub></span> ) <span class="fp c3" data-tip="<b>Values</b>Information that gets mixed.">V</span></div>
        <div class="formula" style="font-size:1.05rem">Q = XW<sub>Q</sub>, K = XW<sub>K</sub>, V = XW<sub>V</sub>&nbsp;&nbsp; MultiHead = Concat(head₁…head<sub>h</sub>)W<sub>O</sub>&nbsp;&nbsp; block: x ← x + Attn(LN(x)); x ← x + FFN(LN(x))</div>`,
      diagram: {
        w: 1100, h: 320, title: 'Decoder-only transformer (GPT-style)', desc: 'Input text is tokenised and embedded, positional encodings are added, the sequence passes through N transformer blocks each containing masked multi-head self-attention and a feed-forward network with residual connections and layer normalisation, then a linear layer and softmax produce next-token probabilities.',
        groups: [[380, 20, 420, 280, 'Transformer block × N', 'p']],
        nodes: [['txt', 20, 120, 140, 70, 'Text', '“the cat sat…”', 'slate'], ['tok', 190, 40, 160, 60, 'Tokenizer', 'text → token IDs', 'amber'], ['emb', 190, 130, 160, 60, 'Embedding', 'ID → vector', 'blue'], ['pos', 190, 220, 160, 60, 'Positional encoding', 'add order info', 'cyan'], ['att', 400, 60, 180, 80, 'Masked multi-head', 'self-attention (Q, K, V)', 'p'], ['ffn', 400, 180, 180, 80, 'Feed-forward', 'per-token MLP', 'pink'], ['res', 610, 120, 170, 70, 'Residual + LayerNorm', 'stable deep training', 'green'], ['head', 830, 80, 120, 70, 'Linear', 'to vocabulary', 'purple'], ['sm', 830, 180, 120, 70, 'Softmax', 'P(next token)', 'red'], ['out', 980, 120, 110, 70, 'Next token', '“mat”', 'p']],
        edges: [['txt', 'tok', ''], ['tok', 'emb', ''], ['emb', 'pos', ''], ['pos', 'att', '', { via: [[370, 250], [370, 100]] }], ['att', 'ffn', ''], ['ffn', 'res', ''], ['att', 'res', ''], ['res', 'head', ''], ['head', 'sm', ''], ['sm', 'out', '']]
      },
      legend: [['amber', 'Tokenisation'], ['blue', 'Embeddings'], ['p', 'Attention'], ['red', 'Output distribution']]
    },
    D: {
      intro: 'One attention head on “the cat sat on the mat”, with tiny 4-dimensional vectors (dimensions: animal, action, place, function-word) and <b>hand-set</b> weights chosen to make the pattern readable: the verb “sat” learns to look for its subject. Every number is computed live. Click a row in the heat map to inspect a token.',
      whatif: 'Toggle the <b>causal mask</b> (GPT-style): tokens can no longer attend to future words — the upper triangle becomes zero. Turn off √d scaling to see softmax become sharper.',
      reality: 'In a trained model, W_Q, W_K, W_V are learned and each head discovers its own patterns (syntax, coreference, copying). Heads are run in parallel and concatenated.'
    },
    E: [
      ['Tokenise', 'Split text into tokens and map them to IDs.', 'Neural networks need discrete units of a fixed vocabulary.', 'Tokenizer (BPE)', 'Raw text', 'Token IDs', 'Embed.'],
      ['Embed and add positions', 'Look up each token’s vector and add a positional encoding.', 'Attention alone is order-blind; positions restore order.', 'Embedding table + positional encoding', 'Token IDs', 'Matrix X (tokens × d)', 'Project to Q, K, V.'],
      ['Project to Q, K, V', 'Multiply X by learned matrices W_Q, W_K, W_V.', 'Each token gets a question, a label and content.', 'Linear layers', 'X', 'Q, K, V', 'Score.'],
      ['Scores QKᵀ/√d', 'Dot product of every query with every key, divided by √d_k.', 'Measures relevance; scaling keeps softmax well-behaved.', 'Attention head', 'Q, K', 'Score matrix', 'Normalise.'],
      ['Mask and softmax', 'Optionally hide future positions (−∞), then softmax each row.', 'Weights sum to 1; masking stops “cheating” when predicting next tokens.', 'Softmax (+ causal mask)', 'Scores', 'Attention weights', 'Mix values.'],
      ['Weighted sum of values', 'Output for each token = Σ weightᵢⱼ × vⱼ.', 'Each token absorbs information from relevant tokens.', 'Attention head', 'Weights, V', 'Context vectors', 'Rest of the block.'],
      ['Multi-head, FFN, residuals', 'Concatenate heads, project, add residual, normalise, apply feed-forward; repeat for N layers.', 'Many heads capture different relations; depth builds abstractions.', 'Transformer block', 'Context vectors', 'Refined representations', 'Predict.'],
      ['Predict the next token', 'Final vector → linear layer → softmax over the vocabulary; sample or pick the top token.', 'Language modelling objective.', 'LM head', 'Last position’s vector', 'P(next token)', 'Append and repeat (autoregression).']
    ],
    F: [
      { term: 'Token', alias: ['tokenization', 'bpe'], def: 'A unit of text (word piece) mapped to an integer ID.', purpose: 'Fixed vocabulary for the model.', how: 'Byte-Pair Encoding merges frequent character pairs into sub-words.', example: '“unbelievable” → “un”, “believ”, “able”.', related: 'Context window', deep: '<p>LLM limits and pricing are counted in tokens (≈ ¾ of an English word on average).</p>' },
      { term: 'Embedding', def: 'A learned vector representing a token.', purpose: 'Turn IDs into meaningful numbers.', how: 'Row lookup in an embedding matrix (vocab × d).', example: '50,000 × 768 table in GPT-2 small.', related: 'Embeddings & vector search', deep: '<p>Similar tokens end up with similar vectors; output layers often reuse the embedding matrix (weight tying).</p>' },
      { term: 'Positional encoding', alias: ['position'], def: 'Information about token position added to embeddings.', purpose: 'Attention is permutation-invariant without it.', how: 'Sinusoidal, learned, or rotary (RoPE) encodings.', example: 'PE(pos, 2i) = sin(pos/10000^(2i/d)).', related: 'Self-attention', deep: '<p>RoPE rotates query/key vectors by position-dependent angles so dot products depend on relative position.</p>' },
      { term: 'Query, key, value', alias: ['query', 'key', 'value', 'qkv'], def: 'Three learned projections of each token: what it seeks, what it offers to be matched on, and what it contributes.', purpose: 'Parameterise attention.', how: 'q = xW_Q, k = xW_K, v = xW_V.', example: 'q(“sat”) · k(“cat”) is large → “sat” attends to “cat”.', related: 'Attention', deep: '<p>In cross-attention (encoder–decoder), queries come from the decoder and keys/values from the encoder.</p>' },
      { term: 'Self-attention', alias: ['attention', 'scaled dot-product attention'], def: 'softmax(QKᵀ/√d_k)V over a sequence attending to itself.', purpose: 'Contextualise each token with all others.', how: 'Score, scale, softmax, weighted sum.', example: '“bank” attends to “river” vs “money”.', related: 'Multi-head', deep: '<p>Cost O(n²·d) in sequence length n; techniques like FlashAttention make it memory-efficient.</p>' },
      { term: 'Multi-head attention', alias: ['heads'], def: 'Several attention heads with separate projections in parallel.', purpose: 'Capture different relationships simultaneously.', how: 'Split d into h heads, attend, concatenate, project with W_O.', example: '12 heads × 64 dims = 768.', related: 'Self-attention', deep: '<p>Different heads specialise (positional, syntactic, copying “induction” heads).</p>' },
      { term: 'Causal mask', alias: ['masking', 'autoregressive'], def: 'Setting scores to −∞ for future positions.', purpose: 'Ensure generation uses only past tokens.', how: 'Upper-triangular mask before softmax.', example: 'Token 3 sees tokens 1–3 only.', related: 'Decoder', deep: '<p>Encoder models (BERT) are bidirectional (no mask) and trained with masked-language modelling instead.</p>' },
      { term: 'Next-token prediction', alias: ['language model', 'llm'], def: 'Training objective: predict the next token given the previous ones.', purpose: 'Self-supervised learning from raw text.', how: 'Cross-entropy on the softmax over the vocabulary.', example: '“the cat sat on the” → “mat”.', related: 'Temperature, sampling', deep: '<p>Generation is autoregressive: sample a token, append it, repeat. Temperature and top-p control randomness.</p>' }
    ],
    G: function () {
      const A = VCS.attn, r = A.run(false), f = v => VCS.fmt(v, 3), i = 2;
      const vec = v => '[' + v.map(f).join(', ') + ']';
      return {
        intro: 'One head, toy 4-dimensional vectors, focus on the token “sat” (position 2). Computed live.',
        steps: [
          ['Embedding + positional encoding', `<div class="calc">${A.tokens.map((t, k) => `x${k} (${t}) = ${vec(r.X[k])}`).join('\n')}</div>`],
          ['Query for “sat” and keys', `<div class="calc">q₂ = x₂·W_Q = ${vec(r.Q[i])}\n${A.tokens.map((t, k) => `k${k} (${t}) = ${vec(r.K[k])}`).join('\n')}</div>`],
          ['Scaled scores q₂·kⱼ / √4', `<div class="calc">${A.tokens.map((t, k) => `${t.padEnd(4)}: ${f(r.S[i][k] * 2)} / 2 = ${f(r.S[i][k])}`).join('\n')}</div>`],
          ['Softmax → attention weights', `<div class="calc">${A.tokens.map((t, k) => `${t.padEnd(4)}: <span class="${r.W[i][k] === Math.max(...r.W[i]) ? 'hl' : ''}">${f(r.W[i][k])}</span>`).join('\n')}\nsum = ${f(r.W[i].reduce((a, b) => a + b, 0))}</div>`],
          ['Output = Σ weight × value', `<div class="calc">out₂ = ${A.tokens.map((t, k) => `${f(r.W[i][k])}×v${k}`).join(' + ')}\n     = ${vec(r.O[i])}</div><p>Dimensions: [animal, action, place, function].</p>`]
        ],
        result: `<p>“sat” puts the largest weight (${f(Math.max(...r.W[i]))}) on <b>${A.tokens[r.W[i].indexOf(Math.max(...r.W[i]))]}</b>, so its new vector gains a strong “animal” component — it now encodes <i>who</i> sat.</p>`,
        interpret: 'The verb’s query rewards keys with a high “animal” feature, so attention finds the subject. Real heads learn such patterns automatically; one head might track subjects, another the most recent noun, another positional neighbours.',
        tryit: ['Scores for one query are [2, 0, 1] (already scaled). Compute the softmax weights.', '<div class="calc">e² = 7.389, e⁰ = 1, e¹ = 2.718; sum = 11.107\nweights = <span class="hl">[0.665, 0.090, 0.245]</span></div>']
      };
    },
    H: {
      tables: [{ title: 'RNN/LSTM vs Transformer', head: ['Aspect', 'RNN / LSTM', 'Transformer'], rows: [['Processing', 'Sequential, one token at a time', 'All tokens in parallel'], ['Long-range dependencies', 'Hard (vanishing gradients)', 'Direct attention between any positions'], ['Training speed on GPUs', 'Slow', 'Fast (parallel)'], ['Cost vs sequence length', 'O(n)', 'O(n²) attention'], ['Positional info', 'Implicit in recurrence', 'Explicit encodings']] }, { title: 'Encoder vs decoder vs encoder–decoder', head: ['Type', 'Attention', 'Typical task', 'Examples'], rows: [['Encoder-only', 'Bidirectional', 'Understanding, classification, embeddings', 'BERT'], ['Decoder-only', 'Causal (masked)', 'Text generation', 'GPT, Llama, Claude'], ['Encoder–decoder', 'Encoder bidirectional + cross-attention', 'Translation, summarisation', 'T5, original Transformer']] }],
      choose: { options: ['Encoder (BERT-like)', 'Decoder (GPT-like)', 'Encoder–decoder'], questions: [['Do you need to generate free text?', [0, 3, 2], [2, 0, 1], 'Generation needs a causal decoder.'], ['Classifying or embedding sentences?', [3, 1, 0], [0, 1, 1], 'Bidirectional encoders produce rich representations.'], ['Sequence-to-sequence like translation?', [0, 1, 3], [1, 1, 0], 'Encoder–decoder with cross-attention fits naturally.']] }
    },
    I: {
      adv: [['Parallel training', 'Scales to huge datasets on GPUs/TPUs.'], ['Long-range context', 'Direct token-to-token interactions.'], ['General-purpose', 'Text, images, audio, proteins.'], ['Transfer learning', 'Pre-train once, fine-tune or prompt for many tasks.']],
      dis: [['Quadratic attention cost', 'Long contexts are expensive.'], ['Huge compute and data', 'Training frontier models costs millions.'], ['Hallucination', 'Fluent but wrong outputs.'], ['Interpretability', 'Hard to explain decisions.']],
      lim: [['Small data without pre-training', 'Simpler models may do better.'], ['Hard real-time on tiny devices', 'Large models are heavy.'], ['Need for verified facts', 'Combine with retrieval (RAG) and checks.']],
      apps: [['Chat assistants', 'ChatGPT, Claude, Gemini.'], ['Search', 'Google BERT for query understanding.'], ['Code', 'GitHub Copilot.'], ['Translation', 'Google Translate, DeepL.'], ['Science', 'AlphaFold, protein language models.']]
    },
    J: {
      defs: [['Transformer', `A neural architecture based on ${kw('self-attention')} and ${kw('feed-forward layers')} with ${kw('residual connections')}, processing sequences ${kw('in parallel')}.`], ['Self-attention', `${kw('softmax(QKᵀ/√dₖ)V')}: each token as a ${kw('weighted sum of values')} of all tokens.`], ['Positional encoding', `Vectors added to embeddings to provide ${kw('order information')}.`]],
      two: [['Why divide by √dₖ?', '<p>Dot products grow with dimension; scaling keeps scores in a range where <mark class="kw">softmax gradients</mark> do not vanish.</p>'], ['Why are positional encodings needed?', '<p>Self-attention is <mark class="kw">permutation-invariant</mark>; without positions word order is lost.</p>'], ['What is a causal mask?', '<p>Masking <mark class="kw">future tokens</mark> so each position attends only to earlier ones.</p>']],
      five: [['Explain scaled dot-product attention with an example.', '<p>Q/K/V projections → scores → scale → softmax → weighted sum; use the “sat → cat” numbers from Section G.</p>'], ['Explain multi-head attention.', '<ul><li>h parallel heads with separate W_Q, W_K, W_V.</li><li>Each attends in a lower-dimensional subspace.</li><li>Outputs concatenated and projected by W_O.</li><li>Captures different relations simultaneously.</li><li>Same total cost as one full-width head.</li></ul>']],
      ten: [['Describe the transformer architecture and explain how self-attention works, including tokenisation, embeddings, positional encoding, multi-head attention, feed-forward layers and next-token prediction.', '<p>Introduction (2017, replaces RNNs) → pipeline diagram (Section C) → tokenisation/embedding/positions → Q, K, V maths with worked example → masking → multi-head → FFN, residual, layer norm → LM head and autoregressive generation → comparison with RNNs → limitations → conclusion.</p>']],
      compare: [['Compare RNNs and transformers.', '<p>Use the Section H table.</p>']],
      numerical: [['q = [1, 0], keys k₁ = [1, 0], k₂ = [0, 1], values v₁ = [10, 0], v₂ = [0, 10], dₖ = 2. Compute the attention output.', '<div class="calc">scores = [1, 0]/√2 = [0.707, 0]\nsoftmax = [e^0.707, 1]/(2.028 + 1) = [0.670, 0.330]\noutput = 0.670×[10,0] + 0.330×[0,10] = <span class="hl">[6.70, 3.30]</span></div>']],
      marks: '<ul class="mb-0"><li>Architecture diagram: 2.</li><li>Attention formula + explanation: 3.</li><li>Positional encoding, masking, multi-head: 3.</li><li>Comparison/applications: 2.</li></ul>',
      keywords: ['token', 'embedding', 'positional encoding', 'self-attention', 'query', 'key', 'value', 'scaled dot-product', 'softmax', 'multi-head attention', 'causal mask', 'feed-forward', 'residual connection', 'next-token prediction']
    },
    K: [
      { t: 'mcq', q: 'In attention, which vectors are compared to compute relevance scores?', o: ['Values with values', 'Queries with keys', 'Keys with values', 'Embeddings with outputs'], a: 1, why: 'Scores = q·k; values are what gets mixed.', no: ['Values are mixed, not compared.', null, 'Not compared directly.', 'No.'] },
      { t: 'num', q: 'Scores [0, 0] (two tokens). What weight does softmax give the first token?', a: 0.5, tol: 0.001, why: 'Equal scores → equal weights.' },
      { t: 'num', q: 'dₖ = 64. By what number are dot-product scores divided?', a: 8, tol: 0, why: '√64 = 8.' },
      { t: 'tf', q: 'True or false: without positional encoding, a transformer would treat “dog bites man” and “man bites dog” identically (as sets of tokens).', a: true, why: 'True. Self-attention is permutation-invariant.' },
      { t: 'fill', q: 'Hiding future tokens during training of GPT-style models is done with a causal ____.', a: ['mask', 'masking'], why: 'Upper-triangular −∞ before softmax.' },
      { t: 'scn', q: 'Doubling the context length makes attention memory roughly…', o: ['the same', 'double', 'quadruple', 'halve'], a: 2, why: 'Attention matrices are n × n → O(n²).', no: ['No.', 'That would be linear.', null, 'No.'] },
      { t: 'order', q: 'Order a single self-attention computation.', o: ['Embed tokens and add positions', 'Project to Q, K, V', 'Compute QKᵀ/√dₖ', 'Apply mask and softmax', 'Weighted sum of V'], why: 'Embed → project → score → normalise → mix.' },
      { t: 'match', q: 'Match model type to example.', o: [['Encoder-only', 'BERT'], ['Decoder-only', 'GPT'], ['Encoder–decoder', 'T5'], ['Vision transformer', 'ViT']], why: 'Transformer families.' },
      { t: 'mcq', q: 'What does each row of the attention-weight matrix sum to?', o: ['0', '1', 'dₖ', 'Sequence length'], a: 1, why: 'Softmax produces a probability distribution per query.', no: ['No.', null, 'No.', 'No.'] },
      { t: 'tf', q: 'True or false: transformers process tokens sequentially during training like RNNs.', a: false, why: 'False. All positions are processed in parallel (with masking for causality).' }
    ],
    L: { scenario: 'A non-technical friend asks how a chatbot “understands” that in “The animal didn’t cross the street because it was too tired”, “it” means the animal.', model: '<p>“The chatbot is a transformer. It splits the sentence into <b>tokens</b> and turns each into a list of numbers (an <b>embedding</b>), plus a note of its position. Then, in every layer, each word creates a <b>query</b> (‘what am I looking for?’), a <b>key</b> (‘what do I offer?’) and a <b>value</b> (‘my content’). The word ‘it’ compares its query with every other word’s key; ‘animal’ matches best because the model learned from huge amounts of text that ‘tired’ things are usually living. Those match scores become percentages (<b>softmax</b>) and ‘it’ blends in mostly the animal’s information. Doing this in many layers and many ‘heads’ builds up the meaning. It’s pattern-learning from data, not human understanding — which is why it can still make mistakes.”</p>', checklist: ['Tokens and embeddings', 'Positional information', 'Query/key/value matching', 'Softmax weights → weighted mix', 'Many heads and layers', 'Learned from data; can err'] },
    M: {
      myths: [['Attention picks exactly one word.', 'It is a soft weighted mix over all words.', ''], ['Transformers read left to right like RNNs.', 'They process all tokens in parallel (masking enforces causality).', ''], ['Q, K and V are the same vectors.', 'They are three different learned projections.', ''], ['Bigger context windows are free.', 'Attention cost grows quadratically.', ''], ['LLMs look up facts in a database.', 'They predict tokens from learned weights; retrieval (RAG) must be added explicitly.', '']],
      sheet: { def: 'Architecture of stacked self-attention + feed-forward blocks with residuals, processing sequences in parallel.', flow: 'text → tokens → embeddings + positions → [Q,K,V → softmax(QKᵀ/√d)(mask) → ΣwV → multi-head concat → FFN, residual, LN] × N → linear → softmax → next token', points: ['Attention = softmax(QKᵀ/√dₖ)V.', 'Positional encoding restores order.', 'Causal mask for generation.', 'Multi-head captures different relations.', 'O(n²) cost in sequence length.'], keywords: ['self-attention', 'query/key/value', 'positional encoding', 'multi-head', 'causal mask'], formula: 'softmax(QKᵀ/√dₖ)V' }
    }
  });
})();
