/* VisualCS content — interior routing: distance-vector routing (RIP, Bellman-Ford) with routing tables exchanged round by round until convergence, count-to-infinity after a link failure and its fixes (hop limit 16, split horizon, poison reverse), link-state routing (OSPF) flooding LSAs and running Dijkstra's shortest-path-first, and a comparison of RIP, OSPF, EIGRP and IS-IS (sections A–M). Simulation: js/viz/routing-rip-ospf.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('routing-rip-ospf', {
    tagline: 'Inside one organisation, routers learn paths in one of two ways. In <b>distance vector</b> (RIP), each router tells its neighbours its whole cost table, and costs relax by Bellman-Ford, D(x, y) = min over neighbours v of c(x, v) + D(v, y). In <b>link state</b> (OSPF), every router floods its links, builds the full map and runs <b>Dijkstra</b>.',
    A: {
      what: '<p><b>Intra-AS (interior) routing</b> finds least-cost paths inside an autonomous system. There are two families.</p><p><b>Distance vector</b> (RIP, Bellman-Ford):</p><ul><li>Each router keeps a table of (destination, cost, next hop).</li><li>Periodically (every 30 s in RIP) it sends the table to its neighbours.</li><li>On receiving a neighbour’s vector it updates D(x, y) ← min over neighbours v of c(x, v) + D(v, y).</li><li>Starting from direct links only, the tables converge after at most (network diameter) rounds. In the example network A–E, four exchanges give A the routes B 2, C 3 via B, D 4 via B and E 6 via B.</li><li>RIP uses <b>hop count</b> as its metric, with a maximum of 15; 16 means unreachable.</li></ul><p>“Good news travels fast, bad news slowly”, giving <b>count to infinity</b>. On a line A–B–C, if the link B–C fails, B hears A advertise C at cost 2, which really ran through B. B sets its cost to 3, then A sets 4, B 5, and so on until 16. The fixes:</p><ul><li><b>Split horizon:</b> don’t advertise a route back out of the interface it was learned on.</li><li><b>Poison reverse:</b> advertise it back with cost ∞.</li><li><b>Triggered updates</b> and <b>hold-down timers</b>.</li></ul><p><b>Link state</b> (OSPF, IS-IS):</p><ul><li>Each router floods <b>link-state advertisements</b> (LSAs) describing its links and costs to every router in the area.</li><li>All routers build the same topology database and each runs <b>Dijkstra’s shortest path first</b> to get a shortest-path tree rooted at itself.</li><li>Dijkstra repeatedly settles the unvisited node with the smallest tentative distance and relaxes its edges. From A it settles A 0, B 2, C 3, D 4, E 6.</li><li>OSPF costs are typically reference bandwidth / link bandwidth. Its <b>areas</b> limit flooding, with area 0 as the backbone, and it converges quickly after failures because LSAs are flooded immediately.</li></ul><p><b>EIGRP</b> is an advanced distance vector protocol (DUAL algorithm, composite metric, loop-free feasible successors). <b>IS-IS</b> is link state, popular in ISP cores. These interior protocols react to real link state and costs, unlike BGP between ASes, which follows policy.</p>',
      why: 'Choosing and tuning an interior routing protocol decides convergence time, loop risk and scalability of every enterprise and ISP network.',
      problem: 'Let routers agree on least-cost, loop-free paths automatically and adapt to failures.',
      where: 'Enterprise networks (OSPF, EIGRP), small sites (RIP), ISP cores (IS-IS, OSPF), data centres.',
      happens: 'DV: exchange vectors → Bellman-Ford update → repeat until stable. LS: flood LSAs → same map → Dijkstra → forwarding table.',
      model: '<b>Asking directions:</b> distance vector is asking each neighbour “how far are you from the station?” and adding your walk to them; you only know what they tell you, so you can believe stale rumours. Link state is everyone sharing the full street map, so each person computes the shortest route themselves.',
      outcomes: ['Run distance-vector rounds to convergence.', 'Explain count to infinity and its fixes.', 'Explain LSA flooding and SPF.', 'Run Dijkstra by hand.', 'Compare RIP, OSPF, EIGRP, IS-IS.', 'Contrast interior and exterior routing.']
    },
    B: {
      title: 'The link that went down',
      story: 'A campus ran RIP across five routers. When the link from B to C failed one evening, users near A lost access to C’s subnet for minutes. A had told B “C is 2 hops away”, not mentioning that the path went through B itself. So B believed A, and the two counted up together, 3, 4, 5 …, until RIP’s limit of 16 declared C unreachable. Turning on split horizon with poison reverse stopped the loop. The bigger fix was migrating to OSPF. Every router flooded its link state, ran Dijkstra on the same map, and recomputed within a second of the failure. From A, Dijkstra settled B at 2, C at 3 via B, D at 4 and E at 6. These were exactly the routes RIP had taken four rounds of exchanges to learn.',
      life: [['🧭', 'Asking neighbours', 'Distance vector.'], ['🗺️', 'Shared map', 'Link state.'], ['🗣️', 'Stale rumour', 'Count to infinity.'], ['🙊', 'Don’t tell it back', 'Split horizon.'], ['📣', 'Shout the change', 'Flooding.']],
      tech: [['RIP v2', 'Small networks', ''], ['OSPF', 'Enterprises', ''], ['EIGRP', 'Cisco enterprises', ''], ['IS-IS', 'ISP cores', '']],
      map: [['Neighbour’s answer', 'Distance vector', ''], ['Street map', 'Link-state DB', ''], ['Route planner', 'Dijkstra', ''], ['Rumour loop', 'Count to infinity', '']],
      reality: 'Modern networks often add fast reroute (precomputed backup paths) so traffic shifts in milliseconds, before the protocol even reconverges.'
    },
    C: {
      intro: 'Bellman-Ford and Dijkstra.',
      math: `<div class="formula">DV: Dₓ(y) = min over neighbours v of { c(x,v) + Dᵥ(y) } · repeat until no change</div>
        <div class="formula">Dijkstra: settle u = argmin D(u) among unsettled; for each edge (u,v,w): D(v) ← min(D(v), D(u) + w)</div>
        <div class="formula">example from A: B 2, C 3 (via B), D 4 (via B, C), E 6 (via D) · RIP infinity = 16</div>`,
      diagram: {
        w: 1100, h: 220, title: 'Example network', desc: 'Edge weights are link costs.',
        nodes: [['a', 20, 80, 120, 60, 'A', '', 'blue'], ['b', 260, 10, 120, 60, 'B', 'A–B 2', 'green'], ['c', 260, 150, 120, 60, 'C', 'A–C 5, B–C 1', 'green'], ['d', 560, 80, 120, 60, 'D', 'B–D 4, C–D 1', 'purple'], ['e', 860, 80, 120, 60, 'E', 'C–E 6, D–E 2', 'amber']],
        edges: [['a', 'b', '2'], ['a', 'c', '5'], ['b', 'c', '1'], ['b', 'd', '4'], ['c', 'd', '1'], ['c', 'e', '6'], ['d', 'e', '2']]
      },
      legend: [['blue', 'Source'], ['amber', 'Farthest']]
    },
    D: {
      intro: 'Step distance-vector rounds and watch tables fill in from direct links; then step Dijkstra from a source and see the shortest-path tree grow; finally break a link and watch count to infinity climb to 16. The slider picks the Dijkstra source.',
      whatif: 'With split horizon, would A advertise C back to B after B–C fails?',
      reality: 'OSPF recalculates SPF in milliseconds; flooding and timers, not Dijkstra, dominate convergence time.'
    },
    E: [
      ['Distance vector', 'Neighbours share tables.', 'Simple.', 'RIP 30 s', 'Links', 'Vectors', 'Rounds.'],
      ['Bellman-Ford rounds', 'Relax until stable.', 'Converge.', '5 rounds', 'Vectors', 'Routes', 'Failure.'],
      ['Count to infinity', 'Bad news slowly.', 'Loop risk.', '3, 4, 5 … 16', 'Failure', 'Loop', 'Fixes.'],
      ['Link state', 'Flood LSAs.', 'Full map.', 'area 0', 'Links', 'LSDB', 'SPF.'],
      ['Dijkstra SPF', 'Settle nearest.', 'Shortest tree.', 'A→E = 6', 'LSDB', 'Tree', 'Compare.'],
      ['Comparison', 'RIP, OSPF, EIGRP, IS-IS.', 'Choose.', 'hop vs cost', 'Needs', 'Protocol', 'Done.']
    ],
    F: [
      { term: 'Distance vector', alias: ['distance vector', 'bellman-ford', 'bellman ford', 'dv routing'], def: 'Routers exchange cost vectors with neighbours and relax by Bellman-Ford.', purpose: 'Simple distributed routing.', how: 'D(x,y) = min c(x,v) + D(v,y).', example: 'RIP.', related: 'Count to infinity', deep: '<p>Knows only neighbours’ claims.</p>' },
      { term: 'RIP', alias: ['rip', 'routing information protocol', 'hop count'], def: 'Distance-vector protocol using hop count, max 15, updates every 30 s.', purpose: 'Small networks.', how: 'UDP 520 broadcasts/multicasts.', example: '16 = unreachable.', related: 'Distance vector', deep: '<p>RIPv2 adds CIDR masks and auth.</p>' },
      { term: 'Count to infinity', alias: ['count to infinity', 'routing loop', 'bad news travels slowly'], def: 'After a failure, routers keep raising a dead route’s cost via each other.', purpose: 'DV weakness.', how: 'Stale advertisements loop.', example: '3, 4, 5 … 16.', related: 'Split horizon', deep: '<p>Bounded by RIP’s infinity of 16.</p>' },
      { term: 'Split horizon', alias: ['split horizon', 'poison reverse', 'hold-down', 'triggered update'], def: 'Don’t advertise a route back where it came from (or advertise ∞).', purpose: 'Prevent 2-node loops.', how: 'Per-interface filtering.', example: 'A won’t tell B about C via B.', related: 'Count to infinity', deep: '<p>Fails for larger loops; hold-down helps.</p>' },
      { term: 'Link state', alias: ['link state', 'lsa', 'link-state advertisement', 'flooding', 'lsdb'], def: 'Routers flood their link costs; all build the same map.', purpose: 'Fast, loop-free convergence.', how: 'LSAs → LSDB → SPF.', example: 'OSPF, IS-IS.', related: 'Dijkstra', deep: '<p>Areas limit flooding scope.</p>' },
      { term: 'Dijkstra / SPF', alias: ['dijkstra', 'spf', 'shortest path first', 'shortest-path tree'], def: 'Settles the nearest unsettled node and relaxes its edges.', purpose: 'Shortest-path tree.', how: 'Priority queue.', example: 'A: B2, C3, D4, E6.', related: 'Link state', deep: '<p>O((V+E) log V).</p>' },
      { term: 'OSPF', alias: ['ospf', 'open shortest path first', 'ospf area', 'area 0'], def: 'Link-state interior protocol with areas and bandwidth-based costs.', purpose: 'Scalable enterprise routing.', how: 'Hello, LSAs, SPF.', example: 'cost = ref BW / BW.', related: 'Dijkstra', deep: '<p>DR/BDR reduce flooding on LANs.</p>' }
    ],
    G: function () {
      const N = VCS.net, dv = N.distanceVector(N.RNET), dj = N.dijkstra(N.RNET, 'A'), ci = N.countToInfinity(), last = dv[dv.length - 1].A;
      return {
        intro: 'Network A–E (A–B 2, A–C 5, B–C 1, B–D 4, C–D 1, C–E 6, D–E 2).',
        steps: [
          ['DV round 0 at A', `<div class="calc">${Object.entries(dv[0].A).map(([k, v]) => `${k}: ${v[0]}`).join(' · ')}</div>`],
          ['DV converged', `<div class="calc">after ${dv.length - 1} exchanges: ${Object.entries(last).map(([k, v]) => `${k}: ${v[0]} via ${v[1]}`).join(' · ')}</div>`],
          ['Dijkstra from A', `<div class="calc">settle order ${dj.steps.map(s => `${s.u}(${s.D[s.u]})`).join(' → ')}</div>`],
          ['Path to E', `<div class="calc">${dj.path('E').join(' → ')} cost ${dj.D.E}</div>`],
          ['Count to infinity', `<div class="calc">(A, B) costs to C: ${ci.map(r => `(${r[0]},${r[1]})`).join(' ')}</div>`]
        ],
        result: '<p>Both methods agree: A reaches E at cost 6 via B, C, D. After a failure, distance vector counts up to 16.</p>',
        interpret: 'Same answers, different knowledge: DV trusts neighbours; LS computes from the full map.',
        tryit: ['Dijkstra from E: cost to A?', '<div class="calc">E–D–C–B–A = 2 + 1 + 1 + 2 = <span class="hl">6</span></div>'],
        verify: { rounds: dv.length - 1, A: Object.fromEntries(Object.entries(last).map(([k, v]) => [k, v[0]])), order: dj.steps.map(s => s.u).join(''), pathE: dj.path('E').join(''), ciEnd: ci[ci.length - 1] }
      };
    },
    H: {
      tables: [
        { title: 'Interior protocols', head: ['Protocol', 'Type', 'Metric', 'Convergence'], rows: [['RIP', 'Distance vector', 'Hop count ≤ 15', 'Slow'], ['OSPF', 'Link state', 'Cost (bandwidth)', 'Fast'], ['EIGRP', 'Advanced DV (DUAL)', 'Composite', 'Fast'], ['IS-IS', 'Link state', 'Cost', 'Fast']] },
        { title: 'Dijkstra from A', head: ['Settled', 'B', 'C', 'D', 'E'], rows: [['A', '2', '5', '∞', '∞'], ['B', '2', '3', '6', '∞'], ['C', '2', '3', '4', '9'], ['D', '2', '3', '4', '6'], ['E', '2', '3', '4', '6']] },
        { title: 'Loop fixes', head: ['Fix', 'Idea'], rows: [['Max metric 16', 'Bound the count'], ['Split horizon', 'Don’t advertise back'], ['Poison reverse', 'Advertise back as ∞'], ['Triggered updates', 'Send changes at once'], ['Hold-down', 'Ignore worse news briefly']] }
      ],
      choose: { options: ['RIP', 'OSPF', 'IS-IS'], questions: [['Five routers in a small office, minimal config', [3, 1, 0], [1, 0, 0], 'Simple.'], ['Multi-area enterprise with fast convergence', [0, 3, 1], [0, 1, 0], 'OSPF.'], ['Large ISP core carrying IPv4 and IPv6', [0, 1, 3], [0, 0, 1], 'IS-IS.']] }
    },
    I: {
      adv: [['DV simple', 'Little memory.'], ['LS fast', 'Immediate flooding.'], ['LS loop-free', 'Same map.'], ['Areas scale', 'Hierarchy.']],
      dis: [['DV slow, loops', 'Count to infinity.'], ['LS memory/CPU', 'Full map.'], ['Flooding overhead', 'Large areas.']],
      lim: [['RIP 15 hops', 'Small only.'], ['Single AS', 'Not between ISPs.'], ['Metrics ignore load', 'Usually.']],
      apps: [['Enterprise LANs/WANs', ''], ['Campus', ''], ['ISP cores', ''], ['Data centres', '']]
    },
    J: {
      defs: [['Distance vector', `Neighbours exchange ${kw('cost tables')}.`], ['Link state', `Flood ${kw('LSAs')}, run SPF.`], ['Count to infinity', `${kw('Slow bad news')} loop in DV.`]],
      two: [['Why does RIP use 16 as infinity?', '<p>Bounds count to infinity.</p>'], ['What does split horizon prevent?', '<p>Two-node loops.</p>'], ['Why does OSPF converge faster?', '<p>Immediate flooding + local SPF.</p>']],
      five: [['Apply RIP (Bellman-Ford) to a router network.', '<p>Tables per round.</p>'], ['Illustrate how OSPF uses Dijkstra.', '<p>Settle order and tree.</p>']],
      ten: [['Apply both RIP and OSPF to a given network, show the tables, and compare their behaviour after a link failure.', '<p>Full answer.</p>']],
      numerical: [['Cost A→E?', '<div class="calc"><span class="hl">6</span></div>'], ['DV exchanges to converge?', '<div class="calc"><span class="hl">4</span> (then one stable round)</div>'], ['RIP infinity?', '<div class="calc"><span class="hl">16</span></div>']],
      marks: '<ul class="mb-0"><li>DV tables: 4.</li><li>Dijkstra: 4.</li><li>Comparison: 2.</li></ul>',
      keywords: ['interior routing', 'distance vector', 'Bellman-Ford', 'RIP', 'hop count', 'count to infinity', 'split horizon', 'poison reverse', 'link state', 'LSA', 'OSPF', 'Dijkstra', 'SPF', 'EIGRP', 'IS-IS']
    },
    K: [
      { t: 'num', q: 'In the example network, what is A’s least cost to E?', a: 6, tol: 0, why: 'A-B-C-D-E.' },
      { t: 'num', q: 'What metric value means “unreachable” in RIP?', a: 16, tol: 0, why: 'Infinity.' },
      { t: 'mcq', q: 'In Dijkstra from A, which node is settled third?', o: ['C', 'D', 'B', 'E'], a: 0, why: 'A, B, C, D, E.', no: [null, 'Fourth.', 'Second.', 'Last.'] },
      { t: 'tf', q: 'True or false: in link-state routing every router has the same topology database.', a: true, why: 'Flooding.' },
      { t: 'tf', q: 'True or false: count to infinity affects OSPF.', a: false, why: 'DV problem.' },
      { t: 'fill', q: 'Advertising a route back to its source with cost ∞ is called poison ____.', a: ['reverse'], why: 'Poison reverse.' },
      { t: 'match', q: 'Match protocol to type.', o: [['RIP', 'Distance vector'], ['OSPF', 'Link state'], ['EIGRP', 'Advanced distance vector'], ['BGP', 'Path vector']], why: 'Families.' },
      { t: 'scn', q: 'After a link failure, a RIP network takes minutes to stop looping. Quick mitigation?', o: ['Enable split horizon with poison reverse and triggered updates', 'Increase the update timer', 'Raise infinity to 64', 'Disable RIP'], a: 0, why: 'Standard fixes.', no: [null, 'Slower.', 'Longer loops.', 'No routing.'] },
      { t: 'mcq', q: 'OSPF typically computes link cost from…', o: ['Bandwidth', 'Hop count', 'AS path', 'Random'], a: 0, why: 'ref/BW.', no: [null, 'RIP.', 'BGP.', 'No.'] },
      { t: 'order', q: 'Order OSPF operation.', o: ['Discover neighbours (Hello)', 'Flood LSAs', 'Build the LSDB', 'Run Dijkstra', 'Install routes'], why: 'Link state.' }
    ],
    L: { scenario: 'Apply RIP and OSPF to a network.', model: '<p>“<b>RIP</b> is distance vector: each router starts with its direct links and every 30 s sends its vector; neighbours update D(x,y) = min c(x,v) + D(v,y). In the example, A converges to B 2, C 3, D 4, E 6, all via B. After a failure, stale vectors cause <b>count to infinity</b>, bounded by 16 and reduced by split horizon, poison reverse and triggered updates. <b>OSPF</b> is link state: routers flood LSAs, build identical databases and run <b>Dijkstra</b>, settling A 0, B 2, C 3, D 4, E 6. It converges faster, is loop-free and uses areas to scale.”</p>', checklist: ['DV rule', 'Tables', 'Convergence', 'Count to infinity', 'Fixes', 'LSAs', 'Dijkstra steps', 'Comparison'] },
    M: {
      myths: [['RIP picks the fastest path.', 'Fewest hops.', ''], ['Link state has loops like DV.', 'Same map.', ''], ['Dijkstra is slow for routers.', 'Milliseconds.', ''], ['OSPF areas are optional decoration.', 'Limit flooding.', ''], ['Interior protocols route between ISPs.', 'BGP does.', '']],
      sheet: { def: 'DV trusts neighbours; LS shares the map.', flow: 'DV: vectors → BF; LS: LSAs → Dijkstra', points: ['D = min c + D_v.', 'RIP max 15.', 'Count to ∞ → 16.', 'Split horizon.', 'Settle nearest.', 'A→E = 6.'], keywords: ['RIP', 'OSPF', 'Dijkstra', 'split horizon'], formula: 'Dₓ(y) = min_v c(x,v) + Dᵥ(y)' }
    }
  });
})();
