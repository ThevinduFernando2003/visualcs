/* VisualCS content — the computer side of interaction and performance models: input devices (text entry, pointing — direct vs indirect), output devices, Fitts' law (index of difficulty, movement time, throughput, edge targets), and the Keystroke-Level Model of GOMS with Raskin's rules for placing mental operators (sections A–M). Simulation: js/viz/fitts-law-klm.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  /** Fitts' law (Shannon formulation): ID = log2(D/W + 1) bits; MT = a + b·ID. Defaults a = 50 ms, b = 150 ms/bit. */
  const ID = (D, W) => Math.log2(D / W + 1);
  const MT = (D, W, a = 50, b = 150) => a + b * ID(D, W);
  /** Throughput in bits per second = ID / MT. */
  const throughput = (D, W, a = 50, b = 150) => ID(D, W) / (MT(D, W, a, b) / 1000);
  /** Least-squares fit of MT = a + b·ID from (ID, MT) observations. */
  function fit(obs) { const n = obs.length, mx = obs.reduce((s, o) => s + o[0], 0) / n, my = obs.reduce((s, o) => s + o[1], 0) / n; const b = obs.reduce((s, o) => s + (o[0] - mx) * (o[1] - my), 0) / obs.reduce((s, o) => s + (o[0] - mx) ** 2, 0); return { a: my - b * mx, b }; }
  /* A pointing experiment: (D, W) pairs and measured times in ms. */
  const TRIALS = [[64, 32, 300], [128, 32, 410], [256, 32, 530], [256, 16, 640], [512, 16, 790], [512, 8, 880], [1024, 8, 1010], [1024, 4, 1170]];
  /* KLM operator times in seconds (Card, Moran & Newell; Dix Table 12.1). */
  const OPS = { K: 0.28, B: 0.1, P: 1.1, H: 0.4, M: 1.35 };
  const OP_NAME = { K: 'keystroke (average typist)', B: 'mouse button press or release', P: 'point with mouse', H: 'home hands between keyboard and mouse', M: 'mental preparation' };
  /** Parse a KLM string like "H M P BB K8": a letter optionally followed by a repeat count. */
  function parse(seq) { return seq.trim().split(/\s+/).flatMap(tok => { const m = tok.match(/^([KBPHM]+?)(\d*)$/); if (!m) return []; const rep = m[2] ? +m[2] : 1, letters = m[1].split(''); return Array.from({ length: rep }, () => letters).flat(); }); }
  /** Total predicted time and operator counts. */
  function klm(seq, R = 0) { const ops = parse(seq), counts = {}; ops.forEach(o => { counts[o] = (counts[o] || 0) + 1; }); const t = ops.reduce((s, o) => s + OPS[o], 0) + R; return { ops, counts, t: +t.toFixed(4) }; }
  /* Rename a file with a 8-letter name: two methods. */
  const METHODS = [['Mouse: right-click → Rename', 'H M P BB M P BB H K8 K', 'Home to mouse, think, point at the file, click, think, point at “Rename”, click, home to keyboard, type 8 letters, press Enter.'], ['Keyboard: select, F2', 'M K K8 K', 'Think, press F2, type 8 letters, press Enter (file already selected).'], ['Mouse + double-click name', 'H M P BB BB H K8 K', 'Point at the name, click, click again to edit, type, Enter.']];
  /* Common text-entry rates (words per minute). */
  const TEXT = [['Handwriting', 25], ['Phone thumb typing', 36], ['Average QWERTY typist', 40], ['Skilled touch typist', 70], ['Stenotype (chord keyboard)', 200]];
  VCS.fitts = { ID, MT, throughput, fit, TRIALS, OPS, OP_NAME, parse, klm, METHODS, TEXT };

  VCS.defineTopic('fitts-law-klm', {
    tagline: 'Pointing time grows with the <b>index of difficulty</b> log₂(D/W + 1): make targets big and close (or put them on the screen edge, where width is effectively infinite). For whole tasks, the <b>Keystroke-Level Model</b> adds up K, P, B, H and M operators — and shows why a keyboard shortcut beats a right-click menu.',
    A: {
      what: 'The computer side of interaction is its devices. Text entry: the QWERTY keyboard (designed to stop mechanical typewriter jams; Dvorak and alphabetic layouts are barely faster once QWERTY is learned), chord keyboards (several keys at once — very fast, hard to learn), phone keypads with predictive text (T9), handwriting recognition and speech recognition. Positioning and pointing: the mouse (indirect — hand movement on the desk maps to the cursor, with control–display gain), touchpad, trackball, joystick (isometric or isotonic), touchscreen (direct — finger on the target, but fat-finger and arm-fatigue problems), stylus, eye-gaze and gesture. Output: screens (resolution, aspect ratio, colour depth, refresh, LCD/OLED), large and situated displays, digital paper, VR/AR, audio and haptics; physical controls and sensors. Each device changes the speed and accuracy of interaction, which performance models predict. Fitts’ law (1954) models the time to move to a target: MT = a + b·log₂(D/W + 1) (the Shannon formulation used in HCI; Dix writes log₂(D/S + 1)), where D is the distance to the target centre, W its width along the direction of motion, and a and b are constants fitted from experiments for a device and user. The logarithm is the index of difficulty ID in bits; 1/b (or ID/MT) is the throughput in bits per second, used to compare devices (ISO 9241-9). Consequences: make important targets large and close; doubling the width cuts ID by about one bit; targets on a screen edge or corner have effectively infinite width because the cursor stops there (the macOS menu bar, the Windows Start button); pie menus put every item at the same short distance; pop-up menus appear at the cursor (D ≈ 0). Fitts’ law covers rapid aimed movements, not steering through tunnels (steering law) or searching. GOMS (Card, Moran and Newell) describes a task as Goals, Operators, Methods and Selection rules. Its simplest member, the Keystroke-Level Model (KLM), predicts the time an expert takes to perform a known, error-free method by summing operator times: K keystroke (≈ 0.28 s for an average typist, 0.12 s for a good one, 1.2 s for a novice), B mouse button press or release (0.1 s; a click BB = 0.2 s), P pointing with the mouse (≈ 1.1 s average — or a Fitts’ law estimate), H homing the hands between keyboard and mouse (0.4 s), D drawing, M mental preparation (1.35 s) and R system response time. Mental operators are placed with heuristic rules (Raskin): put M before every K and P, then remove those that are part of a cognitive unit (typing a known word, pointing then clicking). KLM is quick and cheap, compares methods before anything is built, and is accurate to about 20% for experts — but it ignores errors, learning, fatigue, the choice of method and parallel activity. Text-entry speed is measured in words per minute (a word = 5 characters): handwriting ≈ 25, thumb typing ≈ 36, average typist ≈ 40, touch typist 70+, stenotype 200+.',
      why: 'Fitts’ law and KLM turn arguments about “faster” into numbers before any user test: they explain big buttons on touchscreens, corners in operating systems, keyboard shortcuts for experts, and why moving between mouse and keyboard is costly. Exams ask you to compute ID and MT, compare designs with KLM and discuss device trade-offs.',
      problem: 'Predict how long pointing and complete tasks will take, and compare designs and devices without building them.',
      where: 'Button and menu sizing, mobile UIs, OS design (screen edges), keyboard-shortcut design, device evaluation (ISO 9241-9), call-centre and data-entry tasks.',
      happens: 'Measure or look up a and b → compute ID for each target → MT = a + b·ID; for tasks, write the method as KLM operators, insert M by the rules, sum the times and compare methods.',
      model: '<b>Throwing a ball into a bin:</b> a big bin close to you is easy (low ID); a cup across the room needs a slow, careful throw (high ID). Halving the distance or doubling the bin’s width makes it one “bit” easier. KLM is like timing a recipe step by step: chop (K), reach for the pan (H), think about the next step (M), and add the times.',
      outcomes: ['Describe text-entry, pointing and output devices with their trade-offs.', 'Compute Fitts’ index of difficulty, movement time and throughput.', 'Explain edge targets, pie menus and pop-up menus with Fitts’ law.', 'Model a task with KLM operators and place mental operators.', 'Compare methods with KLM and state its limitations.']
    },
    B: {
      title: 'Renaming a file, two ways',
      story: 'A designer argues that right-click → Rename is “intuitive” and enough. KLM disagrees. The mouse method is H M P BB M P BB H K8 K: home to the mouse (0.4), think (1.35), point at the file (1.1), click (0.2), think (1.35), point at Rename (1.1), click (0.2), home back (0.4), type 8 letters (2.24) and Enter (0.28) — 8.62 s. The keyboard method (file already selected) is M K K8 K: 1.35 + 0.28 + 2.24 + 0.28 = 4.15 s, under half the time. For the menu itself, Fitts’ law says the Rename item, 300 px away and 20 px tall, has ID = log₂(16) = 4 bits and takes 50 + 150·4 = 650 ms; doubling its height to 40 px makes ID 3.09 bits and 513 ms. Moving the most common command to the screen edge, where its effective width is huge, makes it faster still. The conclusion: keep the menu for novices, add the F2 shortcut for experts, and make menu items taller on touchscreens.',
      life: [['🗑️', 'Ball into a bin', 'Distance and width.'], ['🧭', 'Menu bar at the top edge', 'Infinite-width target.'], ['🥧', 'Pie menus', 'Equal short distances.'], ['⌨️', 'Ctrl+C vs Edit → Copy', 'KLM.'], ['🍳', 'Timing a recipe', 'Summing operators.']],
      tech: [['ID', 'log₂(D/W + 1) bits', ''], ['MT', 'a + b·ID', ''], ['Throughput', 'ID/MT bits/s', ''], ['KLM', 'K, B, P, H, M, R', ''], ['M rules', 'Before K and P, minus cognitive units', '']],
      map: [['Distance to bin', 'D', ''], ['Bin width', 'W', ''], ['Recipe steps', 'Operators', ''], ['Thinking pause', 'M = 1.35 s', '']],
      reality: 'Operating systems put menus and buttons on screen edges and corners because Fitts’ law makes them the fastest targets to hit.'
    },
    C: {
      intro: 'Pointing obeys a logarithm; tasks are sums.',
      math: `<div class="formula">ID = log₂(D/W + 1) bits &nbsp;&nbsp; MT = a + b·ID &nbsp;&nbsp; throughput = ID / MT</div>
        <div class="formula" style="font-size:1rem">KLM: T = n<sub>K</sub>·0.28 + n<sub>B</sub>·0.1 + n<sub>P</sub>·1.1 + n<sub>H</sub>·0.4 + n<sub>M</sub>·1.35 + R (seconds)</div>`,
      diagram: {
        w: 1100, h: 200, title: 'From devices to predicted task time', desc: 'Devices set the constants; Fitts’ law predicts pointing; KLM sums operators into task time and compares methods.',
        nodes: [['dev', 10, 70, 170, 60, 'Devices', 'keyboard, mouse, touch', 'slate'], ['f', 230, 10, 200, 56, 'Fitts’ law', 'MT = a + b·ID', 'blue'], ['k', 230, 130, 200, 56, 'Keystroke rate', 'K by skill', 'amber'], ['klm', 490, 70, 230, 60, 'KLM method', 'H M P BB K…', 'purple'], ['cmp', 780, 70, 160, 60, 'Compare', 'menu vs shortcut', 'green'], ['lim', 980, 70, 110, 60, 'Limits', 'experts only', 'red']],
        edges: [['dev', 'f', ''], ['dev', 'k', ''], ['f', 'klm', 'P'], ['k', 'klm', 'K'], ['klm', 'cmp', ''], ['cmp', 'lim', '']]
      },
      legend: [['blue', 'Pointing'], ['amber', 'Typing'], ['purple', 'Task model'], ['green', 'Decision'], ['red', 'Caveats']]
    },
    D: {
      intro: 'Change a target’s distance and width and watch the index of difficulty and movement time; fit a and b from an experiment; see an edge target; then build KLM timelines for three ways of renaming a file.',
      whatif: 'Double the width: ID drops by about one bit. Swap mouse methods for the keyboard: the H and P operators disappear.',
      reality: 'a = 50 ms and b = 150 ms/bit are illustrative; KLM times are Card, Moran and Newell’s published values.'
    },
    E: [
      ['Input devices', 'Text entry and pointing.', 'Know the hardware.', 'Direct vs indirect', 'Device', 'Interaction', 'Output.'],
      ['Output devices', 'Screens, audio, haptics, VR.', 'Present information.', 'Resolution, refresh', 'Display', 'Percept', 'Fitts.'],
      ['Fitts’ law', 'Pointing time from D and W.', 'Size and place targets.', 'ID in bits', 'D, W', 'MT', 'Throughput.'],
      ['Throughput and fitting', 'Compare devices.', 'Evaluate hardware.', 'Regression of MT on ID', 'Trials', 'a, b', 'KLM.'],
      ['KLM operators', 'K, B, P, H, M, R.', 'Model a method.', 'Raskin’s M rules', 'Method', 'Operator list', 'Compare.'],
      ['Compare and caveat', 'Choose the faster method.', 'Design decisions.', '±20% for experts', 'Times', 'Decision', 'Done.']
    ],
    F: [
      { term: 'Input devices', alias: ['input device', 'keyboard', 'qwerty', 'dvorak', 'chord keyboard', 'mouse', 'touchscreen', 'touchpad', 'trackball', 'joystick', 'stylus', 'eye gaze', 'direct pointing', 'indirect pointing', 'text entry'], def: 'Devices for text entry and pointing.', purpose: 'Match device to task and context.', how: 'Direct (touch, stylus) vs indirect (mouse, touchpad) pointing.', example: 'Fat-finger problem on touchscreens.', related: 'Fitts’ law', deep: '<p>Isometric joysticks sense force; isotonic ones sense movement.</p>' },
      { term: 'Output devices', alias: ['output device', 'display', 'screen', 'resolution', 'refresh rate', 'digital paper', 'virtual reality', 'haptic', 'audio output'], def: 'Screens, paper, audio, haptics, VR and AR.', purpose: 'Present information.', how: 'Resolution, size, refresh and colour depth matter.', example: 'Large situated displays.', related: 'Universal design', deep: '<p>Multimodal output supports users with sensory impairments.</p>' },
      { term: 'Fitts’ law', alias: ['fitts', "fitts' law", 'fitts law', 'index of difficulty', 'movement time', 'pointing time', 'target size', 'edge target'], def: 'MT = a + b·log₂(D/W + 1).', purpose: 'Predict pointing time and size targets.', how: 'Large, close targets; edges have infinite width.', example: '300 px, 20 px → 4 bits, 650 ms.', related: 'Steering law', deep: '<p>The Shannon formulation keeps ID ≥ 0 even when D &lt; W.</p>' },
      { term: 'Throughput', alias: ['throughput', 'bits per second', 'iso 9241-9', 'regression', 'fitts constants'], def: 'ID / MT in bits per second — a device-and-user performance index.', purpose: 'Compare devices.', how: 'Fit a and b by regressing MT on ID.', example: '1/b bits per second.', related: 'Experiments', deep: '<p>Effective width from the spread of endpoints corrects for accuracy.</p>' },
      { term: 'GOMS', alias: ['goms', 'goals operators methods selection', 'selection rules', 'cognitive model'], def: 'Goals, Operators, Methods and Selection rules — a task model.', purpose: 'Predict expert performance.', how: 'Decompose goals into methods of operators.', example: 'Select-word method: double-click vs drag.', related: 'KLM', deep: '<p>CMN-GOMS, NGOMSL and CPM-GOMS are richer variants.</p>' },
      { term: 'Keystroke-Level Model', alias: ['klm', 'keystroke-level model', 'keystroke level model', 'operators', 'mental operator', 'homing'], def: 'Predicts expert task time by summing operator times.', purpose: 'Compare methods cheaply.', how: 'K 0.28, B 0.1, P 1.1, H 0.4, M 1.35 s (+ R).', example: 'Rename: 8.62 s by mouse vs 4.15 s by keyboard.', related: 'GOMS', deep: '<p>Accurate to about ±20% for error-free expert use.</p>' },
      { term: 'Mental operator rules', alias: ['raskin', 'm rules', 'mental preparation', 'cognitive unit'], def: 'Heuristics for where to place M operators.', purpose: 'Make KLM consistent.', how: 'M before every K and P, then remove M within a cognitive unit (typing a word, point-then-click).', example: 'One M before typing a whole name.', related: 'KLM', deep: '<p>M also disappears when an operator is fully anticipated by the previous one.</p>' }
    ],
    G: function () {
      const F = VCS.fitts, m = F.METHODS.map(x => F.klm(x[1])), f = F.fit(F.TRIALS.map(([D, W, t]) => [F.ID(D, W), t]));
      return {
        intro: 'Renaming a file and sizing the Rename menu item.',
        steps: [
          ['Fitts: menu item 300 px away, 20 px tall', `<div class="calc">ID = log₂(300/20 + 1) = ${F.ID(300, 20).toFixed(2)} bits → MT = 50 + 150·4 = <span class="hl">${F.MT(300, 20).toFixed(0)} ms</span></div>`],
          ['Doubled height', `<div class="calc">ID = log₂(300/40 + 1) = ${F.ID(300, 40).toFixed(2)} → ${F.MT(300, 40).toFixed(0)} ms</div>`],
          ['Fit a and b', `<div class="calc">regression of 8 trials: a = ${f.a.toFixed(1)} ms, b = ${f.b.toFixed(1)} ms/bit, throughput ≈ ${(1000 / f.b).toFixed(1)} bits/s</div>`],
          ['KLM methods', `<div class="calc">${F.METHODS.map((x, k) => `${x[0]}: ${x[1]} = ${m[k].t.toFixed(2)} s`).join('\n')}</div>`],
          ['Saving', `<div class="calc">keyboard saves ${(m[0].t - m[1].t).toFixed(2)} s (${((1 - m[1].t / m[0].t) * 100).toFixed(0)}%) per rename</div>`]
        ],
        result: '<p>Keep the menu for discoverability, add F2 for experts, and make menu items taller.</p>',
        interpret: 'Homing (H) and pointing (P) dominate the mouse method; the keyboard method is mostly thinking and typing.',
        tryit: ['A 64 px button 448 px away: ID and MT?', `<div class="calc">log₂(8) = 3 bits → <span class="hl">${F.MT(448, 64)} ms</span></div>`],
        verify: { id: F.ID(300, 20), mt: F.MT(300, 20), mt2: F.MT(300, 40), a: f.a, b: f.b, t: m.map(x => x.t), mt448: F.MT(448, 64), tp: F.throughput(300, 20) }
      };
    },
    H: {
      tables: [
        { title: 'KLM operators', head: ['Op', 'Meaning', 'Time (s)'], rows: Object.keys(VCS.fitts.OPS).map(k => [k, VCS.fitts.OP_NAME[k], String(VCS.fitts.OPS[k])]) },
        { title: 'Text entry rates', head: ['Method', 'Words per minute'], rows: VCS.fitts.TEXT.map(([a, b]) => [a, String(b)]) }
      ],
      choose: { options: ['Enlarge or move target', 'Add a shortcut', 'Change device'], questions: [['Users miss a small “Close” button on a phone', [3, 0, 1], [1, 0, 0], 'Fitts: bigger W.'], ['Experts repeat a menu command hundreds of times a day', [0, 3, 0], [0, 1, 0], 'Remove H and P.'], ['Drawing precise curves with a mouse is slow', [0, 0, 3], [0, 0, 1], 'Stylus.']] }
    },
    I: {
      adv: [['Predictive', 'Before building.'], ['Cheap', 'No users needed.'], ['Quantitative', 'Compare designs.'], ['Well validated', 'Decades of studies.']],
      dis: [['Experts only', 'No learning.'], ['Error-free', 'Ignores mistakes.'], ['Constants vary', 'By device and user.']],
      lim: [['No method choice', 'Selection rules are separate.'], ['No parallelism', 'Sequential operators.'], ['Fitts for aimed moves only', 'Not search or steering.']],
      apps: [['Button sizing', ''], ['OS design', ''], ['Shortcut design', ''], ['Device benchmarks', '']]
    },
    J: {
      defs: [['Fitts’ law', `Movement time ${kw('MT = a + b·log₂(D/W + 1)')}.`], ['Index of difficulty', `${kw('log₂(D/W + 1)')} in bits.`], ['KLM', `Predicts expert task time by ${kw('summing keystroke-level operator times')}.`]],
      two: [['Why are screen edges fast targets?', `<p>The cursor stops — ${kw('effectively infinite width')}.</p>`], ['What does H model?', `<p>${kw('Homing')} hands between devices (0.4 s).</p>`], ['Direct vs indirect pointing?', `<p>${kw('Touchscreen vs mouse')}.</p>`]],
      five: [['Explain Fitts’ law and three design implications.', '<p>MT grows with log₂(D/W + 1); big targets, short distances, edges/corners, pop-up and pie menus.</p>'], ['Describe KLM and its limitations.', '<p>Operators K, B, P, H, M, R summed; experts, error-free, no learning or parallelism.</p>']],
      ten: [['Compare two interaction methods for a frequent task using KLM and Fitts’ law, and recommend a design.', '<p>Write operator sequences, place M, sum times; size targets with Fitts; recommend shortcuts plus discoverable menus.</p>']],
      numerical: [['D = 140, W = 20: ID?', '<div class="calc">log₂(8) = <span class="hl">3 bits</span></div>'], ['KLM: M P BB = ?', '<div class="calc">1.35 + 1.1 + 0.2 = <span class="hl">2.65 s</span></div>']],
      marks: '<ul class="mb-0"><li>Devices: 2.</li><li>Fitts’ law: 4.</li><li>KLM: 4.</li></ul>',
      keywords: ['input device', 'direct pointing', 'Fitts’ law', 'index of difficulty', 'movement time', 'throughput', 'edge target', 'GOMS', 'KLM', 'K', 'P', 'H', 'M', 'Raskin rules']
    },
    K: [
      { t: 'num', q: 'Fitts: D = 300 px, W = 20 px. Index of difficulty (bits)?', a: 4, tol: 0.001, why: 'log₂(16).' },
      { t: 'mcq', q: 'Which change reduces Fitts’ movement time the most?', o: ['Doubling target width', 'Changing the target colour', 'Adding a tooltip', 'Doubling the distance'], a: 0, why: 'Lowers ID by ≈ 1 bit.', no: [null, 'No effect.', 'No effect.', 'Increases MT.'] },
      { t: 'tf', q: 'True or false: KLM predicts the time for novice users including errors.', a: false, why: 'Expert, error-free only.' },
      { t: 'fill', q: 'In KLM, the operator for moving hands between keyboard and mouse is ____.', a: ['H', 'homing'], why: 'H = 0.4 s.' },
      { t: 'num', q: 'KLM time (s) for H M P BB with K = 0.28, B = 0.1, P = 1.1, H = 0.4, M = 1.35?', a: 3.05, tol: 0.001, why: '0.4 + 1.35 + 1.1 + 0.2.' },
      { t: 'scn', q: 'A frequently used button sits mid-screen. Fitts’ law suggests moving it to…', o: ['A screen edge or corner', 'A smaller size', 'A nested sub-menu', 'A random location'], a: 0, why: 'Infinite effective width.', no: [null, 'Slower.', 'More pointing.', 'No.'] },
      { t: 'match', q: 'Match.', o: [['K', 'Keystroke'], ['P', 'Point with mouse'], ['M', 'Mental preparation'], ['B', 'Button press/release']], why: 'KLM operators.' },
      { t: 'mcq', q: 'A touchscreen is an example of…', o: ['Direct pointing', 'Indirect pointing', 'Chord input', 'Isometric input'], a: 0, why: 'Finger on target.', no: [null, 'Mouse.', 'Keys together.', 'Force-sensing joystick.'] },
      { t: 'order', q: 'Order these KLM operators by time, longest first.', o: ['M (1.35 s)', 'P (1.1 s)', 'H (0.4 s)', 'K (0.28 s)', 'B (0.1 s)'], why: 'Published values.' },
      { t: 'tf', q: 'True or false: throughput in Fitts’ studies is measured in bits per second.', a: true, why: 'ID / MT.' }
    ],
    L: { scenario: 'Explain how to predict and improve interaction speed.', model: '<p>“For pointing I use <b>Fitts’ law</b>: movement time MT = a + b·log₂(D/W + 1), where the logarithm is the <b>index of difficulty</b> in bits and a, b are fitted for the device. So targets should be <b>large and close</b>; <b>screen edges</b> are fast because the cursor stops there, and pop-up or pie menus reduce distance. Devices are compared by <b>throughput</b>, ID/MT in bits per second. For whole tasks I use <b>GOMS</b>, and its <b>Keystroke-Level Model</b>: write the method as operators — K keystroke 0.28 s, B button 0.1 s, P point 1.1 s, H home 0.4 s, M mental 1.35 s, plus system response R — place M by Raskin’s rules, and add up. A shortcut like F2 often halves the time of a right-click menu. KLM is cheap and predictive but assumes error-free experts and ignores learning and method choice.”</p>', checklist: ['Devices', 'Fitts formula', 'ID in bits', 'Large, close, edges', 'Throughput', 'GOMS', 'KLM operators', 'M placement', 'Limitations'] },
    M: {
      myths: [['Small targets are fine if users are careful.', 'Time grows with ID.', ''], ['Distance matters more than size.', 'Only the ratio D/W matters.', ''], ['Menus are always faster than shortcuts.', 'KLM shows the opposite for experts.', ''], ['KLM predicts novice times.', 'Experts only.', ''], ['Touch beats mouse for everything.', 'Fat fingers, no hover, fatigue.', '']],
      sheet: { def: 'Device characteristics and performance models.', flow: 'device → Fitts (pointing) + K (typing) → KLM operator list → sum → compare', points: ['ID = log₂(D/W + 1).', 'MT = a + b·ID.', 'Edges: infinite W.', 'K .28, B .1, P 1.1, H .4, M 1.35.', 'Experts, error-free.'], keywords: ['Fitts', 'ID', 'throughput', 'KLM', 'GOMS'], formula: 'MT = a + b·log₂(D/W+1)' }
    }
  });
})();
