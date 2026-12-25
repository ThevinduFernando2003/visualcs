/* VisualCS simulation — interior routing: the five-router network, distance-vector tables relaxing round by round, count to infinity after a link failure, link-state flooding, Dijkstra from a chosen source settling nodes one by one (slider: source), and the resulting shortest-path tree, from VCS.net */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('routing-rip-ospf', function (kit) {
    const N = VCS.net, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Distance vector and link state routing');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#94a3b8';
    const G = N.RNET, P = { A: [90, 200], B: [270, 90], C: [270, 310], D: [450, 200], E: [600, 200] };
    let src = 0;
    function graph(ctx, th, hlEdge, nodeCol, tree) {
      G.edges.forEach(([a, b, w]) => { const on = hlEdge && hlEdge(a, b); plot.arrow(ctx, ...P[a], ...P[b], on ? GREEN : SLATE, { r1: 26, r2: 26, w: on ? 4 : 2, label: String(w) }); });
      G.nodes.forEach(n => { const c = nodeCol ? nodeCol(n) : BLUE; plot.circle(ctx, ...P[n], 26, c, { fill: VCS.rgba(c, 0.25), lw: 2.5 }); plot.label(ctx, n, P[n][0], P[n][1] + 6, { size: 18, weight: 800, align: 'center', color: th.text }); });
    }
    function build() {
      const f = [], dv = N.distanceVector(G), s = G.nodes[src], dj = N.dijkstra(G, s), ci = N.countToInfinity();
      dv.forEach((T, r) => f.push({ s: r === 0 ? 0 : 1, kind: 'dv', T, r, n: dv.length - 1, t: r === 0 ? 'Round 0: every router knows only its direct links' : `Exchange ${r}: each router sets D(x,y) = min over neighbours v of c(x,v) + D_v(y)${r === dv.length - 1 ? ' — no change: converged' : ''}`, x: 'Distance vector: neighbours share their whole table.' }));
      ci.forEach((row, k) => f.push({ s: 2, kind: 'cti', row, k, ci, t: k === 0 ? 'Line A–B–C: A reaches C at 2, B at 1. Now link B–C fails.' : `B believes A’s stale “C at ${ci[k - 1][0]}” → B = ${row[1]}, then A = ${row[0]}${row[1] >= 16 ? ' — RIP infinity reached' : ''}`, x: 'Split horizon / poison reverse stop this two-node loop.' }));
      f.push({ s: 3, kind: 'flood', t: 'Link state: every router floods an LSA listing its links; all build the same map (LSDB)', x: 'OSPF floods immediately on change.' });
      dj.steps.forEach((st, k) => f.push({ s: 4, kind: 'dij', st, k, dj, src: s, t: `Settle ${st.u} at ${st.D[st.u]}; relax its edges → ${G.nodes.map(v => `${v}:${st.D[v] === Infinity ? '∞' : st.D[v]}`).join(' ')}`, x: 'Dijkstra always settles the unsettled node with the smallest tentative distance.' }));
      f.push({ s: 5, kind: 'tree', dj, src: s, t: `Shortest-path tree from ${s}: ${G.nodes.filter(v => v !== s).map(v => `${v} ${dj.D[v]} via ${dj.path(v)[1]}`).join(' · ')}`, x: 'Each router installs the first hop of each path as its next hop.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'dv') {
        graph(ctx, th, null, n => n === 'A' ? AMBER : BLUE);
        const rows = [['A →', ...G.nodes]].concat([['cost', ...G.nodes.map(v => { const c = fr.T.A[v][0]; return c === 'inf' ? '∞' : String(c); })], ['via', ...G.nodes.map(v => fr.T.A[v][1])]]);
        plot.label(ctx, `A’s table after exchange ${fr.r}`, 690, 80, { size: 14, weight: 800, color: th.text });
        plot.table(ctx, 690, 96, rows, { colW: [52, 44, 44, 44, 44, 44], rowH: 34, head: true, size: 14 });
        head.innerHTML = `<span class="ht-pill">DISTANCE VECTOR</span><span class="ht-pill b">exchange ${fr.r}</span><span class="ht-pill g">${fr.r === fr.n ? 'converged' : 'relaxing'}</span>`;
      } else if (fr.kind === 'cti') {
        [['A', 150], ['B', 450], ['C', 750]].forEach(([n, x]) => { plot.circle(ctx, x, 120, 30, BLUE, { fill: VCS.rgba(BLUE, 0.2), lw: 2 }); plot.label(ctx, n, x, 127, { size: 18, weight: 800, align: 'center', color: th.text }); });
        plot.line(ctx, [[180, 120], [420, 120]], SLATE, 3); plot.line(ctx, [[480, 120], [720, 120]], fr.k ? RED : SLATE, 3); if (fr.k) plot.label(ctx, '✗', 600, 112, { size: 26, weight: 800, align: 'center', color: RED });
        fr.ci.slice(0, fr.k + 1).forEach(([a, b], j) => { plot.label(ctx, `A→C ${a}`, 150, 200 + j * 24, { size: 14, mono: true, align: 'center', color: j === fr.k ? RED : th.muted }); plot.label(ctx, `B→C ${b}`, 450, 200 + j * 24, { size: 14, mono: true, align: 'center', color: j === fr.k ? RED : th.muted }); });
        head.innerHTML = `<span class="ht-pill">COUNT TO ∞</span><span class="ht-pill b">B = ${fr.row[1]}</span><span class="ht-pill g">cap 16</span>`;
      } else if (fr.kind === 'flood') {
        graph(ctx, th, () => true, () => PURPLE);
        G.nodes.forEach((n, k) => plot.label(ctx, `LSA ${n}: ${G.edges.filter(e => e[0] === n || e[1] === n).map(e => (e[0] === n ? e[1] : e[0]) + e[2]).join(' ')}`, 700, 80 + k * 50, { size: 15, mono: true, color: th.text }));
        head.innerHTML = '<span class="ht-pill">LINK STATE</span><span class="ht-pill b">flood LSAs</span><span class="ht-pill g">same LSDB</span>';
      } else if (fr.kind === 'dij') {
        const settled = new Set(fr.dj.steps.slice(0, fr.k + 1).map(s => s.u));
        graph(ctx, th, (a, b) => fr.st.P[b] === a && settled.has(b) || fr.st.P[a] === b && settled.has(a), n => n === fr.st.u ? AMBER : settled.has(n) ? GREEN : SLATE);
        G.nodes.forEach((v, k) => plot.label(ctx, `${v}: ${fr.st.D[v] === Infinity ? '∞' : fr.st.D[v]}${fr.st.P[v] ? ' via ' + fr.st.P[v] : ''}`, 720, 90 + k * 46, { size: 17, mono: true, weight: settled.has(v) ? 800 : 600, color: settled.has(v) ? GREEN : th.text }));
        head.innerHTML = `<span class="ht-pill">DIJKSTRA</span><span class="ht-pill b">from ${fr.src}</span><span class="ht-pill g">settle ${fr.st.u}</span>`;
      } else if (fr.kind === 'tree') {
        graph(ctx, th, (a, b) => fr.dj.P[b] === a || fr.dj.P[a] === b, n => n === fr.src ? AMBER : GREEN);
        G.nodes.filter(v => v !== fr.src).forEach((v, k) => plot.label(ctx, `${v}: ${fr.dj.path(v).join('→')} = ${fr.dj.D[v]}`, 700, 100 + k * 50, { size: 16, mono: true, color: th.text }));
        head.innerHTML = `<span class="ht-pill">SPF TREE</span><span class="ht-pill b">root ${fr.src}</span><span class="ht-pill g">next hops</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'Dijkstra source', 0, 4, 1, src, v => { src = Math.round(v); kit.setFrames(build(), true); }, v => G.nodes[Math.round(v)]);
    return { frames: build(), render };
  });
})();
