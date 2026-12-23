/* VisualCS simulation — CNN architectures: layer-by-layer shapes, parameters and compute for LeNet-5, AlexNet, VGG-16 and ResNet-18, receptive fields of stacked 3×3 convolutions, an Inception module with and without 1×1 bottlenecks, gradient flow with and without residual shortcuts, and transfer learning by freezing stages (all computed by VCS.cnnArch) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('cnn-architectures', function (kit) {
    const A = VCS.cnnArch, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'CNN architectures: layer shapes, parameters and compute');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    let classes = 2;
    const fmt = v => (v >= 1e9 ? (v / 1e9).toFixed(2) + ' G' : v >= 1e6 ? (v / 1e6).toFixed(2) + ' M' : v >= 1e3 ? (v / 1e3).toFixed(1) + ' k' : String(v));
    /** Group consecutive layers with the same tag; rows of [tag, output shape, params, MACs]. */
    function rows(o) { const g = []; o.forEach(x => { const last = g[g.length - 1]; if (last && last.tag === x.tag) { last.p += x.p; last.m += x.m; last.shape = x.shape; last.n++; } else g.push({ tag: x.tag, p: x.p, m: x.m, shape: x.shape, n: 1 }); }); return g; }
    function layerTable(ctx, o, name) {
      const th = plot.theme(), g = rows(o), P = A.total(o), Mm = A.total(o, 'm'), rh = Math.min(26, 330 / (g.length + 1));
      const tbl = [['layer', 'output', 'params', 'MACs'], ...g.map(r => [r.n > 1 ? `${r.tag} ×${r.n}` : r.tag, r.shape[1] > 1 ? `${r.shape[1]}×${r.shape[2]}×${r.shape[0]}` : `${r.shape[0]}`, fmt(r.p), fmt(r.m)])];
      const geo = plot.table(ctx, 15, 22, tbl, { colW: [170, 120, 90, 90], rowH: rh, head: true, size: rh < 22 ? 10.5 : 12 });
      plot.label(ctx, 'share of parameters', 520, 16, { size: 11, weight: 800, color: PURPLE }); plot.label(ctx, 'share of compute', 770, 16, { size: 11, weight: 800, color: AMBER });
      g.forEach((r, k) => { const y = geo.y(k + 1) + 4, h = rh - 8; ctx.save(); ctx.fillStyle = VCS.rgba(PURPLE, 0.7); ctx.fillRect(520, y, Math.max(1, r.p / P * 220), h); ctx.fillStyle = VCS.rgba(AMBER, 0.7); ctx.fillRect(770, y, Math.max(1, r.m / Mm * 200), h); ctx.restore(); if (r.p / P > 0.08) plot.label(ctx, `${(100 * r.p / P).toFixed(0)} %`, 525 + r.p / P * 220, y + h - 2, { size: 10, weight: 800 }); });
      plot.label(ctx, `${name}: ${P.toLocaleString('en')} parameters · ${fmt(Mm)} MACs`, 520, 392, { size: 13, weight: 800, color: th.text });
    }
    function build() {
      return [
        { s: 0, ph: 'net', net: 'lenet', t: 'LeNet-5: 32×32 digits, 61 706 parameters', x: 'Convolution → subsampling → convolution → subsampling → fully connected. Weight sharing keeps the convolution layers tiny; the C5 layer (5×5 on 5×5 maps) holds most parameters.' },
        { s: 0, ph: 'net', net: 'alexnet', t: 'AlexNet: ImageNet scale', x: 'An 11×11 stride-4 first layer shrinks 224×224 to 55×55. Convolutions do almost all the computation, while the three fully connected layers hold about 96 % of the parameters.' },
        { s: 1, ph: 'net', net: 'vgg16', t: 'VGG-16: only 3×3 convolutions', x: 'Five blocks of 3×3 convolutions halve the size and double the channels. Early blocks on large maps dominate compute; fc6 alone holds 103 M parameters.' },
        { s: 1, ph: 'rf', t: 'Receptive fields of stacked 3×3 convolutions', x: 'Each extra 3×3 layer grows the receptive field by 2: one sees 3×3, two see 5×5, three see 7×7 — with 9C², 18C², 27C² weights versus 25C² and 49C² for single 5×5 and 7×7 filters.' },
        { s: 2, ph: 'inc', t: 'Inception module: parallel branches and 1×1 bottlenecks', x: 'The module concatenates 1×1, 3×3, 5×5 and pooling branches. Squeezing channels with 1×1 convolutions before the 3×3 and 5×5 filters cuts the 5×5 branch’s compute about 10× and the module’s 2.4×.' },
        { s: 3, ph: 'net', net: 'resnet18', t: 'ResNet-18: residual stages', x: 'A 7×7 stem, then four stages of two residual blocks each (3×3 convs + batch norm, with 1×1 projection shortcuts when the shape changes), global average pooling and a single fc layer.' },
        { s: 4, ph: 'grad', t: 'Gradient flow: plain stack vs residual blocks', x: 'If each layer shrinks the gradient by 0.7, a plain 30-layer stack passes on 0.7³⁰ ≈ 2 × 10⁻⁵. A residual block passes 1 + ∂F/∂x, so the identity path keeps the gradient at least as large as it was.' },
        { s: 5, ph: 'tl', t: `Transfer learning: freeze the backbone, train a ${classes}-class head`, x: 'Grey stages are frozen (pre-trained on ImageNet); only coloured parts are trained. With little data, train just the head; with more, unfreeze layer4 too and fine-tune with a small learning rate.', end: true }
      ];
    }
    function draw(i, fr, t) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      head.innerHTML = `<span class="ht-pill">LeNet ${fmt(A.total(A.lenet()))}</span><span class="ht-pill b">AlexNet ${fmt(A.total(A.alexnet()))}</span><span class="ht-pill b">VGG-16 ${fmt(A.total(A.vgg16()))}</span><span class="ht-pill g">ResNet-18 ${fmt(A.total(A.resnet18()))}</span>`;
      if (fr.ph === 'net') { const o = A[fr.net](); layerTable(ctx, o, { lenet: 'LeNet-5', alexnet: 'AlexNet', vgg16: 'VGG-16', resnet18: 'ResNet-18' }[fr.net]); const big = rows(o).reduce((m, r) => (r.p > m.p ? r : m)); calc.textContent = `largest parameter group: ${big.tag} (${fmt(big.p)}) · input ${fr.net === 'lenet' ? '32×32×1' : '224×224×3'} · output ${o[o.length - 1].shape[0]} classes`; return; }
      if (fr.ph === 'rf') {
        const cell = 26, ox = 60, oy = 40, n = Math.min(3, 1 + Math.floor(t * 3));
        for (let L = 1; L <= 3; L++) {
          const x0 = ox + (L - 1) * 300, rf = A.receptive(L), off = (9 - rf) / 2;
          for (let a = 0; a < 9; a++) for (let b = 0; b < 9; b++) { const inside = a >= off && a < off + rf && b >= off && b < off + rf; ctx.save(); ctx.fillStyle = L <= n && inside ? VCS.rgba([BLUE, PURPLE, GREEN][L - 1], 0.25 + 0.1 * L) : 'transparent'; ctx.fillRect(x0 + a * cell, oy + b * cell, cell, cell); ctx.strokeStyle = th.grid; ctx.strokeRect(x0 + a * cell + 0.5, oy + b * cell + 0.5, cell, cell); ctx.restore(); }
          ctx.save(); ctx.fillStyle = RED; ctx.fillRect(x0 + 4 * cell + 6, oy + 4 * cell + 6, cell - 12, cell - 12); ctx.restore();
          plot.label(ctx, `${L} × 3×3 → RF ${rf}×${rf}`, x0 + 117, oy + 9 * cell + 24, { size: 14, weight: 800, align: 'center', color: [BLUE, PURPLE, GREEN][L - 1] });
          plot.label(ctx, `${A.stackParams(L, 1)}C² weights${L > 1 ? ` vs ${A.bigParams(rf, 1)}C²` : ''}`, x0 + 117, oy + 9 * cell + 46, { size: 12, align: 'center', mono: true });
        }
        calc.textContent = 'red square = one output unit; shaded = input pixels it depends on · more layers also add more non-linearities';
        return;
      }
      if (fr.ph === 'inc') {
        const I = A.inception(), bx = (x, y, w, h, s, col) => { ctx.save(); ctx.fillStyle = VCS.rgba(col, 0.15); ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h); ctx.restore(); plot.label(ctx, s, x + w / 2, y + h / 2 + 4, { size: 11.5, weight: 800, align: 'center' }); };
        bx(200, 10, 180, 34, 'previous layer 28×28×192', GREY);
        const br = [['1×1, 64', null], ['1×1, 96', '3×3, 128'], ['1×1, 16', '5×5, 32'], ['3×3 max pool', '1×1, 32']];
        br.forEach(([a, b], k) => { const x = 20 + k * 140; plot.line(ctx, [[290, 44], [x + 60, 80]], GREY, 1.2); bx(x, 80, 120, 34, a, a.startsWith('1×1') ? AMBER : BLUE); if (b) { plot.line(ctx, [[x + 60, 114], [x + 60, 150]], GREY, 1.2); bx(x, 150, 120, 34, b, b.startsWith('1×1') ? AMBER : PURPLE); } plot.line(ctx, [[x + 60, b ? 184 : 114], [290, 230]], GREY, 1.2); });
        bx(170, 230, 240, 34, `concatenate → 28×28×${I.reduced.out}`, GREEN);
        const bars = [['5×5 branch, direct', I.five.naive.m, RED], ['5×5 branch, 1×1 → 16 first', I.five.reduced.m, GREEN], ['whole module, naive', I.naive.m, RED], ['whole module, bottlenecks', I.reduced.m, GREEN]], mx = I.naive.m;
        plot.label(ctx, 'multiply–accumulates', 620, 40, { size: 13, weight: 800 });
        bars.forEach(([s, v, col], k) => { const y = 60 + k * 70; plot.label(ctx, s, 620, y + 12, { size: 12, weight: 700 }); ctx.save(); ctx.fillStyle = VCS.rgba(col, 0.7); ctx.fillRect(620, y + 20, v / mx * 280, 22); ctx.restore(); plot.label(ctx, fmt(v), 626 + v / mx * 280, y + 37, { size: 12, weight: 800, color: col }); });
        calc.textContent = `naive module would output ${I.naive.out} channels (pool passes all 192 through) and cost ${fmt(I.naive.m)} MACs; with 1×1 reductions ${I.reduced.out} channels and ${fmt(I.reduced.m)} MACs`;
        return;
      }
      if (fr.ph === 'grad') {
        const x0 = 80, y0 = 30, w = 520, h = 300, X = L => x0 + L / 50 * w, Y = v => y0 + h - (Math.log10(Math.max(v, 1e-9)) + 8) / 10 * h;
        plot.line(ctx, [[x0, y0 + h], [x0 + w, y0 + h]], th.axis, 1); plot.line(ctx, [[x0, y0], [x0, y0 + h]], th.axis, 1);
        [-8, -6, -4, -2, 0, 2].forEach(p => plot.label(ctx, `1e${p}`, x0 - 6, Y(Math.pow(10, p)) + 4, { size: 10, align: 'right', color: th.muted })); [0, 10, 20, 30, 40, 50].forEach(L => plot.label(ctx, String(L), X(L), y0 + h + 15, { size: 10, align: 'center', color: th.muted }));
        plot.label(ctx, 'depth (layers)', x0 + w, y0 + h + 30, { size: 11, weight: 800, align: 'right' });
        const Ls = [...Array(51)].map((_, L) => L); plot.line(ctx, Ls.map(L => [X(L), Y(A.plainGrad(L))]), RED, 2.6); plot.line(ctx, Ls.map(L => [X(L), Y(A.residualGrad(L))]), GREEN, 2.6);
        plot.label(ctx, 'plain: 0.7ᴸ', X(30), Y(A.plainGrad(30)) - 10, { size: 12, weight: 800, color: RED }); plot.label(ctx, 'residual: (1 + 0.07)ᴸ', X(26), Y(A.residualGrad(26)) - 12, { size: 12, weight: 800, color: GREEN });
        const bx = 680; ['x', 'weight layer', 'ReLU', 'weight layer', '+', 'ReLU'].forEach((s, k) => { const y = 30 + k * 56; ctx.save(); ctx.strokeStyle = s === '+' ? GREEN : th.text; ctx.lineWidth = 2; if (s === '+') { ctx.beginPath(); ctx.arc(bx + 80, y + 18, 16, 0, 7); ctx.stroke(); } else ctx.strokeRect(bx + 20, y, 120, 36); ctx.restore(); plot.label(ctx, s, bx + 80, y + 23, { size: 13, weight: 800, align: 'center' }); if (k < 5) plot.arrow(ctx, bx + 80, y + 36, bx + 80, y + 56, th.text, { w: 1.6 }); });
        plot.line(ctx, [[bx + 140, 48], [bx + 200, 48], [bx + 200, 254], [bx + 96, 254]], GREEN, 2.4); plot.label(ctx, 'identity x', bx + 206, 150, { size: 12, weight: 800, color: GREEN });
        plot.label(ctx, 'y = F(x) + x', bx + 20, 370, { size: 14, weight: 800, color: GREEN, mono: true });
        calc.textContent = `after 30 layers: plain ${A.plainGrad(30).toExponential(2)} · residual ${A.residualGrad(30).toFixed(2)} (∂y/∂x = I + ∂F/∂x)`;
        return;
      }
      const o = A.resnet18(classes), g = A.byTag(o), stages = ['stem', 'layer1', 'layer2', 'layer3', 'layer4', 'fc'], tot = A.total(o), mode = t < 0.5 ? 'head' : 'layer4';
      const trainable = s => s === 'fc' || (mode === 'layer4' && s === 'layer4');
      stages.forEach((s, k) => { const x = 40 + k * 155, h = Math.max(6, Math.sqrt(g[s] / g.layer4) * 220); ctx.save(); ctx.fillStyle = trainable(s) ? VCS.rgba(s === 'fc' ? GREEN : AMBER, 0.75) : VCS.rgba(GREY, 0.35); ctx.fillRect(x, 300 - h, 120, h); ctx.restore(); plot.label(ctx, s, x + 60, 320, { size: 13, weight: 800, align: 'center' }); plot.label(ctx, fmt(g[s]), x + 60, 294 - h, { size: 12, weight: 800, align: 'center', color: trainable(s) ? GREEN : th.muted }); plot.label(ctx, trainable(s) ? 'train' : 'frozen', x + 60, 340, { size: 11, align: 'center', color: trainable(s) ? GREEN : th.muted }); });
      const tr = stages.filter(trainable).reduce((q, s) => q + g[s], 0);
      plot.label(ctx, mode === 'head' ? 'feature extraction: train only the new head' : 'fine-tuning: unfreeze layer4 as well (small η)', 40, 380, { size: 14, weight: 800, color: mode === 'head' ? GREEN : AMBER });
      calc.textContent = `trainable ${tr.toLocaleString('en')} of ${tot.toLocaleString('en')} parameters (${(100 * tr / tot).toFixed(3)} %) · head = 512 × ${classes} + ${classes}`;
    }
    function render(i, fr, o) { plot.animate(C, o && o.animate && (fr.ph === 'rf' || fr.ph === 'tl'), 3000, tt => draw(i, fr, tt)); }
    kit.slider(ctrl, 'classes for the new head', 2, 100, 1, classes, v => { classes = v; kit.setFrames(build(), true); }, v => String(v));
    return { frames: build(), render };
  });
})();
