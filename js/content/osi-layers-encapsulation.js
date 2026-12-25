/* VisualCS content — the OSI 7-layer and TCP/IP models: what each layer does, encapsulation and PDUs, which layers each device processes along an end-to-end path (home ADSL with NAT, office Wi-Fi through a core switch, 4G), the protocols involved in fetching a URL with their connection style and layer, and connection-oriented vs connectionless service (sections A–M). Simulation: js/viz/osi-layers-encapsulation.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('osi-layers-encapsulation', {
    tagline: 'Networking is split into <b>layers</b>, each offering a service to the one above. On the way down, every layer <b>encapsulates</b> the data in its own header (segment → packet → frame → bits). Along a path, <b>end hosts</b> process all seven layers, <b>routers</b> up to layer 3, <b>switches and access points</b> up to layer 2, and a <b>NAT</b> device reaches into layer 4.',
    A: {
      what: '<p>The <b>OSI reference model</b> has seven layers:</p><ol><li><b>Physical</b>: bits as signals.</li><li><b>Data link</b>: frames between neighbours, with MAC addresses and error detection.</li><li><b>Network</b>: packets routed end to end, with IP addresses.</li><li><b>Transport</b>: process-to-process delivery with ports; TCP is reliable and connection-oriented, UDP is connectionless.</li><li><b>Session</b>: dialogue control.</li><li><b>Presentation</b>: encoding and encryption.</li><li><b>Application</b>: HTTP, DNS, SMTP and so on.</li></ol><p>The <b>TCP/IP model</b> merges layers 5–7 into an application layer and layers 1–2 into a link layer.</p><p><b>Encapsulation:</b> the sender’s application data gets a TCP header (a <b>segment</b>), then an IP header (a <b>packet</b>), then a link header and an FCS trailer (a <b>frame</b>), and is sent as <b>bits</b>. Each receiving layer strips its own header, so peer layers talk “virtually” through their headers.</p><p><b>Devices along a path</b> work at different layers:</p><ul><li>A laptop and a web server run all seven layers.</li><li>A Wi-Fi access point and an Ethernet switch forward frames by MAC address (layers 1–2).</li><li>A router forwards packets by IP address (layers 1–3), rewriting the link header at every hop.</li><li>A NAT router or firewall also rewrites ports (layer 4).</li></ul><p>Two examples:</p><ul><li><b>Home ADSL with NAT at the ISP router:</b> laptop (7) → ADSL modem (1–2) → DSLAM (1–2) → ISP router with NAT (1–4) → core routers (1–3) → web server (7).</li><li><b>Office Wi-Fi:</b> laptop (7) → access point (2) → core switch (2) → firewall/router (3–4) → ISP router (3) → server (7).</li></ul><p><b>Fetching a URL</b> involves several protocols, many invisible to the user:</p><ul><li>DHCP (address configuration) and ARP (gateway MAC), both connectionless;</li><li>DNS over UDP, connectionless, at the application layer;</li><li>TCP, connection-oriented, at the transport layer;</li><li>TLS for security;</li><li>HTTP, the application protocol;</li><li>IP underneath, connectionless and best-effort.</li></ul><p><b>Connection-oriented</b> service sets up state (TCP’s three-way handshake) and gives reliable, ordered delivery. <b>Connectionless</b> service (UDP, IP) sends independent datagrams with no setup, which suits short queries, streaming and broadcasts.</p>',
      why: 'Layering lets each technology change independently (Wi-Fi to 4G without touching HTTP) and gives a precise vocabulary for troubleshooting: which layer is failing?',
      problem: 'Make many independently built technologies interoperate end to end.',
      where: 'Every network: troubleshooting, device design, firewalls (layer 3/4/7), switch vs router choice.',
      happens: 'Application data → add headers layer by layer → bits → each hop strips/rewrites up to its layer → receiver strips all headers → data.',
      model: '<b>Posting a letter:</b> you write the letter (application), put it in an envelope with a room number (transport port), address the envelope to a building (network), and a courier carries it van by van (data link), each van with its own label that changes at every depot (router).',
      outcomes: ['Name the seven OSI layers and their jobs.', 'Map OSI to TCP/IP.', 'Trace encapsulation and PDUs.', 'State which layers each device processes.', 'List the protocols behind a URL fetch.', 'Contrast connection-oriented and connectionless service.']
    },
    B: {
      title: 'Why the page did not load',
      story: 'A help desk got the complaint “the internet is down” three times in one morning and diagnosed each by layer. A cable had been knocked loose, so the NIC showed no link: physical. The second laptop had joined the wrong Wi-Fi, so it had no DHCP lease and an address of 169.254.x.x: link/network configuration. The third reached IP addresses but not names; the DNS server was down, an application-layer service over connectionless UDP. In every case the browser said the same thing. Walking up the layers (link light, IP address, ping the gateway, ping an IP outside, resolve a name, then fetch the page) found each fault in minutes. The access point and switch could not have caused the third fault, because they never look above layer 2.',
      life: [['✉️', 'Letter in envelopes', 'Encapsulation.'], ['🏢', 'Building address', 'IP.'], ['🚪', 'Room number', 'Port.'], ['🚚', 'Van labels per depot', 'Link headers per hop.'], ['📞', 'Phone call vs postcard', 'Connection vs connectionless.']],
      tech: [['Wireshark', 'Layer-by-layer decoding', ''], ['Switches', 'Layer 2', ''], ['Routers', 'Layer 3', ''], ['Firewalls/NAT', 'Layer 3–4 (and 7)', '']],
      map: [['Envelope nesting', 'Encapsulation', ''], ['Depot relabelling', 'Per-hop link header', ''], ['Room number', 'Port', ''], ['Phone call', 'TCP connection', '']],
      reality: 'Real stacks blur the upper OSI layers: TLS sits between TCP and HTTP and is often called “layer 5–6”, while QUIC moves transport functions into user space over UDP.'
    },
    C: {
      intro: 'Layers, PDUs and device reach.',
      math: `<div class="formula">PDU: application data → segment (TCP hdr) → packet (IP hdr) → frame (link hdr + FCS) → bits</div>
        <div class="formula">device reach: host 1–7 · switch/AP 1–2 · router 1–3 · NAT/firewall 1–4 (L7 for proxies)</div>
        <div class="formula">overhead = headers / (headers + payload) · e.g. 20 + 20 + 18 bytes on 1460 bytes ≈ 3.8 %</div>`,
      diagram: {
        w: 1100, h: 220, title: 'Home ADSL path', desc: 'Each device processes only up to its layer.',
        nodes: [['h', 10, 80, 150, 60, 'Laptop', 'L1–7', 'blue'], ['m', 190, 80, 150, 60, 'ADSL modem', 'L1–2', 'green'], ['d', 370, 80, 150, 60, 'DSLAM', 'L1–2', 'green'], ['n', 550, 80, 170, 60, 'ISP router + NAT', 'L1–4', 'amber'], ['c', 750, 80, 150, 60, 'Core router', 'L1–3', 'purple'], ['s', 930, 80, 150, 60, 'Web server', 'L1–7', 'blue']],
        edges: [['h', 'm', ''], ['m', 'd', ''], ['d', 'n', ''], ['n', 'c', ''], ['c', 's', '']]
      },
      legend: [['blue', 'End hosts'], ['green', 'Layer 2'], ['amber', 'NAT'], ['purple', 'Layer 3']]
    },
    D: {
      intro: 'Watch an HTTP request get wrapped header by header, then follow it along a path where each device lights up only the layers it processes; finally list the protocols a URL fetch needs. The slider picks the path: home ADSL, office Wi-Fi or 4G.',
      whatif: 'Which devices on the office path would notice if the TCP port changed?',
      reality: 'Layer-3 switches and next-generation firewalls deliberately cross layers for speed and inspection.'
    },
    E: [
      ['Layers', 'Seven OSI, four TCP/IP.', 'Separation of concerns.', 'L3 = network', 'Stack', 'Roles', 'Wrap.'],
      ['Encapsulation', 'Headers on the way down.', 'Peer protocols.', 'segment → packet → frame', 'Data', 'Bits', 'Hops.'],
      ['Devices', 'Reach per device.', 'Where processing stops.', 'switch L2, router L3', 'Path', 'Layer map', 'Scenarios.'],
      ['Scenarios', 'Home, office, mobile.', 'End to end.', 'NAT at ISP', 'Path', 'Interactions', 'Protocols.'],
      ['URL protocols', 'DHCP, ARP, DNS, TCP, TLS, HTTP.', 'Hidden helpers.', 'DNS over UDP', 'URL', 'Protocol list', 'Service type.'],
      ['Connection types', 'Oriented vs connectionless.', 'Choose service.', 'TCP vs UDP', 'Needs', 'Choice', 'Done.']
    ],
    F: [
      { term: 'OSI model', alias: ['osi model', 'osi', 'seven layers', '7-layer'], def: 'A seven-layer reference model for network communication.', purpose: 'Common vocabulary.', how: 'Each layer serves the one above.', example: 'L3 network, L4 transport.', related: 'TCP/IP model', deep: '<p>A reference model; TCP/IP is what runs.</p>' },
      { term: 'TCP/IP model', alias: ['tcp/ip model', 'internet model', 'four layers'], def: 'Link, internet, transport and application layers.', purpose: 'The Internet’s actual stack.', how: 'Merges OSI 5–7 and 1–2.', example: 'HTTP/TCP/IP/Ethernet.', related: 'OSI model', deep: '<p>Sometimes drawn as five layers with physical separate.</p>' },
      { term: 'Encapsulation', alias: ['encapsulation', 'header', 'pdu', 'protocol data unit', 'decapsulation'], def: 'Each layer wraps the data from above in its own header (and trailer).', purpose: 'Layer independence.', how: 'Add on send, strip on receive.', example: 'Segment inside packet inside frame.', related: 'OSI model', deep: '<p>Tunnels encapsulate packets in packets.</p>' },
      { term: 'Router vs switch', alias: ['router', 'switch', 'access point', 'layer 2 device', 'layer 3 device'], def: 'Switches/APs forward frames by MAC (L2); routers forward packets by IP (L3).', purpose: 'Know where decisions happen.', how: 'Look at the right header.', example: 'Router rewrites the link header each hop.', related: 'NAT', deep: '<p>Layer-3 switches do both in hardware.</p>' },
      { term: 'NAT', alias: ['nat', 'network address translation', 'pat', 'port translation'], def: 'Rewriting private addresses (and ports) to a shared public address.', purpose: 'Conserve IPv4 addresses.', how: 'Translation table of (inside IP:port) ↔ (outside port).', example: 'NAT at the ISP router.', related: 'IPv4 subnetting', deep: '<p>Breaks end-to-end addressing; CGNAT does it at ISP scale.</p>' },
      { term: 'Connection-oriented service', alias: ['connection-oriented', 'connection oriented', 'tcp', 'handshake'], def: 'Service with setup, state, reliable ordered delivery.', purpose: 'Reliable streams.', how: 'Three-way handshake, ACKs.', example: 'TCP for HTTP.', related: 'Connectionless service', deep: '<p>Teardown with FIN.</p>' },
      { term: 'Connectionless service', alias: ['connectionless', 'datagram', 'udp', 'best effort'], def: 'Independent datagrams with no setup.', purpose: 'Low overhead, broadcast, short queries.', how: 'Send and forget.', example: 'DNS over UDP, IP itself.', related: 'Connection-oriented service', deep: '<p>Applications add their own reliability when needed.</p>' }
    ],
    G: function () {
      const N = VCS.net, home = N.PATHS.home, office = N.PATHS.office, oh = (20 + 20 + 18) / (20 + 20 + 18 + 1460);
      return {
        intro: 'Request a web page from home (ADSL, NAT at the ISP) and from an office (Wi-Fi to a core switch).',
        steps: [
          ['Encapsulate', `<div class="calc">${N.encapsulate().map(([l, h]) => `${l}: ${h}`).join('<br>')}</div>`],
          ['Home path', `<div class="calc">${home.nodes.map(([n, l]) => `${n} (L1–${l})`).join(' → ')}</div>`],
          ['Office path', `<div class="calc">${office.nodes.map(([n, l]) => `${n} (L1–${l})`).join(' → ')}</div>`],
          ['Protocols', `<div class="calc">${N.URL_PROTOCOLS.map(p => `${p[0]}: ${p[1]} — ${p[2]}, ${p[3]}`).join('<br>')}</div>`],
          ['Overhead', `<div class="calc">(20 + 20 + 18) / 1518 = ${(oh * 100).toFixed(1)} %</div>`]
        ],
        result: '<p>Only the two end hosts process all seven layers; the NAT router is the only middle device that touches layer 4.</p>',
        interpret: 'Knowing each device’s reach tells you which ones can cause or fix a given fault.',
        tryit: ['Which layers does the core switch read?', '<div class="calc">Physical and data link — <span class="hl">L1–2</span></div>'],
        verify: { homeMax: Math.max(...home.nodes.slice(1, -1).map(n => n[1])), offL2: office.nodes.filter(n => n[1] === 2).length, protos: N.URL_PROTOCOLS.length, oh: +oh.toFixed(4) }
      };
    },
    H: {
      tables: [
        { title: 'Layers', head: ['#', 'OSI layer', 'PDU', 'Examples'], rows: [['7', 'Application', 'data', 'HTTP, DNS, SMTP'], ['6', 'Presentation', 'data', 'TLS, encoding'], ['5', 'Session', 'data', 'session control'], ['4', 'Transport', 'segment', 'TCP, UDP'], ['3', 'Network', 'packet', 'IP, ICMP'], ['2', 'Data link', 'frame', 'Ethernet, 802.11'], ['1', 'Physical', 'bits', 'copper, fibre, radio']] },
        { title: 'Device reach', head: ['Device', 'Layers', 'Decides by'], rows: [['Hub/repeater', '1', 'nothing'], ['Switch/AP', '1–2', 'MAC'], ['Router', '1–3', 'IP'], ['NAT/firewall', '1–4', 'IP + port'], ['Proxy/WAF', '1–7', 'content']] },
        { title: 'Connection styles', head: ['Protocol', 'Style', 'Why'], rows: [['TCP', 'Connection-oriented', 'Reliable stream'], ['UDP', 'Connectionless', 'Low latency'], ['IP', 'Connectionless', 'Best effort'], ['DNS', 'Connectionless (UDP)', 'Tiny query']] }
      ],
      choose: { options: ['Connection-oriented', 'Connectionless', 'Either'], questions: [['Downloading a large file intact', [3, 0, 0], [1, 0, 0], 'TCP.'], ['A one-packet name lookup', [0, 3, 1], [0, 1, 0], 'DNS/UDP.'], ['Live video where late is useless', [1, 3, 1], [0, 1, 0], 'UDP.']] }
    },
    I: {
      adv: [['Modularity', 'Swap a layer.'], ['Interoperability', 'Standards per layer.'], ['Troubleshooting', 'Bottom-up.'], ['Teaching', 'Clear roles.']],
      dis: [['Header overhead', 'Per layer.'], ['Layer violations', 'NAT, middleboxes.'], ['OSI 5–6 unclear', 'Rarely separate.']],
      lim: [['Reference only', 'TCP/IP differs.'], ['Cross-layer optimisation', 'Hidden.'], ['Encryption hides upper layers', 'From middleboxes.']],
      apps: [['Troubleshooting', ''], ['Device design', ''], ['Firewall rules', ''], ['Packet analysis', '']]
    },
    J: {
      defs: [['Encapsulation', `Each layer ${kw('adds its header')} to the data from above.`], ['Router', `Forwards ${kw('packets by IP')} (layer 3).`], ['Connectionless', `${kw('Independent datagrams')} with no setup.`]],
      two: [['Which layers does a switch process?', '<p>1–2.</p>'], ['Why does NAT touch layer 4?', '<p>Rewrites ports.</p>'], ['Name two connectionless protocols in a URL fetch.', '<p>DNS (UDP), IP.</p>']],
      five: [['Illustrate layer interactions for home ADSL browsing with NAT at the ISP.', '<p>Laptop 7 → modem 2 → DSLAM 2 → NAT 4 → routers 3 → server 7.</p>'], ['List four protocols in accessing a CMS URL with purpose, category, layer.', '<p>DNS, TCP, HTTP, ARP.</p>']],
      ten: [['Using the OSI model, illustrate the interactions for office Wi-Fi browsing and home ADSL browsing, and identify connection-oriented and connectionless phases.', '<p>Full answer.</p>']],
      numerical: [['Layers in a router?', '<div class="calc"><span class="hl">3</span></div>'], ['Header overhead for 1460-byte payload?', '<div class="calc"><span class="hl">3.8 %</span></div>'], ['OSI layers?', '<div class="calc"><span class="hl">7</span></div>']],
      marks: '<ul class="mb-0"><li>Layers: 2.</li><li>Path interactions: 5.</li><li>Protocols: 3.</li></ul>',
      keywords: ['OSI', 'TCP/IP', 'encapsulation', 'PDU', 'segment', 'packet', 'frame', 'switch', 'router', 'NAT', 'connection-oriented', 'connectionless']
    },
    K: [
      { t: 'num', q: 'Up to which OSI layer does a plain router process a packet?', a: 3, tol: 0, why: 'Network layer.' },
      { t: 'num', q: 'How many OSI layers are there?', a: 7, tol: 0, why: 'Seven.' },
      { t: 'mcq', q: 'The PDU at the transport layer (TCP) is called a…', o: ['Segment', 'Frame', 'Packet', 'Bit'], a: 0, why: 'Segment.', no: [null, 'L2.', 'L3.', 'L1.'] },
      { t: 'tf', q: 'True or false: a Wi-Fi access point reads IP addresses to forward frames.', a: false, why: 'MAC, L2.' },
      { t: 'tf', q: 'True or false: DNS lookups normally use connectionless UDP.', a: true, why: 'Single query/response.' },
      { t: 'fill', q: 'Wrapping data in a header at each layer is called ____.', a: ['encapsulation'], why: 'Encapsulation.' },
      { t: 'match', q: 'Match the protocol to its layer.', o: [['HTTP', 'Application'], ['TCP', 'Transport'], ['IP', 'Network'], ['Ethernet', 'Data link']], why: 'Stack.' },
      { t: 'scn', q: 'Pages load by IP address but not by name. Which service is failing?', o: ['DNS', 'ARP', 'Ethernet', 'TCP'], a: 0, why: 'Name resolution.', no: [null, 'IP works.', 'Link works.', 'IP pages load.'] },
      { t: 'mcq', q: 'Which device on a home path rewrites both IP addresses and ports?', o: ['NAT router', 'Switch', 'DSLAM', 'Access point'], a: 0, why: 'L4 reach.', no: [null, 'L2.', 'L2.', 'L2.'] },
      { t: 'order', q: 'Order encapsulation on the way down.', o: ['Application data', 'TCP segment', 'IP packet', 'Ethernet frame', 'Bits'], why: 'Down the stack.' }
    ],
    L: { scenario: 'Illustrate OSI interactions for browsing from home and from an office.', model: '<p>“Data is <b>encapsulated</b> as segment, packet, frame and bits. Home: the laptop runs layers 1–7; the ADSL modem and DSLAM act at 1–2; the ISP router performs <b>NAT</b>, so it reaches layer 4; core routers work at 1–3; the server unwraps all seven. Office: the access point and core switch work at layer 2, the firewall/router at 3–4, the ISP router at 3. Fetching the URL uses DHCP and ARP, DNS over UDP (connectionless), a TCP handshake (connection-oriented), TLS and HTTP, all over connectionless IP.”</p>', checklist: ['Layers', 'Encapsulation', 'Home path', 'NAT', 'Office path', 'Protocols', 'Connection types', 'Diagram'] },
    M: {
      myths: [['Switches route packets.', 'They forward frames.', ''], ['OSI is what runs.', 'TCP/IP runs.', ''], ['IP is reliable.', 'Best effort.', ''], ['Every device reads all headers.', 'Only up to its layer.', ''], ['DNS uses TCP only.', 'Mostly UDP.', '']],
      sheet: { def: 'Layers with encapsulation; devices act up to their layer.', flow: 'data → segment → packet → frame → bits', points: ['7 OSI / 4 TCP/IP.', 'Switch L2, router L3.', 'NAT L4.', 'DNS/UDP, TCP handshake.', 'IP connectionless.', 'Bottom-up troubleshooting.'], keywords: ['OSI', 'encapsulation', 'router', 'NAT'], formula: 'overhead = hdrs / (hdrs + payload)' }
    }
  });
})();
