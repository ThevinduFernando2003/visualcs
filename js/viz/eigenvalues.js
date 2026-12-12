/* VisualCS simulation — unit vectors and their images reveal eigen-directions; characteristic polynomial, eigenvectors, diagonalisation, power iteration, and Markov / quadratic-form / matrix-power applications */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('eigenvalues', function (kit) {
    const E = VCS.eig, LA = VCS.la, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Unit vectors and their images under the matrix, with eigen-directions highlighted');
    const side = kit.h('div', { class: 'gt-side', style: 'overflow-x:auto' }); kit.stage.appendChild(side);
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ed = kit.h('div', { class: 'lp-panel' }); kit.below.appendChild(ed);
    const ctrl = kit.h('div', { class: 'sliders' }); kit.below.appendChild(ctrl);
    let pre = 'gen', ang = 20;
    const r = v => String(Math.round(v * 1000) / 1000).replace('-', '−'), vstr = v => '(' + v.map(r).join(', ') + ')';
    const lam = l => (typeof l === 'object' ? `${r(l.re)} ${l.im < 0 ? '−' : '+'} ${r(Math.abs(l.im))}i` : r(l));
    function build() {
      const M = E.PRESETS[pre].M, e = E.eig2(M);
      const app = pre === 'markov' ? 'Markov chain → steady state' : pre === 'sym' ? 'Quadratic form xᵀAx = 1 → principal axes' : 'Powers Aᵏ';
      return [
        { s: 0, ph: 'ring', t: 'Most vectors turn; eigenvectors only stretch', x: 'Grey: unit vectors x. Blue: their images Ax. Where an image lies on the same line as x, x is an eigenvector. Move the angle slider to test one vector (orange).' },
        { s: 1, ph: 'poly', t: `det(λI − A) = λ² − ${r(e.tr)}λ + ${r(e.det)}  →  λ = ${e.values.map(lam).join(', ')}`, x: e.complex ? 'The parabola never meets the axis: the discriminant is negative, so the eigenvalues are complex and no real direction is preserved.' : 'Eigenvalues are where the characteristic polynomial crosses zero. Their sum is the trace and their product is the determinant.' },
        { s: 2, ph: 'vecs', t: e.complex ? 'No real eigenvectors' : e.vectors.map(v => `λ = ${r(v.l)}: v = ${vstr(v.v)}`).join(';  '), x: e.complex ? 'Every real direction is rotated.' : 'Each eigenvector solves (A − λI)v = 0. Along it, A acts as multiplication by λ.' },
        { s: 3, ph: 'diag', t: e.complex ? 'Diagonalisable only over ℂ' : e.diagonalisable ? 'A = P D P⁻¹' : 'Not diagonalisable: geometric < algebraic multiplicity', x: e.diagonalisable === true ? 'P holds the eigenvectors as columns, D the eigenvalues. In eigen-coordinates the map is pure scaling.' : e.complex ? 'Complex eigenvectors exist; over the reals the best form is a rotation-scaling block.' : 'λ = 1 is a double root but its eigenspace is only a line — there is no eigenbasis (see Jordan form).' },
        { s: 4, ph: 'power', t: 'Power iteration: x ← Ax / ‖Ax‖', x: 'Repeated multiplication amplifies the component along the eigenvector with the largest |λ|. The Rayleigh quotient xᵀAx converges to λ₁ at the rate |λ₂/λ₁|.' },
        { s: 5, ph: 'app', t: app, x: pre === 'markov' ? 'Start with all bikes at Harbour. Each day p ← Mp. The λ = 1 eigenvector is the steady state; the λ = 0.7 part dies away.' : pre === 'sym' ? 'For a symmetric matrix the eigenvectors are perpendicular: they are the axes of the ellipse xᵀAx = 1, with semi-axes 1/√λ.' : 'Aᵏ shows the long-run behaviour: growth along the dominant eigenvector, polynomial growth for a defective matrix, endless rotation for complex eigenvalues.', end: true }
      ];
    }
    function arrow(ctx, A, p, q, color, label, w = 2.5, dash) {
      const x1 = A.X(p[0]), y1 = A.Y(p[1]), x2 = A.X(q[0]), y2 = A.Y(q[1]), a = Math.atan2(y2 - y1, x2 - x1);
      if (Math.hypot(x2 - x1, y2 - y1) < 3) return;
      plot.line(ctx, [[x1, y1], [x2 - 7 * Math.cos(a), y2 - 7 * Math.sin(a)]], color, w, dash);
      ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x2 - 10 * Math.cos(a - 0.4), y2 - 10 * Math.sin(a - 0.4)); ctx.lineTo(x2 - 10 * Math.cos(a + 0.4), y2 - 10 * Math.sin(a + 0.4)); ctx.fill();
      if (label) plot.label(ctx, label, x2 + 6, y2 - 6, { size: 12, weight: 800, color, bg: plot.theme().surface });
    }
    const plane = (ctx, R) => plot.axes(ctx, { x: 40, y: 15, w: 370, h: 370 }, [-R, R], [-R, R], { xticks: 4, yticks: 4, xfmt: v => r(v), yfmt: v => r(v) });
    function eigLines(ctx, A, e, R) { if (e.complex) return; e.vectors.forEach(({ v }, k) => plot.line(ctx, [[A.X(-R * 1.5 * v[0]), A.Y(-R * 1.5 * v[1])], [A.X(R * 1.5 * v[0]), A.Y(R * 1.5 * v[1])]], VCS.rgba(k ? '#16a34a' : '#7c3aed', 0.5), 2, [6, 5])); }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, M = E.PRESETS[pre].M, e = E.eig2(M), th = plot.theme();
      head.innerHTML = `<span class="ht-pill">${E.PRESETS[pre].name}</span><span class="ht-pill b">λ = ${e.values.map(lam).join(', ')}</span><span class="ht-pill ${e.diagonalisable === true ? 'g' : 'r'}">${e.diagonalisable === true ? 'diagonalisable' : e.complex ? 'complex' : 'defective'}</span>`;
      side.innerHTML = ''; calc.textContent = '';
      const R = Math.max(2, Math.ceil(Math.max(...[[1, 0], [0, 1], [0.7, 0.7], [-0.7, 0.7]].map(x => Math.hypot(...LA.mv(M, x)))) * 1.1));
      const x0 = 470;
      if (fr.ph === 'ring' || fr.ph === 'vecs') {
        const A = plane(ctx, R);
        ctx.save(); ctx.beginPath(); ctx.rect(40, 15, 370, 370); ctx.clip();
        eigLines(ctx, A, e, R);
        if (fr.ph === 'ring') {
          for (let k = 0; k < 24; k++) { const t = k / 24 * 2 * Math.PI, x = [Math.cos(t), Math.sin(t)], y = LA.mv(M, x); plot.line(ctx, [[A.X(x[0]), A.Y(x[1])], [A.X(y[0]), A.Y(y[1])]], VCS.rgba('#94a3b8', 0.4), 1); plot.circle(ctx, A.X(x[0]), A.Y(x[1]), 2.5, '#94a3b8'); plot.circle(ctx, A.X(y[0]), A.Y(y[1]), 3, '#2563eb'); }
          const t = ang * Math.PI / 180, x = [Math.cos(t), Math.sin(t)], y = LA.mv(M, x); arrow(ctx, A, [0, 0], x, '#ea580c', 'x', 3); arrow(ctx, A, [0, 0], y, '#2563eb', 'Ax', 3);
          const cross = x[0] * y[1] - x[1] * y[0], para = Math.abs(cross) < 0.03;
          ctx.restore();
          plot.label(ctx, `x = ${vstr(x)}`, x0, 60, { size: 15, mono: true, color: '#ea580c', weight: 800 });
          plot.label(ctx, `Ax = ${vstr(y)}`, x0, 90, { size: 15, mono: true, color: '#2563eb', weight: 800 });
          plot.label(ctx, `angle between x and Ax: ${r(Math.atan2(cross, LA.dot(x, y)) * 180 / Math.PI)}°`, x0, 124, { size: 14 });
          plot.label(ctx, para ? `x is (nearly) an eigenvector: Ax ≈ ${r(LA.dot(x, y))}·x` : 'x is turned — not an eigenvector', x0, 156, { size: 15, weight: 800, color: para ? '#16a34a' : th.muted });
          if (!e.complex) plot.label(ctx, `eigen-directions at ${e.vectors.map(v => r(((Math.atan2(v.v[1], v.v[0]) * 180 / Math.PI) + 360) % 180) + '°').join(' and ')} (dashed)`, x0, 196, { size: 13, color: th.muted });
          calc.textContent = 'try angles along the dashed lines: there Ax points the same (or exactly opposite) way as x';
        } else {
          e.vectors.forEach(({ l, v }, k) => { const c = k ? '#16a34a' : '#7c3aed'; arrow(ctx, A, [0, 0], v.map(x => x * l), VCS.rgba(c, 0.45), `Av = ${r(l)}v`, 7); arrow(ctx, A, [0, 0], v, c, `v${k + 1}`, 3); });
          ctx.restore();
          let y = 50; e.vectors.forEach(({ l, v }, k) => { const B = [[M[0][0] - l, M[0][1]], [M[1][0], M[1][1] - l]].map(row => row.map(x => E.r6(x))); plot.label(ctx, `λ${k + 1} = ${r(l)}:  A − λI = [[${B[0].map(r).join(', ')}], [${B[1].map(r).join(', ')}]]`, x0, y, { size: 14, mono: true, color: k ? '#16a34a' : '#7c3aed', weight: 800 }); plot.label(ctx, `null space → v = ${vstr(v)};  Av = ${vstr(LA.mv(M, v))} = ${r(l)}·v`, x0, y + 24, { size: 13, mono: true }); y += 70; });
          if (e.complex) plot.label(ctx, 'complex eigenvalues ±i: A turns every real vector by 90°', x0, 60, { size: 14, weight: 800, color: '#dc2626' });
          if (!e.complex && !e.diagonalisable) plot.label(ctx, 'only one independent eigenvector', x0, y, { size: 14, weight: 800, color: '#dc2626' });
        }
        return;
      }
      if (fr.ph === 'poly') {
        const lo = e.complex ? -3 : Math.min(...e.values) - 2, hi = e.complex ? 3 : Math.max(...e.values) + 2, p = l => l * l - e.tr * l + e.det;
        const ys = []; for (let k = 0; k <= 100; k++) ys.push(p(lo + (hi - lo) * k / 100));
        const A = plot.axes(ctx, { x: 60, y: 20, w: 520, h: 330 }, [lo, hi], [Math.min(-1, ...ys), Math.max(1, ...ys)], { xlabel: 'λ', ylabel: 'p(λ)', xticks: Math.min(10, Math.round(hi - lo)), yticks: 5, xfmt: v => r(v), yfmt: v => r(v) });
        plot.line(ctx, [[A.X(lo), A.Y(0)], [A.X(hi), A.Y(0)]], th.muted, 1);
        plot.line(ctx, ys.map((y, k) => [A.X(lo + (hi - lo) * k / 100), A.Y(y)]), '#2563eb', 3);
        if (!e.complex) e.values.forEach(l => { plot.circle(ctx, A.X(l), A.Y(0), 7, '#dc2626'); plot.label(ctx, `λ = ${r(l)}`, A.X(l), A.Y(0) - 14, { size: 13, weight: 800, align: 'center', color: '#dc2626', bg: th.surface }); });
        plot.label(ctx, `tr A = ${r(e.tr)} = Σλ`, 620, 80, { size: 15, mono: true }); plot.label(ctx, `det A = ${r(e.det)} = Πλ`, 620, 110, { size: 15, mono: true }); plot.label(ctx, `discriminant tr² − 4det = ${r(e.disc)}`, 620, 140, { size: 15, mono: true, color: e.disc < 0 ? '#dc2626' : e.disc === 0 ? '#b45309' : '#16a34a' });
        plot.label(ctx, e.disc > 1e-12 ? '> 0: two distinct real eigenvalues' : Math.abs(e.disc) <= 1e-12 ? '= 0: one repeated eigenvalue' : '< 0: complex pair', 620, 170, { size: 13, weight: 800 });
        calc.textContent = `λ = (tr ± √(tr² − 4 det)) / 2 = (${r(e.tr)} ± √${r(e.disc)}) / 2`;
        return;
      }
      if (fr.ph === 'diag') {
        if (e.complex) { plot.label(ctx, 'λ = ±i: A = rotation by 90°', 60, 80, { size: 18, weight: 800 }); plot.label(ctx, 'over ℂ: eigenvectors (1, ∓i), A = P diag(i, −i) P⁻¹', 60, 120, { size: 15, mono: true }); calc.textContent = 'real 2×2 with complex eigenvalues = rotation × scaling in a suitable basis'; return; }
        side.innerHTML = `<table class="data"><thead><tr><th>λ</th><th>algebraic multiplicity</th><th>geometric multiplicity</th><th>eigenspace basis</th></tr></thead><tbody>${e.spaces.map(sp => `<tr><td>${r(sp.l)}</td><td>${sp.alg}</td><td class="${sp.geo === sp.alg ? 'ok' : 'bad'}">${sp.geo}</td><td>${sp.vecs.map(vstr).join(', ')}</td></tr>`).join('')}</tbody></table>`;
        const D = E.diagonalise(M);
        if (D) {
          const m = (Mx, x, y, t) => { plot.label(ctx, t, x, y, { size: 13, weight: 800, align: 'center' }); plot.label(ctx, `${r(Mx[0][0])}   ${r(Mx[0][1])}`, x, y + 30, { size: 15, mono: true, align: 'center' }); plot.label(ctx, `${r(Mx[1][0])}   ${r(Mx[1][1])}`, x, y + 56, { size: 15, mono: true, align: 'center' }); };
          m(M, 100, 60, 'A'); plot.label(ctx, '=', 190, 105, { size: 20, weight: 800 }); m(D.P, 290, 60, 'P (eigenvectors)'); m([[D.D[0], 0], [0, D.D[1]]], 470, 60, 'D (eigenvalues)'); m(D.Pi, 650, 60, 'P⁻¹');
          plot.label(ctx, `A¹⁰ = P D¹⁰ P⁻¹ = [[${D.pow(10)[0].map(r).join(', ')}], [${D.pow(10)[1].map(r).join(', ')}]]`, 60, 200, { size: 15, mono: true, weight: 800, color: '#7c3aed' });
          calc.textContent = `geometric = algebraic multiplicity for every λ → eigenbasis exists → diagonalisable`;
        } else { plot.label(ctx, 'A − I = [[0, 1], [0, 0]] has rank 1 → nullity 1', 60, 80, { size: 16, mono: true }); plot.label(ctx, 'alg(1) = 2 but geo(1) = 1 → no P exists', 60, 116, { size: 16, weight: 800, color: '#dc2626' }); plot.label(ctx, 'best possible: Jordan form J = [[1, 1], [0, 1]]', 60, 152, { size: 15, mono: true }); calc.textContent = 'defective: a generalised eigenvector (A − I)w = v completes a basis'; }
        return;
      }
      if (fr.ph === 'power') {
        const it = E.power(M, [Math.cos(ang * Math.PI / 180), Math.sin(ang * Math.PI / 180)], 12), A = plane(ctx, 1.3);
        ctx.save(); ctx.beginPath(); ctx.rect(40, 15, 370, 370); ctx.clip(); eigLines(ctx, A, e, 1.3);
        ctx.strokeStyle = VCS.rgba('#94a3b8', 0.6); ctx.beginPath(); ctx.arc(A.X(0), A.Y(0), A.X(1) - A.X(0), 0, 2 * Math.PI); ctx.stroke();
        it.forEach((p, k) => arrow(ctx, A, [0, 0], p.x, VCS.rgba('#ea580c', 0.25 + 0.75 * k / it.length), k === 0 ? 'x₀' : k === it.length - 1 ? 'x₁₂' : '', 2)); ctx.restore();
        const B = plot.axes(ctx, { x: 520, y: 20, w: 440, h: 300 }, [0, 12], [Math.min(...it.map(p => p.rq)) - 0.5, Math.max(...it.map(p => p.rq)) + 0.5], { xlabel: 'iteration k', ylabel: 'xᵀAx', xticks: 6, yticks: 5, xfmt: v => String(Math.round(v)), yfmt: v => r(v) });
        if (!e.complex) plot.line(ctx, [[B.X(0), B.Y(e.values[0])], [B.X(12), B.Y(e.values[0])]], '#16a34a', 1.5, [5, 4]);
        plot.line(ctx, it.map(p => [B.X(p.k), B.Y(p.rq)]), '#ea580c', 2.5); it.forEach(p => plot.circle(ctx, B.X(p.k), B.Y(p.rq), 3.5, '#ea580c'));
        side.innerHTML = `<table class="data"><thead><tr><th>k</th>${it.filter((_, k) => k % 2 === 0).map(p => `<th>${p.k}</th>`).join('')}</tr></thead><tbody><tr><td>xₖ</td>${it.filter((_, k) => k % 2 === 0).map(p => `<td>${vstr(p.x)}</td>`).join('')}</tr><tr><td>xᵀAx</td>${it.filter((_, k) => k % 2 === 0).map(p => `<td>${r(p.rq)}</td>`).join('')}</tr></tbody></table>`;
        calc.textContent = e.complex ? 'no dominant eigenvalue (|λ₁| = |λ₂|): the iterates keep rotating' : `converges to λ₁ = ${r(e.values[0])} at rate |λ₂/λ₁| = ${e.values.length > 1 ? r(Math.abs(e.values[1] / e.values[0])) : '1 (repeated: slow, algebraic)'}`;
        return;
      }
      if (fr.ph === 'app') {
        if (pre === 'markov') {
          const mk = E.markov(M, [0, 1], 30), A = plot.axes(ctx, { x: 60, y: 20, w: 560, h: 330 }, [0, 30], [0, 1], { xlabel: 'day', ylabel: 'share of bikes', xticks: 6, yticks: 5, xfmt: v => String(Math.round(v)), yfmt: v => r(v) });
          [[0, '#2563eb', 'Hill'], [1, '#dc2626', 'Harbour']].forEach(([j, c, n]) => { plot.line(ctx, mk.seq.map((p, k) => [A.X(k), A.Y(p[j])]), c, 3); plot.line(ctx, [[A.X(0), A.Y(mk.steady[j])], [A.X(30), A.Y(mk.steady[j])]], c, 1, [5, 4]); plot.label(ctx, `${n} → ${r(mk.steady[j])}`, A.X(30) - 4, A.Y(mk.steady[j]) - 8, { size: 12, align: 'right', weight: 800, color: c, bg: th.surface }); });
          plot.label(ctx, 'M p = p for p = (2/3, 1/3)', 660, 80, { size: 15, mono: true, weight: 800 }); plot.label(ctx, 'gap shrinks ×0.7 per day', 660, 112, { size: 14 }); plot.label(ctx, `day 7 gap: 0.7⁷ ≈ ${r(0.7 ** 7)}`, 660, 140, { size: 14, mono: true });
          calc.textContent = `steady state = λ = 1 eigenvector scaled to sum 1: (${mk.steady.map(r).join(', ')})`;
        } else if (pre === 'sym') {
          const q = E.quadForm(M), A = plane(ctx, 1.2);
          ctx.save(); ctx.beginPath(); ctx.rect(40, 15, 370, 370); ctx.clip();
          const pts = []; for (let k = 0; k <= 120; k++) { const t = k / 120 * 2 * Math.PI, y = [q.axes[0] * Math.cos(t), q.axes[1] * Math.sin(t)]; pts.push([A.X(q.vectors[0][0] * y[0] + q.vectors[1][0] * y[1]), A.Y(q.vectors[0][1] * y[0] + q.vectors[1][1] * y[1])]); }
          ctx.fillStyle = VCS.rgba('#7c3aed', 0.12); ctx.beginPath(); pts.forEach((p, k) => (k ? ctx.lineTo(...p) : ctx.moveTo(...p))); ctx.fill(); plot.line(ctx, pts, '#7c3aed', 3);
          q.vectors.forEach((v, k) => arrow(ctx, A, [0, 0], v.map(x => x * q.axes[k]), k ? '#16a34a' : '#2563eb', `1/√${r(q.values[k])} = ${r(q.axes[k])}`, 3)); ctx.restore();
          plot.label(ctx, `xᵀAx = ${M[0][0]}x² + ${2 * M[0][1]}xy + ${M[1][1]}y² = 1`, x0, 60, { size: 15, mono: true, weight: 800 });
          plot.label(ctx, `A = QΛQᵀ, Λ = diag(${q.values.map(r).join(', ')})`, x0, 92, { size: 14, mono: true }); plot.label(ctx, `in eigen-coordinates: ${r(q.values[0])}u² + ${r(q.values[1])}w² = 1`, x0, 120, { size: 14, mono: true }); plot.label(ctx, `→ ${q.type}; axes along the orthogonal eigenvectors`, x0, 150, { size: 14, weight: 800, color: '#16a34a' });
          calc.textContent = `semi-axis along vᵢ = 1/√λᵢ: ${q.axes.map(r).join(' and ')}`;
        } else {
          const ks = [1, 2, 3, 4, 5, 6]; let P = M; const rows = [];
          ks.forEach(k => { rows.push([k, P.map(rw => rw.map(r))]); P = LA.mm(P, M); });
          side.innerHTML = `<table class="data"><thead><tr><th>k</th><th>Aᵏ</th></tr></thead><tbody>${rows.map(([k, A]) => `<tr><td>${k}</td><td>[[${A[0].join(', ')}], [${A[1].join(', ')}]]</td></tr>`).join('')}</tbody></table>`;
          const A = plane(ctx, 1.3); ctx.save(); ctx.beginPath(); ctx.rect(40, 15, 370, 370); ctx.clip(); eigLines(ctx, A, e, 1.3); let x = [Math.cos(ang * Math.PI / 180), Math.sin(ang * Math.PI / 180)];
          for (let k = 0; k <= 6; k++) { const n = Math.hypot(...x); arrow(ctx, A, [0, 0], x.map(v => v / n), VCS.rgba('#2563eb', 0.3 + 0.1 * k), `k=${k}`, 2); x = LA.mv(M, x); } ctx.restore();
          plot.label(ctx, pre === 'gen' ? 'Aᵏ = P diag(5ᵏ, 2ᵏ) P⁻¹: the 5ᵏ term dominates' : pre === 'shear' ? 'Aᵏ = [[1, k], [0, 1]]: grows linearly in k' : 'A⁴ = I: rotation repeats every 4 steps', x0, 60, { size: 15, weight: 800 });
          plot.label(ctx, 'directions of Aᵏx (normalised)', x0, 92, { size: 13, color: th.muted });
          calc.textContent = pre === 'gen' ? 'Aᵏx lines up with v₁ = (1, 1)/√2 as k grows' : pre === 'shear' ? 'defective: Jordan block gives k·λᵏ⁻¹ terms' : 'complex λ on the unit circle: pure rotation';
        }
      }
    }
    const row = kit.h('div', { class: 'lp-row' }); ed.appendChild(row);
    row.appendChild(kit.h('span', { class: 'sim-cap' }, 'Matrix'));
    const bs = {};
    Object.entries(E.PRESETS).forEach(([k, P]) => { const b = kit.h('button', { class: 'btn btn-sm' + (k === pre ? ' on' : ''), type: 'button' }, P.name); bs[k] = b; b.addEventListener('click', () => { pre = k; Object.entries(bs).forEach(([j, x]) => x.classList.toggle('on', j === k)); kit.setFrames(build(), true); }); row.appendChild(b); });
    kit.slider(ctrl, 'test vector angle (°)', 0, 180, 1, ang, v => { ang = v; kit.setFrames(build(), true); });
    return { frames: build(), render };
  });
})();
