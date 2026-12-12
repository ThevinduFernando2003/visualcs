/* VisualCS content — Binary Adders & 2's Complement (sections A–M). Simulation: js/viz/binary-adders.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  /* ---- Shared adder engine (also used by the nanoprocessor) ---- */
  const toBits = (x, n) => Array.from({ length: n }, (_, i) => (x >> i) & 1);            // LSB first
  const fromBits = bs => bs.reduce((s, v, i) => s | (v << i), 0);
  const signed = (u, n) => (u & (1 << (n - 1)) ? u - (1 << n) : u);
  const bin = (u, n) => (u >>> 0 & ((1 << n) - 1)).toString(2).padStart(n, '0');
  /** Ripple-carry add/sub trace. a, b: signed or unsigned ints; sub: subtract (M = 1). */
  function rca(a, b, sub, n) {
    n = n || 4;
    const mask = (1 << n) - 1, A = toBits(a & mask, n), B0 = toBits(b & mask, n);
    const M = sub ? 1 : 0, B = B0.map(x => x ^ M);
    const bitsTrace = []; let c = M;
    for (let i = 0; i < n; i++) {
      const s = A[i] ^ B[i] ^ c, co = (A[i] & B[i]) | (c & (A[i] ^ B[i]));
      bitsTrace.push({ i, a: A[i], b0: B0[i], b: B[i], cin: c, s, cout: co, g: A[i] & B[i], p: A[i] ^ B[i], t: 2 * (i + 1) });
      c = co;
    }
    const sum = fromBits(bitsTrace.map(x => x.s));
    const cIntoMsb = bitsTrace[n - 1].cin, cOut = bitsTrace[n - 1].cout;
    return { n, a: a & mask, b: b & mask, sub: !!sub, M, bits: bitsTrace, sum, cout: cOut, overflow: cIntoMsb ^ cOut, zero: sum === 0 ? 1 : 0,
      sa: signed(a & mask, n), sb: signed(b & mask, n), ss: signed(sum, n), rippleDelay: 2 * n, claDelay: 4 };
  }
  /** Carry-lookahead carries: c(i+1) = G(i) + P(i)·c(i) expanded so each carry is two levels from G, P, c0. */
  function cla(a, b, c0, n) {
    n = n || 4;
    const A = toBits(a, n), B = toBits(b, n), G = A.map((x, i) => x & B[i]), P = A.map((x, i) => x ^ B[i]);
    const C = [c0];
    for (let i = 0; i < n; i++) C.push(G[i] | (P[i] & C[i]));
    const terms = [];
    for (let i = 1; i <= n; i++) {
      const t = [];
      for (let j = i - 1; j >= 0; j--) t.push('G' + j + Array.from({ length: i - 1 - j }, (_, k) => '·P' + (i - 1 - k)).join(''));
      t.push(Array.from({ length: i }, (_, k) => 'P' + (i - 1 - k)).join('·') + '·c0');
      terms.push('c' + i + ' = ' + t.join(' + '));
    }
    return { G, P, C, terms };
  }
  VCS.adder = { rca, cla, toBits, fromBits, signed, bin };

  VCS.defineTopic('binary-adders', {
    tagline: 'Adding is just XOR for the sum and AND/OR for the carry — chained bit by bit. Flip every bit of B and add 1, and the <b>same circuit subtracts</b>.',
    A: {
      what: 'A half adder adds two bits (sum = A ⊕ B, carry = A·B). A full adder also adds an incoming carry. Chaining n full adders gives a ripple-carry adder; feeding B through XOR gates controlled by a mode bit M and using M as the first carry turns it into an adder/subtractor for 2’s complement signed numbers.',
      why: 'Addition is the most frequent operation in a processor: arithmetic, address calculation, incrementing the program counter, comparisons and branches all use an adder.',
      problem: 'Add and subtract signed integers with one simple, reusable circuit and detect when the result does not fit.',
      where: 'The ALU of every CPU, program counter incrementers, address generation units, DSP multipliers (built from adders) and the add/sub unit of the lab nanoprocessor.',
      happens: 'Bit 0 adds A₀, B₀ and the carry-in; its carry-out becomes bit 1’s carry-in, and so on. The final sum is valid only after the carry has rippled through every stage.',
      model: '<b>Column addition on paper:</b> add the rightmost column, write the digit, carry 1 to the next column — exactly what a ripple-carry adder does, one column per full adder.',
      outcomes: ['Derive the half- and full-adder equations from truth tables.', 'Trace a 4-bit ripple-carry addition including carries.', 'Represent negatives in 2’s complement and subtract by adding.', 'Detect signed overflow with C₃ ⊕ C₄ (or sign rules).', 'Explain why carry-lookahead is faster than ripple carry.']
    },
    B: {
      title: 'A row of people passing a note',
      story: 'Four people each add a column of digits. Nobody can finalise their answer until the person to their right passes them the carry note. The last person waits for three notes to travel — that waiting is ripple delay. A carry-lookahead adder is like everyone looking at all columns at once to predict whether a carry will arrive, instead of waiting for the note.',
      life: [['✍️', 'Adding one column', 'Full adder.'], ['📝', 'The carry note', 'Carry signal.'], ['⏳', 'Waiting for notes', 'Ripple (propagation) delay.'], ['🔮', 'Predicting the carry', 'Carry lookahead.'], ['🪞', 'Writing a debt as a negative', '2’s complement.']],
      tech: [['⊕', 'Sum = A ⊕ B ⊕ Cin', 'XOR of three bits.'], ['↗', 'Cout = AB + Cin(A ⊕ B)', 'Generate or propagate.'], ['🔗', 'Ripple-carry adder', 'n full adders chained.'], ['🔁', 'XOR on B with M', 'Inverts B for subtraction.'], ['⚠️', 'Overflow', 'Result outside −2ⁿ⁻¹ … 2ⁿ⁻¹ − 1.']],
      map: [['Column sum', 'Sᵢ = Aᵢ ⊕ Bᵢ ⊕ Cᵢ', 'Odd number of 1s → sum bit 1.'], ['Carry note', 'Cᵢ₊₁ = Gᵢ + PᵢCᵢ', 'Generate (both 1) or propagate (one 1 and carry in).'], ['Predicting all carries', 'Lookahead logic', 'Each carry is computed directly from G, P and C₀ in two gate levels.']],
      reality: 'Real 64-bit ALUs use parallel-prefix adders (Kogge–Stone, Brent–Kung) — a scaled-up carry lookahead — giving O(log n) delay instead of O(n).'
    },
    C: {
      intro: 'A 4-bit adder/subtractor: XOR gates condition B, the mode bit M is the first carry, and overflow compares the last two carries.',
      math: `<div class="formula">Sᵢ = Aᵢ ⊕ Bᵢ′ ⊕ Cᵢ&nbsp;&nbsp; Cᵢ₊₁ = AᵢBᵢ′ + Cᵢ(Aᵢ ⊕ Bᵢ′)&nbsp;&nbsp; Bᵢ′ = Bᵢ ⊕ M&nbsp;&nbsp; C₀ = M&nbsp;&nbsp; V = C₃ ⊕ C₄</div>
        <div class="formula" style="font-size:1.05rem"><b>2’s complement:</b> −x = x̄ + 1 &nbsp;&nbsp; range of n bits: −2ⁿ⁻¹ … 2ⁿ⁻¹ − 1 (4 bits: −8 … 7) &nbsp;&nbsp; <b>A − B = A + B̄ + 1</b></div>`,
      diagram: {
        w: 1100, h: 270, title: '4-bit ripple-carry adder/subtractor', desc: 'Four full adders from bit 3 on the left to bit 0 on the right. Each B input passes through an XOR gate with mode M. M feeds carry-in of bit 0. Carries ripple leftwards. Overflow is C3 XOR C4.',
        nodes: [['m', 960, 20, 120, 60, 'Mode M', '0 = add, 1 = sub', 'slate'], ['x', 300, 20, 560, 60, 'XOR row: Bᵢ ⊕ M', 'inverts B when subtracting', 'amber'],
          ['f3', 100, 120, 160, 80, 'FA bit 3', 'sign bit', 'purple'], ['f2', 320, 120, 160, 80, 'FA bit 2', '', 'blue'], ['f1', 540, 120, 160, 80, 'FA bit 1', '', 'blue'], ['f0', 760, 120, 160, 80, 'FA bit 0', 'Cin = M', 'blue'],
          ['v', 100, 220, 160, 44, 'V = C₃ ⊕ C₄', 'overflow', 'red'], ['s', 320, 220, 600, 44, 'Sum S₃ S₂ S₁ S₀', '', 'green']],
        edges: [['m', 'x', ''], ['m', 'f0', 'C₀', { via: [[1020, 160]] }], ['x', 'f0', ''], ['x', 'f1', ''], ['x', 'f2', ''], ['x', 'f3', ''], ['f0', 'f1', 'C₁'], ['f1', 'f2', 'C₂'], ['f2', 'f3', 'C₃'], ['f3', 'v', 'C₄']]
      },
      legend: [['amber', 'Conditioning B for subtraction'], ['red', 'Signed overflow detection']]
    },
    D: {
      intro: 'Set A and B (signed, −8 … 7), choose add or subtract and step through the ripple: watch each full adder wait for the carry from its right. The last step compares ripple delay with carry lookahead.',
      whatif: 'Try 6 + 3: the true answer 9 does not fit in 4 signed bits, the sign bit flips and V = 1. Try −8 − 1, and 7 − (−1). Then try 3 − 5 (no overflow, negative result).',
      reality: 'The nanoprocessor’s 4-bit add/sub unit is exactly this circuit; its overflow and zero outputs drive LEDs and the jump logic.'
    },
    E: [
      ['Present operands', 'Load A and B as n-bit 2’s complement patterns.', 'Same bits can be read as signed or unsigned.', 'Registers', 'A, B', 'Bit vectors', 'Condition B.'],
      ['Condition B for the operation', 'XOR every Bᵢ with M; set C₀ = M.', 'A − B = A + B̄ + 1 reuses the adder.', 'XOR row', 'B, M', 'B′, C₀', 'Start adding.'],
      ['Ripple the carry', 'Each full adder computes Sᵢ and Cᵢ₊₁ once its carry-in is valid.', 'Carry dependency forms a chain.', 'Full adders', 'Aᵢ, B′ᵢ, Cᵢ', 'Sᵢ, Cᵢ₊₁', 'Next bit.'],
      ['Check flags', 'Overflow V = C₃ ⊕ C₄; zero Z = all sum bits 0; carry C₄ for unsigned.', 'Branch and error logic need status flags.', 'Flag logic', 'Carries, sum', 'V, Z, C, N', 'Use result.'],
      ['Speed up with lookahead', 'Compute Gᵢ = AᵢBᵢ and Pᵢ = Aᵢ ⊕ Bᵢ, then every carry in two levels.', 'Removes the O(n) ripple chain.', 'CLA unit', 'G, P, C₀', 'All carries at once', 'Faster clock.']
    ],
    F: [
      { term: 'Half adder', alias: ['ha'], def: 'Adds two bits: S = A ⊕ B, C = A·B.', purpose: 'Least-significant bit when there is no carry-in; building block for full adders.', how: 'One XOR and one AND gate.', example: '1 + 1 → S = 0, C = 1.', related: 'Full adder', deep: '<p>Two half adders and an OR gate make a full adder.</p>' },
      { term: 'Full adder', alias: ['fa'], def: 'Adds A, B and carry-in: S = A ⊕ B ⊕ Cin, Cout = AB + Cin(A ⊕ B).', purpose: 'One column of multi-bit addition.', how: 'Two half adders plus an OR gate.', example: '1 + 1 + 1 → S = 1, Cout = 1.', related: 'Ripple-carry adder', deep: '<p>Cout is the majority function of A, B, Cin.</p>' },
      { term: 'Ripple-carry adder', alias: ['rca'], def: 'n full adders chained, each carry-out feeding the next carry-in.', purpose: 'Simplest n-bit adder.', how: 'Delay ≈ 2n gate delays because carries ripple.', example: 'A 4-bit RCA needs about 8 gate delays for the final carry.', related: 'Carry-lookahead adder', deep: '<p>Area O(n), delay O(n).</p>' },
      { term: 'Carry-lookahead adder', alias: ['cla', 'generate', 'propagate'], def: 'Computes every carry directly from generate (Gᵢ = AᵢBᵢ) and propagate (Pᵢ = Aᵢ ⊕ Bᵢ) signals.', purpose: 'Remove the ripple delay.', how: 'c₂ = G₁ + P₁G₀ + P₁P₀c₀, etc.; two gate levels after G/P.', example: '4-bit CLA: about 4 gate delays regardless of the bit pattern.', related: 'Prefix adders', deep: '<p>Fan-in grows with width, so wide adders use hierarchical CLA blocks or parallel-prefix trees.</p>' },
      { term: '2’s complement', alias: ['twos complement', 'two’s complement', 'signed'], def: 'Signed representation where −x is formed by inverting all bits and adding 1; the MSB has weight −2ⁿ⁻¹.', purpose: 'One adder handles signed and unsigned numbers; single zero.', how: 'Range for n bits: −2ⁿ⁻¹ … 2ⁿ⁻¹ − 1.', example: '−3 in 4 bits: 0011 → 1100 → 1101.', related: 'Sign extension', deep: '<p>Sign extension copies the MSB into new high bits to widen a number without changing its value.</p>' },
      { term: 'Overflow', alias: ['signed overflow', 'v flag'], def: 'The true signed result is outside the representable range.', purpose: 'Detect wrong results.', how: 'V = Cₙ₋₁ ⊕ Cₙ; equivalently two same-sign operands give a different-sign result.', example: '0110 + 0011 = 1001 (6 + 3 → −7): overflow.', related: 'Carry flag', deep: '<p>The carry-out C₄ signals <i>unsigned</i> overflow; V signals <i>signed</i> overflow. They are different flags.</p>' },
      { term: 'Propagation delay', alias: ['gate delay', 'critical path'], def: 'Time from an input change to a stable output.', purpose: 'Determines the adder’s maximum clock rate.', how: 'Critical path of an RCA is the carry chain.', example: '32-bit RCA ≈ 64 gate delays.', related: 'Clock period', deep: '<p>The clock period must exceed the slowest combinational path plus flip-flop setup time.</p>' }
    ],
    G: function () {
      const A = VCS.adder, r1 = A.rca(5, 7, true), r2 = A.rca(6, 3, false), c = A.cla(0b0101, 0b0110, 0);
      const tr = r => `<div class="calc">${r.bits.slice().reverse().map(x => `bit ${x.i}: A=${x.a} B'=${x.b} Cin=${x.cin} → S=${x.s} Cout=${x.cout}`).join('\n')}</div>`;
      return {
        intro: 'Two 4-bit operations on the adder/subtractor, then the lookahead carries for a third.',
        steps: [
          ['5 − 7 (M = 1)', `<div class="calc">A = 5 = ${A.bin(5, 4)}, B = 7 = ${A.bin(7, 4)}\nB ⊕ 1111 = ${A.bin(~7, 4)}, C₀ = 1\n  ${A.bin(5, 4)}\n+ ${A.bin(~7, 4)}\n+    1\n= ${A.bin(r1.sum, 4)}  →  ${r1.ss}   (C₄ = ${r1.cout}, V = ${r1.overflow})</div>${tr(r1)}`],
          ['6 + 3 (M = 0)', `<div class="calc">  ${A.bin(6, 4)}\n+ ${A.bin(3, 4)}\n= ${A.bin(r2.sum, 4)}  →  read as signed: ${r2.ss}\nC₃ = ${r2.bits[3].cin}, C₄ = ${r2.cout} → V = C₃ ⊕ C₄ = <span class="hl">${r2.overflow}</span></div><p>Two positive operands produced a negative result: signed overflow. The real answer 9 needs 5 bits.</p>`],
          ['Lookahead carries for 0101 + 0110', `<div class="calc">G = A·B  (bit 3..0) = ${c.G.slice().reverse().join('')}\nP = A ⊕ B (bit 3..0) = ${c.P.slice().reverse().join('')}\n${c.terms.slice(0, 3).join('\n')}\nCarries c₄..c₀ = ${c.C.slice().reverse().join('')}</div>`]
        ],
        result: `<p>5 − 7 = <b>${r1.ss}</b> (${A.bin(r1.sum, 4)}, no overflow); 6 + 3 gives <b>${A.bin(r2.sum, 4)}</b> = ${r2.ss} with <b>V = 1</b>. The ripple adder’s worst case is ${r1.rippleDelay} gate delays; a 4-bit CLA needs about ${r1.claDelay}.</p>`,
        interpret: 'Subtraction needed no new hardware: XOR gates inverted B and M supplied the “+1”. Overflow is not the same as carry-out — 5 − 7 produced C₄ = 0 but is correct; 6 + 3 produced C₄ = 0 yet overflowed.',
        tryit: ['What is −8 − 1 in 4-bit 2’s complement, and is there overflow?', (() => { const r = VCS.adder.rca(-8, 1, true); return `<p>1000 + 1110 + 1 = <b>${VCS.adder.bin(r.sum, 4)}</b> = ${r.ss}; V = ${r.overflow} → overflow (−9 is below −8).</p>`; })()]
      };
    },
    H: {
      tables: [{ title: 'Adder architectures', head: ['Adder', 'Delay', 'Area', 'Idea'], rows: [['Ripple-carry', 'O(n)', 'O(n) — smallest', 'Chain full adders'], ['Carry-lookahead', 'O(log n) with blocks', 'Larger (wide fan-in)', 'Compute carries from G, P'], ['Carry-select', 'O(√n)', '≈ 2× RCA', 'Precompute both carry cases, mux'], ['Parallel-prefix (Kogge–Stone)', 'O(log n)', 'Largest', 'Tree of G/P combines']] },
        { title: 'Signed number representations (4 bits)', head: ['Representation', '−3', 'Range', 'Zeros', 'Add with one adder?'], rows: [['Sign-magnitude', '1011', '−7 … 7', 'Two (+0, −0)', 'No'], ['1’s complement', '1100', '−7 … 7', 'Two', 'Needs end-around carry'], ['2’s complement', '1101', '−8 … 7', 'One', 'Yes']] }],
      choose: { options: ['Ripple-carry', 'Carry-lookahead', 'Parallel-prefix'], questions: [['Is minimum area/power the priority (small FPGA lab, microcontroller)?', [3, 1, 0], [0, 2, 2], 'RCA uses the least hardware.'], ['Is the adder 32–64 bits on a high-speed critical path?', [0, 2, 3], [2, 1, 0], 'Logarithmic delay matters at width.'], ['Only 4–8 bits?', [2, 2, 0], [0, 1, 2], 'For small n the ripple chain is short anyway.']] }
    },
    I: {
      adv: [['Simple and regular', 'Copy one full adder n times.'], ['One unit for + and −', '2’s complement + XOR row.'], ['Flags for free', 'Carry, overflow, zero, negative.'], ['Scales in area linearly', 'RCA area O(n).']],
      dis: [['Ripple delay', 'O(n): bad for wide words.'], ['Overflow is silent', 'Must be checked explicitly.'], ['CLA fan-in', 'Wide gates for big n.'], ['Glitching', 'Sum bits change several times while carries settle.']],
      lim: [['Fixed width', 'Results outside range wrap around.'], ['Signed vs unsigned flags', 'Programmer must use the right one.'], ['Multiplication/division', 'Need many adders or iterations.']],
      apps: [['ALU', 'ADD, SUB, compare (SUB without storing).'], ['Program counter', 'PC + 1 incrementer.'], ['Address generation', 'Base + offset.'], ['DSP', 'Multiply–accumulate.'], ['Nanoprocessor', 'ADD and NEG instructions.']]
    },
    J: {
      defs: [['Full adder', `Adds ${kw('A, B and carry-in')}: S = A ⊕ B ⊕ Cin, Cout = AB + Cin(A ⊕ B).`], ['2’s complement', `−x = ${kw('invert all bits and add 1')}; MSB weight ${kw('−2ⁿ⁻¹')}.`], ['Overflow', `Signed result outside range; ${kw('V = Cₙ₋₁ ⊕ Cₙ')}.`]],
      two: [['Why is a ripple-carry adder slow?', `<p>Each stage waits for the ${kw('carry from the previous stage')}: delay grows ${kw('linearly')} with width.</p>`], ['How does one circuit subtract?', '<p>A − B = A + <mark class="kw">B̄ + 1</mark>: XOR B with M = 1 and use M as carry-in.</p>'], ['Range of an 8-bit 2’s complement number?', '<p><mark class="kw">−128 … 127</mark>.</p>']],
      five: [['Design a 4-bit adder/subtractor and explain overflow detection.', '<p>Diagram from Section C; equations for S, Cout; XOR row with M and C₀ = M; V = C₃ ⊕ C₄ with the 6 + 3 example (Section G).</p>'], ['Derive the carry-lookahead equations for c₁…c₃.', `<div class="calc">${VCS.adder.cla(0, 0, 0).terms.slice(0, 3).join('\n')}</div>`]],
      ten: [['Explain binary addition hardware from half adder to carry-lookahead, including 2’s complement subtraction, overflow and timing.', '<p>Half adder → full adder (truth table + equations) → RCA and delay → 2’s complement and subtraction circuit → flags (C, V, Z, N) with examples → CLA G/P derivation and delay comparison → applications → conclusion.</p>']],
      numerical: [['Compute −5 + (−4) in 4 bits and state V.', (() => { const r = VCS.adder.rca(-5, -4, false); return `<div class="calc">1011 + 1100 = ${VCS.adder.bin(r.sum, 4)} (C₄ = ${r.cout}) → ${r.ss}; V = <span class="hl">${r.overflow}</span> (−9 out of range)</div>`; })()], ['Gate delays of a 16-bit RCA if each full adder carry takes 2 gate delays?', '<div class="calc">16 × 2 = <span class="hl">32</span> gate delays</div>']],
      marks: '<ul class="mb-0"><li>Equations/truth tables: 3.</li><li>Circuit diagram: 3.</li><li>Worked binary example with carries: 2.</li><li>Overflow/CLA explanation: 2.</li></ul>',
      keywords: ['half adder', 'full adder', 'ripple carry', 'carry-in', 'carry-out', '2’s complement', 'overflow', 'generate', 'propagate', 'carry lookahead', 'propagation delay']
    },
    K: [
      { t: 'mcq', q: 'Sum output of a full adder is…', o: ['A·B·Cin', 'A ⊕ B ⊕ Cin', 'A + B + Cin (OR)', 'AB + Cin'], a: 1, why: 'Sum is 1 when an odd number of inputs are 1.', no: ['Only 1 when all three are 1.', null, 'OR is not addition.', 'That resembles carry.'] },
      { t: 'num', q: 'What is −6 in 4-bit 2’s complement, as an unsigned decimal value of the bit pattern?', a: 10, tol: 0, why: '6 = 0110 → 1001 + 1 = 1010 = 10 unsigned.' },
      { t: 'tf', q: 'True or false: a carry-out of 1 always means signed overflow.', a: false, why: 'False. 5 + (−3) = 0101 + 1101 = 1 0010 has C₄ = 1 but the signed result 2 is correct.' },
      { t: 'fill', q: 'Signed overflow V = C₃ ⊕ ____ for a 4-bit adder.', a: ['C4', 'C₄', 'carry out', 'cout'], why: 'Compare the carry into and out of the sign bit.' },
      { t: 'scn', q: 'Your 4-bit add/sub unit must compute A − B. What do you set?', o: ['M = 0, C₀ = 0', 'M = 1 so B is inverted and C₀ = 1', 'Swap A and B', 'Invert A'], a: 1, why: 'A + B̄ + 1 = A − B.', no: ['That adds.', null, 'Computes B − A only with negation.', 'Wrong operand.'] },
      { t: 'num', q: 'Range maximum of 6-bit 2’s complement?', a: 31, tol: 0, why: '2⁵ − 1 = 31.' },
      { t: 'mcq', q: 'Main advantage of carry lookahead over ripple carry?', o: ['Less area', 'Carries computed in constant levels instead of rippling', 'No XOR gates', 'Handles unsigned numbers only'], a: 1, why: 'G/P logic computes each carry directly.', no: ['CLA uses more area.', null, 'P uses XOR.', 'Works for both.'] },
      { t: 'order', q: 'Order the steps to subtract with the adder.', o: ['Set M = 1', 'XOR gates invert B', 'C₀ = 1 is added at bit 0', 'Carries ripple through all bits', 'Check V for overflow'], why: 'Mode → invert → +1 → ripple → flags.' },
      { t: 'match', q: 'Match the flag to its meaning.', o: [['C (carry)', 'Unsigned overflow / borrow'], ['V (overflow)', 'Signed result out of range'], ['Z (zero)', 'Result is 0'], ['N (negative)', 'MSB of result is 1']], why: 'Status flags used by branches.' },
      { t: 'tf', q: 'True or false: 2’s complement has a single representation for zero.', a: true, why: 'True — unlike sign-magnitude and 1’s complement.' },
      { t: 'num', q: '0111 + 0001 in 4-bit signed: what decimal value is the result read as?', a: -8, tol: 0, why: '1000 = −8: 7 + 1 overflows.' }
    ],
    L: { scenario: 'A first-year asks how a computer can subtract if it only has adders.', model: '<p>“Negative numbers are stored in <b>2’s complement</b>: to make −x, flip every bit and add 1, so −7 is 1001. Then A − B is just A + (−B). The circuit puts an XOR gate on each B wire: with the mode bit off they pass B unchanged, with it on they flip the bits, and the same mode bit is fed in as the first carry — that’s the ‘+1’. Each column is a full adder that waits for the carry from the column to its right, which is why it’s called ripple carry and gets slow for wide numbers. If two positives give a negative, the answer didn’t fit: the overflow flag compares the carry into and out of the sign bit.”</p>', checklist: ['2’s complement negation', 'A − B = A + B̄ + 1', 'XOR row + carry-in', 'Ripple carry and delay', 'Overflow detection'] },
    M: {
      myths: [['Carry-out = overflow.', 'Carry-out is unsigned overflow; V = C₃ ⊕ C₄ is signed overflow.', ''], ['Subtraction needs a separate subtractor.', '2’s complement reuses the adder.', ''], ['−x is just flipping the bits.', 'That is 1’s complement; add 1 for 2’s complement.', ''], ['All adders are equally fast.', 'RCA is O(n); CLA/prefix are O(log n).', ''], ['4-bit signed range is −7 … 7.', 'It is −8 … 7.', '']],
      sheet: { def: 'Full adders chained into a ripple-carry adder; XOR with M plus C₀ = M makes it an adder/subtractor in 2’s complement.', flow: 'A, B → B ⊕ M, C₀ = M → full adders ripple Cᵢ → S, C₄ → V = C₃ ⊕ C₄, Z', points: ['S = A ⊕ B ⊕ Cin; Cout = AB + Cin(A ⊕ B).', '−x = x̄ + 1; range −2ⁿ⁻¹ … 2ⁿ⁻¹ − 1.', 'V = Cₙ₋₁ ⊕ Cₙ (signed); C = Cₙ (unsigned).', 'RCA delay ≈ 2n gate delays.', 'CLA: Gᵢ = AᵢBᵢ, Pᵢ = Aᵢ ⊕ Bᵢ, Cᵢ₊₁ = Gᵢ + PᵢCᵢ.'], keywords: ['full adder', '2’s complement', 'ripple carry', 'overflow', 'carry lookahead'], formula: 'A − B = A + B̄ + 1' }
    }
  });
})();
