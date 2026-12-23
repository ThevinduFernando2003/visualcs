/* VisualCS simulation — training deep networks: activation histograms and spread through depth for different initialisations, batch normalisation rescuing a bad start, a worked batch-norm example, learning-rate schedules, a learning-rate range test and grid vs random hyper-parameter search (all computed by VCS.train) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('deep-training', function (kit) {
    const T = VCS.train, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Activation statistics, normalisation, learning-rate schedules and hyper-parameter search');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    let depth = 10;
    const box = (x0, y0, w, h, xl, xh, yl, yh) => ({ X: x => x0 + (x - xl) / (xh - xl) * w, Y: y => y0 + h - (Math.max(yl, Math.min(yh, y)) - yl) / (yh - yl) * h, x0, y0, w, h });
    function axes(ctx, b, xt, yt, xl, yl, fx) { const th = plot.theme(); plot.line(ctx, [[b.x0, b.y0 + b.h], [b.x0 + b.w, b.y0 + b.h]], th.axis, 1); plot.line(ctx, [[b.x0, b.y0], [b.x0, b.y0 + b.h]], th.axis, 1); xt.forEach(x => plot.label(ctx, fx ? fx(x) : String(x), b.X(x), b.y0 + b.h + 15, { size: 10, align: 'center', color: th.muted })); yt.forEach(y => plot.label(ctx, String(y), b.x0 - 6, b.Y(y) + 4, { size: 10, align: 'right', color: th.muted })); if (xl) plot.label(ctx, xl, b.x0 + b.w, b.y0 + b.h + 30, { size: 11, weight: 800, align: 'right' }); if (yl) plot.label(ctx, yl, b.x0, b.y0 - 6, { size: 11, weight: 800 }); }
    const CASES = [['small', 'tanh', false, 'tiny weights N(0, 0.01²), tanh', 'Activations shrink about 100× per layer: by layer 3 everything is ~0, and so are the gradients.'], ['large', 'tanh', false, 'large weights N(0, 1), tanh', 'Pre-activations have variance ≈ 64, so tanh is pinned at ±1 — saturated units pass almost no gradient.'], ['xavier', 'tanh', false, 'Xavier N(0, 1/n), tanh', 'Var(w) = 1/n keeps the spread of activations similar from layer to layer: a trainable start.'], ['xavier', 'relu', false, 'Xavier N(0, 1/n), ReLU', 'ReLU zeroes half of its inputs, so with Xavier the variance halves at every layer and the signal fades.'], ['he', 'relu', false, 'He N(0, 2/n), ReLU', 'Doubling the variance compensates for ReLU: the activations keep their scale all the way down.']];
    function build() {
      return [
        ...CASES.map((c, k) => ({ s: k < 2 ? 0 : 1, ph: 'init', c, t: `Initialisation: ${c[3]}`, x: c[4] })),
        { s: 2, ph: 'bnfix', t: 'Batch norm rescues the badly initialised tanh network', x: 'Same N(0, 1) weights, but each unit is normalised over the mini-batch before tanh. The spread stays constant and saturation nearly disappears.' },
        { s: 2, ph: 'bn', t: 'Batch normalisation of one unit over a mini-batch of 4', x: 'Subtract the batch mean, divide by the batch standard deviation, then scale by γ and shift by β (both learned). At inference, running averages replace batch statistics.' },
        { s: 3, ph: 'sched', t: 'Learning-rate schedules over 100 epochs', x: 'Constant, step decay (÷10 every 30 epochs), exponential decay and cosine annealing after a 5-epoch linear warm-up. Large steps early explore; small steps late settle.' },
        { s: 4, ph: 'range', t: 'Learning-rate range test', x: 'Train for 120 mini-batches while multiplying η by a constant factor each step. The loss barely moves at tiny η, falls fastest in a middle band, then explodes. Choose η₀ in the steep region, below the explosion.' },
        { s: 5, ph: 'search', t: 'Grid vs random search with 9 trials', x: 'Validation accuracy depends mostly on the learning rate (horizontal). The 3 × 3 grid tests only 3 learning rates; random search tests 9 and lands closer to the best band.', end: true }
      ];
    }
    function draw(i, fr, t) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      head.innerHTML = `<span class="ht-pill">${depth} layers × 64 units</span><span class="ht-pill b">100 random inputs</span><span class="ht-pill g">He: Var(w) = 2/n</span><span class="ht-pill">Xavier: Var(w) = 1/n</span>`;
      if (fr.ph === 'init' || fr.ph === 'bnfix') {
        const c = fr.ph === 'bnfix' ? ['large', 'tanh', true, 'N(0, 1) + BatchNorm, tanh'] : fr.c, st = T.layerStats(c[0], c[1], c[2], depth), show = [0, Math.floor((depth - 1) / 2), depth - 1];
        show.forEach((l, q) => {
          const b = box(40 + q * 215, 30, 190, 200, -1.2, 1.2, 0, 1), h = st[l].hist, mx = Math.max(...h, 1e-9);
          axes(ctx, b, [-1, 0, 1], [], `layer ${l + 1}`);
          h.forEach((v, k) => { ctx.save(); ctx.fillStyle = VCS.rgba(c[1] === 'tanh' ? PURPLE : BLUE, 0.75); const bw = b.w / 24; ctx.fillRect(b.x0 + k * bw + 1, b.y0 + b.h - v / mx * b.h, bw - 2, v / mx * b.h); ctx.restore(); });
          plot.label(ctx, `std ${st[l].std.toFixed(3)}`, b.x0 + b.w / 2, b.y0 + 14, { size: 11, weight: 800, align: 'center', bg: th.surface });
        });
        const g = box(700, 30, 270, 200, 1, depth, 0, 1); axes(ctx, g, [1, Math.ceil(depth / 2), depth], [0, 0.5, 1], 'layer', 'std');
        plot.line(ctx, st.map((s, l) => [g.X(l + 1), g.Y(s.std)]), c[2] ? GREEN : RED, 2.6); st.forEach((s, l) => { ctx.save(); ctx.fillStyle = c[2] ? GREEN : RED; ctx.beginPath(); ctx.arc(g.X(l + 1), g.Y(s.std), 3.5, 0, 7); ctx.fill(); ctx.restore(); });
        const sat = st[depth - 1].sat; ctx.save(); ctx.fillStyle = VCS.rgba(c[1] === 'tanh' ? RED : GREY, 0.7); ctx.fillRect(700, 300, 270 * sat, 24); ctx.strokeStyle = th.grid; ctx.strokeRect(700, 300, 270, 24); ctx.restore();
        plot.label(ctx, `${c[1] === 'tanh' ? 'saturated (|a| > 0.99)' : 'dead (a = 0)'} at layer ${depth}: ${(100 * sat).toFixed(1)} %`, 700, 292, { size: 12, weight: 800 });
        plot.label(ctx, c[3], 40, 290, { size: 15, weight: 800, color: c[2] ? GREEN : PURPLE });
        calc.textContent = 'activation std per layer: ' + st.map(s => s.std.toFixed(3)).join(', ');
        return;
      }
      if (fr.ph === 'bn') {
        const b = T.batchNorm(), rows = [['', 'x', 'x − μ', 'x̂ = (x − μ)/σ', 'y = γx̂ + β'], ...b.x.map((x, k) => [`#${k + 1}`, String(x), String(x - b.m), b.xh[k].toFixed(3), b.y[k].toFixed(3)])];
        plot.table(ctx, 40, 40, rows, { colW: [60, 90, 110, 170, 170], rowH: 40, head: true, size: 14, fill: (r, c) => (r && c === 4 ? VCS.rgba(GREEN, 0.12) : null) });
        [`μ_B = (${b.x.join(' + ')})/4 = ${b.m}`, `σ²_B = mean of (x − μ)² = ${b.v}`, `σ = √${b.v} = ${Math.sqrt(b.v).toFixed(3)}`, `γ = ${b.gamma}, β = ${b.beta} (learned)`, '', 'inference: μ, σ² ← running averages'].forEach((s, k) => plot.label(ctx, s, 680, 70 + k * 30, { size: 13, mono: true, weight: k === 5 ? 800 : 600, color: k === 5 ? AMBER : th.text }));
        calc.textContent = `x̂ has mean 0 and variance 1 · y has mean β = ${b.beta} and standard deviation γ = ${b.gamma}`;
        return;
      }
      if (fr.ph === 'sched') {
        const b = box(80, 30, 820, 310, 0, 100, 0, 0.105); axes(ctx, b, [0, 20, 40, 60, 80, 100], [0, 0.05, 0.1], 'epoch', 'η');
        [['constant', GREY], ['step', RED], ['exp', AMBER], ['cosine', PURPLE]].forEach(([k, col], q) => { plot.line(ctx, T.schedule(k).map(p => [b.X(p[0]), b.Y(p[1])]), col, 2.6); plot.label(ctx, { constant: 'constant', step: 'step ÷10 / 30 epochs', exp: 'exponential 0.96ᵉ', cosine: 'warm-up + cosine' }[k], 900, 50 + q * 22, { size: 12, weight: 800, color: col, align: 'right' }); });
        calc.textContent = `epoch 50: step ${T.schedule('step')[50][1].toFixed(4)} · exponential ${T.schedule('exp')[50][1].toFixed(4)} · cosine ${T.schedule('cosine')[50][1].toFixed(4)}`;
        return;
      }
      if (fr.ph === 'range') {
        const r = T.lrRangeTest(), n = Math.max(2, Math.ceil(t * r.length)), b = box(80, 30, 820, 310, -4, 3, 0, 1.8); axes(ctx, b, [-4, -3, -2, -1, 0, 1, 2, 3], [0, 0.6, 1.2, 1.8], 'learning rate (log)', 'smoothed loss', v => `1e${v}`);
        ctx.save(); ctx.fillStyle = VCS.rgba(GREEN, 0.12); ctx.fillRect(b.X(-1), b.y0, b.X(0) - b.X(-1), b.h); ctx.restore(); plot.label(ctx, 'steepest descent: good η₀', b.X(-0.5), b.y0 + 14, { size: 11, weight: 800, align: 'center', color: GREEN });
        plot.line(ctx, r.slice(0, n).map(p => [b.X(Math.log10(p[0])), b.Y(p[1])]), BLUE, 2.6);
        calc.textContent = `η from 1e−4 to 1e3 over 120 steps · current η = ${r[n - 1][0].toExponential(1)}, loss ${r[n - 1][1].toFixed(3)}`;
        return;
      }
      const S = T.search(), b = box(80, 30, 560, 320, -4, 0, -6, -2);
      for (let a = 0; a < 40; a++) for (let c = 0; c < 32; c++) { const x = -4 + a / 10, y = -6 + c / 8, v = T.acc(x + 0.05, y + 0.0625); ctx.save(); ctx.fillStyle = VCS.rgba(GREEN, Math.pow(Math.max(0, (v - 0.5) / 0.42), 3) * 0.75); ctx.fillRect(b.X(x), b.Y(y + 0.125), b.w / 40 + 0.5, b.h / 32 + 0.5); ctx.restore(); }
      axes(ctx, b, [-4, -3, -2, -1, 0], [-6, -4, -2], 'log₁₀ learning rate', 'log₁₀ weight decay');
      S.grid.forEach(p => { ctx.save(); ctx.strokeStyle = RED; ctx.lineWidth = 2.5; ctx.strokeRect(b.X(p[0]) - 6, b.Y(p[1]) - 6, 12, 12); ctx.restore(); });
      S.rnd.forEach(p => { ctx.save(); ctx.fillStyle = BLUE; ctx.beginPath(); ctx.arc(b.X(p[0]), b.Y(p[1]), 6, 0, 7); ctx.fill(); ctx.restore(); });
      [['■ grid (3 × 3)', RED], ['● random (9)', BLUE], ['green = higher validation accuracy', GREEN]].forEach(([s, col], k) => plot.label(ctx, s, 680, 60 + k * 26, { size: 13, weight: 800, color: col }));
      [`grid best: ${S.bestGrid[2].toFixed(3)} (lr 1e${S.bestGrid[0]})`, `random best: ${S.bestRnd[2].toFixed(3)} (lr 1e${S.bestRnd[0].toFixed(2)})`, `distinct learning rates: ${S.distinctGrid} vs ${S.distinctRnd}`].forEach((s, k) => plot.label(ctx, s, 680, 170 + k * 28, { size: 13, mono: true }));
      calc.textContent = 'Accuracy depends strongly on the learning rate and weakly on weight decay, so covering more learning-rate values matters most.';
    }
    function render(i, fr, o) { plot.animate(C, o && o.animate && fr.ph === 'range', 2400, tt => draw(i, fr, tt)); }
    kit.slider(ctrl, 'network depth', 3, 20, 1, depth, v => { depth = v; kit.rerender(); }, v => String(v));
    return { frames: build(), render };
  });
})();
