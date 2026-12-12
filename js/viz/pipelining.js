/* VisualCS simulation — cycle-by-cycle 5-stage pipeline diagram with forwarding, stalls and branch flushes */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('pipelining', function (kit) {
    const P = VCS.pipe;
    const stats = kit.h('div', { class: 'pipe-stats' }); kit.stage.appendChild(stats);
    const wrap = kit.h('div', { class: 'pipe-wrap' }); kit.stage.appendChild(wrap);
    const ed = kit.h('div', { class: 'asm-ed' }, '<label class="sim-cap" for="pp-src">Instructions (add/sub/and/or/xor rd, rs1, rs2 · addi rd, rs1, imm · lw rd, off(rs) · sw rs2, off(rs1) · beq/bne rs1, rs2, label — add “# taken” to a branch that is taken)</label><textarea id="pp-src" rows="7" spellcheck="false"></textarea><div class="asm-err" role="status"></div>');
    kit.below.appendChild(ed);
    const ta = ed.querySelector('textarea'), err = ed.querySelector('.asm-err');
    let prog = P.parse(P.programs.data.src), opt = { forward: false, policy: 'predict', branchIn: 'EX' }, S;
    ta.value = P.programs.data.src;
    const live = () => S.rows.filter(r => !r.flushed);
    function stageAt(r, c) {
      if (r.flushed) { if (c > r.killAt) return null; }
      if (c < r.IF) return null;
      if (c < r.ID) return c === r.IF ? ['IF', ''] : ['IF', 'hold'];
      if (c < r.EX) return c === r.ID ? ['ID', r.stall > 0 ? '' : ''] : ['ID', 'stall'];
      if (c === r.EX) return ['EX', r.fwd && r.fwd.length ? 'fwd' : ''];
      if (c === r.MEM) return ['MEM', ''];
      if (c === r.WB) return ['WB', ''];
      return null;
    }
    function build() {
      S = P.schedule(prog, opt);
      const fr = [{ s: 0, t: `${S.n} instructions, ${opt.forward ? 'forwarding ON' : 'forwarding OFF'}, ${opt.policy === 'stall' ? 'stall on branches' : 'predict not-taken'}`, x: 'Each row is an instruction, each column a clock cycle. Press play to advance one cycle at a time.', c: 0 }];
      for (let c = 1; c <= S.cycles; c++) {
        const ev = []; let s = 0;
        S.rows.forEach(r => {
          const st = stageAt(r, c); if (!st) return;
          const name = `<code>${r.ins.text}</code>`;
          if (st[1] === 'stall') { ev.push(`${name} <b>stalls in ID</b>: ${r.why ? `x${r.why.reg.replace(/^x/, '')} is ${r.why.load ? 'being loaded by' : 'not yet written by'} <code>${r.why.p.ins.text}</code>` : 'waiting'} — a bubble enters EX.`); s = Math.max(s, 1); }
          if (st[0] === 'EX' && r.fwd && r.fwd.length) { ev.push(`${name} takes ${r.fwd.map(f => `${f.reg} from <b>${f.from}</b> (forwarded from <code>${f.p.ins.text}</code>)`).join(' and ')}.`); s = Math.max(s, 2); }
          if (r.flushed && c === r.killAt) { ev.push(`${name} was fetched on the wrong path — <b>flushed</b>.`); s = 5; }
          if (st[0] === 'EX' && r.ins.kind === 'branch' && !r.flushed && opt.branchIn === 'EX') { ev.push(`Branch <code>${r.ins.text}</code> resolves in EX: <b>${r.ins.taken ? 'taken' : 'not taken'}</b>.`); s = 5; }
          if (st[0] === 'ID' && st[1] === '' && r.ins.kind === 'branch' && !r.flushed && opt.branchIn === 'ID') { ev.push(`Branch <code>${r.ins.text}</code> resolves in ID: <b>${r.ins.taken ? 'taken' : 'not taken'}</b>.`); s = 5; }
          if (st[0] === 'WB' && r.ins.d && !r.flushed) ev.push(`${name} writes ${r.ins.d}.`);
          if (st[0] === 'MEM' && r.ins.kind === 'load' && !r.flushed) { ev.push(`${name} reads memory — its value exists only from the end of this cycle.`); s = Math.max(s, 3); }
        });
        if (s === 0) s = c <= 2 ? 0 : 4;
        fr.push({ s, t: `Cycle ${c}`, x: ev.length ? ev.join(' ') : 'All stages advance normally.', c });
      }
      fr.push({ s: 4, t: 'Summary', x: `${S.cycles} cycles for ${S.n} instructions: ideal ${S.n + 4}, plus ${S.stalls} stall cycle(s)${S.flushes ? ` and ${S.flushes} flushed instruction(s)` : ''}${opt.policy === 'stall' && prog.some(p => p.kind === 'branch') ? ' and branch bubbles' : ''}. CPI ≈ (${S.cycles} − 4) / ${S.n} = <b>${VCS.fmt(S.cpi, 2)}</b>.`, c: S.cycles });
      return fr;
    }
    function draw(i, f) {
      const C = S.cycles;
      let h = `<table class="pipe" aria-label="Pipeline diagram"><thead><tr><th class="ins">instruction</th>${Array.from({ length: C }, (_, k) => `<th class="${k + 1 === f.c ? 'now' : ''}">${k + 1}</th>`).join('')}</tr></thead><tbody>`;
      S.rows.forEach(r => {
        h += `<tr class="${r.flushed ? 'flushed' : ''}"><td class="ins"><code>${r.ins.text}</code></td>`;
        for (let c = 1; c <= C; c++) {
          const st = c <= f.c ? stageAt(r, c) : null;
          h += `<td class="${c === f.c ? 'now' : ''}">${st ? `<span class="ps ps-${st[0]} ${st[1]}">${st[1] === 'stall' ? 'stall' : st[0]}${st[1] === 'fwd' ? ' ⇢' : ''}</span>` : ''}</td>`;
        }
        h += '</tr>';
      });
      wrap.innerHTML = h + '</tbody></table>';
      stats.innerHTML = `<span><b>${S.cycles}</b> cycles</span><span><b>${S.stalls}</b> stalls</span><span><b>${S.flushes}</b> flushed</span><span>CPI <b>${VCS.fmt(S.cpi, 2)}</b></span><span class="faint">${opt.forward ? 'forwarding on' : 'no forwarding'} · ${opt.policy === 'stall' ? 'stall on branch' : 'predict not-taken'} · branch in ${opt.branchIn}</span>`;
    }
    const setProg = src => { const p = P.parse(src); if (!p.length) { err.textContent = '⚠ no instructions'; return false; } err.textContent = `✔ ${p.length} instructions`; prog = p; return true; };
    kit.caption('Programs');
    const pb = {};
    Object.entries(P.programs).forEach(([id, p]) => { pb[id] = kit.button(p.name, () => { ta.value = p.src; Object.values(pb).forEach(b => b.classList.toggle('on', b === pb[id])); if (setProg(p.src)) kit.setFrames(build(), false); }); });
    pb.data.classList.add('on');
    kit.caption('Hardware');
    const fb = kit.button('⬜ Forwarding', () => { opt.forward = !opt.forward; fb.textContent = (opt.forward ? '✅' : '⬜') + ' Forwarding'; kit.setFrames(build(), true); });
    const bb = kit.button('🔮 Predict not-taken', () => { opt.policy = opt.policy === 'stall' ? 'predict' : 'stall'; bb.textContent = opt.policy === 'stall' ? '⏸ Stall on branch' : '🔮 Predict not-taken'; kit.setFrames(build(), true); });
    const rb = kit.button('Branch resolved in EX', () => { opt.branchIn = opt.branchIn === 'EX' ? 'ID' : 'EX'; rb.textContent = 'Branch resolved in ' + opt.branchIn; kit.setFrames(build(), true); });
    kit.button('⚙ Run my code', () => { Object.values(pb).forEach(b => b.classList.remove('on')); if (setProg(ta.value)) kit.setFrames(build(), false); }, 'btn-primary');
    return { frames: build(), render: draw };
  });
})();
