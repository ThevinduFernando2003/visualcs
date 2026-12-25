/* VisualCS content — inter-AS routing with BGP: autonomous systems, eBGP/iBGP and speaker nodes, path-vector advertisements with AS-path loop prevention, route selection by local preference (customer > peer > provider) then AS-path length, why BGP ignores true network state and may pick a slower path, export policy, and how ISPs use MPLS label switching and VPLS for enterprise WANs (sections A–M). Simulation: js/viz/bgp-inter-as-routing.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('bgp-inter-as-routing', {
    tagline: 'Between <b>autonomous systems</b>, <b>BGP</b> advertises whole <b>AS paths</b>, not costs. Each AS picks routes by <b>policy</b>: local preference (customer > peer > provider), then the shortest AS path. Business relationships come first and measured delay is not used, so BGP may pick a slower path.',
    A: {
      what: '<p>The Internet is a network of <b>autonomous systems</b> (ASes): ISPs, large enterprises and content networks, each with its own interior routing and an AS number. <b>Inter-AS routing</b> differs from intra-AS routing in three ways:</p><ul><li><b>Policy over performance:</b> an AS decides which traffic it is willing to carry and which neighbour it prefers, for commercial reasons.</li><li><b>Scale:</b> about a million prefixes are carried.</li><li><b>Trust:</b> neighbours are independent organisations.</li></ul><p><b>BGP-4</b> is a <b>path-vector</b> protocol run over TCP (port 179):</p><ul><li><b>eBGP</b> sessions connect border routers of different ASes; <b>iBGP</b> distributes the learned routes inside an AS.</li><li>Each advertisement carries a prefix with attributes, mainly <b>AS-PATH</b> (the list of ASes traversed), NEXT-HOP and LOCAL-PREF.</li><li>A router rejects any route whose AS-PATH already contains its own AS, which is simple <b>loop prevention</b>.</li><li>A <b>BGP speaker</b> is the router that talks BGP for its AS. Using a few speakers keeps sessions manageable and gives a single policy point.</li></ul><p><b>Route selection</b>, simplified:</p><ol><li>Highest LOCAL-PREF, usually set by relationship: routes from <b>customers</b> (who pay you) 300 > <b>peers</b> (free exchange) 200 > <b>providers</b> (whom you pay) 100.</li><li>Shortest AS-PATH.</li><li>Lowest MED.</li><li>eBGP over iBGP.</li><li>Lowest IGP cost to the next hop.</li><li>Lowest router ID as a tie-break.</li></ol><p><b>Export policy</b> (valley-free): routes learned from peers or providers are exported only to customers.</p><p>BGP therefore does <b>not</b> track real congestion or delay. AS-path length counts ASes, not links or milliseconds, and local preference can override even that. In the example, AS1 reaches AS5 by AS1→AS3→AS5 (peer, 2 AS hops, 35 ms) although AS1→AS3→AS2→AS4→AS5 would take 30 ms, and the provider path through AS2 is avoided because it costs money. BGP also converges slowly (MRAI timers, path exploration), and announcements can be <b>hijacked</b>; RPKI origin validation mitigates that.</p><p><b>MPLS</b> lets ISPs forward packets by short <b>labels</b> along pre-set label-switched paths. This gives traffic engineering, fast reroute and VPNs: <b>L3VPN</b> carries routed enterprise sites, and <b>VPLS</b> makes many sites look like one Ethernet LAN. Enterprises buy these instead of building their own WANs.</p>',
      why: 'BGP is what glues the Internet together; its policy-first design explains outages, route leaks, odd paths and how ISPs sell WAN services.',
      problem: 'Exchange reachability among independent networks with their own business policies, at global scale, without loops.',
      where: 'ISPs, IXPs, cloud and CDN edges, multi-homed enterprises, MPLS VPN services.',
      happens: 'Speaker learns routes via eBGP → filter/import policy (LOCAL-PREF) → select best → iBGP inside → export per policy → MPLS carries traffic inside the ISP.',
      model: '<b>Choosing an airline route by contract:</b> a company prefers its partner airline (peer) over a paid ticket (provider) even if the paid flight is faster, and among partner routes it picks the one with fewer connections, not the shortest flying time.',
      outcomes: ['Contrast intra-AS and inter-AS routing.', 'Explain eBGP, iBGP and speakers.', 'Use AS-PATH for loop prevention.', 'Apply the selection order.', 'Explain why BGP ignores real network state.', 'Describe MPLS, L3VPN and VPLS.']
    },
    B: {
      title: 'Why traffic took the long way',
      story: 'Users of AS1 complained that a site in AS5 felt slow, although a monitoring tool showed a 30 ms route existed through AS3, AS2 and AS4. AS1’s routers instead used AS1→AS3→AS5 at 35 ms. This was not a fault. AS3 is a settlement-free peer, so its routes got local preference 200, and among peer routes the shortest AS path (two hops) won. The route through AS2, AS1’s paid provider, had preference 100 and was never chosen. The faster path also crossed two peers in a row, which export policy would normally never advertise. The engineers learned that BGP optimises contracts and AS-path length, not latency. To influence it they could set local preference themselves, prepend their AS to make paths look longer, or buy direct connectivity. Meanwhile the company’s branches were joined over the ISP’s MPLS network as a VPLS service, which needed no BGP on the company’s side.',
      life: [['✈️', 'Partner airline', 'Peer route.'], ['💳', 'Paid ticket', 'Provider route.'], ['🔁', 'Connections count', 'AS-path length.'], ['🛂', 'Passport stamps', 'AS-PATH loop check.'], ['🏷️', 'Baggage tag', 'MPLS label.']],
      tech: [['BGP-4', 'Internet routing', ''], ['RPKI', 'Origin validation', ''], ['MPLS', 'Label switching', ''], ['VPLS/L3VPN', 'Enterprise WAN', '']],
      map: [['Contract', 'Local preference', ''], ['Stops', 'AS-path length', ''], ['Stamps', 'AS-PATH', ''], ['Tag', 'Label', '']],
      reality: 'Route leaks and hijacks have repeatedly diverted large parts of Internet traffic for hours; RPKI and route filtering are steadily reducing them.'
    },
    C: {
      intro: 'Selection and loop prevention.',
      math: `<div class="formula">select: max LOCAL-PREF → min |AS-PATH| → min MED → eBGP > iBGP → min IGP cost → min router ID</div>
        <div class="formula">LOCAL-PREF by relationship: customer 300 · peer 200 · provider 100 · reject if own AS ∈ AS-PATH</div>
        <div class="formula">example AS1 → AS5: chosen AS1-AS3-AS5 (peer, 2 hops, 35 ms) · faster AS1-AS3-AS2-AS4-AS5 (30 ms) loses on length</div>`,
      diagram: {
        w: 1100, h: 220, title: 'AS relationships', desc: 'Provider, peer and customer links.',
        nodes: [['a1', 20, 80, 140, 60, 'AS1', 'source', 'blue'], ['a2', 300, 10, 140, 60, 'AS2', 'AS1’s provider', 'red'], ['a3', 300, 150, 140, 60, 'AS3', 'AS1’s peer', 'green'], ['a4', 620, 10, 140, 60, 'AS4', 'AS2’s customer', 'purple'], ['a5', 900, 80, 140, 60, 'AS5', 'destination', 'amber']],
        edges: [['a1', 'a2', 'provider'], ['a1', 'a3', 'peer'], ['a2', 'a3', 'peer'], ['a2', 'a4', 'customer'], ['a3', 'a5', 'customer'], ['a4', 'a5', 'peer']]
      },
      legend: [['green', 'Peer'], ['red', 'Provider'], ['purple', 'Customer']]
    },
    D: {
      intro: 'Watch advertisements for AS5’s prefix spread hop by hop with growing AS paths, see loops rejected, then rank AS1’s candidate routes by local preference and path length against their real latency. The slider changes AS1’s relationship with AS2 to see the choice flip.',
      whatif: 'If AS2 became AS1’s customer, which route would AS1 pick?',
      reality: 'Large networks tune BGP with communities and traffic-engineering tools on top of these basic rules.'
    },
    E: [
      ['Intra vs inter', 'Performance vs policy.', 'Two worlds.', 'IGP vs BGP', 'ASes', 'Roles', 'BGP.'],
      ['BGP sessions', 'eBGP, iBGP, speakers.', 'Exchange.', 'TCP 179', 'Neighbours', 'Routes', 'Paths.'],
      ['Path vector', 'AS-PATH, loop check.', 'Loop-free.', 'reject own AS', 'Adverts', 'Candidates', 'Select.'],
      ['Selection', 'LOCAL-PREF then length.', 'Policy.', 'peer beats provider', 'Candidates', 'Best', 'Why.'],
      ['Not network state', 'Ignores delay/load.', 'Explain odd paths.', '35 vs 30 ms', 'Policy', 'Path', 'MPLS.'],
      ['MPLS & VPLS', 'Labels, VPNs.', 'ISP services.', 'branches as one LAN', 'Sites', 'WAN', 'Done.']
    ],
    F: [
      { term: 'Autonomous system', alias: ['autonomous system', 'as', 'asn', 'as number'], def: 'A network under one administration with one routing policy.', purpose: 'Unit of inter-domain routing.', how: 'Identified by an ASN.', example: 'An ISP.', related: 'BGP', deep: '<p>32-bit ASNs since 2007.</p>' },
      { term: 'BGP', alias: ['bgp', 'border gateway protocol', 'ebgp', 'ibgp', 'path vector'], def: 'The path-vector protocol between ASes.', purpose: 'Policy-based global routing.', how: 'TCP sessions; UPDATE messages with attributes.', example: 'eBGP between ISPs.', related: 'AS-PATH', deep: '<p>iBGP needs full mesh or route reflectors.</p>' },
      { term: 'AS-PATH', alias: ['as-path', 'as path', 'path attribute', 'loop prevention'], def: 'Ordered list of ASes a route passed through.', purpose: 'Loop prevention and length metric.', how: 'Prepend own AS on export.', example: 'AS3 AS5.', related: 'BGP', deep: '<p>Prepending lengthens a path to discourage use.</p>' },
      { term: 'Local preference', alias: ['local preference', 'local-pref', 'customer peer provider', 'gao-rexford'], def: 'AS-internal preference for routes, usually by business relationship.', purpose: 'Express policy.', how: 'Higher wins first.', example: 'customer 300 > peer 200 > provider 100.', related: 'Export policy', deep: '<p>Valley-free rules guarantee stability.</p>' },
      { term: 'BGP speaker', alias: ['bgp speaker', 'speaker node', 'border router', 'route reflector'], def: 'A router that runs BGP sessions on behalf of its AS.', purpose: 'Central policy point.', how: 'eBGP outside, iBGP inside.', example: 'Two border routers.', related: 'BGP', deep: '<p>Route reflectors reduce iBGP meshes.</p>' },
      { term: 'MPLS', alias: ['mpls', 'label switching', 'lsp', 'traffic engineering'], def: 'Forwarding by short labels along label-switched paths.', purpose: 'Fast forwarding, TE, VPNs.', how: 'Label push/swap/pop.', example: 'ISP core.', related: 'VPLS', deep: '<p>RSVP-TE or segment routing set paths.</p>' },
      { term: 'VPLS / L3VPN', alias: ['vpls', 'l3vpn', 'mpls vpn', 'virtual private lan service'], def: 'MPLS services joining enterprise sites at layer 2 (VPLS) or layer 3 (L3VPN).', purpose: 'Enterprise WAN.', how: 'Pseudowires / VRFs.', example: 'Branches as one LAN.', related: 'MPLS', deep: '<p>L3VPN uses MP-BGP inside the ISP.</p>' }
    ],
    G: function () {
      const N = VCS.net, R = N.bgpRoutes(), best = R[0], fastest = [...R].sort((a, b) => a.latency - b.latency)[0];
      return {
        intro: 'AS1 chooses a route to AS5 (AS2 is AS1’s provider, AS3 its peer).',
        steps: [
          ['Candidates', `<div class="calc">${R.map(r => `${r.path.join('→')} (first hop ${r.first}, pref ${r.pref}, ${r.hops} AS hops, ${r.latency} ms)`).join('<br>')}</div>`],
          ['Step 1: LOCAL-PREF', '<div class="calc">peer routes (200) beat provider routes (100)</div>'],
          ['Step 2: AS-PATH', `<div class="calc">among peer routes, shortest: ${best.path.join('→')}</div>`],
          ['Chosen vs fastest', `<div class="calc">chosen ${best.latency} ms · fastest available ${fastest.path.join('→')} ${fastest.latency} ms</div>`],
          ['Loop check', '<div class="calc">an advert AS5 AS3 AS1 arriving back at AS1 is rejected: AS1 ∈ path</div>']
        ],
        result: `<p>BGP picks ${best.path.join('→')} on policy and AS-path length, though a ${fastest.latency} ms path exists.</p>`,
        interpret: 'BGP optimises business relationships and AS hops, not delay.',
        tryit: ['Make AS2 a customer of AS1: what wins?', '<div class="calc">customer pref 300 → <span class="hl">AS1→AS2→…</span> paths win</div>'],
        verify: { best: best.path.join('-'), bestLat: best.latency, fastest: fastest.latency, n: R.length, prefs: R.map(r => r.pref) }
      };
    },
    H: {
      tables: [
        { title: 'Intra-AS vs inter-AS', head: ['Aspect', 'Intra (OSPF, RIP)', 'Inter (BGP)'], rows: [['Goal', 'Performance', 'Policy'], ['Metric', 'Cost/hops', 'Attributes, AS-path'], ['Scale', 'Hundreds of routers', '~1M prefixes'], ['Trust', 'One admin', 'Independent ASes'], ['Reacts to load?', 'Partly', 'No']] },
        { title: 'Selection order (simplified)', head: ['Step', 'Prefer'], rows: [['1', 'Highest LOCAL-PREF'], ['2', 'Shortest AS-PATH'], ['3', 'Lowest MED'], ['4', 'eBGP over iBGP'], ['5', 'Lowest IGP cost to next hop'], ['6', 'Lowest router ID']] },
        { title: 'ISP WAN services', head: ['Service', 'Layer', 'Note'], rows: [['MPLS L3VPN', '3', 'Routed sites, ISP routes'], ['VPLS', '2', 'Sites on one LAN; broadcasts span WAN'], ['Internet VPN (IPsec)', '3', 'Cheap, best effort'], ['SD-WAN', '3', 'Overlays over many links']] }
      ],
      choose: { options: ['MPLS L3VPN', 'VPLS', 'IPsec VPN'], questions: [['Many branches, routed, guaranteed QoS', [3, 1, 0], [1, 0, 0], 'L3VPN.'], ['Legacy app needs all sites on one L2 segment', [0, 3, 0], [0, 1, 0], 'VPLS.'], ['Tiny budget, Internet links only', [0, 0, 3], [0, 0, 1], 'IPsec.']] }
    },
    I: {
      adv: [['Expresses policy', 'Business rules.'], ['Scales', 'Global table.'], ['Loop-free', 'AS-PATH.'], ['MPLS services', 'Enterprise WANs.']],
      dis: [['Ignores performance', 'Odd paths.'], ['Slow convergence', 'Minutes.'], ['Hijacks/leaks', 'Trust issues.']],
      lim: [['AS hops ≠ latency', ''], ['Complex config', 'Error-prone.'], ['Table growth', 'Memory.']],
      apps: [['ISPs', ''], ['IXPs', ''], ['Multi-homing', ''], ['Cloud edges', '']]
    },
    J: {
      defs: [['BGP', `${kw('Path-vector')} routing between ASes.`], ['Local preference', `${kw('Policy')} rank of routes.`], ['MPLS', `Forwarding by ${kw('labels')}.`]],
      two: [['Why use BGP speaker nodes?', '<p>Fewer sessions, one policy point.</p>'], ['How does BGP prevent loops?', '<p>Reject routes containing own AS.</p>'], ['Why may BGP ignore network status?', '<p>Policy and AS-path, not delay.</p>']],
      five: [['Contrast inter-AS and intra-AS routing.', '<p>Policy vs performance.</p>'], ['Outline BGP operation.', '<p>Sessions, adverts, selection, export.</p>']],
      ten: [['Outline BGP, explain why it may not use the true network state, and describe how ISPs offer MPLS/VPLS to enterprises.', '<p>Full answer.</p>']],
      numerical: [['Chosen path latency?', '<div class="calc"><span class="hl">35 ms</span></div>'], ['Fastest available?', '<div class="calc"><span class="hl">30 ms</span></div>'], ['Peer LOCAL-PREF in example?', '<div class="calc"><span class="hl">200</span></div>']],
      marks: '<ul class="mb-0"><li>Operation: 3.</li><li>Policy: 3.</li><li>MPLS: 2.</li></ul>',
      keywords: ['autonomous system', 'BGP', 'eBGP', 'iBGP', 'speaker', 'path vector', 'AS-PATH', 'local preference', 'customer', 'peer', 'provider', 'policy', 'MPLS', 'VPLS', 'L3VPN']
    },
    K: [
      { t: 'num', q: 'In the example, how many AS hops does AS1’s chosen route to AS5 have?', a: 2, tol: 0, why: 'AS3, AS5.' },
      { t: 'num', q: 'Which TCP port does BGP use?', a: 179, tol: 0, why: 'BGP over TCP.' },
      { t: 'mcq', q: 'Which route does BGP prefer first?', o: ['Highest local preference', 'Lowest latency', 'Fewest routers', 'Highest bandwidth'], a: 0, why: 'Step 1.', no: [null, 'Not used.', 'Not used.', 'Not used.'] },
      { t: 'tf', q: 'True or false: BGP chooses routes based on measured congestion.', a: false, why: 'Policy.' },
      { t: 'tf', q: 'True or false: a BGP router rejects a route whose AS-PATH contains its own AS.', a: true, why: 'Loop prevention.' },
      { t: 'fill', q: 'Forwarding packets by short labels in an ISP core is ____.', a: ['mpls'], why: 'MPLS.' },
      { t: 'match', q: 'Match relationship to typical LOCAL-PREF.', o: [['Customer', '300'], ['Peer', '200'], ['Provider', '100'], ['Own AS in path', 'Rejected']], why: 'Policy.' },
      { t: 'scn', q: 'Your AS wants inbound traffic to avoid one of two uplinks. A common BGP lever?', o: ['AS-path prepending on that uplink', 'Raise OSPF cost', 'Shorten TTL', 'Disable iBGP'], a: 0, why: 'Make it look longer.', no: [null, 'Interior only.', 'No.', 'Breaks routing.'] },
      { t: 'mcq', q: 'VPLS makes enterprise branches appear…', o: ['On one Ethernet LAN', 'On separate routed subnets only', 'Behind NAT', 'On the public Internet'], a: 0, why: 'Layer 2 service.', no: [null, 'L3VPN.', 'No.', 'Private.'] },
      { t: 'order', q: 'Order BGP route handling.', o: ['Receive advert over eBGP', 'Apply import policy (LOCAL-PREF)', 'Select best route', 'Distribute via iBGP', 'Export per policy'], why: 'Pipeline.' }
    ],
    L: { scenario: 'Outline BGP and why it may ignore network status.', model: '<p>“The Internet is made of <b>ASes</b>. Inside each, IGPs like OSPF optimise cost. Between them, <b>BGP</b> runs on speaker routers over TCP (eBGP outside, iBGP inside) and advertises prefixes with the full <b>AS-PATH</b>; a router drops routes containing its own AS. Selection uses <b>LOCAL-PREF</b> first (customer > peer > provider), then the shortest AS path, then MED and IGP cost. Because these are business and hop-count rules, BGP does not see congestion or delay: AS1 uses a 35 ms peer route although a 30 ms path exists. ISPs then carry enterprise traffic over <b>MPLS</b>, offering L3VPN or <b>VPLS</b>.”</p>', checklist: ['AS', 'eBGP/iBGP', 'Speaker', 'AS-PATH', 'Selection', 'Policy reason', 'Example', 'MPLS/VPLS'] },
    M: {
      myths: [['BGP finds the fastest path.', 'Policy first.', ''], ['AS-path length = hop count.', 'ASes, not routers.', ''], ['BGP is an IGP.', 'Inter-domain.', ''], ['Peers carry each other’s transit.', 'Not by default.', ''], ['MPLS is a routing protocol.', 'Forwarding with labels.', '']],
      sheet: { def: 'Path vector with policy between ASes.', flow: 'advert → import pref → best → iBGP → export', points: ['eBGP/iBGP, TCP 179.', 'Reject own AS.', 'Cust > peer > prov.', 'Then shortest AS path.', 'Ignores delay.', 'MPLS/VPLS services.'], keywords: ['BGP', 'AS-PATH', 'LOCAL-PREF', 'MPLS'], formula: 'max pref → min |path|' }
    }
  });
})();
