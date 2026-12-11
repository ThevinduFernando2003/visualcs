/* VisualCS simulation — confusion matrix built point by point, threshold slider, ROC curve */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('classification', function (kit) {
    const P = VCS.plot, CL = VCS.cls, f3 = x => VCS.fmt(x, 3);
    const split = kit.h('div', { class: 'sim-split' });
    const lw = kit.h('div', {}, '<div class="sim-cap">Test emails by spam score (▲ actual spam, ● actual ham) · threshold line</div>');
    const rw = kit.h('div', {}, '<div class="sim-cap">ROC curve (TPR vs FPR) · current threshold ◆</div>');
    split.append(lw, rw); kit.stage.appendChild(split);
    const L = P.canvas(lw, 560, 360, 'Strip plot of scores with threshold');
    const Rc = P.canvas(rw, 480, 360, 'ROC curve');
    const ctrl = kit.h('div', { class: 'sliders' }), cmBox = kit.h('div', { style: 'padding:.4rem .9rem .8rem' });
    kit.below.append(ctrl, cmBox);
    let preset = 'balanced', seed = 3, t = 0.5, y = [], p = [], roc;
    function make() {
      const r = VCS.rng(seed); y = []; p = [];
      const nPos = preset === 'imbalanced' ? 3 : 18, nNeg = preset === 'imbalanced' ? 57 : 22;
      for (let i = 0; i < nPos; i++) { y.push(1); p.push(VCS.clamp(r.normal(preset === 'imbalanced' ? 0.45 : 0.68, 0.17), 0.02, 0.98)); }
      for (let i = 0; i < nNeg; i++) { y.push(0); p.push(VCS.clamp(r.normal(0.3, 0.16), 0.02, 0.98)); }
      const idx = y.map((_, i) => i).sort((a, b) => VCS.rng(seed * 7 + a).next() - VCS.rng(seed * 7 + b).next());
      y = idx.map(i => y[i]); p = idx.map(i => Math.round(p[i] * 100) / 100);
      roc = CL.roc(y, p);
    }
    function build() {
      make();
      const frames = [
        { s: 0, t: 'Labelled data', x: `${y.length} emails with known labels: ${y.filter(v => v).length} spam, ${y.filter(v => !v).length} ham.`, n: 0, view: 'raw' },
        { s: 1, t: 'Hold out a test set', x: 'The model was trained on a separate 70% of emails. These test emails were never seen during training, so results estimate real-world performance.', n: 0, view: 'raw' },
        { s: 2, t: 'The trained model scores each test email', x: 'Each email gets P(spam). Spam (▲) mostly scores high, ham (●) low — but they overlap.', n: 0, view: 'scored' }
      ];
      const step = Math.max(1, Math.ceil(y.length / 8));
      for (let n = step; n < y.length + step; n += step) frames.push({ s: 3, t: `Tallying predictions: ${Math.min(n, y.length)} / ${y.length}`, x: 'Each email above the threshold is predicted spam. Compare with its true label and add it to the right cell.', n: Math.min(n, y.length), view: 'scored' });
      frames.push({ s: 4, t: 'Metrics from the confusion matrix', x: 'Accuracy, precision, recall and F1 all come from the four counts.', n: y.length, view: 'scored', metrics: true });
      frames.push({ s: 5, t: `ROC curve: AUC = ${f3(roc.auc)}`, x: 'Sweeping the threshold from 1 to 0 traces TPR against FPR. Drag the threshold slider to move along the curve.', n: y.length, view: 'scored', metrics: true, roc: true });
      return frames;
    }
    function draw(i, f) {
      const th = P.theme(), ctx = L.ctx; L.clear();
      const ax = P.axes(ctx, { x: 30, y: 12, w: 510, h: 300 }, [0, 1], [-0.5, 1.5], { xticks: 10, yticks: 1, xlabel: 'model score P(spam)', fmt: v => (v >= 0 && v <= 1 ? +v.toFixed(1) + '' : '') });
      if (f.view === 'scored') {
        ctx.save(); ctx.fillStyle = VCS.rgba('#e11d48', 0.06); ctx.fillRect(ax.X(t), ax.box.y, ax.box.x + ax.box.w - ax.X(t), ax.box.h); ctx.restore();
        P.line(ctx, [[ax.X(t), ax.box.y], [ax.X(t), ax.box.y + ax.box.h]], th.tp, 3);
        P.label(ctx, `threshold ${t.toFixed(2)} → predict spam`, ax.X(t) + 6, ax.box.y + 16, { color: th.tp, weight: 800, size: 11, bg: th.surface });
      }
      P.label(ctx, 'actual spam', ax.box.x + 6, ax.Y(1) - 22, { size: 11, color: th.muted });
      P.label(ctx, 'actual ham', ax.box.x + 6, ax.Y(0) + 30, { size: 11, color: th.muted });
      y.forEach((yi, k) => {
        const jitter = ((k * 37) % 11 - 5) * 0.045;
        const x = f.view === 'raw' ? 0.05 + (k / y.length) * 0.9 : p[k];
        const counted = k < f.n, h = p[k] >= t ? 1 : 0, wrong = counted && h !== yi;
        P.point(ctx, ax.X(x), ax.Y(yi + jitter), yi ? 'tri' : 'circle', yi ? '#e11d48' : '#2563eb', 5.5, { alpha: f.view === 'raw' || counted || f.n === 0 ? 1 : 0.35 });
        if (wrong) P.point(ctx, ax.X(x), ax.Y(yi + jitter), 'circle', th.text, 9, { hollow: true, lw: 1.6 });
      });
      // confusion matrix
      const yy = y.slice(0, f.n), pp = p.slice(0, f.n), c = CL.confusion(yy, pp, t), m = CL.metrics(c);
      cmBox.innerHTML = `<div class="grid g-2"><div><div class="sim-cap">Confusion matrix (${f.n} counted, threshold ${t.toFixed(2)})</div><div class="table-wrap" style="max-width:380px"><table class="data"><thead><tr><th></th><th class="num">pred spam</th><th class="num">pred ham</th></tr></thead><tbody><tr><td>actual spam</td><td class="num yes">TP ${c.TP}</td><td class="num no">FN ${c.FN}</td></tr><tr><td>actual ham</td><td class="num no">FP ${c.FP}</td><td class="num yes">TN ${c.TN}</td></tr></tbody></table></div></div>
        <div>${f.metrics ? `<div class="sim-cap">Metrics</div><div class="calc">accuracy  = (TP+TN)/N = ${f3(m.acc)}\nprecision = TP/(TP+FP) = ${f3(m.prec)}\nrecall    = TP/(TP+FN) = ${f3(m.rec)}\nF1        = ${f3(m.f1)}\nFPR       = FP/(FP+TN) = ${f3(m.fpr)}</div>` : '<p class="faint">Metrics appear once all emails are counted.</p>'}</div></div>`;
      // ROC
      const c2 = Rc.ctx; Rc.clear();
      const ax2 = P.axes(c2, { x: 50, y: 14, w: 400, h: 300 }, [0, 1], [0, 1], { xlabel: 'False positive rate', ylabel: 'True positive rate', fmt: v => +v.toFixed(1) + '' });
      P.line(c2, [[ax2.X(0), ax2.Y(0)], [ax2.X(1), ax2.Y(1)]], th.faint, 1.5, [5, 5]);
      if (f.roc) {
        P.line(c2, roc.pts.map(q => [ax2.X(q[0]), ax2.Y(q[1])]), th.tp, 3);
        const full = CL.metrics(CL.confusion(y, p, t));
        P.point(c2, ax2.X(full.fpr), ax2.Y(full.rec), 'diamond', '#d97706', 8);
        P.label(c2, `AUC = ${f3(roc.auc)}`, ax2.box.x + ax2.box.w - 8, ax2.box.y + ax2.box.h - 10, { align: 'right', weight: 800, bg: th.surface });
      } else P.label(c2, 'ROC appears at the last step', ax2.box.x + ax2.box.w / 2, ax2.box.y + ax2.box.h / 2, { align: 'center', color: th.faint });
    }
    kit.caption('Data');
    const pb = {};
    [['balanced', '⚖ Balanced'], ['imbalanced', '⚠ Imbalanced 5%']].forEach(([id, l]) => { pb[id] = kit.button(l, () => { preset = id; Object.values(pb).forEach(b => b.classList.toggle('on', b === pb[id])); kit.setFrames(build()); }); });
    pb.balanced.classList.add('on');
    kit.button('🎲 New data', () => { seed++; kit.setFrames(build()); });
    kit.slider(ctrl, 'threshold', 0.05, 0.95, 0.01, t, v => { t = v; kit.rerender(); }, v => v.toFixed(2));
    const frames = build();
    return { frames, render: draw };
  });
})();
