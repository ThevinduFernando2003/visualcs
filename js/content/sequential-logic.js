/* VisualCS content — Latches, Flip-Flops & Counters (sections A–M). Simulation: js/viz/sequential-logic.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  /* ---- Shared waveform engine. Time unit = quarter clock period; clock rises at t = 2, 6, 10, … ---- */
  const clockWave = T => Array.from({ length: T }, (_, t) => (t % 4 >= 2 ? 1 : 0));
  const rising = (clk, t) => t > 0 && clk[t] === 1 && clk[t - 1] === 0;
  function dLatch(D, clk) { const Q = []; for (let t = 0; t < D.length; t++) Q.push(clk[t] ? D[t] : t ? Q[t - 1] : 0); return Q; }
  function dFlipFlop(D, clk) { const Q = []; for (let t = 0; t < D.length; t++) Q.push(rising(clk, t) ? D[t - 1] : t ? Q[t - 1] : 0); return Q; }
  function counter(clk, bits) {
    const n = []; let c = 0;
    for (let t = 0; t < clk.length; t++) { if (rising(clk, t)) c = (c + 1) % (1 << bits); n.push(c); }
    return { count: n, Q: Array.from({ length: bits }, (_, b) => n.map(v => (v >> b) & 1)) };
  }
  // D changes twice while the clock is high (the latch follows, the flip-flop ignores it) and never at an edge.
  const defaultD = [0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0];
  VCS.seq = { clockWave, rising, dLatch, dFlipFlop, counter, defaultD };

  VCS.defineTopic('sequential-logic', {
    tagline: 'Feed a gate’s output back into its input and it <b>remembers</b>. Add a clock edge and you get registers, counters and every state machine in a computer.',
    A: {
      what: 'Sequential circuits have outputs that depend on present inputs and on stored state. The storage elements are latches (level-sensitive) and flip-flops (edge-triggered). Groups of flip-flops form registers; adding next-state logic gives counters and finite state machines, all synchronised by a clock.',
      why: 'Without memory a computer could not hold a program counter, register values or any intermediate result. Clocked flip-flops make large digital systems predictable: everything changes only at the clock edge.',
      problem: 'Remembering a bit reliably and updating many bits at exactly the same instant.',
      where: 'Registers and the program counter in a CPU, pipeline registers, counters and timers, clock dividers on FPGA boards, debouncers, traffic-light and vending-machine controllers.',
      happens: 'Between edges, combinational logic computes the next state; at the rising clock edge every flip-flop samples its D input simultaneously and holds it until the next edge.',
      model: '<b>A camera vs a mirror:</b> a latch is a mirror — while the shutter (enable) is open it shows everything that happens. A flip-flop is a camera — it captures one instant, at the click (the clock edge).',
      outcomes: ['Explain how cross-coupled gates store a bit (SR latch) and the forbidden state.', 'Distinguish level-sensitive latches from edge-triggered flip-flops on a timing diagram.', 'Build registers and binary counters from D flip-flops.', 'Design a clock divider and compute counter width.', 'Explain setup/hold time, metastability and the maximum clock frequency.']
    },
    B: {
      title: 'Photographs, not live video',
      story: 'A sports judge watching live video (a latch) might record a runner’s position at any moment while the camera is on, and the recorded value keeps changing. A photo-finish camera (a flip-flop) takes exactly one picture when the starter’s pistol fires (the clock edge). Everyone in the stadium agrees on the photo, so decisions are consistent.',
      life: [['📹', 'Live video while recording', 'Latch: transparent while enable = 1.'], ['📸', 'Photo at the pistol', 'Flip-flop: samples at the clock edge.'], ['🔫', 'Starter pistol', 'Clock.'], ['🗂️', 'Album of photos', 'Register (many flip-flops).'], ['🔢', 'Lap counter', 'Counter.']],
      tech: [['🔁', 'Feedback loop', 'Two cross-coupled NOR/NAND gates.'], ['🔓', 'D latch', 'Q follows D while EN = 1.'], ['⏫', 'D flip-flop', 'Q ← D at the rising edge only.'], ['📦', 'Register', 'n flip-flops sharing a clock.'], ['🧮', 'Counter', 'Register + adder (+1) feeding back.']],
      map: [['Pistol fires', 'Rising clock edge', 'Flip-flops update simultaneously.'], ['Runner moves after the photo', 'D changes after the edge', 'Has no effect until the next edge.'], ['Blurred photo', 'Metastability', 'D changed too close to the edge (setup/hold violation).']],
      reality: 'FPGAs contain hundreds of thousands of D flip-flops; synthesis tools warn about latches because unintended latches (from incomplete if statements in VHDL) cause timing bugs.'
    },
    C: {
      intro: 'The synchronous design pattern every digital system follows: combinational next-state logic between banks of edge-triggered flip-flops.',
      math: `<div class="formula">SR latch (NOR): Q⁺ = S + R′Q (S = R = 1 forbidden)&nbsp;&nbsp; D latch: Q = D when EN = 1&nbsp;&nbsp; D flip-flop: Q⁺ = D at ↑clk&nbsp;&nbsp; T flip-flop: Q⁺ = T ⊕ Q</div>
        <div class="formula" style="font-size:1.05rem">T<sub>clk</sub> ≥ t<sub>clk→Q</sub> + t<sub>logic</sub> + t<sub>setup</sub> &nbsp;&nbsp; f<sub>out</sub> of a toggle at count N: f<sub>in</sub> / (2N) &nbsp;&nbsp; n-bit counter: 2ⁿ states</div>`,
      diagram: {
        w: 1100, h: 240, title: 'Synchronous sequential circuit', desc: 'Inputs and current state feed combinational next-state logic, whose output goes to the D inputs of a register of flip-flops. On each rising clock edge the register stores the next state, which feeds back. Output logic computes outputs from state.',
        nodes: [['in', 20, 90, 130, 70, 'Inputs', '', 'slate'], ['ns', 200, 80, 200, 90, 'Next-state logic', 'combinational', 'amber'], ['reg', 460, 70, 200, 110, 'State register', 'D flip-flops', 'purple'], ['out', 730, 80, 180, 90, 'Output logic', 'Moore / Mealy', 'green'], ['o', 960, 90, 120, 70, 'Outputs', '', 'slate'], ['clk', 460, 200, 200, 36, 'Clock ↑', 'all flip-flops together', 'red']],
        edges: [['in', 'ns', ''], ['ns', 'reg', 'D'], ['reg', 'out', 'Q'], ['out', 'o', ''], ['reg', 'ns', 'state', { via: [[690, 30], [300, 30]] }], ['clk', 'reg', '']]
      },
      legend: [['purple', 'Memory (updates only at the edge)'], ['amber', 'Settles between edges']]
    },
    D: {
      intro: 'A timing diagram drawn one half-clock at a time. In <b>Latch vs flip-flop</b> mode, click the D row to change the input and watch the latch follow D while the clock is high, while the flip-flop changes only at ↑ edges. Switch to <b>3-bit counter</b> to see each bit divide the clock by two.',
      whatif: 'Make D change only while the clock is low: the latch and flip-flop outputs become identical. Make D pulse while the clock is high: only the latch sees the glitch.',
      reality: 'The “slow clock” in an FPGA lab is exactly the counter here: the board’s 100 MHz clock drives a counter and one bit toggles slowly enough for your eyes to see an LED blink.'
    },
    E: [
      ['Clock', 'A periodic square wave distributes timing to every storage element.', 'Gives the system a single notion of “now”.', 'Oscillator / clock tree', 'Crystal', 'Rising and falling edges', 'Drives storage.'],
      ['Latch (level-sensitive)', 'While EN/CLK = 1 the output follows D; when EN = 0 it holds.', 'Simplest memory; built from a gated SR latch.', 'D latch', 'D, EN', 'Q', 'Problem: transparent window.'],
      ['Flip-flop (edge-triggered)', 'Master–slave pair of latches: Q takes D’s value only at the rising edge.', 'Changes happen at one instant, preventing races through feedback.', 'D flip-flop', 'D, ↑CLK', 'Q (held for a full period)', 'Group into registers.'],
      ['Registers and counters', 'n flip-flops form a register; feeding Q + 1 back to D makes a counter.', 'Holds words; counts events or time.', 'Register + adder', 'Clock', 'Count sequence', 'Use as divider.'],
      ['Clock division', 'Bit k of a counter toggles at f/2ᵏ⁺¹; compare to N for arbitrary division.', 'Generates slower clocks/enables.', 'Counter + comparator', 'Fast clock', 'Slow clock / tick', 'Drive visible events.'],
      ['Finite state machine', 'State register + next-state logic + output logic (Moore/Mealy).', 'Any sequential behaviour: controllers, protocols.', 'FSM', 'Inputs, state', 'Outputs, next state', 'Processor control unit.']
    ],
    F: [
      { term: 'SR latch', alias: ['set reset latch', 'cross-coupled'], def: 'Two cross-coupled NOR (or NAND) gates storing one bit, with set and reset inputs.', purpose: 'The basic memory cell.', how: 'S = 1 sets Q = 1; R = 1 resets; S = R = 0 holds; S = R = 1 is forbidden (NOR).', example: 'Switch debouncing.', related: 'D latch', deep: '<p>Releasing S = R = 1 simultaneously leads to an unpredictable state — which is why the D latch forces R = S′.</p>' },
      { term: 'D latch', alias: ['transparent latch', 'gated latch'], def: 'Stores D while enable is high (transparent) and holds when enable is low.', purpose: 'Removes the forbidden SR state.', how: 'S = D·EN, R = D′·EN into an SR latch.', example: 'Glitches on D while EN = 1 pass straight to Q.', related: 'D flip-flop', deep: '<p>Latches are used deliberately in some high-performance designs (time borrowing) but are usually avoided in FPGA designs.</p>' },
      { term: 'D flip-flop', alias: ['edge-triggered', 'dff', 'master-slave'], def: 'Captures D at the active clock edge and holds it until the next edge.', purpose: 'Synchronous, race-free state updates.', how: 'Master latch open while CLK = 0, slave open while CLK = 1 → net effect: sample at ↑.', example: 'Program counter bits.', related: 'Register', deep: '<p>Asynchronous clear/reset forces Q = 0 immediately; synchronous reset waits for the edge.</p>' },
      { term: 'Setup and hold time', alias: ['setup time', 'hold time', 'metastability'], def: 'D must be stable for t_setup before and t_hold after the clock edge.', purpose: 'Guarantees the flip-flop captures a clean value.', how: 'Violations can cause metastability: Q hovers between 0 and 1 for an unpredictable time.', example: 'Asynchronous button inputs need a 2-flip-flop synchroniser.', related: 'Maximum clock frequency', deep: '<p>Static timing analysis checks every path: T_clk ≥ t_clk→Q + t_logic + t_setup.</p>' },
      { term: 'Register', alias: ['register bank', 'register file'], def: 'A group of flip-flops sharing a clock (and usually an enable) storing a multi-bit word.', purpose: 'Holds operands, addresses and state.', how: 'Load enable selects whether D comes from new data or Q (hold).', example: 'The nanoprocessor’s 8 × 4-bit register bank.', related: 'Decoder', deep: '<p>A decoder drives the enables so only one register loads per instruction.</p>' },
      { term: 'Counter', alias: ['binary counter', 'ripple counter', 'synchronous counter'], def: 'A register that steps through a sequence of states on each clock edge.', purpose: 'Counting events, timing, addressing.', how: 'Synchronous: next = Q + 1 via an adder; ripple: each T flip-flop clocks the next.', example: '3-bit counter: 000 → 001 → … → 111 → 000.', related: 'Clock divider', deep: '<p>Ripple counters are smaller but their bits change at different times (skew), so synchronous counters are preferred.</p>' },
      { term: 'Clock divider', alias: ['slow clock', 'prescaler'], def: 'A counter that produces a slower periodic signal from a fast clock.', purpose: 'Visible blinking, baud rates, timers.', how: 'Toggle an output every N input cycles → f_out = f_in / 2N.', example: '100 MHz / (2 × 50,000,000) = 1 Hz.', related: 'Counter', deep: '<p>In FPGAs it is better practice to generate a one-cycle <i>enable tick</i> than a new clock, to keep one clock domain.</p>' },
      { term: 'Finite state machine', alias: ['fsm', 'moore', 'mealy'], def: 'A sequential circuit defined by states, transitions and outputs.', purpose: 'Implements any controller.', how: 'Moore: outputs depend on state only; Mealy: on state and inputs.', example: 'Traffic-light controller; processor control unit.', related: 'State diagram', deep: '<p>Design: state diagram → state table → state encoding → next-state and output logic (K-maps) → flip-flops.</p>' }
    ],
    G: function () {
      const S = VCS.seq, T = 32, clk = S.clockWave(T), D = S.defaultD, L = S.dLatch(D, clk), F = S.dFlipFlop(D, clk);
      const edges = []; for (let t = 1; t < T; t++) if (S.rising(clk, t)) edges.push(t);
      const f = 100e6, target = 1, N = f / (2 * target), bits = Math.ceil(Math.log2(N));
      return {
        intro: 'Part 1: the same D signal drives a D latch and a D flip-flop (clock period = 4 time units, rising edges at t = 2, 6, 10, …). Part 2: a 1 Hz slow clock from a 100 MHz board clock.',
        steps: [
          ['Signals (t = 0 … 31)', `<div class="calc">CLK  ${clk.join('')}\nD    ${D.join('')}\nQlat ${L.join('')}\nQff  ${F.join('')}</div>`],
          ['Flip-flop: sample D just before each rising edge', `<div class="calc">${edges.map(t => `t=${String(t).padStart(2)}: D=${D[t - 1]} → Q=${F[t]}`).join('\n')}</div>`],
          ['Where they differ', `<div class="calc">${(() => { const d = []; for (let t = 0; t < T; t++) if (L[t] !== F[t]) d.push(t); return 'Latch ≠ flip-flop at t = ' + d.join(', ') + '\n(D changed while CLK was high: the latch followed it immediately)'; })()}</div>`],
          ['Slow-clock counter size', `<div class="calc">Toggle every N cycles: N = f_in / (2·f_out) = ${f.toExponential(0)} / (2 × ${target}) = ${N.toLocaleString('en')}\nBits needed: ⌈log₂ ${N.toLocaleString('en')}⌉ = <span class="hl">${bits}</span> (2^${bits} = ${(2 ** bits).toLocaleString('en')})</div>`]
        ],
        result: `<p>The flip-flop output changed ${(() => { let c = 0; for (let t = 1; t < T; t++) if (F[t] !== F[t - 1]) c++; return c; })()} times, always exactly at a rising edge; the latch output changed ${(() => { let c = 0; for (let t = 1; t < T; t++) if (L[t] !== L[t - 1]) c++; return c; })()} times, some of them mid-cycle while the clock was high. A ${bits}-bit counter comparing against ${N.toLocaleString('en')} turns 100 MHz into a 1 Hz blink.</p>`,
        interpret: 'Edge triggering is what makes synchronous systems predictable: within one period, D may wobble freely as long as it settles before the setup window.',
        tryit: ['What frequency does bit 2 (the third bit) of a free-running counter on a 100 MHz clock have?', '<p>Each bit halves the frequency: bit 0 = 50 MHz, bit 1 = 25 MHz, <b>bit 2 = 12.5 MHz</b>.</p>']
      };
    },
    H: {
      tables: [{ title: 'Latch vs flip-flop', head: ['Aspect', 'Latch', 'Flip-flop'], rows: [['Triggered by', 'Level (EN = 1)', 'Edge (↑ or ↓)'], ['Transparent?', 'Yes, while enabled', 'Never'], ['Glitches on D', 'Pass through', 'Ignored (unless at the edge)'], ['Size', 'Smaller', '≈ 2 latches'], ['Use', 'Special timing designs', 'Default for synchronous logic']] },
        { title: 'Combinational vs sequential', head: ['Aspect', 'Combinational', 'Sequential'], rows: [['Memory', 'None', 'State in flip-flops'], ['Output depends on', 'Present inputs', 'Present inputs + state'], ['Clock', 'Not needed', 'Usually'], ['Described by', 'Truth table', 'State diagram / table'], ['Examples', 'Adder, mux, decoder', 'Register, counter, FSM']] }],
      choose: { options: ['D flip-flop', 'D latch', 'SR latch'], questions: [['Building a synchronous register or counter?', [3, 0, 0], [0, 2, 1], 'Edge-triggered storage is the standard.'], ['Debouncing a mechanical switch with set/reset contacts?', [0, 0, 3], [2, 1, 0], 'Classic SR application.'], ['Need transparency (time borrowing) in a custom high-speed design?', [0, 3, 0], [2, 0, 1], 'Only latches are transparent.']] }
    },
    I: {
      adv: [['Memory', 'Stores state and data.'], ['Synchronous predictability', 'All updates at clock edges.'], ['Composable', 'Registers + logic build any machine.'], ['Timing analysis', 'Clocked paths can be checked automatically.']],
      dis: [['Clock overhead', 'Clock tree power and skew.'], ['Speed limited by slowest path', 'One long path caps f_max.'], ['Metastability', 'Asynchronous inputs need synchronisers.'], ['Latches are risky', 'Unintended latches break timing.']],
      lim: [['Setup/hold windows', 'Inputs must be stable near edges.'], ['Clock domain crossing', 'Needs FIFOs or synchronisers.'], ['Power', 'Every clock edge toggles capacitance.']],
      apps: [['CPU registers & PC', 'State of the processor.'], ['Counters/timers', 'Delays, PWM, baud rates.'], ['Slow clocks on FPGA boards', 'Visible blinking.'], ['Controllers', 'Traffic lights, vending machines.'], ['Pipelines', 'Registers between stages.']]
    },
    J: {
      defs: [['Sequential circuit', `Output depends on ${kw('present inputs and stored state')}.`], ['Flip-flop', `A ${kw('edge-triggered')} 1-bit memory that samples D at the ${kw('clock edge')}.`], ['Setup time', `Minimum time D must be ${kw('stable before')} the clock edge.`]],
      two: [['Difference between a latch and a flip-flop?', `<p>Latch is ${kw('level-sensitive')} (transparent while enabled); flip-flop is ${kw('edge-triggered')}.</p>`], ['Why is S = R = 1 forbidden in a NOR SR latch?', '<p>Both outputs become 0 (Q = Q′ contradiction) and releasing both causes an <mark class="kw">unpredictable</mark> final state.</p>'], ['What limits the maximum clock frequency?', '<p><mark class="kw">T ≥ t_clk→Q + t_logic + t_setup</mark> of the slowest path.</p>']],
      five: [['Draw the timing diagram of a D latch and a D flip-flop for a given D and clock and explain the difference.', '<p>Use Section G’s waveform: latch follows D while CLK = 1; flip-flop updates only at ↑. Mark the times where they differ.</p>'], ['Design a counter-based clock divider producing 1 Hz from 100 MHz.', '<p>Toggle every 50,000,000 cycles → 26-bit counter, comparator, T flip-flop (Section G).</p>']],
      ten: [['Explain sequential logic from the SR latch to finite state machines, including timing constraints and a counter design.', '<p>SR latch (feedback) → D latch → master–slave D flip-flop → timing diagram → registers → synchronous counter (next = Q + 1) and clock divider → FSM structure (Moore/Mealy) → setup/hold, metastability, f_max → conclusion.</p>']],
      numerical: [['A path has t_clk→Q = 1 ns, logic = 6 ns, setup = 0.5 ns. Maximum clock frequency?', '<div class="calc">T_min = 1 + 6 + 0.5 = 7.5 ns → f_max = 1/7.5 ns ≈ <span class="hl">133 MHz</span></div>'], ['How many flip-flops does a mod-10 counter need?', '<div class="calc">⌈log₂ 10⌉ = <span class="hl">4</span></div>']],
      marks: '<ul class="mb-0"><li>Correct definitions: 2.</li><li>Circuit/structure: 3.</li><li>Timing diagram: 3.</li><li>Timing constraints/applications: 2.</li></ul>',
      keywords: ['latch', 'flip-flop', 'edge-triggered', 'level-sensitive', 'clock', 'register', 'counter', 'setup time', 'hold time', 'metastability', 'finite state machine']
    },
    K: [
      { t: 'mcq', q: 'A D flip-flop (positive-edge) changes its output…', o: ['Whenever D changes', 'While the clock is high', 'Only at the rising clock edge', 'Only at reset'], a: 2, why: 'Edge-triggered: samples D at ↑.', no: ['That is a wire.', 'That is a latch.', null, 'Reset is separate.'] },
      { t: 'tf', q: 'True or false: a D latch passes glitches on D to Q while it is enabled.', a: true, why: 'True — it is transparent while EN = 1.' },
      { t: 'num', q: 'How many states does a 5-bit binary counter have?', a: 32, tol: 0, why: '2⁵ = 32.' },
      { t: 'fill', q: 'The minimum time D must be stable before the clock edge is the ____ time.', a: ['setup'], why: 'Setup time; hold time is after the edge.' },
      { t: 'scn', q: 'An LED on a 100 MHz FPGA board appears always on when driven by bit 0 of a counter. Why?', o: ['The LED is broken', 'Bit 0 toggles at 50 MHz — far too fast to see', 'Counters cannot drive LEDs', 'The clock is stopped'], a: 1, why: 'Use a high bit or a divider to slow it down.', no: ['Unlikely.', null, 'They can.', 'Then it would not change at all.'] },
      { t: 'num', q: 'Frequency of bit 3 of a counter clocked at 16 MHz (in MHz)?', a: 1, tol: 0, why: '16 / 2⁴ = 1 MHz.' },
      { t: 'mcq', q: 'Which input combination is forbidden for a NOR SR latch?', o: ['S=0, R=0', 'S=1, R=0', 'S=0, R=1', 'S=1, R=1'], a: 3, why: 'Both outputs forced 0; release is unpredictable.', no: ['Hold.', 'Set.', 'Reset.', null] },
      { t: 'order', q: 'Order events in one clock cycle of a synchronous circuit.', o: ['Rising edge: flip-flops capture D', 'Q outputs change after t_clk→Q', 'Combinational logic settles', 'D stable before setup window of next edge'], why: 'Edge → clk-to-Q → logic → setup.' },
      { t: 'match', q: 'Match element to behaviour.', o: [['SR latch', 'Set/reset with feedback'], ['D latch', 'Transparent while enabled'], ['D flip-flop', 'Samples at clock edge'], ['T flip-flop', 'Toggles when T = 1']], why: 'Storage element family.' },
      { t: 'mcq', q: 'Moore machine outputs depend on…', o: ['Inputs only', 'State only', 'State and inputs', 'Clock only'], a: 1, why: 'Mealy uses state and inputs.', no: ['That is combinational.', null, 'That is Mealy.', 'No.'] },
      { t: 'tf', q: 'True or false: a ripple counter’s bits all change at exactly the same time.', a: false, why: 'False — each stage clocks the next, so changes ripple with delay.' }
    ],
    L: { scenario: 'Your lab partner asks why the VHDL tool warns “latch inferred” and why everyone uses flip-flops.', model: '<p>“A latch is transparent: while its enable is high, whatever happens on D — including glitches — shows up on Q, and if that Q feeds back through logic it can race around the loop. A flip-flop only takes a <b>snapshot at the clock edge</b>, so all the registers in the design update together and in between the combinational logic can settle. The tool warns because an if-statement without an else makes it keep the old value without a clock — that’s a latch. Use a clocked process so you get flip-flops, and make sure your logic settles within one clock period, including setup time.”</p>', checklist: ['Transparency vs edge', 'Glitches/races', 'Simultaneous update', 'Inferred latch cause', 'Clock period and setup time'] },
    M: {
      myths: [['Latches and flip-flops are the same.', 'Level vs edge triggered.', ''], ['Faster clocks are always possible.', 'f_max is set by the slowest path + setup.', ''], ['A counter needs special hardware.', 'Register + adder (+1).', ''], ['Asynchronous inputs can go straight to flip-flops.', 'Use synchronisers to avoid metastability.', ''], ['Each bit of a counter has the same frequency.', 'Bit k toggles at f/2ᵏ⁺¹.', '']],
      sheet: { def: 'Circuits with memory: latches (level) and flip-flops (edge) store state; registers, counters and FSMs update at clock edges.', flow: 'inputs + state → next-state logic → D → ↑clk → Q (state) → output logic', points: ['SR: S = R = 1 forbidden (NOR).', 'D latch transparent while EN = 1.', 'D flip-flop: Q⁺ = D at ↑.', 'Counter bit k = f/2ᵏ⁺¹; divider N = f_in/(2 f_out).', 'T ≥ t_clk→Q + t_logic + t_setup.'], keywords: ['latch', 'flip-flop', 'clock edge', 'counter', 'setup time'], formula: 'f_max = 1 / (t_clk→Q + t_logic + t_setup)' }
    }
  });
})();
