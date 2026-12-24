/* VisualCS simulation — all-pairs shortest paths: Floyd–Warshall on the CLRS five-vertex graph, one intermediate vertex k per frame with improved entries highlighted, the shortest 1→3 path read from Π, Johnson's reweighted edges, and a slider on w(4,1) that can create a negative cycle, from VCS.apsp */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('all-pairs-shortest-paths', function (kit) {
    const A = VCS.apsp, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Allow one more intermediate vertex each pass');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', AMBER = '#d97706', RED = '#dc2626', PURPLE = '#7c3aed';
    const P = [[90, 200], [210, 70], [210, 330], [400, 290], [400, 110]];
    let w41 = 2;
    const edges = () => A.EDGES.map(e => e[0] === 4 && e[1] === 1 ? [4, 1, w41] : e);
    function build() {
      const E = edges(), W = A.weights(5, E), F = A.floyd(W), f = [];
      F.snaps.forEach(s => f.push({ s: s.k === 0 ? 0 : s.k < 3 ? 3 : s.k < 5 ? 3 : 4, E, D: s.D, k: s.k, ch: s.changed, t: s.k === 0 ? 'D⁽⁰⁾ = W: direct edges only (∞ = no edge)' : `k = ${s.k}: paths may pass through vertices 1…${s.k} — ${s.changed.length} entr${s.changed.length === 1 ? 'y' : 'ies'} improved`, x: s.k === 0 ? 'Floyd–Warshall will let each vertex in turn act as a stopover. Negative edges are fine; negative cycles are not.' : `dᵢⱼ ← min(dᵢⱼ, dᵢ${s.k} + d${s.k}ⱼ): a path through vertex ${s.k} uses two pieces whose intermediates are below ${s.k}.` }));
      if (F.negCycle) { const last = f[f.length - 1]; last.t += ' — negative diagonal: negative cycle!'; last.x = `With w(4,1) = ${w41} the cycle 1→5→4→1 weighs ${-4 + 6 + w41} < 0: shortest paths through it are undefined, and the diagonal shows it.`; last.end = true; return f; }
      const p = A.path(F.P, 0, 2);
      f.push({ s: 4, E, D: F.D, k: 5, ch: [], path: p, t: `Path 1 → 3 from Π: ${p.join(' → ')} = ${F.D[0][2]}`, x: 'The predecessor matrix stores the vertex before j on the best i→j path; follow it backwards to recover any route.' });
      const J = A.johnson(5, E);
      f.push({ s: 5, E, D: J.D, k: 5, ch: [], jw: J, t: `Johnson: h = (${J.h.join(', ')}); every reweighted edge ŵ = w + h(u) − h(v) ≥ 0`, x: 'Bellman–Ford once from a new source gives h; after reweighting Dijkstra is safe from every vertex, and undoing the shift gives the same matrix.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      const onPath = new Set(); if (fr.path) for (let q = 0; q + 1 < fr.path.length; q++) onPath.add(fr.path[q] + ',' + fr.path[q + 1]);
      fr.E.forEach(([u, v, w]) => { const [x1, y1] = P[u - 1], [x2, y2] = P[v - 1], rev = fr.E.some(e => e[0] === v && e[1] === u), off = rev ? 8 : 0, dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), nx = -dy / L * off, ny = dx / L * off; const a = [x1 + dx / L * 22 + nx, y1 + dy / L * 22 + ny], b = [x2 - dx / L * 22 + nx, y2 - dy / L * 22 + ny]; const hot = onPath.has(u + ',' + v); const ww = fr.jw ? fr.jw.rw.find(e => e[0] === u - 1 && e[1] === v - 1)[2] : w; plot.arrow(ctx, a[0], a[1], b[0], b[1], hot ? GREEN : ww < 0 ? RED : VCS.rgba(th.axis, 0.9), { w: hot ? 3 : 1.6 }); plot.label(ctx, String(ww), (a[0] + b[0]) / 2 + nx * 1.6, (a[1] + b[1]) / 2 + ny * 1.6 - 3, { size: 12, weight: 800, align: 'center', color: fr.jw ? PURPLE : ww < 0 ? RED : th.text }); });
      P.forEach(([x, y], v) => { const hot = fr.k === v + 1 && !fr.path && !fr.jw; plot.circle(ctx, x, y, 20, hot ? AMBER : BLUE, { fill: VCS.rgba(hot ? AMBER : BLUE, hot ? 0.85 : 0.15), lw: 2 }); plot.label(ctx, String(v + 1), x, y + 5, { size: 14, weight: 800, align: 'center', color: hot ? '#fff' : th.text }); if (fr.jw) plot.label(ctx, 'h=' + fr.jw.h[v], x, y + 38, { size: 11, weight: 700, align: 'center', color: PURPLE }); });
      const x0 = 560, y0 = 70, cw = 80, ch = 52, chs = new Set(fr.ch.map(([a, b]) => a + ',' + b));
      for (let j = 0; j < 5; j++) plot.label(ctx, String(j + 1), x0 + j * cw + cw / 2, y0 - 12, { size: 13, weight: 700, align: 'center', color: th.muted });
      fr.D.forEach((row, r) => { plot.label(ctx, String(r + 1), x0 - 18, y0 + r * ch + 32, { size: 13, weight: 700, align: 'center', color: th.muted }); row.forEach((v, c) => { const hot = chs.has(r + ',' + c), diagNeg = r === c && v < 0, inK = fr.k && !fr.path && !fr.jw && (r === fr.k - 1 || c === fr.k - 1); ctx.save(); ctx.fillStyle = diagNeg ? VCS.rgba(RED, 0.5) : hot ? VCS.rgba(AMBER, 0.45) : inK ? VCS.rgba(BLUE, 0.1) : 'transparent'; ctx.fillRect(x0 + c * cw, y0 + r * ch, cw - 4, ch - 4); ctx.strokeStyle = VCS.rgba(th.axis, 0.5); ctx.strokeRect(x0 + c * cw, y0 + r * ch, cw - 4, ch - 4); ctx.restore(); plot.label(ctx, v === Infinity ? '∞' : String(v), x0 + c * cw + cw / 2 - 2, y0 + r * ch + 31, { size: 15, weight: 800, align: 'center', color: fr.path && r === 0 && c === 2 ? GREEN : th.text }); }); });
      plot.label(ctx, fr.jw ? 'D from Johnson' : `D⁽${fr.k}⁾`, x0, 30, { size: 14, weight: 800, color: th.text });
      head.innerHTML = `<span class="ht-pill">k = ${fr.k}</span><span class="ht-pill b">${fr.ch.length} improved</span><span class="ht-pill g">w(4,1) = ${w41}</span>`;
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'weight of edge 4→1', -8, 6, 1, w41, v => { w41 = Math.round(v); kit.setFrames(build(), true); }, v => `${Math.round(v)}`);
    return { frames: build(), render };
  });
})();
