/* VisualCS simulation — PDE classification and separation of variables: the discriminant B² − 4AC with the matching conic and characteristic line families (sliders: B, C with A = 1), six example equations, the separated ODEs, eigenfunctions sin(nπx) of a rod with cold ends, a tent initial temperature built from them, and the modes decaying at their own rates as the rod cools, from VCS.pde */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('pde-classification-separation', function (kit) {
    const P = VCS.pde, plot = VCS.plot, PI = Math.PI;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 440, 'PDE classification and separation');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#94a3b8';
    const TCOL = { hyperbolic: RED, parabolic: AMBER, elliptic: BLUE };
    const MC = [BLUE, RED, GREEN, PURPLE, AMBER];
    let B = 0, Cc = -1;
    function build() {
      const c = P.classify(1, B, Cc), f = [];
      f.push({ s: 0, kind: 'classify', c, t: `u_xx ${B >= 0 ? '+' : '−'} ${Math.abs(B)} u_xy ${Cc >= 0 ? '+' : '−'} ${Math.abs(Cc)} u_yy = 0: Δ = B² − 4AC = ${B}² − 4·1·${Cc} = ${c.D} → ${c.type.toUpperCase()}`, x: c.type === 'elliptic' ? 'No real characteristics: every point feels the whole boundary.' : c.type === 'parabolic' ? 'One family of characteristics: diffusion-like.' : 'Two families of characteristics carry signals at finite speed.' });
      f.push({ s: 1, kind: 'examples', t: P.EXAMPLES.map(e => `${e[0]}: ${P.classify(e[1], e[2], e[3]).type}`).join(' · '), x: 'Same test, same three outcomes; the names come from conic sections.' });
      f.push({ s: 2, kind: 'separate', t: 'u_t = u_xx, u(0,t) = u(1,t) = 0: try u = X(x)T(t) ⇒ X T′ = X″ T ⇒ T′/T = X″/X = −λ', x: 'A function of t equal to a function of x must be a constant.' });
      for (let n = 1; n <= 4; n++) f.push({ s: 3, kind: 'modes', n, t: `X″ + λX = 0, X(0) = X(1) = 0 ⇒ X_${n} = sin(${n}πx), λ_${n} = (${n}π)² = ${((n * PI) ** 2).toFixed(2)}, T_${n} = e^{−${((n * PI) ** 2).toFixed(2)} t}`, x: 'Only these λ give a non-zero X that vanishes at both ends.' });
      [1, 3, 5, 9].forEach(N => f.push({ s: 4, kind: 'fit', N, t: `tent f(x) of height 100: bₙ = 800 sin(nπ/2)/(n²π²) → b₁ = ${P.tentB(1).toFixed(2)}, b₃ = ${P.tentB(3).toFixed(2)}, b₅ = ${P.tentB(5).toFixed(2)}; partial sum to n = ${N}, max error ${Math.max(...P.grid(200).map(x => Math.abs(P.tent(x) - P.heatExact(x, 0, N)))).toFixed(2)}`, x: 'Even modes vanish by symmetry about x = ½.' }));
      [0, 0.005, 0.02, 0.05, 0.1, 0.2].forEach((t, k) => f.push({ s: 5, kind: 'evolve', t0: t, t: `t = ${t}: u(½, t) = ${P.heatExact(0.5, t).toFixed(3)}; mode factors e^{−n²π²t}: n=1 ${Math.exp(-PI * PI * t).toFixed(3)}, n=3 ${Math.exp(-9 * PI * PI * t).toExponential(1)}, n=5 ${Math.exp(-25 * PI * PI * t).toExponential(1)}`, x: 'High modes die first, so the corner of the tent rounds off immediately.', end: k === 5 }));
      return f;
    }
    function charLines(ctx, th, box, c, col) {
      ctx.save(); ctx.beginPath(); ctx.rect(box.x, box.y, box.w, box.h); ctx.clip();
      c.slopes.forEach((m, k) => { for (let s = -12; s <= 12; s++) { const ang = Math.atan(m), dx = Math.cos(ang), dy = Math.sin(ang), off = s * 26, cx = box.x + box.w / 2 - dy * off, cy = box.y + box.h / 2 + dx * off; plot.line(ctx, [[cx - dx * 600, cy + dy * 600], [cx + dx * 600, cy - dy * 600]], VCS.rgba(col, 0.55), 1.6, k ? [6, 4] : null); } });
      ctx.restore(); ctx.strokeStyle = th.axis; ctx.lineWidth = 1.5; ctx.strokeRect(box.x, box.y, box.w, box.h);
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'classify') {
        const c = fr.c, col = TCOL[c.type], box = { x: 40, y: 40, w: 340, h: 340 };
        charLines(ctx, th, box, c, col);
        if (!c.slopes.length) plot.label(ctx, 'no real characteristics', box.x + box.w / 2, box.y + box.h / 2, { size: 15, weight: 800, align: 'center', color: col, bg: th.surface });
        plot.label(ctx, 'characteristics in the (x, y) plane', box.x, box.y - 12, { size: 13, color: th.muted });
        const cb = { x: 440, y: 40, w: 300, h: 300 }, cx = cb.x + cb.w / 2, cy = cb.y + cb.h / 2, sc = 70;
        ctx.strokeStyle = th.grid; ctx.strokeRect(cb.x, cb.y, cb.w, cb.h); plot.line(ctx, [[cb.x, cy], [cb.x + cb.w, cy]], th.grid, 1); plot.line(ctx, [[cx, cb.y], [cx, cb.y + cb.h]], th.grid, 1);
        ctx.save(); ctx.beginPath(); ctx.rect(cb.x, cb.y, cb.w, cb.h); ctx.clip(); ctx.fillStyle = col;
        for (let a = 0; a < 2 * PI; a += 0.004) { const q = Math.cos(a) ** 2 + B * Math.cos(a) * Math.sin(a) + Cc * Math.sin(a) ** 2; if (q > 1e-6) { const r = 1 / Math.sqrt(q); if (r < 3) ctx.fillRect(cx + r * Math.cos(a) * sc - 1.5, cy - r * Math.sin(a) * sc - 1.5, 3, 3); } }
        ctx.restore();
        plot.label(ctx, `conic x² ${B >= 0 ? '+' : '−'} ${Math.abs(B)}xy ${Cc >= 0 ? '+' : '−'} ${Math.abs(Cc)}y² = 1`, cb.x, cb.y - 12, { size: 13, color: th.muted });
        plot.label(ctx, c.type.toUpperCase(), 780, 120, { size: 24, weight: 800, color: col });
        plot.label(ctx, `Δ = ${c.D}`, 780, 160, { size: 20, weight: 800, mono: true, color: th.text });
        plot.label(ctx, c.slopes.length ? `dy/dx = ${c.slopes.map(s => s.toFixed(2)).join(', ')}` : 'dy/dx complex', 780, 200, { size: 14, weight: 700, mono: true, color: th.text });
        plot.label(ctx, c.type === 'hyperbolic' ? 'needs u and u_t initially' : c.type === 'parabolic' ? 'needs u initially + BCs' : 'needs BCs all round', 780, 240, { size: 13, color: th.muted });
        head.innerHTML = `<span class="ht-pill">CLASSIFY</span><span class="ht-pill ${c.type === 'hyperbolic' ? 'r' : c.type === 'elliptic' ? 'b' : 'g'}">${c.type}</span><span class="ht-pill">A = 1, B = ${B}, C = ${Cc}</span>`;
      } else if (fr.kind === 'examples') {
        P.EXAMPLES.forEach((e, k) => { const c = P.classify(e[1], e[2], e[3]), col = TCOL[c.type], bx = { x: 30 + (k % 3) * 325, y: 30 + Math.floor(k / 3) * 205, w: 140, h: 140 }; charLines(ctx, th, bx, c, col); plot.label(ctx, e[0], bx.x, bx.y + bx.h + 22, { size: 13, weight: 800, color: th.text }); plot.label(ctx, `Δ = ${c.D}`, bx.x + bx.w + 14, bx.y + 40, { size: 14, weight: 800, mono: true, color: th.text }); plot.label(ctx, c.type, bx.x + bx.w + 14, bx.y + 70, { size: 15, weight: 800, color: col }); });
        head.innerHTML = '<span class="ht-pill">EXAMPLES</span><span class="ht-pill r">hyperbolic</span><span class="ht-pill g">parabolic</span><span class="ht-pill b">elliptic</span>';
      } else if (fr.kind === 'separate') {
        [['u_t = u_xx', th.text], ['u(x, t) = X(x) · T(t)', BLUE], ['X(x) T′(t) = X″(x) T(t)', th.text], ['T′(t) / T(t)  =  X″(x) / X(x)  =  −λ', PURPLE], ['X″ + λX = 0,  X(0) = X(1) = 0', AMBER], ['T′ + λT = 0  ⇒  T = e^{−λt}', GREEN]].forEach(([s, c], k) => plot.label(ctx, s, 80, 70 + k * 58, { size: 22, weight: 800, mono: true, color: c }));
        plot.label(ctx, 'depends on t only', 610, 245, { size: 13, color: th.muted }); plot.label(ctx, 'depends on x only', 610, 268, { size: 13, color: th.muted });
        head.innerHTML = '<span class="ht-pill">SEPARATE</span><span class="ht-pill b">u = X·T</span><span class="ht-pill g">two ODEs</span>';
      } else {
        const bx = { x: 70, y: 40, w: 560, h: 330 }, X = x => bx.x + x * bx.w, yr = fr.kind === 'modes' ? 1.2 : 110, Y = v => bx.y + bx.h / 2 - v / yr * bx.h / 2;
        plot.line(ctx, [[bx.x, Y(0)], [bx.x + bx.w, Y(0)]], th.axis, 1.5); plot.line(ctx, [[bx.x, bx.y], [bx.x, bx.y + bx.h]], th.grid, 1); plot.line(ctx, [[bx.x + bx.w, bx.y], [bx.x + bx.w, bx.y + bx.h]], th.grid, 1);
        plot.label(ctx, 'x = 0 (0 °C)', bx.x, bx.y + bx.h + 18, { size: 12, color: th.muted }); plot.label(ctx, 'x = 1 (0 °C)', bx.x + bx.w, bx.y + bx.h + 18, { size: 12, align: 'right', color: th.muted });
        const curve = (fn, col, w, dash) => { const pts = []; for (let k = 0; k <= 300; k++) { const x = k / 300; pts.push([X(x), Y(fn(x))]); } plot.line(ctx, pts, col, w, dash); };
        if (fr.kind === 'modes') {
          for (let n = 1; n <= fr.n; n++) curve(x => Math.sin(n * PI * x), MC[n - 1], n === fr.n ? 3.5 : 1.5, n === fr.n ? null : [5, 4]);
          plot.table(ctx, 680, 60, [['n', 'λₙ', 'Xₙ']].concat([1, 2, 3, 4].slice(0, fr.n).map(n => [String(n), ((n * PI) ** 2).toFixed(2), `sin ${n}πx`])), { colW: [40, 90, 110], rowH: 34, head: true, size: 13, color: (r, c) => r > 0 && c === 0 ? MC[r - 1] : null });
          head.innerHTML = `<span class="ht-pill">EIGENFUNCTIONS</span><span class="ht-pill b">n = ${fr.n}</span>`;
        } else if (fr.kind === 'fit') {
          curve(P.tent, SLATE, 2, [6, 4]);
          for (let n = 1; n <= fr.N; n += 2) curve(x => P.tentB(n) * Math.sin(n * PI * x), VCS.rgba(MC[((n - 1) / 2) % 5], 0.8), 1.2);
          curve(x => P.heatExact(x, 0, fr.N), BLUE, 3.5);
          plot.table(ctx, 680, 60, [['n', 'bₙ']].concat([1, 3, 5, 7, 9].filter(n => n <= fr.N).map(n => [String(n), P.tentB(n).toFixed(3)])), { colW: [50, 120], rowH: 32, head: true, size: 13 });
          head.innerHTML = `<span class="ht-pill">FIT INITIAL DATA</span><span class="ht-pill b">n ≤ ${fr.N}</span>`;
        } else {
          [0, 0.005, 0.02, 0.05, 0.1, 0.2].filter(t => t <= fr.t0).forEach(t => curve(x => P.heatExact(x, t), t === fr.t0 ? RED : VCS.rgba(SLATE, 0.8), t === fr.t0 ? 3.5 : 1.5, t === fr.t0 ? null : [4, 4]));
          const amps = [1, 3, 5, 7].map(n => [n, Math.abs(P.tentB(n)) * Math.exp(-n * n * PI * PI * fr.t0)]);
          amps.forEach(([n, a], k) => { const h = Math.max(1, Math.log10(1 + a * 100) / Math.log10(1 + 8106) * 250); ctx.fillStyle = VCS.rgba(MC[k], 0.6); ctx.fillRect(700 + k * 65, 340 - h, 45, h); plot.label(ctx, `n=${n}`, 722 + k * 65, 360, { size: 12, align: 'center', color: th.text }); plot.label(ctx, a < 0.01 ? a.toExponential(0) : a.toFixed(2), 722 + k * 65, 330 - h, { size: 11, align: 'center', color: th.text }); });
          plot.label(ctx, '|bₙ| e^{−n²π²t} (log height)', 700, 390, { size: 12, color: th.muted });
          head.innerHTML = `<span class="ht-pill">EVOLVE</span><span class="ht-pill r">t = ${fr.t0}</span><span class="ht-pill b">u(½) = ${P.heatExact(0.5, fr.t0).toFixed(2)}</span>`;
        }
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'B (u_xy)', -4, 4, 0.5, B, v => { B = Math.round(v * 2) / 2; kit.setFrames(build(), true); }, v => (Math.round(v * 2) / 2).toFixed(1));
    kit.slider(ctrl, 'C (u_yy)', -3, 3, 0.5, Cc, v => { Cc = Math.round(v * 2) / 2; kit.setFrames(build(), true); }, v => (Math.round(v * 2) / 2).toFixed(1));
    return { frames: build(), render };
  });
})();
