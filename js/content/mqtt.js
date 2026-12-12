/* VisualCS content — MQTT publish/subscribe: broker, topics and wildcards, QoS 0/1/2 handshakes, retained messages, last will, packet size (sections A–M). Simulation: js/viz/mqtt.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  /** Topic filter matching: '+' = exactly one level, '#' = this level and everything below (last only). $-topics are not matched by a leading wildcard. */
  function match(filter, topic) {
    const f = filter.split('/'), t = topic.split('/');
    if (topic.startsWith('$') && (f[0] === '+' || f[0] === '#')) return false;
    for (let i = 0; i < f.length; i++) {
      if (f[i] === '#') return i === f.length - 1;
      if (i >= t.length) return false;
      if (f[i] !== '+' && f[i] !== t[i]) return false;
    }
    return f.length === t.length;
  }
  function validFilter(f) { const p = f.split('/'); return p.every((x, i) => (x === '#' ? i === p.length - 1 : x === '+' || !/[+#]/.test(x))); }
  /**
   * Run a broker script. Events: connect {c, will}, sub {c, f, qos}, pub {c, topic, payload, qos, retain}, drop {c} (ungraceful), disc {c}.
   * Returns a snapshot after each event: deliveries, retained store, subscriptions and a log line.
   */
  function run(script) {
    const subs = [], retained = {}, wills = {}, online = new Set(), snaps = [];
    const route = (from, topic, payload, qos, retain) => {
      if (retain) { if (payload === '') delete retained[topic]; else retained[topic] = { payload, qos }; }
      const best = {};
      subs.forEach(s => { if (online.has(s.c) && match(s.f, topic)) best[s.c] = Math.max(best[s.c] ?? -1, Math.min(qos, s.qos)); });
      return Object.entries(best).map(([to, q]) => ({ from, to, topic, payload, qos: q, retained: false }));
    };
    script.forEach(e => {
      let del = [], log = '';
      if (e.t === 'connect') { online.add(e.c); if (e.will) wills[e.c] = e.will; log = `${e.c} connects${e.will ? ` with last will “${e.will.topic} = ${e.will.payload}”` : ''}`; }
      if (e.t === 'sub') { online.add(e.c); subs.push({ c: e.c, f: e.f, qos: e.qos }); del = Object.entries(retained).filter(([t]) => match(e.f, t)).map(([t, m]) => ({ from: 'broker', to: e.c, topic: t, payload: m.payload, qos: Math.min(m.qos, e.qos), retained: true })); log = `${e.c} subscribes to “${e.f}” (QoS ${e.qos})${del.length ? ` — receives ${del.length} retained message${del.length > 1 ? 's' : ''} at once` : ''}`; }
      if (e.t === 'pub') { online.add(e.c); del = route(e.c, e.topic, e.payload, e.qos, e.retain); log = `${e.c} publishes “${e.topic}” = ${e.payload} (QoS ${e.qos}${e.retain ? ', retain' : ''}) → ${del.length ? del.map(d => d.to).join(', ') : 'nobody'}`; }
      if (e.t === 'drop') { online.delete(e.c); const w = wills[e.c]; if (w) { del = route('broker', w.topic, w.payload, w.qos ?? 1, w.retain); log = `${e.c} vanishes without DISCONNECT — broker publishes its last will “${w.topic} = ${w.payload}”`; } else log = `${e.c} vanishes`; delete wills[e.c]; }
      if (e.t === 'disc') { online.delete(e.c); delete wills[e.c]; log = `${e.c} disconnects cleanly — the will is discarded`; }
      snaps.push({ e, del, log, retained: JSON.parse(JSON.stringify(retained)), subs: subs.map(s => ({ ...s })), online: [...online] });
    });
    return snaps;
  }
  /**
   * Publisher → broker handshake for one message. lose = name of the first packet to be lost ('PUBLISH', 'PUBACK', 'PUBREC', 'PUBREL', 'PUBCOMP') or null.
   * Returns the packet sequence and how many times the broker accepted (delivered) the message.
   */
  function qosFlow(qos, lose) {
    const seq = [], dir = { PUBLISH: '→', PUBACK: '←', PUBREC: '←', PUBREL: '→', PUBCOMP: '←' };
    let lost = false, deliveries = 0; const stored = new Set();
    const send = (p, dup) => { const l = !lost && p === lose; if (l) lost = true; seq.push({ p, dir: dir[p], lost: l, dup: !!dup }); return !l; };
    if (qos === 0) { if (send('PUBLISH')) deliveries++; return { seq, deliveries, packets: seq.length, outcome: deliveries ? 'delivered once' : 'lost — never retried' }; }
    if (qos === 1) {
      let done = false, dup = false;
      while (!done) { if (send('PUBLISH', dup)) { deliveries++; if (send('PUBACK')) done = true; else seq.push({ p: 'timeout', dir: '', note: 'no PUBACK → resend with DUP' }); } else seq.push({ p: 'timeout', dir: '', note: 'no PUBACK → resend with DUP' }); dup = true; }
      return { seq, deliveries, packets: seq.filter(s => s.dir).length, outcome: deliveries === 1 ? 'delivered once' : `delivered ${deliveries} times (duplicate!)` };
    }
    let dup = false, phase = 1;
    while (phase === 1) { if (send('PUBLISH', dup)) { if (!stored.has(1)) { stored.add(1); deliveries++; } if (send('PUBREC')) phase = 2; else seq.push({ p: 'timeout', dir: '', note: 'no PUBREC → resend PUBLISH (DUP); broker recognises the packet id' }); } else seq.push({ p: 'timeout', dir: '', note: 'no PUBREC → resend PUBLISH (DUP)' }); dup = true; }
    while (phase === 2) { if (send('PUBREL')) { stored.delete(1); if (send('PUBCOMP')) phase = 3; else seq.push({ p: 'timeout', dir: '', note: 'no PUBCOMP → resend PUBREL' }); } else seq.push({ p: 'timeout', dir: '', note: 'no PUBCOMP → resend PUBREL' }); }
    return { seq, deliveries, packets: seq.filter(s => s.dir).length, outcome: 'delivered exactly once' };
  }
  const utf8 = s => { let n = 0; for (const ch of s) { const c = ch.codePointAt(0); n += c < 0x80 ? 1 : c < 0x800 ? 2 : c < 0x10000 ? 3 : 4; } return n; };
  /** MQTT 3.1.1 PUBLISH size: fixed header (1 + remaining-length bytes) + 2-byte topic length + topic + packet id (QoS > 0) + payload. */
  function size(topic, payload, qos) { const rem = 2 + utf8(topic) + (qos ? 2 : 0) + utf8(payload), rl = rem < 128 ? 1 : rem < 16384 ? 2 : rem < 2097152 ? 3 : 4; return { fixed: 1 + rl, rem, total: 1 + rl + rem, header: 1 + rl + 2 + utf8(topic) + (qos ? 2 : 0) }; }
  function httpSize(topic, payload) { const h = `POST /${topic} HTTP/1.1\r\nHost: broker.local\r\nContent-Type: text/plain\r\nContent-Length: ${utf8(payload)}\r\n\r\n`; return { header: utf8(h), total: utf8(h) + utf8(payload) }; }
  const SCRIPT = [
    { t: 'connect', c: 'gh1', will: { topic: 'greenhouse/gh1/status', payload: 'offline', qos: 1, retain: true } },
    { t: 'pub', c: 'gh1', topic: 'greenhouse/gh1/status', payload: 'online', qos: 1, retain: true },
    { t: 'sub', c: 'logger', f: 'greenhouse/#', qos: 1 },
    { t: 'sub', c: 'phone', f: 'greenhouse/+/temp', qos: 0 },
    { t: 'pub', c: 'gh1', topic: 'greenhouse/gh1/temp', payload: '31.5', qos: 1 },
    { t: 'pub', c: 'gh2', topic: 'greenhouse/gh2/humidity', payload: '78', qos: 0 },
    { t: 'pub', c: 'gh1', topic: 'greenhouse/gh1/temp/raw', payload: '0x0C4E', qos: 0 },
    { t: 'sub', c: 'fan', f: 'greenhouse/gh1/fan/set', qos: 1 },
    { t: 'pub', c: 'phone', topic: 'greenhouse/gh1/fan/set', payload: 'ON', qos: 1 },
    { t: 'sub', c: 'dashboard', f: 'greenhouse/+/status', qos: 1 },
    { t: 'drop', c: 'gh1' }
  ];
  VCS.mqtt = { match, validFilter, run, qosFlow, size, httpSize, SCRIPT };

  VCS.defineTopic('mqtt', {
    tagline: 'In MQTT, devices never talk to each other directly. They <b>publish</b> messages to named <b>topics</b> on a <b>broker</b> and <b>subscribe</b> with topic filters (<b>+</b> one level, <b>#</b> everything below). The broker routes each message to every matching subscriber, at a <b>QoS</b> of at most once, at least once or exactly once, and can remember the last value (<b>retained</b>) and announce a device’s death (<b>last will</b>).',
    A: {
      what: 'MQTT (Message Queuing Telemetry Transport) is a lightweight publish/subscribe messaging protocol running over TCP, designed by IBM in 1999 for constrained devices and unreliable, low-bandwidth networks, and now an OASIS standard. Clients connect to a central broker; publishers send messages with a topic name (e.g. greenhouse/gh1/temp), a payload, a QoS level and a retain flag; subscribers register topic filters. The broker matches topics to filters and forwards messages, decoupling senders and receivers in space (they don’t know each other) and time (with retained messages and persistent sessions).',
      why: 'IoT devices need to send small readings and receive commands over flaky links with tiny code footprints. MQTT’s 2-byte minimum header, persistent connection, push delivery and built-in delivery guarantees make it far cheaper and more responsive than polling an HTTP API, and its topic hierarchy organises thousands of devices naturally.',
      problem: 'Deliver messages between many devices and applications reliably and efficiently, without them needing to know about each other.',
      where: 'Smart homes (Home Assistant), industrial telemetry and alarms, vehicle telematics, patient monitoring, chat and notification systems, cloud IoT hubs (AWS IoT Core, Azure IoT Hub), brokers such as Mosquitto, HiveMQ and EMQX.',
      happens: 'Client CONNECTs (optionally with a last will) → subscribers SUBSCRIBE with topic filters → a publisher sends PUBLISH with topic, payload, QoS and retain → the broker stores it if retained, matches it against every subscription and forwards it at min(publish QoS, subscription QoS) → handshakes (PUBACK, or PUBREC/PUBREL/PUBCOMP) confirm delivery hop by hop → if a client disappears without DISCONNECT, the broker publishes its will.',
      model: '<b>A magazine stand:</b> writers (publishers) hand articles to the newsagent (broker) labelled by section; readers (subscribers) ask for “sport/*” or “everything under news/”. Writers never meet readers. The newsagent keeps the latest issue of each section on the shelf for new readers (retained), and if a columnist disappears, posts their pre-written farewell (last will).',
      outcomes: ['Explain publish/subscribe and the broker’s role.', 'Design a topic hierarchy and match + and # wildcards.', 'Describe QoS 0, 1 and 2 handshakes and their guarantees.', 'Use retained messages, last will and persistent sessions.', 'Compute MQTT packet sizes and compare with HTTP.', 'Secure MQTT with TLS and authentication.']
    },
    B: {
      title: 'The greenhouse',
      story: 'Two greenhouse controllers publish temperature and humidity; a phone app wants only temperatures, a cloud logger wants everything, and a fan waits for commands. Controller gh1 connects with a last will “greenhouse/gh1/status = offline”, then publishes a retained “online”. The logger subscribes to greenhouse/# and the phone to greenhouse/+/temp. A temperature reading reaches both; humidity reaches only the logger; a reading on greenhouse/gh1/temp/raw does not reach the phone because + matches exactly one level. The phone sets the fan ON by publishing to the fan’s command topic. A dashboard that subscribes later instantly gets the retained “online”. When gh1’s Wi-Fi dies, the broker publishes “offline” on its behalf.',
      life: [['🏪', 'Newsagent', 'Broker.'], ['✍️', 'Writer', 'Publisher.'], ['📖', 'Reader with a subscription', 'Subscriber + topic filter.'], ['🗂️', 'Magazine section', 'Topic level.'], ['📌', 'Latest issue on the shelf', 'Retained message.'], ['✉️', 'Pre-written farewell', 'Last will and testament.']],
      tech: [['Broker', 'Routes by topic', ''], ['Topic', 'greenhouse/gh1/temp', ''], ['Filter', 'greenhouse/+/temp, greenhouse/#', ''], ['QoS', '0, 1, 2', ''], ['Retain / LWT', 'Last value / death notice', '']],
      map: [['Phone gets temps only', '+ wildcard', ''], ['Logger gets everything', '# wildcard', ''], ['Dashboard learns status instantly', 'Retained', ''], ['“offline” appears', 'Last will', '']],
      reality: 'Real deployments add TLS, username/password or certificates, access-control lists per topic, persistent sessions (clean-session = false) and keep-alive pings that detect dead clients.'
    },
    C: {
      intro: 'Publishers, broker and subscribers.',
      math: `<div class="formula">delivered QoS = min(publish QoS, subscription QoS) &nbsp;&nbsp; + = one level &nbsp;&nbsp; # = rest of the tree (last)</div>
        <div class="formula" style="font-size:1rem">PUBLISH bytes = 1 + len(remaining length) + 2 + len(topic) + (2 if QoS &gt; 0) + len(payload) &nbsp;&nbsp; QoS 0: 1 packet, QoS 1: 2, QoS 2: 4</div>`,
      diagram: {
        w: 1100, h: 260, title: 'Publish/subscribe through a broker', desc: 'Sensor clients publish messages with topics to the broker. The broker keeps retained messages and last wills, matches each topic against the subscription filters and forwards to subscribers: a phone with greenhouse/+/temp, a cloud logger with greenhouse/# and a fan subscribed to its command topic. Publishers and subscribers never connect to each other directly.',
        nodes: [['p1', 20, 30, 190, 56, 'gh1 sensor', 'pub greenhouse/gh1/temp', 'green'], ['p2', 20, 160, 190, 56, 'gh2 sensor', 'pub …/gh2/humidity', 'green'], ['b', 400, 80, 220, 90, 'Broker', 'match topics → filters', 'purple'], ['r', 400, 200, 220, 50, 'Retained + wills', 'last value per topic', 'slate'], ['s1', 820, 10, 250, 56, 'Phone', 'sub greenhouse/+/temp', 'blue'], ['s2', 820, 100, 250, 56, 'Logger', 'sub greenhouse/#', 'blue'], ['s3', 820, 190, 250, 56, 'Fan', 'sub …/gh1/fan/set', 'amber']],
        edges: [['p1', 'b', 'PUBLISH'], ['p2', 'b', 'PUBLISH'], ['b', 's1', ''], ['b', 's2', ''], ['b', 's3', ''], ['b', 'r', '']]
      },
      legend: [['green', 'Publishers'], ['purple', 'Broker'], ['blue', 'Subscribers']]
    },
    D: {
      intro: 'Two views. <b>Broker routing</b> steps through a greenhouse scenario event by event: connects with a will, retained status, wildcard subscriptions, publishes that reach some subscribers and not others, a late subscriber receiving retained values, and an ungraceful disconnect triggering the will. Use the filter tester to try your own filters. <b>QoS handshakes</b> sends one message at QoS 0, 1 or 2 and lets you lose any packet to see what each level guarantees.',
      whatif: 'Lose the PUBACK at QoS 1 — the broker receives the message twice. Lose PUBREC at QoS 2 — the packet id stops the duplicate. Try filters like greenhouse/#/temp (invalid) or +/+/temp.',
      reality: 'Routing implements MQTT 3.1.1 matching rules exactly, including min(QoS), one delivery per client even if several of its filters match, retained delivery on subscribe and will publication on ungraceful disconnect. Packet sizes follow the 3.1.1 PUBLISH layout.'
    },
    E: [
      ['Connect', 'Client opens TCP to the broker and sends CONNECT (client id, keep-alive, optional credentials and last will).', 'Persistent session.', 'Client', 'Broker address', 'CONNACK', 'Subscribe/publish.'],
      ['Subscribe', 'SUBSCRIBE with one or more topic filters and a maximum QoS.', 'Say what you want.', 'Subscriber', 'Filters', 'SUBACK + retained msgs', 'Wait.'],
      ['Publish', 'PUBLISH with topic, payload, QoS and retain flag.', 'Send data or commands.', 'Publisher', 'Reading', 'Message', 'Broker.'],
      ['Route', 'Broker stores retained messages and matches the topic against every subscription.', 'Decoupling.', 'Broker', 'Message', 'Recipients', 'Deliver.'],
      ['Deliver with QoS', 'Hop-by-hop handshakes: none (0), PUBACK (1), PUBREC/PUBREL/PUBCOMP (2), at min(QoS).', 'Reliability trade-off.', 'Broker ↔ clients', 'Message', 'Confirmed delivery', 'Done.'],
      ['Will and retained state', 'On ungraceful loss the broker publishes the will; retained values greet late subscribers.', 'State and liveness.', 'Broker', 'Lost connection / new sub', 'Status messages', 'Monitor.']
    ],
    F: [
      { term: 'Publish/subscribe and the broker', alias: ['publish subscribe', 'pub sub', 'pubsub', 'broker', 'mqtt broker', 'mosquitto', 'hivemq', 'emqx', 'decoupling'], def: 'Senders publish to topics on a broker; receivers subscribe; the broker routes. Neither side knows the other.', purpose: 'Space, time and synchronisation decoupling for many-to-many messaging.', how: 'Persistent TCP connections from each client to the broker.', example: 'Mosquitto running on a Raspberry Pi gateway.', related: 'Topic', deep: '<p>The broker also authenticates, authorises (ACLs), keeps sessions and persists messages.</p>' },
      { term: 'Topics and wildcards', alias: ['topic', 'topic filter', 'wildcard', 'single level wildcard', 'multi level wildcard', 'plus', 'hash'], def: 'Topics are UTF-8 strings with / separating levels. Filters may use + (exactly one level) and # (this level and everything below, last only).', purpose: 'Organise and select messages.', how: 'greenhouse/+/temp matches greenhouse/gh1/temp but not greenhouse/gh1/temp/raw; greenhouse/# matches all.', example: 'home/livingroom/temperature.', related: 'Broker', deep: '<p>Topics beginning with $ (e.g. $SYS/) are broker-internal and not matched by a leading wildcard. No leading slash; be consistent with case.</p>' },
      { term: 'QoS levels', alias: ['qos', 'quality of service', 'qos 0', 'qos 1', 'qos 2', 'at most once', 'at least once', 'exactly once', 'puback', 'pubrec', 'pubrel', 'pubcomp'], def: 'QoS 0: at most once, fire and forget. QoS 1: at least once, PUBACK, may duplicate. QoS 2: exactly once, four-step PUBLISH/PUBREC/PUBREL/PUBCOMP.', purpose: 'Trade reliability against overhead.', how: 'Applies per hop; subscriber gets min(publish, subscription) QoS.', example: 'Temperature every 10 s: QoS 0. Alarm: QoS 1. Billing event: QoS 2.', related: 'Session', deep: '<p>QoS 1 duplicates must be idempotent (setting a value twice is harmless; “increment” is not).</p>' },
      { term: 'Retained messages', alias: ['retain', 'retained message', 'last known good', 'retain flag'], def: 'A message published with retain = 1 is stored by the broker as the last value for that topic and sent immediately to new subscribers.', purpose: 'New clients learn current state without waiting.', how: 'One retained message per topic; publish an empty retained payload to clear.', example: 'Retained “online” status.', related: 'Last will', deep: '<p>Retained ≠ queued history: only the latest value is kept.</p>' },
      { term: 'Last will and testament', alias: ['last will', 'lwt', 'will message', 'keep alive', 'keepalive'], def: 'A message the client registers at CONNECT; the broker publishes it if the client disconnects without a DISCONNECT (crash, network loss, keep-alive timeout).', purpose: 'Detect dead devices.', how: 'Usually retained “offline” on a status topic, paired with a retained “online” after connecting.', example: 'greenhouse/gh1/status = offline.', related: 'Retained', deep: '<p>The keep-alive interval (PINGREQ/PINGRESP) lets the broker notice silent failures.</p>' },
      { term: 'Persistent sessions', alias: ['persistent session', 'clean session', 'clean start', 'offline queue', 'session'], def: 'With clean session = false, the broker remembers a client’s subscriptions and queues QoS 1/2 messages while it is offline.', purpose: 'Battery devices that sleep can catch up.', how: 'Same client id on reconnect.', example: 'A sensor waking every 10 minutes receives queued commands.', related: 'QoS', deep: '<p>Queues consume broker memory; set limits and expiry.</p>' },
      { term: 'MQTT vs HTTP vs CoAP; security', alias: ['mqtt vs http', 'coap', 'mqtt sn', 'tls', 'mqtts', 'port 1883', 'port 8883', 'acl'], def: 'MQTT: TCP pub/sub, ~2-byte header, push. HTTP: request/response, 100+ byte headers. CoAP: UDP request/response for constrained devices. MQTT-SN uses numeric topic ids over non-TCP links.', purpose: 'Pick the right protocol.', how: 'Secure MQTT with TLS (port 8883), credentials or client certificates, and topic ACLs.', example: '29-byte MQTT PUBLISH vs ~107-byte minimal HTTP POST for the same reading.', related: 'Broker', deep: '<p>MQTT itself does not encrypt; plain port 1883 should never cross the internet.</p>' }
    ],
    G: function () {
      const M = VCS.mqtt, s = M.size('greenhouse/gh1/temp', '31.5', 1), h = M.httpSize('greenhouse/gh1/temp', '31.5'), q1 = M.qosFlow(1, 'PUBACK'), q2 = M.qosFlow(2, 'PUBREC');
      const F = ['greenhouse/#', 'greenhouse/+/temp', '+/+/temp'], T = ['greenhouse/gh1/temp', 'greenhouse/gh1/temp/raw', 'greenhouse/gh2/humidity'];
      return {
        intro: 'Greenhouse controller gh1 publishes “31.5” to greenhouse/gh1/temp at QoS 1.',
        steps: [
          ['Wildcard matching', `<div class="calc">${F.map(f => `${f.padEnd(18)} ${T.map(t => (M.match(f, t) ? '✔' : '✘')).join('  ')}`).join('\n')}\n(columns: ${T.join(', ')})</div>`],
          ['Packet size', `<div class="calc">remaining = 2 + 19 (topic) + 2 (packet id) + 4 (payload) = ${s.rem}\ntotal = 1 + 1 + ${s.rem} = <span class="hl">${s.total} bytes</span></div>`],
          ['Compare HTTP', `<div class="calc">POST with minimal headers ≈ ${h.total} bytes (${h.header} of headers) → MQTT is ${Math.round(h.total / s.total * 10) / 10}× smaller</div>`],
          ['QoS 1 with a lost PUBACK', `<div class="calc">${q1.seq.map(x => x.dir ? `${x.p}${x.dup ? ' (DUP)' : ''} ${x.dir}${x.lost ? ' ✘ lost' : ''}` : '… ' + x.note).join('\n')}\n→ ${q1.outcome}</div>`],
          ['QoS 2 with a lost PUBREC', `<div class="calc">${q2.seq.map(x => x.dir ? `${x.p}${x.dup ? ' (DUP)' : ''} ${x.dir}${x.lost ? ' ✘ lost' : ''}` : '… ' + x.note).join('\n')}\n→ ${q2.outcome}</div>`]
        ],
        result: `<p>The reading costs <b>${s.total} bytes</b> on the wire. At QoS 1 a lost acknowledgement makes the broker receive it <b>twice</b>; QoS 2’s packet id and two-phase handshake guarantee exactly once, at the price of ${q2.packets} packets instead of ${q1.packets}.</p>`,
        interpret: 'Use QoS 0 for frequent, replaceable readings, QoS 1 for important messages whose handling is idempotent, and QoS 2 only when duplicates would be harmful.',
        tryit: ['Does home/+/light match home/kitchen/light/1?', '<p><b>No</b> — + matches exactly one level; the topic has four levels. home/# or home/+/light/+ would match.</p>']
      };
    },
    H: {
      tables: [
        { title: 'QoS levels', head: ['', 'QoS 0', 'QoS 1', 'QoS 2'], rows: [['Guarantee', 'At most once', 'At least once', 'Exactly once'], ['Packets', 'PUBLISH', 'PUBLISH, PUBACK', 'PUBLISH, PUBREC, PUBREL, PUBCOMP'], ['Duplicates', 'No', 'Possible', 'No'], ['Loss', 'Possible', 'No', 'No'], ['Use', 'Frequent telemetry', 'Alarms, commands (idempotent)', 'Billing, critical events']] },
        { title: 'MQTT vs HTTP vs CoAP', head: ['', 'MQTT', 'HTTP', 'CoAP'], rows: [['Transport', 'TCP', 'TCP', 'UDP'], ['Model', 'Publish/subscribe', 'Request/response', 'Request/response (+observe)'], ['Header overhead', '~2 bytes min.', '100+ bytes', '4 bytes'], ['Reliability', 'QoS 0/1/2', 'Application retries', 'Confirmable messages'], ['Push to device', 'Yes', 'Polling/websockets', 'Observe']] }
      ],
      choose: { options: ['QoS 0', 'QoS 1', 'QoS 2'], questions: [['Room temperature every 5 seconds', [3, 1, 0], [1, 0, 0], 'Next reading replaces a lost one.'], ['“Door forced open” alarm', [0, 3, 1], [0, 1, 0], 'Must arrive; duplicate harmless.'], ['“Charge customer Rs 500” event', [0, 1, 3], [0, 0, 1], 'Duplicates cost money.']] }
    },
    I: {
      adv: [['Tiny overhead', '2-byte header.'], ['Push', 'No polling.'], ['Decoupled', 'Devices don’t know each other.'], ['Built-in reliability', 'QoS, retained, LWT, sessions.']],
      dis: [['Broker is central', 'Single point of failure unless clustered.'], ['TCP required', 'Use MQTT-SN for non-IP links.'], ['No payload schema', 'Agree formats yourself.']],
      lim: [['Security not default', 'Must add TLS and ACLs.'], ['Ordering', 'Only per topic/QoS.'], ['Large messages', 'Not designed for bulk files.']],
      apps: [['Smart home', 'Home Assistant, Tasmota.'], ['Industry', 'Telemetry, alarms.'], ['Vehicles', 'Telematics.'], ['Cloud IoT', 'AWS IoT Core, Azure IoT Hub.']]
    },
    J: {
      defs: [['Broker', `Server that ${kw('routes messages')} from publishers to matching subscribers.`], ['Retained message', `Last message on a topic ${kw('stored for new subscribers')}.`], ['Last will', `Message the broker publishes when a client ${kw('disconnects ungracefully')}.`]],
      two: [['Difference between + and #?', `<p>${kw('+')} matches one level; ${kw('#')} matches all remaining levels.</p>`], ['Why can QoS 1 duplicate?', `<p>If the ${kw('PUBACK is lost')}, the sender resends the PUBLISH.</p>`], ['What QoS does a subscriber receive?', `<p>${kw('min')}(publish QoS, subscription QoS).</p>`]],
      five: [['Explain the QoS 2 handshake.', '<p>PUBLISH → PUBREC → PUBREL → PUBCOMP with packet id; Section G.</p>'], ['Design a topic hierarchy for a smart building.', '<p>building/floor/room/device/measurement; wildcards for dashboards.</p>']],
      ten: [['Design the messaging for a fleet of battery sensors and actuators using MQTT features.', '<p>Topics, QoS per message type, retained state, LWT, persistent sessions for sleepers, TLS/ACL, broker placement.</p>']],
      numerical: [['PUBLISH, topic “a/b” (3 B), payload 10 B, QoS 0: size?', '<div class="calc">2 + 3 + 10 = 15 → 1 + 1 + 15 = <span class="hl">17 bytes</span></div>'], ['Packets for 100 messages at QoS 2 with no loss?', '<div class="calc">4 × 100 = <span class="hl">400</span></div>']],
      marks: '<ul class="mb-0"><li>Architecture: 2.</li><li>Topics/wildcards: 2.</li><li>QoS handshake: 4.</li><li>Features: 2.</li></ul>',
      keywords: ['broker', 'publish', 'subscribe', 'topic', 'wildcard', 'QoS', 'PUBACK', 'retained', 'last will', 'TLS']
    },
    K: [
      { t: 'mcq', q: 'Which filter matches home/kitchen/temp but not home/kitchen/temp/raw?', o: ['home/#', 'home/+/temp', 'home/kitchen/#', '#'], a: 1, why: '+ is one level.', no: ['Matches both.', null, 'Matches both.', 'Everything.'] },
      { t: 'tf', q: 'True or false: in MQTT, the publisher must know the subscriber’s address.', a: false, why: 'The broker decouples them.' },
      { t: 'mcq', q: 'QoS 1 guarantees…', o: ['At most once', 'At least once', 'Exactly once', 'In-order delivery across topics'], a: 1, why: 'May duplicate.', no: ['QoS 0.', null, 'QoS 2.', 'No.'] },
      { t: 'num', q: 'How many packets does one QoS 2 publish (no loss) use between publisher and broker?', a: 4, tol: 0, why: 'PUBLISH, PUBREC, PUBREL, PUBCOMP.' },
      { t: 'mcq', q: 'A subscription at QoS 0 receives a message published at QoS 2. Delivered QoS?', o: ['0', '1', '2', 'Rejected'], a: 0, why: 'min(2, 0).', no: [null, 'No.', 'No.', 'No.'] },
      { t: 'scn', q: 'A dashboard opened at noon shows “unknown” for every light until each light next changes. Fix?', o: ['Use QoS 2', 'Publish light states with retain', 'Use HTTP', 'Add a last will'], a: 1, why: 'Retained state greets new subscribers.', no: ['Not about state.', null, 'Unnecessary.', 'For disconnects.'] },
      { t: 'fill', q: 'The message a broker publishes when a client disconnects unexpectedly is the last ____.', a: ['will', 'will and testament'], why: 'LWT.' },
      { t: 'num', q: 'PUBLISH: topic 10 bytes, payload 6 bytes, QoS 1. Total bytes?', a: 22, tol: 0, why: 'remaining 2+10+2+6 = 20 → 1+1+20.' },
      { t: 'mcq', q: 'MQTT normally runs over…', o: ['UDP', 'TCP', 'Bluetooth only', 'Raw Ethernet'], a: 1, why: 'TCP (MQTT-SN for others).', no: ['CoAP.', null, 'No.', 'No.'] },
      { t: 'order', q: 'Order the QoS 2 flow.', o: ['PUBLISH', 'PUBREC', 'PUBREL', 'PUBCOMP'], why: 'Four-step handshake.' },
      { t: 'match', q: 'Match.', o: [['Retain', 'Last value for new subscribers'], ['LWT', 'Announces ungraceful disconnect'], ['#', 'Multi-level wildcard'], ['Clean session = false', 'Queue messages while offline']], why: 'Features.' }
    ],
    L: { scenario: 'A product owner asks why the team doesn’t just have each sensor POST to the web API every 10 seconds instead of “adding a broker”.', model: '<p>“Each sensor would open requests with <b>100+ bytes of headers</b> to send a 4-byte reading, and the server could never <b>push</b> a command back — devices would have to poll. With MQTT each reading is about <b>29 bytes</b> on an already-open connection, any app can subscribe to exactly the topics it needs, the dashboard gets the <b>last value instantly</b> (retained), and we’re told automatically when a sensor dies (<b>last will</b>). The broker is one small service we can secure with TLS.”</p>', checklist: ['Overhead', 'Push', 'Decoupling', 'Retained/LWT', 'Security'] },
    M: {
      myths: [['MQTT is a message queue that stores history.', 'Only retained last values and offline queues.', ''], ['QoS 2 is always best.', 'Four packets per message; usually overkill.', ''], ['# can appear anywhere.', 'Only as the last level.', ''], ['MQTT is encrypted.', 'Not unless you add TLS.', ''], ['The subscriber gets the publisher’s QoS.', 'It gets min(pub, sub).', '']],
      sheet: { def: 'MQTT is a lightweight TCP publish/subscribe protocol where a broker routes messages by topic.', flow: 'CONNECT (+will) → SUBSCRIBE filters → PUBLISH → broker matches → deliver at min QoS', points: ['+ one level, # rest.', 'QoS 0/1/2 = at most/at least/exactly once.', 'Retain = last value.', 'LWT = death notice.', 'TLS on 8883.'], keywords: ['broker', 'topic', 'QoS', 'retain', 'LWT'], formula: 'QoS_delivered = min(QoS_pub, QoS_sub)' }
    }
  });
})();
