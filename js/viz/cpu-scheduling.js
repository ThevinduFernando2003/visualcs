/* VisualCS simulation — scheduling decisions step by step: ready queue, Gantt chart, metrics, algorithm comparison */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('cpu-scheduling', function (kit) {
    const S = VCS.sched;
    const qline = kit.h('div', { class: 'sc-q' }); kit.stage.appendChild(qline);
    const gbox = kit.h('div', { class: 'diagram-wrap', style: 'margin:.2rem 0' }); kit.stage.appendChild(gbox);
    const split = kit.h('div', { class: 'ca-split' }); kit.stage.appendChild(split);
    const tbl = kit.h('div', {}), cmp = kit.h('div', {}); split.append(tbl, cmp);
    const ed = kit.h('div', { class: 'asm-ed' }, '<label class="sim-cap" for="sc-src">Processes: name arrival burst priority (one per line, up to 8)</label><textarea id="sc-src" rows="4" spellcheck="false"></textarea><div class="asm-err" role="status"></div>');
    const ctrl = kit.h('div', { class: 'sliders' });
    kit.below.append(ctrl, ed);
    const ta = ed.querySelector('textarea'), err = ed.querySelector('.asm-err');
    let procs, note, alg = 'FCFS', q = 3, R;
    const pal = ['#2563eb', '#dc2626', '#16a34a', '#d97706', '#7c3aed', '#0891b2', '#db2777', '#65a30d'];
    const col = id => pal[procs.findIndex(p => p.id === id) % pal.length];
    function load(text, n) { procs = S.parse(text).procs; note = n; ta.value = text; }
    load(S.presets.classic.text, S.presets.classic.note);
    function build() {
      R = S.schedule(procs, alg, q);
      const fr = [{ s: 0, t: `${S.ALGS[alg].long}${alg === 'RR' ? `, q = ${q}` : ''}`, x: `${note} ${procs.length} processes: ${procs.map(p => `${p.id} (arrives ${p.at}, burst ${p.bt}${alg.startsWith('PRI') ? ', priority ' + p.pr : ''})`).join('; ')}.`, upto: 0, d: null }];
      R.decisions.forEach((d, k) => {
        const segEnd = (R.decisions[k + 1] || { t: R.end }).t;
        fr.push({ s: d.reason ? 3 : 1, t: `t = ${d.t}: run ${d.pick}`, x: `${d.reason ? d.reason + '. ' : ''}Ready queue: ${d.queue.map(p => p.id).join(', ')}. ${S.ALGS[alg].name} picks <b>${d.pick}</b> — ${d.why}.${d.queue.length > 1 ? ' Others keep waiting.' : ''}`, upto: segEnd, d });
      });
      const a = R.avg;
      fr.push({ s: 5, t: `Average WT ${VCS.fmt(a.wt, 2)} · TAT ${VCS.fmt(a.tat, 2)} · RT ${VCS.fmt(a.rt, 2)}`, x: `All processes finish at t = ${R.end} with ${R.switches} context switches. Waiting time = turnaround − burst; response time = first run − arrival. The chart on the right runs every algorithm on the same workload.`, upto: R.end, d: null, end: true });
      return fr;
    }
    function render(i, f) {
      const th = VCS.plot.theme(), T = Math.max(R.end, 1), x0 = 40, W = 1020, sc = W / T, X = t => x0 + t * sc;
      let s = `<svg viewBox="0 0 1100 120" role="img" aria-label="Gantt chart">`;
      R.segs.forEach(g => {
        if (g.start >= f.upto) return;
        const e = Math.min(g.end, f.upto), c = g.p ? col(g.p) : th.faint;
        s += `<rect x="${X(g.start)}" y="18" width="${(e - g.start) * sc}" height="46" rx="4" fill="${g.p ? VCS.rgba(c, 0.85) : 'var(--surface-2)'}" stroke="var(--surface)" stroke-width="1.5"/>`;
        if ((e - g.start) * sc > 24) s += `<text x="${(X(g.start) + X(e)) / 2}" y="47" text-anchor="middle" font-size="14" font-weight="800" fill="${g.p ? '#fff' : th.faint}">${g.p || 'idle'}</text>`;
      });
      const ticks = new Set([0, T]); R.segs.forEach(g => { if (g.start < f.upto) { ticks.add(g.start); ticks.add(Math.min(g.end, f.upto)); } });
      [...ticks].forEach(t => { s += `<line x1="${X(t)}" y1="64" x2="${X(t)}" y2="72" stroke="${th.axis}"/><text x="${X(t)}" y="88" text-anchor="middle" font-size="12" style="fill:var(--muted)">${t}</text>`; });
      procs.forEach(p => { s += `<path d="M${X(p.at)},104 l-5,8 h10z" fill="${col(p.id)}"><title>${p.id} arrives at ${p.at}</title></path>`; });
      s += `<text x="${x0}" y="12" font-size="11" style="fill:var(--muted)">▲ arrivals below · time →</text>`;
      gbox.innerHTML = s + '</svg>';
      const d = f.d;
      qline.innerHTML = `<span class="sim-cap">${d ? `Ready queue at t = ${d.t}` : f.end ? 'Finished' : 'Ready queue'}</span> ${d ? d.queue.map(p => `<span class="sc-p ${p.id === d.pick ? 'pick' : ''}" style="--c:${col(p.id)}">${p.id}<small>${alg === 'SRTF' ? 'rem ' + p.rem : alg === 'SJF' ? 'burst ' + p.bt : alg.startsWith('PRI') ? 'pri ' + p.pr : ''}</small></span>`).join('') : ''}`;
      const done = R.rows.filter(r => r.ct <= f.upto);
      tbl.innerHTML = `<table class="data sc-t"><thead><tr><th>P</th><th>AT</th><th>BT</th>${alg.startsWith('PRI') ? '<th>Pri</th>' : ''}<th>CT</th><th>TAT</th><th>WT</th><th>RT</th></tr></thead><tbody>${R.rows.map(r => { const ok = r.ct <= f.upto; return `<tr><td><b style="color:${col(r.id)}">${r.id}</b></td><td>${r.at}</td><td>${r.bt}</td>${alg.startsWith('PRI') ? `<td>${r.pr}</td>` : ''}<td>${ok ? r.ct : ''}</td><td>${ok ? r.tat : ''}</td><td>${ok ? r.wt : ''}</td><td>${ok ? r.rt : ''}</td></tr>`; }).join('')}${done.length === R.rows.length ? `<tr class="sc-avg"><td colspan="${alg.startsWith('PRI') ? 5 : 4}">average</td><td>${VCS.fmt(R.avg.tat, 2)}</td><td>${VCS.fmt(R.avg.wt, 2)}</td><td>${VCS.fmt(R.avg.rt, 2)}</td></tr>` : ''}</tbody></table>`;
      const all = Object.keys(S.ALGS).map(k => ({ k, r: S.schedule(procs, k, q) })), mx = Math.max(...all.map(z => Math.max(z.r.avg.wt, z.r.avg.rt)), 1);
      cmp.innerHTML = `<div class="sim-cap">Same workload, every algorithm${f.end ? '' : ' (step to the end to compare)'}</div>${all.map(z => `<div class="sc-bar ${z.k === alg ? 'on' : ''}"><span>${S.ALGS[z.k].name}${z.k === 'RR' ? ' q' + q : ''}</span><div><i style="width:${z.r.avg.wt / mx * 100}%"></i><i class="rt" style="width:${z.r.avg.rt / mx * 100}%"></i></div><b>${VCS.fmt(z.r.avg.wt, 2)}</b></div>`).join('')}<p class="faint">bar = average waiting time · thin bar = average response time</p>`;
      cmp.style.opacity = f.end ? 1 : 0.55;
    }
    kit.caption('Workload');
    const pb = {};
    Object.entries(S.presets).forEach(([id, p]) => { pb[id] = kit.button(p.name, () => { load(p.text, p.note); err.textContent = ''; Object.values(pb).forEach(b => b.classList.toggle('on', b === pb[id])); kit.setFrames(build(), false); }); });
    pb.classic.classList.add('on');
    kit.caption('Algorithm');
    const ab = {};
    Object.entries(S.ALGS).forEach(([k, a]) => { ab[k] = kit.button(a.name, () => { alg = k; Object.values(ab).forEach(b => b.classList.toggle('on', b === ab[k])); kit.setFrames(build(), false); }); });
    ab.FCFS.classList.add('on');
    kit.slider(ctrl, 'RR quantum q', 1, 12, 1, q, v => { q = v; kit.setFrames(build(), alg !== 'RR'); });
    kit.button('⚙ Run my processes', () => {
      const p = S.parse(ta.value);
      if (p.errs.length) { err.textContent = '⚠ ' + p.errs[0]; return; }
      if (!p.procs.length || p.procs.length > 8) { err.textContent = '⚠ give 1 to 8 processes'; return; }
      load(ta.value, 'Your workload.'); err.textContent = `✔ ${procs.length} processes`;
      Object.values(pb).forEach(b => b.classList.remove('on')); kit.setFrames(build(), false);
    }, 'btn-primary');
    return { frames: build(), render };
  });
})();
