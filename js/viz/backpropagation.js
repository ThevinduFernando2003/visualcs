/* VisualCS simulation — backpropagation: forward activations and backward deltas on a 2-2-2 sigmoid network, weight gradients and the update, the training curve for a chosen learning rate, a 1-D convolution module’s forward and backward messages, a gradient check, and vanishing gradients by depth (all computed by VCS.backprop) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('backpropagation', function (kit) {
    const B = VCS.backprop, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Forward activations and backward deltas in a small neural network');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    let eta = 0.5;
    const R = B.backward(B.NET, B.X, B.T), N1 = B.step(B.NET), C1 = B.conv1d();
    const P = [[[110, 110], [110, 290]], [[400, 110], [400, 290]], [[690, 110], [690, 290]]], f4 = v => v.toFixed(4);
    function net(ctx, o) {
      const th = plot.theme(), W = o.W || B.NET.W;
      W.forEach((L, l) => L.forEach((row, j) => row.forEach((w, i) => {
        const a = P[l][i], b = P[l + 1][j], back = o.back && o.back(l, j, i), col = back ? RED : o.fwd && o.fwd > l ? BLUE : GREY;
        plot.arrow(ctx, back ? b[0] : a[0], back ? b[1] : a[1], back ? a[0] : b[0], back ? a[1] : b[1], col, { w: back || (o.fwd && o.fwd > l) ? 2.4 : 1.4, r1: 30, r2: 32 });
        const t = i === j ? 0.28 : 0.72, mx = a[0] + (b[0] - a[0]) * t, my = a[1] + (b[1] - a[1]) * t;
        plot.label(ctx, o.edge ? o.edge(l, j, i) : `w ${w.toFixed(o.W ? 4 : 2)}`, mx, my - 6, { size: 11, weight: 800, align: 'center', color: o.edgeCol ? o.edgeCol(l, j, i) : th.muted, bg: th.surface, mono: true });
      })));
      P.forEach((col, l) => col.forEach(([x, y], k) => {
        ctx.save(); ctx.fillStyle = th.surface; ctx.strokeStyle = l === 0 ? GREY : l === 1 ? PURPLE : AMBER; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x, y, 30, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore();
        plot.label(ctx, ['x', 'h', 'o'][l] + (k + 1), x, y - 36, { size: 12, weight: 800, align: 'center' });
        const val = o.val && o.val(l, k); if (val) plot.label(ctx, val[0], x, y + 5, { size: 12, weight: 800, align: 'center', mono: true, color: val[1] || BLUE });
        const dl = o.delta && o.delta(l, k); if (dl) plot.label(ctx, dl, x, y + 52, { size: 12, weight: 800, align: 'center', mono: true, color: RED, bg: th.surface });
      }));
      if (o.targets) B.T.forEach((t, k) => plot.label(ctx, `target ${t}`, 790, P[2][k][1] + 5, { size: 13, weight: 800, color: GREEN }));
    }
    function build() {
      return [
        { s: 0, ph: 'f1', t: 'Forward: hidden layer', x: 'Each hidden unit sums weighted inputs plus bias, z = Σwx + b, and squashes it with σ(z) = 1/(1 + e⁻ᶻ). The activations are stored for the backward pass.' },
        { s: 0, ph: 'f2', t: `Forward: outputs and error E = ${R.E.toFixed(6)}`, x: 'The output layer repeats the computation on the hidden activations. Comparing outputs with the targets gives the error.' },
        { s: 1, ph: 'b1', t: 'Backward: output deltas δ = (o − t)·o(1 − o)', x: 'The backward message from the loss, ∂E/∂o = o − t, is multiplied by the sigmoid’s local derivative o(1 − o). Output 1 is far too high, so its delta is large and positive.' },
        { s: 2, ph: 'b2', t: 'Backward: hidden deltas collect blame from both outputs', x: 'Each hidden unit receives δₖwₖⱼ from every output it feeds (red arrows), sums them, and multiplies by h(1 − h).' },
        { s: 3, ph: 'grad', t: 'Weight gradients: δ (receiving end) × activation (sending end)', x: 'Every edge now knows ∂E/∂w. Weights from active hidden units into the badly wrong output get the biggest gradients.' },
        { s: 3, ph: 'upd', t: `Update with η = ${eta}: error ${R.E.toFixed(4)} → ${B.backward(B.step(B.NET, B.X, B.T, eta), B.X, B.T).E.toFixed(4)}`, x: 'w ← w − η∂E/∂w for all weights and biases at once. Repeating forward, backward and update drives the error down (right).' },
        { s: 4, ph: 'conv', t: '1-D convolution module: shared weights sum their gradients', x: 'Forward: yᵢ = w₁xᵢ + w₂xᵢ₊₁. Backward: each weight’s gradient sums gᵢ × the input it touched; each input’s message sums the weights it met.' },
        { s: 4, ph: 'check', t: 'Gradient check: backprop vs finite differences', x: 'Nudging each weight by ±10⁻⁵ and re-running the forward pass gives the same gradients to about 10⁻¹¹ — the implementation is correct.' },
        { s: 5, ph: 'van', t: 'Vanishing gradients in a 10-layer network', x: 'Mean |δ| per layer on a log scale. With sigmoid (≤ 0.25 per layer) the message shrinks about 10⁵-fold by layer 1, so early layers barely learn. ReLU with He initialisation keeps it near 1.', end: true }
      ];
    }
    function draw(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), a = R.a, d = R.d;
      head.innerHTML = `<span class="ht-pill">E = ${R.E.toFixed(6)}</span><span class="ht-pill b">o = (${a[2].map(f4).join(', ')})</span><span class="ht-pill g">η = ${eta}</span><span class="ht-pill">after 1 step E = ${B.backward(B.step(B.NET, B.X, B.T, eta), B.X, B.T).E.toFixed(4)}</span>`;
      const vals = up => (l, k) => (l === 0 ? [String(B.X[k]), th.text] : l <= up ? [f4(a[l][k])] : null);
      if (fr.ph === 'f1' || fr.ph === 'f2') {
        const up = fr.ph === 'f1' ? 1 : 2; net(ctx, { fwd: up, val: vals(up), targets: up === 2 });
        calc.textContent = up === 1 ? `z₁ = 0.15·0.05 + 0.20·0.10 + 0.35 = ${f4(R.z[1][0])} → h₁ = ${f4(a[1][0])} · z₂ = ${f4(R.z[1][1])} → h₂ = ${f4(a[1][1])}` : `o₁ = σ(${f4(R.z[2][0])}) = ${f4(a[2][0])}, o₂ = σ(${f4(R.z[2][1])}) = ${f4(a[2][1])} · E = ½(0.01 − o₁)² + ½(0.99 − o₂)² = ${R.E.toFixed(6)}`;
        return;
      }
      if (fr.ph === 'b1' || fr.ph === 'b2') {
        net(ctx, { fwd: 2, val: vals(2), targets: true, back: fr.ph === 'b2' ? (l => l === 1) : null, delta: (l, k) => (l === 2 ? `δ ${f4(d[1][k])}` : l === 1 && fr.ph === 'b2' ? `δ ${d[0][k].toFixed(5)}` : null), edge: fr.ph === 'b2' ? ((l, j, iI) => (l === 1 ? `δw ${(d[1][j] * B.NET.W[1][j][iI]).toFixed(4)}` : `w ${B.NET.W[l][j][iI]}`)) : null, edgeCol: (l) => (fr.ph === 'b2' && l === 1 ? RED : th.muted) });
        calc.textContent = fr.ph === 'b1' ? `δ₁ = (${f4(a[2][0])} − 0.01)·${f4(a[2][0])}·(1 − ${f4(a[2][0])}) = ${d[1][0].toFixed(6)} · δ₂ = (${f4(a[2][1])} − 0.99)·… = ${d[1][1].toFixed(6)}` : `δh₁ = (${f4(d[1][0])}·0.40 + ${f4(d[1][1])}·0.50)·h₁(1 − h₁) = ${d[0][0].toFixed(6)} · δh₂ = ${d[0][1].toFixed(6)}`;
        return;
      }
      if (fr.ph === 'grad') {
        net(ctx, { fwd: 2, val: vals(2), delta: (l, k) => (l === 2 ? `δ ${f4(d[1][k])}` : l === 1 ? `δ ${d[0][k].toFixed(5)}` : null), edge: (l, j, iI) => `∂ ${R.gW[l][j][iI].toFixed(l ? 4 : 6)}`, edgeCol: () => RED, back: () => true });
        calc.textContent = `∂E/∂w(h₁→o₁) = δo₁ · h₁ = ${f4(d[1][0])} × ${f4(a[1][0])} = ${R.gW[1][0][0].toFixed(6)} · ∂E/∂w(x₁→h₁) = ${d[0][0].toFixed(6)} × 0.05 = ${R.gW[0][0][0].toFixed(7)}`;
        return;
      }
      if (fr.ph === 'upd') {
        const M = B.step(B.NET, B.X, B.T, eta);
        ctx.save(); ctx.translate(-40, 0); ctx.scale(0.82, 0.82); ctx.translate(0, 40); net(ctx, { W: M.W, edgeCol: (l, j, iI) => (M.W[l][j][iI] < B.NET.W[l][j][iI] ? RED : GREEN) }); ctx.restore();
        let N = B.clone(B.NET); const E = [B.backward(N, B.X, B.T).E]; for (let k = 0; k < 200; k++) { N = B.step(N, B.X, B.T, eta); E.push(B.backward(N, B.X, B.T).E); }
        const x0 = 680, y0 = 40, w = 290, h = 300, X = k => x0 + k / 200 * w, Y = e => y0 + h - e / 0.3 * h;
        plot.line(ctx, [[x0, y0 + h], [x0 + w, y0 + h]], th.axis, 1); plot.line(ctx, [[x0, y0], [x0, y0 + h]], th.axis, 1);
        plot.line(ctx, E.map((e, k) => [X(k), Y(e)]), PURPLE, 2.6); [0, 100, 200].forEach(k => plot.label(ctx, String(k), X(k), y0 + h + 15, { size: 10, align: 'center', color: th.muted })); [0, 0.1, 0.2, 0.3].forEach(e => plot.label(ctx, String(e), x0 - 6, Y(e) + 4, { size: 10, align: 'right', color: th.muted }));
        plot.label(ctx, `error over 200 steps (η = ${eta})`, x0 + w / 2, y0 - 8, { size: 12, weight: 800, align: 'center', color: PURPLE });
        calc.textContent = `w(h₁→o₁): 0.40 → ${M.W[1][0][0].toFixed(6)} · w(x₁→h₁): 0.15 → ${M.W[0][0][0].toFixed(6)} · E after 200 steps ${E[200].toFixed(5)}`;
        return;
      }
      if (fr.ph === 'conv') {
        const c = C1, bx = 150, cw = 120;
        const row = (vals, y, col, lab, off = 0) => { plot.label(ctx, lab, 40, y + 6, { size: 13, weight: 800, color: col }); vals.forEach((v, k) => { const x = bx + (k + off) * cw; ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.strokeRect(x - 36, y - 18, 72, 36); ctx.restore(); plot.label(ctx, String(+v.toFixed(4)), x, y + 6, { size: 14, weight: 800, align: 'center', mono: true, color: col }); }); };
        row(c.x, 70, BLUE, 'x'); row(c.y, 200, PURPLE, 'y', 0.5); row(c.g, 270, RED, 'g = ∂E/∂y', 0.5); row(c.dx, 350, AMBER, '∂E/∂x');
        c.y.forEach((_, k) => { [k, k + 1].forEach((q, m) => plot.arrow(ctx, bx + q * cw, 90, bx + (k + 0.5) * cw, 180, m ? GREEN : BLUE, { w: 1.4 })); });
        plot.label(ctx, `w₁ = ${c.w[0]} (blue), w₂ = ${c.w[1]} (green)`, 640, 130, { size: 13, weight: 800 });
        plot.label(ctx, `∂E/∂w₁ = Σ gᵢxᵢ = ${+c.dw[0].toFixed(6)}`, 640, 160, { size: 13, weight: 800, color: RED, mono: true });
        plot.label(ctx, `∂E/∂w₂ = Σ gᵢxᵢ₊₁ = ${+c.dw[1].toFixed(6)}`, 640, 186, { size: 13, weight: 800, color: RED, mono: true });
        plot.label(ctx, '∂E/∂xⱼ = w₁gⱼ + w₂gⱼ₋₁', 640, 330, { size: 13, weight: 800, color: AMBER, mono: true });
        calc.textContent = `y = (${c.y.join(', ')}) · dw = (${c.dw.map(v => +v.toFixed(6)).join(', ')}) · dx = (${c.dx.map(v => +v.toFixed(6)).join(', ')})`;
        return;
      }
      if (fr.ph === 'check') {
        const rows = [['weight', 'backprop', 'finite diff.', '|difference|']];
        B.NET.W.forEach((L, l) => L.forEach((r, j) => r.forEach((_, iI) => { const g = R.gW[l][j][iI], n = B.gradCheck(l, j, iI); rows.push([`${l ? 'h' : 'x'}${iI + 1}→${l ? 'o' : 'h'}${j + 1}`, g.toFixed(9), n.toFixed(9), Math.abs(g - n).toExponential(1)]); })));
        plot.table(ctx, 140, 20, rows, { colW: [130, 170, 170, 140], rowH: 36, head: true, size: 13 });
        calc.textContent = 'central difference (E(w + h) − E(w − h)) / 2h with h = 10⁻⁵ · 16 extra forward passes for 8 weights, versus one backward pass';
        return;
      }
      const sg = B.vanishing(10, 16, 'sigmoid'), rl = B.vanishing(10, 16, 'relu'), x0 = 90, y0 = 30, w = 840, h = 300, Y = v => y0 + h - (Math.log10(v) + 8) / 9 * h;
      plot.line(ctx, [[x0, y0 + h], [x0 + w, y0 + h]], th.axis, 1); plot.line(ctx, [[x0, y0], [x0, y0 + h]], th.axis, 1);
      [-8, -6, -4, -2, 0].forEach(p => plot.label(ctx, `1e${p}`, x0 - 6, Y(Math.pow(10, p)) + 4, { size: 10, align: 'right', color: th.muted }));
      sg.forEach((v, l) => { const bx = x0 + 15 + l * 83; ctx.save(); ctx.fillStyle = VCS.rgba(RED, 0.7); ctx.fillRect(bx, Y(v), 30, y0 + h - Y(v)); ctx.fillStyle = VCS.rgba(GREEN, 0.7); ctx.fillRect(bx + 34, Y(rl[l]), 30, y0 + h - Y(rl[l])); ctx.restore(); plot.label(ctx, `layer ${l + 1}`, bx + 32, y0 + h + 16, { size: 10, align: 'center', color: th.muted }); });
      plot.label(ctx, '■ sigmoid', 760, 40, { size: 13, weight: 800, color: RED }); plot.label(ctx, '■ ReLU + He init', 760, 62, { size: 13, weight: 800, color: GREEN });
      calc.textContent = `mean |δ| layer 1 vs layer 10 — sigmoid ${sg[0].toExponential(1)} vs ${sg[9].toExponential(1)}; ReLU ${rl[0].toExponential(1)} vs ${rl[9].toExponential(1)}`;
    }
    function render(i, fr) { draw(i, fr); }
    kit.slider(ctrl, 'learning rate η', 0.1, 3, 0.1, eta, v => { eta = Math.round(v * 10) / 10; kit.setFrames(build(), true); }, v => v.toFixed(1));
    return { frames: build(), render };
  });
})();
