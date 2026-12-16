/* VisualCS simulation — linear systems: LU elimination steps, the small-pivot pitfall in 4-digit arithmetic, Jacobi vs Gauss–Seidel vs SOR residuals, the SOR ω sweep, 2D zig-zag iterations and an ill-conditioned pair of lines (all animated) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('lu-iterative', function (kit) {
    const S = VCS.linsys, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Direct and iterative solution of linear systems, with pivoting and conditioning');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    let w = 1.1, F, J, GS, SR, SW, PF, K;
    const A2 = [[3, 1], [1, 2]], b2 = [9, 8];
    function build() {
      F = S.lu(); J = S.iterate('jacobi'); GS = S.iterate('gs'); SR = S.iterate('sor', S.A0, S.B0, w); SW = S.sorSweep(); PF = S.pitfall(); K = S.conditioning();
      return [
        { s: 0, ph: 'lu', t: 'LU: elimination writes L and U', x: 'Each step subtracts a multiple m of a pivot row to create a zero; the multiplier m is stored in L at the same position. What remains is the upper-triangular U.' },
        { s: 2, ph: 'pit', t: 'Why pivot: 4-digit arithmetic with ε = 10⁻⁵', x: 'Without pivoting the multiplier is 100,000 and the second equation’s information is rounded away. Swapping rows first keeps every multiplier ≤ 1.' },
        { s: 3, ph: 'res', t: `Residuals: Jacobi ${J.length - 1}, Gauss–Seidel ${GS.length - 1}, SOR(ω=${w}) ${SR.length - 1} iterations`, x: 'The residual ‖b − Ax‖ on a log scale. Straight lines mean steady (linear) convergence; the steeper, the faster.' },
        { s: 4, ph: 'sweep', t: 'Choosing ω for SOR', x: 'Iterations needed for each ω. ω = 1 is Gauss–Seidel; a bit of over-relaxation helps; too much makes it oscillate and slow down (it diverges at ω ≥ 2).' },
        { s: 3, ph: 'zig', t: 'Jacobi vs Gauss–Seidel in 2D', x: 'Solving 3x + y = 9, x + 2y = 8: Jacobi updates both coordinates from the old point; Gauss–Seidel moves along one axis at a time using the newest value — a staircase that reaches (2, 3) sooner.' },
        { s: 5, ph: 'cond', t: `Ill-conditioning: κ ≈ ${K.kappa.toFixed(0)}`, x: 'Two almost parallel lines meet at (1, 1). Nudging the right-hand side by 0.05% moves the intersection to (0, 2): the solution is extremely sensitive to the data.', end: true }
      ];
    }
    function matrix(ctx, M, x0, y0, title, hl, col = BLUE) { const th = plot.theme(), cw = 70, rh = 36; plot.label(ctx, title, x0, y0 - 12, { size: 13, weight: 800, color: col }); M.forEach((r, i) => r.forEach((v, j) => { const on = hl && hl(i, j); ctx.fillStyle = VCS.rgba(on ? AMBER : col, on ? 0.35 : 0.07); ctx.fillRect(x0 + j * cw, y0 + i * rh, cw - 4, rh - 4); plot.label(ctx, (+v.toFixed(3)).toString(), x0 + j * cw + cw / 2 - 2, y0 + i * rh + 22, { size: 14, mono: true, weight: 800, align: 'center', color: Math.abs(v) < 1e-12 ? th.muted : th.text }); })); }
    function draw(i, fr, t) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      head.innerHTML = `<span class="ht-pill g">x = (1, −2, 3)</span><span class="ht-pill">Jacobi ${J.length - 1}</span><span class="ht-pill b">Gauss–Seidel ${GS.length - 1}</span><span class="ht-pill">SOR ${SR.length - 1} (ω=${w})</span><span class="ht-pill r">κ ≈ ${K.kappa.toFixed(0)}</span>`;
      if (fr.ph === 'lu') {
        const k = Math.min(F.steps.length, Math.floor(t * (F.steps.length + 1))), st = F.steps[k - 1], U = st ? st.U : S.A0, L = st ? st.L : [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
        matrix(ctx, S.A0, 40, 60, 'A', null, GREY); matrix(ctx, L, 330, 60, 'L (multipliers)', (a, b) => st && a === st.i && b === st.k, PURPLE); matrix(ctx, U, 620, 60, 'U (after elimination)', (a, b) => st && a === st.i, BLUE);
        if (st) plot.label(ctx, `R${st.i + 1} ← R${st.i + 1} − (${st.m.toFixed(3)}) × R${st.k + 1}`, 40, 220, { size: 15, mono: true, weight: 800, color: AMBER });
        if (k === F.steps.length) { const sol = S.solveLU(F.L, F.U, S.B0); plot.label(ctx, `forward Ly = b → y = (${sol.y.map(v => +v.toFixed(3)).join(', ')})`, 40, 280, { size: 14, mono: true, weight: 700 }); plot.label(ctx, `backward Ux = y → x = (${sol.x.map(v => +v.toFixed(3)).join(', ')})`, 40, 310, { size: 14, mono: true, weight: 800, color: GREEN }); }
        calc.textContent = k === F.steps.length ? 'A = LU complete — the same L and U solve any new right-hand side in O(n²)' : `step ${k} of ${F.steps.length}`;
        return;
      }
      if (fr.ph === 'pit') {
        const rows = [['exact', PF.exact.map(v => v.toFixed(5)), GREEN], ['no pivoting', [String(PF.naive[0]), String(PF.naive[1])], RED], ['partial pivoting', [String(PF.pivot[0]), String(PF.pivot[1])], BLUE]];
        plot.label(ctx, 'εx + y = 1,  x + y = 2,  ε = 0.00001, every result rounded to 4 significant digits', 40, 40, { size: 14, weight: 800 });
        rows.slice(0, Math.ceil(t * 3)).forEach(([nm, x, col], k) => { const y = 100 + k * 80; plot.label(ctx, nm, 40, y, { size: 15, weight: 800, color: col }); plot.label(ctx, `x = ${x[0]}`, 260, y, { size: 16, mono: true, weight: 800 }); plot.label(ctx, `y = ${x[1]}`, 480, y, { size: 16, mono: true, weight: 800 }); });
        if (t > 0.5) { plot.label(ctx, `no pivoting: m = 1/ε = ${PF.naive[2]}; 1 − m rounds to −99,999 ≈ −100,000 and 2 − m to the same value — the “2” is lost`, 40, 340, { size: 12, color: th.muted }); plot.label(ctx, `pivoting: swap rows so the pivot is 1; m = ε = ${PF.pivot[2]} is tiny and nothing important is lost`, 40, 364, { size: 12, color: th.muted }); }
        calc.textContent = 'the algorithm, not the problem, caused the error: pivoting fixes it';
        return;
      }
      if (fr.ph === 'res') {
        const series = [['Jacobi', J, GREY], ['Gauss–Seidel', GS, BLUE], [`SOR ω=${w}`, SR, GREEN]], X0 = 70, W = 860, Y0 = 350, H = 300, maxK = Math.min(160, Math.max(...series.map(s => s[1].length))), X = k => X0 + k / maxK * W, Y = r => Y0 - (Math.log10(Math.max(r, 1e-12)) + 12) / 14 * H;
        plot.line(ctx, [[X0, Y0], [X0 + W, Y0]], th.axis, 1); [2, -2, -6, -10].forEach(p => plot.label(ctx, `1e${p}`, X0 - 6, Y(Math.pow(10, p)) + 4, { size: 10, align: 'right', color: th.muted }));
        series.forEach(([nm, h, col], q) => { const n = Math.ceil(t * h.length); plot.line(ctx, h.slice(0, n).filter((_, k) => k <= maxK).map((s, k) => [X(k), Y(s.r)]), col, 2.6); plot.label(ctx, `${nm}: ${h.length - 1}`, X0 + W - 180, 40 + q * 20, { size: 12, weight: 800, color: col }); });
        plot.label(ctx, 'iteration', X0 + W, Y0 + 28, { size: 11, align: 'right', color: th.muted });
        calc.textContent = `Gauss–Seidel iterate 1: (${GS[1].x.map(v => v.toFixed(3)).join(', ')}); Jacobi iterate 1: (${J[1].x.map(v => v.toFixed(3)).join(', ')})`;
        return;
      }
      if (fr.ph === 'sweep') {
        const X0 = 70, W = 860, Y0 = 350, H = 300, X = om => X0 + (om - 0.2) / 1.75 * W, Y = it => Y0 - Math.min(it, 200) / 200 * H, n = Math.ceil(t * SW.length);
        plot.line(ctx, [[X0, Y0], [X0 + W, Y0]], th.axis, 1); [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75].forEach(om => plot.label(ctx, String(om), X(om), Y0 + 15, { size: 10, align: 'center', color: th.muted })); [0, 50, 100, 150, 200].forEach(v => plot.label(ctx, String(v), X0 - 6, Y(v) + 4, { size: 10, align: 'right', color: th.muted }));
        SW.slice(0, n).forEach(s => { ctx.fillStyle = VCS.rgba(s.w === w ? RED : Math.abs(s.w - 1) < 1e-9 ? BLUE : GREEN, 0.6); ctx.fillRect(X(s.w) - 8, Y(s.its), 16, Y0 - Y(s.its)); });
        const best = SW.reduce((a, b) => (b.its < a.its ? b : a)); plot.label(ctx, `best ω ≈ ${best.w}: ${best.its} iterations`, X(best.w), Y(best.its) - 14, { size: 12, weight: 800, align: 'center', color: GREEN });
        plot.label(ctx, 'ω', X0 + W, Y0 + 30, { size: 12, align: 'right', color: th.muted }); plot.label(ctx, 'iterations (capped at 200)', X0, 30, { size: 11, color: th.muted });
        calc.textContent = 'blue bar: ω = 1 (Gauss–Seidel); red bar: your ω — move the slider';
        return;
      }
      if (fr.ph === 'zig') {
        const run = m => { let x = [0, 0]; const pts = [x.slice()]; for (let k = 0; k < 8; k++) { if (m === 'j') { x = [(9 - x[1]) / 3, (8 - x[0]) / 2]; pts.push(x.slice()); } else { const nx = (9 - x[1]) / 3; pts.push([nx, x[1]]); const ny = (8 - nx) / 2; x = [nx, ny]; pts.push(x.slice()); } } return pts; };
        const X0 = 60, W = 400, X = v => X0 + v / 4.5 * W, Y = v => 380 - v / 4.5 * 360;
        [[run('j'), GREY, 'Jacobi', 0], [run('g'), BLUE, 'Gauss–Seidel', 480]].forEach(([pts, col, nm, dx]) => {
          ctx.save(); ctx.translate(dx, 0);
          plot.line(ctx, [[X(0), Y(9)], [X(3), Y(0)]].map(([a, b2]) => [a, b2]), PURPLE, 1.6); plot.line(ctx, [[X(0), Y(4)], [X(8), Y(0)]], AMBER, 1.6);
          plot.line(ctx, [[X(0), Y(0)], [X(4.5), Y(0)]], th.axis, 1); plot.line(ctx, [[X(0), Y(0)], [X(0), Y(4.5)]], th.axis, 1);
          const n = Math.ceil(t * pts.length); plot.line(ctx, pts.slice(0, n).map(([a, b2]) => [X(a), Y(b2)]), col, 2.2); pts.slice(0, n).forEach(([a, b2]) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(X(a), Y(b2), 3.5, 0, 7); ctx.fill(); });
          ctx.fillStyle = GREEN; ctx.beginPath(); ctx.arc(X(2), Y(3), 6, 0, 7); ctx.fill(); plot.label(ctx, nm, X0, 24, { size: 14, weight: 800, color: col }); plot.label(ctx, '(2, 3)', X(2) + 8, Y(3) - 6, { size: 11, weight: 800, color: GREEN });
          ctx.restore();
        });
        calc.textContent = 'purple: 3x + y = 9 · amber: x + 2y = 8 · Gauss–Seidel’s staircase alternates between the two lines';
        return;
      }
      const X0 = 80, W = 560, H = 340, X = v => X0 + (v + 0.5) / 3 * W, Y = v => 370 - (v + 0.5) / 3 * H, ln = (a, b, c) => [[X(-0.5), Y((c - a * -0.5) / b)], [X(2.5), Y((c - a * 2.5) / b)]];
      plot.line(ctx, [[X(-0.5), Y(0)], [X(2.5), Y(0)]], th.axis, 1); plot.line(ctx, [[X(0), Y(-0.5)], [X(0), Y(2.5)]], th.axis, 1);
      plot.line(ctx, ln(1, 1, 2), BLUE, 2.2); plot.line(ctx, ln(1, 1.001, 2.001), PURPLE, 2.2);
      ctx.fillStyle = GREEN; ctx.beginPath(); ctx.arc(X(1), Y(1), 6, 0, 7); ctx.fill(); plot.label(ctx, '(1, 1)', X(1) + 8, Y(1) + 16, { size: 12, weight: 800, color: GREEN });
      if (t > 0.4) { plot.line(ctx, ln(1, 1.001, 2.002), RED, 2.2, [6, 4]); ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(X(K.xp[0]), Y(K.xp[1]), 6, 0, 7); ctx.fill(); plot.label(ctx, `(${K.xp[0].toFixed(1)}, ${K.xp[1].toFixed(1)})`, X(K.xp[0]) + 8, Y(K.xp[1]) - 8, { size: 12, weight: 800, color: RED }); }
      plot.label(ctx, `κ∞(A) = ${K.kappa.toFixed(0)}`, 700, 80, { size: 16, weight: 800 }); plot.label(ctx, `b changes by ${(K.relB * 100).toFixed(3)}%`, 700, 120, { size: 14 }); plot.label(ctx, `x changes by ${(K.relX * 100).toFixed(0)}%`, 700, 150, { size: 14, color: RED, weight: 800 }); plot.label(ctx, `amplification ×${K.amp.toFixed(0)} ≤ κ`, 700, 180, { size: 14 });
      calc.textContent = 'the lines are almost the same line, so their crossing point is barely determined by the data';
    }
    function render(i, fr, o) { plot.animate(C, o && o.animate, fr.ph === 'res' || fr.ph === 'zig' ? 1800 : 1400, tt => draw(i, fr, tt)); }
    kit.slider(ctrl, 'SOR ω', 0.5, 1.9, 0.05, w, v => { w = +v.toFixed(2); kit.setFrames(build(), true); });
    return { frames: build(), render };
  });
})();
