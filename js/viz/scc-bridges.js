/* VisualCS simulation — SCCs, bridges and articulation points: Kosaraju's first pass stamping finish times, the second pass on reversed edges lighting up one SCC per tree, Tarjan's low-links popping SCCs, the condensation DAG, and disc/low values with bridges and cut vertices on a 9-router network (slider: add the redundant link 2–7), from VCS.gt */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('scc-bridges', function (kit) {
    const T = VCS.gt, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const cv = plot.canvas(kit.stage, 1000, 440, 'SCCs and bridges');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#64748b';
    const SC = [BLUE, GREEN, AMBER, PURPLE], L = ['A', 'B', 'C', 'D'];
    const D = T.D(), DP = [[90, 140], [210, 70], [210, 230], [360, 70], [480, 150], [360, 230], [560, 320], [680, 320]];
    const NP = [[70, 330], [170, 250], [70, 170], [300, 250], [420, 250], [360, 120], [550, 250], [650, 170], [650, 330]];
    let extra = 0;
    const ko = T.kosaraju(D), ta = T.tarjan(D), cd = T.condense(D, ko.comp), r1 = T.dfs(D);
    function dgraph(ctx, th, o) {
      D.edges.forEach(([u, v]) => { const [a, b] = o.rev ? [v, u] : [u, v], c = (o.edge && o.edge(u, v)) || th.muted; plot.arrow(ctx, DP[a][0], DP[a][1], DP[b][0], DP[b][1], c, { r1: 22, r2: 24, w: c === th.muted ? 1.8 : 3 }); });
      DP.forEach(([x, y], v) => { const c = (o.col && o.col(v)) || SLATE; plot.circle(ctx, x, y, 22, th.surface, { fill: th.surface }); plot.circle(ctx, x, y, 22, c, { fill: o.fill && o.fill(v) ? VCS.rgba(c, 0.35) : th.surface, lw: 2.5 }); plot.label(ctx, String(v), x, y + 6, { size: 16, weight: 800, align: 'center', color: th.text }); if (o.tag && o.tag(v) != null) plot.label(ctx, String(o.tag(v)), x, y - 30, { size: 12, weight: 800, mono: true, align: 'center', color: o.tagc || PURPLE, bg: th.surface }); });
    }
    function build() {
      const f = [];
      r1.events.filter(e => e[0] === 'leave').forEach((e, j, arr) => f.push({ s: 0, kind: 'p1', j, t: `pass 1: ${e[1]} finishes at time ${e[2]}` + (j === arr.length - 1 ? ` → decreasing finish order ${ko.byF.join(', ')}` : ''), x: 'The vertex that finishes last lies in a source SCC of the condensation.' }));
      ko.groups.forEach((g, j) => f.push({ s: 1, kind: 'p2', j, t: `pass 2 on reversed edges from ${ko.byF.find(v => g.includes(v))}: reaches {${g.join(', ')}} → SCC ${L[j]}`, x: 'With edges reversed, a search cannot leave its SCC into one not yet found.' }));
      ta.trace.forEach((tr, j) => f.push({ s: 2, kind: 'tj', j, tr, t: `Tarjan: low[${tr.root}] = disc[${tr.root}] = ${tr.disc[tr.root]} → pop {${tr.grp.slice().sort((a, b) => a - b).join(', ')}}`, x: 'low[u] = disc[u] means nothing below u reaches an older vertex still on the stack: u roots an SCC.' }));
      f.push({ s: 3, kind: 'cond', t: `condensation: ${cd.edges.map(([a, b]) => L[a] + ' → ' + L[b]).join(', ')} — a DAG`, x: 'A cycle among SCCs would make them one SCC, so this graph has none.' });
      const N = T.graph(9, T.NET().edges.concat(extra ? [[2, 7]] : [])), cu = T.cuts(N);
      f.push({ s: 4, kind: 'net', N, cu, show: false, t: `router network${extra ? ' + link 2–7' : ''}: disc ${cu.disc.join(', ')} · low ${cu.low.join(', ')}`, x: 'low[v] is the earliest discovery time v’s subtree can reach with one back edge.' });
      f.push({ s: 5, kind: 'net', N, cu, show: true, t: cu.bridges.length || cu.art.length ? `bridges ${cu.bridges.map(e => e.join('–')).join(', ') || 'none'} · articulation points ${cu.art.join(', ') || 'none'}` : 'with link 2–7 every edge lies on a cycle: no bridges and no articulation points', x: 'Bridge: low[v] > disc[u]. Cut vertex: low[v] ≥ disc[u] (root: two or more DFS children).', end: true });
      return f;
    }
    function render(i, fr) {
      cv.clear(); const ctx = cv.ctx, th = plot.theme();
      if (fr.kind === 'p1') {
        const lv = r1.events.filter(e => e[0] === 'leave').slice(0, fr.j + 1), fin = new Map(lv.map(e => [e[1], e[2]])), cur = lv[lv.length - 1][1];
        dgraph(ctx, th, { col: v => v === cur ? AMBER : fin.has(v) ? BLUE : SLATE, fill: v => fin.has(v), tag: v => `${r1.d[v]}/${fin.has(v) ? fin.get(v) : '·'}` });
        plot.label(ctx, 'labels: discovery / finish', 760, 60, { size: 12, color: th.muted });
        head.innerHTML = '<span class="ht-pill">KOSARAJU · PASS 1</span><span class="ht-pill b">' + (fr.j + 1) + ' / 8 finished</span>';
      } else if (fr.kind === 'p2') {
        dgraph(ctx, th, { rev: true, col: v => ko.comp[v] <= fr.j ? SC[ko.comp[v]] : SLATE, fill: v => ko.comp[v] <= fr.j, tag: v => 'f=' + ko.f[v], tagc: th.muted });
        plot.label(ctx, 'edges reversed (Gᵀ)', 760, 60, { size: 13, weight: 800, color: th.text });
        ko.groups.slice(0, fr.j + 1).forEach((g, j) => plot.label(ctx, `SCC ${L[j]} = {${g.join(', ')}}`, 760, 100 + j * 30, { size: 14, weight: 800, color: SC[j] }));
        head.innerHTML = `<span class="ht-pill">KOSARAJU · PASS 2</span><span class="ht-pill g">${fr.j + 1} SCC${fr.j ? 's' : ''}</span>`;
      } else if (fr.kind === 'tj') {
        const popped = new Map(); ta.trace.slice(0, fr.j + 1).forEach(tr => tr.grp.forEach(v => popped.set(v, ko.comp[v])));
        dgraph(ctx, th, { col: v => popped.has(v) ? SC[popped.get(v)] : SLATE, fill: v => popped.has(v), tag: v => fr.tr.disc[v] ? `d${fr.tr.disc[v]} low${fr.tr.low[v]}` : null });
        plot.label(ctx, 'popped (reverse topological order):', 760, 60, { size: 13, weight: 800, color: th.text });
        ta.trace.slice(0, fr.j + 1).forEach((tr, j) => plot.label(ctx, `{${tr.grp.slice().sort((a, b) => a - b).join(', ')}}`, 760, 95 + j * 30, { size: 15, weight: 800, color: SC[ko.comp[tr.root]] }));
        head.innerHTML = `<span class="ht-pill">TARJAN</span><span class="ht-pill g">${fr.j + 1} popped</span>`;
      } else if (fr.kind === 'cond') {
        const CP = [[120, 200], [340, 200], [560, 200], [780, 200]];
        cd.edges.forEach(([a, b]) => plot.arrow(ctx, CP[a][0], CP[a][1], CP[b][0], CP[b][1], th.text, { r1: 60, r2: 62, w: 2.5, bend: b - a > 1 ? 0.25 : 0 }));
        CP.forEach(([x, y], k) => { ctx.fillStyle = VCS.rgba(SC[k], 0.25); ctx.strokeStyle = SC[k]; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(x, y, 60, 40, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); plot.label(ctx, L[k], x, y - 4, { size: 20, weight: 800, align: 'center', color: th.text }); plot.label(ctx, '{' + ko.groups[k].join(', ') + '}', x, y + 20, { size: 12, mono: true, align: 'center', color: th.text }); });
        plot.label(ctx, 'one vertex per SCC; edges only where some edge joins two SCCs', 120, 340, { size: 13, color: th.muted });
        head.innerHTML = '<span class="ht-pill">CONDENSATION</span><span class="ht-pill g">DAG</span>';
      } else {
        const { N, cu } = fr, br = new Set(cu.bridges.map(e => e.join('-'))), art = new Set(cu.art);
        N.edges.forEach(([u, v]) => { const b = fr.show && br.has(Math.min(u, v) + '-' + Math.max(u, v)), c = b ? RED : th.muted; if (u === 2 && v === 7) { ctx.strokeStyle = GREEN; ctx.lineWidth = 3; ctx.setLineDash([8, 5]); ctx.beginPath(); ctx.moveTo(NP[2][0], NP[2][1]); ctx.quadraticCurveTo(360, 10, NP[7][0], NP[7][1]); ctx.stroke(); ctx.setLineDash([]); } else plot.line(ctx, [NP[u], NP[v]], c, b ? 5 : 1.8); });
        NP.forEach(([x, y], v) => { const a = fr.show && art.has(v), c = a ? RED : BLUE; plot.circle(ctx, x, y, 22, th.surface, { fill: th.surface }); plot.circle(ctx, x, y, 22, c, { fill: VCS.rgba(c, a ? 0.4 : 0.12), lw: 2.5 }); plot.label(ctx, String(v), x, y + 6, { size: 16, weight: 800, align: 'center', color: th.text }); plot.label(ctx, `${cu.disc[v]}/${cu.low[v]}`, x, y + 42, { size: 12, weight: 800, mono: true, align: 'center', color: PURPLE, bg: th.surface }); });
        plot.label(ctx, 'labels: disc / low', 760, 60, { size: 12, color: th.muted });
        if (fr.show) { plot.label(ctx, 'red edges: bridges', 760, 90, { size: 14, weight: 800, color: RED }); plot.label(ctx, 'red vertices: articulation points', 760, 118, { size: 14, weight: 800, color: RED }); }
        if (extra) plot.label(ctx, 'green dashed: redundant link 2–7', 760, 146, { size: 13, weight: 800, color: GREEN });
        head.innerHTML = `<span class="ht-pill">${fr.show ? 'WEAK POINTS' : 'DISC / LOW'}</span><span class="ht-pill ${cu.bridges.length ? 'r' : 'g'}">${cu.bridges.length} bridge${cu.bridges.length === 1 ? '' : 's'}</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'redundant link 2–7 (0 = off, 1 = on)', 0, 1, 1, extra, v => { extra = Math.round(v); kit.setFrames(build(), true); }, v => Math.round(v) ? 'on' : 'off');
    return { frames: build(), render };
  });
})();
