/* VisualCS simulation — sequencing: single-machine timelines under FCFS, SPT, WSPT and EDD with due dates, late jobs and the measures table; Johnson’s rule filling the sequence from both ends pick by pick; the two-machine Gantt chart with idle time and the distribution of makespans over all 120 orders; and the three-machine reduction’s Gantt chart (slider: J3’s time on machine 1); from VCS.aor */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('job-sequencing', function (kit) {
    const A = VCS.aor, D = A.DATA, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Sequencing');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const JC = ['#2563eb', '#16a34a', '#d97706', '#7c3aed', '#db2777'], RED = '#dc2626', GREEN = '#16a34a', PURPLE = '#7c3aed';
    let a3 = 9;
    function permAll(n) { const out = []; const rec = (p, rest) => { if (!rest.length) { out.push(p); return; } rest.forEach((x, i) => rec([...p, x], [...rest.slice(0, i), ...rest.slice(i + 1)])); }; rec([], [...Array(n).keys()]); return out; }
    function build() {
      const f = [], j = D.johnson, a = j.a.slice(); a[2] = a3; const jo = A.johnson(a, j.b), all = permAll(5).map(p => A.flowShop(p, [a, j.b]).makespan), j3 = A.johnson3(D.johnson3.A, D.johnson3.B, D.johnson3.C);
      ['FCFS', 'SPT', 'WSPT', 'EDD'].forEach((rule, k) => { const sm = A.singleMachine(D.single, rule); f.push({ s: k === 0 ? 0 : k === 1 ? 1 : 2, sm, t: `${rule}: ${sm.seq.join(' → ')} · mean flow ${sm.meanFlow.toFixed(1)} · Σw·C ${sm.weightedFlow} · total tardiness ${sm.totalTard} · max lateness ${sm.maxLate} · tardy jobs ${sm.tardy}`, x: { FCFS: 'Order of arrival: simple and fair, but not optimal for any measure.', SPT: 'Shortest first minimises mean flow time.', WSPT: 'Smallest p/w first minimises weighted flow time.', EDD: 'Earliest due date first minimises maximum lateness.' }[rule] }); });
      jo.log.forEach((l, k) => f.push({ s: 3, jo, a, k, t: `Pick ${k + 1}: smallest remaining time ${l.v} is ${j.names[l.job]} on M${l.m} → place ${l.m === 1 ? 'at the front' : 'at the back'}: [${l.left.map(x => j.names[x]).join(' ')} … ${l.right.map(x => j.names[x]).join(' ')}]`, x: 'Short M1 jobs early start M2 sooner; short M2 jobs late finish sooner.' }));
      f.push({ s: 4, jo, a, all, t: `Johnson sequence ${jo.seq.map(x => j.names[x]).join(' → ')}: makespan ${jo.makespan}, idle M1 ${jo.idle[0]}, M2 ${jo.idle[1]}. All 120 orders: best ${Math.min(...all)}, worst ${Math.max(...all)}.`, x: 'Gantt chart: start on M2 = max(M1 finish, M2 free).' });
      f.push({ s: 5, j3, t: `Three machines: min A = ${Math.min(...D.johnson3.A)} ≥ max B = ${Math.max(...D.johnson3.B)} → reduce to G = A + B, H = B + C. Sequence ${j3.seq.map(x => D.johnson3.names[x]).join(' → ')}, makespan ${j3.makespan}.`, x: 'Valid because the middle machine is dominated.', end: true });
      return f;
    }
    function gantt(ctx, sched, names, L, top, scale, rowH, th, labels) {
      sched.forEach((row, m) => { const y = top + m * (rowH + 14); plot.label(ctx, labels[m], L - 10, y + rowH / 2 + 5, { size: 13, weight: 700, align: 'right' }); let prev = 0;
        row.forEach(s => { if (s.s > prev) { ctx.save(); ctx.fillStyle = VCS.rgba(RED, 0.15); ctx.fillRect(L + prev * scale, y, (s.s - prev) * scale, rowH); ctx.restore(); }
          ctx.save(); ctx.fillStyle = VCS.rgba(JC[s.j % 5], 0.65); ctx.fillRect(L + s.s * scale, y, (s.e - s.s) * scale - 1, rowH); ctx.restore(); plot.label(ctx, names[s.j], L + (s.s + s.e) / 2 * scale, y + rowH / 2 + 5, { size: 12, weight: 800, align: 'center', color: '#fff' }); prev = s.e; }); });
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.sm) {
        const L = 60, scale = 28, y = 70;
        fr.sm.rows.forEach((r, k) => { const s = r.C - r.p, late = r.T > 0; ctx.save(); ctx.fillStyle = VCS.rgba(JC[r.i], 0.65); ctx.fillRect(L + s * scale, y, r.p * scale - 1, 44); ctx.restore(); plot.label(ctx, r.name, L + (s + r.C) / 2 * scale, y + 27, { size: 15, weight: 800, align: 'center', color: '#fff' });
          const dx = L + r.due * scale; plot.line(ctx, [[dx, y + 50 + k * 22], [dx, y + 60 + k * 22]], JC[r.i], 3); plot.label(ctx, `${r.name}: C ${r.C}, due ${r.due}${late ? `, late ${r.T}` : ''}`, L + r.C * scale, y + 64 + k * 22, { size: 12, weight: 700, color: late ? RED : GREEN }); });
        for (let t = 0; t <= 28; t += 4) plot.label(ctx, String(t), L + t * scale, y - 8, { size: 11, align: 'center', color: th.muted });
        plot.table(ctx, 60, 250, [['rule', 'sequence', 'mean flow', 'Σ w·C', 'tardiness', 'L max', 'tardy'], [fr.sm.rule, fr.sm.seq.join(''), fr.sm.meanFlow.toFixed(1), fr.sm.weightedFlow, fr.sm.totalTard, fr.sm.maxLate, fr.sm.tardy]], { colW: [80, 120, 100, 90, 100, 80, 80], rowH: 40, head: true, size: 13 });
        plot.table(ctx, 60, 340, [['job', ...D.single.map(j => j.name)], ['p', ...D.single.map(j => j.p)], ['due', ...D.single.map(j => j.due)], ['w', ...D.single.map(j => j.w)]].map(r => r), { colW: [60, 50, 50, 50, 50, 50], rowH: 20, head: true, size: 11 });
        head.innerHTML = `<span class="ht-pill">SINGLE MACHINE</span><span class="ht-pill b">${fr.sm.rule}</span><span class="ht-pill g">mean flow ${fr.sm.meanFlow.toFixed(1)}</span>`;
      } else if (fr.k != null) {
        const j = D.johnson, l = fr.jo.log[fr.k], used = new Set(fr.jo.log.slice(0, fr.k + 1).map(x => x.job));
        plot.table(ctx, 40, 40, [['job', ...j.names], ['M1 (a)', ...fr.a], ['M2 (b)', ...j.b]], { colW: [90, 70, 70, 70, 70, 70], rowH: 42, head: true, size: 14, fill: (r, c) => (c > 0 && r > 0 && c - 1 === l.job && r === l.m ? VCS.rgba(GREEN, 0.35) : c > 0 && used.has(c - 1) ? VCS.rgba(th.muted, 0.15) : null) });
        const slots = new Array(5).fill(null); l.left.forEach((x, k) => { slots[k] = x; }); l.right.forEach((x, k) => { slots[5 - l.right.length + k] = x; });
        slots.forEach((x, k) => { const sx = 120 + k * 150, sy = 260; ctx.save(); ctx.strokeStyle = th.muted; ctx.lineWidth = 2; ctx.strokeRect(sx, sy, 120, 70); if (x != null) { ctx.fillStyle = VCS.rgba(JC[x], 0.6); ctx.fillRect(sx, sy, 120, 70); } ctx.restore(); plot.label(ctx, x != null ? j.names[x] : '?', sx + 60, sy + 42, { size: 20, weight: 800, align: 'center', color: x != null ? '#fff' : th.muted }); plot.label(ctx, `position ${k + 1}`, sx + 60, sy + 90, { size: 11, align: 'center', color: th.muted }); });
        plot.label(ctx, `min = ${l.v} on M${l.m} → ${l.m === 1 ? 'front' : 'back'}`, 560, 100, { size: 18, weight: 800, color: l.m === 1 ? '#2563eb' : '#d97706' });
        head.innerHTML = `<span class="ht-pill">JOHNSON</span><span class="ht-pill b">pick ${fr.k + 1}/5</span><span class="ht-pill g">front ← · → back</span>`;
      } else if (fr.all) {
        const mk = fr.jo.makespan, scale = 600 / Math.max(mk, 30);
        gantt(ctx, fr.jo.sched, D.johnson.names, 80, 40, scale, 46, th, ['M1', 'M2']);
        for (let t = 0; t <= mk; t += 5) plot.label(ctx, String(t), 80 + t * scale, 160, { size: 11, align: 'center', color: th.muted });
        plot.line(ctx, [[80 + mk * scale, 30], [80 + mk * scale, 150]], RED, 2, [5, 4]); plot.label(ctx, `makespan ${mk}`, 80 + mk * scale + 6, 34, { size: 14, weight: 800, color: RED });
        const lo = Math.min(...fr.all), hi = Math.max(...fr.all), cnt = {}; fr.all.forEach(v => { cnt[v] = (cnt[v] || 0) + 1; }); const mx = Math.max(...Object.values(cnt)), bw = 700 / (hi - lo + 1);
        Object.entries(cnt).forEach(([v, c]) => { const x = 120 + (v - lo) * bw, h = c / mx * 150; ctx.save(); ctx.fillStyle = VCS.rgba(+v === mk ? GREEN : PURPLE, +v === mk ? 0.8 : 0.4); ctx.fillRect(x, 390 - h, bw - 3, h); ctx.restore(); });
        [lo, hi].forEach(v => plot.label(ctx, String(v), 120 + (v - lo) * bw + bw / 2, 406, { size: 11, align: 'center' }));
        plot.label(ctx, `makespans of all 120 orders (green = Johnson’s ${mk})`, 120, 222, { size: 12, weight: 700, color: th.muted });
        head.innerHTML = `<span class="ht-pill">GANTT</span><span class="ht-pill b">makespan ${mk}</span><span class="ht-pill g">best of 120</span>`;
      } else if (fr.j3) {
        const mk = fr.j3.makespan, scale = 820 / mk;
        gantt(ctx, fr.j3.sched, D.johnson3.names, 90, 50, scale, 50, th, ['A', 'B', 'C']);
        for (let t = 0; t <= mk; t += 5) plot.label(ctx, String(t), 90 + t * scale, 260, { size: 11, align: 'center', color: th.muted });
        plot.table(ctx, 90, 290, [['job', ...D.johnson3.names], ['G = A + B', ...fr.j3.G], ['H = B + C', ...fr.j3.H]], { colW: [110, 70, 70, 70, 70, 70], rowH: 32, head: true, size: 13 });
        head.innerHTML = `<span class="ht-pill">3 MACHINES</span><span class="ht-pill b">valid reduction</span><span class="ht-pill g">makespan ${mk}</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'J3 time on machine 1', 1, 14, 1, a3, v => { a3 = +v; kit.setFrames(build(), true); }, v => String(v));
    return { frames: build(), render };
  });
})();
