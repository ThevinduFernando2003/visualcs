/* VisualCS simulation — perceptron vs LMS on logic gates: the four input points, the current decision line w₀ + w₁x₁ + w₂x₂ = 0 after every example, the update arithmetic, and a curve of mistakes (perceptron) or mean squared error (LMS) per epoch; gate select (AND / OR / NAND / XOR), rule select, learning-rate slider; from VCS.aml */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('perceptron-lms', function (kit) {
    const A = VCS.aml, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Perceptron and LMS');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', AMBER = '#d97706', RED = '#dc2626', PURPLE = '#7c3aed';
    let gate = 'AND', rule = 'perceptron', eta = 0.1;
    const EPOCHS = 12;
    function build() {
      const rows = A.GATES[gate], R = A.trainNeuron(rows, { eta, rule, epochs: rule === 'lms' ? 40 : EPOCHS, full: true }), f = [];
      f.push({ s: 0, R, k: -1, w: [0, 0, 0], t: `${gate} with the ${rule === 'lms' ? 'LMS (delta) rule, targets ±1' : 'perceptron rule, targets 0/1'}, η = ${eta}, starting from w = (0, 0, 0)`, x: 'Each neuron computes v = w₀·1 + w₁x₁ + w₂x₂; the decision line is v = 0.' });
      const show = R.steps.slice(0, rule === 'lms' ? 8 : 16);
      show.forEach((q, k) => f.push({ s: rule === 'lms' ? 4 : 1, R, k, w: q.w, q, t: rule === 'lms' ? `Epoch ${q.ep}: x = (${q.x.slice(1).join(', ')}), d = ${q.t}, y = ${q.v.toFixed(3)}, e = ${q.e.toFixed(3)} → w = (${q.w.map(v => v.toFixed(3)).join(', ')})` : `Epoch ${q.ep}: x = (${q.x.slice(1).join(', ')}), t = ${q.t}, v = ${q.v.toFixed(2)}, y = ${q.y}${q.e ? ` ✗ → w += ${eta}·(${q.e})·x = (${q.w.map(v => v.toFixed(2)).join(', ')})` : ' ✓ no change'}`, x: rule === 'lms' ? 'LMS updates on every example, even when the sign is already right.' : 'The perceptron changes the weights only after a mistake.' }));
      const last = R.hist[R.hist.length - 1];
      f.push({ s: rule === 'lms' ? 5 : 2, R, k: R.steps.length - 1, w: R.w, curve: true, t: rule === 'lms' ? `After ${last.epoch} epochs: w = (${R.w.map(v => v.toFixed(3)).join(', ')}), MSE ${last.mse.toFixed(4)}, accuracy ${(R.acc * 100).toFixed(0)}%` : `Mistakes per epoch: ${R.hist.slice(1).map(h => h.errors).join(', ')} → ${R.hist.slice(1).some(h => h.errors === 0) ? 'separated' : 'never zero (not linearly separable)'}; accuracy ${(R.acc * 100).toFixed(0)}%`, x: gate === 'XOR' ? 'No single line separates XOR, so a single unit cannot reach 100%.' : 'A separating line exists, so the perceptron converges.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), rows = A.GATES[gate];
      const box = { x: 60, y: 30, w: 380, h: 360 }, X = v => box.x + (v + 0.5) / 2 * box.w, Y = v => box.y + box.h - (v + 0.5) / 2 * box.h;
      ctx.save(); ctx.strokeStyle = th.grid || '#ddd'; ctx.strokeRect(box.x, box.y, box.w, box.h); ctx.restore();
      const w = fr.w;
      if (Math.abs(w[1]) + Math.abs(w[2]) > 1e-9) {
        ctx.save(); ctx.beginPath(); ctx.rect(box.x, box.y, box.w, box.h); ctx.clip();
        for (let gx = -0.5; gx <= 1.5; gx += 0.05) for (let gy = -0.5; gy <= 1.5; gy += 0.05) { const pos = w[0] + w[1] * gx + w[2] * gy >= 0; ctx.fillStyle = VCS.rgba(pos ? GREEN : RED, 0.07); ctx.fillRect(X(gx), Y(gy + 0.05), box.w * 0.025 + 1, box.h * 0.025 + 1); }
        const pts = Math.abs(w[2]) > 1e-9 ? [[-0.5, -(w[0] + w[1] * -0.5) / w[2]], [1.5, -(w[0] + w[1] * 1.5) / w[2]]] : [[-w[0] / w[1], -0.5], [-w[0] / w[1], 1.5]];
        plot.line(ctx, pts.map(p => [X(p[0]), Y(p[1])]), PURPLE, 3); ctx.restore();
      }
      rows.forEach(([a, b, t]) => { const cur = fr.q && fr.q.x[1] === a && fr.q.x[2] === b; plot.circle(ctx, X(a), Y(b), cur ? 16 : 12, t ? GREEN : RED, { fill: VCS.rgba(t ? GREEN : RED, 0.8), lw: cur ? 4 : 1.5 }); plot.label(ctx, `(${a},${b})→${t}`, X(a) + 18, Y(b) - 14, { size: 12, weight: 800, mono: true }); });
      plot.label(ctx, 'x₁', box.x + box.w - 10, box.y + box.h + 18, { size: 13, color: th.muted }); plot.label(ctx, 'x₂', box.x - 24, box.y + 10, { size: 13, color: th.muted });
      plot.label(ctx, `w = (${w.map(v => v.toFixed(2)).join(', ')})`, 480, 50, { size: 18, weight: 800, mono: true, color: PURPLE });
      if (fr.q) {
        plot.label(ctx, rule === 'lms' ? `y = w·x = ${fr.q.v.toFixed(3)}` : `v = ${fr.q.v.toFixed(2)} → y = ${fr.q.y}`, 480, 90, { size: 15, mono: true });
        plot.label(ctx, rule === 'lms' ? `e = d − y = ${fr.q.e.toFixed(3)}` : fr.q.e ? `error t − y = ${fr.q.e} → update` : 'correct → no update', 480, 120, { size: 15, mono: true, color: fr.q.e ? AMBER : GREEN });
      }
      const H = fr.R.hist.slice(1), cx = 480, cy = 180, cw = 480, ch = 200, vals = H.map(h => (rule === 'lms' ? h.mse : h.errors)), mx = Math.max(1e-9, ...vals);
      plot.label(ctx, rule === 'lms' ? 'mean squared error per epoch' : 'mistakes per epoch', cx, cy - 8, { size: 13, weight: 800, color: th.muted });
      const upto = fr.curve ? H.length : Math.max(0, (fr.q ? fr.q.ep : 0) - 1);
      vals.slice(0, upto).forEach((v, k) => { const bw = cw / H.length, h = v / mx * ch; ctx.save(); ctx.fillStyle = VCS.rgba(rule === 'lms' ? BLUE : AMBER, 0.75); ctx.fillRect(cx + k * bw, cy + ch - h, Math.max(2, bw - 3), h); ctx.restore(); });
      plot.line(ctx, [[cx, cy + ch], [cx + cw, cy + ch]], th.muted, 1);
      head.innerHTML = `<span class="ht-pill">${rule === 'lms' ? 'LMS' : 'PERCEPTRON'}</span><span class="ht-pill b">${gate}</span><span class="ht-pill g">η = ${eta}</span>`;
      calc.textContent = fr.t;
    }
    const mk = (label, opts, val, on) => { const l = kit.h('label', { class: 'sim-field' }, label + ' '), s = kit.h('select', { 'aria-label': label }); opts.forEach(([v, n]) => { const o = kit.h('option', { value: v }, n); if (v === val) o.selected = true; s.appendChild(o); }); s.addEventListener('change', () => on(s.value)); l.appendChild(s); ctrl.appendChild(l); };
    mk('gate', [['AND', 'AND'], ['OR', 'OR'], ['NAND', 'NAND'], ['XOR', 'XOR']], gate, v => { gate = v; kit.setFrames(build(), true); });
    mk('rule', [['perceptron', 'Perceptron'], ['lms', 'LMS (delta rule)']], rule, v => { rule = v; kit.setFrames(build(), true); });
    kit.slider(ctrl, 'learning rate η', 0.01, 0.5, 0.01, eta, v => { eta = Math.round(v * 100) / 100; kit.setFrames(build(), true); }, v => (+v).toFixed(2));
    return { frames: build(), render };
  });
})();
