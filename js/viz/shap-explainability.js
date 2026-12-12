/* VisualCS simulation — SHAP: coalition lattice with marginal contributions, permutation sampling converging to exact Shapley values, waterfall, beeswarm with global importance, dependence plot and a linear-model check (all animated) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('shap-explainability', function (kit) {
    const X = VCS.shapx, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'SHAP explanations: coalition lattice, permutation estimates, waterfall, beeswarm, importance and dependence plots');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sliders' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    const FC = [BLUE, AMBER, RED, GREEN];
    const r = v => String(X.r4(v)).replace('-', '−'), sg = v => (v >= 0 ? '+' : '−') + Math.abs(X.r4(v));
    const B = X.background(), Su = X.summary(B);
    let x = X.APPLICANT.slice(), feat = 2, S = X.shap(x, B), Pm = X.permutation(x, B, 200);
    const setName = s => (s ? '{' + X.bits(s).map(j => X.SHORT[j]).join(',') + '}' : '∅');
    function build() {
      return [
        { s: 0, ph: 'lattice', t: `All 16 coalitions — marginal contributions of “${X.NAMES[feat]}”`, x: `Each box is a coalition S of known features with its value v(S): the model’s average log-odds when only S is set to the applicant’s values. Red arrows add “${X.NAMES[feat]}” to a coalition; the number on each arrow is its marginal contribution.` },
        { s: 1, ph: 'perm', t: 'Permutation sampling: average over random joining orders', x: 'Each random order adds the features one by one; a feature’s marginal contribution is the jump when it joins. Running averages (solid) approach the exact Shapley values (dashed). Income and age have no interactions, so every order gives them the same value.' },
        { s: 2, ph: 'water', t: 'Waterfall: from the average applicant to this applicant', x: 'Start at the base value E[f] (average log-odds over 200 background applicants). Each bar adds one Shapley value; the bars end exactly at f(x) — efficiency.' },
        { s: 3, ph: 'bee', t: 'Beeswarm and global importance (120 applicants)', x: 'Each dot is one applicant’s SHAP value for that feature: right = raises risk. Colour = the feature’s value (blue low → red high). Rows are ranked by mean |φ| (bars on the right).' },
        { s: 4, ph: 'dep', t: 'Dependence plot: φ for late payments vs number of late payments', x: 'Points at the same x split into two bands: red = debt ratio > 0.45. Each late payment adds more risk when debt is high — the model’s interaction, discovered from SHAP values alone.' },
        { s: 5, ph: 'lin', t: 'Sanity check: for a linear model, φᵢ = wᵢ (xᵢ − E[xᵢ])', x: 'Removing the interaction makes the model linear; exact Shapley values then equal the coefficient × the distance from the mean. With the interaction (right bars), debt and late share the extra credit.', end: true }
      ];
    }
    function nodePos() {
      const P = []; const rows = [[], [], [], [], []];
      for (let s = 0; s < 16; s++) rows[X.bits(s).length].push(s);
      rows.forEach((row, k) => row.forEach((s, j) => { const w = 148; P[s] = { x: 500 - (row.length * 158 - 10) / 2 + j * 158, y: 14 + k * 76, w, h: 42 }; }));
      return P;
    }
    const NP = nodePos();
    function draw(i, fr, t) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      head.innerHTML = `<span class="ht-pill">applicant: income ${x[0]}k · debt ${x[1]} · late ${x[2]} · age ${x[3]}</span><span class="ht-pill b">E[f] = ${r(S.base)} (p ${r(X.prob(S.base))})</span><span class="ht-pill g">f(x) = ${r(S.fx)} (p ${r(X.prob(S.fx))})</span>`;
      if (fr.ph === 'lattice') {
        const bit = 1 << feat, edges = [];
        for (let s = 0; s < 16; s++) for (let j = 0; j < 4; j++) if (!(s & (1 << j))) edges.push([s, s | (1 << j), j]);
        edges.filter(e => e[2] !== feat).forEach(([a, b]) => plot.line(ctx, [[NP[a].x + NP[a].w / 2, NP[a].y + NP[a].h], [NP[b].x + NP[b].w / 2, NP[b].y]], VCS.rgba(GREY, 0.35), 1));
        const mine = edges.filter(e => e[2] === feat), shown = Math.ceil(t * mine.length);
        const vmin = Math.min(...S.V), vmax = Math.max(...S.V);
        for (let s = 0; s < 16; s++) {
          const p = NP[s], k = (S.V[s] - vmin) / (vmax - vmin || 1);
          ctx.fillStyle = VCS.rgba(RED, 0.08 + 0.3 * k); ctx.fillRect(p.x, p.y, p.w, p.h);
          ctx.strokeStyle = s & bit ? RED : th.axis; ctx.lineWidth = s & bit ? 2 : 1; ctx.strokeRect(p.x, p.y, p.w, p.h);
          plot.label(ctx, setName(s), p.x + p.w / 2, p.y + 17, { size: 12, weight: 800, align: 'center' });
          plot.label(ctx, `v = ${r(S.V[s])}`, p.x + p.w / 2, p.y + 34, { size: 12, mono: true, align: 'center', color: th.muted });
        }
        mine.slice(0, shown).forEach(([a, b]) => {
          const A = [NP[a].x + NP[a].w / 2, NP[a].y + NP[a].h], Bp = [NP[b].x + NP[b].w / 2, NP[b].y], m = [(A[0] * 0.45 + Bp[0] * 0.55), (A[1] * 0.45 + Bp[1] * 0.55)];
          plot.line(ctx, [A, Bp], RED, 2.6);
          plot.label(ctx, sg(S.V[b] - S.V[a]), m[0], m[1] + 4, { size: 11, mono: true, weight: 800, align: 'center', color: RED, bg: th.surface });
        });
        const tm = S.terms[feat];
        calc.textContent = `φ_${X.SHORT[feat]} = ` + [0, 1, 2, 3].map(k => { const q = tm.filter(z => z.k === k); return `${q[0].w.toFixed(4)}×(${q.map(z => r(z.d)).join(' + ')})`; }).join(' + ') + ` = ${r(S.phi[feat])}   (weights 1/4, 1/12, 1/12, 1/4 per coalition size)`;
        return;
      }
      if (fr.ph === 'perm') {
        const n = Math.max(1, Math.round(t * 200)), H = Pm.hist;
        const lo = Math.min(0, ...S.phi) - 0.2, hi = Math.max(...S.phi, ...H.slice(0, 5).flat()) + 0.3;
        const Ax = plot.axes(ctx, { x: 70, y: 20, w: 600, h: 320 }, [0, 200], [Math.floor(lo * 2) / 2, Math.ceil(hi * 2) / 2], { xlabel: 'number of random orders', ylabel: 'estimated φ', xticks: 4, yticks: Math.round((Math.ceil(hi * 2) - Math.floor(lo * 2))), yfmt: v => String(Math.round(v * 10) / 10).replace('-', '−'), xfmt: v => String(Math.round(v)) });
        [0, 1, 2, 3].forEach(j => {
          plot.line(ctx, [[Ax.X(0), Ax.Y(S.phi[j])], [Ax.X(200), Ax.Y(S.phi[j])]], FC[j], 1.5, [6, 4]);
          plot.line(ctx, H.slice(0, n).map((h, k) => [Ax.X(k + 1), Ax.Y(h[j])]), FC[j], 2.6);
        });
        const o = Pm.orders[n - 1], x0 = 710;
        plot.label(ctx, `order #${n}:`, x0, 46, { size: 13, weight: 800 });
        o.forEach((j, k) => { ctx.fillStyle = VCS.rgba(FC[j], 0.2); ctx.fillRect(x0 + k * 66, 58, 60, 26); plot.label(ctx, X.SHORT[j], x0 + k * 66 + 30, 76, { size: 12, weight: 800, align: 'center', color: FC[j] }); if (k < 3) plot.label(ctx, '→', x0 + k * 66 + 63, 76, { size: 11, align: 'center' }); });
        [0, 1, 2, 3].forEach(j => { const y = 128 + j * 50; ctx.fillStyle = FC[j]; ctx.fillRect(x0, y - 11, 12, 12); plot.label(ctx, X.NAMES[j], x0 + 18, y, { size: 13, weight: 800, color: FC[j] }); plot.label(ctx, `estimate ${r(H[n - 1][j])}   exact ${r(S.phi[j])}`, x0 + 18, y + 20, { size: 12, mono: true }); });
        plot.label(ctx, '—— running mean   - - exact', x0, 340, { size: 12, weight: 800, color: th.muted });
        calc.textContent = `M! = 24 orders exist; the average over all of them is exactly the Shapley value. After ${n} random orders the largest error is ${r(Math.max(...[0, 1, 2, 3].map(j => Math.abs(H[n - 1][j] - S.phi[j]))))}.`;
        return;
      }
      if (fr.ph === 'water') {
        const ord = [0, 1, 2, 3].sort((a, b) => Math.abs(S.phi[b]) - Math.abs(S.phi[a]));
        const cum = [S.base]; ord.forEach(j => cum.push(cum[cum.length - 1] + S.phi[j]));
        const lo = Math.floor(Math.min(...cum) - 0.5), hi = Math.ceil(Math.max(...cum) + 0.5);
        const Ax = plot.axes(ctx, { x: 200, y: 20, w: 560, h: 320 }, [lo, hi], [0, 6], { xlabel: 'model output (log-odds of default)', xticks: hi - lo, yticks: 1, yfmt: () => '', grid: true });
        const rowY = k => Ax.Y(5.5 - k), bh = 30, seg = 1 / 5;
        plot.label(ctx, 'E[f] base value', 190, rowY(0) + 5, { size: 13, weight: 800, align: 'right' });
        const k0 = Math.min(1, t / seg); ctx.fillStyle = VCS.rgba(GREY, 0.8); ctx.fillRect(Ax.X(lo), rowY(0) - bh / 2, (Ax.X(S.base) - Ax.X(lo)) * k0, bh);
        plot.label(ctx, r(S.base), Ax.X(S.base) + 6, rowY(0) + 5, { size: 12, mono: true });
        ord.forEach((j, k) => {
          const p = Math.max(0, Math.min(1, (t - seg * (k + 1)) / seg)), a = cum[k], b = a + S.phi[j] * p, y = rowY(k + 1), c = S.phi[j] >= 0 ? RED : BLUE;
          plot.label(ctx, `${X.NAMES[j]} = ${x[j]}`, 190, y + 5, { size: 13, weight: 800, align: 'right', color: FC[j] });
          plot.line(ctx, [[Ax.X(a), rowY(k) + bh / 2], [Ax.X(a), y - bh / 2]], th.muted, 1, [2, 3]);
          if (p > 0) { ctx.fillStyle = VCS.rgba(c, 0.8); ctx.fillRect(Math.min(Ax.X(a), Ax.X(b)), y - bh / 2, Math.abs(Ax.X(b) - Ax.X(a)), bh); plot.label(ctx, sg(S.phi[j]), Math.max(Ax.X(a), Ax.X(b)) + 6, y + 5, { size: 12, mono: true, weight: 800, color: c }); }
        });
        if (t > 0.98) { const y = rowY(5); plot.label(ctx, 'f(x) prediction', 190, y + 5, { size: 13, weight: 800, align: 'right' }); plot.line(ctx, [[Ax.X(cum[4]), rowY(4) + bh / 2], [Ax.X(cum[4]), y + bh / 2]], PURPLE, 2.5); plot.point(ctx, Ax.X(cum[4]), y, 'diamond', PURPLE, 9); plot.label(ctx, `${r(S.fx)}  →  p = ${r(X.prob(S.fx))}`, Ax.X(cum[4]) + 12, y + 5, { size: 13, mono: true, weight: 800, color: PURPLE }); }
        plot.label(ctx, 'red = raises risk', 800, 60, { size: 12, weight: 800, color: RED }); plot.label(ctx, 'blue = lowers risk', 800, 80, { size: 12, weight: 800, color: BLUE });
        calc.textContent = `${r(S.base)} ${ord.map(j => sg(S.phi[j])).join(' ')} = ${r(S.fx)} = f(x) ✓   probability ${r(X.prob(S.base))} → ${r(X.prob(S.fx))}`;
        return;
      }
      if (fr.ph === 'bee') {
        const ord = Su.order, all = Su.P.flat(), blo = Math.floor(Math.min(...all)), bhi = Math.ceil(Math.max(...all)), Ax = plot.axes(ctx, { x: 130, y: 20, w: 470, h: 320 }, [blo, bhi], [0, 4], { xlabel: 'SHAP value φ (impact on log-odds)', xticks: Math.round(bhi - blo), xfmt: v => String(Math.round(v * 10) / 10).replace('-', '−'), yticks: 1, yfmt: () => '' });
        plot.line(ctx, [[Ax.X(0), Ax.Y(0)], [Ax.X(0), Ax.Y(4)]], th.axis, 1.5);
        const g = VCS.rng(9);
        ord.forEach((j, row) => {
          const yc = Ax.Y(3.5 - row), vals = Su.X.map(z => z[j]), mn = Math.min(...vals), mx = Math.max(...vals);
          plot.label(ctx, X.NAMES[j], 120, yc + 5, { size: 13, weight: 800, align: 'right', color: FC[j] });
          const bins = {};
          Su.P.forEach((p, k) => {
            const v = p[j], key = Math.round(v * 20); bins[key] = (bins[key] || 0) + 1; const off = (bins[key] % 2 ? 1 : -1) * Math.floor(bins[key] / 2) * 3.2 + (g.next() - 0.5);
            const f = (vals[k] - mn) / (mx - mn || 1), col = `rgb(${Math.round(37 + f * 183)},${Math.round(99 - f * 61)},${Math.round(235 - f * 197)})`;
            plot.point(ctx, Ax.X(v * t), yc + Math.max(-30, Math.min(30, off)), 'circle', col, 3.2, { alpha: 0.85 });
          });
        });
        const x0 = 660, bw = 260, mx = Math.max(...Su.imp);
        plot.label(ctx, 'mean |φ| (global importance)', x0, 34, { size: 13, weight: 800 });
        ord.forEach((j, row) => { const y = 60 + row * 58; ctx.fillStyle = VCS.rgba(FC[j], 0.85); ctx.fillRect(x0, y, bw * Su.imp[j] / mx * t, 26); plot.label(ctx, `${X.NAMES[j]}  ${(Su.imp[j] * t).toFixed(3)}`, x0, y + 44, { size: 12, mono: true }); });
        const gx = x0, gy = 310; for (let k = 0; k < 100; k++) { const f = k / 99; ctx.fillStyle = `rgb(${Math.round(37 + f * 183)},${Math.round(99 - f * 61)},${Math.round(235 - f * 197)})`; ctx.fillRect(gx + k * 2.2, gy, 2.4, 12); }
        plot.label(ctx, 'low', gx, gy + 28, { size: 11, color: th.muted }); plot.label(ctx, 'feature value', gx + 110, gy + 28, { size: 11, align: 'center', color: th.muted }); plot.label(ctx, 'high', gx + 220, gy + 28, { size: 11, align: 'right', color: th.muted });
        calc.textContent = `ranking by mean |φ|: ${ord.map(j => `${X.NAMES[j]} ${Su.imp[j]}`).join(' > ')} · high late payments / debt (red) sit right (raise risk); high income (red) sits left (lowers risk)`;
        return;
      }
      if (fr.ph === 'dep') {
        const dmax = Math.ceil(Math.max(...Su.P.map(p => p[2])) + 0.5), Ax = plot.axes(ctx, { x: 70, y: 20, w: 560, h: 320 }, [0, 5], [-1, dmax], { xlabel: 'late payments', ylabel: 'φ_late', xticks: 5, yticks: dmax + 1 });
        const g = VCS.rng(3), hiP = [], loP = [];
        Su.P.forEach((p, k) => { const z = Su.X[k], hiD = z[1] > 0.45, px = z[2] + (g.next() - 0.5) * 0.25; (hiD ? hiP : loP).push([z[2], p[2]]); plot.point(ctx, Ax.X(px), Ax.Y(p[2] * t + (1 - t) * 0), hiD ? 'circle' : 'square', hiD ? RED : BLUE, 4, { alpha: 0.8 }); });
        const fit = P => { const n = P.length, mx = P.reduce((a, q) => a + q[0], 0) / n, my = P.reduce((a, q) => a + q[1], 0) / n, sxx = P.reduce((a, q) => a + (q[0] - mx) ** 2, 0), sxy = P.reduce((a, q) => a + (q[0] - mx) * (q[1] - my), 0); const b = sxy / sxx; return { b, a: my - b * mx }; };
        const F1 = fit(hiP), F0 = fit(loP);
        if (t > 0.6) [[F1, RED], [F0, BLUE]].forEach(([F, c]) => { const xe = Math.min(5, (dmax - F.a) / F.b); plot.line(ctx, [[Ax.X(0), Ax.Y(F.a)], [Ax.X(xe), Ax.Y(F.a + xe * F.b)]], c, 2, [6, 4]); });
        const x0 = 680;
        plot.label(ctx, '● debt ratio > 0.45', x0, 60, { size: 13, weight: 800, color: RED }); plot.label(ctx, `slope ≈ ${r(F1.b)} per late payment`, x0, 82, { size: 12, mono: true });
        plot.label(ctx, '■ debt ratio ≤ 0.45', x0, 122, { size: 13, weight: 800, color: BLUE }); plot.label(ctx, `slope ≈ ${r(F0.b)} per late payment`, x0, 144, { size: 12, mono: true });
        plot.label(ctx, 'model: 0.7·late + 0.6·late·[debt > 0.45]', x0, 200, { size: 12, mono: true, weight: 800 });
        plot.label(ctx, 'Shapley splits the 0.6 interaction', x0, 226, { size: 12 }); plot.label(ctx, 'term between late and debt, so the', x0, 244, { size: 12 }); plot.label(ctx, 'red slope ≈ 0.7 + part of 0.6.', x0, 262, { size: 12 });
        calc.textContent = `vertical spread at the same x means the effect of late payments depends on another feature: high-debt slope ${r(F1.b)} vs low-debt slope ${r(F0.b)}`;
        return;
      }
      const L = X.linearCheck(x, B), Ax = plot.axes(ctx, { x: 70, y: 20, w: 600, h: 300 }, [0, 4], [Math.min(-0.5, Math.floor(Math.min(...L.exact, ...S.phi) * 2) / 2), Math.ceil(Math.max(...L.exact, ...S.phi, 0.5) * 2) / 2], { ylabel: 'φ', xticks: 4, yticks: 4, xfmt: () => '' });
      plot.line(ctx, [[Ax.X(0), Ax.Y(0)], [Ax.X(4), Ax.Y(0)]], th.axis, 1.5);
      const bw = 34;
      [0, 1, 2, 3].forEach(j => {
        const cx = Ax.X(j + 0.5);
        [[L.formula[j], GREY, -1.5], [L.exact[j], FC[j], -0.5], [S.phi[j], PURPLE, 0.5]].forEach(([v, c, o]) => { const vv = v * t; ctx.fillStyle = VCS.rgba(c, 0.85); ctx.fillRect(cx + o * bw, Math.min(Ax.Y(0), Ax.Y(vv)), bw - 3, Math.abs(Ax.Y(vv) - Ax.Y(0))); });
        plot.label(ctx, X.NAMES[j], cx, 340, { size: 12, weight: 800, align: 'center', color: FC[j] });
        plot.label(ctx, `w(x − μ) ${r(L.formula[j])}`, cx, 356, { size: 11, mono: true, align: 'center' });
      });
      const x0 = 710;
      [[GREY, 'w·(x − mean)'], [BLUE, 'exact SHAP, linear model (feature colour)'], [PURPLE, 'exact SHAP, with interaction']].forEach(([c, s], k) => { ctx.fillStyle = c; ctx.fillRect(x0, 40 + k * 24, 12, 12); plot.label(ctx, s, x0 + 18, 51 + k * 24, { size: 12, weight: 700 }); });
      plot.label(ctx, 'Axioms', x0, 140, { size: 13, weight: 800 });
      ['efficiency: bars sum to f(x) − E[f]', 'symmetry: equal roles → equal φ', 'dummy: no effect → φ = 0', 'additivity: φ(f + g) = φ(f) + φ(g)'].forEach((s, k) => plot.label(ctx, s, x0, 162 + k * 20, { size: 12 }));
      plot.label(ctx, 'Caveats', x0, 260, { size: 13, weight: 800, color: RED });
      ['explains the model, not causes', 'depends on the background data', 'correlated features → odd inputs'].forEach((s, k) => plot.label(ctx, s, x0, 282 + k * 20, { size: 12 }));
      calc.textContent = `linear model: exact = formula for every feature (${L.exact.map(r).join(', ')}); with the interaction, debt ${r(L.exact[1])} → ${r(S.phi[1])} and late ${r(L.exact[2])} → ${r(S.phi[2])} share the extra ${r(S.phi[1] + S.phi[2] - L.exact[1] - L.exact[2])}`;
    }
    function render(i, fr, o) { plot.animate(C, o && o.animate, fr.ph === 'perm' || fr.ph === 'water' ? 1700 : 1300, t => draw(i, fr, t)); }
    const upd = () => { S = X.shap(x, B); Pm = X.permutation(x, B, 200); kit.setFrames(build(), true); };
    kit.slider(ctrl, 'income (k)', 15, 120, 1, x[0], v => { x[0] = Math.round(v); upd(); });
    kit.slider(ctrl, 'debt ratio', 0.05, 0.9, 0.01, x[1], v => { x[1] = Math.round(v * 100) / 100; upd(); });
    kit.slider(ctrl, 'late payments', 0, 6, 1, x[2], v => { x[2] = Math.round(v); upd(); });
    kit.slider(ctrl, 'age', 21, 75, 1, x[3], v => { x[3] = Math.round(v); upd(); });
    kit.slider(ctrl, 'lattice feature (1 inc · 2 debt · 3 late · 4 age)', 1, 4, 1, feat + 1, v => { feat = Math.round(v) - 1; kit.setFrames(build(), true); });
    return { frames: build(), render };
  });
})();
