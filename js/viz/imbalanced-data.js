/* VisualCS simulation — imbalanced classification: accuracy paradox, plain vs class-weighted logistic boundary, SMOTE synthesis, threshold sweep with precision/recall/F1 curves, and a strategy comparison (all animated) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('imbalanced-data', function (kit) {
    const I = VCS.imb, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Imbalanced data: decision boundaries, confusion matrices, SMOTE synthetic points, precision–recall curves and model comparison');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sliders' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    const r = v => String(I.r4(v)).replace('-', '−'), pct = v => (v * 100).toFixed(1) + '%';
    const Cm = I.compare(), P = Cm.P, Q = Cm.Q, plain = Cm.models.plain, Sw = I.sweep(plain, Q, 100);
    let thr = 0.3, wMin = 10, weighted = Cm.models.weighted, wRes = I.metrics(weighted, Q);
    const logit = t => Math.log(t / (1 - t));
    function build() {
      return [
        { s: 0, ph: 'paradox', t: 'The accuracy paradox: predict “majority” for everyone', x: 'Training data: 200 blue (class 0) and 20 red (class 1). A model that always answers “0” is right on 2 000 of the 2 200 test points — 90.9% accuracy — and finds none of the 200 positives.' },
        { s: 1, ph: 'plain', t: 'Plain logistic regression, threshold 0.5', x: 'Shaded = predicted class 1 (p̂ ≥ 0.5). The boundary hugs the red cluster because the 200 blue points dominate the loss: on the test set it misses about a third of the positives.' },
        { s: 2, ph: 'weight', t: `Class weights: each red error counts ${r(wMin)}× more`, x: 'Watch the boundary slide from the plain model (dashed) into the blue cloud. Red points are drawn bigger to show their weight. Recall rises; so do false positives.' },
        { s: 3, ph: 'smote', t: 'SMOTE: synthesise red points between red neighbours', x: 'Each new point (hollow) is placed at a random spot on the segment from a red point to one of its 5 nearest red neighbours, until the classes are 200 : 200. The model retrained on that set gets the solid boundary.' },
        { s: 4, ph: 'thresh', t: `Moving the threshold of the plain model: t = ${r(thr)}`, x: 'Right: precision, recall and F1 on the test set for every threshold. Lowering t predicts class 1 more often: recall climbs, precision falls. The diamond marks the F1-best threshold.' },
        { s: 5, ph: 'compare', t: 'Comparison on the same 2 200 untouched test points', x: 'Accuracy (grey) barely moves: the useless “always 0” baseline scores almost as high as the best model, so it cannot tell them apart. The remedies trade precision for recall in almost the same way; the plain model with a tuned threshold is as good as any of them.', end: true }
      ];
    }
    const L = { x: 50, y: 20, w: 400, h: 340 }, XR = [-3, 4], YR = [-3, 4];
    function scatter(ctx, Ax, pts, o = {}) { pts.forEach(p => plot.point(ctx, Ax.X(p[0]), Ax.Y(p[1]), p[2] ? 'circle' : 'square', p[2] ? RED : BLUE, p[2] ? (o.big || 4.5) : 3.2, { alpha: p[2] ? 0.95 : (o.fade || 0.55) })); }
    function boundary(ctx, Ax, b, t, color, w, dash) {
      const Lg = logit(t), y = x => (Lg - b[0] - b[1] * x) / b[2];
      const pts = []; for (let x = XR[0]; x <= XR[1] + 1e-9; x += 0.05) { const v = y(x); if (v >= YR[0] && v <= YR[1]) pts.push([Ax.X(x), Ax.Y(v)]); }
      if (pts.length > 1) plot.line(ctx, pts, color, w, dash);
    }
    function shade(ctx, Ax, b, t, rev = 1) {
      const Lg = logit(t), cell = 8;
      for (let px = 0; px < L.w; px += cell) for (let py = 0; py < L.h; py += cell) {
        if (px / L.w > rev) continue; const x = Ax.ix(L.x + px + cell / 2), y = Ax.iy(L.y + py + cell / 2);
        if (b[0] + b[1] * x + b[2] * y >= Lg) { ctx.fillStyle = VCS.rgba(RED, 0.12); ctx.fillRect(L.x + px, L.y + py, cell, cell); }
      }
    }
    const axes = ctx => plot.axes(ctx, L, XR, YR, { xlabel: 'x₁', ylabel: 'x₂', xticks: 7, yticks: 7, xfmt: v => String(Math.round(v)).replace('-', '−'), yfmt: v => String(Math.round(v)).replace('-', '−') });
    function confusion(ctx, m, t, x0 = 520, y0 = 40) {
      const th = plot.theme(), cw = 130, ch = 62, n = v => String(Math.round(v * t));
      plot.label(ctx, 'predicted 1', x0 + 110 + cw / 2, y0 - 8, { size: 12, weight: 800, align: 'center', color: th.muted });
      plot.label(ctx, 'predicted 0', x0 + 110 + cw * 1.5, y0 - 8, { size: 12, weight: 800, align: 'center', color: th.muted });
      [['actual 1', [['TP', m.tp, GREEN], ['FN', m.fn, RED]]], ['actual 0', [['FP', m.fp, AMBER], ['TN', m.tn, GREY]]]].forEach(([lab, cells], ri) => {
        plot.label(ctx, lab, x0, y0 + ri * ch + ch / 2 + 5, { size: 12, weight: 800, color: th.muted });
        cells.forEach(([nm, v, c], ci) => { const cx = x0 + 110 + ci * cw, cy = y0 + ri * ch; ctx.fillStyle = VCS.rgba(c, 0.18); ctx.fillRect(cx, cy, cw - 4, ch - 4); ctx.strokeStyle = c; ctx.lineWidth = 1.5; ctx.strokeRect(cx, cy, cw - 4, ch - 4); plot.label(ctx, nm, cx + 8, cy + 18, { size: 12, weight: 800, color: c }); plot.label(ctx, n(v), cx + (cw - 4) / 2, cy + 44, { size: 20, weight: 800, align: 'center', mono: true }); });
      });
      const bars = [['accuracy', m.acc, GREY], ['precision', m.prec, PURPLE], ['recall', m.rec, RED], ['F1', m.f1, GREEN], ['balanced acc', m.bal, AMBER]];
      bars.forEach(([nm, v, c], k) => { const by = y0 + 150 + k * 32; plot.label(ctx, nm, x0, by + 14, { size: 13, weight: 700 }); ctx.fillStyle = VCS.rgba(c, 0.85); ctx.fillRect(x0 + 110, by, 260 * v * t, 20); ctx.strokeStyle = plot.theme().axis; ctx.lineWidth = 1; ctx.strokeRect(x0 + 110, by, 260, 20); plot.label(ctx, (v * t).toFixed(3), x0 + 380, by + 15, { size: 13, mono: true, weight: 800 }); });
    }
    function draw(i, fr, t) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      head.innerHTML = `<span class="ht-pill">train 200 : 20</span><span class="ht-pill">test 2 000 : 200</span><span class="ht-pill b">positive rate ${pct(Sw.base)}</span><span class="ht-pill g">best-F1 threshold ${Sw.best.t}</span>`;
      if (fr.ph === 'compare') {
        const rows = [['always 0', Cm.res.majority], ['plain t=0.5', Cm.res.plain], [`plain t=${thr}`, I.metrics(plain, Q, thr)], [`weights ×${wMin}`, wRes], ['under-sample', Cm.res.under], ['over-sample', Cm.res.over], ['SMOTE', Cm.res.smote]];
        const box = { x: 70, y: 30, w: 880, h: 290 }, Ax = plot.axes(ctx, box, [0, 7], [0, 1], { ylabel: 'score', xticks: 7, yticks: 5, xfmt: () => '' });
        const keys = [['acc', GREY, 'accuracy'], ['prec', PURPLE, 'precision'], ['rec', RED, 'recall'], ['f1', GREEN, 'F1']], bw = 24;
        rows.forEach(([nm, m], g) => {
          const cx = Ax.X(g + 0.5); keys.forEach(([k, c], j) => { const v = m[k] * Math.min(1, t * 1.4 - g * 0.06 > 0 ? Math.min(1, t * 1.4 - g * 0.06) : 0), x = cx - 2 * bw + j * bw; ctx.fillStyle = VCS.rgba(c, 0.85); ctx.fillRect(x + 1, Ax.Y(v), bw - 2, Ax.Y(0) - Ax.Y(v)); });
          plot.label(ctx, nm, cx, box.y + box.h + 18, { size: 12, weight: 800, align: 'center' });
          plot.label(ctx, `F1 ${m.f1.toFixed(2)}`, cx, box.y + box.h + 34, { size: 11, mono: true, align: 'center', color: GREEN });
        });
        keys.forEach(([, c, nm], j) => { ctx.fillStyle = c; ctx.fillRect(600 + j * 90, 8, 12, 12); plot.label(ctx, nm, 618 + j * 90, 19, { size: 11, weight: 700 }); });
        calc.textContent = `always 0: accuracy ${pct(Cm.res.majority.acc)}, recall 0 · plain t=0.5: recall ${r(Cm.res.plain.rec)} · weights: recall ${r(wRes.rec)}, precision ${r(wRes.prec)} · SMOTE: recall ${r(Cm.res.smote.rec)} · best F1 overall comes from simply tuning the threshold (${Sw.best.f1})`;
        return;
      }
      const Ax = axes(ctx);
      if (fr.ph === 'paradox') {
        scatter(ctx, Ax, P);
        plot.label(ctx, '■ class 0 (200)   ● class 1 (20)', L.x + 8, L.y + 16, { size: 12, weight: 800, bg: th.surface });
        confusion(ctx, Cm.res.majority, t);
        calc.textContent = `accuracy = (TP + TN)/n = (0 + 2000)/2200 = ${r(Cm.res.majority.acc)} — but recall = TP/(TP + FN) = 0/200 = 0`;
        return;
      }
      if (fr.ph === 'plain' || fr.ph === 'weight') {
        const b0 = plain.b, b1 = fr.ph === 'weight' ? weighted.b : plain.b, k = fr.ph === 'weight' ? t : 1, b = b0.map((v, j) => v + (b1[j] - v) * k);
        shade(ctx, Ax, b, 0.5, fr.ph === 'plain' ? t : 1);
        if (fr.ph === 'weight') boundary(ctx, Ax, plain.b, 0.5, th.muted, 2, [6, 4]);
        scatter(ctx, Ax, P, { big: fr.ph === 'weight' ? 3 + 1.1 * Math.sqrt(wMin) * k + 4.5 * (1 - k) : 4.5 });
        if (fr.ph === 'plain' ? t > 0.3 : true) boundary(ctx, Ax, b, 0.5, PURPLE, 3);
        const m = fr.ph === 'weight' ? (t > 0.98 ? wRes : I.metrics({ prob: p => 1 / (1 + Math.exp(-(b[0] + b[1] * p[0] + b[2] * p[1]))) }, Q)) : Cm.res.plain;
        confusion(ctx, m, fr.ph === 'plain' ? t : 1);
        plot.label(ctx, `boundary: ${r(b[0])} + ${r(b[1])}x₁ + ${r(b[2])}x₂ = 0`, L.x + 8, L.y + 16, { size: 12, mono: true, bg: th.surface, color: PURPLE, weight: 800 });
        calc.textContent = fr.ph === 'plain' ? `TP ${m.tp}, FN ${m.fn}: recall ${r(m.rec)}; FP ${m.fp}: precision ${r(m.prec)} — accuracy ${r(m.acc)} looks great but ${m.fn} positives are missed`
          : `weights: class 1 ×${r(wMin)}, class 0 ×1 → the loss is balanced, the intercept rises from ${r(plain.b[0])} to ${r(weighted.b[0])} and recall goes ${r(Cm.res.plain.rec)} → ${r(wRes.rec)}, precision ${r(Cm.res.plain.prec)} → ${r(wRes.prec)}`;
        return;
      }
      if (fr.ph === 'smote') {
        const syn = Cm.Sm.syn, n = Math.round(t * syn.length), last = syn[Math.max(0, n - 1)];
        scatter(ctx, Ax, P, { fade: 0.35 });
        syn.slice(0, n).forEach(s => plot.point(ctx, Ax.X(s[0]), Ax.Y(s[1]), 'circle', RED, 3.5, { hollow: true, lw: 1.5, alpha: 0.8 }));
        if (n > 0 && n < syn.length) { plot.line(ctx, [[Ax.X(last[3][0]), Ax.Y(last[3][1])], [Ax.X(last[4][0]), Ax.Y(last[4][1])]], AMBER, 2.5); plot.circle(ctx, Ax.X(last[0]), Ax.Y(last[1]), 8, AMBER, { lw: 2.5 }); }
        boundary(ctx, Ax, plain.b, 0.5, th.muted, 2, [6, 4]);
        if (t > 0.98) boundary(ctx, Ax, Cm.models.smote.b, 0.5, PURPLE, 3);
        const s0 = syn[0], x0 = 520;
        plot.label(ctx, 'x_new = x + u · (x_nn − x),  u ~ U(0, 1)', x0, 50, { size: 15, mono: true, weight: 800 });
        plot.label(ctx, `first: x = (${r(s0[3][0])}, ${r(s0[3][1])})`, x0, 84, { size: 13, mono: true });
        plot.label(ctx, `       x_nn = (${r(s0[4][0])}, ${r(s0[4][1])})`, x0, 106, { size: 13, mono: true });
        plot.label(ctx, `       → (${r(s0[0])}, ${r(s0[1])})`, x0, 128, { size: 13, mono: true, color: RED, weight: 800 });
        plot.label(ctx, `synthetic points: ${n} / ${syn.length}`, x0, 170, { size: 15, weight: 800, color: AMBER });
        plot.label(ctx, `class 1 now ${20 + n} vs class 0 200`, x0, 194, { size: 13 });
        const m = Cm.res.smote;
        if (t > 0.98) { plot.label(ctx, `retrained model on test data:`, x0, 236, { size: 13, weight: 800, color: PURPLE }); plot.label(ctx, `recall ${r(Cm.res.plain.rec)} → ${r(m.rec)}`, x0, 260, { size: 13, mono: true }); plot.label(ctx, `precision ${r(Cm.res.plain.prec)} → ${r(m.prec)}`, x0, 282, { size: 13, mono: true }); plot.label(ctx, `F1 ${r(Cm.res.plain.f1)} → ${r(m.f1)}`, x0, 304, { size: 13, mono: true }); }
        plot.label(ctx, '● real   ○ synthetic   - - plain boundary   — SMOTE model', x0, 350, { size: 12, weight: 800, color: th.muted });
        calc.textContent = 'SMOTE only creates points inside the convex hull of nearby minority points — no new information, just a denser, smoother minority region. Apply it to training folds only.';
        return;
      }
      if (fr.ph === 'thresh') {
        const tt = 0.5 + (thr - 0.5) * t, m = I.metrics(plain, Q, tt);
        shade(ctx, Ax, plain.b, tt); scatter(ctx, Ax, P);
        boundary(ctx, Ax, plain.b, 0.5, th.muted, 2, [6, 4]); boundary(ctx, Ax, plain.b, tt, PURPLE, 3);
        plot.label(ctx, `p̂ = ${r(tt)} contour`, L.x + 8, L.y + 16, { size: 12, weight: 800, bg: th.surface, color: PURPLE });
        const B = { x: 560, y: 40, w: 400, h: 280 }, Ar = plot.axes(ctx, B, [0, 1], [0, 1], { xlabel: 'threshold t', ylabel: 'score', xticks: 5, yticks: 5 });
        [['prec', PURPLE, 'precision'], ['rec', RED, 'recall'], ['f1', GREEN, 'F1']].forEach(([k, c, nm], j) => { plot.line(ctx, Sw.pts.filter(p => p.t > 0 && p.t < 1).map(p => [Ar.X(p.t), Ar.Y(p[k])]), c, 2.6); ctx.fillStyle = c; ctx.fillRect(B.x + 40 + j * 100, B.y - 24, 12, 12); plot.label(ctx, nm, B.x + 58 + j * 100, B.y - 13, { size: 12, weight: 800, color: c }); });
        plot.line(ctx, [[Ar.X(0), Ar.Y(Sw.base)], [Ar.X(1), Ar.Y(Sw.base)]], GREY, 1.5, [3, 4]); plot.label(ctx, 'positive rate', Ar.X(0.02), Ar.Y(Sw.base) - 5, { size: 11, color: th.muted });
        plot.point(ctx, Ar.X(Sw.best.t), Ar.Y(Sw.best.f1), 'diamond', GREEN, 8);
        plot.line(ctx, [[Ar.X(tt), Ar.Y(0)], [Ar.X(tt), Ar.Y(1)]], th.text, 1.8, [4, 3]);
        [[m.prec, PURPLE], [m.rec, RED], [m.f1, GREEN]].forEach(([v, c]) => plot.point(ctx, Ar.X(tt), Ar.Y(v), 'circle', c, 5));
        calc.textContent = `t = ${r(tt)}: TP ${m.tp}, FP ${m.fp}, FN ${m.fn} → precision ${r(m.prec)}, recall ${r(m.rec)}, F1 ${r(m.f1)} · best F1 ${Sw.best.f1} at t = ${Sw.best.t} · ROC-AUC ${Sw.auc} (same for every t)`;
      }
    }
    function render(i, fr, o) { plot.animate(C, o && o.animate, fr.ph === 'smote' ? 1700 : 1300, t => draw(i, fr, t)); }
    kit.slider(ctrl, 'threshold t', 0.05, 0.95, 0.01, thr, v => { thr = Math.round(v * 100) / 100; kit.setFrames(build(), true); });
    kit.slider(ctrl, 'class-1 weight', 1, 30, 1, wMin, v => { wMin = Math.round(v); weighted = I.logreg(P, P.map(p => (p[2] ? wMin : 1))); wRes = I.metrics(weighted, Q); kit.setFrames(build(), true); });
    return { frames: build(), render };
  });
})();
