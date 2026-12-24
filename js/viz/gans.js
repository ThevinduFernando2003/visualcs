/* VisualCS simulation — a 1-D GAN: real and generated histograms with the discriminator's curve D(x) at training snapshots, the generator parameters (a, b) moving through parameter space and the value V against −log 4; data select (one peak / two peaks), discriminator-steps slider showing loss of diversity; then simultaneous gradient play on V = x·y spiralling away from the equilibrium; from VCS.aml */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('gans', function (kit) {
    const A = VCS.aml, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Generative adversarial network');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', AMBER = '#d97706', RED = '#dc2626', PURPLE = '#7c3aed';
    let kD = 1, data = 'one';
    function build() {
      const r = VCS.rng(99), real = data === 'two' ? () => (r.next() < 0.5 ? r.normal(2, 0.4) : r.normal(6, 0.4)) : undefined;
      const G = A.gan1d({ kD, real }), f = [], S = G.snaps;
      S.forEach((sn, q) => { if (q % 2 === 0 || q === S.length - 1) f.push({ s: q === 0 ? 1 : q < S.length - 1 ? 2 : 3, G, sn, t: `Iteration ${sn.it}: G(z) = ${sn.a.toFixed(2)}·z + ${sn.b.toFixed(2)} · V(D, G) = ${sn.V.toFixed(3)} (optimum −1.386)`, x: q === 0 ? 'Start: fakes ~ N(0, 1), far from the real data; D separates them easily.' : 'D learns where real data are; G follows D’s gradient towards them.' }); });
      const last = S[S.length - 1];
      f.push({ s: 4, G, sn: last, sum: true, t: data === 'two' ? `Two-peaked data: a linear G can only make one bump, so it ends at N(${last.b.toFixed(2)}, ${last.a.toFixed(2)}²), between and across the peaks` : `With ${kD} D-step(s) per G-step: final spread a = ${last.a.toFixed(3)} vs real 0.6${last.a < 0.4 ? ' — diversity lost (collapse towards one value)' : ''}`, x: 'A generator that is too weak, or a discriminator that is too strong, both reduce how much of the real distribution is covered.' });
      const B = A.bilinearGame(1, 0, 0.2, 40);
      f.push({ s: 5, B, t: `Simultaneous steps on V = x·y (η = 0.2): radius 1 → ${B.r.toFixed(3)} after 40 steps; equilibrium (0, 0) is never reached`, x: 'Each player follows its own gradient; together they circle and drift outwards.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.sn) {
        const sn = fr.sn, lo = -3, hi = 9, bins = 48, bx = 50, by = 30, bw = 620, bh = 330, X = x => bx + (x - lo) / (hi - lo) * bw;
        const hr = A.histogram(sn.real, lo, hi, bins), hf = A.histogram(sn.fake, lo, hi, bins), mx = Math.max(0.8, ...hr, ...hf), w = bw / bins;
        hr.forEach((v, q) => { ctx.save(); ctx.fillStyle = VCS.rgba(BLUE, 0.45); ctx.fillRect(bx + q * w, by + bh - v / mx * bh, w - 1, v / mx * bh); ctx.restore(); });
        hf.forEach((v, q) => { ctx.save(); ctx.fillStyle = VCS.rgba(RED, 0.45); ctx.fillRect(bx + q * w, by + bh - v / mx * bh, w - 1, v / mx * bh); ctx.restore(); });
        const [w1, w2, c] = sn.w, Dx = x => 1 / (1 + Math.exp(-(w1 * x * 0.25 + w2 * (x * 0.25) ** 2 + c))), pts = [];
        for (let x = lo; x <= hi; x += 0.1) pts.push([X(x), by + bh - Dx(x) * bh]);
        plot.line(ctx, pts, GREEN, 3); plot.line(ctx, [[bx, by + bh / 2], [bx + bw, by + bh / 2]], VCS.rgba(GREEN, 0.5), 1, [5, 4]);
        plot.label(ctx, 'D = ½', bx + bw - 4, by + bh / 2 - 6, { size: 11, align: 'right', color: GREEN, weight: 800 });
        for (let x = -2; x <= 8; x += 2) plot.label(ctx, String(x), X(x), by + bh + 18, { size: 12, align: 'center', color: th.muted });
        [['■ real data', BLUE], ['■ generated G(z)', RED], ['— discriminator D(x)', GREEN]].forEach(([n, c2], q) => plot.label(ctx, n, bx + 8 + q * 170, by + 14, { size: 13, weight: 800, color: c2 }));
        const S = fr.G.snaps, px = 720, py = 40, pw = 250, ph = 160, ax = v => px + (v / 6) * pw, ay = v => py + ph - (v / 2.2) * ph;
        ctx.save(); ctx.strokeStyle = th.grid; ctx.strokeRect(px, py, pw, ph); ctx.restore();
        plot.label(ctx, 'generator (b, a)', px, py - 10, { size: 12, weight: 800, color: th.muted });
        S.forEach((s, q) => { if (q && s.it <= sn.it) plot.line(ctx, [[ax(S[q - 1].b), ay(S[q - 1].a)], [ax(s.b), ay(s.a)]], PURPLE, 2); });
        plot.circle(ctx, ax(data === 'two' ? 4 : 4), ay(data === 'two' ? 2.04 : 0.6), 7, BLUE, { lw: 3 }); plot.circle(ctx, ax(sn.b), ay(sn.a), 6, RED, { fill: RED });
        plot.label(ctx, data === 'two' ? 'target: mean 4, sd ≈ 2 (but two peaks)' : 'target (4, 0.6)', px, py + ph + 18, { size: 11, color: BLUE });
        const vy = 270, vh = 110; plot.label(ctx, 'value V(D, G)', px, vy - 8, { size: 12, weight: 800, color: th.muted });
        const vmin = Math.min(...S.map(s => s.V), -1.8), vmax = Math.max(...S.map(s => s.V), -0.6), VY = v => vy + vh - (v - vmin) / (vmax - vmin) * vh;
        S.forEach((s, q) => { if (q && s.it <= sn.it) plot.line(ctx, [[px + (q - 1) / (S.length - 1) * pw, VY(S[q - 1].V)], [px + q / (S.length - 1) * pw, VY(s.V)]], AMBER, 2); });
        plot.line(ctx, [[px, VY(-Math.log(4))], [px + pw, VY(-Math.log(4))]], GREEN, 1.5, [5, 4]); plot.label(ctx, '−log 4', px + pw, VY(-Math.log(4)) - 5, { size: 11, align: 'right', color: GREEN });
        head.innerHTML = `<span class="ht-pill">${fr.sum ? 'RESULT' : 'TRAINING'}</span><span class="ht-pill b">iteration ${sn.it}</span><span class="ht-pill g">${kD} D-step${kD > 1 ? 's' : ''} per G-step</span>`;
      } else if (fr.B) {
        const P = fr.B.P, cx = 500, cy = 215, sc = 80;
        plot.line(ctx, [[cx - 330, cy], [cx + 330, cy]], th.muted, 1); plot.line(ctx, [[cx, cy - 200], [cx, cy + 200]], th.muted, 1);
        plot.circle(ctx, cx, cy, sc, VCS.rgba(GREEN, 0.6), { dash: [5, 4] });
        P.forEach((p, q) => { if (q) plot.line(ctx, [[cx + P[q - 1][0] * sc, cy - P[q - 1][1] * sc], [cx + p[0] * sc, cy - p[1] * sc]], VCS.rgba(PURPLE, 0.3 + 0.7 * q / P.length), 2.5); });
        plot.circle(ctx, cx, cy, 7, GREEN, { fill: GREEN }); plot.label(ctx, 'equilibrium (0, 0)', cx + 10, cy + 20, { size: 13, weight: 800, color: GREEN });
        plot.label(ctx, 'x: minimiser (G)', cx + 300, cy - 8, { size: 12, color: th.muted, align: 'right' }); plot.label(ctx, 'y: maximiser (D)', cx + 8, cy - 190, { size: 12, color: th.muted });
        head.innerHTML = '<span class="ht-pill">NON-CONVERGENCE</span><span class="ht-pill b">V = x·y</span><span class="ht-pill g">radius ×√(1 + η²)</span>';
      }
      calc.textContent = fr.t;
    }
    const l = kit.h('label', { class: 'sim-field' }, 'real data '), s = kit.h('select', { 'aria-label': 'Real data distribution' }); [['one', 'one peak N(4, 0.6²)'], ['two', 'two peaks at 2 and 6']].forEach(([v, n]) => s.appendChild(kit.h('option', { value: v }, n))); s.addEventListener('change', () => { data = s.value; kit.setFrames(build(), true); }); l.appendChild(s); ctrl.appendChild(l);
    kit.slider(ctrl, 'discriminator steps per generator step', 1, 3, 1, kD, v => { kD = +v; kit.setFrames(build(), true); });
    return { frames: build(), render };
  });
})();
