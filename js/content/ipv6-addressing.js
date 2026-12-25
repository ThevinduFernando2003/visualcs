/* VisualCS content — IPv6: 128-bit addresses and the zero-compression rules, the fixed 40-byte header compared field by field with IPv4 and why it processes faster, /48 site → /64 subnet planning, EUI-64 interface identifiers and SLAAC, and IPv4-to-IPv6 transition steps (dual stack, tunnelling, translation) (sections A–M). Simulation: js/viz/ipv6-addressing.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('ipv6-addressing', {
    tagline: 'IPv6 uses <b>128-bit</b> addresses written as eight hextets, shortened by dropping leading zeros and replacing one run of zero groups with <b>::</b>. Its <b>fixed 40-byte header</b> has no checksum, no router fragmentation and no options in the base header, so routers process it faster. A site’s <b>/48</b> holds 65,536 <b>/64</b> subnets, and hosts can build their own interface ID (<b>EUI-64</b>).',
    A: {
      what: '<p>An IPv6 address is 128 bits written as eight 16-bit hextets in hex. Two compression rules apply:</p><ol><li>Leading zeros in each hextet may be dropped.</li><li>The <b>single longest</b> run of all-zero hextets may be replaced by “::”, once only.</li></ol><p>So 2001:0db8:0000:0000:0000:ff00:0042:8329 becomes 2001:db8::ff00:42:8329. The standard structure is a global routing prefix (often /48 per site), a 16-bit subnet ID (to /64), and a 64-bit <b>interface ID</b>.</p><p><b>Address planning:</b> a /48 site has 2¹⁶ = 65,536 /64 subnets. A sensible plan uses the subnet nibbles hierarchically, for example the first nibble for location, the second for function and the last two for the VLAN: 2001:db8:abcd:1110::/64 = location 1, function 1, VLAN 10. Every LAN gets a /64, which is required for SLAAC.</p><p><b>EUI-64</b> builds the interface ID from a 48-bit MAC:</p><ol><li>Split the MAC in half.</li><li>Insert FFFE in the middle.</li><li>Flip the universal/local bit (0x02 of the first byte).</li></ol><p>00:1A:2B:3C:4D:5E becomes 021A:2BFF:FE3C:4D5E, written 21a:2bff:fe3c:4d5e. With <b>SLAAC</b> a host learns the /64 prefix from a Router Advertisement and appends its interface ID. Privacy extensions use random IDs instead.</p><p><b>Why IPv6 is more efficient, even though its header is longer</b> (40 bytes vs IPv4’s 20–60):</p><ul><li>The header has a <b>fixed length</b> and fewer fields, eight vs twelve, which suits hardware parsing.</li><li>It has <b>no header checksum</b>; link and transport layers already check, so routers need not recompute it at every hop.</li><li>There is <b>no fragmentation by routers</b>; only the source fragments, after path-MTU discovery.</li><li>Options move to <b>extension headers</b>, chained by Next Header, and most routers skip them.</li><li>A <b>flow label</b> supports fast per-flow handling.</li><li>The huge space removes NAT and allows hierarchical aggregation.</li><li>Multicast replaces broadcast.</li></ul><p><b>Transition from IPv4</b> follows a plan:</p><ol><li>Inventory devices and software for IPv6 support.</li><li>Get an allocation and design the address plan.</li><li>Train staff and update security policies, since firewalls need IPv6 rules.</li><li>Run <b>dual stack</b> everywhere possible.</li><li>Use <b>tunnels</b> (6in4, 6to4) across IPv4-only parts and <b>translation</b> (NAT64/DNS64) for IPv6-only clients reaching IPv4 servers.</li><li>Update DNS with AAAA records.</li><li>Pilot one segment, monitor, then expand.</li><li>Retire IPv4 last.</li></ol>',
      why: 'IPv4 is exhausted; every new network design, exam case and cloud deployment now needs an IPv6 plan and an understanding of why its design is faster to route.',
      problem: 'Provide effectively unlimited addresses with simpler, faster forwarding and a safe migration path.',
      where: 'Mobile carriers, cloud providers, ISPs, IoT (6LoWPAN), home routers with dual stack.',
      happens: 'Obtain /48 → plan /64s by location/function/VLAN → routers advertise prefixes → hosts form EUI-64 or random IDs → dual stack + tunnels during transition.',
      model: '<b>Phone numbers:</b> the country code and area code are the routing prefix, the exchange is the subnet, and the last digits are the subscriber, which can be derived from a device’s serial number (EUI-64). Long strings of zeros are written once as “::”, like writing “and so on”.',
      outcomes: ['Compress and expand IPv6 addresses.', 'Compare IPv4 and IPv6 headers.', 'Explain why IPv6 processing is efficient.', 'Plan /64s from a /48.', 'Compute an EUI-64 interface ID.', 'Outline an IPv4-to-IPv6 transition.']
    },
    B: {
      title: 'A /48 for the whole company',
      story: 'The company’s ISP assigned 2001:db8:abcd::/48. The network team used the 16 subnet bits as four nibbles: location (head office 1, branches 2–9), function (users 1, servers 2, management 3), and two nibbles for the VLAN. Head-office users on VLAN 10 got 2001:db8:abcd:1110::/64, and branch-3 servers got 2001:db8:abcd:3220::/64. Even after this structure there was room for 15 locations and 256 VLANs each. A laptop with MAC 00:1A:2B:3C:4D:5E formed the interface ID 21a:2bff:fe3c:4d5e by itself. The migration ran dual stack, with a tunnel over one IPv4-only WAN link and NAT64 for a legacy partner. The first incident was a firewall that allowed everything over IPv6 because nobody had written IPv6 rules.',
      life: [['📞', 'Phone number parts', 'Prefix/subnet/ID.'], ['🏷️', 'Serial-number ID', 'EUI-64.'], ['✂️', 'Writing “::”', 'Compression.'], ['🛣️', 'Dual carriageway', 'Dual stack.'], ['🚇', 'Tunnel under a town', 'Tunnelling.']],
      tech: [['Mobile networks', 'IPv6-only + NAT64', ''], ['Cloud', 'Dual-stack VPCs', ''], ['SLAAC', 'Router Advertisements', ''], ['6LoWPAN', 'IoT', '']],
      map: [['Country/area code', 'Routing prefix', ''], ['Exchange', 'Subnet ID', ''], ['Subscriber', 'Interface ID', ''], ['Two roads', 'Dual stack', '']],
      reality: 'Over 40 % of traffic to large services now arrives over IPv6, mainly from mobile networks.'
    },
    C: {
      intro: 'Compression, headers, plans.',
      math: `<div class="formula">2001:0db8:0000:0000:0000:ff00:0042:8329 → 2001:db8::ff00:42:8329 (one :: only)</div>
        <div class="formula">/48 → /64: 2⁶⁴⁻⁴⁸ = 65 536 subnets · each /64 has 2⁶⁴ interface IDs</div>
        <div class="formula">EUI-64: 00:1A:2B:3C:4D:5E → 02 1A 2B FF FE 3C 4D 5E → 21a:2bff:fe3c:4d5e</div>`,
      diagram: {
        w: 1100, h: 220, title: 'IPv6 address structure', desc: 'Prefix, subnet, interface.',
        nodes: [['g', 10, 80, 420, 60, 'Global routing prefix', '48 bits (from ISP)', 'blue'], ['s', 440, 80, 160, 60, 'Subnet ID', '16 bits', 'green'], ['i', 610, 80, 480, 60, 'Interface ID', '64 bits (EUI-64 / random)', 'purple']],
        edges: []
      },
      legend: [['blue', 'Routing'], ['green', 'Site plan'], ['purple', 'Host']]
    },
    D: {
      intro: 'Compress and expand addresses group by group, compare the IPv4 and IPv6 headers drawn to scale, build an EUI-64 ID from a MAC bit by bit, and lay out a /48 plan by location, function and VLAN. The sliders choose the location and VLAN.',
      whatif: 'Why may “::” appear only once in an address?',
      reality: 'Routers drop packets with unusual extension-header chains more often than standards expect, which slows their adoption.'
    },
    E: [
      ['128-bit notation', 'Hextets, compression.', 'Readable.', '2001:db8::1', 'Address', 'Short form', 'Header.'],
      ['Header', '40 bytes, 8 fields.', 'Fast forwarding.', 'no checksum', 'IPv4 header', 'IPv6 header', 'Efficiency.'],
      ['Efficiency', 'No router fragmentation, ext. headers.', 'Why faster.', 'flow label', 'Design', 'Speed', 'Plan.'],
      ['/48 plan', 'Location, function, VLAN.', 'Hierarchy.', '65 536 /64s', 'Site', 'Subnets', 'Hosts.'],
      ['EUI-64 & SLAAC', 'Self-configured IDs.', 'Plug and play.', 'FFFE + flip bit', 'MAC', 'Interface ID', 'Migrate.'],
      ['Transition', 'Dual stack, tunnels, NAT64.', 'Safe migration.', 'AAAA records', 'IPv4 net', 'IPv6 net', 'Done.']
    ],
    F: [
      { term: 'IPv6 address', alias: ['ipv6', 'ipv6 address', 'hextet', '128-bit'], def: 'A 128-bit address in eight hexadecimal groups.', purpose: 'Vast address space.', how: 'Prefix + interface ID.', example: '2001:db8::1.', related: 'Zero compression', deep: '<p>Link-local fe80::/10, unique-local fc00::/7.</p>' },
      { term: 'Zero compression', alias: ['zero compression', '::', 'compression', 'leading zeros'], def: 'Drop leading zeros; replace one longest zero run with ::.', purpose: 'Shorter notation.', how: 'Only once per address.', example: '2001:db8::ff00:42:8329.', related: 'IPv6 address', deep: '<p>RFC 5952 canonical form: lowercase, longest run.</p>' },
      { term: 'IPv6 header', alias: ['ipv6 header', 'flow label', 'next header', 'hop limit', 'extension header'], def: 'Fixed 40-byte header with 8 fields; options in extension headers.', purpose: 'Fast, simple forwarding.', how: 'Next Header chains extensions.', example: 'No checksum field.', related: 'IPv4 header', deep: '<p>Hop limit replaces TTL.</p>' },
      { term: 'EUI-64', alias: ['eui-64', 'eui64', 'modified eui-64', 'interface id'], def: 'Interface ID from a MAC: insert FFFE, flip the U/L bit.', purpose: 'Stateless unique IDs.', how: 'Split, insert, flip 0x02.', example: '21a:2bff:fe3c:4d5e.', related: 'SLAAC', deep: '<p>Privacy concerns → random IDs (RFC 4941).</p>' },
      { term: 'SLAAC', alias: ['slaac', 'stateless autoconfiguration', 'router advertisement', 'ndp'], def: 'Hosts configure addresses from Router Advertisement prefixes.', purpose: 'No DHCP needed.', how: 'Prefix + interface ID; DAD.', example: '/64 required.', related: 'EUI-64', deep: '<p>DHCPv6 can still supply DNS and more.</p>' },
      { term: 'Dual stack', alias: ['dual stack', 'tunnelling', 'tunneling', '6to4', 'nat64', 'transition'], def: 'Running IPv4 and IPv6 side by side during migration.', purpose: 'Gradual transition.', how: 'Plus tunnels and translation where needed.', example: 'NAT64/DNS64 for IPv6-only clients.', related: 'IPv6 address', deep: '<p>Happy Eyeballs picks the faster path.</p>' },
      { term: '/48 site prefix', alias: ['/48', '/64', 'subnet id', 'address plan'], def: 'Typical site allocation; 16 bits for subnets down to /64.', purpose: 'Hierarchical plans.', how: 'Nibble-aligned fields.', example: 'location·function·VLAN.', related: 'IPv6 address', deep: '<p>Nibble boundaries keep reverse DNS clean.</p>' }
    ],
    G: function () {
      const N = VCS.net, long = '2001:0db8:0000:0000:0000:ff00:0042:8329', v4 = N.HEADERS.v4, v6 = N.HEADERS.v6, b4 = v4.reduce((s, f) => s + f[1], 0) / 8, b6 = v6.reduce((s, f) => s + f[1], 0) / 8;
      return {
        intro: 'Compress an address, compare headers, form an EUI-64 ID and plan a /48.',
        steps: [
          ['Compress', `<div class="calc">${long} → ${N.v6compress(long)}</div>`],
          ['Expand', `<div class="calc">2001:db8::1 → ${N.v6expand('2001:db8::1')}</div>`],
          ['Headers', `<div class="calc">IPv4: ${v4.length} fields, ${b4} bytes min · IPv6: ${v6.length} fields, ${b6} bytes fixed</div>`],
          ['EUI-64', `<div class="calc">00:1A:2B:3C:4D:5E → ${N.eui64('00:1A:2B:3C:4D:5E')}</div>`],
          ['Plan', `<div class="calc">/48 → ${N.v6subnets(48)} /64 subnets · head office users VLAN 10 → 2001:db8:abcd:1110::/64</div>`]
        ],
        result: '<p>The IPv6 header is twice as long but has fewer, fixed fields and no per-hop checksum.</p>',
        interpret: 'Efficiency comes from simplicity, not size.',
        tryit: ['How many /56 blocks in a /48?', '<div class="calc">2⁸ = <span class="hl">256</span></div>'],
        verify: { comp: N.v6compress(long), exp: N.v6expand('2001:db8::1'), eui: N.eui64('00:1A:2B:3C:4D:5E'), subs: N.v6subnets(48), f: [v4.length, v6.length], bytes: [b4, b6] }
      };
    },
    H: {
      tables: [
        { title: 'IPv4 vs IPv6 header', head: ['Aspect', 'IPv4', 'IPv6'], rows: [['Size', '20–60 bytes', '40 bytes fixed'], ['Fields', '12 + options', '8'], ['Checksum', 'Yes, per hop', 'None'], ['Fragmentation', 'Routers and source', 'Source only'], ['Options', 'In header', 'Extension headers'], ['TTL', 'TTL', 'Hop limit'], ['QoS', 'ToS', 'Traffic class + flow label']] },
        { title: '/48 plan (nibbles of the subnet ID)', head: ['Nibble', 'Meaning', 'Example'], rows: [['1st', 'Location', '1 = head office'], ['2nd', 'Function', '1 = users, 2 = servers'], ['3rd–4th', 'VLAN', '10'], ['Result', '/64', '2001:db8:abcd:1110::/64']] },
        { title: 'Transition mechanisms', head: ['Mechanism', 'Use'], rows: [['Dual stack', 'Both protocols on hosts/routers'], ['Tunnel (6in4, 6to4)', 'IPv6 across IPv4-only links'], ['NAT64/DNS64', 'IPv6-only clients → IPv4 servers'], ['Proxies', 'Application-level bridging']] }
      ],
      choose: { options: ['Dual stack', 'Tunnel', 'NAT64'], questions: [['Routers and hosts all support both protocols', [3, 0, 0], [1, 0, 0], 'Simplest.'], ['IPv6 islands joined across an IPv4-only WAN', [0, 3, 0], [0, 1, 0], 'Tunnel.'], ['IPv6-only phones reaching IPv4-only sites', [0, 0, 3], [0, 0, 1], 'Translation.']] }
    },
    I: {
      adv: [['Huge space', 'No NAT needed.'], ['Simpler header', 'Fast forwarding.'], ['SLAAC', 'Plug and play.'], ['Aggregation', 'Hierarchical.']],
      dis: [['Long addresses', 'Hard to read.'], ['Dual operation cost', 'Two policies.'], ['Legacy gaps', 'Old devices.']],
      lim: [['Extension headers dropped', 'In practice.'], ['Security tools lag', 'Rules missing.'], ['Privacy of EUI-64', 'Trackable.']],
      apps: [['Mobile', ''], ['Cloud', ''], ['IoT', ''], ['ISPs', '']]
    },
    J: {
      defs: [['Zero compression', `Replace ${kw('one')} zero run with ::.`], ['EUI-64', `MAC + ${kw('FFFE')}, flip U/L bit.`], ['Dual stack', `Run ${kw('IPv4 and IPv6')} together.`]],
      two: [['Give three reasons IPv6 processing is efficient.', '<p>No checksum, no router fragmentation, fixed header.</p>'], ['How many /64s in a /48?', '<p>65 536.</p>'], ['Why only one ::?', '<p>Otherwise ambiguous.</p>']],
      five: [['Show how to assign a /48 to an organisation’s units.', '<p>Location/function/VLAN nibbles.</p>'], ['Explain EUI-64 with SLAAC.', '<p>FFFE, flip, RA prefix.</p>']],
      ten: [['Compare IPv4 and IPv6 headers, justify IPv6 efficiency, and outline a migration plan.', '<p>Full answer.</p>']],
      numerical: [['IPv6 header bytes?', '<div class="calc"><span class="hl">40</span></div>'], ['EUI-64 of 00:1A:2B:3C:4D:5E?', '<div class="calc"><span class="hl">21a:2bff:fe3c:4d5e</span></div>'], ['/64s in a /48?', '<div class="calc"><span class="hl">65 536</span></div>']],
      marks: '<ul class="mb-0"><li>Header: 3.</li><li>Efficiency: 3.</li><li>Plan/migration: 4.</li></ul>',
      keywords: ['IPv6', '128-bit', 'hextet', 'zero compression', 'fixed header', 'flow label', 'extension header', 'no checksum', 'EUI-64', 'SLAAC', '/48', '/64', 'dual stack', 'tunnelling', 'NAT64']
    },
    K: [
      { t: 'num', q: 'How many /64 subnets fit in a /48?', a: 65536, tol: 0, why: '2¹⁶.' },
      { t: 'num', q: 'How many bytes is the fixed IPv6 base header?', a: 40, tol: 0, why: 'Fixed.' },
      { t: 'mcq', q: 'The compressed form of 2001:0db8:0000:0000:0000:ff00:0042:8329 is…', o: ['2001:db8::ff00:42:8329', '2001:db8:0:0::ff00:42:8329:0', '2001::db8::ff00:42:8329', '2001:db8:ff00:42:8329'], a: 0, why: 'One ::.', no: [null, 'Wrong length.', 'Two ::.', 'Missing zeros.'] },
      { t: 'tf', q: 'True or false: IPv6 routers fragment oversized packets.', a: false, why: 'Source only.' },
      { t: 'tf', q: 'True or false: the IPv6 base header has no checksum.', a: true, why: 'Removed.' },
      { t: 'fill', q: 'EUI-64 inserts the bytes ____ in the middle of the MAC.', a: ['fffe', 'ff:fe', 'ff fe'], why: 'FFFE.' },
      { t: 'match', q: 'Match the IPv4 field to its IPv6 counterpart.', o: [['TTL', 'Hop limit'], ['Protocol', 'Next header'], ['Type of service', 'Traffic class'], ['Options', 'Extension headers']], why: 'Mapping.' },
      { t: 'scn', q: 'Your firewall has IPv4 rules only and you enable dual stack. Risk?', o: ['IPv6 traffic bypasses policy', 'IPv4 stops working', 'DNS fails', 'No risk'], a: 0, why: 'Missing IPv6 rules.', no: [null, 'No.', 'No.', 'Real risk.'] },
      { t: 'mcq', q: 'Flipping which bit is part of EUI-64?', o: ['Universal/local (0x02 of byte 1)', 'Multicast bit', 'Top bit of byte 6', 'None'], a: 0, why: 'U/L bit.', no: [null, 'No.', 'No.', 'One bit flips.'] },
      { t: 'order', q: 'Order a migration plan.', o: ['Inventory and readiness', 'Address plan from the allocation', 'Security policies and training', 'Dual stack with tunnels/NAT64', 'Pilot, monitor, expand'], why: 'Plan.' }
    ],
    L: { scenario: 'Explain why IPv6 is efficient and plan its deployment.', model: '<p>“IPv6 addresses are 128 bits, compressed by dropping leading zeros and one zero run (::). Its 40-byte <b>fixed header</b> with 8 fields has <b>no checksum</b>, <b>no router fragmentation</b> and options moved to extension headers, so forwarding is simpler despite the larger size. A <b>/48</b> gives 65,536 /64s, planned by nibbles: location, function, VLAN. Hosts self-configure via <b>SLAAC</b> with <b>EUI-64</b> or random IDs. For migration: inventory, plan, secure, run <b>dual stack</b> with tunnels and NAT64 where needed, add AAAA records, pilot, then expand.”</p>', checklist: ['Notation', 'Header', 'Efficiency reasons', '/48 plan', 'EUI-64', 'SLAAC', 'Transition', 'Security'] },
    M: {
      myths: [['Longer header = slower.', 'Simpler is faster.', ''], [':: may appear twice.', 'Once.', ''], ['IPv6 needs NAT.', 'Not for space.', ''], ['/64 is wasteful, use /120.', 'SLAAC needs /64.', ''], ['Migration is a flag day.', 'Gradual dual stack.', '']],
      sheet: { def: '128-bit addresses, simple header, /48 → /64.', flow: 'prefix /48 → subnet /64 → interface ID', points: ['One :: only.', '40 B, 8 fields.', 'No checksum.', 'Source-only fragmentation.', 'EUI-64 FFFE + flip.', 'Dual stack + tunnels.'], keywords: ['IPv6', 'EUI-64', 'SLAAC', 'dual stack'], formula: '2^(64−48) = 65 536' }
    }
  });
})();
