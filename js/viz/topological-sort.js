/* VisualCS simulation — topological sort: in-degrees on a 7-task release plan, Kahn's algorithm taking ready tasks and freeing successors, the DFS method reading the order from finish times, a circular dependency that leaves tasks stuck, all valid orders, and an earliest-start Gantt chart with the critical path (slider: API task duration), from VCS.gt */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('topological-sort', function (kit) {
    const T = VCS.gt, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const cv = plot.canvas(kit.stage, 1000, 440, 'Topological sort');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', SLATE = '#64748b';
    const A = T.DAG(), N = T.TASK.names, P = [[80, 90], [80, 300], [270, 90], [270, 300], [460, 195], [610, 195], [610, 360]];
    let api = T.TASK.dur[2];
    /* every valid order, by backtracking (7 vertices: cheap) */
    function allOrders(g) { const indeg = new Array(g.n).fill(0); g.adj.forEach(a => a.forEach(v => indeg[v]++)); const used = [], out = [], cur = []; const go = () => { if (cur.length === g.n) { out.push(cur.slice()); return; } for (let v = 0; v < g.n; v++) if (!used[v] && !indeg[v]) { used[v] = true; cur.push(v); g.adj[v].forEach(w => indeg[w]--); go(); g.adj[v].forEach(w => indeg[w]++); cur.pop(); used[v] = false; } }; go(); return out; }
    function draw(ctx, th, g, o) {
      g.edges.forEach(([u, v]) => { const c = (o.edge && o.edge(u, v)) || th.muted; plot.arrow(ctx, P[u][0], P[u][1], P[v][0], P[v][1], c, { r1: 34, r2: 36, w: c === th.muted ? 1.8 : 3, bend: u === 6 && v === 3 ? 0.25 : 0 }); });
      P.forEach(([x, y], v) => { const c = (o.col && o.col(v)) || SLATE; ctx.fillStyle = o.fill && o.fill(v) ? VCS.rgba(c, 0.3) : th.surface; ctx.strokeStyle = c; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(x, y, 52, 26, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); plot.label(ctx, N[v], x, y + 5, { size: 14, weight: 800, align: 'center', color: th.text }); if (o.tag && o.tag(v) != null) plot.label(ctx, String(o.tag(v)), x, y - 34, { size: 12, weight: 800, mono: true, align: 'center', color: o.tagc || BLUE }); });
    }
    const orderBar = (ctx, th, order, y, c) => { plot.label(ctx, 'order', 720, y - 10, { size: 12, weight: 800, color: th.muted }); order.forEach((v, k) => { ctx.fillStyle = VCS.rgba(c, 0.25); ctx.fillRect(720 + (k % 3) * 90, y + Math.floor(k / 3) * 40, 84, 32); ctx.strokeStyle = c; ctx.strokeRect(720 + (k % 3) * 90, y + Math.floor(k / 3) * 40, 84, 32); plot.label(ctx, `${k + 1}. ${N[v]}`, 762 + (k % 3) * 90, y + 21 + Math.floor(k / 3) * 40, { size: 12, weight: 800, align: 'center', color: th.text }); }); };
    function build() {
      const f = [], k = T.kahn(A), dur = T.TASK.dur.slice(); dur[2] = api; const dt = T.dfsTopo(A), cyc = T.graph(7, A.edges.concat([[6, 3]]), true), kc = T.kahn(cyc), sc = T.schedule(A, dur), all = allOrders(A);
      f.push({ s: 0, kind: 'deg', k, t: `in-degrees: ${N.map((n, v) => `${n} ${k.indeg0[v]}`).join(' · ')} → ready {spec, schema}`, x: 'A task with in-degree 0 has no unfinished prerequisites.' });
      k.trace.forEach((tr, j) => f.push({ s: 1, kind: 'kahn', k, j, tr, t: `take ${N[tr.u]}${tr.freed.length ? ' → in-degree of ' + tr.freed.map(v => N[v]).join(', ') + ' reaches 0: ready' : ''} → ready {${tr.ready.map(v => N[v]).join(', ')}}`, x: 'Everything in the ready set could run in parallel right now.' }));
      const r = T.dfs(A), leaves = r.events.filter(e => e[0] === 'leave');
      leaves.forEach((e, j) => f.push({ s: 2, kind: 'dfs', r, j, t: `${N[e[1]]} finishes at time ${e[2]} → place it at the front of the order` + (j === leaves.length - 1 ? ` → ${dt.order.map(v => N[v]).join(', ')}` : ''), x: 'A task finishes only after everything that depends on it, so it belongs before them.' }));
      f.push({ s: 3, kind: 'cyc', kc, cyc, t: `add release → UI: Kahn outputs ${kc.order.map(v => N[v]).join(', ')} and stops; ${kc.stuck.map(v => N[v]).join(', ')} never reach in-degree 0`, x: 'UI → tests → docs → release → UI is a cycle: no valid order exists.' });
      f.push({ s: 4, kind: 'all', all, t: `${all.length} valid orders — only the first four tasks (spec, schema, API, UI) change places; tests, docs and release are always last`, x: 'A topological order is rarely unique; build tools may pick any of them.' });
      f.push({ s: 5, kind: 'gantt', sc, dur, t: `API ${api} day${api > 1 ? 's' : ''}: project ${sc.span} days, critical path ${sc.crit.map(v => N[v]).join(' → ')}`, x: 'ES(v) = max over prerequisites of ES(u) + dur(u); the longest chain sets the length.', end: true });
      return f;
    }
    function render(i, fr) {
      cv.clear(); const ctx = cv.ctx, th = plot.theme();
      if (fr.kind === 'deg') {
        draw(ctx, th, A, { col: v => fr.k.indeg0[v] ? SLATE : AMBER, fill: v => !fr.k.indeg0[v], tag: v => 'in ' + fr.k.indeg0[v] });
        plot.label(ctx, '● ready (in-degree 0)', 720, 80, { size: 14, weight: 800, color: AMBER });
        head.innerHTML = '<span class="ht-pill">IN-DEGREES</span><span class="ht-pill b">7 tasks, 8 edges</span>';
      } else if (fr.kind === 'kahn') {
        const done = new Set(fr.k.order.slice(0, fr.j + 1)), ready = new Set(fr.tr.ready);
        draw(ctx, th, A, { col: v => v === fr.tr.u ? BLUE : done.has(v) ? GREEN : ready.has(v) ? AMBER : SLATE, fill: v => done.has(v) || ready.has(v), tag: v => done.has(v) ? null : 'in ' + fr.tr.indeg[v], edge: (u) => done.has(u) ? VCS.rgba(GREEN, 0.35) : null });
        orderBar(ctx, th, fr.k.order.slice(0, fr.j + 1), 60, GREEN);
        plot.label(ctx, `ready: {${fr.tr.ready.map(v => N[v]).join(', ')}}`, 720, 260, { size: 14, weight: 800, color: AMBER });
        head.innerHTML = `<span class="ht-pill">KAHN</span><span class="ht-pill g">${fr.j + 1} / 7</span>`;
      } else if (fr.kind === 'dfs') {
        const leaves = fr.r.events.filter(e => e[0] === 'leave').slice(0, fr.j + 1), fin = new Map(leaves.map(e => [e[1], e[2]]));
        draw(ctx, th, A, { col: v => v === leaves[leaves.length - 1][1] ? BLUE : fin.has(v) ? GREEN : SLATE, fill: v => fin.has(v), tag: v => `${fr.r.d[v]}/${fin.has(v) ? fin.get(v) : '·'}`, tagc: '#7c3aed' });
        orderBar(ctx, th, leaves.map(e => e[1]).reverse(), 60, GREEN);
        plot.label(ctx, 'labels: discovery / finish', 720, 260, { size: 12, color: th.muted });
        head.innerHTML = `<span class="ht-pill">DFS METHOD</span><span class="ht-pill g">${fr.j + 1} finished</span>`;
      } else if (fr.kind === 'cyc') {
        const out = new Set(fr.kc.order), stuck = new Set(fr.kc.stuck);
        draw(ctx, th, fr.cyc, { col: v => out.has(v) ? GREEN : RED, fill: () => true, edge: (u, v) => stuck.has(u) && stuck.has(v) ? RED : null });
        orderBar(ctx, th, fr.kc.order, 60, GREEN);
        plot.label(ctx, `stuck: ${fr.kc.stuck.map(v => N[v]).join(', ')}`, 720, 160, { size: 14, weight: 800, color: RED });
        plot.label(ctx, 'cycle: UI → tests → docs → release → UI', 720, 190, { size: 13, color: RED });
        head.innerHTML = '<span class="ht-pill">CYCLE</span><span class="ht-pill r">3 / 7 output</span>';
      } else if (fr.kind === 'all') {
        plot.label(ctx, `all ${fr.all.length} valid orders of the release plan`, 60, 50, { size: 15, weight: 800, color: th.text });
        fr.all.forEach((o, j) => o.forEach((v, k) => { const x = 60 + k * 128, y = 80 + j * 62, c = v < 4 ? AMBER : BLUE; ctx.fillStyle = VCS.rgba(c, 0.2); ctx.fillRect(x, y, 120, 44); ctx.strokeStyle = c; ctx.strokeRect(x, y, 120, 44); plot.label(ctx, N[v], x + 60, y + 28, { size: 14, weight: 800, align: 'center', color: th.text }); }));
        plot.label(ctx, 'amber: tasks whose position varies · blue: fixed by the chain tests → docs → release', 60, 410, { size: 12, weight: 800, color: AMBER });
        head.innerHTML = `<span class="ht-pill">ALL ORDERS</span><span class="ht-pill b">${fr.all.length}</span>`;
      } else {
        const { sc, dur } = fr, crit = new Set(sc.crit), X = d => 170 + d * (760 / Math.max(sc.span, 1)), y0 = 50;
        for (let d = 0; d <= sc.span; d++) { plot.line(ctx, [[X(d), y0 - 6], [X(d), y0 + 7 * 48]], VCS.rgba('#94a3b8', 0.35), 1); plot.label(ctx, String(d), X(d), y0 - 12, { size: 11, mono: true, align: 'center', color: th.muted }); }
        N.forEach((n, v) => { const y = y0 + v * 48 + 6, c = crit.has(v) ? RED : BLUE; plot.label(ctx, `${n} (${dur[v]})`, 160, y + 24, { size: 14, weight: 800, align: 'right', color: th.text }); ctx.fillStyle = VCS.rgba(c, 0.55); ctx.fillRect(X(sc.es[v]), y, X(sc.ef[v]) - X(sc.es[v]) - 2, 34); });
        plot.label(ctx, `red = critical path · project length ${sc.span} days`, 170, y0 + 7 * 48 + 26, { size: 13, weight: 800, color: RED });
        head.innerHTML = `<span class="ht-pill">SCHEDULE</span><span class="ht-pill r">${sc.span} days</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'API task duration (days)', 1, 8, 1, api, v => { api = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
