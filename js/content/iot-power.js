/* VisualCS content — Low-power IoT design: current profiles, duty cycling, sleep modes, batching, radio choice, battery life and DVFS (sections A–M). Simulation: js/viz/iot-power.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  /* Illustrative current draws for a Wi-Fi/BLE-capable microcontroller module (mA, ms). */
  const SLEEP = { none: { name: 'Always on (idle)', mA: 40 }, light: { name: 'Light sleep', mA: 0.8 }, deep: { name: 'Deep sleep', mA: 0.01 } };
  const WAKE = { name: 'Wake + boot', mA: 40, ms: 300 }, SENSE = { name: 'Sense + compute', mA: 15, ms: 100 };
  const RADIO = {
    wifi: { name: 'Wi-Fi', phases: [{ name: 'Wi-Fi connect', mA: 120, ms: 1500 }, { name: 'Wi-Fi transmit', mA: 180, ms: 100 }], perReading: { mA: 180, ms: 2 } },
    ble: { name: 'BLE advertise', phases: [{ name: 'BLE advertise ×3', mA: 8, ms: 15 }], perReading: { mA: 8, ms: 1 } },
    lora: { name: 'LoRa', phases: [{ name: 'LoRa transmit', mA: 40, ms: 60 }, { name: 'LoRa RX windows', mA: 11, ms: 40 }], perReading: { mA: 40, ms: 6 } }
  };
  /**
   * One cycle = `batch` readings taken every `every` seconds, then one transmission.
   * Returns the phase list over the cycle, average current, charge per cycle and battery life.
   */
  function profile(o) {
    const every = o.every * 1000, batch = Math.max(1, o.batch || 1), cycle = every * batch, R = RADIO[o.radio], sl = SLEEP[o.sleep];
    const phases = [];
    const wake = o.sleep === 'deep' ? WAKE : o.sleep === 'light' ? { name: 'Wake (light)', mA: 25, ms: 5 } : null;
    for (let k = 0; k < batch; k++) { const t0 = k * every; let t = t0; if (wake) { phases.push({ ...wake, t }); t += wake.ms; } phases.push({ ...SENSE, t }); t += SENSE.ms; if (k === batch - 1) { R.phases.forEach(p => { phases.push({ ...p, t }); t += p.ms; }); if (batch > 1) { phases.push({ name: 'extra payload', mA: R.perReading.mA, ms: R.perReading.ms * (batch - 1), t }); t += R.perReading.ms * (batch - 1); } } }
    const active = phases.reduce((s, p) => s + p.ms, 0), sleepMs = Math.max(0, cycle - active);
    const q = phases.reduce((s, p) => s + p.mA * p.ms, 0) + sl.mA * sleepMs;  // mA·ms
    const avg = q / cycle, cap = o.capacity || 2400, derate = 0.85, hours = cap * derate / avg;
    const share = {}; phases.forEach(p => { const key = p.name.startsWith('Wi-Fi') || p.name.startsWith('BLE') || p.name.startsWith('LoRa') || p.name === 'extra payload' ? 'radio' : p.name.startsWith('Wake') ? 'wake' : 'sense'; share[key] = (share[key] || 0) + p.mA * p.ms; }); share.sleep = sl.mA * sleepMs;
    Object.keys(share).forEach(k => { share[k] /= q; });
    return { phases, cycle, active, sleepMs, duty: active / cycle, q, avg, hours, days: hours / 24, share, sleep: sl };
  }
  const PRESETS = [
    { name: 'Always on, Wi-Fi every reading', every: 300, batch: 1, radio: 'wifi', sleep: 'none' },
    { name: 'Light sleep between readings', every: 300, batch: 1, radio: 'wifi', sleep: 'light' },
    { name: 'Deep sleep, Wi-Fi every reading', every: 300, batch: 1, radio: 'wifi', sleep: 'deep' },
    { name: 'Deep sleep, batch 12 readings per Wi-Fi send', every: 300, batch: 12, radio: 'wifi', sleep: 'deep' },
    { name: 'Deep sleep, BLE every reading', every: 300, batch: 1, radio: 'ble', sleep: 'deep' },
    { name: 'Deep sleep, LoRa every reading', every: 300, batch: 1, radio: 'lora', sleep: 'deep' }
  ];
  /** Dynamic power P = C·V²·f, relative to a reference. */
  const dvfs = (v, f, v0, f0) => (v / v0) ** 2 * (f / f0);
  VCS.pwr = { SLEEP, WAKE, SENSE, RADIO, profile, PRESETS, dvfs };

  VCS.defineTopic('iot-power', {
    tagline: 'A battery IoT node spends almost all its life asleep. Battery life is set by the <b>average current</b> — the area under the current-vs-time profile divided by the cycle length — so the design levers are: <b>sleep deeper</b>, <b>wake less often</b>, <b>stay awake for less time</b>, <b>send less often</b> (batching) and use a <b>cheaper radio</b>.',
    A: {
      what: 'Low-power design manages how much energy an embedded device uses so it can run for months or years on a battery or harvested energy. Microcontrollers offer active, idle, light-sleep and deep-sleep modes whose currents differ by four orders of magnitude; radios dominate the active budget. The firmware duty-cycles: sleep → wake on a timer or interrupt → sense → (maybe) transmit → sleep. Average current I<sub>avg</sub> = Σ(I<sub>i</sub>·t<sub>i</sub>)/T determines life = capacity/I<sub>avg</sub>. Dynamic voltage and frequency scaling (DVFS) lowers P = C·V²·f when full speed is not needed.',
      why: 'Many IoT devices sit where wires cannot reach — fields, walls, bodies, pipelines — and battery replacement is expensive or impossible. A design choice like keeping Wi-Fi connected instead of deep-sleeping can turn a 5-year device into a 2-day device.',
      problem: 'Meet the application’s sampling and reporting needs at the lowest average current.',
      where: 'Wearables, smart meters, environmental and agricultural sensors, asset trackers, door/window sensors, medical implants and patches, energy-harvesting nodes.',
      happens: 'Measure each phase’s current and duration → compute charge per cycle (mA·ms) → divide by the cycle time → average current → battery life with a derating factor → find the biggest share of charge and attack it (sleep mode, wake time, radio, batching, interval).',
      model: '<b>A night-shift guard:</b> walking the building (active) is tiring, sitting at the desk (idle) still costs energy, napping (deep sleep) costs almost nothing. The guard who naps between hourly rounds and phones in one report per night lasts far longer than one who paces all night and calls in every round.',
      outcomes: ['Read a current-vs-time profile and compute average current.', 'Estimate battery life including derating.', 'Compare sleep modes and their wake-up costs.', 'Use duty cycling and batching to cut radio energy.', 'Compare radios (Wi-Fi, BLE, LoRa) by energy per report.', 'Apply DVFS and peripheral power management.']
    },
    B: {
      title: 'The soil sensor that died in two days',
      story: 'A prototype soil-moisture node on a 2 400 mAh battery reads every 5 minutes and sends the value over Wi-Fi. Version 1 keeps the ESP32 and Wi-Fi on all the time: about 40 mA → 2 days. Version 2 uses light sleep: better, but still weeks. Version 3 deep-sleeps at 10 µA, wakes for 0.4 s to measure and spends 1.6 s connecting to Wi-Fi to send: the radio now uses almost all the charge, but life jumps to months. Version 4 stores 12 readings and sends once an hour — about two years. Version 5 swaps Wi-Fi for a BLE advertisement picked up by a gateway: years. Same sensor, same battery, three orders of magnitude.',
      life: [['🚶', 'Guard patrolling', 'Active mode.'], ['🪑', 'Sitting awake', 'Idle / light sleep.'], ['😴', 'Napping', 'Deep sleep.'], ['⏰', 'Alarm clock', 'RTC wake-up timer.'], ['📞', 'Phoning a report', 'Radio transmission.'], ['🗒️', 'One report per night', 'Batching.']],
      tech: [['I_avg', 'Σ I·t / T', ''], ['Duty cycle', 'Active time / cycle', ''], ['mAh', 'Battery capacity', ''], ['Deep sleep', 'µA, RAM mostly off', ''], ['DVFS', 'Lower V and f', '']],
      map: [['2 days', '40 mA always on', ''], ['Months', 'Deep sleep + Wi-Fi', ''], ['~2 years', 'Batching', ''], ['Years', 'BLE', '']],
      reality: 'Currents here are illustrative of common Wi-Fi/BLE modules; real values depend on the chip, board (regulators and LEDs leak), signal strength and firmware. Measure with a power profiler. Battery derating (≈ 0.85) covers self-discharge, temperature and cut-off voltage.'
    },
    C: {
      intro: 'A duty-cycled IoT node over one cycle.',
      math: `<div class="formula">I<sub>avg</sub> = (Σ I<sub>i</sub>·t<sub>i</sub> + I<sub>sleep</sub>·t<sub>sleep</sub>) / T &nbsp;&nbsp; life (h) = capacity (mAh) × derating / I<sub>avg</sub> (mA)</div>
        <div class="formula" style="font-size:1rem">duty cycle = t<sub>active</sub> / T &nbsp;&nbsp; energy = V × charge &nbsp;&nbsp; dynamic power P = C·V²·f (DVFS)</div>`,
      diagram: {
        w: 1100, h: 230, title: 'Duty cycle', desc: 'The node spends most of the cycle in deep sleep drawing microamps. A timer or interrupt wakes it; it boots, reads the sensor, optionally connects the radio and transmits, then returns to sleep. Batching stores readings and transmits only every N cycles. Average current over the whole cycle sets battery life.',
        nodes: [['sl', 20, 80, 170, 60, 'Deep sleep', '~10 µA, most of T', 'slate'], ['wk', 230, 80, 150, 60, 'Wake', 'RTC timer / IRQ', 'amber'], ['se', 420, 80, 160, 60, 'Sense + compute', '~15 mA, 100 ms', 'blue'], ['dec', 620, 80, 150, 60, 'Batch full?', 'store reading', 'purple'], ['tx', 810, 20, 170, 60, 'Radio TX', '8–180 mA', 'red'], ['bk', 810, 140, 170, 60, 'Back to sleep', 'peripherals off', 'green']],
        edges: [['sl', 'wk', ''], ['wk', 'se', ''], ['se', 'dec', ''], ['dec', 'tx', 'yes'], ['dec', 'bk', 'no'], ['tx', 'bk', '']]
      },
      legend: [['slate', 'Sleep'], ['blue', 'Active'], ['red', 'Radio']]
    },
    D: {
      intro: 'Each frame is one design of the same node: a reading every 5 minutes on a 2 400 mAh battery. The plot shows current against time over one cycle on a logarithmic scale (sleep is microamps, the radio is hundreds of milliamps). Bars show where the charge goes. The last frame is your own design — choose sleep mode, radio, interval and batch size.',
      whatif: 'In your design, try deep sleep + Wi-Fi with batch 1 vs 12 vs 48. Then change the interval from 5 minutes to 1 minute: life scales almost linearly. Switch the radio to BLE or LoRa.',
      reality: 'Life is computed exactly from the phase list: charge per cycle = Σ mA × ms plus sleep current × remaining time; average = charge / cycle; life = capacity × 0.85 / average.'
    },
    E: [
      ['Measure the profile', 'Record current vs time for each phase (sleep, wake, sense, radio).', 'You can’t optimise what you don’t measure.', 'Engineer', 'Power profiler', 'Phase list', 'Average.'],
      ['Average current', 'Charge per cycle / cycle time.', 'Single number that sets life.', 'Engineer', 'Phases', 'I_avg', 'Life.'],
      ['Battery life', 'capacity × derating / I_avg.', 'Requirement check.', 'Engineer', 'I_avg, mAh', 'Hours/days', 'Find hotspot.'],
      ['Sleep deeper', 'Use the deepest mode compatible with wake-up time and memory retention.', 'Sleep dominates the time.', 'Firmware', 'Mode', 'µA sleep', 'Trim active.'],
      ['Duty-cycle and batch', 'Wake less often; send many readings per radio session.', 'Radio dominates the charge.', 'Firmware', 'Interval, batch', 'Fewer radio sessions', 'Radio.'],
      ['Choose the radio', 'BLE/LoRa/NB-IoT vs Wi-Fi by energy per report, range and data rate.', 'Biggest single lever.', 'Architect', 'Requirements', 'Radio choice', 'Re-measure.']
    ],
    F: [
      { term: 'Average current and battery life', alias: ['average current', 'battery life', 'mah', 'capacity', 'derating', 'energy budget', 'charge'], def: 'I_avg = Σ(I·t)/T over one cycle; life = capacity × derating / I_avg.', purpose: 'Predict lifetime.', how: 'Integrate the current profile.', example: '2 400 mAh × 0.85 / 0.2 mA = 10 200 h ≈ 425 days.', related: 'Duty cycle', deep: '<p>Capacity falls in the cold and at high pulse currents; coin cells especially dislike 100 mA bursts.</p>' },
      { term: 'Sleep modes', alias: ['sleep mode', 'deep sleep', 'light sleep', 'idle', 'hibernate', 'standby', 'power down', 'modem sleep'], def: 'Low-power states that switch off clocks, peripherals, radio and parts of memory; deeper modes save more but take longer to wake and lose more state.', purpose: 'Spend the idle time cheaply.', how: 'Wake on RTC timer, pin interrupt or peripheral event.', example: 'Light sleep ~0.8 mA keeps RAM and wakes in µs; deep sleep ~10 µA reboots.', related: 'Wake-up', deep: '<p>Trade-off: deep sleep reduces power but adds wake-up latency and boot energy.</p>' },
      { term: 'Duty cycling', alias: ['duty cycle', 'duty cycling', 'sampling interval', 'reporting interval', 'event driven'], def: 'Being active only a small fraction of the time; active time / cycle time.', purpose: 'Average current approaches the sleep current.', how: 'Timer wake-ups; event-driven interrupts instead of polling.', example: '0.4 s active every 300 s = 0.13% duty.', related: 'Sleep modes', deep: '<p>Event-driven designs wake only when a threshold is crossed — even lower duty.</p>' },
      { term: 'Batching', alias: ['batching', 'store and forward', 'aggregation', 'reporting frequency'], def: 'Collect several readings and transmit them together, paying the radio’s fixed connection cost once.', purpose: 'Amortise expensive radio sessions.', how: 'Buffer in RTC/flash memory; send every N readings or on an alarm.', example: 'Wi-Fi connect 1.5 s per send → per hour instead of per 5 min.', related: 'Radio choice', deep: '<p>Cost: latency and data at risk if the node dies before sending.</p>' },
      { term: 'Radio choice', alias: ['wifi power', 'ble', 'bluetooth low energy', 'lora', 'lorawan', 'nb iot', 'zigbee', 'radio energy'], def: 'Radios differ in energy per report: Wi-Fi needs association and high current; BLE advertisements are milliseconds; LoRa trades data rate for range at low energy.', purpose: 'Biggest lever on battery life.', how: 'Compare (current × time) per report and the range/data needs.', example: 'Wi-Fi ~200 mA·s per send vs BLE ~0.1 mA·s.', related: 'IoT architecture', deep: '<p>Adaptive transmit power and fewer retries also save energy.</p>' },
      { term: 'DVFS and peripheral management', alias: ['dvfs', 'dynamic voltage and frequency scaling', 'clock gating', 'power gating', 'peripheral power'], def: 'Dynamic power P = C·V²·f: lowering voltage and clock when the workload allows reduces power quadratically in V; unused peripherals and LEDs are switched off.', purpose: 'Cut active power.', how: 'Run slow at low V for light work; gate clocks; power sensors from a GPIO.', example: '3.3 V → 1.8 V at half frequency: (1.8/3.3)² × 0.5 ≈ 0.15 of the power.', related: 'Sleep', deep: '<p>Race-to-sleep: sometimes finishing fast at full speed and sleeping sooner uses less energy than running slowly.</p>' }
    ],
    G: function () {
      const W = VCS.pwr, a = W.profile(W.PRESETS[2]), b = W.profile(W.PRESETS[3]), r = v => Math.round(v * 1000) / 1000, d = v => Math.round(v * 10) / 10;
      return {
        intro: 'A node reads a sensor every 5 minutes (300 s), deep-sleeps at 0.01 mA and reports over Wi-Fi; battery 2 400 mAh, derating 0.85.',
        steps: [
          ['Charge per cycle', `<div class="calc">${a.phases.map(p => `${p.name}: ${p.mA} mA × ${p.ms} ms = ${p.mA * p.ms} mA·ms`).join('\n')}\nsleep: 0.01 mA × ${a.sleepMs} ms = ${r(0.01 * a.sleepMs)} mA·ms\ntotal = ${r(a.q)} mA·ms</div>`],
          ['Average current', `<div class="calc">I_avg = ${r(a.q)} / 300 000 ms = <span class="hl">${r(a.avg)} mA</span></div>`],
          ['Battery life', `<div class="calc">2 400 × 0.85 / ${r(a.avg)} = ${Math.round(a.hours)} h = <span class="hl">${d(a.days)} days</span></div>`],
          ['Where the charge goes', `<div class="calc">radio ${Math.round(a.share.radio * 100)}%, wake ${Math.round(a.share.wake * 100)}%, sense ${Math.round(a.share.sense * 100)}%, sleep ${Math.round(a.share.sleep * 100)}%</div>`],
          ['Batch 12 readings per send', `<div class="calc">cycle 3 600 s, I_avg = ${r(b.avg)} mA → <span class="hl">${d(b.days)} days</span></div>`],
          ['DVFS bonus', `<div class="calc">sense at 1.8 V, half clock vs 3.3 V: (1.8/3.3)² × 0.5 = ${r(W.dvfs(1.8, 0.5, 3.3, 1))} of the dynamic power</div>`]
        ],
        result: `<p>Deep sleep with a Wi-Fi report every reading lasts about <b>${Math.round(a.days)} days</b>; the radio burns ${Math.round(a.share.radio * 100)}% of the charge. Batching 12 readings per send stretches it to <b>${Math.round(b.days)} days</b>.</p>`,
        interpret: 'Always attack the biggest share first: here the Wi-Fi connection. Shaving the sensor’s 100 ms would barely matter.',
        tryit: ['A node averages 0.05 mA on a 1 000 mAh battery (derating 0.85). Life in days?', '<div class="calc">1000 × 0.85 / 0.05 = 17 000 h = <span class="hl">708 days</span></div>']
      };
    },
    H: {
      tables: [
        { title: 'Typical current by mode (illustrative)', head: ['Mode', 'Current', 'Wake time', 'State kept'], rows: [['Active + Wi-Fi TX', '100–250 mA', '—', 'All'], ['Active CPU', '10–50 mA', '—', 'All'], ['Light sleep', '~0.5–1 mA', 'µs', 'RAM, CPU state'], ['Deep sleep', '5–20 µA', 'ms (reboot)', 'RTC memory only'], ['Hibernate / off', '< 5 µA', 'Full boot', 'Almost none']] },
        { title: 'Energy levers', head: ['Lever', 'Effect', 'Cost'], rows: [['Deeper sleep', 'Lower baseline', 'Wake latency, boot energy'], ['Longer interval', 'Fewer wakes', 'Less data'], ['Batching', 'Fewer radio sessions', 'Latency, data at risk'], ['Cheaper radio', 'Lower energy per report', 'Range, data rate, gateway'], ['DVFS', 'Lower active power', 'Slower compute'], ['Peripheral power-off', 'Remove leaks', 'Re-init time']] }
      ],
      choose: { options: ['Deep sleep', 'Batching', 'Change radio'], questions: [['Average current is dominated by 40 mA idle between readings', [3, 0, 0], [1, 0, 0], 'Sleep.'], ['Wi-Fi connection takes 90% of the charge but readings are not urgent', [0, 3, 1], [0, 1, 0], 'Fewer sessions.'], ['Even one Wi-Fi send per hour is too much for the 5-year target', [0, 1, 3], [0, 0, 1], 'BLE/LoRa.']] }
    },
    I: {
      adv: [['Years of life', 'No maintenance visits.'], ['Smaller batteries', 'Cheaper, lighter devices.'], ['Energy harvesting', 'Solar/vibration become viable.'], ['Cooler devices', 'Less heat.']],
      dis: [['Latency', 'Sleeping nodes respond late.'], ['Complexity', 'Wake sources, state retention.'], ['Testing', 'Measuring µA needs special tools.']],
      lim: [['Radio floor', 'Some data must be sent.'], ['Leakage', 'Board parts leak current.'], ['Battery chemistry', 'Self-discharge, temperature.']],
      apps: [['Smart meters', ''], ['Wearables', ''], ['Agriculture', ''], ['Asset tracking', '']]
    },
    J: {
      defs: [['Duty cycle', `${kw('Active time ÷ cycle time')}.`], ['Average current', `${kw('Σ I·t / T')} over a cycle.`], ['DVFS', `Scaling ${kw('voltage and frequency')} to the workload.`]],
      two: [['Why does the radio dominate?', `<p>It draws the ${kw('highest current')} for the longest active time (connection).</p>`], ['Trade-off of deep sleep?', `<p>${kw('Wake latency')} and boot energy; RAM state lost.</p>`], ['Why batch transmissions?', `<p>Pay the radio’s ${kw('fixed cost')} once for many readings.</p>`]],
      five: [['Compute battery life from a current profile.', '<p>Section G.</p>'], ['Explain four power-saving strategies.', '<p>Sleep, duty-cycling, batching, radio choice, DVFS, peripheral control.</p>']],
      ten: [['Design the power strategy for a 5-year battery sensor and justify each choice with numbers.', '<p>Profile → I_avg → hotspots → sleep mode → interval/batch → radio → DVFS/peripherals → margin.</p>']],
      numerical: [['20 mA for 50 ms every 10 s, else 5 µA. I_avg?', '<div class="calc">(20×50 + 0.005×9950)/10 000 = <span class="hl">0.105 mA</span></div>'], ['1 200 mAh at I_avg 0.105 mA, derating 0.85: days?', '<div class="calc">1200×0.85/0.105 = 9 714 h = <span class="hl">405 days</span></div>']],
      marks: '<ul class="mb-0"><li>Profile and I_avg: 4.</li><li>Life: 2.</li><li>Strategies: 3.</li><li>Trade-offs: 1.</li></ul>',
      keywords: ['average current', 'duty cycle', 'sleep mode', 'deep sleep', 'battery life', 'batching', 'radio', 'DVFS', 'wake-up', 'derating']
    },
    K: [
      { t: 'num', q: 'A node draws 30 mA for 100 ms every 1 s and 0 otherwise. Average current (mA)?', a: 3, tol: 0, why: '30 × 0.1.' },
      { t: 'num', q: 'Battery 2 000 mAh, I_avg 0.5 mA, no derating. Life in hours?', a: 4000, tol: 0, why: '2000/0.5.' },
      { t: 'mcq', q: 'Which usually dominates a Wi-Fi sensor node’s energy?', o: ['Deep sleep', 'Reading the sensor', 'Connecting and transmitting over Wi-Fi', 'The RTC'], a: 2, why: 'High current, long association.', no: ['µA.', 'Short.', null, 'Tiny.'] },
      { t: 'tf', q: 'True or false: deep sleep saves power but adds wake-up latency and boot energy.', a: true, why: 'Trade-off.' },
      { t: 'mcq', q: 'Batching 12 readings per transmission mainly reduces…', o: ['Sensor energy', 'The number of radio connection overheads', 'Sleep current', 'Wake-up latency'], a: 1, why: 'Fewer sessions.', no: ['Unchanged.', null, 'Unchanged.', 'Unchanged.'] },
      { t: 'num', q: 'DVFS: voltage halved, frequency unchanged. Dynamic power becomes what fraction?', a: 0.25, tol: 0.001, why: 'V² scaling.' },
      { t: 'scn', q: 'A node’s sleep current is 2 mA instead of 10 µA. First suspect?', o: ['The radio protocol', 'A peripheral, LED or regulator left powered', 'The battery chemistry', 'The sampling interval'], a: 1, why: 'Leaks dominate the baseline.', no: ['Off during sleep.', null, 'No.', 'Doesn’t change sleep current.'] },
      { t: 'fill', q: 'Active time divided by cycle time is the ____ cycle.', a: ['duty'], why: 'Duty cycle.' },
      { t: 'order', q: 'Order a duty-cycled node’s cycle.', o: ['Deep sleep', 'Timer wakes the MCU', 'Read the sensor', 'Transmit (if batch full)', 'Return to sleep'], why: 'Cycle.' },
      { t: 'match', q: 'Match.', o: [['Deep sleep', 'Lowest baseline'], ['Batching', 'Fewer radio sessions'], ['BLE', 'Cheap short reports'], ['DVFS', 'Lower V and f']], why: 'Levers.' },
      { t: 'num', q: '0.01 mA sleep only, 1 000 mAh, no derating. Years (1 dp)?', a: 11.4, tol: 0.1, why: '100 000 h / 8 760.' }
    ],
    L: { scenario: 'The soil sensor samples every 5 minutes and sends an hourly Wi-Fi batch, giving about two years on its battery. The product owner wants it to report every minute “for better data”.', model: '<p>“Battery life is set by <b>average current</b>, and almost all of it is the <b>radio</b>. Sending over Wi-Fi every minute means sixty connections an hour instead of one — life drops from about two years to under <b>a month</b> (≈ 24 days). If we want minute-level data, we can <b>sample</b> every minute but still <b>send</b> once an hour in a batch (≈ 290 days, the extra wakes cost us), or switch to <b>BLE</b> with a gateway — with slightly delayed data either way.”</p>', checklist: ['Average current', 'Radio share', 'Interval vs batch', 'Radio choice', 'Latency trade-off'] },
    M: {
      myths: [['A bigger battery is the main fix.', 'Average current usually has 100× more headroom.', ''], ['Sleep current doesn’t matter.', 'It runs 99.9% of the time.', ''], ['Faster CPU always wastes energy.', 'Race-to-sleep can win.', ''], ['Wi-Fi is fine on batteries.', 'Only with deep sleep and rare sends.', ''], ['Datasheet sleep current = board sleep current.', 'Regulators, LEDs and sensors leak.', '']],
      sheet: { def: 'Battery life = capacity × derating / average current; average current comes from the duty-cycled current profile.', flow: 'Profile → I_avg → life → biggest share → sleep / interval / batch / radio / DVFS', points: ['I_avg = ΣI·t/T.', 'Radio dominates.', 'Deep sleep µA.', 'Batch to amortise.', 'P = CV²f.'], keywords: ['duty cycle', 'deep sleep', 'batching', 'BLE', 'DVFS'], formula: 'life = C·k / I_avg' }
    }
  });
})();
