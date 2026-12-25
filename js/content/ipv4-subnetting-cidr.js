/* VisualCS content — IPv4 addressing: classful A/B/C and its waste, CIDR prefixes and masks, computing network, broadcast and host range, VLSM planning largest-first for an organisation's units, private ranges and NAT, public vs private justification, and route aggregation (sections A–M). Simulation: js/viz/ipv4-subnetting-cidr.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('ipv4-subnetting-cidr', {
    tagline: 'A 32-bit IPv4 address splits into <b>network</b> and <b>host</b> bits at the <b>prefix length</b> (/26 means 26 network bits). <b>Classful</b> addressing fixed the split at /8, /16 or /24 and wasted space; <b>CIDR</b> allows any prefix, and <b>VLSM</b> carves one block into subnets of different sizes, largest first.',
    A: {
      what: '<p>An IPv4 address is 32 bits written as four octets. The <b>prefix length</b> /p (or mask) marks how many leading bits identify the network. A block /p has 2³²⁻ᵖ addresses: the first is the <b>network address</b>, the last is the <b>broadcast address</b>, and 2³²⁻ᵖ − 2 are usable hosts. For example, 192.168.10.77/26 has mask 255.255.255.192, so the block size is 64:</p><ul><li>network 192.168.10.64</li><li>hosts .65 to .126 (62 usable)</li><li>broadcast 192.168.10.127</li></ul><p><b>Classful addressing</b> fixed the prefix by the first bits: class A /8 (first octet 0–127), B /16 (128–191), C /24 (192–223), D multicast, E reserved. An organisation needing 300 hosts had to take a class B with 65,534 addresses, which wasted space and bloated routing tables.</p><p><b>CIDR</b> (Classless Inter-Domain Routing) lets any prefix length be assigned and lets routes be <b>aggregated</b>: four /24s become one /22 advertisement. <b>VLSM</b> (Variable-Length Subnet Masking) subnets a block unevenly to fit real needs:</p><ol><li>Sort the units by hosts needed, largest first.</li><li>Give each the smallest power-of-two block with at least hosts + 2 addresses.</li><li>Place each block on a boundary that is a multiple of its size.</li></ol><p>Planning 192.168.10.0/24 for Branch (100 hosts), HR (50), Accounts (20), Servers (10) and a WAN link (2) gives:</p><ul><li>Branch /25 at .0</li><li>HR /26 at .128</li><li>Accounts /27 at .192</li><li>Servers /28 at .224</li><li>WAN /30 at .240</li></ul><p>That uses 244 of 256 addresses, with .244–.255 still free.</p><p><b>Private ranges</b> (RFC 1918) are 10.0.0.0/8, 172.16.0.0/12 and 192.168.0.0/16. They are not routed on the Internet and are reached through <b>NAT</b>. A typical plan uses private addresses internally (plenty of space, no cost, hidden structure) and a small <b>public</b> block for Internet-facing servers in a DMZ and the NAT pool, with a /30 or /31 for point-to-point WAN links.</p>',
      why: 'Subnetting is the everyday design task behind every network diagram: it decides how many hosts each segment holds, how routes aggregate, and how scarce public IPv4 space is used.',
      problem: 'Assign addresses so each unit has enough hosts, waste is low, and routes stay compact.',
      where: 'Every LAN design, ISP allocation, cloud VPC planning, firewall rules, routing tables.',
      happens: 'List needs → sort descending → pick block sizes (powers of two) → align → assign ranges → note spare space → public for DMZ/NAT.',
      model: '<b>Seating at a banquet hall:</b> tables come in sizes of 4, 8, 16, 32 … seats, each needing two extra chairs for the host and the waiter (network and broadcast). Seat the biggest groups first on aligned tables and the small groups fit in the gaps left over.',
      outcomes: ['Convert prefixes to masks and block sizes.', 'Compute network, broadcast and host range.', 'Explain classful waste and CIDR aggregation.', 'Plan VLSM largest-first.', 'Choose private vs public addressing with NAT.', 'Size point-to-point links.']
    },
    B: {
      title: 'Addressing a services company',
      story: 'A company with a head office and several branches was given 192.168.10.0/24 for its internal LAN by its network consultant, plus a small public block from its ISP. The planner listed the needs: Branch 100 hosts, HR 50, Accounts 20, Servers 10, and the WAN link 2. Giving every unit a /26 (62 hosts) would not fit the branch. VLSM sorted the needs largest first: Branch got .0/25 (126 hosts), HR .128/26, Accounts .192/27 (30), Servers .224/28 (14) and WAN .240/30 (2). That used 244 of 256 addresses with .244–.255 free for growth. Internet-facing web and mail servers went into a DMZ on the public block, and everything else reached the Internet through NAT. The ISP later aggregated the company’s routes, together with its other customers’ routes, into a single prefix.',
      life: [['🍽️', 'Banquet tables', 'Block sizes.'], ['🪑', 'Two extra chairs', 'Network + broadcast.'], ['📦', 'Biggest boxes first', 'VLSM order.'], ['🏘️', 'Postcode prefix', 'Network bits.'], ['🎭', 'Front desk', 'NAT.']],
      tech: [['Cloud VPCs', 'CIDR blocks', ''], ['ISPs', 'Aggregation', ''], ['Home routers', 'NAT 192.168.x', ''], ['Firewalls', 'Prefix rules', '']],
      map: [['Table size', '2³²⁻ᵖ', ''], ['Host + waiter', '−2 addresses', ''], ['Big first', 'Largest-first VLSM', ''], ['Front desk', 'NAT', '']],
      reality: 'Public IPv4 is exhausted at the registries; organisations buy blocks on a market or rely heavily on NAT and IPv6.'
    },
    C: {
      intro: 'Prefix arithmetic.',
      math: `<div class="formula">block = 2³²⁻ᵖ · hosts = 2³²⁻ᵖ − 2 · network = ⌊addr / block⌋ · block · broadcast = network + block − 1</div>
        <div class="formula">192.168.10.77/26 → mask 255.255.255.192 · net .64 · hosts .65–.126 · bcast .127 · 62 hosts</div>
        <div class="formula">VLSM size = 2^⌈log₂(hosts + 2)⌉ · prefix = 32 − log₂(size)</div>`,
      diagram: {
        w: 1100, h: 220, title: 'VLSM plan of 192.168.10.0/24', desc: 'Largest first, each on its boundary.',
        nodes: [['b', 10, 80, 440, 60, 'Branch /25', '.0 – .127', 'blue'], ['h', 460, 80, 220, 60, 'HR /26', '.128 – .191', 'green'], ['a', 690, 80, 160, 60, 'Accounts /27', '.192 – .223', 'purple'], ['s', 860, 80, 110, 60, 'Servers /28', '.224–.239', 'amber'], ['w', 980, 80, 50, 60, '/30', 'WAN', 'red'], ['f', 1040, 80, 50, 60, 'free', '', 'slate']],
        edges: []
      },
      legend: [['blue', 'Largest'], ['red', 'Point-to-point'], ['slate', 'Spare']]
    },
    D: {
      intro: 'Type-free exploration: the sliders choose an address’s last octet and prefix to see network, broadcast and host range bit by bit; then a VLSM plan packs units into a /24 largest-first, with block boundaries drawn to scale. A second slider scales the largest unit to show when the plan no longer fits.',
      whatif: 'If the branch grows to 130 hosts, can the /24 still hold every unit?',
      reality: 'Many designs use /31 for point-to-point links (RFC 3021), saving two addresses per link.'
    },
    E: [
      ['Address & prefix', 'Network vs host bits.', 'Basis.', '/26 = 255.255.255.192', 'Address', 'Mask', 'Compute.'],
      ['Network & broadcast', 'Block arithmetic.', 'Ranges.', '.64 – .127', 'Address/p', 'Range', 'Classes.'],
      ['Classful waste', 'A/B/C fixed sizes.', 'History.', '300 hosts → class B', 'Needs', 'Waste', 'CIDR.'],
      ['CIDR & VLSM', 'Any prefix; largest first.', 'Fit needs.', '/25 /26 /27 /28 /30', 'Needs', 'Plan', 'Place.'],
      ['Plan & spare', 'Aligned blocks, growth.', 'Design.', '244/256 used', 'Plan', 'Ranges', 'Private.'],
      ['Private, public, NAT', 'RFC 1918, DMZ.', 'Conserve.', '10/8, 172.16/12, 192.168/16', 'Org', 'Addressing', 'Done.']
    ],
    F: [
      { term: 'Prefix length', alias: ['prefix length', 'prefix', 'subnet mask', 'mask', 'netmask'], def: 'Number of leading network bits (/p), or the equivalent dotted mask.', purpose: 'Split network and host.', how: 'p ones then zeros.', example: '/26 = 255.255.255.192.', related: 'CIDR', deep: '<p>Wildcard masks invert it (ACLs).</p>' },
      { term: 'Network & broadcast address', alias: ['network address', 'broadcast address', 'host range', 'usable hosts'], def: 'First and last addresses of a block; hosts lie between.', purpose: 'Reserved addresses.', how: 'Floor to block; + block − 1.', example: '.64 and .127.', related: 'Prefix length', deep: '<p>/31 and /32 are special cases.</p>' },
      { term: 'Classful addressing', alias: ['classful', 'class a', 'class b', 'class c', 'address class'], def: 'Prefix fixed by leading bits: A /8, B /16, C /24.', purpose: 'Early simplicity.', how: 'First octet range.', example: '172.x is class B.', related: 'CIDR', deep: '<p>Replaced by CIDR in 1993.</p>' },
      { term: 'CIDR', alias: ['cidr', 'classless inter-domain routing', 'supernetting', 'route aggregation'], def: 'Arbitrary prefix lengths and aggregated routes.', purpose: 'Use space and tables efficiently.', how: 'Advertise covering prefixes.', example: '4 × /24 → one /22.', related: 'VLSM', deep: '<p>Longest-prefix match chooses routes.</p>' },
      { term: 'VLSM', alias: ['vlsm', 'variable length subnet mask', 'variable-length subnet masking', 'subnetting'], def: 'Subnetting one block into different sizes.', purpose: 'Fit real needs.', how: 'Largest first, aligned blocks.', example: '/25, /26, /27, /28, /30.', related: 'CIDR', deep: '<p>Requires classless routing protocols.</p>' },
      { term: 'Private address', alias: ['private address', 'rfc 1918', 'private ip', '10.0.0.0', '192.168'], def: 'Addresses reserved for internal use, not routed on the Internet.', purpose: 'Unlimited internal space.', how: 'NAT to reach the Internet.', example: '192.168.10.0/24.', related: 'NAT', deep: '<p>Overlaps complicate mergers and VPNs.</p>' },
      { term: 'Point-to-point subnet', alias: ['/30', '/31', 'point-to-point', 'wan link subnet'], def: 'A tiny subnet for a link between two routers.', purpose: 'Address WAN links.', how: '/30 = 2 hosts; /31 = 2 with no broadcast.', example: '.240/30.', related: 'VLSM', deep: '<p>/31 saves address space.</p>' }
    ],
    G: function () {
      const N = VCS.net, c = N.cidr('192.168.10.77/26'), v = N.vlsm('192.168.10.0/24', [['HR', 50], ['Accounts', 20], ['Branch', 100], ['Servers', 10], ['WAN link', 2]]);
      return {
        intro: 'Analyse 192.168.10.77/26, then plan 192.168.10.0/24 for five units with VLSM.',
        steps: [
          ['Mask', `<div class="calc">/26 → ${c.mask}; block ${c.size}</div>`],
          ['Range', `<div class="calc">network ${c.net} · hosts ${c.first} – ${c.last} (${c.hosts}) · broadcast ${c.bcast}</div>`],
          ['Sort', '<div class="calc">Branch 100 > HR 50 > Accounts 20 > Servers 10 > WAN 2</div>'],
          ['Assign', `<div class="calc">${v.blocks.map(b => `${b.name}: ${b.net}/${b.prefix} (${b.size}, hosts ${b.range}, waste ${b.waste})`).join('<br>')}</div>`],
          ['Total', `<div class="calc">used ${v.used} of ${v.total}; ${v.total - v.used} spare</div>`]
        ],
        result: '<p>Every unit fits on an aligned block; the /24 still has 12 addresses free.</p>',
        interpret: 'Largest-first placement avoids fragmentation that would block a big subnet later.',
        tryit: ['Class of 172.20.1.1, classful prefix?', `<div class="calc">class ${N.classOf('172.20.1.1')} → <span class="hl">/16</span></div>`],
        verify: { net: c.net, bcast: c.bcast, hosts: c.hosts, prefixes: v.blocks.map(b => b.prefix), nets: v.blocks.map(b => b.net), used: v.used }
      };
    },
    H: {
      tables: [
        { title: 'Prefix cheat sheet', head: ['Prefix', 'Mask', 'Block', 'Hosts'], rows: [['/24', '255.255.255.0', '256', '254'], ['/25', '255.255.255.128', '128', '126'], ['/26', '255.255.255.192', '64', '62'], ['/27', '255.255.255.224', '32', '30'], ['/28', '255.255.255.240', '16', '14'], ['/29', '255.255.255.248', '8', '6'], ['/30', '255.255.255.252', '4', '2']] },
        { title: 'Classful ranges', head: ['Class', 'First octet', 'Default prefix'], rows: [['A', '0–127', '/8'], ['B', '128–191', '/16'], ['C', '192–223', '/24'], ['D', '224–239', 'multicast'], ['E', '240–255', 'reserved']] },
        { title: 'Public vs private', head: ['Use', 'Addressing', 'Why'], rows: [['Internal LANs', 'Private (RFC 1918)', 'Plenty, free, hidden'], ['DMZ servers', 'Public', 'Reachable from Internet'], ['NAT pool', 'Public', 'Outbound sharing'], ['WAN links', '/30 or /31', 'Two endpoints']] }
      ],
      choose: { options: ['/30', '/26', '/23'], questions: [['Router-to-router link', [3, 0, 0], [1, 0, 0], 'Two hosts.'], ['A department of 50 PCs', [0, 3, 0], [0, 1, 0], '62 hosts.'], ['A floor of 400 devices', [0, 0, 3], [0, 0, 1], '510 hosts.']] }
    },
    I: {
      adv: [['Efficient', 'Little waste.'], ['Aggregation', 'Small tables.'], ['Private space', 'Unlimited internal.'], ['Hierarchical', 'Summarisable.']],
      dis: [['Planning effort', 'Must re-plan on growth.'], ['NAT side effects', 'Breaks end-to-end.'], ['Fragmentation', 'If placed carelessly.']],
      lim: [['32-bit space', 'Exhausted.'], ['Two reserved per subnet', ''], ['Overlap on mergers', '']],
      apps: [['LAN design', ''], ['ISP allocation', ''], ['Cloud VPCs', ''], ['Firewalls', '']]
    },
    J: {
      defs: [['CIDR', `${kw('Any prefix')} + route aggregation.`], ['VLSM', `${kw('Different-size subnets')} from one block.`], ['Broadcast address', `${kw('Last address')} of a block.`]],
      two: [['Hosts in a /27?', '<p>30.</p>'], ['Why largest first?', '<p>Keeps blocks aligned, avoids fragmentation.</p>'], ['Why private addressing inside?', '<p>Space, cost, hiding.</p>']],
      five: [['Show how CIDR and VLSM extended IPv4 with an example.', '<p>Classful waste vs plan.</p>'], ['Compute network/broadcast for 192.168.10.77/26.', '<p>.64 / .127.</p>']],
      ten: [['Suggest an IPv4 subnetting plan for an organisation with given units, using public and private addresses with justification.', '<p>VLSM table + DMZ + NAT.</p>']],
      numerical: [['Block for 100 hosts?', '<div class="calc"><span class="hl">/25 (128)</span></div>'], ['Broadcast of .77/26?', '<div class="calc"><span class="hl">192.168.10.127</span></div>'], ['Addresses used in the plan?', '<div class="calc"><span class="hl">244</span></div>']],
      marks: '<ul class="mb-0"><li>Sizes: 3.</li><li>Ranges: 3.</li><li>Justification: 1.</li></ul>',
      keywords: ['IPv4', 'prefix', 'mask', 'network address', 'broadcast', 'classful', 'CIDR', 'VLSM', 'aggregation', 'private address', 'NAT', 'DMZ']
    },
    K: [
      { t: 'num', q: 'How many usable hosts does a /26 subnet have?', a: 62, tol: 0, why: '64 − 2.' },
      { t: 'num', q: 'What prefix length is the smallest block for 100 hosts?', a: 25, tol: 0, why: '128 addresses.' },
      { t: 'mcq', q: 'The network address of 192.168.10.77/26 is…', o: ['192.168.10.64', '192.168.10.0', '192.168.10.76', '192.168.10.128'], a: 0, why: 'Block of 64.', no: [null, '/24.', 'No.', 'Next block.'] },
      { t: 'tf', q: 'True or false: 172.16.5.4 is a private address.', a: true, why: '172.16/12.' },
      { t: 'tf', q: 'True or false: in VLSM, small subnets should be placed first.', a: false, why: 'Largest first.' },
      { t: 'fill', q: 'Advertising four contiguous /24s as one /22 is route ____.', a: ['aggregation', 'summarisation', 'summarization'], why: 'CIDR.' },
      { t: 'match', q: 'Match prefix to usable hosts.', o: [['/30', '2'], ['/28', '14'], ['/27', '30'], ['/25', '126']], why: '2^(32−p) − 2.' },
      { t: 'scn', q: 'Web and mail servers must be reachable from the Internet; staff PCs need only outbound access. Addressing?', o: ['Public DMZ for servers, private + NAT for PCs', 'Public for everything', 'Private for everything, no NAT', 'Class A for PCs'], a: 0, why: 'Standard design.', no: [null, 'Wasteful.', 'No Internet.', 'No.'] },
      { t: 'mcq', q: 'Which class is 200.1.1.1 in classful addressing?', o: ['C', 'B', 'A', 'D'], a: 0, why: '192–223.', no: [null, '128–191.', '0–127.', '224–239.'] },
      { t: 'order', q: 'Order the VLSM steps.', o: ['List host needs', 'Sort largest first', 'Pick power-of-two sizes', 'Place on aligned boundaries', 'Record ranges and spare'], why: 'Procedure.' }
    ],
    L: { scenario: 'Propose an IPv4 subnet plan.', model: '<p>“Classful addressing wasted space (300 hosts needed a class B). <b>CIDR</b> allows any prefix and aggregation, and <b>VLSM</b> sizes subnets to need. Plan 192.168.10.0/24 largest first: Branch 100 → /25 at .0, HR 50 → /26 at .128, Accounts 20 → /27 at .192, Servers 10 → /28 at .224, WAN link → /30 at .240. That uses 244 addresses, leaving spare for growth. Use <b>private</b> RFC 1918 space internally with <b>NAT</b>, and a small <b>public</b> block for the DMZ servers and the NAT pool.”</p>', checklist: ['Classful vs CIDR', 'Sizes', 'Order', 'Boundaries', 'Ranges', 'Spare', 'Private/NAT', 'Public DMZ'] },
    M: {
      myths: [['A /26 has 64 usable hosts.', '62.', ''], ['Classes still matter.', 'CIDR replaced them.', ''], ['Private addresses work on the Internet.', 'Need NAT.', ''], ['Any order works for VLSM.', 'Largest first.', ''], ['Masks must end at octets.', 'Any bit.', '']],
      sheet: { def: 'Prefix splits network/host; VLSM fits needs.', flow: 'needs → sort → 2ⁿ sizes → align → ranges', points: ['hosts = 2³²⁻ᵖ − 2.', 'net = floor; bcast = + block − 1.', 'A/8, B/16, C/24.', 'CIDR aggregates.', 'RFC 1918 + NAT.', '/30 for links.'], keywords: ['CIDR', 'VLSM', 'mask', 'NAT'], formula: 'hosts = 2³²⁻ᵖ − 2' }
    }
  });
})();
