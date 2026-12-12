/* VisualCS simulation — threads interleaved instruction by instruction with semaphores, safety checks and deadlock detection */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('process-synchronization', function (kit) {
    const Y = VCS.sync;
    const banner = kit.h('div', { class: 'sy-banner', role: 'status' }); kit.stage.appendChild(banner);
    const cols = kit.h('div', { class: 'sy-cols' }); kit.stage.appendChild(cols);
    const state = kit.h('div', { class: 'sy-state' }); kit.stage.appendChild(state);
    let scn = 'race', variant = 'off', policy = 'rr', seed = 1, R;
    const POL = { rr: 'Round robin', greedy: 'Greedy (run until blocked)', rand: 'Random' };
    function build() {
      R = Y.run(scn, variant, policy, seed, 200);
      const S = Y.SCEN[scn];
      const fr = [{ s: 0, t: `${S.name} — ${S.variants[variant]}`, x: `${S.note} Scheduler: ${POL[policy]}${policy === 'rand' ? ` (seed ${seed})` : ''}. Each step runs one atomic instruction of one thread.`, k: -1 }];
      R.steps.forEach((st, k) => {
        const ins = st.ins;
        const stage = st.res === 'block' ? 1 : /^wait|if \(rc == 1\)/.test(ins) ? 1 : /^signal|if \(rc == 0\)/.test(ins) ? 3 : st.th[st.k].cs || /read|write|count|buffer|data|item/.test(ins) ? 2 : 0;
        fr.push({ s: stage, t: `${k + 1}. ${st.th[st.k].name}: ${ins}`, x: st.msg + (st.viol ? ` <b class="sy-bad">⚠ ${st.viol}.</b>` : ''), k });
      });
      fr.push({ s: 5, t: R.deadlock ? '💥 Deadlock' : R.violations ? '⚠ Finished with safety violations' : '✔ Finished safely', x: R.deadlock ? `Every unfinished thread is blocked (${R.stuck.join(', ')}) and none can ever signal the others: <b>deadlock</b>. ${R.summary}` : `${R.summary}${R.violations ? ` Safety was violated in ${R.violations} step(s) — the first at step ${R.firstViolation + 1}.` : ' No safety violation occurred.'}`, k: R.steps.length - 1, end: true });
      return fr;
    }
    function render(i, f) {
      const st = f.k >= 0 ? R.steps[f.k] : null;
      const th = st ? st.th : R.threads.map(t => ({ name: t.name, pc: 0, status: 'ready', cs: null }));
      const viol = st && st.viol;
      banner.className = 'sy-banner ' + (f.end ? (R.deadlock || R.violations ? 'bad' : 'ok') : viol ? 'bad' : '');
      banner.innerHTML = f.end ? (R.deadlock ? '💥 Deadlock — all remaining threads blocked' : R.violations ? `⚠ ${R.violations} unsafe step(s)` : '✔ Safe run') : viol ? '⚠ ' + viol : st ? `${st.th[st.k].name} ran <code>${st.ins}</code>${st.res === 'block' ? ' and blocked' : ''}` : 'Ready';
      cols.style.setProperty('--n', th.length);
      cols.innerHTML = R.threads.map((t, j) => {
        const s = th[j], ran = st && st.k === j && !f.end;
        const prev = ran ? (st.res === 'block' ? s.pc : s.status === 'done' ? t.code.length - 1 : s.pc - 1) : -1;
        return `<div class="sy-th ${s.status} ${s.cs ? 'in-cs' : ''}"><div class="sy-h"><b>${t.name}</b><span class="sy-st ${s.status}">${s.status}</span></div><ol>${t.code.map((c, n) => `<li class="${c.tag || ''} ${n === s.pc && s.status !== 'done' ? 'pc' : ''} ${n === prev ? 'ran' : ''} ${n < s.pc || s.status === 'done' ? 'past' : ''}">${c.txt}</li>`).join('')}</ol>${s.r != null ? `<div class="sy-reg">r = ${s.r}</div>` : ''}${s.item ? `<div class="sy-reg">item = ${s.item}</div>` : ''}</div>`;
      }).join('');
      const sems = st ? st.sems : Object.fromEntries(Object.entries(R.steps[0] ? R.steps[0].sems : {}).map(([n]) => [n, { v: '…', q: [] }]));
      const vars = st ? st.vars : Y.SCEN[scn].vars;
      const buf = st ? st.buf : [];
      state.innerHTML = `${Object.keys(sems).length ? `<div><div class="sim-cap">Semaphores</div>${Object.entries(sems).map(([n, s]) => `<span class="sy-sem"><b>${n}</b> = <i>${s.v}</i>${s.q.length ? ` <small>queue: ${s.q.join(', ')}</small>` : ''}</span>`).join('')}</div>` : '<div><div class="sim-cap">Semaphores</div><span class="faint">none — unsynchronised</span></div>'}
        <div><div class="sim-cap">Shared variables</div>${Object.entries(vars).map(([n, v]) => `<span class="sy-sem"><b>${n}</b> = <i>${v}</i></span>`).join('')}</div>
        ${scn === 'pc' ? `<div><div class="sim-cap">Buffer (2 slots)</div><div class="sy-buf">${[0, 1, 2, 3].map(k => `<span class="${k >= 2 ? (buf[k] ? 'over' : 'ghost') : buf[k] ? 'full' : ''}">${buf[k] || ''}</span>`).join('')}</div></div>` : ''}`;
    }
    kit.caption('Problem');
    const sb = {}, vb = kit.h('span', { class: 'sim-tools-row', style: 'display:inline-flex;margin:0' });
    function variants() {
      vb.innerHTML = '';
      Object.entries(Y.SCEN[scn].variants).forEach(([v, l]) => { const b = kit.h('button', { class: 'btn btn-sm' + (v === variant ? ' on' : ''), type: 'button' }, l); b.addEventListener('click', () => { variant = v; variants(); kit.setFrames(build(), false); }); vb.appendChild(b); });
    }
    Object.entries(Y.SCEN).forEach(([id, S]) => { sb[id] = kit.button(S.name, () => { scn = id; variant = Object.keys(S.variants)[0]; Object.values(sb).forEach(b => b.classList.toggle('on', b === sb[id])); variants(); kit.setFrames(build(), false); }); });
    sb.race.classList.add('on');
    kit.caption('Version');
    kit.tools.appendChild(vb); variants();
    kit.caption('Scheduler');
    const pb = {};
    Object.entries(POL).forEach(([p, l]) => { pb[p] = kit.button(l, () => { policy = p; Object.values(pb).forEach(b => b.classList.toggle('on', b === pb[p])); kit.setFrames(build(), false); }); });
    pb.rr.classList.add('on');
    kit.button('🎲 New random seed', () => { seed = (seed * 7919 + 13) % 100000 || 1; policy = 'rand'; Object.values(pb).forEach(b => b.classList.toggle('on', b === pb.rand)); kit.setFrames(build(), false); });
    return { frames: build(), render };
  });
})();
