/* VisualCS simulation — gradient boosting with stumps on residuals (round by round), shrinkage and early stopping curves, AdaBoost re-weighting and the α-weighted committee (all animated) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('gradient-boosting', function (kit) {
    const W = VCS.gb, plot = VCS.plot, ML = VCS.ml;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Gradient boosting fitting residuals with stumps, learning-rate curves, AdaBoost weights and weighted vote');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sliders' }); kit.below.appendChild(ctrl);
    let nu = 0.3, M = 50, T = 3;
    const r = v => String(W.r4(v)).replace('-', '−');
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    let B = null, curves = null, A = null;
    function build() {
      B = W.boost(Math.max(M, 3), nu); A = W.ada(6);
      if (!curves) curves = [[1, RED], [0.3, BLUE], [0.1, GREEN]].map(([v, c]) => ({ nu: v, c, R: W.boost(300, v) }));
      return [
        { s: 0, ph: 'f0', t: `Round 0 — start from the mean F₀ = ${r(B.f0)}`, x: 'The simplest model predicts the average. The vertical bars are the residuals y − F₀: what is still wrong.' },
        { s: 1, ph: 'r1', t: `Round 1 — fit a stump to the residuals, add ν = ${r(nu)} of it`, x: 'Bottom: residuals and the best one-split stump through them. Top: the model moves from F₀ (dashed) to F₁ = F₀ + ν·h₁.' },
        { s: 2, ph: 'rounds', t: `Rounds 1 → ${M}: the staircase grows into the wave`, x: 'Each round fits a stump to the current residuals (bottom) and adds a shrunken copy. Residuals shrink towards pure noise.' },
        { s: 3, ph: 'curves', t: 'Learning rate and early stopping (300 rounds)', x: 'Dashed = training MSE, solid = test MSE on 300 fresh points. ν = 1 learns fast then overfits; smaller ν learns slowly and reaches a lower test error. Dots mark the best round.' },
        { s: 4, ph: 'ada', t: `AdaBoost: ${T} rounds of re-weighting`, x: 'Point size = weight. Each round a stump (dashed line) is fitted to the weighted points; points it gets wrong (red ring) grow, the rest shrink.' },
        { s: 5, ph: 'vote', t: `AdaBoost: the α-weighted vote of ${T} stumps`, x: 'Shaded region = where Σ αₜhₜ(x) > 0. Three axis-aligned stumps, each mediocre alone, carve out the square together. Notice the blue strip on the far left: no training points live there, so the committee’s answer in that area is an untested guess.', end: true }
      ];
    }
    const top = { x: 60, y: 20, w: 560, h: 190 }, bot = { x: 60, y: 245, w: 560, h: 120 };
    const step = (ctx, Ax, f, color, w = 3, dash) => plot.line(ctx, W.GRID.map((x, i) => [Ax.X(x), Ax.Y(f[i])]), color, w, dash);
    function panels(ctx) {
      const At = plot.axes(ctx, top, [0, 1], [-1.8, 1.8], { ylabel: 'y', xticks: 5, yticks: 4 });
      const Ab = plot.axes(ctx, bot, [0, 1], [-1.6, 1.6], { xlabel: 'x', ylabel: 'residual', xticks: 5, yticks: 2 });
      plot.line(ctx, [[Ab.X(0), Ab.Y(0)], [Ab.X(1), Ab.Y(0)]], plot.theme().axis, 1.5);
      return [At, Ab];
    }
    function info(ctx, lines) { lines.forEach(([s, c, b], k) => plot.label(ctx, s, 660, 44 + k * 26, { size: 13, mono: !b, weight: b ? 800 : 600, color: c || plot.theme().text })); }
    function draw(i, fr, t) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), D = B.D, R = B.rounds;
      head.innerHTML = `<span class="ht-pill">40 training points, 300 test</span><span class="ht-pill b">ν = ${r(nu)}</span><span class="ht-pill">rounds M = ${M}</span><span class="ht-pill g">best test round (ν = ${r(nu)}, ≤ ${M}): ${R.slice(1, M + 1).reduce((a, b) => (b.test < a.test ? b : a)).m}</span>`;
      if (fr.ph === 'f0' || fr.ph === 'r1' || fr.ph === 'rounds') {
        const [At, Ab] = panels(ctx);
        const m = fr.ph === 'f0' ? 0 : fr.ph === 'r1' ? 1 : Math.max(1, Math.round(t * M));
        const prev = R[m - 1] || R[0], cur = R[m];
        D.xs.forEach((x, j) => plot.point(ctx, At.X(x), At.Y(D.ys[j]), 'circle', GREY, 4));
        plot.line(ctx, W.GRID.map(x => [At.X(x), At.Y(ML.truth(x))]), th.muted, 1.5, [3, 4]);
        if (fr.ph === 'f0') {
          plot.line(ctx, [[At.X(0), At.Y(B.f0)], [At.X(1), At.Y(B.f0)]], BLUE, 3);
          D.xs.forEach((x, j) => { const y1 = B.f0 + (D.ys[j] - B.f0) * t; plot.line(ctx, [[At.X(x), At.Y(B.f0)], [At.X(x), At.Y(y1)]], VCS.rgba(RED, 0.7), 2); plot.line(ctx, [[Ab.X(x), Ab.Y(0)], [Ab.X(x), Ab.Y((D.ys[j] - B.f0) * t)]], RED, 3); });
          info(ctx, [['F₀ = mean(y)', BLUE, 1], [`= ${r(B.f0)}`], [`training MSE ${r(R[0].train)}`], ['red bars: residuals yᵢ − F₀', RED, 1], ['these become the next target', th.muted, 1]]);
          calc.textContent = 'for squared error the negative gradient of the loss at each point is exactly its residual y − F(x)';
          return;
        }
        const res = cur.res, s = cur.stump, prog = fr.ph === 'r1' ? t : 1;
        D.xs.forEach((x, j) => plot.point(ctx, Ab.X(x), Ab.Y(res[j]), 'circle', RED, 3.8));
        const sx = Math.min(1, prog * 1.5);
        plot.line(ctx, [[Ab.X(0), Ab.Y(s.ml)], [Ab.X(Math.min(s.th, sx)), Ab.Y(s.ml)]], AMBER, 3.5);
        if (sx > s.th) { plot.line(ctx, [[Ab.X(s.th), Ab.Y(s.ml)], [Ab.X(s.th), Ab.Y(s.mr)]], AMBER, 2, [3, 3]); plot.line(ctx, [[Ab.X(s.th), Ab.Y(s.mr)], [Ab.X(sx), Ab.Y(s.mr)]], AMBER, 3.5); }
        if (fr.ph === 'r1') { step(ctx, At, prev.Fg, BLUE, 2, [6, 4]); const k = Math.max(0, (t - 0.4) / 0.6); step(ctx, At, prev.Fg.map((v, q) => v + (cur.Fg[q] - v) * k), BLUE, 3); }
        else step(ctx, At, cur.Fg, BLUE, 3);
        info(ctx, [[`round ${m}`, th.text, 1], [`stump: x ≤ ${r(s.th)} → ${r(s.ml)}`, AMBER], [`        else → ${r(s.mr)}`, AMBER], [`F${m} = F${m - 1} + ${r(nu)}·h${m}`, BLUE], [`training MSE ${r(prev.train)} → ${r(cur.train)}`], [`test MSE ${r(cur.test)}`], ['dotted: true curve', th.muted, 1]]);
        calc.textContent = fr.ph === 'r1' ? `the stump says: left of ${r(s.th)} the model is too low by ${r(s.ml)}, right of it too high by ${r(-s.mr)} — add ${r(nu)} of that correction` : `round ${m}: ${m} stumps summed; residuals now look like noise (σ = 0.25 → noise MSE 0.0625)`;
        return;
      }
      if (fr.ph === 'curves') {
        const Ax = plot.axes(ctx, { x: 70, y: 20, w: 600, h: 320 }, [0, 300], [0, 0.4], { xlabel: 'boosting round', ylabel: 'MSE', xticks: 6, yticks: 4, xfmt: v => String(Math.round(v)) });
        plot.line(ctx, [[Ax.X(0), Ax.Y(0.0625)], [Ax.X(300), Ax.Y(0.0625)]], GREY, 2, [6, 4]); plot.label(ctx, 'noise floor 0.0625', Ax.X(300) - 4, Ax.Y(0.0625) - 6, { size: 11, color: th.muted, align: 'right' });
        const n = Math.max(2, Math.ceil(t * 301));
        curves.forEach(({ c, R: Rr }) => { const rs = Rr.rounds.slice(0, n); plot.line(ctx, rs.map(q => [Ax.X(q.m), Ax.Y(Math.min(0.4, q.train))]), c, 1.8, [5, 4]); plot.line(ctx, rs.map(q => [Ax.X(q.m), Ax.Y(Math.min(0.4, q.test))]), c, 3); if (t > 0.98) plot.point(ctx, Ax.X(Rr.best.m), Ax.Y(Rr.best.test), 'diamond', c, 8); });
        curves.forEach(({ nu: v, c, R: Rr }, k) => { ctx.fillStyle = c; ctx.fillRect(710, 50 + k * 70, 14, 14); plot.label(ctx, `ν = ${v}`, 732, 62 + k * 70, { size: 14, weight: 800, color: c }); plot.label(ctx, `best test ${r(Rr.best.test)} at round ${Rr.best.m}`, 732, 84 + k * 70, { size: 12, mono: true }); plot.label(ctx, `round 300: train ${r(Rr.rounds[300].train)}, test ${r(Rr.rounds[300].test)}`, 732, 102 + k * 70, { size: 12, mono: true }); });
        plot.label(ctx, '- - training    —— test', 710, 290, { size: 12, weight: 800, color: th.muted });
        calc.textContent = 'early stopping keeps the round with the lowest validation error; a smaller learning rate needs more rounds but generalises better';
        return;
      }
      const P = A.P, Ax = plot.axes(ctx, { x: 60, y: 20, w: 340, h: 340 }, [0, 1], [0, 1], { xlabel: 'x₁', ylabel: 'x₂', xticks: 4, yticks: 4 });
      const sline = (s, color, w, dash, label) => { const pts = s.f === 0 ? [[Ax.X(s.th), Ax.Y(0)], [Ax.X(s.th), Ax.Y(1)]] : [[Ax.X(0), Ax.Y(s.th)], [Ax.X(1), Ax.Y(s.th)]]; plot.line(ctx, pts, color, w, dash); if (label) plot.label(ctx, label, s.f === 0 ? Ax.X(s.th) + 4 : Ax.X(0.02), s.f === 0 ? Ax.Y(0.97) : Ax.Y(s.th) - 5, { size: 11, weight: 800, color, bg: th.surface }); };
      if (fr.ph === 'ada') {
        const seg = Math.min(T - 1, Math.floor(t * T * 0.9999)), local = Math.min(1, (t * T - seg) * 1.4), Rd = A.rounds[seg];
        const wNow = Rd.before.map((b, j) => b + (Rd.after[j] - b) * Math.max(0, (local - 0.35) / 0.65));
        sline(A.H[seg], AMBER, 2.5, [7, 4], `stump ${seg + 1}`);
        P.forEach((p, j) => { const rad = 3 + 60 * Math.sqrt(wNow[j]); plot.point(ctx, Ax.X(p[0]), Ax.Y(p[1]), p[2] > 0 ? 'circle' : 'square', p[2] > 0 ? BLUE : RED, rad, { alpha: 0.75 }); if (Rd.wrong[j] && local > 0.2) plot.circle(ctx, Ax.X(p[0]), Ax.Y(p[1]), rad + 4, RED, { lw: 2 }); });
        const x0 = 460; plot.label(ctx, 'round   ε        α        wrong   ensemble errors', x0, 50, { size: 12, mono: true, weight: 800 });
        A.rounds.slice(0, T).forEach((q, k) => { if (k > seg) return; plot.label(ctx, `${String(q.t).padStart(3)}    ${q.eps.toFixed(4)}   ${q.alpha.toFixed(4)}   ${String(q.wrong.filter(Boolean).length).padStart(3)}     ${q.trainErr}`, x0, 76 + k * 22, { size: 12, mono: true, color: k === seg ? AMBER : th.text, weight: k === seg ? 800 : 600 }); });
        plot.label(ctx, 'α = ½ ln((1 − ε)/ε)', x0, 260, { size: 13, mono: true }); plot.label(ctx, 'wrong: w × e^α   right: w × e^−α, then normalise', x0, 284, { size: 13, mono: true });
        plot.label(ctx, '● inside the square (+1)   ■ outside (−1)', x0, 330, { size: 12, weight: 800, color: th.muted });
        calc.textContent = `round ${seg + 1}: weighted error ε = ${r(Rd.eps)} → α = ${r(Rd.alpha)}; misclassified weights × ${r(Math.exp(Rd.alpha))}, correct × ${r(Math.exp(-Rd.alpha))}, divided by Z = ${r(Rd.Z)}`;
        return;
      }
      if (fr.ph === 'vote') {
        const H = A.H.slice(0, T), score = p => H.reduce((acc, q) => acc + q.a * W.hStump(q, p), 0), cell = 6, rev = Math.min(1, t * 1.3);
        for (let x = 0; x < 340; x += cell) for (let y = 0; y < 340; y += cell) { if (x / 340 > rev) continue; const p = [Ax.ix(60 + x + cell / 2), Ax.iy(20 + y + cell / 2)], s = score(p); ctx.fillStyle = s > 0 ? VCS.rgba(BLUE, 0.18) : VCS.rgba(RED, 0.08); ctx.fillRect(60 + x, 20 + y, cell, cell); }
        H.forEach((q, k) => sline(q, AMBER, 1.6, [5, 4], `α${k + 1} = ${r(q.a)}`));
        const correct = P.filter(p => Math.sign(score(p)) === p[2]).length;
        P.forEach(p => plot.point(ctx, Ax.X(p[0]), Ax.Y(p[1]), p[2] > 0 ? 'circle' : 'square', p[2] > 0 ? BLUE : RED, 6));
        const x0 = 460;
        plot.label(ctx, 'H(x) = sign( Σ αₜ hₜ(x) )', x0, 50, { size: 15, mono: true, weight: 800 });
        H.forEach((q, k) => plot.label(ctx, `h${k + 1}: ${q.f ? 'x₂' : 'x₁'} ${q.s > 0 ? '>' : '≤'} ${r(q.th)} → +1, vote α = ${r(q.a)}`, x0, 84 + k * 24, { size: 12, mono: true }));
        plot.label(ctx, `training accuracy ${correct}/${P.length}`, x0, 84 + H.length * 24 + 20, { size: 15, weight: 800, color: correct === P.length ? GREEN : AMBER });
        plot.label(ctx, 'Boosting vs bagging', x0, 300, { size: 13, weight: 800 }); plot.label(ctx, 'boosting: sequential, fixes errors (bias ↓)', x0, 322, { size: 12 }); plot.label(ctx, 'bagging: parallel, averages (variance ↓)', x0, 342, { size: 12 });
        calc.textContent = `each stump alone misclassifies ${A.rounds.slice(0, T).map(q => q.wrong.filter(Boolean).length).join(', ')} of 28 points; their weighted vote gets ${correct}/28`;
      }
    }
    function render(i, fr, o) { plot.animate(C, o && o.animate, fr.ph === 'rounds' || fr.ph === 'ada' ? 1700 : 1300, t => draw(i, fr, t)); }
    kit.slider(ctrl, 'learning rate ν', 0.05, 1, 0.05, nu, v => { nu = v; kit.setFrames(build(), true); });
    kit.slider(ctrl, 'rounds M', 3, 200, 1, M, v => { M = Math.round(v); kit.setFrames(build(), true); });
    kit.slider(ctrl, 'AdaBoost rounds T', 1, 6, 1, T, v => { T = Math.round(v); kit.setFrames(build(), true); });
    return { frames: build(), render };
  });
})();
