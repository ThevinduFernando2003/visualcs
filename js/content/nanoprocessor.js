/* VisualCS content — Build a 4-bit Nanoprocessor (sections A–M). Simulation: js/viz/nanoprocessor.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  /* ---- Nanoprocessor engine: 12-bit ISA, 8 × 4-bit registers (R0 = 0), 3-bit PC, 8-word ROM ----
     MOVI R,d : 10 RRR 000 dddd     ADD Ra,Rb : 00 AAA BBB 0000
     NEG R    : 01 RRR 000 0000     JZR R,d   : 11 RRR 0000 ddd                                    */
  const b = (x, n) => (x >>> 0).toString(2).padStart(n, '0').slice(-n);
  const s4 = u => (u & 8 ? u - 16 : u);
  function assemble(src) {
    const words = [], errors = [], asm = [];
    src.split('\n').forEach((raw, ln) => {
      const line = raw.replace(/[;#].*$/, '').trim(); if (!line) return;
      const m = line.toUpperCase().match(/^(MOVI|ADD|NEG|JZR)\s+R([0-7])\s*(?:,\s*(R?)(-?\d+))?$/);
      if (!m) { errors.push(`line ${ln + 1}: cannot parse “${raw.trim()}”`); return; }
      const [, op, r, isReg, arg] = m, R = +r, v = arg === undefined ? null : +arg;
      let w;
      if (op === 'MOVI') { if (v === null || isReg || v < -8 || v > 15) { errors.push(`line ${ln + 1}: MOVI needs a value 0…15 (or −8…−1)`); return; } w = (0b10 << 10) | (R << 7) | (v & 15); }
      else if (op === 'ADD') { if (!isReg) { errors.push(`line ${ln + 1}: ADD needs two registers`); return; } w = (R << 7) | (v << 4); }
      else if (op === 'NEG') { w = (0b01 << 10) | (R << 7); }
      else { if (v === null || isReg || v < 0 || v > 7) { errors.push(`line ${ln + 1}: JZR address must be 0…7`); return; } w = (0b11 << 10) | (R << 7) | v; }
      words.push(w); asm.push(line.toUpperCase().replace(/\s+/g, ' ').replace(/\s*,\s*/, ', '));
    });
    if (words.length > 8) errors.push(`program has ${words.length} instructions; the ROM holds 8`);
    while (words.length < 8) { words.push(0); asm.push('(empty: ADD R0, R0)'); }
    return { words: words.slice(0, 8), asm: asm.slice(0, 8), errors };
  }
  function decode(w) {
    const op = w >> 10, ra = (w >> 7) & 7, rb = (w >> 4) & 7, d4 = w & 15, d3 = w & 7;
    const name = ['ADD', 'NEG', 'MOVI', 'JZR'][op];
    return { op, name, ra, rb, d4, d3, text: op === 2 ? `MOVI R${ra}, ${d4}` : op === 0 ? `ADD R${ra}, R${rb}` : op === 1 ? `NEG R${ra}` : `JZR R${ra}, ${d3}`,
      // control signals produced by the instruction decoder
      regEnable: op === 3 ? null : ra, loadSel: op === 2 ? 'immediate' : 'add/sub', selA: op === 1 ? 0 : ra, selB: op === 1 ? ra : rb, sub: op === 1 ? 1 : 0, jumpCheck: op === 3 };
  }
  function run(words, maxSteps) {
    maxSteps = maxSteps || 40;
    const R = Array(8).fill(0); let pc = 0; const trace = []; let halted = false;
    for (let k = 0; k < maxSteps; k++) {
      const w = words[pc], d = decode(w), before = R.slice();
      let result = null, V = 0, Z = 0, nextPc = (pc + 1) & 7, jump = false;
      if (d.op === 2) result = d.d4;
      else if (d.op === 0 || d.op === 1) {
        const A = d.op === 1 ? 0 : R[d.ra], B = d.op === 1 ? R[d.ra] : R[d.rb];
        const Bc = d.sub ? (~B & 15) : B, raw = A + Bc + d.sub;
        result = raw & 15;
        const sa = s4(A), sb = s4(B), sr = s4(result);
        V = d.sub ? ((sa >= 0) !== (sb >= 0) && (sr >= 0) !== (sa >= 0) ? 1 : 0) : ((sa >= 0) === (sb >= 0) && (sr >= 0) !== (sa >= 0) ? 1 : 0);
        Z = result === 0 ? 1 : 0;
      } else { jump = R[d.ra] === 0; if (jump) nextPc = d.d3; }
      if (result !== null && d.ra !== 0) R[d.ra] = result; // R0 hard-wired to 0
      const selfLoop = d.op === 3 && jump && d.d3 === pc;
      trace.push({ step: k, pc, w, d, before, after: R.slice(), result, V, Z, jump, nextPc, selfLoop, wroteR0: result !== null && d.ra === 0 });
      pc = nextPc;
      if (selfLoop) { halted = true; break; }
    }
    return { trace, R, halted, pc };
  }
  const programs = {
    sum: { name: 'Sum 3 + 2 + 1 → R7', src: 'MOVI R1, 3    ; counter\nMOVI R2, 1\nNEG R2        ; R2 = -1\nADD R7, R1    ; R7 += R1\nADD R1, R2    ; R1 -= 1\nJZR R1, 7     ; done when R1 = 0\nJZR R0, 3     ; R0 is always 0: unconditional jump\nJZR R0, 7     ; halt (jump to itself)' },
    mul: { name: '3 × 2 by repeated addition', src: 'MOVI R1, 2    ; times\nMOVI R2, 3    ; value\nMOVI R3, 15   ; 1111 = -1\nADD R7, R2\nADD R1, R3\nJZR R1, 7\nJZR R0, 3\nJZR R0, 7' },
    down: { name: 'Count R7 down from 5', src: 'MOVI R7, 5\nMOVI R1, 15   ; -1\nADD R7, R1\nJZR R7, 5\nJZR R0, 2\nJZR R0, 5     ; halt' },
    ovf: { name: '7 + 1 overflows', src: 'MOVI R7, 7\nMOVI R1, 1\nADD R7, R1    ; 0111 + 0001 = 1000 = -8, V = 1\nJZR R0, 3' }
  };
  VCS.nano = { assemble, decode, run, programs, bin: b, s4 };

  VCS.defineTopic('nanoprocessor', {
    tagline: 'Eight 4-bit registers, an add/sub unit, a 3-bit program counter, an 8-word ROM and four instructions — small enough to understand completely, complete enough to <b>run real programs</b>.',
    A: {
      what: 'The nanoprocessor is a minimal 4-bit CPU built from the blocks of a digital-design course: a program counter (D flip-flops), a 3-bit adder to increment it, a program ROM, an instruction decoder, a register bank, multiplexers that route registers to an add/subtract unit, and jump logic. It executes MOVI, ADD, NEG and JZR.',
      why: 'Building a processor from gates shows that “a computer” is only combinational logic between registers, sequenced by a clock — the fetch–decode–execute cycle made physical.',
      problem: 'Combining adders, multiplexers, decoders and flip-flops so that a stored list of bit patterns controls what the hardware does each cycle.',
      where: 'Microcontrollers, the control units of every CPU, soft-core processors on FPGAs (MicroBlaze, RISC-V cores) — and the classic nanoprocessor design competition lab.',
      happens: 'Each clock cycle: the PC addresses the ROM → the 12-bit instruction reaches the decoder → the decoder sets register-select, add/sub, load-select, register-enable and jump-check signals → the result is written to a register at the clock edge → the PC loads PC + 1 or the jump address.',
      model: '<b>A recipe card machine:</b> a pointer (PC) shows which card to read; the card’s code tells the kitchen which bowls (registers) to combine and where to put the result; a special card says “if this bowl is empty, go to card 7”.',
      outcomes: ['Explain the role of every block in the datapath and control path.', 'Encode and decode the 12-bit instruction formats.', 'Trace a program cycle by cycle (PC, registers, flags).', 'Explain how JZR with R0 gives an unconditional jump and a halt.', 'Extend the design (new instructions, more registers, comparator, multiplier).']
    },
    B: {
      title: 'A tiny factory run by instruction cards',
      story: 'Workers stand at stations: a card reader (ROM), a foreman who reads each card (decoder), shelves with eight labelled boxes (registers), and one calculator (add/sub unit). A ticket counter (PC) tells the reader which card is next. The foreman shouts orders: “take box 7 and box 1 to the calculator, add, put the answer back in box 7.” A special card says: “if box 1 is empty, jump to card 7”.',
      life: [['🎫', 'Ticket counter', 'Program counter.'], ['🗃️', 'Card reader', 'Program ROM.'], ['🧑‍🏭', 'Foreman', 'Instruction decoder.'], ['📦', 'Eight boxes', 'Register bank (R0 is glued shut at 0).'], ['🧮', 'Calculator', 'Add/sub unit.']],
      tech: [['3-bit PC', 'Addresses 8 instructions', 'D flip-flops with reset.'], ['12-bit instruction', 'Opcode + register fields + data', 'Fixed format.'], ['Decoder outputs', 'Control signals', 'Register enable, selects, add/sub, load select, jump check.'], ['8-way 4-bit muxes', 'Choose operands', 'Register → add/sub unit.'], ['2-way muxes', 'Choose sources', 'Immediate vs result; PC + 1 vs jump.']],
      map: [['Reading the next card', 'Fetch', 'ROM[PC] → instruction bus.'], ['Foreman’s shouted orders', 'Decode', 'Bits → control signals.'], ['Doing the job', 'Execute + write back', 'Result stored at the clock edge.'], ['“Go to card 7 if empty”', 'Conditional branch', 'Zero check on the selected register.']],
      reality: 'Real CPUs add a memory interface, more instructions, pipelining and caches, but the datapath/control split and the fetch–decode–execute cycle are exactly the same.'
    },
    C: {
      intro: 'The nanoprocessor’s datapath (blue/green) and control (amber). Buses: 3-bit addresses, 4-bit data, 12-bit instructions.',
      math: `<div class="formula">MOVI R,d: <code>10 RRR 000 dddd</code> &nbsp; ADD Ra,Rb: <code>00 AAA BBB 0000</code> &nbsp; NEG R: <code>01 RRR 000 0000</code> &nbsp; JZR R,d: <code>11 RRR 0000 ddd</code></div>
        <div class="formula" style="font-size:1.05rem">PC ← (JZR ∧ R = 0) ? d : PC + 1 &nbsp;&nbsp; NEG R = 0 − R (add/sub in subtract mode with R0 as A) &nbsp;&nbsp; R0 ≡ 0</div>`,
      diagram: {
        w: 1100, h: 300, title: 'Nanoprocessor block diagram', desc: 'Program counter addresses the program ROM; the instruction goes to the decoder, which drives register selection muxes, the add/sub unit, the load multiplexer, register enables and jump logic. The next PC is chosen between PC plus one and the jump address.',
        nodes: [['pc', 20, 40, 130, 64, 'Program Counter', '3-bit, D-FFs', 'purple'], ['rom', 190, 40, 150, 64, 'Program ROM', '8 × 12-bit', 'blue'], ['dec', 380, 40, 170, 64, 'Instruction Decoder', 'control signals', 'amber'], ['reg', 600, 40, 170, 64, 'Register Bank', '8 × 4-bit', 'green'], ['mux', 820, 40, 150, 64, '2 × 8-way muxes', 'operand A, B', 'cyan'],
          ['au', 820, 170, 150, 64, 'Add/Sub unit', '4-bit, flags', 'p'], ['lm', 600, 170, 170, 64, 'Load mux', 'imm d / result', 'cyan'], ['jl', 380, 170, 170, 64, 'Jump logic', 'JZR and R = 0?', 'red'], ['nx', 190, 170, 150, 64, 'Next-PC mux', 'PC+1 / jump', 'cyan'], ['inc', 20, 170, 130, 64, '3-bit adder', 'PC + 1', 'purple']],
        edges: [['pc', 'rom', 'addr'], ['rom', 'dec', '12b'], ['dec', 'reg', 'enable'], ['reg', 'mux', '4b ×8'], ['mux', 'au', 'A, B'], ['au', 'lm', 'result'], ['lm', 'reg', 'data bus', { via: [[685, 140]] }], ['dec', 'jl', 'JZR, d'], ['jl', 'nx', 'jump'], ['pc', 'inc', ''], ['inc', 'nx', 'PC+1'], ['nx', 'pc', 'next', { via: [[265, 140], [85, 140]] }]]
      },
      legend: [['amber', 'Control'], ['green', 'State (registers)'], ['red', 'Branch decision']]
    },
    D: {
      intro: 'Choose a program (or edit the assembly and press <b>Assemble & run</b>). Each instruction takes two steps: <b>fetch/decode</b> (PC → ROM → decoder, control signals shown) and <b>execute</b> (operands through the muxes and add/sub unit, result written back, next PC chosen). The ROM marks the current instruction with ▶.',
      whatif: 'Try <b>7 + 1 overflows</b>: 0111 + 0001 = 1000 reads as −8 and the overflow LED lights. Write to R0 (e.g. MOVI R0, 5) — the write is ignored because R0 is hard-wired to 0, which is what makes “JZR R0, d” an unconditional jump.',
      reality: 'On the FPGA board R7 drives LEDs and the 7-segment display, and a slow clock (a counter) lets you watch each instruction execute.'
    },
    E: [
      ['Reset', 'PC and all registers cleared to 0 by the reset button.', 'Known starting state.', 'Reset logic', 'Button', 'PC = 0, R = 0', 'Fetch.'],
      ['Fetch', 'PC drives the ROM address; the 12-bit instruction appears on the instruction bus.', 'Instructions live in ROM.', 'PC + ROM', 'PC', 'Instruction word', 'Decode.'],
      ['Decode', 'The decoder splits opcode and fields and raises control signals.', 'Tells the datapath what to do this cycle.', 'Instruction decoder', '12-bit word', 'Register enable, mux selects, add/sub, load select, jump check', 'Execute.'],
      ['Execute', 'Muxes route operands to the add/sub unit (or the immediate is selected).', 'Produces the value to store.', 'Muxes + add/sub unit', 'Register values / immediate', 'Result, Z, V', 'Write back.'],
      ['Write back', 'At the clock edge the enabled register stores the data bus (except R0).', 'Updates state.', 'Register bank', 'Result', 'New register value', 'Next PC.'],
      ['Next PC', 'Jump logic: if JZR and the register is 0, PC ← d, else PC ← PC + 1.', 'Sequencing and branching.', 'Jump logic + 2-way mux', 'Zero check, d, PC + 1', 'New PC', 'Fetch again.']
    ],
    F: [
      { term: 'Program counter', alias: ['pc'], def: 'Register holding the address of the next instruction.', purpose: 'Sequences execution.', how: '3 D flip-flops with reset; loads PC + 1 or a jump address each cycle.', example: 'After instruction 4, PC = 5 unless a jump is taken.', related: 'Jump', deep: '<p>In bigger CPUs the PC increments by the instruction size (4 bytes in RISC-V).</p>' },
      { term: 'Instruction decoder', alias: ['control unit', 'decoder'], def: 'Combinational logic converting instruction bits to control signals.', purpose: 'Coordinates the datapath.', how: 'Opcode bits → which register to enable, mux selects, add/sub mode, load select, jump check.', example: 'ADD R7, R1 → enable R7, selA = 7, selB = 1, add mode, load = result.', related: 'Microprogramming', deep: '<p>Hardwired decoders are fast; microprogrammed control stores control words in a ROM instead.</p>' },
      { term: 'Register bank', alias: ['register file', 'registers'], def: 'Eight 4-bit registers with a 3-to-8 decoder selecting which one loads.', purpose: 'Fast storage of operands and results.', how: 'Register enable from decoder; R0 hard-wired to 0.', example: 'R7 output drives LEDs.', related: 'Multiplexer', deep: '<p>Real register files have multiple read ports (two muxes here) and one or more write ports.</p>' },
      { term: 'Immediate value', alias: ['immediate', 'literal', 'movi'], def: 'A constant encoded inside the instruction.', purpose: 'Load constants without memory.', how: 'Load mux selects the 4-bit d field instead of the add/sub result.', example: 'MOVI R1, 3 stores 0011.', related: 'Addressing modes', deep: '<p>Immediate addressing is one of the addressing modes in RISC-V (I-type instructions).</p>' },
      { term: 'Conditional jump', alias: ['jzr', 'branch'], def: 'Changes the PC only if a condition holds.', purpose: 'Loops and decisions.', how: 'JZR R, d: if R = 0 then PC ← d else PC ← PC + 1.', example: 'JZR R1, 7 leaves the loop when the counter reaches 0.', related: 'Unconditional jump', deep: '<p>JZR R0, d is unconditional because R0 is always 0; JZR R0, (own address) halts the processor.</p>' },
      { term: 'Datapath', alias: ['data path', 'bus'], def: 'The hardware that moves and transforms data: registers, buses, muxes, ALU.', purpose: 'Carries out instructions.', how: 'Controlled by signals from the decoder.', example: 'Register → mux → add/sub → load mux → register.', related: 'Control path', deep: '<p>Buses can be built with multiplexers or tri-state buffers; FPGAs prefer muxes.</p>' },
      { term: 'Fetch–decode–execute', alias: ['instruction cycle'], def: 'The repeating cycle every processor performs.', purpose: 'Runs stored programs.', how: 'Fetch instruction at PC → decode → execute/write back → update PC.', example: 'Here one full cycle happens per clock.', related: 'Pipelining', deep: '<p>Pipelining overlaps these phases of consecutive instructions.</p>' }
    ],
    G: function () {
      const N = VCS.nano, a = N.assemble(N.programs.sum.src), r = N.run(a.words);
      return {
        intro: 'Assemble and trace the program that adds 3 + 2 + 1 into R7.',
        steps: [
          ['Machine code', `<div class="table-wrap"><table class="data"><thead><tr><th>addr</th><th>assembly</th><th>12-bit word</th></tr></thead><tbody>${a.asm.map((s, i) => `<tr><td>${i}</td><td><code>${s}</code></td><td><code>${N.bin(a.words[i], 12).replace(/(..)(...)(...)(....)/, '$1 $2 $3 $4')}</code></td></tr>`).join('')}</tbody></table></div>`],
          ['Cycle-by-cycle trace', `<div class="calc">${r.trace.map(t => `PC=${t.pc}  ${t.d.text.padEnd(12)} ${t.result !== null ? `R${t.d.ra} ← ${t.result}` + (t.wroteR0 ? ' (ignored)' : '') : t.jump ? 'jump → ' + t.nextPc : 'no jump'}   R1=${t.after[1]} R2=${N.s4(t.after[2])} R7=${t.after[7]}`).join('\n')}</div>`],
          ['Why NEG R2 gives 1111', '<div class="calc">NEG computes 0 − R2 = 0000 + NOT(0001) + 1 = 0000 + 1110 + 1 = 1111 = −1</div>']
        ],
        result: `<p>The processor executed <b>${r.trace.length}</b> instructions (including the final halt) and finished with <b>R7 = ${r.R[7]}</b> = 3 + 2 + 1. ${r.halted ? 'It halted on “JZR R0, 7” jumping to itself.' : ''}</p>`,
        interpret: 'The loop body (ADD, ADD, JZR, JZR) ran three times. Because R0 is permanently 0, JZR R0 acts as an unconditional jump — the ISA has no separate JMP instruction.',
        tryit: ['Encode “ADD R3, R5” as a 12-bit word.', `<p>00 011 101 0000 = <b>${N.bin(N.assemble('ADD R3, R5').words[0], 12)}</b>.</p>`]
      };
    },
    H: {
      tables: [{ title: 'Nanoprocessor vs a real CPU (RISC-V RV32I)', head: ['Aspect', 'Nanoprocessor', 'RV32I'], rows: [['Word size', '4 bits', '32 bits'], ['Registers', '8 (R0 = 0)', '32 (x0 = 0)'], ['Instructions', '4', '≈ 40'], ['Instruction width', '12 bits', '32 bits'], ['Program memory', '8-word ROM', 'Byte-addressed memory'], ['Branches', 'JZR only', 'BEQ, BNE, BLT, … + JAL'], ['Pipeline', 'None (single cycle)', 'Typically 5 stages']] },
        { title: 'Bus implementation', head: ['Option', 'How', 'Pros', 'Cons'], rows: [['Multiplexers', 'k-way b-bit mux selects one source', 'Synthesises well on FPGAs', 'Wide muxes cost LUTs'], ['Tri-state buffers', 'Each source drives the bus when enabled', 'Fewer wires on chips', 'Contention if two drive at once; FPGA fabric lacks internal tri-states']] }],
      choose: { options: ['Add an instruction', 'Add registers', 'Widen the data path'], questions: [['Do programs run out of operations (e.g. need SUB, compare)?', [3, 0, 1], [0, 2, 1], 'Spare opcodes are needed — widen the opcode field.'], ['Do programs run out of storage?', [0, 3, 0], [2, 0, 1], 'More registers need wider register fields.'], ['Do values overflow 4 bits?', [0, 0, 3], [1, 1, 0], 'Widen registers and the add/sub unit.']] }
    },
    I: {
      adv: [['Fully understandable', 'Every signal can be traced.'], ['Single-cycle', 'Simple control: one instruction per clock.'], ['Reuses lab blocks', 'RCA, muxes, decoders, D-FFs, LUT ROM.'], ['Hard-wired R0', 'Free unconditional jump and zero source.']],
      dis: [['4-bit data', 'Range −8 … 7.'], ['8 instructions of ROM', 'Very short programs.'], ['No data memory', 'Only registers.'], ['Single-cycle clock', 'Clock limited by the slowest instruction path.']],
      lim: [['No subroutines or stack', 'No call/return.'], ['Only one condition', 'Zero test.'], ['Program fixed at synthesis', 'ROM contents baked into the bitstream.']],
      apps: [['Teaching computer organisation', 'Datapath + control.'], ['FPGA soft cores', 'Same structure, bigger.'], ['Embedded controllers', 'Simple sequencers.'], ['Design competition extensions', 'Comparator, multiplier, 7-segment output.']]
    },
    J: {
      defs: [['Program counter', `Register holding the ${kw('address of the next instruction')}.`], ['Instruction decoder', `Logic converting ${kw('opcode bits')} into ${kw('control signals')}.`], ['Datapath', `Registers, buses, ${kw('multiplexers')} and the ${kw('add/sub unit')} that process data.`]],
      two: [['Why is R0 hard-wired to 0?', `<p>Gives a constant ${kw('zero source')}, making ${kw('JZR R0, d')} an unconditional jump and NEG possible as 0 − R.</p>`], ['What does the load-select multiplexer choose between?', '<p>The <mark class="kw">immediate value</mark> (MOVI) and the <mark class="kw">add/sub result</mark> (ADD, NEG).</p>'], ['How is a halt implemented?', '<p><mark class="kw">JZR R0, own address</mark>: an infinite self-jump.</p>']],
      five: [['Draw and explain the nanoprocessor block diagram.', '<p>Section C diagram; describe PC, ROM, decoder, register bank, muxes, add/sub, load mux, jump logic, next-PC mux; bus widths 3/4/12.</p>'], ['Encode the program that sums 3 + 2 + 1 and trace it.', '<p>Section G machine code and trace.</p>']],
      ten: [['Design a 4-bit processor that executes MOVI, ADD, NEG and JZR. Describe each component, the instruction formats, the control signals per instruction and trace a program.', '<p>Requirements → instruction formats → component design (add/sub from RCA, 3-bit adder, PC with D-FFs, k-way b-bit muxes, register bank with 3-to-8 decoder, ROM LUT) → control signal table per instruction → datapath diagram → program trace → testing on the board → possible extensions.</p>']],
      numerical: [['Decode 100110000101.', (() => { const d = VCS.nano.decode(0b100110000101); return `<div class="calc">10 011 000 0101 → <span class="hl">${d.text}</span></div>`; })()], ['How many bits does the PC need for a 16-instruction ROM?', '<div class="calc">log₂ 16 = <span class="hl">4</span></div>']],
      marks: '<ul class="mb-0"><li>Block diagram: 3.</li><li>Instruction formats: 2.</li><li>Control signals: 2.</li><li>Program trace: 3.</li></ul>',
      keywords: ['program counter', 'program ROM', 'instruction decoder', 'register bank', 'multiplexer', 'add/sub unit', 'immediate', 'jump', 'fetch–decode–execute', 'control signals']
    },
    K: [
      { t: 'mcq', q: 'Which instruction format is MOVI?', o: ['00 AAA BBB 0000', '10 RRR 000 dddd', '01 RRR 000 0000', '11 RRR 0000 ddd'], a: 1, why: 'Opcode 10, register, 4-bit immediate.', no: ['ADD.', null, 'NEG.', 'JZR.'] },
      { t: 'tf', q: 'True or false: MOVI R0, 5 changes R0 to 5.', a: false, why: 'False — R0 is hard-wired to 0; the write is ignored.' },
      { t: 'num', q: 'After NEG on a register holding 3, what unsigned value does the 4-bit register hold?', a: 13, tol: 0, why: '−3 = 1101 = 13 unsigned.' },
      { t: 'fill', q: 'The ____ decides whether the next PC is PC + 1 or the jump address.', a: ['jump logic', 'next-pc mux', '2-way 3-bit mux', 'multiplexer'], why: 'Jump flag drives the 2-way 3-bit mux.' },
      { t: 'scn', q: 'You need an unconditional jump to address 3 but the ISA has only JZR. What do you write?', o: ['JZR R7, 3', 'JZR R0, 3', 'MOVI PC, 3', 'ADD R0, R3'], a: 1, why: 'R0 is always 0, so the jump is always taken.', no: ['Only if R7 = 0.', null, 'PC is not a register operand.', 'Does nothing.'] },
      { t: 'num', q: 'How many 12-bit instructions does a ROM addressed by a 3-bit PC hold?', a: 8, tol: 0, why: '2³ = 8.' },
      { t: 'mcq', q: 'Which component increments the PC?', o: ['The 4-bit add/sub unit', 'A dedicated 3-bit adder', 'The instruction decoder', 'The ROM'], a: 1, why: 'A separate 3-bit adder computes PC + 1 every cycle.', no: ['That is for data.', null, 'Generates control.', 'Stores instructions.'] },
      { t: 'order', q: 'Order one instruction cycle.', o: ['PC addresses ROM', 'Decoder generates control signals', 'Muxes route operands to add/sub', 'Result written to register at clock edge', 'PC loads PC + 1 or jump address'], why: 'Fetch → decode → execute → write back → next PC.' },
      { t: 'match', q: 'Match instruction to effect.', o: [['MOVI R, d', 'R ← d'], ['ADD Ra, Rb', 'Ra ← Ra + Rb'], ['NEG R', 'R ← −R'], ['JZR R, d', 'If R = 0 then PC ← d']], why: 'The four-instruction ISA.' },
      { t: 'mcq', q: 'MOVI R7, 7 then ADD R7, R1 with R1 = 1 sets which flag?', o: ['Zero', 'Overflow', 'None', 'Carry only'], a: 1, why: '0111 + 0001 = 1000 = −8: signed overflow.', no: ['Result is not 0.', null, 'Overflow occurs.', 'C₄ = 0 here.'] },
      { t: 'tf', q: 'True or false: the nanoprocessor executes one instruction per clock cycle.', a: true, why: 'True — it is a single-cycle design.' }
    ],
    L: { scenario: 'Explain to a friend how a handful of lab components becomes a working computer.', model: '<p>“The program is just 12-bit patterns in a ROM. A <b>program counter</b> made of flip-flops points to one of them. The <b>decoder</b> looks at the first two bits to know which instruction it is and sets switches: which register to read (two big multiplexers), whether the adder adds or subtracts, whether to store a constant from the instruction or the adder’s result, and which register gets written. At the clock edge the result is stored and the PC moves on — normally PC + 1 from a little adder, but JZR can load a new address if a register is zero. Since R0 is always zero, ‘JZR R0’ is a plain jump. Fetch, decode, execute, repeat — that’s every CPU.”</p>', checklist: ['Program in ROM', 'PC selects instruction', 'Decoder → control signals', 'Muxes + add/sub', 'Write at clock edge', 'PC + 1 or jump'] },
    M: {
      myths: [['The decoder does the arithmetic.', 'It only produces control signals; the add/sub unit computes.', ''], ['A jump instruction is required for loops.', 'JZR R0, d is an unconditional jump.', ''], ['Registers update immediately.', 'They load at the clock edge.', ''], ['NEG needs its own circuit.', 'It is 0 − R on the same add/sub unit.', ''], ['ROM can be written by the program.', 'It is read-only program memory.', '']],
      sheet: { def: '4-bit single-cycle CPU: PC → ROM → decoder → muxes → add/sub → load mux → register bank; jump logic picks the next PC.', flow: 'PC → ROM[PC] → decode → operands → add/sub or immediate → write register → PC + 1 / jump', points: ['MOVI 10 RRR 000 dddd; ADD 00 AAA BBB 0000.', 'NEG 01 RRR 000 0000; JZR 11 RRR 0000 ddd.', 'R0 ≡ 0 → JZR R0, d = jump; self-jump = halt.', 'NEG = 0 − R in subtract mode.', 'Flags: zero, overflow.'], keywords: ['program counter', 'decoder', 'register bank', 'multiplexer', 'jump'], formula: 'PC ← (JZR ∧ R = 0) ? d : PC + 1' }
    }
  });
})();
