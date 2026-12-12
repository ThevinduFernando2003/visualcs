/* VisualCS simulation — Banker's safety / request algorithms and deadlock detection, with a resource-allocation graph */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('deadlocks', function (kit) {
    const B = VCS.bank;
    const split = kit.h('div', { class: 'ca-split dl-split' }); kit.stage.appendChild(split);
    const mat = kit.h('div', { class: 'dl-mat' }), rag = kit.h('div', { class: 'dl-rag' }); split.append(mat, rag);
    const reqRow = kit.h('div', { class: 'dl-req' }); kit.below.appendChild(reqRow);
    const ed = kit.h('div', { class: 'asm-ed' }, '<label class="sim-cap" for="dl-src">State: “Available: …” then one row per process “P0: allocation | max” (detection presets: allocation | request)</label><textarea id="dl-src" rows="6" spellcheck="false"></textarea><div class="asm-err" role="status"></div>');
    kit.below.appendChild(ed);
    const ta = ed.querySelector('textarea'), err = ed.querySelector('.asm-err');
    let pid = 'bank', S, mode, note, reqP = 1, reqV;
    function load(id) { const p = B.presets[id]; pid = id; mode = p.mode; note = p.note; ta.value = p.text; S = B.parse(p.text, mode).S; reqV = S.res.map(() => 0); if (p.reqs) { reqP = p.reqs[0][0]; reqV = p.reqs[0][1].slice(); } drawReq(); }
    const V = B.vec, n = () => S.alloc.length;
    function build(pending) {
      const fr = [];
      const demandName = mode === 'detect' ? 'Request' : 'Need';
      const need = mode === 'detect' ? S.req : B.needOf(S.max, S.alloc);
      fr.push({ s: 0, t: mode === 'detect' ? 'Deadlock detection' : 'Banker’s safety algorithm', x: `${note} ${mode === 'detect' ? 'Detection compares each process’s current Request with Work.' : 'Need = Max − Allocation is what each process may still ask for.'} Work starts as Available = ${V(S.avail)}.`, S, need, work: S.avail, finish: S.alloc.map(a => mode === 'detect' && a.every(x => !x)), cur: -1 });
      let T = S, nd = need, R = null, verdict = null;
      if (pending) {
        R = B.request(S, pending.i, pending.v);
        verdict = R.verdict;
        fr.push({ s: 0, t: `P${pending.i} requests ${V(pending.v)}`, x: R.why + (R.trial ? ' Now check the pretended state:' : ''), S: R.trial || S, need: R.trial ? B.needOf(R.trial.max, R.trial.alloc) : need, work: (R.trial || S).avail, finish: S.alloc.map(() => false), cur: pending.i, req: pending });
        if (!R.trial) { fr[fr.length - 1].end = true; fr[fr.length - 1].verdict = verdict; return fr; }
        T = R.trial; nd = B.needOf(T.max, T.alloc);
      }
      const res = mode === 'detect' ? B.detect(T) : B.safety(T);
      const finish = T.alloc.map(a => mode === 'detect' && a.every(x => !x));
      res.checks.forEach(c => {
        if (c.ok) finish[c.i] = true;
        fr.push({ s: c.ok ? 3 : 2, t: `P${c.i}: ${demandName} ${V(c.demand)} ≤ Work ${V(c.work)}? ${c.ok ? 'yes' : 'no'}`, x: c.ok ? `P${c.i} can get everything it still needs, run to completion and return its allocation ${V(T.alloc[c.i])}. Work = ${V(c.work)} + ${V(T.alloc[c.i])} = <b>${V(c.after)}</b>.` : `P${c.i} would need more than is free — skip it for now; it may fit after others finish.`, S: T, need: nd, work: c.ok ? c.after : c.work, finish: finish.slice(), cur: c.i, ok: c.ok, cmpWork: c.work, req: pending });
      });
      const stuck = res.finish.map((f, i) => (f ? null : i)).filter(i => i !== null);
      const seq = res.seq.map(i => 'P' + i).join(', ');
      let x;
      if (mode === 'detect') x = stuck.length ? `No remaining process’s request fits in Work: <b>${stuck.map(i => 'P' + i).join(', ')} are deadlocked</b>. Recovery: abort or preempt one of them and re-run.` : `Every process can finish (order ${seq}) — <b>no deadlock</b>.`;
      else x = res.all ? `All processes can finish in the order ⟨${seq}⟩, so the state is <b>safe</b>.${pending ? ' The request is <b>granted</b>.' : ''}` : `${stuck.map(i => 'P' + i).join(', ')} can never be guaranteed their maximum: the state is <b>unsafe</b>${pending ? ', so the pretended allocation is rolled back and the process waits' : ' (not necessarily deadlocked)'}.`;
      fr.push({ s: 4, t: mode === 'detect' ? (stuck.length ? '💥 Deadlock detected' : '✔ No deadlock') : res.all ? '✔ Safe' : '⚠ Unsafe', x, S: T, need: nd, work: res.work, finish: res.finish, cur: -1, end: true, stuck, seq: res.seq, verdict: pending ? (res.all ? 'grant' : 'deny') : null, req: pending });
      return fr;
    }
    function render(i, f) {
      const T = f.S, m = T.res.length, dn = mode === 'detect' ? 'Request' : 'Need';
      const cell = (v, k, cls) => `<td class="${cls || ''}">${v[k]}</td>`;
      const head = T.res.map(r => `<th>${r}</th>`).join('');
      mat.innerHTML = `<table class="data dl-t"><thead><tr><th rowspan="2"></th><th colspan="${m}">Allocation</th>${mode === 'detect' ? '' : `<th colspan="${m}">Max</th>`}<th colspan="${m}">${dn}</th><th rowspan="2">Finish</th></tr><tr>${head}${mode === 'detect' ? '' : head}${head}</tr></thead><tbody>${T.alloc.map((a, r) => {
        const cur = r === f.cur, cls = cur ? (f.ok === undefined ? 'cur' : f.ok ? 'cur ok' : 'cur no') : f.end && f.stuck && f.stuck.includes(r) ? 'dead' : '';
        return `<tr class="${cls}"><th>P${r}</th>${a.map((_, k) => cell(a, k)).join('')}${mode === 'detect' ? '' : T.max[r].map((_, k) => cell(T.max[r], k)).join('')}${f.need[r].map((_, k) => cell(f.need[r], k, cur && f.cmpWork ? (f.need[r][k] <= f.cmpWork[k] ? 'le' : 'gt') : '')).join('')}<td>${f.finish[r] ? '✔' : '✘'}</td></tr>`;
      }).join('')}</tbody></table>
      <div class="dl-work"><span class="sim-cap">Work</span>${f.work.map((v, k) => `<span><small>${T.res[k]}</small>${v}</span>`).join('')}${f.end && f.seq ? `<span class="dl-seq">${f.seq.length ? '⟨' + f.seq.map(s => 'P' + s).join(', ') + '⟩' : ''}</span>` : ''}${f.verdict ? `<b class="dl-v ${f.verdict}">${{ grant: '✔ GRANT', deny: '✘ DENY — wait', wait: '⏳ WAIT', error: '✘ ERROR' }[f.verdict]}</b>` : ''}</div>`;
      // resource-allocation graph
      const th = VCS.plot.theme(), N = T.alloc.length, W = 420, H = 300;
      const px = r => 40 + (W - 80) * (N === 1 ? 0.5 : r / (N - 1)), rx = k => 60 + (W - 120) * (m === 1 ? 0.5 : k / (m - 1));
      const total = T.res.map((_, k) => T.avail[k] + T.alloc.reduce((s, a) => s + a[k], 0));
      let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Resource-allocation graph"><defs><marker id="dl-ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10Z" fill="context-stroke"/></marker></defs>`;
      T.alloc.forEach((a, r) => a.forEach((v, k) => { if (v) s += `<line x1="${rx(k)}" y1="${H - 70}" x2="${px(r)}" y2="72" stroke="${th.tp}" stroke-width="${1 + v * 0.8}" marker-end="url(#dl-ar)" opacity=".8"/><text x="${(rx(k) * 0.35 + px(r) * 0.65)}" y="${(H - 70) * 0.35 + 72 * 0.65 - 3}" font-size="11" font-weight="700" style="fill:${th.tp}">${v}</text>`; }));
      f.need.forEach((a, r) => a.forEach((v, k) => { if (v && !f.finish[r]) s += `<line x1="${px(r) + 6}" y1="72" x2="${rx(k) + 6}" y2="${H - 72}" stroke="${f.end && f.stuck && f.stuck.includes(r) ? '#dc2626' : '#d97706'}" stroke-width="1.6" stroke-dasharray="5 4" marker-end="url(#dl-ar)"/>`; }));
      T.alloc.forEach((a, r) => { const dead = f.end && f.stuck && f.stuck.includes(r); s += `<circle cx="${px(r)}" cy="48" r="22" fill="${f.finish[r] ? VCS.rgba('#16a34a', 0.25) : 'var(--surface-2)'}" stroke="${dead ? '#dc2626' : r === f.cur ? th.tp : VCS.color('p')}" stroke-width="${dead || r === f.cur ? 3 : 1.8}"/><text x="${px(r)}" y="53" text-anchor="middle" font-size="13" font-weight="800" style="fill:var(--text)">P${r}</text>`; });
      T.res.forEach((name, k) => { const x = rx(k), y = H - 70, w = Math.max(54, total[k] * 9 + 16); s += `<rect x="${x - w / 2}" y="${y}" width="${w}" height="44" rx="5" fill="var(--surface)" stroke="var(--border-strong)" stroke-width="1.6"/><text x="${x}" y="${y + 16}" text-anchor="middle" font-size="12" font-weight="800" style="fill:var(--text)">${name}</text>`; for (let d = 0; d < total[k]; d++) { const free = d < T.avail[k]; s += `<circle cx="${x - (total[k] - 1) * 4.5 + d * 9}" cy="${y + 31}" r="3.2" fill="${free ? '#16a34a' : th.axis}"/>`; } });
      rag.innerHTML = s + `</svg><p class="faint">solid = allocated · dashed = ${mode === 'detect' ? 'requested' : 'may still need'} · green dot = free instance</p>`;
    }
    function drawReq() {
      if (mode === 'detect') { reqRow.innerHTML = '<span class="faint">Detection presets have no request step — compare the two detection presets.</span>'; return; }
      reqRow.innerHTML = `<span class="sim-cap">Try a request:</span> <label>process <select class="dl-sel">${S.alloc.map((_, i) => `<option value="${i}" ${i === reqP ? 'selected' : ''}>P${i}</option>`).join('')}</select></label> ${S.res.map((r, k) => `<label>${r} <input class="dl-num" type="number" min="0" max="20" value="${reqV[k] || 0}" data-k="${k}"></label>`).join('')} <button class="btn btn-sm btn-primary" type="button">Run request algorithm</button>`;
      reqRow.querySelector('select').addEventListener('change', e => { reqP = +e.target.value; });
      reqRow.querySelectorAll('input').forEach(inp => inp.addEventListener('input', () => { reqV[+inp.dataset.k] = Math.max(0, +inp.value || 0); }));
      reqRow.querySelector('button').addEventListener('click', () => kit.setFrames(build({ i: reqP, v: reqV.slice() }), false));
    }
    kit.caption('System');
    const pb = {};
    Object.entries(B.presets).forEach(([id, p]) => { pb[id] = kit.button(p.name, () => { load(id); err.textContent = ''; Object.values(pb).forEach(b => b.classList.toggle('on', b === pb[id])); kit.setFrames(build(), false); }); });
    pb.bank.classList.add('on');
    kit.button('⚙ Load my state', () => {
      const p = B.parse(ta.value, mode);
      if (p.errs.length) { err.textContent = '⚠ ' + p.errs[0]; return; }
      S = p.S; note = 'Your system.'; reqV = S.res.map(() => 0); reqP = 0; drawReq(); err.textContent = `✔ ${S.alloc.length} processes, ${S.res.length} resource types`;
      Object.values(pb).forEach(b => b.classList.remove('on')); kit.setFrames(build(), false);
    }, 'btn-primary');
    load('bank');
    return { frames: build(), render };
  });
})();
