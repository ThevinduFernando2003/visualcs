/* VisualCS content — peer-to-peer systems: the lookup problem (join, publish, search, fetch), centralised directories (Napster), query flooding with a TTL (Gnutella) and random walks, hierarchical super-peers (KaZaA), swarming (BitTorrent trackers, seeders, leechers, rarest-first and tit-for-tat choking with optimistic unchoking), and structured overlays: distributed hash tables and Chord with consistent hashing, successors, finger tables and O(log N) lookup (sections A–M). Simulation: js/viz/p2p-dht.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('p2p-dht', {
    tagline: 'In <b>peer-to-peer</b> systems every node is both client and server. Finding who holds a file is the hard part: a <b>central index</b> (Napster) is a single point of failure, <b>flooding</b> (Gnutella) floods the network, and a <b>distributed hash table</b> such as <b>Chord</b> finds any key in O(log N) hops using finger tables.',
    A: {
      what: '<p>A <b>peer-to-peer (P2P)</b> system shares resources at the edges of the network: each peer contributes storage, bandwidth and content, correct operation does not depend on any central server, and peers join and leave at will (<b>churn</b>). Every design answers the <b>lookup problem</b> with four primitives: <b>join</b>, <b>publish</b>, <b>search</b> and <b>fetch</b>. <b>Napster</b> used a <b>centralised directory</b>: peers publish their file lists to a server, search it in O(1), then fetch directly from a peer. The server holds O(N) state, does all the searching and is a single point of failure (and a legal target). <b>Gnutella</b> used <b>query flooding</b>: a peer sends the query to its neighbours, which forward it to theirs, with a <b>time-to-live (TTL)</b> that drops by one each hop. Flooding is fully decentralised but costs d(d − 1)<sup>h−1</sup> messages at hop h in a d-regular overlay, many of them duplicates, and can miss rare files beyond the TTL. <b>Random walks</b> send k walkers that each forward to one random neighbour, which cuts traffic at the cost of delay. <b>KaZaA</b> added <b>super-peers</b> (ultrapeers) that index their ordinary peers and flood only among themselves.</p><p><b>BitTorrent</b> is about fetching rather than searching. A file is split into <b>pieces</b>, a <b>tracker</b> lists the peers in the <b>swarm</b>, <b>seeders</b> have the whole file and <b>leechers</b> are still downloading while uploading what they have. A peer requests the <b>rarest piece first</b>, so pieces stay spread. <b>Tit-for-tat</b> choking: each peer uploads to (unchokes) the four peers currently uploading to it fastest, re-evaluated every 10 seconds, plus one <b>optimistic unchoke</b> chosen at random every 30 seconds so newcomers can start and better partners can be discovered. <b>Structured overlays</b> (Pastry, Chord, Kademlia) assign each node and each key an m-bit identifier by hashing, and store key k on <b>succ(k)</b>, the first node with id ≥ k on the ring (<b>consistent hashing</b>). In <b>Chord</b>, node p keeps a <b>finger table</b> FT<sub>p</sub>[i] = succ(p + 2<sup>i−1</sup>) for i = 1…m. To look up k, a node forwards to the farthest finger that does not pass k, halving the remaining distance, so a lookup takes O(log N) hops.</p>',
      why: 'P2P ideas run BitTorrent, IPFS, blockchains, Skype’s original design, and the partitioning schemes of Dynamo and Cassandra, which use consistent hashing so that adding a node moves only a small share of the keys.',
      problem: 'Find and fetch content spread over millions of unreliable, constantly changing peers without a central server.',
      where: 'BitTorrent, IPFS, Ethereum node discovery (Kademlia), Dynamo and Cassandra partitioning, content distribution, decentralised chat.',
      happens: 'Join the overlay → publish what you hold (or the key’s owner does) → search by central index, flooding, walking or DHT routing → fetch directly from peers, often in parallel pieces.',
      model: '<b>Finding a book in a city with no library:</b> ask one shop that keeps a list of who owns what (Napster); ask your friends, who ask theirs, up to three steps away (Gnutella); or agree that books whose titles hash to a number go to the first house at or after that number on a ring road, and keep a list of houses 1, 2, 4, 8, … doors away so you can jump half the remaining distance each time (Chord).',
      outcomes: ['State the lookup primitives.', 'Compare Napster, Gnutella, KaZaA and BitTorrent.', 'Count flooding messages with a TTL.', 'Explain rarest-first and tit-for-tat.', 'Build a Chord finger table.', 'Trace a Chord lookup.']
    },
    B: {
      title: 'Why the swarm finished',
      story: 'A research lab published a 2 GB dataset. On its own web server, 1000 students downloading at once would each get a thousandth of the uplink. Published as a torrent instead, the file was split into pieces and the tracker introduced each student to about fifty others. Each student asked for the rarest piece first, so no piece was held by just the original seeder for long. Students who uploaded generously got unchoked by others in return (tit-for-tat), and newcomers with nothing to offer still got started through optimistic unchokes. The swarm finished in a fraction of the time, because every downloader was also an uploader. A research group then built a search service on a Chord ring with 5-bit ids. A query for key 26 from node 1 jumped to 18 (its farthest useful finger), then 20, then 21, and arrived at 28, the key’s owner, in four hops rather than walking the ring node by node.',
      life: [['📚', 'Book swapping', 'Peers share.'], ['📋', 'Shop with a list', 'Napster.'], ['🗣️', 'Asking friends of friends', 'Flooding.'], ['🧩', 'Swapping jigsaw pieces', 'BitTorrent.'], ['🛣️', 'Ring road with signposts', 'Chord.']],
      tech: [['BitTorrent', 'Swarming', ''], ['Kademlia (Ethereum, IPFS)', 'XOR-metric DHT', ''], ['Chord / Pastry', 'Ring DHTs', ''], ['Cassandra', 'Consistent hashing', '']],
      map: [['Book', 'File / key', ''], ['Owner’s address', 'Node id', ''], ['Signpost', 'Finger', ''], ['Jigsaw piece', 'Torrent piece', ''], ['Friends’ circle', 'TTL horizon', '']],
      reality: 'Real DHTs replicate each key on several successors, refresh finger tables constantly because of churn, and choose fingers by network proximity as well as id distance.'
    },
    C: {
      intro: 'Flooding cost and Chord routing.',
      math: `<div class="formula">flooding, d-regular overlay, TTL h: messages ≤ Σ<sub>i=1..h</sub> d(d − 1)<sup>i−1</sup></div>
        <div class="formula">Chord: key k stored at succ(k) &nbsp;·&nbsp; FT<sub>p</sub>[i] = succ(p + 2<sup>i−1</sup> mod 2<sup>m</sup>), i = 1…m &nbsp;·&nbsp; lookup O(log N) hops</div>
        <div class="formula">BitTorrent: unchoke the top 4 uploaders every 10 s + 1 optimistic unchoke every 30 s · request rarest piece first</div>`,
      diagram: {
        w: 1100, h: 200, title: 'Four answers to the lookup problem', desc: 'From central index to structured overlay.',
        nodes: [['n', 10, 70, 240, 60, 'Central directory', 'Napster: O(1) search, SPOF', 'red'], ['g', 290, 70, 240, 60, 'Query flooding', 'Gnutella: TTL, duplicates', 'amber'], ['k', 570, 70, 240, 60, 'Super-peers', 'KaZaA: two-level', 'purple'], ['d', 850, 70, 240, 60, 'DHT', 'Chord: O(log N) hops', 'green']],
        edges: [['n', 'g', 'decentralise'], ['g', 'k', 'add hierarchy'], ['k', 'd', 'add structure']]
      },
      legend: [['red', 'Centralised'], ['amber', 'Unstructured'], ['green', 'Structured']]
    },
    D: {
      intro: 'Search a Napster index, flood a Gnutella overlay hop by hop, pick pieces and unchoke peers in BitTorrent, then build Chord finger tables and route a lookup around the ring. The sliders set the flooding TTL and the key to look up.',
      whatif: 'With TTL 2 in the 12-node overlay, how many nodes does the query reach?',
      reality: 'Gnutella later moved to ultrapeers and dynamic querying because pure flooding did not scale.'
    },
    E: [
      ['Lookup problem', 'Join, publish, search, fetch.', 'Core of P2P.', 'Where is “title”?', 'Peers', 'Location', 'Napster.'],
      ['Napster', 'Central index.', 'Simple, fragile.', 'O(1) search, O(N) state', 'Query', 'Peer list', 'Flooding.'],
      ['Gnutella flooding', 'TTL-limited broadcast.', 'Decentralised.', 'TTL 3', 'Overlay', 'Reached, messages', 'BitTorrent.'],
      ['BitTorrent', 'Swarm, rarest first, tit-for-tat.', 'Fetching.', 'Top 4 + 1', 'Rates', 'Unchoked', 'Chord.'],
      ['Chord fingers', 'succ(p + 2^{i−1}).', 'Routing state.', 'm = 5', 'Node ids', 'Finger table', 'Lookup.'],
      ['Chord lookup', 'Jump to farthest finger.', 'O(log N).', '1 → 18 → 20 → 21 → 28', 'Key', 'Owner', 'Done.']
    ],
    F: [
      { term: 'Peer-to-peer system', alias: ['p2p', 'peer-to-peer', 'peer to peer', 'peer', 'overlay', 'overlay network', 'churn'], def: 'A system where nodes are equals that act as both clients and servers, sharing resources over an overlay network.', purpose: 'Scale without central servers.', how: 'Overlay links over the internet.', example: 'BitTorrent swarm.', related: 'Lookup problem', deep: '<p>Churn, peers joining and leaving constantly, is the main engineering challenge.</p>' },
      { term: 'Napster (centralised directory)', alias: ['napster', 'centralised directory', 'centralized directory', 'central index'], def: 'A server indexes which peer has which file; transfers are peer to peer.', purpose: 'Simple search.', how: 'Publish to server, query it, fetch from a peer.', example: 'Search “Hey Jude” → list of peers.', related: 'Single point of failure', deep: '<p>O(1) search but O(N) server state, a bottleneck and a single point of failure.</p>' },
      { term: 'Query flooding', alias: ['flooding', 'query flooding', 'gnutella', 'ttl', 'time to live', 'time-to-live', 'random walk'], def: 'Send a query to all neighbours, which forward it until the TTL reaches zero.', purpose: 'Search without any index.', how: 'TTL limits the radius; duplicates are dropped.', example: 'TTL 3 reaches 11 of 12 nodes with 20 messages.', related: 'Random walk', deep: '<p>Random walks send k walkers to one neighbour each, trading delay for traffic.</p>' },
      { term: 'Super-peer', alias: ['super-peer', 'super peer', 'superpeer', 'ultrapeer', 'kazaa', 'hierarchical flooding'], def: 'A well-connected peer that indexes its ordinary peers and floods among other super-peers.', purpose: 'Reduce flooding.', how: 'Two-level overlay.', example: 'KaZaA, later Gnutella.', related: 'Flooding', deep: '<p>Peers with good bandwidth and uptime are promoted automatically.</p>' },
      { term: 'BitTorrent', alias: ['bittorrent', 'torrent', 'swarm', 'swarming', 'tracker', 'seeder', 'leecher', 'piece', 'chunk'], def: 'Swarming file transfer: pieces exchanged among peers listed by a tracker.', purpose: 'Fast distribution of large files.', how: 'Seeders and leechers trade pieces; rarest first.', example: 'A 2 GB dataset to 1000 students.', related: 'Tit-for-tat', deep: '<p>Download capacity grows with the swarm because every downloader uploads.</p>' },
      { term: 'Tit-for-tat choking', alias: ['tit-for-tat', 'tit for tat', 'choking', 'unchoke', 'unchoking', 'optimistic unchoke', 'optimistic unchoking', 'rarest first'], def: 'Upload to the four peers giving you the best download rate, plus one random optimistic unchoke.', purpose: 'Reward contributors; discover partners.', how: 'Re-rank every 10 s; rotate optimistic unchoke every 30 s.', example: 'Rates 50, 10, 80, 30, 70, 20 → unchoke peers 2, 4, 0, 3.', related: 'BitTorrent', deep: '<p>Free riders still get some data through optimistic unchokes, but little.</p>' },
      { term: 'Distributed hash table', alias: ['dht', 'distributed hash table', 'chord', 'finger table', 'finger', 'successor', 'consistent hashing', 'pastry', 'kademlia'], def: 'A structured overlay that maps keys to nodes by hashing; Chord stores k at succ(k) and routes with finger tables.', purpose: 'Find any key in O(log N) hops.', how: 'FT[i] = succ(p + 2^{i−1}); forward to the farthest finger preceding k.', example: 'Lookup 26 from 1: 1 → 18 → 20 → 21 → 28.', related: 'Consistent hashing', deep: '<p>When a node joins, only the keys between its predecessor and itself move.</p>' }
    ],
    G: function () {
      const D = VCS.ds, fl = [1, 2, 3].map(t => D.flood(D.P2P_EDGES, 12, 0, t)), ft = D.fingers(1, D.CHORD_NODES, 5), ft18 = D.fingers(18, D.CHORD_NODES, 5);
      const l1 = D.lookup(1, 26, D.CHORD_NODES, 5), l2 = D.lookup(28, 12, D.CHORD_NODES, 5), u = D.unchoke([50, 10, 80, 30, 70, 20], 4, 1), rp = D.rarest([3, 1, 4, 1, 2], [0, 0, 0, 1, 0]);
      return {
        intro: 'A 12-node Gnutella overlay; a Chord ring with m = 5 and nodes 1, 4, 9, 11, 14, 18, 20, 21, 28; a BitTorrent peer with six neighbours.',
        steps: [
          ['Flooding from node 0', `<div class="calc">${fl.map((r, k) => `TTL ${k + 1}: reach ${r.reached} nodes, ${r.msgs} messages (${r.dup} duplicates)`).join('<br>')}</div>`],
          ['Tree bound, d = 4, TTL 3', `<div class="calc">4 + 12 + 36 = ${D.floodTree(4, 3)}</div>`],
          ['Finger table of node 1', `<div class="calc">succ(2, 3, 5, 9, 17) = ${ft.join(', ')}</div>`],
          ['Finger table of node 18', `<div class="calc">succ(19, 20, 22, 26, 34 mod 32 = 2) = ${ft18.join(', ')}</div>`],
          ['Lookup 26 from 1', `<div class="calc">${l1.path.join(' → ')} (${l1.hops} hops)</div>`],
          ['Lookup 12 from 28', `<div class="calc">${l2.path.join(' → ')} (${l2.hops} hops)</div>`],
          ['BitTorrent choices', `<div class="calc">upload rates to us 50, 10, 80, 30, 70, 20 → unchoke ${u.top.join(', ')} + optimistic ${u.optimistic} · piece counts 3, 1, 4, 1, 2 (have piece 3) → request piece ${rp}</div>`]
        ],
        result: `<p>Key 26 lives on node ${l1.owner}, found in ${l1.hops} hops. Flooding with TTL 3 reaches ${fl[2].reached} of 12 nodes but sends ${fl[2].msgs} messages.</p>`,
        interpret: 'Each Chord hop at least halves the id distance to the key, which is why lookups take about log₂ N hops.',
        tryit: ['Node 4’s first finger?', '<div class="calc">succ(5) = <span class="hl">9</span></div>'],
        verify: { fl: fl.map(r => [r.reached, r.msgs, r.dup]), tb: D.floodTree(4, 3), ft, ft18, l1: l1.path, l2: l2.path, u: [u.top, u.optimistic], rp }
      };
    },
    H: {
      tables: [
        { title: 'P2P designs', head: ['Design', 'Search', 'Pros', 'Cons'], rows: [['Napster', 'Central index, O(1)', 'Simple, complete', 'SPOF, O(N) server state'], ['Gnutella', 'Flooding with TTL', 'No server', 'Traffic, misses rare files'], ['KaZaA', 'Super-peer flooding', 'Less traffic', 'Super-peers loaded'], ['BitTorrent', 'Tracker / DHT for peers', 'Fast fetch, incentives', 'Not a search engine'], ['Chord DHT', 'Finger routing O(log N)', 'Guaranteed, scalable', 'Exact keys only; churn upkeep']] },
        { title: 'Flooding vs random walk', head: ['', 'Flooding', 'Random walk'], rows: [['Messages', 'Grow as (d − 1)^h', 'k per step'], ['Latency', 'Low (parallel)', 'Higher'], ['Duplicates', 'Many', 'Few'], ['Finds rare items', 'Within TTL only', 'With luck and time']] },
        { title: 'BitTorrent roles', head: ['Role', 'Job'], rows: [['Tracker', 'Lists peers in the swarm'], ['Seeder', 'Has the whole file, only uploads'], ['Leecher', 'Downloading; uploads pieces it has'], ['Optimistic unchoke', 'Random peer given a chance every 30 s']] }
      ],
      choose: { options: ['Central index', 'Flooding', 'DHT'], questions: [['Exact-key lookups among millions of nodes, no central owner', [0, 0, 3], [0, 0, 1], 'Guaranteed O(log N).'], ['Keyword search among a few hundred peers', [1, 3, 0], [0, 1, 0], 'Flexible queries, small network.'], ['A company directory with a reliable server', [3, 0, 1], [1, 0, 0], 'Simple and complete.']] }
    },
    I: {
      adv: [['Scales with users', 'Peers bring capacity.'], ['No single point of failure', 'Decentralised designs.'], ['DHTs guarantee lookup', 'O(log N).'], ['Incentives', 'Tit-for-tat.']],
      dis: [['Churn', 'Constant repair.'], ['Flooding traffic', 'Unstructured search.'], ['Security', 'Sybil and poisoning attacks.'], ['Free riders', 'Take without giving.']],
      lim: [['DHTs need exact keys', 'No keyword search.'], ['NAT traversal', 'Peers behind firewalls.'], ['Legal issues', 'Copyright.']],
      apps: [['File sharing', ''], ['Blockchains', ''], ['IPFS', ''], ['Database partitioning', '']]
    },
    J: {
      defs: [['TTL', `A ${kw('hop limit')} that stops a flooded query.`], ['Finger table', `Pointers to ${kw('succ(p + 2^{i−1})')} for i = 1…m.`], ['Tit-for-tat', `Upload to those who ${kw('upload to you')}.`]],
      two: [['Two problems with Napster?', '<p>Single point of failure; O(N) server state (also a legal target).</p>'], ['Why rarest first?', `<p>Keeps ${kw('rare pieces')} spread so the swarm survives seeders leaving.</p>`], ['Where is key k stored in Chord?', '<p>On succ(k), the first node with id ≥ k.</p>']],
      five: [['Compute node 1’s finger table for m = 5, nodes 1, 4, 9, 11, 14, 18, 20, 21, 28.', '<p>4, 4, 9, 9, 18.</p>'], ['Trace lookup of key 26 from node 1.', '<p>1 → 18 → 20 → 21 → 28.</p>']],
      ten: [['Compare unstructured and structured P2P systems, including flooding costs, BitTorrent incentives and Chord routing.', '<p>Full answer.</p>']],
      numerical: [['Flooding bound, d = 4, TTL 3?', '<div class="calc"><span class="hl">52</span></div>'], ['Node 18’s fingers?', '<div class="calc"><span class="hl">20, 20, 28, 28, 4</span></div>'], ['Chord hops for N = 1024 (about)?', '<div class="calc">log₂ 1024 = <span class="hl">10</span></div>']],
      marks: '<ul class="mb-0"><li>Designs compared: 3.</li><li>Flooding and BitTorrent: 3.</li><li>Chord fingers and lookup: 4.</li></ul>',
      keywords: ['peer-to-peer', 'overlay', 'churn', 'lookup problem', 'join, publish, search, fetch', 'Napster', 'central index', 'Gnutella', 'flooding', 'TTL', 'random walk', 'super-peer', 'KaZaA', 'BitTorrent', 'tracker', 'seeder', 'leecher', 'rarest first', 'tit-for-tat', 'optimistic unchoke', 'DHT', 'consistent hashing', 'Chord', 'successor', 'finger table', 'O(log N)']
    },
    K: [
      { t: 'num', q: 'Chord, m = 5, nodes 1, 4, 9, 11, 14, 18, 20, 21, 28: which node stores key 26?', a: 28, tol: 0, why: 'succ(26).' },
      { t: 'num', q: 'Flooding in a 4-regular tree-like overlay with TTL 3: maximum messages?', a: 52, tol: 0, why: '4 + 12 + 36.' },
      { t: 'mcq', q: 'Node 1’s finger FT[5] (m = 5) points to…', o: ['succ(17) = 18', 'succ(16) = 18', 'succ(5) = 9', 'succ(32) = 1'], a: 0, why: '1 + 2⁴ = 17.', no: [null, '2⁴ is added to 1.', 'That is FT[3].', 'No.'] },
      { t: 'tf', q: 'True or false: in BitTorrent a peer unchokes the four peers that upload to it fastest.', a: true, why: 'Tit-for-tat.' },
      { t: 'tf', q: 'True or false: Gnutella flooding is guaranteed to find any file in the network.', a: false, why: 'Only within the TTL.' },
      { t: 'fill', q: 'A BitTorrent peer that has the complete file and only uploads is a ____.', a: ['seeder', 'seed'], why: 'Leechers are still downloading.' },
      { t: 'match', q: 'Match the system to its search method.', o: [['Napster', 'Central index'], ['Gnutella', 'Query flooding'], ['KaZaA', 'Super-peers'], ['Chord', 'Finger-table routing']], why: 'P2P history.' },
      { t: 'scn', q: 'A new BitTorrent peer has no pieces, so nobody unchokes it by tit-for-tat. How does it start?', o: ['Optimistic unchoke', 'The tracker sends the file', 'Rarest first', 'It floods a query'], a: 0, why: 'Random unchoke every 30 s.', no: [null, 'Tracker only lists peers.', 'Piece choice, not permission.', 'Not BitTorrent.'] },
      { t: 'order', q: 'Order the Chord lookup of key 26 from node 1.', o: ['1', '18', '20', '21', '28'], why: 'Farthest finger before 26 each time.' },
      { t: 'mcq', q: 'Main advantage of a DHT over flooding?', o: ['Guaranteed lookup in O(log N) messages', 'Keyword search', 'No routing state', 'No hashing'], a: 0, why: 'Structured routing.', no: [null, 'DHTs need exact keys.', 'Fingers are state.', 'Hashing is central.'] }
    ],
    L: { scenario: 'Compare unstructured P2P search with a DHT.', model: '<p>“P2P systems must solve the <b>lookup problem</b>: join, publish, search and fetch without a server. <b>Napster</b> used a central index, so search was O(1) but the server held O(N) state and was a single point of failure. <b>Gnutella</b> floods the query to neighbours with a <b>TTL</b>; in our 12-node overlay TTL 3 reaches 11 nodes with 20 messages, half of them duplicates, and anything beyond the TTL is missed. <b>Super-peers</b> and <b>random walks</b> reduce traffic. <b>BitTorrent</b> solves fetching: a tracker lists the swarm, peers request the <b>rarest piece first</b> and upload to the four best uploaders (<b>tit-for-tat</b>) plus one <b>optimistic unchoke</b>. A <b>DHT</b> such as <b>Chord</b> hashes keys and nodes onto a ring and stores k at succ(k). Each node keeps fingers to succ(p + 2^{i−1}); node 1’s are 4, 4, 9, 9, 18. Looking up 26 from 1 goes 1 → 18 → 20 → 21 → 28, about log₂ N hops.”</p>', checklist: ['Lookup problem', 'Napster pros/cons', 'Flooding with numbers', 'BitTorrent', 'Chord storage rule', 'Fingers', 'Lookup trace'] },
    M: {
      myths: [['P2P means no structure.', 'DHTs are highly structured.', ''], ['Napster was fully decentralised.', 'Central index.', ''], ['Flooding finds everything.', 'Only within the TTL.', ''], ['BitTorrent searches for files.', 'It fetches; search is elsewhere.', ''], ['Chord lookups visit every node.', 'O(log N) hops.', '']],
      sheet: { def: 'Peers as clients and servers; lookup by index, flooding or DHT.', flow: 'Napster → Gnutella → super-peers → BitTorrent → Chord', points: ['Join, publish, search, fetch.', 'Flood: d(d − 1)^{h−1} per hop.', 'Rarest first; top 4 + optimistic.', 'k at succ(k).', 'FT[i] = succ(p + 2^{i−1}).', 'Lookup O(log N).'], keywords: ['flooding', 'TTL', 'tit-for-tat', 'Chord'], formula: 'FT_p[i] = succ(p + 2^{i−1})' }
    }
  });
})();
