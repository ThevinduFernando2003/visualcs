/* VisualCS simulation — learning rates on a parabola, zig-zag in a narrow bowl, optimiser race on a curved valley, batch vs mini-batch vs SGD line fit, feature scaling and local minima (paths animated step by step over banded loss surfaces) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('gradient-descent', function (kit) {
    const G = VCS.gd, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Gradient descent paths on loss surfaces, optimiser comparison, stochastic updates and feature scaling');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sliders' }); kit.below.appendChild(ctrl);
    let eta1 = 0.9, eta = 0.15, mult = 1, beta = 0.8;
    const r = v => String(G.r4(v)).replace('-', '−');
    const COL = { gd: '#dc2626', mom: '#2563eb', rms: '#d97706', adam: '#16a34a' };
    const D = G.lineData(), O = G.ols(D), SC = G.scaling(), mse = (w, b) => G.mseGrad(D, w, b).L;
    const surfCache = {};
    function build() {
      return [
        { s: 0, ph: 'lr1d', t: 'Step 1 — one learning rate too small, one too big: f(x) = x²', x: 'Each step is x ← x − η·2x = (1 − 2η)x. Left: steady. Middle (slider): oscillates if η > 0.5, diverges if η > 1. Right: η = 1.1 explodes.' },
        { s: 1, ph: 'bowl', t: `Step 2 — gradient descent on a narrow bowl, η = ${r(eta)}`, x: 'Darker bands = higher loss. The steep y-direction overshoots and flips sign each step (zig-zag) while x creeps. Above η = 0.2 the path explodes.' },
        { s: 2, ph: 'race', t: `Step 3 — optimiser race on a curved valley (rates × ${r(mult)})`, x: 'All four start at the same point. Momentum and Adam build speed along the curved floor; plain GD creeps; RMSprop rescales each axis. Raise the multiplier to see who blows up first.' },
        { s: 3, ph: 'sgd', t: 'Step 4 — batch vs mini-batch vs stochastic updates (10 epochs)', x: 'Fitting y = wx + b to 40 points. Batch GD: 10 smooth steps. Mini-batch (8): 50 steps. SGD: 400 jittery steps — close to the answer after one epoch, but never perfectly still.' },
        { s: 4, ph: 'scale', t: `Step 5 — feature scaling: ${SC.raw.steps} steps vs ${SC.std.steps}`, x: 'Same data, same algorithm, η = 0.9/λ_max. With raw x ∈ [0, 10] the loss is a long thin valley (κ ≈ 133); standardising x makes it a round bowl (κ = 1).' },
        { s: 5, ph: 'two', t: `Step 6 — two minima: where do you end up? (momentum β = ${r(beta)})`, x: 'Plain GD from the right settles in the nearer, shallower minimum. Momentum carries speed and can roll over the bump into the deeper one — but not for every β. A different start finds the deep minimum directly.', end: true }
      ];
    }
    function surface(ctx, key, box, xr, yr, f) {
      const ck = key + JSON.stringify([box, xr, yr]);
      if (!surfCache[ck]) {
        const cv = document.createElement('canvas'), S = 2, cell = 3; cv.width = box.w * S; cv.height = box.h * S; const g = cv.getContext('2d');
        const vals = [], nx = Math.ceil(box.w / cell), ny = Math.ceil(box.h / cell);
        for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = xr[0] + (i + 0.5) * cell / box.w * (xr[1] - xr[0]), y = yr[1] - (j + 0.5) * cell / box.h * (yr[1] - yr[0]); vals.push(Math.log(1 + Math.max(0, f(x, y) - (surfCache[key + 'min'] || 0)))); }
        const lo = Math.min(...vals), hi = Math.max(...vals);
        vals.forEach((v, k) => { const q = (v - lo) / (hi - lo || 1), band = Math.floor(q * 16), i = k % nx, j = Math.floor(k / nx); g.fillStyle = `rgba(37,99,235,${0.04 + 0.42 * q + (band % 2 ? 0.05 : 0)})`; g.fillRect(i * cell * S, j * cell * S, cell * S + 1, cell * S + 1); });
        surfCache[ck] = cv;
      }
      ctx.drawImage(surfCache[ck], box.x, box.y, box.w, box.h);
    }
    function path(ctx, A, P, color, n, box, w = 2.5) {
      ctx.save(); ctx.beginPath(); ctx.rect(box.x, box.y, box.w, box.h); ctx.clip();
      const pts = P.slice(0, n).filter(p => isFinite(p[0]) && isFinite(p[1])).map(p => [A.X(p[0]), A.Y(p[1])]);
      plot.line(ctx, pts, color, w); if (pts.length < 60) pts.forEach(p => plot.point(ctx, p[0], p[1], 'circle', color, 3.5));
      if (pts.length) plot.point(ctx, ...pts[pts.length - 1], 'circle', color, 6.5);
      ctx.restore();
    }
    function draw(i, fr, t) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.ph === 'lr1d') {
        head.innerHTML = `<span class="ht-pill">f(x) = x², x₀ = 4</span><span class="ht-pill b">x ← (1 − 2η)x</span>`;
        [[0.1, 'η = 0.1 — converges'], [eta1, `η = ${r(eta1)} — ${eta1 < 0.5 ? 'converges' : eta1 === 0.5 ? 'one step to 0' : eta1 < 1 ? 'oscillates, converges' : eta1 === 1 ? 'bounces forever' : 'diverges'}`], [1.1, 'η = 1.1 — diverges']].forEach(([e, title], k) => {
          const b = { x: 40 + k * 325, y: 40, w: 280, h: 280 }, A = plot.axes(ctx, b, [-8, 8], [0, 64], { xticks: 4, yticks: 4 });
          plot.label(ctx, title, b.x + 4, 30, { size: 13, weight: 800, color: e < 1 ? (e <= 0.5 ? '#16a34a' : '#d97706') : '#dc2626' });
          ctx.save(); ctx.beginPath(); ctx.rect(b.x, b.y, b.w, b.h); ctx.clip();
          plot.line(ctx, [...Array(161)].map((_, q) => { const x = -8 + q / 10; return [A.X(x), A.Y(x * x)]; }), th.muted, 2);
          const S = G.lr1d(e, 4, 8), n = Math.max(1, Math.ceil(t * S.length));
          for (let q = 1; q < n; q++) { const a = S[q - 1], c = S[q]; ctx.strokeStyle = VCS.rgba('#2563eb', 0.6); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(A.X(a), A.Y(a * a)); ctx.quadraticCurveTo(A.X((a + c) / 2), A.Y(Math.max(a * a, c * c)) - 30, A.X(c), A.Y(c * c)); ctx.stroke(); }
          S.slice(0, n).forEach((x, q) => plot.point(ctx, A.X(x), A.Y(x * x), 'circle', q === n - 1 ? '#dc2626' : '#2563eb', q === n - 1 ? 7 : 4.5));
          ctx.restore();
          plot.label(ctx, S.slice(0, Math.min(n, 6)).map(r).join(', ') + (n > 6 ? ' …' : ''), b.x, 362, { size: 11, mono: true });
        });
        calc.textContent = `the multiplier |1 − 2η| decides everything: < 1 converges, = 1 bounces, > 1 explodes; negative means it flips sides each step`;
        return;
      }
      if (fr.ph === 'bowl' || fr.ph === 'race' || fr.ph === 'two') {
        const key = fr.ph === 'bowl' ? 'bowl' : fr.ph === 'race' ? 'rosen' : 'two', S = G.SURF[key], box = { x: 50, y: 20, w: 520, h: 340 };
        surface(ctx, key, box, S.xr, S.yr, S.f);
        const A = plot.axes(ctx, box, S.xr, S.yr, { xlabel: 'θ₁', ylabel: 'θ₂', xticks: 6, yticks: 4, grid: false });
        plot.point(ctx, A.X(S.min[0]), A.Y(S.min[1]), 'star', '#16a34a', 9);
        const runs = fr.ph === 'bowl' ? [['gd', G.run('gd', S, S.start, eta, 60)]]
          : fr.ph === 'race' ? ['gd', 'mom', 'rms', 'adam'].map(m => [m, G.run(m, S, S.start, G.RATES[m] * mult, 300)])
            : [['gd', G.run('gd', S, S.start, 0.05, 300)], ['mom', G.run('mom', S, S.start, 0.05, 300, { beta })], ['adam', G.run('gd', S, [-1.8, -1], 0.05, 300)]];
        const maxLen = Math.max(...runs.map(q => q[1].length)), n = Math.max(1, Math.ceil(t * maxLen));
        runs.forEach(([m, P]) => path(ctx, A, P, COL[m], n, box));
        plot.point(ctx, A.X(S.start[0]), A.Y(S.start[1]), 'square', th.text, 5.5);
        const L = plot.axes(ctx, { x: 650, y: 30, w: 310, h: 190 }, [0, maxLen - 1], [-6, 3], { xlabel: 'iteration', ylabel: 'loss (log₁₀)', xticks: 4, yticks: 3, xfmt: v => String(Math.round(v)), yfmt: v => '10' + (v < 0 ? '⁻' : '') + '⁰¹²³⁴⁵⁶'[Math.abs(v)] });
        runs.forEach(([m, P]) => plot.line(ctx, P.slice(0, n).map((p, q) => [L.X(q), L.Y(Math.max(-6, Math.min(3, Math.log10(Math.max(1e-6, (p[2] - (key === 'two' ? -0.3055 : 0))))))) ]), COL[m], 2.2));
        const legend = fr.ph === 'bowl' ? [['gd', `GD η = ${r(eta)}`]] : fr.ph === 'race' ? ['gd', 'mom', 'rms', 'adam'].map(m => [m, `${G.NAMES[m]} η = ${r(G.RATES[m] * mult)}`]) : [['gd', 'GD from (1.8, 1)'], ['mom', `Momentum β = ${r(beta)}`], ['adam', 'GD from (−1.8, −1)']];
        legend.forEach(([m, l], k) => { const P = runs[k][1], last = P[Math.min(n, P.length) - 1], blown = !isFinite(last[2]); ctx.fillStyle = COL[m]; ctx.fillRect(650, 266 + k * 30, 14, 14); plot.label(ctx, `${l}${t > 0.98 ? (blown ? ' — diverged' : ` → (${r(last[0])}, ${r(last[1])})`) : ''}`, 672, 278 + k * 30, { size: 12, weight: 800, color: blown ? '#dc2626' : th.text }); });
        head.innerHTML = `<span class="ht-pill">${S.name}</span><span class="ht-pill b">★ minimum (${S.min.map(r).join(', ')})</span><span class="ht-pill">■ start</span>`;
        calc.textContent = fr.ph === 'bowl' ? `∇ = (θ₁, 10θ₂): θ₂ is multiplied by (1 − 10η) = ${r(1 - 10 * eta)} each step, θ₁ by (1 − η) = ${r(1 - eta)}; stable iff η < 0.2`
          : fr.ph === 'race' ? 'momentum: v ← βv + g; RMSprop: g/√(avg g²); Adam: both, with bias correction — same start, 300 steps each'
            : `final losses: GD ${r(runs[0][1].slice(-1)[0][2])}, momentum ${r(runs[1][1].slice(-1)[0][2])} (deep minimum −0.3054, shallow 0.2941)`;
        return;
      }
      if (fr.ph === 'sgd') {
        head.innerHTML = `<span class="ht-pill">40 points, y ≈ 2x + 1</span><span class="ht-pill b">least squares w = ${O.w}, b = ${O.b}</span><span class="ht-pill">start (−1, −1)</span>`;
        const runs = [['gd', 'batch (40)', G.sgd(D, 40, 0.3)], ['mom', 'mini-batch (8)', G.sgd(D, 8, 0.1)], ['rms', 'SGD (1)', G.sgd(D, 1, 0.02)]];
        const box = { x: 50, y: 20, w: 400, h: 340 }, xr = [-1.5, 3.5], yr = [-1.5, 3.5]; surface(ctx, 'line', box, xr, yr, mse);
        const A = plot.axes(ctx, box, xr, yr, { xlabel: 'w (slope)', ylabel: 'b (intercept)', xticks: 5, yticks: 5, grid: false });
        plot.point(ctx, A.X(O.w), A.Y(O.b), 'star', '#16a34a', 9);
        runs.forEach(([c, , R]) => path(ctx, A, R.path, COL[c], Math.max(1, Math.ceil(t * R.path.length)), box, 1.8));
        const B = plot.axes(ctx, { x: 530, y: 20, w: 200, h: 160 }, [0, 2], [0, 6], { xlabel: 'x', ylabel: 'y', xticks: 2, yticks: 3 });
        D.xs.forEach((x, q) => plot.point(ctx, B.X(x), B.Y(D.ys[q]), 'circle', th.muted, 2.5));
        runs.forEach(([c, , R]) => { const p = R.path[Math.max(0, Math.ceil(t * R.path.length) - 1)]; plot.line(ctx, [[B.X(0), B.Y(p[1])], [B.X(2), B.Y(2 * p[0] + p[1])]], COL[c], 2); });
        const E = plot.axes(ctx, { x: 790, y: 20, w: 180, h: 160 }, [0, 10], [-1, 1.6], { xlabel: 'epoch', ylabel: 'MSE (log scale)', xticks: 5, yticks: 2, xfmt: v => String(Math.round(v)), yfmt: v => String(+(10 ** v).toPrecision(2)) });
        const ne = Math.max(1, Math.ceil(t * 11));
        runs.forEach(([c, , R]) => plot.line(ctx, R.epochLoss.slice(0, ne).map((v, q) => [E.X(q), E.Y(Math.log10(v))]), COL[c], 2));
        runs.forEach(([c, name, R], k) => { ctx.fillStyle = COL[c]; ctx.fillRect(530, 240 + k * 30, 14, 14); plot.label(ctx, `${name}: ${R.updates} updates → w = ${r(R.w)}, b = ${r(R.b)}`, 552, 252 + k * 30, { size: 12, weight: 800 }); });
        calc.textContent = 'same 10 passes over the data: smaller batches mean more (noisier) updates; the noise keeps SGD bouncing around the minimum unless the learning rate is decayed';
        return;
      }
      if (fr.ph === 'scale') {
        head.innerHTML = `<span class="ht-pill">30 points, x ∈ [0, 10]</span><span class="ht-pill r">raw κ = ${r(SC.raw.cond)}</span><span class="ht-pill g">standardised κ = ${r(SC.std.cond)}</span>`;
        [[SC.raw, 'raw x', 50, [-0.5, 2], [-1, 6]], [SC.std, 'standardised x', 530, [-2, 7.7], [-0.4, 7.1]]].forEach(([R, title, x0, xr, yr]) => {
          const box = { x: x0, y: 30, w: 400, h: 300 }, Dd = title === 'raw x' ? 'raw' : 'std';
          surface(ctx, 'scale-' + Dd, box, xr, yr, (w, b) => { const H = R.H, dw = w - R.opt.w, db = b - R.opt.b; return 0.5 * (H[0][0] * dw * dw + 2 * H[0][1] * dw * db + H[1][1] * db * db); });
          const A = plot.axes(ctx, box, xr, yr, { xlabel: 'w', ylabel: 'b', xticks: 5, yticks: 5, grid: false });
          plot.label(ctx, `${title}: ${R.steps} steps`, x0 + 4, 24, { size: 14, weight: 800, color: R.steps > 50 ? '#dc2626' : '#16a34a' });
          plot.point(ctx, A.X(R.opt.w), A.Y(R.opt.b), 'star', '#16a34a', 9);
          path(ctx, A, R.path, R.steps > 50 ? '#dc2626' : '#2563eb', Math.max(1, Math.ceil(t * R.path.length)), box, 2);
          plot.label(ctx, `κ = λ_max/λ_min = ${r(R.lmax)}/${r(R.lmin)} = ${r(R.cond)}`, x0, 394, { size: 12, mono: true, color: th.muted });
        });
        calc.textContent = `standardising x (mean ${r(SC.mu)}, sd ${r(SC.sd)}) decorrelates w and b and equalises curvature — the valley becomes a bowl`;
      }
    }
    function render(i, fr, o) { plot.animate(C, o && o.animate, fr.ph === 'lr1d' ? 1500 : 1700, t => draw(i, fr, t)); }
    kit.slider(ctrl, 'η parabola', 0.05, 1.2, 0.05, eta1, v => { eta1 = v; kit.setFrames(build(), true); });
    kit.slider(ctrl, 'η bowl', 0.01, 0.22, 0.01, eta, v => { eta = v; kit.setFrames(build(), true); });
    kit.slider(ctrl, 'race rates ×', 0.25, 3, 0.25, mult, v => { mult = v; kit.setFrames(build(), true); });
    kit.slider(ctrl, 'momentum β', 0, 0.95, 0.05, beta, v => { beta = v; kit.setFrames(build(), true); });
    return { frames: build(), render };
  });
})();
