/* =========================================================
   VisualCS simulation — Logistic Regression
   Left: data + probability heat-map + decision boundary.
   Right: points on the sigmoid with log-loss error bars.
   Below: live maths, confusion matrix, gradients, loss curve.
   Timeline: forward pass explained, then gradient descent.
   Uses VCS.lr from js/content/logistic-regression.js so the
   numbers match Section G exactly.
   ========================================================= */
(function () {
  const VCS = window.VCS;

  VCS.defineSim('logistic-regression', function (kit) {
    const P = VCS.plot, LR = VCS.lr, f4 = x => VCS.fmt(x, 4), f2 = x => VCS.fmt(x, 2);
    const C0 = '#2563eb', C1 = '#e11d48';

    /* ---------- layout ---------- */
    const split = kit.h('div', { class: 'sim-split' });
    const lw = kit.h('div', {}, '<div class="sim-cap">Feature space — ● y = 0, ▲ y = 1, heat = p(y = 1)</div>');
    const rw = kit.h('div', {}, '<div class="sim-cap">Sigmoid — each point at its z; bar = distance to its label (log-loss)</div>');
    split.append(lw, rw); kit.stage.appendChild(split);
    const L = P.canvas(lw, 520, 440, 'Scatter plot of the two classes with the decision boundary and probability heat-map');
    const R = P.canvas(rw, 520, 440, 'Sigmoid curve with every data point plotted at its z value and error bars to its label');
    const sliders = kit.h('div', { class: 'sliders' });
    const lossWrap = kit.h('div', { style: 'padding:.4rem .9rem' }, '<div class="sim-cap">Average log-loss vs gradient-descent iteration</div>');
    const LC = P.canvas(lossWrap, 1060, 130, 'Loss curve over training iterations');
    const panel = kit.h('div', { class: 'lr-panel', style: 'padding:.4rem .9rem .8rem' });
    kit.below.append(sliders, lossWrap, panel);

    /* ---------- state ---------- */
    let preset = 'worked', seed = 7, data = [], eng = false, manual = null;
    let w = [0.5, 0.8, 0, 0], b = -3, t = 0.5, alpha = 0.1, lambda = 0, sel = 2;
    let frames = [], hist = [], cur = { w: w.slice(), b, it: 0 };
    const feats = d => (eng ? [d.x1, d.x2, ((d.x1 - 5) ** 2 + (d.x2 - 5) ** 2) / 5, ((d.x1 - 5) * (d.x2 - 5)) / 2.5] : [d.x1, d.x2]);
    const rows = () => data.map(d => ({ x: feats(d), y: d.y }));
    const W = ww => (eng ? ww.slice(0, 4) : ww.slice(0, 2));
    const clampX = v => VCS.clamp(v, 0.2, 9.8);

    /* ---------- datasets (seeded) ---------- */
    function makeData() {
      const r = VCS.rng(seed);
      const blob = (n, cx, cy, sd, y) => Array.from({ length: n }, () => ({ x1: clampX(r.normal(cx, sd)), x2: clampX(r.normal(cy, sd)), y }));
      switch (preset) {
        case 'worked': return VCS.lr.students.map(s => ({ x1: s[0], x2: s[1], y: s[2] }));
        case 'clean': return [...blob(20, 2.8, 3, 0.85, 0), ...blob(20, 7.2, 6.8, 0.85, 1)];
        case 'noisy': return [...blob(25, 4.2, 4.4, 1.6, 0), ...blob(25, 5.8, 5.6, 1.6, 1)];
        case 'imbalanced': return [...blob(57, 4, 4, 1.4, 0), ...blob(3, 6.6, 6.4, 0.7, 1)];
        case 'outliers': return [...blob(18, 2.8, 3, 0.8, 0), ...blob(18, 7.2, 6.8, 0.8, 1), { x1: 0.6, x2: 9.4, y: 1 }, { x1: 1.0, x2: 9.0, y: 1 }, { x1: 0.4, x2: 8.6, y: 1 }];
        case 'circles': return Array.from({ length: 60 }, (_, i) => { const y = i < 28 ? 1 : 0; const rad = y ? Math.abs(r.normal(1.3, 0.35)) : r.normal(3.6, 0.3); const a = r.range(0, Math.PI * 2); return { x1: clampX(5 + rad * Math.cos(a)), x2: clampX(5 + rad * Math.sin(a)), y }; });
        case 'xor': return [...blob(12, 2.5, 2.5, 0.8, 1), ...blob(12, 7.5, 7.5, 0.8, 1), ...blob(12, 2.5, 7.5, 0.8, 0), ...blob(12, 7.5, 2.5, 0.8, 0)];
      }
      return [];
    }
    const START = { worked: [[0.5, 0.8, 0, 0], -3] };

    /* ---------- metrics ---------- */
    function evaluate(ww, bb) {
      const rs = rows(); const res = LR.pass(rs, W(ww), bb, lambda);
      let TP = 0, FP = 0, FN = 0, TN = 0;
      res.rows.forEach((r, i) => { const yh = r.p >= t ? 1 : 0; const y = rs[i].y; if (yh && y) TP++; else if (yh && !y) FP++; else if (!yh && y) FN++; else TN++; });
      const m = rs.length;
      return { ...res, TP, FP, FN, TN, acc: (TP + TN) / m, prec: TP + FP ? TP / (TP + FP) : 0, rec: TP + FN ? TP / (TP + FN) : 0 };
    }

    /* ---------- timeline ---------- */
    const ITS = [0, 1, 2, 3, 5, 8, 12, 18, 25, 35, 50, 70, 100, 140, 200, 280, 400, 550, 750, 1000];
    function build(w0, b0) {
      const ev = evaluate(w0, b0);
      const worst = ev.rows.reduce((bi, r, i, a) => (r.l > a[bi].l ? i : bi), 0);
      sel = preset === 'worked' ? 2 : worst;
      const d = data[sel], x = feats(d), r = ev.rows[sel];
      const wz = W(w0);
      const zTxt = wz.map((wi, i) => `${f2(wi)}×${f2(x[i])}`).join(' + ') + ` + (${f2(b0)})`;
      frames = [
        { s: 0, t: 'Dataset and starting parameters', x: `${data.length} labelled points (${data.filter(q => q.y).length} with y = 1). The model starts with w = (${wz.map(f2).join(', ')}) and b = ${f2(b0)}. ${eng ? 'Engineered features r²/5 and x₁x₂/2.5 (centred) are switched ON.' : ''}`, w: w0, b: b0, it: 0, focus: 'data' },
        { s: 1, t: 'Linear combination z for each point', x: `Every point gets a score z = w·x + b. For the highlighted point P${sel + 1}: z = ${zTxt} = <b>${f4(r.z)}</b>. Positive z leans towards class 1.`, w: w0, b: b0, it: 0, focus: 'z' },
        { s: 2, t: 'Sigmoid squashes z into a probability', x: `p = 1/(1 + e^(−z)) = 1/(1 + e^(${f4(-r.z)})) = <b>${f4(r.p)}</b>. Look right: every point now sits on the S-curve at its own z.`, w: w0, b: b0, it: 0, focus: 'sig' },
        { s: 3, t: `Threshold t = ${f2(t)} turns p into ŷ`, x: `P${sel + 1}: p = ${f4(r.p)} ${r.p >= t ? '≥' : '<'} ${f2(t)} → ŷ = ${r.p >= t ? 1 : 0} (true y = ${d.y}). Over all points: accuracy ${f2(ev.acc * 100)}%, TP=${ev.TP}, FP=${ev.FP}, FN=${ev.FN}, TN=${ev.TN}.`, w: w0, b: b0, it: 0, focus: 'thr' },
        { s: 4, t: 'Log-loss measures how wrong the probabilities are', x: `P${sel + 1} costs ${d.y ? '−ln(p)' : '−ln(1 − p)'} = <b>${f4(r.l)}</b> — the red bar on the right. Average over all points: <b>${f4(ev.loss)}</b>. Long bars = confident mistakes.`, w: w0, b: b0, it: 0, focus: 'loss' },
        { s: 5, t: 'Gradients show which way to move', x: `∂L/∂w₁ = ${f4(ev.gw[0])}, ∂L/∂w₂ = ${f4(ev.gw[1])}${eng ? `, ∂L/∂w₃ = ${f4(ev.gw[2])}, ∂L/∂w₄ = ${f4(ev.gw[3])}` : ''}, ∂L/∂b = ${f4(ev.gb)}. Each is the average of (p − y) × feature. Gradient descent steps the <b>opposite</b> way.`, w: w0, b: b0, it: 0, focus: 'grad' }
      ];
      // run gradient descent
      let ww = W(w0).slice(), bb = b0; hist = [];
      const max = ITS[ITS.length - 1]; const snaps = {};
      for (let it = 0; it <= max; it++) {
        const res = LR.pass(rows(), ww, bb, lambda);
        hist.push(res.loss);
        if (ITS.includes(it)) snaps[it] = { w: ww.slice(), b: bb };
        if (!isFinite(res.loss)) break;
        ww = ww.map((wi, i) => wi - alpha * res.gw[i]); bb -= alpha * res.gb;
      }
      ITS.slice(1).forEach((it, k) => {
        const s = snaps[it]; if (!s) return;
        const full = [...s.w, 0, 0, 0, 0].slice(0, 4);
        const e = evaluate(full, s.b);
        frames.push({ s: 6, t: `Gradient descent — iteration ${it}`, it, w: full, b: s.b, focus: 'train',
          x: k === 0 ? `One update with α = ${alpha}: w ← w − α·∂L/∂w. The boundary moves and the loss drops to ${f4(e.loss)}.` : `After ${it} updates: loss ${f4(e.loss)}, accuracy ${f2(e.acc * 100)}%. ${k > 12 && preset === 'clean' && lambda === 0 ? 'Weights keep growing on separable data — the S-curve sharpens towards a step.' : ''}`,
          data: `w = (${W(full).map(f4).join(', ')}), b = ${f4(s.b)}` });
      });
      const last = frames[frames.length - 1]; const e = evaluate(last.w, last.b);
      const fail = (preset === 'circles' || preset === 'xor') && !eng;
      frames.push({ s: 7, t: fail ? 'Converged — and still ≈ 50% accurate' : 'Converged: evaluate the model', it: last.it, w: last.w, b: last.b, focus: 'eval',
        x: fail ? `Loss is stuck near ${f4(e.loss)} (ln 2 ≈ 0.6931 is coin-flipping). <b>No straight line can separate these classes</b> — logistic regression cannot be applied as-is. Tick “Add engineered features” and train again.`
          : `Final loss ${f4(e.loss)}; accuracy ${f2(e.acc * 100)}%; precision ${f2(e.prec)}; recall ${f2(e.rec)}. ${preset === 'imbalanced' ? 'Accuracy looks great, but check recall — then drag the threshold down.' : 'Now drag the threshold to see precision trade against recall.'}`,
        data: `w = (${W(last.w).map(f4).join(', ')}), b = ${f4(last.b)}` });
      return frames;
    }

    function rebuild(w0, b0, keepIdx) {
      data = makeData();
      manual = null;
      kit.setFrames(build(w0, b0), keepIdx);
    }

    /* ---------- drawing ---------- */
    const logit = p => Math.log(p / (1 - p));
    function drawLeft(ww, bb, ev, focus) {
      const ctx = L.ctx, th = P.theme(); L.clear();
      const ax = P.axes(ctx, { x: 52, y: 14, w: 452, h: 372 }, [0, 10], [0, 10],
        { xlabel: preset === 'worked' || preset === 'clean' || preset === 'noisy' || preset === 'imbalanced' || preset === 'outliers' ? 'x₁ (hours studied)' : 'x₁', ylabel: preset === 'circles' || preset === 'xor' ? 'x₂' : 'x₂ (practice tests)', grid: false });
      const step = 8, wz = W(ww);
      ctx.save();
      for (let px = ax.box.x; px < ax.box.x + ax.box.w; px += step) for (let py = ax.box.y; py < ax.box.y + ax.box.h; py += step) {
        const x1 = ax.ix(px + step / 2), x2 = ax.iy(py + step / 2);
        const p = LR.sigmoid(LR.z(wz, bb, feats({ x1, x2 })));
        const r = Math.round(37 + (225 - 37) * p), g = Math.round(99 + (29 - 99) * p), bl = Math.round(235 + (72 - 235) * p);
        ctx.fillStyle = `rgba(${r},${g},${bl},${0.08 + 0.22 * Math.abs(p - 0.5) * 2})`;
        ctx.fillRect(px, py, step, step);
      }
      ctx.restore();
      // boundary at threshold
      const zt = logit(t);
      if (!eng && (Math.abs(wz[0]) > 1e-9 || Math.abs(wz[1]) > 1e-9)) {
        const pts = [];
        if (Math.abs(wz[1]) > 1e-9) { [0, 10].forEach(x1 => pts.push([x1, (zt - bb - wz[0] * x1) / wz[1]])); }
        else { const x1 = (zt - bb) / wz[0]; pts.push([x1, 0], [x1, 10]); }
        ctx.save(); ctx.beginPath(); ctx.rect(ax.box.x, ax.box.y, ax.box.w, ax.box.h); ctx.clip();
        P.line(ctx, pts.map(p => [ax.X(p[0]), ax.Y(p[1])]), th.tp, 3);
        ctx.restore();
      } else if (eng) {
        ctx.save(); ctx.fillStyle = th.tp;
        const s2 = 4;
        for (let px = ax.box.x; px < ax.box.x + ax.box.w; px += s2) for (let py = ax.box.y; py < ax.box.y + ax.box.h; py += s2) {
          const a = LR.z(wz, bb, feats({ x1: ax.ix(px), x2: ax.iy(py) })) - zt, c = LR.z(wz, bb, feats({ x1: ax.ix(px + s2), x2: ax.iy(py) })) - zt, d = LR.z(wz, bb, feats({ x1: ax.ix(px), x2: ax.iy(py + s2) })) - zt;
          if (a * c < 0 || a * d < 0) ctx.fillRect(px + 1, py + 1, 2.4, 2.4);
        }
        ctx.restore();
      }
      // points
      data.forEach((d, i) => {
        const r = ev.rows[i]; const yh = r.p >= t ? 1 : 0;
        const x = ax.X(d.x1), y = ax.Y(d.x2);
        P.point(ctx, x, y, d.y ? 'tri' : 'circle', d.y ? C1 : C0, data.length < 10 ? 8 : 5.5);
        if (yh !== d.y) P.point(ctx, x, y, 'circle', th.text, data.length < 10 ? 12 : 9, { hollow: true, lw: 1.6 });
        if (i === sel) { P.point(ctx, x, y, 'circle', th.tp, data.length < 10 ? 16 : 13, { hollow: true, lw: 3 }); if (data.length < 10 || focus !== 'train') P.label(ctx, 'P' + (i + 1), x + 14, y - 10, { bg: th.surface, size: 11, weight: 800 }); }
      });
      P.label(ctx, eng ? 'boundary (engineered features)' : `boundary: p = ${f2(t)}`, ax.box.x + 8, ax.box.y + 18, { bg: th.surface, color: th.tp, size: 11, weight: 800 });
      L.ax = ax;
    }

    function drawRight(ww, bb, ev, focus) {
      const ctx = R.ctx, th = P.theme(); R.clear();
      const zmax = Math.max(6, Math.min(30, Math.ceil(Math.max(...ev.rows.map(r => Math.abs(r.z))) + 1)));
      const ax = P.axes(ctx, { x: 52, y: 14, w: 452, h: 372 }, [-zmax, zmax], [-0.05, 1.05], { xlabel: 'z = w·x + b', ylabel: 'p = σ(z)', yticks: 4, fmt: v => (Math.abs(v) < 1e-9 ? '0' : +v.toFixed(2) + '') });
      // predicted-1 region
      const zt = logit(t);
      ctx.save(); ctx.fillStyle = VCS.rgba(C1, 0.06); ctx.fillRect(ax.X(Math.max(zt, -zmax)), ax.box.y, ax.box.x + ax.box.w - ax.X(Math.max(zt, -zmax)), ax.box.h); ctx.restore();
      // curve
      const pts = []; for (let i = 0; i <= 200; i++) { const z = -zmax + (2 * zmax * i) / 200; pts.push([ax.X(z), ax.Y(LR.sigmoid(z))]); }
      P.line(ctx, pts, th.tp, 3);
      P.line(ctx, [[ax.box.x, ax.Y(t)], [ax.box.x + ax.box.w, ax.Y(t)]], th.muted, 1.5, [6, 5]);
      P.line(ctx, [[ax.X(zt), ax.box.y], [ax.X(zt), ax.box.y + ax.box.h]], th.muted, 1, [3, 4]);
      P.label(ctx, `threshold t = ${f2(t)}`, ax.box.x + 6, ax.Y(t) - 6, { size: 11, color: th.muted, bg: th.surface });
      // error bars
      ev.rows.forEach((r, i) => {
        const y = data[i].y; const x = ax.X(VCS.clamp(r.z, -zmax, zmax));
        if (focus !== 'z' && focus !== 'data') {
          const col = r.l > 1 ? '#dc2626' : r.l > 0.4 ? '#d97706' : '#16a34a';
          ctx.save(); ctx.strokeStyle = col; ctx.globalAlpha = i === sel ? 1 : 0.55; ctx.lineWidth = i === sel ? 3 : 1.6;
          ctx.beginPath(); ctx.moveTo(x, ax.Y(r.p)); ctx.lineTo(x, ax.Y(y)); ctx.stroke(); ctx.restore();
        }
        P.point(ctx, x, ax.Y(focus === 'data' || focus === 'z' ? (y ? 1.02 : -0.02) : r.p), y ? 'tri' : 'circle', y ? C1 : C0, data.length < 10 ? 7 : 4.5);
        if (i === sel) P.point(ctx, x, ax.Y(focus === 'data' || focus === 'z' ? (y ? 1.02 : -0.02) : r.p), 'circle', th.tp, data.length < 10 ? 13 : 10, { hollow: true, lw: 3 });
      });
      P.label(ctx, '▲ y=1 targets p=1   ● y=0 targets p=0', ax.box.x + ax.box.w - 6, ax.box.y + 18, { align: 'right', size: 11, color: th.muted, bg: th.surface });
      R.ax = ax; R.zmax = zmax;
    }

    function drawLoss(it) {
      const ctx = LC.ctx, th = P.theme(); LC.clear();
      if (!hist.length) return;
      const ymax = Math.max(0.1, ...hist.slice(0, 1).concat([0.75]));
      const ax = P.axes(ctx, { x: 52, y: 10, w: 990, h: 90 }, [0, hist.length - 1], [0, ymax], { xticks: 10, yticks: 2, fmt: v => +v.toFixed(2) + '' });
      const pts = hist.map((l, i) => [ax.X(i), ax.Y(Math.min(l, ymax))]);
      P.line(ctx, pts, th.muted, 1.5);
      P.line(ctx, pts.slice(0, it + 1), th.tp, 3);
      P.point(ctx, ax.X(it), ax.Y(Math.min(hist[Math.min(it, hist.length - 1)], ymax)), 'circle', th.tp, 5);
      P.label(ctx, `iteration ${it} · loss ${f4(hist[Math.min(it, hist.length - 1)])}`, ax.X(it) + (it > hist.length * 0.7 ? -8 : 8), 26, { align: it > hist.length * 0.7 ? 'right' : 'left', size: 11, bg: th.surface, mono: true });
    }

    function drawPanel(ww, bb, ev) {
      const d = data[sel], x = feats(d), r = ev.rows[sel], wz = W(ww);
      const names = eng ? ['x₁', 'x₂', 'r²/5', 'x₁x₂/2.5'] : ['x₁', 'x₂'];
      panel.innerHTML = `<div class="grid g-2">
        <div><div class="sim-cap">Selected point P${sel + 1} (click any point)</div><div class="calc">${names.map((n, i) => `${n} = ${f4(x[i])}`).join('   ')}   y = ${d.y}
z = ${wz.map((wi, i) => `${f4(wi)}×${f4(x[i])}`).join(' + ')} + (${f4(bb)}) = <span class="hl">${f4(r.z)}</span>
p = σ(z) = 1/(1 + e^(${f4(-r.z)})) = <span class="hl">${f4(r.p)}</span>
ŷ = ${r.p >= t ? 1 : 0}  (p ${r.p >= t ? '≥' : '<'} t = ${f2(t)})  ${(r.p >= t ? 1 : 0) === d.y ? '<span class="ok">✔ correct</span>' : '<span class="bad">✘ wrong</span>'}
loss = −[y·ln p + (1−y)·ln(1−p)] = <span class="hl">${f4(r.l)}</span></div></div>
        <div><div class="sim-cap">Whole dataset (m = ${data.length})</div><div class="calc">BCE${lambda ? ' + L2' : ''} = <span class="hl">${f4(ev.loss)}</span>    accuracy = ${f2(ev.acc * 100)}%
precision = ${f2(ev.prec)}   recall = ${f2(ev.rec)}
${wz.map((_, i) => `∂L/∂w${i + 1} = ${f4(ev.gw[i])}`).join('   ')}   ∂L/∂b = ${f4(ev.gb)}</div>
        <div class="table-wrap" style="max-width:340px"><table class="data"><thead><tr><th></th><th class="num">ŷ = 1</th><th class="num">ŷ = 0</th></tr></thead><tbody>
        <tr><td>y = 1</td><td class="num yes">TP ${ev.TP}</td><td class="num no">FN ${ev.FN}</td></tr><tr><td>y = 0</td><td class="num no">FP ${ev.FP}</td><td class="num yes">TN ${ev.TN}</td></tr></tbody></table></div></div></div>`;
    }

    function syncSliders(ww, bb) {
      sl.w1.value = ww[0]; sl.w2.value = ww[1]; sl.b.value = bb; sl.w3.value = ww[2]; sl.w4.value = ww[3];
      sliders.querySelectorAll('.slider-row').forEach(rw => { const inp = rw.querySelector('input'); rw.querySelector('output').textContent = (+inp.value).toFixed(inp.step < 0.05 ? 2 : 1); });
    }

    function draw(ww, bb, focus, it) {
      cur = { w: ww.slice(), b: bb, it };
      const ev = evaluate(ww, bb);
      drawLeft(ww, bb, ev, focus); drawRight(ww, bb, ev, focus); drawLoss(it || 0); drawPanel(ww, bb, ev);
    }

    function render(i, f) {
      manual = null;
      syncSliders(f.w, f.b);
      draw(f.w, f.b, f.focus, f.it);
    }

    /* ---------- controls ---------- */
    const presets = [['worked', '🧑‍🎓 Worked example'], ['clean', '✨ Clean'], ['noisy', '🌫 Noisy'], ['imbalanced', '⚖ Imbalanced 95/5'], ['outliers', '🎯 Outliers'], ['circles', '⭕ Circles ⚠'], ['xor', '✖ XOR ⚠']];
    kit.caption('Dataset');
    const pbtn = {};
    presets.forEach(([id, label]) => { pbtn[id] = kit.button(label, () => { preset = id; Object.values(pbtn).forEach(b => b.classList.toggle('on', b === pbtn[id])); const s = START[id] || [[0, 0, 0, 0], 0]; rebuild(s[0].slice(), s[1]); }); });
    pbtn.worked.classList.add('on');
    const engLbl = kit.h('label', { class: 'btn btn-sm' }, '<input type="checkbox" style="accent-color:var(--tp)"> Add engineered features (r², x₁x₂)');
    kit.tools.appendChild(engLbl);
    engLbl.querySelector('input').addEventListener('change', e => { eng = e.target.checked; document.querySelectorAll('.lr-eng').forEach(n => n.classList.toggle('hidden', !eng)); rebuild([0, 0, 0, 0], 0); });
    kit.button('🏋 Train from current weights', () => { const s = manual || cur; kit.setFrames(build(s.w.slice(), s.b)); kit.goTo(6); kit.stepper.play(); }, 'btn-primary');
    kit.button('🎲 New random data', () => { seed++; const s = START[preset] || [[0, 0, 0, 0], 0]; rebuild(s[0].slice(), s[1]); });

    const onManual = () => { manual = { w: [+sl.w1.value, +sl.w2.value, +sl.w3.value, +sl.w4.value], b: +sl.b.value }; kit.stepper.pause(); draw(manual.w, manual.b, 'eval', cur.it); };
    const sl = {};
    sl.w1 = kit.slider(sliders, 'w₁', -6, 6, 0.01, w[0], onManual, v => v.toFixed(2));
    sl.w2 = kit.slider(sliders, 'w₂', -6, 6, 0.01, w[1], onManual, v => v.toFixed(2));
    sl.b = kit.slider(sliders, 'b', -40, 40, 0.1, b, onManual, v => v.toFixed(1));
    sl.w3 = kit.slider(sliders, 'w₃ (r²)', -6, 6, 0.01, 0, onManual, v => v.toFixed(2));
    sl.w4 = kit.slider(sliders, 'w₄ (x₁x₂)', -6, 6, 0.01, 0, onManual, v => v.toFixed(2));
    sl.w3.parentElement.classList.add('lr-eng', 'hidden'); sl.w4.parentElement.classList.add('lr-eng', 'hidden');
    kit.slider(sliders, 'threshold t', 0.1, 0.9, 0.01, t, v => { t = v; const s = manual || cur; draw(s.w, s.b, 'eval', cur.it); }, v => v.toFixed(2));
    kit.slider(sliders, 'α (learning rate)', 0.005, 0.5, 0.005, alpha, v => { alpha = v; }, v => v.toFixed(3));
    kit.slider(sliders, 'λ (L2)', 0, 5, 0.05, lambda, v => { lambda = v; }, v => v.toFixed(2));
    sliders.appendChild(kit.h('p', { class: 'faint', style: 'grid-column:1/-1;margin:0;font-size:.82rem' }, 'α and λ apply the next time you press “Train”. Moving w/b sliders explores manually; ▶ Play / Next return to the training timeline.'));

    function pick(canvas, e, isLeft) {
      const [mx, my] = canvas.pos(e); const ax = canvas.ax; if (!ax) return;
      const s = manual || cur; const ev = evaluate(s.w, s.b);
      let best = -1, bd = 18;
      data.forEach((d, i) => {
        const px = isLeft ? ax.X(d.x1) : ax.X(VCS.clamp(ev.rows[i].z, -R.zmax, R.zmax)), py = isLeft ? ax.Y(d.x2) : ax.Y(ev.rows[i].p);
        const dd = Math.hypot(px - mx, py - my); if (dd < bd) { bd = dd; best = i; }
      });
      if (best >= 0) { sel = best; draw(s.w, s.b, 'eval', cur.it); }
    }
    L.cv.addEventListener('click', e => pick(L, e, true));
    R.cv.addEventListener('click', e => pick(R, e, false));
    L.cv.style.cursor = R.cv.style.cursor = 'pointer';

    data = makeData();
    build(w.slice(), b);
    return { frames, render, onTheme() {} };
  });
})();
