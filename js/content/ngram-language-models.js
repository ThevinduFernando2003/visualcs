/* VisualCS content — n-gram language models: the chain rule, the Markov assumption, unigram and bigram maximum-likelihood estimates with <s> and </s>, sentence probability and log space, zeros and unseen words (<UNK>), Laplace and add-k smoothing with reconstituted counts, Good–Turing, interpolation and backoff, absolute discounting and Kneser–Ney continuation probability, and perplexity as intrinsic evaluation (sections A–M). Simulation: js/viz/ngram-language-models.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('ngram-language-models', {
    tagline: 'A language model gives every sentence a probability. An <b>n-gram</b> model approximates P(word | all history) by P(word | last n − 1 words) and counts them. Unseen n-grams get probability 0 unless you <b>smooth</b>. Lower <b>perplexity</b> on held-out text means a better model.',
    A: {
      what: '<p>A <b>language model</b> (LM) assigns a probability P(w₁ … w_n) to a word sequence, or equivalently predicts the next word. The <b>chain rule</b> gives P(w₁ … w_n) = Π P(w_k | w₁ … w_{k−1}). Those histories are too long to count, so the <b>Markov assumption</b> keeps only the last n − 1 words. A <b>unigram</b> model uses P(w). A <b>bigram</b> model uses P(w_k | w_{k−1}), with <code>&lt;s&gt;</code> and <code>&lt;/s&gt;</code> marking sentence start and end. A trigram uses two words of context.</p><p>The <b>maximum-likelihood estimate</b> is a relative frequency: P(w | v) = C(v w) / C(v). Multiplying many small numbers underflows, so models work in <b>log space</b> and add log probabilities. Any n-gram that never occurred in training gets probability 0, and one zero makes the whole sentence impossible. Words never seen at all are mapped to <code>&lt;UNK&gt;</code>.</p><p><b>Smoothing</b> moves probability mass to unseen events:</p><ul><li><b>Laplace</b> (add-one): (C + 1) / (C(v) + V).</li><li><b>Add-k</b>: adds a fraction k instead of one.</li><li><b>Good–Turing</b> re-estimates a count c as c* = (c + 1)N_{c+1} / N_c and gives the unseen mass N₁ / N.</li><li><b>Interpolation</b> mixes trigram, bigram and unigram estimates with weights λ that sum to 1.</li><li><b>Backoff</b> uses the lower order only when the higher one has no count.</li><li><b>Kneser–Ney</b> subtracts a fixed discount d from every count. It gives the freed mass to a <b>continuation probability</b> that asks how many different words a candidate follows, not how often it occurs. That is why “Francisco” (frequent but only after “San”) is a poor guess after a new context.</li></ul><p>Models are compared by <b>perplexity</b> on a test set: PP = P(w₁ … w_N)^(−1/N), the inverse probability normalised by length. Lower is better; it is the weighted average branching factor.</p>',
      why: 'Language models are the backbone of speech recognition, spelling correction, machine translation, autocomplete and, scaled up, today’s large language models, which are still trained to predict the next token.',
      problem: 'Estimate how likely a word sequence is from finite counts, without assigning zero to everything the training data happened to miss.',
      where: 'Predictive keyboards, speech recognisers choosing between “recognise speech” and “wreck a nice beach”, real-word spelling correction, MT fluency scoring, authorship and language identification.',
      happens: 'Pad sentences with <s>, </s> → count n-grams → estimate (MLE) → smooth → score sentences in log space → evaluate perplexity on held-out text.',
      model: '<b>Guessing the next word in a quiz show:</b> a contestant who only remembers the last word or two still does well, because “the cat sat on the …” is almost always “mat” or “floor”. Smoothing is keeping a few guesses in reserve for answers you have never heard.',
      outcomes: ['Apply the chain rule and the Markov assumption.', 'Build unigram and bigram MLE tables with <s> and </s>.', 'Compute sentence probabilities and see why zeros break them.', 'Smooth with Laplace, add-k, Good–Turing, interpolation and Kneser–Ney.', 'Compute perplexity and compare models.', 'Explain <UNK>, log space and train / dev / test splits.']
    },
    B: {
      title: 'The keyboard that could not finish “new house”',
      story: 'A team trained a bigram model on three sentences: “There is a big house”, “I buy a house” and “They buy the new house”. P(They buy a big house) came out at 1/3 · 1 · 1/2 · 1/2 · 1 · 1 = 1/12. But “They buy a new house” scored exactly 0, because “a new” never occurred, even though every word was known. The model also made “There is a house” more likely than any longer sentence, because every extra factor below 1 shrinks the product. Adding one to every count gave the sentence a small non-zero probability. It also moved so much mass to unseen pairs that P(is | There) fell from 1 to 2/12. Kneser–Ney discounting kept the seen bigrams strong and spread the rest by how many contexts each word follows. Measured on held-out sentences, its perplexity was the lowest of the three.',
      life: [['⌨️', 'Predictive text', 'Next-word guesses.'], ['🎙️', 'Speech recognition', 'Which word sequence?'], ['🔤', 'Real-word spelling', 'piece vs peace.'], ['🌐', 'Translation fluency', 'Natural word order.'], ['🎲', 'Shannon’s games', 'Random text from counts.']],
      tech: [['KenLM, SRILM', 'n-gram toolkits', ''], ['Google n-grams', 'Web-scale counts', ''], ['Kneser–Ney', 'Standard smoothing', ''], ['Neural LMs / GPT', 'Same next-word objective', '']],
      map: [['Last word or two', 'Markov context', ''], ['How often you heard it', 'Count C(v w)', ''], ['Reserve guesses', 'Smoothing mass', ''], ['How surprised you are', 'Perplexity', ''], ['Never-heard word', '<UNK>', '']],
      reality: 'Neural language models replaced n-grams for most tasks, but smoothing ideas (discounting, backing off, continuation counts) and perplexity are still how models are built and compared.'
    },
    C: {
      intro: 'Chain rule, estimates, smoothing and evaluation.',
      math: `<div class="formula">P(w<sub>1:n</sub>) = Π P(w<sub>k</sub> | w<sub>1:k−1</sub>) ≈ Π P(w<sub>k</sub> | w<sub>k−1</sub>) &nbsp;·&nbsp; P<sub>MLE</sub>(w | v) = C(v w) / C(v)</div>
        <div class="formula">Laplace: (C(v w) + 1) / (C(v) + V) &nbsp;·&nbsp; add-k: (C + k) / (C(v) + kV) &nbsp;·&nbsp; Good–Turing: c* = (c + 1) N<sub>c+1</sub> / N<sub>c</sub>, P(unseen) = N<sub>1</sub> / N</div>
        <div class="formula">interpolation: λ<sub>3</sub>P(w|u v) + λ<sub>2</sub>P(w|v) + λ<sub>1</sub>P(w), Σλ = 1 &nbsp;·&nbsp; KN: max(C(v w) − d, 0)/C(v) + λ(v)·P<sub>cont</sub>(w), P<sub>cont</sub>(w) = |{v : C(v w) > 0}| / |bigram types|</div>
        <div class="formula">perplexity PP(W) = P(w<sub>1</sub> … w<sub>N</sub>)<sup>−1/N</sup> = 2<sup>−(1/N) Σ log₂ P</sup></div>`,
      diagram: {
        w: 1100, h: 210, title: 'Building and evaluating an n-gram model', desc: 'Counts become probabilities, smoothing fills the zeros, perplexity measures the result.',
        nodes: [['t', 10, 75, 150, 60, 'Training text', '<s> … </s>', 'blue'], ['c', 200, 75, 160, 60, 'Count n-grams', 'C(v w), C(v)', 'blue'], ['m', 400, 10, 170, 60, 'MLE', 'C(v w)/C(v)', 'purple'], ['s', 400, 140, 170, 60, 'Smoothing', 'add-1, GT, KN', 'amber'], ['p', 610, 75, 190, 60, 'Sentence probability', 'Σ log P', 'green'], ['e', 840, 75, 250, 60, 'Perplexity on test set', 'lower is better', 'green']],
        edges: [['t', 'c', ''], ['c', 'm', ''], ['c', 's', ''], ['m', 'p', 'zeros!'], ['s', 'p', ''], ['p', 'e', '']]
      },
      legend: [['purple', 'Estimate'], ['amber', 'Smoothing'], ['green', 'Use and evaluation']]
    },
    D: {
      intro: 'Edit the training sentences (one per line) and a test sentence. Watch the bigram count table, the MLE probabilities, the sentence probability as a product of factors, the zero problem, then Laplace and Kneser–Ney filling it, and the perplexity of each model.',
      whatif: 'Add “a new house” to the training text. What happens to the zero, and to the perplexity of each model?',
      reality: 'Real systems train on billions of words and use 4- or 5-grams with modified Kneser–Ney and pruning.'
    },
    E: [
      ['Chain rule & Markov', 'Approximate long histories.', 'Make counting possible.', 'P(w|v)', 'Sentence', 'Factors', 'Counts.'],
      ['Counting', '<s>, </s>, C(v w).', 'Raw evidence.', 'Bigram table', 'Training text', 'Counts', 'MLE.'],
      ['MLE & sentence probability', 'Relative frequency.', 'Score sentences.', '1/12', 'Counts', 'P(sentence)', 'Zeros.'],
      ['Zeros', 'Unseen n-grams.', 'Why smooth.', 'P(new | a) = 0', 'Test sentence', '0', 'Smoothing.'],
      ['Smoothing', 'Laplace, add-k, GT, KN.', 'Redistribute mass.', 'Discount d = 0.75', 'Counts', 'Non-zero P', 'Perplexity.'],
      ['Perplexity', 'P^(−1/N).', 'Compare models.', 'PP per model', 'Test set', 'Lower wins', 'Done.']
    ],
    F: [
      { term: 'Language model', alias: ['language model', 'lm', 'n-gram model', 'next word prediction'], def: 'A probability distribution over word sequences, or over the next word given the previous ones.', purpose: 'Score fluency and predict text.', how: 'Chain rule with an approximation.', example: 'P(mat | the cat sat on the).', related: 'Perplexity', deep: '<p>Large neural models are language models trained on the same next-token objective.</p>' },
      { term: 'Markov assumption', alias: ['markov assumption', 'bigram', 'trigram', 'unigram', 'n-gram', 'history'], def: 'The next word depends only on the previous n − 1 words.', purpose: 'Makes estimation feasible.', how: 'Truncate the history.', example: 'Bigram: P(w_k | w_{k−1}).', related: 'Chain rule', deep: '<p>Longer n captures more context but makes counts sparser.</p>' },
      { term: 'Maximum-likelihood estimate', alias: ['mle', 'maximum likelihood', 'relative frequency', 'bigram probability'], def: 'P(w | v) = C(v w) / C(v).', purpose: 'Fit the training data exactly.', how: 'Count and normalise.', example: 'P(the | buy) = 1/2 in the house corpus.', related: 'Smoothing', deep: '<p>MLE maximises the likelihood of the training set and gives zero to anything unseen.</p>' },
      { term: 'Laplace and add-k smoothing', alias: ['laplace', 'add-one', 'add one', 'add-k', 'additive smoothing', 'reconstituted counts'], def: 'Add 1 (or k) to every count before normalising.', purpose: 'Remove zeros.', how: '(C + 1)/(C(v) + V).', example: 'P(is | There) drops from 1 to 2/12 (V = 11).', related: 'Good–Turing', deep: '<p>Add-one moves too much mass to unseen events; reconstituted counts c* = (C + 1)C(v)/(C(v) + V) show how much.</p>' },
      { term: 'Good–Turing smoothing', alias: ['good-turing', 'good turing', 'frequency of frequencies', 'n_c', 'things seen once'], def: 'Re-estimate a count c as c* = (c + 1)N_{c+1}/N_c and give unseen events N₁/N.', purpose: 'Use things seen once to estimate things never seen.', how: 'Frequency of frequencies.', example: '18 fish, 3 species seen once → P(new species) = 3/18.', related: 'Kneser–Ney', deep: '<p>For large c the N_c are noisy, so simple Good–Turing smooths them or keeps raw counts above a threshold.</p>' },
      { term: 'Interpolation and backoff', alias: ['interpolation', 'backoff', 'katz backoff', 'stupid backoff', 'lambda', 'held-out'], def: 'Interpolation mixes orders with weights λ; backoff uses a lower order only if the higher has no count.', purpose: 'Use whatever context has evidence.', how: 'Tune λ on held-out data.', example: '0.6·P(tri) + 0.3·P(bi) + 0.1·P(uni).', related: 'Kneser–Ney', deep: '<p>Katz backoff discounts so the probabilities still sum to one; “stupid backoff” for web-scale data does not.</p>' },
      { term: 'Kneser–Ney and perplexity', alias: ['kneser-ney', 'kneser ney', 'absolute discounting', 'continuation probability', 'perplexity', 'branching factor'], def: 'KN subtracts a discount d and backs off to a continuation probability; perplexity is P(test)^(−1/N).', purpose: 'Best n-gram smoothing; standard evaluation.', how: 'P_cont counts distinct left contexts; PP from log probabilities.', example: '“Francisco” follows few words, so its P_cont is small.', related: 'Language model', deep: '<p>Perplexity is the weighted average branching factor: a PP of 100 is as uncertain as choosing among 100 equally likely words.</p>' }
    ],
    G: function () {
      const N = VCS.nlp, S = N.DATA.bigramCorpus.map(s => s.split(' ')), M = N.ngramModel(S, 2), t1 = 'They buy a big house'.split(' '), t2 = 'They buy a new house'.split(' ');
      const P = (h, w, m) => N.ngramProb(M, h, w, m), s1 = N.sentenceProb(M, t1), s2 = N.sentenceProb(M, t2), l2 = N.sentenceProb(M, t2, 'laplace'), k2 = N.sentenceProb(M, t2, 'kn');
      const U = N.DATA.unigram, u = N.unigramPhrase(U.counts, U.total, ['the', 'computer', 'keyboard']);
      const gt = N.goodTuring({ 1: 3, 2: 1, 3: 1, 10: 1 }, 18);
      const ppL = N.perplexity(M, [t1, t2], 'laplace'), ppK = N.perplexity(M, [t1, t2], 'kn');
      const big = [['There', 'is'], ['I', 'buy'], ['buy', 'the'], ['<s>', 'I'], ['<s>', 'buy'], ['house', '</s>'], ['big', '</s>']];
      return {
        intro: 'Bigram model from “There is a big house”, “I buy a house”, “They buy the new house”; a unigram model from word counts; Good–Turing on a fishing example.',
        steps: [
          ['Bigram MLE', `<div class="calc">${big.map(([h, w]) => `P(${w} | ${h}) = ${(M.grams.get(h + '|' + w) || 0)}/${M.ctx.get(h) || 0} = ${P(h, w, 'mle').toFixed(2)}`).join('<br>')}</div>`],
          ['P(They buy a big house)', `<div class="calc">${s1.factors.map(f => f.p.toFixed(3)).join(' × ')} = ${s1.p.toFixed(4)}</div>`],
          ['P(They buy a new house)', `<div class="calc">P(new | a) = 0 → ${s2.p}</div>`],
          ['Smoothed', `<div class="calc">Laplace (V = ${M.V}): ${l2.p.toExponential(3)} · Kneser–Ney (d = 0.75): ${k2.p.toExponential(3)}</div>`],
          ['Perplexity of the two test sentences', `<div class="calc">Laplace ${ppL.toFixed(2)} · Kneser–Ney ${ppK.toFixed(2)}</div>`],
          ['Unigram model, 100 words', `<div class="calc">P(the computer keyboard) = ${u.ps.map(p => p.toFixed(2)).join(' × ')} = ${u.p.toFixed(4)}</div>`],
          ['Good–Turing (10 carp, 3 perch, 2 whitefish, 1 trout, 1 salmon, 1 eel)', `<div class="calc">P(unseen) = N₁/N = 3/18 = ${gt.p0.toFixed(3)} · c*(1) = 2·N₂/N₁ = ${gt.cstar[1].toFixed(3)} → P(trout) = ${(gt.cstar[1] / 18).toFixed(3)}</div>`]
        ],
        result: `<p>The MLE bigram model gives ${s1.p.toFixed(4)} to one sentence and 0 to the other. Smoothing makes both possible, and Kneser–Ney has the lower perplexity (${ppK.toFixed(2)} vs ${ppL.toFixed(2)}).</p>`,
        interpret: 'Add-one hands a large share of the mass to the many unseen bigrams. Discounting takes a little from each seen bigram and spreads it more carefully.',
        tryit: ['In the same corpus, what is P(house | a) by MLE?', '<div class="calc">C(a house) / C(a) = 1/2 = <span class="hl">0.5</span></div>'],
        verify: { V: M.V, big: big.map(([h, w]) => +P(h, w, 'mle').toFixed(4)), s1: +s1.p.toFixed(6), s2: s2.p, lap: +l2.p.toExponential(4), kn: +k2.p.toExponential(4), ppL: +ppL.toFixed(3), ppK: +ppK.toFixed(3), uni: +u.p.toFixed(6), gt: [+gt.p0.toFixed(4), +gt.cstar[1].toFixed(4)] }
      };
    },
    H: {
      tables: [
        { title: 'Smoothing methods', head: ['Method', 'Idea', 'Weakness'], rows: [['Laplace (add-1)', 'Add one to every count', 'Too much mass to unseen'], ['Add-k', 'Add a fraction k', 'k must be tuned'], ['Good–Turing', 'Use N₁ to estimate unseen', 'N_c noisy for large c'], ['Interpolation', 'Mix orders with λ', 'λ tuned on held-out data'], ['Backoff (Katz)', 'Lower order only if needed', 'Needs discounting to normalise'], ['Kneser–Ney', 'Discount + continuation probability', 'More bookkeeping']] },
        { title: 'Unigram, bigram, trigram', head: ['Model', 'Context', 'Parameters (V words)', 'Sparsity'], rows: [['Unigram', 'None', 'V', 'Low'], ['Bigram', '1 word', 'V²', 'Medium'], ['Trigram', '2 words', 'V³', 'High']] }
      ],
      choose: { options: ['MLE', 'Laplace', 'Kneser–Ney'], questions: [['Quick classroom example with no unseen test bigrams', [3, 1, 1], [1, 0, 0], 'MLE is exact on seen data.'], ['Naive Bayes text classifier', [0, 3, 1], [0, 1, 0], 'Add-one is standard there.'], ['Best perplexity for a speech recogniser', [0, 0, 3], [0, 0, 1], 'KN.']] }
    },
    I: {
      adv: [['Simple and fast', 'Counting and lookup.'], ['Interpretable', 'Every probability is a ratio.'], ['Good local fluency', 'Captures collocations.'], ['Strong baselines', 'KN 5-grams still competitive in some settings.']],
      dis: [['Sparsity', 'Most n-grams unseen.'], ['No long-range context', 'Fixed window.'], ['Huge tables', 'V^n parameters.']],
      lim: [['Unknown words', 'Need <UNK>.'], ['Domain shift', 'Counts from one genre.'], ['No meaning', 'Similar words are unrelated symbols.']],
      apps: [['Speech recognition', ''], ['Spelling correction', ''], ['Machine translation', ''], ['Autocomplete', '']]
    },
    J: {
      defs: [['Markov assumption', `The next word depends ${kw('only on the previous n − 1 words')}.`], ['Smoothing', `${kw('Moving probability mass')} from seen to unseen events.`], ['Perplexity', `${kw('Inverse probability')} of the test set normalised by length.`]],
      two: [['Why use log probabilities?', '<p>To avoid numerical underflow; products become sums.</p>'], ['Why is MLE a problem for unseen bigrams?', '<p>They get probability 0, so any sentence containing one gets 0.</p>'], ['What does Kneser–Ney’s continuation probability count?', '<p>The number of different words a word follows.</p>']],
      five: [['Build a bigram model from “There is a big house / I buy a house / They buy the new house” and score “They buy a big house”.', '<p>1/3 · 1 · 1/2 · 1/2 · 1 · 1 = 1/12 ≈ 0.083.</p>'], ['Explain Laplace smoothing and its drawback.', '<p>Add one to every count; moves too much mass to unseen n-grams.</p>']],
      ten: [['Explain n-gram language modelling: estimation, the zero-probability problem, three smoothing methods and perplexity-based evaluation.', '<p>Full answer.</p>']],
      numerical: [['Unigram counts the 20, computer 5, keyboard 8 in 100 words: P(the computer keyboard)?', '<div class="calc">0.2 × 0.05 × 0.08 = <span class="hl">0.0008</span></div>'], ['C(a house) = 1, C(a) = 2, V = 10: Laplace P(house | a)?', '<div class="calc">2/12 = <span class="hl">0.167</span></div>'], ['Test set of 4 words with probability 1/16 overall: perplexity?', '<div class="calc">(1/16)^(−1/4) = <span class="hl">2</span></div>']],
      marks: '<ul class="mb-0"><li>Chain rule and Markov: 2.</li><li>MLE and sentence probability: 3.</li><li>Smoothing: 3.</li><li>Perplexity: 2.</li></ul>',
      keywords: ['language model', 'chain rule', 'Markov assumption', 'unigram', 'bigram', 'trigram', '<s> </s>', 'MLE', 'log space', 'zero probability', '<UNK>', 'Laplace', 'add-k', 'reconstituted counts', 'Good–Turing', 'interpolation', 'backoff', 'absolute discounting', 'Kneser–Ney', 'continuation probability', 'perplexity', 'held-out set']
    },
    K: [
      { t: 'num', q: 'Unigram model over 100 words: the 20, computer 5, keyboard 8. P(the computer keyboard)? (4 d.p.)', a: 0.0008, tol: 0.00005, why: '0.2 × 0.05 × 0.08.' },
      { t: 'num', q: 'Corpus “There is a big house / I buy a house / They buy the new house”: P(the | buy) by MLE?', a: 0.5, tol: 0.001, why: 'buy is followed by a once and the once.' },
      { t: 'num', q: 'Same corpus: P(I | <s>)? (2 d.p.)', a: 0.33, tol: 0.01, why: '1 of 3 sentences starts with I.' },
      { t: 'num', q: 'Same corpus: P(They buy a big house) with <s> and </s>? (3 d.p.)', a: 0.083, tol: 0.001, why: '1/3 · 1 · 1/2 · 1/2 · 1 · 1.' },
      { t: 'tf', q: 'True or false: with MLE, “They buy a new house” has probability 0 in that corpus.', a: true, why: '“a new” never occurs.' },
      { t: 'mcq', q: 'Laplace smoothing estimates P(w | v) as…', o: ['(C(v w) + 1) / (C(v) + V)', 'C(v w) / C(v)', '(C(v w) + 1) / C(v)', 'C(v w) / N'], a: 0, why: 'Add one to each of V outcomes.', no: [null, 'That is MLE.', 'Does not normalise.', 'Joint, not conditional.'] },
      { t: 'mcq', q: 'Kneser–Ney’s continuation probability of w is based on…', o: ['How many distinct words precede w', 'How often w occurs', 'Its length', 'Its position'], a: 0, why: 'Novel continuation.', no: [null, 'That is the unigram.', 'No.', 'No.'] },
      { t: 'fill', q: 'Good–Turing estimates the total probability of unseen events as N₁ / ____.', a: ['N'], why: 'Things seen once over the total.' },
      { t: 'match', q: 'Match the term.', o: [['Perplexity', 'P(test)^(−1/N)'], ['Interpolation', 'Weighted mix of orders'], ['Backoff', 'Use lower order only if needed'], ['<UNK>', 'Token for unknown words']], why: 'Definitions.' },
      { t: 'order', q: 'Order building and evaluating an LM.', o: ['Split into training, dev and test', 'Count n-grams in training data', 'Smooth the estimates', 'Tune λ or d on dev', 'Report perplexity on test'], why: 'Standard methodology.' },
      { t: 'scn', q: 'Model A has perplexity 120 and model B 85 on the same test set. Which is better?', o: ['B', 'A', 'They are equal', 'Cannot tell without accuracy'], a: 0, why: 'Lower perplexity is better.', no: [null, 'Higher is worse.', 'They differ.', 'Perplexity is the intrinsic measure.'] }
    ],
    L: { scenario: 'Explain how to build and evaluate an n-gram language model.', model: '<p>“A <b>language model</b> uses the chain rule, P(w₁…w_n) = Π P(w_k | history). The <b>Markov assumption</b> shortens the history to the last word (bigram). With <b>MLE</b>, P(w | v) = C(v w)/C(v), counting with &lt;s&gt; and &lt;/s&gt;. For ‘There is a big house / I buy a house / They buy the new house’, P(They buy a big house) = 1/3·1·1/2·1/2·1·1 = 1/12. But ‘They buy a new house’ gets <b>0</b> because ‘a new’ was never seen. <b>Smoothing</b> fixes this. <b>Laplace</b> adds one to every count, which is simple but too generous to unseen events. <b>Good–Turing</b> uses N₁/N for unseen mass. <b>Interpolation</b> and <b>backoff</b> mix orders. <b>Kneser–Ney</b> discounts and uses continuation counts. Models are compared by <b>perplexity</b> on a held-out test set, P(test)^(−1/N), where lower is better, and log probabilities avoid underflow.”</p>', checklist: ['Chain rule', 'Markov', 'MLE with <s>, </s>', 'Zero problem', 'Smoothing methods', 'Perplexity', 'Log space'] },
    M: {
      myths: [['Unseen means impossible.', 'Only for unsmoothed MLE.', ''], ['Add-one is the best smoothing.', 'It over-smooths; KN is better.', ''], ['Higher perplexity is better.', 'Lower is better.', ''], ['Longer n is always better.', 'Sparsity grows with n.', ''], ['Perplexity can compare different vocabularies.', 'Only with the same vocabulary and test set.', '']],
      sheet: { def: 'Probability of word sequences from n-gram counts.', flow: 'count → MLE → smooth → score (log) → perplexity', points: ['P(w|v) = C(vw)/C(v).', 'Pad with <s>, </s>.', 'Laplace: +1, +V.', 'GT: N₁/N unseen.', 'KN: discount + continuation.', 'PP = P^(−1/N), lower better.'], keywords: ['Markov', 'MLE', 'smoothing', 'perplexity'], formula: 'PP = P(w₁…w_N)^(−1/N)' }
    }
  });
})();
