/* VisualCS simulation — the wave equation: a plucked string splitting into two half-height copies (d’Alembert) that reflect inverted from the fixed ends, the same motion as standing-wave modes with their energy shares, the leapfrog scheme against the exact solution, and the CFL cone with growth curves for Courant numbers below, at and above 1 (sliders: plucking point, Courant number), from VCS.pde */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('wave-equation', function (kit) {
    const P = VCS.pde, plot = VCS.plot, PI = Math.PI;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 440, 'Wave equation');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#94a3b8';
    const MC = [BLUE, RED, GREEN, PURPLE, AMBER, SLATE];
    let p = 0.3, Cn = 0.8;
    const N = 20, DX = 1 / N;
    function build() {
      const f = x => P.pluck(x, p), xs = P.grid(N), f0 = xs.map(f), out = [];
      out.push({ s: 0, kind: 'string', tm: 0, t: `string plucked at x = ${p} to height 1 and released from rest; u_tt = c²u_xx with c = 1, ends fixed`, x: 'Acceleration follows curvature: the kink accelerates downward, straight parts do not move at first.' });
      [0.1, 0.25, 0.4, 0.6, 0.8, 1].forEach(t => out.push({ s: 1, kind: 'string', tm: t, split: true, t: `t = ${t}: u = ½[f(x − t) + f(x + t)]; the two half-height copies have moved ${t} to the right and left`, x: 'Dashed: the right- and left-moving halves (odd extension beyond the ends). Solid: their sum.' }));
      [1.25, 1.5, 1.75, 2].forEach(t => out.push({ s: 2, kind: 'string', tm: t, split: true, t: `t = ${t}: ${t === 2 ? 'both copies have reflected twice and the original shape is back (period 2L/c = 2)' : 'each copy reflects at a fixed end upside down and heads back'}`, x: 'Fixed ends act like a mirror that also flips the sign.' }));
      const A = [1, 2, 3, 4, 5, 6].map(n => P.pluckB(n, p)), E = P.energyShare(6, p);
      [0, 0.3, 0.6].forEach(t => out.push({ s: 3, kind: 'modes', tm: t, A, E, t: `standing waves Aₙ sin(nπx) cos(nπt), t = ${t}: A = ${A.map(v => v.toFixed(3)).join(', ')}; energy ${E.map(v => (v * 100).toFixed(1) + ' %').join(', ')}`, x: `Mode n has frequency n/2: harmonics. Modes with a node at x = ${p} are missing.` }));
      const K = Math.round(2 / (Cn * DX)), run = P.waveFD(f0, Cn, K);
      [0.25, 0.5, 1, 1.5, 2].forEach(t => { const k = Math.min(K, Math.round(t / (Cn * DX))), tt = k * Cn * DX, err = Math.max(...xs.map((x, i) => Math.abs(run[k][i] - P.dAlembert(f, x, tt)))); out.push({ s: 4, kind: 'fd', u: run[k], tm: tt, t: `leapfrog, C = cΔt/Δx = ${Cn}, step ${k}, t = ${tt.toFixed(3)}: max error ${err < 1e3 ? err.toFixed(4) : err.toExponential(2)}`, x: Cn > 1 ? 'C > 1: information outruns the grid and the sawtooth mode grows.' : Cn === 1 ? 'C = 1: the scheme is exact on the grid.' : 'C < 1: stable but dispersive — ripples behind the corners.' }); });
      const grow = [0.5, 1, 1.1, Cn].map(c => { const W = P.waveFD(f0, c, 60); return [c, W.map(u => Math.max(...u.map(Math.abs)))]; });
      out.push({ s: 5, kind: 'cfl', grow, t: `CFL: the grid cone (one cell per step) must contain the true cone x ± ct; C = ${Cn} → ${Cn <= 1 ? 'stable' : 'unstable'}; after 60 steps max |u| = ${grow[3][1][60].toExponential(2)}`, x: 'Numerical domain of dependence ⊇ physical domain of dependence.', end: true });
      return out;
    }
    const box = { x: 60, y: 30, w: 620, h: 330 }, X = x => box.x + x * box.w;
    function axes(ctx, th, yr) { const Y = v => box.y + box.h / 2 - v / yr * box.h / 2; plot.line(ctx, [[box.x, Y(0)], [box.x + box.w, Y(0)]], th.axis, 1.5); [[box.x, Y(0)], [box.x + box.w, Y(0)]].forEach(([x, y]) => { ctx.fillStyle = th.text; ctx.fillRect(x - 4, y - 12, 8, 24); }); [0, 0.5, 1].forEach(v => plot.label(ctx, String(v), X(v), box.y + box.h + 16, { size: 11, align: 'center', color: th.muted })); return Y; }
    function curve(ctx, Y, fn, col, w, dash) { const pts = []; for (let k = 0; k <= 300; k++) { const x = k / 300; pts.push([X(x), Y(fn(x))]); } plot.line(ctx, pts, col, w, dash); }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), f = x => P.pluck(x, p);
      if (fr.kind === 'string') {
        const Y = axes(ctx, th, 1.2);
        if (fr.split) { curve(ctx, Y, x => 0.5 * P.oddExt(f, x - fr.tm), AMBER, 2, [6, 4]); curve(ctx, Y, x => 0.5 * P.oddExt(f, x + fr.tm), PURPLE, 2, [6, 4]); }
        else { curve(ctx, Y, f, SLATE, 1); plot.arrow(ctx, X(p), Y(1) + 8, X(p), Y(1) + 60, RED, { w: 2.5 }); plot.label(ctx, 'u_xx < 0 → accelerates down', X(p) + 10, Y(1) + 40, { size: 13, weight: 700, color: RED }); }
        curve(ctx, Y, x => P.dAlembert(f, x, fr.tm), BLUE, 4);
        plot.label(ctx, `t = ${fr.tm}`, 720, 60, { size: 20, weight: 800, color: th.text });
        if (fr.split) { plot.label(ctx, '— — moving right ½f(x − t)', 720, 100, { size: 13, weight: 700, color: AMBER }); plot.label(ctx, '— — moving left ½f(x + t)', 720, 124, { size: 13, weight: 700, color: PURPLE }); plot.label(ctx, '—— string = sum', 720, 148, { size: 13, weight: 700, color: BLUE }); }
        head.innerHTML = `<span class="ht-pill">${fr.s === 0 ? 'MODEL' : fr.s === 1 ? 'D’ALEMBERT' : 'REFLECTION'}</span><span class="ht-pill b">t = ${fr.tm}</span><span class="ht-pill">pluck at ${p}</span>`;
      } else if (fr.kind === 'modes') {
        const Y = axes(ctx, th, 1.2);
        fr.A.forEach((a, k) => { const n = k + 1; curve(ctx, Y, x => a * Math.cos(n * PI * fr.tm) * Math.sin(n * PI * x), MC[k], 1.4, [4, 3]); });
        curve(ctx, Y, x => fr.A.reduce((s, a, k) => s + a * Math.cos((k + 1) * PI * fr.tm) * Math.sin((k + 1) * PI * x), 0), BLUE, 4);
        fr.E.forEach((e, k) => { const h = e * 260; ctx.fillStyle = VCS.rgba(MC[k], 0.6); ctx.fillRect(720 + k * 42, 330 - h, 32, h); plot.label(ctx, String(k + 1), 736 + k * 42, 350, { size: 12, align: 'center', color: th.text }); plot.label(ctx, (e * 100).toFixed(0) + '%', 736 + k * 42, 322 - h, { size: 11, align: 'center', color: th.text }); });
        plot.label(ctx, 'energy per harmonic', 720, 380, { size: 12, color: th.muted }); plot.label(ctx, `t = ${fr.tm}`, 720, 60, { size: 20, weight: 800, color: th.text });
        head.innerHTML = `<span class="ht-pill">NORMAL MODES</span><span class="ht-pill b">fₙ = n/2</span><span class="ht-pill g">fundamental ${(fr.E[0] * 100).toFixed(0)} %</span>`;
      } else if (fr.kind === 'fd') {
        const big = Math.max(...fr.u.map(Math.abs)), yr = big > 1.3 ? big * 1.1 : 1.2, Y = axes(ctx, th, yr);
        curve(ctx, Y, x => P.dAlembert(f, x, fr.tm), GREEN, 3);
        const xs = P.grid(N); plot.line(ctx, xs.map((x, k) => [X(x), Y(fr.u[k])]), Cn > 1 ? RED : BLUE, 1.5); xs.forEach((x, k) => plot.circle(ctx, X(x), Y(fr.u[k]), 4, Cn > 1 ? RED : BLUE, { fill: Cn > 1 ? RED : BLUE }));
        plot.label(ctx, `t = ${fr.tm.toFixed(3)}`, 720, 60, { size: 20, weight: 800, color: th.text }); plot.label(ctx, '● leapfrog  — exact', 720, 90, { size: 13, color: th.muted });
        head.innerHTML = `<span class="ht-pill">LEAPFROG</span><span class="ht-pill b">C = ${Cn}</span><span class="ht-pill ${Cn > 1 ? 'r' : 'g'}">${Cn > 1 ? 'CFL violated' : 'stable'}</span>`;
      } else {
        const ox = 60, oy = 330, cw = 36, ch = 36;
        for (let k = 0; k <= 5; k++) for (let j = -5; j <= 5; j++) plot.circle(ctx, ox + 200 + j * cw, oy - k * ch, 3, th.grid, { fill: th.grid });
        plot.line(ctx, [[ox + 200, oy - 5 * ch], [ox + 200 - 5 * cw, oy]], AMBER, 3); plot.line(ctx, [[ox + 200, oy - 5 * ch], [ox + 200 + 5 * cw, oy]], AMBER, 3);
        [-1, 1].forEach(d => plot.line(ctx, [[ox + 200, oy - 5 * ch], [ox + 200 + d * 5 * Cn * cw, oy]], RED, 2.5, [6, 4]));
        plot.label(ctx, 'grid cone (1 cell / step)', ox, 40, { size: 13, weight: 800, color: AMBER }); plot.label(ctx, `true cone x ± ct (C = ${Cn})`, ox, 62, { size: 13, weight: 800, color: RED });
        const bx = { x: 520, y: 40, w: 440, h: 300 }, Lg = v => Math.log10(Math.max(v, 1e-3)), Yg = v => bx.y + bx.h - (Lg(v) + 1) / 22 * bx.h, Xg = k => bx.x + k / 60 * bx.w;
        [0, 5, 10, 15, 20].forEach(e => { plot.line(ctx, [[bx.x, Yg(10 ** e)], [bx.x + bx.w, Yg(10 ** e)]], th.grid, 1); plot.label(ctx, `1e${e}`, bx.x - 6, Yg(10 ** e) + 4, { size: 11, align: 'right', color: th.muted }); });
        fr.grow.forEach(([c, g], k) => { plot.line(ctx, g.map((v, j) => [Xg(j), Yg(v)]), k === 3 ? BLUE : [GREEN, SLATE, RED][k], k === 3 ? 3.5 : 2, k === 3 ? null : [5, 4]); plot.label(ctx, `C = ${c}`, Xg(60) - 4, Yg(g[60]) - 6 - (g[60] < 100 ? (k === 3 ? 44 : k * 15) : 0), { size: 12, weight: 800, align: 'right', color: k === 3 ? BLUE : [GREEN, SLATE, RED][k] }); });
        plot.label(ctx, 'max |u| over 60 steps (log)', bx.x, bx.y + bx.h + 24, { size: 12, color: th.muted });
        head.innerHTML = `<span class="ht-pill">CFL</span><span class="ht-pill b">C = ${Cn}</span><span class="ht-pill ${Cn > 1 ? 'r' : 'g'}">${Cn > 1 ? 'unstable' : 'stable'}</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'plucking point p', 0.1, 0.9, 0.05, p, v => { p = Math.round(v * 20) / 20; kit.setFrames(build(), true); }, v => (Math.round(v * 20) / 20).toFixed(2));
    kit.slider(ctrl, 'Courant number C', 0.3, 1.2, 0.05, Cn, v => { Cn = Math.round(v * 20) / 20; kit.setFrames(build(), true); }, v => (Math.round(v * 20) / 20).toFixed(2));
    return { frames: build(), render };
  });
})();
