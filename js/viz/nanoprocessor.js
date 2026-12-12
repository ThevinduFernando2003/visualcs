/* VisualCS simulation — nanoprocessor datapath executing assembled programs (fetch/decode + execute per instruction) */
(function () {
  const VCS = window.VCS;
  const N = VCS.nano;
  const spec = {
    w: 1100, h: 400, title: 'Nanoprocessor datapath simulation',
    desc: 'Program counter, program ROM, instruction decoder, register bank, operand multiplexers, add/sub unit, load multiplexer, jump logic and next-PC multiplexer. R7 drives the LEDs.',
    nodes: [
      ['pc', 20, 30, 150, 70, 'Program Counter', '3-bit register', 'purple', { d: 'Holds the address of the instruction being executed.' }],
      ['inc', 20, 160, 150, 60, '3-bit adder', 'PC + 1', 'purple', { d: 'Always computes PC + 1.' }],
      ['nx', 20, 290, 150, 70, 'Next-PC mux', '2-way 3-bit', 'cyan', { d: 'Chooses PC + 1, or the jump address when the jump flag is set.' }],
      ['rom', 200, 30, 240, 120, 'Program ROM', '8 × 12-bit', 'blue', { d: 'Stores the assembled program; ▶ marks the instruction at PC.' }],
      ['dec', 470, 30, 190, 120, 'Instruction Decoder', 'control signals', 'amber', { d: 'Turns opcode and fields into register enable, mux selects, add/sub mode, load select and jump check.' }],
      ['jl', 470, 290, 190, 70, 'Jump logic', 'JZR: R = 0 ?', 'red', { d: 'Raises the jump flag when the instruction is JZR and the selected register is zero.' }],
      ['reg', 690, 30, 180, 120, 'Register Bank', 'R0 = 0 always', 'green', { d: 'Eight 4-bit registers; the decoder enables at most one to load per cycle.' }],
      ['mux', 900, 30, 180, 80, 'Operand muxes', '2 × 8-way 4-bit', 'cyan', { d: 'Select operands A and B from the registers.' }],
      ['au', 900, 160, 180, 100, 'Add/Sub unit', '4-bit RCA + XOR', 'p', { d: 'Adds, or subtracts for NEG (0 − R); outputs zero and overflow flags.' }],
      ['lm', 690, 300, 180, 66, 'Load mux', 'immediate / result', 'cyan', { d: 'MOVI selects the immediate value; ADD and NEG select the add/sub result.' }],
      ['out', 900, 300, 180, 66, 'R7 → LEDs', '', 'slate', { d: 'Register 7 is wired to the board’s LEDs and 7-segment display.' }]
    ],
    edges: [['pc', 'rom', 'addr'], ['rom', 'dec', '12b'], ['dec', 'reg', 'enable'], ['reg', 'mux', ''], ['mux', 'au', 'A, B'], ['au', 'lm', 'result', { via: [[990, 333]] }], ['lm', 'reg', 'bus'], ['dec', 'lm', 'imm', { via: [[675, 160], [675, 333]] }],
      ['dec', 'jl', 'JZR, d'], ['mux', 'jl', 'R value', { via: [[1090, 125], [1090, 280], [565, 280]], dash: true }], ['jl', 'nx', 'flag, d'], ['pc', 'inc', ''], ['inc', 'nx', 'PC+1'], ['nx', 'pc', 'next', { via: [[185, 325], [185, 65]] }], ['reg', 'out', '', { via: [[880, 170], [880, 333]] }]]
  };
  function steps(asm, words) {
    const r = N.run(words), out = [];
    out.push({ s: 0, t: 'Reset', x: 'The reset button clears the PC and all registers to 0. The program is already in the ROM.', a: ['pc', 'reg'], n: { pc: 'PC = 0', out: 'LEDs 0000', au: '', dec: '', rom: '▶ 0: ' + asm[0], reg: 'all 0' }, view: { pc: 0, R: Array(8).fill(0), ch: -1, asm } });
    r.trace.forEach(t => {
      const d = t.d, sig = d.op === 3 ? `jump check R${d.ra}` : `enable R${d.ra}${d.ra === 0 ? ' (ignored)' : ''} · load ${d.loadSel}${d.op !== 2 ? ` · A=R${d.selA} B=R${d.selB} · ${d.sub ? 'SUB' : 'ADD'}` : ''}`;
      out.push({ s: 1, t: `Fetch & decode @ PC = ${t.pc}: ${d.text}`, x: `The PC sends address ${t.pc} to the ROM, which outputs <code>${N.bin(t.w, 12).replace(/(..)(...)(...)(....)/, '$1 $2 $3 $4')}</code>. Opcode <b>${N.bin(d.op, 2)}</b> = ${d.name}. Decoder signals: ${sig}.`, a: ['pc', 'rom', 'dec'], p: [['pc', 'rom', 'addr ' + t.pc, 'purple'], ['rom', 'dec', N.bin(t.w, 12), 'blue']], n: { dec: d.text, rom: '▶ ' + t.pc + ': ' + d.text }, view: { pc: t.pc, R: t.before, ch: -1, asm } });
      let st;
      if (d.op === 2) st = { s: 4, t: `Execute: R${d.ra} ← ${d.d4}`, x: `The load mux selects the immediate value <b>${N.bin(d.d4, 4)}</b> from the instruction; at the clock edge it is written to R${d.ra}${t.wroteR0 ? ' — but R0 is hard-wired to 0, so nothing changes' : ''}. PC ← PC + 1 = ${t.nextPc}.`, a: ['dec', 'lm', 'reg', 'inc', 'nx', 'pc'], p: [['dec', 'lm', 'imm ' + d.d4, 'amber'], ['lm', 'reg', 'R' + d.ra + '←' + d.d4, 'green'], ['inc', 'nx', 'PC+1', 'purple']] };
      else if (d.op === 0 || d.op === 1) {
        const A = d.op === 1 ? 0 : t.before[d.ra], B = t.before[d.op === 1 ? d.ra : d.rb];
        st = { s: 3, t: `Execute: ${d.text} → ${N.s4(t.result)}`, x: d.op === 1 ? `NEG uses subtract mode with R0 as operand A: 0 − ${N.s4(B)} = 0000 + ${N.bin(~B & 15, 4)} + 1 = <b>${N.bin(t.result, 4)}</b> (${N.s4(t.result)}).` : `Muxes select R${d.ra} = ${N.bin(A, 4)} (${N.s4(A)}) and R${d.rb} = ${N.bin(B, 4)} (${N.s4(B)}). Sum = <b>${N.bin(t.result, 4)}</b> (${N.s4(t.result)})${t.V ? ' — <b>overflow!</b> the true result does not fit in 4 signed bits' : ''}. Written to R${d.ra}${t.wroteR0 ? ' (ignored: R0)' : ''}.`, a: ['reg', 'mux', 'au', 'lm', 'reg', 'nx', 'pc'], p: [['reg', 'mux', 'A, B', 'green'], ['mux', 'au', `${N.s4(A)}, ${N.s4(B)}`, 'cyan'], ['au', 'lm', N.bin(t.result, 4), 'p'], ['lm', 'reg', 'R' + d.ra, 'green']], n: { au: `${d.sub ? 'SUB' : 'ADD'} = ${N.bin(t.result, 4)} · Z=${t.Z} V=${t.V}` } };
      } else st = { s: 5, t: `Execute: ${d.text} → ${t.jump ? 'jump to ' + t.nextPc : 'no jump'}`, x: `R${d.ra} = ${t.before[d.ra]}${d.ra === 0 ? ' (always 0)' : ''}, so the jump flag is <b>${t.jump ? 1 : 0}</b> and the next-PC mux selects ${t.jump ? 'the jump address ' + d.d3 : 'PC + 1 = ' + t.nextPc}.${t.selfLoop ? ' It jumps to itself: the program has <b>halted</b>.' : ''}`, a: ['dec', 'mux', 'jl', 'nx', 'pc'], p: [['mux', 'jl', 'R' + d.ra + '=' + t.before[d.ra], 'cyan'], ['jl', 'nx', t.jump ? 'jump ' + d.d3 : 'no jump', 'red'], ['nx', 'pc', 'PC=' + t.nextPc, 'purple']] };
      const ch = t.result !== null && !t.wroteR0 ? d.ra : -1;
      st.view = { pc: t.pc, R: t.after, ch, asm };
      st.n = Object.assign({ reg: ch >= 0 ? `R${ch} ← ${N.bin(t.after[ch], 4)}` : 'unchanged' }, st.n || {});
      st.n = Object.assign({ pc: 'PC = ' + t.nextPc, out: `LEDs ${N.bin(t.after[7], 4)} = ${N.s4(t.after[7])}` }, st.n || {});
      out.push(st);
    });
    const last = { pc: r.pc, R: r.R, ch: -1, asm };
    if (!r.halted) out.push({ s: 5, t: 'Stopped after 40 instructions', x: 'The program did not reach a halt (a JZR jumping to itself) — the simulator stops here.', a: [], view: last });
    else out.push({ s: 5, t: `Halted: R7 = ${N.s4(r.R[7])}`, x: `The processor is spinning on a self-jump. Final registers: ${r.R.map((v, i) => 'R' + i + '=' + N.s4(v)).join(', ')}. ${r.trace.length} instructions executed.`, a: ['out'], n: { out: `LEDs ${N.bin(r.R[7], 4)} = ${N.s4(r.R[7])}` }, view: last });
    return out;
  }
  const first = N.assemble(N.programs.sum.src);
  VCS.defineSim('nanoprocessor', VCS.flowSim(spec, steps(first.asm, first.words), {
    tools(kit, flow, api) {
      const panel = kit.h('div', { class: 'nano-panel' }); kit.stage.appendChild(panel);
      const base = api.render;
      api.render = function (i, f, ctx) {
        base(i, f, ctx);
        const v = f.view; if (!v) return;
        panel.innerHTML = `<div><div class="sim-cap">Program ROM</div><table class="data nano-t"><tbody>${v.asm.map((s, k) => `<tr class="${k === v.pc ? 'hl' : ''}"><td>${k === v.pc ? '▶' : ''}</td><td>${k}</td><td><code>${s}</code></td></tr>`).join('')}</tbody></table></div>
          <div><div class="sim-cap">Register bank</div><table class="data nano-t"><tbody>${v.R.map((x, k) => `<tr class="${k === v.ch ? 'hl' : ''}"><td>R${k}</td><td><code>${N.bin(x, 4)}</code></td><td class="num">${N.s4(x)}</td><td>${k === 0 ? '<span class="faint">hard-wired</span>' : k === 7 ? '<span class="faint">→ LEDs</span>' : k === v.ch ? '← written' : ''}</td></tr>`).join('')}</tbody></table></div>`;
      };
      const ed = kit.h('div', { class: 'asm-ed' }, `<label class="sim-cap" for="asm-src">Assembly (MOVI R,d · ADD Ra,Rb · NEG R · JZR R,d; “;” comments; max 8 lines)</label><textarea id="asm-src" rows="8" spellcheck="false"></textarea><div class="asm-err" role="status"></div>`);
      kit.below.appendChild(ed);
      const ta = ed.querySelector('textarea'), err = ed.querySelector('.asm-err');
      ta.value = N.programs.sum.src;
      function load(src) {
        const a = N.assemble(src);
        err.innerHTML = a.errors.length ? a.errors.map(e => '⚠ ' + e).join('<br>') : `✔ ${a.asm.filter(s => !s.startsWith('(')).length} instructions assembled`;
        if (a.errors.length) return;
        api.frames = steps(a.asm, a.words);
        kit.setFrames(api.frames, false);
      }
      kit.caption('Programs');
      const pb = {};
      Object.entries(N.programs).forEach(([id, p]) => { pb[id] = kit.button(p.name, () => { ta.value = p.src; Object.values(pb).forEach(b => b.classList.toggle('on', b === pb[id])); load(p.src); }); });
      pb.sum.classList.add('on');
      kit.button('⚙ Assemble & run', () => { Object.values(pb).forEach(b => b.classList.remove('on')); load(ta.value); }, 'btn-primary');
    }
  }));
})();
