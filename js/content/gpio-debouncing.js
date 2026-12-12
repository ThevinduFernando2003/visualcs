/* VisualCS content — GPIO registers, pull-ups, push-pull vs open-drain, switch bounce and debouncing (sections A–M). Simulation: js/viz/gpio-debouncing.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const DT = 0.02, T = 40;               // ms resolution and window
  /**
   * A bouncing push-button wired active-low with a pull-up: 1 = released, 0 = pressed.
   * Pressed at `press` ms and released at `release` ms; each transition chatters for up to `dur` ms.
   */
  function bounce(o) {
    const r = VCS.rng(o.seed || 5), press = o.press ?? 5, release = o.release ?? 24, dur = o.dur ?? 3, k = o.bounces ?? 5;
    const edges = [];
    const burst = (t0, to) => { const ts = [t0]; for (let i = 0; i < 2 * k; i++) ts.push(t0 + r.range(0.05, dur)); ts.sort((a, b) => a - b); let v = to; for (let i = ts.length - 1; i >= 0; i--) { edges.push([ts[i], v]); v = 1 - v; } };
    if (k > 0) { burst(press, 0); burst(release, 1); } else { edges.push([press, 0], [release, 1]); }
    edges.sort((a, b) => a[0] - b[0]);
    const n = Math.round(T / DT) + 1, sig = new Array(n);
    let e = 0, v = 1;
    for (let i = 0; i < n; i++) { const t = i * DT; while (e < edges.length && edges[e][0] <= t) v = edges[e++][1]; sig[i] = v; }
    return { sig, press, release, dur, t: i => i * DT };
  }
  const sampleAt = (B, P) => { const out = []; for (let t = 0; t <= T + 1e-9; t += P) out.push({ t, v: B.sig[Math.min(B.sig.length - 1, Math.round(t / DT))] }); return out; };
  /** Count presses = transitions into the pressed state of a 0/1 state trace. */
  const presses = st => st.reduce((c, s, i) => c + (i && s.pressed && !st[i - 1].pressed ? 1 : 0), 0);
  const firstPress = st => { const s = st.find(x => x.pressed); return s ? s.t : null; };
  /** No debouncing: every falling edge (e.g. an edge-triggered interrupt). */
  function naive(B) { const st = B.sig.map((v, i) => ({ t: i * DT, pressed: v === 0 })); return { st, presses: presses(st), edges: B.sig.reduce((c, v, i) => c + (i && v === 0 && B.sig[i - 1] === 1 ? 1 : 0), 0) }; }
  /** Counter method: sample every P ms; a high resets the counter (released); N consecutive lows → pressed. */
  function counter(B, P, N) {
    let c = 0, pressed = false; const st = sampleAt(B, P).map(s => { if (s.v === 1) { c = 0; pressed = false; } else { c = Math.min(N, c + 1); if (c === N) pressed = true; } return { t: s.t, v: s.v, c, pressed }; });
    return { st, presses: presses(st), delay: firstPress(st) == null ? null : firstPress(st) - B.press };
  }
  /** Shift-register method: shift each sample into an 8-bit register; 0x00 → pressed, 0xFF → released, otherwise hold. */
  function shift(B, P) {
    let reg = 0xff, pressed = false; const st = sampleAt(B, P).map(s => { reg = ((reg << 1) | s.v) & 0xff; if (reg === 0) pressed = true; else if (reg === 0xff) pressed = false; return { t: s.t, v: s.v, reg, pressed }; });
    return { st, presses: presses(st), delay: firstPress(st) == null ? null : firstPress(st) - B.press };
  }
  /** RC low-pass (τ ms) feeding a Schmitt trigger with thresholds vLo/vHi (V) on a 5 V supply. */
  function rc(B, tau, vLo = 1.6, vHi = 2.9, vcc = 5) {
    let v = vcc, pressed = false; const st = B.sig.map((s, i) => { v += (s * vcc - v) * (1 - Math.exp(-DT / tau)); if (v < vLo) pressed = true; else if (v > vHi) pressed = false; return { t: i * DT, v, pressed }; });
    return { st, presses: presses(st), delay: firstPress(st) == null ? null : firstPress(st) - B.press };
  }
  /**
   * AVR-style pin: DDR bit (1 = output), PORT bit (output level, or pull-up enable when input), external connection.
   * ext: 'open' | 'gnd' | 'vcc'.  Returns what PIN reads and a note.
   */
  function pin(ddr, port, ext) {
    if (ddr) { if ((ext === 'gnd' && port) || (ext === 'vcc' && !port)) return { read: port, mode: 'output', note: 'Short circuit: the pin fights the external connection — excessive current.', bad: true }; return { read: port, mode: 'output', note: `Push-pull output driving ${port ? 'high' : 'low'}.` }; }
    if (ext === 'gnd') return { read: 0, mode: port ? 'input + pull-up' : 'input', note: 'Input tied to ground reads 0.' };
    if (ext === 'vcc') return { read: 1, mode: port ? 'input + pull-up' : 'input', note: 'Input tied to Vcc reads 1.' };
    return port ? { read: 1, mode: 'input + pull-up', note: 'Internal pull-up holds the open input high.' } : { read: null, mode: 'input (floating)', note: 'Floating: the input picks up noise and reads random 0s and 1s.', bad: true };
  }
  const led = (vcc, vf, mA) => (vcc - vf) / (mA / 1000);
  VCS.gpio = { DT, T, bounce, sampleAt, naive, counter, shift, rc, pin, led, presses };

  VCS.defineTopic('gpio-debouncing', {
    tagline: 'A GPIO pin is controlled by a few register bits: <b>direction</b>, <b>output/pull-up</b> and <b>input</b>. Leave an input unconnected and it <b>floats</b>; press a mechanical switch and it <b>bounces</b> — dozens of edges in a few milliseconds. Debouncing (RC + Schmitt trigger, counters or shift registers) turns chatter into one clean press.',
    A: {
      what: 'General-purpose input/output (GPIO) pins are the simplest way a microcontroller touches the world. Each pin is bit-addressable through registers: a direction register (AVR DDRx, PIC TRISx) chooses input or output, a data/port register sets the output level (and on AVR enables the internal pull-up when the pin is an input), and an input register (PINx) reads the voltage. Outputs can be push-pull (actively drive both levels) or open-drain (drive low only, needing a pull-up). Inputs need a defined level: pull-up or pull-down resistors stop them floating. Mechanical switches bounce, so the software or hardware must debounce them.',
      why: 'Get these basics wrong and a device behaves randomly: a floating input triggers phantom events, a bouncing button toggles a light five times per press, an output driven against ground burns the pin. Every keypad, limit switch, door sensor and rotary encoder needs these techniques.',
      problem: 'Configure pins correctly and turn a noisy, chattering mechanical contact into exactly one clean logic transition per press, with little delay.',
      where: 'Buttons and keypads, reed and limit switches, door/window sensors, rotary encoders, relays and LEDs, open-drain buses like I²C, interrupt lines from sensor modules.',
      happens: 'Set the direction bit (input) and the pull-up → the pin idles high; pressing connects it to ground → the contacts bounce for 1–5 ms → a naive edge interrupt sees many presses → a debouncer either smooths the voltage (RC + Schmitt trigger) or samples every ~1 ms and only accepts a level that is stable for several samples.',
      model: '<b>A doorbell with a jittery finger:</b> if you count every tiny tremble as a ring, one visitor rings eight times. A sensible listener only counts a ring when the button has stayed down for a moment.',
      outcomes: ['Configure a pin with direction, output and pull-up register bits.', 'Explain floating inputs and pull-up/pull-down resistors.', 'Contrast push-pull and open-drain outputs.', 'Describe switch bounce and why it breaks edge counting.', 'Debounce in hardware (RC + Schmitt trigger) and in software (counter, shift register).', 'Size an LED current-limiting resistor.']
    },
    B: {
      title: 'The torch that would not turn on',
      story: 'A student wires a push-button to pin 2 of an Arduino and writes code that toggles an LED on every falling edge. Sometimes the LED changes, sometimes it does not. On an oscilloscope, each press shows a burst of 5–10 edges over about 3 ms as the metal contacts rattle; an odd number of edges toggles the LED, an even number leaves it unchanged. Before that, with no pull-up, the LED even flickered when nobody touched the button — the input was floating. Enabling the internal pull-up and accepting a press only after 10 consecutive low samples taken 1 ms apart fixes both problems.',
      life: [['🫨', 'Jittery finger', 'Contact bounce.'], ['🔔', 'Counting every tremble', 'Naive edge counting.'], ['⏳', 'Wait until it stays down', 'Counter/shift-register debounce.'], ['🧽', 'Thick sponge on the button', 'RC low-pass filter.'], ['🚪', 'Door that clicks at two points', 'Schmitt-trigger hysteresis.'], ['🪢', 'Spring holding a lever up', 'Pull-up resistor.']],
      tech: [['DDRx / TRISx', 'Direction register', ''], ['PORTx', 'Output level / pull-up enable', ''], ['PINx', 'Input register', ''], ['Pull-up', 'Resistor to Vcc defines idle level', ''], ['Schmitt trigger', 'Two thresholds (hysteresis)', '']],
      map: [['Flickers untouched', 'Floating input', ''], ['Toggles 0–5 times per press', 'Bounce + edge counting', ''], ['Stable for 10 ms', 'Debounced press', '']],
      reality: 'Bounce duration depends on the switch: tactile buttons typically settle within a few milliseconds, large toggle switches and relays can take longer. Datasheets of specialised debouncer ICs (e.g. MAX6816) use delays of tens of milliseconds.'
    },
    C: {
      intro: 'The register view of one pin and the debouncing chain.',
      math: `<div class="formula">AVR: DDR=1 → output (PORT sets level) &nbsp;|&nbsp; DDR=0, PORT=1 → input with pull-up &nbsp;|&nbsp; DDR=0, PORT=0 → floating input</div>
        <div class="formula" style="font-size:1rem">Counter: N consecutive lows sampled every P ms → delay ≈ N·P after bouncing stops &nbsp;&nbsp; RC: v(t) = V·e<sup>−t/RC</sup> &nbsp;&nbsp; LED: R = (V<sub>cc</sub> − V<sub>f</sub>) / I</div>`,
      diagram: {
        w: 1100, h: 250, title: 'From switch to clean event', desc: 'A push-button connects the pin to ground; a pull-up resistor holds it high when open. The raw signal bounces. Either a hardware RC filter and Schmitt trigger, or a periodic software sample feeding a counter or shift register, produces one clean press which the application uses. Direction, port and pin registers configure and read the pin.',
        nodes: [['sw', 20, 90, 150, 60, 'Push-button', 'to ground', 'amber'], ['pu', 20, 10, 150, 50, 'Pull-up', 'R to Vcc', 'slate'], ['raw', 220, 90, 160, 60, 'Raw pin level', 'bounces 1–5 ms', 'red'], ['hw', 430, 20, 200, 60, 'RC + Schmitt', 'hardware debounce', 'purple'], ['sw2', 430, 150, 200, 60, 'Sample every 1 ms', 'counter / shift reg.', 'blue'], ['clean', 690, 90, 170, 60, 'Clean press', 'one edge', 'green'], ['app', 910, 90, 160, 60, 'Application', 'toggle LED', 'green'], ['reg', 220, 190, 160, 50, 'DDR / PORT / PIN', 'configure, read', 'slate']],
        edges: [['pu', 'raw', ''], ['sw', 'raw', ''], ['raw', 'hw', ''], ['raw', 'sw2', ''], ['hw', 'clean', ''], ['sw2', 'clean', ''], ['clean', 'app', ''], ['reg', 'raw', '']]
      },
      legend: [['red', 'Noisy'], ['purple', 'Hardware'], ['blue', 'Software']]
    },
    D: {
      intro: 'First, the pin registers: see what PIN reads for each DDR/PORT combination with the button open or pressed. Then a simulated bouncing button (released → pressed at 5 ms → released at 24 ms) is fed to four detectors: a naive edge counter, an RC filter with a Schmitt trigger, the counter method and the shift-register method. Each lane shows the detector’s internal state and how many presses it reports.',
      whatif: 'Increase bounces and bounce duration until the counter method with small N fails; raise the sample period above the bounce length; shrink τ until the RC filter lets bounces through; compare the press delay of each method.',
      reality: 'The waveform is generated from a seeded random burst of contact edges; every detector runs on the same samples exactly as written in Section E (counter resets on a high; shift register accepts 0x00 / 0xFF).'
    },
    E: [
      ['Configure the pin', 'Set DDR bit = 0 (input) and PORT bit = 1 (pull-up on).', 'A defined idle level.', 'Firmware', 'Register bits', 'Pin idles at 1', 'Press.'],
      ['Contacts bounce', 'Pressing slams metal contacts together; they rebound several times before settling.', 'Physics of springs.', 'Switch', 'Press', 'Burst of edges', 'Detect.'],
      ['Naive detection fails', 'Edge interrupts or fast polling see every bounce as a press.', 'Shows the problem.', 'Firmware', 'Edges', 'Many presses', 'Debounce.'],
      ['Hardware debounce', 'RC low-pass smooths the voltage; a Schmitt trigger with two thresholds switches once.', 'No CPU time.', 'Circuit', 'Raw voltage', 'Clean edge', 'App.'],
      ['Software debounce', 'Sample every P ms; accept a level only after N equal samples (counter) or when 8 samples agree (shift register).', 'Cheap, flexible.', 'Timer ISR', 'Samples', 'Stable state', 'App.'],
      ['Use the event', 'Act on the transition of the debounced state (e.g. toggle an LED).', 'One press → one action.', 'App', 'Clean edge', 'Action', 'Wait.']
    ],
    F: [
      { term: 'GPIO registers', alias: ['gpio', 'ddr', 'ddrx', 'tris', 'trisx', 'port register', 'pin register', 'pinmode', 'digitalwrite', 'digitalread', 'bit addressable port'], def: 'Each GPIO pin is controlled by bits in a direction register, an output/data register and an input register.', purpose: 'Configure and use individual pins.', how: 'AVR: DDRx (1 = output), PORTx (output level / pull-up), PINx (read). PIC: TRISx (1 = input), PORTx, LATx.', example: 'DDRD &= ~(1<<2); PORTD |= (1<<2); → pin D2 input with pull-up. Arduino’s pinMode(2, INPUT_PULLUP) does the same.', related: 'Pull-up', deep: '<p>Pins are multiplexed: the same pin may be digital IO, an analog input, a timer output or a bus line depending on configuration registers.</p>' },
      { term: 'Pull-up / pull-down and floating inputs', alias: ['pull up', 'pull-up', 'pull down', 'pull-down', 'floating', 'floating input', 'high impedance', 'weak pull up'], def: 'A resistor to Vcc (pull-up) or ground (pull-down) gives an input a defined level when nothing drives it; without one, a high-impedance CMOS input floats and reads noise.', purpose: 'Stable idle state.', how: 'Typically 10 kΩ external, or ~20–50 kΩ internal weak pull-up.', example: 'Button to ground + pull-up: 1 when released, 0 when pressed (active-low).', related: 'Open drain', deep: '<p>Too small a pull-up wastes current while pressed (5 V / 1 kΩ = 5 mA); too large is slow and noise-sensitive.</p>' },
      { term: 'Push-pull vs open-drain', alias: ['push pull', 'push-pull', 'open drain', 'open collector', 'tri state', 'wired and', 'sink', 'source'], def: 'A push-pull output has transistors to drive both high and low; an open-drain/collector output can only pull low and floats otherwise, so a pull-up supplies the high level.', purpose: 'Open-drain lets several devices share a line safely (wired-AND) and drive other voltages.', how: 'Output transistor on = low; off = released.', example: 'I²C SDA/SCL lines are open-drain with pull-ups.', related: 'Serial buses', deep: '<p>Pull-up and load form a divider; check the high level still meets the logic threshold under load.</p>' },
      { term: 'Switch bounce', alias: ['bounce', 'contact bounce', 'chatter', 'switch bounce'], def: 'Mechanical contacts rebound several times on closing or opening, producing a burst of transitions lasting up to a few milliseconds.', purpose: 'The reason debouncing exists.', how: 'Spring-mass contacts oscillate before settling.', example: '6 edges in 3 ms on a tactile switch.', related: 'Debouncing', deep: '<p>Bounce occurs on both press and release.</p>' },
      { term: 'Hardware debouncing', alias: ['rc filter', 'schmitt trigger', 'hysteresis', 'debouncer ic', 'sr latch debounce'], def: 'An RC low-pass filter slows the voltage so bounces barely move it; a Schmitt trigger with two thresholds converts the slow curve into one clean edge.', purpose: 'Zero CPU cost.', how: 'τ = RC ≫ bounce time; thresholds e.g. 1.6 V and 2.9 V.', example: '10 kΩ × 1 µF = 10 ms.', related: 'Software debouncing', deep: '<p>Without hysteresis, noise around a single threshold produces multiple edges again. Dedicated ICs combine filtering and timing.</p>' },
      { term: 'Software debouncing', alias: ['software debounce', 'counter method', 'shift register method', 'integrator debounce', 'millis debounce'], def: 'Sample the pin periodically and only accept a new level when it has been stable for several samples.', purpose: 'Cheap and tunable.', how: 'Counter: reset on high, count lows to N. Shift register: shift samples into a byte; 0x00 → pressed, 0xFF → released.', example: '1 ms sampling × N = 10 → 10 ms after the last bounce.', related: 'Timers', deep: '<p>Use a timer interrupt for sampling rather than delay() so the main loop stays responsive.</p>' },
      { term: 'LED current limiting', alias: ['led resistor', 'current limiting resistor', 'forward voltage', 'sink current', 'source current'], def: 'An LED needs a series resistor so the current stays within the LED’s and the pin’s ratings.', purpose: 'Protect the LED and the MCU.', how: 'R = (Vcc − Vf) / I.', example: '(3.3 − 2.0) V / 10 mA = 130 Ω.', related: 'GPIO', deep: '<p>Also respect the MCU’s total current limit across all pins; use a transistor or driver IC for big loads.</p>' }
    ],
    G: function () {
      const G = VCS.gpio, B = G.bounce({ seed: 5, bounces: 5, dur: 3 }), nv = G.naive(B), c = G.counter(B, 1, 5), s = G.shift(B, 1), r = G.rc(B, 4);
      const ms = v => (v == null ? '—' : (Math.round(v * 10) / 10) + ' ms');
      return {
        intro: 'A button on pin D2 wired to ground. The press at 5 ms bounces for up to 3 ms; the release at 24 ms bounces too.',
        steps: [
          ['Configure', '<div class="calc">DDRD bit 2 = 0 (input), PORTD bit 2 = 1 (pull-up)\nreleased → PIND bit 2 = 1, pressed → 0</div>'],
          ['Naive edge counting', `<div class="calc">falling edges seen: <span class="hl">${nv.edges}</span> over one press and release</div>`],
          ['Counter method', `<div class="calc">sample every 1 ms, N = 5 consecutive lows\npresses = ${c.presses}, accepted ${ms(c.delay)} after the first edge</div>`],
          ['Shift register', `<div class="calc">8 samples must all be 0 → presses = ${s.presses}, delay ${ms(s.delay)}</div>`],
          ['RC + Schmitt (τ = 4 ms)', `<div class="calc">presses = ${r.presses}, delay ${ms(r.delay)}</div>`],
          ['LED on the output', '<div class="calc">R = (3.3 − 2.0) V / 10 mA = <span class="hl">130 Ω</span> (use the next standard value, 150 Ω)</div>']
        ],
        result: `<p>Without debouncing the firmware sees <b>${nv.edges} presses</b> (every falling edge); every debouncer reports exactly <b>1</b>. The price is delay: the counter needs N·P after the bouncing stops, the shift register needs 8 samples, the RC filter needs time for the capacitor to discharge below the lower threshold.</p>`,
        interpret: 'Choose N·P longer than the worst-case bounce but short enough that users do not notice (under ~20–30 ms feels instant).',
        tryit: ['Sampling every 2 ms with N = 8: minimum delay after the last bounce?', '<div class="calc">8 × 2 = <span class="hl">16 ms</span></div>']
      };
    },
    H: {
      tables: [
        { title: 'Debouncing methods', head: ['', 'RC + Schmitt', 'Counter', 'Shift register', 'Debouncer IC'], rows: [['Cost', 'R, C, buffer', 'Code + timer', 'Code + timer', 'Chip'], ['CPU time', 'None', 'Small', 'Small', 'None'], ['Tunable', 'Change parts', 'N, P', 'P (width fixed)', 'Fixed'], ['Delay', '~RC', '≈ N·P after settling', '≈ 8·P', 'Tens of ms'], ['Handles release bounce', 'Yes', 'Slide version: release immediately', 'Yes (0xFF)', 'Yes']] },
        { title: 'AVR pin configurations', head: ['DDR', 'PORT', 'Mode', 'PIN reads (open)'], rows: [['0', '0', 'Input, floating', 'Random'], ['0', '1', 'Input + pull-up', '1'], ['1', '0', 'Output low', '0'], ['1', '1', 'Output high', '1']] }
      ],
      choose: { options: ['Pull-up', 'Debounce', 'Open-drain'], questions: [['Input flickers when nothing is connected', [3, 0, 0], [1, 0, 0], 'Floating input.'], ['One press toggles a relay three times', [0, 3, 0], [0, 1, 0], 'Bounce.'], ['Several chips must share one interrupt line', [1, 0, 3], [0, 0, 1], 'Wired-AND.']] }
    },
    I: {
      adv: [['Simple', 'A few register bits.'], ['Fast', 'Single-cycle pin access.'], ['Software debounce', 'No extra parts.'], ['Internal pull-ups', 'Save resistors.']],
      dis: [['Pins are scarce', 'Matrix keypads, expanders.'], ['Limited current', 'Drivers needed for loads.'], ['Debouncing adds latency', 'Tens of ms.']],
      lim: [['Noise', 'Long wires pick up interference.'], ['Voltage levels', '3.3 V vs 5 V parts need level shifting.'], ['Protection', 'Over-voltage needs clamps.']],
      apps: [['Buttons and keypads', ''], ['Limit switches', ''], ['LED indicators', ''], ['Interrupt lines', '']]
    },
    J: {
      defs: [['Floating input', `An input with ${kw('no defined voltage')}, reading noise.`], ['Switch bounce', `${kw('Multiple transitions')} as mechanical contacts settle.`], ['Schmitt trigger', `A comparator with ${kw('two thresholds')} (hysteresis).`]],
      two: [['Why use a pull-up resistor?', `<p>To give the input a ${kw('defined high level')} when the switch is open.</p>`], ['State the shift-register debounce rule.', `<p>Shift samples into a byte; ${kw('0x00 → pressed')}, 0xFF → released.</p>`], ['What is open-drain?', `<p>An output that can only ${kw('pull low')}; a pull-up provides the high.</p>`]],
      five: [['Explain bounce and two software debouncing methods.', '<p>Sections E, F.</p>'], ['Explain RC + Schmitt-trigger debouncing.', '<p>RC slows the edge; hysteresis gives one transition.</p>']],
      ten: [['Design the input and output circuitry and firmware for a push-button that toggles an LED reliably.', '<p>Pull-up, debounce method and timing, edge detection on debounced state, LED resistor, current limits.</p>']],
      numerical: [['LED Vf 2.2 V, 5 V supply, 12 mA: R?', '<div class="calc">(5 − 2.2)/0.012 = <span class="hl">233 Ω</span> → 270 Ω</div>'], ['Pull-up 4.7 kΩ to 3.3 V, button pressed: current?', '<div class="calc">3.3/4700 = <span class="hl">0.70 mA</span></div>']],
      marks: '<ul class="mb-0"><li>Register configuration: 2.</li><li>Bounce explanation: 2.</li><li>Debounce method: 4.</li><li>Calculation: 2.</li></ul>',
      keywords: ['GPIO', 'DDR', 'PORT', 'PIN', 'pull-up', 'floating', 'open-drain', 'bounce', 'Schmitt trigger', 'debounce']
    },
    K: [
      { t: 'mcq', q: 'On an AVR, DDR bit = 0 and PORT bit = 1 configures the pin as…', o: ['Output high', 'Output low', 'Input with pull-up', 'Floating input'], a: 2, why: 'PORT enables the pull-up on inputs.', no: ['DDR = 1.', 'DDR = 1, PORT = 0.', null, 'PORT = 0.'] },
      { t: 'tf', q: 'True or false: an unconnected CMOS input without a pull resistor reliably reads 0.', a: false, why: 'It floats.' },
      { t: 'num', q: 'Counter debounce samples every 2 ms and needs N = 6 equal samples. Minimum delay after bouncing stops (ms)?', a: 12, tol: 0, why: '6 × 2.' },
      { t: 'mcq', q: 'Why does a Schmitt trigger help debouncing?', o: ['It amplifies the signal', 'Its two thresholds stop small wiggles causing extra edges', 'It stores the last value', 'It adds a pull-up'], a: 1, why: 'Hysteresis.', no: ['No.', null, 'No.', 'No.'] },
      { t: 'scn', q: 'Each press of a button toggles an LED a random number of times. Most likely cause?', o: ['Wrong LED resistor', 'Switch bounce with edge counting', 'Floating output', 'Clock too slow'], a: 1, why: 'Classic bounce.', no: ['Brightness.', null, 'Outputs don’t float.', 'No.'] },
      { t: 'fill', q: 'A resistor that pulls an input to Vcc when nothing drives it is a pull-____ resistor.', a: ['up'], why: 'Pull-up.' },
      { t: 'num', q: 'LED with Vf = 2 V on a 5 V pin at 15 mA. Resistor in Ω?', a: 200, tol: 1, why: '3 / 0.015.' },
      { t: 'mcq', q: 'In the shift-register method, the register value 0x00 means…', o: ['8 consecutive low samples — pressed', 'Released', 'Bouncing', 'Error'], a: 0, why: 'All samples low.', no: [null, '0xFF.', 'Mixed bits.', 'No.'] },
      { t: 'order', q: 'Order the software debounce loop (counter method).', o: ['Timer interrupt every P ms', 'Read the pin', 'If high: reset counter, state released', 'Else increment counter (max N)', 'If counter = N: state pressed'], why: 'Algorithm.' },
      { t: 'match', q: 'Match.', o: [['Push-pull', 'Drives both high and low'], ['Open-drain', 'Pulls low only'], ['Pull-up', 'Defines idle high'], ['Bounce', 'Burst of edges']], why: 'Definitions.' },
      { t: 'mcq', q: 'Driving an output high while the pin is wired directly to ground causes…', o: ['A floating input', 'A short circuit and excessive current', 'A pull-down', 'Nothing'], a: 1, why: 'Contention.', no: ['No.', null, 'No.', 'Damage risk.'] }
    ],
    L: { scenario: 'A teammate’s button code works on the desk but not on the factory floor, where the cable is 3 m long.', model: '<p>“Two things change with a long cable. First, it picks up <b>noise</b>, so make sure the input has a defined level — use a stronger external <b>pull-up</b> (say 4.7 kΩ) rather than the weak internal one. Second, filter: add an <b>RC</b> at the input or sample every millisecond and only accept the level after it has been <b>stable for ~10 ms</b>. A Schmitt-trigger input helps too. Then count presses from the debounced state, not from raw edges.”</p>', checklist: ['Pull-up', 'Noise', 'Debounce timing', 'Hysteresis', 'Debounced edges'] },
    M: {
      myths: [['An unconnected input reads 0.', 'It floats.', ''], ['Bounce only happens on press.', 'Release bounces too.', ''], ['delay(50) after an edge is good debouncing.', 'It blocks the CPU; use timers.', ''], ['Bigger RC is always better.', 'It adds lag and needs hysteresis anyway.', ''], ['Pins can drive any load.', 'Respect pin and package current limits.', '']],
      sheet: { def: 'GPIO pins are configured by direction/output/input register bits; switches must be debounced.', flow: 'Configure pin → pull-up → press bounces → debounce (RC+Schmitt or sampling) → clean event', points: ['DDR=0,PORT=1 → pull-up.', 'Floating = random.', 'Open-drain needs pull-up.', 'Counter: N stable samples.', 'Shift reg: 0x00/0xFF.'], keywords: ['GPIO', 'pull-up', 'bounce', 'Schmitt', 'debounce'], formula: 'R = (Vcc − Vf)/I; delay ≈ N·P' }
    }
  });
})();
