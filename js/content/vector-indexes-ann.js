/* VisualCS content — vector databases at scale: exact k-NN cost, recall@k, IVF (k-means inverted lists, nprobe), HNSW (layered navigable small-world graphs, M, efConstruction, ef), product quantisation with asymmetric distance and re-ranking, and the recall / latency / memory trade-off, measured on real implementations (sections A–M). Simulation: js/viz/vector-indexes-ann.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('vector-indexes-ann', {
    tagline: 'Finding the 10 nearest of 2 000 vectors exactly means <b>2 000 distance computations</b> per query; at a billion vectors that is far too slow. <b>Approximate</b> indexes trade a little recall for a lot of speed. An <b>IVF</b> index with 32 lists reaches 92 % recall@10 after about 267 distances (probing 4 lists). An <b>HNSW</b> graph reaches 98.5 % after only 138, because it greedily walks a layered graph towards the query. <b>Product quantisation</b> shrinks each 64-byte vector to <b>2 bytes</b>: on its own it finds 32 % of the true neighbours, and 88 % after re-ranking the top 100 with exact distances.',
    A: {
      what: '<p>Embedding search asks: given a query vector q, which k stored vectors are closest? <b>Exact k-NN</b> compares q with every vector, which is O(N·d) per query. <b>Approximate nearest-neighbour (ANN)</b> indexes look at only a fraction of the data and are judged by <b>recall@k</b>: the share of the true k nearest neighbours they return.</p><ul><li><b>IVF (inverted file)</b>: run k-means to get nlist centroids and store each vector in its nearest centroid’s list. A query compares against the centroids, then scans only the <b>nprobe</b> closest lists. More probes means higher recall and more work.</li><li><b>HNSW (Hierarchical Navigable Small World)</b>: each vector gets a random top level (exponentially rarer higher up) and links to about M neighbours per level, chosen with a diversity heuristic. Search starts at the top entry point, moves greedily down the sparse upper layers, then runs a <b>beam search</b> of width <b>ef</b> on layer 0. Recall is high with few distances, but every link is stored.</li><li><b>Product quantisation (PQ)</b>: split each vector into m sub-vectors and replace each with the id of its nearest sub-centroid (k-means per sub-space). Distances are computed from small lookup tables (<b>asymmetric distance</b>), and memory falls dramatically. Approximate distances are often <b>re-ranked</b> exactly for the top candidates.</li></ul><p>Real vector databases combine these (IVF-PQ, HNSW with quantised vectors), add <b>metadata filtering</b>, and shard across machines.</p>',
      why: 'RAG, semantic search, recommendations and deduplication all depend on finding similar vectors among millions or billions, in milliseconds and within a memory budget.',
      problem: 'Find the nearest vectors to a query quickly and with little memory, accepting a small, measured loss of recall.',
      where: 'Vector databases and libraries (FAISS, HNSWlib, Milvus, Qdrant, Weaviate, pgvector, OpenSearch k-NN), RAG retrievers, image and product search, near-duplicate detection.',
      happens: 'Choose a metric → build the index (k-means lists, HNSW graph, PQ codebooks) → at query time probe lists or walk the graph → compute exact or table distances for candidates → re-rank → return top k → measure recall@k against brute force on held-out queries.',
      model: '<b>Finding a book in a huge library:</b> reading every spine is exact but slow. IVF is going straight to the three shelves whose subject labels match best. HNSW is asking a well-connected librarian, who points you to a colleague who knows the area better, and so on until you reach the right shelf. PQ is carrying a pocket summary of each book instead of the book itself.',
      outcomes: ['Explain why exact k-NN does not scale and define recall@k.', 'Describe IVF and the effect of nlist and nprobe.', 'Describe HNSW layers, M, efConstruction and ef.', 'Explain product quantisation, asymmetric distance and re-ranking.', 'Read a recall versus distance-computations trade-off curve.', 'Choose an index for a size, latency and memory budget.']
    },
    B: {
      title: 'The search box that got slower every week',
      story: 'A team stored document embeddings in a table and compared each query with every row. At 50 000 documents it took 40 ms; at 5 million it took four seconds, and the support assistant built on top timed out. Switching to an HNSW index brought queries back to a few milliseconds with recall above 95 % on their test queries. Memory then became the bottleneck, so the oldest archive moved to an IVF-PQ index that used a twentieth of the space and re-ranked its top candidates exactly.',
      life: [['📚', 'Going straight to the right shelves', 'IVF.'], ['🧑‍🏫', 'Asking a chain of librarians', 'HNSW.'], ['🗒️', 'Pocket summaries of every book', 'PQ.'], ['🔍', 'Checking the top few carefully', 'Re-ranking.'], ['🎯', 'Found 9 of the 10 best', 'Recall@10.']],
      tech: [['FAISS', 'IVF, PQ, HNSW, GPU search', ''], ['HNSWlib / Qdrant / Weaviate', 'Graph indexes', ''], ['pgvector', 'IVFFlat and HNSW in Postgres', ''], ['ScaNN / DiskANN', 'Quantised and disk-based graphs', '']],
      map: [['Shelf labels', 'IVF centroids', ''], ['Shelves checked', 'nprobe', ''], ['Librarian contacts', 'HNSW links (M)', ''], ['Pocket summary', 'PQ code', '']],
      reality: 'Recall must be measured on your own data and queries: an index tuned on one embedding model can behave quite differently on another.'
    },
    C: {
      intro: 'Recall versus work.',
      math: `<div class="formula">recall@k = |ANN result ∩ true k-NN| / k · exact cost = N distance computations per query</div>
        <div class="formula">IVF cost ≈ nlist + nprobe · N / nlist · HNSW level ℓ with P(ℓ ≥ L) = M^(−L), cost ≈ O(log N) hops × M</div>
        <div class="formula">PQ: d floats (4d bytes) → m codes of log₂ k* bits · dist(q, x) ≈ Σⱼ T[j][code_j(x)]</div>`,
      diagram: {
        w: 1100, h: 220, title: 'Three index families', desc: 'Partition, graph or compress.',
        nodes: [['q', 10, 80, 150, 60, 'Query vector', 'embedding', 'slate'], ['ivf', 230, 10, 240, 60, 'IVF', 'probe nearest lists', 'blue'], ['h', 230, 80, 240, 60, 'HNSW', 'greedy layered graph', 'purple'], ['pq', 230, 150, 240, 60, 'PQ', 'table distances on codes', 'amber'], ['rr', 560, 80, 220, 60, 'Re-rank', 'exact distances on top-r', 'green'], ['top', 860, 80, 220, 60, 'Top k', 'measure recall@k', 'slate']],
        edges: [['q', 'ivf', ''], ['q', 'h', ''], ['q', 'pq', ''], ['ivf', 'rr', 'candidates'], ['h', 'rr', ''], ['pq', 'rr', ''], ['rr', 'top', '']]
      },
      legend: [['blue', 'Partitioning'], ['purple', 'Graph'], ['amber', 'Compression'], ['green', 'Exact step']]
    },
    D: {
      intro: 'On a small 2-D example, see IVF cells and the lists a query probes, then the HNSW layers and the greedy path from the top layer down to the query’s neighbourhood. Then switch to the full benchmark (2 000 vectors in 16 dimensions, 20 held-out queries) and plot recall@10 against distance computations for IVF and HNSW. Finally, compress the vectors with product quantisation and see how re-ranking recovers recall. The sliders set IVF’s nprobe and HNSW’s ef.',
      whatif: 'Set nprobe to 1: why does recall fall when the query lies near a cell boundary?',
      reality: 'At billion scale, indexes are sharded, kept partly on SSD and combined with filters on metadata such as language or date.'
    },
    E: [
      ['Exact baseline', 'Compare with all N.', 'Ground truth.', '2 000 distances / query', 'Vectors', 'True top k', 'Index.'],
      ['IVF', 'k-means lists, probe nprobe.', 'Scan less.', '4 probes: 92 % recall, 267 distances', 'Centroids', 'Candidates', 'Graph.'],
      ['HNSW', 'Greedy descent + beam search.', 'Few hops.', 'ef = 10: 98.5 %, 138 distances', 'Graph', 'Candidates', 'Compare.'],
      ['Trade-off', 'Recall vs work.', 'Tune.', 'curves for nprobe and ef', 'Settings', 'Operating point', 'Compress.'],
      ['PQ', 'Sub-vector codes, table distances.', 'Memory.', '64 B → 2 B; recall 32 %', 'Vectors', 'Codes', 'Re-rank.'],
      ['Re-rank', 'Exact distances on top r.', 'Recover recall.', 'top 100 → 88 %', 'Candidates', 'Top k', 'Serve.']
    ],
    F: [
      { term: 'Approximate nearest neighbour', alias: ['ann', 'approximate nearest neighbour', 'approximate nearest neighbor', 'vector search', 'vector database'], def: 'Find most of the true nearest vectors with much less work.', purpose: 'Scale similarity search.', how: 'Partition, graph or compress.', example: '98.5 % recall, 14× fewer distances.', related: 'Recall@k', deep: '<p>Exact search is fine up to tens of thousands of vectors.</p>' },
      { term: 'Recall@k', alias: ['recall', 'recall@k', 'recall at k'], def: 'Share of the true k-NN returned.', purpose: 'Quality of an ANN index.', how: 'Compare with brute force on test queries.', example: '0.92 at nprobe 4.', related: 'Approximate nearest neighbour', deep: '<p>Report it with latency or distance counts; either alone is meaningless.</p>' },
      { term: 'IVF', alias: ['ivf', 'inverted file', 'ivfflat', 'nlist', 'nprobe'], def: 'Vectors bucketed by nearest k-means centroid.', purpose: 'Scan a few buckets.', how: 'Probe nprobe closest lists.', example: '32 lists, probe 4.', related: 'Product quantisation', deep: '<p>Rule of thumb: nlist ≈ √N; boundary queries need more probes.</p>' },
      { term: 'HNSW', alias: ['hnsw', 'hierarchical navigable small world', 'graph index', 'efsearch', 'efconstruction'], def: 'Layered proximity graph searched greedily.', purpose: 'High recall, few distances.', how: 'Descend layers, beam search width ef.', example: '4 levels, 2 000 → 270 → 36 → 4 nodes.', related: 'IVF', deep: '<p>Memory grows with M; deletions are awkward.</p>' },
      { term: 'Product quantisation', alias: ['pq', 'product quantization', 'product quantisation', 'ivf-pq', 'quantisation'], def: 'Encode sub-vectors as codebook ids.', purpose: 'Compress memory.', how: 'k-means per sub-space; lookup tables.', example: '64 B → 2 B.', related: 'Re-ranking', deep: '<p>Scalar (int8) and binary quantisation are simpler alternatives.</p>' },
      { term: 'Asymmetric distance', alias: ['asymmetric distance', 'adc', 'lookup table'], def: 'Exact query vs quantised database vectors.', purpose: 'Fast approximate distances.', how: 'Sum table entries.', example: '4 lookups per vector.', related: 'Product quantisation', deep: '<p>Tables are built once per query: m × k* entries.</p>' },
      { term: 'Re-ranking', alias: ['re-ranking', 'rerank', 'refine', 'two-stage retrieval'], def: 'Exact distances on the top approximate candidates.', purpose: 'Recover recall.', how: 'Fetch full vectors for top r.', example: 'r = 100 → 88 %.', related: 'Asymmetric distance', deep: '<p>Cross-encoder rerankers in RAG are the same idea at the text level.</p>' }
    ],
    G: function () {
      const N = VCS.ann, B = N.bench(), { X, Q, k, I, H, P } = B;
      const ivf = [1, 2, 4, 8].map(np => [np, N.evaluate(X, Q, k, q => N.ivfSearch(X, I, q, k, np))]), hn = [10, 20, 40].map(ef => [ef, N.evaluate(X, Q, k, q => N.hnswSearch(X, H, q, k, ef))]), pq = [0, 100].map(r => [r, N.evaluate(X, Q, k, q => N.pqSearch(X, P, q, k, r))]);
      const lv = [0, 1, 2, 3].map(l => H.levels.filter(x => x >= l).length);
      return {
        intro: '2 000 clustered vectors in 16 dimensions, 20 held-out queries, k = 10. IVF with 32 lists; HNSW with M = 8, efConstruction = 40; PQ with 4 sub-spaces × 16 centroids.',
        steps: [
          ['Exact baseline', '<div class="calc">2 000 distances per query (16 multiply-adds each) → ground-truth top 10</div>'],
          ['IVF', `<div class="calc">${ivf.map(([np, e]) => `nprobe ${np}: recall ${e.recall.toFixed(3)}, ${e.dist.toFixed(0)} distances`).join('<br>')}</div>`],
          ['HNSW', `<div class="calc">nodes per level: ${lv.join(' → ')}<br>${hn.map(([ef, e]) => `ef ${ef}: recall ${e.recall.toFixed(3)}, ${e.dist.toFixed(0)} distances`).join('<br>')}</div>`],
          ['Speed-up', `<div class="calc">HNSW ef 10: 2 000 / ${hn[0][1].dist.toFixed(0)} = <span class="hl">${(2000 / hn[0][1].dist).toFixed(1)}×</span> fewer distances at ${(hn[0][1].recall * 100).toFixed(1)} % recall</div>`],
          ['PQ memory', `<div class="calc">16 floats × 4 B = ${P.rawBytes} B → 4 codes × 4 bits = <span class="hl">${P.bytes} B</span> (${P.rawBytes / P.bytes}× smaller)</div>`],
          ['PQ recall', `<div class="calc">table distances only: ${pq[0][1].recall.toFixed(3)} · re-rank top 100 exactly: <span class="hl">${pq[1][1].recall.toFixed(3)}</span></div>`]
        ],
        result: '<p>HNSW gives the best recall per distance computation; IVF is simpler and pairs naturally with PQ; PQ trades recall for memory and needs re-ranking.</p>',
        interpret: 'Pick an operating point from the curve: the recall your application needs at the latency and memory you can afford.',
        tryit: ['ANN returns 7 of the true 10 nearest. Recall@10?', '<div class="calc"><span class="hl">0.7</span></div>'],
        verify: { ivf: ivf.map(([, e]) => [+e.recall.toFixed(3), +e.dist.toFixed(1)]), hn: hn.map(([, e]) => [+e.recall.toFixed(3), +e.dist.toFixed(1)]), pq: pq.map(([, e]) => +e.recall.toFixed(3)), lv, bytes: [P.rawBytes, P.bytes], lists: I.lists.reduce((a, l) => a + l.length, 0) }
      };
    },
    H: {
      tables: [
        { title: 'Benchmark (2 000 × 16-D, k = 10)', head: ['Method', 'Setting', 'Recall@10', 'Distances'], rows: [['Exact', '—', '1.000', '2 000'], ['IVF-32', 'nprobe 1', '0.580', '99'], ['IVF-32', 'nprobe 4', '0.920', '267'], ['IVF-32', 'nprobe 8', '0.975', '499'], ['HNSW M=8', 'ef 10', '0.985', '138'], ['HNSW M=8', 'ef 20', '1.000', '200']] },
        { title: 'Index families', head: ['Index', 'Memory', 'Build', 'Strength'], rows: [['Flat (exact)', 'Vectors', 'None', 'Exact, simple'], ['IVF', 'Vectors + centroids', 'k-means', 'Simple, tunable'], ['HNSW', 'Vectors + links', 'Slow-ish', 'Best recall/latency'], ['IVF-PQ', 'Codes only', 'k-means × m', 'Billion-scale memory']] },
        { title: 'PQ re-ranking', head: ['Re-rank top', 'Recall@10'], rows: [['0', '0.320'], ['50', '0.740'], ['100', '0.875'], ['200', '0.965']] }
      ],
      choose: { options: ['Exact (flat)', 'HNSW', 'IVF', 'IVF-PQ'], questions: [['20 000 vectors, must be exact', [3, 0, 0, 0], [1, 0, 0, 0], 'Small: brute force.'], ['10 M vectors in RAM, lowest latency, high recall', [0, 3, 1, 0], [0, 1, 0, 0], 'Graph.'], ['2 billion vectors, tight memory', [0, 0, 1, 3], [0, 0, 0, 1], 'Compression.'], ['Frequent bulk rebuilds, moderate size, simplicity', [0, 1, 3, 0], [0, 0, 1, 0], 'IVF builds fast.']] }
    },
    I: {
      adv: [['Orders of magnitude faster', '14× here; far more at scale.'], ['Tunable', 'nprobe, ef.'], ['Memory options', 'PQ codes.'], ['Mature libraries', 'FAISS, HNSWlib.']],
      dis: [['Approximate', 'Misses some neighbours.'], ['Tuning needed', 'Per dataset.'], ['HNSW memory', 'Links per node.']],
      lim: [['Deletes and updates', 'Graphs degrade.'], ['Filtering', 'Can break recall.'], ['Curse of dimensionality', 'Uniform data is hard.']],
      apps: [['RAG retrieval', ''], ['Semantic search', ''], ['Recommendations', ''], ['Deduplication', '']]
    },
    J: {
      defs: [['Recall@k', `Fraction of the ${kw('true k nearest')} neighbours an ANN index returns.`], ['HNSW', `A ${kw('layered graph')} searched greedily from a top entry point.`], ['Product quantisation', `Compresses vectors into ${kw('codebook ids')} of sub-vectors.`]],
      two: [['Why does IVF miss neighbours?', '<p>Neighbours in unprobed cells.</p>'], ['What does ef control in HNSW?', '<p>Beam width: recall vs work.</p>'], ['Why re-rank PQ results?', '<p>Approximate distances misorder.</p>']],
      five: [['Explain HNSW search.', '<p>Greedy descent, beam search.</p>'], ['Compare IVF and HNSW.', '<p>Table.</p>']],
      ten: [['Explain approximate nearest-neighbour search with IVF, HNSW and product quantisation, including recall measurement and trade-offs.', '<p>Full answer.</p>']],
      numerical: [['N = 1 000 000, 1 000 lists, nprobe 10: vectors scanned?', '<div class="calc">≈ <span class="hl">10 000</span> (+1 000 centroids)</div>'], ['768 floats → 96 PQ bytes: compression?', '<div class="calc"><span class="hl">32×</span></div>'], ['8 of 10 true neighbours found: recall?', '<div class="calc"><span class="hl">0.8</span></div>']],
      marks: '<ul class="mb-0"><li>Exact vs ANN: 2.</li><li>IVF/HNSW: 4.</li><li>PQ: 2.</li><li>Trade-off: 2.</li></ul>',
      keywords: ['nearest neighbour', 'ANN', 'recall@k', 'vector database', 'IVF', 'nlist', 'nprobe', 'k-means', 'HNSW', 'M', 'ef', 'small world', 'product quantisation', 'asymmetric distance', 're-ranking']
    },
    K: [
      { t: 'mcq', q: 'What does raising nprobe in an IVF index do?', o: ['Scans more lists: higher recall, more work', 'Builds more centroids', 'Compresses vectors', 'Lowers memory'], a: 0, why: 'More probes.', no: [null, 'That is nlist.', 'That is PQ.', 'No.'] },
      { t: 'num', q: 'An index returns 9 of the true 10 nearest neighbours. Recall@10?', a: 0.9, tol: 0.001, why: '9/10.' },
      { t: 'tf', q: 'True or false: in HNSW, higher layers contain fewer nodes.', a: true, why: 'Exponentially rarer.' },
      { t: 'tf', q: 'True or false: product quantisation stores each full vector exactly.', a: false, why: 'It stores codes.' },
      { t: 'fill', q: 'The beam width of HNSW search is called ____.', a: ['ef', 'efsearch'], why: 'ef.' },
      { t: 'num', q: '1 000 000 vectors split into 1 000 IVF lists, nprobe = 5. Roughly how many vectors are scanned?', a: 5000, tol: 0.001, why: '5 × 1 000.' },
      { t: 'mcq', q: 'Why are PQ results usually re-ranked?', o: ['Table distances are approximate and misorder neighbours', 'To save memory', 'To build the graph', 'To pick nlist'], a: 0, why: 'Recover recall.', no: [null, 'Costs memory.', 'No.', 'No.'] },
      { t: 'match', q: 'Match the term.', o: [['nprobe', 'IVF lists scanned'], ['ef', 'HNSW beam width'], ['M', 'HNSW links per node'], ['k*', 'Centroids per PQ sub-space']], why: 'Parameters.' },
      { t: 'scn', q: 'Your HNSW index meets latency but recall on new queries drops after switching embedding models. What next?', o: ['Re-measure recall on the new data and retune ef / M (or rebuild)', 'Ignore it', 'Lower ef', 'Switch to exact search for good'], a: 0, why: 'Data-dependent.', no: [null, 'Quality loss.', 'Worse.', 'Too slow at scale.'] },
      { t: 'order', q: 'Order an HNSW query.', o: ['Start at the top-layer entry point', 'Greedily move to closer neighbours', 'Drop down a layer at a local minimum', 'Beam search with width ef on layer 0', 'Return the closest k found'], why: 'Algorithm.' }
    ],
    L: { scenario: 'Explain how vector databases search millions of embeddings quickly.', model: '<p>“Exact k-NN compares the query with every vector — 2 000 distance computations per query even in a small test — so vector databases use approximate indexes judged by recall@k against brute force. IVF clusters vectors with k-means and scans only the nprobe nearest lists: with 32 lists, 4 probes reach 92 % recall after about 267 distances. HNSW builds a layered small-world graph — 2 000, 270, 36 and 4 nodes per level — and greedily descends to the query before a beam search of width ef; at ef 10 it reaches 98.5 % recall with 138 distances, 14× fewer than exact. Product quantisation stores each 64-byte vector as 2 bytes of sub-codebook ids and computes distances from lookup tables; alone it finds 32 % of neighbours, and re-ranking the top 100 exactly brings that to 88 %.”</p>', checklist: ['Exact cost and recall@k', 'IVF and nprobe', 'HNSW layers and ef', 'PQ and ADC', 'Re-ranking', 'Trade-off'] },
    M: {
      myths: [['Vector databases return exact neighbours.', 'Usually approximate.', ''], ['Higher recall is free.', 'Costs latency.', ''], ['HNSW is always best.', 'Memory, updates.', ''], ['PQ keeps accuracy.', 'Needs re-ranking.', ''], ['Benchmarks transfer.', 'Measure on your data.', '']],
      sheet: { def: 'Approximate k-NN with partitions, graphs or compression.', flow: 'build → probe / walk → candidates → (re-rank) → top k → recall@k', points: ['Exact = N distances.', 'IVF: nlist, nprobe.', 'HNSW: M, ef, layers.', 'PQ: m codes, tables.', 'Re-rank top r.', 'Report recall with cost.'], keywords: ['ANN', 'recall@k', 'IVF', 'HNSW', 'PQ'] }
    }
  });
})();
