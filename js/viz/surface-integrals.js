/* VisualCS simulation — surface integrals: a parametric dish with tangent vectors and normal, mesh approximations of its area, outward flux through a sphere, the divergence theorem face by face on a cube, Stokes’ theorem on two surfaces with the same rim, and the family of fundamental theorems (all computed by VCS.surf) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('surface-integrals', function (kit) {
    const S = VCS.surf, K = VCS.calc, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Parametric surfaces, flux, Stokes’ and the divergence theorem');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    let n = 12; const f4 = v => (+v.toFixed(4)).toString(), PI = Math.PI;
    function mesh(ctx, P, Sf, nu, nv, col, hl) {
      for (let i = 0; i <= nu; i++) { const u = Sf.u[0] + (Sf.u[1] - Sf.u[0]) * i / nu, pts = []; for (let j = 0; j <= 60; j++) pts.push(P(Sf.r(u, Sf.v[0] + (Sf.v[1] - Sf.v[0]) * j / 60))); plot.line(ctx, pts, VCS.rgba(col, 0.55), 1.1); }
      for (let j = 0; j <= nv; j++) { const v = Sf.v[0] + (Sf.v[1] - Sf.v[0]) * j / nv, pts = []; for (let i = 0; i <= 40; i++) pts.push(P(Sf.r(Sf.u[0] + (Sf.u[1] - Sf.u[0]) * i / 40, v))); plot.line(ctx, pts, VCS.rgba(col, 0.55), 1.1); }
      if (hl) { const [u, v, du, dv] = hl, q = [Sf.r(u, v), Sf.r(u + du, v), Sf.r(u + du, v + dv), Sf.r(u, v + dv)].map(P); ctx.save(); ctx.fillStyle = VCS.rgba(AMBER, 0.5); ctx.beginPath(); q.forEach((p, k) => (k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); ctx.fill(); ctx.restore(); }
    }
    const arr = (ctx, P, p, v, col, k = 1, lab) => { const a = P(p), b = P(p.map((x, j) => x + k * v[j])); plot.arrow(ctx, a[0], a[1], b[0], b[1], col, { w: 2.4 }); if (lab) plot.label(ctx, lab, b[0] + 4, b[1] - 4, { size: 12, weight: 800, color: col, bg: plot.theme().surface }); };
    const side = (ctx, lines, col, x = 600) => lines.forEach((s, q) => plot.label(ctx, s, x, 50 + q * 27, { size: 13.5, weight: q ? 600 : 800, mono: q > 0, color: q ? plot.theme().text : col }));
    function build() {
      return [
        { s: 0, ph: 'param', t: 'A parametric dish r(r, θ) = (r cos θ, r sin θ, r²)', x: 'Grid lines are curves of constant r and constant θ. At a point, rᵣ and r_θ are tangent to the surface; their cross product is normal to it and its length is the area of the little patch per unit dr dθ.' },
        { s: 1, ph: 'area', t: 'Surface area from patches', x: 'Each patch is approximately the parallelogram spanned by rᵣ Δr and r_θ Δθ. Summing their areas converges to ∬|rᵣ × r_θ| dr dθ = π(5√5 − 1)/6 ≈ 5.330.' },
        { s: 2, ph: 'flux', t: 'Flux of F = (x, y, z) out of a sphere of radius 2', x: 'The field points straight out, along the normal, with strength 2 on the sphere. Flux = 2 × area 16π = 32π.' },
        { s: 3, ph: 'cube', t: 'Divergence theorem on the unit cube, F = (x², y², z²)', x: 'Outward flux through the six faces: 1 through each of x = 1, y = 1, z = 1 and 0 through the faces at 0. Total 3 — the same as integrating ∇·F = 2x + 2y + 2z over the cube.' },
        { s: 4, ph: 'stokes', t: 'Stokes: same rim, different surfaces', x: 'F = (−y, x, z) circulates 2π around the unit circle. Its curl (0, 0, 2) passes exactly 2π through the hemisphere and through the cap z = 1 − r² — any surface spanning the rim gives the same answer.' },
        { s: 5, ph: 'family', t: 'One theorem in many dimensions', x: 'Each theorem integrates a derivative over a region and gets the function on the boundary: FTC, gradient theorem, Green, Stokes, divergence.', end: true }
      ];
    }
    function draw(i, fr, t) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), Sp = S.SURF.parab;
      head.innerHTML = `<span class="ht-pill">dish area ${f4(PI * (5 * Math.sqrt(5) - 1) / 6)}</span><span class="ht-pill b">flux 32π</span><span class="ht-pill g">cube: 3 = 3</span><span class="ht-pill">Stokes: 2π</span>`;
      if (fr.ph === 'param' || fr.ph === 'area') {
        const P = K.proj(0.5, 0.5, 150, 270, 300), nn = fr.ph === 'area' ? n : 8; mesh(ctx, P, Sp, nn, 2 * nn, BLUE, fr.ph === 'param' ? [0.5, 1, 1 / 8, PI / 8] : null);
        if (fr.ph === 'param') { const u = 0.5625, v = 1 + PI / 16, h = 1e-4, p = Sp.r(u, v), ru = Sp.r(u + h, v).map((x, k) => (x - Sp.r(u - h, v)[k]) / (2 * h)), rv = Sp.r(u, v + h).map((x, k) => (x - Sp.r(u, v - h)[k]) / (2 * h)), nr = K.cross(ru, rv); arr(ctx, P, p, ru, RED, 0.3, 'rᵣ'); arr(ctx, P, p, rv, GREEN, 0.3, 'r_θ'); arr(ctx, P, p, nr, PURPLE, 0.35, 'rᵣ × r_θ'); side(ctx, ['At r = 0.56, θ = 1.2', `rᵣ = (${ru.map(f4).join(', ')})`, `r_θ = (${rv.map(f4).join(', ')})`, `rᵣ × r_θ = (${nr.map(f4).join(', ')})`, `|rᵣ × r_θ| = r√(1 + 4r²) = ${f4(K.norm(nr))}`], PURPLE); calc.textContent = 'rᵣ × r_θ = (−2r² cos θ, −2r² sin θ, r) — normal to the dish; length = area per dr dθ'; return; }
        side(ctx, ['Mesh area', ...[4, 8, 16, 32].map(m => `${String(m).padStart(2)} × ${2 * m}: ${f4(S.meshArea(Sp, m))}`), `exact ${f4(PI * (5 * Math.sqrt(5) - 1) / 6)}`], BLUE);
        calc.textContent = `${n} × ${n} patches: ${f4(S.meshArea(Sp, n))}`; return;
      }
      if (fr.ph === 'flux') {
        const P = K.proj(0.6, 0.35, 70, 270, 200), Sf = S.SURF.sphere(2); mesh(ctx, P, Sf, 10, 20, BLUE);
        for (let a = 1; a < 6; a++) for (let b = 0; b < 10; b++) { const ph = PI * a / 6, tt = 2 * PI * b / 10, p = Sf.r(ph, tt); if (p[0] * Math.cos(0.6) - p[1] * Math.sin(0.6) < -0.3) continue; arr(ctx, P, p, S.Fradial(...p), RED, 0.35); }
        side(ctx, ['Flux through the sphere', 'F = (x, y, z), n = r/2', 'F·n = |r| = 2', 'area 4π·2² = 16π', 'flux = 32π', `numeric ${f4(S.flux(Sf, S.Fradial))}`, '', 'Gauss: ∇·F = 3, × 32π/3'], RED);
        calc.textContent = 'front-facing outward arrows shown; every arrow is normal to the surface'; return;
      }
      if (fr.ph === 'cube') {
        const P = K.proj(0.6, 0.45, 150, 170, 270), V = [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]].map(P);
        [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]].forEach(([a, b]) => plot.line(ctx, [V[a], V[b]], th.text, 1.6));
        [[[1, 0.5, 0.5], [1, 0, 0], 'x = 1: 1'], [[0.5, 1, 0.5], [0, 1, 0], 'y = 1: 1'], [[0.5, 0.5, 1], [0, 0, 1], 'z = 1: 1']].forEach(([p, d, l]) => arr(ctx, P, p, d, GREEN, 0.45, l));
        const cf = S.cubeFaces(); plot.table(ctx, 560, 40, [['face', 'outward flux'], ...cf.per.map(([nm, v]) => [nm, f4(v)]), ['total', f4(cf.total)], ['∭ ∇·F dV', f4(cf.vol)]], { colW: [160, 160], rowH: 32, head: true, size: 13, fill: (r) => (r >= 7 ? VCS.rgba(GREEN, 0.15) : null) });
        calc.textContent = 'F = (x², y², z²) vanishes on the faces x = 0, y = 0, z = 0 · ∇·F = 2x + 2y + 2z, average 3 over the cube'; return;
      }
      if (fr.ph === 'stokes') {
        const st = S.stokes(); [[S.SURF.hemi, 170, BLUE, 'hemisphere'], [S.SURF.cap, 470, PURPLE, 'cap z = 1 − r²']].forEach(([Sf, ox, col, nm]) => { const P = K.proj(0.6, 0.4, 120, ox, 300); mesh(ctx, P, Sf, 6, 16, col); const rim = []; for (let k = 0; k <= 60; k++) rim.push(P([Math.cos(2 * PI * k / 60), Math.sin(2 * PI * k / 60), 0])); plot.line(ctx, rim, AMBER, 3.2); arr(ctx, P, [0, 0, 0.6], [0, 0, 2], RED, 0.25, 'curl F'); plot.label(ctx, nm, ox, 385, { size: 13, weight: 800, align: 'center', color: col }); });
        side(ctx, ['F = (−y, x, z)', 'curl F = (0, 0, 2)', `∮ rim = ${f4(st.line)}`, `∬ hemisphere = ${f4(st.hemi)}`, `∬ cap = ${f4(st.cap)}`], AMBER, 700);
        calc.textContent = 'right-hand rule: rim counter-clockwise seen from above ⇔ normals pointing up'; return;
      }
      const rows = [['theorem', 'derivative inside', '= boundary'], ['FTC', '∫ₐᵇ f′(x) dx', 'f(b) − f(a)'], ['Gradient', '∫_C ∇φ·dr', 'φ(B) − φ(A)'], ['Green', '∬_D (Qx − Py) dA', '∮_C P dx + Q dy'], ['Stokes', '∬_S (∇ × F)·n dS', '∮_C F·dr'], ['Divergence', '∭_E ∇·F dV', '∯_S F·n dS']];
      plot.table(ctx, 120, 50, rows, { colW: [160, 270, 270], rowH: 44, head: true, size: 14 });
      calc.textContent = 'region of dimension k ↔ boundary of dimension k − 1';
    }
    function render(i, fr) { draw(i, fr, 1); }
    kit.slider(ctrl, 'mesh resolution', 2, 40, 1, n, v => { n = v; kit.rerender(); }, v => String(v));
    return { frames: build(), render };
  });
})();
