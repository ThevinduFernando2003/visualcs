/* VisualCS content — Combinational Logic & K-Maps (sections A–M). Simulation: js/viz/combinational-logic.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  /* ---- Shared logic engine: Quine–McCluskey minimisation (exact primes, essential-first cover) ---- */
  const VARS = ['A', 'B', 'C', 'D'];
  const bits = (x, n) => x.toString(2).padStart(n, '0');
  function term(imp, n) {
    let s = '';
    for (let i = 0; i < n; i++) {
      const bit = 1 << (n - 1 - i);
      if (imp.mask & bit) continue;
      s += VARS[i] + (imp.value & bit ? '' : '′');
    }
    return s || '1';
  }
  function qm(ones, n, dc) {
    dc = dc || [];
    const all = [...new Set(ones.concat(dc))].sort((a, b) => a - b);
    if (!ones.length) return { primes: [], chosen: [], essential: [], expr: '0', rounds: [] };
    let cur = all.map(m => ({ value: m, mask: 0, covers: [m] }));
    const primes = [], rounds = [cur.slice()];
    while (cur.length) {
      const next = [], used = new Set(), seen = new Set();
      for (let i = 0; i < cur.length; i++) for (let j = i + 1; j < cur.length; j++) {
        const a = cur[i], b = cur[j];
        if (a.mask !== b.mask) continue;
        const diff = a.value ^ b.value;
        if (diff && !(diff & (diff - 1))) {
          used.add(i); used.add(j);
          const v = a.value & ~diff, mk = a.mask | diff, key = v + ':' + mk;
          if (!seen.has(key)) { seen.add(key); next.push({ value: v, mask: mk, covers: [...new Set(a.covers.concat(b.covers))].sort((x, y) => x - y) }); }
        }
      }
      cur.forEach((c, i) => { if (!used.has(i)) primes.push(c); });
      if (next.length) rounds.push(next);
      cur = next;
    }
    primes.forEach(p => { p.term = term(p, n); p.size = p.covers.length; });
    // cover the required minterms (don't-cares need not be covered)
    const need = new Set(ones), chosen = [], essential = [];
    ones.forEach(m => {
      const who = primes.filter(p => p.covers.includes(m));
      if (who.length === 1 && !essential.includes(who[0])) essential.push(who[0]);
    });
    essential.forEach(p => { chosen.push(Object.assign(p, { why: 'essential' })); p.covers.forEach(m => need.delete(m)); });
    while (need.size) {
      let best = null, bs = -1;
      primes.filter(p => !chosen.includes(p)).forEach(p => {
        const s = p.covers.filter(m => need.has(m)).length * 10 + p.size; // most new minterms, then biggest group
        if (s > bs) { bs = s; best = p; }
      });
      chosen.push(Object.assign(best, { why: 'cover' }));
      best.covers.forEach(m => need.delete(m));
    }
    const expr = chosen.length === 1 && chosen[0].term === '1' ? '1' : chosen.map(p => p.term).join(' + ');
    return { primes, chosen, essential, expr, rounds };
  }
  const evalTerms = (chosen, x, n) => chosen.some(p => ((x ^ p.value) & ~p.mask & ((1 << n) - 1)) === 0) ? 1 : 0;
  const literals = chosen => chosen.reduce((s, p) => s + p.term.replace(/′/g, '').length, 0);
  VCS.logic = { qm, term, bits, evalTerms, literals, VARS, gray: [0, 1, 3, 2],
    presets: {
      seg: { name: '7-segment “a” (hex 0–F)', ones: [0, 2, 3, 5, 6, 7, 8, 9, 10, 12, 14, 15], dc: [] },
      prime: { name: 'BCD digit is prime (10–15 = don’t care)', ones: [2, 3, 5, 7], dc: [10, 11, 12, 13, 14, 15] },
      maj: { name: 'At least 3 of 4 inputs high', ones: [7, 11, 13, 14, 15], dc: [] },
      parity: { name: 'Odd parity (XOR of all 4)', ones: [1, 2, 4, 7, 8, 11, 13, 14], dc: [] }
    } };

  VCS.defineTopic('combinational-logic', {
    tagline: 'Outputs that depend <b>only on the current inputs</b> — no memory. Write the truth table, group the 1s on a <b>Karnaugh map</b>, and get the smallest circuit.',
    A: {
      what: 'A combinational circuit is a network of logic gates whose outputs are a Boolean function of its present inputs only. Design = specify a truth table, minimise the Boolean expression (algebra, Karnaugh map or Quine–McCluskey), and implement it with gates, multiplexers, decoders or a ROM look-up table.',
      why: 'Every arithmetic unit, address decoder, multiplexer and display driver inside a processor is combinational. Smaller expressions mean fewer gates, less area, lower power and shorter propagation delay.',
      problem: 'Turning a behaviour (“light segment a for digits 0, 2, 3, 5…”) into the cheapest correct circuit.',
      where: 'ALUs, instruction decoders, multiplexed data buses, 7-segment display drivers, comparators, parity generators, FPGA look-up tables (LUTs).',
      happens: 'Inputs settle → each gate computes after a small propagation delay → the output becomes valid once the longest path (critical path) has settled. There is no clock and no stored state.',
      model: '<b>A vending-machine price chart:</b> the answer depends only on the buttons pressed right now, never on what was pressed before.',
      outcomes: ['Build a truth table and write canonical SOP / POS forms.', 'Simplify a 4-variable function with a K-map, including don’t-cares.', 'Identify prime and essential prime implicants.', 'Implement logic with gates, a multiplexer, a decoder or a ROM LUT.', 'Explain propagation delay, the critical path and hazards.']
    },
    B: {
      title: 'A light controlled by several switches',
      story: 'A stair light should be on for certain switch combinations. You could list every combination that turns it on (the truth table) and wire one circuit per combination — that works but is wasteful. A Karnaugh map lets you spot patterns like “whenever switch B is up and D is down, the light is on, regardless of A and C”, so one small circuit covers four combinations.',
      life: [['📋', 'List of on-combinations', 'Truth table / minterms.'], ['🧩', 'Spotting “doesn’t matter which”', 'Grouping adjacent 1s.'], ['✂️', 'Fewer wires', 'Fewer literals and gates.'], ['🤷', '“That case never happens”', 'Don’t-care condition.'], ['🔀', 'Rotary selector', 'Multiplexer.']],
      tech: [['🔢', 'Minterm', 'A row of the truth table where F = 1.'], ['🗺️', 'K-map', 'Truth table arranged in Gray-code order so neighbours differ by one bit.'], ['⭕', 'Implicant', 'A group of 1, 2, 4, 8… adjacent 1-cells.'], ['⭐', 'Essential prime', 'The only group covering some 1.'], ['➕', 'SOP', 'OR of AND terms.']],
      map: [['Pattern ignoring one switch', 'Pair of adjacent cells', 'Adjacent cells differ in one variable, which cancels: AB + AB′ = A.'], ['Ignoring two switches', 'Group of four', 'Two variables eliminated.'], ['Impossible combination', 'Don’t-care X', 'May be treated as 1 if it makes a bigger group.']],
      reality: 'Synthesis tools (e.g. Vivado) minimise logic automatically and then map it onto 6-input LUTs in an FPGA — a LUT is literally a tiny ROM holding the truth table.'
    },
    C: {
      intro: 'The design flow from specification to hardware, and the building blocks you can implement it with.',
      math: `<div class="formula">F = Σm(…) (sum of minterms) = Π M(…) (product of maxterms)&nbsp;&nbsp;&nbsp; Combining rule: XY + XY′ = X</div>
        <div class="formula" style="font-size:1.05rem">De Morgan: (A·B)′ = A′ + B′, (A + B)′ = A′·B′ &nbsp;&nbsp; Mux 2:1: Y = S′·I₀ + S·I₁ &nbsp;&nbsp; Decoder n:2ⁿ: Yᵢ = mᵢ</div>`,
      diagram: {
        w: 1100, h: 250, title: 'Combinational design flow', desc: 'Specification becomes a truth table, then a K-map, then a minimal sum of products, which is implemented as gates, a multiplexer, a decoder plus OR gate, or a ROM lookup table.',
        nodes: [['spec', 20, 80, 150, 80, 'Specification', 'words / timing', 'slate'], ['tt', 200, 80, 150, 80, 'Truth table', '2ⁿ rows', 'blue'], ['km', 380, 80, 150, 80, 'K-map', 'Gray-code grid', 'amber'], ['sop', 560, 80, 160, 80, 'Minimal SOP', 'prime implicants', 'green'],
          ['g', 780, 14, 150, 60, 'Gates', 'AND-OR / NAND', 'purple'], ['mx', 780, 92, 150, 60, 'Multiplexer', 'inputs → selects', 'cyan'], ['rom', 780, 170, 150, 60, 'ROM / LUT', 'store the table', 'orange'], ['hw', 960, 80, 120, 80, 'Hardware', 'FPGA / ASIC', 'p']],
        edges: [['spec', 'tt', ''], ['tt', 'km', ''], ['km', 'sop', ''], ['sop', 'g', ''], ['sop', 'mx', ''], ['tt', 'rom', '', { via: [[275, 200]] }], ['g', 'hw', ''], ['mx', 'hw', ''], ['rom', 'hw', '']]
      },
      legend: [['amber', 'Where simplification happens'], ['orange', 'No simplification needed (store the table)']]
    },
    D: {
      intro: 'Pick a function (or click K-map cells to cycle 0 → 1 → X), then step: truth table → K-map → each prime implicant group → minimal expression. On the last step, flip switches A–D to test the circuit against the truth table.',
      whatif: 'Try <b>Odd parity</b>: no two adjacent 1s exist, so the K-map cannot simplify it at all — XOR gates are the right tool. Try the <b>prime</b> preset with and without don’t-cares to see them enlarge groups.',
      reality: 'The 7-segment preset is the decoder you build in a hex-display lab: each of the 7 segments is its own 4-input function of the hex digit.'
    },
    E: [
      ['Specify with a truth table', 'List all 2ⁿ input combinations and the required output.', 'Unambiguous and complete.', 'Designer', 'Behaviour', 'Minterm list Σm', 'Arrange in a K-map.'],
      ['Fill the Karnaugh map', 'Place each output in the cell for its minterm; rows/columns follow Gray code 00, 01, 11, 10.', 'Physically adjacent cells differ by exactly one variable (including wrap-around).', 'K-map', 'Truth table', '1s, 0s and X don’t-cares on a grid', 'Group.'],
      ['Find prime implicants', 'Circle the largest possible rectangles of 1s (and Xs) with sizes 1, 2, 4, 8, 16.', 'Each doubling eliminates one variable.', 'Designer / QM algorithm', 'K-map', 'Prime implicants', 'Choose a cover.'],
      ['Choose a minimal cover', 'Take every essential prime first, then the fewest extra primes to cover the remaining 1s.', 'Fewest terms, then fewest literals.', 'Cover selection', 'Primes', 'Selected groups', 'Write the expression.'],
      ['Write the minimal SOP', 'Each group becomes an AND term of the variables that stay constant inside it.', 'Variables that change inside a group cancel.', 'Designer', 'Groups', 'Sum of products', 'Implement.'],
      ['Implement and verify', 'Build with gates, a mux, a decoder or a ROM; simulate all input combinations.', 'Catch mistakes before hardware.', 'HDL + simulator', 'Expression', 'Verified circuit', 'Synthesis.']
    ],
    F: [
      { term: 'Minterm', alias: ['canonical SOP', 'sum of minterms'], def: 'A product term containing every variable once, true for exactly one input combination.', purpose: 'Canonical description of where F = 1.', how: 'Write the variable for a 1 bit and its complement for a 0 bit.', example: 'For ABCD = 0101, m5 = A′BC′D.', related: 'Maxterm', deep: '<p>Maxterms are the dual: OR terms that are 0 for exactly one combination; F = ΠM over rows where F = 0.</p>' },
      { term: 'Karnaugh map', alias: ['k-map', 'kmap'], def: 'A truth table arranged as a grid in Gray-code order so that adjacent cells differ by one bit.', purpose: 'Makes the combining rule XY + XY′ = X visual.', how: 'Group 2ᵏ adjacent 1s into rectangles; edges wrap around.', example: 'The four corners of a 4-variable map are adjacent: they form the group B′D′.', related: 'Gray code', deep: '<p>Practical up to 4–5 variables; beyond that use Quine–McCluskey or Espresso heuristics.</p>' },
      { term: 'Prime implicant', alias: ['implicant', 'prime'], def: 'A group of 1-cells that cannot be enlarged further.', purpose: 'Only primes can appear in a minimal SOP.', how: 'Grow each group until doubling it would include a 0.', example: 'If {5, 7, 13, 15} is possible, the pair {5, 7} is not prime.', related: 'Essential prime implicant', deep: '<p>The Quine–McCluskey method finds all primes by repeatedly merging terms that differ in one bit.</p>' },
      { term: 'Essential prime implicant', alias: ['essential prime', 'epi'], def: 'A prime implicant that is the only one covering at least one minterm.', purpose: 'Must appear in every minimal solution.', how: 'For each 1-cell, if exactly one prime covers it, that prime is essential.', example: 'In the 7-segment “a” function, one group is the only cover for m5 and is therefore essential.', related: 'Cover', deep: '<p>After choosing essentials, a cyclic remainder may need Petrick’s method for an exact minimum.</p>' },
      { term: 'Don’t-care condition', alias: ['dont care', 'x'], def: 'An input combination whose output does not matter (it never occurs or is ignored).', purpose: 'Can be treated as 0 or 1 to make groups larger.', how: 'Include an X in a group only if it helps; never group Xs alone.', example: 'BCD inputs 1010–1111 never occur.', related: 'Incompletely specified function', deep: '<p>Tools use don’t-cares aggressively; in safety-critical design they are sometimes forced to a safe value.</p>' },
      { term: 'Multiplexer', alias: ['mux', 'selector'], def: 'A circuit that routes one of 2ⁿ data inputs to its output using n select lines.', purpose: 'Data selection, buses, and implementing any function.', how: 'Y = Σ mᵢ·Iᵢ where mᵢ is the select-line minterm.', example: 'An 8-way 4-bit mux picks one register onto the 4-bit bus.', related: 'Decoder', deep: '<p>An n-input function can be built with a 2ⁿ⁻¹:1 mux by feeding the last variable (0, 1, D or D′) into the data inputs.</p>' },
      { term: 'Decoder', alias: ['3-to-8 decoder', 'address decoder'], def: 'A circuit with n inputs and 2ⁿ outputs, exactly one of which is active.', purpose: 'Selecting a register, memory chip or instruction.', how: 'Output i is minterm i of the inputs (often with an enable).', example: 'A 3-to-8 decoder enables one of eight registers for writing.', related: 'Multiplexer', deep: '<p>Decoder + OR gate = any function in canonical SOP form.</p>' },
      { term: 'Propagation delay', alias: ['critical path', 'hazard', 'glitch'], def: 'Time for a change at an input to reach the output.', purpose: 'Sets the maximum clock frequency of the surrounding system.', how: 'Delay of the longest gate path (critical path).', example: 'A 2-level SOP has about two gate delays plus inverters.', related: 'Static hazard', deep: '<p>Unequal path delays can cause momentary glitches (static hazards); adding a redundant consensus term removes them.</p>' }
    ],
    G: function () {
      const P = VCS.logic.presets.seg, r = VCS.logic.qm(P.ones, 4, P.dc), b = VCS.logic.bits;
      const canonLits = P.ones.length * 4;
      return {
        intro: 'Design segment <b>a</b> (the top bar) of a hex 7-segment display. Inputs ABCD are the hex digit (A = MSB). Segment a is lit for 0, 2, 3, 5, 6, 7, 8, 9, A, C, E, F and dark for 1, 4, b, d.',
        steps: [
          ['Minterms', `<div class="calc">F = Σm(${P.ones.join(', ')})\nCanonical SOP: ${P.ones.length} terms × 4 literals = ${canonLits} literals</div>`],
          ['Quine–McCluskey merging (what grouping on the K-map does)', `<div class="calc">${r.rounds.map((rd, k) => `Round ${k}: ${rd.length} implicants of size ${1 << k}`).join('\n')}\nPrime implicants found: ${r.primes.length}</div>`],
          ['All prime implicants', `<div class="table-wrap"><table class="data"><thead><tr><th>term</th><th>pattern ABCD</th><th>covers</th></tr></thead><tbody>${r.primes.map(p => `<tr class="${r.essential.includes(p) ? 'hl' : ''}"><td><b>${p.term}</b></td><td><code>${b(p.value, 4).split('').map((c, i) => (p.mask & (8 >> i) ? '–' : c)).join('')}</code></td><td>m(${p.covers.join(', ')})</td></tr>`).join('')}</tbody></table></div><p class="faint">Highlighted rows are essential primes.</p>`],
          ['Choose the cover', `<div class="calc">${r.chosen.map(p => `${p.term.padEnd(6)} ${p.why === 'essential' ? 'essential (only prime covering m' + p.covers.find(m => r.primes.filter(q => q.covers.includes(m)).length === 1) + ')' : 'added to cover the rest'}`).join('\n')}</div>`]
        ],
        result: `<p>F<sub>a</sub> = <b>${r.expr}</b> — ${r.chosen.length} terms, ${VCS.logic.literals(r.chosen)} literals, versus ${canonLits} literals in canonical form.</p>`,
        interpret: 'Every 1 is covered, no 0 is covered, and each term is as large as possible. Check one row: digit 4 (0100) must be dark — none of the terms is true for A′BC′D′.',
        tryit: ['Which digits make the term containing B′D′ true, and where are they on the K-map?', '<p>B′D′ is true for ABCD = x0x0: 0, 2, 8 and A (10) — the <b>four corners</b> of the K-map, which are adjacent because the map wraps around.</p>']
      };
    },
    H: {
      tables: [{ title: 'Ways to implement a combinational function', head: ['Method', 'Best for', 'Cost grows with', 'Notes'], rows: [['Minimised gates (SOP/POS)', 'Small functions', 'Number of literals', 'Fastest: 2 gate levels'], ['Multiplexer', 'Functions of few variables, data selection', 'Select width', 'Any n-var function with a 2ⁿ⁻¹:1 mux'], ['Decoder + OR', 'Several functions of the same inputs', '2ⁿ outputs', 'Each output OR-s its minterms'], ['ROM / LUT', 'Arbitrary tables (7-seg, code converters)', '2ⁿ × width bits', 'No simplification; how FPGAs work']] },
        { title: 'Simplification methods', head: ['Method', 'Variables', 'Exact?', 'Used by'], rows: [['Boolean algebra', 'Any (by hand)', 'Depends on skill', 'Proofs, small cases'], ['Karnaugh map', '≤ 4–5', 'Yes, visually', 'Students, quick design'], ['Quine–McCluskey', 'Any (exponential)', 'Yes', 'Exact tools'], ['Espresso heuristic', 'Large', 'Near-optimal', 'Industrial synthesis']] }],
      choose: { options: ['Minimised gates', 'Multiplexer', 'ROM / LUT'], questions: [['Is the function arbitrary with no visible pattern (e.g. a code table)?', [0, 1, 3], [2, 1, 0], 'ROMs store any table directly.'], ['Is speed (fewest gate levels) critical?', [3, 1, 1], [1, 2, 2], 'Two-level SOP is fastest.'], ['Do you need to choose between data sources at runtime?', [0, 3, 0], [2, 0, 2], 'That is exactly what a mux does.']] }
    },
    I: {
      adv: [['No clock needed', 'Output follows input after the propagation delay.'], ['Predictable', 'Fully described by a truth table.'], ['Minimisable', 'K-maps/QM reduce area and power.'], ['Composable', 'Muxes, decoders and adders are reusable blocks.']],
      dis: [['No memory', 'Cannot count or remember — needs sequential logic.'], ['Glitches', 'Unequal paths cause transient wrong outputs.'], ['Exponential tables', '2ⁿ rows grow fast.'], ['K-maps do not scale', 'Beyond 5 variables use algorithms.']],
      lim: [['Delay accumulates', 'Long chains (e.g. ripple carry) slow the whole design.'], ['Fan-in/fan-out', 'Real gates have limited inputs and drive strength.'], ['Minimal SOP ≠ minimal circuit', 'Multi-level logic can be smaller.']],
      apps: [['Display drivers', '7-segment decoders.'], ['Processor decoders', 'Instruction and address decoding.'], ['Data buses', 'Multiplexers select registers.'], ['Arithmetic', 'Adders, comparators, ALUs.'], ['Error detection', 'Parity generators.']]
    },
    J: {
      defs: [['Combinational circuit', `A circuit whose outputs depend ${kw('only on present inputs')}; it has ${kw('no memory')} and no feedback.`], ['Prime implicant', `An implicant that ${kw('cannot be combined')} into a larger one.`], ['Essential prime implicant', `A prime that is the ${kw('only cover')} of some minterm.`], ['Don’t-care', `An input combination whose output is ${kw('unspecified')} and may be treated as 0 or 1.`]],
      two: [['Why are K-map rows labelled 00, 01, 11, 10?', `<p>${kw('Gray code')}: adjacent cells differ in one variable so grouping eliminates it.</p>`], ['Difference between a decoder and a multiplexer?', '<p>A decoder activates <mark class="kw">one of 2ⁿ outputs</mark>; a mux selects <mark class="kw">one of 2ⁿ inputs</mark> onto one output.</p>'], ['What is a static-1 hazard?', '<p>A momentary <mark class="kw">glitch to 0</mark> when the output should stay 1, caused by unequal path delays; fixed with a <mark class="kw">consensus term</mark>.</p>']],
      five: [['Simplify F(A,B,C,D) = Σm(0,2,3,5,6,7,8,9,10,12,14,15) using a K-map and draw the circuit.', `<p>See Section G: F = <b>${(() => VCS.logic.qm(VCS.logic.presets.seg.ones, 4).expr)()}</b>. Marks: K-map filled correctly, groups shown, expression, gate diagram.</p>`], ['Implement F(A,B,C) = Σm(1,2,6,7) using a 4:1 multiplexer.', '<p>Use A, B as selects. For AB = 00: F = C (m1); 01: F = C′ (m2); 10: F = 0; 11: F = 1 (m6, m7). So I₀ = C, I₁ = C′, I₂ = 0, I₃ = 1.</p>']],
      ten: [['Explain the design process of combinational circuits from specification to implementation, including minimisation with K-maps and don’t-cares, implementation alternatives, and timing issues.', '<p>Definition → truth table → canonical SOP/POS → K-map rules (Gray code, power-of-two rectangles, wrap-around, primes, essentials, don’t-cares) → worked example → implementation options (gates, mux, decoder, ROM) → propagation delay, critical path, hazards → conclusion.</p>']],
      numerical: [['Simplify F = Σm(2,3,5,7) + d(10,11,12,13,14,15).', `<div class="calc">${(() => { const r = VCS.logic.qm([2, 3, 5, 7], 4, [10, 11, 12, 13, 14, 15]); return 'Primes: ' + r.primes.map(p => p.term).join(', ') + '\nMinimal: F = <span class="hl">' + r.expr + '</span>'; })()}</div>`], ['How many select lines does a 32:1 multiplexer need?', '<div class="calc">log₂ 32 = <span class="hl">5</span></div>']],
      marks: '<ul class="mb-0"><li>Correct K-map placement (Gray code): 2.</li><li>Valid maximal groups incl. wrap-around: 3.</li><li>Correct minimal expression: 3.</li><li>Circuit / implementation: 2.</li></ul>',
      keywords: ['truth table', 'minterm', 'Gray code', 'Karnaugh map', 'prime implicant', 'essential prime implicant', 'don’t-care', 'sum of products', 'multiplexer', 'decoder', 'propagation delay']
    },
    K: [
      { t: 'mcq', q: 'Which group size is NOT allowed on a K-map?', o: ['2', '4', '6', '8'], a: 2, why: 'Groups must be powers of two so whole variables cancel.', no: ['Allowed.', 'Allowed.', null, 'Allowed.'] },
      { t: 'tf', q: 'True or false: the four corner cells of a 4-variable K-map form a valid group.', a: true, why: 'True — the map wraps both horizontally and vertically.' },
      { t: 'num', q: 'A group of 8 cells on a 4-variable K-map produces a term with how many literals?', a: 1, tol: 0, why: '8 = 2³ cells eliminates 3 variables, leaving 1.' },
      { t: 'fill', q: 'A prime implicant that is the only one covering some minterm is called ____.', a: ['essential', 'essential prime implicant', 'essential prime'], why: 'Essential primes must be in every minimal cover.' },
      { t: 'mcq', q: 'How should a don’t-care cell be used?', o: ['Always treat it as 1', 'Always treat it as 0', 'Include it only if it enlarges a group of 1s', 'Group don’t-cares on their own'], a: 2, why: 'Use Xs to make groups bigger; never cover only Xs.', no: ['Could add needless terms.', 'May miss bigger groups.', null, 'Adds useless terms.'] },
      { t: 'scn', q: 'A designer needs a hex-to-7-segment converter quickly on an FPGA and does not care about minimising it. Best approach?', o: ['K-map each segment by hand', 'A ROM/LUT holding the 16 × 7 table', 'Build it from flip-flops', 'A priority encoder'], a: 1, why: 'A LUT stores the table directly; FPGAs are made of LUTs.', no: ['Works but slow to design.', null, 'Flip-flops store state; not needed.', 'Wrong function.'] },
      { t: 'num', q: 'How many outputs does a 4-to-16 decoder have?', a: 16, tol: 0, why: '2⁴ = 16, exactly one active.' },
      { t: 'order', q: 'Order the K-map design steps.', o: ['Write the truth table', 'Place 1s/Xs in Gray-code cells', 'Circle maximal power-of-two groups', 'Pick essential primes, then cover the rest', 'Write the SOP expression'], why: 'Specify → place → group → cover → write.' },
      { t: 'match', q: 'Match the block to its role.', o: [['Multiplexer', 'Choose one of many inputs'], ['Decoder', 'Activate one of many outputs'], ['ROM / LUT', 'Store an arbitrary truth table'], ['XOR tree', 'Parity']], why: 'Standard combinational building blocks.' },
      { t: 'mcq', q: 'Simplify XY + XY′.', o: ['X', 'Y', 'XY', '1'], a: 0, why: 'X(Y + Y′) = X·1 = X — the rule every K-map pair uses.', no: [null, 'Y cancels.', 'Not simplified.', 'Only if X = 1.'] },
      { t: 'tf', q: 'True or false: odd parity of 4 inputs can be reduced by a K-map to fewer than 8 product terms.', a: false, why: 'False — no two 1s are adjacent (checkerboard), so SOP needs all 8 minterms; use XOR gates instead.' }
    ],
    L: { scenario: 'A classmate in the hex-display lab asks why you can light the top segment with only a few gates when it is on for twelve digits.', model: '<p>“Write which digits light segment a — that’s 12 of 16 rows, so the full sum of minterms needs 48 literals. Put those rows on a K-map, where the rows and columns are in <b>Gray code</b> so neighbouring cells differ in just one input. Neighbouring 1s can be merged because the input that changes doesn’t matter (XY + XY′ = X). Circle the biggest blocks of 2, 4 or 8 — remember the map wraps, so the four corners are one block. Take the blocks that are the only cover for some 1 (<b>essential</b>), add the fewest others, and each block becomes a short AND term. ORing them gives a much smaller circuit that still matches every row.”</p>', checklist: ['Truth table / minterms', 'Gray-code adjacency', 'Merging cancels a variable', 'Power-of-two groups with wrap-around', 'Essential primes then cover', 'Verify against truth table'] },
    M: {
      myths: [['Groups can be any size.', 'Only 1, 2, 4, 8, 16 cells.', 'Each doubling cancels exactly one variable.'], ['Don’t-cares must all be included.', 'Use them only if they help.', ''], ['Diagonal cells are adjacent.', 'Only horizontal/vertical neighbours (with wrap-around).', 'Diagonals differ in two bits.'], ['The minimal SOP is unique.', 'There can be several equally minimal covers.', ''], ['Combinational circuits are instant.', 'Every gate adds propagation delay.', '']],
      sheet: { def: 'Outputs depend only on present inputs; designed via truth table → K-map → minimal SOP.', flow: 'truth table → Gray-code K-map → maximal 2ᵏ groups → essential primes → cover → SOP → gates / mux / ROM', points: ['Rows/cols in Gray code 00, 01, 11, 10; edges wrap.', 'Group size 2ᵏ removes k variables.', 'Essential primes first.', 'Don’t-cares only to enlarge groups.', 'Mux selects input; decoder activates output; ROM stores table.'], keywords: ['minterm', 'K-map', 'prime implicant', 'essential', 'don’t-care'], formula: 'XY + XY′ = X' }
    }
  });
})();
