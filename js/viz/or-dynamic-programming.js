/* VisualCS simulation — dynamic programming in OR: the five-stage route network solved backwards stage by stage (f(node) labels, chosen arcs, shortest or longest via a slider), the work of DP vs explicit enumeration, the resource-allocation stage tables, the production plan as stock and output bars, and the reject-allowance cost curves per production run (slider: defect probability); from VCS.aor */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('or-dynamic-programming', function (kit) {
    const A = VCS.aor, D = A.DATA, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Dynamic programming');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', AMBER = '#d97706', RED = '#dc2626', PURPLE = '#7c3aed';
    let mode = 0, q = 0.5;
    const POS = {}; D.net.stages.forEach((st, k) => st.forEach((v, i) => { POS[v] = [90 + k * 205, 215 + (i - (st.length - 1) / 2) * 120]; }));
    function build() {
      const f = [], net = A.stageNet(D.net.stages, D.net.arcs, mode ? 'max' : 'min'), al = A.allocDP(D.alloc.ret, D.alloc.B), pr = A.productionDP(D.prod), rj = A.rejectAllowance({ q });
      f.push({ s: 0, net, upto: D.net.stages.length, t: `Five stages A → J. Goal: ${mode ? 'longest' : 'shortest'} route. Boundary: f(J) = 0.`, x: 'Stage = column of nodes; state = the node you are at; decision = which arc to take next.' });
      for (let k = net.steps.length - 1; k >= 0; k--) f.push({ s: 1, net, upto: k, t: `Stage ${k + 1}: ${net.steps[k].rows.map(r => `f(${r.v}) = ${mode ? 'max' : 'min'}(${r.cand.map(c => `${c[1]}+${c[2]}`).join(', ')}) = ${r.best} via ${r.arg}`).join(' · ')}`, x: 'Each node uses only the next stage’s f-values: the principle of optimality.' });
      f.push({ s: 2, net, upto: 0, path: true, t: `Optimal route ${net.path.join(' → ')} with length ${net.best}. DP: ${net.adds} additions, ${net.comps} comparisons; enumeration of ${net.paths} paths: ${net.enumAdds} additions, ${net.enumComps} comparisons.`, x: 'Read the decisions forward from A using the stored best arcs.' });
      al.tables.slice().reverse().forEach(tb => f.push({ s: 3, al, stage: tb.stage, t: `Allocation stage ${tb.stage} (${D.alloc.names[tb.stage - 1]}): ${tb.rows.map(r => `f(${r.s}) = ${r.best} [u=${r.arg}]`).join(', ')}`, x: 'State = budget units left; decision = units given to this activity.' }));
      f.push({ s: 3, al, stage: 0, t: `Optimal split ${al.plan.map((u, i) => `${D.alloc.names[i]} ${u}`).join(', ')} → total return ${al.best}.`, x: 'Read forward: stage 1 at s = 4, then the remaining budget.' });
      f.push({ s: 4, pr, t: `Production plan: make ${pr.plan.map(p => p.x).join(', ')} for demand ${D.prod.demand.join(', ')} → total cost $${pr.best}.`, x: 'Producing ahead saves set-ups but costs holding; DP balances them over all months.' });
      rj.stages.forEach((s, k) => f.push({ s: 5, rj, k, t: `Run ${s.n}: f = min over L of [K + 100L + q^L·f_next] = ${s.best} at L = ${s.ties.join(' or ')}`, x: `Each item is defective with probability ${q}; a penalty of 1,600 applies if no good item after run 3.`, end: k === rj.stages.length - 1 }));
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.net) {
        const solved = new Set(); D.net.stages.forEach((st, k) => { if (k >= fr.upto) st.forEach(v => solved.add(v)); });
        const best = {}; fr.net.steps.forEach((s, k) => s.rows.forEach(r => { if (k >= fr.upto) best[r.v] = r.arg; }));
        const onPath = new Set(); if (fr.path) for (let k = 0; k + 1 < fr.net.path.length; k++) onPath.add(fr.net.path[k] + fr.net.path[k + 1]);
        Object.entries(D.net.arcs).forEach(([u, outs]) => Object.entries(outs).forEach(([w, c]) => {
          const [x1, y1] = POS[u], [x2, y2] = POS[w], hl = onPath.has(u + w), chosen = best[u] === w, col = hl ? GREEN : chosen ? PURPLE : VCS.rgba(th.muted, 0.45);
          plot.arrow(ctx, x1 + 26, y1, x2 - 26, y2, col, { w: hl ? 4 : chosen ? 2.5 : 1.2 });
          plot.label(ctx, String(c), x1 + (x2 - x1) * 0.42, y1 + (y2 - y1) * 0.42 - 8, { size: 12, weight: 700, align: 'center', color: col, bg: th.bg });
        }));
        Object.entries(POS).forEach(([v, [x, y]]) => { const s = solved.has(v); plot.circle(ctx, x, y, 24, s ? PURPLE : th.muted, { fill: VCS.rgba(s ? PURPLE : th.muted, s ? 0.18 : 0.06), lw: 2 }); plot.label(ctx, v, x, y + 5, { size: 16, weight: 800, align: 'center' }); if (s) plot.label(ctx, `f=${fr.net.f[v]}`, x, y - 34, { size: 13, weight: 800, align: 'center', color: PURPLE, mono: true }); });
        D.net.stages.forEach((st, k) => plot.label(ctx, `stage ${k + 1}`, 90 + k * 205, 412, { size: 12, align: 'center', color: th.muted }));
        if (fr.path) { const bw = 200; [['enumeration', fr.net.enumAdds, RED], ['DP', fr.net.adds, GREEN]].forEach(([n, v, c], k) => { ctx.save(); ctx.fillStyle = VCS.rgba(c, 0.6); ctx.fillRect(760, 30 + k * 30, v / fr.net.enumAdds * bw, 20); ctx.restore(); plot.label(ctx, `${n}: ${v} additions`, 760, 26 + k * 30, { size: 11, weight: 700, color: c }); }); }
        head.innerHTML = `<span class="ht-pill">NETWORK</span><span class="ht-pill b">${mode ? 'longest' : 'shortest'} path</span><span class="ht-pill g">f(A) ${fr.upto === 0 ? '= ' + fr.net.best : 'pending'}</span>`;
      } else if (fr.al) {
        const tb = fr.al.tables; let x0 = 20;
        tb.forEach(t => { const on = fr.stage === 0 || t.stage >= fr.stage; if (!on) return; const rows = [['s', 'best u', `f${t.stage}(s)`], ...t.rows.map(r => [r.s, r.arg, r.best])]; plot.table(ctx, x0, 40, rows, { colW: [50, 80, 90], rowH: 34, head: true, size: 13, fill: (r, c) => (fr.stage === 0 && r > 0 && t.rows[r - 1].s === (t.stage === 1 ? D.alloc.B : null) ? VCS.rgba(GREEN, 0.2) : null) }); plot.label(ctx, D.alloc.names[t.stage - 1], x0 + 110, 28, { size: 13, weight: 800, align: 'center', color: PURPLE }); x0 += 250; });
        const rows = [['units', ...D.alloc.ret[0].map((_, u) => u)], ...D.alloc.ret.map((r, j) => [D.alloc.names[j], ...r])]; plot.table(ctx, 20, 270, rows, { colW: [150, 60, 60, 60, 60, 60], rowH: 30, head: true, size: 12, fill: (r, c) => (fr.stage === 0 && r > 0 && c - 1 === fr.al.plan[r - 1] ? VCS.rgba(GREEN, 0.25) : null) });
        plot.label(ctx, 'return table R_j(u)', 20, 262, { size: 12, weight: 700, color: th.muted });
        if (fr.stage === 0) plot.label(ctx, `total = ${fr.al.best}`, 660, 330, { size: 26, weight: 800, color: GREEN });
        head.innerHTML = `<span class="ht-pill">ALLOCATION</span><span class="ht-pill b">${fr.stage ? 'stage ' + fr.stage : 'read forward'}</span><span class="ht-pill g">budget ${D.alloc.B}</span>`;
      } else if (fr.pr) {
        const P = fr.pr.plan, bx = 120, gw = 200, base = 330, u = 45;
        P.forEach((p, k) => { const x = bx + k * gw; ctx.save(); ctx.fillStyle = VCS.rgba(BLUE, 0.6); ctx.fillRect(x, base - p.x * u, 50, p.x * u); ctx.fillStyle = VCS.rgba(AMBER, 0.7); ctx.fillRect(x + 60, base - p.end * u, 50, p.end * u); ctx.restore();
          plot.label(ctx, `make ${p.x}`, x + 25, base - p.x * u - 8, { size: 12, weight: 800, align: 'center', color: BLUE }); plot.label(ctx, `end ${p.end}`, x + 85, base - p.end * u - 8, { size: 12, weight: 800, align: 'center', color: AMBER });
          plot.label(ctx, `month ${p.t}`, x + 55, base + 22, { size: 13, weight: 700, align: 'center' }); plot.label(ctx, `demand ${D.prod.demand[k]}`, x + 55, base + 42, { size: 12, align: 'center', color: th.muted }); });
        plot.line(ctx, [[100, base], [930, base]], th.muted, 1.5);
        plot.label(ctx, `set-up $${D.prod.setup} · $${D.prod.unit}/unit · holding $${D.prod.hold}/unit/month · capacity ${D.prod.cap} · storage ${D.prod.store}`, 100, 30, { size: 13, color: th.muted });
        plot.label(ctx, `total $${fr.pr.best}`, 930, 70, { size: 24, weight: 800, align: 'right', color: GREEN });
        head.innerHTML = '<span class="ht-pill">PRODUCTION</span><span class="ht-pill b">4 months</span><span class="ht-pill g">state = stock</span>';
      } else if (fr.rj) {
        const S = fr.rj.stages, L0 = 80, W = 260, top = 60, H = 280;
        S.forEach((s, k) => { if (k < S.length - 1 - fr.k) return; const x0 = L0 + k * (W + 50), max = Math.max(...s.cand.map(c => c[1])), Y = v => top + H - v / max * H, X = L => x0 + L / 6 * W;
          plot.line(ctx, s.cand.map(c => [X(c[0]), Y(c[1])]), PURPLE, 2.5); s.cand.forEach(c => plot.circle(ctx, X(c[0]), Y(c[1]), s.ties.includes(c[0]) ? 7 : 4, s.ties.includes(c[0]) ? GREEN : PURPLE, { fill: s.ties.includes(c[0]) ? GREEN : PURPLE }));
          plot.label(ctx, `run ${s.n}: f = ${s.best}`, x0 + W / 2, top - 20, { size: 14, weight: 800, align: 'center', color: GREEN }); plot.label(ctx, 'lot size L →', x0 + W / 2, top + H + 30, { size: 12, align: 'center', color: th.muted });
          s.cand.forEach(c => plot.label(ctx, String(c[0]), X(c[0]), top + H + 12, { size: 11, align: 'center', color: th.muted })); });
        head.innerHTML = `<span class="ht-pill">REJECT ALLOWANCE</span><span class="ht-pill b">q = ${q}</span><span class="ht-pill g">lots ${fr.rj.lots.join(', ')}</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'objective (0 shortest, 1 longest)', 0, 1, 1, mode, v => { mode = +v; kit.setFrames(build(), true); }, v => (+v ? 'longest' : 'shortest'));
    kit.slider(ctrl, 'defect probability q', 0.1, 0.8, 0.05, q, v => { q = Math.round(v * 100) / 100; kit.setFrames(build(), true); }, v => (+v).toFixed(2));
    return { frames: build(), render };
  });
})();
