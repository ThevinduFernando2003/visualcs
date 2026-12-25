/* VisualCS content — network management and wireless choices: the ISO FCAPS model (fault, configuration, accounting, performance, security), SNMP managers, agents, MIBs and PDUs and where an SNMP-only tool falls short of FCAPS, QoS parameters per traffic type, choosing among NFC, BLE, Zigbee, Wi-Fi and LoRaWAN by range, rate, power and topology, and estimating proximity from RSSI with the log-distance path-loss model (sections A–M). Simulation: js/viz/network-management-wireless.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('network-management-wireless', {
    tagline: 'Running a network means covering the five ISO <b>FCAPS</b> areas (fault, configuration, accounting, performance and security), and <b>SNMP</b> alone covers them only partly. For devices, choose the <b>wireless</b> technology by range, data rate, power and topology: NFC to tap, BLE for phones, Zigbee meshes for sensors, Wi-Fi for throughput, LoRaWAN for kilometres. Use <b>RSSI</b> to estimate how close two devices are.',
    A: {
      what: '<p>The <b>ISO network management model</b> defines five functional areas, <b>FCAPS</b>:</p><ul><li><b>Fault:</b> detect, isolate, log and fix failures.</li><li><b>Configuration:</b> inventory, versions, changes and backups.</li><li><b>Accounting:</b> usage per user or department, for billing and quotas.</li><li><b>Performance:</b> throughput, delay, utilisation and trends.</li><li><b>Security:</b> access control, key management and audit.</li></ul><p><b>SNMP</b> has three parts:</p><ul><li>A <b>managing entity</b> (manager or NMS) polls and receives notifications.</li><li><b>Managed entities</b> (devices) run an <b>agent</b> that exposes a <b>MIB</b> of objects named by OIDs, such as interface counters and status.</li><li><b>SNMP PDUs</b> carry the operations: GetRequest, GetNextRequest, GetBulkRequest and SetRequest from the manager, Response from the agent, and Trap/Inform notifications from the agent.</li></ul><p>SNMP runs over UDP (161 for queries, 162 for traps). A tool using only SNMP has gaps:</p><ul><li><b>Performance</b> is well covered by polled counters, but polling is coarse.</li><li><b>Fault</b> is partly covered by traps and status objects, but UDP traps can be lost and root cause is not inferred.</li><li><b>Configuration</b> is weak: SET is limited and risky, so there is no change management or backups (NETCONF/YANG are better).</li><li><b>Accounting</b> is limited to interface counters, not per user or application (NetFlow/IPFIX are better).</li><li><b>Security</b> is weak in v1/v2c (plain-text community strings) and improved by v3 (authentication and privacy), but there is no intrusion detection or audit.</li></ul><p><b>QoS parameters</b> depend on the traffic:</p><ul><li>Binary file transfer needs reliability and throughput; delay and jitter barely matter.</li><li>Interactive audio needs low delay (under about 150 ms one way), low jitter and modest bandwidth, and tolerates a little loss.</li><li>A live sports video broadcast needs high bandwidth and low jitter, tolerates some seconds of buffering delay, and tolerates little loss.</li></ul><p><b>Choosing a wireless technology</b> means matching range, rate, power and topology:</p><ul><li><b>NFC</b> (~10 cm): tap-to-pair and payments.</li><li><b>BLE</b> (~10–30 m, ~1 Mb/s): coin-cell powered, talks to phones.</li><li><b>Zigbee</b> (~10–100 m per hop, 250 kb/s): low-power <b>mesh</b> for many industrial or home sensors.</li><li><b>Wi-Fi</b> (~50 m, hundreds of Mb/s): high throughput but mains-power hungry.</li><li><b>LoRaWAN</b> (km, very low rate): remote sensors sending tiny messages.</li></ul><p>A battery-powered 50 m sensor mesh needs Zigbee; a phone-linked tag needs BLE.</p><p><b>Proximity</b> from received signal strength uses the log-distance model RSSI = P₀ − 10·n·log₁₀(d), so d = 10^((P₀ − RSSI)/(10n)). Here P₀ is the RSSI at 1 m (around −59 dBm) and n is the path-loss exponent (2 in free space, 2.7–4 indoors). An RSSI of −79 dBm with n = 2 gives about 10 m. A device-pairing protocol can use RSSI for proximity, then exchange identifiers, authenticate and send data with acknowledgements.</p>',
      why: 'Operators must cover every FCAPS area to keep networks running, and IoT system designs are judged by how well the radio technology fits the range, power and data needs.',
      problem: 'Monitor and control a network fully, and pick a wireless link that meets range, rate and battery constraints.',
      where: 'NOCs, monitoring tools, enterprise IT, IoT products, industrial sensing, retail beacons, payments.',
      happens: 'Manager polls MIBs + receives traps → dashboards per FCAPS area; for devices: requirements → filter technologies → pick → RSSI for proximity → design protocol.',
      model: '<b>Running a hospital:</b> fault is the emergency room, configuration the equipment records, accounting the billing desk, performance the waiting-time board, security the door badges. A thermometer that only reads temperatures (SNMP counters) cannot run billing or badges.',
      outcomes: ['Name the FCAPS areas.', 'Explain SNMP manager, agent, MIB and PDUs.', 'Identify SNMP-only gaps per FCAPS area.', 'Match QoS parameters to traffic types.', 'Choose a wireless technology.', 'Estimate distance from RSSI.']
    },
    B: {
      title: 'The monitoring tool that saw half the picture',
      story: 'A company’s network operations team relied on a monitoring tool that used only SNMP. Performance graphs were excellent. But a failed core switch was noticed late because its single UDP trap was lost. A bad configuration change had no history to roll back to. The finance team could not get per-department usage for billing, because interface counters do not say who used the bandwidth. And an audit found SNMP v2c community strings readable on the wire. The team mapped each gap to an FCAPS area and added syslog and NetFlow, configuration backups via NETCONF, and SNMPv3. Separately, a factory asked for wireless temperature sensors spread over 50 m that had to run on batteries for years. Wi-Fi drew too much power, BLE lacked mesh range, and LoRaWAN was overkill, so Zigbee won. For finding which worker’s phone was near a machine, BLE RSSI of −79 dBm suggested about 10 m in open space.',
      life: [['🏥', 'Hospital departments', 'FCAPS.'], ['🌡️', 'Thermometer only', 'SNMP counters.'], ['📮', 'Lost letter', 'UDP trap.'], ['🕸️', 'Neighbours passing notes', 'Zigbee mesh.'], ['📶', 'Fading voice', 'RSSI.']],
      tech: [['SNMPv3', 'Secure polling', ''], ['NetFlow/IPFIX', 'Accounting', ''], ['NETCONF/YANG', 'Configuration', ''], ['BLE/Zigbee', 'IoT radios', '']],
      map: [['Departments', 'FCAPS', ''], ['Thermometer', 'MIB counters', ''], ['Notes relay', 'Mesh', ''], ['Voice volume', 'RSSI', '']],
      reality: 'Modern monitoring shifts to streaming telemetry (gNMI) pushing data every few seconds instead of SNMP polling every few minutes.'
    },
    C: {
      intro: 'Coverage and radio choice.',
      math: `<div class="formula">FCAPS = Fault · Configuration · Accounting · Performance · Security</div>
        <div class="formula">SNMP: manager ⇄ agent (MIB, OIDs) · Get/GetNext/GetBulk/Set → Response · Trap/Inform ← agent · UDP 161/162</div>
        <div class="formula">RSSI = P₀ − 10·n·log₁₀ d ⇒ d = 10^((P₀ − RSSI)/(10n)) · P₀ = −59, n = 2, RSSI = −79 → d = 10 m</div>`,
      diagram: {
        w: 1100, h: 220, title: 'SNMP architecture', desc: 'Manager, agents, MIBs and PDUs.',
        nodes: [['m', 20, 80, 220, 60, 'Managing entity', 'NMS', 'blue'], ['p', 320, 20, 260, 60, 'Get / Set / GetBulk', 'UDP 161', 'green'], ['t', 320, 150, 260, 60, 'Trap / Inform', 'UDP 162', 'red'], ['a', 660, 80, 200, 60, 'Agent', 'managed device', 'purple'], ['mib', 900, 80, 180, 60, 'MIB', 'OIDs, counters', 'amber']],
        edges: [['m', 'p', ''], ['p', 'a', ''], ['a', 't', ''], ['t', 'm', ''], ['a', 'mib', '']]
      },
      legend: [['green', 'Requests'], ['red', 'Notifications'], ['amber', 'Data']]
    },
    D: {
      intro: 'See which FCAPS areas an SNMP-only tool covers fully, partly or poorly; set requirements (range, rate, battery, mesh) with sliders and watch wireless technologies pass or fail; then move a device and read the estimated distance from RSSI.',
      whatif: 'Indoors the path-loss exponent may be 3. How far is −79 dBm then?',
      reality: 'RSSI fluctuates several dB with bodies and multipath, so proximity apps average readings or use angle-of-arrival.'
    },
    E: [
      ['FCAPS', 'Five areas.', 'Full coverage.', 'F C A P S', 'Operations', 'Areas', 'SNMP.'],
      ['SNMP', 'Manager, agent, MIB, PDUs.', 'Standard tool.', 'Get, Set, Trap', 'Devices', 'Data', 'Gaps.'],
      ['SNMP gaps', 'Partial per area.', 'Know limits.', 'traps lost', 'SNMP', 'Gap list', 'QoS.'],
      ['QoS needs', 'Delay, jitter, loss, rate.', 'Per traffic.', 'voice < 150 ms', 'Traffic', 'Parameters', 'Radios.'],
      ['Wireless choice', 'Range, rate, power, topology.', 'Fit the job.', 'Zigbee mesh', 'Requirements', 'Technology', 'Proximity.'],
      ['RSSI proximity', 'Log-distance.', 'How close.', '−79 dBm ≈ 10 m', 'RSSI', 'Distance', 'Done.']
    ],
    F: [
      { term: 'FCAPS', alias: ['fcaps', 'iso network management model', 'network management model', 'osi management'], def: 'Fault, configuration, accounting, performance and security management.', purpose: 'Complete operations coverage.', how: 'Tools and processes per area.', example: 'NetFlow for accounting.', related: 'SNMP', deep: '<p>From ISO/ITU-T TMN.</p>' },
      { term: 'SNMP', alias: ['snmp', 'simple network management protocol', 'snmpv3', 'community string'], def: 'UDP protocol for reading and setting device management data and receiving traps.', purpose: 'Monitoring.', how: 'Manager ⇄ agent over UDP 161/162.', example: 'Poll ifInOctets.', related: 'MIB', deep: '<p>v3 adds authentication and encryption.</p>' },
      { term: 'MIB', alias: ['mib', 'management information base', 'oid', 'object identifier'], def: 'Tree of managed objects named by OIDs.', purpose: 'Standard data model.', how: 'Agent exposes; manager reads.', example: 'IF-MIB counters.', related: 'SNMP', deep: '<p>Vendor MIBs extend the tree.</p>' },
      { term: 'SNMP PDU', alias: ['snmp pdu', 'getrequest', 'setrequest', 'trap', 'inform', 'getbulk'], def: 'Message types: Get, GetNext, GetBulk, Set, Response, Trap, Inform.', purpose: 'Operations.', how: 'Request/response or notification.', example: 'Trap on link down.', related: 'SNMP', deep: '<p>Inform is an acknowledged trap.</p>' },
      { term: 'QoS parameters', alias: ['qos', 'quality of service', 'jitter', 'latency', 'packet loss'], def: 'Bandwidth, delay, jitter and loss requirements of a flow.', purpose: 'Match network to traffic.', how: 'Classify and prioritise.', example: 'Voice: low delay/jitter.', related: 'FCAPS', deep: '<p>DiffServ marks packets for per-hop treatment.</p>' },
      { term: 'BLE vs Zigbee', alias: ['ble', 'bluetooth low energy', 'zigbee', 'nfc', 'lorawan', 'wireless technology'], def: 'Low-power radios: BLE (phone-friendly star), Zigbee (mesh), NFC (touch), LoRaWAN (long range).', purpose: 'Fit IoT needs.', how: 'Compare range, rate, power, topology.', example: 'Factory mesh → Zigbee.', related: 'RSSI', deep: '<p>Thread/Matter build IP meshes on 802.15.4.</p>' },
      { term: 'RSSI', alias: ['rssi', 'received signal strength', 'path loss', 'proximity'], def: 'Received signal strength, falling with distance.', purpose: 'Estimate proximity.', how: 'd = 10^((P₀ − RSSI)/(10n)).', example: '−79 dBm ≈ 10 m.', related: 'BLE vs Zigbee', deep: '<p>n ≈ 2 free space, 2.7–4 indoors.</p>' }
    ],
    G: function () {
      const N = VCS.net, ch = N.chooseWireless(50, 0.1, true, true), d2 = N.rssiDistance(-79), d3 = N.rssiDistance(-79, -59, 3);
      return {
        intro: 'Review SNMP-only coverage, choose a radio for 50 m battery-powered mesh sensors, and estimate proximity.',
        steps: [
          ['FCAPS vs SNMP', `<div class="calc">${N.FCAPS.map(f => `${f[0]}: ${f[2]}`).join('<br>')}</div>`],
          ['Requirements', '<div class="calc">range ≥ 50 m · rate ≥ 0.1 Mb/s · battery · mesh</div>'],
          ['Filter', `<div class="calc">${ch.map(w => `${w.name} ${w.ok ? '✓' : '✗'}`).join(' · ')}</div>`],
          ['RSSI (n = 2)', `<div class="calc">10^((−59 + 79)/20) = ${d2.toFixed(1)} m</div>`],
          ['RSSI (n = 3, indoors)', `<div class="calc">10^(20/30) = ${d3.toFixed(1)} m</div>`]
        ],
        result: `<p>${ch[0].name} is the only technology meeting every requirement; −79 dBm is about ${d2.toFixed(0)} m in free space.</p>`,
        interpret: 'Requirements eliminate options quickly; RSSI gives rough distance, sensitive to n.',
        tryit: ['Phone-to-tag at 5 m, coin cell, no mesh?', '<div class="calc"><span class="hl">BLE</span></div>'],
        verify: { pick: ch[0].name, ok: ch.filter(w => w.ok).length, d2: +d2.toFixed(3), d3: +d3.toFixed(3), fcaps: N.FCAPS.length }
      };
    },
    H: {
      tables: [
        { title: 'FCAPS with an SNMP-only tool', head: ['Area', 'Covers', 'Gap'], rows: [['Fault', 'Traps, status', 'Lost UDP traps, no root cause'], ['Configuration', 'Limited SET', 'No change control/backups'], ['Accounting', 'Interface counters', 'No per-user/app usage'], ['Performance', 'Polled counters', 'Coarse intervals'], ['Security', 'v3 auth/privacy', 'v1/v2c clear text; no IDS']] },
        { title: 'Wireless technologies', head: ['Tech', 'Range', 'Rate', 'Power', 'Topology'], rows: [['NFC', '~10 cm', '424 kb/s', 'Very low', 'P2P'], ['BLE', '10–30 m', '1–2 Mb/s', 'Very low', 'Star/mesh'], ['Zigbee', '10–100 m/hop', '250 kb/s', 'Very low', 'Mesh'], ['Wi-Fi', '~50 m', '100s Mb/s', 'High', 'Star'], ['LoRaWAN', 'km', '< 50 kb/s', 'Very low', 'Star of stars']] },
        { title: 'QoS by traffic', head: ['Traffic', 'Critical', 'Tolerant of'], rows: [['Binary file transfer', 'Reliability, throughput', 'Delay, jitter'], ['Interactive audio', 'Delay, jitter', 'Small loss'], ['Live video broadcast', 'Bandwidth, jitter', 'Startup delay']] }
      ],
      choose: { options: ['BLE', 'Zigbee', 'Wi-Fi'], questions: [['Smartphone app talks to a wearable', [3, 0, 1], [1, 0, 0], 'Phones speak BLE.'], ['Hundreds of battery sensors across a plant', [1, 3, 0], [0, 1, 0], 'Mesh.'], ['HD camera streaming from a mains-powered device', [0, 0, 3], [0, 0, 1], 'Throughput.']] }
    },
    I: {
      adv: [['FCAPS completeness', 'Nothing forgotten.'], ['SNMP ubiquity', 'Every device.'], ['Low-power radios', 'Years on battery.'], ['RSSI cheap', 'No extra hardware.']],
      dis: [['SNMP polling coarse', ''], ['v2c insecure', ''], ['RSSI noisy', 'Multipath.']],
      lim: [['SNMP not config mgmt', ''], ['Radio interference', '2.4 GHz crowding.'], ['Mesh latency', 'Multi-hop.']],
      apps: [['NOCs', ''], ['IoT products', ''], ['Indoor positioning', ''], ['Payments', '']]
    },
    J: {
      defs: [['FCAPS', `${kw('Fault, Configuration, Accounting, Performance, Security')}.`], ['MIB', `Tree of ${kw('managed objects')}.`], ['RSSI', `${kw('Signal strength')} → distance.`]],
      two: [['Name the SNMP roles.', '<p>Managing entity, managed entity/agent, MIB.</p>'], ['Why are SNMP traps unreliable?', '<p>UDP, unacknowledged.</p>'], ['QoS for interactive audio?', '<p>Low delay and jitter.</p>']],
      five: [['What issues does an SNMP-only tool face under the FCAPS model?', '<p>Gaps per area.</p>'], ['BLE or Zigbee for an industrial IoT application?', '<p>Compare range, mesh, power, rate.</p>']],
      ten: [['Compare SNMP with the OSI management model, recommend a wireless technology for a scenario, and design a simple device protocol using RSSI.', '<p>Full answer.</p>']],
      numerical: [['RSSI −79, P₀ −59, n 2 → d?', '<div class="calc"><span class="hl">10 m</span></div>'], ['Same with n = 3?', '<div class="calc"><span class="hl">4.6 m</span></div>'], ['FCAPS areas?', '<div class="calc"><span class="hl">5</span></div>']],
      marks: '<ul class="mb-0"><li>FCAPS: 5.</li><li>Wireless: 5.</li></ul>',
      keywords: ['FCAPS', 'fault', 'configuration', 'accounting', 'performance', 'security', 'SNMP', 'MIB', 'agent', 'trap', 'QoS', 'jitter', 'BLE', 'Zigbee', 'NFC', 'RSSI']
    },
    K: [
      { t: 'num', q: 'How many functional areas does FCAPS define?', a: 5, tol: 0, why: 'F, C, A, P, S.' },
      { t: 'num', q: 'Distance (m) for RSSI −79 dBm with P₀ = −59 dBm and n = 2?', a: 10, tol: 0.1, why: '10^(20/20).' },
      { t: 'mcq', q: 'Which FCAPS area is an SNMP-only tool best at?', o: ['Performance', 'Accounting', 'Configuration', 'Security'], a: 0, why: 'Polled counters.', no: [null, 'Weak.', 'Weak.', 'Weak.'] },
      { t: 'tf', q: 'True or false: SNMP traps are acknowledged by the manager.', a: false, why: 'Informs are; traps aren’t.' },
      { t: 'tf', q: 'True or false: Zigbee supports mesh networking.', a: true, why: 'Mesh.' },
      { t: 'fill', q: 'The SNMP database of managed objects is the ____.', a: ['mib', 'management information base'], why: 'MIB.' },
      { t: 'match', q: 'Match the need to the technology.', o: [['Tap to pay', 'NFC'], ['Phone ↔ wearable', 'BLE'], ['Battery sensor mesh', 'Zigbee'], ['Km-range tiny messages', 'LoRaWAN']], why: 'Fit.' },
      { t: 'scn', q: 'Finance wants bandwidth use per department. SNMP shows only interface totals. Add?', o: ['NetFlow/IPFIX flow records', 'More SNMP polling', 'Ping monitoring', 'Syslog only'], a: 0, why: 'Accounting.', no: [null, 'Same data.', 'Reachability.', 'Events.'] },
      { t: 'mcq', q: 'Interactive voice is most sensitive to…', o: ['Delay and jitter', 'Throughput only', 'Rare bit errors', 'Startup buffering'], a: 0, why: 'Real-time.', no: [null, 'Modest rate.', 'Tolerates some loss.', 'No buffering.'] },
      { t: 'order', q: 'Order choosing a wireless link.', o: ['Gather range/rate/power/topology needs', 'Eliminate infeasible technologies', 'Rank survivors by power and cost', 'Prototype and measure RSSI'], why: 'Process.' }
    ],
    L: { scenario: 'Evaluate SNMP against FCAPS and choose an IoT radio.', model: '<p>“The ISO model has five areas, <b>FCAPS</b>. <b>SNMP</b> (manager, agents, MIB objects; Get/Set/GetBulk/Response and Trap PDUs over UDP) covers <b>performance</b> well through polled counters and <b>fault</b> partly through traps, which can be lost. It is weak on <b>configuration</b> (no change control), <b>accounting</b> (no per-user data, so add NetFlow) and <b>security</b> (v2c clear text, so use v3). For battery-powered industrial sensors over 50 m, <b>Zigbee</b> mesh beats BLE (shorter range, star topology), Wi-Fi (power) and NFC (range). Proximity comes from <b>RSSI</b>: d = 10^((P₀ − RSSI)/(10n)), giving −79 dBm ≈ 10 m.”</p>', checklist: ['FCAPS', 'SNMP parts', 'PDUs', 'Gaps', 'QoS', 'Wireless comparison', 'Choice', 'RSSI'] },
    M: {
      myths: [['SNMP covers everything.', 'Mostly performance.', ''], ['Traps are reliable.', 'UDP.', ''], ['Wi-Fi is best for IoT.', 'Power hungry.', ''], ['RSSI gives exact distance.', 'Noisy.', ''], ['BLE can’t mesh.', 'BLE mesh exists, less common.', '']],
      sheet: { def: 'FCAPS coverage; radio by requirements; RSSI distance.', flow: 'needs → filter → choose → measure', points: ['F C A P S.', 'SNMP: UDP 161/162.', 'Traps can be lost.', 'Zigbee = mesh.', 'BLE = phones.', 'd = 10^((P₀−RSSI)/10n).'], keywords: ['FCAPS', 'SNMP', 'Zigbee', 'RSSI'], formula: 'd = 10^((P₀ − RSSI)/(10n))' }
    }
  });
})();
