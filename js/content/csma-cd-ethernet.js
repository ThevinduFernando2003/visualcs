/* VisualCS content — CSMA/CD and switched Ethernet: carrier sense, collision detection and jam, slot time (512 bit times) and inter-frame gap, the binary exponential back-off with n, k = min(n, 10) and 0 ≤ r < 2^k and its 16-attempt limit, minimum frame size from round-trip delay, why full-duplex switching removed collisions, VLANs and 802.1Q tags, and VLAN vs SDN vs MPLS/VPLS choices (sections A–M). Simulation: js/viz/csma-cd-ethernet.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('csma-cd-ethernet', {
    tagline: 'Classic Ethernet shares one cable: <b>listen before talking</b> (carrier sense), <b>stop and jam on a collision</b>, then wait r slot times with r drawn from 0 … 2ᵏ − 1, where k = min(n, 10) after the n-th collision (<b>binary exponential back-off</b>), giving up after 16 attempts. Switched, full-duplex Ethernet removed collisions; <b>VLANs</b> then split one switch into many broadcast domains.',
    A: {
      what: '<p><b>CSMA/CD</b> (Carrier Sense Multiple Access with Collision Detection) was the MAC protocol of shared-medium 10 Mb/s Ethernet:</p><ol><li><b>Carrier sense:</b> a station waits until the medium has been idle for the <b>inter-frame gap</b> (96 bit times, 9.6 µs at 10 Mb/s), then transmits.</li><li><b>Collision detection:</b> while sending, it compares what it hears with what it sends. On a mismatch it stops and sends a 32-bit <b>jam</b> so every station notices.</li><li><b>Back-off:</b> after the n-th collision of the same frame, let k = min(n, 10), choose r uniformly from {0, …, 2ᵏ − 1}, and wait r × <b>slot time</b> (512 bit times, 51.2 µs). After <b>16</b> attempts the frame is dropped and an error reported.</li></ol><p>The five parameters are slot time, inter-frame gap, jam size, the back-off limit (10) and the attempt limit (16), together with the integers n, k and r. Doubling the range adapts to load: with many stations, collisions keep growing the range until choices spread out.</p><p>The slot time is the worst-case <b>round-trip</b> propagation time plus repeater delays. A sender must still be transmitting when a collision from the far end returns, which sets the <b>minimum frame</b> at 64 bytes (512 bits): minimum bits = 2 × length / propagation speed × rate. The back-off is unfair (the <b>capture effect</b>: the winner resets n and tends to win again) and does not scale to many busy stations.</p><p><b>Switched full-duplex Ethernet</b> gives every station a dedicated link to a switch port with separate send and receive pairs, so there are no collisions and CSMA/CD is disabled, though the frame format remains. Switches learn MAC addresses and forward frames only to the right port.</p><p><b>VLANs</b> (IEEE 802.1Q) insert a 4-byte tag (TPID 0x8100, a 3-bit priority and a 12-bit VLAN ID) so one physical switch carries many isolated broadcast domains, for example one per division. Inter-VLAN traffic needs a router or a Layer-3 switch. Trunk links carry tagged frames between switches.</p><p>Organisation design choices then follow:</p><ul><li>a Layer-3 managed core switch with a VLAN per division at the head office;</li><li>subnets with VLAN-capable access switches at branches;</li><li>ISP <b>MPLS</b> with <b>VPLS</b> to join branches as if on one LAN, which is simple but carries broadcasts over the WAN, so routed sites are often better.</li></ul><p><b>SDN</b> moves forwarding decisions to a central controller. It can program isolation per flow, making VLANs one option among many, although VLANs remain the common data-plane mechanism.</p>',
      why: 'The back-off algorithm is a classic distributed control algorithm, and its limits explain why modern LANs are switched, VLAN-segmented and increasingly software-defined.',
      problem: 'Let many stations share one medium fairly without central control, then scale and segment the LAN.',
      where: 'Legacy Ethernet, Wi-Fi’s similar CSMA/CA back-off, campus LANs with VLANs, ISP MPLS/VPLS services.',
      happens: 'Sense idle → send → collision? jam → back off r·slot (range doubles) → retry; today: switch ports full-duplex, VLAN tags separate domains.',
      model: '<b>A dinner table conversation:</b> wait for silence (carrier sense); if two people start together, both stop (collision), then each waits a random pause. After repeated clashes they choose from longer and longer pauses (back-off). Splitting into separate tables is switching; private tables with a waiter between them are VLANs with a router.',
      outcomes: ['Describe CSMA/CD steps.', 'Define slot time, IFG, jam, n, k, r, limits.', 'Run the back-off algorithm.', 'Derive the minimum frame size.', 'Explain why switching removed collisions.', 'Design with VLANs, MPLS/VPLS and SDN.']
    },
    B: {
      title: 'Two stations, one cable',
      story: 'In a lab demo, two stations on a 10 Mb/s coax segment started sending at the same instant, collided and jammed. After the first collision each picked r from {0, 1}. Both picked 1 and collided again. After the second collision the range was {0, 1, 2, 3}; they picked 2 and 0, and the station with 0 got through. The other station kept its count and waited. When a third station joined and traffic rose, the range kept growing toward 1024 slots, and throughput fell as stations spent more time waiting. Then the lab replaced the coax with a switch, each port full-duplex, and the collision counters stayed at zero. A later project gave each department its own VLAN on one Layer-3 switch, so the accounts team’s broadcasts no longer reached the lab.',
      life: [['🍽️', 'Dinner table', 'Carrier sense.'], ['🗣️', 'Two speak at once', 'Collision.'], ['🎲', 'Longer random pauses', 'Back-off.'], ['🪑', 'Separate tables', 'Switching.'], ['🏷️', 'Coloured name tags', 'VLAN tags.']],
      tech: [['10BASE5/2', 'Shared CSMA/CD', ''], ['Switched Ethernet', 'Full duplex, no collisions', ''], ['802.1Q', 'VLAN tags', ''], ['MPLS/VPLS', 'WAN as one LAN', '']],
      map: [['Silence', 'Idle carrier', ''], ['Clash', 'Collision', ''], ['Pause range', '2ᵏ slots', ''], ['Separate tables', 'Switch ports', '']],
      reality: 'Wi-Fi cannot detect collisions while sending, so it uses CSMA/CA: random back-off before sending, and ACKs instead of collision detection.'
    },
    C: {
      intro: 'Back-off and timing.',
      math: `<div class="formula">after collision n: k = min(n, 10), r ∈ {0, …, 2ᵏ − 1}, wait r · 51.2 µs · abort at n = 16</div>
        <div class="formula">slot = 512 bit times ≥ round-trip delay · IFG = 96 bit times · jam = 32 bits</div>
        <div class="formula">min frame bits = 2 · L / v · R · e.g. 2 · 2500 m / 2·10⁸ m/s · 10 Mb/s = 250 bits (≤ 512)</div>`,
      diagram: {
        w: 1100, h: 220, title: 'CSMA/CD flow', desc: 'Sense, send, detect, back off.',
        nodes: [['s', 10, 80, 150, 60, 'Sense idle', '+ IFG', 'blue'], ['t', 190, 80, 150, 60, 'Transmit', '', 'green'], ['c', 370, 80, 170, 60, 'Collision?', 'compare signal', 'amber'], ['j', 570, 80, 150, 60, 'Jam', '32 bits', 'red'], ['b', 750, 80, 180, 60, 'Back off', 'r·slot, k = min(n,10)', 'purple'], ['ok', 370, 170, 170, 44, 'Done', 'reset n', 'green']],
        edges: [['s', 't', ''], ['t', 'c', ''], ['c', 'j', 'yes'], ['j', 'b', ''], ['b', 's', 'n < 16'], ['c', 'ok', 'no']]
      },
      legend: [['amber', 'Detect'], ['red', 'Jam'], ['purple', 'Back-off']]
    },
    D: {
      intro: 'Run a contention between stations: each collision doubles the range, every station draws r, and the smallest unique r wins. The sliders choose the random seed and the number of stations; a second view shows the range growing to 1023 and the 16-attempt limit.',
      whatif: 'With 4 stations, how many collisions does it typically take before one wins?',
      reality: 'Gigabit and faster Ethernet are full-duplex only in practice; CSMA/CD exists in the standard but is not used.'
    },
    E: [
      ['Carrier sense', 'Wait for idle + IFG.', 'Avoid most collisions.', '9.6 µs gap', 'Medium', 'Send', 'Detect.'],
      ['Collision & jam', 'Stop, jam.', 'Everyone knows.', '32-bit jam', 'Collision', 'Abort', 'Back off.'],
      ['Back-off', 'k = min(n,10), r < 2ᵏ.', 'Spread retries.', 'r ∈ 0..3 at n=2', 'n', 'Wait', 'Limits.'],
      ['Timing limits', 'Slot, min frame, 16 tries.', 'Correct detection.', '512 bits', 'Length, rate', 'Min frame', 'Switching.'],
      ['Switching', 'Full duplex.', 'No collisions.', 'per-port link', 'Hub', 'Switch', 'VLANs.'],
      ['VLAN & WAN', '802.1Q, MPLS/VPLS, SDN.', 'Segment and join.', 'VLAN per division', 'Org', 'Design', 'Done.']
    ],
    F: [
      { term: 'CSMA/CD', alias: ['csma/cd', 'csma cd', 'carrier sense multiple access', 'collision detection'], def: 'Listen before sending; stop and jam on collision; back off.', purpose: 'Share one medium.', how: 'Sense, send, detect, back off.', example: '10BASE5 Ethernet.', related: 'Binary exponential back-off', deep: '<p>Efficiency falls as a = prop/frame grows.</p>' },
      { term: 'Binary exponential back-off', alias: ['back-off', 'backoff', 'binary exponential backoff', 'beb'], def: 'After collision n, wait r slots with r uniform in 0..2^min(n,10) − 1.', purpose: 'Adapt to load.', how: 'Double the range each collision.', example: 'n = 2 → r ∈ {0..3}.', related: 'CSMA/CD', deep: '<p>Abort after 16 attempts; capture effect unfair.</p>' },
      { term: 'Slot time', alias: ['slot time', 'slot', '512 bit times', '51.2'], def: 'The back-off unit: 512 bit times (51.2 µs at 10 Mb/s) ≥ worst round trip.', purpose: 'Guarantee detection.', how: 'Set from max network diameter.', example: 'Minimum frame 64 bytes.', related: 'Minimum frame size', deep: '<p>Gigabit used carrier extension to keep it.</p>' },
      { term: 'Inter-frame gap', alias: ['inter-frame gap', 'interframe gap', 'ifg', 'ifs'], def: 'Mandatory idle time (96 bit times) between frames.', purpose: 'Let receivers recover.', how: 'Wait after carrier drops.', example: '9.6 µs.', related: 'Slot time', deep: '<p>Still used on full-duplex links.</p>' },
      { term: 'Minimum frame size', alias: ['minimum frame size', 'min frame', '64 bytes'], def: 'Frames must last at least one round trip so collisions are seen while sending.', purpose: 'Reliable detection.', how: 'bits ≥ 2·L/v·R.', example: '64 bytes.', related: 'Slot time', deep: '<p>Short frames are padded.</p>' },
      { term: 'VLAN', alias: ['vlan', '802.1q', 'vlan tag', 'trunk', 'virtual lan'], def: 'A logical broadcast domain on shared switches, marked with an 802.1Q tag.', purpose: 'Segment without rewiring.', how: '12-bit VLAN ID; trunks carry tags.', example: 'VLAN per division.', related: 'Layer-3 switch', deep: '<p>Inter-VLAN traffic needs routing.</p>' },
      { term: 'MPLS / VPLS', alias: ['mpls', 'vpls', 'label switching', 'virtual private lan service'], def: 'ISP label-switched paths; VPLS bridges sites into one virtual LAN.', purpose: 'Join branches.', how: 'Labels over the provider core.', example: 'Branches on one L2 segment.', related: 'VLAN', deep: '<p>Broadcasts cross the WAN; routed L3VPN avoids that.</p>' }
    ],
    G: function () {
      const N = VCS.net, r1 = N.backoffRange(1), r2 = N.backoffRange(2), r10 = N.backoffRange(12), mf = N.minFrameBits(2500, 10e6);
      return {
        intro: 'Back-off ranges, a contention example and the minimum frame for a 2.5 km, 10 Mb/s network.',
        steps: [
          ['After collision 1', `<div class="calc">k = ${r1.k}, r ∈ {0..${r1.max}} → wait 0 or 51.2 µs</div>`],
          ['After collision 2', `<div class="calc">k = ${r2.k}, r ∈ {0..${r2.max}}</div>`],
          ['After collision 12', `<div class="calc">k = ${r10.k} (capped), r ∈ {0..${r10.max}}</div>`],
          ['Limit', `<div class="calc">n = 16 → abort: ${N.backoffRange(16).abort}</div>`],
          ['Minimum frame', `<div class="calc">2 × 2500 / 2·10⁸ × 10⁷ = ${mf} bits → standard uses 512 bits (64 bytes) with repeater margin</div>`]
        ],
        result: '<p>The range doubles up to 1024 slots; after 16 attempts the frame is abandoned.</p>',
        interpret: 'Doubling adapts to unknown load without coordination.',
        tryit: ['Expected wait after collision 3?', '<div class="calc">mean r = (2³ − 1)/2 = <span class="hl">3.5 slots</span> = 179.2 µs</div>'],
        verify: { k: [r1.k, r2.k, r10.k], max: [r1.max, r2.max, r10.max], abort: N.backoffRange(16).abort, mf }
      };
    },
    H: {
      tables: [
        { title: 'Parameters (10 Mb/s)', head: ['Parameter', 'Value', 'Role'], rows: [['Slot time', '512 bit times = 51.2 µs', 'Back-off unit'], ['Inter-frame gap', '96 bit times = 9.6 µs', 'Idle before send'], ['Jam', '32 bits', 'Signal collision'], ['Back-off limit', 'k ≤ 10', 'Max 1023 slots'], ['Attempt limit', '16', 'Abort'], ['n, k, r', 'collisions, exponent, random slots', '0 ≤ r < 2ᵏ']] },
        { title: 'Shared vs switched', head: ['Aspect', 'Hub/coax', 'Switch'], rows: [['Collision domain', 'Whole segment', 'Per port (none in full duplex)'], ['Duplex', 'Half', 'Full'], ['CSMA/CD', 'Required', 'Disabled'], ['Bandwidth', 'Shared', 'Per port']] },
        { title: 'Org network proposals', head: ['Proposal', 'Pro', 'Con'], rows: [['L3 switch + VLAN per division', 'Isolation, inter-VLAN routing', 'Single core = SPOF'], ['Branch subnets on low-end VLAN switches', 'Cheap, segmented', 'Limited management'], ['MPLS + VPLS between branches', 'Simple flat L2', 'Broadcasts over WAN, cost']] }
      ],
      choose: { options: ['VLANs', 'Separate physical LANs', 'SDN'], questions: [['Isolate departments sharing one building’s switches', [3, 1, 1], [1, 0, 0], 'VLANs.'], ['Dynamic per-application isolation across a data centre', [1, 0, 3], [0, 0, 1], 'SDN.'], ['Air-gapped classified network', [0, 3, 0], [0, 1, 0], 'Physical.']] }
    },
    I: {
      adv: [['Decentralised', 'No master.'], ['Adaptive', 'Range doubles.'], ['Simple hardware', 'Cheap.'], ['VLANs flexible', 'Logical segments.']],
      dis: [['Unfair capture', 'Winner repeats.'], ['Poor at high load', 'Long waits.'], ['Distance limit', 'Slot bound.']],
      lim: [['Half duplex only', ''], ['Min frame padding', ''], ['VLAN ID 4094 max', '']],
      apps: [['Legacy LANs', ''], ['Campus VLANs', ''], ['ISP VPLS', ''], ['Wi-Fi CSMA/CA', '']]
    },
    J: {
      defs: [['Back-off', `Wait ${kw('r·slot')}, r < 2^min(n,10).`], ['Slot time', `${kw('512 bit times')} ≥ round trip.`], ['VLAN', `${kw('802.1Q-tagged')} logical LAN.`]],
      two: [['Define n, k and r.', '<p>Collisions so far; min(n,10); random slots.</p>'], ['Why a minimum frame size?', '<p>Detect collisions while sending.</p>'], ['Why do switches remove collisions?', '<p>Dedicated full-duplex links.</p>']],
      five: [['Define five back-off parameters.', '<p>Slot, IFG, jam, 10, 16.</p>'], ['Outline the back-off algorithm.', '<p>Flowchart.</p>']],
      ten: [['Explain CSMA/CD and its back-off, why it does not scale, and how switching, VLANs and MPLS/VPLS shape modern organisation networks.', '<p>Full answer.</p>']],
      numerical: [['Range after collision 3?', '<div class="calc"><span class="hl">0..7</span></div>'], ['Max slots?', '<div class="calc"><span class="hl">1023</span></div>'], ['Attempts before abort?', '<div class="calc"><span class="hl">16</span></div>']],
      marks: '<ul class="mb-0"><li>Parameters: 5.</li><li>Algorithm: 5.</li><li>Design: 10.</li></ul>',
      keywords: ['CSMA/CD', 'carrier sense', 'collision', 'jam', 'slot time', 'inter-frame gap', 'binary exponential back-off', 'minimum frame', 'switch', 'full duplex', 'VLAN', '802.1Q', 'MPLS', 'VPLS', 'SDN']
    },
    K: [
      { t: 'num', q: 'After the 3rd collision, what is the largest r a station may choose?', a: 7, tol: 0, why: '2³ − 1.' },
      { t: 'num', q: 'After how many attempts does Ethernet abort a frame?', a: 16, tol: 0, why: 'Attempt limit.' },
      { t: 'mcq', q: 'k after the 14th collision is…', o: ['10', '14', '16', '4'], a: 0, why: 'Capped at 10.', no: [null, 'Cap.', 'Abort limit.', 'No.'] },
      { t: 'tf', q: 'True or false: full-duplex switched Ethernet uses CSMA/CD.', a: false, why: 'No collisions.' },
      { t: 'tf', q: 'True or false: the slot time must be at least the worst-case round-trip delay.', a: true, why: 'Detection.' },
      { t: 'fill', q: 'The 4-byte VLAN tag is defined by IEEE 802.____.', a: ['1q'], why: '802.1Q.' },
      { t: 'match', q: 'Match the parameter to its value at 10 Mb/s.', o: [['Slot time', '51.2 µs'], ['Inter-frame gap', '9.6 µs'], ['Jam', '32 bits'], ['Attempt limit', '16']], why: 'Parameters.' },
      { t: 'scn', q: 'Departments on shared switches flood each other with broadcasts. Fix?', o: ['VLAN per department + inter-VLAN routing', 'More hubs', 'Longer slot time', 'Disable ARP'], a: 0, why: 'Broadcast domains.', no: [null, 'Worse.', 'Irrelevant.', 'Breaks IP.'] },
      { t: 'mcq', q: 'Two stations after their 1st collision both choose from…', o: ['{0, 1}', '{0..3}', '{1}', '{0..1023}'], a: 0, why: 'k = 1.', no: [null, 'n = 2.', 'No.', 'k = 10.'] },
      { t: 'order', q: 'Order a CSMA/CD attempt that collides.', o: ['Sense idle + IFG', 'Transmit', 'Detect collision', 'Send jam', 'Back off r slots'], why: 'Algorithm.' }
    ],
    L: { scenario: 'Explain the CSMA/CD back-off and modern alternatives.', model: '<p>“A station senses the medium; after it is idle for the 9.6 µs <b>inter-frame gap</b> it sends. On a collision it sends a 32-bit <b>jam</b>, then after collision n sets k = min(n, 10) and waits r × 51.2 µs with r random in 0..2ᵏ − 1, aborting after <b>16</b> attempts. The slot time covers the round trip, so frames are at least 64 bytes. The scheme is unfair and scales poorly, so modern LANs use full-duplex <b>switches</b> with no collisions, and <b>VLANs</b> (802.1Q) to segment divisions, routed by a Layer-3 switch. Branches join via MPLS/VPLS or routed VPNs, and SDN can program isolation centrally.”</p>', checklist: ['Sense/IFG', 'Jam', 'n, k, r', 'Slot time', '16 limit', 'Min frame', 'Switching', 'VLAN/MPLS/SDN'] },
    M: {
      myths: [['Collisions still happen on switches.', 'Not in full duplex.', ''], ['Back-off range grows forever.', 'Capped at 1023.', ''], ['VLANs route traffic.', 'Need L3.', ''], ['SDN removes the need for any segmentation.', 'It programs it.', ''], ['Min frame is arbitrary.', 'Round-trip bound.', '']],
      sheet: { def: 'Sense, send, detect, jam, back off.', flow: 'idle → send → collide → jam → r·slot → retry', points: ['k = min(n,10).', '0 ≤ r < 2ᵏ.', '16 attempts.', 'Slot 51.2 µs.', 'Min frame 64 B.', 'Switch + VLAN today.'], keywords: ['CSMA/CD', 'back-off', 'slot', 'VLAN'], formula: 'r ∈ [0, 2^min(n,10) − 1]' }
    }
  });
})();
