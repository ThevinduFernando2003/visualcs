/* VisualCS content — IoT architecture: anatomy of a Thing and placing processing at the edge, fog or cloud (sections A–M). Simulation: js/viz/iot-architecture.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  /* Illustrative order-of-magnitude figures for a vibration-monitoring node (1 kHz × 2-byte samples). */
  const STAGES = [
    { id: 'filter', name: 'Filter + decimate', out: 500, cpu: 0.4, lat: { edge: 2, fog: 0.5, cloud: 0.2 } },
    { id: 'features', name: 'Extract features (FFT)', out: 64, cpu: 1.2, lat: { edge: 20, fog: 3, cloud: 1 } },
    { id: 'detect', name: 'Detect anomaly', out: 1, cpu: 0.3, lat: { edge: 5, fog: 1, cloud: 0.5 } }
  ];
  const RAW = 2000;  // bytes per second leaving the sensor
  const LINKS = {
    wifi: { name: 'Wi-Fi', cap: 500000, uj: 0.6, base: 60, hop: 5 },
    ble: { name: 'BLE', cap: 20000, uj: 0.4, base: 0.5, hop: 15 },
    nbiot: { name: 'NB-IoT', cap: 20000, uj: 4, base: 1, hop: 1500 },
    lora: { name: 'LoRa', cap: 600, uj: 25, base: 0, hop: 50 }
  };
  const BACKHAUL = { cap: 1e6, hop: 60 };     // fog → cloud: 1 MB/s, 60 ms one way
  const BATTERY_J = 18000;                     // two AA cells ≈ 2 × 2.5 Wh
  const TIER = ['edge', 'fog', 'cloud'];
  const PLACE_NAMES = { '0,0': 'Everything raw to the cloud', '1,1': 'Filter on the device', '2,2': 'Features on the device', '3,3': 'Decide on the device', '0,3': 'Gateway does it all', '1,3': 'Device filters, gateway decides', '2,3': 'Device features, gateway decides', '0,2': 'Gateway features, cloud decides', '0,1': 'Gateway filters', '1,2': 'Device filters, gateway features' };

  /**
   * e = number of stages run on the device, f (≥ e) = stages finished by the fog gateway; the rest run in the cloud.
   * Returns bandwidth, link utilisation, decision latency, device energy and offline behaviour.
   */
  function plan(o) {
    const L = LINKS[o.link || 'lora'], N = o.n || 20, e = o.e, f = Math.max(o.e, o.f);
    const size = k => (k === 0 ? RAW : STAGES[k - 1].out);
    const where = STAGES.map((s, i) => (i < e ? 'edge' : i < f ? 'fog' : 'cloud'));
    const up = size(e), back = N * size(f);
    const util = up / L.cap, butil = back / BACKHAUL.cap;
    const cpu = STAGES.slice(0, e).reduce((a, s) => a + s.cpu, 0);
    const radio = up * L.uj / 1000;                       // mJ/s
    const mJs = cpu + radio + L.base, Jday = mJs * 86.4;
    const days = BATTERY_J / Jday;
    // latency to the decision: compute where each stage runs + the hops data must travel before the detector
    const det = where[2];
    let lat = STAGES.reduce((a, s, i) => a + s.lat[where[i]], 0);
    if (det !== 'edge') lat += L.hop + size(e) / L.cap * 1000;
    if (det === 'cloud') lat += BACKHAUL.hop + back / BACKHAUL.cap * 1000;
    const sat = util > 1 || butil > 1;
    return { e, f, where, up, back, util, butil, cpu, radio, base: L.base, mJs, Jday, days, lat: sat ? Infinity : lat, sat, offline: det !== 'cloud', cloudGB: N * size(f) * 86400 / 1e9, name: PLACE_NAMES[e + ',' + f] || `${e} on device, ${f - e} on gateway` };
  }
  function all(o) { const r = []; for (let e = 0; e <= 3; e++) for (let f = e; f <= 3; f++) r.push(plan({ ...o, e, f })); return r; }
  /** Best plan: feasible, decision ≤ maxLat ms, then longest battery life. */
  function best(o, maxLat) { return all(o).filter(p => !p.sat && p.lat <= (maxLat || 200)).sort((a, b) => b.days - a.days)[0] || null; }
  VCS.iotarch = { STAGES, RAW, LINKS, BACKHAUL, BATTERY_J, TIER, plan, all, best };

  VCS.defineTopic('iot-architecture', {
    tagline: 'An IoT system is <b>Things</b> (sensors, actuators, a microcontroller, a radio and a battery) joined to the <b>Internet</b> (gateways, cloud, analytics). The key design question is <b>where to process the data</b>: on the device (edge), at a nearby gateway (fog) or in the cloud — and the answer is decided by bandwidth, latency, energy and what must keep working offline.',
    A: {
      what: 'The Internet of Things connects everyday physical objects — meters, pumps, wearables, cars, lights — to networks so they can sense, report and act without a person in the loop (machine-to-machine, M2M). A Thing is a small, constrained computer built around a microcontroller with sensors, actuators, local and remote communication and power management. Data flows up through layers: perception (devices), edge processing, a fog/gateway layer, and the cloud for storage, analytics and AI; commands flow back down to actuators.',
      why: 'Raw sensor data is huge and Things are weak: a battery-powered node cannot stream kilobytes per second over a low-power radio for years. Processing close to the source cuts bandwidth and latency and keeps working when the internet drops; the cloud offers unlimited compute, storage and fleet-wide analytics. Good architecture splits the work between them.',
      problem: 'Decide which processing runs on the device, which on the gateway and which in the cloud, so the system fits the radio link, reacts fast enough, lasts on its battery and degrades gracefully.',
      where: 'Smart homes (thermostats, locks), smart grids and meters, wearables and remote patient monitoring, connected cars and fleet tracking, factory condition monitoring (Industry 4.0), smart farming (soil moisture), smart cities (traffic, parking, lighting).',
      happens: 'Sensors convert the physical world to voltages → the microcontroller samples, filters and extracts features → a local radio (BLE, Zigbee, Wi-Fi, LoRa) reaches a gateway → the gateway aggregates many devices, translates protocols and may decide locally → the cloud stores, analyses and trains models → decisions return as commands to actuators.',
      model: '<b>A hospital ward:</b> a nurse at the bedside (edge) reacts to an alarm in seconds; the ward station (fog) watches all beds and escalates; the hospital records office (cloud) keeps every chart and spots trends across months. You would never phone the records office before silencing a beeping drip.',
      outcomes: ['Describe the anatomy of a Thing and how it differs from a PC.', 'Distinguish microcontrollers from microprocessors.', 'Explain device, edge, fog and cloud layers and what each is good at.', 'Compute data rates and link utilisation for a placement.', 'Choose a processing placement from bandwidth, latency, energy and offline requirements.', 'List the main IoT security and privacy challenges.']
    },
    B: {
      title: 'The vibrating pump',
      story: 'A water utility glues a vibration sensor to each of 20 pumps. Sampling at 1 kHz with 2-byte samples gives 2 000 bytes every second per pump. Over a LoRa radio that carries about 600 bytes per second the raw stream simply does not fit. Filtering on the device brings it to 500 B/s — it fits, but transmitting that much drains two AA cells in a couple of weeks. Computing a 64-byte spectrum summary on the device stretches the battery to months; deciding “bearing failing / fine” on the device and sending a tiny alert makes it last even longer, and the alarm still fires when the cloud is unreachable. The cloud still gets the summaries to spot slow trends across the whole fleet.',
      life: [['🧑‍⚕️', 'Bedside nurse', 'Edge: fast, local, limited view.'], ['🏥', 'Ward station', 'Fog gateway: many devices, nearby.'], ['🗄️', 'Records office', 'Cloud: everything, slow, powerful.'], ['📞', 'Phone line', 'Network link with limited capacity.'], ['🔋', 'Nurse’s energy', 'Device battery.'], ['📈', 'Monthly trend report', 'Cloud analytics / ML.']],
      tech: [['Thing', 'Sensors + MCU + radio + power', ''], ['Edge', 'Processing on or next to the device', ''], ['Fog', 'Gateway layer between devices and cloud', ''], ['Cloud', 'Data centre storage, analytics, AI', ''], ['M2M', 'Machines talking without people', '']],
      map: [['Raw stream does not fit LoRa', 'Link utilisation > 100%', ''], ['Summary instead of samples', 'Data reduction at the edge', ''], ['Alarm works offline', 'Decision at edge or fog', '']],
      reality: 'The figures in the simulation are illustrative orders of magnitude; real radios, MCUs and duty cycles vary widely, but the trade-offs — radio cost per byte, capacity, latency and offline behaviour — are the ones engineers weigh.'
    },
    C: {
      intro: 'Components of an IoT solution, from the physical world to the cloud and back.',
      math: `<div class="formula">raw rate = f<sub>s</sub> × bytes/sample &nbsp;&nbsp; link utilisation = uplink B/s ÷ capacity &nbsp;&nbsp; backhaul = N × gateway output</div>
        <div class="formula" style="font-size:1rem">device power = CPU + bytes/s × energy/byte + link keep-alive &nbsp;&nbsp; battery life = battery energy ÷ daily energy</div>`,
      diagram: {
        w: 1100, h: 270, title: 'Things to cloud', desc: 'Sensors and actuators connect to a microcontroller with power management; the microcontroller does embedded or edge processing and talks over a local radio to a fog gateway. The gateway aggregates many devices and forwards data over the internet to cloud servers that store data and run analytics and machine learning. Commands flow back from the cloud and gateway to actuators.',
        nodes: [['s', 20, 30, 150, 56, 'Sensors', 'physical → voltage', 'green'], ['a', 20, 170, 150, 56, 'Actuators', 'voltage → physical', 'amber'], ['m', 220, 95, 180, 70, 'Microcontroller', 'edge processing', 'blue'], ['p', 220, 200, 180, 50, 'Power mgmt', 'battery, sleep', 'slate'], ['g', 470, 95, 180, 70, 'Fog gateway', 'aggregate, translate', 'purple'], ['c', 720, 95, 170, 70, 'Cloud', 'store, analyse, AI', 'blue'], ['ap', 940, 95, 140, 70, 'Apps / users', 'dashboards, alerts', 'green']],
        edges: [['s', 'm', 'sample'], ['m', 'a', 'drive'], ['p', 'm', ''], ['m', 'g', 'BLE / LoRa / Wi-Fi'], ['g', 'c', 'internet'], ['c', 'ap', ''], ['c', 'g', 'commands']]
      },
      legend: [['green', 'Physical world'], ['blue', 'Compute'], ['purple', 'Gateway']]
    },
    D: {
      intro: 'Each frame moves processing closer to the sensor. The diagram shows which stages run on the device, the gateway and the cloud, the bytes per second on each link (red when the link is over capacity), and the resulting decision latency, battery life and cloud data volume. Change the radio and the number of devices to see the best placement change.',
      whatif: 'With LoRa, raw streaming is impossible. Switch to Wi-Fi: raw streaming fits, but the keep-alive cost of the Wi-Fi radio drains the battery in days whatever you do — Wi-Fi devices are usually mains-powered. With NB-IoT, notice the long network latency to the gateway.',
      reality: 'The model adds CPU energy for stages run on the device, radio energy per byte, and a constant keep-alive cost per radio; latency is compute time per tier plus hop delay and transmission time for the data that must travel before the decision.'
    },
    E: [
      ['Sense', 'Sensors turn vibration, temperature or light into voltages; the MCU samples them.', 'The Thing’s raw data.', 'Device', 'Physical quantity', 'Samples (B/s)', 'Process or send.'],
      ['Process at the edge', 'Filter, decimate, extract features, even decide — on the MCU.', 'Data reduction, fast local reaction.', 'MCU', 'Samples', 'Summaries / alerts', 'Transmit.'],
      ['Connect locally', 'A low-power radio (BLE, Zigbee, LoRa, Wi-Fi) carries data to a gateway.', 'Things cannot reach the internet cheaply on their own.', 'Radio', 'Bytes', 'Packets', 'Gateway.'],
      ['Aggregate at the fog', 'The gateway collects many devices, translates protocols, filters and may decide.', 'Near, always-on, more power.', 'Gateway', 'Packets from N devices', 'Combined stream', 'Cloud.'],
      ['Store and analyse in the cloud', 'Databases, dashboards, fleet-wide analytics, ML training.', 'Unlimited compute and history.', 'Cloud', 'Streams', 'Insights, models', 'Act.'],
      ['Act and feed back', 'Commands and updated models return to gateways and actuators; firmware updates over the air.', 'Close the loop.', 'Cloud/gateway', 'Decisions', 'Actuation', 'Sense again.']
    ],
    F: [
      { term: 'Thing (IoT device)', alias: ['thing', 'iot device', 'sensor node', 'end device', 'anatomy of a thing'], def: 'An embedded device with sensors/actuators, interfaces, a microcontroller, local and/or remote communication and power management.', purpose: 'The point where the digital system meets the physical world.', how: 'Constrained: little memory, low clock, battery, unreliable links, harsh environment, must be fail-safe.', example: 'A smart watch: heart-rate and SpO₂ sensors, GPS, display, BLE and Wi-Fi, small battery.', related: 'Microcontroller', deep: '<p>Operating requirements: real-time response, low power, harsh environments, fail-safe operation, limited resources, unreliable communication and self-configuration.</p>' },
      { term: 'Microcontroller vs microprocessor', alias: ['microcontroller', 'mcu', 'microprocessor', 'soc', 'system on chip', 'risc', 'cisc'], def: 'A microcontroller is a system-on-chip with CPU, flash, SRAM, clock, digital/analog IO and peripherals built in, optimised for control at milliwatts; a microprocessor is only the CPU, optimised for data processing and needs external memory and chipsets.', purpose: 'Pick the right brain for a Thing.', how: 'MCU: few MHz, KB of RAM, RISC, built-in IO. MPU: GHz, GB of RAM, many buses.', example: 'AVR (Arduino Uno), PIC, ESP32 (with Wi-Fi) vs a desktop CPU.', related: 'Thing', deep: '<p>Single-board computers (Raspberry Pi) use microprocessors with an OS and are used as gateways more often than as battery sensors.</p>' },
      { term: 'Edge computing', alias: ['edge', 'edge processing', 'embedded processing', 'on device processing', 'edge ai', 'tinyml'], def: 'Processing data on or right next to the device that produced it.', purpose: 'Reduce bandwidth and latency; work offline; protect privacy.', how: 'Filtering, feature extraction, thresholding or tiny ML models on the MCU.', example: 'The pump node sends “bearing OK” instead of 2 000 B/s of samples.', related: 'Fog', deep: '<p>Costs: CPU energy, limited memory, harder updates. Benefits grow when the radio is expensive per byte.</p>' },
      { term: 'Fog computing', alias: ['fog', 'fog layer', 'gateway', 'iot gateway', 'edge gateway'], def: 'An intermediate layer of gateways or local servers between devices and the cloud.', purpose: 'Aggregate many devices, translate protocols (e.g. BLE/Zigbee → MQTT/IP), buffer and decide locally.', how: 'Mains-powered box with more compute and an internet uplink.', example: 'A factory gateway collecting 20 pump nodes over LoRa.', related: 'Edge, cloud', deep: '<p>Fog nodes keep local control loops alive during internet outages.</p>' },
      { term: 'Cloud layer', alias: ['cloud', 'iot cloud', 'aws iot', 'azure iot hub', 'iot platform'], def: 'Data-centre services that ingest device data, store it, visualise it, run analytics and ML, and manage the device fleet.', purpose: 'Unlimited storage and compute; fleet-wide view.', how: 'Ingestion (MQTT/HTTP), time-series databases, rules, dashboards, device management, OTA updates.', example: 'AWS IoT Core, Azure IoT Hub, Google Cloud.', related: 'MQTT', deep: '<p>Large volumes, AI and analytics — but high latency and dependency on connectivity.</p>' },
      { term: 'Data reduction', alias: ['data reduction', 'feature extraction', 'decimation', 'aggregation', 'bandwidth'], def: 'Turning a large raw stream into a smaller, more meaningful one before transmission.', purpose: 'Fit the link and save radio energy.', how: 'Filtering and decimation, statistics/FFT features, event-only reporting.', example: '2 000 → 500 → 64 → ~1 B/s.', related: 'Edge', deep: '<p>Keep the raw data you might need later (e.g. buffer the last minute locally) — reduction is lossy.</p>' },
      { term: 'IoT challenges', alias: ['iot security', 'iot privacy', 'ddos', 'botnet', 'mirai', 'challenges'], def: 'Security (access to devices, physical tampering, malware, botnets/DDoS), privacy (data exposure, unauthorised access) and technology (young, fast-changing, dependent on power, network and cloud).', purpose: 'Design them in from the start.', how: 'Authentication, encryption, secure boot, signed OTA updates, least privilege, data minimisation.', example: 'Default passwords let the Mirai botnet hijack cameras for DDoS attacks.', related: 'MQTT (TLS)', deep: '<p>Things often live for years without updates — plan for the whole lifecycle.</p>' }
    ],
    G: function () {
      const A = VCS.iotarch, o = { link: 'lora', n: 20 }, P = [A.plan({ ...o, e: 0, f: 0 }), A.plan({ ...o, e: 1, f: 1 }), A.plan({ ...o, e: 2, f: 2 }), A.plan({ ...o, e: 3, f: 3 })];
      const d = v => (v >= 100 ? Math.round(v) : v >= 1 ? Math.round(v * 10) / 10 : +v.toPrecision(2));
      return {
        intro: '20 pumps, each sampling vibration at 1 kHz with 2-byte samples, on a LoRa link of about 600 B/s and 25 µJ per byte; two AA cells hold about 18 kJ.',
        steps: [
          ['Raw data rate', '<div class="calc">1 000 samples/s × 2 B = <span class="hl">2 000 B/s</span> per pump\nutilisation = 2 000 / 600 = 333% → does not fit</div>'],
          ['Filter on the device', `<div class="calc">decimate ×4 → 500 B/s, utilisation ${d(P[1].util * 100)}%\nradio ${d(P[1].radio)} mJ/s + CPU ${d(P[1].cpu)} mJ/s = ${d(P[1].mJs)} mJ/s → ${d(P[1].Jday)} J/day → ${d(P[1].days)} days</div>`],
          ['Features on the device', `<div class="calc">64 B/s: radio ${d(P[2].radio)} + CPU ${d(P[2].cpu)} = ${d(P[2].mJs)} mJ/s → ${d(P[2].Jday)} J/day → <span class="hl">${d(P[2].days)} days</span></div>`],
          ['Decide on the device', `<div class="calc">~1 B/s: radio ${d(P[3].radio)} + CPU ${d(P[3].cpu)} = ${d(P[3].mJs)} mJ/s → <span class="hl">${d(P[3].days)} days</span>, works offline</div>`],
          ['Cloud volume', `<div class="calc">features: 20 × 64 B/s × 86 400 s = ${d(P[2].cloudGB * 1000)} MB/day</div>`]
        ],
        result: `<p>Raw streaming is impossible on LoRa; moving <b>feature extraction</b> onto the device cuts the battery drain about ${d(P[1].Jday / P[2].Jday)}× compared with sending filtered samples, and deciding on the device adds offline alarms. Once the radio is cheap, the CPU dominates the budget.</p>`,
        interpret: 'Edge processing pays when bytes are expensive (energy or capacity) and when decisions must be fast or survive outages. The cloud still matters for history, fleet comparisons and retraining the detector.',
        tryit: ['A temperature node sends 8 bytes every 10 s over LoRa (25 µJ/B). Radio energy per day?', '<div class="calc">0.8 B/s × 25 µJ × 86 400 s = <span class="hl">1.73 J/day</span></div>']
      };
    },
    H: {
      tables: [
        { title: 'Edge vs fog vs cloud', head: ['', 'Edge (device)', 'Fog (gateway)', 'Cloud'], rows: [['Compute', 'Tiny (MCU)', 'Moderate', 'Practically unlimited'], ['Power', 'Battery', 'Mains', 'Data centre'], ['Latency', 'µs–ms', 'ms', '100 ms – s'], ['Scope', 'One device', 'A site', 'Whole fleet'], ['Works offline', 'Yes', 'Yes (site)', 'No'], ['Typical jobs', 'Filter, features, thresholds', 'Aggregate, translate, local rules', 'Store, analytics, ML training, dashboards']] },
        { title: 'Computer vs Thing', head: ['', 'PC / server', 'IoT Thing'], rows: [['Designed for', 'Data-intensive computing', 'Interacting with the environment'], ['Memory', 'GB–TB', 'KB'], ['Processor', 'Multi-GHz CISC/x86', 'MHz RISC MCU'], ['Network', 'Fast, reliable', 'Slow, intermittent'], ['UI', 'Screen, keyboard', 'Headless or tiny'], ['IO', 'Few standard ports', 'Many analog/digital pins'], ['Power', 'Not a concern', 'Battery-limited']] }
      ],
      choose: { options: ['Edge', 'Fog', 'Cloud'], questions: [['Shut a valve within 10 ms when pressure spikes', [3, 1, 0], [1, 0, 0], 'Only local is fast enough.'], ['Combine 300 parking sensors into one street status', [1, 3, 1], [0, 1, 0], 'Site aggregation.'], ['Train a failure-prediction model on 3 years of data from 10 000 pumps', [0, 1, 3], [0, 0, 1], 'Needs history and compute.']] }
    },
    I: {
      adv: [['Automation', 'Machines act without people.'], ['Visibility', 'Real-time state of assets.'], ['Efficiency', 'Energy, water, maintenance savings.'], ['New services', 'Predictive maintenance, usage billing.']],
      dis: [['Security', 'Huge attack surface.'], ['Privacy', 'Continuous personal data.'], ['Complexity', 'Hardware + firmware + network + cloud.']],
      lim: [['Power', 'Battery life bounds everything.'], ['Connectivity', 'Coverage, bandwidth, latency.'], ['Lifecycle', 'Devices outlive vendors and updates.']],
      apps: [['Smart home', 'Thermostats, locks, lights.'], ['Industry 4.0', 'Condition monitoring.'], ['Health', 'Remote patient monitoring.'], ['Cities', 'Traffic, parking, street lights.']]
    },
    J: {
      defs: [['Internet of Things', `A network of ${kw('physical objects with sensors, actuators and connectivity')} that exchange data and act with little human involvement.`], ['Edge computing', `Processing data ${kw('on or near the device')} that produced it.`], ['Fog computing', `An ${kw('intermediate gateway layer')} between devices and the cloud.`]],
      two: [['Give two differences between a microcontroller and a microprocessor.', `<p>MCU is a ${kw('system-on-chip')} with built-in memory and IO, low power; MPU needs external memory and chipsets and is optimised for data processing.</p>`], ['Why process data at the edge?', `<p>Reduce ${kw('bandwidth')} and ${kw('latency')}, save radio energy, keep working ${kw('offline')}.</p>`], ['Name three IoT security issues.', `<p>${kw('Device access')}, physical tampering, malware/botnets and DDoS, data exposure.</p>`]],
      five: [['Describe the anatomy of a Thing with an example.', '<p>Sensors, actuators, interfaces, MCU, local and remote comms, power management; smart watch example.</p>'], ['Compare edge, fog and cloud processing.', '<p>Section H table.</p>']],
      ten: [['Design the processing architecture for a battery-powered monitoring system and justify placement.', '<p>Data rate → link capacity → energy budget → latency and offline needs → choose edge/fog/cloud split → security → cloud analytics and feedback.</p>']],
      numerical: [['500 Hz × 4-byte samples, link 1 kB/s: utilisation?', '<div class="calc">2 000 / 1 000 = <span class="hl">200% — does not fit</span></div>'], ['Device uses 2 mJ/s; battery 18 kJ. Life?', '<div class="calc">2 mJ/s × 86 400 = 172.8 J/day → 18 000/172.8 = <span class="hl">104 days</span></div>']],
      marks: '<ul class="mb-0"><li>Layers and roles: 3.</li><li>Calculation: 3.</li><li>Justified placement: 3.</li><li>Security/limits: 1.</li></ul>',
      keywords: ['thing', 'microcontroller', 'edge', 'fog', 'cloud', 'gateway', 'M2M', 'data reduction', 'latency', 'bandwidth']
    },
    K: [
      { t: 'mcq', q: 'Which is a typical property of an IoT Thing compared with a PC?', o: ['Gigabytes of RAM', 'Diverse analog and digital IO', 'Always mains-powered', 'Large CISC instruction set'], a: 1, why: 'Things interact with the environment.', no: ['KB of RAM.', null, 'Often battery.', 'Usually small RISC.'] },
      { t: 'num', q: 'A sensor samples at 200 Hz with 4-byte samples. Raw data rate in B/s?', a: 800, tol: 0, why: '200 × 4.' },
      { t: 'tf', q: 'True or false: a microcontroller needs external RAM and flash chips to run a simple program.', a: false, why: 'It is a system-on-chip with built-in memory.' },
      { t: 'mcq', q: 'The main reason to decide on the device rather than in the cloud for a safety shut-off is…', o: ['Cheaper cloud bills', 'Lower latency and it works offline', 'Better dashboards', 'More storage'], a: 1, why: 'Speed and resilience.', no: ['Secondary.', null, 'No.', 'No.'] },
      { t: 'scn', q: 'Your raw stream needs 3 kB/s but the LoRa link carries 0.6 kB/s. What should you do?', o: ['Use a bigger battery', 'Reduce the data at the edge (filter/features/events)', 'Send it twice', 'Move analytics to the cloud'], a: 1, why: 'Fit the link by reducing data first.', no: ['Doesn’t add capacity.', null, 'Worse.', 'Data never gets there.'] },
      { t: 'fill', q: 'The gateway layer between devices and the cloud is called the ____ layer.', a: ['fog'], why: 'Fog computing.' },
      { t: 'mcq', q: 'Which device would most likely act as a fog gateway?', o: ['A coin-cell temperature tag', 'A mains-powered single-board computer with LoRa and Ethernet', 'A cloud database', 'A smartphone app'], a: 1, why: 'Local, powered, two networks.', no: ['Too constrained.', null, 'Cloud.', 'Client.'] },
      { t: 'num', q: 'A node uses 5 mJ/s on average. Energy per day in J?', a: 432, tol: 1, why: '5 × 86 400 / 1000.' },
      { t: 'order', q: 'Order the data path.', o: ['Sensor converts a physical quantity', 'MCU samples and processes', 'Local radio to gateway', 'Gateway aggregates and forwards', 'Cloud stores and analyses'], why: 'Bottom-up.' },
      { t: 'match', q: 'Match the layer to its strength.', o: [['Edge', 'Millisecond local reaction'], ['Fog', 'Aggregating a site'], ['Cloud', 'Fleet-wide history and ML'], ['Radio link', 'Limited capacity per byte']], why: 'Roles.' },
      { t: 'mcq', q: 'In 1999 the term “Internet of Things” was coined by…', o: ['Tim Berners-Lee', 'Kevin Ashton', 'Vint Cerf', 'Alan Turing'], a: 1, why: 'Kevin Ashton, RFID/supply-chain context.', no: ['Web.', null, 'TCP/IP.', 'Computing theory.'] }
    ],
    L: { scenario: 'A manager asks why the new pump sensors “don’t just send everything to the cloud like the CCTV does”.', model: '<p>“The cameras have mains power and a fat cable; the pump sensors run on two AA batteries over a long-range radio that carries about <b>600 bytes a second</b>. Raw vibration is <b>2 000 bytes a second</b> — it physically doesn’t fit. So each sensor computes a small <b>summary</b> and, if something looks wrong, raises the alarm <b>itself</b> — which also works if the internet is down. The cloud still gets the summaries to compare all pumps and spot slow trends.”</p>', checklist: ['Data rate vs capacity', 'Battery', 'Edge decision', 'Offline', 'Cloud role'] },
    M: {
      myths: [['IoT means sending all data to the cloud.', 'Most systems reduce data at the edge or fog.', ''], ['Edge processing always saves energy.', 'Only when radio bytes cost more than the computation.', ''], ['A Thing is just a small PC.', 'Different constraints: power, IO, real time, fail-safe.', ''], ['The cloud makes devices reliable.', 'It adds a dependency; local control keeps working offline.', ''], ['Security can be added later.', 'Devices live for years — design it in.', '']],
      sheet: { def: 'IoT connects sensing/acting Things through gateways to the cloud; processing is split across edge, fog and cloud.', flow: 'Sense → edge process → local radio → fog aggregate → cloud analyse → act', points: ['Thing = sensors + MCU + radio + power.', 'MCU = SoC, low power, RISC.', 'Edge: latency, bandwidth, offline.', 'Fog: aggregate, translate.', 'Cloud: history, ML, fleet.'], keywords: ['edge', 'fog', 'cloud', 'gateway', 'data reduction'], formula: 'utilisation = B/s ÷ capacity; life = E_batt ÷ E_day' }
    }
  });
})();
