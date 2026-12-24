/* VisualCS content — foundations of natural language processing: analysis, generation and acquisition, NLP vs computational linguistics, the levels of linguistic representation (phonetics and phonology, morphology, lexical analysis, syntax, semantics, pragmatics, discourse), ambiguity at every level, morphemes and language types, tokenisation, word types and tokens, Zipf's law (rank × frequency), frequency of frequencies and Heaps' law (sections A–M). Simulation: js/viz/nlp-foundations.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('nlp-foundations', {
    tagline: 'Language is ambiguous at every level, from sounds to discourse, and that is what makes NLP hard. Count the words in any text and a few of them are very common while most appear only once: <b>Zipf’s law</b>, frequency ∝ 1 / rank.',
    A: {
      what: '<p><b>Natural language processing</b> automates the <b>analysis</b> (understanding, NLU), <b>generation</b> (NLG) and <b>acquisition</b> of human language. Analysis turns text or speech into a representation that supports action. Generation turns a representation back into language. Acquisition builds the representations and algorithms from knowledge and data. NLP focuses on the technology. <b>Computational linguistics</b> uses computers to study and model language itself. Both work through the <b>levels of linguistic representation</b>:</p><ul><li><b>phonetics and phonology</b> (sounds and phonemes);</li><li><b>morphology</b> (morphemes inside words);</li><li><b>lexical analysis</b> (words, their classes and senses);</li><li><b>syntax</b> (hierarchical structure);</li><li><b>semantics</b> (meaning);</li><li><b>pragmatics</b> (meaning in context);</li><li><b>discourse</b> (links across sentences, such as who “they” refers to).</li></ul><p>Every level is <b>ambiguous</b>. “It is easy to recognise speech” sounds like “it is easy to wreck a nice beach” (acoustic). “I saw her duck” is lexical. “I saw the man with the telescope” is attachment. “Students gave presentations for the teachers. They liked them.” is anaphora. Richness (many ways to say one thing), noise and the diversity of over 7,000 languages add to the difficulty.</p><p>Counting is the first statistical tool. A <b>token</b> is one occurrence of a word; a <b>type</b> is a distinct word. Rank the types by frequency and <b>Zipf’s law</b> appears: f·r ≈ constant, a straight line of slope about −1 on log–log axes. Most types are rare (hapax legomena occur once), which is why <b>frequency of frequencies</b> and vocabulary growth, <b>Heaps’ law</b> V ≈ K·N^β, matter for every model that follows.</p>',
      why: 'Every later technique (tagging, parsing, language models, embeddings) is a way of resolving ambiguity using structure or statistics, and Zipf’s law explains why data sparsity never goes away.',
      problem: 'Map noisy, ambiguous, endlessly varied language onto representations a program can act on, and understand the statistics of the words it is made of.',
      where: 'Search engines, assistants, machine translation, spell checkers, captioning (speech-to-text), sentiment monitoring, chatbots and exam graders.',
      happens: 'Text → tokenise → normalise (case, lemmas, stems) → morphology → part-of-speech → parse → meaning → use in context.',
      model: '<b>An onion of meaning:</b> each layer, from sounds and letters to words, phrases, sentences and conversation, has its own puzzles. Peeling one layer correctly depends on guesses about the next one out.',
      outcomes: ['Define NLP, NLU, NLG and computational linguistics.', 'Name the levels of linguistic representation.', 'Classify ambiguity (acoustic, lexical, syntactic, semantic, anaphoric).', 'Split words into free and bound morphemes.', 'Count tokens and types and rank words.', 'Apply Zipf’s law, frequency of frequencies and Heaps’ law.']
    },
    B: {
      title: 'The headline that meant two things',
      story: 'A newsroom tool tagged the headline “Red Tape Holds Up New Bridge” as a story about construction methods: its parser read “holds up” as “supports”. Readers meant “delays”. The same week it flagged “Farmer Bill Dies in House” as a death notice, because it treated “Bill” as a person, not a piece of legislation. The engineers found no single fix. One headline needed word senses, the other needed part-of-speech and named-entity decisions, and both depended on context the model never saw. While investigating, they counted words in a year of headlines. “the”, “to” and “in” filled a fifth of all tokens, while 55% of the distinct words appeared only once. Any rule or statistic tied to an individual rare word had almost no evidence behind it.',
      life: [['🗣️', 'Wreck a nice beach', 'Acoustic ambiguity.'], ['🦆', 'I saw her duck', 'Lexical ambiguity.'], ['🔭', 'Man with the telescope', 'Attachment ambiguity.'], ['👥', 'They liked them', 'Anaphora.'], ['📚', 'Most words are rare', 'Zipf’s law.']],
      tech: [['Tokenisers', 'Split text into tokens', ''], ['Morphological analysers', 'Stems, lemmas, affixes', ''], ['Corpora', 'Collections of text for counting', ''], ['Speech-to-text', 'Captioning, assistants', '']],
      map: [['Sound', 'Phonetics, phonology', ''], ['Word parts', 'Morphology', ''], ['Word', 'Lexical analysis', ''], ['Phrase structure', 'Syntax', ''], ['Meaning', 'Semantics', ''], ['Use in context', 'Pragmatics, discourse', '']],
      reality: 'Large language models still fail on ambiguity that needs world knowledge or long context, and they inherit the long tail: rare words, dialects and low-resource languages get far less data.'
    },
    C: {
      intro: 'The levels of representation, and the counting laws of word frequency.',
      math: `<div class="formula">Zipf: f(r) ≈ C / r<sup>s</sup>, s ≈ 1 &nbsp;⇔&nbsp; log f = log C − s·log r &nbsp;·&nbsp; f × r ≈ constant</div>
        <div class="formula">tokens N = Σ f(w) &nbsp;·&nbsp; types V = |{w}| &nbsp;·&nbsp; type–token ratio V / N &nbsp;·&nbsp; Heaps: V ≈ K·N<sup>β</sup>, β ≈ 0.4–0.7</div>
        <div class="formula">frequency of frequencies N<sub>c</sub> = number of types seen exactly c times &nbsp;·&nbsp; hapax legomena = N<sub>1</sub></div>`,
      diagram: {
        w: 1100, h: 210, title: 'Levels of linguistic representation', desc: 'Analysis goes up the levels; generation comes back down.',
        nodes: [['p', 10, 75, 140, 60, 'Phonology', 'sounds, phonemes', 'blue'], ['m', 165, 75, 140, 60, 'Morphology', 'morphemes', 'blue'], ['l', 320, 75, 140, 60, 'Lexical', 'POS, senses', 'purple'], ['s', 475, 75, 140, 60, 'Syntax', 'parse trees', 'purple'], ['se', 630, 75, 140, 60, 'Semantics', 'meaning', 'green'], ['pr', 785, 75, 140, 60, 'Pragmatics', 'intent, context', 'amber'], ['d', 940, 75, 150, 60, 'Discourse', 'coreference', 'amber']],
        edges: [['p', 'm', ''], ['m', 'l', ''], ['l', 's', ''], ['s', 'se', ''], ['se', 'pr', ''], ['pr', 'd', '']]
      },
      legend: [['blue', 'Form'], ['purple', 'Structure'], ['green', 'Meaning'], ['amber', 'Use']]
    },
    D: {
      intro: 'Step through the levels and the kinds of ambiguity, split words into morphemes, then tokenise a text and watch Zipf’s law appear. Paste your own text below the stage: the frequency table, rank–frequency plot, frequency of frequencies and vocabulary growth all recompute.',
      whatif: 'Paste a long article. Does the log–log slope stay near −1? What fraction of types occur once?',
      reality: 'Zipf’s law holds roughly for every language and corpus size, with the curve bending at the very top and in the tail.'
    },
    E: [
      ['Levels', 'Sound to discourse.', 'Where meaning lives.', 'NLU vs NLG', 'Text', 'Representation', 'Ambiguity.'],
      ['Ambiguity', 'Every level.', 'Why NLP is hard.', 'I saw her duck', 'Sentence', 'Readings', 'Morphology.'],
      ['Morphology', 'Free and bound morphemes.', 'Words have parts.', 'un-kind-ness', 'Word', 'Morphemes', 'Tokens.'],
      ['Tokens & types', 'Count words.', 'First statistics.', 'the = 15', 'Text', 'Frequency table', 'Zipf.'],
      ['Zipf’s law', 'f × r ≈ constant.', 'Long tail.', 'Slope ≈ −1', 'Ranks', 'Log–log line', 'Tail.'],
      ['Frequency of frequencies & Heaps', 'N_c and V(N).', 'Sparsity.', 'Hapaxes', 'Counts', 'Growth curve', 'Done.']
    ],
    F: [
      { term: 'Natural language processing', alias: ['nlp', 'nlu', 'nlg', 'natural language understanding', 'natural language generation', 'computational linguistics'], def: 'Automating the analysis, generation and acquisition of human language.', purpose: 'Let computers read, write and use language.', how: 'Rules, statistics and neural models over the levels of representation.', example: 'Translation, question answering, summarisation.', related: 'Computational linguistics', deep: '<p>NLP is focused on technology; computational linguistics uses technology to model and study language.</p>' },
      { term: 'Levels of representation', alias: ['phonetics', 'phonology', 'morphology', 'syntax', 'semantics', 'pragmatics', 'discourse', 'levels of linguistic representation'], def: 'Phonology, morphology, lexical, syntax, semantics, pragmatics and discourse: the layers language is analysed in.', purpose: 'Divide the problem.', how: 'Each level has its own units and ambiguities.', example: 'Parse trees belong to syntax.', related: 'Ambiguity', deep: '<p>The mappings between levels are complex and interact, so errors at one level spread to others.</p>' },
      { term: 'Ambiguity', alias: ['ambiguity', 'lexical ambiguity', 'syntactic ambiguity', 'structural ambiguity', 'attachment ambiguity', 'anaphora', 'semantic ambiguity'], def: 'One string with several possible interpretations.', purpose: 'The central difficulty of NLP.', how: 'Resolve with context, structure and statistics.', example: '“I saw a bat” (lexical); “Emma loves Nick and Victoria does too” (anaphoric).', related: 'Word sense disambiguation', deep: '<p>Ambiguities multiply: a sentence with several prepositional phrases can have dozens of parse trees.</p>' },
      { term: 'Morpheme', alias: ['morpheme', 'free morpheme', 'bound morpheme', 'affix', 'prefix', 'suffix', 'infix', 'circumfix', 'stem', 'agglutinative'], def: 'The smallest meaning-bearing unit of language.', purpose: 'Analyse how words are built.', how: 'Free morphemes stand alone; bound ones (affixes) attach.', example: 'un-kind-ness: bound + free + bound.', related: 'Stemming, lemmatisation', deep: '<p>Analytic languages (English, Chinese) use few morphemes per word; synthetic and agglutinative ones (Turkish, Finnish) pack many.</p>' },
      { term: 'Token and type', alias: ['token', 'type', 'tokenisation', 'tokenization', 'word type', 'vocabulary', 'type-token ratio'], def: 'A token is one occurrence; a type is a distinct word form.', purpose: 'Basis of all counts.', how: 'Tokenise, then count types.', example: '“the cat saw the dog” has 5 tokens and 4 types.', related: 'Zipf’s law', deep: '<p>Tokenisation choices (case folding, punctuation, clitics such as “don’t”) change the counts.</p>' },
      { term: 'Zipf’s law', alias: ['zipf', 'zipf’s law', 'zipfs law', 'rank frequency', 'power law'], def: 'Word frequency is roughly inversely proportional to frequency rank: f·r ≈ C.', purpose: 'Describes the long tail of language.', how: 'Rank types by frequency and plot log f against log r.', example: 'The 2nd most common word appears about half as often as the 1st.', related: 'Heaps’ law', deep: '<p>A straight line of slope about −1 on log–log axes; the exponent varies a little by corpus.</p>' },
      { term: 'Frequency of frequencies', alias: ['frequency of frequencies', 'freq of freq', 'n_c', 'hapax', 'hapax legomena', 'heaps law', 'heaps’ law'], def: 'N_c, the number of types that occur exactly c times; Heaps’ law gives vocabulary growth V ≈ K·N^β.', purpose: 'Measure sparsity and plan for unseen words.', how: 'Count the counts; fit V against N.', example: 'Often about half the types are hapaxes (N₁).', related: 'Good–Turing smoothing', deep: '<p>Good–Turing smoothing uses N₁ / N to estimate the probability of words never seen.</p>' }
    ],
    G: function () {
      const N = VCS.nlp, toks = N.tokens(N.DATA.zipfText), fr = N.freq(toks), ff = N.freqOfFreq(fr), z = N.zipfFit(fr), hp = N.heaps(toks);
      const top = fr.slice(0, 6), V = fr.length, hap = (ff.find(x => x[0] === 1) || [0, 0])[1];
      return {
        intro: 'Tokenise a short text about a cat and a dog, count, rank and fit Zipf’s law.',
        steps: [
          ['Tokens and types', `<div class="calc">N = ${toks.length} tokens, V = ${V} types, type–token ratio ${(V / toks.length).toFixed(3)}</div>`],
          ['Top of the ranking', `<div class="calc">${top.map(x => `${x.rank}. ${x.w} = ${x.f} (f×r = ${x.f * x.rank})`).join('<br>')}</div>`],
          ['Frequency of frequencies', `<div class="calc">${ff.map(([c, n]) => `N<sub>${c}</sub> = ${n}`).join(' · ')}<br>hapaxes: ${hap} of ${V} types (${(100 * hap / V).toFixed(0)}%)</div>`],
          ['Zipf fit', `<div class="calc">log₁₀ f = log₁₀ ${z.C.toFixed(2)} − ${z.s.toFixed(3)}·log₁₀ r</div>`],
          ['Heaps', `<div class="calc">V after 10, 20, 40, ${toks.length} tokens: ${[10, 20, 40, toks.length].map(n => hp[n - 1]).join(', ')}</div>`]
        ],
        result: `<p>“the” is rank 1 with ${top[0].f} of ${toks.length} tokens, and ${hap} of the ${V} types occur only once.</p>`,
        interpret: 'Even in a tiny text a few function words dominate and most content words are rare. Larger corpora show a cleaner line of slope near −1.',
        tryit: ['A text has 1,000 tokens and the top word occurs 80 times. By Zipf, about how often does the 4th word occur?', '<div class="calc">80 / 4 = <span class="hl">20</span></div>'],
        verify: { N: toks.length, V, top: top.map(x => [x.w, x.f]), ff, s: N.r4(z.s), heaps: [10, 20, 40].map(n => hp[n - 1]) }
      };
    },
    H: {
      tables: [
        { title: 'Ambiguity at each level', head: ['Level', 'Example', 'Readings'], rows: [['Acoustic', 'recognise speech / wreck a nice beach', 'Two word sequences'], ['Lexical', 'I saw a bat', 'Animal or club'], ['Part of speech', 'Time flies like an arrow', 'flies = verb or noun'], ['Syntactic (attachment)', 'I saw the man with the telescope', 'Who has the telescope'], ['Semantic (scope)', 'All the boys read a book', 'One book or many'], ['Anaphoric', 'Emma loves Nick and Victoria does too', 'Victoria loves Nick, or loves Victoria'], ['Pragmatic', 'Can you pass the salt?', 'Question or request']] },
        { title: 'Word-structure terms', head: ['Term', 'Meaning', 'Example'], rows: [['Free morpheme', 'Stands alone', 'kind'], ['Bound morpheme', 'Must attach', 'un-, -ness'], ['Stem / lemma', 'Base form', 'run for runs, ran'], ['Analytic language', 'Few morphemes per word', 'English, Chinese'], ['Agglutinative', 'Many cleanly separable morphemes', 'Turkish, Finnish']] }
      ],
      choose: { options: ['Lexical', 'Syntactic', 'Anaphoric'], questions: [['“I went to the bank”', [3, 0, 0], [1, 0, 0], 'Word sense.'], ['“I shot an elephant in my pajamas”', [0, 3, 0], [0, 1, 0], 'PP attachment.'], ['“They liked them”', [0, 0, 3], [0, 0, 1], 'Pronoun reference.']] }
    },
    I: {
      adv: [['Levels split the problem', 'Separate tools per level.'], ['Counting is cheap', 'Frequency tables need no labels.'], ['Zipf predicts sparsity', 'Plan for rare words.'], ['Language-independent laws', 'Hold across languages.']],
      dis: [['Levels interact', 'Errors spread upward.'], ['Ambiguity explodes', 'Combinatorial readings.'], ['Tokenisation is language-specific', 'No spaces in Chinese; clitics in English.']],
      lim: [['Long tail', 'Most words have little data.'], ['World knowledge', 'Needed for many ambiguities.'], ['Low-resource languages', 'Little text to count.']],
      apps: [['Spell and grammar checking', ''], ['Speech captioning', ''], ['Search and question answering', ''], ['Translation', '']]
    },
    J: {
      defs: [['Morpheme', `The ${kw('smallest meaning-bearing unit')} of language.`], ['Zipf’s law', `Frequency is ${kw('inversely proportional to rank')}: f·r ≈ C.`], ['Type vs token', `A type is a ${kw('distinct word')}; a token is ${kw('one occurrence')}.`]],
      two: [['Why is NLP hard?', `<p>${kw('Ambiguity')} at every level, plus richness, noise and language diversity.</p>`], ['NLP vs computational linguistics?', '<p>Technology for processing language vs using technology to study linguistics.</p>'], ['What is a hapax legomenon?', '<p>A word that occurs exactly once in a corpus.</p>']],
      five: [['Give one example of ambiguity for each of four levels.', '<p>Acoustic (wreck a nice beach), lexical (bank), syntactic (telescope), anaphoric (they/them).</p>'], ['Explain how to compute and plot Zipf’s law for a corpus.', '<p>Count frequencies, rank descending, plot log f vs log r, fit a line; slope ≈ −1.</p>']],
      ten: [['Describe the levels of linguistic representation and the ambiguities at each, and explain how word-frequency statistics such as Zipf’s law affect NLP systems.', '<p>Full answer.</p>']],
      numerical: [['“the cat saw the dog and the dog ran”: tokens and types?', '<div class="calc">9 tokens, <span class="hl">6 types</span></div>'], ['Top word f = 60. Zipf estimate for rank 3?', '<div class="calc">60 / 3 = <span class="hl">20</span></div>'], ['Morphemes in “unfaithfulness”?', '<div class="calc">un-faith-ful-ness = <span class="hl">4</span></div>']],
      marks: '<ul class="mb-0"><li>Levels and ambiguity: 4.</li><li>Morphology: 2.</li><li>Counting and Zipf: 4.</li></ul>',
      keywords: ['NLP', 'NLU', 'NLG', 'computational linguistics', 'phonology', 'morphology', 'lexical analysis', 'syntax', 'semantics', 'pragmatics', 'discourse', 'ambiguity', 'anaphora', 'attachment', 'morpheme', 'free / bound', 'affix', 'token', 'type', 'Zipf’s law', 'frequency of frequencies', 'hapax', 'Heaps’ law']
    },
    K: [
      { t: 'mcq', q: 'The biggest hurdle in NLP is…', o: ['Ambiguity of human language at various levels', 'Tokenisation', 'Lack of processing power', 'Drawing parse trees'], a: 0, why: 'Ambiguity is everywhere.', no: [null, 'Solvable in most languages.', 'Not the main hurdle.', 'A tool, not a hurdle.'] },
      { t: 'mcq', q: '“I saw a bat” shows which ambiguity?', o: ['Lexical', 'Syntactic', 'Anaphoric', 'Pragmatic'], a: 0, why: 'bat has two senses.', no: [null, 'Structure is fine.', 'No pronoun.', 'Not about intent.'] },
      { t: 'mcq', q: '“Emma loves Nick and Victoria does too” shows which ambiguity?', o: ['Anaphoric', 'Lexical', 'Acoustic', 'Morphological'], a: 0, why: '“does too” refers back ambiguously.', no: [null, 'Words are clear.', 'Written text.', 'Not word structure.'] },
      { t: 'mcq', q: 'Parse trees belong to which level?', o: ['Syntactic', 'Morphological', 'Semantic', 'Pragmatic'], a: 0, why: 'Hierarchical structure.', no: [null, 'Inside words.', 'Meaning.', 'Use in context.'] },
      { t: 'tf', q: 'True or false: information extraction and information retrieval are the same thing.', a: false, why: 'IR finds documents; IE pulls structured facts out of them.' },
      { t: 'mcq', q: 'Morphological analysis deals with…', o: ['Separating words into morphemes', 'Discourse in dialogues', 'Propositional logic', 'Speech sounds'], a: 0, why: 'Internal word structure.', no: [null, 'Discourse level.', 'Not linguistics.', 'Phonology.'] },
      { t: 'num', q: 'How many tokens are in “to be or not to be”?', a: 6, tol: 0, why: 'Six occurrences (four types).' },
      { t: 'num', q: 'Zipf: the top word occurs 1,200 times. Estimated count of the 6th word?', a: 200, tol: 0, why: '1200 / 6.' },
      { t: 'fill', q: 'A word that occurs exactly once in a corpus is a hapax ____.', a: ['legomenon', 'legomena'], why: 'N₁ counts them.' },
      { t: 'match', q: 'Match the level to its unit.', o: [['Phonology', 'Phoneme'], ['Morphology', 'Morpheme'], ['Syntax', 'Constituent'], ['Discourse', 'Coreference chain']], why: 'Units by level.' },
      { t: 'order', q: 'Order a typical analysis pipeline.', o: ['Tokenise', 'Morphological analysis', 'Part-of-speech tagging', 'Parsing', 'Semantic interpretation'], why: 'Bottom-up through the levels.' },
      { t: 'scn', q: 'You plot log frequency against log rank for a large corpus. What do you expect?', o: ['A roughly straight line with slope near −1', 'A horizontal line', 'A bell curve', 'Exponential growth'], a: 0, why: 'Zipf’s law.', no: [null, 'Frequencies differ hugely.', 'Not a distribution of ranks.', 'Frequencies fall with rank.'] }
    ],
    L: { scenario: 'Explain why NLP is hard and what word statistics look like.', model: '<p>“NLP maps language to representations and back, through the levels of <b>phonology, morphology, lexical analysis, syntax, semantics, pragmatics and discourse</b>. Each level is <b>ambiguous</b>: ‘wreck a nice beach’ (acoustic), ‘bank’ (lexical), ‘the man with the telescope’ (attachment), ‘they liked them’ (anaphora). Resolving one level depends on others and on world knowledge. Statistically, a corpus has N <b>tokens</b> and V <b>types</b>. Ranked by frequency they follow <b>Zipf’s law</b>, f·r ≈ C, a line of slope −1 on log–log axes. The <b>frequency of frequencies</b> shows that many types are hapaxes, and <b>Heaps’ law</b> says the vocabulary keeps growing as V ≈ K·N^β. So every model must cope with rare and unseen words.”</p>', checklist: ['NLU / NLG', 'Levels', 'Ambiguity examples', 'Morphemes', 'Tokens vs types', 'Zipf', 'Hapaxes and Heaps'] },
    M: {
      myths: [['NLP is just keyword matching.', 'Meaning depends on structure and context.', ''], ['More data removes rare words.', 'Heaps: new types keep appearing.', ''], ['OCR is part of NLP.', 'It is image processing that produces text.', ''], ['Every language separates words with spaces.', 'Chinese, Japanese and Thai do not.', ''], ['Morphemes are syllables.', 'They are units of meaning.', '']],
      sheet: { def: 'Automating language analysis, generation and acquisition.', flow: 'tokens → morphology → POS → syntax → semantics → pragmatics → discourse', points: ['Ambiguity at every level.', 'Free vs bound morphemes.', 'Tokens vs types.', 'Zipf: f·r ≈ C.', 'N_c: frequency of frequencies.', 'Heaps: V ≈ K·N^β.'], keywords: ['ambiguity', 'morpheme', 'Zipf', 'hapax'], formula: 'f(r) ≈ C / r' }
    }
  });
})();
