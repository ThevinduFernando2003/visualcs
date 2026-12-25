/* VisualCS simulation — fuzzy sets: a crisp threshold against a fuzzy curve, triangular / trapezoidal / Gaussian / bell membership functions evaluated at x (slider), the discrete warm set with support, core, height and cardinality, α-cuts on bars and on the continuous curve (slider: α), and hedges very / somewhat, from VCS.fz */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('fuzzy-sets-membership', function (kit) {
    const F = VCS.fz, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Fuzzy sets and membership');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#94a3b8';
    let x = 22, alpha = 0.5;
    const X0 = 90, Y0 = 360, W = 820, H = 280, XMAX = 40;
    const px = v => X0 + v / XMAX * W, py = m => Y0 - m * H;
    const warm = F.tri(15, 25, 35);
    const SHAPES = [['triangular', 'tri(15, 25, 35)', F.tri(15, 25, 35)], ['trapezoidal', 'trap(10, 20, 30, 40)', F.trap(10, 20, 30, 40)], ['Gaussian', 'gauss(c = 25, σ = 5)', F.gauss(25, 5)], ['bell', 'bell(a = 6, b = 3, c = 25)', F.bell(6, 3, 25)]];
    function axes(ctx, th) {
      plot.line(ctx, [[X0, Y0], [X0 + W, Y0]], th.axis, 1.5); plot.line(ctx, [[X0, Y0], [X0, Y0 - H - 10]], th.axis, 1.5);
      for (let v = 0; v <= XMAX; v += 5) plot.label(ctx, `${v}`, px(v), Y0 + 18, { size: 11, align: 'center', color: th.muted });
      [0, 0.5, 1].forEach(m => plot.label(ctx, m.toFixed(1), X0 - 8, py(m) + 4, { size: 11, align: 'right', color: th.muted }));
      plot.label(ctx, 'μ', X0 - 8, Y0 - H - 14, { size: 13, weight: 800, align: 'right', color: th.text }); plot.label(ctx, 'temperature °C', X0 + W, Y0 + 36, { size: 12, align: 'right', color: th.muted });
    }
    const curve = (ctx, f, c, w = 3, dash) => { const p = []; for (let v = 0; v <= XMAX; v += 0.25) p.push([px(v), py(f(v))]); if (dash) { ctx.save(); ctx.setLineDash([6, 5]); plot.line(ctx, p, c, w); ctx.restore(); } else plot.line(ctx, p, c, w); };
    const marker = (ctx, f, c, th) => { const m = f(x); plot.line(ctx, [[px(x), Y0], [px(x), py(m)]], th.muted, 1); plot.line(ctx, [[X0, py(m)], [px(x), py(m)]], th.muted, 1); plot.circle(ctx, px(x), py(m), 7, c, { fill: c }); plot.label(ctx, `μ(${x}) = ${(Math.round(m * 1e4) / 1e4)}`, px(x) + 12, py(m) - 10, { size: 14, weight: 800, color: c, bg: true }); };
    function build() {
      const f = [], p = F.props(F.WARM), cut = F.alphaCut(F.WARM, alpha);
      f.push({ s: 0, kind: 'crisp', t: `Crisp “warm” (x ≥ 25): χ(${x}) = ${x >= 25 ? 1 : 0} · fuzzy warm tri(15,25,35): μ(${x}) = ${Math.round(warm(x) * 1e4) / 1e4}`, x: 'The crisp set jumps at one value; the fuzzy set changes gradually.' });
      SHAPES.forEach(([n, l, fn], k) => f.push({ s: 1, kind: 'mf', k, t: `${n} ${l}: μ(${x}) = ${Math.round(fn(x) * 1e4) / 1e4}`, x: k === 0 ? 'Linear sides, single peak.' : k === 1 ? 'Flat top: a whole range is fully warm.' : k === 2 ? 'Smooth and never exactly zero.' : 'Flatter top as b grows.' }));
      f.push({ s: 2, kind: 'disc', t: 'Discrete warm = {0/10, 0.2/15, 0.7/20, 1/25, 0.6/30, 0.1/35}', x: '“μ/x” pairs: degree over element, not a division.' });
      f.push({ s: 3, kind: 'feat', t: `support {${p.support.join(', ')}} · core {${p.core.join(', ')}} · height ${p.height} (normal) · |A| = Σμ = ${p.card}`, x: 'Support μ > 0, core μ = 1, height = max μ.' });
      f.push({ s: 4, kind: 'cut', t: `α = ${alpha}: A_α = {${cut.join(', ')}} (μ ≥ α)`, x: 'Raise α and the crisp slice shrinks; the cuts are nested.' });
      f.push({ s: 4, kind: 'ccut', t: `α-cut of tri(15,25,35) at ${alpha}: [${(15 + 10 * alpha).toFixed(1)}, ${(35 - 10 * alpha).toFixed(1)}] — an interval, so the set is convex`, x: 'Every α-cut of a convex set is an interval.' });
      f.push({ s: 5, kind: 'hedge', t: `at ${x} °C: warm ${Math.round(warm(x) * 1e4) / 1e4} · very warm ${F.hedge.very(warm(x))} · somewhat warm ${F.hedge.somewhat(warm(x))}`, x: 'very = μ² concentrates; somewhat = √μ dilates; support and core stay.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'crisp') {
        axes(ctx, th); plot.line(ctx, [[px(0), py(0)], [px(25), py(0)], [px(25), py(1)], [px(40), py(1)]], RED, 3); curve(ctx, warm, BLUE);
        plot.label(ctx, 'crisp x ≥ 25', px(30), py(1) - 10, { size: 13, weight: 800, color: RED }); plot.label(ctx, 'fuzzy warm', px(16), py(0.6), { size: 13, weight: 800, color: BLUE, align: 'right' });
        marker(ctx, warm, BLUE, th); plot.circle(ctx, px(x), py(x >= 25 ? 1 : 0), 6, RED, { fill: RED });
        head.innerHTML = `<span class="ht-pill">CRISP vs FUZZY</span><span class="ht-pill b">χ = ${x >= 25 ? 1 : 0}</span><span class="ht-pill g">μ = ${Math.round(warm(x) * 100) / 100}</span>`;
      } else if (fr.kind === 'mf') {
        axes(ctx, th); SHAPES.forEach(([, , fn], k) => { if (k !== fr.k) curve(ctx, fn, SLATE, 1.5, true); }); const [n, l, fn] = SHAPES[fr.k]; curve(ctx, fn, [BLUE, GREEN, PURPLE, AMBER][fr.k], 3.5); marker(ctx, fn, [BLUE, GREEN, PURPLE, AMBER][fr.k], th);
        plot.label(ctx, l, X0 + 10, Y0 - H - 4, { size: 15, weight: 800, mono: true, color: th.text });
        head.innerHTML = `<span class="ht-pill">MF</span><span class="ht-pill b">${n}</span><span class="ht-pill g">μ = ${Math.round(fn(x) * 100) / 100}</span>`;
      } else if (fr.kind === 'disc' || fr.kind === 'feat' || fr.kind === 'cut') {
        const bw = 90, gx = k => 150 + k * 130;
        plot.line(ctx, [[110, Y0], [930, Y0]], th.axis, 1.5); [0, 0.5, 1].forEach(m => plot.label(ctx, m.toFixed(1), 100, py(m) + 4, { size: 11, align: 'right', color: th.muted }));
        F.U.forEach((u, k) => {
          const m = F.WARM[k], inCut = fr.kind === 'cut' && m >= alpha, col = fr.kind === 'feat' ? (m === 1 ? GREEN : m > 0 ? BLUE : SLATE) : fr.kind === 'cut' ? (inCut ? PURPLE : SLATE) : BLUE;
          ctx.save(); ctx.fillStyle = VCS.rgba(col, 0.3); ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.fillRect(gx(k), py(m), bw, m * H); ctx.strokeRect(gx(k), py(m), bw, m * H); ctx.restore();
          plot.label(ctx, `${u} °C`, gx(k) + bw / 2, Y0 + 20, { size: 13, align: 'center', color: th.text }); plot.label(ctx, `${m}`, gx(k) + bw / 2, py(m) - 8, { size: 14, weight: 800, align: 'center', color: col });
        });
        if (fr.kind === 'feat') { plot.label(ctx, 'core (μ = 1)', gx(3) + bw / 2, py(1) - 28, { size: 13, weight: 800, align: 'center', color: GREEN }); plot.line(ctx, [[gx(1), Y0 + 34], [gx(5) + bw, Y0 + 34]], BLUE, 3); plot.label(ctx, 'support (μ > 0)', gx(3) + bw / 2, Y0 + 52, { size: 13, weight: 800, align: 'center', color: BLUE }); }
        if (fr.kind === 'cut') { plot.line(ctx, [[110, py(alpha)], [930, py(alpha)]], RED, 2); plot.label(ctx, `α = ${alpha}`, 935, py(alpha) + 4, { size: 13, weight: 800, color: RED }); }
        head.innerHTML = fr.kind === 'cut' ? `<span class="ht-pill">α-CUT</span><span class="ht-pill b">α = ${alpha}</span><span class="ht-pill g">${F.alphaCut(F.WARM, alpha).length} elements</span>` : fr.kind === 'feat' ? '<span class="ht-pill">FEATURES</span><span class="ht-pill b">height 1</span><span class="ht-pill g">|A| = 2.6</span>' : '<span class="ht-pill">DISCRETE</span><span class="ht-pill b">6 elements</span><span class="ht-pill g">μ/x pairs</span>';
      } else if (fr.kind === 'ccut') {
        axes(ctx, th); curve(ctx, warm, BLUE); const a = 15 + 10 * alpha, b = 35 - 10 * alpha;
        plot.line(ctx, [[X0, py(alpha)], [X0 + W, py(alpha)]], RED, 1.5); plot.line(ctx, [[px(a), Y0], [px(b), Y0]], PURPLE, 7); plot.line(ctx, [[px(a), py(alpha)], [px(a), Y0]], PURPLE, 1); plot.line(ctx, [[px(b), py(alpha)], [px(b), Y0]], PURPLE, 1);
        plot.label(ctx, `[${a.toFixed(1)}, ${b.toFixed(1)}]`, px(25), Y0 - 14, { size: 15, weight: 800, align: 'center', color: PURPLE, bg: true });
        head.innerHTML = `<span class="ht-pill">α-CUT</span><span class="ht-pill b">interval</span><span class="ht-pill g">convex</span>`;
      } else if (fr.kind === 'hedge') {
        axes(ctx, th); curve(ctx, warm, BLUE); curve(ctx, v => warm(v) ** 2, RED); curve(ctx, v => Math.sqrt(warm(v)), GREEN);
        plot.label(ctx, 'somewhat (√μ)', px(13), py(0.75), { size: 13, weight: 800, color: GREEN, align: 'right' }); plot.label(ctx, 'warm', px(18.2), py(0.45), { size: 13, weight: 800, color: BLUE, align: 'right' }); plot.label(ctx, 'very (μ²)', px(21), py(0.12), { size: 13, weight: 800, color: RED });
        [[warm, BLUE], [v => warm(v) ** 2, RED], [v => Math.sqrt(warm(v)), GREEN]].forEach(([fn, c]) => plot.circle(ctx, px(x), py(fn(x)), 6, c, { fill: c }));
        head.innerHTML = `<span class="ht-pill">HEDGES</span><span class="ht-pill b">very = μ²</span><span class="ht-pill g">somewhat = √μ</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'x (°C)', 0, 40, 1, x, v => { x = Math.round(v); kit.setFrames(build(), true); }, v => Math.round(v) + ' °C');
    kit.slider(ctrl, 'α', 0.1, 1, 0.1, alpha, v => { alpha = Math.round(v * 10) / 10; kit.setFrames(build(), true); }, v => (Math.round(v * 10) / 10).toFixed(1));
    return { frames: build(), render };
  });
})();
