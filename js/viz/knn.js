/* VisualCS simulation — KNN: distances, K nearest, vote, decision regions, scaling */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('knn', function (kit) {
    const P = VCS.plot, A = VCS.algo, f2 = x => VCS.fmt(x, 2);
    const split = kit.h('div', { class: 'sim-split' });
    const lw = kit.h('div', {}, '<div class="sim-cap">Click to move the query ✚ · lines = distances to the K nearest</div>');
    const rw = kit.h('div', {}, '<div class="sim-cap">Sorted distances (top 10) and the vote</div>');
    split.append(lw, rw); kit.stage.appendChild(split);
    const L = P.canvas(lw, 560, 430, 'Scatter plot with query point and nearest neighbours');
    const right = kit.h('div', { style: 'padding:.2rem' }); rw.appendChild(right);
    const ctrl = kit.h('div', { class: 'sliders' }); kit.below.appendChild(ctrl);
    let K = 5, seed = 6, preset = 'normal', pts = [], q = [5.4, 4.8], scaled = true;
    function data() {
      const r = VCS.rng(seed); const out = [];
      [[3, 3, 0], [7, 4, 1], [4.5, 7.2, 2]].forEach(c => { for (let i = 0; i < 22; i++) out.push([r.normal(c[0], 1.1), r.normal(c[1], 1.1), c[2]]); });
      for (let i = 0; i < 6; i++) out.push([r.range(1, 9), r.range(1, 9), r.int(0, 2)]);
      return out;
    }
    const scale = p => (preset === 'unscaled' && !scaled ? [p[0], p[1] / 10000] : [p[0], p[1]]);
    function build() {
      pts = data();
      if (preset === 'unscaled') pts = pts.map(p => [p[0], p[1] * 10000, p[2]]); // second feature in large units
      return [
        { s: 0, t: 'Stored training data', x: `${pts.length} labelled points in 3 classes (● ▲ ■). KNN does no training — it simply keeps them.`, v: 0 },
        { s: 1, t: 'A new query arrives', x: 'Click anywhere to move ✚. To classify it we must compare it with every stored point.', v: 1 },
        { s: 1, t: 'Compute every distance', x: 'Euclidean distance from ✚ to each stored point (table on the right, sorted).', v: 2 },
        { s: 2, t: `Select the K = ${K} nearest`, x: 'Only the closest K points will vote; their circle shows the neighbourhood.', v: 3 },
        { s: 3, t: 'Majority vote', x: 'The most common class among the K neighbours wins.', v: 4 },
        { s: 4, t: `Decision regions for K = ${K}`, x: 'Shading shows the prediction everywhere. Drag K: small K → jagged islands; large K → smooth, possibly too simple.', v: 5 }
      ];
    }
    function neighbours(query) {
      const qs = scale(query);
      return pts.map((p, i) => ({ i, d: Math.hypot(scale(p)[0] - qs[0], scale(p)[1] - qs[1]), c: p[2] })).sort((a, b) => a.d - b.d);
    }
    const classify = (query, k) => { const nb = neighbours(query).slice(0, k); const cnt = [0, 0, 0]; nb.forEach(n => cnt[n.c]++); return cnt.indexOf(Math.max(...cnt)); };
    function draw(i, f) {
      const th = P.theme(), ctx = L.ctx; L.clear();
      const ys = pts.map(p => p[1]);
      const ax = P.axes(ctx, { x: 60, y: 12, w: 484, h: 380 }, [0, 10], [Math.min(...ys) - (preset === 'unscaled' ? 5000 : 0.5), Math.max(...ys) + (preset === 'unscaled' ? 5000 : 0.5)], { xlabel: preset === 'unscaled' ? 'age (decades)' : 'x₁', ylabel: preset === 'unscaled' ? 'income (Rs)' : 'x₂', grid: false, fmt: v => (Math.abs(v) >= 1000 ? Math.round(v / 1000) + 'k' : +v.toFixed(1) + '') });
      const qq = [q[0], preset === 'unscaled' ? q[1] * 10000 : q[1]];
      if (f.v >= 5) for (let px = ax.box.x; px < ax.box.x + ax.box.w; px += 8) for (let py = ax.box.y; py < ax.box.y + ax.box.h; py += 8) { const c = classify([ax.ix(px + 4), ax.iy(py + 4)], K); ctx.fillStyle = VCS.rgba(P.pal[c], 0.13); ctx.fillRect(px, py, 8, 8); }
      const nb = neighbours(qq);
      if (f.v >= 2) nb.slice(0, f.v >= 3 ? K : pts.length).forEach(n => P.line(ctx, [[ax.X(qq[0]), ax.Y(qq[1])], [ax.X(pts[n.i][0]), ax.Y(pts[n.i][1])]], f.v >= 3 ? VCS.rgba(P.pal[n.c], 0.9) : 'rgba(100,116,139,.15)', f.v >= 3 ? 2 : 1));
      if (f.v >= 3 && !(preset === 'unscaled' && !scaled)) { const rr = nb[K - 1].d; P.circle(ctx, ax.X(qq[0]), ax.Y(qq[1]), rr * (ax.box.w / 10), th.tp, { dash: [5, 4], lw: 1.6 }); }
      pts.forEach((p, k) => P.point(ctx, ax.X(p[0]), ax.Y(p[1]), P.shapes[p[2]], P.pal[p[2]], f.v >= 3 && nb.slice(0, K).some(n => n.i === k) ? 6.5 : 4.5));
      if (f.v >= 1) P.point(ctx, ax.X(qq[0]), ax.Y(qq[1]), 'cross', f.v >= 4 ? P.pal[classify(qq, K)] : '#111827', 10, { stroke: '#fff', lw: 2 });
      // right panel
      if (f.v >= 2) {
        const cnt = [0, 0, 0]; nb.slice(0, K).forEach(n => cnt[n.c]++);
        right.innerHTML = `<div class="table-wrap"><table class="data"><thead><tr><th>rank</th><th>point</th><th class="num">distance</th><th>class</th></tr></thead><tbody>${nb.slice(0, 10).map((n, k) => `<tr class="${k < K && f.v >= 3 ? 'hl' : ''}"><td>${k + 1}</td><td>P${n.i + 1}</td><td class="num">${f2(n.d)}</td><td>${P.glyph[n.c]} class ${n.c}</td></tr>`).join('')}</tbody></table></div>
          ${f.v >= 4 ? `<div class="result-box"><b>Votes (K = ${K}):</b> ${cnt.map((c, k) => `${P.glyph[k]} ${c}`).join(' · ')} → predicted <b>class ${classify(qq, K)}</b></div>` : ''}
          ${preset === 'unscaled' ? `<div class="callout warn mt-1">Income is in rupees (range ≈ ${Math.round((Math.max(...ys) - Math.min(...ys)) / 1000)}k) and age in decades (range ≈ 10). ${scaled ? 'Features are <b>scaled</b> now — both matter.' : 'Unscaled, distance is almost pure income difference; age is ignored.'}</div>` : ''}`;
      } else right.innerHTML = '<p class="faint">Distances appear once the query is compared with the data.</p>';
    }
    kit.caption('Data');
    const pb = {};
    [['normal', '🫧 3 classes'], ['unscaled', '⚖ Unscaled features']].forEach(([id, l]) => { pb[id] = kit.button(l, () => { preset = id; scaled = id !== 'unscaled'; sb.textContent = scaled ? '✅ Scaled' : '⬜ Unscaled'; Object.values(pb).forEach(b => b.classList.toggle('on', b === pb[id])); kit.setFrames(build(), true); }); });
    pb.normal.classList.add('on');
    const sb = kit.button('✅ Scaled', () => { scaled = !scaled; sb.textContent = scaled ? '✅ Scaled' : '⬜ Unscaled'; kit.rerender(); });
    kit.button('🎲 New data', () => { seed++; kit.setFrames(build(), true); });
    kit.slider(ctrl, 'K', 1, 25, 1, K, v => { K = v; kit.setFrames(build(), true); });
    L.cv.style.cursor = 'crosshair';
    L.cv.addEventListener('click', e => { const [mx, my] = L.pos(e); q = [VCS.clamp(((mx - 60) / 484) * 10, 0, 10), 0]; const ys = pts.map(p => p[1]); const lo = Math.min(...ys) - (preset === 'unscaled' ? 5000 : 0.5), hi = Math.max(...ys) + (preset === 'unscaled' ? 5000 : 0.5); const yv = lo + (1 - (my - 12) / 380) * (hi - lo); q[1] = preset === 'unscaled' ? yv / 10000 : yv; if (kit.stepper.i < 1) kit.goTo(1); kit.rerender(); });
    return { frames: build(), render: draw };
  });
})();
