/* VisualCS content — NLP applications and information extraction: the application landscape (summarisation, question answering, translation, sentiment, classification, IE, IR), information retrieval with the vector space model (tf-idf, cosine ranking), information extraction (text → populated database), named entity recognition as BIO sequence labelling with entity-level precision / recall / F1, relation extraction (hand-written patterns, seed tuples and pattern bootstrapping with semantic drift), question answering, summarisation and sentiment analysis, and open problems (understanding, low-resource scenarios, multi-document reasoning, evaluation, bias, carbon footprint) (sections A–M). Simulation: js/viz/information-extraction.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  function ir() {
    const N = VCS.nlp, D = N.DATA.ir, dt = D.docs.map(d => N.tokens(d)), V = [...new Set(dt.flat())].filter(w => !N.STOP.has(w));
    const M = V.map(w => dt.map(d => d.filter(x => x === w).length)), T = N.tfidf(M), qt = N.tokens(D.q);
    const qv = V.map((w, i) => Math.log10(qt.filter(x => x === w).length + 1) * T.idf[i]);
    const score = D.docs.map((_, j) => N.cosine(qv, T.W.map(r => r[j])));
    return { V, M, T, qv, score, rank: score.map((s, j) => j).sort((a, b) => score[b] - score[a]) };
  }
  VCS.nlpIR = ir;

  VCS.defineTopic('information-extraction', {
    tagline: '<b>Retrieval</b> finds the documents that match a query by ranking tf-idf vectors with cosine similarity. <b>Extraction</b> reads them and fills a database. It tags <b>named entities</b> with BIO labels, scores them at the entity level, and finds <b>relations</b> with patterns that <b>bootstrap</b> from a few seed pairs. Each round of bootstrapping can also let in errors (drift).',
    A: {
      what: '<p>Most NLP <b>applications</b> are built from the core tasks: POS tagging, morphology, word sense disambiguation, <b>named entity recognition</b> (NER) and <b>relation extraction</b>. The applications include summarisation, question answering, machine translation, sentiment and text classification, and information extraction and retrieval.</p><p><b>Information retrieval</b> (IR) returns documents. In the <b>vector space model</b>, the query and every document become tf-idf vectors with weight log₁₀(1 + tf) · log₁₀(N / df), and documents are ranked by <b>cosine similarity</b> to the query. Words that appear in every document get idf 0 and carry no weight.</p><p><b>Information extraction</b> (IE) returns facts. Its input is unstructured or semi-structured text plus an empty relational database or a template with slots, and its output is the populated database. Example: from a story, extract Character: Strahd, Place: Barovia, and the relation (Strahd, forged a pact with, the Dark Powers).</p><p><b>NER</b> finds spans that name people, organisations, locations, dates and so on. It is usually treated as <b>sequence labelling</b> with <b>BIO</b> tags: B-PER at the start of a person name, I-PER inside it, O outside any entity. HMMs, CRFs or neural taggers predict the tags. NER is scored at the <b>entity</b> level: a predicted entity counts only if both its span and its type match exactly. Precision, recall and F1 are then computed over entities, not tokens.</p><p><b>Relation extraction</b> looks for related pairs: a director and a movie, coach and player, X married to Y. Patterns can be written by hand (Hearst’s “Y such as X” for hyponyms) or <b>bootstrapped</b>:</p><ol><li>start from <b>seed tuples</b> such as (Kandy, Sri Lanka);</li><li>find sentences that contain them;</li><li>extract the text between the two arguments as a <b>pattern</b> (“is a city in”);</li><li>use the patterns to find new tuples, and repeat.</li></ol><p>The danger is <b>semantic drift</b>. A general pattern such as “lies in” pulls in (Pluto, the Kuiper belt), and the error grows with each round. Patterns and tuples need confidence scores, or a human check.</p><p>Other applications:</p><ul><li><b>Question answering</b>: retrieve passages, then extract or generate the answer.</li><li><b>Summarisation</b>: <b>extractive</b> (select sentences) or <b>abstractive</b> (generate new text), evaluated with ROUGE.</li><li><b>Sentiment analysis</b>: a classification task.</li></ul><p>Open problems include defining what <b>understanding</b> means, <b>low-resource</b> languages and domains, <b>reasoning over many documents</b>, datasets and <b>evaluation</b> beyond BLEU and ROUGE, <b>bias and fairness</b>, and the <b>carbon footprint</b> of large models.</p>',
      why: 'Search engines, knowledge graphs, news monitoring and chat assistants all need to find the right text and turn it into structured facts.',
      problem: 'Rank documents for a query, and turn free text into entities and relations accurately and at scale.',
      where: 'Search engines, knowledge-base population (company and people databases), news and social-media monitoring, biomedical literature mining, résumé parsing, question answering systems.',
      happens: 'Query → tf-idf vectors → cosine ranking → top documents → NER with BIO tags → relation patterns (seeded, bootstrapped) → filled database → QA, summaries, analytics.',
      model: '<b>A librarian and a clerk:</b> the librarian (IR) brings you the most relevant books. The clerk (IE) reads them and fills a card file: names on one card, places on another, and “who did what to whom” on a third.',
      outcomes: ['Distinguish IR from IE and list NLP applications.', 'Rank documents with tf-idf and cosine.', 'Tag entities with BIO and decode spans.', 'Compute entity-level precision, recall and F1.', 'Explain pattern bootstrapping and semantic drift.', 'Discuss QA, summarisation and open problems.']
    },
    B: {
      title: 'Building a knowledge base of Sri Lankan places from news',
      story: 'A team wanted a table of every town mentioned in Sri Lankan news, with its district and country. Retrieval came first: a tf-idf search for “Kandy tea” ranked the tea-estate article above the general Kandy article, and the cricket article at zero. A BIO tagger marked “Ada Lovelace”-style person names, places and dates in each article. Scored by entity, not by token, it reached P 0.6 and R 0.75 on a test sentence, because one name was cut short and one word was wrongly tagged as an organisation. For the located-in relation they seeded one pair, (Kandy, Sri Lanka). The first round learned “is a city in” and “, located in” and found Galle, Kyoto, Porto and Lyon. The second round learned “lies in” and found Lima, but also (Pluto, the Kuiper belt). That is semantic drift. They added a type check (the second argument must be a country entity) and a confidence threshold on patterns, and the bad pair disappeared.',
      life: [['📚', 'Librarian fetching books', 'IR.'], ['🗂️', 'Clerk filling cards', 'IE.'], ['🖍️', 'Highlighting names in a newspaper', 'NER.'], ['🌱', 'One example teaches a pattern', 'Bootstrapping.'], ['🎯', 'Rumours grow with retelling', 'Drift.']],
      tech: [['Elasticsearch / BM25', 'Ranked retrieval', ''], ['spaCy, Stanza, CRF taggers', 'NER', ''], ['Snowball, DIPRE, NELL', 'Bootstrapped relation extraction', ''], ['Retrieval-augmented QA', 'Retrieve then read', '']],
      map: [['Librarian', 'IR ranking', ''], ['Card file', 'Relational database', ''], ['Highlighter colours', 'Entity types', ''], ['Seed example', 'Seed tuple', ''], ['Retelling errors', 'Semantic drift', '']],
      reality: 'Modern systems use neural taggers and pretrained transformers, but the entity-level F1 metric and the drift problem of bootstrapping are unchanged.'
    },
    C: {
      intro: 'tf-idf ranking, BIO tags and entity-level scoring.',
      math: `<div class="formula">w<sub>t,d</sub> = log<sub>10</sub>(1 + tf<sub>t,d</sub>) · log<sub>10</sub>(N / df<sub>t</sub>) &nbsp;·&nbsp; score(q, d) = cos(q, d) = q·d / (|q| |d|)</div>
        <div class="formula">BIO: B-TYPE starts an entity, I-TYPE continues it, O is outside &nbsp;·&nbsp; Ada/B-PER Lovelace/I-PER worked/O</div>
        <div class="formula">entity P = exact matches / predicted entities &nbsp;·&nbsp; R = exact matches / gold entities &nbsp;·&nbsp; F<sub>1</sub> = 2PR / (P + R)</div>`,
      diagram: {
        w: 1100, h: 200, title: 'From documents to a database', desc: 'Retrieve, tag entities, extract relations, bootstrap new patterns.',
        nodes: [['q', 10, 70, 150, 60, 'Query', '“Kandy tea”', 'blue'], ['ir', 190, 70, 170, 60, 'Retrieval', 'tf-idf · cosine', 'blue'], ['ner', 390, 70, 170, 60, 'NER', 'BIO tagging', 'purple'], ['re', 590, 70, 170, 60, 'Relation extraction', 'patterns', 'purple'], ['db', 790, 70, 150, 60, 'Database', 'filled slots', 'green'], ['bs', 590, 150, 170, 44, 'Bootstrapping', 'seeds → patterns → tuples', 'amber'], ['qa', 960, 70, 130, 60, 'QA, summaries', 'applications', 'green']],
        edges: [['q', 'ir', ''], ['ir', 'ner', 'top docs'], ['ner', 're', 'entities'], ['re', 'db', 'tuples'], ['db', 'qa', ''], ['re', 'bs', ''], ['bs', 're', 'new patterns']]
      },
      legend: [['blue', 'Retrieval'], ['purple', 'Extraction'], ['amber', 'Bootstrapping'], ['green', 'Output']]
    },
    D: {
      intro: 'Type a query to rank three documents by tf-idf cosine. Then see a sentence’s gold and predicted BIO tags with exact-match scoring, and watch bootstrapping grow from one seed pair until a too-general pattern lets in an error.',
      whatif: 'Search for “Sri Lanka”. Why do the two documents that contain it get a lower weight for those words than “tea” gets in the first document?',
      reality: 'Production search uses BM25 and learned rankers over millions of documents. Production NER uses fine-tuned transformers, and relation extraction uses distant supervision or prompting large models.'
    },
    E: [
      ['Applications & IR vs IE', 'Documents vs facts.', 'Landscape.', 'IR returns docs', 'Text', 'Tasks', 'Rank.'],
      ['Vector space ranking', 'tf-idf, cosine.', 'IR.', 'doc 1: 0.68', 'Query + docs', 'Ranked list', 'Tag.'],
      ['NER with BIO', 'Sequence labelling.', 'Find entities.', 'B-PER I-PER O', 'Tokens', 'Tags → spans', 'Score.'],
      ['Entity-level P/R/F1', 'Exact span + type.', 'Evaluation.', 'P 0.6, R 0.75', 'Gold vs predicted', 'F1 0.67', 'Relations.'],
      ['Bootstrapping relations', 'Seeds → patterns → tuples.', 'Relation extraction.', 'is a city in', 'Seed pair', 'New tuples', 'Drift.'],
      ['Semantic drift & open problems', 'Over-general patterns.', 'Quality control.', 'Pluto in the Kuiper belt', 'Round 2', 'Errors', 'Done.']
    ],
    F: [
      { term: 'NLP applications', alias: ['nlp applications', 'summarization', 'summarisation', 'question answering', 'sentiment analysis', 'extractive', 'abstractive', 'rouge'], def: 'End-user tasks built on core NLP: summarisation, QA, MT, sentiment, classification, IE, IR.', purpose: 'Deliver value from text.', how: 'Pipelines or end-to-end models.', example: 'Extractive summary = selected sentences; evaluated with ROUGE.', related: 'IE', deep: '<p>Question answering often retrieves passages first and then extracts a span or generates an answer.</p>' },
      { term: 'Information retrieval', alias: ['information retrieval', 'ir', 'vector space model', 'tf-idf ranking', 'cosine ranking', 'search engine', 'bm25'], def: 'Rank documents by relevance to a query.', purpose: 'Find documents.', how: 'tf-idf vectors and cosine similarity.', example: '“Kandy tea”: doc 1 0.679, doc 2 0.082, doc 3 0.', related: 'Vector semantics', deep: '<p>BM25 adds term-frequency saturation and length normalisation.</p>' },
      { term: 'Information extraction', alias: ['information extraction', 'ie', 'template filling', 'slot filling', 'knowledge base population'], def: 'Turn text into structured records.', purpose: 'Fill a database from text.', how: 'NER + relation extraction + templates.', example: 'Character: Strahd; Place: Barovia.', related: 'NER', deep: '<p>IR finds documents; IE finds facts inside them.</p>' },
      { term: 'Named entity recognition', alias: ['named entity recognition', 'ner', 'named entity', 'entity type', 'per', 'loc', 'org'], def: 'Find and classify spans naming people, places, organisations, dates.', purpose: 'Identify the arguments of facts.', how: 'Sequence labelling (HMM, CRF, neural).', example: '[Ada Lovelace]PER worked in [London]LOC.', related: 'BIO', deep: '<p>Ambiguity: “Washington” can be a person, a place or an organisation.</p>' },
      { term: 'BIO tagging', alias: ['bio', 'iob', 'bio tagging', 'begin inside outside', 'sequence labelling', 'sequence labeling', 'span'], def: 'B-TYPE begins, I-TYPE continues, O is outside an entity.', purpose: 'Turn span finding into per-token tagging.', how: 'Tag tokens, then decode spans.', example: 'Charles/B-PER Babbage/I-PER.', related: 'POS tagging', deep: '<p>Variants: IO (no B), BIOES (adds End and Single).</p>' },
      { term: 'Entity-level evaluation', alias: ['entity-level f1', 'exact match', 'span f1', 'precision', 'recall', 'f1'], def: 'Score predicted entities by exact span and type match.', purpose: 'Fair NER evaluation.', how: 'P = matches / predicted; R = matches / gold.', example: '3 matches, 5 predicted, 4 gold → P 0.6, R 0.75, F1 0.667.', related: 'Text classification', deep: '<p>Token accuracy is misleading because most tokens are O.</p>' },
      { term: 'Bootstrapping and semantic drift', alias: ['bootstrapping', 'relation extraction', 'seed tuples', 'patterns', 'hearst patterns', 'semantic drift', 'drift', 'snowball', 'dipre'], def: 'Grow patterns and tuples from a few seeds; drift is the gradual admission of wrong instances.', purpose: 'Relation extraction with little labelled data.', how: 'Seeds → matching sentences → patterns → new tuples → repeat.', example: '(Kandy, Sri Lanka) → “is a city in” → Galle … → “lies in” → (Pluto, the Kuiper belt).', related: 'Semi-supervised learning', deep: '<p>Countermeasures: pattern confidence, entity-type constraints, human review.</p>' }
    ],
    G: function () {
      const N = VCS.nlp, D = N.DATA, R = ir(), ner = D.ner, gb = N.bio(ner.words.length, ner.gold), pb = N.bio(ner.words.length, ner.pred), sp = N.spans(pb), s = N.spanPRF(ner.gold, sp), B = N.bootstrap(D.boot.sents, D.boot.seeds, 3);
      return {
        intro: 'Rank three documents for “Kandy tea”, score a tagger on one sentence, and bootstrap the located-in relation from one seed.',
        steps: [
          ['idf', `<div class="calc">${R.V.map((w, i) => `${w} ${R.T.idf[i].toFixed(3)}`).filter((_, i) => ['tea', 'kandy', 'sri', 'cricket'].includes(R.V[i])).join(', ')} (N = 3)</div>`],
          ['Query vector', `<div class="calc">tea: log₁₀2 × 0.477 = ${R.qv[R.V.indexOf('tea')].toFixed(3)}; kandy: log₁₀2 × 0.176 = ${R.qv[R.V.indexOf('kandy')].toFixed(3)}</div>`],
          ['Cosine ranking', `<div class="calc">${R.score.map((v, j) => `doc ${j + 1}: ${v.toFixed(3)}`).join(' · ')} → order ${R.rank.map(j => j + 1).join(', ')}</div>`],
          ['BIO tags', `<div class="calc">gold: ${ner.words.map((w, i) => `${w}/${gb[i]}`).join(' ')}<br>pred: ${ner.words.map((w, i) => `${w}/${pb[i]}`).join(' ')}</div>`],
          ['Entity-level scoring', `<div class="calc">gold 4 entities, predicted ${sp.length}, exact matches ${s.tp} → P = ${s.p.toFixed(2)}, R = ${s.r.toFixed(2)}, F1 = ${s.f1.toFixed(3)}</div>`],
          ['Bootstrapping round 1', `<div class="calc">patterns: ${B.hist[0].patterns.map(p => `“${p}”`).join(', ')} → tuples: ${B.hist[0].tuples.map(t => `(${t[0]}, ${t[1]})`).join(', ')}</div>`],
          ['Round 2 and drift', `<div class="calc">patterns: ${B.hist[1].patterns.map(p => `“${p}”`).join(', ')} → tuples: ${B.hist[1].tuples.map(t => `(${t[0]}, ${t[1]})`).join(', ')}</div>`]
        ],
        result: `<p>Document 1 ranks first (${R.score[0].toFixed(3)}) because “tea” is rare across the collection and appears twice. The tagger’s F1 is ${s.f1.toFixed(3)}: “Charles Babbage” was truncated to “Babbage” and “worked” was tagged ORG. Bootstrapping found ${B.tuples.length - 1} new pairs in two rounds, one of them wrong.</p>`,
        interpret: 'The truncated name counts as both a false positive and a false negative under exact matching. Drift starts when a pattern (“lies in”) is more general than the relation.',
        tryit: ['A tagger predicts 8 entities; 6 match 10 gold entities. F1?', '<div class="calc">P 0.75, R 0.6 → F1 = <span class="hl">0.667</span></div>'],
        verify: { idf: R.T.idf.map(v => +v.toFixed(3)), score: R.score.map(v => +v.toFixed(4)), gold: gb.join(' '), pred: pb.join(' '), spans: sp.length, prf: [s.tp, s.p, s.r, +s.f1.toFixed(4)], r1: B.hist[0], r2: B.hist[1] }
      };
    },
    H: {
      tables: [
        { title: 'IR vs IE', head: ['', 'Information retrieval', 'Information extraction'], rows: [['Output', 'Ranked documents', 'Structured records'], ['Model', 'Vector space, BM25', 'NER, relation patterns, classifiers'], ['Evaluation', 'Precision@k, MAP', 'Entity / relation F1'], ['User', 'Reads the documents', 'Queries the database']] },
        { title: 'Relation extraction approaches', head: ['Approach', 'Needs', 'Risk'], rows: [['Hand-written patterns', 'Expert time', 'Low recall'], ['Supervised classifier', 'Labelled relations', 'Annotation cost'], ['Bootstrapping', 'A few seeds', 'Semantic drift'], ['Distant supervision', 'A knowledge base', 'Noisy labels'], ['Prompting LLMs', 'A large model', 'Hallucination, cost']] }
      ],
      choose: { options: ['IR', 'NER', 'Bootstrapping'], questions: [['Find the 10 articles most about “dengue outbreak”', [3, 0, 0], [1, 0, 0], 'Ranking.'], ['Mark every company name in contracts', [0, 3, 0], [0, 1, 0], 'Entities.'], ['Build a city–country table from the web with 3 examples', [0, 1, 3], [0, 0, 1], 'Seeds.']] }
    },
    I: {
      adv: [['Structured output', 'Facts can be queried.'], ['tf-idf is simple and strong', 'Hard to beat baseline.'], ['Bootstrapping needs few seeds', 'Little labelling.'], ['BIO is general', 'Any span task.']],
      dis: [['Error propagation', 'NER errors break relations.'], ['Drift', 'Bootstrapped patterns over-generalise.'], ['Exact match is strict', 'Near-misses score zero.']],
      lim: [['Ambiguous names', 'Washington.'], ['Implicit relations', 'Not stated in one sentence.'], ['Low-resource languages', 'Few annotated corpora.']],
      apps: [['Search engines', ''], ['Knowledge graphs', ''], ['News monitoring', ''], ['Biomedical text mining', '']]
    },
    J: {
      defs: [['Information extraction', `Turning ${kw('unstructured text')} into a ${kw('populated database')}.`], ['BIO', `${kw('Begin, Inside, Outside')} tags for spans.`], ['Semantic drift', `${kw('Over-general patterns')} admitting wrong instances in bootstrapping.`]],
      two: [['IR vs IE?', '<p>IR returns relevant documents; IE returns structured facts.</p>'], ['Why entity-level F1 instead of token accuracy?', '<p>Most tokens are O, and partial spans are wrong.</p>'], ['What is a seed tuple?', '<p>A known example pair that starts bootstrapping.</p>']],
      five: [['Rank three documents for a query using tf-idf and cosine.', '<p>Compute idf, weight query and documents, cosine, sort.</p>'], ['Explain pattern bootstrapping and semantic drift with an example.', '<p>(Kandy, Sri Lanka) → “is a city in” → … → “lies in” → (Pluto, the Kuiper belt).</p>']],
      ten: [['Describe an information extraction system for news: retrieval, NER with BIO tagging and evaluation, relation extraction by bootstrapping, its risks, and open problems.', '<p>Full answer.</p>']],
      numerical: [['Gold 4 entities, predicted 5, 3 exact matches: F1?', '<div class="calc">P 0.6, R 0.75 → <span class="hl">0.667</span></div>'], ['idf of a word in 1 of 3 documents (log₁₀)?', '<div class="calc"><span class="hl">0.477</span></div>'], ['idf of a word in all documents?', '<div class="calc"><span class="hl">0</span></div>']],
      marks: '<ul class="mb-0"><li>Applications, IR vs IE: 2.</li><li>tf-idf ranking: 2.</li><li>NER, BIO, F1: 3.</li><li>Bootstrapping and drift: 3.</li></ul>',
      keywords: ['NLP applications', 'information retrieval', 'vector space model', 'tf-idf', 'cosine', 'information extraction', 'template', 'named entity recognition', 'BIO', 'sequence labelling', 'entity-level F1', 'relation extraction', 'Hearst patterns', 'seed tuples', 'bootstrapping', 'semantic drift', 'question answering', 'extractive / abstractive summarisation', 'ROUGE', 'sentiment', 'bias', 'carbon footprint']
    },
    K: [
      { t: 'mcq', q: 'Information extraction outputs…', o: ['A populated database of facts', 'A ranked list of documents', 'A translation', 'A parse tree only'], a: 0, why: 'Structured records.', no: [null, 'That is IR.', 'MT.', 'Parsing.'] },
      { t: 'fill', q: 'In BIO tagging, the first token of a person name gets the tag ____.', a: ['B-PER', 'b-per'], why: 'Begin.' },
      { t: 'num', q: 'Gold 4 entities, predicted 5, 3 exact matches. Entity-level F1 (3 d.p.)?', a: 0.667, tol: 0.001, why: '2·0.6·0.75/1.35.' },
      { t: 'num', q: 'log₁₀ idf of a term found in 1 of 3 documents (3 d.p.)?', a: 0.477, tol: 0.001, why: 'log₁₀ 3.' },
      { t: 'tf', q: 'True or false: a predicted entity “Babbage” for gold “Charles Babbage” counts as correct under exact matching.', a: false, why: 'Span must match exactly.' },
      { t: 'mcq', q: 'Semantic drift in bootstrapping happens because…', o: ['Over-general patterns admit wrong tuples, which create more wrong patterns', 'Seeds are too many', 'tf-idf weights decay', 'BIO tags are ambiguous'], a: 0, why: 'Errors compound.', no: [null, 'No.', 'Unrelated.', 'Unrelated.'] },
      { t: 'order', q: 'Order the bootstrapping loop.', o: ['Start with seed tuples', 'Find sentences containing them', 'Extract patterns', 'Apply patterns to find new tuples'], why: 'Then repeat.' },
      { t: 'match', q: 'Match the application.', o: [['Extractive summarisation', 'Select important sentences'], ['Question answering', 'Return an answer to a question'], ['Information retrieval', 'Rank documents for a query'], ['NER', 'Label names with types']], why: 'Applications.' },
      { t: 'scn', q: 'Bootstrapped city–country pairs now include (Pluto, the Kuiper belt). Best fix?', o: ['Require the second argument to be tagged as a country and score pattern confidence', 'Add more rounds', 'Remove all seeds', 'Lower the threshold'], a: 0, why: 'Constrain and filter.', no: [null, 'Worse drift.', 'Nothing left.', 'Worse.'] },
      { t: 'mcq', q: 'In the vector space model, documents are ranked by…', o: ['Cosine similarity to the query vector', 'Document length', 'Number of stop words', 'Alphabetical order'], a: 0, why: 'Angle between vectors.', no: [null, 'No.', 'No.', 'No.'] },
      { t: 'tf', q: 'True or false: a word that appears in every document has idf 0.', a: true, why: 'log(N/N) = 0.' }
    ],
    L: { scenario: 'Design a system that builds a database of places and their countries from news articles.', model: '<p>“First I would <b>retrieve</b> relevant articles with tf-idf and cosine ranking. Then I would run <b>NER</b> as BIO sequence labelling to find location entities, evaluated with <b>entity-level</b> precision, recall and F1, since a partial span counts as wrong. For the located-in relation I would <b>bootstrap</b>: from seed pairs like (Kandy, Sri Lanka), find sentences containing them, extract patterns such as ‘is a city in’, apply the patterns to find new pairs, and repeat. To control <b>semantic drift</b>, where an over-general pattern like ‘lies in’ admits (Pluto, the Kuiper belt), I would require the second argument to be a country entity, score pattern confidence and review samples. The table then supports question answering and summaries.”</p>', checklist: ['IR ranking', 'NER with BIO', 'Entity-level F1', 'Bootstrapping', 'Drift control', 'Application'] },
    M: {
      myths: [['IR and IE are the same.', 'Documents vs facts.', ''], ['Token accuracy measures NER well.', 'Most tokens are O; use entity F1.', ''], ['Bootstrapping always improves with more rounds.', 'Drift accumulates.', ''], ['Common words help ranking.', 'Their idf is near 0.', ''], ['NER is solved.', 'Ambiguity and new domains remain hard.', '']],
      sheet: { def: 'IR ranks documents; IE turns text into structured facts.', flow: 'query → tf-idf cosine → NER (BIO) → relation patterns → database', points: ['w = log(1+tf)·log(N/df).', 'Rank by cosine.', 'BIO: B begins, I inside, O outside.', 'Entity F1: exact span + type.', 'Bootstrap: seeds → patterns → tuples.', 'Drift: over-general patterns.'], keywords: ['tf-idf', 'BIO', 'entity F1', 'bootstrapping'], formula: 'F1 = 2PR / (P + R)' }
    }
  });
})();
