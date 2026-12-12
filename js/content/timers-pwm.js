/* VisualCS content — Timer/counter modules, prescalers, overflow and compare-match interrupts, ISRs vs polling, and PWM (sections A–M). Simulation: js/viz/timers-pwm.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const FCLK = 16e6, PRESCALERS = [1, 8, 64, 256, 1024];
  const tick = (N, f = FCLK) => N / f;                                   // seconds per timer count
  const overflow = (N, bits, f = FCLK) => Math.pow(2, bits) * N / f;    // normal mode period
  const ctc = (N, top, f = FCLK) => (top + 1) * N / f;                   // compare-match period
  /** Fast PWM (non-inverting, AVR style): frequency f/(N·(TOP+1)), duty (OCR+1)/(TOP+1). */
  const pwm = (N, ocr, top = 255, f = FCLK, vcc = 5) => { const duty = Math.min(1, (ocr + 1) / (top + 1)); return { freq: f / (N * (top + 1)), duty, vavg: duty * vcc }; };
  /** Choose prescaler and TOP for a target interrupt frequency: smallest error, then smallest prescaler (finest resolution). */
  function design(target, bits, f = FCLK) {
    const max = Math.pow(2, bits) - 1;
    const rows = PRESCALERS.map(N => { const top = Math.round(f / (N * target)) - 1, ok = top >= 0 && top <= max, act = ok ? f / (N * (top + 1)) : null; return { N, top, ok, act, err: ok ? (act - target) / target * 100 : null }; });
    const best = rows.filter(r => r.ok).sort((a, b) => Math.abs(a.err) - Math.abs(b.err) || a.N - b.N)[0] || null;
    return { rows, best };
  }
  /** Timeline of a periodic ISR (period P, duration d) pre-empting the main loop; returns segments and CPU load. */
  function isrTimeline(P, d, span) { const seg = []; for (let t = 0; t < span; t += P) seg.push([t, Math.min(span, t + d)]); return { seg, load: d / P }; }
  /** Event latency: polling every P (uniform wait) vs interrupt (fixed entry latency). */
  function latency(events, P, entry) { return events.map(t => ({ t, poll: (Math.ceil(t / P) * P) - t, irq: entry })); }
  const events = seed => { const r = VCS.rng(seed || 4), e = []; let t = r.range(1, 8); while (t < 100) { e.push(Math.round(t * 100) / 100); t += r.range(6, 22); } return e; };
  VCS.tmr = { FCLK, PRESCALERS, tick, overflow, ctc, pwm, design, isrTimeline, latency, events };

  VCS.defineTopic('timers-pwm', {
    tagline: 'A timer is just a <b>binary counter</b> clocked from the system clock through a <b>prescaler</b>. Let it overflow and you have a periodic interrupt; compare it with a register and you have exact timing (CTC); switch a pin on the compare match and you have <b>PWM</b> — an analog-looking output from a digital pin. All of it runs in hardware while the CPU does other work.',
    A: {
      what: 'Timer/counter peripherals contain a free-running binary counter (TCNT) that increments on each tick from a clock source — the CPU clock divided by a prescaler (1, 8, 64, 256, 1024) or an external pin (counter mode). Events are generated when the counter overflows (normal mode), when it equals a compare register (output-compare / CTC mode), or when an external edge captures its value (input capture). These events can set flags, raise interrupts that run an interrupt service routine (ISR), or drive an output pin directly — the basis of pulse-width modulation (PWM).',
      why: 'Software timing with delay loops blocks the CPU and drifts; polling misses short events. Hardware timers give exact periods, precise time stamps and waveforms with zero CPU load, and interrupts let the processor sleep or work until something actually happens — essential for responsive, low-power IoT devices.',
      problem: 'Generate exact periodic events, measure time between events, and produce variable-power outputs without tying up the processor.',
      where: 'millis()/micros() timekeeping, periodic sensor sampling, debouncing ticks, RTOS ticks, LED dimming and motor speed control (PWM), servo pulses, tone generation, speed measurement from wheel sensors, IR remote decoding (input capture), watchdog timers.',
      happens: 'Choose a prescaler → the counter ticks every N/f<sub>clk</sub> seconds → on overflow or compare match, a flag is set → if the interrupt is enabled, the CPU finishes the current instruction, saves context and jumps to the ISR → the ISR does a short job and returns → meanwhile, in PWM mode, the hardware sets the pin at the bottom of each cycle and clears it at the compare match.',
      model: '<b>A kitchen timer and a light switch:</b> the timer ticks on its own and rings (interrupt) when it reaches the set time, so the cook can do other things instead of staring at a clock (polling). Flicking a light on and off fast enough, keeping it on 75% of the time, makes it look 75% bright — that is PWM.',
      outcomes: ['Compute tick time, overflow period and compare-match period from clock, prescaler and TOP.', 'Choose a prescaler and compare value for a target frequency.', 'Explain normal, CTC, PWM and input-capture modes.', 'Contrast polling with interrupts and keep ISRs short.', 'Compute PWM frequency, duty cycle and average output voltage.', 'Explain watchdog timers and non-blocking timing with millis().']
    },
    B: {
      title: 'The bike speedometer',
      story: 'A magnet on a bicycle wheel passes a reed switch once per revolution. A first version measures speed by busy-waiting with delay() and counting pulses — the display freezes and pulses are missed while it redraws. The second version lets hardware do it: one timer counts wheel pulses on an input pin, another generates a compare-match interrupt exactly every second. The ISR reads the pulse count, resets it and sets a flag; the main loop computes speed and updates the display. A third timer in PWM mode dims the display backlight at night.',
      life: [['⏲️', 'Kitchen timer', 'Hardware timer.'], ['🔔', 'Ring', 'Interrupt.'], ['👀', 'Checking the clock every minute', 'Polling.'], ['🧑‍🍳', 'Cook’s reaction', 'Interrupt service routine.'], ['💡', 'Flicking a light fast', 'PWM.'], ['🐕', 'Dead-man’s switch', 'Watchdog timer.']],
      tech: [['TCNT', 'Counter register', ''], ['Prescaler', 'Clock divider', ''], ['OCR', 'Output-compare register (TOP / duty)', ''], ['TOV / OCF', 'Overflow / compare flags', ''], ['ISR', 'Interrupt service routine', '']],
      map: [['Count wheel pulses', 'Counter mode (external clock)', ''], ['Every exactly 1 s', 'CTC compare-match interrupt', ''], ['Dim the backlight', 'PWM duty cycle', '']],
      reality: 'Exact register names differ between vendors (AVR TCCRnB, PIC T1CON, STM32 TIMx_PSC/ARR), but every MCU timer has the same parts: clock select, prescaler, counter, compare/capture registers and interrupt flags.'
    },
    C: {
      intro: 'Inside a timer/counter module.',
      math: `<div class="formula">tick = N / f<sub>clk</sub> &nbsp;&nbsp; overflow period = 2<sup>bits</sup> · N / f<sub>clk</sub> &nbsp;&nbsp; CTC period = (OCR + 1) · N / f<sub>clk</sub></div>
        <div class="formula" style="font-size:1rem">OCR = f<sub>clk</sub> / (N · f<sub>target</sub>) − 1 &nbsp;&nbsp; fast PWM: f = f<sub>clk</sub> / (N · (TOP + 1)), duty = (OCR + 1)/(TOP + 1), V<sub>avg</sub> = duty · V<sub>cc</sub></div>`,
      diagram: {
        w: 1100, h: 250, title: 'Timer/counter module', desc: 'The system clock or an external pin is selected and divided by a prescaler. The prescaled ticks increment the counter register. A comparator checks the counter against the output-compare register; a match can reset the counter (CTC), toggle or clear an output pin (PWM) and set a flag. Overflow also sets a flag. Enabled flags raise an interrupt to the CPU, which runs the service routine.',
        nodes: [['clk', 20, 40, 150, 56, 'Clock select', 'f_clk or ext. pin', 'slate'], ['ps', 210, 40, 150, 56, 'Prescaler', '÷1, 8, 64, 256, 1024', 'amber'], ['cnt', 400, 40, 170, 56, 'Counter TCNT', '+1 per tick', 'blue'], ['ocr', 400, 160, 170, 56, 'Compare OCR', 'TOP / duty', 'purple'], ['cmp', 620, 100, 150, 56, 'Comparator', 'TCNT == OCR?', 'purple'], ['pin', 820, 160, 160, 56, 'Output pin', 'toggle / PWM', 'green'], ['irq', 820, 30, 160, 56, 'Flags → IRQ', 'TOV, OCF', 'red'], ['isr', 1000, 30, 90, 56, 'ISR', 'CPU', 'red']],
        edges: [['clk', 'ps', ''], ['ps', 'cnt', 'tick'], ['cnt', 'cmp', ''], ['ocr', 'cmp', ''], ['cmp', 'pin', 'match'], ['cmp', 'irq', ''], ['cnt', 'irq', 'overflow'], ['irq', 'isr', '']]
      },
      legend: [['blue', 'Counter'], ['purple', 'Compare'], ['red', 'Interrupt']]
    },
    D: {
      intro: 'Step through the timer’s modes with a 16 MHz clock. First the prescaler turns clock cycles into ticks; then the counter climbs and overflows; in CTC mode it resets at OCR, producing exact periodic interrupts; the ISR timeline shows the CPU being pre-empted; fast PWM compares the counter with OCR to set the pin’s duty cycle. The last frame designs a timer for any target frequency.',
      whatif: 'Change the prescaler and watch the overflow period scale by the same factor. Set OCR so CTC gives exactly 1 kHz. Increase the ISR duration until the CPU load approaches 100%. Slide the PWM duty and watch the average voltage and LED brightness.',
      reality: 'All periods and frequencies come from the formulas above for an AVR-style timer (16 MHz, non-inverting fast PWM, CTC TOP = OCR). The design table tries every prescaler and rounds OCR to the nearest integer.'
    },
    E: [
      ['Select the clock and prescaler', 'Pick f_clk/N, or an external pin to count events.', 'Sets resolution and range.', 'Firmware', 'Config bits', 'Tick rate', 'Count.'],
      ['Count', 'TCNT increments every tick, independent of the CPU.', 'Hardware timing.', 'Timer', 'Ticks', 'Counter value', 'Compare.'],
      ['Overflow or compare match', 'At 2^bits − 1 → 0 (overflow) or TCNT = OCR (compare), a flag is set; CTC resets TCNT to 0.', 'Exact periodic events.', 'Timer', 'Counter', 'Flag', 'Interrupt.'],
      ['Interrupt service', 'If enabled, the CPU saves context, runs the ISR, clears the flag and returns.', 'React without polling.', 'CPU', 'Flag', 'ISR runs', 'Main loop resumes.'],
      ['Waveform generation (PWM)', 'Hardware sets the pin at BOTTOM and clears it at the compare match.', 'Variable average power.', 'Timer', 'OCR', 'Pin waveform', 'Load.'],
      ['Design for a target', 'Choose N and OCR so f_clk/(N(OCR+1)) ≈ target with OCR in range.', 'Get the timing right.', 'Engineer', 'Target f', 'N, OCR', 'Configure.']
    ],
    F: [
      { term: 'Timer / counter', alias: ['timer', 'counter', 'tcnt', 'timer counter module', 'free running counter', 'counter mode'], def: 'A hardware binary counter clocked by a prescaled system clock (timer) or an external signal (counter).', purpose: 'Measure time, count events, generate periodic events and waveforms.', how: 'Increments every tick; generates overflow and compare events.', example: '8-bit timer at 16 MHz/64 ticks every 4 µs and overflows every 1.024 ms.', related: 'Prescaler', deep: '<p>Accessory circuits: clock source/edge select, pre- and post-scalers, preload registers, interrupt generators.</p>' },
      { term: 'Prescaler', alias: ['prescaler', 'clock divider', 'postscaler', 'tick'], def: 'A divider between the clock and the counter that sets the tick period N/f_clk.', purpose: 'Trade resolution for range.', how: 'N = 1, 8, 64, 256, 1024 on AVR.', example: '16 MHz / 256 = 62.5 kHz → 16 µs per tick.', related: 'Overflow', deep: '<p>A postscaler divides the number of events (e.g. interrupt every 4th overflow).</p>' },
      { term: 'Overflow and CTC', alias: ['overflow', 'tov', 'ctc', 'clear timer on compare', 'compare match', 'output compare', 'ocr', 'top'], def: 'In normal mode the counter wraps from 2^bits − 1 to 0 (overflow); in CTC mode it resets when it equals OCR, giving period (OCR+1)·N/f.', purpose: 'Exact periodic interrupts.', how: 'Set N and OCR; enable the compare interrupt.', example: 'OCR = 124, N = 256 → 16e6/(256·125) = 500 Hz.', related: 'Interrupt', deep: '<p>Preloading TCNT in normal mode is an older way to shorten the period; CTC avoids software latency.</p>' },
      { term: 'Interrupts and ISRs', alias: ['interrupt', 'isr', 'interrupt service routine', 'polling', 'interrupt latency', 'nested interrupt', 'volatile', 'attachinterrupt'], def: 'An interrupt makes the CPU suspend the current code, save context and run an ISR when a hardware event occurs.', purpose: 'React quickly without constantly polling.', how: 'Enable source + global interrupts; keep ISRs short; share data via volatile variables.', example: 'Timer ISR increments a millisecond counter; main loop reads it.', related: 'Polling', deep: '<p>Polling latency is up to the polling period; interrupt latency is a few cycles plus any time interrupts are disabled. Long ISRs block other interrupts and raise CPU load.</p>' },
      { term: 'Input capture', alias: ['input capture', 'capture mode', 'icp', 'pulse measurement', 'frequency measurement'], def: 'On an external edge, the hardware copies TCNT into a capture register — an exact time stamp.', purpose: 'Measure periods, pulse widths and frequency precisely.', how: 'Subtract successive captures; handle overflow.', example: 'Captures 2 500 ticks apart at 4 µs/tick → 10 ms period → 100 Hz.', related: 'Timer', deep: '<p>Captures can be taken on every rising/falling edge or every 4th/16th edge.</p>' },
      { term: 'Pulse-width modulation', alias: ['pwm', 'pulse width modulation', 'duty cycle', 'analogwrite', 'fast pwm', 'phase correct pwm', 'servo'], def: 'A fixed-frequency square wave whose high time (duty cycle) is varied; the load sees the average.', purpose: 'Dim LEDs, control motor speed, generate analog-ish voltages with a filter.', how: 'Pin high from BOTTOM until TCNT = OCR, then low until TOP.', example: 'Duty 75% on 5 V → 3.75 V average.', related: 'DAC', deep: '<p>Choose a frequency above flicker (LEDs, &gt;~200 Hz) or audibility (motors, &gt;20 kHz). An RC low-pass filter turns PWM into a DC level.</p>' },
      { term: 'Watchdog timer', alias: ['watchdog', 'wdt', 'brown out', 'brownout reset', 'supervisory'], def: 'An independent timer that resets the MCU unless the software “kicks” it regularly.', purpose: 'Recover from hangs and endless loops.', how: 'Kick in the main loop; a hang stops the kicks → reset.', example: '2 s watchdog on a remote sensor.', related: 'Fail-safe', deep: '<p>Other supervisory circuits: brown-out detect, power-on start-up delay, oscillator start-up delay.</p>' }
    ],
    G: function () {
      const T = VCS.tmr, D = T.design(500, 8), b = D.best, P = T.pwm(64, 191), r = v => Math.round(v * 1000) / 1000;
      return {
        intro: 'ATmega-style MCU at 16 MHz. Goal 1: a 500 Hz interrupt from an 8-bit timer. Goal 2: dim an LED to 75% with fast PWM.',
        steps: [
          ['Tick time per prescaler', `<div class="calc">${T.PRESCALERS.map(N => `N = ${N}: ${r(T.tick(N) * 1e6)} µs, 8-bit overflow ${r(T.overflow(N, 8) * 1000)} ms`).join('\n')}</div>`],
          ['OCR for 500 Hz', `<div class="calc">OCR = 16 000 000 / (N × 500) − 1\n${D.rows.map(x => `N = ${x.N}: OCR = ${x.top} ${x.ok ? '✔' : '✘ (> 255)'}${x.ok ? `, actual ${r(x.act)} Hz` : ''}`).join('\n')}</div>`],
          ['Choose', `<div class="calc">N = ${b.N}, OCR = ${b.top} → 16e6 / (${b.N} × ${b.top + 1}) = <span class="hl">${r(b.act)} Hz</span> (error ${r(b.err)}%)</div>`],
          ['PWM frequency', `<div class="calc">fast PWM, N = 64: 16e6 / (64 × 256) = <span class="hl">${r(P.freq)} Hz</span></div>`],
          ['Duty and average', `<div class="calc">OCR = 191 → duty = 192/256 = ${r(P.duty * 100)}% → V_avg = ${r(P.vavg)} V</div>`]
        ],
        result: `<p>Prescaler <b>${b.N}</b> with OCR <b>${b.top}</b> gives exactly 500 Hz (a 2 ms interrupt); with N = 8 or 64 the OCR would not fit in 8 bits. The LED gets a ${r(P.freq)} Hz PWM at 75% duty — too fast to flicker, perceived as dimmed.</p>`,
        interpret: 'Pick the smallest prescaler that keeps OCR in range: it gives the finest tick and the most accurate period.',
        tryit: ['16 MHz, 16-bit timer, want 1 Hz. Which prescaler and OCR?', '<div class="calc">N = 256: 16e6/256 = 62 500 → OCR = <span class="hl">62 499</span> (exact). N = 64 would need 249 999 > 65 535.</div>']
      };
    },
    H: {
      tables: [
        { title: 'Timer modes', head: ['Mode', 'Counter behaviour', 'Event', 'Typical use'], rows: [['Normal', '0 → 2ⁿ−1, wraps', 'Overflow', 'Long timing, timekeeping'], ['CTC', '0 → OCR, resets', 'Compare match', 'Exact periodic interrupts, square waves'], ['Fast PWM', '0 → TOP, pin set/cleared at OCR', 'Compare + overflow', 'LED dimming, motors'], ['Input capture', 'Free-running', 'External edge copies TCNT', 'Pulse/period measurement'], ['Counter', 'Clocked by external pin', 'Overflow/compare', 'Counting events']] },
        { title: 'Polling vs interrupts', head: ['', 'Polling', 'Interrupt'], rows: [['Latency', 'Up to the poll period', 'A few cycles'], ['CPU use', 'Constant checking', 'Only when events occur'], ['Sleep', 'Hard', 'Wake on interrupt'], ['Complexity', 'Simple', 'Shared data, short ISRs, priorities']] }
      ],
      choose: { options: ['CTC interrupt', 'PWM', 'Input capture'], questions: [['Sample a sensor exactly 200 times a second', [3, 0, 0], [1, 0, 0], 'Periodic event.'], ['Set a fan to 40% speed', [0, 3, 0], [0, 1, 0], 'Average power.'], ['Measure the period of a 50 Hz mains signal precisely', [1, 0, 3], [0, 0, 1], 'Time stamps.']] }
    },
    I: {
      adv: [['Exact timing', 'Crystal-accurate, no drift from code.'], ['Zero CPU load', 'Runs in hardware.'], ['Low power', 'CPU sleeps until the interrupt.'], ['Waveforms', 'PWM without software.']],
      dis: [['Limited timers', 'Shared between libraries.'], ['Configuration', 'Many register bits.'], ['Concurrency bugs', 'ISR/main shared data.']],
      lim: [['Resolution vs range', 'Prescaler trade-off.'], ['ISR latency/jitter', 'Disabled interrupts delay service.'], ['PWM is not true analog', 'Needs filtering for DC.']],
      apps: [['Timekeeping', 'millis(), RTOS tick.'], ['Motor control', 'PWM, H-bridges.'], ['Servos', '1–2 ms pulses at 50 Hz.'], ['Measurement', 'Speed, frequency.']]
    },
    J: {
      defs: [['Prescaler', `A ${kw('clock divider')} that sets the timer tick.`], ['ISR', `${kw('Interrupt service routine')} run on a hardware event.`], ['Duty cycle', `Fraction of the period the signal is ${kw('high')}.`]],
      two: [['Why prefer interrupts to polling?', `<p>${kw('Lower latency')}, less CPU use, allows sleep.</p>`], ['What does CTC mean?', `<p>${kw('Clear Timer on Compare')}: counter resets when it equals OCR.</p>`], ['How does PWM give an analog effect?', `<p>The load responds to the ${kw('average')} = duty × Vcc.</p>`]],
      five: [['Explain the timer module with a block diagram.', '<p>Section C.</p>'], ['Calculate OCR and prescaler for a 500 Hz interrupt at 16 MHz.', '<p>Section G.</p>']],
      ten: [['Design the timing system of a speedometer: pulse counting, 1 s gate interrupt and PWM backlight.', '<p>Counter mode, CTC at 1 Hz, ISR reading count, main-loop display, PWM duty, ISR rules.</p>']],
      numerical: [['8 MHz, N = 8, 8-bit overflow period?', '<div class="calc">256 × 8 / 8e6 = <span class="hl">256 µs</span></div>'], ['PWM 8-bit, OCR = 63: duty and V on 3.3 V?', '<div class="calc">64/256 = 25% → <span class="hl">0.825 V</span></div>']],
      marks: '<ul class="mb-0"><li>Formula: 2.</li><li>Prescaler choice: 3.</li><li>Mode explanation: 3.</li><li>Interpretation: 2.</li></ul>',
      keywords: ['timer', 'prescaler', 'overflow', 'CTC', 'compare match', 'interrupt', 'ISR', 'PWM', 'duty cycle', 'watchdog']
    },
    K: [
      { t: 'num', q: '16 MHz clock, prescaler 64. Timer tick in µs?', a: 4, tol: 0, why: '64/16e6.' },
      { t: 'num', q: '16 MHz, prescaler 1024, CTC OCR = 155. Interrupt frequency (Hz, 1 dp)?', a: 100.2, tol: 0.1, why: '16e6/(1024×156) = 100.16.' },
      { t: 'mcq', q: 'In CTC mode, the counter…', o: ['Counts to 2ⁿ−1 then wraps', 'Resets when it equals OCR', 'Counts down', 'Stops at OCR'], a: 1, why: 'Clear Timer on Compare.', no: ['Normal mode.', null, 'No.', 'It resets and continues.'] },
      { t: 'tf', q: 'True or false: a long ISR can delay other interrupts and raise CPU load.', a: true, why: 'Keep ISRs short.' },
      { t: 'num', q: 'PWM duty 40% on a 5 V pin. Average voltage?', a: 2, tol: 0, why: '0.4 × 5.' },
      { t: 'scn', q: 'Your main loop uses delay(1000) and misses button presses. Best fix?', o: ['Increase the clock', 'Use a timer interrupt / millis() for timing', 'Use a bigger delay', 'Add a pull-up'], a: 1, why: 'Non-blocking timing.', no: ['Still blocks.', null, 'Worse.', 'Unrelated.'] },
      { t: 'mcq', q: 'Which timer feature records the exact time of an external edge?', o: ['Prescaler', 'Input capture', 'PWM', 'Overflow'], a: 1, why: 'Capture register.', no: ['Divider.', null, 'Output.', 'Wrap.'] },
      { t: 'fill', q: 'A timer that resets the MCU if software stops kicking it is a ____ timer.', a: ['watchdog'], why: 'WDT.' },
      { t: 'order', q: 'Order what happens on a compare-match interrupt.', o: ['TCNT equals OCR', 'Flag is set', 'CPU finishes current instruction and saves context', 'ISR runs', 'Context restored, main loop resumes'], why: 'Interrupt sequence.' },
      { t: 'match', q: 'Match.', o: [['Prescaler', 'Divides the clock'], ['OCR', 'Compare value'], ['TOV', 'Overflow flag'], ['Duty cycle', 'High-time fraction']], why: 'Terms.' },
      { t: 'mcq', q: 'Increasing the prescaler from 8 to 64 makes the overflow period…', o: ['8× shorter', 'Unchanged', '8× longer', '64× longer'], a: 2, why: 'Period ∝ N.', no: ['Opposite.', 'No.', null, 'Ratio is 8.'] }
    ],
    L: { scenario: 'A teammate’s weather station reads its sensor “roughly every second” using delay(), and the timestamps drift by minutes per day.', model: '<p>“delay() only waits; it doesn’t count the time your code itself takes, so every loop adds a few milliseconds and it drifts. Let a <b>hardware timer</b> do it: at 16 MHz with prescaler <b>256</b> and a 16-bit compare value of <b>62 499</b>, the CTC interrupt fires exactly once a second. The ISR just sets a flag; the main loop sees the flag and reads the sensor. It’s exact, and the CPU can even sleep in between.”</p>', checklist: ['Why it drifts', 'Prescaler + OCR', 'Short ISR', 'Flag to main loop', 'Sleep'] },
    M: {
      myths: [['delay() is a fine way to time things.', 'It blocks and drifts.', ''], ['Bigger prescaler = better.', 'Coarser resolution; pick the smallest that fits.', ''], ['Do the work inside the ISR.', 'Keep ISRs short; set flags.', ''], ['PWM outputs a lower voltage.', 'It switches fully; the average is lower.', ''], ['Interrupts have zero latency.', 'Small, but non-zero and affected by disabled sections.', '']],
      sheet: { def: 'Timers are hardware counters with prescalers that generate overflow/compare events, interrupts and PWM.', flow: 'Clock → prescaler → TCNT → compare/overflow → flag → ISR / pin', points: ['tick = N/f.', 'CTC: f = f_clk/(N(OCR+1)).', 'ISR short; volatile data.', 'PWM duty = (OCR+1)/(TOP+1).', 'Watchdog resets hangs.'], keywords: ['prescaler', 'CTC', 'ISR', 'PWM', 'watchdog'], formula: 'OCR = f_clk/(N·f) − 1' }
    }
  });
})();
