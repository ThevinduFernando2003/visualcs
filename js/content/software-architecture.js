/* VisualCS content — software architecture: patterns (layered, MVC, client–server, pipe-and-filter, repository, microservices/SOA), request latency, availability in series and with replicas, independent scaling, and coupling metrics with cycle detection (sections A–M). Simulation: js/viz/software-architecture.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  /* Services of the e-ticket back end: work ms per request, availability, capacity (req/s per instance), memory GB per instance. */
  const SVC = [
    { id: 'gateway', name: 'API gateway', ms: 2, a: 0.999, cap: 1000, mem: 0.25 },
    { id: 'auth', name: 'Auth', ms: 5, a: 0.999, cap: 400, mem: 0.25 },
    { id: 'ticket', name: 'Ticket', ms: 20, a: 0.998, cap: 200, mem: 0.5 },
    { id: 'payment', name: 'Payment', ms: 40, a: 0.997, cap: 50, mem: 0.5 },
    { id: 'db', name: 'Database', ms: 8, a: 0.9995, cap: 800, mem: 4 }
  ];
  const CALLS = [['gateway', 'auth'], ['gateway', 'ticket'], ['ticket', 'payment'], ['ticket', 'db']];
  const HOP = 3, INPROC = 0.05;
  const by = id => SVC.find(s => s.id === id);
  /** Latency of one purchase: work + hops. In a monolith only the DB call crosses the network. */
  function latency(style) {
    const work = SVC.reduce((s, x) => s + x.ms, 0);
    const hops = CALLS.map(([a, b]) => (style === 'micro' || b === 'db' ? HOP : INPROC));
    return { work, hops, total: +(work + hops.reduce((s, h) => s + h, 0)).toFixed(2) };
  }
  /** Availability: services in series multiply; r replicas of a service give 1 − (1 − a)^r. */
  function availability(style, r = 1) {
    const rep = a => 1 - Math.pow(1 - a, r);
    if (style === 'mono') { const app = 0.998; return { parts: [['monolith', rep(app)], ['Database', by('db').a]], A: rep(app) * by('db').a }; }
    const parts = SVC.map(s => [s.name, s.id === 'db' ? s.a : rep(s.a)]);
    return { parts, A: parts.reduce((p, x) => p * x[1], 1) };
  }
  const downtime = A => (1 - A) * 30 * 24 * 60; // minutes per 30-day month
  /** Instances and memory needed for a load (req/s). Monolith: one instance handles all modules, capacity 1/Σ(1/c). */
  function scaling(load) {
    const app = SVC.filter(s => s.id !== 'db');
    const monoCap = 1 / app.reduce((s, x) => s + 1 / x.cap, 0), monoN = Math.ceil(load / monoCap);
    const micro = app.map(s => ({ ...s, n: Math.ceil(load / s.cap) }));
    return { monoCap: +monoCap.toFixed(1), monoN, monoMem: monoN * 2, micro, microMem: micro.reduce((s, x) => s + x.n * x.mem, 0) };
  }
  /* Module dependency graph with layers (0 = top). Repository → UI is a layering violation that creates a cycle. */
  const MODS = [['UI', 0], ['Controllers', 1], ['TicketService', 2], ['PaymentService', 2], ['Repository', 3], ['Utils', 3]];
  const DEPS = [['UI', 'Controllers'], ['Controllers', 'TicketService'], ['Controllers', 'PaymentService'], ['TicketService', 'Repository'], ['PaymentService', 'Repository'], ['TicketService', 'Utils'], ['PaymentService', 'Utils'], ['Repository', 'UI']];
  function coupling(deps = DEPS) {
    const rows = MODS.map(([m, layer]) => { const ce = deps.filter(d => d[0] === m).length, ca = deps.filter(d => d[1] === m).length; return { m, layer, ca, ce, I: ca + ce ? +(ce / (ca + ce)).toFixed(2) : 0 }; });
    const viol = deps.filter(([a, b]) => MODS.find(x => x[0] === a)[1] > MODS.find(x => x[0] === b)[1]);
    // cycle detection (DFS)
    const adj = Object.fromEntries(MODS.map(([m]) => [m, deps.filter(d => d[0] === m).map(d => d[1])])), color = {}, stack = []; let cycle = null;
    (function dfs(list) { for (const u of list) { if (cycle) return; if (color[u] === 1) { cycle = stack.slice(stack.indexOf(u)).concat(u); return; } if (color[u] === 2) continue; color[u] = 1; stack.push(u); dfs(adj[u]); stack.pop(); color[u] = 2; } })(MODS.map(m => m[0]));
    return { rows, viol, cycle };
  }
  VCS.arch = { SVC, CALLS, HOP, latency, availability, downtime, scaling, MODS, DEPS, coupling };

  VCS.defineTopic('software-architecture', {
    tagline: 'Architecture is the set of big decisions that are expensive to change: how a system splits into components and how they communicate. Compare <b>layered</b>, <b>MVC</b>, <b>client–server</b>, <b>pipe-and-filter</b> and <b>microservices</b> with real numbers — <b>latency</b>, <b>availability</b>, <b>scaling cost</b> — and measure <b>coupling</b> to catch a layering violation.',
    A: {
      what: 'Architectural design identifies the main structural components of a system and the relationships between them. Decisions are driven by non-functional requirements: performance (localise critical operations, few large components), security (layered, critical assets in inner layers), safety (isolate safety-critical parts), availability (redundancy) and maintainability (fine-grained, loosely coupled components). Architectural patterns are reusable solutions: layered (each layer uses only the one below), repository (components share a central data store), client–server (services on servers, accessed over a network), pipe-and-filter (data flows through transformations), Model–View–Controller (separate data, presentation and interaction), and service-oriented / microservices (independently deployable services communicating over the network). Architectures are documented with several views — logical, process, development and physical (the 4+1 model) — and evaluated against quality attributes. Coupling metrics (afferent Ca, efferent Ce, instability I = Ce/(Ca+Ce)) and dependency cycles reveal designs that are hard to change.',
      why: 'The architecture fixes what the system can achieve: you cannot add 99.99% availability or independent scaling late without redesign. Every quality trade-off — latency vs modularity, consistency vs availability, simplicity vs scalability — is decided here.',
      problem: 'Choose a component structure and communication style that meets the quality requirements and stays changeable.',
      where: 'Every non-trivial system: web back ends (layered or microservices), compilers (pipe-and-filter), IDEs (repository), UI frameworks (MVC), enterprise integration (SOA, web services).',
      happens: 'Quality requirements → candidate patterns → component and connector design → evaluate (latency, availability, cost, coupling) → document views → iterate.',
      model: '<b>City planning:</b> zoning (layers), a central market (repository), shops serving customers (client–server), a factory assembly line (pipe-and-filter), and many small independent shops vs one department store (microservices vs monolith). The plan decides how the city can grow.',
      outcomes: ['Describe the main architectural patterns.', 'Relate patterns to non-functional requirements.', 'Compute request latency for a call path.', 'Compute availability in series and with replicas.', 'Compare scaling cost of a monolith and microservices.', 'Compute coupling metrics and find cycles.']
    },
    B: {
      title: 'Monolith or microservices for the e-ticket back end?',
      story: 'A purchase passes through the gateway, authentication, the ticket service, the payment service and the database: 75 ms of real work. As a monolith, only the database call crosses the network, so latency is about 78 ms; as microservices every call is a network hop and latency rises to 87 ms. Availability multiplies in series — five services each at 99.5–99.95% give about 99.25%, roughly 5.4 hours of downtime a month — but two replicas of each service push it to about 99.95%. Scaling is where microservices win: payment handles 50 requests/s per instance while the gateway handles 1,000, so at 400 requests/s the monolith needs 12 copies of everything (24 GB), whereas microservices add 8 payment instances and only one gateway. Meanwhile a module diagram shows Repository calling UI to display an error: a layering violation that creates a dependency cycle, found by the coupling analysis.',
      life: [['🏙️', 'City zoning and districts', 'Architecture.'], ['🏬', 'Department store vs many shops', 'Monolith vs microservices.'], ['🏭', 'Assembly line', 'Pipe-and-filter.'], ['📚', 'Shared library catalogue', 'Repository.'], ['🍔', 'Restaurant: waiter, kitchen, pantry', 'Layers.']],
      tech: [['Layered', 'Strict downward use', ''], ['MVC', 'Model/View/Controller', ''], ['Client–server', 'Network services', ''], ['Pipe-and-filter', 'Data transformations', ''], ['Microservices', 'Independently deployable', '']],
      map: [['Zones', 'Layers', ''], ['Many shops', 'Microservices', ''], ['Assembly line', 'Pipe-and-filter', ''], ['Roads', 'Connectors', '']],
      reality: 'Many successful systems start as a modular monolith and extract services only where independent scaling or deployment is needed; microservices add network latency, partial failures and operational cost.'
    },
    C: {
      intro: 'Trade-offs in numbers.',
      math: `<div class="formula">latency = Σ work + Σ hops &nbsp;&nbsp; A<sub>series</sub> = Π aᵢ &nbsp;&nbsp; A<sub>r replicas</sub> = 1 − (1 − a)ʳ &nbsp;&nbsp; instances = ⌈load ÷ capacity⌉</div>
        <div class="formula" style="font-size:1rem">instability I = Ce ÷ (Ca + Ce) &nbsp;&nbsp; (Ca = incoming dependencies, Ce = outgoing) &nbsp;&nbsp; layering rule: depend only downwards</div>`,
      diagram: {
        w: 1100, h: 200, title: 'From quality requirements to an architecture', desc: 'Non-functional requirements select patterns; components and connectors are designed and evaluated; views document the result.',
        nodes: [['q', 10, 70, 170, 60, 'Quality requirements', 'perf, avail, security', 'slate'], ['p', 220, 70, 170, 60, 'Patterns', 'layered, MVC, services', 'blue'], ['c', 430, 70, 190, 60, 'Components & connectors', 'calls, messages', 'purple'], ['e', 660, 10, 200, 56, 'Evaluate', 'latency, availability, cost', 'amber'], ['m', 660, 130, 200, 56, 'Coupling metrics', 'Ca, Ce, I, cycles', 'amber'], ['v', 900, 70, 180, 60, '4+1 views', 'logical, process, dev, physical', 'green']],
        edges: [['q', 'p', ''], ['p', 'c', ''], ['c', 'e', ''], ['c', 'm', ''], ['e', 'v', ''], ['m', 'v', ''], ['e', 'p', 'iterate']]
      },
      legend: [['blue', 'Patterns'], ['purple', 'Design'], ['amber', 'Evaluation'], ['green', 'Documentation']]
    },
    D: {
      intro: 'See the classic patterns, then send one ticket purchase through a layered monolith and through microservices and compare latency; compute availability in series and with the replica count you choose; scale both designs to a load you pick and compare instances and memory; and analyse the module dependency graph for coupling and the cycle caused by a layering violation.',
      whatif: 'Set replicas to 1: microservices are less available than the monolith (more parts in series). Raise the load: the monolith must copy every module to scale the slowest one.',
      reality: 'Latency, availability, instance counts, coupling and cycles are computed from the service and module tables.'
    },
    E: [
      ['Patterns', 'Layered, MVC, client–server, pipe-and-filter, repository, services.', 'Reusable structures.', 'Architectural style', 'Requirements', 'Candidates', 'Evaluate.'],
      ['Latency', 'Work plus network hops along the call path.', 'Performance.', 'Call path', 'Design', 'ms per request', 'Availability.'],
      ['Availability', 'Series multiply; replicas add redundancy.', 'Reliability.', 'Redundancy', 'Service availabilities', 'System availability', 'Cost.'],
      ['Scaling', 'Instances per load; monolith copies everything.', 'Cost and elasticity.', 'Horizontal scaling', 'Load', 'Instances, memory', 'Structure.'],
      ['Coupling', 'Ca, Ce, instability; layering violations; cycles.', 'Maintainability.', 'Dependency analysis', 'Module graph', 'Metrics, cycles', 'Decide.'],
      ['Decide and document', 'Pick trade-off; 4+1 views.', 'Communicate.', 'Architecture views', 'Evaluation', 'Architecture', 'Build.']
    ],
    F: [
      { term: 'Layered architecture', alias: ['layered architecture', 'layers', 'n-tier', 'three-tier', 'presentation layer'], def: 'Components organised in layers; each uses only the layer below.', purpose: 'Separation of concerns, security.', how: 'UI → business → data.', example: 'Controllers → services → repository.', related: 'MVC', deep: '<p>Strict layering adds latency; relaxed layering allows skipping.</p>' },
      { term: 'Model–View–Controller', alias: ['mvc', 'model view controller', 'model-view-controller'], def: 'Separates data (model), presentation (view) and input handling (controller).', purpose: 'Multiple views, testability.', how: 'Controller updates model; views observe it.', example: 'Web frameworks.', related: 'Observer pattern', deep: '<p>Variants: MVP, MVVM.</p>' },
      { term: 'Client–server', alias: ['client server', 'client-server'], def: 'Services provided by servers, used by clients over a network.', purpose: 'Distribution, sharing.', how: 'Requests and responses.', example: 'Mobile app and API.', related: 'HTTP', deep: '<p>Thin vs fat clients.</p>' },
      { term: 'Pipe-and-filter', alias: ['pipe and filter', 'pipeline', 'filter', 'batch processing'], def: 'Data flows through independent transformation steps.', purpose: 'Reuse, streaming.', how: 'Each filter reads, transforms, writes.', example: 'Compilers, Unix pipes, ETL.', related: 'Streams', deep: '<p>Poor for interactive systems.</p>' },
      { term: 'Microservices / SOA', alias: ['microservices', 'soa', 'service oriented architecture', 'web services', 'service'], def: 'Independently deployable services communicating over the network.', purpose: 'Independent scaling and deployment.', how: 'Each service owns its data; APIs between.', example: 'Payment service scales alone.', related: 'Containers', deep: '<p>Costs: network latency, partial failure, distributed data.</p>' },
      { term: 'Repository pattern', alias: ['repository', 'shared data', 'blackboard'], def: 'Components share a central data store.', purpose: 'Large shared data.', how: 'All read/write the repository.', example: 'IDE with shared model.', related: 'Database', deep: '<p>Single point of failure; schema changes ripple.</p>' },
      { term: 'Coupling and instability', alias: ['coupling', 'cohesion', 'afferent coupling', 'efferent coupling', 'instability', 'dependency cycle'], def: 'How strongly modules depend on each other; I = Ce/(Ca + Ce).', purpose: 'Maintainability.', how: 'Count dependencies; find cycles.', example: 'Repository → UI cycle.', related: 'Layering', deep: '<p>Stable modules (low I) should be abstract; depend in the direction of stability.</p>' }
    ],
    G: function () {
      const Ar = VCS.arch, Lm = Ar.latency('mono'), Lu = Ar.latency('micro'), Am = Ar.availability('mono'), Au = Ar.availability('micro'), Au2 = Ar.availability('micro', 2), S = Ar.scaling(400), Cp = Ar.coupling();
      const pc = x => (x * 100).toFixed(3) + '%';
      return {
        intro: 'E-ticket back end: gateway, auth, ticket, payment, database.',
        steps: [
          ['Latency', `<div class="calc">work = ${Ar.SVC.map(s => s.ms).join(' + ')} = ${Lm.work} ms\nmonolith: + ${Lm.hops.join(' + ')} = ${Lm.total} ms\nmicroservices: + ${Lu.hops.join(' + ')} = ${Lu.total} ms</div>`],
          ['Availability in series', `<div class="calc">monolith ${Am.parts.map(p => p[1]).join(' × ')} = ${pc(Am.A)} (${Ar.downtime(Am.A).toFixed(0)} min/month)\nmicroservices ${Au.parts.map(p => p[1]).join(' × ')} = ${pc(Au.A)} (${Ar.downtime(Au.A).toFixed(0)} min/month)</div>`],
          ['Two replicas each', `<div class="calc">1 − (1 − a)² per service → ${pc(Au2.A)} (${Ar.downtime(Au2.A).toFixed(1)} min/month)</div>`],
          ['Scaling to 400 req/s', `<div class="calc">monolith capacity 1/Σ(1/c) = ${S.monoCap} req/s → ${S.monoN} instances × 2 GB = ${S.monoMem} GB\nmicroservices: ${S.micro.map(s => `${s.name} ${s.n}×${s.mem}`).join(', ')} = ${S.microMem} GB</div>`],
          ['Coupling', `<div class="calc">${Cp.rows.map(r => `${r.m}: Ca ${r.ca}, Ce ${r.ce}, I ${r.I}`).join('\n')}\nviolation: ${Cp.viol.map(v => v.join(' → ')).join(', ')}\ncycle: ${Cp.cycle.join(' → ')}</div>`]
        ],
        result: `<p>Microservices cost ${(Lu.total - Lm.total).toFixed(1)} ms extra latency and lower availability without replicas (${pc(Au.A)} vs ${pc(Am.A)}), but scale at ${S.microMem} GB instead of ${S.monoMem} GB at 400 req/s. Removing Repository → UI breaks the cycle.</p>`,
        interpret: 'There is no best architecture — only the best trade-off for the quality requirements. Here independent scaling of the slow payment service is the strongest argument for services; latency and availability argue against.',
        tryit: ['Three services at 99.9% each in series?', '<div class="calc">0.999³ = <span class="hl">99.70%</span></div>']
      };
    },
    H: {
      tables: [
        { title: 'Patterns and the qualities they favour', head: ['Pattern', 'Good for', 'Weak at'], rows: [['Layered', 'Maintainability, security', 'Performance (many layers)'], ['MVC', 'Multiple views, UI testing', 'Complexity for simple UIs'], ['Client–server', 'Distribution, sharing', 'Server is a bottleneck/failure point'], ['Pipe-and-filter', 'Batch/stream processing, reuse', 'Interactive systems'], ['Repository', 'Large shared data', 'Single point of failure'], ['Microservices', 'Independent scaling/deployment', 'Latency, operations, consistency']] },
        { title: 'Monolith vs microservices (this example)', head: ['', 'Monolith', 'Microservices'], rows: [['Latency', 'Lower', 'Higher (network hops)'], ['Availability (no replicas)', 'Higher', 'Lower (more parts in series)'], ['Scaling', 'Copy everything', 'Scale each service'], ['Deployment', 'All at once', 'Independently'], ['Operations', 'Simple', 'Complex (monitoring, tracing)']] }
      ],
      choose: { options: ['Layered monolith', 'Microservices', 'Pipe-and-filter'], questions: [['Small team, simple CRUD app, low load', [3, 0, 0], [1, 0, 0], 'Simplicity wins.'], ['One component needs 20× the capacity of others; many teams', [0, 3, 0], [0, 1, 0], 'Independent scaling.'], ['Nightly data transformation job', [0, 0, 3], [0, 0, 1], 'Pipeline.']] }
    },
    I: {
      adv: [['Explicit trade-offs', 'Quality-driven design.'], ['Reuse of patterns', 'Known solutions.'], ['Communication', 'Shared vocabulary and views.'], ['Changeability', 'Loose coupling.']],
      dis: [['Hard to change later', 'Big decisions.'], ['Over-engineering', 'Microservices too early.'], ['Documentation drift', 'Views go stale.']],
      lim: [['Models are simplified', 'Real latency varies.'], ['Availability assumes independence', 'Correlated failures.'], ['Metrics are proxies', 'Not design quality itself.']],
      apps: [['Web back ends', ''], ['Compilers', ''], ['Enterprise integration', ''], ['Cloud-native systems', '']]
    },
    J: {
      defs: [['Software architecture', `The ${kw('components')}, their ${kw('relationships')} and the principles guiding them.`], ['Microservices', `${kw('Independently deployable')} services communicating over a ${kw('network')}.`], ['Instability', `I = ${kw('Ce ÷ (Ca + Ce)')}.`]],
      two: [['Why do NFRs drive architecture?', `<p>Qualities like ${kw('performance, availability, security')} depend on structure, not single features.</p>`], ['Name four architectural patterns.', `<p>${kw('Layered, MVC, client–server, pipe-and-filter')} (also repository, microservices).</p>`], ['Why do replicas raise availability?', `<p>System fails only if ${kw('all replicas')} fail: 1 − (1 − a)ʳ.</p>`]],
      five: [['Compare a layered monolith with microservices for an online booking system.', '<p>Latency, availability, scaling, deployment, operations.</p>'], ['Explain how web services support a travel-booking system with a diagram.', '<p>Booking app calls airline, hotel and payment services via APIs/gateway.</p>']],
      ten: [['Design the architecture of a national ticketing platform: choose patterns, justify them against non-functional requirements, draw component and deployment views, and compute availability and scaling for given figures.', '<p>Patterns + justification + views + calculations.</p>']],
      numerical: [['Four services at 99.9% in series?', '<div class="calc">0.999⁴ = <span class="hl">99.60%</span></div>'], ['A service at 99% with 3 replicas?', '<div class="calc">1 − 0.01³ = <span class="hl">99.9999%</span></div>']],
      marks: '<ul class="mb-0"><li>Pattern choice + justification: 4.</li><li>Diagram: 3.</li><li>Calculations: 3.</li></ul>',
      keywords: ['architecture', 'layered', 'MVC', 'client-server', 'pipe-and-filter', 'microservices', 'availability', 'latency', 'coupling', 'scalability']
    },
    K: [
      { t: 'mcq', q: 'Which pattern best suits a compiler’s phases?', o: ['MVC', 'Pipe-and-filter', 'Repository', 'Client–server'], a: 1, why: 'Data flows through stages.', no: ['UI pattern.', null, 'Possible but not the main flow.', 'No.'] },
      { t: 'num', q: 'Two services at 99% availability in series: system availability (%)?', a: 98.01, tol: 0.01, why: '0.99².' },
      { t: 'num', q: 'One service at 99% with 2 replicas: availability (%)?', a: 99.99, tol: 0.001, why: '1 − 0.01².' },
      { t: 'tf', q: 'True or false: splitting a monolith into microservices always reduces latency.', a: false, why: 'Network hops add latency.' },
      { t: 'mcq', q: 'In a strict layered architecture, a layer may call…', o: ['Any layer', 'Only the layer directly below', 'Only the layer above', 'Nothing'], a: 1, why: 'Downwards only.', no: ['No.', null, 'Violation.', 'No.'] },
      { t: 'num', q: 'A module has Ca = 3 and Ce = 1. Instability I?', a: 0.25, tol: 0.001, why: '1/(3+1).' },
      { t: 'fill', q: 'Separating data, presentation and input handling is the ____ pattern.', a: ['MVC', 'model view controller', 'model-view-controller'], why: 'MVC.' },
      { t: 'scn', q: 'Payment needs 8 instances at peak, other components 1. Best choice?', o: ['Monolith with 8 copies', 'Extract payment as a separately scaled service', 'Bigger database', 'Remove payment'], a: 1, why: 'Independent scaling.', no: ['Wastes memory.', null, 'Not the bottleneck.', 'No.'] },
      { t: 'order', q: 'Order the architectural design steps.', o: ['Identify quality requirements', 'Choose candidate patterns', 'Design components and connectors', 'Evaluate trade-offs', 'Document views'], why: 'Process.' },
      { t: 'match', q: 'Match pattern to example.', o: [['Repository', 'IDE shared model'], ['Client–server', 'Mobile app + API'], ['Pipe-and-filter', 'Unix pipeline'], ['Layered', 'UI → service → data']], why: 'Patterns.' },
      { t: 'tf', q: 'True or false: a dependency cycle between modules makes them harder to change and test independently.', a: true, why: 'They must change together.' }
    ],
    L: { scenario: 'Your team argues about moving to microservices. Explain how you would decide.', model: '<p>“Architecture follows <b>quality requirements</b>. I’d compare designs with numbers: <b>latency</b> adds a network hop per call; <b>availability</b> multiplies in series, so more services need <b>replicas</b>; <b>scaling</b> favours services when one component (payment) needs far more capacity; and <b>operations</b> get harder. I’d also check <b>coupling</b> — cycles and layering violations — because a tangled monolith becomes tangled services. Often a <b>modular monolith</b> first, extracting services where scaling or deployment demands it.”</p>', checklist: ['Quality requirements', 'Latency', 'Availability + replicas', 'Scaling', 'Coupling/cycles', 'Trade-off', 'Modular monolith'] },
    M: {
      myths: [['Microservices are always better.', 'They trade simplicity and latency for independent scaling.', ''], ['More services means more availability.', 'Without replicas, series availability drops.', ''], ['Architecture can be fixed later.', 'Big decisions are expensive to change.', ''], ['Layers are only about folders.', 'They are dependency rules.', ''], ['One diagram documents an architecture.', 'Several views are needed.', '']],
      sheet: { def: 'Components, connectors and the trade-offs that shape a system.', flow: 'quality reqs → patterns → components → evaluate (latency, availability, cost, coupling) → views', points: ['Layered, MVC, client–server, pipe-filter, repository, services.', 'Latency = work + hops.', 'Series availability multiplies.', 'Replicas: 1 − (1 − a)ʳ.', 'I = Ce/(Ca + Ce); avoid cycles.'], keywords: ['pattern', 'latency', 'availability', 'scaling', 'coupling'], formula: 'A = Π aᵢ;  A_r = 1 − (1 − a)ʳ' }
    }
  });
})();
