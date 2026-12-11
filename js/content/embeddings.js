/* VisualCS content — Embeddings & vector search (sections A–M). Simulation: js/viz/embeddings.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  VCS.vec = {
    dot: (a, b) => a.reduce((s, x, i) => s + x * b[i], 0),
    norm: a => Math.hypot(...a),
    cos(a, b) { return VCS.vec.dot(a, b) / (VCS.vec.norm(a) * VCS.vec.norm(b)); },
    /** Toy 2-D "embeddings" (a 2-D picture of a high-dimensional space) for 18 sentences in 3 topics. */
    docs: [
      ['How to knead bread dough', 'cooking', [0.92, 0.38]], ['Best oven temperature for sourdough', 'cooking', [0.85, 0.52]], ['Quick pasta sauce recipe', 'cooking', [0.97, 0.22]], ['Why does my cake sink?', 'cooking', [0.8, 0.45]], ['Spices for a chicken curry', 'cooking', [0.99, 0.08]], ['Baking cookies without eggs', 'cooking', [0.88, 0.48]],
      ['Who won the cricket world cup?', 'sports', [-0.35, 0.94]], ['Offside rule in football explained', 'sports', [-0.15, 0.99]], ['Training plan for a marathon', 'sports', [0.12, 0.99]], ['Tennis serve technique', 'sports', [-0.42, 0.9]], ['Best stretches after running', 'sports', [0.25, 0.97]], ['How many players in a rugby team?', 'sports', [-0.28, 0.96]],
      ['How do interest rates affect loans?', 'finance', [-0.72, -0.69]], ['Saving for retirement in your 20s', 'finance', [-0.55, -0.83]], ['What is a stock index fund?', 'finance', [-0.86, -0.5]], ['Credit score explained', 'finance', [-0.62, -0.78]], ['Budgeting tips for students', 'finance', [-0.38, -0.92]], ['How inflation erodes savings', 'finance', [-0.78, -0.62]]
    ],
    queries: { 'How do I bake bread at home?': [0.9, 0.44], 'Is a pension worth it?': [-0.5, -0.86], 'Running shoes for beginners': [0.2, 0.98], 'Cost of baking supplies vs eating out': [0.25, -0.2] }
  };

  VCS.defineTopic('embeddings', {
    tagline: 'Turn text (or images) into <b>vectors</b> so that <b>similar meaning = nearby direction</b>. Then search by meaning: embed the query and find its <b>nearest neighbours</b> — fast, with a vector index.',
    A: {
      what: 'An embedding is a list of numbers (a vector, often 384–3,072 dimensions) produced by a neural network to represent the meaning of a piece of content. Vector search finds stored embeddings most similar to a query embedding, usually by cosine similarity.',
      why: 'Keyword search fails when words differ but meaning matches (“car” vs “automobile”, “pension” vs “retirement savings”). Word2Vec (2013) showed meaning can be captured geometrically; transformer encoders (BERT, 2018; sentence-transformers, 2019) made high-quality sentence embeddings practical.',
      problem: 'Semantic search, recommendation and retrieval over millions of items in milliseconds, by meaning rather than exact words.',
      where: 'Retrieval for chatbots (RAG), Spotify/Netflix recommendations, Google image and semantic search, duplicate-question detection (Stack Overflow, Quora), vector databases such as Pinecone, Weaviate, Milvus, pgvector.',
      happens: 'Offline: an embedding model converts every document into a vector stored in an index. Online: the query is embedded with the same model, similarities are computed (exactly or approximately), and the top-k most similar items are returned.',
      model: '<b>A map of meaning.</b> Every sentence gets a location; sentences about baking end up in the same neighbourhood. Searching = dropping a pin for your question and listing the closest locations.',
      outcomes: ['Compute dot product, Euclidean distance and cosine similarity.', 'Explain why the same embedding model must be used for documents and queries.', 'Retrieve top-k neighbours by hand.', 'Explain approximate nearest-neighbour indexes (IVF, HNSW) and the speed/recall trade-off.', 'Recognise limitations: domain shift, chunking, keyword-sensitive queries.']
    },
    B: {
      title: 'A library organised by topic, not alphabet',
      story: 'Imagine a library where books are shelved by what they are about: every cookbook in one wing, sports in another, money in a third, with books on “cost of baking” sitting between cooking and finance. A librarian reads your question, walks to the matching spot, and grabs the nearest books — even if their titles share no words with your question.',
      life: [['📚', 'Books placed by meaning', 'Embeddings of documents.'], ['🗺️', 'The floor plan', 'Vector space.'], ['🙋', 'Your question placed on the map', 'Query embedding.'], ['🚶', 'Grab the nearest books', 'k-nearest-neighbour search.'], ['🧭', 'Signposts to the right wing', 'Approximate index (IVF/HNSW).']],
      tech: [['🤖', 'Embedding model', 'Encoder network (e.g. sentence-transformers).'], ['📐', 'Vectors', 'd-dimensional float arrays.'], ['∠', 'Cosine similarity', 'Angle between vectors.'], ['🔝', 'Top-k', 'Most similar items.'], ['🗄️', 'Vector database', 'Stores vectors + metadata, builds ANN indexes.']],
      map: [['Floor plan', 'Embedding space', 'Real spaces have hundreds of dimensions; 2-D pictures are projections that distort distances.'], ['Walking distance', 'Cosine similarity', 'Cosine measures direction, not length; normalised vectors make cosine and dot product equivalent.'], ['Signposts', 'ANN index', 'Approximate indexes may occasionally miss a true nearest neighbour (recall < 100%).']],
      reality: 'Embeddings capture meaning as learned from training data — they inherit its biases and can miss rare jargon, numbers, names and negation (“not good” may sit near “good”). Hybrid search (keywords + vectors) and reranking help.'
    },
    C: {
      intro: 'Similarity measures and the search pipeline.',
      math: `<div class="grid g-3"><div class="formula" style="font-size:1.05rem"><b>Dot product</b><br>a·b = Σ aᵢbᵢ</div><div class="formula" style="font-size:1.05rem"><b>Cosine similarity</b><br>a·b / (‖a‖‖b‖) ∈ [−1, 1]</div><div class="formula" style="font-size:1.05rem"><b>Euclidean</b><br>‖a − b‖ = √Σ(aᵢ − bᵢ)²</div></div>
        <div class="callout">If all vectors are normalised to length 1, cosine similarity = dot product, and ‖a − b‖² = 2 − 2·cos — so all three rank neighbours identically.</div>`,
      diagram: {
        w: 1100, h: 300, title: 'Embedding and vector search pipeline', desc: 'Offline, documents are chunked and embedded by an embedding model and stored with metadata in a vector index. Online, the user query is embedded by the same model and the index returns the top k most similar vectors, which are optionally reranked and returned.',
        groups: [[10, 10, 640, 130, 'Offline indexing', 'blue'], [10, 160, 1080, 130, 'Online query', 'p']],
        nodes: [['docs', 30, 45, 150, 70, 'Documents', 'pages, products, FAQs', 'slate'], ['emb1', 220, 45, 170, 70, 'Embedding model', 'text → vector', 'purple'], ['idx', 430, 45, 200, 70, 'Vector index', 'HNSW / IVF + metadata', 'blue'], ['q', 30, 195, 150, 70, 'User query', '“bake bread at home”', 'slate'], ['emb2', 220, 195, 170, 70, 'Same embedding model', 'query → vector', 'purple'], ['ann', 430, 195, 200, 70, 'ANN search', 'cosine, top-k', 'amber'], ['rr', 670, 195, 180, 70, 'Rerank (optional)', 'cross-encoder', 'teal'], ['res', 890, 195, 180, 70, 'Results', 'most similar items', 'green']],
        edges: [['docs', 'emb1', ''], ['emb1', 'idx', 'vectors'], ['q', 'emb2', ''], ['emb2', 'ann', 'query vector'], ['idx', 'ann', 'lookup', { dash: true }], ['ann', 'rr', 'candidates'], ['rr', 'res', '']]
      },
      legend: [['purple', 'Embedding model'], ['blue', 'Index'], ['amber', 'Similarity search']]
    },
    D: {
      intro: '18 sentences in three topics, shown as 2-D vectors (a picture of what a high-dimensional embedding space does). Pick a query: it is embedded, cosine similarities are computed to every document, and the top-k are returned. Then see how an IVF index searches only the nearest cluster.',
      whatif: 'Choose the mixed query “Cost of baking supplies vs eating out” — it sits between topics and its top results mix cooking and finance. Set probes = 1 and watch the approximate search miss a true neighbour.',
      reality: 'Production systems use 768–3,072-dimensional embeddings, normalise them, and use HNSW graphs or IVF-PQ quantisation to search hundreds of millions of vectors in milliseconds.'
    },
    E: [
      ['Embed the documents', 'Run each document through the embedding model.', 'Represents meaning numerically.', 'Embedding model', 'Text', 'Vectors', 'Store/index.'],
      ['Similar meaning → similar direction', 'Training places related texts close together.', 'Enables search by meaning.', 'Learned embedding space', 'Vectors', 'Clustered neighbourhoods', 'Embed a query.'],
      ['Embed the query', 'Use the SAME model to embed the user’s query.', 'Vectors from different models are not comparable.', 'Embedding model', 'Query text', 'Query vector', 'Compare.'],
      ['Compute similarities', 'Cosine similarity between the query and each document vector.', 'Measures closeness in meaning.', 'Similarity function', 'Query + doc vectors', 'Scores', 'Rank.'],
      ['Return top-k', 'Sort by similarity, return the k best (optionally filter by metadata).', 'Most relevant results first.', 'Ranker', 'Scores', 'Top-k items', 'Scale up.'],
      ['Approximate search (IVF/HNSW)', 'Partition or graph-link the vectors so only a fraction is compared.', 'Brute force is O(N·d) per query — too slow for millions.', 'ANN index', 'Vectors', 'Fast candidates (recall < 100%)', 'Rerank / use in RAG.']
    ],
    F: [
      { term: 'Embedding', alias: ['vector', 'embeddings'], def: 'A dense numeric vector representing content so that similar items have similar vectors.', purpose: 'Make meaning computable.', how: 'Produced by an encoder network trained on large data (e.g. contrastive learning).', example: '“bake bread” → [0.12, −0.33, …] (768 numbers).', related: 'Transformer, cosine', deep: '<p>Sentence embedding models are often trained contrastively: pull paraphrase pairs together, push random pairs apart.</p>' },
      { term: 'Cosine similarity', alias: ['cosine'], def: 'cos θ = a·b/(‖a‖‖b‖), the cosine of the angle between vectors.', purpose: 'Compare direction (meaning) regardless of length.', how: '1 = same direction, 0 = unrelated, −1 = opposite.', example: 'cos([1,0],[1,1]) = 0.707.', related: 'Dot product', deep: '<p>With unit-length vectors, maximising cosine = maximising dot product = minimising Euclidean distance.</p>' },
      { term: 'Nearest-neighbour search', alias: ['knn search', 'top-k', 'semantic search'], def: 'Finding the stored vectors most similar to a query.', purpose: 'Retrieval by meaning.', how: 'Exact: compare with all N vectors. Approximate: use an index.', example: 'Top-5 FAQ answers for a support question.', related: 'KNN classifier', deep: '<p>Exact search costs O(N·d) per query; at 10⁸ vectors × 768 dims this is ~10¹¹ operations — too slow for interactive use.</p>' },
      { term: 'ANN index (IVF, HNSW)', alias: ['ann', 'hnsw', 'ivf', 'approximate nearest neighbour'], def: 'Approximate nearest-neighbour data structures trading a little recall for large speed-ups.', purpose: 'Millisecond search over millions of vectors.', how: 'IVF: K-Means partitions, probe the closest few. HNSW: multi-layer proximity graph, greedy navigation.', example: 'nprobe = 8 of 1,024 IVF lists.', related: 'K-Means', deep: '<p>Product quantisation (PQ) compresses vectors into short codes to fit huge indexes in memory. Recall@k measures how many true neighbours ANN returns.</p>' },
      { term: 'Vector database', alias: ['pinecone', 'pgvector', 'weaviate'], def: 'A database that stores vectors with metadata and supports similarity search.', purpose: 'Production retrieval with filtering, updates and scaling.', how: 'Maintains ANN indexes; supports hybrid filters.', example: 'pgvector in PostgreSQL, Pinecone, Milvus, Weaviate.', related: 'RAG', deep: '<p>Metadata filters (e.g. language = en, date > 2024) combined with ANN are harder than they look: pre-filtering vs post-filtering trade-offs.</p>' },
      { term: 'Dimensionality', alias: ['dimensions'], def: 'Number of numbers in each embedding.', purpose: 'Capacity to encode nuance vs storage/compute cost.', how: 'Typical 384, 768, 1,536, 3,072.', example: '1M docs × 768 floats × 4 bytes ≈ 3 GB.', related: 'Curse of dimensionality', deep: '<p>Matryoshka embeddings let you truncate vectors to fewer dimensions with graceful quality loss.</p>' },
      { term: 'Hybrid search & reranking', alias: ['hybrid search', 'reranking', 'bm25'], def: 'Combining keyword (BM25) and vector results, then reordering candidates with a more accurate model.', purpose: 'Better precision, especially for names, codes and rare terms.', how: 'Reciprocal rank fusion; cross-encoder rerankers score (query, document) pairs.', example: 'Error code “E-4021” is found by keywords, not embeddings.', related: 'RAG', deep: '<p>Cross-encoders read query and document together, so they are more accurate but too slow to run over the whole corpus — hence retrieve-then-rerank.</p>' }
    ],
    G: function () {
      const V = VCS.vec, q = [0.9, 0.44], f = x => VCS.fmt(x, 4);
      const ds = V.docs.map(d => ({ t: d[0], c: d[1], v: d[2], s: V.cos(q, d[2]) })).sort((a, b) => b.s - a.s);
      return {
        intro: 'Query “How do I bake bread at home?” embedded as q = (0.9, 0.44). Cosine similarity with each document vector (computed live).',
        steps: [
          ['One calculation in detail', `<div class="calc">d = “How to knead bread dough” = (0.92, 0.38)\nq·d = 0.9×0.92 + 0.44×0.38 = ${f(V.dot(q, [0.92, 0.38]))}\n‖q‖ = ${f(V.norm(q))}, ‖d‖ = ${f(V.norm([0.92, 0.38]))}\ncos = ${f(V.dot(q, [0.92, 0.38]))} / (${f(V.norm(q))} × ${f(V.norm([0.92, 0.38]))}) = <span class="hl">${f(V.cos(q, [0.92, 0.38]))}</span></div>`],
          ['All similarities, ranked', `<div class="table-wrap"><table class="data"><thead><tr><th>#</th><th>Document</th><th>topic</th><th class="num">cosine</th></tr></thead><tbody>${ds.map((d, i) => `<tr class="${i < 3 ? 'hl' : ''}"><td>${i + 1}</td><td>${d.t}</td><td>${d.c}</td><td class="num">${f(d.s)}</td></tr>`).join('')}</tbody></table></div>`],
          ['Storage estimate for a real system', '<div class="calc">1,000,000 chunks × 768 dims × 4 bytes = 3,072,000,000 B ≈ <span class="hl">3.07 GB</span> (before index overhead)\nbrute-force per query: 1,000,000 × 768 ≈ 7.7 × 10⁸ multiply-adds</div>']
        ],
        result: `<p>Top-3: ${ds.slice(0, 3).map(d => `“${d.t}”`).join(', ')} — all cooking, none sharing the word “home”.</p>`,
        interpret: 'Semantic search matched “bake bread” with “knead bread dough” and “sourdough” even though the wording differs; finance and sports documents point in other directions, so their cosine is low or negative.',
        tryit: ['Compute the cosine similarity of a = (3, 4) and b = (4, 3). Are they close in meaning?', '<div class="calc">a·b = 12 + 12 = 24; ‖a‖ = ‖b‖ = 5\ncos = 24/25 = <span class="hl">0.96</span> → very similar direction</div>']
      };
    },
    H: {
      tables: [{ title: 'Keyword search vs vector search vs hybrid', head: ['Aspect', 'Keyword (BM25)', 'Vector (semantic)', 'Hybrid'], rows: [['Matches', 'Exact terms', 'Meaning / paraphrases', 'Both'], ['Synonyms', 'Missed', 'Handled', 'Handled'], ['IDs, codes, names', 'Excellent', 'Often weak', 'Excellent'], ['Index', 'Inverted index', 'ANN index', 'Both'], ['Explainability', 'High (matched words)', 'Low', 'Medium']] }, { title: 'Exact vs approximate nearest-neighbour search', head: ['Aspect', 'Exact (brute force)', 'IVF', 'HNSW'], rows: [['Query cost', 'O(N·d)', '≈ (nprobe/nlist)·N·d', '≈ O(log N) hops'], ['Recall', '100%', 'Tunable via nprobe', 'Tunable via ef'], ['Memory', 'Vectors only', 'Vectors + centroids', 'Vectors + graph links'], ['Updates', 'Trivial', 'Re-cluster periodically', 'Incremental inserts']] }],
      choose: { options: ['Keyword search', 'Vector search', 'Hybrid + rerank'], questions: [['Do users search with exact codes, SKUs or names?', [3, 0, 2], [0, 2, 1], 'Keywords handle exact tokens best.'], ['Do users paraphrase or ask natural questions?', [0, 3, 2], [2, 0, 0], 'Embeddings capture meaning.'], ['Is answer quality critical (e.g. RAG for support)?', [0, 1, 3], [1, 1, 0], 'Hybrid retrieval + reranking gives the best precision.']] }
    },
    I: {
      adv: [['Semantic matching', 'Finds paraphrases and synonyms.'], ['Multilingual/multimodal', 'Same space for languages or images and text.'], ['Fast at scale', 'ANN indexes give millisecond search.'], ['Reusable', 'One embedding powers search, clustering, recommendations.']],
      dis: [['Opaque', 'Hard to explain why items matched.'], ['Model-dependent', 'Changing model requires re-embedding everything.'], ['Weak on exact tokens', 'IDs, numbers, rare names.'], ['Storage/compute cost', 'GBs of vectors, GPU/CPU for embedding.']],
      lim: [['Negation and fine logic', '“not refundable” vs “refundable” may look similar.'], ['Domain shift', 'General models miss specialised jargon.'], ['Exact-match requirements', 'Use keyword or structured search.']],
      apps: [['RAG chatbots', 'Retrieve relevant document chunks.'], ['Recommendations', 'Similar products/songs.'], ['Duplicate detection', 'Near-duplicate questions or tickets.'], ['Image search', 'Text-to-image retrieval with CLIP.'], ['Anomaly detection', 'Items far from any cluster.']]
    },
    J: {
      defs: [['Embedding', `A ${kw('dense vector')} representation where ${kw('semantic similarity')} corresponds to ${kw('geometric closeness')}.`], ['Cosine similarity', `${kw('a·b/(‖a‖‖b‖)')}, the cosine of the angle between vectors.`], ['ANN', `${kw('Approximate nearest-neighbour')} search trading a little ${kw('recall')} for large ${kw('speed')} gains.`]],
      two: [['Why must queries and documents use the same embedding model?', '<p>Different models produce <mark class="kw">incompatible vector spaces</mark>; similarities would be meaningless.</p>'], ['What does cosine similarity of 0 mean?', '<p>The vectors are <mark class="kw">orthogonal</mark> — unrelated directions.</p>'], ['Name two ANN index types.', '<p><mark class="kw">IVF</mark> (cluster-based) and <mark class="kw">HNSW</mark> (graph-based).</p>']],
      five: [['Explain semantic search using embeddings.', '<p>Offline embedding + indexing; online query embedding; cosine similarity; top-k; reranking; with a worked cosine example.</p>'], ['Explain IVF approximate search.', '<ul><li>Cluster vectors with K-Means into nlist cells.</li><li>Store each vector in its cell’s list.</li><li>Query: find nearest nprobe centroids.</li><li>Compare only vectors in those lists.</li><li>Trade-off: speed vs recall.</li></ul>']],
      ten: [['Discuss embeddings and vector databases: how embeddings are produced and compared, how vector search scales with ANN indexes, and their role in modern AI applications.', '<p>Introduction → embedding models → similarity metrics with example → exact search cost → IVF/HNSW → vector DBs and metadata → hybrid search & reranking → applications (RAG, recommendations) → limitations → conclusion.</p>']],
      compare: [['Compare keyword and vector search.', '<p>Use the Section H table.</p>']],
      numerical: [['q = (1, 2, 2). d₁ = (2, 4, 4), d₂ = (2, −1, 0). Compute cosine similarities and rank.', '<div class="calc">‖q‖ = 3\ncos(q, d₁) = (2 + 8 + 8)/(3 × 6) = <span class="hl">1.000</span>\ncos(q, d₂) = (2 − 2 + 0)/(3 × √5) = <span class="hl">0</span>\nrank: d₁, d₂</div>']],
      marks: '<ul class="mb-0"><li>Definitions: 2.</li><li>Similarity calculation: 3.</li><li>Index/scaling explanation: 3.</li><li>Applications/limitations: 2.</li></ul>',
      keywords: ['embedding', 'vector', 'cosine similarity', 'dot product', 'nearest neighbour', 'top-k', 'ANN', 'HNSW', 'IVF', 'vector database', 'hybrid search', 'reranking']
    },
    K: [
      { t: 'num', q: 'Cosine similarity of (1, 0) and (0, 1)?', a: 0, tol: 0.001, why: 'Orthogonal vectors: dot product 0.' },
      { t: 'num', q: 'Cosine similarity of (2, 0) and (5, 0)?', a: 1, tol: 0.001, why: 'Same direction; length does not matter.' },
      { t: 'mcq', q: 'Which query is semantic search best at?', o: ['Order ID “A-77810”', '“How can I get my money back?” matching a “Refund policy” page', 'Exact phrase in quotes', 'Regex patterns'], a: 1, why: 'Embeddings match meaning across different words.', no: ['Keyword search is better.', null, 'Keyword search.', 'Not semantic.'] },
      { t: 'tf', q: 'True or false: embeddings from model A can be searched with query vectors from model B.', a: false, why: 'False. Spaces are incompatible.' },
      { t: 'fill', q: 'A graph-based approximate nearest-neighbour index widely used in vector databases is called ____.', a: ['hnsw'], why: 'Hierarchical Navigable Small World graphs.' },
      { t: 'scn', q: 'An IVF index returns slightly worse results than brute force. Which setting improves recall at the cost of speed?', o: ['Decrease nprobe', 'Increase nprobe (search more clusters)', 'Reduce dimensions to 2', 'Delete the index'], a: 1, why: 'Probing more lists compares more vectors.', no: ['Worse recall.', null, 'Destroys information.', 'Brute force is slower.'] },
      { t: 'num', q: 'Storage for 2,000,000 vectors × 384 dims × 4 bytes, in GB (10⁹ bytes)?', a: 3.072, tol: 0.01, why: '2×10⁶ × 384 × 4 = 3.072×10⁹ B.' },
      { t: 'order', q: 'Order a semantic search request.', o: ['Embed the query with the same model', 'Search the ANN index for candidates', 'Rerank candidates (optional)', 'Return top-k results'], why: 'Embed → retrieve → rerank → return.' },
      { t: 'match', q: 'Match term to meaning.', o: [['Cosine similarity', 'Angle-based closeness'], ['HNSW', 'Graph-based ANN index'], ['IVF', 'Cluster-based ANN index'], ['Recall@k', 'Fraction of true neighbours found']], why: 'Vector search vocabulary.' },
      { t: 'mcq', q: 'If all vectors are unit length, ranking by cosine similarity is identical to ranking by…', o: ['Manhattan distance', 'Dot product', 'Vector length', 'Random order'], a: 1, why: 'cos = a·b when ‖a‖ = ‖b‖ = 1.', no: ['Not necessarily.', null, 'All lengths are 1.', 'No.'] }
    ],
    L: { scenario: 'A product manager asks why the new help-centre search finds “refund policy” when customers type “I want my money back”, but fails on error code “E-4021”.', model: '<p>“The new search turns every help article and every question into an <b>embedding</b> — a list of numbers that captures meaning. Articles about refunds and the question ‘money back’ point in almost the same <b>direction</b>, so their <b>cosine similarity</b> is high even with no shared words. An index finds the <b>nearest</b> articles in milliseconds. But embeddings blur exact strings like ‘E-4021’ — to the model it’s just a vague code. The fix is <b>hybrid search</b>: combine classic keyword matching with vector search, and optionally rerank the top results.”</p>', checklist: ['Embeddings capture meaning as vectors', 'Cosine similarity / nearest neighbours', 'Same model for query and documents', 'ANN index for speed', 'Weakness on exact codes', 'Hybrid search/reranking fix'] },
    M: {
      myths: [['Vector search understands everything keyword search does.', 'It is weak on exact tokens; combine both.', ''], ['Longer vectors mean more similar.', 'Cosine ignores length; direction matters.', ''], ['ANN always returns the exact nearest neighbours.', 'It trades recall for speed.', ''], ['Any embedding model is compatible with any index.', 'Dimensions and spaces must match the model used.', ''], ['2-D pictures show true distances.', 'They are projections that distort high-dimensional geometry.', '']],
      sheet: { def: 'Dense vectors where similar meaning ≈ similar direction; vector search returns the nearest stored vectors to a query vector.', flow: 'docs → embedding model → vectors → ANN index (IVF/HNSW) ; query → same model → vector → top-k by cosine → (rerank) → results', points: ['cos = a·b/(‖a‖‖b‖); unit vectors → cos = dot.', 'Same model for docs and queries.', 'Brute force O(N·d); ANN trades recall for speed.', 'Hybrid (BM25 + vectors) + reranking for precision.', 'Weak on exact codes, negation, jargon.'], keywords: ['embedding', 'cosine similarity', 'top-k', 'ANN', 'vector database'], formula: 'cos θ = a·b / (‖a‖‖b‖)' }
    }
  });
})();
