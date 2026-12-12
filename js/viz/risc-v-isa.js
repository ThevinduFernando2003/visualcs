/* VisualCS simulation — RISC-V: encode each instruction into coloured fields, then execute it on a single-cycle model */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('risc-v-isa', function (kit) {
    const R = VCS.rv;
    const enc = kit.h('div', { class: 'rv-enc' }); kit.stage.appendChild(enc);
    const grid = kit.h('div', { class: 'rv-grid' }); kit.stage.appendChild(grid);
    const ed = kit.h('div', { class: 'asm-ed' }, '<label class="sim-cap" for="rv-src">RV32I assembly (add sub and or xor slt sll srl · addi andi ori xori slti slli srli · lw sw · beq bne blt bge · lui auipc · jal jalr; labels “name:”; comments “#”)</label><textarea id="rv-src" rows="10" spellcheck="false"></textarea><div class="asm-err" role="status"></div>');
    kit.below.appendChild(ed);
    const ta = ed.querySelector('textarea'), err = ed.querySelector('.asm-err');
    let cur = 'sum', A, RUN, MEM;
    const KIND = { o: 'opcode', r: 'source register', d: 'destination', f: 'function', i: 'immediate' };
    function build() {
      const fr = [{ s: 0, t: 'Program loaded at address 0x000', x: `${A.prog.length} instructions × 4 bytes. PC = 0; sp = 0x400; all other registers 0.${Object.keys(MEM).length ? ' Data memory holds the array at 0x100.' : ''}`, k: -1 }];
      RUN.trace.forEach((t, k) => {
        const F = t.F;
        fr.push({ s: 1, t: `${R.hex(t.pc).slice(-3)}: ${F.text} — ${F.fmt[0]}-type`, x: `opcode <b>${R.bits(F.opcode, 7)}</b> → ${F.fmt[0]}-type${F.fmt === 'IL' ? ' (load)' : F.fmt === 'IJ' ? ' (jalr)' : ''}. ${F.fmt === 'S' || F.fmt === 'B' ? 'The immediate is split so that rs1 and rs2 stay in their usual places. ' : ''}${'imm' in F ? `Immediate = ${F.imm} (sign bit = instruction bit 31). ` : ''}Machine code <b>${R.hex(F.word)}</b>.`, k, ph: 'enc' });
        const d = t.wrote >= 0 ? `${R.ABI[t.wrote]} ← ${t.after[t.wrote]}` : t.mw ? `mem[${R.hex(t.mw[0])}] ← ${t.mw[1]}` : '';
        fr.push({ s: F.fmt === 'IL' || F.fmt === 'S' ? 4 : F.fmt === 'B' || F.fmt === 'J' || F.fmt === 'IJ' ? 5 : 3, t: `Execute: ${F.mode} addressing`, x: `${t.note ? t.note + '. ' : ''}${d ? '<b>' + d + '</b>. ' : ''}${F.rd === 0 && t.wrote < 0 && (F.fmt === 'J' || F.fmt === 'IJ') ? 'rd = x0, so the return address is discarded. ' : ''}Next PC = ${R.hex(t.next)}${t.self ? ' — a jump to itself: the program is finished.' : ''}`, k, ph: 'exe' });
      });
      return fr;
    }
    function draw(i, f) {
      const t = f.k >= 0 ? RUN.trace[f.k] : null, F = t && t.F;
      if (F) {
        enc.innerHTML = `<div class="rv-word">${F.fields.map(([n, b, m, kd]) => `<div class="rv-f k-${kd}" style="flex:${b.length}"><div class="rv-n">${n}</div><div class="rv-b">${b.split('').map(c => `<i>${c}</i>`).join('')}</div><div class="rv-m">${m || '&nbsp;'}</div></div>`).join('')}</div>
          <div class="rv-legend">${Object.entries(KIND).map(([k, v]) => `<span class="k-${k}">■</span> ${v}`).join(' · ')} &nbsp;|&nbsp; <code>${R.hex(F.word)}</code> = <code>${F.text}</code></div>`;
      } else enc.innerHTML = '<div class="rv-word empty">Step forward to fetch the first instruction.</div>';
      const pc = t ? t.pc : 0, regs = f.ph === 'exe' ? t.after : t ? t.before : (() => { const x = Array(32).fill(0); x[2] = 0x400; return x; })();
      const show = [...new Set([0, 1, 2, 5, 6, 7, 10, 11, ...A.prog.flatMap(p => [p.rd, p.rs1, p.rs2].filter(v => v !== undefined))])].sort((a, b) => a - b);
      const memNow = Object.assign({}, MEM); RUN.trace.slice(0, f.ph === 'exe' ? f.k + 1 : Math.max(0, f.k)).forEach(s => { if (s.mw) memNow[s.mw[0]] = s.mw[1]; });
      grid.innerHTML = `<div><div class="sim-cap">Program</div><table class="data nano-t"><tbody>${A.prog.map(p => `<tr class="${t && p.pc === pc ? 'hl' : ''}"><td>${t && p.pc === pc ? '▶' : ''}</td><td><code>${R.hex(p.pc).slice(-3)}</code></td><td><code>${p.text}</code></td><td class="faint">${p.fmt[0]}</td></tr>`).join('')}</tbody></table></div>
        <div><div class="sim-cap">Registers</div><table class="data nano-t"><tbody>${show.map(n => `<tr class="${f.ph === 'exe' && t.wrote === n ? 'hl' : ''}"><td>x${n}</td><td>${R.ABI[n]}</td><td class="num"><code>${regs[n] | 0}</code></td></tr>`).join('')}</tbody></table>
        ${Object.keys(memNow).length ? `<div class="sim-cap mt-1">Data memory</div><table class="data nano-t"><tbody>${Object.keys(memNow).map(Number).sort((a, b) => a - b).map(a => `<tr class="${t && (t.addr === a) && f.ph === 'exe' ? 'hl' : ''}"><td><code>${R.hex(a).slice(-3)}</code></td><td class="num">${memNow[a]}</td></tr>`).join('')}</tbody></table>` : ''}</div>`;
    }
    function load(id, src, mem) {
      const a = R.assemble(src);
      err.innerHTML = a.errors.length ? a.errors.map(e => '⚠ ' + e).join('<br>') : `✔ ${a.prog.length} instructions assembled`;
      if (a.errors.length || !a.prog.length) return false;
      A = a; MEM = mem || {}; RUN = R.run(a.prog, MEM); cur = id; return true;
    }
    ta.value = R.programs.sum.src; load('sum', ta.value, R.programs.sum.mem);
    kit.caption('Programs');
    const pb = {};
    Object.entries(R.programs).forEach(([id, p]) => { pb[id] = kit.button(p.name, () => { ta.value = p.src; Object.values(pb).forEach(b => b.classList.toggle('on', b === pb[id])); if (load(id, p.src, p.mem)) kit.setFrames(build(), false); }); });
    pb.sum.classList.add('on');
    kit.button('⚙ Assemble & run', () => { Object.values(pb).forEach(b => b.classList.remove('on')); if (load('custom', ta.value, cur === 'sum' ? R.programs.sum.mem : MEM)) kit.setFrames(build(), false); }, 'btn-primary');
    return { frames: build(), render: draw };
  });
})();
