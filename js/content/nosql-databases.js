/* VisualCS content — NoSQL databases: why non-relational stores arose, the CAP theorem and BASE vs ACID, the four families (key-value, document, column-family, graph), document modelling from access patterns (embedding vs referencing), MongoDB-style queries with selection and projection, Cypher-style graph pattern matching, consistent hashing and replication, quorum reads and writes, and range sharding (sections A–M). Simulation: js/viz/nosql-databases.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  /* ---- Document store ---- */
  const STUDENTS = [
    { _id: 1, name: 'Amaya', year: 3, gpa: 3.6, address: { city: 'Colombo' }, classes: [{ cname: 'DM', grade: 'A' }, { cname: 'OS', grade: 'B' }] },
    { _id: 2, name: 'Bimal', year: 4, gpa: 3.1, address: { city: 'Kandy' }, classes: [{ cname: 'DM', grade: 'B' }] },
    { _id: 3, name: 'Chathu', year: 3, gpa: 3.9, address: { city: 'Galle' }, classes: [{ cname: 'ML', grade: 'A' }, { cname: 'DM', grade: 'A' }] },
    { _id: 4, name: 'Dinuk', year: 2, gpa: 2.8, address: { city: 'Colombo' }, classes: [{ cname: 'OS', grade: 'C' }] },
    { _id: 5, name: 'Eshani', year: 4, gpa: 3.5, address: { city: 'Kandy' }, classes: [{ cname: 'ML', grade: 'B' }, { cname: 'OS', grade: 'A' }] },
    { _id: 6, name: 'Farah', year: 2, gpa: 3.7, address: { city: 'Galle' }, classes: [] }
  ];
  /** Values at a dotted path; arrays along the path are expanded (MongoDB semantics). */
  function at(doc, path) { let cur = [doc]; for (const k of path.split('.')) { const nx = []; cur.forEach(v => { if (Array.isArray(v)) v.forEach(e => { if (e && e[k] !== undefined) nx.push(e[k]); }); else if (v && v[k] !== undefined) nx.push(v[k]); }); cur = nx.flatMap(v => (Array.isArray(v) ? [v, ...v] : [v])); } return cur; }
  const OPS = { $eq: (a, b) => a === b, $ne: (a, b) => a !== b, $gt: (a, b) => a > b, $gte: (a, b) => a >= b, $lt: (a, b) => a < b, $lte: (a, b) => a <= b, $in: (a, b) => b.includes(a) };
  function matches(doc, sel) {
    return Object.entries(sel).every(([k, v]) => {
      if (k === '$or') return v.some(s => matches(doc, s)); if (k === '$and') return v.every(s => matches(doc, s));
      const vals = at(doc, k);
      if (v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).every(o => o[0] === '$')) return Object.entries(v).every(([op, arg]) => (op === '$ne' ? vals.every(x => x !== arg) : vals.some(x => OPS[op](x, arg))));
      return vals.some(x => x === v);
    });
  }
  function project(doc, proj) { if (!proj) return doc; const out = {}; if (proj._id !== 0) out._id = doc._id; Object.entries(proj).forEach(([k, on]) => { if (k !== '_id' && on) { const v = at(doc, k); out[k] = v.length === 1 ? v[0] : v; } }); return out; }
  function find(coll, sel = {}, proj) { return coll.filter(d => matches(d, sel)).map(d => project(d, proj)); }
  const QUERIES = [
    ['db.students.find({ year: 3 })', { year: 3 }],
    ['db.students.find({ "address.city": "Kandy" })', { 'address.city': 'Kandy' }],
    ['db.students.find({ gpa: { $gte: 3.5 } }, { name: 1, gpa: 1, _id: 0 })', { gpa: { $gte: 3.5 } }, { name: 1, gpa: 1, _id: 0 }],
    ['db.students.find({ $or: [ { year: 4 }, { "address.city": "Galle" } ] })', { $or: [{ year: 4 }, { 'address.city': 'Galle' }] }],
    ['db.students.find({ "classes.cname": "DM" }, { name: 1 })', { 'classes.cname': 'DM' }, { name: 1 }]
  ];
  /* ---- Graph store (labelled property graph) ---- */
  const NODES = [['alice', 'Person', 'Alice'], ['bob', 'Person', 'Bob'], ['carol', 'Person', 'Carol'], ['dan', 'Person', 'Dan'], ['admins', 'Group', 'Admins'], ['devs', 'Group', 'Developers'], ['ops', 'Group', 'Ops'], ['read', 'Role', 'read'], ['write', 'Role', 'write'], ['deploy', 'Role', 'deploy']].map(([id, label, name]) => ({ id, label, name }));
  const RELS = [['alice', 'MEMBER_OF', 'admins'], ['bob', 'MEMBER_OF', 'devs'], ['carol', 'MEMBER_OF', 'devs'], ['carol', 'MEMBER_OF', 'ops'], ['dan', 'MEMBER_OF', 'ops'], ['admins', 'HAS_ROLE', 'read'], ['admins', 'HAS_ROLE', 'write'], ['admins', 'HAS_ROLE', 'deploy'], ['devs', 'HAS_ROLE', 'read'], ['devs', 'HAS_ROLE', 'write'], ['ops', 'HAS_ROLE', 'read'], ['ops', 'HAS_ROLE', 'deploy']].map(([a, type, b]) => ({ a, type, b }));
  /** Match a linear pattern [node, rel, node, rel, node …]; node = {label?, name?}, rel = type. Returns the list of node-id paths. */
  function cypher(pattern) {
    const ok = (n, spec) => (!spec.label || n.label === spec.label) && (!spec.name || n.name === spec.name);
    let paths = NODES.filter(n => ok(n, pattern[0])).map(n => [n.id]);
    for (let i = 1; i < pattern.length; i += 2) { const type = pattern[i], spec = pattern[i + 1]; paths = paths.flatMap(p => RELS.filter(r => r.a === p[p.length - 1] && r.type === type && ok(NODES.find(n => n.id === r.b), spec)).map(r => [...p, r.b])); }
    return paths;
  }
  const GQ = ['MATCH (p:Person)-[:MEMBER_OF]->(g:Group)-[:HAS_ROLE]->(r:Role {name: "deploy"}) RETURN p.name, g.name', [{ label: 'Person' }, 'MEMBER_OF', { label: 'Group' }, 'HAS_ROLE', { label: 'Role', name: 'deploy' }]];
  /* ---- Consistent hashing ---- */
  function fnv(s) { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d) >>> 0; h ^= h >>> 12; return (h >>> 0) / 4294967296; }
  const NODE_NAMES = ['node-A', 'node-B', 'node-C', 'node-D', 'node-E', 'node-F'], KEYS = Array.from({ length: 40 }, (_, i) => 'user:' + (i + 1));
  function ring(nNodes) { return NODE_NAMES.slice(0, nNodes).map(n => ({ n, h: fnv(n) })).sort((a, b) => a.h - b.h); }
  function owner(R, key, N = 1) { const h = fnv(key); let i = R.findIndex(x => x.h >= h); if (i < 0) i = 0; return Array.from({ length: Math.min(N, R.length) }, (_, j) => R[(i + j) % R.length].n); }
  /** Keys that change owner when node n+1 joins: consistent hashing vs hash mod n. */
  function rebalance(nNodes) { const A = ring(nNodes), B = ring(nNodes + 1), mod = k => Math.floor(fnv(k) * 1e9) % nNodes, mod2 = k => Math.floor(fnv(k) * 1e9) % (nNodes + 1); return { ring: KEYS.filter(k => owner(A, k)[0] !== owner(B, k)[0]).length, mod: KEYS.filter(k => mod(k) !== mod2(k)).length }; }
  const quorum = (N, R, W) => ({ strong: R + W > N, noConflict: 2 * W > N, readTolerates: N - R, writeTolerates: N - W });
  /* ---- Range sharding (slide example) ---- */
  const CHUNKS = [[0, 20, 'A'], [21, 40, 'B'], [41, 60, 'A'], [61, 80, 'B'], [81, 100, 'A']];
  const shardOf = key => { const c = CHUNKS.findIndex(([lo, hi]) => key >= lo && key <= hi); return { chunk: c + 1, shard: CHUNKS[c][2] }; };
  VCS.nosql = { STUDENTS, at, matches, project, find, QUERIES, NODES, RELS, cypher, GQ, fnv, NODE_NAMES, KEYS, ring, owner, rebalance, quorum, CHUNKS, shardOf };

  VCS.defineTopic('nosql-databases', {
    tagline: '“Not only SQL”: when data is huge, spread across machines, semi-structured or densely connected, give up some of the relational model’s guarantees for <b>scale and availability</b>. Meet the <b>CAP theorem</b> and <b>BASE</b>, the four families — <b>key-value, document, column-family, graph</b> — and the machinery underneath: <b>consistent hashing, replication, quorums and sharding</b>.',
    A: {
      what: 'NoSQL (“not only SQL”) names non-relational databases that are typically distributed, horizontally scalable, schema-flexible and open source. Four trends drove them: data size (web-scale volumes on thousands of servers), connectedness (social and link data), semi-structure (records that no longer share one fixed schema) and architecture (services and cloud clusters instead of one big server). Relational databases provide ACID transactions (atomicity, consistency, isolation, durability), a fixed schema and joins, but ACID across many machines is expensive. The CAP theorem (Brewer, 2000) says a distributed data store cannot guarantee all three of consistency (every read sees the latest write — all nodes see the same data at the same time), availability (every request to a non-failed node gets a response) and partition tolerance (the system keeps working when messages between nodes are lost). Because partitions happen in any real network, the practical choice is between CP (refuse or delay requests during a partition to stay consistent — HBase, MongoDB with majority writes) and AP (keep answering, possibly with stale data — Dynamo, Cassandra, CouchDB); a single-node RDBMS is “CA” only because it has no partitions. Many NoSQL systems follow BASE instead of ACID: basically available, soft state (state may change without input as replicas converge) and eventually consistent (if writes stop, all replicas converge). The families are: key-value stores (a distributed hash table from key to opaque value; get/put by exact key only; Dynamo, Redis, Voldemort) — ideal for sessions, carts and profiles; document stores (JSON/BSON documents with nested objects and arrays, grouped into collections, queried by field values; MongoDB, CouchDB, Firestore); column-family (wide-column) stores (BigTable, HBase, Cassandra: a sparse, distributed, sorted map from (row key, column family:qualifier, timestamp) to value, with rows range-partitioned into tablets — efficient scans and writes of a few columns over huge tables); and graph databases (nodes and relationships with properties — a labelled property graph — queried by pattern matching in Cypher; Neo4j) — ideal for highly connected data where relational joins would be deep and slow. Document modelling starts from the access patterns, not from normalisation: entities read together are embedded (a student document holding its classes), entities shared or unbounded are referenced by id, and duplication is accepted to avoid joins. Scaling out relies on partitioning (sharding) and replication. Range sharding assigns contiguous shard-key ranges (chunks) to shards; hash sharding spreads keys evenly. Consistent hashing places nodes and keys on a ring; a key belongs to the first node clockwise, and its N replicas to the next N distinct nodes (the preference list). When a node joins or leaves, only the keys in one arc move — about 1/n of them — whereas hash mod n moves almost everything; virtual nodes even out the load. With N replicas, a read waits for R of them and a write for W: if R + W > N every read quorum overlaps every write quorum, so reads see the latest write; smaller R or W gives lower latency and higher availability at the cost of possible stale reads.',
      why: 'Choosing a store is an architecture decision with long consequences: the wrong one means painful joins, lost writes or an unscalable bottleneck. Interviews and exams ask for the CAP theorem, BASE vs ACID, the four families with examples, how to model data for a document store, MongoDB and Cypher queries, and how consistent hashing and quorums work.',
      problem: 'Store and query data at a scale, structure or connectedness that a single relational server handles poorly, while choosing consciously between consistency and availability.',
      where: 'Shopping carts and sessions (Dynamo, Redis), product catalogues and content (MongoDB), mobile apps (Firestore), time series and messaging (Cassandra, HBase), social graphs, fraud rings and access control (Neo4j), search indexes, caches.',
      happens: 'List the access patterns → choose the data model (key-value, document, wide-column, graph) → design keys and documents (embed vs reference) → choose CP or AP and the replication factor → partition by shard key (range or consistent hashing) → tune R and W per operation.',
      model: '<b>A chain of libraries:</b> a relational catalogue is one perfectly consistent card index in the head office. NoSQL is many branches: each holds copies of popular books (replication), books are assigned to branches by title (sharding), and when the phone lines are down a branch can either keep lending from its possibly out-of-date list (available) or refuse until it hears from head office (consistent) — it cannot do both.',
      outcomes: ['Explain why NoSQL databases emerged and compare ACID with BASE.', 'State the CAP theorem and classify systems as CP or AP.', 'Describe key-value, document, column-family and graph stores with examples.', 'Model data for a document store from access patterns and write MongoDB and Cypher queries.', 'Explain consistent hashing, replication, quorums and sharding.']
    },
    B: {
      title: 'Students, roles and a ring of servers',
      story: 'A university app stores each student as one document: name, year, GPA, a nested address and an array of classes — exactly what the “show my profile” screen reads, with no joins. Asking MongoDB for students in year 3 returns Amaya and Chathu; asking for "address.city": "Kandy" reaches into the nested object; asking for "classes.cname": "DM" matches any element of the array — Amaya, Bimal and Chathu. Access control lives in a graph: people are members of groups, groups have roles. “Who may deploy?” is one Cypher pattern, (Person)-[:MEMBER_OF]->(Group)-[:HAS_ROLE]->(Role {name: "deploy"}), answered by Alice (via Admins) and Carol and Dan (via Ops). Sessions sit in a key-value store spread over a ring of servers by consistent hashing: when a fifth server joins a four-server ring, only the keys in one arc move — far fewer than the majority that hash mod n would reshuffle. Each key is copied to three servers; reading from two and writing to two (R + W = 4 > 3) guarantees that every read sees the latest write.',
      life: [['🛒', 'Shopping cart that must never refuse an add', 'AP key-value (Dynamo).'], ['📄', 'A profile page read in one go', 'Embedded document.'], ['🕸️', 'Friends of friends', 'Graph traversal.'], ['📈', 'Billions of sensor readings', 'Wide-column store.'], ['🔁', 'Copies on three servers', 'Replication and quorum.']],
      tech: [['CAP', 'Pick two of C, A, P (really C or A under P)', ''], ['BASE', 'Basically available, soft state, eventual consistency', ''], ['Document', 'Nested JSON / BSON', ''], ['Consistent hashing', 'Ring placement, ~1/n keys move', ''], ['Quorum', 'R + W > N', '']],
      map: [['Library branches', 'Shards', ''], ['Copies of popular books', 'Replicas', ''], ['Phone lines down', 'Network partition', ''], ['Lend from old list', 'Available, eventually consistent', '']],
      reality: 'Amazon’s Dynamo paper (2007) introduced consistent hashing with virtual nodes, preference lists and tunable N, R, W to the database world; Cassandra and Riak adopted the same design.'
    },
    C: {
      intro: 'Pick the data model from the access pattern; pick consistency vs availability from the business.',
      math: `<div class="formula">CAP: under a partition choose C or A &nbsp;&nbsp; quorum: R + W &gt; N ⇒ read sees latest write; 2W &gt; N ⇒ no conflicting writes</div>
        <div class="formula" style="font-size:1rem">consistent hashing: owner(k) = first node clockwise from h(k); keys moved when a node joins ≈ K/(n + 1) &nbsp;&nbsp; mod hashing: ≈ K · n/(n + 1)</div>`,
      diagram: {
        w: 1100, h: 200, title: 'NoSQL families and the distribution layer', desc: 'Key-value, document, column-family and graph stores differ in data model; all scale out by sharding and replication, with consistent hashing placing data and quorums trading consistency for latency and availability under CAP.',
        nodes: [['kv', 10, 10, 170, 56, 'Key-value', 'Dynamo, Redis', 'blue'], ['doc', 10, 130, 170, 56, 'Document', 'MongoDB, Firestore', 'green'], ['col', 220, 10, 170, 56, 'Column-family', 'BigTable, HBase, Cassandra', 'amber'], ['gr', 220, 130, 170, 56, 'Graph', 'Neo4j (Cypher)', 'purple'], ['shard', 450, 70, 180, 60, 'Sharding', 'range / consistent hash', 'slate'], ['rep', 680, 70, 180, 60, 'Replication', 'N copies, preference list', 'slate'], ['cap', 910, 70, 180, 60, 'CAP / quorum', 'CP vs AP; R + W > N', 'red']],
        edges: [['kv', 'shard', ''], ['doc', 'shard', ''], ['col', 'shard', ''], ['gr', 'shard', ''], ['shard', 'rep', ''], ['rep', 'cap', '']]
      },
      legend: [['blue', 'Key-value'], ['green', 'Document'], ['amber', 'Wide-column'], ['purple', 'Graph'], ['red', 'Consistency']]
    },
    D: {
      intro: 'Turn relational rows into a document, run MongoDB-style queries against a student collection, match a Cypher pattern in an access-control graph, place keys on a consistent-hashing ring, and tune a quorum.',
      whatif: 'Pick another query to see which documents match. Add servers to the ring: only one arc of keys changes owner. Move R and W: when R + W drops to N or below, a read may miss the latest write.',
      reality: 'The query evaluator follows MongoDB’s rules for dotted paths and arrays; key placement uses a real hash function, so the moved-key counts are measured, not assumed.'
    },
    E: [
      ['Why NoSQL', 'Size, connectedness, semi-structure, architecture.', 'Know when relational struggles.', 'Scale out', 'Workload', 'Need', 'CAP.'],
      ['CAP and BASE', 'Consistency vs availability under partitions.', 'Choose guarantees.', 'Partitions are inevitable', 'Requirements', 'CP or AP', 'Families.'],
      ['Four families', 'Key-value, document, wide-column, graph.', 'Match model to data.', 'Data model', 'Access patterns', 'Store type', 'Model data.'],
      ['Modelling and queries', 'Embed vs reference; MongoDB and Cypher.', 'Fast reads without joins.', 'Access-pattern design', 'Entities, patterns', 'Documents / graph', 'Distribute.'],
      ['Partitioning', 'Range sharding, consistent hashing.', 'Spread data and load.', 'Ring, ~1/n moves', 'Keys, nodes', 'Placement', 'Replicate.'],
      ['Replication and quorums', 'N, R, W.', 'Tune consistency and latency.', 'Overlapping quorums', 'N, R, W', 'Guarantee', 'Done.']
    ],
    F: [
      { term: 'NoSQL', alias: ['nosql', 'not only sql', 'non-relational database', 'schema-less', 'horizontal scaling'], def: 'Non-relational, usually distributed and schema-flexible databases built to scale out.', purpose: 'Handle volume, velocity, variety and connectedness.', how: 'Simpler data models, partitioning, replication, relaxed consistency.', example: 'MongoDB, Cassandra, Redis, Neo4j.', related: 'NewSQL', deep: '<p>NewSQL systems (Spanner, CockroachDB) aim to keep SQL and ACID while scaling out.</p>' },
      { term: 'CAP theorem', alias: ['cap theorem', 'cap', 'brewer', 'consistency', 'availability', 'partition tolerance', 'cp', 'ap'], def: 'A distributed store cannot guarantee consistency, availability and partition tolerance at once.', purpose: 'Frame the core trade-off.', how: 'Under a partition, either refuse (CP) or answer possibly stale (AP).', example: 'HBase CP; Dynamo, Cassandra AP.', related: 'PACELC', deep: '<p>PACELC adds: Else (no partition), choose between Latency and Consistency.</p>' },
      { term: 'BASE', alias: ['base', 'eventual consistency', 'soft state', 'basically available', 'acid vs base'], def: 'Basically available, soft state, eventually consistent.', purpose: 'Availability-first alternative to ACID.', how: 'Accept stale reads; replicas converge when writes stop.', example: 'A cart that shows an item a second late.', related: 'ACID', deep: '<p>Conflicts are resolved by versioning (vector clocks), last-write-wins or application merge.</p>' },
      { term: 'Key-value and wide-column stores', alias: ['key value store', 'key-value', 'column family', 'wide column', 'bigtable', 'hbase', 'cassandra', 'dynamo', 'redis', 'tablet'], def: 'Key-value: opaque values by exact key. Wide-column: sparse sorted map (row, family:column, timestamp) → value.', purpose: 'Fast simple access; huge sparse tables.', how: 'Hash or range partitioning; tablets of row ranges.', example: 'Sessions in Redis; web tables in BigTable.', related: 'Consistent hashing', deep: '<p>BigTable keeps multiple timestamped versions per cell and garbage-collects old ones.</p>' },
      { term: 'Document store', alias: ['document store', 'document database', 'mongodb', 'couchdb', 'firestore', 'bson', 'json', 'collection', 'embedding', 'referencing'], def: 'Stores self-describing documents (JSON/BSON) with nesting, grouped into collections.', purpose: 'Read whole aggregates without joins.', how: 'Model from access patterns: embed what is read together, reference what is shared.', example: 'A student with embedded classes.', related: 'Aggregate-oriented design', deep: '<p>MongoDB limits a document to 16 MB; Firestore nests subcollections under documents.</p>' },
      { term: 'Graph database', alias: ['graph database', 'neo4j', 'cypher', 'property graph', 'labelled property graph', 'match'], def: 'Nodes and relationships with labels and properties, queried by pattern matching.', purpose: 'Highly connected data.', how: 'MATCH (a)-[:REL]->(b) RETURN …', example: 'Who may deploy? Alice, Carol, Dan.', related: 'Graph traversal', deep: '<p>Index-free adjacency makes each hop cost independent of total graph size.</p>' },
      { term: 'Consistent hashing, sharding and quorums', alias: ['consistent hashing', 'sharding', 'shard key', 'replication', 'quorum', 'virtual nodes', 'preference list', 'r + w > n'], def: 'Ring placement of keys and nodes; range/hash shards; N replicas with read quorum R and write quorum W.', purpose: 'Scale out and survive failures.', how: 'Owner = next node clockwise; R + W > N for read-your-latest-write.', example: 'N = 3, R = 2, W = 2.', related: 'Dynamo', deep: '<p>Virtual nodes give each server many ring positions, smoothing load and rebalancing.</p>' }
    ],
    G: function () {
      const Nq = VCS.nosql, res = Nq.QUERIES.map(q => Nq.find(Nq.STUDENTS, q[1], q[2])), g = Nq.cypher(Nq.GQ[1]), rb = Nq.rebalance(4), q1 = Nq.quorum(3, 2, 2), q2 = Nq.quorum(3, 1, 1), name = id => Nq.NODES.find(n => n.id === id).name;
      return {
        intro: 'A students collection (6 documents with nested address and classes), an access-control graph (4 people, 3 groups, 3 roles) and a key-value store of 40 session keys on a consistent-hashing ring.',
        steps: [
          ['Relational → document', '<div class="calc">tables Student(sid, name, year, gpa, city) and Enrol(sid, cname, grade)\naccess pattern “get a student and their classes by sid” → embed:\n{ _id: 1, name: "Amaya", year: 3, gpa: 3.6, address: { city: "Colombo" },\n  classes: [ { cname: "DM", grade: "A" }, { cname: "OS", grade: "B" } ] }</div>'],
          ['MongoDB queries', `<div class="calc">${Nq.QUERIES.map((q, i) => `${q[0]}\n  → ${res[i].map(d => d.name ? (q[2] && q[2].gpa ? `${d.name} ${d.gpa}` : d.name) : JSON.stringify(d)).join(', ')}`).join('\n')}</div>`],
          ['Cypher pattern', `<div class="calc">${Nq.GQ[0]}\n${g.map(p => `${name(p[0])} via ${name(p[1])}`).join('; ')}</div>`],
          ['Consistent hashing', `<div class="calc">40 keys, ring of 4 nodes → add a 5th\nkeys that move: consistent hashing ${rb.ring}, hash mod n ${rb.mod}</div>`],
          ['Quorums with N = 3', `<div class="calc">R = 2, W = 2: R + W = 4 > 3 → ${q1.strong ? 'every read sees the latest write' : 'stale reads possible'}; tolerates ${q1.readTolerates} slow replica on reads\nR = 1, W = 1: R + W = 2 ≤ 3 → ${q2.strong ? 'strong' : 'stale reads possible'}, lowest latency</div>`]
        ],
        result: `<p>Documents answer the profile query without joins, the graph answers “who may deploy” with one pattern (${g.length} paths), and consistent hashing moves ${rb.ring} of 40 keys instead of ${rb.mod}.</p>`,
        interpret: 'Each family is fast for the access pattern it was designed around — and awkward for others, which is why modelling starts from the queries.',
        tryit: ['N = 5 replicas. Smallest W such that writes never conflict, and the R that then guarantees reading the latest write?', '<div class="calc">2W > 5 → <span class="hl">W = 3</span>; R + 3 > 5 → <span class="hl">R = 3</span></div>'],
        verify: { counts: res.map(r => r.length), names: res.map(r => r.map(d => d.name)), graph: g.map(p => p[0] + '>' + p[1]), rb, q1, q2, proj: res[2] }
      };
    },
    H: {
      tables: [
        { title: 'The four NoSQL families', head: ['Family', 'Data model', 'Query', 'Examples', 'Good for'], rows: [['Key-value', 'Key → opaque value', 'get / put by key', 'Redis, Dynamo, Voldemort', 'Sessions, carts, caches'], ['Document', 'Nested JSON/BSON documents', 'Field filters, projections, aggregation', 'MongoDB, CouchDB, Firestore', 'Catalogues, profiles, content'], ['Column-family', '(row, family:col, time) → value', 'Row-key ranges, column subsets', 'BigTable, HBase, Cassandra', 'Time series, huge sparse tables'], ['Graph', 'Nodes + relationships + properties', 'Pattern matching, traversal', 'Neo4j, Neptune', 'Social, fraud rings, access control']] },
        { title: 'ACID vs BASE', head: ['', 'ACID (relational)', 'BASE (many NoSQL)'], rows: [['Consistency', 'Strong, immediate', 'Eventual'], ['Availability', 'May block or abort', 'Basically available'], ['State', 'Changes only by transactions', 'Soft — replicas converge'], ['Scaling', 'Mostly vertical', 'Horizontal'], ['Schema', 'Fixed', 'Flexible']] }
      ],
      choose: { options: ['Key-value', 'Document', 'Graph'], questions: [['Store and fetch shopping-cart contents by session id', [3, 1, 0], [1, 0, 0], 'Exact-key access.'], ['Product catalogue with varied attributes per product', [0, 3, 0], [0, 1, 0], 'Flexible nested documents.'], ['Find friends-of-friends who like the same band', [0, 0, 3], [0, 0, 1], 'Multi-hop traversal.']] }
    },
    I: {
      adv: [['Horizontal scalability', 'Add commodity servers.'], ['High availability', 'Replication, AP designs.'], ['Flexible schema', 'Evolve without migrations.'], ['Model fits access pattern', 'No joins for the main reads.']],
      dis: [['Weaker consistency', 'Eventual consistency is hard to program.'], ['Limited queries', 'Few joins or ad-hoc queries.'], ['Duplication', 'Denormalised data must be kept in sync.']],
      lim: [['Model tied to queries', 'New access patterns may need remodelling.'], ['Transactions', 'Often single-document only.'], ['Tooling and skills', 'Less standardised than SQL.']],
      apps: [['Shopping carts and sessions', ''], ['Mobile and web back-ends', ''], ['Time series and IoT', ''], ['Recommendation and fraud graphs', '']]
    },
    J: {
      defs: [['CAP theorem', `A distributed data store can provide at most two of ${kw('consistency, availability and partition tolerance')}.`], ['Eventual consistency', `If no new updates are made, ${kw('all replicas eventually converge')} to the same value.`], ['Consistent hashing', `Placing nodes and keys on a ${kw('hash ring')} so that a key belongs to the next node clockwise and only ~1/n keys move when membership changes.`]],
      two: [['Expand BASE.', `<p>${kw('Basically available, soft state, eventually consistent')}.</p>`], ['Why can a real distributed system not drop P?', `<p>Network ${kw('partitions happen')}; the choice is C or A while they last.</p>`], ['When do you embed rather than reference in a document store?', `<p>When the data is ${kw('read together')} and bounded in size.</p>`]],
      five: [['Compare the four NoSQL data models with an example each.', '<p>Key-value (Redis sessions), document (MongoDB catalogue), column-family (HBase time series), graph (Neo4j social network) — data model, query style, strengths.</p>'], ['Explain consistent hashing and why it beats hash mod n.', '<p>Nodes and keys hashed onto a ring; owner = next node clockwise; replicas on the following nodes; adding a node moves only the keys in one arc (~1/n), whereas mod n changes most assignments.</p>']],
      ten: [['A university wants a database for student profiles, course access control and login sessions. Recommend NoSQL stores for each, design the data and justify consistency choices.', '<p>Document store for profiles (embed classes), graph for access control (Cypher pattern), key-value for sessions (consistent hashing, N = 3, R = W = 2 or AP for availability); discuss CAP and BASE.</p>']],
      numerical: [['N = 3, W = 2. Minimum R for reads to always see the latest write?', '<div class="calc">R + 2 > 3 → <span class="hl">R = 2</span></div>'], ['A ring has 4 nodes and 1 000 keys spread evenly. About how many keys move when a 5th node joins?', '<div class="calc">≈ 1 000 / 5 = <span class="hl">200</span></div>']],
      marks: '<ul class="mb-0"><li>Motivation and CAP/BASE: 3.</li><li>Families: 4.</li><li>Distribution and consistency: 3.</li></ul>',
      keywords: ['NoSQL', 'CAP theorem', 'BASE', 'eventual consistency', 'key-value', 'document', 'column-family', 'graph', 'embedding', 'Cypher', 'consistent hashing', 'sharding', 'replication', 'quorum']
    },
    K: [
      { t: 'mcq', q: 'Under a network partition, an AP system will…', o: ['Refuse all requests', 'Keep answering, possibly with stale data', 'Guarantee the latest data', 'Shut down the partition'], a: 1, why: 'Availability over consistency.', no: ['That is CP behaviour.', null, 'That needs C.', 'No.'] },
      { t: 'fill', q: 'BASE stands for basically available, soft state, ____ consistent.', a: ['eventually'], why: 'Eventual consistency.' },
      { t: 'tf', q: 'True or false: in a key-value store you can efficiently query by any field inside the value.', a: false, why: 'Values are opaque; access is by key.' },
      { t: 'num', q: 'N = 5 replicas, W = 3. Smallest R guaranteeing reads see the latest write?', a: 3, tol: 0, why: 'R + W > N → R > 2.' },
      { t: 'mcq', q: 'MongoDB query { "classes.cname": "DM" } on documents whose classes is an array…', o: ['Fails', 'Matches documents where any array element has cname DM', 'Matches only if every element is DM', 'Needs $elemMatch'], a: 1, why: 'Dotted paths reach into arrays.', no: ['Valid.', null, 'Any element.', 'Only for several conditions on one element.'] },
      { t: 'scn', q: 'Find every user reachable within three “follows” hops who bought product X. Best store?', o: ['Key-value', 'Wide-column', 'Graph', 'Document'], a: 2, why: 'Multi-hop traversal.', no: ['No relationships.', 'Scans, not traversals.', null, 'Joins needed.'] },
      { t: 'order', q: 'Order a document-database design.', o: ['List the access patterns', 'Group entities into hierarchies (top-level vs nested)', 'Make top-level entities collections, nested ones embedded or subcollections', 'Choose document ids from primary keys'], why: 'Access-pattern-first design.' },
      { t: 'match', q: 'Match.', o: [['Dynamo', 'Key-value'], ['MongoDB', 'Document'], ['HBase', 'Column-family'], ['Neo4j', 'Graph']], why: 'Families.' },
      { t: 'tf', q: 'True or false: with consistent hashing, adding one node to n nodes moves roughly 1/(n + 1) of the keys.', a: true, why: 'Only one arc changes owner.' },
      { t: 'mcq', q: 'Which property does a single-server RDBMS lack in CAP terms?', o: ['Consistency', 'Availability', 'Partition tolerance (there is nothing to partition)', 'Durability'], a: 2, why: 'Called “CA” because partitions do not arise.', no: ['It is consistent.', 'Available while up.', null, 'Not a CAP property.'] },
      { t: 'num', q: '40 keys on a 4-node ring; a 5th node joins. Roughly how many keys move with ideal balance?', a: 8, tol: 1, why: '40/5.' }
    ],
    L: { scenario: 'Explain NoSQL databases, the CAP theorem and how distributed NoSQL stores place and replicate data.', model: '<p>“NoSQL databases are <b>non-relational, distributed, schema-flexible</b> stores built to scale out for big, semi-structured or connected data. The <b>CAP theorem</b> says a distributed store cannot have <b>consistency, availability and partition tolerance</b> together; since partitions happen, systems are <b>CP</b> (HBase) or <b>AP</b> (Dynamo, Cassandra). Many follow <b>BASE</b> — basically available, soft state, <b>eventually consistent</b> — instead of ACID. The families are <b>key-value</b> (Redis), <b>document</b> (MongoDB: nested JSON designed from access patterns, embedding what is read together), <b>column-family</b> (BigTable/HBase) and <b>graph</b> (Neo4j with Cypher pattern matching). Data is <b>sharded</b> by range or by <b>consistent hashing</b>, where a key belongs to the next node clockwise on a ring so only ~1/n of keys move when a node joins, and <b>replicated</b> to N nodes; with read and write quorums R and W, <b>R + W &gt; N</b> guarantees reads see the latest write.”</p>', checklist: ['Why NoSQL', 'CAP and CP/AP', 'BASE vs ACID', 'Four families with examples', 'Document modelling', 'Consistent hashing', 'Replication and quorums'] },
    M: {
      myths: [['NoSQL means no SQL at all.', '“Not only SQL”; many offer SQL-like languages.', ''], ['NoSQL databases have no schema.', 'The schema lives in the application and documents.', ''], ['CAP lets you pick any two freely.', 'Partitions are unavoidable: choose C or A during them.', ''], ['Eventual consistency means data may be lost.', 'Replicas converge; writes are kept.', ''], ['Graph databases are just relational tables.', 'Relationships are stored directly for fast traversal.', '']],
      sheet: { def: 'Non-relational, distributed stores traded for scale and availability.', flow: 'access patterns → family → keys / documents → shard (range or ring) → replicate N → tune R, W', points: ['CAP: C or A under P.', 'BASE: eventual consistency.', 'KV, document, wide-column, graph.', 'Ring: ~1/n keys move.', 'R + W > N.'], keywords: ['CAP', 'BASE', 'document', 'Cypher', 'consistent hashing'], formula: 'R + W > N' }
    }
  });
})();
