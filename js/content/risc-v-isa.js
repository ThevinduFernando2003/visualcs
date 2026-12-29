/* VisualCS content — RISC-V Instruction Set & Addressing (sections A–M). Simulation: js/viz/risc-v-isa.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  /* ---- RV32I subset: assembler, encoder and single-cycle executor ---- */
  const ABI = ['zero', 'ra', 'sp', 'gp', 'tp', 't0', 't1', 't2', 's0', 's1', 'a0', 'a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 's2', 's3', 's4', 's5', 's6', 's7', 's8', 's9', 's10', 's11', 't3', 't4', 't5', 't6'];
  const reg = r => { r = r.trim().toLowerCase(); if (r === 'fp') return 8; const i = ABI.indexOf(r); if (i >= 0) return i; const m = r.match(/^x(\d+)$/); if (m && +m[1] < 32) return +m[1]; throw new Error('unknown register ' + r); };
  const OPS = {
    add: ['R', 0b0110011, 0, 0], sub: ['R', 0b0110011, 0, 0b0100000], sll: ['R', 0b0110011, 1, 0], slt: ['R', 0b0110011, 2, 0], xor: ['R', 0b0110011, 4, 0], srl: ['R', 0b0110011, 5, 0], or: ['R', 0b0110011, 6, 0], and: ['R', 0b0110011, 7, 0],
    addi: ['I', 0b0010011, 0], slti: ['I', 0b0010011, 2], xori: ['I', 0b0010011, 4], ori: ['I', 0b0010011, 6], andi: ['I', 0b0010011, 7], slli: ['I', 0b0010011, 1], srli: ['I', 0b0010011, 5],
    lw: ['IL', 0b0000011, 2], jalr: ['IJ', 0b1100111, 0], sw: ['S', 0b0100011, 2],
    beq: ['B', 0b1100011, 0], bne: ['B', 0b1100011, 1], blt: ['B', 0b1100011, 4], bge: ['B', 0b1100011, 5],
    lui: ['U', 0b0110111], auipc: ['U', 0b0010111], jal: ['J', 0b1101111]
  };
  const MODE = { R: 'Register', I: 'Immediate', IL: 'Base + offset', IJ: 'Register-indirect (base + offset)', S: 'Base + offset', B: 'PC-relative', U: 'Immediate (upper 20 bits)', J: 'PC-relative' };
  const num = s => { s = String(s).trim().toLowerCase(); const neg = s.startsWith('-'); if (neg) s = s.slice(1); const v = s.startsWith('0x') ? parseInt(s, 16) : s.startsWith('0b') ? parseInt(s.slice(2), 2) : parseInt(s, 10); if (isNaN(v)) throw new Error('bad number ' + s); return neg ? -v : v; };
  const u32 = x => x >>> 0, hex = x => '0x' + u32(x).toString(16).padStart(8, '0');
  const bits = (x, n) => (u32(x) & (n === 32 ? 0xffffffff : (1 << n) - 1)).toString(2).padStart(n, '0');
  const sext = (v, n) => (v << (32 - n)) >> (32 - n);
  function assemble(src) {
    const lines = [], labels = {}, errors = [];
    src.split('\n').forEach((raw, ln) => {
      let l = raw.replace(/#.*$/, '').trim(); if (!l) return;
      const lab = l.match(/^([A-Za-z_]\w*):\s*(.*)$/); if (lab) { labels[lab[1]] = lines.length * 4; l = lab[2].trim(); if (!l) return; }
      lines.push({ l, ln: ln + 1 });
    });
    const prog = lines.map((x, k) => {
      const pc = k * 4;
      try {
        const m = x.l.match(/^(\w+)\s*(.*)$/), op = m[1].toLowerCase(), def = OPS[op];
        if (!def) throw new Error('unsupported instruction ' + op);
        const a = m[2].split(',').map(s => s.trim()).filter(Boolean);
        const target = s => (/^[A-Za-z_]\w*$/.test(s) && !(s.toLowerCase() in OPS) ? (s in labels ? labels[s] - pc : (() => { throw new Error('unknown label ' + s); })()) : num(s));
        const [fmt, opc, f3, f7] = def; let F = { op, fmt, opcode: opc, f3, f7, text: x.l.replace(/\s+/g, ' '), pc };
        const memArg = s => { const mm = s.match(/^(-?\w+)\((\w+)\)$/); if (!mm) throw new Error('expected offset(register)'); return [num(mm[1]), reg(mm[2])]; };
        if (fmt === 'R') Object.assign(F, { rd: reg(a[0]), rs1: reg(a[1]), rs2: reg(a[2]) });
        else if (fmt === 'I') Object.assign(F, { rd: reg(a[0]), rs1: reg(a[1]), imm: num(a[2]) });
        else if (fmt === 'IL') { const [o, r] = memArg(a[1]); Object.assign(F, { rd: reg(a[0]), rs1: r, imm: o }); }
        else if (fmt === 'IJ') { const [o, r] = memArg(a[1]); Object.assign(F, { rd: reg(a[0]), rs1: r, imm: o }); }
        else if (fmt === 'S') { const [o, r] = memArg(a[1]); Object.assign(F, { rs2: reg(a[0]), rs1: r, imm: o }); }
        else if (fmt === 'B') Object.assign(F, { rs1: reg(a[0]), rs2: reg(a[1]), imm: target(a[2]) });
        else if (fmt === 'U') Object.assign(F, { rd: reg(a[0]), imm: num(a[1]) });
        else if (fmt === 'J') Object.assign(F, { rd: a.length > 1 ? reg(a[0]) : 1, imm: target(a[a.length - 1]) });
        if ((fmt === 'I' || fmt === 'IL' || fmt === 'IJ' || fmt === 'S') && (F.imm < -2048 || F.imm > 2047)) throw new Error('12-bit immediate out of range (−2048…2047)');
        if (op === 'slli' || op === 'srli') F.imm &= 31;
        F.word = encode(F); F.fields = fields(F); F.mode = MODE[fmt];
        return F;
      } catch (e) { errors.push(`line ${x.ln}: ${e.message}`); return null; }
    }).filter(Boolean);
    return { prog, labels, errors };
  }
  function encode(F) {
    const { opcode: o, f3 = 0, f7 = 0, rd = 0, rs1 = 0, rs2 = 0 } = F, imm = F.imm | 0;
    switch (F.fmt) {
      case 'R': return u32((f7 << 25) | (rs2 << 20) | (rs1 << 15) | (f3 << 12) | (rd << 7) | o);
      case 'I': case 'IL': case 'IJ': return u32(((imm & 0xfff) << 20) | (rs1 << 15) | (f3 << 12) | (rd << 7) | o);
      case 'S': return u32((((imm >> 5) & 0x7f) << 25) | (rs2 << 20) | (rs1 << 15) | (f3 << 12) | ((imm & 0x1f) << 7) | o);
      case 'B': return u32((((imm >> 12) & 1) << 31) | (((imm >> 5) & 0x3f) << 25) | (rs2 << 20) | (rs1 << 15) | (f3 << 12) | (((imm >> 1) & 0xf) << 8) | (((imm >> 11) & 1) << 7) | o);
      case 'U': return u32(((imm & 0xfffff) << 12) | (rd << 7) | o);
      case 'J': return u32((((imm >> 20) & 1) << 31) | (((imm >> 1) & 0x3ff) << 21) | (((imm >> 11) & 1) << 20) | (((imm >> 12) & 0xff) << 12) | (rd << 7) | o);
    }
  }
  /** Field list [name, bitsString, meaning, kind] from MSB to LSB for the encoding diagram. */
  function fields(F) {
    const w = F.word, g = (hi, lo) => bits(w >>> lo, hi - lo + 1), r = n => 'x' + n + ' (' + ABI[n] + ')';
    const T = {
      R: [['funct7', g(31, 25), F.f7 ? 'SUB/alt' : 'normal', 'f'], ['rs2', g(24, 20), r(F.rs2), 'r'], ['rs1', g(19, 15), r(F.rs1), 'r'], ['funct3', g(14, 12), F.op, 'f'], ['rd', g(11, 7), r(F.rd), 'd'], ['opcode', g(6, 0), 'R-type', 'o']],
      I: [['imm[11:0]', g(31, 20), String(F.imm), 'i'], ['rs1', g(19, 15), r(F.rs1), 'r'], ['funct3', g(14, 12), F.op, 'f'], ['rd', g(11, 7), r(F.rd), 'd'], ['opcode', g(6, 0), 'I-type', 'o']],
      S: [['imm[11:5]', g(31, 25), '', 'i'], ['rs2', g(24, 20), r(F.rs2), 'r'], ['rs1', g(19, 15), r(F.rs1), 'r'], ['funct3', g(14, 12), F.op, 'f'], ['imm[4:0]', g(11, 7), 'offset ' + F.imm, 'i'], ['opcode', g(6, 0), 'S-type', 'o']],
      B: [['imm[12|10:5]', g(31, 25), '', 'i'], ['rs2', g(24, 20), r(F.rs2), 'r'], ['rs1', g(19, 15), r(F.rs1), 'r'], ['funct3', g(14, 12), F.op, 'f'], ['imm[4:1|11]', g(11, 7), 'offset ' + F.imm, 'i'], ['opcode', g(6, 0), 'B-type', 'o']],
      U: [['imm[31:12]', g(31, 12), String(F.imm), 'i'], ['rd', g(11, 7), r(F.rd), 'd'], ['opcode', g(6, 0), 'U-type', 'o']],
      J: [['imm[20|10:1|11|19:12]', g(31, 12), 'offset ' + F.imm, 'i'], ['rd', g(11, 7), r(F.rd), 'd'], ['opcode', g(6, 0), 'J-type', 'o']]
    };
    return T[{ IL: 'I', IJ: 'I' }[F.fmt] || F.fmt];
  }
  function run(prog, mem0, maxSteps) {
    maxSteps = maxSteps || 80;
    const x = Array(32).fill(0), mem = Object.assign({}, mem0 || {}), trace = [];
    x[2] = 0x400; // sp
    let pc = 0, halted = false;
    for (let k = 0; k < maxSteps; k++) {
      const F = prog[pc / 4]; if (!F) { halted = true; break; }
      const before = x.slice(), a = x[F.rs1 || 0] | 0, b = x[F.rs2 || 0] | 0; let next = pc + 4, wr = null, mw = null, addr = null, taken = null, note = '';
      switch (F.op) {
        case 'add': wr = a + b; break; case 'sub': wr = a - b; break; case 'and': wr = a & b; break; case 'or': wr = a | b; break; case 'xor': wr = a ^ b; break;
        case 'slt': wr = a < b ? 1 : 0; break; case 'sll': wr = a << (b & 31); break; case 'srl': wr = a >>> (b & 31); break;
        case 'addi': wr = a + F.imm; break; case 'slti': wr = a < F.imm ? 1 : 0; break; case 'xori': wr = a ^ F.imm; break; case 'ori': wr = a | F.imm; break; case 'andi': wr = a & F.imm; break;
        case 'slli': wr = a << F.imm; break; case 'srli': wr = a >>> F.imm; break;
        case 'lw': addr = (a + F.imm) | 0; wr = mem[addr] | 0; note = `address = x${F.rs1} + ${F.imm} = ${hex(addr)}`; break;
        case 'sw': addr = (a + F.imm) | 0; mw = [addr, b]; note = `address = x${F.rs1} + ${F.imm} = ${hex(addr)}`; break;
        case 'beq': taken = a === b; break; case 'bne': taken = a !== b; break; case 'blt': taken = a < b; break; case 'bge': taken = a >= b; break;
        case 'lui': wr = F.imm << 12; break; case 'auipc': wr = pc + (F.imm << 12); break;
        case 'jal': wr = pc + 4; next = pc + F.imm; note = `target = PC + ${F.imm} = ${hex(next)}`; break;
        case 'jalr': wr = pc + 4; next = (a + F.imm) & ~1; note = `target = x${F.rs1} + ${F.imm} = ${hex(next)}`; break;
      }
      if (taken !== null) { if (taken) next = pc + F.imm; note = `${taken ? 'taken' : 'not taken'}: target = PC + ${F.imm} = ${hex(pc + F.imm)}`; }
      if (wr !== null && F.rd) x[F.rd] = wr | 0;
      if (mw) mem[mw[0]] = mw[1] | 0;
      const self = next === pc;
      trace.push({ pc, F, before, after: x.slice(), wrote: wr !== null && F.rd ? F.rd : -1, mw, addr, taken, next, note, self });
      pc = next; if (self) { halted = true; break; }
    }
    return { trace, x, mem, halted };
  }
  const programs = {
    sum: { name: 'Sum an array (loop)', mem: { 0x100: 5, 0x104: 12, 0x108: -3, 0x10c: 8 }, src: 'addi t0, zero, 0x100   # t0 = &a[0]\naddi t1, zero, 4       # n = 4\naddi a0, zero, 0       # sum = 0\nloop: lw t2, 0(t0)     # base + offset\nadd a0, a0, t2\naddi t0, t0, 4         # next word\naddi t1, t1, -1\nbne t1, zero, loop     # PC-relative\nsw a0, 0(t0)           # store sum after the array\ndone: jal zero, done   # halt' },
    call: { name: 'Function call (jal / jalr)', mem: {}, src: 'addi a0, zero, 7\njal ra, double     # ra = return address\naddi a1, a0, 0\ndone: jal zero, done\ndouble: add a0, a0, a0\njalr zero, 0(ra)   # return (register-indirect)' },
    big: { name: 'Build a 32-bit constant (lui + addi)', mem: {}, src: 'lui t0, 0x12345     # upper 20 bits\naddi t0, t0, 0x678  # lower 12 bits\nslli t1, t0, 4\nsrli t2, t0, 12\ndone: jal zero, done' }
  };
  VCS.rv = { assemble, encode, run, programs, ABI, hex, bits, sext, MODE };

  VCS.defineTopic('risc-v-isa', {
    tagline: 'An instruction set is the contract between software and hardware. RISC-V packs every instruction into <b>32 bits</b> using just six formats — and the fields always sit in the same places.',
    A: {
      what: 'RISC-V is an open, load–store, reduced instruction set architecture. RV32I has 32 integer registers (x0 is always 0), 32-bit fixed-length instructions in six formats (R, I, S, B, U, J), and a small set of addressing modes: register, immediate, base + offset, PC-relative and register-indirect.',
      why: 'The ISA defines what a program can ask the hardware to do. A clean, regular encoding makes decoding fast and pipelining easy, and an open standard lets anyone build compatible processors.',
      problem: 'Encoding operations, registers and constants compactly so that hardware can decode them quickly and compilers can target them easily.',
      where: 'Microcontrollers (ESP32-C3, GD32V), SoCs, the SweRV/VeeR cores used in teaching labs, Linux-capable application processors, and as the reference ISA for teaching computer architecture.',
      happens: 'The PC fetches a 32-bit word; the 7-bit opcode identifies the format; register fields rs1/rs2/rd are read directly; the immediate is reassembled and sign-extended; the ALU computes a result, an address or a branch target; memory is accessed (loads/stores only); the result is written to rd; the PC advances by 4 or jumps.',
      model: '<b>A standard form:</b> every instruction is a form with boxes in fixed positions — the clerk (decoder) always finds the “action” box in the same corner, so processing is quick.',
      outcomes: ['Identify R, I, S, B, U and J formats and encode an instruction to binary/hex.', 'Explain each addressing mode with an example.', 'Explain why x0 is hard-wired to zero and how pseudo-instructions use it.', 'Trace a short loop with loads, stores and branches.', 'Explain why immediates are split and sign-extended.']
    },
    B: {
      title: 'A standard delivery form',
      story: 'A courier company processes millions of forms a day, so every form has the same layout: the service code is always bottom-right, the sender and receiver boxes are always in the same place. Different services (letters, parcels, returns) use slightly different forms, but the shared boxes never move, so sorting machines can start reading before they know the service. That is RISC-V’s encoding philosophy.',
      life: [['📮', 'Service code', 'Opcode (bits 6–0).'], ['🏠', 'Sender/receiver boxes', 'rs1, rs2, rd fields at fixed positions.'], ['🔢', 'Amount box', 'Immediate value.'], ['📍', '“Deliver 3 doors further”', 'PC-relative branch.'], ['🗺️', '“Address in the envelope”', 'Register-indirect jump.']],
      tech: [['R', 'register–register', 'add, sub, and, or, slt'], ['I', 'immediate / loads / jalr', 'addi, lw, jalr'], ['S', 'stores', 'sw'], ['B', 'conditional branches', 'beq, bne, blt'], ['U / J', 'upper immediate / jumps', 'lui, auipc, jal']],
      map: [['Same box positions on every form', 'rs1, rs2, rd and opcode never move', 'Registers can be read in parallel with decoding.'], ['Amount split across two boxes', 'S/B immediates split around rd’s slot', 'Keeps register fields fixed.'], ['Delivery relative to current door', 'PC-relative offset', 'Position-independent code.']],
      reality: 'Real RISC-V cores add extensions: M (multiply), A (atomics), F/D (floating point), C (16-bit compressed instructions), V (vectors). RV32I alone is enough to run C programs.'
    },
    C: {
      intro: 'The six formats share the opcode, register and funct3 positions; immediates fill whatever bits are left, with the sign bit always in bit 31.',
      math: `<div class="formula"><code>R: funct7 | rs2 | rs1 | funct3 | rd | opcode</code> &nbsp; <code>I: imm[11:0] | rs1 | funct3 | rd | opcode</code></div>
        <div class="formula"><code>S: imm[11:5] | rs2 | rs1 | funct3 | imm[4:0] | opcode</code> &nbsp; <code>B: imm[12|10:5] | rs2 | rs1 | f3 | imm[4:1|11] | opcode</code></div>
        <div class="formula" style="font-size:1.05rem"><code>U: imm[31:12] | rd | opcode</code> &nbsp; <code>J: imm[20|10:1|11|19:12] | rd | opcode</code> &nbsp;&nbsp; load/store address = x[rs1] + sext(imm) &nbsp; branch target = PC + sext(imm)</div>`,
      diagram: {
        w: 1100, h: 230, title: 'Single-cycle RISC-V datapath', desc: 'PC addresses instruction memory; the instruction is decoded; register file reads rs1 and rs2; the immediate generator sign-extends; the ALU computes; data memory is accessed for loads and stores; the result is written back; the next PC is PC plus 4 or the branch or jump target.',
        nodes: [['pc', 20, 80, 110, 70, 'PC', '', 'purple'], ['im', 160, 80, 140, 70, 'Instruction memory', '32-bit word', 'blue'], ['rf', 340, 30, 150, 80, 'Register file', 'x0–x31, x0 = 0', 'green'], ['ig', 340, 140, 150, 70, 'Imm generator', 'reassemble + sign-extend', 'amber'],
          ['alu', 530, 80, 130, 70, 'ALU', '+ − & | < <<', 'p'], ['dm', 700, 80, 150, 70, 'Data memory', 'lw / sw only', 'cyan'], ['wb', 890, 80, 90, 70, 'Write back', 'to rd', 'green'], ['np', 990, 160, 100, 64, 'Next PC', 'PC+4 / target', 'red']],
        edges: [['pc', 'im', ''], ['im', 'rf', 'rs1 rs2 rd'], ['im', 'ig', 'imm bits'], ['rf', 'alu', ''], ['ig', 'alu', ''], ['alu', 'dm', 'address'], ['dm', 'wb', ''], ['wb', 'rf', 'rd', { via: [[935, 20], [415, 20]] }], ['alu', 'np', 'target', { via: [[595, 190]] }], ['np', 'pc', '', { via: [[1040, 226], [75, 226]] }]]
      },
      legend: [['amber', 'Immediates: rebuilt from scattered bits'], ['cyan', 'Only loads and stores touch memory']]
    },
    D: {
      intro: 'Pick a program (or write your own RV32I and press <b>Assemble & run</b>). Each instruction gets two steps: <b>encode/decode</b> shows the 32-bit word split into its coloured fields; <b>execute</b> shows the addressing mode, the computation and the register/memory changes.',
      whatif: 'Change <code>bne t1, zero, loop</code> to <code>beq</code> and see the loop exit immediately. Try an immediate larger than 2047 in <code>addi</code> — the assembler refuses, which is why <code>lui</code> exists.',
      reality: 'The assembler here produces the same machine code as the GNU toolchain for these instructions — compare with <code>riscv64-unknown-elf-objdump -d</code>.'
    },
    E: [
      ['Fetch', 'Read the 32-bit instruction at PC from instruction memory.', 'Fixed length makes the next PC easy (PC + 4).', 'PC + I-memory', 'PC', 'Instruction word', 'Decode.'],
      ['Decode the format', 'opcode (bits 6–0) selects R/I/S/B/U/J; funct3/funct7 select the operation.', 'Fields sit in fixed places, so registers can be read before decoding finishes.', 'Control unit', 'opcode, funct3, funct7', 'Control signals', 'Read operands.'],
      ['Read registers and immediate', 'Read x[rs1], x[rs2]; rebuild the immediate and sign-extend from bit 31.', 'Operands for the ALU; x0 always reads 0.', 'Register file + imm gen', 'Fields', 'Operand values', 'Execute.'],
      ['Execute / compute address', 'ALU performs the operation, or computes base + offset, or compares for a branch.', 'One ALU serves all addressing modes.', 'ALU', 'Operands', 'Result / address / condition', 'Memory.'],
      ['Memory access', 'lw reads, sw writes data memory at the computed address.', 'Load–store architecture: only these touch memory.', 'Data memory', 'Address, data', 'Loaded word', 'Write back.'],
      ['Write back and next PC', 'Write result to rd (unless rd = x0); PC ← PC + 4 or branch/jump target.', 'Completes the instruction.', 'Register file + PC mux', 'Result, target', 'Updated state', 'Next instruction.']
    ],
    F: [
      { term: 'Instruction set architecture', alias: ['isa'], def: 'The programmer-visible interface of a processor: instructions, registers, memory model and encodings.', purpose: 'Separates software from hardware implementation.', how: 'Specified in a manual; many microarchitectures can implement one ISA.', example: 'RV32I is implemented by tiny microcontrollers and by out-of-order cores.', related: 'Microarchitecture', deep: '<p>ISA = what; microarchitecture = how (pipeline, caches, predictors).</p>' },
      { term: 'Instruction format', alias: ['r-type', 'i-type', 's-type', 'b-type', 'u-type', 'j-type'], def: 'The layout of fields within the 32-bit instruction.', purpose: 'Tells hardware where each operand is.', how: 'Six formats share opcode/rd/rs1/rs2/funct3 positions.', example: 'add is R-type; addi and lw are I-type; sw is S-type.', related: 'Opcode', deep: '<p>Keeping register fields fixed allows the register file to be read in parallel with decoding.</p>' },
      { term: 'Opcode, funct3, funct7', alias: ['opcode', 'funct3', 'funct7'], def: 'Fields that identify the instruction: opcode selects the class/format, funct3 and funct7 select the exact operation.', purpose: 'Decoding.', how: 'add and sub share opcode and funct3; funct7 bit 30 distinguishes them.', example: 'sub: funct7 = 0100000.', related: 'Control unit', deep: '<p>The same bit 30 also selects arithmetic vs logical right shift (sra vs srl).</p>' },
      { term: 'Immediate & sign extension', alias: ['immediate', 'sign extension', 'imm'], def: 'A constant inside the instruction, extended to 32 bits by copying its sign bit.', purpose: 'Constants and offsets without memory accesses.', how: 'I-type gives 12 bits (−2048…2047); lui provides upper 20 bits.', example: 'addi t1, t1, −1 encodes 0xFFF.', related: 'lui', deep: '<p>The sign bit is always instruction bit 31, so sign extension starts before the format is known.</p>' },
      { term: 'Addressing modes', alias: ['addressing mode', 'base offset', 'pc-relative', 'register indirect'], def: 'Ways an instruction specifies where its operands or targets are.', purpose: 'Access registers, constants, arrays, code locations.', how: 'Register (add), immediate (addi), base + offset (lw/sw), PC-relative (beq, jal), register-indirect (jalr).', example: 'lw t2, 8(t0) reads address t0 + 8.', related: 'Load–store', deep: '<p>RISC-V deliberately has few modes; complex modes are built from simple instructions.</p>' },
      { term: 'Load–store architecture', alias: ['load store', 'register-register'], def: 'Only load and store instructions access memory; arithmetic uses registers.', purpose: 'Simplifies pipelining and decoding.', how: 'lw → compute in registers → sw.', example: 'a[i] += 1 needs lw, addi, sw.', related: 'CISC', deep: '<p>x86 allows memory operands in arithmetic; modern x86 cores split such instructions into RISC-like micro-ops.</p>' },
      { term: 'x0 (zero register)', alias: ['x0', 'zero register'], def: 'Register 0 always reads as 0; writes are ignored.', purpose: 'Free constant and discard target.', how: 'mv rd, rs = addi rd, rs, 0; j label = jal x0, label; nop = addi x0, x0, 0.', example: 'bne t1, zero, loop.', related: 'Pseudo-instruction', deep: '<p>Pseudo-instructions are assembler conveniences that map to real instructions using x0.</p>' }
    ],
    G: function () {
      const R = VCS.rv, P = R.programs.sum, a = R.assemble(P.src), r = R.run(a.prog, P.mem);
      const pick = ['add', 'lw', 'sw', 'bne'].map(op => a.prog.find(F => F.op === op));
      return {
        intro: 'Assemble the array-sum loop, encode four representative instructions by hand, then trace it. Array a = [5, 12, −3, 8] at address 0x100.',
        steps: [
          ['Encode four formats', `<div class="calc">${pick.map(F => `${F.text.padEnd(20)} ${F.fmt[0].padEnd(2)} → ${F.fields.map(f => f[1]).join(' ')} = ${R.hex(F.word)}`).join('\n')}</div><p class="faint">bne’s offset is ${pick[3].imm}: the loop starts ${-pick[3].imm / 4} instructions earlier (PC-relative, in bytes).</p>`],
          ['Addressing modes used', `<div class="calc">${a.prog.map(F => `${F.text.replace(/\s+#.*/, '').padEnd(22)} ${F.mode}`).join('\n')}</div>`],
          ['Trace (registers after each instruction)', `<div class="calc">${r.trace.map(t => `${R.hex(t.pc).slice(-3)}: ${t.F.op.padEnd(4)} ${t.wrote >= 0 ? R.ABI[t.wrote] + '=' + t.after[t.wrote] : t.mw ? 'mem[' + R.hex(t.mw[0]) + ']=' + t.mw[1] : t.taken !== null ? (t.taken ? 'taken' : 'not taken') : ''}`).join('\n')}</div>`]
        ],
        result: `<p>${r.trace.length} instructions executed; a0 = <b>${r.x[10]}</b> (5 + 12 − 3 + 8) stored at ${R.hex(0x110)}. The loop body (5 instructions) ran 4 times.</p>`,
        interpret: 'Only lw and sw touched memory. The branch target was encoded as a byte offset relative to the branch itself, so the code would work at any address.',
        tryit: ['Encode <code>addi t1, t1, -1</code>.', (() => { const F = VCS.rv.assemble('addi t1, t1, -1').prog[0]; return `<p>imm = 111111111111, rs1 = 00110, funct3 = 000, rd = 00110, opcode = 0010011 → <b>${VCS.rv.hex(F.word)}</b>.</p>`; })()]
      };
    },
    H: {
      tables: [{ title: 'RISC vs CISC', head: ['Aspect', 'RISC (RISC-V, ARM)', 'CISC (x86)'], rows: [['Instruction length', 'Fixed (32-bit; 16-bit with C)', 'Variable (1–15 bytes)'], ['Memory operands', 'Loads/stores only', 'Most instructions'], ['Addressing modes', 'Few, simple', 'Many, complex'], ['Decoding', 'Simple, parallel', 'Complex, micro-op translation'], ['Registers', '32 general-purpose', '16 (x86-64)'], ['Licensing', 'Open (RISC-V)', 'Proprietary']] },
        { title: 'Formats at a glance', head: ['Format', 'Used by', 'Immediate bits', 'Has rd?'], rows: [['R', 'add, sub, and, slt', '—', 'Yes'], ['I', 'addi, lw, jalr', '12', 'Yes'], ['S', 'sw', '12 (split)', 'No'], ['B', 'beq, bne, blt', '13 (bit 0 = 0)', 'No'], ['U', 'lui, auipc', '20 (upper)', 'Yes'], ['J', 'jal', '21 (bit 0 = 0)', 'Yes']] }],
      choose: { options: ['Base + offset (lw/sw)', 'PC-relative (beq/jal)', 'Register-indirect (jalr)'], questions: [['Accessing a field of a struct or array element?', [3, 0, 0], [0, 2, 2], 'Base register + constant offset.'], ['Jumping to a target computed at runtime (function pointer, return)?', [0, 0, 3], [1, 2, 0], 'jalr uses a register.'], ['Loop back to a nearby label?', [0, 3, 0], [1, 0, 1], 'Branch offsets are PC-relative.']] }
    },
    I: {
      adv: [['Regular encoding', 'Fast, simple decoding.'], ['Open standard', 'No licence fees; many implementations.'], ['Pipelining-friendly', 'Fixed length, load–store.'], ['Modular extensions', 'Add only what you need.']],
      dis: [['More instructions per task', 'Than CISC for some code.'], ['Code size', 'Without C extension, larger binaries.'], ['Small immediates', 'Need lui/auipc for big constants.'], ['Fragmentation risk', 'Many optional extensions.']],
      lim: [['No condition flags', 'Comparisons are explicit in branches.'], ['Base ISA has no multiply', 'Needs M extension.'], ['Byte loads, halfwords', 'lb/lh exist but are not covered here.']],
      apps: [['Microcontrollers', 'Low-cost embedded RV32.'], ['Teaching cores', 'SweRV/VeeR, RVfpga labs.'], ['Accelerators', 'Custom instruction extensions.'], ['Linux SoCs', 'RV64GC application cores.']]
    },
    J: {
      defs: [['ISA', `The ${kw('software–hardware contract')}: instructions, registers, encodings and memory model.`], ['Addressing mode', `How an instruction ${kw('locates its operand or target')}: register, immediate, base + offset, PC-relative, register-indirect.`], ['Load–store architecture', `${kw('Only loads and stores')} access memory.`]],
      two: [['Why are S- and B-type immediates split?', `<p>To keep ${kw('rs1, rs2 and rd fields in fixed positions')} for fast decoding.</p>`], ['Why is x0 hard-wired to zero?', '<p>Provides a <mark class="kw">free constant 0</mark> and discard destination; enables pseudo-instructions (mv, nop, j).</p>'], ['What does lui do?', '<p>Loads a <mark class="kw">20-bit immediate into bits 31–12</mark>; with addi builds any 32-bit constant.</p>']],
      five: [['Explain the addressing modes of RISC-V with examples.', '<p>Register (add), immediate (addi), base + offset (lw/sw), PC-relative (beq/jal), register-indirect (jalr) — each with effective-address formula and example from Section G.</p>'], ['Encode sw a0, 0(t0) and bne t1, zero, loop.', `<div class="calc">${(() => { const A = VCS.rv.assemble(VCS.rv.programs.sum.src).prog; return A.filter(F => F.op === 'sw' || F.op === 'bne').map(F => F.text.replace(/\s+#.*/, '') + ' → ' + VCS.rv.hex(F.word)).join('\n'); })()}</div>`]],
      ten: [['Describe the RV32I instruction formats and addressing modes, encode example instructions and trace a loop on a single-cycle datapath.', '<p>ISA definition → register file and x0 → six formats with field diagrams → immediates and sign extension → addressing modes → encoding examples → single-cycle datapath stages → loop trace (Section G) → RISC vs CISC → conclusion.</p>']],
      numerical: [['Decode 0x00A28293.', (() => { const w = 0x00a28293, rd = (w >> 7) & 31, rs1 = (w >> 15) & 31, imm = w >> 20; return `<div class="calc">opcode 0010011 (I), funct3 000 → addi; rd = ${rd} (${VCS.rv.ABI[rd]}), rs1 = ${rs1} (${VCS.rv.ABI[rs1]}), imm = ${imm}\n→ <span class="hl">addi ${VCS.rv.ABI[rd]}, ${VCS.rv.ABI[rs1]}, ${imm}</span></div>`; })()], ['Range of a B-type branch offset?', '<div class="calc">13-bit signed, multiple of 2: <span class="hl">−4096 … +4094 bytes</span></div>']],
      marks: '<ul class="mb-0"><li>Formats/fields: 3.</li><li>Addressing modes with examples: 3.</li><li>Encoding/decoding: 2.</li><li>Trace/explanation: 2.</li></ul>',
      keywords: ['ISA', 'RV32I', 'opcode', 'funct3', 'funct7', 'immediate', 'sign extension', 'R/I/S/B/U/J format', 'base + offset', 'PC-relative', 'load–store', 'x0']
    },
    K: [
      { t: 'mcq', q: 'Which format does sw use?', o: ['R', 'I', 'S', 'B'], a: 2, why: 'Stores have no rd; the immediate is split around it.', no: ['Register–register.', 'Loads use I.', null, 'Branches.'] },
      { t: 'tf', q: 'True or false: writing to x0 changes its value.', a: false, why: 'False — x0 always reads 0.' },
      { t: 'num', q: 'Largest positive immediate for addi?', a: 2047, tol: 0, why: '12-bit signed: 2¹¹ − 1.' },
      { t: 'fill', q: 'lw t2, 8(t0) uses ____ addressing.', a: ['base + offset', 'base offset', 'displacement', 'base+offset'], why: 'address = t0 + 8.' },
      { t: 'mcq', q: 'Branch target in RISC-V is computed as…', o: ['Absolute address in the instruction', 'PC + sign-extended offset', 'x[rs1] + offset', 'Top of stack'], a: 1, why: 'PC-relative.', no: ['Not RISC-V branches.', null, 'That is jalr.', 'No.'] },
      { t: 'scn', q: 'You need t0 = 0x12345678. How?', o: ['addi t0, zero, 0x12345678', 'lui t0, 0x12345 then addi t0, t0, 0x678', 'lw from nowhere', 'Not possible'], a: 1, why: 'addi only has 12 bits; lui fills the upper 20.', no: ['Immediate too large.', null, 'Needs memory.', 'Possible.'] },
      { t: 'num', q: 'How many registers does RV32I have (including x0)?', a: 32, tol: 0, why: 'x0–x31.' },
      { t: 'order', q: 'Order the single-cycle steps for lw.', o: ['Fetch instruction at PC', 'Decode and read rs1', 'Sign-extend immediate', 'ALU adds base + offset', 'Read data memory', 'Write rd and PC + 4'], why: 'Fetch → decode → imm → address → memory → write back.' },
      { t: 'match', q: 'Match instruction to addressing mode.', o: [['add', 'Register'], ['addi', 'Immediate'], ['lw', 'Base + offset'], ['beq', 'PC-relative'], ['jalr', 'Register-indirect']], why: 'RISC-V addressing modes.' },
      { t: 'mcq', q: 'add and sub differ in which field?', o: ['opcode', 'funct3', 'funct7', 'rd'], a: 2, why: 'funct7 = 0100000 for sub.', no: ['Same.', 'Same (000).', null, 'Any.'] },
      { t: 'tf', q: 'True or false: in a load–store ISA, add can read an operand directly from memory.', a: false, why: 'False — only loads and stores access memory.' }
    ],
    L: { scenario: 'A friend who knows C asks what machine code “really looks like”.', model: '<p>“Each RISC-V instruction is one 32-bit number. The lowest 7 bits — the <b>opcode</b> — say what kind it is; the register numbers (5 bits each, so 32 registers) are always in the same places, and the remaining bits hold a constant called the <b>immediate</b>. For a store there’s no destination register, so the immediate is split into two pieces to keep the register boxes where they always are. Memory is only touched by loads and stores: lw t2, 8(t0) means ‘address = t0 + 8’. Branches store an offset from the branch itself, so <code>bne t1, zero, loop</code> says ‘go back 20 bytes if t1 isn’t zero’. Register x0 is always zero, which gives free constants and tricks like ‘jal zero, label’ for a plain jump.”</p>', checklist: ['32-bit fixed instructions', 'Opcode and formats', 'Fixed register fields', 'Immediates and sign extension', 'Load–store', 'Addressing modes', 'x0'] },
    M: {
      myths: [['RISC means fewer instructions in total.', 'It means simpler, regular instructions.', ''], ['Branch offsets are instruction counts.', 'They are byte offsets (multiples of 2).', ''], ['addi can load any 32-bit constant.', '12-bit immediate; use lui + addi.', ''], ['x0 is a normal register.', 'Hard-wired zero.', ''], ['Arithmetic can use memory operands.', 'Load–store only.', '']],
      sheet: { def: 'RV32I: 32 registers (x0 = 0), 32-bit instructions in R/I/S/B/U/J formats, load–store, five addressing modes.', flow: 'fetch @PC → opcode → read rs1/rs2 + sext(imm) → ALU → mem (lw/sw) → write rd → PC + 4 / target', points: ['opcode bits 6–0; rd 11–7; funct3 14–12; rs1 19–15; rs2 24–20.', 'I imm 12 bits; lui gives upper 20.', 'lw/sw: x[rs1] + imm.', 'beq/jal: PC + imm (bytes).', 'jalr: x[rs1] + imm (returns).'], keywords: ['opcode', 'format', 'immediate', 'addressing mode', 'load–store'], formula: 'EA = x[rs1] + sext(imm)' }
    }
  });
})();
