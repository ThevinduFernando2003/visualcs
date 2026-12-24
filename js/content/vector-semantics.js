/* VisualCS content — vector semantics: lexical semantics and WordNet relations, the distributional hypothesis, term–document and word–context matrices, document and word vectors, cosine similarity, tf-idf weighting, pointwise mutual information and PPMI (with worked tables), sparse vs dense vectors, SVD and latent semantic analysis, word2vec skip-gram with negative sampling and CBOW, analogies and embedding bias (sections A–M). Simulation: js/viz/vector-semantics.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('vector-semantics', {
    tagline: '“You shall know a word by the company it keeps.” Count which words occur near which, weight the counts with <b>tf-idf</b> or <b>PPMI</b>, and compare words with <b>cosine</b>. Or learn short dense vectors with <b>word2vec</b>, where words that predict the same neighbours end up pointing the same way.',
    A: {
      what: '<p><b>Lexical semantics</b> studies word meaning: senses, <b>synonyms</b> (couch / sofa), <b>antonyms</b>, <b>hypernyms</b> (animal is a hypernym of dog), <b>meronyms</b> (wheel is part of car), word similarity and relatedness. <b>WordNet</b> encodes these relations by hand for English nouns, verbs, adjectives and adverbs as <b>synsets</b>. The <b>distributional hypothesis</b> instead learns meaning from text: words that occur in similar contexts have similar meanings.</p><p>A <b>term–document matrix</b> counts each word in each document. Each column is a document vector, so documents can be compared, and each row is a word vector. A <b>word–context</b> (term–term) matrix counts how often word w occurs within a window of context word c. Raw counts are dominated by frequent words, so they are re-weighted:</p><ul><li><b>tf-idf</b> uses tf = log₁₀(count + 1) times idf = log₁₀(N / df), which downweights words that appear in every document, such as “good”.</li><li><b>PMI</b> = log₂ P(w, c) / (P(w)P(c)) asks whether w and c co-occur more than chance. <b>PPMI</b> clips negative values to 0, because they are unreliable. Raising context counts to α = 0.75 reduces the bias towards rare words.</li></ul><p>Vectors are compared with <b>cosine similarity</b>, cos(v, w) = v·w / (|v||w|), which ignores vector length (and so frequency).</p><p>PPMI vectors are <b>sparse</b> and very long (|V| = 20,000–50,000). <b>Dense</b> vectors of 50–1,000 dimensions generalise better and capture synonymy. <b>SVD</b> of the matrix, kept to the top k singular values, gives <b>latent semantic analysis</b> (LSA). <b>word2vec</b> learns embeddings by prediction. <b>Skip-gram with negative sampling</b> (SGNS) trains a classifier to tell a real (target, context) pair from k random “noise” pairs, with P(+ | w, c) = σ(c·w). Gradient descent pushes real contexts closer and noise contexts away. CBOW predicts the target from its averaged context. The learned vectors show <b>analogies</b> by vector offsets (king − man + woman ≈ queen). They also reproduce the <b>biases</b> of their training text, which matters in applications.</p>',
      why: 'Every modern NLP model starts by turning words into vectors. Similarity, retrieval, clustering, classification features and the input layer of neural networks all depend on them.',
      problem: 'Represent the meaning of words and documents as numbers so that similar meanings get similar vectors, without hand-built dictionaries.',
      where: 'Search and document similarity, query expansion, recommendation, plagiarism detection, word similarity tasks, the embedding layer of neural NLP, semantic change studies.',
      happens: 'Corpus → count words in documents or windows → weight (tf-idf, PPMI) → optionally reduce (SVD) or learn dense vectors (word2vec) → compare by cosine.',
      model: '<b>Judging people by their friends:</b> two people who keep turning up at the same parties, with the same crowd, probably have similar interests, even if you never met them. PPMI asks whether they meet more often than chance would predict.',
      outcomes: ['Name lexical relations and how WordNet stores them.', 'Build term–document and word–context matrices.', 'Compute tf-idf weights.', 'Compute PMI / PPMI tables and cosine similarity.', 'Explain SVD / LSA and dense embeddings.', 'Describe skip-gram with negative sampling and analogies.']
    },
    B: {
      title: 'Beer, milk, jungle and vodka',
      story: 'An exam gave co-occurrence counts for beer, milk, jungle and vodka with the contexts alcohol, drink, bottle and lion. A student compared raw counts: beer and milk looked similar because both occur with “drink” 80–90 times. After converting to joint probabilities, P(w, c) = count / 436, and to PPMI, the picture changed. Beer’s strongest association became “alcohol” (0.83). Milk’s became “drink” (0.80), jungle’s “lion” (2.01) and vodka’s “alcohol” (1.18). With cosine on the PPMI vectors, beer and vodka scored 0.96, nearly identical, while milk and vodka scored 0: they share no positive associations. A search team used the same idea at scale. Documents matching “Henry V” were compared by tf-idf vectors in which “good” (in every play) weighed nothing and “battle” weighed a lot, so the war plays clustered together.',
      life: [['👥', 'Known by your friends', 'Distributional hypothesis.'], ['🎉', 'Meeting at the same parties', 'Co-occurrence.'], ['🎯', 'More than chance', 'PMI.'], ['🧭', 'Pointing the same way', 'Cosine.'], ['👑', 'king − man + woman', 'Analogy offsets.']],
      tech: [['WordNet', 'Hand-built synsets', ''], ['scikit-learn TfidfVectorizer', 'tf-idf', ''], ['word2vec, GloVe, fastText', 'Dense embeddings', ''], ['LSA / SVD', 'Dimensionality reduction', '']],
      map: [['Party guest list', 'Context words', ''], ['Times seen together', 'Count(w, c)', ''], ['Surprisingly often together', 'PPMI > 0', ''], ['Same interests', 'High cosine', ''], ['Friend profile', 'Word vector', '']],
      reality: 'Static embeddings give one vector per word type, so “bank” gets a blend of its senses. Contextual embeddings (ELMo, BERT) fix this.'
    },
    C: {
      intro: 'Weighting schemes, similarity and the skip-gram objective.',
      math: `<div class="formula">tf<sub>t,d</sub> = log₁₀(count + 1) &nbsp;·&nbsp; idf<sub>t</sub> = log₁₀(N / df<sub>t</sub>) &nbsp;·&nbsp; w = tf × idf</div>
        <div class="formula">PMI(w, c) = log₂ P(w, c) / (P(w) P(c)) &nbsp;·&nbsp; PPMI = max(PMI, 0) &nbsp;·&nbsp; P(w, c) = f<sub>wc</sub> / Σf, P(w) = Σ<sub>c</sub>f<sub>wc</sub> / Σf &nbsp;·&nbsp; P<sub>α</sub>(c) = f<sub>c</sub><sup>α</sup> / Σ f<sup>α</sup>, α = 0.75</div>
        <div class="formula">cos(v, w) = v·w / (|v| |w|) &nbsp;·&nbsp; SGNS: L = −log σ(c<sub>pos</sub>·w) − Σ<sub>i=1..k</sub> log σ(−c<sub>neg i</sub>·w), negatives ~ P<sub>α</sub></div>`,
      diagram: {
        w: 1100, h: 210, title: 'From text to word vectors', desc: 'Sparse counted vectors or dense learned ones, compared with cosine.',
        nodes: [['t', 10, 75, 140, 60, 'Corpus', 'documents, windows', 'blue'], ['m', 190, 75, 180, 60, 'Count matrix', 'term–doc / word–context', 'blue'], ['w', 410, 10, 180, 60, 'Weight', 'tf-idf, PPMI', 'purple'], ['s', 410, 140, 180, 60, 'Learn dense', 'SVD / word2vec', 'amber'], ['v', 640, 75, 180, 60, 'Word vectors', 'sparse or dense', 'green'], ['c', 870, 75, 220, 60, 'Cosine similarity', 'nearest words, analogies', 'green']],
        edges: [['t', 'm', ''], ['m', 'w', ''], ['m', 's', ''], ['w', 'v', ''], ['s', 'v', ''], ['v', 'c', '']]
      },
      legend: [['purple', 'Sparse weighting'], ['amber', 'Dense learning'], ['green', 'Use']]
    },
    D: {
      intro: 'Choose a count table, the exam’s beer/milk/jungle/vodka or the apricot/digital/information example. Watch it become joint probabilities, PMI and PPMI, then a cosine-similarity matrix. Then see tf-idf reweight a term–document matrix, and watch skip-gram training pull cat towards dog and car towards truck.',
      whatif: 'Set α = 0.75 for the context probabilities. Which PPMI values drop, and why?',
      reality: 'Production embeddings train on billions of tokens with 300 dimensions; the 2-D training here only shows the direction of the updates.'
    },
    E: [
      ['Counts', 'Word × context.', 'Distributional evidence.', 'beer–drink 80', 'Corpus', 'Matrix', 'Probabilities.'],
      ['Joint probabilities', 'Divide by the total.', 'P(w, c), P(w), P(c).', 'total 436', 'Counts', 'Probabilities', 'PMI.'],
      ['PMI → PPMI', 'Clip negatives.', 'Association strength.', 'jungle–lion 2.01', 'Probabilities', 'PPMI', 'Cosine.'],
      ['Cosine', 'Angle between vectors.', 'Similarity.', 'beer–vodka 0.96', 'PPMI rows', 'Similarity matrix', 'tf-idf.'],
      ['tf-idf', 'Down-weight common words.', 'Documents.', 'good → 0', 'Term–doc', 'Weights', 'Dense.'],
      ['Skip-gram', 'Predict context words.', 'Dense vectors.', 'cat ≈ dog', 'Pairs + negatives', 'Embeddings', 'Done.']
    ],
    F: [
      { term: 'Lexical semantics and WordNet', alias: ['lexical semantics', 'wordnet', 'synset', 'synonym', 'antonym', 'hypernym', 'hyponym', 'meronym'], def: 'The study of word meaning and relations; WordNet stores senses as synsets linked by relations.', purpose: 'Structured knowledge of meaning.', how: 'Hand-built hierarchy of synsets.', example: 'dog → canine → carnivore → animal (hypernyms).', related: 'Word sense disambiguation', deep: '<p>WordNet has about 117,000 synsets; it is the sense inventory for most WSD work.</p>' },
      { term: 'Distributional hypothesis', alias: ['distributional hypothesis', 'distributional semantics', 'vector semantics', 'co-occurrence'], def: 'Words in similar contexts have similar meanings.', purpose: 'Learn meaning from raw text.', how: 'Represent a word by counts or predictions of its contexts.', example: '“ongchoi” near “garlic”, “rice” → a leafy vegetable.', related: 'Word vectors', deep: '<p>Firth (1957) and Harris (1954) are the classic sources.</p>' },
      { term: 'Term–document and word–context matrices', alias: ['term-document matrix', 'term-context matrix', 'word-context matrix', 'co-occurrence matrix', 'document vector'], def: 'Counts of words per document, or of words near context words.', purpose: 'Turn text into vectors.', how: 'Columns are documents or contexts; rows are words.', example: 'battle in Henry V = 13.', related: 'tf-idf', deep: '<p>Windows of ±1–4 words capture syntactic similarity; larger windows capture topic.</p>' },
      { term: 'tf-idf', alias: ['tf-idf', 'tfidf', 'term frequency', 'inverse document frequency', 'idf'], def: 'Weight = log₁₀(count + 1) × log₁₀(N / df).', purpose: 'Emphasise words specific to a document.', how: 'Words in every document get idf 0.', example: '“good” in all four plays: idf = 0.', related: 'Information retrieval', deep: '<p>The standard weighting for search and document similarity.</p>' },
      { term: 'PMI and PPMI', alias: ['pmi', 'ppmi', 'pointwise mutual information', 'positive pmi', 'association'], def: 'log₂ P(w, c)/(P(w)P(c)); PPMI replaces negative values by 0.', purpose: 'Measure association beyond chance.', how: 'Joint and marginal probabilities from the count table.', example: 'PPMI(information, data) = 0.57.', related: 'Cosine', deep: '<p>PMI is biased towards rare events; α = 0.75 on context counts or add-k smoothing reduces this.</p>' },
      { term: 'Cosine similarity', alias: ['cosine', 'cosine similarity', 'dot product', 'vector length'], def: 'v·w / (|v||w|), the cosine of the angle between vectors.', purpose: 'Compare vectors regardless of length.', how: 'Normalise the dot product.', example: 'cos(beer, vodka) on PPMI = 0.96.', related: 'Embeddings', deep: '<p>For non-negative vectors it ranges from 0 to 1.</p>' },
      { term: 'word2vec (skip-gram, negative sampling)', alias: ['word2vec', 'skip-gram', 'skipgram', 'sgns', 'negative sampling', 'cbow', 'embedding', 'dense vector', 'lsa', 'svd', 'analogy'], def: 'Learn dense vectors by classifying real (word, context) pairs against random negatives.', purpose: 'Short, dense, generalising vectors.', how: 'σ(c·w) for positives, σ(−n·w) for negatives, gradient descent.', example: 'king − man + woman ≈ queen.', related: 'LSA', deep: '<p>SGNS implicitly factorises a shifted PMI matrix, linking it to the counting methods.</p>' }
    ],
    G: function () {
      const N = VCS.nlp, J = N.DATA.ppmiJM, X = N.DATA.ppmiExam, S = N.DATA.shakespeare;
      const pj = N.ppmi(J.M), px = N.ppmi(X.M), pa = N.ppmi(X.M, 0.75), tf = N.tfidf(S.M), cos = (a, b) => N.cosine(a, b);
      const sg = N.trainSGNS(N.DATA.sgnsCorpus.map(s => s.split(' ')), N.DATA.sgnsOpts);
      const tab = (P, rows, cols) => rows.map((r, i) => `${r}: ${P[i].map((v, j) => `${cols[j]} ${v.toFixed(2)}`).join(', ')}`).join('<br>');
      return {
        intro: 'PPMI on the apricot / digital / information table, on the beer / milk / jungle / vodka exam table, tf-idf on four Shakespeare plays, and a tiny skip-gram run.',
        steps: [
          ['PPMI (apricot table, total 19)', `<div class="calc">${tab(pj.PPMI, J.rows, J.cols)}</div>`],
          ['Exam table: totals and marginals', `<div class="calc">total ${px.tot} · P(w) ${X.rows.map((r, i) => `${r} ${px.pw[i].toFixed(3)}`).join(', ')}<br>P(c) ${X.cols.map((c, j) => `${c} ${px.pc[j].toFixed(3)}`).join(', ')}</div>`],
          ['Exam table: PPMI', `<div class="calc">${tab(px.PPMI, X.rows, X.cols)}</div>`],
          ['Cosine on PPMI rows', `<div class="calc">beer–vodka ${cos(px.PPMI[0], px.PPMI[3]).toFixed(2)} · milk–vodka ${cos(px.PPMI[1], px.PPMI[3]).toFixed(2)} · beer–milk ${cos(px.PPMI[0], px.PPMI[1]).toFixed(2)} · digital–information ${cos(pj.PPMI[2], pj.PPMI[3]).toFixed(2)}</div>`],
          ['α = 0.75 context weighting', `<div class="calc">PPMI(beer, alcohol) ${px.PPMI[0][0].toFixed(2)} → ${pa.PPMI[0][0].toFixed(2)} · PPMI(jungle, lion) ${px.PPMI[2][3].toFixed(2)} → ${pa.PPMI[2][3].toFixed(2)}</div>`],
          ['tf-idf (4 plays)', `<div class="calc">idf: ${S.rows.map((r, i) => `${r} ${tf.idf[i].toFixed(3)}`).join(', ')}<br>battle in Henry V: log₁₀(14) × ${tf.idf[0].toFixed(3)} = ${tf.W[0][3].toFixed(3)} · good: ${tf.W[1][3].toFixed(3)}</div>`],
          ['Skip-gram (2-D, 300 epochs, k = 2)', `<div class="calc">cos(cat, dog) ${sg.sim('cat', 'dog').toFixed(3)} · cos(car, truck) ${sg.sim('car', 'truck').toFixed(3)} · cos(cat, car) ${sg.sim('cat', 'car').toFixed(3)}</div>`]
        ],
        result: `<p>PPMI picks out the telling associations (jungle–lion ${px.PPMI[2][3].toFixed(2)}), and cosine on PPMI rows makes beer and vodka near neighbours (${cos(px.PPMI[0], px.PPMI[3]).toFixed(2)}) while milk and vodka share nothing.</p>`,
        interpret: 'Weighting matters more than the raw counts. Frequent contexts such as “drink” or “good” carry little information, and PPMI or idf discounts them.',
        tryit: ['P(w, c) = 0.1, P(w) = 0.2, P(c) = 0.25: PMI?', '<div class="calc">log₂(0.1 / 0.05) = <span class="hl">1</span></div>'],
        verify: { J: pj.PPMI.map(r => r.map(v => +v.toFixed(2))), tot: px.tot, pw: px.pw.map(v => +v.toFixed(3)), X: px.PPMI.map(r => r.map(v => +v.toFixed(2))), cos: [+cos(px.PPMI[0], px.PPMI[3]).toFixed(3), +cos(px.PPMI[1], px.PPMI[3]).toFixed(3), +cos(pj.PPMI[2], pj.PPMI[3]).toFixed(3)], idf: tf.idf.map(v => +v.toFixed(3)), sg: [+sg.sim('cat', 'dog').toFixed(2), +sg.sim('car', 'truck').toFixed(2)] }
      };
    },
    H: {
      tables: [
        { title: 'Sparse vs dense vectors', head: ['', 'Sparse (tf-idf, PPMI)', 'Dense (SVD, word2vec)'], rows: [['Length', '|V| ≈ 20k–50k', '50–1,000'], ['Most values', 'Zero', 'Non-zero'], ['Built by', 'Counting + weighting', 'Factorising or predicting'], ['Synonymy', 'car ≠ automobile dimensions', 'Captured'], ['Interpretable', 'Each dimension is a word', 'Latent dimensions']] },
        { title: 'Lexical relations', head: ['Relation', 'Example'], rows: [['Synonym', 'couch / sofa'], ['Antonym', 'hot / cold'], ['Hypernym', 'animal → dog'], ['Meronym', 'wheel → car'], ['Similarity vs relatedness', 'cat–dog similar; coffee–cup related']] }
      ],
      choose: { options: ['tf-idf', 'PPMI + cosine', 'word2vec'], questions: [['Rank documents for a keyword query', [3, 1, 1], [1, 0, 0], 'Document weighting.'], ['Exam: association table and similarity of words', [0, 3, 1], [0, 1, 0], 'Counted associations.'], ['Input layer for a neural classifier', [0, 1, 3], [0, 0, 1], 'Dense vectors.']] }
    },
    I: {
      adv: [['Learned from raw text', 'No annotation.'], ['Graded similarity', 'Not just same / different.'], ['Dense vectors generalise', 'Synonyms share directions.'], ['Cheap to compare', 'Dot products.']],
      dis: [['One vector per word type', 'Senses mixed.'], ['Bias from data', 'Stereotypes in embeddings.'], ['Similar vs related confused', 'hot and cold are close.']],
      lim: [['Rare words', 'Few contexts.'], ['Sparse vectors are huge', 'Need reduction.'], ['No word order inside contexts', 'Bag of contexts.']],
      apps: [['Search ranking', ''], ['Query expansion', ''], ['Feature vectors for classifiers', ''], ['Semantic change studies', '']]
    },
    J: {
      defs: [['Distributional hypothesis', `Words that ${kw('occur in similar contexts')} have similar meanings.`], ['PPMI', `${kw('max(0, log₂ P(w,c)/(P(w)P(c)))')}.`], ['Embedding', `A ${kw('short dense vector')} representing a word.`]],
      two: [['Why use PPMI instead of raw counts?', '<p>Raw counts favour frequent words; PPMI measures association beyond chance.</p>'], ['Why clip negative PMI?', '<p>Negative values need huge corpora to be reliable.</p>'], ['What does idf do to a word in every document?', '<p>Gives it weight 0 (log 1).</p>']],
      five: [['Compute the PPMI table for beer, milk, jungle and vodka with contexts alcohol, drink, bottle, lion.', '<p>Divide by 436; beer–alcohol 0.83, milk–drink 0.80, jungle–lion 2.01, vodka–alcohol 1.18; others small or 0.</p>'], ['Explain skip-gram with negative sampling.', '<p>Classify real vs random context pairs with σ(c·w); update vectors by gradient descent.</p>']],
      ten: [['Compare sparse (tf-idf, PPMI) and dense (SVD, word2vec) word representations, with worked PPMI and cosine calculations.', '<p>Full answer.</p>']],
      numerical: [['N = 37 documents, df = 1: idf?', '<div class="calc">log₁₀ 37 = <span class="hl">1.57</span></div>'], ['cos([1, 2, 0], [2, 4, 0])?', '<div class="calc"><span class="hl">1</span></div>'], ['P(w,c) = 0.32, P(w) = 0.58, P(c) = 0.37: PMI?', '<div class="calc">log₂(0.32 / 0.2146) = <span class="hl">0.58</span></div>']],
      marks: '<ul class="mb-0"><li>Distributional idea: 2.</li><li>Weighting and PPMI table: 4.</li><li>Cosine: 2.</li><li>Dense vectors: 2.</li></ul>',
      keywords: ['lexical semantics', 'WordNet', 'synset', 'hypernym', 'distributional hypothesis', 'term–document matrix', 'word–context matrix', 'tf-idf', 'idf', 'PMI', 'PPMI', 'joint probability', 'marginal', 'cosine similarity', 'sparse vs dense', 'SVD', 'LSA', 'word2vec', 'skip-gram', 'negative sampling', 'CBOW', 'analogy', 'bias']
    },
    K: [
      { t: 'num', q: 'Exam table total count (beer 191, milk 120, jungle 107, vodka 18)?', a: 436, tol: 0, why: 'Sum of all cells.' },
      { t: 'num', q: 'P(beer) = 191 / 436 to 3 d.p.?', a: 0.438, tol: 0.001, why: 'Row marginal.' },
      { t: 'num', q: 'PPMI(jungle, lion) to 2 d.p.?', a: 2.01, tol: 0.01, why: 'log₂((90/436) / ((107/436)(91/436))).' },
      { t: 'num', q: 'Cosine between milk and vodka PPMI vectors?', a: 0, tol: 0.001, why: 'No shared positive context.' },
      { t: 'mcq', q: 'PPMI replaces negative PMI values with 0 because…', o: ['Negative PMI is unreliable without huge corpora', 'PMI is always positive', 'It makes vectors denser', 'Cosine needs integers'], a: 0, why: 'Hard to estimate “less than chance”.', no: [null, 'It can be negative.', 'It makes them sparser.', 'No.'] },
      { t: 'tf', q: 'True or false: a word that occurs in every document gets idf 0.', a: true, why: 'log(N/N) = 0.' },
      { t: 'mcq', q: 'Latent Semantic Analysis is…', o: ['SVD of a term–document matrix keeping the top k dimensions', 'A sentiment classifier', 'A parser', 'Naive Bayes'], a: 0, why: 'Truncated SVD.', no: [null, 'No.', 'No.', 'No.'] },
      { t: 'fill', q: 'In skip-gram with negative sampling, P(+ | w, c) = σ(____).', a: ['c·w', 'c.w', 'c*w', 'dot product', 'w·c'], why: 'Dot product through a sigmoid.' },
      { t: 'match', q: 'Match the relation.', o: [['Hypernym', 'animal for dog'], ['Meronym', 'wheel for car'], ['Synonym', 'sofa for couch'], ['Antonym', 'cold for hot']], why: 'Lexical relations.' },
      { t: 'order', q: 'Order building PPMI similarities.', o: ['Count word–context co-occurrences', 'Divide by the total for P(w, c)', 'Sum rows and columns for P(w), P(c)', 'Compute PMI and clip at 0', 'Compare rows with cosine'], why: 'Pipeline.' },
      { t: 'scn', q: 'Your embeddings rate “hot” and “cold” as very similar. Why?', o: ['They occur in similar contexts', 'A bug in cosine', 'They are synonyms', 'Too few dimensions only'], a: 0, why: 'Antonyms share contexts.', no: [null, 'Expected behaviour.', 'They are antonyms.', 'Happens at any size.'] }
    ],
    L: { scenario: 'Explain how to measure word similarity from a corpus.', model: '<p>“By the <b>distributional hypothesis</b>, words in similar contexts are similar. Build a <b>word–context matrix</b> of co-occurrence counts. Raw counts favour frequent words, so convert to probabilities, P(w, c) = f/Σf with marginals P(w) and P(c), and compute <b>PMI</b> = log₂ P(w,c)/(P(w)P(c)). Clip negatives to get <b>PPMI</b>. In the exam table (total 436), jungle–lion has PPMI 2.01 and beer–alcohol 0.83. Compare words with <b>cosine</b>: beer and vodka score 0.96, milk and vodka 0. For documents, <b>tf-idf</b> plays the same role, giving words in every document idf 0. Sparse vectors can be reduced with <b>SVD</b> (LSA), or dense <b>word2vec</b> vectors can be learned by <b>skip-gram with negative sampling</b>, which classifies real context pairs against random ones with σ(c·w).”</p>', checklist: ['Distributional hypothesis', 'Count matrix', 'P(w,c), P(w), P(c)', 'PMI → PPMI', 'Cosine', 'tf-idf', 'Dense vectors'] },
    M: {
      myths: [['Raw co-occurrence counts measure similarity well.', 'Frequent contexts dominate; weight them.', ''], ['Cosine depends on word frequency.', 'It normalises length.', ''], ['Embeddings understand meaning.', 'They encode distributional patterns, biases included.', ''], ['Similar vectors mean synonyms.', 'Antonyms and related words are close too.', ''], ['PPMI can be negative.', 'It is clipped at 0.', '']],
      sheet: { def: 'Words as vectors of their contexts, compared by cosine.', flow: 'count → P(w,c) → PPMI / tf-idf → (SVD / word2vec) → cosine', points: ['Distributional hypothesis.', 'tf = log(1 + c), idf = log(N/df).', 'PPMI = max(0, log₂ P(w,c)/P(w)P(c)).', 'Cosine = v·w/|v||w|.', 'LSA = truncated SVD.', 'SGNS: σ(c·w) vs negatives.'], keywords: ['PPMI', 'tf-idf', 'cosine', 'word2vec'], formula: 'PPMI = max(0, log₂ P(w,c) / P(w)P(c))' }
    }
  });
})();
