/* VisualCS simulation — numerical optimisation: golden-section brackets shrinking, parabolic fits jumping to their vertex, Newton’s tangent steps on f′, steepest-ascent zigzag across 2-D contours, fixed-step gradient ascent converging or diverging, and error curves compared (all animated) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('numerical-optimisation', function (kit) {
    const O = VCS.numopt, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Golden-section, parabolic, Newton and gradient methods for finding a maximum');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    let alpha = 0.2, G, PA, NW, SA, FX, NT, HI;
    function build() {
      G = O.golden(); PA = O.parabolic(); NW = O.newton1(); SA = O.steepest(); FX = O.fixedStep(alpha, [-1, -1], 30); NT = O.newton2(); HI = O.history();
      return [
        { s: 0, ph: 'gold', t: `Golden-section search: ${G.steps.length} brackets`, x: 'Two interior points split the bracket in the golden ratio. The lower one tells us which end cannot contain the peak; that end is cut off and the surviving interior point is reused.' },
        { s: 1, ph: 'para', t: 'Parabolic interpolation', x: 'Fit a parabola through three points (grey) and jump to its vertex (amber). Near the peak f looks like a parabola, so the jumps become very accurate.' },
        { s: 2, ph: 'newt', t: `Newton’s method on f′: ${NW.length - 2} steps`, x: 'The maximum of f is a root of f′ (bottom). Newton follows the tangent of f′ to zero, using the curvature f″. Correct digits roughly double each step.' },
        { s: 3, ph: 'sa', t: `Steepest ascent: ${SA.length - 1} line searches`, x: 'Contours of F(x, y) with the peak at the centre. Each step goes uphill along the gradient until the line stops rising; the next gradient is at right angles, so the path zigzags.' },
        { s: 4, ph: 'fx', t: `Fixed step α = ${alpha} vs Newton`, x: `Without a line search the step size matters: stable only for α < 2/|λmax| ≈ ${(2 / Math.abs(O.eig[1])).toFixed(3)}. Newton (purple) uses the Hessian and lands on the peak in one step.` },
        { s: 5, ph: 'cmp', t: 'Convergence compared', x: 'Error versus iteration on a log scale: golden section is a straight line (linear, ×0.618), steepest ascent linear with a steeper slope, parabolic superlinear and Newton quadratic — it plunges.', end: true }
      ];
    }
    const box = (x0, y0, w, hh, xl, xh, yl, yh) => ({ X: x => x0 + (x - xl) / (xh - xl) * w, Y: y => y0 + hh - (y - yl) / (yh - yl) * hh, x0, y0, w, h: hh, xl, xh, yl, yh });
    function axes(ctx, b, xt, yt) { const th = plot.theme(); plot.line(ctx, [[b.x0, b.y0 + b.h], [b.x0 + b.w, b.y0 + b.h]], th.axis, 1); plot.line(ctx, [[b.x0, b.y0], [b.x0, b.y0 + b.h]], th.axis, 1); xt.forEach(x => plot.label(ctx, String(x), b.X(x), b.y0 + b.h + 15, { size: 10, align: 'center', color: th.muted })); yt.forEach(y => plot.label(ctx, String(y), b.x0 - 6, b.Y(y) + 4, { size: 10, align: 'right', color: th.muted })); }
    const dot = (ctx, x, y, col, r = 5) => { ctx.save(); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.restore(); };
    const curve = (ctx, b, f, col, w = 2.4, xl = b.xl, xh = b.xh) => { const pts = []; for (let k = 0; k <= 240; k++) { const x = xl + (xh - xl) * k / 240, y = f(x); if (y >= b.yl && y <= b.yh) pts.push([b.X(x), b.Y(y)]); } plot.line(ctx, pts, col, w); };
    /* 2-D contour panel: level sets of the concave quadratic are ellipses around P. */
    function contours(ctx, b) {
      const H = O.H; [0.5, 2, 5, 10, 18, 30, 45].forEach((dl, k) => { const pts = []; for (let a = 0; a <= 360; a += 4) { const d = [Math.cos(a * Math.PI / 180), Math.sin(a * Math.PI / 180)], q = -(d[0] * (H[0][0] * d[0] + H[0][1] * d[1]) + d[1] * (H[1][0] * d[0] + H[1][1] * d[1])), r = Math.sqrt(2 * dl / q); pts.push([b.X(O.P[0] + r * d[0]), b.Y(O.P[1] + r * d[1])]); } ctx.save(); ctx.beginPath(); ctx.rect(b.x0, b.y0, b.w, b.h); ctx.clip(); plot.line(ctx, pts, VCS.rgba(BLUE, 0.15 + 0.06 * (6 - k)), 1.4); ctx.restore(); });
      dot(ctx, b.X(O.P[0]), b.Y(O.P[1]), GREEN, 6); plot.label(ctx, `peak (76/23, 40/23), F = ${O.FSTAR.toFixed(3)}`, b.X(O.P[0]) + 10, b.Y(O.P[1]) - 10, { size: 11, weight: 800, color: GREEN, bg: plot.theme().surface });
    }
    function draw(i, fr, t) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      head.innerHTML = `<span class="ht-pill">x* = ${O.XSTAR.toFixed(6)}</span><span class="ht-pill g">f(x*) = ${O.f(O.XSTAR).toFixed(4)}</span><span class="ht-pill b">2-D peak (${O.P.map(v => v.toFixed(3)).join(', ')})</span><span class="ht-pill">fixed α = ${alpha}</span>`;
      if (fr.ph === 'gold' || fr.ph === 'para' || fr.ph === 'newt') {
        const top = fr.ph === 'newt' ? 190 : 330, b = box(80, 20, 840, top, 0, 4, -1.5, 3); axes(ctx, b, [0, 1, 2, 3, 4], [-1, 0, 1, 2, 3]);
        curve(ctx, b, O.f, th.text, 2.6); plot.line(ctx, [[b.X(O.XSTAR), b.y0], [b.X(O.XSTAR), b.y0 + b.h]], VCS.rgba(GREEN, 0.5), 1.4, [5, 4]);
        if (fr.ph === 'gold') {
          const n = Math.max(1, Math.ceil(t * Math.min(G.steps.length, 10))), s = G.steps[n - 1];
          G.steps.slice(0, n).forEach((g, k) => { const y = b.y0 + b.h - 8 - k * 9; plot.line(ctx, [[b.X(g.xl), y], [b.X(g.xu), y]], VCS.rgba(PURPLE, 0.3 + 0.07 * k), 5); });
          ctx.save(); ctx.fillStyle = VCS.rgba(PURPLE, 0.08); ctx.fillRect(b.X(s.xl), b.y0, b.X(s.xu) - b.X(s.xl), b.h); ctx.restore();
          dot(ctx, b.X(s.x1), b.Y(s.f1), s.f1 > s.f2 ? GREEN : RED, 7); dot(ctx, b.X(s.x2), b.Y(s.f2), s.f2 >= s.f1 ? GREEN : RED, 7);
          plot.label(ctx, 'x₁', b.X(s.x1), b.Y(s.f1) - 12, { size: 12, weight: 800, align: 'center', bg: th.surface }); plot.label(ctx, 'x₂', b.X(s.x2), b.Y(s.f2) - 12, { size: 12, weight: 800, align: 'center', bg: th.surface });
          calc.textContent = `bracket ${n - 1}: [${s.xl.toFixed(4)}, ${s.xu.toFixed(4)}] width ${(s.xu - s.xl).toFixed(4)} · f(x₂) = ${s.f2.toFixed(4)}, f(x₁) = ${s.f1.toFixed(4)} → discard ${s.f1 > s.f2 ? '[xl, x₂]' : '[x₁, xu]'}`;
          return;
        }
        if (fr.ph === 'para') {
          const n = Math.max(1, Math.ceil(t * Math.min(PA.length, 5))), s = PA[n - 1], xs = [s.x0, s.x1, s.x2], ys = xs.map(O.f);
          const L = x => ys[0] * (x - xs[1]) * (x - xs[2]) / ((xs[0] - xs[1]) * (xs[0] - xs[2])) + ys[1] * (x - xs[0]) * (x - xs[2]) / ((xs[1] - xs[0]) * (xs[1] - xs[2])) + ys[2] * (x - xs[0]) * (x - xs[1]) / ((xs[2] - xs[0]) * (xs[2] - xs[1]));
          curve(ctx, b, L, AMBER, 2, Math.min(...xs) - 0.3, Math.max(...xs) + 0.3); xs.forEach((x, k) => dot(ctx, b.X(x), b.Y(ys[k]), GREY, 6));
          dot(ctx, b.X(s.x3), b.Y(O.f(s.x3)), AMBER, 7); plot.line(ctx, [[b.X(s.x3), b.Y(L(s.x3))], [b.X(s.x3), b.Y(O.f(s.x3))]], AMBER, 1.4, [4, 3]);
          PA.slice(0, n).forEach((p, k) => plot.label(ctx, `fit ${k}: x₃ = ${p.x3.toFixed(7)}`, 700, 40 + k * 20, { size: 11, mono: true, weight: 700, color: k === n - 1 ? AMBER : th.muted }));
          calc.textContent = `points (${xs.map(v => v.toFixed(4)).join(', ')}) → vertex x₃ = ${s.x3.toFixed(8)} · error ${Math.abs(s.x3 - O.XSTAR).toExponential(2)}`;
          return;
        }
        const b2 = box(80, 240, 840, 130, 0, 4, -5, 4); axes(ctx, b2, [], [-4, 0, 4]); plot.line(ctx, [[b2.X(0), b2.Y(0)], [b2.X(4), b2.Y(0)]], th.axis, 1, [3, 3]);
        curve(ctx, b2, O.d1, BLUE, 2.4); plot.label(ctx, 'f′(x)', b2.X(3.6), b2.Y(O.d1(3.6)) - 8, { size: 12, weight: 800, color: BLUE });
        const n = Math.max(1, Math.ceil(t * (NW.length - 1)));
        NW.slice(0, n).forEach((x, k) => { const nx = NW[k + 1]; dot(ctx, b2.X(x), b2.Y(O.d1(x)), RED, 5); plot.line(ctx, [[b2.X(x), b2.Y(O.d1(x))], [b2.X(nx), b2.Y(0)]], RED, 1.8); plot.line(ctx, [[b2.X(nx), b2.Y(0)], [b.X(nx), b.Y(O.f(nx))]], VCS.rgba(RED, 0.3), 1, [3, 3]); dot(ctx, b.X(x), b.Y(O.f(x)), RED, 5); if (k < 3) plot.label(ctx, `x${k}`, b.X(x), b.Y(O.f(x)) - 10, { size: 11, weight: 800, align: 'center', bg: th.surface }); });
        calc.textContent = NW.slice(0, n + 1).map((x, k) => `x${k} = ${x.toFixed(10)}`).join(' → ');
        return;
      }
      if (fr.ph === 'sa' || fr.ph === 'fx') {
        const b = box(200, 15, 600, 360, -1.5, 5.5, -1.5, 3.3); axes(ctx, b, [-1, 0, 1, 2, 3, 4, 5], [-1, 0, 1, 2, 3]); contours(ctx, b);
        if (fr.ph === 'sa') {
          const n = Math.max(1, Math.ceil(t * Math.min(SA.length - 1, 12)));
          SA.slice(0, n + 1).forEach((s, k) => { if (k) plot.arrow(ctx, b.X(SA[k - 1].p[0]), b.Y(SA[k - 1].p[1]), b.X(s.p[0]), b.Y(s.p[1]), AMBER, 2.2); dot(ctx, b.X(s.p[0]), b.Y(s.p[1]), AMBER, 4.5); });
          const s = SA[n - 1]; calc.textContent = `x${n - 1} = (${s.p[0].toFixed(4)}, ${s.p[1].toFixed(4)}), ∇F = (${s.g[0].toFixed(4)}, ${s.g[1].toFixed(4)}), h* = gᵀg / gᵀ(−H)g = ${s.h.toFixed(4)} → x${n} = (${SA[n].p.map(v => v.toFixed(4)).join(', ')})`;
          return;
        }
        const n = Math.max(1, Math.ceil(t * Math.min(FX.length - 1, 20))), clip = v => [Math.max(-1.5, Math.min(5.5, v[0])), Math.max(-1.5, Math.min(3.3, v[1]))];
        ctx.save(); ctx.beginPath(); ctx.rect(b.x0, b.y0, b.w, b.h); ctx.clip();
        FX.slice(0, n + 1).forEach((p, k) => { if (k) plot.line(ctx, [[b.X(FX[k - 1][0]), b.Y(FX[k - 1][1])], [b.X(p[0]), b.Y(p[1])]], alpha < 0.416 ? BLUE : RED, 2); dot(ctx, b.X(clip(p)[0]), b.Y(clip(p)[1]), alpha < 0.416 ? BLUE : RED, 3.5); });
        ctx.restore();
        if (t > 0.3) { plot.arrow(ctx, b.X(NT[0][0]), b.Y(NT[0][1]), b.X(NT[1][0]), b.Y(NT[1][1]), PURPLE, 3); plot.label(ctx, 'Newton: one step', b.X(1), b.Y(0.2), { size: 12, weight: 800, color: PURPLE, bg: th.surface }); }
        const p = FX[n]; calc.textContent = `α = ${alpha}: after ${n} steps (${p.map(v => Math.abs(v) < 1e4 ? v.toFixed(4) : v.toExponential(1)).join(', ')}) · distance to peak ${Math.hypot(p[0] - O.P[0], p[1] - O.P[1]).toExponential(2)} · ${alpha < 0.416 ? 'converging' : 'diverging'}`;
        return;
      }
      const X0 = 90, W = 820, Y0 = 360, Hh = 320, maxIt = 25, X = k => X0 + k / maxIt * W, Y = e => Y0 - (Math.log10(Math.max(e, 1e-16)) + 16) / 17 * Hh;
      plot.line(ctx, [[X0, Y0], [X0 + W, Y0]], th.axis, 1); plot.line(ctx, [[X0, Y0], [X0, Y0 - Hh]], th.axis, 1);
      [0, 5, 10, 15, 20, 25].forEach(k => plot.label(ctx, String(k), X(k), Y0 + 15, { size: 10, align: 'center', color: th.muted })); [-15, -10, -5, 0].forEach(p => plot.label(ctx, `1e${p}`, X0 - 6, Y(Math.pow(10, p)) + 4, { size: 10, align: 'right', color: th.muted }));
      plot.label(ctx, 'iteration', X0 + W / 2, Y0 + 32, { size: 11, align: 'center', color: th.muted });
      const k = Math.max(1, Math.ceil(t * maxIt));
      [['golden', PURPLE, 'golden section'], ['steepest', AMBER, 'steepest ascent (2-D)'], ['parabolic', BLUE, 'parabolic'], ['newton', RED, 'Newton']].forEach(([key, col, nm], q) => { const e = HI[key].slice(0, Math.min(k, maxIt) + 1).filter(v => v > 1e-16); plot.line(ctx, e.map((v, j) => [X(j), Y(v)]), col, 2.4); e.forEach((v, j) => dot(ctx, X(j), Y(v), col, 3)); plot.label(ctx, nm, X0 + W - 10, 40 + q * 20, { size: 12, weight: 800, align: 'right', color: col }); });
      calc.textContent = 'best error reached — ' + [['golden', 'golden'], ['steepest', 'steepest'], ['parabolic', 'parabolic'], ['newton', 'Newton']].map(([key, nm]) => `${nm} ${HI[key][HI[key].length - 1].toExponential(1)} after ${HI[key].length - 1} iterations`).join(' · ');
    }
    function render(i, fr, o) { plot.animate(C, o && o.animate, 1700, tt => draw(i, fr, tt)); }
    kit.slider(ctrl, 'fixed step α', 0.05, 0.5, 0.05, alpha, v => { alpha = Math.round(v * 100) / 100; kit.setFrames(build(), true); }, v => v.toFixed(2));
    return { frames: build(), render };
  });
})();
