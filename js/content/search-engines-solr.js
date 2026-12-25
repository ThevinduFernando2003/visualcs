/* VisualCS content — search engines with Solr: documents and schema fields, the analysis chain (tokenizer, filters, stemming), the inverted index, BM25 relevance, request parameters q, fq, sort, start, rows and fl, filter caching, faceting, and SolrCloud sharding with distributed top-k merging (sections A–M). Simulation: js/viz/search-engines-solr.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('search-engines-solr', {
    tagline: 'A search engine turns text into <b>terms</b> through an analysis chain, keeps an <b>inverted index</b> from term to documents, scores matches with <b>BM25</b>, narrows them with cached <b>filters</b>, counts them into <b>facets</b>, and spreads the index over <b>shards</b> whose top results are merged.',
    A: {
      what: '<p>Apache Solr (like Elasticsearch, both built on the Lucene library) stores <b>documents</b> made of <b>fields</b> declared in a schema: text fields are analysed for full-text search; string, number and date fields are kept exact for filtering, sorting and faceting. At index time and at query time a field’s <b>analyser</b> runs a <b>tokenizer</b> (split on spaces and punctuation) and a chain of <b>filters</b>: lower-casing, stop-word removal, synonyms and <b>stemming</b> (engineers, engineering → engineer). The resulting terms go into an <b>inverted index</b>: for each term, a postings list of document ids and term frequencies. Because both sides use the same analyser, the query “Engineers” matches a document saying “engineer”.</p><p>Relevance uses <b>BM25</b>: each query term contributes idf × tf(k₁ + 1)/(tf + k₁(1 − b + b·len/avglen)), with idf = ln(1 + (N − df + 0.5)/(df + 0.5)), k₁ = 1.2 and b = 0.75. Rare terms weigh more; repeated terms saturate; long documents are penalised. A request combines parameters: <code>q</code> is the scored query, <code>fq</code> a <b>filter query</b> that restricts results without affecting the score and is cached as a bitset so repeated filters are almost free, <code>sort</code> (default <code>score desc</code>), <code>start</code> and <code>rows</code> for paging, and <code>fl</code> for the fields to return. <b>Faceting</b> (<code>facet.field=city</code>) counts matching documents per value, producing the “Colombo (3) · Kandy (2)” sidebar of a shop or job site. <b>SolrCloud</b> splits a collection into <b>shards</b>, each with replicas, coordinated by ZooKeeper. A query goes to every shard; each returns its local top k by score, and the coordinator merges them into the global top k, which is exact because any global top-k document is in its own shard’s top k. Solr adds near-real-time indexing, highlighting, spell-checking and “more like this”.</p>',
      why: 'Databases answer exact questions; search engines answer fuzzy ones fast and rank them. Almost every site search, log search and e-commerce catalogue runs on this design.',
      problem: 'Find and rank the most relevant documents among millions in milliseconds, with filters and counts.',
      where: 'E-commerce and job-site search, enterprise document search, log analytics (Elasticsearch), library catalogues, autocomplete.',
      happens: 'Define schema → analyse and index documents → query is analysed the same way → postings looked up → BM25 scores → fq bitsets intersect → sort and page → facets counted → shards merged.',
      model: '<b>A library index card system:</b> every card lists the books containing a word (inverted index). Cards are written for the root word, so “engineers” and “engineering” share one card (stemming). The librarian ranks books by how rare and frequent your words are in them (BM25), keeps a ready-made list of “books in the Colombo branch” to intersect quickly (cached filter), and tells you how many hits each branch has (facets).',
      outcomes: ['Explain analysers and stemming.', 'Build an inverted index.', 'Compute BM25 for a small query.', 'Write q, fq, sort, start, rows and fl.', 'Compute facet counts.', 'Explain distributed top-k merging.']
    },
    B: {
      title: 'A job-search page in one request',
      story: 'A job site indexed postings with a text title, an exact city and a numeric rating. A candidate typed “android engineer”. Solr analysed it to the terms android and engineer and looked up both postings lists. “Android engineers wanted” and “Senior Android engineer” each contained both terms in three words and tied at the top on BM25 (0.934); “iOS and Android developer” matched only android; “Engineering manager” matched engineer after stemming. The candidate then ticked “Colombo” in the sidebar, which added fq=city:Colombo; the filter came from cache, did not change scores, and left three results. They sorted by rating, and the page asked for rows=2 with fl=id,title,rating. The sidebar counts came from faceting on city. In production the collection had four shards; each returned its own top ten and the coordinator merged them.',
      life: [['🗂️', 'Library card index', 'Inverted index.'], ['🌱', 'Root words', 'Stemming.'], ['📋', 'Ready-made branch list', 'Cached filter.'], ['🔢', 'Hits per branch', 'Facets.'], ['🏬', 'Branch libraries', 'Shards.']],
      tech: [['Apache Solr / SolrCloud', 'Search server', ''], ['Elasticsearch / OpenSearch', 'Search server', ''], ['Lucene', 'Index library', ''], ['ZooKeeper', 'Cluster coordination', '']],
      map: [['Card', 'Postings list', ''], ['Root word', 'Term', ''], ['Branch list', 'fq bitset', ''], ['Hits per branch', 'Facet counts', ''], ['Branch library', 'Shard', '']],
      reality: 'Real analysers use proven stemmers (Porter, Snowball); this page uses a tiny suffix stripper so that the arithmetic is easy to follow.'
    },
    C: {
      intro: 'Analyse, look up, score, filter, page.',
      math: `<div class="formula">idf(t) = ln(1 + (N − df + 0.5)/(df + 0.5))</div>
        <div class="formula">BM25(d, q) = Σ<sub>t∈q</sub> idf(t) · tf·(k₁ + 1) / (tf + k₁(1 − b + b·|d|/avgdl)) &nbsp;·&nbsp; k₁ = 1.2, b = 0.75</div>
        <div class="formula">results = sort(score(q) ∩ fq) [start : start + rows], fields fl &nbsp;·&nbsp; global top k = top k of ∪ shard top k</div>`,
      diagram: {
        w: 1100, h: 220, title: 'A Solr query', desc: 'From the user’s words to a ranked, filtered, faceted page.',
        nodes: [['a', 10, 80, 170, 60, 'Analyse', 'tokenize, stem', 'blue'], ['i', 210, 80, 180, 60, 'Inverted index', 'postings', 'purple'], ['s', 420, 80, 170, 60, 'BM25', 'score q', 'amber'], ['f', 620, 80, 170, 60, 'fq filter', 'cached bitset', 'green'], ['p', 820, 80, 260, 60, 'sort · page · fl · facets', 'response', 'red']],
        edges: [['a', 'i', ''], ['i', 's', ''], ['s', 'f', ''], ['f', 'p', '']]
      },
      legend: [['purple', 'Index'], ['amber', 'Relevance'], ['green', 'Filter (no score)']]
    },
    D: {
      intro: 'Analyse six job titles, build their inverted index, score the query “android engineer” with BM25, apply a city filter, sort and page, count facets, and merge two shards’ top results. The sliders set BM25’s b and the rows per page.',
      whatif: 'With b = 0, does document length still matter?',
      reality: 'Large deployments tune k₁ and b per field and boost fields (title over body) with edismax.'
    },
    E: [
      ['Analysis', 'Tokenize, filter, stem.', 'Terms.', 'engineers → engineer', 'Text', 'Terms', 'Index.'],
      ['Inverted index', 'Term → postings.', 'Lookup.', 'android: 1, 2, 4', 'Terms', 'Postings', 'Score.'],
      ['BM25', 'idf × saturated tf.', 'Ranking.', '0.934', 'Postings', 'Scores', 'Filter.'],
      ['q, fq, sort, rows, fl', 'Request parameters.', 'Shape results.', 'fq=city:Colombo', 'Scores', 'Page', 'Facets.'],
      ['Facets', 'Counts per value.', 'Navigation.', 'Colombo 3', 'Matches', 'Counts', 'Shards.'],
      ['SolrCloud', 'Shards and merge.', 'Scale.', 'local top k → global', 'Shards', 'Top k', 'Done.']
    ],
    F: [
      { term: 'Analyser', alias: ['analyser', 'analyzer', 'tokenizer', 'token filter', 'stemming', 'stemmer', 'lowercase filter', 'synonyms', 'analysis chain'], def: 'The chain that turns field text into index terms: a tokenizer plus filters.', purpose: 'Make queries and documents meet.', how: 'Same chain at index and query time.', example: '“Engineers!” → engineer.', related: 'Inverted index', deep: '<p>Different analysers for index and query are allowed, e.g. synonyms only at query time.</p>' },
      { term: 'Inverted index', alias: ['inverted index', 'postings', 'postings list', 'lucene', 'term dictionary'], def: 'A map from each term to the documents (and frequencies, positions) that contain it.', purpose: 'Find matching documents without scanning.', how: 'Look up each query term’s postings.', example: 'android → {1, 2, 4}.', related: 'BM25', deep: '<p>Lucene stores immutable segments that are merged in the background.</p>' },
      { term: 'BM25', alias: ['bm25', 'okapi bm25', 'relevance', 'score', 'k1', 'idf'], def: 'The default relevance function: idf times saturated, length-normalised term frequency.', purpose: 'Rank results.', how: 'k₁ controls saturation, b length normalisation.', example: 'k₁ = 1.2, b = 0.75.', related: 'tf-idf', deep: '<p>Replaced classic tf-idf as Lucene’s default in version 6.</p>' },
      { term: 'Filter query (fq)', alias: ['fq', 'filter query', 'filter cache', 'q', 'query parameter'], def: 'A restriction that does not affect scores and is cached as a document bitset.', purpose: 'Fast, reusable narrowing.', how: 'Intersect the bitset with q’s matches.', example: 'fq=city:Colombo.', related: 'Facets', deep: '<p>Put stable constraints in fq, relevance terms in q.</p>' },
      { term: 'Paging and field list', alias: ['sort', 'start', 'rows', 'fl', 'paging', 'pagination', 'field list'], def: 'sort orders results, start and rows choose the page, fl chooses returned fields.', purpose: 'Return just what the page shows.', how: 'start = (page − 1) × rows.', example: 'sort=rating desc&rows=2&fl=id,title.', related: 'Filter query', deep: '<p>Deep paging is costly; cursorMark avoids it.</p>' },
      { term: 'Faceting', alias: ['facet', 'faceting', 'facet.field', 'faceted search', 'facet counts'], def: 'Counting matching documents per value of a field.', purpose: 'Navigation sidebars and drill-down.', how: 'Count over the current result set.', example: 'Colombo (3), Kandy (2), Galle (1).', related: 'Filter query', deep: '<p>Range and pivot facets count buckets and nested combinations.</p>' },
      { term: 'SolrCloud sharding', alias: ['solrcloud', 'shard', 'shards', 'replica', 'zookeeper', 'distributed search', 'top-k merge'], def: 'Splitting a collection into shards with replicas; queries fan out and results are merged.', purpose: 'Scale index size and query load.', how: 'Each shard returns its top k; coordinator merges.', example: '4 shards × 2 replicas.', related: 'Distributed systems', deep: '<p>Shard-local idf can differ slightly; distributed idf fixes it.</p>' }
    ],
    G: function () {
      const B = VCS.bda, ix = B.index(B.JOBS), q = 'android engineer', sc = B.bm25(ix, q), r = B.solr(B.JOBS, { q, fq: ['city', 'Colombo'], sort: 'rating desc', rows: 2, fl: ['id', 'title', 'rating'] }), fc = B.facet(B.JOBS, 'city', sc.map(x => x[0])), sh = B.shardedTopK([[[1, 3.2], [2, 1.1], [3, 2.5]], [[4, 2.9], [5, 0.4], [6, 3.0]]], 2);
      const df = t => Object.keys(ix.inv[t]).length, idf = t => Math.round(Math.log(1 + (ix.N - df(t) + 0.5) / (df(t) + 0.5)) * 1e4) / 1e4;
      return {
        intro: 'Six job titles; query “android engineer”; k₁ = 1.2, b = 0.75.',
        steps: [
          ['Analyse', `<div class="calc">“Android engineers wanted” → ${B.analyze('Android engineers wanted').join(', ')}</div>`],
          ['Postings', `<div class="calc">android → {${Object.keys(ix.inv.android).join(', ')}} · engineer → {${Object.keys(ix.inv.engineer).join(', ')}}; avgdl = ${Math.round(ix.avg * 100) / 100}</div>`],
          ['idf', `<div class="calc">idf(android) = ${idf('android')}, idf(engineer) = ${idf('engineer')}</div>`],
          ['BM25 ranking', `<div class="calc">${sc.map(([d, s]) => `#${d} ${s}`).join(' · ')}</div>`],
          ['fq=city:Colombo, sort=rating desc, rows=2', `<div class="calc">numFound ${r.numFound}: ${r.docs.map(d => `#${d.id} (${d.rating})`).join(', ')}</div>`],
          ['facet.field=city', `<div class="calc">${fc.map(([c, n]) => `${c} (${n})`).join(' · ')}</div>`],
          ['2 shards, top 2 each', `<div class="calc">${sh.local.map(l => l.map(([d, s]) => `#${d} ${s}`).join(', ')).join(' | ')} → ${sh.merged.map(([d, s]) => `#${d} ${s}`).join(', ')}</div>`]
        ],
        result: `<p>Documents 1 and 2 tie at ${sc[0][1]}; the Colombo filter leaves ${r.numFound}, and the first page sorted by rating shows #${r.docs[0].id} and #${r.docs[1].id}.</p>`,
        interpret: 'fq narrows without changing scores; facets describe the whole match set, not just the page.',
        tryit: ['start for page 3 with rows = 10?', '<div class="calc">(3 − 1) × 10 = <span class="hl">20</span></div>'],
        verify: { an: B.analyze('Android engineers wanted'), idf: [idf('android'), idf('engineer')], scores: sc, found: r.numFound, page: r.docs.map(d => d.id), facets: fc, merged: sh.merged }
      };
    },
    H: {
      tables: [
        { title: 'Request parameters', head: ['Parameter', 'Meaning', 'Example'], rows: [['q', 'Scored query', 'title:(android engineer)'], ['fq', 'Filter, cached, unscored', 'city:Colombo'], ['sort', 'Order', 'rating desc'], ['start', 'Offset', '20'], ['rows', 'Page size', '10'], ['fl', 'Fields returned', 'id,title,score'], ['facet.field', 'Counts per value', 'city']] },
        { title: 'Database vs search engine', head: ['Aspect', 'Relational DB', 'Search engine'], rows: [['Matching', 'Exact', 'Analysed, fuzzy'], ['Ranking', 'ORDER BY column', 'Relevance score'], ['Text', 'LIKE scans', 'Inverted index'], ['Transactions', 'ACID', 'Near real time, eventual'], ['Counts', 'GROUP BY', 'Facets']] }
      ],
      choose: { options: ['q', 'fq', 'facet'], questions: [['Words the user typed', [3, 0, 0], [1, 0, 0], 'Scored.'], ['Only show jobs in the chosen city', [0, 3, 0], [0, 1, 0], 'Filter.'], ['Show how many matches per city in the sidebar', [0, 0, 3], [0, 0, 1], 'Facet.']] }
    },
    I: {
      adv: [['Fast full-text', 'Inverted index.'], ['Relevance ranking', 'BM25.'], ['Cached filters', 'fq bitsets.'], ['Facets', 'Built-in navigation.'], ['Scales out', 'Shards and replicas.']],
      dis: [['Not a system of record', 'Weak transactions.'], ['Schema/analyser tuning', 'Needs care.'], ['Reindexing', 'Analyser changes need it.']],
      lim: [['Deep paging', 'Costly.'], ['Joins', 'Limited.'], ['Shard-local statistics', 'Slight score drift.']],
      apps: [['Site search', ''], ['Job and product catalogues', ''], ['Log search', ''], ['Autocomplete', '']]
    },
    J: {
      defs: [['Inverted index', `Term → ${kw('postings')} of documents.`], ['fq', `A cached ${kw('filter')} that does not affect score.`], ['Facet', `Count of matches per ${kw('field value')}.`]],
      two: [['Why use the same analyser at index and query time?', '<p>So query terms match index terms.</p>'], ['Difference between q and fq?', '<p>q is scored; fq filters and is cached.</p>'], ['How is the global top k found across shards?', '<p>Merge each shard’s local top k.</p>']],
      five: [['Compute BM25 for “android engineer” over the six titles.', '<p>#1, #2 0.934; #4 0.693; …</p>'], ['Write a Solr request for page 2 of Colombo jobs sorted by rating.', '<p>q=…&fq=city:Colombo&sort=rating desc&start=10&rows=10.</p>']],
      ten: [['Explain how Solr indexes and searches documents, with analysis, BM25, filters, facets and sharding.', '<p>Full answer.</p>']],
      numerical: [['idf for df = 3, N = 6?', '<div class="calc"><span class="hl">0.6931</span></div>'], ['start for page 3, rows 10?', '<div class="calc"><span class="hl">20</span></div>'], ['Colombo facet count?', '<div class="calc"><span class="hl">3</span></div>']],
      marks: '<ul class="mb-0"><li>Analysis and index: 3.</li><li>BM25: 3.</li><li>Params, facets, shards: 4.</li></ul>',
      keywords: ['document', 'field', 'schema', 'analyser', 'tokenizer', 'filter', 'stemming', 'inverted index', 'postings', 'BM25', 'idf', 'k1', 'b', 'q', 'fq', 'filter cache', 'sort', 'start', 'rows', 'fl', 'facet', 'SolrCloud', 'shard', 'replica', 'ZooKeeper', 'top-k merge']
    },
    K: [
      { t: 'num', q: 'BM25 idf = ln(1 + (N − df + 0.5)/(df + 0.5)) for N = 6, df = 3 (4 decimals)?', a: 0.6931, tol: 0.001, why: 'ln 2.' },
      { t: 'num', q: 'start parameter for page 3 with rows = 10?', a: 20, tol: 0, why: '(3 − 1) × 10.' },
      { t: 'mcq', q: 'Which parameter restricts results without changing their scores and is cached?', o: ['fq', 'q', 'fl', 'sort'], a: 0, why: 'Filter query.', no: [null, 'Scored.', 'Fields returned.', 'Ordering.'] },
      { t: 'tf', q: 'True or false: with stemming, a query for “engineers” can match a title containing “engineering”.', a: true, why: 'Both stem to engineer.' },
      { t: 'tf', q: 'True or false: each shard returning its local top k can miss a document from the global top k.', a: false, why: 'A global top-k document is in its shard’s top k.' },
      { t: 'fill', q: 'The data structure mapping each term to the documents containing it is the ____ index.', a: ['inverted'], why: 'Inverted index.' },
      { t: 'match', q: 'Match the request parameter to its role.', o: [['q', 'Scored query'], ['rows', 'Page size'], ['fl', 'Fields to return'], ['facet.field', 'Counts per value']], why: 'Parameters.' },
      { t: 'scn', q: 'Every request repeats fq=status:active, yet q varies. Effect?', o: ['The filter bitset is reused from cache, so the filter is almost free', 'Scores are recomputed for status', 'Facets break', 'The index is rebuilt'], a: 0, why: 'Filter cache.', no: [null, 'fq is unscored.', 'No.', 'No.'] },
      { t: 'mcq', q: 'BM25’s b parameter controls…', o: ['Document length normalisation', 'Term frequency saturation', 'Number of shards', 'Stemming'], a: 0, why: 'b = 0 ignores length.', no: [null, 'That is k₁.', 'No.', 'No.'] },
      { t: 'order', q: 'Order Solr’s handling of a query.', o: ['Analyse query text', 'Look up postings', 'Score with BM25', 'Apply fq, sort and page'], why: 'Analyse → lookup → score → filter/page.' }
    ],
    L: { scenario: 'Explain how a job site built on Solr answers “android engineer” in Colombo.', model: '<p>“Titles are indexed through an <b>analyser</b>: tokenize, lower-case, drop stop words, <b>stem</b> (engineers → engineer), so the <b>inverted index</b> maps android → {1, 2, 4} and engineer → {1, 2, 3, 5, 6}. The query is analysed the same way and scored with <b>BM25</b>: idf(android) = ln(1 + 3.5/3.5) = 0.693, tf saturates through k₁ = 1.2 and long titles are discounted by b = 0.75. Postings 1 and 2 tie at 0.934. The city tick adds <b>fq=city:Colombo</b>, a cached bitset that filters without changing scores, leaving 3. <b>sort=rating desc&amp;rows=2&amp;fl=id,title,rating</b> returns #4 and #1, and <b>facet.field=city</b> gives Colombo (3), Kandy (2), Galle (1). In <b>SolrCloud</b> each shard returns its local top k and the coordinator merges them into the exact global top k.”</p>', checklist: ['Analyser + stemming', 'Inverted index', 'BM25 numbers', 'fq cached, unscored', 'sort/rows/fl', 'Facets', 'Shard merge'] },
    M: {
      myths: [['fq changes relevance.', 'It filters only.', ''], ['Search engines replace databases.', 'They complement them.', ''], ['More shards always faster.', 'Fan-out and merge cost.', ''], ['Facets count only the visible page.', 'They count all matches.', ''], ['Stemming is always right.', 'It can conflate words (university, universe).', '']],
      sheet: { def: 'Analyse, index, score, filter, facet, shard.', flow: 'analyse → postings → BM25 → fq → sort/page → facets → merge', points: ['Same analyser both sides.', 'idf = ln(1 + (N − df + .5)/(df + .5)).', 'k₁ saturation, b length.', 'fq cached, unscored.', 'start = (page − 1)·rows.', 'Merge shard top k.'], keywords: ['analyser', 'inverted index', 'BM25', 'fq', 'facet', 'shard'], formula: 'BM25 = Σ idf · tf(k₁+1)/(tf + k₁(1 − b + b·|d|/avgdl))' }
    }
  });
})();
