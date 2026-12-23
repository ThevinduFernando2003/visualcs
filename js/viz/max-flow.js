/* VisualCS simulation — maximum flow: Edmonds–Karp augmenting paths and bottlenecks on a pipeline network, flows updating, a reverse edge undoing a bad choice, the minimum cut from the final residual network, and bipartite matching as flow (all computed by VCS.or) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('max-flow', function (kit) {
    const O = VCS.or, X = VCS.flowEx, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Flow network with augmenting paths, flows and the minimum cut');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    let bd = 9, NET, R, DIA, MT;
    const POS = { main: [[60, 200], [270, 80], [270, 320], [530, 80], [530, 320], [740, 200]], dia: [[90, 200], [330, 80], [330, 320], [570, 200]], match: [[60, 200], [250, 70], [250, 200], [250, 330], [500, 70], [500, 200], [500, 330], [700, 200]] };
    function graph(ctx, net, pos, F, o = {}) {
      const th = plot.theme(), onPath = (a, b) => o.path && o.path.some(([p, q]) => p === a && q === b);
      if (o.S) { ctx.save(); ctx.fillStyle = VCS.rgba(BLUE, 0.08); net.nodes.forEach((_, k) => { if (o.S[k]) { ctx.beginPath(); ctx.arc(pos[k][0], pos[k][1], 58, 0, 7); ctx.fill(); } }); ctx.restore(); }
      net.edges.forEach(([a, b, c]) => {
        const f = F ? Math.max(0, F[a][b]) : 0, cut = o.cut && o.cut.some(e => e[0] === a && e[1] === b), path = onPath(a, b), col = path ? AMBER : cut ? RED : f > 0 ? (f === c ? PURPLE : GREEN) : GREY;
        plot.arrow(ctx, pos[a][0], pos[a][1], pos[b][0], pos[b][1], col, { w: path ? 4 : f > 0 ? 2.8 : 1.6, r1: 24, r2: 26, dash: cut ? [7, 4] : null });
        const mx = (pos[a][0] + pos[b][0]) / 2, my = (pos[a][1] + pos[b][1]) / 2, dx = pos[b][0] - pos[a][0], dy = pos[b][1] - pos[a][1], L = Math.hypot(dx, dy), nx = -dy / L * 14, ny = dx / L * 14;
        plot.label(ctx, `${f}/${c}`, mx + nx, my + ny + 4, { size: 12, weight: 800, align: 'center', color: col, bg: th.surface, mono: true });
      });
      (o.reverse || []).forEach(([a, b, v]) => { plot.arrow(ctx, pos[a][0], pos[a][1], pos[b][0], pos[b][1], o.path && onPath(a, b) ? AMBER : RED, { w: 2.6, r1: 24, r2: 26, bend: 0.25, dash: [5, 4] }); plot.label(ctx, `reverse ${v}`, (pos[a][0] + pos[b][0]) / 2 + 46, (pos[a][1] + pos[b][1]) / 2, { size: 11, weight: 800, color: RED, bg: th.surface }); });
      net.nodes.forEach((nm, k) => { ctx.save(); ctx.fillStyle = th.surface; ctx.strokeStyle = k === 0 ? BLUE : k === net.nodes.length - 1 ? GREEN : th.text; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(pos[k][0], pos[k][1], 22, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore(); plot.label(ctx, nm, pos[k][0], pos[k][1] + 5, { size: 14, weight: 800, align: 'center' }); });
    }
    const side = (ctx, lines, col) => lines.forEach((s, k) => plot.label(ctx, s, 790, 40 + k * 25, { size: 12.5, weight: k ? 600 : 800, color: k ? plot.theme().text : col, mono: k > 0 }));
    function build() {
      NET = Object.assign({}, X.NET, { edges: X.NET.edges.map((e, k) => (k === 5 ? [e[0], e[1], bd] : e)) }); R = O.maxFlow(NET); DIA = X.augmentPaths(X.DIAMOND, [[0, 1, 2, 3], [0, 2, 1, 3]]); MT = O.maxFlow(X.MATCH);
      const N = NET.nodes, fr = [{ s: 0, ph: 'net', t: 'Flow network: capacities on every pipe', x: 'Each label is flow / capacity. Flow must not exceed capacity, and at a, b, c and d what comes in must go out. We start from zero flow.' }];
      R.steps.forEach((st, k) => {
        if (!st.path) return;
        fr.push({ s: 1, ph: 'path', st, k, t: `Augmenting path ${k + 1}: ${st.path.map(e => N[e[0]]).join('→')}→t, bottleneck ${st.push}`, x: 'Breadth-first search in the residual network finds the shortest s–t path with room on every edge. The smallest residual capacity on it — the bottleneck — is how much more can be sent.' });
        fr.push({ s: 2, ph: 'push', st, k, t: `Push ${st.push}: flow ${st.total} → ${st.total + st.push}`, x: 'Add the bottleneck to every edge of the path. At least one edge becomes full (purple) and drops out of the residual network.' });
      });
      fr.push({ s: 3, ph: 'dia', k: 0, t: 'Bad first choice: s→a→b→t pushes 1 and blocks both direct routes', x: 'On this unit-capacity diamond, using the cross edge a→b first leaves no forward path from s to t — a greedy method would stop at 1.' });
      fr.push({ s: 3, ph: 'dia', k: 1, t: 'Reverse edge b→a lets s→b→a→t push 1 more: flow 2', x: 'Sending 1 “backwards” along a→b cancels it. The result is the optimal flow s→a→t and s→b→t. Reverse edges are what make augmenting paths always reach the maximum.' });
      fr.push({ s: 4, ph: 'cut', t: `No augmenting path: max flow ${R.total} = min cut ${R.cutCap}`, x: `Nodes still reachable from s in the residual network (shaded) form S. Every pipe from S to the rest is full; their capacities add up to the flow, so no flow can be larger.` });
      fr.push({ s: 5, ph: 'match', t: `Matching as flow: ${MT.total} workers matched`, x: 'Unit capacities from a source to workers, from workers to the jobs they can do, and from jobs to a sink. The integer maximum flow is a maximum matching; the assignment problem adds costs to this model.', end: true });
      return fr;
    }
    function draw(i, fr) {
      C.clear(); const ctx = C.ctx, N = NET.nodes;
      head.innerHTML = `<span class="ht-pill g">max flow ${R.total}</span><span class="ht-pill b">min cut ${R.cutCap}</span><span class="ht-pill">${R.steps.length - 1} augmenting paths</span><span class="ht-pill">b→d capacity ${bd}</span>`;
      if (fr.ph === 'net') { graph(ctx, NET, POS.main, null); side(ctx, ['Pipeline network', ...NET.edges.map(([a, b, c]) => `${N[a]}→${N[b]}  cap ${c}`)], BLUE); calc.textContent = `out of s: ${NET.edges.filter(e => e[0] === 0).reduce((x, e) => x + e[2], 0)} · into t: ${NET.edges.filter(e => e[1] === 5).reduce((x, e) => x + e[2], 0)} — the answer can be no larger than either`; return; }
      if (fr.ph === 'path' || fr.ph === 'push') {
        const st = fr.st, F = fr.ph === 'push' ? R.steps[fr.k + 1].F : st.F;
        graph(ctx, NET, POS.main, F, { path: st.path });
        side(ctx, [fr.ph === 'path' ? 'Residual capacities on path' : 'After pushing', ...st.path.map(([a, b], q) => `${N[a]}→${N[b]}: ${fr.ph === 'path' ? `room ${st.residual[q]}` : `${F[a][b]}/${NET.edges.find(e => e[0] === a && e[1] === b)[2]}`}`), '', `bottleneck ${st.push}`, `flow ${fr.ph === 'path' ? st.total : st.total + st.push}`], AMBER);
        calc.textContent = `${st.path.map(e => N[e[0]]).join('→')}→t · residuals (${st.residual.join(', ')}) · bottleneck min = ${st.push}`;
        return;
      }
      if (fr.ph === 'dia') {
        const D = X.DIAMOND, st = DIA[fr.k], F = st.F, rev = fr.k === 0 ? [[2, 1, 1]] : [];
        graph(ctx, D, POS.dia, fr.k === 0 ? DIA[0].F : F, { path: st.path, reverse: fr.k === 0 ? rev : [] });
        if (fr.k === 1) plot.label(ctx, 'a→b cancelled: 1 − 1 = 0', 430, 200, { size: 13, weight: 800, color: RED, bg: plot.theme().surface });
        side(ctx, fr.k === 0 ? ['Residual after path 1', 's→a 0, a→b 0, b→t 0 (full)', 's→b 1, a→t 1 (room)', 'but b→t is full and', 'a is unreachable forward', 'reverse b→a 1 opens:', 's→b→a→t'] : ['Path 2 uses reverse b→a', 's→b +1', 'b→a: cancels a→b', 'a→t +1', '', 'flow 2 = maximum', 'cut {s}: 1 + 1 = 2'], RED);
        calc.textContent = fr.k === 0 ? 'greedy without reverse edges: stuck at 1' : 'with reverse edges: 2 (maximum)';
        return;
      }
      if (fr.ph === 'cut') {
        graph(ctx, NET, POS.main, R.F, { S: R.S, cut: R.cut });
        side(ctx, ['Minimum cut', `S = {${N.filter((_, k) => R.S[k]).join(', ')}}`, ...R.cut.map(([a, b, c]) => `${N[a]}→${N[b]}: ${c} (full)`), `capacity ${R.cutCap}`, '', 'edges T → S', 'do not count'], RED);
        calc.textContent = `max flow ${R.total} = min cut ${R.cutCap} · widen a red pipe to increase the flow`;
        return;
      }
      graph(ctx, X.MATCH, POS.match, MT.F);
      const pairs = [1, 2, 3].map(w => { const j = [4, 5, 6].find(k => MT.F[w][k] > 0); return j ? `${X.MATCH.nodes[w]} – ${X.MATCH.nodes[j]}` : `${X.MATCH.nodes[w]} unmatched`; });
      side(ctx, ['Maximum matching', 'W1 can do J1, J2', 'W2 can do J1', 'W3 can do J2, J3', '', ...pairs], GREEN);
      calc.textContent = `flow ${MT.total} = ${MT.total} matched pairs (all capacities 1)`;
    }
    function render(i, fr) { draw(i, fr); }
    kit.slider(ctrl, 'capacity of pipe b→d', 1, 20, 1, bd, v => { bd = v; kit.setFrames(build(), true); }, v => String(v));
    return { frames: build(), render };
  });
})();
