/* VisualCS simulation — MLP learning XOR: forward pass, loss, backprop gradients, updates, decision region */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('neural-networks', function (kit) {
    const M = VCS.mlp, P = VCS.plot, f3 = v => VCS.fmt(v, 3);
    const split = kit.h('div', { class: 'sim-split' });
    const lw = kit.h('div', {}, '<div class="sim-cap">Network — edge width = |weight|, red +, blue −; node value = activation</div>');
    const rw = kit.h('div', {}, '<div class="sim-cap">Decision region on the XOR square · loss curve</div>');
    split.append(lw, rw); kit.stage.appendChild(split);
    const net = kit.h('div'); lw.appendChild(net);
    const R = P.canvas(rw, 480, 430, 'XOR decision region and loss curve');
    const ctrl = kit.h('div', { class: 'sliders' }); kit.below.appendChild(ctrl);
    let H = 3, act = 'sigmoid', seed = 1, lr = 1.5, snaps = [], losses = [];
    const D = M.xor;
    function build() {
      const n = M.init(H, seed); const n0 = M.clone(n);
      const lr0 = act === 'relu' ? Math.min(lr, 0.5) : lr;
      losses = []; snaps = [];
      const keep = [0, 1, 2, 5, 10, 25, 50, 100, 200, 400, 700, 1000, 1500, 2000, 3000];
      for (let e = 0; e <= 3000; e++) { if (keep.includes(e)) snaps.push({ e, n: M.clone(n), loss: e ? losses[e - 1] : null }); const st = M.step(n, D.X, D.Y, act, lr0); losses.push(st.loss); }
      snaps.forEach(s => { if (s.loss == null) s.loss = losses[0]; });
      const x = [1, 0], fw = M.forward(n0, x, act);
      const d2 = fw.p - 1, d1 = fw.a1.map((a, h) => d2 * n0.W2[h] * M.acts[act].d(a));
      const fr = [
        { s: 0, t: 'Architecture: 2 inputs → ' + H + ' hidden → 1 output', x: `Weights start random (seed ${seed}). Hidden activation: <b>${act}</b>; output: sigmoid. Task: XOR — output 1 when exactly one input is 1.`, n: n0, focus: null, e: 0 },
        { s: 1, t: 'Forward pass: weighted sums for x = (1, 0)', x: fw.z1.map((z, h) => `z${h + 1} = ${f3(n0.W1[h][0])}×1 + ${f3(n0.W1[h][1])}×0 + ${f3(n0.b1[h])} = <b>${f3(z)}</b>`).join('<br>'), n: n0, focus: 'z', x0: x, e: 0 },
        { s: 2, t: `Activation: a = ${act}(z)`, x: fw.a1.map((a, h) => `a${h + 1} = ${act}(${f3(fw.z1[h])}) = <b>${f3(a)}</b>`).join('<br>'), n: n0, focus: 'a', x0: x, e: 0 },
        { s: 3, t: 'Output and loss', x: `z_out = ${f3(fw.z2)}, ŷ = σ(z_out) = <b>${f3(fw.p)}</b>; target y = 1 → BCE = −ln(${f3(fw.p)}) = <b>${f3(-Math.log(fw.p))}</b>.`, n: n0, focus: 'out', x0: x, e: 0 },
        { s: 4, t: 'Backpropagation: blame flows backwards', x: `δ_out = ŷ − y = ${f3(d2)}. Hidden deltas δ_h = δ_out × W₂[h] × ${act}′: ${d1.map(f3).join(', ')}. Gradient of each weight = δ × the input feeding it (dashed arrows).`, n: n0, focus: 'back', x0: x, grads: { d2, d1, a1: fw.a1 }, e: 0 },
        { s: 5, t: 'Update every weight: w ← w − η·∂L/∂w', x: `With η = ${lr0}, averaged over all four XOR examples (full batch). Loss ${f3(losses[0])} → ${f3(losses[1])}.`, n: snaps[1].n, focus: null, e: 1 }
      ];
      snaps.slice(2).forEach(s => fr.push({ s: 6, t: `Training — epoch ${s.e}`, x: `Loss ${f3(s.loss)}. Outputs: ${D.X.map(x => `(${x}) → ${f3(M.forward(s.n, x, act).p)}`).join(', ')}.`, n: s.n, e: s.e }));
      const last = snaps[snaps.length - 1], ok = D.X.every((x, i) => (M.forward(last.n, x, act).p >= 0.5 ? 1 : 0) === D.Y[i]);
      fr.push({ s: 7, t: ok ? 'XOR solved' : 'Not solved', x: ok ? 'Each hidden unit draws one line; the output combines them so the two “1” corners end up in one region and the “0” corners in the other — a non-linear boundary no single line could make.' : `The network is stuck (loss ${f3(last.loss)}). ${act === 'relu' ? 'Hidden ReLUs may have died (output 0 for all inputs). ' : ''}${H < 2 ? 'One hidden unit cannot represent XOR. ' : ''}Try another seed or activation.`, n: last.n, e: last.e });
      return fr;
    }
    function drawNet(f) {
      const n = f.n, th = P.theme(), W = 540, Hh = 380;
      const ix = [[70, 120], [70, 260]], hx = n.W2.map((_, h) => [270, 60 + (h + 0.5) * (260 / H)]), ox = [460, 190];
      const fw = f.x0 ? M.forward(n, f.x0, act) : null;
      const col = w => (w >= 0 ? `rgba(220,38,38,${0.35 + Math.min(0.6, Math.abs(w) / 4)})` : `rgba(37,99,235,${0.35 + Math.min(0.6, Math.abs(w) / 4)})`);
      let s = `<svg viewBox="0 0 ${W} ${Hh}" style="min-width:0;width:100%" role="img" aria-label="Neural network diagram">`;
      ix.forEach((p, i) => hx.forEach((q, h) => { const w = n.W1[h][i]; s += `<line x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}" stroke="${col(w)}" stroke-width="${1 + Math.min(9, Math.abs(w) * 2)}"/><text x="${p[0] + (q[0] - p[0]) * 0.35}" y="${p[1] + (q[1] - p[1]) * 0.35 - 3}" font-size="10" font-family="monospace" style="fill:var(--muted)">${f3(w)}</text>`; }));
      hx.forEach((q, h) => { const w = n.W2[h]; s += `<line x1="${q[0]}" y1="${q[1]}" x2="${ox[0]}" y2="${ox[1]}" stroke="${col(w)}" stroke-width="${1 + Math.min(9, Math.abs(w) * 2)}"/><text x="${q[0] + (ox[0] - q[0]) * 0.5}" y="${q[1] + (ox[1] - q[1]) * 0.5 - 4}" font-size="10" font-family="monospace" style="fill:var(--muted)">${f3(w)}</text>`; });
      if (f.focus === 'back') { s += `<path d="M${ox[0] - 30},${ox[1] + 40} C380,330 200,330 ${hx[0][0]},${hx[hx.length - 1][1] + 40}" fill="none" stroke="${th.tp}" stroke-width="2.5" stroke-dasharray="7 5"/><text x="300" y="350" text-anchor="middle" font-weight="800" font-size="12" style="fill:${th.tp}">∂L/∂w flows backwards</text>`; }
      const node = (p, label, val, active, sub) => `<g><circle cx="${p[0]}" cy="${p[1]}" r="30" fill="${VCS.rgba(VCS.color('p'), 0.08 + (val == null ? 0 : Math.min(1, Math.abs(val)) * 0.5))}" stroke="${active ? th.tp : VCS.color('p')}" stroke-width="${active ? 4 : 2}"/><text x="${p[0]}" y="${p[1] - 3}" text-anchor="middle" font-weight="800" font-size="13" style="fill:var(--text)">${label}</text><text x="${p[0]}" y="${p[1] + 13}" text-anchor="middle" font-size="10" font-family="monospace" style="fill:var(--muted)">${val == null ? '' : f3(val)}</text>${sub ? `<text x="${p[0]}" y="${p[1] + 48}" text-anchor="middle" font-size="10" font-family="monospace" style="fill:${th.tp}">${sub}</text>` : ''}</g>`;
      ix.forEach((p, i) => { s += node(p, 'x' + (i + 1), f.x0 ? f.x0[i] : null, false); });
      hx.forEach((q, h) => { s += node(q, 'h' + (h + 1), fw ? (f.focus === 'z' ? fw.z1[h] : fw.a1[h]) : null, f.focus === 'z' || f.focus === 'a', f.grads ? 'δ=' + f3(f.grads.d1[h]) : f.focus === 'z' ? 'z' : f.focus === 'a' ? 'a' : ''); });
      s += node(ox, 'ŷ', fw && (f.focus === 'out' || f.focus === 'back') ? fw.p : null, f.focus === 'out', f.grads ? 'δ=' + f3(f.grads.d2) : '');
      net.innerHTML = s + '</svg>';
    }
    function drawRight(f) {
      const th = P.theme(), ctx = R.ctx; R.clear();
      const ax = P.axes(ctx, { x: 40, y: 10, w: 250, h: 250 }, [-0.25, 1.25], [-0.25, 1.25], { grid: false, xticks: 2, yticks: 2, xlabel: 'x₁', ylabel: 'x₂', fmt: v => +v.toFixed(1) + '' });
      for (let px = ax.box.x; px < ax.box.x + ax.box.w; px += 5) for (let py = ax.box.y; py < ax.box.y + ax.box.h; py += 5) { const p = M.forward(f.n, [ax.ix(px + 2.5), ax.iy(py + 2.5)], act).p; ctx.fillStyle = `rgba(${Math.round(37 + 188 * p)},${Math.round(99 - 70 * p)},${Math.round(235 - 163 * p)},.35)`; ctx.fillRect(px, py, 5, 5); }
      D.X.forEach((x, i) => P.point(ctx, ax.X(x[0]), ax.Y(x[1]), D.Y[i] ? 'tri' : 'circle', D.Y[i] ? '#e11d48' : '#2563eb', 9));
      const lx = P.axes(ctx, { x: 330, y: 10, w: 130, h: 250 }, [0, 3000], [0, Math.max(0.8, losses[0])], { xticks: 1, yticks: 4, fmt: v => +v.toFixed(2) + '' });
      P.line(ctx, losses.map((l, e) => [lx.X(e), lx.Y(l)]).filter((_, e) => e % 10 === 0), th.faint, 1.5);
      P.line(ctx, losses.slice(0, f.e + 1).map((l, e) => [lx.X(e), lx.Y(l)]).filter((_, e) => e % 5 === 0 || e === f.e), th.tp, 2.5);
      P.label(ctx, 'loss', 395, 280, { align: 'center', size: 11, color: th.muted });
      P.label(ctx, `epoch ${f.e} · loss ${f3(losses[Math.max(0, f.e - 1)] || losses[0])}`, 40, 300, { mono: true, size: 12, weight: 800 });
      D.X.forEach((x, i) => P.label(ctx, `(${x}) target ${D.Y[i]} → ŷ = ${f3(M.forward(f.n, x, act).p)}`, 40, 330 + i * 22, { mono: true, size: 11 }));
    }
    function render(i, f) { drawNet(f); drawRight(f); }
    kit.caption('Hidden activation');
    const ab = {};
    ['sigmoid', 'tanh', 'relu'].forEach(a => { ab[a] = kit.button(a, () => { act = a; Object.values(ab).forEach(b => b.classList.toggle('on', b === ab[a])); kit.setFrames(build()); }); });
    ab.sigmoid.classList.add('on');
    kit.button('🎲 New random init', () => { seed++; kit.setFrames(build()); });
    kit.slider(ctrl, 'hidden units', 1, 6, 1, H, v => { H = v; kit.setFrames(build()); });
    kit.slider(ctrl, 'η (learning rate)', 0.1, 4, 0.1, lr, v => { lr = v; kit.setFrames(build(), true); }, v => v.toFixed(1));
    return { frames: build(), render };
  });
})();
