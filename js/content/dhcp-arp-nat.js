/* VisualCS content — DHCP, ARP and NAT: how a host joins a LAN (DHCP DORA, lease renewal T1/T2), finds the gateway's MAC with ARP (broadcast request, unicast reply, cache, gratuitous ARP), and reaches the internet through port address translation (mapping table, inbound matching, port forwarding, NAT traversal), with the per-hop MAC and IP headers (sections A–M). Simulation: js/viz/dhcp-arp-nat.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('dhcp-arp-nat', {
    tagline: 'When a laptop joins Wi-Fi, three protocols run before the first web page loads. <b>DHCP</b> leases it an address in four broadcasts and replies (Discover, Offer, Request, Ack), together with the subnet mask, gateway and DNS server. The laptop renews at half the lease (T1) and rebinds at 87.5% (T2). To send anything off the subnet it needs the gateway’s MAC address, so <b>ARP</b> broadcasts “who has 192.168.1.1?” and caches the unicast reply. The home router then applies <b>NAT</b> (port address translation): it rewrites 192.168.1.100:51000 to 203.0.113.5:40000, remembers the mapping so replies find their way back, and drops unsolicited inbound packets because no mapping exists. That is why one public IPv4 address can serve a whole house, and why hosting a server at home needs port forwarding.',
    A: {
      what: '<p>The plumbing between a device and the internet:</p><ul><li><b>DHCP</b> (RFC 2131) runs over UDP, client port 68 and server port 67. <i>DORA</i>: DISCOVER (broadcast from 0.0.0.0), OFFER, REQUEST (broadcast, naming the chosen server so the others withdraw their offers), ACK. Options carry the subnet mask, router (gateway), DNS servers and lease time. At <b>T1 = 50%</b> of the lease the client renews by unicast with its server, and at <b>T2 = 87.5%</b> it rebinds by broadcast to any server. A relay agent forwards DHCP across subnets. With no server, many OSes self-assign 169.254.x.x (link-local).</li><li><b>ARP</b> (RFC 826) maps IPv4 → MAC on a LAN. A request is broadcast to ff:ff:ff:ff:ff:ff, the reply is unicast, and results are cached for minutes. A host ARPs for the destination itself if it is on the same subnet, otherwise for the <b>default gateway</b>. Gratuitous ARP announces an address (and detects conflicts). ARP has no authentication, so spoofing enables man-in-the-middle attacks, which dynamic ARP inspection blocks. IPv6 replaces ARP with Neighbor Discovery (ICMPv6).</li><li><b>NAT / PAT</b>: private addresses (RFC 1918: 10/8, 172.16/12, 192.168/16) are rewritten to a public address and port. The table maps (protocol, inside IP, inside port) ↔ public port, and inbound packets are translated only if they match a mapping. Port forwarding adds static mappings. NAT breaks end-to-end addressing, which complicates peer-to-peer traffic. NAT traversal uses STUN, TURN and ICE (as in WebRTC). Carrier-grade NAT (shared address space 100.64/10) adds a second layer at the ISP.</li><li><b>Per-hop headers</b>: MAC addresses change at every router hop, while IP addresses stay end to end except where NAT rewrites them.</li></ul>',
      why: 'These protocols explain the most common connectivity failures: no address (169.254.x.x), a wrong gateway, duplicate IPs, ARP spoofing on public Wi-Fi, and why you can’t reach a device at home from outside. They are also core exam and interview material.',
      problem: 'Configure hosts automatically, find link-layer addresses for IP next hops, and share scarce public IPv4 addresses among many private devices.',
      where: 'Every home router (DHCP server, NAT, DNS forwarder), enterprise networks (DHCP relays, ARP inspection), cloud VPCs (managed DHCP, NAT gateways), mobile networks (carrier-grade NAT) and WebRTC (NAT traversal).',
      happens: 'link up → DHCP DORA → address + gateway + DNS → ARP for gateway → frames to gateway MAC → NAT rewrites source IP:port → reply matched back → periodic lease renewal.',
      model: '<b>Moving into a flat in a large building.</b> DHCP is the front desk assigning you a flat number for a fixed term (renew halfway). ARP is shouting in the corridor “who is the caretaker?” and noting the reply. NAT is the building’s mailroom: outgoing letters get the building’s street address and a reference number, so replies quoting that number reach your flat, while letters with no reference are returned to sender.',
      outcomes: ['Trace DHCP DORA with ports and addresses.', 'Compute lease timers T1 and T2.', 'Explain ARP request, reply and caching.', 'Decide whether a host ARPs for the target or the gateway.', 'Build a NAT translation table.', 'Explain why unsolicited inbound traffic is dropped.']
    },
    B: {
      title: 'The printer that stole the gateway',
      story: 'An office’s internet kept failing for a few minutes at a time. A capture showed ARP replies claiming 192.168.1.1, the gateway, was at the MAC address of a newly installed printer that someone had configured by hand with the gateway’s address. Hosts that cached the printer’s MAC sent all their traffic to it. Removing the static address fixed it. Afterwards the team enabled DHCP snooping and dynamic ARP inspection on the switches so that only the real gateway could answer for that IP, which also protects against deliberate ARP spoofing.',
      life: [['🏢', 'Front desk assigns a flat for a term', 'DHCP lease.'], ['📣', 'Shouting “who is the caretaker?”', 'ARP broadcast.'], ['📒', 'Writing the answer down', 'ARP cache.'], ['📬', 'Mailroom adds a reference number', 'NAT port mapping.'], ['↩️', 'Unknown reference → returned', 'Inbound dropped.']],
      tech: [['dnsmasq / ISC Kea', 'DHCP servers', ''], ['arp -a / ip neigh', 'View ARP cache', ''], ['iptables / nftables MASQUERADE', 'Linux NAT', ''], ['STUN / TURN / ICE', 'NAT traversal', ''], ['DHCP snooping, DAI', 'Switch security', '']],
      map: [['Front desk', 'DHCP server', ''], ['Flat number', 'IP address', ''], ['Corridor shout', 'ARP request', ''], ['Mailroom', 'NAT router', ''], ['Reference number', 'Public port', '']],
      reality: 'IPv6 avoids most NAT, because every device can have a global address. Hosts configure themselves with SLAAC or DHCPv6, and ARP is replaced by Neighbor Discovery.'
    },
    C: {
      intro: 'From link-up to the first packet on the internet.',
      math: `<div class="formula">T1 = 0.5 × lease (renew, unicast) · T2 = 0.875 × lease (rebind, broadcast) · 86 400 s → 43 200 s, 75 600 s</div>
        <div class="formula">same subnet ⇔ (src AND mask) = (dst AND mask) → ARP for dst, else ARP for gateway</div>
        <div class="formula">NAT: (proto, inside IP, inside port) ↔ public port · inbound accepted only if the public port is mapped</div>`,
      diagram: {
        w: 1100, h: 220, title: 'Home network path', desc: 'Private LAN behind a NAT router.',
        nodes: [['h', 20, 80, 190, 60, 'Laptop', '192.168.1.100', 'blue'], ['r', 300, 60, 260, 100, 'Home router', 'DHCP server · ARP · NAT', 'purple'], ['i', 650, 80, 170, 60, 'ISP', '203.0.113.5 public', 'amber'], ['s', 900, 80, 170, 60, 'Server', '198.51.100.7:443', 'green']],
        edges: [['h', 'r', 'LAN'], ['r', 'i', 'WAN'], ['i', 's', 'internet']]
      },
      legend: [['purple', 'Router functions'], ['blue', 'Private address']]
    },
    D: {
      intro: 'A laptop joins the LAN. Step through DHCP DORA, the lease timers, ARP for the gateway (miss, then cache hit), NAT mappings for four outbound flows (one reused), translation of a reply, a dropped unsolicited packet, and the MAC and IP headers before and after the router. The slider sets the lease length.',
      whatif: 'Set the lease to 1 hour. When does the client first try to renew, and when does it broadcast to any server?',
      reality: 'Real NATs choose ports differently (some preserve the inside port) and time out idle UDP mappings in tens of seconds, which is why apps send keep-alives.'
    },
    E: [
      ['DHCP DORA', 'Four messages.', 'Get an address.', 'DISCOVER 0.0.0.0:68 → 255.255.255.255:67 · OFFER 192.168.1.100 · REQUEST · ACK', 'Link up', 'IP, mask, gateway, DNS', 'Timers.'],
      ['Lease timers', 'Renew and rebind.', 'Keep the address.', 'lease 86 400 s → T1 43 200 s (unicast renew) · T2 75 600 s (broadcast rebind)', 'Lease', 'T1, T2', 'ARP.'],
      ['ARP', 'IP → MAC.', 'Reach the next hop.', 'who has 192.168.1.1? (broadcast) → is at aa:aa:aa:00:00:01 (unicast) → next lookup hits cache', 'Gateway IP', 'MAC', 'NAT.'],
      ['NAT mappings', 'Rewrite source IP:port.', 'Share one address.', '.100:51000 → :40000 · .101:51000 → :40001 · .100:51001 → :40002 · repeat flow reuses :40000', 'Flows', 'Table', 'Inbound.'],
      ['Inbound matching', 'Replies vs strangers.', 'Implicit firewall.', 'reply to :40001 → 192.168.1.101:51000 · unsolicited packet to :41234 → dropped', 'Inbound', 'Verdict', 'Headers.'],
      ['Headers per hop', 'MAC changes, IP may too.', 'Encapsulation.', 'LAN frame: laptop MAC → router MAC, IP .100 → server · WAN: router → ISP MAC, IP 203.0.113.5:40000 → server', 'Packet', 'Rewrites', 'Use.']
    ],
    F: [
      { term: 'DHCP', alias: ['dhcp', 'dynamic host configuration protocol', 'dora', 'discover', 'offer', 'request', 'dhcp ack', 'lease', 'dhcp relay'], def: 'A protocol that leases IP configuration to hosts.', purpose: 'Zero-touch addressing.', how: 'DISCOVER, OFFER, REQUEST, ACK over UDP 67/68 with options for mask, router, DNS, lease.', example: 'Laptop gets 192.168.1.100 for 24 h.', related: 'Lease timers', deep: '<p>Relay agents (ip helper) forward broadcasts to a central server and add the subnet so it picks the right pool.</p>' },
      { term: 'Lease timers', alias: ['lease timers', 't1', 't2', 'renew', 'rebind', 'lease time', 'apipa', 'link-local'], def: 'Points in a lease when the client renews (T1) and rebinds (T2).', purpose: 'Keep addresses while servers can reclaim unused ones.', how: 'T1 = 50% unicast renew; T2 = 87.5% broadcast rebind; expiry → stop using the address.', example: '24 h → 12 h and 21 h.', related: 'DHCP', deep: '<p>Without any DHCP reply, many systems self-assign 169.254.0.0/16 (link-local) and work only on the local link.</p>' },
      { term: 'ARP', alias: ['arp', 'address resolution protocol', 'arp request', 'arp reply', 'arp cache', 'gratuitous arp', 'mac address'], def: 'Maps an IPv4 address to a MAC address on the local link.', purpose: 'Frames need a destination MAC.', how: 'Broadcast request, unicast reply, cache the result.', example: 'who has 192.168.1.1? → aa:aa:aa:00:00:01.', related: 'Default gateway', deep: '<p>IPv6 uses Neighbor Discovery (ICMPv6 neighbor solicitation and advertisement) instead.</p>' },
      { term: 'Default gateway', alias: ['default gateway', 'gateway', 'next hop', 'same subnet', 'subnet mask', 'router'], def: 'The router a host sends off-subnet traffic to.', purpose: 'Reach other networks.', how: 'If (dst AND mask) ≠ (src AND mask), send the frame to the gateway’s MAC.', example: 'To 198.51.100.7, ARP for 192.168.1.1.', related: 'ARP', deep: '<p>The IP header still names the final destination; only the frame’s MAC targets the gateway.</p>' },
      { term: 'NAT and PAT', alias: ['nat', 'pat', 'network address translation', 'port address translation', 'masquerade', 'napt', 'translation table', 'cgnat'], def: 'Rewriting private source addresses (and ports) to a public address.', purpose: 'Share scarce IPv4 addresses.', how: 'Keep a table of inside IP:port ↔ public port; translate replies back.', example: '192.168.1.100:51000 ↔ 203.0.113.5:40000.', related: 'Port forwarding', deep: '<p>Carrier-grade NAT puts customers behind an ISP-level NAT using 100.64.0.0/10.</p>' },
      { term: 'Port forwarding', alias: ['port forwarding', 'static nat', 'dmz host', 'upnp', 'inbound connection'], def: 'A static NAT mapping that sends inbound traffic on a public port to an inside host.', purpose: 'Host servers behind NAT.', how: 'Configure public port → inside IP:port.', example: 'Public :8443 → 192.168.1.50:443.', related: 'NAT and PAT', deep: '<p>UPnP IGD and PCP let devices request mappings automatically, at a security cost.</p>' },
      { term: 'NAT traversal', alias: ['nat traversal', 'stun', 'turn', 'ice', 'hole punching', 'webrtc'], def: 'Techniques to connect peers that are both behind NAT.', purpose: 'Peer-to-peer media and games.', how: 'STUN discovers the public mapping; hole punching opens both sides; TURN relays when that fails.', example: 'WebRTC video calls.', related: 'NAT and PAT', deep: '<p>Symmetric NATs (a new mapping per destination) defeat hole punching, so TURN relays are needed.</p>' }
    ],
    G: function () {
      const N = VCS.tnet, d = N.dhcpRun(), a = N.arpRun(), n = N.natDemo();
      return {
        intro: `LAN 192.168.1.0/24, router ${N.LAN.gwIp} (${N.LAN.gwMac}), public address ${N.LAN.publicIp}. The laptop’s MAC is ${N.LAN.hostMac}.`,
        steps: [
          ['DHCP DORA', `<div class="calc">${d.msgs.map(m => `${m[0]}: ${m[2]}`).join(' · ')} → address <span class="hl">${d.ip}</span></div>`],
          ['Lease timers', `<div class="calc">lease ${d.lease} s → T1 = 0.5 × ${d.lease} = <span class="hl">${d.t1}</span> s · T2 = 0.875 × ${d.lease} = <span class="hl">${d.t2}</span> s</div>`],
          ['ARP for the gateway', `<div class="calc">${a.steps.map(s => `${s[0]}: ${s[2]}`).join(' · ')}</div>`],
          ['NAT outbound', `<div class="calc">${n.N.log.slice(0, 4).map(l => `${l[0]}: ${l[1]}`).join(' · ')}</div>`],
          ['NAT inbound', `<div class="calc">${n.N.log.slice(4).map(l => `${l[0]}: ${l[1]} ${l[2]}`).join(' · ')}</div>`],
          ['Same subnet?', '<div class="calc">192.168.1.100 AND 255.255.255.0 = 192.168.1.0 · 198.51.100.7 AND mask = 198.51.100.0 → different → send to gateway MAC</div>']
        ],
        result: `<p>The laptop leases ${d.ip}, renews at ${d.t1} s, learns the gateway MAC with one broadcast and reuses the cache after that. NAT holds ${n.N.table.size} mappings for 4 flows (one reused), translates the reply to ${n.back.dst}:${n.back.dport} and drops the unsolicited packet.</p>`,
        interpret: 'If a host has 169.254.x.x, DHCP failed. If it can reach local hosts but not the internet, check the gateway and ARP. If outsiders can’t reach a home server, add port forwarding or use IPv6.',
        tryit: ['A lease of 8 hours. When are T1 and T2?', '<div class="calc">T1 = <span class="hl">4 h</span> · T2 = <span class="hl">7 h</span></div>'],
        verify: { ip: d.ip, timers: [d.t1, d.t2], arp: a.steps.map(s => s[0].split(' ')[0] + ' ' + s[0].split(' ')[1]), table: [...n.N.table.entries()], back: n.back, stray: n.stray }
      };
    },
    H: {
      tables: [
        { title: 'DORA messages', head: ['Message', 'From → to', 'Addressing', 'Purpose'], rows: [['DISCOVER', 'client → all', '0.0.0.0:68 → 255.255.255.255:67', 'Find servers'], ['OFFER', 'server → client', 'server:67 → client:68', 'Propose an address'], ['REQUEST', 'client → all', '0.0.0.0:68 → 255.255.255.255:67', 'Accept one offer'], ['ACK', 'server → client', 'server:67 → client:68', 'Confirm the lease']] },
        { title: 'Private and special IPv4 ranges', head: ['Range', 'Use'], rows: [['10.0.0.0/8', 'Private (RFC 1918)'], ['172.16.0.0/12', 'Private (RFC 1918)'], ['192.168.0.0/16', 'Private (RFC 1918)'], ['100.64.0.0/10', 'Carrier-grade NAT shared space'], ['169.254.0.0/16', 'Link-local (self-assigned)']] }
      ],
      choose: { options: ['Check DHCP', 'Check ARP / gateway', 'Add port forwarding', 'Use STUN/TURN or IPv6'], questions: [['Does the host show a 169.254.x.x address?', [3, 0, 0, 0], [0, 1, 1, 1], 'No lease.'], ['Can it reach local hosts but not the internet?', [0, 3, 0, 0], [1, 0, 1, 1], 'Gateway path.'], ['Must outsiders reach a server at home?', [0, 0, 3, 1], [1, 1, 0, 0], 'Inbound mapping.'], ['Are two peers both behind NAT?', [0, 0, 1, 3], [1, 1, 0, 0], 'Traversal.']] }
    },
    I: {
      adv: [['Plug-and-play', 'DHCP configures everything.'], ['Fast local delivery', 'ARP caches MACs.'], ['Address sharing', 'NAT stretches IPv4.'], ['Implicit filtering', 'No mapping, no entry.']],
      dis: [['No authentication', 'Rogue DHCP and ARP spoofing.'], ['Breaks end-to-end', 'NAT complicates P2P.'], ['State in the router', 'Table limits and timeouts.']],
      lim: [['Broadcast scope', 'DHCP and ARP stay on one link without relays.'], ['NAT is not a firewall policy', 'Use real rules.'], ['Port exhaustion', 'About 64 K ports per public IP per protocol.']],
      apps: [['Home and office LANs', ''], ['Cloud NAT gateways', ''], ['Mobile carrier networks', ''], ['WebRTC', '']]
    },
    J: {
      defs: [['DHCP', `Leases IP ${kw('configuration')} to hosts.`], ['ARP', `Resolves an IPv4 address to a ${kw('MAC')} address.`], ['PAT', `NAT that also ${kw('rewrites ports')} to share one address.`]],
      two: [['Why is the DHCP DISCOVER sent from 0.0.0.0 to 255.255.255.255?', '<p>The client has no address yet and doesn’t know the server, so it broadcasts.</p>'], ['When does a host ARP for the gateway instead of the destination?', '<p>When the destination is on a different subnet according to the mask.</p>'], ['Why does NAT drop unsolicited inbound packets?', '<p>No mapping says which inside host should receive them.</p>']],
      five: [['Trace a laptop from link-up to its first HTTPS packet leaving a home router.', '<p>DHCP DORA gives 192.168.1.100/24, gateway 192.168.1.1 and DNS. The server 198.51.100.7 is off-subnet, so the laptop ARPs for 192.168.1.1 and gets aa:aa:aa:00:00:01. It sends a frame to that MAC containing IP 192.168.1.100:51000 → 198.51.100.7:443. The router creates a NAT mapping to 203.0.113.5:40000 and forwards the packet with a new source and new MACs on the WAN.</p>'], ['Build the NAT table for flows .100:51000, .101:51000 and .100:51001, and explain the reply and an unsolicited packet.', '<p>Mappings :40000, :40001 and :40002. A reply to :40001 is translated to 192.168.1.101:51000. A packet to :41234 matches nothing and is dropped.</p>']],
      ten: [['Explain how DHCP, ARP and NAT let a device on a private LAN reach internet servers, including message flows, timers, caching, translation tables and failure modes.', '']],
      numerical: [['Lease 3 600 s: T1 and T2?', '<div class="calc"><span class="hl">1 800 s and 3 150 s</span></div>'], ['Is 192.168.1.200 on the same /24 as 192.168.1.100?', '<div class="calc"><span class="hl">Yes</span> → ARP for it directly</div>'], ['Roughly how many simultaneous TCP mappings can one public IP give one destination IP:port?', '<div class="calc">≈ <span class="hl">64 000</span> (port space)</div>']],
      marks: '<ul class="mb-0"><li>DORA: 2.</li><li>Timers: 1.</li><li>ARP: 2.</li><li>Gateway decision: 1.</li><li>NAT table: 2.</li><li>Inbound / traversal: 2.</li></ul>',
      keywords: ['DHCP', 'DORA', 'lease', 'T1', 'T2', 'ARP', 'broadcast', 'MAC', 'gateway', 'NAT', 'PAT', 'port forwarding', 'STUN']
    },
    K: [
      { t: 'mcq', q: 'Which DHCP message does the client broadcast first?', o: ['DISCOVER', 'OFFER', 'REQUEST', 'ACK'], a: 0, why: 'DORA starts with Discover.', no: [null, 'Sent by servers.', 'Comes third.', 'Comes last, from the server.'] },
      { t: 'tf', q: 'True or false: an ARP reply is normally sent as a broadcast.', a: false, why: 'Replies are unicast.' },
      { t: 'fill', q: 'DHCP clients use UDP port ____ and servers use port 67.', a: ['68'], why: 'Client port.' },
      { t: 'num', q: 'A 24-hour DHCP lease: at what hour is T2?', a: 21, tol: 0, why: '0.875 × 24.' },
      { t: 'order', q: 'Order the first packets of a newly connected laptop.', o: ['DHCP DISCOVER', 'DHCP OFFER', 'DHCP REQUEST', 'DHCP ACK', 'ARP request for the gateway'], why: 'Address, then next hop.' },
      { t: 'match', q: 'Match the protocol to its job.', o: [['DHCP', 'Assign IP configuration'], ['ARP', 'IP → MAC on a LAN'], ['NAT', 'Private ↔ public address'], ['STUN', 'Discover your public mapping']], why: 'Roles.' },
      { t: 'mcq', q: 'A laptop sends to 198.51.100.7 from 192.168.1.100/24. Which MAC goes in the frame’s destination?', o: ['The default gateway’s MAC', '198.51.100.7’s MAC', 'ff:ff:ff:ff:ff:ff', 'The DNS server’s MAC'], a: 0, why: 'Off-subnet → gateway.', no: [null, 'Not on the LAN.', 'Only for ARP requests.', 'Unrelated.'] },
      { t: 'scn', q: 'A host shows the address 169.254.37.12 and can’t reach anything beyond the LAN. Most likely cause?', o: ['No DHCP server answered', 'ARP cache is full', 'NAT table overflow', 'DNS is down'], a: 0, why: 'Self-assigned link-local.', no: [null, 'Wouldn’t change the address.', 'Address would still be valid.', 'Address would still be leased.'] },
      { t: 'tf', q: 'True or false: without port forwarding, a home NAT drops new inbound TCP connections from the internet.', a: true, why: 'No mapping exists.' },
      { t: 'mcq', q: 'Which attack sends forged ARP replies to redirect traffic?', o: ['ARP spoofing (poisoning)', 'SYN flood', 'DNS amplification', 'Smurf attack'], a: 0, why: 'Poisoned caches.', no: [null, 'TCP handshake attack.', 'Uses UDP reflection.', 'ICMP broadcast attack.'] }
    ],
    L: { scenario: 'Explain what happens between connecting a laptop to Wi-Fi and its first packet reaching a web server.', model: '<p>“First DHCP runs over UDP 68 to 67. The laptop broadcasts DISCOVER from 0.0.0.0, a server OFFERs 192.168.1.100 with mask, gateway and DNS, the laptop broadcasts REQUEST to accept it, and the server ACKs. With a 24-hour lease it renews at 12 hours (T1) and rebinds at 21 (T2). The web server is off-subnet, so the laptop ARPs for the gateway: a broadcast ‘who has 192.168.1.1’, a unicast reply with its MAC, cached afterwards. The frame goes to the gateway’s MAC while the IP header still names the server. The router’s NAT rewrites 192.168.1.100:51000 to 203.0.113.5:40000 and records the mapping, so the reply to port 40000 is translated back. A packet to an unmapped port is dropped, so a home server needs port forwarding, and peer-to-peer apps need STUN or TURN.”</p>', checklist: ['DORA with ports', 'T1/T2', 'ARP broadcast/unicast', 'Gateway decision', 'NAT table', 'Inbound behaviour'] },
    M: {
      myths: [['NAT is a firewall.', 'It drops unmapped traffic by accident, not by policy.', ''], ['ARP crosses routers.', 'It stays on one link.', ''], ['DHCP gives an address forever.', 'Leases expire unless renewed.', ''], ['The IP destination changes at each hop.', 'MACs change; IP stays (except NAT).', ''], ['IPv6 needs NAT too.', 'Global addresses make it unnecessary.', '']],
      sheet: { def: 'DHCP configures, ARP resolves next-hop MACs, NAT shares a public address.', flow: 'DISCOVER → OFFER → REQUEST → ACK → ARP gateway → NAT out → reply in', points: ['UDP 68 → 67, broadcast.', 'T1 50%, T2 87.5%.', 'ARP request broadcast, reply unicast.', 'Off-subnet → gateway MAC.', 'NAT table: inside IP:port ↔ public port.', 'Unmapped inbound → dropped.'], keywords: ['DORA', 'lease', 'ARP', 'gateway', 'PAT'] }
    }
  });
})();
