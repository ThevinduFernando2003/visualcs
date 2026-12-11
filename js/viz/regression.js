/* VisualCS simulation — residuals, MSE, gradient descent vs OLS, R², polynomial degree & overfitting */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('regression', function (kit) {
    const P = VCS.plot, R = VCS.reg, f2 = x => VCS.fmt(x, 2);
    const split = kit.h('div', { class: 'sim-split' });
    const lw = kit.h('div', {}, '<div class="sim-cap">Data (● train, ◆ test), fitted line/curve, residual bars</div>');
    const rw = kit.h('div', {}, '<div class="sim-cap">Loss: MSE over GD iterations · train vs test MSE by degree</div>');
    split.append(lw, rw); kit.stage.appendChild(split);
    const L = P.canvas(lw, 560, 420, 'Scatter plot with regression line and residuals');
    const C2 = P.canvas(rw, 480, 420, 'MSE curves');
    const ctrl = kit.h('div', { class: 'sliders' }); kit.below.appendChild(ctrl);
    const stat = kit.h('div', { class: 'stats-bar' }); kit.below.appendChild(stat);
    let dataset = 'linear', seed = 4, deg = 1, alpha = 0.005, tr, te, ols, gdHist, degErr;
    function make() {
      const r = VCS.rng(seed); const n = 30, pts = [];
      for (let i = 0; i < n; i++) { const x = r.range(0.3, 9.7); const y = dataset === 'linear' ? 35 + 5.2 * x + r.normal(0, 6) : 30 + 18 * x - 1.25 * x * x + r.normal(0, 5); pts.push([x, y]); }
      const rr = VCS.rng(seed + 100); const isTest = pts.map(() => rr.next() < 0.3);
      tr = pts.filter((_, i) => !isTest[i]); te = pts.filter((_, i) => isTest[i]);
    }
    function build() {
      make();
      const x = tr.map(p => p[0]), y = tr.map(p => p[1]);
      ols = R.ols(x, y);
      // gradient descent on (w, b) from (0, mean y)
      let w = 0, b = 0; gdHist = [];
      const its = [0, 1, 2, 3, 5, 8, 12, 20, 35, 60, 100, 160, 250, 400, 600, 1000, 2000, 4000];
      const snap = {};
      for (let it = 0; it <= 4000; it++) {
        const mse = R.mse(x, y, v => w * v + b); gdHist.push(mse);
        if (its.includes(it)) snap[it] = [w, b];
        let gw = 0, gb = 0; x.forEach((xi, i) => { const e = y[i] - (w * xi + b); gw += -2 * xi * e; gb += -2 * e; });
        w -= alpha * gw / x.length; b -= alpha * gb / x.length;
        if (!isFinite(w)) break;
      }
      degErr = [];
      for (let d = 1; d <= 9; d++) { const f = R.poly(x, y, d); degErr.push([R.mse(x, y, f), R.mse(te.map(p => p[0]), te.map(p => p[1]), f)]); }
      const frames = [
        { s: 0, t: 'Labelled data', x: `${tr.length} training points (●) and ${te.length} held-out test points (◆). We want ŷ for any number of hours.`, mode: 'data' },
        { s: 1, t: 'A first guess: horizontal line', x: 'Start from w = 0, b = 0: the line predicts 0 for everyone — terrible, but gradient descent will fix it.', mode: 'gd', w: 0, b: 0, it: 0 },
        { s: 2, t: 'Residuals and MSE', x: `Red bars are residuals y − ŷ. Squaring and averaging them gives MSE = ${f2(gdHist[0])}.`, mode: 'gd', w: 0, b: 0, it: 0, bars: true }
      ];
      its.slice(1).forEach(it => { if (snap[it]) frames.push({ s: 3, t: `Gradient descent — iteration ${it}`, x: `w ← w − α·∂MSE/∂w, b ← b − α·∂MSE/∂b with α = ${alpha}. MSE = ${f2(gdHist[it])}.`, mode: 'gd', w: snap[it][0], b: snap[it][1], it, bars: true }); });
      const fo = v => ols.w * v + ols.b;
      frames.push({ s: 4, t: 'Closed-form least squares', x: `OLS gives w = ${f2(ols.w)}, b = ${f2(ols.b)} in one step (dashed). Gradient descent converges towards the same line.`, mode: 'ols', bars: true });
      const r2tr = R.r2(x, y, fo), r2te = R.r2(te.map(p => p[0]), te.map(p => p[1]), fo);
      frames.push({ s: 5, t: 'Evaluate: R² on train and test', x: `Train R² = ${f2(r2tr)}, test R² = ${f2(r2te)}; test MSE = ${f2(R.mse(te.map(p => p[0]), te.map(p => p[1]), fo))}. ${dataset === 'curved' ? 'Residuals curve systematically — a straight line underfits this data.' : 'Residuals look random — a line is appropriate.'}`, mode: 'ols', bars: true });
      const best = degErr.map(e => e[1]).indexOf(Math.min(...degErr.map(e => e[1]))) + 1;
      frames.push({ s: 6, t: `Polynomial degree ${deg}`, x: `Degree ${deg}: train MSE ${f2(degErr[deg - 1][0])}, test MSE ${f2(degErr[deg - 1][1])}. Lowest test error at degree <b>${best}</b>. ${deg >= 7 ? 'The curve wiggles to chase noise — overfitting.' : deg === 1 && dataset === 'curved' ? 'Too simple — underfitting.' : ''}`, mode: 'poly' });
      return frames;
    }
    function draw(i, f) {
      const th = P.theme(), ctx = L.ctx; L.clear();
      const all = tr.concat(te), ys = all.map(p => p[1]);
      const ax = P.axes(ctx, { x: 50, y: 12, w: 494, h: 370 }, [0, 10], [Math.min(0, Math.min(...ys) - 5), Math.max(...ys) + 10], { xlabel: 'hours studied', ylabel: 'exam score', grid: false });
      let fn = null;
      if (f.mode === 'gd') fn = v => f.w * v + f.b;
      if (f.mode === 'ols') fn = v => ols.w * v + ols.b;
      if (f.mode === 'poly') fn = R.poly(tr.map(p => p[0]), tr.map(p => p[1]), deg);
      if (fn && f.bars) tr.forEach(p => P.line(ctx, [[ax.X(p[0]), ax.Y(p[1])], [ax.X(p[0]), ax.Y(fn(p[0]))]], 'rgba(220,38,38,.55)', 2));
      if (fn) {
        ctx.save(); ctx.beginPath(); ctx.rect(ax.box.x, ax.box.y, ax.box.w, ax.box.h); ctx.clip();
        const pts = []; for (let k = 0; k <= 200; k++) { const v = (k / 200) * 10; pts.push([ax.X(v), ax.Y(fn(v))]); }
        P.line(ctx, pts, th.tp, 3);
        if (f.mode === 'ols' && gdHist) P.line(ctx, [[ax.X(0), ax.Y(ols.b)], [ax.X(10), ax.Y(ols.w * 10 + ols.b)]], th.text, 1.5, [6, 4]);
        ctx.restore();
      }
      tr.forEach(p => P.point(ctx, ax.X(p[0]), ax.Y(p[1]), 'circle', '#2563eb', 4.5));
      te.forEach(p => P.point(ctx, ax.X(p[0]), ax.Y(p[1]), 'diamond', '#d97706', 5));
      if (fn) {
        const mtr = R.mse(tr.map(p => p[0]), tr.map(p => p[1]), fn), mte = R.mse(te.map(p => p[0]), te.map(p => p[1]), fn);
        P.label(ctx, `train MSE ${f2(mtr)} · test MSE ${f2(mte)}`, ax.box.x + 8, ax.box.y + 18, { mono: true, size: 11, bg: th.surface });
        stat.innerHTML = `<div class="stat"><div class="k">Model</div><div class="v">${f.mode === 'poly' ? `degree ${deg}` : `ŷ = ${f2(f.mode === 'gd' ? f.w : ols.w)}x + ${f2(f.mode === 'gd' ? f.b : ols.b)}`}</div></div><div class="stat"><div class="k">Train MSE</div><div class="v">${f2(mtr)}</div></div><div class="stat"><div class="k">Test MSE</div><div class="v">${f2(mte)}</div></div><div class="stat"><div class="k">Train R²</div><div class="v">${f2(R.r2(tr.map(p => p[0]), tr.map(p => p[1]), fn))}</div></div>`;
      } else stat.innerHTML = '';
      // right panel
      const c = C2.ctx; C2.clear();
      if (f.mode === 'poly') {
        const mx = Math.max(...degErr.flat().map(v => Math.min(v, 400)));
        const ax2 = P.axes(c, { x: 56, y: 14, w: 400, h: 360 }, [1, 9], [0, mx * 1.1], { xticks: 8, xlabel: 'polynomial degree', ylabel: 'MSE', fmt: v => Math.round(v) + '' });
        P.line(c, degErr.map((e, k) => [ax2.X(k + 1), ax2.Y(Math.min(e[0], mx * 1.1))]), '#2563eb', 2.5);
        P.line(c, degErr.map((e, k) => [ax2.X(k + 1), ax2.Y(Math.min(e[1], mx * 1.1))]), '#d97706', 2.5);
        P.point(c, ax2.X(deg), ax2.Y(Math.min(degErr[deg - 1][1], mx * 1.1)), 'diamond', '#d97706', 7);
        P.label(c, '● train MSE', ax2.box.x + 8, ax2.box.y + 16, { color: '#2563eb', size: 11, weight: 800 });
        P.label(c, '◆ test MSE', ax2.box.x + 8, ax2.box.y + 32, { color: '#d97706', size: 11, weight: 800 });
      } else {
        const upto = f.it || 0, mx = gdHist[0];
        const ax2 = P.axes(c, { x: 56, y: 14, w: 400, h: 360 }, [0, 4000], [0, mx * 1.05], { xlabel: 'iteration', ylabel: 'MSE', fmt: v => Math.round(v) + '' });
        P.line(c, gdHist.map((m, k) => [ax2.X(k), ax2.Y(m)]), th.faint, 1.5);
        P.line(c, gdHist.slice(0, upto + 1).map((m, k) => [ax2.X(k), ax2.Y(m)]), th.tp, 3);
        P.line(c, [[ax2.box.x, ax2.Y(R.mse(tr.map(p => p[0]), tr.map(p => p[1]), v => ols.w * v + ols.b))], [ax2.box.x + ax2.box.w, ax2.Y(R.mse(tr.map(p => p[0]), tr.map(p => p[1]), v => ols.w * v + ols.b))]], '#16a34a', 1.5, [6, 4]);
        P.label(c, 'OLS minimum', ax2.box.x + ax2.box.w - 4, ax2.Y(R.mse(tr.map(p => p[0]), tr.map(p => p[1]), v => ols.w * v + ols.b)) - 6, { align: 'right', color: '#16a34a', size: 11 });
      }
    }
    kit.caption('Data');
    const db = {};
    [['linear', '📏 Linear'], ['curved', '〰 Curved']].forEach(([id, l]) => { db[id] = kit.button(l, () => { dataset = id; Object.values(db).forEach(b => b.classList.toggle('on', b === db[id])); kit.setFrames(build()); }); });
    db.linear.classList.add('on');
    kit.button('🎲 New data', () => { seed++; kit.setFrames(build()); });
    kit.slider(ctrl, 'degree', 1, 9, 1, deg, v => { deg = v; kit.setFrames(build()); kit.goTo(1e9); });
    kit.slider(ctrl, 'α', 0.001, 0.012, 0.001, alpha, v => { alpha = v; kit.setFrames(build(), true); }, v => v.toFixed(3));
    const frames = build();
    return { frames, render: draw };
  });
})();
