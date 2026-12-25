/* VisualCS content — graph databases: the property graph model (nodes, relationships, labels, properties), Cypher pattern matching, index-free adjacency vs relational joins, k-hop traversal, friends-of-friends recommendation, and when a graph store fits (sections A–M). Simulation: js/viz/graph-databases.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('graph-databases', {
    tagline: 'When the questions are about <b>connections</b> (friends of friends, fraud rings, shortest routes), store the connections directly. A graph database keeps each node’s relationships next to it, so following an edge costs the same whether the graph has a thousand nodes or a billion.',
    A: {
      what: '<p>A <b>property graph</b> has <b>nodes</b> (entities such as a Person or a Product), <b>relationships</b> (directed, named edges such as FRIEND or BOUGHT) and <b>properties</b> (key–value pairs on both). Nodes carry <b>labels</b> that group them. Queries are written as <b>patterns</b>; in Cypher, <code>MATCH (a:Person {name:\'Ana\'})-[:FRIEND]-(f)-[:FRIEND]-(fof) WHERE NOT (a)-[:FRIEND]-(fof) AND fof &lt;&gt; a RETURN fof.name, count(*) AS mutual ORDER BY mutual DESC</code> finds friends of friends who are not yet friends, ranked by mutual friends: a “people you may know” recommendation.</p><p>A relational database stores the same data as a Person table and a Friend table, so each hop is a <b>join</b>, and each join probes an index whose cost grows with table size (about log₂ of the rows). A native graph database uses <b>index-free adjacency</b>: every node record points directly to its relationship records, so a hop just follows pointers and costs time proportional to the edges actually touched. For a person with 50 friends in a table of a million rows, three hops touch about 127 550 edges in a graph store but cost roughly 20 times that in index probes through joins, and deeper queries widen the gap. Traversal is breadth-first or depth-first over those pointers. Graph stores shine for recommendations, fraud rings, network and IT dependency analysis, knowledge graphs and routing. They are weaker for bulk aggregates over all records (a column store wins) and are harder to shard, because cutting a graph across machines turns hops into network calls. Neo4j, Amazon Neptune, JanusGraph and TigerGraph are graph databases; RDF triple stores with SPARQL are a related model.</p>',
      why: 'Relationship-heavy questions turn into many-way self-joins in SQL that are slow and hard to write. A graph model makes them a short pattern and a fast traversal.',
      problem: 'Store highly connected data so that multi-hop questions are both easy to express and fast to answer.',
      where: 'Social recommendations, fraud detection (shared phones, addresses, cards), knowledge graphs, network and supply-chain analysis, access-control graphs.',
      happens: 'Model entities as nodes and links as relationships → write a pattern in Cypher → the engine finds start nodes by index, then traverses adjacency lists hop by hop → filter, aggregate, return.',
      model: '<b>A paper address book vs a corkboard of strings:</b> to find a friend’s friends in the book you look up each name in the index again. On the corkboard each photo has strings tied straight to its friends; you just follow the strings.',
      outcomes: ['Describe the property graph model.', 'Read and write simple Cypher patterns.', 'Explain index-free adjacency.', 'Compute k-hop reach and costs.', 'Build a friends-of-friends recommendation.', 'Choose between graph and relational stores.']
    },
    B: {
      title: 'The fraud ring hidden in plain tables',
      story: 'An insurer stored claims, people, phones and addresses in relational tables. Each claim looked ordinary. Then an analyst loaded the data into a graph database and asked a three-hop question: which claimants share a phone or address with someone who shares one with another claimant? The SQL version needed several self-joins and ran for hours. The Cypher pattern was four lines and returned in seconds, because each hop simply followed relationship pointers from a node. It showed a cluster of twelve people linked through three phone numbers and two addresses who had filed forty claims together. The same graph later powered a “people you may know” feature in the insurer’s app, ranking friends of friends by the number of mutual friends.',
      life: [['📌', 'Corkboard with strings', 'Index-free adjacency.'], ['📖', 'Address book index', 'Join lookups.'], ['🗺️', 'Metro map', 'Traversal.'], ['🤝', '“You both know Ben”', 'Mutual friends.'], ['🕵️', 'Detective’s wall', 'Fraud rings.']],
      tech: [['Neo4j + Cypher', 'Property graph', ''], ['Amazon Neptune', 'Managed graph', ''], ['JanusGraph / TigerGraph', 'Distributed graph', ''], ['RDF + SPARQL', 'Triple stores', '']],
      map: [['Photo', 'Node', ''], ['String', 'Relationship', ''], ['Note on photo', 'Property', ''], ['Colour of pin', 'Label', ''], ['Following strings', 'Traversal', '']],
      reality: 'Real fraud graphs have “supernodes” (a call-centre phone number shared by thousands) that must be filtered or every traversal explodes.'
    },
    C: {
      intro: 'Reach grows geometrically with hops; join cost adds a logarithmic factor per hop.',
      math: `<div class="formula">nodes reached ≈ fan-out<sup>k</sup> &nbsp;·&nbsp; graph cost ≈ Σ<sub>i&lt;k</sub> fan<sup>i+1</sup> edges</div>
        <div class="formula">relational cost ≈ Σ<sub>i&lt;k</sub> fan<sup>i+1</sup> × log₂(rows) index probes</div>
        <div class="formula">recommend(v) = friends of friends of v, not friends, ranked by number of mutual friends</div>`,
      diagram: {
        w: 1100, h: 220, title: 'A property graph', desc: 'Nodes with labels and properties, joined by named relationships.',
        nodes: [['a', 30, 80, 180, 60, ':Person', 'name: Ana', 'blue'], ['b', 300, 20, 180, 60, ':Person', 'name: Ben', 'blue'], ['c', 300, 140, 180, 60, ':Person', 'name: Chen', 'blue'], ['e', 580, 80, 180, 60, ':Person', 'name: Eli', 'purple'], ['p', 860, 80, 200, 60, ':Product', 'title: Tent', 'amber']],
        edges: [['a', 'b', 'FRIEND'], ['a', 'c', 'FRIEND'], ['b', 'e', 'FRIEND'], ['c', 'e', 'FRIEND'], ['e', 'p', 'BOUGHT']]
      },
      legend: [['blue', 'Person'], ['purple', 'Recommended'], ['amber', 'Product']]
    },
    D: {
      intro: 'Build a small social graph, run a breadth-first traversal hop by hop from Ana, rank friends of friends by mutual friends, and compare the cost of hops in a graph store with joins in a relational one. The sliders set the start person and the fan-out.',
      whatif: 'With fan-out 50, how many people sit three hops away?',
      reality: 'Real social graphs overlap heavily, so reach grows slower than fanᵏ, but still fast: most people are within six hops.'
    },
    E: [
      ['Property graph', 'Nodes, relationships, properties.', 'Model.', 'Person-FRIEND-Person', 'Entities', 'Graph', 'Query.'],
      ['Cypher', 'Patterns in ASCII art.', 'Query language.', 'MATCH (a)-[:FRIEND]-(b)', 'Pattern', 'Rows', 'Traverse.'],
      ['Traversal', 'Follow edges hop by hop.', 'BFS.', 'Ana → 2 hops', 'Start node', 'Levels', 'Recommend.'],
      ['Friends of friends', 'Rank by mutual friends.', 'Recommendation.', 'Eli: 2 mutual', 'Graph', 'Ranking', 'Cost.'],
      ['Index-free adjacency', 'Pointers vs joins.', 'Speed.', '127 550 vs 2.5 M', 'Rows, fan', 'Cost', 'Fit.'],
      ['When to use', 'Connected questions.', 'Fit.', 'Fraud, routing', 'Workload', 'Choice', 'Done.']
    ],
    F: [
      { term: 'Property graph', alias: ['property graph', 'node', 'relationship', 'edge', 'label', 'property', 'graph model'], def: 'A graph of labelled nodes and named, directed relationships, both carrying key–value properties.', purpose: 'Model connected data directly.', how: 'Nodes, relationships, labels, properties.', example: '(:Person {name:"Ana"})-[:FRIEND]->(:Person).', related: 'Cypher', deep: '<p>Relationships are first-class: they have types, direction and properties.</p>' },
      { term: 'Graph database', alias: ['graph database', 'graph db', 'neo4j', 'neptune', 'janusgraph', 'tigergraph', 'native graph'], def: 'A database whose storage and queries are built around nodes and relationships.', purpose: 'Fast multi-hop queries.', how: 'Index-free adjacency and traversal engines.', example: 'Neo4j.', related: 'NoSQL', deep: '<p>One of the four NoSQL families, alongside key-value, document and column-family stores.</p>' },
      { term: 'Cypher', alias: ['cypher', 'match', 'pattern matching', 'gql'], def: 'A declarative graph query language that writes patterns as ASCII art.', purpose: 'Express traversals concisely.', how: 'MATCH pattern WHERE … RETURN …', example: 'MATCH (a)-[:FRIEND]-(b) RETURN b.', related: 'SPARQL', deep: '<p>ISO GQL standardises a Cypher-like language.</p>' },
      { term: 'Index-free adjacency', alias: ['index-free adjacency', 'adjacency', 'pointer chasing'], def: 'Each node stores direct references to its relationships, so traversal follows pointers without index lookups.', purpose: 'Hop cost independent of graph size.', how: 'Node record → relationship chain.', example: 'One hop = read neighbour pointers.', related: 'Join', deep: '<p>Relational joins pay a log-size index probe per row.</p>' },
      { term: 'Traversal', alias: ['traversal', 'bfs', 'k-hop', 'breadth-first', 'path', 'shortest path'], def: 'Visiting nodes by following relationships from a start node.', purpose: 'Answer reachability questions.', how: 'BFS levels = hop distance.', example: 'People two hops from Ana.', related: 'Graph algorithms', deep: '<p>Variable-length patterns in Cypher: -[:FRIEND*1..3]-.</p>' },
      { term: 'Friends-of-friends recommendation', alias: ['friends of friends', 'fof', 'people you may know', 'mutual friends', 'recommendation'], def: 'Suggesting nodes two hops away that are not already neighbours, ranked by shared neighbours.', purpose: 'Recommendations.', how: 'Count mutual friends.', example: 'Eli shares Ben and Chen with Ana.', related: 'Collaborative filtering', deep: '<p>Triadic closure: friends of friends tend to become friends.</p>' },
      { term: 'Supernode', alias: ['supernode', 'dense node', 'hub'], def: 'A node with a huge number of relationships.', purpose: 'Recognise a traversal hazard.', how: 'Filter by relationship type or cap degree.', example: 'A call-centre phone shared by thousands.', related: 'Traversal', deep: '<p>Supernodes make fan-out explode and hurt partitioning.</p>' }
    ],
    G: function () {
      const B = VCS.bda, P = B.PEOPLE, h2 = B.hops(9, B.FRIENDS, 0, 2), h1 = B.hops(9, B.FRIENDS, 0, 1), rec = B.recommend(9, B.FRIENDS, 0), c3 = B.hopCost(1e6, 50, 3), c2 = B.hopCost(1e6, 50, 2);
      return {
        intro: 'Nine people and eleven FRIEND relationships; start from Ana.',
        steps: [
          ['Friends (1 hop)', `<div class="calc">${h1.at.map(i => P[i]).join(', ')}</div>`],
          ['2 hops', `<div class="calc">${h2.at.map(i => P[i]).join(', ')}</div>`],
          ['Hop distances', `<div class="calc">${P.map((p, i) => `${p} ${h2.dist[i]}`).join(' · ')}</div>`],
          ['Recommend by mutual friends', `<div class="calc">${rec.map(([v, m]) => `${P[v]} (${m})`).join(', ')}</div>`],
          ['Cost: 1 M rows, fan-out 50', `<div class="calc">2 hops: graph ${c2.native} edges vs relational ≈ ${c2.relational}<br>3 hops: graph ${c3.native} vs ≈ ${c3.relational}</div>`]
        ],
        result: `<p>Recommend ${P[rec[0][0]]} first (${rec[0][1]} mutual friends). Graph traversal touches about ${Math.round(c3.relational / c3.native)}× less work than index-probed joins at 3 hops.</p>`,
        interpret: 'Each join pays a log₂(rows) index probe per row; adjacency pointers do not.',
        tryit: ['People reached in 3 hops with fan-out 50 (no overlap)?', '<div class="calc">50³ = <span class="hl">125 000</span></div>'],
        verify: { h1: h1.at, h2: h2.at, dist: h2.dist, rec, c2: [c2.native, c2.relational], c3: [c3.native, c3.relational] }
      };
    },
    H: {
      tables: [
        { title: 'Relational vs graph', head: ['Aspect', 'Relational', 'Graph'], rows: [['Relationships', 'Foreign keys + joins', 'Stored edges'], ['One hop', 'Index probe (log n)', 'Pointer follow'], ['Deep queries', 'Many self-joins', 'Short pattern'], ['Bulk aggregates', 'Strong', 'Weaker'], ['Sharding', 'Mature', 'Hard (cut edges)']] },
        { title: 'Cypher building blocks', head: ['Clause', 'Meaning'], rows: [['MATCH', 'Find a pattern'], ['WHERE', 'Filter'], ['RETURN', 'Project results'], ['CREATE / MERGE', 'Add nodes or edges'], ['-[:R*1..3]-', 'Variable-length path']] }
      ],
      choose: { options: ['Graph DB', 'Relational', 'Column store'], questions: [['Find fraud rings through shared phones and addresses', [3, 1, 0], [1, 0, 0], 'Multi-hop.'], ['Total sales per month over 2 billion rows', [0, 1, 3], [0, 0, 1], 'Aggregate scan.'], ['Bank account ledger with strict transactions', [0, 3, 0], [0, 1, 0], 'OLTP.']] }
    },
    I: {
      adv: [['Fast multi-hop', 'Index-free adjacency.'], ['Natural model', 'Whiteboard = schema.'], ['Concise queries', 'Patterns.'], ['Flexible schema', 'Add relationship types.']],
      dis: [['Hard to shard', 'Edges cross machines.'], ['Weak bulk analytics', 'Scans are slower.'], ['Supernodes', 'Fan-out explosions.']],
      lim: [['Smaller ecosystem', 'Fewer tools than SQL.'], ['Memory hungry', 'Pointers cached.'], ['Global algorithms', 'PageRank needs batch engines.']],
      apps: [['Recommendations', ''], ['Fraud detection', ''], ['Knowledge graphs', ''], ['Network analysis', '']]
    },
    J: {
      defs: [['Property graph', `Nodes and ${kw('relationships')} with properties.`], ['Index-free adjacency', `Nodes point ${kw('directly')} to neighbours.`], ['Cypher', `Declarative ${kw('pattern')} query language.`]],
      two: [['Why are graph hops cheaper than joins?', '<p>Pointer follow vs log-n index probe per row.</p>'], ['Write a Cypher pattern for friends of friends.', '<p>MATCH (a)-[:FRIEND]-()-[:FRIEND]-(f) RETURN f.</p>'], ['When is a graph DB a poor fit?', '<p>Bulk aggregates over all rows.</p>']],
      five: [['Compute reach and cost of 3 hops with fan-out 50 in 1 M rows.', '<p>127 550 edges vs ≈ 2.5 M probes.</p>'], ['Recommend friends for Ana in the given graph.', '<p>Eli (2), Dara (1), Fay (1).</p>']],
      ten: [['Explain the property graph model, Cypher and index-free adjacency, and compare graph and relational databases for connected queries.', '<p>Full answer.</p>']],
      numerical: [['50³?', '<div class="calc"><span class="hl">125 000</span></div>'], ['log₂(10⁶)?', '<div class="calc"><span class="hl">≈ 19.9</span></div>'], ['Mutual friends of Ana and Eli?', '<div class="calc"><span class="hl">2</span></div>']],
      marks: '<ul class="mb-0"><li>Model and Cypher: 3.</li><li>Adjacency vs joins: 4.</li><li>Use cases: 3.</li></ul>',
      keywords: ['property graph', 'node', 'relationship', 'label', 'property', 'Cypher', 'MATCH', 'pattern', 'traversal', 'BFS', 'k-hop', 'index-free adjacency', 'join', 'friends of friends', 'mutual friends', 'supernode', 'Neo4j', 'SPARQL']
    },
    K: [
      { t: 'num', q: 'Fan-out 50 with no overlap: people exactly 3 hops away?', a: 125000, tol: 0, why: '50³.' },
      { t: 'mcq', q: 'Index-free adjacency means…', o: ['Each node points directly to its relationships', 'There are no indexes at all', 'Edges are stored in a join table', 'Nodes are sorted by id'], a: 0, why: 'Pointer traversal.', no: [null, 'Start nodes are still found by index.', 'That is relational.', 'Irrelevant.'] },
      { t: 'tf', q: 'True or false: in a property graph, relationships can carry properties.', a: true, why: 'e.g. since: 2019.' },
      { t: 'tf', q: 'True or false: graph databases are the best choice for summing sales over billions of rows.', a: false, why: 'Column stores.' },
      { t: 'fill', q: 'Neo4j’s declarative graph query language is called ____.', a: ['Cypher', 'cypher'], why: 'Cypher.' },
      { t: 'num', q: 'In the example graph, how many mutual friends do Ana and Eli have?', a: 2, tol: 0, why: 'Ben and Chen.' },
      { t: 'match', q: 'Match the Cypher clause to its role.', o: [['MATCH', 'Find a pattern'], ['WHERE', 'Filter'], ['RETURN', 'Project results'], ['MERGE', 'Create if absent']], why: 'Clauses.' },
      { t: 'scn', q: 'A traversal through a phone number shared by 50 000 accounts takes forever. Cause?', o: ['A supernode', 'Missing primary key', 'Too few labels', 'Column compression'], a: 0, why: 'Dense hub.', no: [null, 'No.', 'No.', 'No.'] },
      { t: 'mcq', q: 'Why are graphs hard to shard?', o: ['Cutting edges turns hops into network calls', 'Nodes are too small', 'Cypher cannot run distributed', 'Properties cannot be split'], a: 0, why: 'Cross-machine edges.', no: [null, 'No.', 'Some engines do.', 'No.'] },
      { t: 'order', q: 'Order the steps of answering a Cypher pattern query.', o: ['Find start nodes by index', 'Follow relationships hop by hop', 'Filter with WHERE', 'Aggregate and RETURN'], why: 'Anchor → traverse → filter → project.' }
    ],
    L: { scenario: 'Explain why a graph database suits a “people you may know” feature.', model: '<p>“A <b>property graph</b> stores Person nodes and FRIEND relationships, both with properties. The Cypher pattern <code>MATCH (a)-[:FRIEND]-(f)-[:FRIEND]-(fof) WHERE NOT (a)-[:FRIEND]-(fof) RETURN fof, count(f) AS mutual ORDER BY mutual DESC</code> finds friends of friends ranked by mutual friends; for Ana it returns Eli (2), then Dara and Fay (1). The engine finds Ana by index and then uses <b>index-free adjacency</b>: each node points to its relationships, so a hop costs only the edges touched. In SQL every hop is a self-join with an index probe of about log₂(rows): with a million rows and fan-out 50, three hops cost about 2.5 million probes against 127 550 edge reads. Graph stores are weaker for bulk aggregates and harder to shard, and supernodes must be handled.”</p>', checklist: ['Property graph', 'Cypher pattern', 'Mutual friends', 'Index-free adjacency', 'Join cost', 'Numbers', 'Limits'] },
    M: {
      myths: [['Graph DBs have no indexes.', 'They index start nodes; hops are index-free.', ''], ['Any graph query is fast.', 'Supernodes and deep paths explode.', ''], ['Graph DBs replace SQL.', 'Different workloads.', ''], ['Relationships are just foreign keys.', 'They are stored, typed edges with properties.', ''], ['Sharding graphs is easy.', 'Edge cuts cost network hops.', '']],
      sheet: { def: 'Store connections as first-class edges.', flow: 'model → pattern → anchor → traverse → rank', points: ['Nodes, relationships, labels, properties.', 'Cypher MATCH patterns.', 'Index-free adjacency.', 'Reach ≈ fanᵏ.', 'Join adds log₂ n per hop.', 'Not for bulk aggregates.'], keywords: ['property graph', 'Cypher', 'adjacency', 'FoF'], formula: 'reach ≈ fanᵏ' }
    }
  });
})();
