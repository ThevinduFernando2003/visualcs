/* VisualCS simulation — SVD as rotate–stretch–rotate of the unit circle, rank-k image compression with singular-value spectrum, and PCA on a correlated point cloud */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('svd-pca', function (kit) {
    const W = VCS.svdp, LA = VCS.la, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Unit circle transformed by V transpose, Sigma and U into an ellipse; image compression; PCA');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ed = kit.h('div', { class: 'lp-panel' }); kit.below.appendChild(ed);
    const ctrl = kit.h('div', { class: 'sliders' }); kit.below.appendChild(ctrl);
    let pre = 'a', k = 3, rho = 0.8;
    const r = v => String(W.r4(v)).replace('-', '−'), vstr = v => '(' + v.map(r).join(', ') + ')';
    const IMG = W.image(), LR = W.lowRank(IMG);
    function build() {
      const S = W.svd2(W.PRESETS[pre].A);
      return [
        { s: 0, ph: 'circ', M: [[1, 0], [0, 1]], t: `Unit circle; right singular vectors v₁ = ${vstr(S.V[0])}, v₂ = ${vstr(S.V[1])}`, x: 'v₁, v₂ are the orthonormal eigenvectors of AᵀA. Coloured dots let you follow points around the circle.' },
        { s: 1, ph: 'circ', M: LA.T(S.Vm), t: 'Step 1 — Vᵀ: rotate v₁, v₂ onto the axes', x: 'An orthogonal matrix: lengths and angles are unchanged, the circle stays a circle.' },
        { s: 2, ph: 'circ', M: LA.mm([[S.s[0], 0], [0, S.s[1]]], LA.T(S.Vm)), t: `Step 2 — Σ: stretch by σ₁ = ${r(S.s[0])} and σ₂ = ${r(S.s[1])}`, x: 'All the change in size happens here, along the coordinate axes.' },
        { s: 3, ph: 'circ', M: W.PRESETS[pre].A, final: true, t: `Step 3 — U: rotate into place. UΣVᵀ = A`, x: `The ellipse has semi-axes σ₁u₁ and σ₂u₂. The dashed outline is A applied directly — they match.` },
        { s: 4, ph: 'img', t: `Rank-${k} approximation: ${r(LR.energy(k) * 100)}% of the energy, ${LR.storage(k)} numbers instead of ${LR.full}`, x: 'Move the k slider. Each extra term σᵢuᵢvᵢᵀ adds one rank-1 layer; the residual shrinks exactly as √(Σᵢ>ₖ σᵢ²).' },
        { s: 5, ph: 'pca', t: 'PCA: the directions of greatest variance', x: 'Centre the points, compute the covariance matrix and its eigenvectors. Projecting onto PC1 keeps most of the spread with one number per point. Move the correlation slider.', end: true }
      ];
    }
    const hue = t => `hsl(${Math.round(t * 360)},75%,50%)`;
    function arrow(ctx, A, p, q, color, label, w = 3) {
      const x1 = A.X(p[0]), y1 = A.Y(p[1]), x2 = A.X(q[0]), y2 = A.Y(q[1]), a = Math.atan2(y2 - y1, x2 - x1);
      if (Math.hypot(x2 - x1, y2 - y1) < 3) return;
      plot.line(ctx, [[x1, y1], [x2 - 8 * Math.cos(a), y2 - 8 * Math.sin(a)]], color, w);
      ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x2 - 12 * Math.cos(a - 0.4), y2 - 12 * Math.sin(a - 0.4)); ctx.lineTo(x2 - 12 * Math.cos(a + 0.4), y2 - 12 * Math.sin(a + 0.4)); ctx.fill();
      if (label) plot.label(ctx, label, x2 + 6, y2 - 6, { size: 13, weight: 800, color, bg: plot.theme().surface });
    }
    function heat(ctx, M, x0, y0, cs, title) { const th = plot.theme(); M.forEach((row, i) => row.forEach((v, j) => { const g = Math.round(255 * Math.max(0, Math.min(1, v))); ctx.fillStyle = `rgb(${g},${g},${g})`; ctx.fillRect(x0 + j * cs, y0 + i * cs, cs, cs); })); ctx.strokeStyle = th.grid; ctx.strokeRect(x0, y0, cs * M[0].length, cs * M.length); plot.label(ctx, title, x0 + cs * M[0].length / 2, y0 - 8, { size: 13, weight: 800, align: 'center' }); }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), S = W.svd2(W.PRESETS[pre].A);
      head.innerHTML = `<span class="ht-pill">${W.PRESETS[pre].name}</span><span class="ht-pill b">σ = ${S.s.map(r).join(', ')}</span><span class="ht-pill ${S.rank === 2 ? 'g' : 'r'}">rank ${S.rank}${S.rank === 2 ? ', cond ' + r(S.cond) : ''}</span>`;
      if (fr.ph === 'circ') {
        const R = Math.max(2, Math.ceil(S.s[0] + 0.5)), A = plot.axes(ctx, { x: 40, y: 15, w: 370, h: 370 }, [-R, R], [-R, R], { xticks: 4, yticks: 4, xfmt: v => r(v), yfmt: v => r(v) });
        ctx.save(); ctx.beginPath(); ctx.rect(40, 15, 370, 370); ctx.clip();
        const pts = []; for (let t = 0; t <= 120; t++) { const a = t / 120 * 2 * Math.PI, q = LA.mv(fr.M, [Math.cos(a), Math.sin(a)]); pts.push([A.X(q[0]), A.Y(q[1])]); }
        ctx.fillStyle = VCS.rgba('#7c3aed', 0.08); ctx.beginPath(); pts.forEach((p, t) => (t ? ctx.lineTo(...p) : ctx.moveTo(...p))); ctx.fill(); plot.line(ctx, pts, '#7c3aed', 2.5);
        if (fr.final) { const d = []; for (let t = 0; t <= 120; t++) { const a = t / 120 * 2 * Math.PI, q = LA.mv(W.PRESETS[pre].A, [Math.cos(a), Math.sin(a)]); d.push([A.X(q[0]), A.Y(q[1])]); } plot.line(ctx, d, '#0f172a', 1.5, [5, 5]); }
        for (let t = 0; t < 12; t++) { const a = t / 12 * 2 * Math.PI, q = LA.mv(fr.M, [Math.cos(a), Math.sin(a)]); plot.circle(ctx, A.X(q[0]), A.Y(q[1]), 5, hue(t / 12)); }
        [0, 1].forEach(j => { const q = LA.mv(fr.M, S.V[j]); arrow(ctx, A, [0, 0], q, j ? '#16a34a' : '#2563eb', fr.final ? `σ${j + 1}u${j + 1}` : i === 0 ? `v${j + 1}` : i === 1 ? `e${j + 1}` : `σ${j + 1}e${j + 1}`); });
        ctx.restore();
        const x0 = 470, mat = (M, y, t) => { plot.label(ctx, t, x0, y, { size: 13, weight: 800 }); plot.label(ctx, `[ ${r(M[0][0])}   ${r(M[0][1])} ]`, x0 + 120, y, { size: 14, mono: true }); plot.label(ctx, `[ ${r(M[1][0])}   ${r(M[1][1])} ]`, x0 + 120, y + 22, { size: 14, mono: true }); };
        mat(S.Vm, 50, 'V ='); mat([[S.s[0], 0], [0, S.s[1]]], 110, 'Σ ='); mat(S.Um, 170, 'U =');
        mat(fr.M, 250, i === 0 ? 'current: I' : i === 1 ? 'current: Vᵀ' : i === 2 ? 'current: ΣVᵀ' : 'current: UΣVᵀ');
        plot.label(ctx, `AᵀA eigenvalues σ² = ${S.s.map(s => r(s * s)).join(', ')}`, x0, 320, { size: 13, mono: true });
        calc.textContent = fr.final ? `UΣVᵀ = [[${S.rec[0].map(r).join(', ')}], [${S.rec[1].map(r).join(', ')}]] = A;  |det A| = σ₁σ₂ = ${r(S.det)};  ‖A‖₂ = σ₁ = ${r(S.s[0])}` : 'orthogonal steps keep the circle round; only Σ changes its shape';
        return;
      }
      if (fr.ph === 'img') {
        const Ak = LR.approx(k), Res = IMG.map((row, a) => row.map((v, b) => 0.5 + (v - Ak[a][b]) * 2));
        heat(ctx, IMG, 20, 40, 10, 'original (400 numbers)'); heat(ctx, Ak, 240, 40, 10, `rank ${k} (${LR.storage(k)} numbers)`); heat(ctx, Res, 460, 40, 10, 'residual ×2');
        const B = plot.axes(ctx, { x: 735, y: 30, w: 240, h: 200 }, [0, 10.5], [0, LR.s[0] * 1.05], { xlabel: 'i', ylabel: 'σᵢ', xticks: 5, yticks: 4, xfmt: v => String(Math.round(v)), yfmt: v => r(v) });
        LR.s.slice(0, 10).forEach((s, j) => { ctx.fillStyle = j < k ? '#2563eb' : VCS.rgba('#94a3b8', 0.6); ctx.fillRect(B.X(j + 0.6), B.Y(s), B.X(1.3) - B.X(0.5), B.Y(0) - B.Y(s)); });
        plot.label(ctx, `energy kept Σᵢ≤ₖσᵢ²/Σσᵢ² = ${r(LR.energy(k) * 100)}%`, 20, 290, { size: 15, weight: 800, color: '#2563eb' });
        plot.label(ctx, `‖A − Aₖ‖_F = ${r(LR.fro(IMG, Ak))}   √(Σᵢ>ₖ σᵢ²) = ${r(LR.err(k))}   (Eckart–Young)`, 20, 320, { size: 14, mono: true });
        plot.label(ctx, `storage k(m + n + 1) = ${k}·41 = ${LR.storage(k)} of ${LR.full} (${r(LR.storage(k) / LR.full * 100)}%)`, 20, 350, { size: 14, mono: true });
        calc.textContent = `σ₁…σ₆ = ${LR.s.slice(0, 6).map(r).join(', ')} — the first few carry the picture, the tail is mostly noise`;
        return;
      }
      if (fr.ph === 'pca') {
        const P = W.cloud(60, 7, rho), Q = W.pca(P), A = plot.axes(ctx, { x: 50, y: 15, w: 430, h: 360 }, [0, 10], [-1, 7.4], { xlabel: 'sensor 1', ylabel: 'sensor 2', xticks: 5, yticks: 4, xfmt: v => String(Math.round(v)), yfmt: v => r(v) });
        ctx.save(); ctx.beginPath(); ctx.rect(50, 15, 430, 360); ctx.clip();
        P.forEach((p, j) => { plot.line(ctx, [[A.X(p[0]), A.Y(p[1])], [A.X(Q.proj[j][0]), A.Y(Q.proj[j][1])]], VCS.rgba('#dc2626', 0.5), 1); plot.circle(ctx, A.X(p[0]), A.Y(p[1]), 3.5, VCS.rgba('#0f172a', 0.7)); plot.circle(ctx, A.X(Q.proj[j][0]), A.Y(Q.proj[j][1]), 2.5, '#2563eb'); });
        const v1 = Q.vectors[0]; plot.line(ctx, [[A.X(Q.mu[0] - 6 * v1[0]), A.Y(Q.mu[1] - 6 * v1[1])], [A.X(Q.mu[0] + 6 * v1[0]), A.Y(Q.mu[1] + 6 * v1[1])]], VCS.rgba('#2563eb', 0.4), 1.5, [5, 4]);
        Q.vectors.forEach((v, j) => arrow(ctx, A, Q.mu, [Q.mu[0] + 2 * Math.sqrt(Q.values[j]) * v[0], Q.mu[1] + 2 * Math.sqrt(Q.values[j]) * v[1]], j ? '#16a34a' : '#2563eb', `PC${j + 1}`, 3.5));
        plot.circle(ctx, A.X(Q.mu[0]), A.Y(Q.mu[1]), 6, '#ea580c'); ctx.restore();
        const B = plot.axes(ctx, { x: 560, y: 30, w: 160, h: 180 }, [0, 2.6], [0, 1], { ylabel: 'explained', xticks: 2, yticks: 4, xfmt: v => (v > 0.4 && v < 2.2 ? 'PC' + Math.round(v) : ''), yfmt: v => Math.round(v * 100) + '%' });
        Q.ratio.forEach((q, j) => { ctx.fillStyle = j ? '#16a34a' : '#2563eb'; ctx.fillRect(B.X(j + 0.7), B.Y(q), B.X(1.6) - B.X(1), B.Y(0) - B.Y(q)); plot.label(ctx, r(q * 100) + '%', B.X(j + 1), B.Y(q) - 6, { size: 12, weight: 800, align: 'center' }); });
        const x0 = 760; plot.label(ctx, `mean = ${vstr(Q.mu)}`, x0, 50, { size: 13, mono: true }); plot.label(ctx, 'C =', x0, 84, { size: 13, weight: 800 }); plot.label(ctx, `[ ${r(Q.C[0][0])}  ${r(Q.C[0][1])} ]`, x0 + 32, 78, { size: 13, mono: true }); plot.label(ctx, `[ ${r(Q.C[1][0])}  ${r(Q.C[1][1])} ]`, x0 + 32, 98, { size: 13, mono: true });
        plot.label(ctx, `λ = ${Q.values.map(r).join(', ')}`, x0, 134, { size: 13, mono: true }); plot.label(ctx, `PC1 = ${vstr(Q.vectors[0])}`, x0, 160, { size: 13, mono: true, color: '#2563eb', weight: 800 }); plot.label(ctx, `PC2 = ${vstr(Q.vectors[1])}`, x0, 184, { size: 13, mono: true, color: '#16a34a', weight: 800 });
        plot.label(ctx, `lost by keeping PC1 only: variance ${r(Q.resid)} = λ₂`, 560, 260, { size: 13 }); plot.label(ctx, 'red lines: projection error onto PC1', 560, 286, { size: 12, color: th.muted });
        calc.textContent = `PC1 explains ${r(Q.ratio[0] * 100)}% of the variance (correlation ≈ ${r(rho)}); arrows are 2√λ long`;
      }
    }
    const row = kit.h('div', { class: 'lp-row' }); ed.appendChild(row);
    row.appendChild(kit.h('span', { class: 'sim-cap' }, 'Matrix'));
    const bs = {};
    Object.entries(W.PRESETS).forEach(([key, P]) => { const b = kit.h('button', { class: 'btn btn-sm' + (key === pre ? ' on' : ''), type: 'button' }, P.name); bs[key] = b; b.addEventListener('click', () => { pre = key; Object.entries(bs).forEach(([j, x]) => x.classList.toggle('on', j === key)); kit.setFrames(build(), true); }); row.appendChild(b); });
    kit.slider(ctrl, 'k (rank kept)', 1, 12, 1, k, v => { k = Math.round(v); kit.setFrames(build(), true); });
    kit.slider(ctrl, 'correlation (PCA data)', 0, 0.98, 0.02, rho, v => { rho = v; kit.setFrames(build(), true); });
    return { frames: build(), render };
  });
})();
