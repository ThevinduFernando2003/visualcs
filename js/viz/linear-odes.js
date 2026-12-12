/* VisualCS simulation — x′ = Ax: vector field, trace–determinant classification, eigen-solutions, one solution with x(t), y(t), the full phase portrait, and e^{At} with Jordan chains */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('linear-odes', function (kit) {
    const O = VCS.ode, LA = VCS.la, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Phase plane of x′ = Ax with vector field, eigen-directions and trajectories');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ed = kit.h('div', { class: 'lp-panel' }); kit.below.appendChild(ed);
    const ctrl = kit.h('div', { class: 'sliders' }); kit.below.appendChild(ctrl);
    let pre = 'saddle', ang = 30, tt = 1;
    const r = v => String(Math.round(v * 1000) / 1000).replace('-', '−'), vstr = v => '(' + v.map(r).join(', ') + ')';
    const R = 3;
    function build() {
      const A = O.PRESETS[pre].A, c = O.classify(A), m = O.modes(A, x0());
      return [
        { s: 0, ph: 'field', t: `x′ = ${r(A[0][0])}x ${A[0][1] < 0 ? '−' : '+'} ${r(Math.abs(A[0][1]))}y,  y′ = ${r(A[1][0])}x ${A[1][1] < 0 ? '−' : '+'} ${r(Math.abs(A[1][1]))}y`, x: 'Each arrow is the velocity Ax at that point. A solution curve follows the arrows.' },
        { s: 1, ph: 'td', t: `tr = ${r(c.tr)}, det = ${r(c.det)} → ${c.type}, ${c.stable}`, x: 'The trace–determinant plane: left of the vertical axis is stable, below the horizontal axis saddles, inside the parabola tr² = 4det spirals, outside nodes.' },
        { s: 2, ph: 'eig', t: m.kind === 'diag' ? `Straight-line solutions e^{${r(m.vs[0].l)}t}v₁ and e^{${r(m.vs[1].l)}t}v₂` : m.kind === 'jordan' ? `One straight-line solution e^{${r(m.l)}t}(${m.v.join(', ')})` : `No straight lines: λ = ${r(m.alpha)} ± ${r(m.beta)}i`, x: m.kind === 'diag' ? 'Starting on an eigenvector, the solution stays on that line, growing if λ > 0 and shrinking if λ < 0.' : m.kind === 'jordan' ? 'A repeated eigenvalue with one eigenvector: only one invariant line.' : `Complex eigenvalues rotate every vector: angular speed ${r(m.beta)}, radial rate e^{${r(m.alpha)}t}.` },
        { s: 3, ph: 'ivp', t: `Solution from x₀ = ${vstr(x0())}`, x: 'Move the start angle and the time slider. Right: x(t) and y(t) against time.' },
        { s: 4, ph: 'portrait', t: `Phase portrait: ${c.type}`, x: `Trajectories from points on a circle, run forwards (solid) and backwards (faint). The origin is ${c.stable}.` },
        { s: 5, ph: 'exp', t: `e^{At} at t = ${r(tt)}`, x: m.kind === 'jordan' ? 'Defective A: generalised eigenvector w with (A − λI)w = v gives the t·e^{λt} term; e^{At} = e^{λt}[[1, t], [0, 1]] in the (v, w) basis.' : 'x(t) = e^{At}x₀. Its columns are the solutions starting at e₁ and e₂.', end: true }
      ];
    }
    const x0 = () => { const a = ang * Math.PI / 180; return [2 * Math.cos(a), 2 * Math.sin(a)]; };
    const traj = (A, p, T, n = 120) => { const out = []; for (let k = 0; k <= n; k++) out.push(O.solve(A, p, T * k / n)); return out; };
    const inBox = p => Math.abs(p[0]) <= R * 1.6 && Math.abs(p[1]) <= R * 1.6;
    function curve(ctx, Ax, pts, color, w, alpha = 1) { const seg = []; for (const p of pts) { if (!inBox(p) || !isFinite(p[0])) break; seg.push([Ax.X(p[0]), Ax.Y(p[1])]); } if (seg.length > 1) plot.line(ctx, seg, VCS.rgba(color, alpha), w); }
    function field(ctx, Ax, A) { for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) { const p = [i * R / 6, j * R / 6], v = LA.mv(A, p), n = Math.hypot(...v); if (n < 1e-9) continue; const L = 0.18, q = [p[0] + v[0] / n * L, p[1] + v[1] / n * L]; const x1 = Ax.X(p[0]), y1 = Ax.Y(p[1]), x2 = Ax.X(q[0]), y2 = Ax.Y(q[1]), a = Math.atan2(y2 - y1, x2 - x1); plot.line(ctx, [[x1, y1], [x2, y2]], VCS.rgba('#64748b', 0.6), 1.2); ctx.fillStyle = VCS.rgba('#64748b', 0.7); ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x2 - 5 * Math.cos(a - 0.5), y2 - 5 * Math.sin(a - 0.5)); ctx.lineTo(x2 - 5 * Math.cos(a + 0.5), y2 - 5 * Math.sin(a + 0.5)); ctx.fill(); } }
    function eigLines(ctx, Ax, m) { const lines = m.kind === 'diag' ? m.vs.map((v, k) => [v.v, k ? '#16a34a' : '#7c3aed', v.l]) : m.kind === 'jordan' ? [[m.v, '#7c3aed', m.l]] : []; lines.forEach(([v, c, l]) => { const n = Math.hypot(...v), u = v.map(x => x / n); plot.line(ctx, [[Ax.X(-R * 2 * u[0]), Ax.Y(-R * 2 * u[1])], [Ax.X(R * 2 * u[0]), Ax.Y(R * 2 * u[1])]], VCS.rgba(c, 0.8), 2.5, [7, 5]); plot.label(ctx, `λ = ${r(l)}`, Ax.X(R * 0.6 * u[0]) + 6, Ax.Y(R * 0.6 * u[1]) - 8, { size: 12, weight: 800, color: c, bg: plot.theme().surface }); }); }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, A = O.PRESETS[pre].A, c = O.classify(A), m = O.modes(A, x0()), th = plot.theme(), b = { x: 40, y: 15, w: 370, h: 370 };
      head.innerHTML = `<span class="ht-pill">${O.PRESETS[pre].name}</span><span class="ht-pill b">λ = ${m.kind === 'complex' ? `${r(m.alpha)} ± ${r(m.beta)}i` : m.kind === 'jordan' ? `${r(m.l)} (double)` : m.vs.map(v => r(v.l)).join(', ')}</span><span class="ht-pill ${c.stable.startsWith('asym') ? 'g' : c.stable.startsWith('stable') ? 'b' : 'r'}">${c.stable}</span>`;
      if (fr.ph === 'td') {
        const Ax = plot.axes(ctx, { x: 60, y: 20, w: 520, h: 340 }, [-6, 6], [-4, 10], { xlabel: 'trace', ylabel: 'determinant', xticks: 6, yticks: 7, xfmt: v => String(Math.round(v)), yfmt: v => String(Math.round(v)) });
        ctx.fillStyle = VCS.rgba('#dc2626', 0.08); ctx.fillRect(Ax.X(-6), Ax.Y(0), Ax.X(6) - Ax.X(-6), Ax.Y(-4) - Ax.Y(0));
        ctx.fillStyle = VCS.rgba('#16a34a', 0.07); ctx.fillRect(Ax.X(-6), Ax.Y(10), Ax.X(0) - Ax.X(-6), Ax.Y(0) - Ax.Y(10));
        const par = []; for (let k = -60; k <= 60; k++) { const t = k / 10; par.push([Ax.X(t), Ax.Y(t * t / 4)]); } plot.line(ctx, par.filter(p => p[1] >= 20), '#7c3aed', 2.5);
        plot.line(ctx, [[Ax.X(0), Ax.Y(-4)], [Ax.X(0), Ax.Y(10)]], th.muted, 1.5); plot.line(ctx, [[Ax.X(-6), Ax.Y(0)], [Ax.X(6), Ax.Y(0)]], th.muted, 1.5);
        [['saddles', 0, -2.5], ['stable spirals', -2, 6], ['unstable spirals', 2, 6], ['stable nodes', -5, 3.6], ['unstable nodes', 5, 3.6], ['centres (tr = 0)', 0, 9]].forEach(([t, x, y]) => plot.label(ctx, t, Ax.X(x), Ax.Y(y), { size: 12, align: 'center', weight: 700, color: th.muted }));
        Object.entries(O.PRESETS).forEach(([k, P]) => { const q = O.classify(P.A); plot.circle(ctx, Ax.X(q.tr), Ax.Y(q.det), k === pre ? 9 : 5, k === pre ? '#ea580c' : VCS.rgba('#2563eb', 0.6)); if (k === pre) plot.label(ctx, P.name, Ax.X(q.tr) + 12, Ax.Y(q.det) + 4, { size: 13, weight: 800, color: '#ea580c', bg: th.surface }); });
        plot.label(ctx, 'tr² = 4 det', Ax.X(4.6), Ax.Y(5.6), { size: 12, weight: 800, color: '#7c3aed' });
        plot.label(ctx, `tr = ${r(c.tr)}`, 620, 80, { size: 15, mono: true }); plot.label(ctx, `det = ${r(c.det)}`, 620, 108, { size: 15, mono: true }); plot.label(ctx, `tr² − 4det = ${r(c.disc)}`, 620, 136, { size: 15, mono: true }); plot.label(ctx, `→ ${c.type}`, 620, 172, { size: 16, weight: 800, color: '#ea580c' }); plot.label(ctx, c.stable, 620, 198, { size: 14, weight: 800 });
        calc.textContent = 'λ = (tr ± √(tr² − 4det))/2: det < 0 → opposite signs; tr² < 4det → complex; sign of tr → stability';
        return;
      }
      const Ax = plot.axes(ctx, b, [-R, R], [-R, R], { xticks: 6, yticks: 6, xfmt: v => String(Math.round(v)), yfmt: v => String(Math.round(v)) });
      ctx.save(); ctx.beginPath(); ctx.rect(b.x, b.y, b.w, b.h); ctx.clip();
      field(ctx, Ax, A);
      if (fr.ph !== 'field') eigLines(ctx, Ax, m);
      if (fr.ph === 'eig' && m.kind === 'diag') m.vs.forEach((v, k) => { const n = Math.hypot(...v.v); [1, -1].forEach(sg => { const p = v.v.map(x => sg * 1.2 * x / n); curve(ctx, Ax, traj(A, p, 1.2), k ? '#16a34a' : '#7c3aed', 3.5); plot.circle(ctx, Ax.X(p[0]), Ax.Y(p[1]), 5, k ? '#16a34a' : '#7c3aed'); }); });
      if (fr.ph === 'eig' && m.kind !== 'diag') { const p = [1.5, 0.5]; curve(ctx, Ax, traj(A, p, 6, 300), '#ea580c', 3); plot.circle(ctx, Ax.X(p[0]), Ax.Y(p[1]), 5, '#ea580c'); }
      if (fr.ph === 'portrait') for (let k = 0; k < 16; k++) { const a = k / 16 * 2 * Math.PI, p = [2.6 * Math.cos(a), 2.6 * Math.sin(a)], q = [0.4 * Math.cos(a + 0.1), 0.4 * Math.sin(a + 0.1)]; curve(ctx, Ax, traj(A, p, 6, 240), '#2563eb', 2); curve(ctx, Ax, traj(A, q, 6, 240), '#2563eb', 2); curve(ctx, Ax, traj(A, p, -6, 240), '#2563eb', 1.2, 0.3); }
      if (fr.ph === 'ivp' || fr.ph === 'exp') { const p = x0(), T = Math.max(0.05, tt), pts = traj(A, p, T, 160); curve(ctx, Ax, traj(A, p, 8, 400), '#ea580c', 1.5, 0.35); curve(ctx, Ax, pts, '#ea580c', 3.5); plot.circle(ctx, Ax.X(p[0]), Ax.Y(p[1]), 6, '#0f172a'); const q = pts[pts.length - 1]; if (inBox(q)) plot.circle(ctx, Ax.X(q[0]), Ax.Y(q[1]), 7, '#ea580c'); }
      ctx.restore();
      plot.circle(ctx, Ax.X(0), Ax.Y(0), 5, th.text);
      const x0r = 470;
      if (fr.ph === 'field') { plot.label(ctx, 'A =', x0r, 80, { size: 16, weight: 800 }); plot.label(ctx, `[ ${r(A[0][0])}   ${r(A[0][1])} ]`, x0r + 50, 70, { size: 16, mono: true }); plot.label(ctx, `[ ${r(A[1][0])}   ${r(A[1][1])} ]`, x0r + 50, 96, { size: 16, mono: true }); plot.label(ctx, 'equilibrium at the origin: A·0 = 0', x0r, 140, { size: 14 }); plot.label(ctx, 'arrows show direction only (normalised length)', x0r, 166, { size: 12, color: th.muted }); calc.textContent = 'x′ = Ax: velocity is a linear function of position'; return; }
      if (fr.ph === 'eig') { let y = 70; if (m.kind === 'diag') m.vs.forEach((v, k) => { plot.label(ctx, `λ${k + 1} = ${r(v.l)},  v${k + 1} = ${vstr(v.v)}`, x0r, y, { size: 15, mono: true, weight: 800, color: k ? '#16a34a' : '#7c3aed' }); plot.label(ctx, `x(t) = e^{${r(v.l)}t}·v${k + 1}: ${v.l > 0 ? 'grows away' : 'decays to 0'}`, x0r, y + 24, { size: 13 }); y += 64; }); else if (m.kind === 'jordan') { plot.label(ctx, `λ = ${r(m.l)} (alg 2, geo 1), v = ${vstr(m.v)}`, x0r, y, { size: 15, mono: true, weight: 800, color: '#7c3aed' }); plot.label(ctx, `generalised: (A − λI)w = v → w = ${vstr(m.w)}`, x0r, y + 28, { size: 14, mono: true }); plot.label(ctx, 'x(t) = e^{λt}[(c₁ + c₂t)v + c₂w]', x0r, y + 56, { size: 14, mono: true }); } else { plot.label(ctx, `λ = ${r(m.alpha)} ± ${r(m.beta)}i`, x0r, y, { size: 16, mono: true, weight: 800, color: '#7c3aed' }); plot.label(ctx, `radius ∝ e^{${r(m.alpha)}t}: ${m.alpha < 0 ? 'spirals in' : m.alpha > 0 ? 'spirals out' : 'closed orbits'}`, x0r, y + 28, { size: 14 }); plot.label(ctx, `period 2π/β = ${r(2 * Math.PI / m.beta)}`, x0r, y + 54, { size: 14, mono: true }); } calc.textContent = 'eigen-solutions are the building blocks; every solution is a combination of them'; return; }
      if (fr.ph === 'ivp' || fr.ph === 'exp') {
        const p = x0(), T = 6, Bx = plot.axes(ctx, { x: 500, y: 20, w: 460, h: fr.ph === 'exp' ? 170 : 300 }, [0, T], [-R * 1.6, R * 1.6], { xlabel: 't', xticks: 6, yticks: 4, xfmt: v => String(Math.round(v)), yfmt: v => r(v) });
        const ts = []; for (let k = 0; k <= 200; k++) ts.push(T * k / 200);
        [[0, '#2563eb', 'x(t)'], [1, '#dc2626', 'y(t)']].forEach(([j, col, n]) => { const seg = []; for (const t of ts) { const v = O.solve(A, p, t)[j]; if (Math.abs(v) > R * 1.6) break; seg.push([Bx.X(t), Bx.Y(v)]); } plot.line(ctx, seg, col, 2.5); if (seg.length) plot.label(ctx, n, seg[Math.min(seg.length - 1, 20)][0] + 4, seg[Math.min(seg.length - 1, 20)][1] - 8, { size: 12, weight: 800, color: col }); });
        plot.line(ctx, [[Bx.X(tt), Bx.Y(-R * 1.6)], [Bx.X(tt), Bx.Y(R * 1.6)]], '#ea580c', 1.5, [4, 4]);
        const xt = O.solve(A, p, tt);
        if (fr.ph === 'ivp') { calc.textContent = m.kind === 'diag' ? `c = P⁻¹x₀ = (${m.c.map(r).join(', ')});  x(t) = ${r(m.c[0])}e^{${r(m.vs[0].l)}t}${vstr(m.vs[0].v)} + ${r(m.c[1])}e^{${r(m.vs[1].l)}t}${vstr(m.vs[1].v)};  x(${r(tt)}) = ${vstr(xt)}` : `x(${r(tt)}) = e^{A·${r(tt)}}x₀ = ${vstr(xt)}`; return; }
        const E = O.expm(A, tt); let y = 240;
        plot.label(ctx, `e^{A·${r(tt)}} =  [ ${r(E[0][0])}   ${r(E[0][1])} ]`, 500, y, { size: 15, mono: true, weight: 800 }); plot.label(ctx, `[ ${r(E[1][0])}   ${r(E[1][1])} ]`, 500 + 118, y + 26, { size: 15, mono: true, weight: 800 });
        y += 64;
        if (m.kind === 'jordan') plot.label(ctx, `check: e^{${r(m.l)}t}[[1, t], [0, 1]] = [[${r(Math.exp(m.l * tt))}, ${r(tt * Math.exp(m.l * tt))}], [0, ${r(Math.exp(m.l * tt))}]]`, 500, y, { size: 13, mono: true, color: '#7c3aed' });
        else if (m.kind === 'complex') plot.label(ctx, `= e^{${r(m.alpha)}t}·rotation(${r(m.beta)}t): det = ${r(E[0][0] * E[1][1] - E[0][1] * E[1][0])} = e^{tr·t}`, 500, y, { size: 13, mono: true, color: '#7c3aed' });
        else plot.label(ctx, `= P diag(e^{${r(m.vs[0].l)}t}, e^{${r(m.vs[1].l)}t}) P⁻¹;  det = e^{tr·t} = ${r(Math.exp(c.tr * tt))}`, 500, y, { size: 13, mono: true, color: '#7c3aed' });
        calc.textContent = `x(${r(tt)}) = e^{At}x₀ = ${vstr(xt)};  e^{At} computed by scaling and squaring a Taylor series`;
        return;
      }
      if (fr.ph === 'portrait') { plot.label(ctx, c.type, x0r, 80, { size: 22, weight: 800, color: '#2563eb' }); plot.label(ctx, c.stable, x0r, 112, { size: 16, weight: 800 }); plot.label(ctx, c.type === 'saddle' ? 'escape along the λ > 0 eigenvector, approach along λ < 0' : c.type === 'spiral' ? 'rotation from Im λ, shrink/grow from Re λ' : c.type === 'centre' ? 'closed orbits: energy conserved' : 'approach tangent to the slower eigenvector', x0r, 144, { size: 13, color: th.muted }); calc.textContent = `stable ⇔ every Re λ < 0 ⇔ tr < 0 and det > 0 (2×2)`; }
    }
    const row = kit.h('div', { class: 'lp-row' }); ed.appendChild(row);
    row.appendChild(kit.h('span', { class: 'sim-cap' }, 'System'));
    const bs = {};
    Object.entries(O.PRESETS).forEach(([k, P]) => { const b = kit.h('button', { class: 'btn btn-sm' + (k === pre ? ' on' : ''), type: 'button' }, P.name); bs[k] = b; b.addEventListener('click', () => { pre = k; Object.entries(bs).forEach(([j, x]) => x.classList.toggle('on', j === k)); kit.setFrames(build(), true); }); row.appendChild(b); });
    kit.slider(ctrl, 'start angle (°)', 0, 355, 5, ang, v => { ang = v; kit.setFrames(build(), true); });
    kit.slider(ctrl, 'time t', 0, 6, 0.1, tt, v => { tt = v; kit.setFrames(build(), true); });
    return { frames: build(), render };
  });
})();
