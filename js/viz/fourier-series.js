/* VisualCS simulation — Fourier series: a square, sawtooth or triangle wave rebuilt harmonic by harmonic with each new sine or cosine shown beside the partial sum, the coefficient stems, a zoom on the Gibbs overshoot, log–log coefficient decay for all three waves, and Parseval’s energy filling up (sliders: wave, number of terms N), from VCS.pde */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('fourier-series', function (kit) {
    const P = VCS.pde, plot = VCS.plot, PI = Math.PI;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 440, 'Fourier series');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#94a3b8';
    const KEYS = ['square', 'sawtooth', 'triangle'];
    let wk = 0, N = 9, GT = null;
    const W = () => P.WAVES[KEYS[wk]];
    const term = (w, n, x) => w.a(n) * Math.cos(n * x) + w.b(n) * Math.sin(n * x);
    function build() {
      const w = W(), f = [], nz = []; for (let n = 1; n <= N; n++) if (Math.abs(w.a(n)) + Math.abs(w.b(n)) > 1e-12) nz.push(n);
      f.push({ s: 0, kind: 'fn', t: `${w.name}, period 2π: ${KEYS[wk] === 'triangle' ? 'even → cosines only' : 'odd → sines only'}`, x: 'Symmetry kills half the coefficients before any integral is computed.' });
      f.push({ s: 1, kind: 'coef', t: `coefficients up to n = ${N}: ${nz.map(n => `${w.a(n) ? 'a' : 'b'}${n} = ${(w.a(n) || w.b(n)).toFixed(4)}`).join(', ')}`, x: 'Each is (1/π)∫ f(x)·(cos or sin nx) dx.' });
      const show = nz.length > 8 ? nz.filter((n, k) => k < 5 || k === nz.length - 1) : nz;
      show.forEach(n => f.push({ s: 2, kind: 'sum', n, t: `add n = ${n}: ${w.a(n) ? `${w.a(n).toFixed(4)} cos ${n}x` : `${w.b(n).toFixed(4)} sin ${n}x`} → S_${n}(π/2) = ${P.partial(w, PI / 2, n).toFixed(4)} (f = ${w.f(PI / 2).toFixed(4)})`, x: 'The thin curve is the newest harmonic; the thick one is the running sum.' }));
      const g = P.gibbs(Math.max(N, 1));
      f.push({ s: 3, kind: 'gibbs', g, t: KEYS[wk] === 'triangle' ? `no jumps in |x|: S_${N} stays within ${Math.max(...Array.from({ length: 200 }, (_, k) => Math.abs(P.partial(w, -PI + k * 2 * PI / 199, N) - w.f(-PI + k * 2 * PI / 199)))).toFixed(3)} of f everywhere` : `square-wave partial sum S_${N}: peak ${g.peak.toFixed(4)} at x = ${g.at.toFixed(3)} → overshoot ${(g.overshoot * 100).toFixed(2)} % of the jump`, x: 'At the jump itself the series gives the average; nearby it overshoots by about 9 % for every N.' });
      f.push({ s: 4, kind: 'decay', t: 'coefficient size against n on log–log axes: jumps (square, sawtooth) decay like 1/n, the continuous triangle like 1/n²', x: 'Smoother functions need fewer terms.' });
      const pv = P.parseval(w, N), full = P.parseval(w, 4000);
      f.push({ s: 5, kind: 'parseval', t: `Parseval: (1/π)∫f² = ${full.lhs.toFixed(4)}; first ${N} terms hold ${pv.rhs.toFixed(4)} (${(100 * pv.rhs / full.lhs).toFixed(1)} %)`, x: 'Each harmonic carries aₙ² + bₙ² of the energy.', end: true });
      return f;
    }
    const axes = (ctx, th, box, yr) => { const X = x => box.x + (x + 3 * PI) / (6 * PI) * box.w, Y = y => box.y + box.h / 2 - y / yr * box.h / 2; plot.line(ctx, [[box.x, Y(0)], [box.x + box.w, Y(0)]], th.grid, 1); [-2, -1, 0, 1, 2].forEach(k => { plot.line(ctx, [[X(k * PI), box.y], [X(k * PI), box.y + box.h]], th.grid, 1); plot.label(ctx, k ? `${k}π` : '0', X(k * PI), box.y + box.h + 16, { size: 11, align: 'center', color: th.muted }); }); return { X, Y }; };
    const curve = (ctx, A, fn, col, w, dash, a = -3 * PI, b = 3 * PI) => { const pts = []; for (let k = 0; k <= 900; k++) { const x = a + (b - a) * k / 900; pts.push([A.X(x), A.Y(fn(x))]); } plot.line(ctx, pts, col, w, dash); };
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), w = W(), yr = KEYS[wk] === 'square' ? 1.5 : 3.8, box = { x: 50, y: 20, w: 900, h: 370 };
      if (fr.kind === 'fn' || fr.kind === 'sum') {
        const A = axes(ctx, th, box, yr);
        curve(ctx, A, w.f, SLATE, 2, [6, 4]);
        if (fr.kind === 'sum') { curve(ctx, A, x => term(w, fr.n, x), AMBER, 1.5); curve(ctx, A, x => P.partial(w, x, fr.n), BLUE, 3); }
        else curve(ctx, A, w.f, BLUE, 3);
        head.innerHTML = `<span class="ht-pill">${fr.kind === 'fn' ? 'FUNCTION' : 'PARTIAL SUM'}</span><span class="ht-pill b">${w.name}</span>${fr.n ? `<span class="ht-pill g">S_${fr.n}</span>` : ''}`;
      } else if (fr.kind === 'coef') {
        const box2 = { x: 70, y: 30, w: 860, h: 340 }, vals = []; for (let n = 1; n <= N; n++) vals.push([n, w.a(n) || w.b(n)]);
        const mx = Math.max(...vals.map(v => Math.abs(v[1])), 0.1), X = n => box2.x + (n - 0.5) / N * box2.w, Y = v => box2.y + box2.h / 2 - v / mx * box2.h / 2 * 0.9;
        plot.line(ctx, [[box2.x, Y(0)], [box2.x + box2.w, Y(0)]], th.axis, 1.5);
        vals.forEach(([n, v]) => { plot.line(ctx, [[X(n), Y(0)], [X(n), Y(v)]], w.a(n) ? GREEN : BLUE, 4); plot.circle(ctx, X(n), Y(v), 5, w.a(n) ? GREEN : BLUE, { fill: w.a(n) ? GREEN : BLUE }); if (N <= 21) plot.label(ctx, String(n), X(n), box2.y + box2.h + 16, { size: 11, align: 'center', color: th.muted }); if (Math.abs(v) > 1e-9 && N <= 15) plot.label(ctx, v.toFixed(3), X(n), Y(v) + (v > 0 ? -10 : 20), { size: 11, align: 'center', weight: 700, color: th.text }); });
        head.innerHTML = `<span class="ht-pill">COEFFICIENTS</span><span class="ht-pill b">${KEYS[wk] === 'triangle' ? 'aₙ (cos)' : 'bₙ (sin)'}</span><span class="ht-pill g">n ≤ ${N}</span>`;
      } else if (fr.kind === 'gibbs') {
        const sq = KEYS[wk] === 'triangle' ? w : P.WAVES.square, zb = { x: 80, y: 30, w: 520, h: 360 }, xr = [-0.6, 0.6], yr2 = [-1.4, 1.4];
        const X = x => zb.x + (x - xr[0]) / (xr[1] - xr[0]) * zb.w, Y = y => zb.y + zb.h - (y - yr2[0]) / (yr2[1] - yr2[0]) * zb.h;
        [-1, 0, 1, 1.179].forEach(v => { plot.line(ctx, [[zb.x, Y(v)], [zb.x + zb.w, Y(v)]], v === 1.179 ? RED : th.grid, 1, v === 1.179 ? [5, 4] : null); plot.label(ctx, v.toFixed(v === 1.179 ? 3 : 0), zb.x - 8, Y(v) + 4, { size: 11, align: 'right', color: v === 1.179 ? RED : th.muted }); });
        const pts = [], fpts = []; for (let k = 0; k <= 600; k++) { const x = xr[0] + (xr[1] - xr[0]) * k / 600; pts.push([X(x), Y(P.partial(sq, x, N))]); fpts.push([X(x), Y(sq.f(x))]); }
        plot.line(ctx, fpts, SLATE, 2, [6, 4]); plot.line(ctx, pts, BLUE, 3);
        if (sq === P.WAVES.square) { plot.circle(ctx, X(fr.g.at), Y(fr.g.peak), 7, RED, { fill: RED }); plot.label(ctx, `peak ${fr.g.peak.toFixed(4)}`, X(fr.g.at) + 10, Y(fr.g.peak) - 8, { size: 13, weight: 800, color: RED, bg: th.surface }); plot.circle(ctx, X(0), Y(0), 6, GREEN, { fill: GREEN }); plot.label(ctx, 'S(0) = 0 = average', X(0) + 10, Y(0) + 20, { size: 12, weight: 700, color: GREEN }); }
        plot.table(ctx, 660, 60, [['N', 'peak', 'overshoot']].concat(GT || (GT = [5, 11, 21, 51, 101].map(n => { const g = P.gibbs(n); return [String(n), g.peak.toFixed(4), (g.overshoot * 100).toFixed(2) + ' %']; }))), { colW: [60, 100, 110], rowH: 34, head: true, size: 13 });
        plot.label(ctx, 'zoom on the jump at x = 0 (square wave)', 660, 300, { size: 13, color: th.muted });
        head.innerHTML = `<span class="ht-pill">GIBBS</span><span class="ht-pill r">≈ 8.95 %</span><span class="ht-pill b">N = ${N}</span>`;
      } else if (fr.kind === 'decay') {
        const bx = { x: 90, y: 30, w: 820, h: 340 }, X = n => bx.x + Math.log10(n) / 2 * bx.w, Y = v => bx.y + (-Math.log10(v)) / 4 * bx.h;
        for (let e = 0; e <= 4; e++) { plot.line(ctx, [[bx.x, Y(10 ** -e)], [bx.x + bx.w, Y(10 ** -e)]], th.grid, 1); plot.label(ctx, `1e−${e}`, bx.x - 8, Y(10 ** -e) + 4, { size: 11, align: 'right', color: th.muted }); }
        [1, 3, 10, 30, 100].forEach(n => plot.label(ctx, String(n), X(n), bx.y + bx.h + 16, { size: 11, align: 'center', color: th.muted }));
        [['square', BLUE], ['sawtooth', AMBER], ['triangle', GREEN]].forEach(([k, c]) => { const ww = P.WAVES[k]; for (let n = 1; n <= 99; n++) { const v = Math.abs(ww.a(n)) + Math.abs(ww.b(n)); if (v > 1e-12) plot.circle(ctx, X(n), Y(v), 3.5, c, { fill: c }); } plot.label(ctx, ww.name, X(1) + 30, Y(Math.abs(ww.a(1)) + Math.abs(ww.b(1))) - 8 + (k === 'sawtooth' ? -12 : 0), { size: 13, weight: 800, color: c }); });
        plot.label(ctx, 'slope −1 (jumps)', X(30), Y(4 / (30 * PI)) - 14, { size: 13, weight: 700, color: th.text }); plot.label(ctx, 'slope −2 (corners)', X(20), Y(4 / (PI * 400)) + 24, { size: 13, weight: 700, color: th.text });
        head.innerHTML = '<span class="ht-pill">DECAY</span><span class="ht-pill b">1/n</span><span class="ht-pill g">1/n²</span>';
      } else {
        const full = P.parseval(w, 4000).lhs, bx = { x: 90, y: 40, w: 820, h: 300 }; let cum = w.a0 * w.a0 / 2; const cols = [];
        for (let n = 1; n <= N; n++) { cum += w.a(n) ** 2 + w.b(n) ** 2; cols.push(cum); }
        const bw = bx.w / N;
        cols.forEach((v, k) => { const h = v / full * bx.h; ctx.fillStyle = VCS.rgba(PURPLE, 0.45); ctx.fillRect(bx.x + k * bw + 2, bx.y + bx.h - h, bw - 4, h); if (N <= 21) plot.label(ctx, String(k + 1), bx.x + k * bw + bw / 2, bx.y + bx.h + 16, { size: 11, align: 'center', color: th.muted }); });
        plot.line(ctx, [[bx.x, bx.y], [bx.x + bx.w, bx.y]], RED, 2, [6, 4]); plot.label(ctx, `(1/π)∫f² = ${full.toFixed(4)}`, bx.x + bx.w - 4, bx.y - 8, { size: 13, weight: 800, align: 'right', color: RED });
        plot.label(ctx, `a₀²/2 + Σ_{n≤N}(aₙ² + bₙ²), N = 1…${N}`, bx.x, 400, { size: 13, color: th.muted });
        head.innerHTML = `<span class="ht-pill">PARSEVAL</span><span class="ht-pill b">${(100 * cols[cols.length - 1] / full).toFixed(1)} % of energy</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'wave', 1, 3, 1, wk + 1, v => { wk = Math.round(v) - 1; kit.setFrames(build(), true); }, v => P.WAVES[KEYS[Math.round(v) - 1]].name);
    kit.slider(ctrl, 'terms N', 1, 41, 1, N, v => { N = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
