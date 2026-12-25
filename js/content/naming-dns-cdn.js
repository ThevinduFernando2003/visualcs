/* VisualCS content — naming in distributed systems: names, identifiers and addresses, flat naming (broadcast, forwarding pointers, home-based approaches, DHTs), structured name spaces and name resolution, the DNS hierarchy and zones, iterative vs recursive resolution with latency and caching, attribute-based directory services, content delivery networks (DNS-based and HTTP-redirect request routing, active vs passive replication of content) and load balancing (sections A–M). Simulation: js/viz/naming-dns-cdn.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('naming-dns-cdn', {
    tagline: 'A <b>name</b> refers to an entity, an <b>address</b> says where to reach it, and a naming service translates one into the other. <b>DNS</b> resolves www.cs.vu.nl through root, nl, vu and cs servers, either <b>iteratively</b> (the client asks each) or <b>recursively</b> (each server asks the next). <b>CDNs</b> use the same machinery to send you to a nearby copy.',
    A: {
      what: '<p>A <b>name</b> is a string used to refer to an entity: a host, file, service or user. An <b>address</b> is the name of an <b>access point</b>, such as an IP address and port, and can change when the entity moves. An <b>identifier</b> is a name that refers to at most one entity, where each entity has at most one identifier and an identifier is never reused. <b>Human-friendly names</b> such as www.example.com sit on top. <b>Flat names</b> (identifiers with no structure) are resolved by <b>broadcasting</b> (ARP on a LAN), <b>forwarding pointers</b> left behind when an entity moves, a <b>home-based</b> approach (Mobile IP: a fixed home agent tracks the current address), or a <b>DHT</b>.</p><p><b>Structured names</b> live in a <b>name space</b>, a graph whose leaf nodes are entities and whose directory nodes hold tables of (label, node). A <b>path name</b> such as /home/steen/mbox is resolved label by label, starting from a known root (the <b>closure mechanism</b> says where to begin). Large name spaces are split into layers: the <b>global</b> layer (root and top-level domains, very stable), the <b>administrational</b> layer (organisations) and the <b>managerial</b> layer (hosts inside an organisation, changing often). The <b>Domain Name System</b> is the internet’s name space, partitioned into <b>zones</b> each served by authoritative name servers. In <b>iterative resolution</b> the client’s resolver asks the root, which refers it to the nl server, which refers it to vu, and so on: the client sends every request. In <b>recursive resolution</b> each server asks the next on the client’s behalf and returns the final answer, which puts more load on servers but lets them <b>cache</b> intermediate results and reduces long-distance traffic when servers are close to each other. <b>Directory services</b> (LDAP) support <b>attribute-based</b> search, like a yellow-pages lookup.</p><p>A <b>content delivery network</b> replicates web content on servers near users. <b>Request routing</b> sends each client to a good replica, either at the <b>naming level</b> (the CDN’s DNS server answers with the IP of a nearby replica, based on the resolver’s location) or at the <b>application level</b> (an <b>HTTP redirect</b> from the origin to a replica, which costs one extra round trip but can use the client’s real address and the URL). CDNs place content <b>actively</b> (pushing popular objects to replicas in advance) or <b>passively</b> (edge caches and proxies fetch on the first miss). Within a site, a <b>load balancer</b> spreads requests: a <b>central task queue</b> hands each idle worker the next task, while <b>work stealing</b> lets idle workers take tasks from busy ones.</p>',
      why: 'Every web request starts with a DNS lookup and is usually served by a CDN. Slow resolution, stale caches and poor request routing show up directly as page-load time.',
      problem: 'Turn names into the current addresses of entities, scalably and quickly, and route users to a nearby copy of content.',
      where: 'DNS, LDAP and Active Directory, Mobile IP, file system path names, CDNs (Akamai, Cloudflare), load balancers, service discovery in microservices.',
      happens: 'Browser asks the local resolver for www.cs.vu.nl → cache miss → root → nl → vu → cs zone → IP returned and cached → CDN DNS may return a nearby replica → HTTP request to that replica.',
      model: '<b>Finding someone’s house in a new country:</b> the national office tells you which province office to ask, the province tells you the town hall, and the town hall gives the street address (iterative). Or you ask the national office and they phone around for you and call back (recursive). If the person runs a chain of shops, the town hall may give you the branch nearest to you (CDN).',
      outcomes: ['Distinguish names, identifiers and addresses.', 'Resolve flat names by forwarding pointers and home-based schemes.', 'Resolve a path name in a name space.', 'Compare iterative and recursive DNS resolution.', 'Explain caching and its effect.', 'Compare CDN request routing methods.']
    },
    B: {
      title: 'Why the recursive resolver was faster',
      story: 'A campus resolver in Asia looked up www.cs.vu.nl. Each name server was 80–100 ms away from the campus, but the root, nl, vu and cs servers were only 10–30 ms from each other in Europe. Resolving iteratively meant four round trips from the campus: 2 × (80 + 90 + 95 + 100) = 730 ms. Asking the root to resolve recursively meant one round trip from the campus to the root and the chain of short hops inside Europe: 2 × (80 + 30 + 20 + 10) = 280 ms. Caching changed the picture again. With 80 % of lookups answered from the resolver’s cache in 2 ms and the rest costing 120 ms, the average fell to 25.6 ms. The university also served course videos through a CDN. Its DNS answered with the replica nearest to the campus resolver, 15 ms away, instead of the 120 ms origin, while an HTTP-redirect scheme would have cost 120 + 15 = 135 ms for the first request.',
      life: [['🏠', 'Finding a house', 'Resolution.'], ['📞', 'Phone book', 'Name → number.'], ['📮', 'Forwarding address', 'Forwarding pointer.'], ['🏪', 'Nearest branch', 'CDN.'], ['🗂️', 'Yellow pages', 'Attribute search.']],
      tech: [['BIND / Unbound', 'DNS servers and resolvers', ''], ['LDAP / Active Directory', 'Directory services', ''], ['Akamai, Cloudflare', 'CDNs', ''], ['Consul, CoreDNS', 'Service discovery', '']],
      map: [['National office', 'Root server', ''], ['Province office', 'TLD server (nl)', ''], ['Town hall', 'Authoritative server', ''], ['Remembering the address', 'Caching with TTL', ''], ['Nearest branch', 'CDN replica', '']],
      reality: 'Most clients use a stub resolver that asks a recursive resolver (an ISP’s or a public one such as 1.1.1.1), which itself resolves iteratively from the root, so in practice both modes are combined.'
    },
    C: {
      intro: 'Latency of the two resolution modes and of CDN routing.',
      math: `<div class="formula">iterative: T = Σᵢ 2·d(client, serverᵢ) &nbsp;·&nbsp; recursive: T = 2·(d(client, root) + Σᵢ d(serverᵢ, serverᵢ₊₁))</div>
        <div class="formula">with cache hit rate h: E[T] = h·T<sub>hit</sub> + (1 − h)·T<sub>miss</sub></div>
        <div class="formula">CDN: DNS-based → RTT(replica) &nbsp;·&nbsp; HTTP redirect → RTT(origin) + RTT(replica)</div>`,
      diagram: {
        w: 1100, h: 200, title: 'Recursive resolution of www.cs.vu.nl', desc: 'Each server asks the next and returns the answer.',
        nodes: [['c', 10, 70, 150, 60, 'Client resolver', 'asks once', 'blue'], ['r', 220, 70, 170, 60, 'Root', '→ nl', 'purple'], ['n', 450, 70, 170, 60, 'nl server', '→ vu', 'purple'], ['v', 680, 70, 170, 60, 'vu server', '→ cs', 'purple'], ['s', 910, 70, 170, 60, 'cs server', 'IP of www', 'green']],
        edges: [['c', 'r', 'www.cs.vu.nl?'], ['r', 'n', ''], ['n', 'v', ''], ['v', 's', ''], ['s', 'v', 'IP'], ['v', 'n', 'IP'], ['n', 'r', 'IP'], ['r', 'c', 'IP']]
      },
      legend: [['purple', 'Name servers (each may cache)'], ['green', 'Authoritative for the zone']]
    },
    D: {
      intro: 'Follow forwarding pointers and a home agent, resolve a path name, then watch DNS resolve iteratively and recursively with latencies, see caching cut the average, and route a client through a CDN by DNS or by HTTP redirect. The sliders set the cache hit rate and the client’s distance to the name servers.',
      whatif: 'If every name server is next to the client, which resolution mode is faster?',
      reality: 'DNS-based CDN routing sees the resolver’s address, not the client’s; the EDNS client-subnet extension passes part of the client address to improve the choice.'
    },
    E: [
      ['Names & addresses', 'Name, identifier, address.', 'Indirection.', 'www → 130.37.24.11', 'Entities', 'Access points', 'Flat naming.'],
      ['Flat naming', 'Broadcast, pointers, home.', 'Mobile entities.', 'Forwarding chain', 'Identifier', 'Address', 'Name spaces.'],
      ['Name spaces', 'Graph, path names, layers.', 'Structure.', '/home/steen/mbox', 'Path', 'Node', 'DNS.'],
      ['Iterative vs recursive', 'Who does the asking.', 'Latency and load.', 'root → nl → vu → cs', 'Distances', 'Time', 'Caching.'],
      ['Caching', 'TTL-limited copies.', 'Average latency.', 'h = 0.8', 'Hit rate', 'E[T]', 'CDNs.'],
      ['CDNs & load balancing', 'DNS vs HTTP redirect; queues.', 'Nearby copies.', 'Replica RTTs', 'Client', 'Replica', 'Done.']
    ],
    F: [
      { term: 'Name, identifier, address', alias: ['name', 'names', 'identifier', 'address', 'access point', 'human-friendly name', 'naming'], def: 'A name refers to an entity; an address names its access point; an identifier refers to exactly one entity and is never reused.', purpose: 'Separate what from where.', how: 'Naming services map names to addresses.', example: 'www.example.com → 93.184.216.34.', related: 'Name resolution', deep: '<p>Because addresses change, entities are named by stable identifiers and resolved at use time.</p>' },
      { term: 'Flat naming', alias: ['flat naming', 'forwarding pointer', 'forwarding pointers', 'home-based', 'home agent', 'mobile ip', 'broadcasting', 'arp'], def: 'Resolving unstructured identifiers by broadcast, forwarding pointers, a home location or a DHT.', purpose: 'Locate mobile entities.', how: 'Follow the chain or ask the home agent.', example: 'Mobile IP tunnels via the home agent.', related: 'DHT', deep: '<p>Long forwarding chains are short-cut by sending the current address back to the client.</p>' },
      { term: 'Name space and resolution', alias: ['name space', 'namespace', 'name resolution', 'path name', 'directory node', 'leaf node', 'closure mechanism', 'mounting'], def: 'A labelled graph of directory and leaf nodes; resolution follows a path from a known start.', purpose: 'Structured, hierarchical names.', how: 'Look up each label in the current directory node.', example: '/home/steen/mbox.', related: 'DNS', deep: '<p>Name spaces are split into global, administrational and managerial layers with different change rates.</p>' },
      { term: 'DNS', alias: ['dns', 'domain name system', 'zone', 'zones', 'name server', 'top-level domain', 'tld', 'root server'], def: 'The internet’s hierarchical name space, partitioned into zones served by authoritative name servers.', purpose: 'Map host names to IP addresses and more.', how: 'Resource records; delegation by NS records.', example: 'cs.vu.nl is a zone under vu.nl.', related: 'Caching', deep: '<p>Records carry a TTL that bounds how long caches may keep them.</p>' },
      { term: 'Iterative vs recursive resolution', alias: ['iterative resolution', 'recursive resolution', 'iterative', 'recursive', 'resolver', 'stub resolver'], def: 'Iterative: the client asks each server in turn. Recursive: each server asks the next and returns the result.', purpose: 'Trade client work against server load.', how: 'Referrals vs forwarded queries.', example: '730 ms iterative vs 280 ms recursive.', related: 'Caching', deep: '<p>Recursive resolution allows servers to cache intermediate results, but high-level servers usually refuse it to protect themselves.</p>' },
      { term: 'Directory service', alias: ['directory service', 'ldap', 'attribute-based naming', 'yellow pages', 'x.500', 'active directory'], def: 'A naming service that finds entities by attributes rather than exact names.', purpose: 'Search by description.', how: 'Entries with (attribute, value) pairs; queries filter them.', example: 'Find all printers on floor 3 that print colour.', related: 'DNS', deep: '<p>LDAP organises entries in a directory information tree.</p>' },
      { term: 'Content delivery network', alias: ['cdn', 'content delivery network', 'request routing', 'http redirect', 'dns-based redirection', 'active replication of content', 'passive caching', 'edge server', 'load balancing', 'work stealing'], def: 'Replicated servers near users plus request routing that sends each client to a good replica.', purpose: 'Lower latency and offload origins.', how: 'DNS answers with a nearby replica, or the origin redirects over HTTP.', example: 'Replica 15 ms away instead of origin 120 ms.', related: 'Caching', deep: '<p>Active CDNs push content and steer clients; passive ones are caches that fetch on a miss.</p>' }
    ],
    G: function () {
      const D = VCS.ds, r = D.resolve(D.DNS_CLIENT, D.DNS_HOP), near = D.resolve([5, 6, 7, 8], [30, 20, 10]), c = D.cached(0.8, 2, 120), cd = D.cdn([40, 15, 90], 120), lb = D.balance([7, 5, 4, 3, 3, 2], 3);
      return {
        intro: 'Client 80, 90, 95 and 100 ms from root, nl, vu and cs; servers 30, 20 and 10 ms from each other.',
        steps: [
          ['Iterative', `<div class="calc">2 × (80 + 90 + 95 + 100) = ${r.iterative.time} ms; client sends ${r.iterative.clientMsgs} messages</div>`],
          ['Recursive', `<div class="calc">2 × (80 + 30 + 20 + 10) = ${r.recursive.time} ms; client sends ${r.recursive.clientMsgs} messages</div>`],
          ['Servers next to the client (5–8 ms)', `<div class="calc">iterative ${near.iterative.time} ms vs recursive ${near.recursive.time} ms</div>`],
          ['Caching, h = 0.8', `<div class="calc">0.8 × 2 + 0.2 × 120 = ${c} ms</div>`],
          ['CDN, replicas at 40, 15, 90 ms; origin 120 ms', `<div class="calc">DNS-based → replica ${cd.best + 1}: ${cd.dnsBased} ms · HTTP redirect: ${cd.redirect} ms</div>`],
          ['Central queue, tasks 7, 5, 4, 3, 3, 2 on 3 workers', `<div class="calc">loads ${lb.load.join(', ')} → makespan ${lb.makespan}</div>`]
        ],
        result: `<p>Recursive resolution takes ${r.recursive.time} ms against ${r.iterative.time} ms because the long client–server distance is crossed once.</p>`,
        interpret: 'Which mode wins depends on geography: when the client is close to every server, iterative is as fast and spares the servers.',
        tryit: ['Cache hit rate 0.5, hit 2 ms, miss 120 ms?', '<div class="calc"><span class="hl">61 ms</span></div>'],
        verify: { r: [r.iterative.time, r.recursive.time], near: [near.iterative.time, near.recursive.time], c, cd: [cd.best, cd.dnsBased, cd.redirect], lb: lb.makespan }
      };
    },
    H: {
      tables: [
        { title: 'Iterative vs recursive', head: ['', 'Iterative', 'Recursive'], rows: [['Who contacts each server', 'Client resolver', 'Each server'], ['Server load', 'Low', 'High (state per query)'], ['Caching', 'Only at the client', 'At every server on the path'], ['Long-distance traffic', 'Every step', 'Once'], ['Used by', 'Root and TLD servers', 'Local recursive resolvers']] },
        { title: 'CDN request routing', head: ['Method', 'How', 'Pros', 'Cons'], rows: [['DNS-based', 'CDN DNS returns a nearby replica’s IP', 'No extra round trip; transparent', 'Sees resolver, not client; DNS caching delays changes'], ['HTTP redirect', 'Origin replies 302 to a replica URL', 'Knows the client and URL', 'Extra round trip to the origin'], ['Anycast', 'Same IP announced from many sites', 'Routing picks nearest', 'Coarse control']] },
        { title: 'Name space layers', head: ['Layer', 'Contains', 'Changes', 'Caching'], rows: [['Global', 'Root, TLDs', 'Rarely', 'Very effective'], ['Administrational', 'Organisations', 'Sometimes', 'Effective'], ['Managerial', 'Hosts, services', 'Often', 'Short TTLs']] }
      ],
      choose: { options: ['Iterative', 'Recursive', 'Cache'], questions: [['Root servers handling millions of queries', [3, 0, 1], [1, 0, 0], 'Refer, do not resolve.'], ['A distant client, servers close together', [0, 3, 1], [0, 1, 0], 'Cross the long link once.'], ['The same name looked up thousands of times a minute', [0, 1, 3], [0, 0, 1], 'Answer locally.']] }
    },
    I: {
      adv: [['Hierarchy scales', 'Zones delegate.'], ['Caching', 'Most lookups are local.'], ['CDNs cut latency', 'Nearby replicas.'], ['Names decouple from addresses', 'Mobility.']],
      dis: [['Stale caches', 'TTL delays changes.'], ['Recursive load', 'Servers keep state.'], ['DNS routing is coarse', 'Resolver location.'], ['Forwarding chains', 'Long and fragile.']],
      lim: [['Flat names don’t scale by broadcast', 'LAN only.'], ['Security', 'DNS spoofing (DNSSEC helps).'], ['Attribute search is costly', 'Directory services.']],
      apps: [['Web browsing', ''], ['Email routing (MX)', ''], ['Video streaming via CDNs', ''], ['Service discovery', '']]
    },
    J: {
      defs: [['Identifier', `A name that refers to ${kw('at most one entity')} and is never reused.`], ['Zone', `A ${kw('part of the DNS name space')} served by authoritative servers.`], ['Request routing', `Sending a client to a ${kw('suitable replica')} in a CDN.`]],
      two: [['Name vs address?', '<p>What it is vs where to reach it.</p>'], ['One advantage of recursive resolution?', `<p>${kw('Caching')} at intermediate servers; fewer long-distance messages.</p>`], ['DNS-based vs HTTP redirect?', '<p>No extra round trip vs knows the real client but costs one.</p>']],
      five: [['Compute iterative and recursive lookup times for the given distances.', '<p>730 ms vs 280 ms.</p>'], ['Explain home-based location of mobile entities.', '<p>Home agent records the care-of address and tunnels traffic.</p>']],
      ten: [['Explain naming in distributed systems: flat and structured names, DNS resolution modes with calculations, and how CDNs route requests.', '<p>Full answer.</p>']],
      numerical: [['Iterative time (80, 90, 95, 100 ms)?', '<div class="calc"><span class="hl">730 ms</span></div>'], ['Recursive time?', '<div class="calc"><span class="hl">280 ms</span></div>'], ['h = 0.8, 2 ms / 120 ms?', '<div class="calc"><span class="hl">25.6 ms</span></div>']],
      marks: '<ul class="mb-0"><li>Names and flat naming: 2.</li><li>Name spaces and DNS modes with numbers: 5.</li><li>CDNs: 3.</li></ul>',
      keywords: ['name', 'identifier', 'address', 'access point', 'flat naming', 'forwarding pointer', 'home agent', 'name space', 'path name', 'closure mechanism', 'global / administrational / managerial', 'DNS', 'zone', 'iterative resolution', 'recursive resolution', 'caching', 'TTL', 'directory service', 'LDAP', 'CDN', 'request routing', 'HTTP redirect', 'DNS-based redirection', 'active vs passive', 'load balancing', 'work stealing']
    },
    K: [
      { t: 'num', q: 'Client is 80, 90, 95, 100 ms from root, nl, vu, cs. Iterative lookup time (ms)?', a: 730, tol: 0, why: '2 × 365.' },
      { t: 'num', q: 'Same client, servers 30, 20, 10 ms apart. Recursive lookup time (ms)?', a: 280, tol: 0, why: '2 × (80 + 60).' },
      { t: 'num', q: 'Cache hit rate 0.8, hit 2 ms, miss 120 ms. Expected lookup time (ms)?', a: 25.6, tol: 0.05, why: '1.6 + 24.' },
      { t: 'mcq', q: 'Which statement about recursive resolution is true?', o: ['Intermediate servers can cache results', 'The client contacts every server', 'Root servers prefer it', 'It never uses caches'], a: 0, why: 'Servers see every answer.', no: [null, 'That is iterative.', 'They refuse it for load.', 'Opposite.'] },
      { t: 'tf', q: 'True or false: an HTTP redirect to a CDN replica costs an extra round trip compared with DNS-based routing.', a: true, why: 'First to the origin, then to the replica.' },
      { t: 'tf', q: 'True or false: an identifier may be reused for another entity after the first is deleted.', a: false, why: 'Never reused.' },
      { t: 'fill', q: 'In Mobile IP, a fixed ____ agent keeps track of the mobile host’s current address.', a: ['home'], why: 'Home-based approach.' },
      { t: 'match', q: 'Match the mechanism to the naming problem.', o: [['Broadcast (ARP)', 'Flat name on a LAN'], ['Forwarding pointers', 'Entity that moved'], ['DNS', 'Hierarchical host names'], ['LDAP', 'Search by attributes']], why: 'Naming techniques.' },
      { t: 'scn', q: 'A CDN wants each user sent to a replica based on the exact URL and the user’s own IP. Which routing?', o: ['HTTP redirect at the application level', 'DNS-based redirection', 'Passive caching only', 'Iterative DNS'], a: 0, why: 'Only the application sees URL and client.', no: [null, 'Sees only the resolver and host name.', 'No routing.', 'Not routing.'] },
      { t: 'order', q: 'Order an iterative lookup of www.cs.vu.nl.', o: ['Ask root → referral to nl', 'Ask nl → referral to vu', 'Ask vu → referral to cs', 'Ask cs → IP address of www'], why: 'Top down.' }
    ],
    L: { scenario: 'Compare iterative and recursive DNS resolution and how a CDN uses DNS.', model: '<p>“A <b>name</b> refers to an entity and an <b>address</b> says where to reach it; DNS maps one to the other through a hierarchical <b>name space</b> split into <b>zones</b>. To resolve www.cs.vu.nl <b>iteratively</b>, the client resolver asks the root, gets a referral to nl, asks nl, then vu, then cs: with servers 80–100 ms away that is 2 × (80 + 90 + 95 + 100) = 730 ms. <b>Recursively</b>, the client asks the root once and each server asks the next: 2 × (80 + 30 + 20 + 10) = 280 ms, and every server on the way can <b>cache</b> the answer, though servers carry more load, so root and TLD servers only answer iteratively. With an 80 % cache hit rate the average drops to 25.6 ms. A <b>CDN</b> uses DNS for <b>request routing</b>: its name server returns the IP of a replica near the resolver, 15 ms instead of the 120 ms origin. An <b>HTTP redirect</b> knows the real client and URL but adds a round trip, 135 ms.”</p>', checklist: ['Name vs address', 'Zones', 'Iterative with numbers', 'Recursive with numbers', 'Caching', 'CDN routing comparison'] },
    M: {
      myths: [['Names and addresses are the same.', 'Addresses can change; names stay.', ''], ['Recursive is always faster.', 'Depends on distances.', ''], ['Root servers resolve your whole name.', 'They only refer.', ''], ['A CDN is just a cache.', 'Also request routing and placement.', ''], ['DNS changes apply instantly.', 'Caches keep old records until the TTL expires.', '']],
      sheet: { def: 'Mapping names to addresses; routing to nearby replicas.', flow: 'Name → name space → DNS (iterative / recursive) → cache → CDN replica', points: ['Identifier: one entity, never reused.', 'Flat: broadcast, pointers, home, DHT.', 'Layers: global, admin, managerial.', 'Iterative Σ 2d; recursive 2(d₀ + Σ hops).', 'E[T] = h·hit + (1 − h)·miss.', 'DNS-based vs HTTP redirect.'], keywords: ['DNS', 'iterative', 'recursive', 'CDN'], formula: 'E[T] = h·T_hit + (1 − h)·T_miss' }
    }
  });
})();
