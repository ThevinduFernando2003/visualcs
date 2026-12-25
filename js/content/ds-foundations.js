/* VisualCS content — what a distributed system is: definitions, goals (sharing, transparency, openness, scalability), the eight fallacies, partial failure and availability of series and replicated components, scaling techniques, and architectural styles (layered, object/service, resource/REST, publish–subscribe, peer-to-peer) (sections A–M). Simulation: js/viz/ds-foundations.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('ds-foundations', {
    tagline: 'A <b>distributed system</b> is many independent computers that look to their users like <b>one coherent system</b>. They talk only by <b>messages</b>, have <b>no global clock</b> and <b>fail independently</b>. Replication raises availability from a single machine’s 99 % to 1 − 0.01ⁿ, while needing all n parts drops it to 0.99ⁿ.',
    A: {
      what: '<p>A <b>distributed system</b> is a collection of autonomous computing elements that appears to its users as a single coherent system. Equivalently, its components sit on networked computers and coordinate only by <b>passing messages</b>. Three consequences follow: <b>concurrency</b> (many things happen at once), <b>no global clock</b> (each node has its own idea of time), and <b>independent failures</b> (one node or link can fail while the rest keep running, a <b>partial failure</b>).</p><p>The design goals are <b>resource sharing</b>, <b>distribution transparency</b> (hiding access, location, relocation, migration, replication, concurrency and failure), <b>openness</b> (standard interfaces, interoperability, portability, extensibility) and <b>scalability</b> in size, geography and administration. Scaling techniques are <b>hiding latency</b> (asynchronous calls, moving work to the client), <b>partitioning and distribution</b> (DNS zones, sharding) and <b>replication and caching</b>. The <b>eight fallacies</b> are the false assumptions newcomers make: the network is reliable, secure and homogeneous, topology never changes, latency is zero, bandwidth is infinite, transport cost is zero, and there is one administrator. A distributed system differs from a <b>parallel</b> one in purpose: parallel computing splits one job for speed on tightly coupled processors, while distributed computing coordinates loosely coupled, geographically spread nodes for sharing, availability and scale.</p>',
      why: 'Almost every service you use, from search and banking to messaging and streaming, runs on thousands of machines. Its behaviour under delay and failure is the whole difficulty, and the fallacies are where real systems break.',
      problem: 'Make many unreliable computers connected by an unreliable network behave like one dependable system.',
      where: 'Web services and microservices, cloud storage, databases with replicas, content delivery networks, blockchains, multiplayer games, sensor networks and scientific grids.',
      happens: 'Clients send requests → middleware hides where and how services run → servers coordinate by messages → replicas and caches absorb load and failures → the user sees one system.',
      model: '<b>A chain of bank branches:</b> customers do not care which branch keeps their file, or that the branches phone each other to settle accounts. When one branch’s phone line is down, the others still open. If every transaction needed every branch, one closed branch would stop the whole bank.',
      outcomes: ['Define a distributed system and its three consequences.', 'Name the forms of distribution transparency.', 'State the eight fallacies.', 'Compute availability of series and replicated components.', 'Name the scaling techniques.', 'Compare architectural styles.']
    },
    B: {
      title: 'The release that assumed the network was reliable',
      story: 'A shop’s checkout service called a payment service, then an inventory service, then a shipping service, all over the network. In testing on one laptop every call took a millisecond and never failed. In production each service was up 99.9 % of the time, so a checkout that needed all three was up only 0.999³ = 99.7 %, about 26 hours of failed checkouts a year. Worse, when the payment reply was lost the client retried and charged the customer twice. The team made three changes. They ran each service as three replicas behind a load balancer, so a service is down only when all three are, which is 1 − 0.001³. They made the payment call idempotent with a request id, so a retry could not charge twice. And they moved stock reservation to an asynchronous message, so a slow inventory service no longer blocked checkout. Every change answered one of the fallacies: the network is not reliable, latency is not zero, and failures are partial.',
      life: [['🏦', 'Bank branches', 'Shared files, independent failure.'], ['📞', 'Phone tree', 'Messages only.'], ['🌍', 'Time zones', 'No global clock.'], ['🏪', 'Chain stores', 'Replication for availability.'], ['📬', 'Post office', 'Delays and lost letters.']],
      tech: [['Kubernetes', 'Replicated services', ''], ['gRPC / REST', 'Remote calls', ''], ['Kafka', 'Publish–subscribe', ''], ['CDNs', 'Geographic replication', '']],
      map: [['Branch', 'Node', ''], ['Phone call', 'Message', ''], ['Closed branch', 'Partial failure', ''], ['Copy of a file', 'Replica', ''], ['Head office', 'Coordinator', '']],
      reality: 'Real systems also face correlated failures (a whole rack or region going down together), so the independent-failure formula is an upper bound on what replication buys.'
    },
    C: {
      intro: 'Availability multiplies along a chain and complements multiply across replicas.',
      math: `<div class="formula">series (all n needed): A = aⁿ &nbsp;·&nbsp; parallel (any 1 enough): A = 1 − (1 − a)ⁿ</div>
        <div class="formula">k of n replicas: A = Σ<sub>i=k..n</sub> C(n, i) aⁱ (1 − a)<sup>n−i</sup> &nbsp;·&nbsp; downtime = (1 − A) × 525 600 min/year</div>
        <div class="formula">Transparency: access · location · relocation · migration · replication · concurrency · failure</div>`,
      diagram: {
        w: 1100, h: 210, title: 'Middleware makes many computers look like one', desc: 'Applications see one interface; middleware hides distribution over the network.',
        nodes: [['a', 20, 20, 300, 50, 'Application A', 'same interface', 'blue'], ['b', 400, 20, 300, 50, 'Application B', 'same interface', 'blue'], ['c', 780, 20, 300, 50, 'Application C', 'same interface', 'blue'], ['m', 20, 95, 1060, 45, 'Middleware (distributed-system layer)', 'communication · naming · replication · transactions', 'purple'], ['o1', 20, 160, 300, 45, 'Local OS 1', 'computer 1', 'green'], ['o2', 400, 160, 300, 45, 'Local OS 2', 'computer 2', 'green'], ['o3', 780, 160, 300, 45, 'Local OS 3', 'computer 3', 'green']],
        edges: [['a', 'm', ''], ['b', 'm', ''], ['c', 'm', ''], ['m', 'o1', ''], ['m', 'o2', ''], ['m', 'o3', '']]
      },
      legend: [['blue', 'Applications'], ['purple', 'Middleware'], ['green', 'Separate computers']]
    },
    D: {
      intro: 'See the eight fallacies, the seven forms of transparency, how availability falls along a chain and rises with replicas, a quorum of k out of n, the three scaling techniques and the architectural styles. The sliders set component availability and the number of components.',
      whatif: 'With a = 0.99, how many components in series before availability drops below 0.9?',
      reality: 'Full transparency is neither possible nor always wanted: hiding a slow remote call behind a local-looking method invites exactly the fallacies above.'
    },
    E: [
      ['What it is', 'Autonomous nodes, one coherent system.', 'Messages, no global clock.', 'Middleware layer', 'Nodes', 'Coherent service', 'Goals.'],
      ['Goals & transparency', 'Sharing, transparency, openness, scale.', 'Seven forms.', 'Access … failure', 'Resources', 'Hidden details', 'Fallacies.'],
      ['Eight fallacies', 'False assumptions.', 'Where systems break.', 'Reliable, zero latency …', 'Assumptions', 'Failures', 'Availability.'],
      ['Availability', 'Series vs replicas.', 'Partial failure.', 'aⁿ vs 1 − (1 − a)ⁿ', 'a, n', 'A, downtime', 'Scaling.'],
      ['Scaling techniques', 'Hide latency, partition, replicate.', 'Size, geography, admin.', 'DNS zones, caches', 'Load', 'Scalable design', 'Architectures.'],
      ['Architectures', 'Layered, services, REST, pub–sub, P2P.', 'Organisation.', 'Client–server vs P2P', 'Components', 'Style', 'Done.']
    ],
    F: [
      { term: 'Distributed system', alias: ['distributed system', 'distributed systems', 'distributed computing', 'coherent system'], def: 'Autonomous computers, connected by a network and coordinating by messages, that appear to users as one coherent system.', purpose: 'Share resources, scale and survive failures.', how: 'Middleware hides distribution.', example: 'A web search engine on thousands of servers.', related: 'Middleware', deep: '<p>Consequences: concurrency, no global clock and independent failures.</p>' },
      { term: 'Distribution transparency', alias: ['transparency', 'access transparency', 'location transparency', 'migration transparency', 'replication transparency', 'failure transparency', 'concurrency transparency', 'relocation transparency'], def: 'Hiding that processes and resources are physically distributed.', purpose: 'Make the system easy to use.', how: 'Naming, middleware, replication protocols.', example: 'A URL does not reveal which server answers (location).', related: 'Middleware', deep: '<p>Full failure transparency is impossible: you cannot tell a slow server from a dead one.</p>' },
      { term: 'Partial failure', alias: ['partial failure', 'independent failures', 'independent failure'], def: 'Some components fail while others keep working.', purpose: 'The core difficulty of distributed systems.', how: 'Timeouts, replication, retries.', example: 'A database replica crashes; others serve.', related: 'Availability', deep: '<p>A timeout cannot distinguish a crashed node, a slow node and a lost message.</p>' },
      { term: 'Eight fallacies', alias: ['fallacies', 'fallacies of distributed computing', 'eight fallacies', 'network is reliable', 'latency is zero'], def: 'False assumptions: reliable, secure, homogeneous network; fixed topology; zero latency; infinite bandwidth; zero transport cost; one administrator.', purpose: 'Checklist for design.', how: 'Ask what happens when each is false.', example: 'Retrying a lost reply charges twice.', related: 'Partial failure', deep: '<p>Each fallacy has a matching technique: retries and idempotence, encryption, caching, compression, service discovery.</p>' },
      { term: 'Scalability', alias: ['scalability', 'size scalability', 'geographical scalability', 'administrative scalability', 'scaling techniques', 'scale out'], def: 'Ability to grow in users and resources, geographic spread and administrative domains without losing performance.', purpose: 'Handle growth.', how: 'Hide latency, partition and distribute, replicate and cache.', example: 'DNS partitions the name space into zones.', related: 'Replication', deep: '<p>Replication creates consistency problems, which later topics address.</p>' },
      { term: 'Availability', alias: ['availability', 'nines', 'downtime', 'replication for availability', 'series availability'], def: 'Fraction of time a service is usable.', purpose: 'Quantify dependability.', how: 'Series aⁿ; replicas 1 − (1 − a)ⁿ.', example: 'Three 99 % replicas: 99.9999 %.', related: 'Replication', deep: '<p>99.9 % means about 8.8 hours of downtime a year; 99.999 % about 5 minutes.</p>' },
      { term: 'Architectural style', alias: ['architectural style', 'layered architecture', 'client-server', 'publish-subscribe', 'rest', 'peer-to-peer architecture', 'service-oriented'], def: 'How components and connectors are organised: layered, object/service based, resource based (REST), publish–subscribe, peer-to-peer.', purpose: 'Choose an organisation that fits.', how: 'Pick by coupling and scale.', example: 'REST: GET /orders/17.', related: 'Middleware', deep: '<p>Publish–subscribe decouples senders and receivers in space and, with storage, in time.</p>' }
    ],
    G: function () {
      const D = VCS.ds, s3 = D.availability(0.999, 3), r3 = D.availability(0.99, 3), q = D.atLeast(0.9, 5, 3);
      let n = 1; while (D.availability(0.99, n + 1).series >= 0.9) n++;
      return {
        intro: 'A checkout calls three services; each service can be replicated.',
        steps: [
          ['Chain of three 99.9 % services', `<div class="calc">0.999³ = ${s3.series} → downtime ${D.downtime(s3.series)} min/year</div>`],
          ['Three replicas of a 99 % service', `<div class="calc">1 − 0.01³ = ${r3.parallel}</div>`],
          ['Majority of 5 replicas at 90 %', `<div class="calc">P(≥ 3 of 5 up) = ${q}</div>`],
          ['Longest 99 % chain still ≥ 0.9', `<div class="calc">0.99<sup>${n}</sup> = ${D.availability(0.99, n).series} ≥ 0.9 but 0.99<sup>${n + 1}</sup> = ${D.availability(0.99, n + 1).series}</div>`]
        ],
        result: `<p>Needing all three services gives ${s3.series}; replicating a 99 % service three times gives ${r3.parallel}.</p>`,
        interpret: 'Dependencies multiply unavailability; replicas multiply the chance of all failing together, which is tiny if failures are independent.',
        tryit: ['Two 99 % replicas: availability?', '<div class="calc">1 − 0.01² = <span class="hl">0.9999</span></div>'],
        verify: { s3: s3.series, dt: D.downtime(s3.series), r3: r3.parallel, q, n }
      };
    },
    H: {
      tables: [
        { title: 'Transparency', head: ['Form', 'Hides'], rows: VCS.ds.TRANSPARENCY },
        { title: 'Architectural styles', head: ['Style', 'Idea', 'Example'], rows: VCS.ds.ARCH },
        { title: 'Parallel vs distributed', head: ['', 'Parallel', 'Distributed'], rows: [['Goal', 'Speed up one computation', 'Share resources, availability, scale'], ['Coupling', 'Tight, often shared memory', 'Loose, messages only'], ['Clock', 'Often common', 'No global clock'], ['Failure', 'Whole job fails', 'Partial failure']] }
      ],
      choose: { options: ['Replicate', 'Partition', 'Hide latency (async)'], questions: [['One server cannot hold all user records', [1, 3, 0], [0, 1, 0], 'Split the data.'], ['Reads fail when one server crashes', [3, 0, 1], [1, 0, 0], 'Copies survive failures.'], ['Users in another continent wait for each form field check', [1, 0, 3], [0, 0, 1], 'Do checks locally or asynchronously.']] }
    },
    I: {
      adv: [['Resource sharing', 'Data, devices, compute.'], ['Availability', 'Replicas survive failures.'], ['Scalability', 'Add machines.'], ['Geographic reach', 'Serve users nearby.']],
      dis: [['Partial failure', 'Hard to detect and handle.'], ['No global clock', 'Ordering is hard.'], ['Security', 'More attack surface.'], ['Complexity', 'Hard to test and debug.']],
      lim: [['Full transparency impossible', 'Failures and latency leak.'], ['Consistency vs availability', 'CAP.'], ['Correlated failures', 'Break independence.']],
      apps: [['Web services', ''], ['Cloud storage', ''], ['Online banking', ''], ['Content delivery', '']]
    },
    J: {
      defs: [['Distributed system', `Autonomous computers that ${kw('appear as one coherent system')} and coordinate by ${kw('messages')}.`], ['Partial failure', `${kw('Some components fail')} while others continue.`], ['Middleware', `A ${kw('software layer')} that hides distribution from applications.`]],
      two: [['Name four forms of transparency.', '<p>Access, location, migration, replication (also relocation, concurrency, failure).</p>'], ['Why is there no global clock?', `<p>Each node has its own ${kw('clock that drifts')}, and messages take unknown time.</p>`], ['Parallel vs distributed?', '<p>Speed on tightly coupled processors vs sharing and availability on loosely coupled nodes.</p>']],
      five: [['List the eight fallacies and a remedy for two.', '<p>Reliable network → retries with idempotence; zero latency → asynchronous calls and caching.</p>'], ['Explain three scaling techniques.', '<p>Hide latency, partition and distribute, replicate and cache.</p>']],
      ten: [['Define a distributed system, its goals and challenges, and explain how replication affects availability with calculations.', '<p>Full answer.</p>']],
      numerical: [['Series of three 99.9 % services?', '<div class="calc">0.999³ = <span class="hl">0.997</span></div>'], ['Three 99 % replicas?', '<div class="calc"><span class="hl">0.999999</span></div>'], ['Downtime at 99.9 %?', '<div class="calc">0.001 × 525 600 = <span class="hl">525.6 min</span></div>']],
      marks: '<ul class="mb-0"><li>Definition and consequences: 2.</li><li>Goals, transparency, fallacies: 4.</li><li>Availability calculation: 4.</li></ul>',
      keywords: ['distributed system', 'middleware', 'message passing', 'no global clock', 'partial failure', 'resource sharing', 'transparency', 'openness', 'scalability', 'eight fallacies', 'availability', 'replication', 'partitioning', 'hiding latency', 'layered', 'REST', 'publish–subscribe', 'peer-to-peer']
    },
    K: [
      { t: 'num', q: 'Availability of a chain of three services, each 99.9 % (4 decimals)?', a: 0.997, tol: 0.0005, why: '0.999³.' },
      { t: 'num', q: 'Availability of three independent 99 % replicas where one is enough (6 decimals)?', a: 0.999999, tol: 0.0000005, why: '1 − 0.01³.' },
      { t: 'mcq', q: 'A user opens a file without knowing which server holds it. Which transparency?', o: ['Location', 'Concurrency', 'Failure', 'Replication'], a: 0, why: 'Where it is is hidden.', no: [null, 'That hides sharing.', 'That hides crashes.', 'That hides copies.'] },
      { t: 'tf', q: 'True or false: “latency is zero” is one of the eight fallacies.', a: true, why: 'It is.' },
      { t: 'tf', q: 'True or false: a timeout lets a client tell a crashed server from a slow one.', a: false, why: 'Both look the same.' },
      { t: 'fill', q: 'A failure of some components while others keep running is called a ____ failure.', a: ['partial'], why: 'Defining property.' },
      { t: 'match', q: 'Match the scaling technique to the example.', o: [['Partition', 'DNS zones'], ['Replicate', 'CDN copies of a video'], ['Hide latency', 'Asynchronous form validation'], ['Cache', 'Browser keeps a page']], why: 'Scaling techniques.' },
      { t: 'scn', q: 'A checkout needs four services, each 99 % available. The best way to raise availability is…', o: ['Replicate each service', 'Add a fifth service', 'Use a faster network', 'Combine all logs'], a: 0, why: 'Each link becomes 1 − 0.01ⁿ.', no: [null, 'Lowers it.', 'Does not fix crashes.', 'Irrelevant.'] },
      { t: 'order', q: 'Order the layers from top to bottom.', o: ['Distributed application', 'Middleware', 'Local operating system', 'Network'], why: 'Middleware sits between apps and OS.' },
      { t: 'mcq', q: 'Which style decouples senders from receivers through event subscriptions?', o: ['Publish–subscribe', 'Layered', 'Client–server', 'Shared memory'], a: 0, why: 'Events matched to subscriptions.', no: [null, 'Calls go down layers.', 'Direct requests.', 'Not distributed messaging.'] }
    ],
    L: { scenario: 'Explain what a distributed system is and why replication matters.', model: '<p>“A <b>distributed system</b> is a set of autonomous computers that coordinate only by <b>messages</b> and appear to users as <b>one coherent system</b>. Because there is no shared memory, there is <b>no global clock</b> and components <b>fail independently</b>, so failures are <b>partial</b>. Goals are sharing, <b>transparency</b> (access, location, migration, replication, concurrency, failure), openness and <b>scalability</b>, reached by hiding latency, partitioning and replication. The <b>eight fallacies</b>, such as assuming the network is reliable or latency is zero, are where designs break. Availability multiplies along dependencies: three 99.9 % services in a chain give 0.999³ ≈ 0.997. Replicas multiply the chance of all failing: three 99 % replicas give 1 − 0.01³ = 0.999999.”</p>', checklist: ['Definition', 'Three consequences', 'Transparency', 'Fallacies', 'Scaling', 'Availability maths'] },
    M: {
      myths: [['A distributed system is just a parallel computer.', 'Different goals and coupling.', ''], ['More machines always means more availability.', 'Only if they are replicas, not a chain.', ''], ['Full transparency is the goal.', 'Some distribution must show.', ''], ['Retrying is always safe.', 'Only for idempotent operations.', ''], ['Clocks on all nodes agree.', 'They drift.', '']],
      sheet: { def: 'Autonomous nodes appearing as one system, coordinating by messages.', flow: 'Goals → transparency → fallacies → availability → scaling → architecture', points: ['No global clock; partial failure.', 'Seven transparencies.', 'Eight fallacies.', 'Series aⁿ; replicas 1 − (1 − a)ⁿ.', 'Hide latency, partition, replicate.', 'Layered, services, REST, pub–sub, P2P.'], keywords: ['transparency', 'fallacies', 'availability', 'middleware'], formula: 'A = 1 − (1 − a)ⁿ' }
    }
  });
})();
