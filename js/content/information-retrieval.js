/* VisualCS content — information retrieval: structured vs unstructured data, text preprocessing (tokenising, stop words, stemming), the inverted index, Boolean retrieval with postings-list intersection, the vector space model with tf-idf weights and cosine ranking, and evaluation with precision, recall, F1, precision@k, average precision and precision–recall curves (sections A–M). Simulation: js/viz/information-retrieval.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const DOCS = [
    'Data mining finds patterns in large data sets',
    'Association rules mining finds frequent itemsets in transaction data',
    'Clustering groups similar data points without labels',
    'Outlier detection finds unusual data points',
    'Search engines rank documents for a query using an inverted index',
    'Text mining applies data mining methods to documents and text'
  ];
  const STOP = new Set(['a', 'an', 'and', 'the', 'in', 'of', 'for', 'to', 'using', 'without', 'is', 'on', 'with']);
  /** Lower-case, split, drop stop words, light stemming (ies → y, plural s). */
  const stem = w => (w.length > 4 && w.endsWith('ies') ? w.slice(0, -3) + 'y' : w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w);
  function tokens(text) { return text.toLowerCase().split(/[^a-z]+/).filter(Boolean).map(w => ({ w, stop: STOP.has(w), t: STOP.has(w) ? null : stem(w) })); }
  const terms = text => tokens(text).filter(x => !x.stop).map(x => x.t);
  /** Inverted index: term → [{d, tf}] sorted by doc id. */
  function index(docs = DOCS) { const I = new Map(); docs.forEach((txt, d) => { const tf = new Map(); terms(txt).forEach(t => tf.set(t, (tf.get(t) || 0) + 1)); tf.forEach((c, t) => { if (!I.has(t)) I.set(t, []); I.get(t).push({ d, tf: c }); }); }); return new Map([...I.entries()].sort((a, b) => a[0].localeCompare(b[0]))); }
  const IDX = index();
  /** Merge-intersect two postings lists, recording each pointer comparison. */
  function intersect(a, b) { const A = (IDX.get(stem(a)) || []).map(p => p.d), B = (IDX.get(stem(b)) || []).map(p => p.d), out = [], steps = []; let i = 0, j = 0; while (i < A.length && j < B.length) { const st = { i, j, a: A[i], b: B[j] }; if (A[i] === B[j]) { out.push(A[i]); st.act = 'match'; i++; j++; } else if (A[i] < B[j]) { st.act = 'advance A'; i++; } else { st.act = 'advance B'; j++; } steps.push({ ...st, out: out.slice() }); } return { A, B, out, steps }; }
  /** tf-idf: w = (1 + log10 tf) · log10(N / df); documents length-normalised. */
  function tfidf(docs = DOCS) {
    const N = docs.length, idf = new Map([...IDX.entries()].map(([t, p]) => [t, Math.log10(N / p.length)]));
    const vec = txt => { const tf = new Map(); terms(txt).forEach(t => tf.set(t, (tf.get(t) || 0) + 1)); const v = new Map(); tf.forEach((c, t) => { if (idf.has(t)) v.set(t, (1 + Math.log10(c)) * idf.get(t)); }); const n = Math.sqrt([...v.values()].reduce((s, x) => s + x * x, 0)) || 1; v.forEach((x, t) => v.set(t, x / n)); return v; };
    return { N, idf, D: docs.map(vec), vec };
  }
  /** Rank documents by cosine similarity to the query. */
  function rank(query, docs = DOCS) { const M = tfidf(docs), q = M.vec(query); const scores = M.D.map((v, d) => ({ d, s: [...q.entries()].reduce((s, [t, w]) => s + w * (v.get(t) || 0), 0) })); return { q, scores, order: [...scores].sort((a, b) => b.s - a.s || a.d - b.d) }; }
  /** Precision/recall at each rank, average precision and 11-point interpolated precision. */
  function evaluate(ranked, relevant) {
    const R = new Set(relevant); let hits = 0, ap = 0; const pts = ranked.map((d, k) => { if (R.has(d)) { hits++; ap += hits / (k + 1); } return { k: k + 1, d, rel: R.has(d), P: hits / (k + 1), Rc: hits / R.size }; });
    const interp = [...Array(11).keys()].map(x => { const r = x / 10, ps = pts.filter(p => p.Rc >= r - 1e-12).map(p => p.P); return ps.length ? Math.max(...ps) : 0; });
    return { pts, AP: ap / R.size, interp };
  }
  const prf = (tp, fp, fn) => { const P = tp / (tp + fp), R = tp / (tp + fn); return { P, R, F: 2 * P * R / (P + R) }; };
  const QUERY = 'text mining patterns', RELEVANT = [0, 1, 5];
  VCS.ir = { DOCS, STOP, stem, tokens, terms, index, IDX, intersect, tfidf, rank, evaluate, prf, QUERY, RELEVANT };

  const f3 = v => v.toFixed(3);
  VCS.defineTopic('information-retrieval', {
    tagline: 'Find the few documents that matter among millions. Turn text into <b>terms</b>, build an <b>inverted index</b>, answer <b>Boolean</b> queries by merging postings lists, <b>rank</b> by tf-idf and cosine similarity, and judge the results with <b>precision, recall</b> and <b>average precision</b>.',
    A: {
      what: 'Information retrieval (IR) is finding material — usually documents of unstructured text — that satisfies an information need from within large collections. Unlike a database query over structured records, an IR query is vague and its answer is a ranked list judged by relevance. Text is first preprocessed: tokenisation splits it into words; normalisation lower-cases them; stop words (the, of, and) are removed; stemming or lemmatisation reduces words to a common root (patterns → pattern, applies → apply). The remaining terms form the vocabulary. An inverted index maps each term to its postings list — the sorted list of documents (document ids) containing it, often with term frequencies and positions — plus the document frequency df (the list’s length). Building it means emitting (term, docID) pairs, sorting them and grouping. Boolean retrieval answers queries such as data AND mining by intersecting postings lists: walk both sorted lists with two pointers, output a doc when the ids are equal and otherwise advance the pointer with the smaller id — O(x + y) for lists of lengths x and y. OR is a merge (union), NOT a difference; for several ANDs, process terms in order of increasing df so intermediate results stay small. Boolean retrieval returns an unranked set — too many or too few results. The vector space model ranks instead: each document and the query become vectors of term weights. Term frequency tf(t, d) rewards terms frequent in the document (often dampened: 1 + log₁₀ tf); inverse document frequency idf(t) = log₁₀(N / df_t) rewards rare terms, since a term in every document carries no information. The tf-idf weight is their product. Vectors are length-normalised and documents ranked by cosine similarity cos(q, d) = q·d / (|q||d|), which is independent of document length. Evaluation compares results with human relevance judgements. Precision = relevant retrieved / retrieved; recall = relevant retrieved / all relevant; F1 is their harmonic mean. For ranked lists, precision@k looks at the top k; plotting precision against recall at each rank gives the precision–recall curve, often interpolated at 11 recall levels (interpolated precision at r = the highest precision at any recall ≥ r); average precision (AP) averages the precision at the rank of each relevant document, and MAP averages AP over queries. Modern engines add BM25 weighting, link analysis (PageRank), learning to rank and dense embeddings, but the inverted index remains the core data structure.',
      why: 'Search engines, e-mail search, legal discovery, library catalogues and retrieval-augmented generation all rest on these ideas. Exams ask you to build an inverted index, intersect postings, compute tf-idf weights and cosine scores, and compute precision, recall and average precision from a ranked list.',
      problem: 'Given a query and a large collection of unstructured documents, return the relevant documents, ideally ranked by relevance.',
      where: 'Web search (Google, Bing), site and e-mail search (Elasticsearch, Lucene, Solr), digital libraries, e-discovery, product search, question answering and retrieval-augmented generation for language models.',
      happens: 'Collect documents → tokenise, normalise, remove stop words, stem → build the inverted index (term → postings, df) → for a query: Boolean merge, or tf-idf vectors and cosine ranking → return the top k → evaluate with precision, recall, AP against relevance judgements.',
      model: '<b>The index at the back of a textbook:</b> instead of reading every page to find “clustering”, you look the word up and get the page numbers (the postings). Pages listed under both “clustering” and “outliers” are the intersection. A good index also tells you which pages talk about a word most — and an ordinary word like “the” is not indexed at all.',
      outcomes: ['Preprocess text into terms (tokenise, stop words, stemming).', 'Build an inverted index and intersect postings lists.', 'Compute tf, idf and tf-idf weights.', 'Rank documents by cosine similarity.', 'Compute precision, recall, F1, precision@k and average precision.']
    },
    B: {
      title: 'Six documents and one question',
      story: 'Six short documents are about data mining and search. After lower-casing, dropping stop words like “in”, “for” and “the” and stemming “patterns” to “pattern”, the index has 29 terms. “data” appears in five documents and “mining” in three; data AND mining walks both postings lists with two pointers and finds documents 1, 2 and 6 in five comparisons. For the ranked query “text mining patterns”, tf-idf weighs “text” and “pattern” (each in one document) far above “mining” (in three), so document 6 — which says text twice — comes first, document 1 (with “pattern”) second and document 2 third, while documents 3–5 score zero. If documents 1, 2 and 6 are the relevant ones, all three appear at the top: precision@3 is 1 and average precision is 1. If the engine had put a non-relevant document second, average precision would drop to (1 + 2/3 + 3/4) / 3 ≈ 0.81.',
      life: [['📖', 'Index at the back of a book', 'Inverted index.'], ['🔍', 'Pages under both words', 'Postings intersection.'], ['💎', 'Rare words are informative', 'idf.'], ['📐', 'Closest in direction, not length', 'Cosine similarity.'], ['🎯', 'Did we find the right ones, and only those?', 'Precision and recall.']],
      tech: [['Inverted index', 'Term → postings', ''], ['df / idf', 'Docs containing t; log(N/df)', ''], ['tf-idf', '(1 + log tf) · idf', ''], ['Cosine', 'q·d / |q||d|', ''], ['AP', 'Mean precision at relevant ranks', '']],
      map: [['Book index entry', 'Postings list', ''], ['Page number', 'Document id', ''], ['Common word not indexed', 'Stop word', ''], ['Best pages first', 'Ranking', '']],
      reality: 'Lucene (inside Elasticsearch and Solr) stores exactly this: compressed postings lists with term frequencies and positions, and ranks with BM25, a refined tf-idf.'
    },
    C: {
      intro: 'Index once, query many times; rank by weighted term overlap; evaluate against judgements.',
      math: `<div class="formula">idf(t) = log₁₀(N / df_t) &nbsp;&nbsp; w(t, d) = (1 + log₁₀ tf(t, d)) · idf(t) &nbsp;&nbsp; cos(q, d) = Σ_t q_t d_t / (|q| |d|)</div>
        <div class="formula" style="font-size:1rem">P = |rel ∩ ret| / |ret| &nbsp;&nbsp; R = |rel ∩ ret| / |rel| &nbsp;&nbsp; F₁ = 2PR / (P + R) &nbsp;&nbsp; AP = (1/|rel|) Σ_{k : d_k relevant} P@k</div>`,
      diagram: {
        w: 1100, h: 200, title: 'An information retrieval system', desc: 'Documents are preprocessed and indexed into postings lists. Queries are processed the same way and answered by Boolean merging or tf-idf cosine ranking; results are evaluated with precision, recall and average precision.',
        nodes: [['docs', 10, 70, 130, 60, 'Documents', 'unstructured text', 'slate'], ['pre', 180, 70, 180, 60, 'Preprocess', 'tokens, stop words, stems', 'blue'], ['idx', 400, 70, 170, 60, 'Inverted index', 'term → postings, df', 'green'], ['bool', 620, 10, 180, 56, 'Boolean', 'merge postings', 'amber'], ['vsm', 620, 130, 180, 56, 'Vector space', 'tf-idf, cosine', 'purple'], ['eval', 860, 70, 220, 60, 'Evaluate', 'precision, recall, AP', 'red']],
        edges: [['docs', 'pre', ''], ['pre', 'idx', ''], ['idx', 'bool', 'AND / OR'], ['idx', 'vsm', 'rank'], ['bool', 'eval', ''], ['vsm', 'eval', '']]
      },
      legend: [['blue', 'Text processing'], ['green', 'Index'], ['amber', 'Boolean'], ['purple', 'Ranking'], ['red', 'Evaluation']]
    },
    D: {
      intro: 'Preprocess six documents, build their inverted index, step through a postings-list intersection, look at the tf-idf matrix, rank the documents for a query by cosine similarity and evaluate the ranking.',
      whatif: 'Move the cut-off k: precision@k and recall@k trade against each other. Pick another Boolean query to watch the two pointers walk different postings lists.',
      reality: 'Every weight, score and metric is computed from the six documents; the intersection is checked against a plain set intersection.'
    },
    E: [
      ['Text preprocessing', 'Tokenise, lower-case, stop words, stem.', 'Comparable terms.', 'Normalisation', 'Raw text', 'Terms', 'Index.'],
      ['Inverted index', 'Term → sorted postings, df.', 'Avoid scanning documents.', 'Sort and group', 'Terms per doc', 'Index', 'Boolean queries.'],
      ['Boolean retrieval', 'Merge-intersect postings.', 'Exact-match queries.', 'Two pointers, O(x + y)', 'Postings', 'Doc set', 'Ranking.'],
      ['tf-idf weighting', 'Frequent here, rare elsewhere.', 'Informative terms count more.', 'log scaling', 'tf, df, N', 'Weights', 'Similarity.'],
      ['Cosine ranking', 'Normalised dot product.', 'Rank by relevance.', 'Length independence', 'Query and doc vectors', 'Ranked list', 'Evaluate.'],
      ['Evaluation', 'Precision, recall, F1, P@k, AP, PR curve.', 'Compare systems.', 'Relevance judgements', 'Ranked list, relevant set', 'Scores', 'Done.']
    ],
    F: [
      { term: 'Information retrieval', alias: ['information retrieval', 'ir', 'search engine', 'unstructured data', 'information need'], def: 'Finding documents of unstructured material that satisfy an information need from a large collection.', purpose: 'Search.', how: 'Index the collection; match and rank against queries.', example: 'Web search, e-mail search.', related: 'Database query', deep: '<p>Databases return exactly the records matching a precise query; IR returns a ranked list judged by relevance.</p>' },
      { term: 'Text preprocessing', alias: ['tokenisation', 'tokenization', 'stop words', 'stopwords', 'stemming', 'lemmatisation', 'normalisation'], def: 'Splitting text into tokens, normalising them, removing stop words and reducing words to roots.', purpose: 'Match different forms of a word; shrink the index.', how: 'Porter stemmer, lemmatiser, stop list.', example: 'applies → apply, patterns → pattern.', related: 'Vocabulary', deep: '<p>Stemming is rule-based and may produce non-words; lemmatisation uses a dictionary.</p>' },
      { term: 'Inverted index', alias: ['inverted index', 'postings', 'postings list', 'dictionary', 'document frequency', 'df'], def: 'A map from each term to the sorted list of documents containing it.', purpose: 'Answer queries without scanning documents.', how: 'Emit (term, doc) pairs, sort, group; store df.', example: 'mining → [1, 2, 6].', related: 'Book index', deep: '<p>Postings often also store tf and positions (for phrase queries) and are compressed with gap encoding.</p>' },
      { term: 'Boolean retrieval', alias: ['boolean retrieval', 'boolean query', 'intersection', 'merge', 'and query'], def: 'Queries combining terms with AND, OR, NOT, answered by set operations on postings.', purpose: 'Exact-match search.', how: 'Two-pointer merge in O(x + y); process rarest terms first.', example: 'data AND mining → 1, 2, 6.', related: 'Skip pointers', deep: '<p>Results are unranked, so Boolean search tends to return too many or too few documents.</p>' },
      { term: 'tf-idf', alias: ['tf-idf', 'tfidf', 'term frequency', 'inverse document frequency', 'idf', 'tf'], def: 'w(t, d) = (1 + log tf) · log(N / df).', purpose: 'Weight terms by local importance and global rarity.', how: 'Compute tf per doc, df per term.', example: '“text” idf = log(6/1) = 0.778; “data” log(6/5) = 0.079.', related: 'BM25', deep: '<p>BM25 saturates tf and normalises by document length; it is the default in Lucene.</p>' },
      { term: 'Vector space model and cosine', alias: ['vector space model', 'cosine similarity', 'cosine', 'ranking', 'ranked retrieval'], def: 'Documents and queries as tf-idf vectors, ranked by the cosine of the angle between them.', purpose: 'Ranked retrieval.', how: 'Normalise vectors; dot product.', example: 'Document 6 ranks first for “text mining patterns”.', related: 'Embeddings', deep: '<p>Dense retrieval replaces sparse tf-idf vectors with learned embeddings but keeps cosine ranking.</p>' },
      { term: 'Precision, recall and average precision', alias: ['precision', 'recall', 'f1', 'f-measure', 'precision at k', 'average precision', 'map', 'precision recall curve', 'interpolated precision'], def: 'Precision: fraction of retrieved that are relevant. Recall: fraction of relevant that are retrieved. AP: mean precision at the ranks of relevant documents.', purpose: 'Evaluate retrieval.', how: 'Compare the ranked list with relevance judgements.', example: 'Relevant at ranks 1, 3, 4: AP = (1 + 2/3 + 3/4)/3 ≈ 0.81.', related: 'Confusion matrix', deep: '<p>MAP averages AP over a set of queries; interpolated precision at recall r is the maximum precision at any recall ≥ r.</p>' }
    ],
    G: function () {
      const I = VCS.ir, ix = I.IDX, x = I.intersect('data', 'mining'), M = I.tfidf(), rk = I.rank(I.QUERY), ev = I.evaluate(rk.order.map(o => o.d), I.RELEVANT), alt = I.evaluate([0, 3, 1, 5, 2, 4], I.RELEVANT);
      return {
        intro: `Documents: ${I.DOCS.map((d, i) => `D${i + 1} “${d}”`).join('; ')}.`,
        steps: [
          ['Preprocess', `<div class="calc">D6 tokens: ${I.tokens(I.DOCS[5]).map(t => (t.stop ? `<s>${t.w}</s>` : t.t)).join(' ')}\nvocabulary: ${ix.size} terms</div>`],
          ['Inverted index (part)', `<div class="calc">${['data', 'mining', 'pattern', 'text', 'point', 'document'].map(t => `${t.padEnd(9)} df=${ix.get(t).length}  → ${ix.get(t).map(p => `D${p.d + 1}${p.tf > 1 ? '×' + p.tf : ''}`).join(', ')}`).join('\n')}</div>`],
          ['Boolean: data AND mining', `<div class="calc">data: ${x.A.map(d => 'D' + (d + 1)).join(' ')}   mining: ${x.B.map(d => 'D' + (d + 1)).join(' ')}\n${x.steps.map(s => `D${s.a + 1} vs D${s.b + 1} → ${s.act}`).join('\n')}\nresult: ${x.out.map(d => 'D' + (d + 1)).join(', ')} (${x.steps.length} comparisons)</div>`],
          ['tf-idf and cosine for “text mining patterns”', `<div class="calc">idf: text ${f3(M.idf.get('text'))}, pattern ${f3(M.idf.get('pattern'))}, mining ${f3(M.idf.get('mining'))}, data ${f3(M.idf.get('data'))}\nquery vector (normalised): ${[...rk.q.entries()].map(([t, w]) => `${t} ${f3(w)}`).join(', ')}\nscores: ${rk.order.map(o => `D${o.d + 1} ${f3(o.s)}`).join(', ')}</div>`],
          ['Evaluate (relevant: D1, D2, D6)', `<div class="calc">${ev.pts.map(p => `rank ${p.k} D${p.d + 1} ${p.rel ? '✓' : '·'}  P=${f3(p.P)} R=${f3(p.Rc)}`).join('\n')}\nAP = ${f3(ev.AP)}; a worse ranking D1, D4, D2, D6 … gives AP = ${f3(alt.AP)}</div>`]
        ],
        result: `<p>Boolean AND finds D1, D2 and D6; tf-idf ranks D6, D1, D2 on top with all other documents at zero, for an average precision of ${f3(ev.AP)}.</p>`,
        interpret: 'idf does the heavy lifting: “data” is in five of six documents, so it barely moves any score, while the rare words “text” and “pattern” decide the order.',
        tryit: ['N = 1 000 000 documents; a term appears in 1 000 of them and 3 times in document d. Its tf-idf weight in d?', '<div class="calc">(1 + log₁₀ 3)(log₁₀ 1000) = 1.477 × 3 = <span class="hl">4.43</span></div>'],
        verify: { vocab: ix.size, and: x.out, steps: x.steps.length, order: rk.order.map(o => o.d), scores: rk.order.map(o => o.s), AP: ev.AP, altAP: alt.AP, interp: ev.interp, idfText: M.idf.get('text') }
      };
    },
    H: {
      tables: [
        { title: 'Boolean vs ranked retrieval', head: ['', 'Boolean', 'Vector space (tf-idf)'], rows: [['Query', 'AND / OR / NOT expression', 'Free text'], ['Result', 'Unranked set', 'Ranked list'], ['Match', 'Exact', 'Partial, weighted'], ['Pros', 'Precise, predictable, fast', 'Best matches first, tolerant'], ['Cons', 'Feast or famine', 'Ignores word order and meaning']] },
        { title: 'Evaluation measures', head: ['Measure', 'Formula', 'Answers'], rows: [['Precision', 'relevant retrieved / retrieved', 'How much of what I got is useful?'], ['Recall', 'relevant retrieved / relevant', 'How much of the useful did I get?'], ['F1', '2PR / (P + R)', 'Balance of both'], ['P@k', 'precision in the top k', 'Quality of the first page'], ['AP / MAP', 'mean precision at relevant ranks', 'Ranking quality overall']] }
      ],
      choose: { options: ['Boolean retrieval', 'tf-idf ranking', 'Recall-oriented evaluation'], questions: [['Lawyer must find every document mentioning a contract number', [3, 0, 2], [1, 0, 1], 'Exact match, nothing may be missed.'], ['User types a vague question into a search box', [0, 3, 0], [0, 1, 0], 'Ranked partial matches.'], ['Patent search where missing one prior work is costly', [1, 1, 3], [0, 0, 1], 'Recall matters most.']] }
    },
    I: {
      adv: [['Fast lookup', 'Postings instead of scanning.'], ['Ranking', 'Best matches first.'], ['Simple, robust weighting', 'tf-idf works well out of the box.'], ['Measurable', 'Standard metrics and test collections.']],
      dis: [['Bag of words', 'Ignores order and meaning.'], ['Vocabulary mismatch', 'car vs automobile.'], ['Judgements are expensive', 'Recall needs all relevant documents.']],
      lim: [['Stemming errors', 'Over- and under-stemming.'], ['Index maintenance', 'Updates and deletions.'], ['Spam and adversarial pages', 'Need link analysis and learning to rank.']],
      apps: [['Web and site search', ''], ['E-mail and document search', ''], ['E-discovery', ''], ['Retrieval-augmented generation', '']]
    },
    J: {
      defs: [['Inverted index', `A mapping from each ${kw('term to the sorted list of documents')} that contain it.`], ['Inverse document frequency', `idf(t) = ${kw('log(N / df_t)')}, high for rare terms and zero for terms in every document.`], ['Average precision', `The ${kw('mean of the precision values at the ranks of the relevant documents')}.`]],
      two: [['Why are postings lists kept sorted?', `<p>So that AND/OR can be computed by a ${kw('linear merge')} with two pointers.</p>`], ['Why use idf?', `<p>Terms in ${kw('many documents')} do not discriminate between them.</p>`], ['Why cosine rather than dot product?', `<p>It is ${kw('independent of document length')}.</p>`]],
      five: [['Build the inverted index for D1–D3 and answer data AND mining.', '<p>data → 1, 2, 3; mining → 1, 2; finds → 1, 2; …; intersection by merge → D1, D2.</p>'], ['A system retrieves 8 documents, 6 relevant; there are 10 relevant in total. Precision, recall, F1.', '<p>P = 0.75, R = 0.6, F1 = 0.667.</p>']],
      ten: [['Explain the architecture of a text retrieval system from preprocessing to evaluation, with an inverted index, a Boolean query, tf-idf cosine ranking and precision/recall/AP on an example.', '<p>Tokens and stems; index with df; two-pointer intersection; idf = log(N/df), cosine ranking; P, R, F1, P@k, AP.</p>']],
      numerical: [['N = 6, df = 2. idf (log₁₀)?', '<div class="calc">log₁₀ 3 = <span class="hl">0.477</span></div>'], ['Ranked list relevance ✓ · ✓ ✓ (3 relevant in total). AP?', '<div class="calc">(1 + 2/3 + 3/4)/3 = <span class="hl">0.806</span></div>']],
      marks: '<ul class="mb-0"><li>Preprocessing and index: 3.</li><li>Boolean and ranking: 4.</li><li>Evaluation: 3.</li></ul>',
      keywords: ['tokenisation', 'stop words', 'stemming', 'inverted index', 'postings', 'document frequency', 'Boolean retrieval', 'intersection', 'tf-idf', 'cosine similarity', 'precision', 'recall', 'average precision']
    },
    K: [
      { t: 'mcq', q: 'An inverted index maps…', o: ['Documents to their terms', 'Terms to the documents containing them', 'Queries to results', 'Terms to synonyms'], a: 1, why: 'Term → postings.', no: ['That is the forward index.', null, 'A cache.', 'A thesaurus.'] },
      { t: 'num', q: 'N = 1 000 documents, a term appears in 10. idf with log₁₀?', a: 2, tol: 0.001, why: 'log₁₀ 100.' },
      { t: 'tf', q: 'True or false: a term that appears in every document has idf 0.', a: true, why: 'log(N/N) = 0.' },
      { t: 'fill', q: 'Reducing “patterns” to “pattern” is called ____.', a: ['stemming', 'lemmatisation', 'lemmatization'], why: 'Stemming.' },
      { t: 'num', q: 'Postings lists of lengths 40 and 60. Maximum comparisons for a merge intersection?', a: 100, tol: 1, why: 'O(x + y).' },
      { t: 'mcq', q: 'Retrieved 10, of which 4 relevant; 8 relevant exist. Recall?', o: ['0.4', '0.5', '0.8', '0.25'], a: 1, why: '4/8.', no: ['That is precision.', null, 'No.', 'No.'] },
      { t: 'scn', q: 'Query with three AND terms whose df are 1 000, 50 and 20 000. Best processing order?', o: ['As typed', '50, 1 000, 20 000', '20 000, 1 000, 50', 'Any order is equal'], a: 1, why: 'Rarest first keeps intermediate results small.', no: ['Not optimal.', null, 'Largest intermediate results.', 'Cost differs.'] },
      { t: 'order', q: 'Order building an inverted index.', o: ['Tokenise and normalise the documents', 'Emit (term, docID) pairs', 'Sort the pairs by term, then docID', 'Group into postings lists and record df'], why: 'Index construction.' },
      { t: 'match', q: 'Match.', o: [['Precision', 'relevant retrieved / retrieved'], ['Recall', 'relevant retrieved / relevant'], ['idf', 'log(N / df)'], ['Cosine', 'normalised dot product']], why: 'Definitions.' },
      { t: 'num', q: 'Relevant documents at ranks 1 and 4 (2 relevant in total). Average precision?', a: 0.75, tol: 0.001, why: '(1 + 2/4)/2.' },
      { t: 'tf', q: 'True or false: cosine similarity favours long documents simply because they contain more words.', a: false, why: 'Vectors are length-normalised.' }
    ],
    L: { scenario: 'Explain how a search engine finds and ranks documents and how its quality is measured.', model: '<p>“Documents are <b>tokenised</b>, lower-cased, <b>stop words</b> removed and words <b>stemmed</b>. An <b>inverted index</b> maps every term to its sorted <b>postings list</b> of documents and its document frequency. A <b>Boolean</b> query like data AND mining is answered by walking both postings lists with two pointers — linear in their lengths, rarest term first. For <b>ranked retrieval</b>, documents and query become <b>tf-idf</b> vectors — (1 + log tf) × log(N/df), so frequent-here, rare-elsewhere terms weigh most — and are ranked by <b>cosine similarity</b>. Quality is measured against relevance judgements: <b>precision</b> (how much retrieved is relevant), <b>recall</b> (how much relevant is retrieved), F1, precision@k, and <b>average precision</b>, the mean precision at each relevant document’s rank, averaged over queries as MAP.”</p>', checklist: ['Preprocessing', 'Inverted index and df', 'Postings intersection', 'tf-idf', 'Cosine ranking', 'Precision and recall', 'P@k / AP / MAP'] },
    M: {
      myths: [['Search engines scan every document per query.', 'They look up postings in an inverted index.', ''], ['Frequent words are the most important.', 'idf down-weights common words.', ''], ['High precision implies high recall.', 'They trade off.', ''], ['Boolean search ranks results.', 'It returns an unranked set.', ''], ['Stemming always gives real words.', 'Stems may be non-words.', '']],
      sheet: { def: 'Finding and ranking relevant unstructured documents.', flow: 'tokenise → stop words → stem → index → Boolean merge or tf-idf cosine → evaluate', points: ['Postings sorted by doc id.', 'AND = two-pointer merge.', 'idf = log(N/df).', 'Rank by cosine.', 'AP = mean P at relevant ranks.'], keywords: ['inverted index', 'postings', 'tf-idf', 'cosine', 'precision/recall'], formula: 'w = (1 + log tf) · log(N/df)' }
    }
  });
})();
