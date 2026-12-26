/* VisualCS simulation — approximation algorithms: the maximal-matching vertex cover edge by edge against the brute-force optimum and degree greedy, greedy set cover taking three sets where two suffice, and metric TSP by minimum spanning tree, doubled walk and shortcut, compared with nearest neighbour, 2-opt and the optimal tour (sliders: city layout, number of cities), from VCS.cx */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('approximation-algorithms', function (kit) {
    const X = VCS.cx, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 440, 'Approximation algorithms');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', TEAL = '#0891b2', SLATE = '#94a3b8';
    const V = X.VCG, SETCOL = [BLUE, GREEN, RED, PURPLE, TEAL];
    let seed = 5, nc = 7;
    function build() {
      const f = [], mv = X.matchingVC(V.n, V.E), ov = X.minVC(V.n, V.E), gv = X.greedyVC(V.n, V.E);
      let cov = new Set(), taken = [];
      mv.steps.forEach(st => { if (!st.take) return; taken = taken.concat(st.e); V.E[st.e].forEach(v => cov.add(v)); f.push({ s: 0, kind: 'vc', taken: taken.slice(), cover: [...cov], t: `edge ${V.E[st.e].join('–')} is uncovered → take both ends; cover = {${[...cov].sort((a, b) => a - b).join(', ')}}`, x: 'The taken edges share no endpoints: they form a matching.' }); });
      f.push({ s: 1, kind: 'vccmp', mv, ov, gv, t: `matching cover ${mv.cover.length} vs optimum ${ov.length} (ratio ${(mv.cover.length / ov.length).toFixed(2)}); |M| = ${mv.M.length} ⇒ OPT ≥ ${mv.M.length} ⇒ ratio ≤ 2`, x: 'Any cover needs one endpoint of each matching edge, and those endpoints are distinct.' });
      const sc = X.greedySetCover(X.SETS.U, X.SETS.S), so = X.optSetCover(X.SETS.U, X.SETS.S);
      sc.steps.forEach((st, k) => f.push({ s: 2, kind: 'sc', picks: sc.pick.slice(0, k + 1), t: `greedy picks ${X.SETS.S[st.i][0]} covering ${st.covered.length} new: {${st.covered.join(', ')}}; left {${st.left.join(', ')}}`, x: 'Always the set with the most uncovered elements.' }));
      f.push({ s: 2, kind: 'sc', picks: so, opt: true, t: `optimum uses ${so.map(i => X.SETS.S[i][0]).join(' + ')} = ${so.length} sets; greedy used ${sc.pick.length} (bound H(10) ≈ 2.93)`, x: 'Greedy was lured by the big set C.' });
      const P = X.randPts(nc, seed), dt = X.doubleTree(P), nn = X.nearestNeighbour(P), to = X.twoOpt(P, nn.tour), op = X.optTour(P);
      for (let k = 1; k <= dt.mst.E.length; k++) f.push({ s: 3, kind: 'tsp', P, mst: dt.mst.E.slice(0, k), t: `Prim adds edge ${dt.mst.E[k - 1].join('–')} (${X.dist(P[dt.mst.E[k - 1][0]], P[dt.mst.E[k - 1][1]]).toFixed(1)}); MST so far ${dt.mst.E.slice(0, k).reduce((s, [a, b]) => s + X.dist(P[a], P[b]), 0).toFixed(1)}`, x: 'MST ≤ OPT: deleting any edge of the optimal tour leaves a spanning tree.' });
      f.push({ s: 4, kind: 'tsp', P, mst: dt.mst.E, walk: dt.walk, t: `walk around the tree: ${dt.walk.join(' → ')}, length 2·MST = ${dt.walkLen.toFixed(1)}`, x: 'Every tree edge is used exactly twice.' });
      f.push({ s: 4, kind: 'tsp', P, mst: dt.mst.E, tour: dt.tour, col: AMBER, t: `shortcut repeats → tour ${dt.tour.concat(dt.tour[0]).join(' → ')} = ${dt.len.toFixed(1)} ≤ ${dt.walkLen.toFixed(1)}`, x: 'Skipping a visited city never lengthens the trip (triangle inequality).' });
      f.push({ s: 5, kind: 'cmp', P, dt, nn, to, op, t: `double tree ${dt.len.toFixed(1)} · nearest neighbour ${nn.len.toFixed(1)} · 2-opt ${to.len.toFixed(1)} · optimum ${op.len.toFixed(1)} → double tree is ${(dt.len / op.len).toFixed(3)}× OPT`, x: 'Guarantee 2×; actual gaps are usually far smaller.', end: true });
      return f;
    }
    let BX = [0, 100, 0, 70];
    const fit = P => { BX = [Math.min(...P.map(p => p[0])), Math.max(...P.map(p => p[0])), Math.min(...P.map(p => p[1])), Math.max(...P.map(p => p[1]))]; };
    const map = p => [80 + (p[0] - BX[0]) / Math.max(1, BX[1] - BX[0]) * 520, 50 + (p[1] - BX[2]) / Math.max(1, BX[3] - BX[2]) * 340];
    function drawGraph(ctx, th, ox, cover, taken, sc) {
      V.E.forEach(([u, v], i) => { const a = V.pos[u], b = V.pos[v], tk = taken && taken.includes(i), ok = cover.has(u) || cover.has(v); plot.line(ctx, [[ox + a[0] * sc, 40 + a[1] * sc], [ox + b[0] * sc, 40 + b[1] * sc]], tk ? GREEN : ok ? SLATE : RED, tk ? 5 : 2); });
      V.pos.forEach(([x, y], v) => { const on = cover.has(v); plot.circle(ctx, ox + x * sc, 40 + y * sc, 18 * Math.max(sc, 0.75), on ? AMBER : BLUE, { fill: on ? VCS.rgba(AMBER, 0.35) : th.surface, lw: 2.5 }); plot.label(ctx, String(v), ox + x * sc, 40 + y * sc + 5, { size: 13, weight: 800, align: 'center', color: on ? AMBER : BLUE }); });
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'vc') {
        drawGraph(ctx, th, 100, new Set(fr.cover), fr.taken, 1);
        plot.label(ctx, 'green = matching edge taken · amber = in cover · red = still uncovered', 100, 410, { size: 13, color: th.muted });
        head.innerHTML = `<span class="ht-pill">VERTEX COVER</span><span class="ht-pill g">|M| = ${fr.taken.length}</span><span class="ht-pill b">cover ${fr.cover.length}</span>`;
      } else if (fr.kind === 'vccmp') {
        [[fr.mv.cover, `matching: ${fr.mv.cover.length}`, fr.mv.M], [fr.ov, `optimum: ${fr.ov.length}`, null], [fr.gv.cover, `degree greedy: ${fr.gv.cover.length}`, null]].forEach(([c, lab, tk], k) => { drawGraph(ctx, th, 10 + k * 330 - 10, new Set(c), tk, 0.42); plot.label(ctx, lab, 30 + k * 330, 230, { size: 16, weight: 800, color: k === 1 ? GREEN : th.text }); });
        plot.label(ctx, `OPT ≥ |M| = ${fr.mv.M.length}  ⇒  matching cover = 2|M| = ${2 * fr.mv.M.length} ≤ 2·OPT`, 30, 300, { size: 18, weight: 800, mono: true, color: PURPLE });
        plot.label(ctx, 'Degree greedy looks good here, but some graphs force it to Θ(log n)·OPT.', 30, 340, { size: 13, color: th.muted });
        head.innerHTML = `<span class="ht-pill">RATIO</span><span class="ht-pill b">${fr.mv.cover.length} / ${fr.ov.length}</span><span class="ht-pill g">≤ 2 guaranteed</span>`;
      } else if (fr.kind === 'sc') {
        const U = X.SETS.U, ex = e => 80 + (e - 1) * 88, picked = new Set(fr.picks), covered = new Set(fr.picks.flatMap(k => X.SETS.S[k][1]));
        X.SETS.S.forEach(([nm, els], k) => { const y = 90 + k * 56, c = SETCOL[k], on = picked.has(k); plot.label(ctx, nm, 40, y + 6, { size: 16, weight: 800, align: 'center', color: c }); els.forEach(e => { ctx.fillStyle = VCS.rgba(c, on ? 0.55 : 0.15); ctx.fillRect(ex(e) - 30, y - 16, 60, 32); }); if (on) { ctx.strokeStyle = c; ctx.lineWidth = 3; els.forEach(e => ctx.strokeRect(ex(e) - 30, y - 16, 60, 32)); } });
        U.forEach(e => { plot.circle(ctx, ex(e), 40, 18, covered.has(e) ? GREEN : RED, { fill: covered.has(e) ? VCS.rgba(GREEN, 0.3) : th.surface, lw: 2.5 }); plot.label(ctx, String(e), ex(e), 45, { size: 13, weight: 800, align: 'center', color: th.text }); });
        plot.label(ctx, fr.opt ? 'optimal cover' : `greedy, step ${fr.picks.length}`, 40, 400, { size: 16, weight: 800, color: fr.opt ? GREEN : AMBER });
        head.innerHTML = `<span class="ht-pill">SET COVER</span><span class="ht-pill ${fr.opt ? 'g' : 'b'}">${fr.opt ? 'OPT' : 'greedy'}: ${fr.picks.length} sets</span><span class="ht-pill">${covered.size} / 10 covered</span>`;
      } else if (fr.kind === 'tsp') {
        const P = fr.P; fit(P);
        fr.mst.forEach(([a, b]) => plot.line(ctx, [map(P[a]), map(P[b])], fr.tour ? VCS.rgba(BLUE, 0.35) : BLUE, fr.tour ? 2 : 4));
        if (fr.walk) for (let k = 0; k + 1 < fr.walk.length; k++) { const a = map(P[fr.walk[k]]), b = map(P[fr.walk[k + 1]]); plot.arrow(ctx, a[0], a[1], b[0], b[1], PURPLE, { w: 2, r1: 14, r2: 14, bend: 0.12 }); }
        if (fr.tour) fr.tour.forEach((v, k) => { const a = map(P[v]), b = map(P[fr.tour[(k + 1) % fr.tour.length]]); plot.arrow(ctx, a[0], a[1], b[0], b[1], fr.col, { w: 3, r1: 14, r2: 14 }); });
        P.forEach((p, k) => { const [x, y] = map(p); plot.circle(ctx, x, y, 13, th.text, { fill: th.surface, lw: 2 }); plot.label(ctx, String(k), x, y + 5, { size: 12, weight: 800, align: 'center', color: th.text }); });
        const mw = fr.mst.reduce((s, [a, b]) => s + X.dist(P[a], P[b]), 0);
        head.innerHTML = `<span class="ht-pill">${fr.tour ? 'SHORTCUT' : fr.walk ? 'DOUBLE WALK' : 'MST'}</span><span class="ht-pill b">MST ${mw.toFixed(1)}</span>${fr.tour ? `<span class="ht-pill g">tour ${X.tourLen(P, fr.tour).toFixed(1)}</span>` : ''}`;
      } else {
        const P = fr.P; fit(P); const rows = [['double tree', fr.dt, AMBER], ['nearest neighbour', fr.nn, TEAL], ['2-opt', fr.to, PURPLE], ['optimal', fr.op, GREEN]];
        fr.op.tour.forEach((v, k) => { const a = map(P[v]), b = map(P[fr.op.tour[(k + 1) % fr.op.tour.length]]); plot.line(ctx, [a, b], GREEN, 4); });
        fr.dt.tour.forEach((v, k) => { const a = map(P[v]), b = map(P[fr.dt.tour[(k + 1) % fr.dt.tour.length]]); plot.line(ctx, [a, b], AMBER, 2, [6, 4]); });
        P.forEach((p, k) => { const [x, y] = map(p); plot.circle(ctx, x, y, 12, th.text, { fill: th.surface, lw: 2 }); plot.label(ctx, String(k), x, y + 5, { size: 11, weight: 800, align: 'center', color: th.text }); });
        const mx = Math.max(...rows.map(r => r[1].len), 2 * fr.dt.mst.w);
        rows.concat([['2 × MST bound', { len: 2 * fr.dt.mst.w }, RED]]).forEach(([nm, r, c], k) => { const y = 70 + k * 62, w = r.len / mx * 170; ctx.fillStyle = VCS.rgba(c, 0.5); ctx.fillRect(690, y, w, 30); plot.label(ctx, nm, 690, y - 6, { size: 13, weight: 800, color: c }); plot.label(ctx, `${r.len.toFixed(1)} (${(r.len / fr.op.len).toFixed(2)}×)`, 696 + w, y + 21, { size: 12, weight: 700, color: th.text }); });
        head.innerHTML = `<span class="ht-pill">COMPARE</span><span class="ht-pill g">OPT ${fr.op.len.toFixed(1)}</span><span class="ht-pill b">double tree ${(fr.dt.len / fr.op.len).toFixed(2)}×</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'city layout', 1, 20, 1, seed, v => { seed = Math.round(v); kit.setFrames(build(), true); }, v => '#' + Math.round(v));
    kit.slider(ctrl, 'cities', 5, 8, 1, nc, v => { nc = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
