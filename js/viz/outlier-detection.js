/* VisualCS simulation — outlier detection: outlier types on a two-density data set, the 3σ rule vs box-plot fences in one dimension, k-NN distance, DB(r, π) outliers with a radius slider, LOF scores with a k slider, a zoom on the local outlier's reachability distances, and a ranking comparison (all computed by VCS.outlier) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('outlier-detection', function (kit) {
    const O = VCS.outlier, plot = VCS.plot, P = O.P, n = P.length;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Statistical, distance-based and density-based outlier detection');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    let k = 5, rad = 1.2, Lf, kd, rl, rk; const PI = 0.03;
    const dot = (c, x, y, r, fill, stroke) => plot.circle(c, x, y, r, stroke, { fill });
    const X = x => 40 + x * 52, Y = y => 385 - y * 40;
    function prep() { Lf = O.lof(P, k); kd = P.map((_, i) => Lf.K[i].kd); rl = O.rank(Lf.lof); rk = O.rank(kd); }
    function build() {
      prep();
      return [
        { s: 1, ph: 'types', t: 'Three kinds of “odd one out”', x: 'Two points are far from everything — global outliers. One sits just outside the tight cluster: near other points in absolute terms, but much sparser than its neighbours — a local outlier.' },
        { s: 2, ph: 'stat', t: 'One dimension: 3σ rule vs box-plot fences', x: 'The reading 24.0 drags the mean down and inflates s, so its own z-score is only −2.83 — the 3σ rule misses it (masking). Quartiles barely move, and the lower fence at 28.51 catches it.' },
        { s: 3, ph: 'knn', t: `k-NN distance (k = ${k})`, x: 'Each ring is a point’s distance to its k-th nearest neighbour. The global outliers have huge rings, but rings in the loose cluster are as large as the local outlier’s.' },
        { s: 3, ph: 'db', t: `DB(r, π) outliers: r = ${rad.toFixed(1)}, π = 3 %`, x: 'An object is an outlier when at most 3 % of the data (2 points) lie within radius r. One radius cannot suit both clusters: shrink r and the loose cluster lights up; grow it and the local outlier disappears.' },
        { s: 4, ph: 'lof', t: `Local outlier factor (k = ${k})`, x: 'Each point’s density is compared with its neighbours’ densities. Points in either cluster score about 1. The point beside the tight cluster scores far higher, because its neighbours are much denser than it is.' },
        { s: 4, ph: 'zoom', t: `Inside LOF for point #${O.LOCAL}`, x: 'Reachability distance = max(neighbour’s k-distance, actual distance). The local outlier’s reachability distances are long, so its lrd is small; its neighbours’ lrd is large; LOF is the ratio.' },
        { s: 5, ph: 'rank', t: 'Who is ranked as an outlier?', x: `Top 8 by k-distance vs by LOF. The global outliers lead both lists, but the local outlier is ranked ${rk.indexOf(O.LOCAL) + 1} by distance and ${rl.indexOf(O.LOCAL) + 1} by LOF.`, end: true }
      ];
    }
    function axes(ctx, th) { plot.line(ctx, [[X(0), Y(0)], [X(10.5), Y(0)]], th.axis, 1); plot.line(ctx, [[X(0), Y(0)], [X(0), Y(9.3)]], th.axis, 1); }
    function pts(ctx, col, rr) { P.forEach((p, i) => dot(ctx, X(p[0]), Y(p[1]), rr ? rr(i) : 4, col(i), col(i))); }
    function draw(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), lo = O.LOCAL;
      head.innerHTML = `<span class="ht-pill">${n} points</span><span class="ht-pill b">k = ${k}</span><span class="ht-pill g">LOF #${lo} = ${Lf.lof[lo].toFixed(2)}</span><span class="ht-pill">k-dist rank ${rk.indexOf(lo) + 1} · LOF rank ${rl.indexOf(lo) + 1}</span>`;
      if (fr.ph === 'stat') {
        const s = O.stats1(), Xs = v => 80 + (v - 23.5) / 6.5 * 840;
        plot.line(ctx, [[Xs(23.5), 300], [Xs(30), 300]], th.axis, 1); for (let v = 24; v <= 30; v++) plot.label(ctx, String(v), Xs(v), 320, { size: 11, align: 'center', color: th.muted });
        ctx.save(); ctx.fillStyle = VCS.rgba(BLUE, 0.1); ctx.fillRect(Xs(Math.max(23.5, s.m - 3 * s.s)), 70, Xs(Math.min(30, s.m + 3 * s.s)) - Xs(Math.max(23.5, s.m - 3 * s.s)), 80); ctx.restore();
        plot.label(ctx, `x̄ ± 3s = [${(s.m - 3 * s.s).toFixed(2)}, ${(s.m + 3 * s.s).toFixed(2)}] — 24.0 inside!`, Xs(s.m - 3 * s.s) + 8, 64, { size: 13, weight: 800, color: BLUE });
        plot.line(ctx, [[Xs(s.m), 70], [Xs(s.m), 150]], BLUE, 2, [4, 3]);
        O.TEMPS.forEach((v, q) => dot(ctx, Xs(v), 110 + (q % 3) * 12 - 12, 6, v < s.lo ? RED : GREEN, v < s.lo ? RED : GREEN));
        const by = 230; ctx.save(); ctx.strokeStyle = th.text; ctx.lineWidth = 2; ctx.strokeRect(Xs(s.q1), by - 20, Xs(s.q3) - Xs(s.q1), 40); ctx.restore();
        plot.line(ctx, [[Xs(s.lo), by - 28], [Xs(s.lo), by + 28]], RED, 2.5); plot.line(ctx, [[Xs(s.hi), by - 28], [Xs(s.hi), by + 28]], RED, 2.5); plot.line(ctx, [[Xs(s.lo), by], [Xs(s.q1), by]], th.axis, 1.2, [3, 3]);
        plot.label(ctx, `lower fence ${s.lo.toFixed(3)}`, Xs(s.lo) - 6, by - 34, { size: 12, weight: 800, align: 'right', color: RED }); dot(ctx, Xs(24), by, 7, RED, RED); plot.label(ctx, '24.0 outlier', Xs(24) + 10, by + 30, { size: 12, weight: 800, color: RED });
        calc.textContent = `x̄ = ${s.m.toFixed(2)}, s = ${s.s.toFixed(3)}, z(24.0) = ${s.z[0].toFixed(2)} · Q1 ${s.q1.toFixed(3)}, Q3 ${s.q3.toFixed(3)}, IQR ${s.iqr.toFixed(3)}`; return;
      }
      if (fr.ph === 'rank') {
        const top = 8, row = (lst, sc, x0, title, col) => { plot.label(ctx, title, x0, 36, { size: 14, weight: 800, color: col }); const mx = sc[lst[0]]; lst.slice(0, top).forEach((id, q) => { const y = 56 + q * 40, w = sc[id] / mx * 300, hl = id === lo, g = O.GLOBAL.includes(id); ctx.save(); ctx.fillStyle = VCS.rgba(hl ? PURPLE : g ? RED : GREY, 0.75); ctx.fillRect(x0 + 60, y, w, 28); ctx.restore(); plot.label(ctx, `${q + 1}. #${id}`, x0, y + 19, { size: 12.5, weight: 800, mono: true }); plot.label(ctx, sc[id].toFixed(2), x0 + 66 + w, y + 19, { size: 12, mono: true }); }); };
        row(rk, kd, 30, `k-distance (k = ${k})`, AMBER); row(rl, Lf.lof, 520, `LOF (k = ${k})`, PURPLE);
        calc.textContent = `purple = local outlier #${lo}, red = global outliers, grey = points of the loose cluster`; return;
      }
      axes(ctx, th);
      if (fr.ph === 'types') {
        pts(ctx, q => (O.GLOBAL.includes(q) ? RED : q === lo ? PURPLE : q < 40 ? BLUE : GREEN));
        O.GLOBAL.forEach(g => plot.label(ctx, 'global outlier', X(P[g][0]) + (P[g][0] > 8 ? -10 : 10), Y(P[g][1]) - 10, { size: 12, weight: 800, color: RED, align: P[g][0] > 8 ? 'right' : 'left' }));
        plot.label(ctx, 'local outlier', X(P[lo][0]) + 10, Y(P[lo][1]) - 8, { size: 12, weight: 800, color: PURPLE }); plot.label(ctx, 'dense cluster', X(2.5), Y(1.2), { size: 12, align: 'center', color: BLUE }); plot.label(ctx, 'sparse cluster', X(7), Y(3.6), { size: 12, align: 'center', color: GREEN });
        [['Global', 'far from all the data'], ['Contextual', 'odd only in a context (time, place)'], ['Collective', 'a group odd together'], ['Noise', 'random error — not an outlier']].forEach(([a, b], q) => { plot.label(ctx, a, 640, 80 + q * 60, { size: 15, weight: 800 }); plot.label(ctx, b, 640, 102 + q * 60, { size: 13, color: th.muted }); });
        calc.textContent = '40 dense points, 30 sparse points, 2 global outliers, 1 local outlier'; return;
      }
      if (fr.ph === 'knn') {
        ctx.save(); ctx.beginPath(); ctx.rect(X(0), Y(9.6), X(10.6) - X(0), Y(0) - Y(9.6)); ctx.clip();
        P.forEach((p, q) => { ctx.save(); ctx.strokeStyle = VCS.rgba(q === lo ? PURPLE : O.GLOBAL.includes(q) ? RED : GREY, q === lo || O.GLOBAL.includes(q) ? 0.9 : 0.35); ctx.lineWidth = q === lo ? 2.5 : 1; ctx.beginPath(); ctx.ellipse(X(p[0]), Y(p[1]), kd[q] * 52, kd[q] * 40, 0, 0, 7); ctx.stroke(); ctx.restore(); });
        ctx.restore();
        pts(ctx, q => (O.GLOBAL.includes(q) ? RED : q === lo ? PURPLE : th.text), () => 3);
        rk.slice(0, 6).forEach((id, q) => plot.label(ctx, `${q + 1}`, X(P[id][0]) + 6, Y(P[id][1]) - 6, { size: 12, weight: 800, color: id === lo ? PURPLE : RED, bg: th.bg }));
        calc.textContent = `k-distance: global ${O.GLOBAL.map(g => kd[g].toFixed(2)).join(', ')}; local #${lo} ${kd[lo].toFixed(2)} (rank ${rk.indexOf(lo) + 1}); largest in the loose cluster ${Math.max(...kd.slice(40, 70)).toFixed(2)}`; return;
      }
      if (fr.ph === 'db') {
        const D = O.dbOutliers(P, rad, PI), flagged = D.map((d, q) => (d.out ? q : -1)).filter(q => q >= 0);
        ctx.save(); ctx.beginPath(); ctx.rect(X(0), Y(9.6), X(10.6) - X(0), Y(0) - Y(9.6)); ctx.clip();
        flagged.forEach(q => { ctx.save(); ctx.fillStyle = VCS.rgba(RED, 0.08); ctx.strokeStyle = VCS.rgba(RED, 0.6); ctx.beginPath(); ctx.ellipse(X(P[q][0]), Y(P[q][1]), rad * 52, rad * 40, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore(); });
        ctx.restore();
        pts(ctx, q => (D[q].out ? RED : q === lo ? PURPLE : GREY));
        plot.label(ctx, `${flagged.length} DB(${rad.toFixed(1)}, 3 %) outliers`, 640, 60, { size: 16, weight: 800, color: RED }); plot.label(ctx, `dense cluster: ${flagged.filter(q => q < 40).length}`, 640, 96, { size: 13 }); plot.label(ctx, `sparse cluster: ${flagged.filter(q => q >= 40 && q < 70).length}`, 640, 120, { size: 13 }); plot.label(ctx, `global outliers: ${flagged.filter(q => O.GLOBAL.includes(q)).length} / 2`, 640, 144, { size: 13 }); plot.label(ctx, `local outlier: ${D[lo].out ? 'flagged' : 'missed'} (${D[lo].n} within r)`, 640, 168, { size: 13, weight: 800, color: D[lo].out ? GREEN : PURPLE });
        calc.textContent = `outlier ⇔ neighbours within r ≤ 3 % of ${n} = ${(PI * n).toFixed(2)}`; return;
      }
      if (fr.ph === 'lof') {
        const mx = Math.max(...Lf.lof); P.forEach((p, q) => { const v = Lf.lof[q], a = Math.min(1, Math.max(0, (v - 1) / 2.5)); dot(ctx, X(p[0]), Y(p[1]), 3 + Math.min(14, (v - 0.8) * 4), VCS.rgba(a > 0.4 ? RED : BLUE, 0.25 + 0.6 * a), a > 0.4 ? RED : BLUE); });
        rl.slice(0, 5).forEach(id => plot.label(ctx, Lf.lof[id].toFixed(2), X(P[id][0]) + 12, Y(P[id][1]) + 4, { size: 12, weight: 800, color: id === lo ? PURPLE : RED, bg: th.bg }));
        const sorted = [...Lf.lof].sort((a, b) => a - b); plot.label(ctx, `median LOF ${sorted[Math.floor(n / 2)].toFixed(2)}`, 640, 60, { size: 14, weight: 800 }); plot.label(ctx, `max LOF ${mx.toFixed(2)}`, 640, 86, { size: 14 }); plot.label(ctx, 'circle size ∝ LOF', 640, 112, { size: 12, color: th.muted });
        calc.textContent = `top 5 by LOF: ${rl.slice(0, 5).map(q => `#${q} ${Lf.lof[q].toFixed(2)}`).join(', ')}`; return;
      }
      const K = Lf.K[lo], o = P[lo];
      pts(ctx, q => (K.N.includes(q) ? BLUE : q === lo ? PURPLE : VCS.rgba(GREY, 0.5)), q => (q === lo || K.N.includes(q) ? 5 : 3));
      K.N.forEach(j => { const rd = Math.max(Lf.K[j].kd, O.dist(o, P[j])); plot.line(ctx, [[X(o[0]), Y(o[1])], [X(P[j][0]), Y(P[j][1])]], AMBER, 1.6); ctx.save(); ctx.strokeStyle = VCS.rgba(BLUE, 0.4); ctx.beginPath(); ctx.ellipse(X(P[j][0]), Y(P[j][1]), Lf.K[j].kd * 52, Lf.K[j].kd * 40, 0, 0, 7); ctx.stroke(); ctx.restore(); void rd; });
      plot.table(ctx, 600, 26, [['neighbour', 'dist', 'k-dist', 'reachdist', 'lrd'], ...K.N.map(j => ['#' + j, O.dist(o, P[j]).toFixed(3), Lf.K[j].kd.toFixed(3), Math.max(Lf.K[j].kd, O.dist(o, P[j])).toFixed(3), Lf.lrd[j].toFixed(2)])], { colW: [80, 70, 70, 80, 60], rowH: 30, head: true, size: 12, mono: true });
      const sum = K.N.reduce((s, j) => s + Math.max(Lf.K[j].kd, O.dist(o, P[j])), 0), y0 = 40 + (K.N.length + 1) * 30;
      plot.label(ctx, `lrd(#${lo}) = ${K.N.length} / ${sum.toFixed(3)} = ${Lf.lrd[lo].toFixed(3)}`, 600, y0 + 10, { size: 13, weight: 800, mono: true, color: PURPLE });
      plot.label(ctx, `mean neighbour lrd = ${(K.N.reduce((s, j) => s + Lf.lrd[j], 0) / K.N.length).toFixed(3)}`, 600, y0 + 34, { size: 13, mono: true }); plot.label(ctx, `LOF = ratio = ${Lf.lof[lo].toFixed(3)}`, 600, y0 + 58, { size: 14, weight: 800, mono: true, color: RED });
      calc.textContent = 'blue rings = each neighbour’s own k-distance; amber = actual distances';
    }
    function render(i, fr) { draw(i, fr); }
    kit.slider(ctrl, 'k (neighbours)', 3, 10, 1, k, v => { k = v; kit.setFrames(build(), true); }, v => String(v));
    kit.slider(ctrl, 'DB radius r', 0.4, 2.6, 0.1, rad, v => { rad = v; kit.setFrames(build(), true); }, v => (+v).toFixed(1));
    return { frames: build(), render };
  });
})();
