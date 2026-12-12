/* VisualCS content — Pipelining & Hazards (sections A–M). Simulation: js/viz/pipelining.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  /* ---- 5-stage in-order pipeline scheduler (Patterson & Hennessy model) ----
     Register file is written in the first half of WB and read in the second half of ID.
     Without forwarding: consumer's last ID cycle ≥ producer's WB.  With forwarding: ALU → EX of next,
     load → one stall (load-use).  Branches resolve in EX (2-cycle penalty) or ID (1 cycle).          */
  function parse(src) {
    const out = [], labels = {};
    src.split('\n').forEach(raw => {
      let l = raw.trim(); if (!l) return;
      const taken = /#\s*taken/i.test(l); l = l.replace(/#.*$/, '').trim();
      const lab = l.match(/^(\w+):\s*(.*)$/); if (lab) { labels[lab[1]] = out.length; l = lab[2]; }
      if (!l) return;
      const m = l.match(/^(\w+)\s+(.*)$/); if (!m) return;
      const op = m[1].toLowerCase(), a = m[2].split(',').map(s => s.trim());
      const mem = s => { const mm = s.match(/^-?\d*\((\w+)\)$/); return mm ? mm[1] : null; };
      let d = null, src = [], kind = 'alu', target = null;
      if (op === 'lw') { d = a[0]; src = [mem(a[1])]; kind = 'load'; }
      else if (op === 'sw') { src = [a[0], mem(a[1])]; kind = 'store'; }
      else if (/^b(eq|ne|lt|ge)$/.test(op)) { src = [a[0], a[1]]; kind = 'branch'; target = a[2]; }
      else if (/i$/.test(op) && op !== 'xori' || op === 'xori') { d = a[0]; src = [a[1]]; }
      else { d = a[0]; src = a.slice(1); }
      const z = r => (r === 'x0' || r === 'zero' ? null : r);
      out.push({ text: l, op, d: z(d), src: src.map(z).filter(Boolean), kind, target, taken });
    });
    out.forEach(x => { if (x.target) x.targetIdx = labels[x.target]; });
    return out;
  }
  function schedule(prog, opt) {
    const fwd = opt.forward, pen = opt.branchIn === 'ID' ? 1 : 2, policy = opt.policy || 'predict';
    const rows = [], events = [];
    let nextIF = 1, prevID = 0, prevEX = 0, i = 0, guard = 0, flushedLeft = 0;
    while (i < prog.length && guard++ < 60) {
      const ins = prog[i], r = { ins, IF: nextIF };
      if (flushedLeft > 0) { r.flushed = true; flushedLeft--; }
      let ID = Math.max(r.IF + 1, prevID + 1), EX = Math.max(ID + 1, prevEX + 1), why = null;
      if (!r.flushed) for (const reg of ins.src) {
        const p = rows.slice().reverse().find(q => !q.flushed && q.ins.d === reg); if (!p) continue;
        let need;
        if (!fwd) need = p.WB + 1; // must read in ID during/after producer's WB
        else need = p.ins.kind === 'load' ? p.MEM + 1 : p.EX + 1;
        if (need > EX) { EX = need; why = { reg, p, load: p.ins.kind === 'load' }; }
      }
      Object.assign(r, { ID, EX, MEM: EX + 1, WB: EX + 2, stall: EX - ID - 1, why });
      // forwarding sources used
      if (!r.flushed) r.fwd = ins.src.map(reg => { const p = rows.slice().reverse().find(q => !q.flushed && q.ins.d === reg); if (!p || !fwd) return null; if (p.WB <= EX - 1) return null; return { reg, from: p.ins.kind === 'load' || EX === p.EX + 2 ? 'MEM/WB' : 'EX/MEM', p }; }).filter(Boolean);
      rows.push(r); prevID = r.EX - 1; prevEX = r.EX;
      nextIF = r.ID; // the next instruction enters IF as this one enters ID, and is held there while this one stalls
      if (ins.kind === 'branch' && !r.flushed) {
        const resolve = opt.branchIn === 'ID' ? r.EX - 1 : r.EX;
        if (policy === 'stall') { nextIF = resolve + 1; if (ins.taken) i = ins.targetIdx; else i++; r.bubbles = pen; continue; }
        if (ins.taken) { // predict not taken: fetched wrong-path instructions get flushed
          const wrong = Math.min(pen, ins.targetIdx - i - 1);
          for (let k = 1; k <= wrong; k++) { const w = { ins: prog[i + k], IF: r.IF + k, flushed: true }; w.ID = w.IF + 1; w.EX = w.ID + 1; w.MEM = w.EX + 1; w.WB = w.MEM + 1; w.stall = 0; w.killAt = resolve; rows.push(w); }
          nextIF = resolve + 1; i = ins.targetIdx; r.mispredict = true; continue;
        }
      }
      i++;
    }
    const live = rows.filter(r => !r.flushed), cycles = Math.max(...rows.map(r => r.flushed ? r.killAt : r.WB));
    return { rows, cycles, n: live.length, cpi: (cycles - 4) / live.length, stalls: live.reduce((s, r) => s + Math.max(0, r.stall), 0), flushes: rows.filter(r => r.flushed).length };
  }
  const programs = {
    data: { name: 'Data hazards (ALU → ALU)', src: 'add x1, x2, x3\nsub x4, x1, x5\nand x6, x1, x7\nor x8, x1, x9\nxor x10, x4, x6' },
    load: { name: 'Load-use hazard', src: 'lw x1, 0(x2)\nadd x3, x1, x4\nsw x3, 4(x2)\nlw x5, 8(x2)\naddi x6, x7, 1\nadd x8, x5, x6' },
    branch: { name: 'Taken branch (control hazard)', src: 'add x1, x2, x3\nbeq x1, x4, L   # taken\nsub x5, x6, x7\nor x8, x9, x10\nL: and x11, x1, x12\nadd x13, x11, x1' },
    none: { name: 'Independent instructions', src: 'add x1, x2, x3\nsub x4, x5, x6\nand x7, x8, x9\nor x10, x11, x12\nxor x13, x14, x15' }
  };
  VCS.pipe = { parse, schedule, programs, STAGES: ['IF', 'ID', 'EX', 'MEM', 'WB'] };

  VCS.defineTopic('pipelining', {
    tagline: 'A laundry trick for CPUs: while one instruction executes, the next is decoded and the one after is fetched. <b>Five instructions in flight</b> — until a hazard forces a stall.',
    A: {
      what: 'Pipelining splits instruction execution into stages — Instruction Fetch (IF), Decode/register read (ID), Execute (EX), Memory (MEM) and Write Back (WB) — separated by pipeline registers, so up to five instructions overlap. Hazards (structural, data, control) can prevent the next instruction from entering a stage; they are handled by forwarding, stalls (bubbles), flushing and branch prediction.',
      why: 'It raises throughput almost by the number of stages without making any single instruction faster: ideal CPI approaches 1 while the clock period shrinks to the slowest stage.',
      problem: 'Increasing instruction throughput when each instruction takes several steps that use different hardware.',
      where: 'Every modern processor: 5-stage teaching cores, the SweRV EH1 (9 stages), ARM Cortex-A (8–15), x86 (14–20 stages).',
      happens: 'Each clock, every instruction moves one stage forward. If an instruction needs a value not yet produced, the hardware either forwards it from a later pipeline register or holds the instruction (and those behind it) and inserts a bubble. Taken branches discard wrongly fetched instructions.',
      model: '<b>Laundry:</b> wash, dry, fold, put away. Doing one load at a time takes 4 hours each; pipelining starts the next wash while the first is drying — each load still takes 4 hours, but one finishes every hour.',
      outcomes: ['Draw a pipeline diagram and compute total cycles and CPI.', 'Identify RAW data hazards and resolve them with forwarding.', 'Explain the load-use hazard and why it needs one stall.', 'Explain control hazards and compare stall, predict-not-taken and delayed branch.', 'Compute speedup and explain why it is less than the number of stages.']
    },
    B: {
      title: 'An assembly line',
      story: 'A car factory has five stations. A car spends one hour at each, so a car takes five hours. With the line full, a new car rolls out every hour. If station 3 needs a part that station 4 is still producing, the line pauses (stall) — unless a worker hands the part back directly (forwarding). If the manager changes the model being built, cars already started must be scrapped (flush).',
      life: [['🏭', 'Stations', 'Pipeline stages.'], ['🚗', 'Car on the line', 'Instruction in flight.'], ['⏸️', 'Line pauses', 'Stall / bubble.'], ['🤝', 'Handing a part back', 'Forwarding.'], ['🗑️', 'Scrapping half-built cars', 'Flush on misprediction.']],
      tech: [['IF', 'Fetch', 'Read instruction at PC.'], ['ID', 'Decode', 'Read registers, detect hazards.'], ['EX', 'Execute', 'ALU / address / branch compare.'], ['MEM', 'Memory', 'Loads and stores.'], ['WB', 'Write back', 'Write register file.']],
      map: [['One car per hour', 'CPI ≈ 1', 'Throughput, not latency, improves.'], ['Slowest station sets the pace', 'Clock = slowest stage + register overhead', 'Balance stages.'], ['Pausing the whole line behind', 'Stall propagates backwards', 'Earlier stages hold their instructions.']],
      reality: 'Deep pipelines raise clock rates but make mispredictions costlier; designers balance depth, power and branch-predictor accuracy.'
    },
    C: {
      intro: 'Pipeline registers (IF/ID, ID/EX, EX/MEM, MEM/WB) hold each instruction’s state; forwarding paths feed results back to the ALU inputs; the hazard detection unit stalls on load-use.',
      math: `<div class="formula">Ideal speedup ≈ k stages &nbsp;&nbsp; Cycles = k + (n − 1) + stalls &nbsp;&nbsp; CPI = 1 + stall cycles per instruction</div>
        <div class="formula" style="font-size:1.05rem">Forward from EX/MEM if EX/MEM.rd = ID/EX.rs ≠ 0 &nbsp;&nbsp; Load-use stall if ID/EX.MemRead ∧ ID/EX.rd ∈ {IF/ID.rs1, IF/ID.rs2}</div>`,
      diagram: {
        w: 1100, h: 230, title: 'Five-stage pipeline with forwarding', desc: 'Stages IF, ID, EX, MEM, WB separated by pipeline registers. A forwarding unit feeds EX/MEM and MEM/WB results back into the EX stage. A hazard detection unit in ID can stall IF and ID.',
        nodes: [['if', 20, 80, 150, 70, 'IF', 'fetch @PC', 'blue'], ['id', 230, 80, 150, 70, 'ID', 'decode, read regs', 'cyan'], ['ex', 440, 80, 150, 70, 'EX', 'ALU / branch', 'p'], ['mem', 650, 80, 150, 70, 'MEM', 'load / store', 'amber'], ['wb', 860, 80, 150, 70, 'WB', 'write rd', 'green'],
          ['hz', 230, 175, 150, 50, 'Hazard detection', 'stall on load-use', 'red'], ['fw', 440, 10, 360, 44, 'Forwarding unit', 'EX/MEM → EX, MEM/WB → EX', 'purple']],
        edges: [['if', 'id', 'IF/ID'], ['id', 'ex', 'ID/EX'], ['ex', 'mem', 'EX/MEM'], ['mem', 'wb', 'MEM/WB'], ['wb', 'id', 'reg write', { via: [[935, 165], [305, 165]], dash: true }], ['fw', 'ex', ''], ['mem', 'fw', '', { dash: true }], ['hz', 'if', 'stall', { dash: true }]]
      },
      legend: [['purple', 'Forwarding (bypass) paths'], ['red', 'Stall control']]
    },
    D: {
      intro: 'Pick a program and step cycle by cycle. Toggle <b>forwarding</b> and the <b>branch policy</b> to see stalls (striped “stall” cells) appear and disappear, forwarded operands (⇢ marks), and flushed wrong-path instructions (struck through). CPI updates live.',
      whatif: 'Turn forwarding off in “Data hazards”: sub must wait until add writes x1 in WB — 2 stalls. Turn it on: 0 stalls. In “Load-use” one stall remains even with forwarding — the loaded value doesn’t exist until the end of MEM.',
      reality: 'Compilers reorder independent instructions into the load-use slot (instruction scheduling) so the stall disappears; try moving <code>addi x6, x7, 1</code> between the load and its use.'
    },
    E: [
      ['Fetch (IF)', 'Read the instruction at PC; PC ← PC + 4 (or predicted target).', 'Keeps the pipeline fed every cycle.', 'I-cache, PC', 'PC', 'Instruction in IF/ID', 'Decode.'],
      ['Decode (ID) & hazard check', 'Read rs1/rs2; compare with destinations of instructions in EX and MEM; stall on load-use.', 'Detects RAW dependences early.', 'Register file, hazard unit', 'IF/ID', 'Operands in ID/EX or a bubble', 'Execute.'],
      ['Execute (EX) & forwarding', 'ALU operation; operands may come from EX/MEM or MEM/WB instead of the register file.', 'Forwarding avoids waiting for WB.', 'ALU, forwarding muxes', 'ID/EX', 'Result in EX/MEM', 'Memory.'],
      ['Memory (MEM)', 'Loads read and stores write data memory.', 'Only loads/stores use this stage.', 'D-cache', 'EX/MEM', 'Loaded value in MEM/WB', 'Write back.'],
      ['Write back (WB)', 'Write the result to rd in the first half of the cycle.', 'Later instructions can read it in ID the same cycle.', 'Register file', 'MEM/WB', 'Updated register', 'Done.'],
      ['Control hazards', 'Branch outcome known in EX (or ID); wrong-path instructions are flushed.', 'Fetching continues before the branch is resolved.', 'Branch unit, predictor', 'Branch', 'Correct PC; bubbles/flush', 'Use prediction to reduce the penalty.']
    ],
    F: [
      { term: 'Pipeline register', alias: ['if/id', 'id/ex', 'ex/mem', 'mem/wb', 'latch'], def: 'Registers between stages that hold an instruction’s data and control signals.', purpose: 'Isolate stages so each can work on a different instruction.', how: 'Clocked every cycle; a stall holds their contents.', example: 'EX/MEM holds the ALU result and rd.', related: 'Forwarding', deep: '<p>Their delay is overhead: clock = slowest stage + register delay.</p>' },
      { term: 'Data hazard (RAW)', alias: ['raw', 'read after write', 'data dependency'], def: 'An instruction needs a value that an earlier, unfinished instruction has not written yet.', purpose: 'Must be detected for correctness.', how: 'Compare source registers with destinations in flight.', example: 'add x1,…; sub x4, x1, x5.', related: 'Forwarding', deep: '<p>WAR and WAW hazards cannot occur in a simple in-order 5-stage pipeline because registers are read early and written late in program order.</p>' },
      { term: 'Forwarding', alias: ['bypassing', 'bypass'], def: 'Feeding a result directly from a pipeline register to the ALU input of a later instruction.', purpose: 'Avoid stalls for ALU-to-ALU dependences.', how: 'Muxes at the ALU inputs select register file, EX/MEM or MEM/WB.', example: 'sub uses x1 from add’s EX/MEM register one cycle later.', related: 'Data hazard', deep: '<p>Priority: the most recent producer (EX/MEM) wins over MEM/WB.</p>' },
      { term: 'Load-use hazard', alias: ['load use', 'load delay'], def: 'An instruction uses a register loaded by the immediately preceding lw.', purpose: 'Cannot be fully solved by forwarding.', how: 'Hazard unit inserts one bubble; then MEM/WB forwards.', example: 'lw x1,0(x2); add x3,x1,x4 → 1 stall.', related: 'Instruction scheduling', deep: '<p>Compilers fill the slot with an independent instruction.</p>' },
      { term: 'Stall / bubble', alias: ['stall', 'bubble', 'nop'], def: 'A cycle in which a stage does no useful work because an instruction is held back.', purpose: 'Preserve correctness.', how: 'Hold PC and IF/ID; inject a NOP into ID/EX.', example: 'One bubble per load-use.', related: 'CPI', deep: '<p>Each stall cycle adds 1 to total cycles.</p>' },
      { term: 'Control hazard', alias: ['branch hazard', 'flush'], def: 'The next instruction to fetch depends on a branch not yet resolved.', purpose: 'Major source of lost cycles.', how: 'Stall, predict not-taken and flush, delayed branch, or dynamic prediction.', example: 'Taken branch resolved in EX → 2 wrong-path instructions flushed.', related: 'Branch prediction', deep: '<p>Moving the comparison to ID reduces the penalty to 1 cycle.</p>' },
      { term: 'Structural hazard', alias: ['resource conflict'], def: 'Two instructions need the same hardware in the same cycle.', purpose: 'Avoided by design.', how: 'Separate instruction and data memories (Harvard / split caches); register file written in first half, read in second.', example: 'A single shared memory port would conflict between IF and MEM.', related: 'Harvard architecture', deep: '<p>The 5-stage RISC pipeline is designed to have no structural hazards.</p>' },
      { term: 'CPI and speedup', alias: ['cpi', 'speedup', 'throughput'], def: 'Average cycles per instruction; speedup = time without pipelining / time with.', purpose: 'Quantify pipeline efficiency.', how: 'Cycles = k + n − 1 + stalls; CPI = cycles/n for large n.', example: '1000 instructions, 5 stages, 100 stalls → 1104 cycles.', related: 'Amdahl', deep: '<p>Speedup < k because of fill/drain, stalls and register overhead.</p>' }
    ],
    G: function () {
      const P = VCS.pipe, prog = P.parse(P.programs.data.src), a = P.schedule(prog, { forward: false, policy: 'predict' }), b = P.schedule(prog, { forward: true, policy: 'predict' });
      const L = P.parse(P.programs.load.src), lf = P.schedule(L, { forward: true });
      const row = r => `${r.ins.text.padEnd(18)} IF${r.IF} ID${r.ID}${r.stall > 0 ? `(+${r.stall} stall)` : ''} EX${r.EX} MEM${r.MEM} WB${r.WB}`;
      return {
        intro: 'Schedule the “data hazards” program with and without forwarding, then the load-use program with forwarding. n = 5 instructions; ideal = 5 + 4 = 9 cycles.',
        steps: [
          ['No forwarding', `<div class="calc">${a.rows.map(row).join('\n')}\nTotal ${a.cycles} cycles, ${a.stalls} stall cycles, CPI = (${a.cycles} − 4)/${a.n} = ${VCS.fmt(a.cpi, 2)}</div>`],
          ['With forwarding', `<div class="calc">${b.rows.map(row).join('\n')}\nTotal ${b.cycles} cycles, ${b.stalls} stalls, CPI = ${VCS.fmt(b.cpi, 2)}</div>`],
          ['Load-use with forwarding', `<div class="calc">${lf.rows.map(row).join('\n')}\nTotal ${lf.cycles} cycles, ${lf.stalls} stall(s)</div>`]
        ],
        result: `<p>Forwarding removed all ${a.stalls} stall cycles (${a.cycles} → ${b.cycles} cycles). The load-use program still needs <b>${lf.stalls}</b> stall cycles because a loaded value only exists after MEM.</p>`,
        interpret: 'Without forwarding a consumer must wait until the producer’s WB (register written first half, read second half). With forwarding the value is taken from EX/MEM the very next cycle.',
        tryit: ['How many cycles does an ideal 5-stage pipeline need for 100 instructions?', '<p>5 + (100 − 1) = <b>104</b> cycles (CPI → 1.04).</p>']
      };
    },
    H: {
      tables: [{ title: 'Hazards and remedies', head: ['Hazard', 'Cause', 'Remedies', 'Typical cost'], rows: [['Structural', 'Shared resource', 'Duplicate resources, split caches', '0 by design'], ['Data (RAW)', 'Value not yet written', 'Forwarding; stall; compiler scheduling', '0 (ALU), 1 (load-use)'], ['Control', 'Branch outcome/target unknown', 'Stall, predict, delayed branch, BTB', '1–2 cycles (more in deep pipelines)']] },
        { title: 'Branch handling schemes', head: ['Scheme', 'How', 'Penalty when wrong', 'Notes'], rows: [['Freeze/flush', 'Stop fetching until resolved', 'Always paid', 'Simple, slow'], ['Predict not-taken', 'Keep fetching sequentially', 'Flush if taken', 'Good for forward branches'], ['Predict taken', 'Fetch target early (needs BTB)', 'Flush if not taken', 'Good for loops'], ['Delayed branch', 'Next instruction always executes', 'Compiler fills slot', 'Exposes pipeline to ISA (MIPS)'], ['Dynamic prediction', '2-bit counters, gshare', 'Only on mispredict', 'Used in all modern CPUs']] }],
      choose: { options: ['Forwarding', 'Stall', 'Branch prediction'], questions: [['Is the dependency ALU → ALU?', [3, 0, 0], [1, 2, 1], 'Forwarding fully hides it.'], ['Is it a load immediately followed by its use?', [1, 3, 0], [1, 0, 1], 'One bubble is unavoidable.'], ['Is the problem an unresolved branch?', [0, 1, 3], [1, 1, 0], 'Predict to avoid waiting.']] }
    },
    I: {
      adv: [['Higher throughput', 'CPI ≈ 1 with a shorter clock.'], ['Better hardware utilisation', 'All stages busy.'], ['Scales with technique', 'Forwarding and prediction recover most losses.'], ['Transparent to software', 'Same ISA.']],
      dis: [['Hazards', 'Need detection, forwarding, flush logic.'], ['Latency not reduced', 'Each instruction still takes k cycles.'], ['Register overhead', 'Pipeline registers add delay and area.'], ['Branch penalties grow with depth', 'Deep pipelines lose more per mispredict.']],
      lim: [['Unbalanced stages', 'Clock set by the slowest.'], ['Diminishing returns', 'Very deep pipelines waste power.'], ['Exceptions', 'Precise exceptions are harder.']],
      apps: [['All modern CPUs', 'From microcontrollers to servers.'], ['GPUs', 'Deep pipelines per core.'], ['DSPs', 'Pipelined MAC units.'], ['Network processors', 'Packet pipelines.']]
    },
    J: {
      defs: [['Pipelining', `Overlapping execution of ${kw('multiple instructions in different stages')} to increase ${kw('throughput')}.`], ['Forwarding', `Passing a result ${kw('directly from a pipeline register')} to a dependent instruction’s ALU input.`], ['Control hazard', `Uncertainty about the ${kw('next PC')} until a branch is resolved.`]],
      two: [['Why does pipelining not reduce instruction latency?', `<p>Each instruction still passes ${kw('all k stages')}; only ${kw('throughput')} improves.</p>`], ['Why does a load-use hazard need a stall even with forwarding?', '<p>The loaded value is available only <mark class="kw">after MEM</mark>, but the next instruction needs it at the <mark class="kw">start of EX</mark> in the same cycle.</p>'], ['What is a bubble?', '<p>A <mark class="kw">NOP inserted</mark> into the pipeline while an instruction is held.</p>']],
      five: [['Draw the pipeline diagram for the data-hazard program with and without forwarding.', '<p>Section G tables: 2 stalls without forwarding (sub waits for add’s WB), 0 with.</p>'], ['Compare techniques to handle control hazards.', '<p>Freeze/flush, predict not-taken, predict taken, delayed branch, dynamic prediction — table in Section H with penalty analysis.</p>']],
      ten: [['Explain the five-stage RISC pipeline, all hazard types and their solutions, and calculate performance for a given program.', '<p>Stages and pipeline registers → ideal speedup → structural, data and control hazards with examples → forwarding paths and conditions → load-use stall → branch schemes → pipeline diagram and CPI calculation (Section G) → limits → conclusion.</p>']],
      numerical: [['1000 instructions, 5-stage pipeline, 20% loads of which half are followed by a dependent use, 15% branches with 40% taken and a 2-cycle penalty (predict not-taken). Cycles?', (() => { const st = 1000 * 0.2 * 0.5 * 1 + 1000 * 0.15 * 0.4 * 2; return `<div class="calc">stalls = 1000×0.2×0.5×1 + 1000×0.15×0.4×2 = ${st}\ncycles = 5 + 999 + ${st} = <span class="hl">${5 + 999 + st}</span>; CPI ≈ ${VCS.fmt((999 + 5 + st) / 1000, 3)}</div>`; })()], ['Unpipelined: stages 200, 150, 250, 300, 100 ps. Pipelined clock (20 ps register overhead)?', '<div class="calc">max(200,150,250,300,100) + 20 = <span class="hl">320 ps</span> (vs 1000 ps per instruction unpipelined)</div>']],
      marks: '<ul class="mb-0"><li>Stages/diagram: 3.</li><li>Hazard classification: 2.</li><li>Solutions (forwarding, stall, prediction): 3.</li><li>Calculation: 2.</li></ul>',
      keywords: ['IF ID EX MEM WB', 'pipeline register', 'throughput', 'data hazard', 'RAW', 'forwarding', 'load-use', 'stall', 'bubble', 'control hazard', 'flush', 'CPI']
    },
    K: [
      { t: 'mcq', q: 'Which hazard can forwarding NOT fully remove?', o: ['ALU → ALU dependency', 'Load followed immediately by its use', 'Independent instructions', 'Two stores'], a: 1, why: 'The loaded value appears after MEM; one stall is needed.', no: ['Forwarding handles it.', null, 'No hazard.', 'No RAW on registers.'] },
      { t: 'num', q: 'Cycles for 10 instructions on an ideal 5-stage pipeline?', a: 14, tol: 0, why: '5 + 10 − 1 = 14.' },
      { t: 'tf', q: 'True or false: pipelining reduces the time to execute a single instruction.', a: false, why: 'False — latency stays the same or grows slightly; throughput improves.' },
      { t: 'fill', q: 'Passing a result from EX/MEM straight to the ALU is called ____.', a: ['forwarding', 'bypassing'], why: 'Forwarding/bypassing.' },
      { t: 'scn', q: 'Without forwarding, add x1,… is followed by sub x4, x1, x5. How many stall cycles (register file written first half, read second half)?', o: ['0', '1', '2', '3'], a: 2, why: 'sub’s ID must align with add’s WB: 2 bubbles.', no: ['Needs the value.', 'Not enough.', null, 'Too many.'] },
      { t: 'num', q: 'A taken branch resolved in EX with predict-not-taken costs how many flushed instructions?', a: 2, tol: 0, why: 'Those in IF and ID.' },
      { t: 'mcq', q: 'Separate instruction and data caches prevent which hazard?', o: ['Data', 'Control', 'Structural', 'WAW'], a: 2, why: 'IF and MEM can access memory in the same cycle.', no: ['No.', 'No.', null, 'No.'] },
      { t: 'order', q: 'Order the stages.', o: ['IF', 'ID', 'EX', 'MEM', 'WB'], why: 'Fetch, decode, execute, memory, write back.' },
      { t: 'match', q: 'Match remedy to hazard.', o: [['Forwarding', 'ALU RAW'], ['Stall', 'Load-use'], ['Branch prediction', 'Control'], ['Split caches', 'Structural']], why: 'Standard pairing.' },
      { t: 'mcq', q: 'Pipelined clock period is determined by…', o: ['Sum of all stages', 'Slowest stage + register overhead', 'Fastest stage', 'Number of instructions'], a: 1, why: 'Every stage must finish within one cycle.', no: ['That is unpipelined latency.', null, 'Too short.', 'No.'] },
      { t: 'tf', q: 'True or false: a compiler can sometimes remove a load-use stall by reordering instructions.', a: true, why: 'True — place an independent instruction between the load and its use.' }
    ],
    L: { scenario: 'A classmate asks why their CPU simulator shows CPI 1.3 instead of 1 for a 5-stage pipeline.', model: '<p>“Ideally one instruction finishes per cycle, but three things add cycles. Filling and draining the pipe adds 4 cycles total. <b>Data hazards</b>: if an instruction needs a register the previous one hasn’t written yet, it either gets the value through a <b>forwarding</b> path or waits — and after a load it must wait one cycle even with forwarding because the data only arrives after the memory stage. <b>Control hazards</b>: after a branch the CPU keeps fetching before it knows the outcome; if it guessed wrong those instructions are flushed. Count those stall and flush cycles, divide by instructions, and you get your 0.3.”</p>', checklist: ['Ideal CPI = 1', 'Fill/drain', 'RAW hazards and forwarding', 'Load-use stall', 'Branch flush penalty', 'CPI calculation'] },
    M: {
      myths: [['Pipelining makes each instruction faster.', 'Only throughput improves.', ''], ['Forwarding removes all data stalls.', 'Load-use still needs one.', ''], ['k stages → exactly k× speedup.', 'Stalls, fill/drain and register overhead reduce it.', ''], ['Deeper is always better.', 'Mispredict penalties and power grow.', ''], ['Branches are always taken.', 'Outcome must be predicted or waited for.', '']],
      sheet: { def: 'Overlap instructions in 5 stages (IF ID EX MEM WB) with pipeline registers; handle hazards by forwarding, stalls and flushing.', flow: 'IF → ID (hazard check) → EX (forwarded operands) → MEM → WB', points: ['Cycles = k + n − 1 + stalls.', 'ALU RAW: forward EX/MEM → EX (0 stalls).', 'Load-use: 1 stall + MEM/WB forward.', 'Taken branch resolved in EX: 2 flushed (1 if in ID).', 'Clock = slowest stage + register overhead.'], keywords: ['forwarding', 'stall', 'load-use', 'flush', 'CPI'], formula: 'CPI = 1 + stalls / n' }
    }
  });
})();
