/* VisualCS simulation — Constraint satisfaction: colour a seven-region wheel map (slider: 2–4 colours); plain backtracking to its first dead end, forward checking with pruned domains and a wipe-out, MAC, MRV with degree and LCV, an AC-3 pass after fixing the centre, and a comparison of assignments and backtracks, from VCS.srch */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('constraint-satisfaction', function (kit) {
    const A = VCS.srch, plot = VCS.plot, M = A.MAP;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const cv = plot.canvas(kit.stage, 1000, 440, 'Map colouring as a CSP');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const RED = '#dc2626', AMBER = '#d97706', GREEN = '#16a34a';
    const FILL = { red: '#ef4444', green: '#22c55e', blue: '#3b82f6', yellow: '#eab308' };
    const XY = { N: [330, 70], NE: [470, 150], E: [470, 300], S: [330, 380], SW: [190, 300], W: [190, 150], C: [330, 225] };
    let K = 3;
    function replay(trace, upto) { const stack = []; for (let k = 0; k <= upto; k++) { const e = trace[k], at = stack.findIndex(q => q.v === e.v); if (at >= 0) stack.length = at; stack.push(e); } return stack; }
    function frame(s, trace, k, label, x, extra) { const st = replay(trace, k), e = trace[k], asg = {}; st.forEach(q => asg[q.v] = q.x); return Object.assign({ s, asg, dom: e.dom, bad: e.ok ? null : e.v, t: label, x }, extra || {}); }
    function build() {
      const vals = A.COLOURS.slice(0, K), full = {}; M.vars.forEach(v => full[v] = vals.slice()); const f = [];
      const plain = A.solve(M, K, {}), fc = A.solve(M, K, { inference: 'fc' }), mac = A.solve(M, K, { inference: 'mac' }), heur = A.solve(M, K, { inference: 'fc', mrv: true, degree: true, lcv: true });
      f.push({ s: 0, asg: {}, dom: full, t: `variables ${M.vars.join(', ')} · domain {${vals.join(', ')}} · ${M.edges.length} constraints: neighbours differ (C borders all 6 others)`, x: 'Model.' });
      // plain backtracking: up to the first time a variable is re-assigned (a dead end)
      let dead = plain.trace.findIndex((e, k) => k && plain.trace.slice(0, k).some(q => q.v === e.v)); if (dead < 0) dead = plain.trace.length;
      for (let k = 0; k < Math.min(dead, 7); k++) { const e = plain.trace[k], last = k === dead - 1; f.push(frame(1, plain.trace, k, last && dead < plain.trace.length ? `${e.v} = ${e.x} → next variable ${M.vars.find(v => !replay(plain.trace, k).some(q => q.v === v)) || ''} has no consistent colour → dead end → backtrack` : `plain backtracking assigns ${e.v} = ${e.x} (consistent with earlier choices)`, 'Plain backtracking.', { dom: null, deadNext: last && dead < plain.trace.length })); }
      f.push({ s: 1, asg: plain.found ? plain.solution : {}, dom: null, t: `plain backtracking: ${plain.assigns} assignments, ${plain.backtracks} backtracks → ${plain.found ? 'solution' : 'no solution'}`, x: 'Plain backtracking.' });
      const fcEnd = Math.min(fc.trace.length, (fc.trace.findIndex(e => !e.ok) + 1) || 4);
      for (let k = 0; k < fcEnd; k++) { const e = fc.trace[k]; f.push(frame(2, fc.trace, k, `forward checking: ${e.v} = ${e.x}${e.ok ? ' → remove it from the neighbours’ domains' : ` → a neighbour’s domain is empty (${M.vars.filter(v => !e.dom[v].length).join(', ')}) → reject at once`}`, 'Forward checking.')); }
      f.push({ s: 2, asg: mac.found ? mac.solution : {}, dom: null, t: `forward checking ${fc.assigns} assignments / ${fc.backtracks} backtracks · MAC (AC-3 after every assignment) ${mac.assigns} / ${mac.backtracks}`, x: 'Forward checking and MAC.' });
      heur.trace.forEach((e, k) => f.push(frame(3, heur.trace, k, `${k === 0 ? 'MRV ties everywhere → degree picks C (6 neighbours)' : 'MRV picks the smallest domain'}: ${e.v} = ${e.x}${e.ok ? '' : ' ✗'}`, 'MRV, degree, LCV.')));
      const d0 = {}; M.vars.forEach(v => d0[v] = vals.slice()); d0.C = [vals[0]]; const ac = A.ac3(M, d0);
      f.push({ s: 4, asg: { C: vals[0] }, dom: ac.dom, arcs: ac.log.map(q => q.arc), t: `AC-3 with C = ${vals[0]}: ${ac.log.length} revisions (${ac.log.map(q => `${q.arc[0]}→${q.arc[1]}`).join(', ')})${ac.ok ? ` → rim domains {${ac.dom.N.join(', ')}}` : ' → a domain wiped out: inconsistent'}`, x: 'AC-3.' });
      const runs = [['plain', plain], ['FC', fc], ['MAC', mac], ['FC+MRV+deg+LCV', heur]];
      f.push({ s: 5, asg: heur.found ? heur.solution : {}, dom: null, runs, t: heur.found ? `solution: ${M.vars.map(v => `${v} ${heur.solution[v]}`).join(', ')} · backtracks ${runs.map(([n, r]) => `${n} ${r.backtracks}`).join(', ')}` : `no ${K}-colouring exists: N, NE and C are mutually adjacent · backtracks ${runs.map(([n, r]) => `${n} ${r.backtracks}`).join(', ')}`, x: 'Result.', end: true });
      return f;
    }
    function render(i, fr) {
      cv.clear(); const ctx = cv.ctx, th = plot.theme();
      M.edges.forEach(([a, b]) => { const hl = fr.arcs && fr.arcs.some(q => (q[0] === a && q[1] === b) || (q[0] === b && q[1] === a)); plot.line(ctx, [XY[a], XY[b]], hl ? AMBER : th.axis, hl ? 4 : 2); });
      M.vars.forEach(v => { const [x, y] = XY[v], c = fr.asg[v]; ctx.beginPath(); ctx.arc(x, y, 34, 0, Math.PI * 2); ctx.fillStyle = c ? FILL[c] : th.surface; ctx.fill(); ctx.lineWidth = fr.bad === v ? 5 : 2.5; ctx.strokeStyle = fr.bad === v ? RED : th.text; ctx.stroke();
        plot.label(ctx, v, x, y + 6, { size: 17, weight: 800, align: 'center', color: c ? '#ffffff' : th.text });
        if (fr.dom && !c) { const d = fr.dom[v] || []; if (!d.length) plot.label(ctx, '∅', x, y + 54, { size: 18, weight: 800, align: 'center', color: RED }); d.forEach((q, j) => { ctx.beginPath(); ctx.arc(x - (d.length - 1) * 9 + j * 18, y + 50, 7, 0, Math.PI * 2); ctx.fillStyle = FILL[q]; ctx.fill(); }); } });
      if (fr.deadNext) { const [x, y] = XY.C; plot.label(ctx, '✗ no colour left', x, y - 44, { size: 13, weight: 800, align: 'center', color: RED }); }
      const px = 600; plot.label(ctx, 'map: six outer regions in a ring around C', px, 60, { size: 13, weight: 700, color: th.muted });
      if (fr.runs) { plot.label(ctx, 'method', px, 120, { size: 13, weight: 800, color: th.muted }); plot.label(ctx, 'assignments', px + 200, 120, { size: 13, weight: 800, color: th.muted }); plot.label(ctx, 'backtracks', px + 310, 120, { size: 13, weight: 800, color: th.muted });
        fr.runs.forEach(([n, r], k) => { const y = 155 + k * 36; plot.label(ctx, n, px, y, { size: 14, weight: 700, color: th.text }); plot.label(ctx, String(r.assigns), px + 240, y, { size: 14, mono: true, align: 'right', color: th.text }); plot.label(ctx, String(r.backtracks), px + 350, y, { size: 14, mono: true, weight: 800, align: 'right', color: r.backtracks ? RED : GREEN }); }); }
      else { const lines = Object.keys(fr.asg).map(v => `${v} = ${fr.asg[v]}`); plot.label(ctx, 'current assignment', px, 120, { size: 13, weight: 800, color: th.muted }); lines.forEach((l, k) => plot.label(ctx, l, px, 150 + k * 26, { size: 14, mono: true, color: th.text }));
        if (fr.dom) plot.label(ctx, 'dots under an unassigned region = its remaining domain', px, 360, { size: 12, color: th.muted }); }
      head.innerHTML = `<span class="ht-pill">${['MODEL', 'BACKTRACKING', 'FORWARD CHECKING', 'MRV + DEGREE + LCV', 'AC-3', 'RESULT'][fr.s]}</span><span class="ht-pill b">${K} colours</span>${fr.bad ? '<span class="ht-pill r">wipe-out</span>' : ''}`;
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'colours', 2, 4, 1, K, v => { K = Math.round(v); kit.setFrames(build(), true); }, v => `${Math.round(v)} colours`);
    return { frames: build(), render };
  });
})();
