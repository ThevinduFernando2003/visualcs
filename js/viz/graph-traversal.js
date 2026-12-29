/* VisualCS simulation — graph traversal: the sample graph with its adjacency lists, BFS from a chosen start with the queue, distances and parent tree, the shortest path read back from parents, DFS with discovery/finish times and tree/back edges, components and the bipartite 2-colouring, and BFS versus DFS on a maze (slider: BFS start vertex), from VCS.gt */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('graph-traversal', function (kit) {
    const T = VCS.gt, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const cv = plot.canvas(kit.stage, 1000, 440, 'Graph traversal');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#64748b';
    const U = T.U(), P = [[90, 210], [230, 100], [230, 320], [400, 170], [400, 370], [570, 270], [560, 70], [690, 70]];
    const M = T.grid(T.MAZE), GB = T.gridBfs(M), GD = T.gridDfs(M);
    let s0 = 0;
    const ek = (u, v) => Math.min(u, v) + '-' + Math.max(u, v);
    function draw(ctx, th, o) {
      U.edges.forEach(([u, v]) => { const c = o.edge ? o.edge(u, v) : null; plot.line(ctx, [P[u], P[v]], c || th.muted, c ? 4 : 1.6, o.dash && o.dash(u, v) ? [7, 6] : null); });
      P.forEach(([x, y], v) => { const c = (o.col && o.col(v)) || SLATE, f = o.fill && o.fill(v); plot.circle(ctx, x, y, 22, th.surface, { fill: th.surface }); plot.circle(ctx, x, y, 22, c, { fill: f ? VCS.rgba(c, 0.35) : th.surface, lw: 2.5 }); plot.label(ctx, String(v), x, y + 6, { size: 16, weight: 800, align: 'center', color: th.text }); if (o.tag && o.tag(v) != null) plot.label(ctx, String(o.tag(v)), x, y - 30, { size: 12, weight: 800, mono: true, align: 'center', color: o.tagc || PURPLE, bg: th.surface }); });
    }
    function build() {
      const f = [], b = T.bfs(U, s0), d = T.dfs(U), comp = T.components(U), bp = T.bipartite(U);
      f.push({ s: 0, kind: 'adj', t: `adjacency lists: ${U.adj.map((a, v) => `${v}: [${a.join(', ')}]`).join(' · ')} — ${U.edges.length} edges, ${2 * U.edges.length} list entries`, x: 'Each undirected edge appears in two lists, so memory is O(V + E).' });
      b.trace.forEach((tr, j) => f.push({ s: 1, kind: 'bfs', b, j, tr, t: `take ${tr.u} (distance ${tr.dist[tr.u]}) → ${tr.found.length ? 'mark and enqueue ' + tr.found.join(', ') + ' at distance ' + (tr.dist[tr.u] + 1) : 'no unseen neighbours'} → queue [${tr.queue.join(', ')}]`, x: 'Vertices are marked when enqueued, so none is queued twice.' }));
      const far = b.dist.indexOf(Math.max(...b.dist)), path = T.path(b.par, far), unr = b.dist.map((x, v) => x < 0 ? v : -1).filter(v => v >= 0);
      f.push({ s: 2, kind: 'path', b, path, t: `parents form a shortest-path tree; farthest vertex ${far} at distance ${b.dist[far]}: ${path.join(' → ')}` + (unr.length ? ` · unreachable from ${s0}: ${unr.join(', ')}` : ''), x: 'Follow parent pointers back from any vertex to read a fewest-edge path.' });
      d.events.forEach((e, j) => f.push({ s: 3, kind: 'dfs', d, j, t: `${e[0] === 'enter' ? 'discover' : 'finish'} ${e[1]} at time ${e[2]}` + (e[0] === 'enter' && d.par[e[1]] >= 0 ? ` (tree edge ${d.par[e[1]]}–${e[1]})` : e[0] === 'enter' ? ' (new DFS root)' : ''), x: 'DFS goes deep first; a vertex finishes only after all its descendants.', }));
      f[f.length - 1].t += ` · back edges ${d.cls.filter(c => c[2] === 'back').map(c => c[0] + '–' + c[1]).join(', ')} close cycles`;
      f.push({ s: 4, kind: 'comp', comp, bp, t: `${comp.k} components ({0…5} and {6, 7}) · BFS 2-colouring: sides {${bp.col.map((c, v) => c ? -1 : v).filter(v => v >= 0).join(', ')}} and {${bp.col.map((c, v) => c ? v : -1).filter(v => v >= 0).join(', ')}} — every edge crosses, so the graph is bipartite`, x: 'A same-colour edge would prove an odd cycle.' });
      [0.5, 1].forEach(fr => f.push({ s: 5, kind: 'maze', alg: 'bfs', fr, t: fr < 1 ? `BFS expands the maze ring by ring: ${Math.round(GB.order.length * fr)} of ${GB.order.length} cells so far` : `BFS reaches T after ${GB.order.length} cells: shortest route ${GB.len} steps`, x: 'All cells at distance d are finished before any at d + 1.' }));
      f.push({ s: 5, kind: 'maze', alg: 'dfs', fr: 1, t: `DFS reaches T after ${GD.order.length} cells, but its route is ${GD.len} steps (BFS: ${GB.len})`, x: 'DFS commits to the first open direction; it finds a route, not the shortest.', end: true });
      return f;
    }
    function render(i, fr) {
      cv.clear(); const ctx = cv.ctx, th = plot.theme();
      if (fr.kind === 'adj') {
        draw(ctx, th, { col: () => BLUE });
        plot.table(ctx, 760, 60, [['vertex', 'neighbours']].concat(U.adj.map((a, v) => [String(v), a.join(', ')])), { colW: [70, 140], rowH: 30, head: true });
        head.innerHTML = '<span class="ht-pill">ADJACENCY LISTS</span><span class="ht-pill b">V = 8, E = 8</span>';
      } else if (fr.kind === 'bfs') {
        const { tr, b, j } = fr, done = new Set(b.order.slice(0, j)), q = new Set(tr.queue);
        draw(ctx, th, { col: v => v === tr.u ? AMBER : done.has(v) ? GREEN : q.has(v) ? BLUE : SLATE, fill: v => v === tr.u || done.has(v) || q.has(v), tag: v => tr.dist[v] >= 0 ? 'd=' + tr.dist[v] : null, tagc: BLUE, edge: (u, v) => (b.par[v] === u || b.par[u] === v) && tr.dist[u] >= 0 && tr.dist[v] >= 0 ? GREEN : null });
        plot.label(ctx, 'queue (front → back)', 760, 60, { size: 13, weight: 800, color: th.text });
        tr.queue.forEach((v, k) => { ctx.fillStyle = VCS.rgba(BLUE, 0.25); ctx.fillRect(760 + k * 44, 72, 40, 40); ctx.strokeStyle = BLUE; ctx.strokeRect(760 + k * 44, 72, 40, 40); plot.label(ctx, String(v), 780 + k * 44, 98, { size: 16, weight: 800, align: 'center', color: th.text }); });
        if (!tr.queue.length) plot.label(ctx, '(empty)', 760, 98, { size: 14, color: th.muted });
        plot.label(ctx, '● current   ● finished   ● in queue', 760, 150, { size: 12, color: th.muted });
        head.innerHTML = `<span class="ht-pill">BFS</span><span class="ht-pill b">start ${s0}</span><span class="ht-pill g">step ${j + 1}</span>`;
      } else if (fr.kind === 'path') {
        const on = new Set(fr.path), pe = new Set(fr.path.slice(1).map((v, k) => ek(v, fr.path[k])));
        draw(ctx, th, { col: v => on.has(v) ? GREEN : fr.b.dist[v] < 0 ? RED : BLUE, fill: v => on.has(v), tag: v => fr.b.dist[v] >= 0 ? 'd=' + fr.b.dist[v] : '∞', tagc: BLUE, edge: (u, v) => pe.has(ek(u, v)) ? GREEN : fr.b.par[v] === u || fr.b.par[u] === v ? VCS.rgba(GREEN, 0.4) : null });
        plot.table(ctx, 760, 60, [['v', 'dist', 'parent']].concat(fr.b.dist.map((x, v) => [String(v), x < 0 ? '∞' : String(x), fr.b.par[v] < 0 ? '—' : String(fr.b.par[v])])), { colW: [50, 70, 80], rowH: 28, head: true });
        head.innerHTML = '<span class="ht-pill">SHORTEST PATH</span><span class="ht-pill g">' + fr.path.join(' → ') + '</span>';
      } else if (fr.kind === 'dfs') {
        const { d, j } = fr, ev = d.events.slice(0, j + 1), dd = {}, ff = {}; ev.forEach(e => (e[0] === 'enter' ? dd : ff)[e[1]] = e[2]);
        const cur = d.events[j][1], back = new Set(d.cls.filter(c => c[2] === 'back' && dd[c[0]] != null && dd[c[1]] != null && (ev.some(e => e[0] === 'enter' && e[1] === c[0]))).map(c => ek(c[0], c[1])));
        draw(ctx, th, { col: v => v === cur ? AMBER : ff[v] != null ? GREEN : dd[v] != null ? BLUE : SLATE, fill: v => dd[v] != null, tag: v => dd[v] != null ? `${dd[v]}/${ff[v] ?? '·'}` : null, edge: (u, v) => (d.par[v] === u && dd[v] != null) || (d.par[u] === v && dd[u] != null) ? GREEN : back.has(ek(u, v)) && j === d.events.length - 1 ? RED : null, dash: (u, v) => back.has(ek(u, v)) && j === d.events.length - 1 });
        const stack = []; ev.forEach(e => e[0] === 'enter' ? stack.push(e[1]) : stack.pop());
        plot.label(ctx, 'recursion stack (bottom → top)', 760, 60, { size: 13, weight: 800, color: th.text });
        stack.forEach((v, k) => { ctx.fillStyle = VCS.rgba(PURPLE, 0.2); ctx.fillRect(760 + k * 44, 72, 40, 40); ctx.strokeStyle = PURPLE; ctx.strokeRect(760 + k * 44, 72, 40, 40); plot.label(ctx, String(v), 780 + k * 44, 98, { size: 16, weight: 800, align: 'center', color: th.text }); });
        plot.label(ctx, 'labels: discovery / finish', 760, 150, { size: 12, color: th.muted }); if (j === d.events.length - 1) plot.label(ctx, 'red dashed = back edges (cycles)', 760, 172, { size: 12, weight: 800, color: RED });
        head.innerHTML = `<span class="ht-pill">DFS</span><span class="ht-pill b">time ${d.events[j][2]}</span>`;
      } else if (fr.kind === 'comp') {
        draw(ctx, th, { col: v => fr.bp.col[v] ? AMBER : BLUE, fill: () => true });
        plot.label(ctx, 'component 1 = {0, 1, 2, 3, 4, 5}', 770, 120, { size: 14, weight: 800, color: th.text }); plot.label(ctx, 'component 2 = {6, 7}', 770, 150, { size: 14, weight: 800, color: th.text });
        plot.label(ctx, '● side A', 770, 240, { size: 14, weight: 800, color: BLUE }); plot.label(ctx, '● side B', 870, 240, { size: 14, weight: 800, color: AMBER });
        head.innerHTML = `<span class="ht-pill">COMPONENTS</span><span class="ht-pill b">${fr.comp.k}</span><span class="ht-pill g">bipartite</span>`;
      } else {
        const R = fr.alg === 'bfs' ? GB : GD, cs = 40, x0 = 60, y0 = 70, n = Math.round(R.order.length * fr.fr), seen = R.order.slice(0, n), onP = new Set((fr.fr === 1 ? R.path : []).map(c => c.join(',')));
        M.rows.forEach((r, y) => [...r].forEach((c, x) => { ctx.fillStyle = c === '#' ? th.text : 'transparent'; ctx.fillRect(x0 + x * cs, y0 + y * cs, cs - 2, cs - 2); if (c !== '#') { ctx.strokeStyle = VCS.rgba('#94a3b8', 0.5); ctx.strokeRect(x0 + x * cs, y0 + y * cs, cs - 2, cs - 2); } }));
        seen.forEach(([y, x], k) => { ctx.fillStyle = VCS.rgba(fr.alg === 'bfs' ? BLUE : PURPLE, 0.15 + 0.25 * k / Math.max(1, seen.length)); ctx.fillRect(x0 + x * cs, y0 + y * cs, cs - 2, cs - 2); if (fr.alg === 'bfs') plot.label(ctx, String(GB.D[y][x]), x0 + x * cs + 19, y0 + y * cs + 25, { size: 11, mono: true, align: 'center', color: th.text }); });
        onP.forEach(k => { const [y, x] = k.split(',').map(Number); ctx.fillStyle = VCS.rgba(fr.alg === 'bfs' ? GREEN : RED, 0.55); ctx.fillRect(x0 + x * cs + 8, y0 + y * cs + 8, cs - 18, cs - 18); });
        [['S', M.S, GREEN], ['T', M.T, RED]].forEach(([s, [y, x], c]) => plot.label(ctx, s, x0 + x * cs + 19, y0 + y * cs + 26, { size: 18, weight: 800, align: 'center', color: c }));
        plot.table(ctx, 520, 80, [['', 'cells visited', 'route length'], ['BFS', String(GB.order.length), String(GB.len)], ['DFS', fr.alg === 'dfs' ? String(GD.order.length) : '…', fr.alg === 'dfs' ? String(GD.len) : '…']], { colW: [60, 130, 130], rowH: 32, head: true });
        head.innerHTML = `<span class="ht-pill">MAZE</span><span class="ht-pill ${fr.alg === 'bfs' ? 'b' : 'r'}">${fr.alg.toUpperCase()}</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'BFS start vertex', 0, 7, 1, s0, v => { s0 = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
