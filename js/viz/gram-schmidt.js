/* VisualCS simulation — Gram–Schmidt in 3-D: subtract projections step by step to get an orthonormal basis and A = QR; then least squares as projection with orthogonal residuals */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('gram-schmidt', function (kit) {
    const W = VCS.gs, LA = VCS.la, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Three vectors in 3-D with their projections removed step by step to form an orthonormal basis');
    const side = kit.h('div', { class: 'gt-side', style: 'overflow-x:auto' }); kit.stage.appendChild(side);
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ed = kit.h('div', { class: 'lp-panel' }); kit.below.appendChild(ed);
    const ctrl = kit.h('div', { class: 'sliders' }); kit.below.appendChild(ctrl);
    let set = 'indep', view = 35, y3 = 6;
    const r = v => String(Math.round(v * 1000) / 1000).replace('-', '−'), vstr = v => '(' + v.map(r).join(', ') + ')';
    const COL = ['#2563eb', '#dc2626', '#16a34a'];
    function build() {
      const G = LA.gramSchmidt(W.SETS[set].vs), dep = G.log[2].dependent;
      return [
        { s: 0, ph: 'v', t: 'Three vectors v₁, v₂, v₃', x: 'They are not perpendicular. Goal: an orthonormal basis with the same nested spans: span{e₁} = span{v₁}, span{e₁, e₂} = span{v₁, v₂}, …' },
        { s: 1, ph: 'u1', t: `u₁ = v₁ = ${vstr(G.u[0])}`, x: 'The first direction is kept as it is; e₁ is its unit vector.' },
        { s: 2, ph: 'u2', t: `u₂ = v₂ − proj_{u₁} v₂ = ${vstr(G.u[1])}`, x: `v₂’s shadow on u₁ is ${r(G.log[1].pr[0].c)}·u₁ (dashed). What remains stands at right angles to u₁.` },
        { s: 3, ph: 'u3', t: dep ? 'u₃ = 0: v₃ was in span{v₁, v₂}' : `u₃ = v₃ − proj_{u₁} v₃ − proj_{u₂} v₃ = ${vstr(G.u[2])}`, x: dep ? 'Removing both shadows leaves nothing: the three vectors only span a plane, so the basis has two vectors.' : 'Remove v₃’s shadows on u₁ and u₂; the rest is perpendicular to both.' },
        { s: 4, ph: 'qr', t: 'Normalise: Q = [e₁ e₂ e₃], R = QᵀA', x: 'Dividing by lengths gives unit vectors. The projection coefficients fill the upper-triangular R so that A = QR.' },
        { s: 5, ph: 'ls', t: 'Least squares = projection onto the column space', x: 'Drag the slider to move the point at x = 5. The fitted values are the projection of y onto span{1, x}; the residuals are orthogonal to both columns.', end: true }
      ];
    }
    function proj3(m) { const th = view * Math.PI / 180, ph = 0.42, cx = 250, cy = 280, sc = Math.min(170, 190 / m); return p => { const x1 = p[0] * Math.cos(th) - p[1] * Math.sin(th), y1 = p[0] * Math.sin(th) + p[1] * Math.cos(th); return [cx + sc * x1, cy - sc * (p[2] * Math.cos(ph) + y1 * Math.sin(ph))]; }; }
    function arrow3(ctx, P, a, b, color, label, w = 3, dash) {
      const [x1, y1] = P(a), [x2, y2] = P(b), ang = Math.atan2(y2 - y1, x2 - x1);
      if (Math.hypot(x2 - x1, y2 - y1) < 3) return;
      plot.line(ctx, [[x1, y1], [x2 - 9 * Math.cos(ang), y2 - 9 * Math.sin(ang)]], color, w, dash);
      ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x2 - 12 * Math.cos(ang - 0.4), y2 - 12 * Math.sin(ang - 0.4)); ctx.lineTo(x2 - 12 * Math.cos(ang + 0.4), y2 - 12 * Math.sin(ang + 0.4)); ctx.fill();
      if (label) plot.label(ctx, label, x2 + 6, y2 - 6, { size: 13, weight: 800, color, bg: plot.theme().surface });
    }
    function axes3(ctx, P) { const th = plot.theme(); [[[1.4, 0, 0], 'x'], [[0, 1.4, 0], 'y'], [[0, 0, 1.4], 'z']].map(([e, n]) => [e.map(x => x * 1.2), n]).forEach(([e, n]) => { plot.line(ctx, [P([0, 0, 0]), P(e)], VCS.rgba('#94a3b8', 0.8), 1.5, [3, 4]); const q = P(e); plot.label(ctx, n, q[0] + 4, q[1], { size: 12, color: th.muted }); }); }
    function rightAngle(ctx, P, o, a, b) { const s = 0.18, na = LA.norm(a), nb = LA.norm(b); if (na < 1e-9 || nb < 1e-9) return; const ua = a.map(x => x / na * s), ub = b.map(x => x / nb * s); const p1 = o.map((x, i) => x + ua[i]), p2 = o.map((x, i) => x + ua[i] + ub[i]), p3 = o.map((x, i) => x + ub[i]); plot.line(ctx, [P(p1), P(p2), P(p3)], '#7c3aed', 1.5); }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, vs = W.SETS[set].vs, G = LA.gramSchmidt(vs), th = plot.theme();
      head.innerHTML = `<span class="ht-pill">${W.SETS[set].name}</span><span class="ht-pill ${G.u.length === 3 ? 'g' : 'r'}">${G.u.length} orthonormal vectors</span>`;
      side.innerHTML = ''; calc.textContent = '';
      if (fr.ph === 'ls') {
        const pts = W.POINTS.map((p, k) => (k === 4 ? [5, y3] : p)), L = W.leastSquares(pts), A = plot.axes(ctx, { x: 60, y: 20, w: 460, h: 330 }, [0, 6], [0, 9], { xlabel: 'x (load)', ylabel: 'y', xticks: 6, yticks: 9, xfmt: v => String(Math.round(v)), yfmt: v => String(Math.round(v)) });
        plot.line(ctx, [[A.X(0), A.Y(L.cn[0])], [A.X(6), A.Y(L.cn[0] + 6 * L.cn[1])]], '#2563eb', 3);
        pts.forEach(([x, y], k) => { plot.line(ctx, [[A.X(x), A.Y(y)], [A.X(x), A.Y(L.fit[k])]], '#dc2626', 2, [4, 3]); plot.circle(ctx, A.X(x), A.Y(y), 6, k === 4 ? '#ea580c' : '#0f172a'); plot.circle(ctx, A.X(x), A.Y(L.fit[k]), 4, '#2563eb'); });
        plot.label(ctx, `ŷ = ${r(L.cn[0])} + ${r(L.cn[1])}x`, A.X(0.3), A.Y(8.4), { size: 15, weight: 800, color: '#2563eb', bg: th.surface });
        const x0 = 570; plot.label(ctx, 'Normal equations  AᵀA c = Aᵀy', x0, 40, { size: 14, weight: 800 });
        plot.label(ctx, `[ ${L.ATA[0].join('   ')} ] c = ${r(L.ATy[0])}`, x0, 74, { size: 15, mono: true }); plot.label(ctx, `[ ${L.ATA[1].join('   ')} ]     ${r(L.ATy[1])}`, x0, 98, { size: 15, mono: true });
        plot.label(ctx, `c₀ = ${LA.str(L.c[0])},  c₁ = ${LA.str(L.c[1])}`, x0, 136, { size: 15, mono: true, weight: 800, color: '#2563eb' });
        plot.label(ctx, `residual e = y − ŷ = ${vstr(L.res)}`, x0, 180, { size: 13, mono: true, color: '#dc2626' });
        plot.label(ctx, `e · (1,1,1,1,1) = ${r(L.orth[0])}`, x0, 210, { size: 13, mono: true }); plot.label(ctx, `e · (1,2,3,4,5) = ${r(L.orth[1])}`, x0, 234, { size: 13, mono: true });
        plot.label(ctx, '→ residual ⊥ column space', x0, 262, { size: 13, weight: 800, color: '#16a34a' });
        plot.label(ctx, `sum of squared residuals = ${r(L.sse)}`, x0, 300, { size: 13, mono: true });
        calc.textContent = `ŷ = A c is the projection of y onto span{(1,…,1), (1,…,5)}; no other line has a smaller sum of squared residuals (${r(L.sse)})`;
        return;
      }
      const P = proj3(Math.max(1.2, ...vs.flat().map(Math.abs))); axes3(ctx, P); const O = [0, 0, 0];
      const showV = fr.ph !== 'qr';
      if (showV) vs.forEach((v, k) => arrow3(ctx, P, O, v, VCS.rgba(COL[k], fr.ph === 'v' ? 1 : 0.35), `v${'₁₂₃'[k]}`, fr.ph === 'v' ? 3.5 : 2));
      if (fr.ph === 'u1' || fr.ph === 'u2' || fr.ph === 'u3') arrow3(ctx, P, O, G.u[0], COL[0], 'u₁', 4);
      if (fr.ph === 'u2' || fr.ph === 'u3') { const l = G.log[1]; if (fr.ph === 'u2') { arrow3(ctx, P, O, l.pr[0].proj, '#7c3aed', 'proj', 3, [6, 4]); plot.line(ctx, [P(l.pr[0].proj), P(vs[1])], '#7c3aed', 1.5, [3, 3]); rightAngle(ctx, P, l.pr[0].proj, G.u[0].map(x => -x), l.w); } arrow3(ctx, P, O, G.u[1], COL[1], 'u₂', 4); }
      if (fr.ph === 'u3') { const l = G.log[2]; let acc = [0, 0, 0]; l.pr.forEach((p, k) => { const nx = acc.map((x, j) => x + p.proj[j]); arrow3(ctx, P, acc, nx, '#7c3aed', `proj${k ? '₂' : '₁'}`, 2.5, [6, 4]); acc = nx; }); plot.line(ctx, [P(acc), P(vs[2])], '#7c3aed', 1.5, [3, 3]); if (!l.dependent) arrow3(ctx, P, O, l.w, COL[2], 'u₃', 4); else plot.label(ctx, 'u₃ = 0', P(vs[2])[0] + 10, P(vs[2])[1] + 18, { size: 14, weight: 800, color: '#dc2626' }); }
      if (fr.ph === 'qr') G.e.forEach((e, k) => { arrow3(ctx, P, O, e, COL[k], `e${'₁₂₃'[k]}`, 4); for (let j = 0; j < k; j++) rightAngle(ctx, P, O, G.e[j], e); });
      // right-hand panel text
      const x0 = 520; let y = 50;
      const line = (t, o = {}) => { plot.label(ctx, t, x0, y, Object.assign({ size: 14, mono: true }, o)); y += o.gap || 26; };
      if (fr.ph === 'v') vs.forEach((v, k) => line(`v${'₁₂₃'[k]} = ${vstr(v)}`, { color: COL[k], weight: 800 }));
      if (fr.ph === 'v') { y += 10; line(`v₁·v₂ = ${r(LA.dot(vs[0], vs[1]))}, v₁·v₃ = ${r(LA.dot(vs[0], vs[2]))}, v₂·v₃ = ${r(LA.dot(vs[1], vs[2]))}`, { size: 13 }); line('not all zero → not orthogonal', { size: 13, color: th.muted }); }
      if (fr.ph === 'u1') { line(`u₁ = v₁ = ${vstr(G.u[0])}`, { color: COL[0], weight: 800 }); line(`‖u₁‖ = ${r(LA.norm(G.u[0]))}`); line(`e₁ = u₁/‖u₁‖ = ${vstr(G.e[0])}`); }
      if (fr.ph === 'u2') { const l = G.log[1]; line(`coefficient = v₂·u₁ / u₁·u₁ = ${r(LA.dot(vs[1], G.u[0]))}/${r(LA.dot(G.u[0], G.u[0]))} = ${r(l.pr[0].c)}`, { size: 13 }); line(`proj = ${vstr(l.pr[0].proj)}`, { color: '#7c3aed' }); line(`u₂ = v₂ − proj = ${vstr(G.u[1])}`, { color: COL[1], weight: 800 }); line(`check u₂·u₁ = ${r(LA.dot(G.u[1], G.u[0]))}`, { color: '#16a34a', weight: 800 }); }
      if (fr.ph === 'u3') { const l = G.log[2]; l.pr.forEach((p, k) => line(`proj on u${'₁₂'[k]}: ${r(p.c)}·u${'₁₂'[k]} = ${vstr(p.proj)}`, { size: 13, color: '#7c3aed' })); line(`u₃ = ${vstr(l.w)}`, { color: COL[2], weight: 800 }); if (!l.dependent) line(`u₃·u₁ = ${r(LA.dot(l.w, G.u[0]))},  u₃·u₂ = ${r(LA.dot(l.w, G.u[1]))}`, { color: '#16a34a', weight: 800, size: 13 }); else line('dependent → dropped', { color: '#dc2626', weight: 800 }); }
      if (fr.ph === 'qr') {
        const Q = vs[0].map((_, i) => G.e.map(e => e[i]));
        side.innerHTML = `<table class="data"><thead><tr><th>Q (columns eₖ)</th><th></th><th>R = QᵀA</th></tr></thead><tbody><tr><td>${Q.map(row => row.map(r).join('&nbsp;&nbsp;')).join('<br>')}</td><td>×</td><td>${G.R.map(row => row.map(r).join('&nbsp;&nbsp;')).join('<br>')}</td></tr></tbody></table>`;
        G.e.forEach((e, k) => line(`e${'₁₂₃'[k]} = ${vstr(e)}`, { color: COL[k], weight: 800 }));
        y += 8; line(`QᵀQ = I: e·e = 1, eᵢ·eⱼ = 0`, { size: 13, color: '#16a34a', weight: 800 });
        const QR = LA.mm(Q, G.R); line(`Q·R reproduces A: col 3 = ${vstr(QR.map(row => row[2]))}`, { size: 13 });
        calc.textContent = `R = QᵀA is upper triangular because e_k is orthogonal to v₁ … v_{k−1}`;
      } else calc.textContent = 'orthogonality checks use the dot product; drag “view angle” to turn the picture';
    }
    const row = kit.h('div', { class: 'lp-row' }); ed.appendChild(row);
    row.appendChild(kit.h('span', { class: 'sim-cap' }, 'Vectors'));
    const bs = {};
    Object.entries(W.SETS).forEach(([k, S]) => { const b = kit.h('button', { class: 'btn btn-sm' + (k === set ? ' on' : ''), type: 'button' }, S.name.split(':')[0]); bs[k] = b; b.addEventListener('click', () => { set = k; Object.entries(bs).forEach(([j, x]) => x.classList.toggle('on', j === k)); kit.setFrames(build(), true); }); row.appendChild(b); });
    kit.slider(ctrl, 'view angle (°)', -80, 80, 5, view, v => { view = v; kit.setFrames(build(), true); });
    kit.slider(ctrl, 'y at x = 5 (least squares)', 0, 9, 0.5, y3, v => { y3 = v; kit.setFrames(build(), true); });
    return { frames: build(), render };
  });
})();
