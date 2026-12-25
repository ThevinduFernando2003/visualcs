/* VisualCS simulation — fuzzy set operations: complement, union (max) and intersection (min) shaded over two membership curves, the t-norm and s-norm families compared (slider: operator), Sugeno and Yager complements (slider: λ), and the failure of excluded middle with De Morgan checked on the discrete sets, from VCS.fz */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('fuzzy-set-operations', function (kit) {
    const F = VCS.fz, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Fuzzy set operations');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#94a3b8';
    let op = 1, lam = 2;
    const A = F.tri(5, 20, 32), B = F.tri(14, 28, 40);
    const TN = [['min', F.TN.min], ['product', F.TN.product], ['Łukasiewicz', F.TN.lukasiewicz], ['drastic', F.TN.drastic]];
    const SN = [['max', F.SN.max], ['prob. sum', F.SN.probsum], ['bounded', F.SN.bounded], ['drastic', F.SN.drastic]];
    const X0 = 90, Y0 = 360, W = 820, H = 280, XMAX = 40;
    const px = v => X0 + v / XMAX * W, py = m => Y0 - m * H;
    const r2 = v => Math.round(v * 100) / 100;
    function axes(ctx, th, xl = 'x') {
      plot.line(ctx, [[X0, Y0], [X0 + W, Y0]], th.axis, 1.5); plot.line(ctx, [[X0, Y0], [X0, Y0 - H - 10]], th.axis, 1.5);
      [0, 0.5, 1].forEach(m => plot.label(ctx, m.toFixed(1), X0 - 8, py(m) + 4, { size: 11, align: 'right', color: th.muted }));
      plot.label(ctx, xl, X0 + W, Y0 + 22, { size: 12, align: 'right', color: th.muted });
    }
    const pts = f => { const p = []; for (let v = 0; v <= XMAX; v += 0.2) p.push([px(v), py(f(v))]); return p; };
    const fill = (ctx, f, c, a = 0.3) => { const p = pts(f); ctx.save(); ctx.fillStyle = VCS.rgba(c, a); ctx.beginPath(); ctx.moveTo(px(0), Y0); p.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.lineTo(px(XMAX), Y0); ctx.closePath(); ctx.fill(); ctx.restore(); };
    const curve = (ctx, f, c, w = 2.5, dash) => { ctx.save(); if (dash) ctx.setLineDash([6, 5]); plot.line(ctx, pts(f), c, w); ctx.restore(); };
    const AB = (ctx, th) => { curve(ctx, A, BLUE, 2, true); curve(ctx, B, GREEN, 2, true); plot.label(ctx, 'A', px(20), py(1) - 8, { size: 14, weight: 800, align: 'center', color: BLUE }); plot.label(ctx, 'B', px(28), py(1) - 8, { size: 14, weight: 800, align: 'center', color: GREEN }); };
    function build() {
      const f = [], a = 0.7, b = 0.5, L = F.laws(F.WARM);
      f.push({ s: 0, kind: 'comp', t: 'Complement: μ_Ā(x) = 1 − μ_A(x); at the peak of A, Ā = 0; far from it, Ā = 1', x: 'Standard fuzzy NOT.' });
      f.push({ s: 1, kind: 'union', t: 'Union A ∪ B = max(μ_A, μ_B): the upper envelope', x: 'Standard OR.' });
      f.push({ s: 1, kind: 'inter', t: 'Intersection A ∩ B = min(μ_A, μ_B): the lower envelope, the overlap region', x: 'Standard AND.' });
      f.push({ s: 2, kind: 'tnorm', t: `t-norm ${TN[op][0]}: T(0.7, 0.5) = ${r2(TN[op][1](a, b))} · min ${r2(F.TN.min(a, b))} ≥ product ${r2(F.TN.product(a, b))} ≥ Łukasiewicz ${r2(F.TN.lukasiewicz(a, b))} ≥ drastic 0`, x: 'Every t-norm lies between drastic and min.' });
      f.push({ s: 3, kind: 'snorm', t: `s-norm ${SN[op][0]}: S(0.7, 0.5) = ${r2(SN[op][1](a, b))} · max ${r2(F.SN.max(a, b))} ≤ prob. sum ${r2(F.SN.probsum(a, b))} ≤ bounded ${r2(F.SN.bounded(a, b))} ≤ drastic 1`, x: 'Dual: S(a,b) = 1 − T(1−a, 1−b).' });
      f.push({ s: 4, kind: 'cmp', t: `Sugeno λ = ${lam}: c(0.7) = ${r2(0.3 / (1 + lam * 0.7))} · Yager w = 2: c(0.7) = ${r2(Math.sqrt(1 - 0.49))} · standard 0.3`, x: 'λ = 0 or w = 1 gives 1 − a.' });
      f.push({ s: 5, kind: 'lem', t: `warm: A ∩ Ā peaks at ${L.overlap} (≠ 0), A ∪ Ā dips to ${L.cover} (≠ 1); De Morgan 1 − (A∪B) = Ā ∩ B̄ holds`, x: 'Excluded middle and contradiction fail for fuzzy sets.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'comp') {
        axes(ctx, th); fill(ctx, v => 1 - A(v), PURPLE, 0.18); curve(ctx, A, BLUE, 3); curve(ctx, v => 1 - A(v), PURPLE, 3);
        plot.label(ctx, 'A', px(20), py(1) - 8, { size: 14, weight: 800, align: 'center', color: BLUE }); plot.label(ctx, 'Ā = 1 − A', px(36), py(1) - 8, { size: 14, weight: 800, align: 'center', color: PURPLE });
        head.innerHTML = '<span class="ht-pill">NOT</span><span class="ht-pill b">1 − μ</span><span class="ht-pill g">mirror at 0.5</span>';
      } else if (fr.kind === 'union' || fr.kind === 'inter') {
        axes(ctx, th); const u = fr.kind === 'union', g = u ? v => Math.max(A(v), B(v)) : v => Math.min(A(v), B(v));
        fill(ctx, g, u ? AMBER : RED, 0.3); AB(ctx, th); curve(ctx, g, u ? AMBER : RED, 3.5);
        plot.label(ctx, u ? 'A ∪ B = max' : 'A ∩ B = min', px(24), py(u ? 0.4 : 0.15), { size: 16, weight: 800, align: 'center', color: u ? AMBER : RED, bg: true });
        head.innerHTML = `<span class="ht-pill">${u ? 'OR' : 'AND'}</span><span class="ht-pill b">${u ? 'max' : 'min'}</span><span class="ht-pill g">pointwise</span>`;
      } else if (fr.kind === 'tnorm' || fr.kind === 'snorm') {
        axes(ctx, th); AB(ctx, th); const L = fr.kind === 'tnorm' ? TN : SN, cols = [BLUE, PURPLE, AMBER, SLATE];
        L.forEach(([n, fn], k) => { if (k === 3) return; const g = v => fn(A(v), B(v)); if (k === op) fill(ctx, g, cols[k], 0.25); curve(ctx, g, k === op ? RED : cols[k], k === op ? 3.5 : 2); });
        L.slice(0, 3).forEach(([n], k) => plot.label(ctx, `${k === op ? '▶ ' : ''}${n}`, 930, 60 + k * 24, { size: 13, weight: k === op ? 800 : 400, align: 'right', color: k === op ? RED : cols[k] }));
        if (op === 3) plot.label(ctx, `drastic: ${fr.kind === 'tnorm' ? 'non-zero only where one set is 1' : '1 wherever both are non-zero'}`, 500, 40, { size: 14, weight: 800, align: 'center', color: RED });
        head.innerHTML = `<span class="ht-pill">${fr.kind === 'tnorm' ? 't-NORM (AND)' : 's-NORM (OR)'}</span><span class="ht-pill b">${L[op][0]}</span><span class="ht-pill g">(0.7, 0.5) → ${r2(L[op][1](0.7, 0.5))}</span>`;
      } else if (fr.kind === 'cmp') {
        const qx = a => X0 + a * W, qy = py;
        plot.line(ctx, [[X0, Y0], [X0 + W, Y0]], th.axis, 1.5); plot.line(ctx, [[X0, Y0], [X0, Y0 - H - 10]], th.axis, 1.5);
        [0, 0.5, 1].forEach(m => { plot.label(ctx, m.toFixed(1), X0 - 8, qy(m) + 4, { size: 11, align: 'right', color: th.muted }); plot.label(ctx, m.toFixed(1), qx(m), Y0 + 18, { size: 11, align: 'center', color: th.muted }); });
        plot.label(ctx, 'a', X0 + W, Y0 + 36, { size: 12, align: 'right', color: th.muted }); plot.label(ctx, 'c(a)', X0 - 8, Y0 - H - 14, { size: 12, align: 'right', color: th.muted });
        const cv = (g, c, w) => { const p = []; for (let a = 0; a <= 1.0001; a += 0.01) p.push([qx(a), qy(g(a))]); plot.line(ctx, p, c, w); };
        cv(a => 1 - a, SLATE, 2); cv(a => (1 - a) / (1 + lam * a), RED, 3.5); cv(a => Math.sqrt(Math.max(0, 1 - a * a)), GREEN, 2.5);
        plot.label(ctx, `Sugeno λ = ${lam}`, qx(0.45), qy((0.55) / (1 + lam * 0.45)) - 10, { size: 13, weight: 800, color: RED, bg: true }); plot.label(ctx, '1 − a', qx(0.5), qy(0.5) + 18, { size: 13, weight: 800, color: SLATE }); plot.label(ctx, 'Yager w = 2', qx(0.6), qy(0.8) - 10, { size: 13, weight: 800, color: GREEN });
        plot.circle(ctx, qx(0.7), qy(0.3 / (1 + lam * 0.7)), 6, RED, { fill: RED });
        head.innerHTML = `<span class="ht-pill">COMPLEMENTS</span><span class="ht-pill b">λ = ${lam}</span><span class="ht-pill g">c(0.7) = ${r2(0.3 / (1 + lam * 0.7))}</span>`;
      } else if (fr.kind === 'lem') {
        const W2 = F.tri(15, 25, 35); const sx = v => X0 + v / XMAX * 520, Hs = 200, sy = m => 300 - m * Hs;
        plot.line(ctx, [[X0, 300], [X0 + 520, 300]], th.axis, 1.5);
        const cp = g => { const p = []; for (let v = 0; v <= XMAX; v += 0.2) p.push([sx(v), sy(g(v))]); return p; };
        const ov = v => Math.min(W2(v), 1 - W2(v)), cov = v => Math.max(W2(v), 1 - W2(v));
        ctx.save(); ctx.fillStyle = VCS.rgba(RED, 0.35); ctx.beginPath(); ctx.moveTo(sx(0), 300); cp(ov).forEach(([x, y]) => ctx.lineTo(x, y)); ctx.lineTo(sx(XMAX), 300); ctx.closePath(); ctx.fill(); ctx.restore();
        plot.line(ctx, cp(W2), BLUE, 2.5); plot.line(ctx, cp(v => 1 - W2(v)), PURPLE, 2.5); ctx.save(); ctx.setLineDash([5, 4]); plot.line(ctx, cp(cov), AMBER, 2.5); ctx.restore(); plot.line(ctx, [[sx(0), sy(1)], [sx(XMAX), sy(1)]], th.muted, 1);
        plot.label(ctx, 'A ∩ Ā ≠ ∅ (red)', sx(20), 330, { size: 13, weight: 800, align: 'center', color: RED }); plot.label(ctx, 'A ∪ Ā dips below 1 (dashed)', sx(20), 352, { size: 13, weight: 800, align: 'center', color: AMBER });
        const dm1 = F.comp(F.union(F.WARM, F.HUMID)), dm2 = F.inter(F.comp(F.WARM), F.comp(F.HUMID));
        plot.table(ctx, 640, 40, [['x', '1−(A∪B)', 'Ā∩B̄']].concat(F.U.map((u, k) => [`${u}`, `${dm1[k]}`, `${dm2[k]}`])), { colW: [60, 100, 100], rowH: 30, head: true, size: 13, fill: (r, c) => r && c ? VCS.rgba(GREEN, 0.12) : null });
        plot.label(ctx, 'De Morgan ✓', 770, 270, { size: 16, weight: 800, align: 'center', color: GREEN });
        head.innerHTML = '<span class="ht-pill">LAWS</span><span class="ht-pill b">LEM ✗</span><span class="ht-pill g">De Morgan ✓</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'operator', 0, 3, 1, op, v => { op = Math.round(v); kit.setFrames(build(), true); }, v => ['min / max', 'product / prob. sum', 'Łukasiewicz / bounded', 'drastic'][Math.round(v)]);
    kit.slider(ctrl, 'Sugeno λ', -0.9, 5, 0.1, lam, v => { lam = Math.round(v * 10) / 10; kit.setFrames(build(), true); }, v => (Math.round(v * 10) / 10).toFixed(1));
    return { frames: build(), render };
  });
})();
