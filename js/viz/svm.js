/* VisualCS simulation — maximum margin, support vectors, soft margin C, RBF kernel γ (SMO solver) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('svm', function (kit) {
    const P = VCS.plot, f2 = x => VCS.fmt(x, 2);
    const L = P.canvas(kit.stage, 1060, 460, 'SVM decision boundary, margins and support vectors');
    const ctrl = kit.h('div', { class: 'sliders' }), stat = kit.h('div', { class: 'stats-bar' }); kit.below.append(ctrl, stat);
    let C = 1, gamma = 0.5, seed = 2, sets = {}, cache = {};
    function makeSets() {
      const r = VCS.rng(seed);
      const sep = []; for (let i = 0; i < 18; i++) sep.push([r.normal(3, 0.7), r.normal(3.2, 0.7), -1]); for (let i = 0; i < 18; i++) sep.push([r.normal(7, 0.7), r.normal(6.6, 0.7), 1]);
      const out = sep.concat([[4.4, 4.6, 1]]);
      const rings = []; for (let i = 0; i < 70; i++) { const inner = i < 30; const rad = inner ? Math.abs(r.normal(1.2, 0.35)) : r.normal(3.4, 0.3); const a = r.range(0, 2 * Math.PI); rings.push([5 + rad * Math.cos(a), 5 + rad * Math.sin(a), inner ? 1 : -1]); }
      sets = { sep, out, rings }; cache = {};
    }
    function solve(set, kern, CC, g) {
      const key = set + kern + CC + g; if (cache[key]) return cache[key];
      const D = sets[set], X = D.map(p => [p[0], p[1]]), y = D.map(p => p[2]);
      const K = kern === 'rbf' ? VCS.kernels.rbf(g) : VCS.kernels.linear;
      const m = VCS.smo(X, y, CC, K, 5);
      if (kern === 'linear') m.w = [0, 1].map(d => m.sv.reduce((s, i) => s + m.alpha[i] * y[i] * X[i][d], 0));
      return (cache[key] = m);
    }
    function build() {
      makeSets();
      return [
        { s: 0, t: 'Two labelled classes', x: '● class −1 and ▲ class +1, features already on comparable scales.', set: 'sep', view: 'data' },
        { s: 1, t: 'Many lines separate them', x: 'All three dashed lines classify the training data perfectly. Which one will generalise best?', set: 'sep', view: 'many' },
        { s: 2, t: 'The maximum-margin hyperplane', x: 'SMO solves the quadratic program. The solid line maximises the gap (margin) to the nearest points of both classes.', set: 'sep', view: 'svm', kern: 'linear', CC: 1000 },
        { s: 3, t: 'Only support vectors matter', x: 'Circled points have α > 0 — they lie on the margin and alone determine the line. Every other point could move (without crossing the margin) and nothing would change.', set: 'sep', view: 'svm', kern: 'linear', CC: 1000, svOnly: true },
        { s: 4, t: 'An outlier with a hard margin', x: 'One ▲ sits close to the ● cluster. With very large C the margin must shrink to keep it on the correct side.', set: 'out', view: 'svm', kern: 'linear', CC: 1000 },
        { s: 4, t: 'Soft margin: drag C', x: 'With small C the SVM accepts a violation (slack) and keeps a wide margin. Drag C to see the trade-off.', set: 'out', view: 'svm', kern: 'linear', CC: 'slider' },
        { s: 5, t: 'Rings: a linear SVM fails', x: 'No straight line separates an inner ring from an outer ring.', set: 'rings', view: 'svm', kern: 'linear', CC: 1 },
        { s: 5, t: 'Kernel trick: RBF kernel', x: 'Replace x·x′ by exp(−γ‖x − x′‖²). The boundary is linear in an implicit high-dimensional space and curved here. Drag γ: too large γ hugs individual points.', set: 'rings', view: 'svm', kern: 'rbf', CC: 'slider' }
      ];
    }
    function draw(i, f) {
      const th = P.theme(), ctx = L.ctx; L.clear();
      const ax = P.axes(ctx, { x: 40, y: 12, w: 620, h: 420 }, [0, 10], [0, 10], { grid: false });
      const D = sets[f.set];
      let m = null;
      if (f.view === 'svm') m = solve(f.set, f.kern, f.CC === 'slider' ? C : f.CC, gamma);
      if (m) {
        for (let px = ax.box.x; px < ax.box.x + ax.box.w; px += 6) for (let py = ax.box.y; py < ax.box.y + ax.box.h; py += 6) {
          const v = m.f([ax.ix(px + 3), ax.iy(py + 3)]);
          ctx.fillStyle = v >= 0 ? `rgba(225,29,72,${Math.min(0.22, 0.06 + Math.abs(v) * 0.06)})` : `rgba(37,99,235,${Math.min(0.2, 0.05 + Math.abs(v) * 0.06)})`; ctx.fillRect(px, py, 6, 6);
          if (Math.abs(v) < 0.06) { ctx.fillStyle = th.text; ctx.fillRect(px + 2, py + 2, 2.4, 2.4); }
          else if (Math.abs(Math.abs(v) - 1) < 0.05) { ctx.fillStyle = th.muted; ctx.fillRect(px + 2, py + 2, 1.6, 1.6); }
        }
      }
      if (f.view === 'many') [[[1, 7.5], [9, 1.5]], [[2, 9.5], [8, 0.5]], [[0.5, 6], [9.5, 3.8]]].forEach(l => P.line(ctx, l.map(p => [ax.X(p[0]), ax.Y(p[1])]), th.muted, 2, [7, 5]));
      D.forEach((p, k) => {
        const isSV = m && m.sv.includes(k);
        P.point(ctx, ax.X(p[0]), ax.Y(p[1]), p[2] > 0 ? 'tri' : 'circle', p[2] > 0 ? '#e11d48' : '#2563eb', 5, { alpha: f.svOnly && !isSV ? 0.25 : 1 });
        if (isSV) P.point(ctx, ax.X(p[0]), ax.Y(p[1]), 'circle', th.text, 9.5, { hollow: true, lw: 2 });
      });
      // side info
      const sx = 690; ctx.save(); ctx.font = '600 13px ' + VCS.cssVar('--font'); ctx.fillStyle = th.text;
      const lines = [];
      if (m) {
        lines.push(`kernel: ${f.kern}${f.kern === 'rbf' ? `  (γ = ${f2(gamma)})` : ''}`, `C = ${f2(f.CC === 'slider' ? C : f.CC)}`, `support vectors: ${m.sv.length} of ${D.length}`);
        if (m.w) { const nw = Math.hypot(...m.w); lines.push(`w = (${f2(m.w[0])}, ${f2(m.w[1])}),  b = ${f2(m.b)}`, `margin width 2/‖w‖ = ${f2(2 / nw)}`); }
        const acc = D.filter(p => Math.sign(m.f([p[0], p[1]]) || 1) === p[2]).length / D.length;
        lines.push(`training accuracy: ${(acc * 100).toFixed(1)}%`);
        const viol = D.filter(p => p[2] * m.f([p[0], p[1]]) < 1 - 1e-3).length;
        lines.push(`margin violations (y·f < 1): ${viol}`);
      } else lines.push('Step forward to train the SVM.');
      lines.forEach((t, k) => ctx.fillText(t, sx, 40 + k * 26));
      ctx.fillStyle = th.muted; ctx.font = '12px ' + VCS.cssVar('--font');
      ['Legend:', '— dense dots: decision boundary f(x) = 0', '·· faint dots: margins f(x) = ±1', '◯ ring: support vector (α > 0)', '● class −1   ▲ class +1'].forEach((t, k) => ctx.fillText(t, sx, 250 + k * 22));
      ctx.restore();
      stat.innerHTML = '';
    }
    kit.slider(ctrl, 'C', 0.05, 50, 0.05, C, v => { C = v; kit.rerender(); }, v => v.toFixed(2));
    kit.slider(ctrl, 'γ (RBF)', 0.05, 8, 0.05, gamma, v => { gamma = v; kit.rerender(); }, v => v.toFixed(2));
    kit.button('🎲 New data', () => { seed++; kit.setFrames(build(), true); });
    return { frames: build(), render: draw };
  });
})();
