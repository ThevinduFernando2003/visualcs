/* VisualCS simulation — a 2×2 matrix bending the grid: basis images as columns, unit square to parallelogram (det), kernel and image, composition in both orders, and the same map in another basis */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('linear-transformations', function (kit) {
    const L = VCS.lmap, LA = VCS.la, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'The plane before and after a linear map, with basis vectors, the unit square and a letter F');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ed = kit.h('div', { class: 'lp-panel' }); kit.below.appendChild(ed);
    const ctrl = kit.h('div', { class: 'sliders' }); kit.below.appendChild(ctrl);
    let pre = 'shear', morph = 1;
    const ROT90 = [[0, -1], [1, 0]];
    const F = [[0, 0], [0, 2], [1.2, 2], [1.2, 1.6], [0.4, 1.6], [0.4, 1.2], [1, 1.2], [1, 0.8], [0.4, 0.8], [0.4, 0], [0, 0]];
    const f = v => String(L.r3(v)).replace('-', '−'), mstr = M => `[[${M[0].map(f).join(', ')}], [${M[1].map(f).join(', ')}]]`;
    const blend = (M, t) => M.map((r, i) => r.map((x, j) => (1 - t) * (i === j ? 1 : 0) + t * x));
    function build() {
      const M = L.PRESETS[pre].M, a = L.analyse(M), B = L.inBasis(M);
      return [
        { s: 0, ph: 'grid', t: 'The plane, the basis vectors e₁, e₂ and a test shape', x: 'A linear map will move every point, but the origin stays fixed and grid lines stay straight, parallel and evenly spaced.' },
        { s: 1, ph: 'cols', t: `Columns: T(e₁) = (${M.map(r => f(r[0])).join(', ')}), T(e₂) = (${M.map(r => f(r[1])).join(', ')})`, x: 'Where e₁ and e₂ land are the columns of the matrix. Any x = x₁e₁ + x₂e₂ goes to x₁T(e₁) + x₂T(e₂).' },
        { s: 2, ph: 'map', t: `The whole grid moves; unit square → area |det| = ${f(Math.abs(a.det))}${a.det < 0 ? ' (orientation flipped)' : ''}`, x: 'Drag the morph slider to blend from the identity to the map. The letter F shows orientation: a mirror-image F means det < 0.' },
        { s: 3, ph: 'ker', t: a.invertible ? 'Kernel {0}, image ℝ²: invertible' : `Kernel = span(${a.ker[0].map(f).join(', ')}), image = span(${a.img[0].map(f).join(', ')})`, x: a.invertible ? 'Only the origin goes to 0 and every point is reached: rank 2, nullity 0.' : `The red line in the domain is crushed to the origin; everything lands on the green line. rank ${a.rank} + nullity ${a.nullity} = 2.` },
        { s: 4, ph: 'comp', t: 'Composition: order matters', x: 'Left: first the map A, then rotate 90° (R·A). Right: rotate first, then A (A·R). The rightmost matrix acts first.' },
        { s: 5, ph: 'basis', B, t: `In the basis b₁ = (1, 1), b₂ = (−1, 1): [T]_B = ${mstr(B.T)}`, x: 'Same map, different coordinates. P has b₁, b₂ as columns, and P⁻¹AP gives the matrix in the new coordinates. For the reflection it is diagonal.', end: true }
      ];
    }
    function plane(ctx, box, R = 4) { return plot.axes(ctx, box, [-R, R], [-R, R], { xticks: 4, yticks: 4, xfmt: v => String(Math.round(v)), yfmt: v => String(Math.round(v)) }); }
    function arrow(ctx, A, p, q, color, label, w = 3) {
      const x1 = A.X(p[0]), y1 = A.Y(p[1]), x2 = A.X(q[0]), y2 = A.Y(q[1]), ang = Math.atan2(y2 - y1, x2 - x1);
      if (Math.hypot(x2 - x1, y2 - y1) < 3) { plot.circle(ctx, x1, y1, 5, color); if (label) plot.label(ctx, label + ' → 0', x1 + 8, y1 - 8, { size: 12, weight: 800, color }); return; }
      plot.line(ctx, [[x1, y1], [x2 - 9 * Math.cos(ang), y2 - 9 * Math.sin(ang)]], color, w);
      ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x2 - 13 * Math.cos(ang - 0.4), y2 - 13 * Math.sin(ang - 0.4)); ctx.lineTo(x2 - 13 * Math.cos(ang + 0.4), y2 - 13 * Math.sin(ang + 0.4)); ctx.fill();
      if (label) plot.label(ctx, label, x2 + 6, y2 - 6, { size: 13, weight: 800, color, bg: plot.theme().surface });
    }
    function grid(ctx, A, M, color, alpha = 0.35, R = 8) {
      for (let k = -R; k <= R; k++) { const p1 = L.apply(M, [k, -R]), p2 = L.apply(M, [k, R]), q1 = L.apply(M, [-R, k]), q2 = L.apply(M, [R, k]); plot.line(ctx, [[A.X(p1[0]), A.Y(p1[1])], [A.X(p2[0]), A.Y(p2[1])]], VCS.rgba(color, k ? alpha : 0.9), k ? 1 : 2); plot.line(ctx, [[A.X(q1[0]), A.Y(q1[1])], [A.X(q2[0]), A.Y(q2[1])]], VCS.rgba(color, k ? alpha : 0.9), k ? 1 : 2); }
    }
    function shape(ctx, A, M, color) {
      const sq = [[0, 0], [1, 0], [1, 1], [0, 1]].map(p => L.apply(M, p)); ctx.fillStyle = VCS.rgba('#f59e0b', 0.3); ctx.beginPath(); sq.forEach((p, k) => (k ? ctx.lineTo(A.X(p[0]), A.Y(p[1])) : ctx.moveTo(A.X(p[0]), A.Y(p[1])))); ctx.closePath(); ctx.fill();
      plot.line(ctx, F.map(p => L.apply(M, p)).map(p => [A.X(p[0]), A.Y(p[1])]), color, 3);
    }
    function clip(ctx, b, fn) { ctx.save(); ctx.beginPath(); ctx.rect(b.x, b.y, b.w, b.h); ctx.clip(); fn(); ctx.restore(); }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, M = L.PRESETS[pre].M, a = L.analyse(M), th = plot.theme(), I2 = [[1, 0], [0, 1]];
      head.innerHTML = `<span class="ht-pill">${L.PRESETS[pre].name}</span><span class="ht-pill b">det ${f(a.det)}</span><span class="ht-pill ${a.invertible ? 'g' : 'r'}">rank ${a.rank}${a.invertible ? ', invertible' : ', singular'}</span>`;
      const b1 = { x: 40, y: 15, w: 370, h: 370 }, b2 = { x: 560, y: 15, w: 370, h: 370 };
      const matText = (x, y, Mx, title) => { plot.label(ctx, title, x, y, { size: 13, weight: 800 }); plot.label(ctx, `[ ${f(Mx[0][0])}   ${f(Mx[0][1])} ]`, x, y + 28, { size: 18, mono: true }); plot.label(ctx, `[ ${f(Mx[1][0])}   ${f(Mx[1][1])} ]`, x, y + 54, { size: 18, mono: true }); };
      if (fr.ph === 'grid' || fr.ph === 'cols' || fr.ph === 'map') {
        const T = fr.ph === 'map' ? blend(M, morph) : I2, A = plane(ctx, b1);
        clip(ctx, b1, () => { if (fr.ph === 'map') grid(ctx, A, I2, '#94a3b8', 0.15); grid(ctx, A, T, '#2563eb', fr.ph === 'map' ? 0.35 : 0.2); shape(ctx, A, T, '#7c3aed'); arrow(ctx, A, [0, 0], L.apply(T, [1, 0]), '#16a34a', fr.ph === 'map' ? 'T(e₁)' : 'e₁'); arrow(ctx, A, [0, 0], L.apply(T, [0, 1]), '#dc2626', fr.ph === 'map' ? 'T(e₂)' : 'e₂'); if (fr.ph === 'cols') { arrow(ctx, A, [0, 0], L.apply(M, [1, 0]), VCS.rgba('#16a34a', 0.6), 'T(e₁)', 5); arrow(ctx, A, [0, 0], L.apply(M, [0, 1]), VCS.rgba('#dc2626', 0.6), 'T(e₂)', 5); } });
        matText(480, 50, M, 'A = [ T(e₁)  T(e₂) ]');
        plot.label(ctx, `T(e₁) = (${M[0][0] === M[0][0] ? f(M[0][0]) : ''}, ${f(M[1][0])})`, 480, 150, { size: 15, weight: 800, color: '#16a34a' });
        plot.label(ctx, `T(e₂) = (${f(M[0][1])}, ${f(M[1][1])})`, 480, 178, { size: 15, weight: 800, color: '#dc2626' });
        if (fr.ph === 'map') { const T2 = blend(M, morph), d = T2[0][0] * T2[1][1] - T2[0][1] * T2[1][0]; plot.label(ctx, `morph ${Math.round(morph * 100)}%: det = ${f(d)}`, 480, 230, { size: 15, weight: 800, color: '#b45309' }); plot.label(ctx, 'orange square = image of the unit square', 480, 256, { size: 12, color: th.muted }); plot.label(ctx, `area = |ad − bc| = |${f(M[0][0])}·${f(M[1][1])} − ${f(M[0][1])}·${f(M[1][0])}| = ${f(Math.abs(a.det))}`, 480, 290, { size: 14, mono: true }); }
        calc.textContent = `A·(x, y) = x·(${f(M[0][0])}, ${f(M[1][0])}) + y·(${f(M[0][1])}, ${f(M[1][1])});  e.g. A·(1, 2) = (${L.apply(M, [1, 2]).map(f).join(', ')})`;
        return;
      }
      if (fr.ph === 'ker') {
        const A = plane(ctx, b1), Bx = plane(ctx, b2);
        plot.label(ctx, 'domain', b1.x + 6, b1.y + 16, { size: 12, weight: 800, color: th.muted }); plot.label(ctx, 'codomain', b2.x + 6, b2.y + 16, { size: 12, weight: 800, color: th.muted });
        clip(ctx, b1, () => { grid(ctx, A, I2, '#94a3b8', 0.15); if (!a.invertible) { const k = a.ker[0]; plot.line(ctx, [[A.X(-8 * k[0]), A.Y(-8 * k[1])], [A.X(8 * k[0]), A.Y(8 * k[1])]], '#dc2626', 5); [-2, -1, 1, 2].forEach(t => plot.circle(ctx, A.X(t * k[0]), A.Y(t * k[1]), 5, '#dc2626')); } else plot.circle(ctx, A.X(0), A.Y(0), 7, '#dc2626'); shape(ctx, A, I2, '#7c3aed'); });
        clip(ctx, b2, () => { if (a.invertible) { ctx.fillStyle = VCS.rgba('#16a34a', 0.08); ctx.fillRect(b2.x, b2.y, b2.w, b2.h); } else { const g = a.img[0]; plot.line(ctx, [[Bx.X(-8 * g[0]), Bx.Y(-8 * g[1])], [Bx.X(8 * g[0]), Bx.Y(8 * g[1])]], '#16a34a', 6); } grid(ctx, Bx, M, '#2563eb', 0.25); shape(ctx, Bx, M, '#7c3aed'); plot.circle(ctx, Bx.X(0), Bx.Y(0), 6, '#dc2626'); });
        arrow(ctx, { X: x => x, Y: y => y }, [420, 200], [550, 200], th.muted, 'T');
        calc.textContent = a.invertible ? `ker A = {0}, im A = ℝ²: rank 2 + nullity 0 = 2` : `ker A = span(${a.ker[0].map(f).join(', ')}) (red, sent to 0), im A = span(${a.img[0].map(f).join(', ')}) (green): rank ${a.rank} + nullity ${a.nullity} = 2`;
        return;
      }
      if (fr.ph === 'comp') {
        const RA = LA.mm(ROT90, M), AR = LA.mm(M, ROT90), A1 = plane(ctx, b1), A2 = plane(ctx, b2);
        clip(ctx, b1, () => { grid(ctx, A1, RA, '#2563eb', 0.25); shape(ctx, A1, RA, '#7c3aed'); });
        clip(ctx, b2, () => { grid(ctx, A2, AR, '#ea580c', 0.25); shape(ctx, A2, AR, '#7c3aed'); });
        plot.label(ctx, `R·A = ${mstr(RA)}`, b1.x + 6, b1.y + 18, { size: 13, weight: 800, mono: true, bg: th.surface });
        plot.label(ctx, `A·R = ${mstr(AR)}`, b2.x + 6, b2.y + 18, { size: 13, weight: 800, mono: true, bg: th.surface });
        const same = RA.every((r, i) => r.every((x, j) => Math.abs(x - AR[i][j]) < 1e-9));
        calc.textContent = `R = rotate 90° = [[0, −1], [1, 0]].  R·A ${same ? '=' : '≠'} A·R${same ? ' — these two happen to commute' : ' — the order of transformations changes the result'};  det(RA) = det R · det A = ${f(a.det)}`;
        return;
      }
      if (fr.ph === 'basis') {
        const A = plane(ctx, b1), P = fr.B.P, A2 = plane(ctx, b2);
        clip(ctx, b1, () => { grid(ctx, A, I2, '#94a3b8', 0.15); grid(ctx, A, P, '#16a34a', 0.25, 6); arrow(ctx, A, [0, 0], [1, 1], '#16a34a', 'b₁'); arrow(ctx, A, [0, 0], [-1, 1], '#0d9488', 'b₂'); arrow(ctx, A, [0, 0], L.apply(M, [1, 1]), VCS.rgba('#16a34a', 0.5), 'T(b₁)', 5); arrow(ctx, A, [0, 0], L.apply(M, [-1, 1]), VCS.rgba('#0d9488', 0.5), 'T(b₂)', 5); });
        clip(ctx, b2, () => { grid(ctx, A2, fr.B.T, '#16a34a', 0.25); shape(ctx, A2, fr.B.T, '#7c3aed'); });
        plot.label(ctx, 'standard picture with the new basis', b1.x + 6, b1.y + 16, { size: 12, weight: 800, color: th.muted, bg: th.surface }); plot.label(ctx, 'the map in b-coordinates: P⁻¹AP', b2.x + 6, b2.y + 16, { size: 12, weight: 800, color: th.muted, bg: th.surface });
        calc.textContent = `P = [[1, −1], [1, 1]],  P⁻¹AP = ${mstr(fr.B.T)};  det ${f(fr.B.T[0][0] * fr.B.T[1][1] - fr.B.T[0][1] * fr.B.T[1][0])} = det A, trace ${f(fr.B.T[0][0] + fr.B.T[1][1])} = trace A`;
      }
    }
    const row = kit.h('div', { class: 'lp-row' }); ed.appendChild(row);
    row.appendChild(kit.h('span', { class: 'sim-cap' }, 'Map'));
    const bs = {};
    Object.entries(L.PRESETS).forEach(([k, P]) => { const b = kit.h('button', { class: 'btn btn-sm' + (k === pre ? ' on' : ''), type: 'button' }, P.name); bs[k] = b; b.addEventListener('click', () => { pre = k; Object.entries(bs).forEach(([j, x]) => x.classList.toggle('on', j === k)); kit.setFrames(build(), true); }); row.appendChild(b); });
    kit.slider(ctrl, 'morph identity → map', 0, 1, 0.05, morph, v => { morph = v; kit.setFrames(build(), true); });
    return { frames: build(), render };
  });
})();
