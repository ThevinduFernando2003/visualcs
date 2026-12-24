/* VisualCS content — part-of-speech tagging: word classes (open and closed), tagsets (Penn Treebank 45, Brown 87), tag ambiguity, rule-based tagging (ENGTWOL lexicon plus negative constraints), transformation-based (Brill) tagging, and HMM tagging: the two independence assumptions, transition A and emission B probabilities estimated by counting, the Viterbi algorithm with backpointers, the “race” example and the forward algorithm (sections A–M). Simulation: js/viz/pos-tagging-hmm.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('pos-tagging-hmm', {
    tagline: 'Is “back” a verb, an adverb or a noun? A <b>hidden Markov model</b> says tags follow tags and words are emitted by tags. The <b>Viterbi</b> algorithm finds the most probable tag sequence through a trellis in O(n·T²).',
    A: {
      what: '<p><b>Part-of-speech (POS) tagging</b> assigns each token its word class: noun, verb, adjective, adverb, preposition, determiner, pronoun, conjunction, auxiliary and so on. Word classes are defined by <b>distribution</b> (they appear in the same contexts) and <b>morphology</b> (they take the same affixes), not by meaning. <b>Open classes</b> (nouns, verbs, adjectives, adverbs) keep gaining new words. <b>Closed classes</b> (prepositions, determiners, pronouns, auxiliaries, conjunctions, particles) are small, fixed sets of function words. Tagsets vary in detail: the <b>Penn Treebank</b> uses 45 tags (NN, NNS, NNP, VB, VBD, VBZ, MD, DT, IN, JJ, RB …), Brown 87 and CLAWS more.</p><p>Tagging is hard because common words are ambiguous: “back” can be JJ (the back door), NN (on my back), RB (win the voters back) or VB (promised to back the bill). Three families of taggers exist:</p><ul><li><b>Rule-based</b> taggers such as ENGTWOL look up every possible tag in a lexicon, then apply hand-written <b>negative constraints</b> that eliminate impossible tags in context.</li><li><b>Transformation-based (Brill)</b> tagging starts from the most frequent tag for each word, then applies learned rewrite rules such as “change NN to VB when the previous tag is TO”.</li><li><b>HMM</b> taggers are probabilistic, built on two assumptions. A word depends only on its own tag, with emission B: P(w_i | t_i). A tag depends only on the previous tag, with transition A: P(t_i | t_{i−1}). Both are estimated by counting a tagged corpus, for example P(VB | MD) = C(MD, VB) / C(MD).</li></ul><p>The best tag sequence maximises Π P(w_i | t_i) P(t_i | t_{i−1}). The <b>Viterbi algorithm</b> finds it by dynamic programming. v_t(j) = max_i v_{t−1}(i)·a_{ij}·b_j(o_t) keeps only the best path into each state, with a backpointer, and the answer is read back from the best final state. The <b>forward algorithm</b> replaces max with sum to get the total probability of the sentence.</p>',
      why: 'Tags generalise over words and feed parsing, named-entity recognition, speech synthesis (OBject vs obJECT), information extraction and machine translation. Viterbi is the template for every sequence-labelling decoder.',
      problem: 'Choose one tag per word when many words have several possible tags, using the word itself and the tags around it.',
      where: 'Parsers and NER pipelines, text-to-speech pronunciation (lead, insult, content), grammar checkers, keyword extraction, corpus linguistics.',
      happens: 'Tokens → possible tags from a lexicon → score sequences with transition × emission → Viterbi trellis column by column → backtrace → tags.',
      model: '<b>A detective reading footprints:</b> you cannot see who walked (the hidden tags), only the prints (the words). Knowing who usually follows whom (transitions) and what prints each person leaves (emissions), you reconstruct the most likely line of walkers, keeping only the best story for each person at each step.',
      outcomes: ['Distinguish open and closed classes and read Penn tags.', 'Explain why tagging is ambiguous.', 'Describe rule-based (ENGTWOL) and Brill tagging.', 'Estimate HMM transition and emission probabilities by counting.', 'Run the Viterbi algorithm with backpointers.', 'Compare Viterbi (max) and forward (sum).']
    },
    B: {
      title: '“Secretariat is expected to race tomorrow”',
      story: 'A text-to-speech system had to decide whether “race” was a noun or a verb, because a tagging error also breaks the parse that follows. A most-frequent-tag baseline chose NN: “race” is a noun more often than a verb, and that baseline is right about 92% of the time overall. The HMM looked at the context instead. After TO, a verb is common: P(VB | TO) = 0.83, against P(NN | TO) = 0.00047. The emissions slightly favoured the noun, P(race | NN) = 0.00057 against P(race | VB) = 0.00012. The next tag, NR for “tomorrow”, follows a verb with probability 0.0027 and a noun with 0.0012. Multiplying, the verb path scored 2.7 × 10⁻⁷ and the noun path 3.2 × 10⁻¹⁰, about 840 times smaller. The tagger output race/VB, and the parser built the right tree.',
      life: [['🗣️', 'OBject vs obJECT', 'Pronunciation needs the tag.'], ['🕵️', 'Footprints', 'Hidden states, visible words.'], ['🧩', 'Fill-in test', 'The ___ cat sat: substitution test.'], ['📖', 'Dictionary entries', 'n., v., adj.'], ['🔁', 'Autocomplete', 'Pronouns are followed by verbs.']],
      tech: [['Penn Treebank tagset', '45 tags', ''], ['NLTK, spaCy taggers', 'Statistical / neural', ''], ['ENGTWOL', 'Constraint grammar', ''], ['Universal Dependencies POS', '17 cross-language tags', '']],
      map: [['Who walked', 'Hidden tag', ''], ['Footprint', 'Observed word', ''], ['Who follows whom', 'Transition A', ''], ['Print each leaves', 'Emission B', ''], ['Best story so far', 'Viterbi cell', '']],
      reality: 'HMMs reach about 96–97% accuracy on English news; neural taggers about 97–98%. The remaining errors are hard cases such as particle vs preposition and noun vs adjective.'
    },
    C: {
      intro: 'The HMM decomposition and the Viterbi recurrence.',
      math: `<div class="formula">t̂<sub>1:n</sub> = argmax Π<sub>i</sub> P(w<sub>i</sub> | t<sub>i</sub>) · P(t<sub>i</sub> | t<sub>i−1</sub>) &nbsp;·&nbsp; a<sub>ij</sub> = C(t<sub>i</sub>, t<sub>j</sub>) / C(t<sub>i</sub>) &nbsp;·&nbsp; b<sub>j</sub>(w) = C(t<sub>j</sub>, w) / C(t<sub>j</sub>)</div>
        <div class="formula">Viterbi: v<sub>1</sub>(j) = π<sub>j</sub> b<sub>j</sub>(o<sub>1</sub>) &nbsp;·&nbsp; v<sub>t</sub>(j) = max<sub>i</sub> v<sub>t−1</sub>(i) a<sub>ij</sub> b<sub>j</sub>(o<sub>t</sub>) &nbsp;·&nbsp; bt<sub>t</sub>(j) = argmax<sub>i</sub> … &nbsp;·&nbsp; O(n·T²)</div>
        <div class="formula">forward: α<sub>t</sub>(j) = Σ<sub>i</sub> α<sub>t−1</sub>(i) a<sub>ij</sub> b<sub>j</sub>(o<sub>t</sub>) &nbsp;·&nbsp; P(O) = Σ<sub>j</sub> α<sub>n</sub>(j)</div>`,
      diagram: {
        w: 1100, h: 210, title: 'HMM tagging', desc: 'Hidden tags emit words; Viterbi recovers the tags.',
        nodes: [['c', 10, 75, 160, 60, 'Tagged corpus', 'word/TAG', 'blue'], ['a', 210, 10, 180, 60, 'Transitions A', 'P(tag | prev tag)', 'purple'], ['b', 210, 140, 180, 60, 'Emissions B', 'P(word | tag)', 'purple'], ['v', 440, 75, 200, 60, 'Viterbi trellis', 'max, backpointers', 'amber'], ['bt', 690, 75, 170, 60, 'Backtrace', 'best final state', 'amber'], ['t', 900, 75, 190, 60, 'Tag sequence', 'NNP MD VB DT NN', 'green']],
        edges: [['c', 'a', 'count'], ['c', 'b', 'count'], ['a', 'v', ''], ['b', 'v', ''], ['v', 'bt', ''], ['bt', 't', '']]
      },
      legend: [['purple', 'Model'], ['amber', 'Decoding'], ['green', 'Output']]
    },
    D: {
      intro: 'Use the textbook HMM for “Janet will back the bill”, or train one from your own tagged text. Watch the possible tags per word, the transition and emission tables, then the Viterbi trellis filled column by column with backpointers and the final backtrace.',
      whatif: 'In your own corpus, tag “race” after “to” as a verb more often. Does the decoded tag change?',
      reality: 'Real HMM taggers use trigram transitions, suffix-based guesses for unknown words and beam pruning of the trellis.'
    },
    E: [
      ['Word classes', 'Open vs closed; tagsets.', 'What to predict.', 'Penn 45 tags', 'Words', 'Possible tags', 'Ambiguity.'],
      ['Ambiguity & rules', 'Lexicon + constraints.', 'Rule-based taggers.', 'back = JJ/NN/RB/VB', 'Sentence', 'Remaining tags', 'HMM.'],
      ['HMM parameters', 'A and B by counting.', 'Probabilistic model.', 'P(VB | MD) = 0.80', 'Tagged corpus', 'Tables', 'Viterbi.'],
      ['Viterbi columns', 'max over previous states.', 'Dynamic programming.', 'v_t(j)', 'Trellis', 'Best scores', 'Backtrace.'],
      ['Backtrace', 'Follow pointers.', 'Recover the path.', 'NNP MD VB DT NN', 'Pointers', 'Tags', 'Forward.'],
      ['Forward & race', 'Sum vs max; context wins.', 'Compare.', 'VB 2.7e−7 vs NN 3.2e−10', 'HMM', 'P(sentence)', 'Done.']
    ],
    F: [
      { term: 'Part of speech', alias: ['part of speech', 'pos', 'word class', 'lexical category', 'open class', 'closed class', 'function word'], def: 'A class of words that behave alike in distribution and morphology.', purpose: 'Generalise over words.', how: 'Substitution test: words that fit the same slot.', example: 'The ___ cat sat: an adjective slot.', related: 'Tagset', deep: '<p>Open classes accept new words (nouns, verbs, adjectives, adverbs); closed classes are fixed function words.</p>' },
      { term: 'Tagset', alias: ['tagset', 'penn treebank', 'brown corpus', 'claws', 'nn', 'vb', 'nnp', 'dt', 'jj', 'md'], def: 'The inventory of tags a tagger uses.', purpose: 'Define the task.', how: 'Choose granularity for the application.', example: 'Penn: 45 tags; Brown: 87.', related: 'POS tagging', deep: '<p>Fine tagsets encode morphology (VBD past, VBZ 3rd-person singular), which helps parsing.</p>' },
      { term: 'Rule-based tagging', alias: ['rule-based tagging', 'engtwol', 'constraint grammar', 'negative constraints'], def: 'Assign all lexicon tags, then eliminate tags with hand-written contextual constraints.', purpose: 'Linguistically controlled tagging.', how: 'Two stages: lexicon, then constraints.', example: 'Eliminate ADV for “that” unless it modifies an adjective.', related: 'Brill tagger', deep: '<p>ENGTWOL used about 3,700 constraints and is still very accurate on its own tagset.</p>' },
      { term: 'Transformation-based tagging', alias: ['brill', 'brill tagger', 'transformation-based learning', 'tbl'], def: 'Start with the most frequent tag, then apply learned rules that fix errors in context.', purpose: 'Learn readable rules from data.', how: 'Greedily pick the rule that fixes the most errors.', example: 'NN → VB when the previous tag is TO.', related: 'Rule-based tagging', deep: '<p>Combines data-driven learning with interpretable output.</p>' },
      { term: 'Hidden Markov model', alias: ['hmm', 'hidden markov model', 'transition probability', 'emission probability', 'observation likelihood'], def: 'A model where hidden states (tags) follow a Markov chain and each emits an observation (word).', purpose: 'Probabilistic sequence labelling.', how: 'π, A = P(t_j | t_i), B = P(w | t).', example: 'P(VB | MD) = 0.7968.', related: 'Viterbi', deep: '<p>Its two assumptions are output independence (word depends only on its tag) and the first-order Markov assumption on tags.</p>' },
      { term: 'Viterbi algorithm', alias: ['viterbi', 'trellis', 'backpointer', 'decoding', 'most probable path'], def: 'Dynamic programming that finds the most probable hidden-state sequence.', purpose: 'Decode HMM tags.', how: 'v_t(j) = max_i v_{t−1}(i) a_ij b_j(o_t) with backpointers.', example: 'Janet/NNP will/MD back/VB the/DT bill/NN.', related: 'Forward algorithm', deep: '<p>Time O(n·T²) instead of the T^n sequences of brute force.</p>' },
      { term: 'Forward algorithm', alias: ['forward algorithm', 'forward probability', 'alpha', 'likelihood'], def: 'Like Viterbi but sums over previous states to get the total probability of the observations.', purpose: 'Likelihood and training (Baum–Welch).', how: 'α_t(j) = Σ_i α_{t−1}(i) a_ij b_j(o_t).', example: 'P(Janet will back the bill) over all tag paths.', related: 'Viterbi', deep: '<p>Forward ≥ Viterbi probability, since the best path is one term of the sum.</p>' }
    ],
    G: function () {
      const N = VCS.nlp, H = N.DATA.hmm, V = N.viterbi(H.words, H.tags, H.pi, H.A, H.B), F = N.forward(H.words, H.tags, H.pi, H.A, H.B);
      const vb = 0.83 * 0.00012 * 0.0027, nn = 0.00047 * 0.00057 * 0.0012;
      const tr = N.hmmTrain([[['the', 'DT'], ['dog', 'NN'], ['barks', 'VBZ']], [['the', 'DT'], ['old', 'JJ'], ['dog', 'NN'], ['sleeps', 'VBZ']], [['a', 'DT'], ['dog', 'NN'], ['runs', 'VBZ']]]);
      const col = k => H.tags.map((t, j) => [t, V.V[k][j]]).filter(x => x[1] > 0).map(([t, v]) => `${t} ${v.toExponential(3)}`).join(', ');
      return {
        intro: 'The textbook HMM with tags NNP, MD, VB, JJ, NN, RB, DT decodes “Janet will back the bill”; then the “race” comparison and a tiny trained HMM.',
        steps: [
          ['Column 1 (Janet)', `<div class="calc">v₁(j) = π_j · b_j(Janet): ${col(0)}</div>`],
          ['Column 2 (will)', `<div class="calc">${col(1)}<br>v₂(MD) = v₁(NNP) · P(MD|NNP) · P(will|MD) = 8.854e−6 × 0.0110 × 0.308431</div>`],
          ['Columns 3–5', `<div class="calc">back: ${col(2)}<br>the: ${col(3)}<br>bill: ${col(4)}</div>`],
          ['Backtrace', `<div class="calc">${H.words.map((w, k) => `${w}/${V.path[k]}`).join(' ')} with P = ${V.prob.toExponential(4)}</div>`],
          ['Forward (sum over all paths)', `<div class="calc">P(sentence) = ${F.toExponential(4)} ≥ best path ${V.prob.toExponential(4)}</div>`],
          ['race after “to”', `<div class="calc">VB: 0.83 × 0.00012 × 0.0027 = ${vb.toExponential(2)}<br>NN: 0.00047 × 0.00057 × 0.0012 = ${nn.toExponential(2)} → VB wins (${(vb / nn).toFixed(0)}×)</div>`],
          ['Counting a tiny corpus', `<div class="calc">P(NN | DT) = ${tr.A.DT.NN.toFixed(3)} · P(JJ | DT) = ${tr.A.DT.JJ.toFixed(3)} · P(dog | NN) = ${tr.B.NN.dog.toFixed(3)} · π(DT) = ${tr.pi.DT}</div>`]
        ],
        result: `<p>Viterbi tags <b>${V.path.join(' ')}</b>: “back” is a verb after the modal “will”, and “bill” is a noun after “the”.</p>`,
        interpret: 'A word’s own emission probability is not enough: VB wins for “back” because MD → VB is very likely (0.7968), even though RB has the larger emission for “back” (0.0104 vs 0.00067).',
        tryit: ['Brute force over 7 tags for 5 words checks how many sequences? Viterbi does about how many cell updates?', '<div class="calc">7⁵ = <span class="hl">16,807</span> sequences vs 5 × 7² = <span class="hl">245</span></div>'],
        verify: { path: V.path, prob: +V.prob.toExponential(5), v1: +V.V[0][0].toExponential(5), v2md: +V.V[1][1].toExponential(5), fwd: +F.toExponential(5), race: [+vb.toExponential(3), +nn.toExponential(3)], tr: [tr.A.DT.NN, tr.A.DT.JJ, tr.B.NN.dog] }
      };
    },
    H: {
      tables: [
        { title: 'Common Penn Treebank tags', head: ['Tag', 'Meaning', 'Example'], rows: [['NN / NNS', 'Noun, singular / plural', 'bill / bills'], ['NNP', 'Proper noun', 'Janet'], ['VB / VBD / VBZ', 'Verb base / past / 3sg present', 'back / backed / backs'], ['MD', 'Modal', 'will, can'], ['JJ', 'Adjective', 'big'], ['RB', 'Adverb', 'quickly, back'], ['DT', 'Determiner', 'the, a'], ['IN', 'Preposition / subordinator', 'of, in, because'], ['TO', '“to”', 'to'], ['PRP', 'Personal pronoun', 'I, she']] },
        { title: 'Tagger families', head: ['', 'Rule-based (ENGTWOL)', 'Brill (TBL)', 'HMM'], rows: [['Knowledge', 'Hand-written constraints', 'Learned rewrite rules', 'Probabilities from counts'], ['Start', 'All lexicon tags', 'Most frequent tag', 'All tags in trellis'], ['Decision', 'Eliminate', 'Transform', 'Viterbi argmax'], ['Interpretable', 'Yes', 'Yes', 'Partly']] }
      ],
      choose: { options: ['Most-frequent-tag baseline', 'Brill tagger', 'HMM + Viterbi'], questions: [['A quick 90% baseline', [3, 1, 1], [1, 0, 0], 'Simple.'], ['Readable correction rules learned from data', [0, 3, 1], [0, 1, 0], 'TBL.'], ['Probabilistic tagging using tag context', [0, 1, 3], [0, 0, 1], 'HMM.']] }
    },
    I: {
      adv: [['Context-aware', 'Transitions use neighbours.'], ['Efficient decoding', 'O(n·T²).'], ['Trainable by counting', 'Needs only a tagged corpus.'], ['Probabilities', 'Confidence available.']],
      dis: [['Strong independence assumptions', 'Word depends only on its tag.'], ['Unknown words', 'Zero emissions.'], ['Short context', 'One previous tag (bigram).']],
      lim: [['Needs annotated data', 'Treebanks are costly.'], ['Hard ambiguities', 'Particle vs preposition.'], ['Tagset mismatch', 'Different corpora, different tags.']],
      apps: [['Parsing pipelines', ''], ['Text-to-speech', ''], ['Named-entity recognition', ''], ['Information extraction', '']]
    },
    J: {
      defs: [['POS tagging', `Assigning each token its ${kw('word class')}.`], ['Emission probability', `${kw('P(word | tag)')}.`], ['Viterbi', `${kw('Dynamic programming')} for the most probable tag sequence.`]],
      two: [['Open vs closed classes?', '<p>Open accept new words (nouns, verbs…); closed are fixed function words (prepositions, determiners…).</p>'], ['What are the two HMM assumptions?', '<p>A word depends only on its tag; a tag depends only on the previous tag.</p>'], ['How do you estimate P(VB | MD)?', '<p>C(MD followed by VB) / C(MD).</p>']],
      five: [['Explain rule-based tagging with ENGTWOL.', '<p>Lexicon gives all tags; negative constraints eliminate those impossible in context.</p>'], ['Show why “race” after “to” is tagged VB.', '<p>0.83 × 0.00012 × 0.0027 = 2.7e−7 > 0.00047 × 0.00057 × 0.0012 = 3.2e−10.</p>']],
      ten: [['Describe HMM part-of-speech tagging: the model, parameter estimation and the Viterbi algorithm, with a worked example.', '<p>Full answer.</p>']],
      numerical: [['v₁(NNP) = π(NNP)·P(Janet|NNP) = 0.2767 × 0.000032?', '<div class="calc"><span class="hl">8.85 × 10⁻⁶</span></div>'], ['C(DT NN) = 12, C(DT) = 20: P(NN | DT)?', '<div class="calc"><span class="hl">0.6</span></div>'], ['Viterbi cell updates for 10 words, 45 tags?', '<div class="calc">10 × 45² = <span class="hl">20,250</span></div>']],
      marks: '<ul class="mb-0"><li>Classes and tagsets: 2.</li><li>Rule-based / Brill: 2.</li><li>HMM and estimation: 3.</li><li>Viterbi: 3.</li></ul>',
      keywords: ['part of speech', 'open class', 'closed class', 'tagset', 'Penn Treebank', 'ambiguity', 'ENGTWOL', 'negative constraints', 'Brill tagger', 'HMM', 'transition probability', 'emission probability', 'Markov assumption', 'Viterbi', 'trellis', 'backpointer', 'forward algorithm', 'most frequent tag baseline']
    },
    K: [
      { t: 'mcq', q: 'Which is a closed class?', o: ['Prepositions', 'Nouns', 'Verbs', 'Adjectives'], a: 0, why: 'Fixed set of function words.', no: [null, 'Open.', 'Open.', 'Open.'] },
      { t: 'mcq', q: 'An HMM tagger’s emission probability is…', o: ['P(word | tag)', 'P(tag | word)', 'P(tag | previous tag)', 'P(word | previous word)'], a: 0, why: 'Tags emit words.', no: [null, 'That is the posterior.', 'Transition.', 'A word bigram.'] },
      { t: 'num', q: 'C(MD) = 100 and C(MD, VB) = 80. P(VB | MD)?', a: 0.8, tol: 0.001, why: '80/100.' },
      { t: 'num', q: 'How many Viterbi cells for 5 words and 7 tags?', a: 35, tol: 0, why: '5 × 7.' },
      { t: 'tf', q: 'True or false: the Viterbi algorithm sums over all previous states.', a: false, why: 'It takes the max; the forward algorithm sums.' },
      { t: 'mcq', q: 'ENGTWOL tagging works by…', o: ['Assigning all lexicon tags then eliminating with constraints', 'Learning transformation rules', 'Counting bigrams of tags', 'Neural networks'], a: 0, why: 'Two-stage rule-based.', no: [null, 'Brill.', 'HMM.', 'No.'] },
      { t: 'fill', q: 'The Penn Treebank tagset has ____ tags.', a: ['45'], why: 'Standard English tagset.' },
      { t: 'match', q: 'Match the tag.', o: [['NNP', 'Proper noun'], ['MD', 'Modal'], ['DT', 'Determiner'], ['VBD', 'Verb, past tense']], why: 'Penn tags.' },
      { t: 'order', q: 'Order HMM tagging.', o: ['Count tag bigrams and word–tag pairs in a corpus', 'Normalise into A and B', 'Initialise column 1 with π·b', 'Fill columns with max and backpointers', 'Backtrace from the best final state'], why: 'Train then decode.' },
      { t: 'scn', q: '“race” after “to”: P(VB|TO)·P(race|VB) is far larger than P(NN|TO)·P(race|NN) even though P(race|NN) > P(race|VB). What decides it?', o: ['The transition from TO', 'The emission alone', 'Word length', 'Capitalisation'], a: 0, why: 'P(VB|TO) = 0.83 dominates.', no: [null, 'Emission favours NN.', 'Irrelevant.', 'Irrelevant.'] },
      { t: 'num', q: 'Brute-force tag sequences for 4 words with 3 possible tags each?', a: 81, tol: 0, why: '3⁴.' }
    ],
    L: { scenario: 'Explain HMM part-of-speech tagging with Viterbi.', model: '<p>“POS tagging labels each word with its class, using a tagset such as the Penn Treebank’s 45 tags. Many words are ambiguous: ‘back’ can be JJ, NN, RB or VB. An <b>HMM</b> treats tags as hidden states. The <b>transition</b> probability P(t_i | t_{i−1}) and the <b>emission</b> probability P(w_i | t_i) are estimated by counting a tagged corpus, for example P(VB | MD) = C(MD VB)/C(MD). The best sequence maximises Π P(w_i|t_i) P(t_i|t_{i−1}). <b>Viterbi</b> fills a trellis: the first column is π·b, and each later cell takes the max over previous states of v·a, times b, storing a <b>backpointer</b>. Backtracing from the best final cell gives Janet/NNP will/MD back/VB the/DT bill/NN. The cost is O(n·T²) instead of Tⁿ. The <b>forward algorithm</b> sums instead of maximising, to get P(sentence).”</p>', checklist: ['Word classes, tagset', 'Ambiguity', 'Two assumptions', 'Estimate A, B', 'Viterbi recurrence', 'Backtrace', 'Complexity'] },
    M: {
      myths: [['Parts of speech are defined by meaning.', 'By distribution and morphology.', ''], ['The most likely tag per word gives the best sequence.', 'Transitions change it.', ''], ['Viterbi enumerates all sequences.', 'It keeps one best path per state.', ''], ['HMMs need hand-written rules.', 'They are trained by counting.', ''], ['Forward and Viterbi give the same number.', 'Forward sums all paths, so it is larger.', '']],
      sheet: { def: 'Label each word with its class using tag context.', flow: 'count A, B → trellis (max) → backpointers → tags', points: ['Open vs closed classes.', 'Penn: 45 tags.', 'ENGTWOL: lexicon + constraints.', 'Brill: transformation rules.', 'A = P(t|t′), B = P(w|t).', 'Viterbi O(n·T²).'], keywords: ['HMM', 'Viterbi', 'emission', 'transition'], formula: 'v_t(j) = max_i v_{t−1}(i) a_ij b_j(o_t)' }
    }
  });
})();
