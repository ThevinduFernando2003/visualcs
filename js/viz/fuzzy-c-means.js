/* VisualCS simulation — fuzzy c-means: points drawn as membership pies, the cluster-1 centre built term by term from u² weights, distances to both centres, the membership update, iterations to convergence with the objective J falling, and the effect of the fuzzifier m against a hard k-means split (slider: m), from VCS.fz */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('fuzzy-c-means', function (kit) {
    const F = VCS.fz, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Fuzzy c-means');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#94a3b8';
    const C1 = BLUE, C2 = AMBER;
    let m = 2;
    const X = F.FX, U0 = F.FU0;
    const sx = v => 70 + v * 110, sy = v => 400 - v * 100;
    const r4 = v => Math.round(v * 1e4) / 1e4;
    function grid(ctx, th) { for (let v = 0; v <= 4; v++) { plot.line(ctx, [[sx(v), sy(0)], [sx(v), sy(3.7)]], VCS.rgba(SLATE, 0.25), 1); plot.label(ctx, `${v}`, sx(v), sy(0) + 16, { size: 11, align: 'center', color: th.muted }); } for (let v = 0; v <= 3; v++) { plot.line(ctx, [[sx(0), sy(v)], [sx(4), sy(v)]], VCS.rgba(SLATE, 0.25), 1); plot.label(ctx, `${v}`, sx(0) - 8, sy(v) + 4, { size: 11, align: 'right', color: th.muted }); } }
    function pie(ctx, x, y, u1, r = 16) { const a = -Math.PI / 2, b = a + 2 * Math.PI * u1; ctx.save(); ctx.fillStyle = C1; ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, r, a, b); ctx.closePath(); ctx.fill(); ctx.fillStyle = C2; ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, r, b, a + 2 * Math.PI); ctx.closePath(); ctx.fill(); ctx.restore(); }
    const centre = (ctx, v, c, l, below) => { ctx.save(); ctx.strokeStyle = c; ctx.lineWidth = 3; const x = sx(v[0]), y = sy(v[1]); ctx.beginPath(); ctx.moveTo(x - 10, y - 10); ctx.lineTo(x + 10, y + 10); ctx.moveTo(x + 10, y - 10); ctx.lineTo(x - 10, y + 10); ctx.stroke(); ctx.restore(); plot.label(ctx, `${l} (${v.map(r => r.toFixed(2)).join(', ')})`, below ? x + 30 : x - 14, below ? y + 32 : y - 14, { size: 13, weight: 800, color: c, bg: true, align: below ? 'left' : 'right' }); };
    const points = (ctx, U, th, lab = true) => X.forEach((p, i) => { pie(ctx, sx(p[0]), sy(p[1]), U[0][i]); if (lab) plot.label(ctx, `x${i + 1}`, sx(p[0]) - 20, sy(p[1]) + 26, { size: 12, color: th.muted }); });
    const utab = (ctx, U, th, title, y0 = 60) => { plot.label(ctx, title, 590, y0 - 14, { size: 14, weight: 800, color: th.text }); plot.table(ctx, 590, y0, [['', 'x1', 'x2', 'x3', 'x4'], ['u₁'].concat(U[0].map(v => `${r4(v)}`)), ['u₂'].concat(U[1].map(v => `${r4(v)}`))], { colW: [50, 80, 80, 80, 80], rowH: 32, head: true, size: 13, fill: (r, c) => r && c ? VCS.rgba(r === 1 ? C1 : C2, 0.08 + 0.5 * U[r - 1][c - 1]) : null }); };
    function build() {
      const f = [], tr = F.centreTrace(X, U0[0], 2), V = F.centres(X, U0, 2), h = F.fcm(X, U0, 2), hm = F.fcm(X, U0, m, 50), last = hm[hm.length - 1];
      f.push({ s: 0, kind: 'data', t: 'Four points; initial memberships u₁ = [0.8, 0.9, 0.7, 0.1], u₂ = 1 − u₁ (each column sums to 1)', x: 'Pies show each point’s split between cluster 1 (blue) and 2 (amber).' });
      let sxv = 0, syv = 0, sw = 0;
      X.forEach((p, i) => { sw += tr.w[i]; sxv += tr.w[i] * p[0]; syv += tr.w[i] * p[1]; f.push({ s: 1, kind: 'acc', i, sw: r4(sw), sxv: r4(sxv), syv: r4(syv), t: `x${i + 1} = (${p.join(', ')}): u² = ${U0[0][i]}² = ${tr.w[i]} → Σu² = ${r4(sw)}, Σu²x = ${r4(sxv)}, Σu²y = ${r4(syv)}`, x: 'Weights are memberships raised to m = 2.' }); });
      f.push({ s: 1, kind: 'cen', V, t: `v₁ = (${tr.num[0]}/${tr.s}, ${tr.num[1]}/${tr.s}) = (${V[0].join(', ')}) · v₂ = (${V[1].join(', ')})`, x: 'Weighted means: x4’s weight 0.01 barely moves v₁.' });
      f.push({ s: 2, kind: 'dist', V, t: `distances: x4 → v₁ ${r4(F.dist(X[3], V[0]))}, x4 → v₂ ${r4(F.dist(X[3], V[1]))}`, x: 'd_ij = ‖x_i − v_j‖.' });
      const d1 = F.dist(X[3], V[0]), d2 = F.dist(X[3], V[1]);
      f.push({ s: 3, kind: 'upd', V, U: h[0].U, t: `u₁(x4) = 1 / (1 + (${r4(d1)}/${r4(d2)})²) = ${h[0].U[0][3]} · new u₁ = [${h[0].U[0].join(', ')}]`, x: 'Closer centre gets the larger share; m = 2 squares the distance ratio.' });
      h.forEach((s, k) => f.push({ s: 4, kind: 'iter', k, hist: h, t: `iteration ${k + 1}: J = ${s.J}, max|ΔU| = ${s.delta}${k === h.length - 1 ? ' → converged' : ''}`, x: 'J falls each iteration until the memberships stop changing.' }));
      f.push({ s: 5, kind: 'm', last, it: hm.length, t: `m = ${m}: converged in ${hm.length} iterations; u₁ = [${last.U[0].join(', ')}]; hard k-means would give clusters {x1, x2, x3}, {x4}`, x: 'm → 1 approaches k-means; large m pushes memberships toward 1/c.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme(); grid(ctx, th);
      if (fr.kind === 'data') { points(ctx, U0, th); utab(ctx, U0, th, 'membership matrix U (columns sum to 1)'); head.innerHTML = '<span class="ht-pill">FCM</span><span class="ht-pill b">c = 2</span><span class="ht-pill g">m = 2</span>'; }
      else if (fr.kind === 'acc') {
        points(ctx, U0, th); X.forEach((p, k) => { if (k <= fr.i) plot.circle(ctx, sx(p[0]), sy(p[1]), 22, RED, { lw: k === fr.i ? 3 : 1 }); });
        plot.table(ctx, 590, 60, [['', 'u₁', 'u₁²', 'u₁²x', 'u₁²y']].concat(X.map((p, k) => k <= fr.i ? [`x${k + 1}`, `${U0[0][k]}`, `${r4(U0[0][k] ** 2)}`, `${r4(U0[0][k] ** 2 * p[0])}`, `${r4(U0[0][k] ** 2 * p[1])}`] : [`x${k + 1}`, '', '', '', ''])).concat([['Σ', '', `${fr.sw}`, `${fr.sxv}`, `${fr.syv}`]]), { colW: [50, 70, 80, 80, 80], rowH: 32, head: true, size: 13, fill: (r, c) => r === fr.i + 1 ? VCS.rgba(RED, 0.12) : r === 5 ? VCS.rgba(C1, 0.15) : null });
        head.innerHTML = `<span class="ht-pill">CENTRE v₁</span><span class="ht-pill b">term ${fr.i + 1}/4</span><span class="ht-pill g">Σu² = ${fr.sw}</span>`;
      } else if (fr.kind === 'cen' || fr.kind === 'dist' || fr.kind === 'upd') {
        points(ctx, fr.kind === 'upd' ? fr.U : U0, th); centre(ctx, fr.V[0], C1, 'v₁', true); centre(ctx, fr.V[1], C2, 'v₂');
        if (fr.kind === 'dist') X.forEach(p => fr.V.forEach((v, j) => plot.line(ctx, [[sx(p[0]), sy(p[1])], [sx(v[0]), sy(v[1])]], VCS.rgba(j ? C2 : C1, 0.6), 1.5)));
        if (fr.kind === 'upd') utab(ctx, fr.U, th, 'updated memberships');
        else plot.label(ctx, fr.kind === 'cen' ? 'v_j = Σ u^m x / Σ u^m' : 'd_ij = ‖x_i − v_j‖', 590, 90, { size: 18, weight: 800, mono: true, color: th.text });
        head.innerHTML = `<span class="ht-pill">${fr.kind === 'cen' ? 'CENTRES' : fr.kind === 'dist' ? 'DISTANCES' : 'UPDATE U'}</span><span class="ht-pill b">v₁ (${fr.V[0].map(v => v.toFixed(2)).join(', ')})</span><span class="ht-pill g">v₂ (${fr.V[1].map(v => v.toFixed(2)).join(', ')})</span>`;
      } else if (fr.kind === 'iter') {
        const s = fr.hist[fr.k]; points(ctx, s.U, th);
        fr.hist.slice(0, fr.k + 1).forEach((q, k) => q.V.forEach((v, j) => { if (k) { const pv = fr.hist[k - 1].V[j]; plot.line(ctx, [[sx(pv[0]), sy(pv[1])], [sx(v[0]), sy(v[1])]], j ? C2 : C1, 2); } }));
        centre(ctx, s.V[0], C1, 'v₁', true); centre(ctx, s.V[1], C2, 'v₂');
        const bx = 600, by = 340, bw = 60; plot.label(ctx, 'objective J', bx, 120, { size: 14, weight: 800, color: th.text });
        fr.hist.forEach((q, k) => { const hgt = q.J / 0.4 * 190; ctx.save(); ctx.fillStyle = VCS.rgba(k === fr.k ? PURPLE : SLATE, k <= fr.k ? 0.5 : 0.12); ctx.fillRect(bx + k * (bw + 20), by - hgt, bw, hgt); ctx.restore(); plot.label(ctx, k <= fr.k ? `${q.J}` : '', bx + k * (bw + 20) + bw / 2, by - hgt - 8, { size: 13, weight: 800, align: 'center', color: th.text }); plot.label(ctx, `it ${k + 1}`, bx + k * (bw + 20) + bw / 2, by + 18, { size: 12, align: 'center', color: th.muted }); });
        head.innerHTML = `<span class="ht-pill">ITERATE</span><span class="ht-pill b">it ${fr.k + 1}</span><span class="ht-pill g">J = ${s.J}</span>`;
      } else if (fr.kind === 'm') {
        points(ctx, fr.last.U, th); centre(ctx, fr.last.V[0], C1, 'v₁', true); centre(ctx, fr.last.V[1], C2, 'v₂');
        utab(ctx, fr.last.U, th, `m = ${m} after ${fr.it} iterations`);
        plot.label(ctx, 'hard k-means: u ∈ {0, 1}', 590, 210, { size: 14, weight: 800, color: th.text }); plot.table(ctx, 590, 225, [['', 'x1', 'x2', 'x3', 'x4'], ['k-means', '1', '1', '1', '2']], { colW: [80, 70, 70, 70, 70], rowH: 32, head: true, size: 13 });
        head.innerHTML = `<span class="ht-pill">FUZZIFIER</span><span class="ht-pill b">m = ${m}</span><span class="ht-pill g">${m < 1.5 ? 'near-hard' : m > 3 ? 'very soft' : 'standard'}</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'fuzzifier m', 1.2, 5, 0.1, m, v => { m = Math.round(v * 10) / 10; kit.setFrames(build(), true); }, v => (Math.round(v * 10) / 10).toFixed(1));
    return { frames: build(), render };
  });
})();
