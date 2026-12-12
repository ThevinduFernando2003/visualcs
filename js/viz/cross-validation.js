/* VisualCS simulation — locked test split, hold-out variance, rotating k-fold validation with live fits, CV model-selection curve, final one-time test, paired fold comparison and stratified folds (all animated) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('cross-validation', function (kit) {
    const W = VCS.cv, ML = VCS.ml, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Train and test split, k-fold cross-validation rotation, model selection curve and paired comparison');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ed = kit.h('div', { class: 'lp-panel' }); kit.below.appendChild(ed);
    const ctrl = kit.h('div', { class: 'sliders' }); kit.below.appendChild(ctrl);
    let k = 5, deg = 3, degB = 5, noise = 0.3, seed = 3, S = W.setup(40, seed, noise);
    const r = v => String(W.r4(v)).replace('-', '−');
    const BLUE = '#2563eb', ORANGE = '#ea580c', GREEN = '#16a34a', RED = '#dc2626', PURPLE = '#7c3aed', GREY = '#94a3b8';
    const FOLDC = ['#2563eb', '#16a34a', '#d97706', '#7c3aed', '#db2777', '#0891b2', '#65a30d', '#dc2626', '#0f766e', '#a16207'];
    let Sel = null;
    function build() {
      S = W.setup(40, seed, noise); Sel = W.select(S, k);
      return [
        { s: 0, ph: 'split', t: 'Step 1 — lock away a test set (10 of 40 points)', x: 'Shuffle, then put 25% aside. Orange squares are the test set: no fitting, tuning or peeking until the very end.' },
        { s: 1, ph: 'hold', t: 'Step 2 — a single hold-out split is noisy', x: 'Eight different random 70/30 splits of the same 30 training points, each scoring the same degree-3 model. The scores disagree a lot.' },
        { s: 2, ph: 'kfold', t: `Step 3 — ${k}-fold cross-validation, degree ${deg}`, x: 'Each fold (one colour) takes a turn as the validation set while the model is trained on the others. The k scores give a mean and a standard error.' },
        { s: 3, ph: 'select', t: `Step 4 — choose the degree: CV picks ${Sel.best}`, x: 'Training error (grey) keeps falling; CV error (purple, ± 1 SE) is U-shaped. Note the log scale: high degrees are worse by orders of magnitude.' },
        { s: 4, ph: 'final', t: `Step 5 — refit degree ${Sel.best} on all training data, score the test set once`, x: 'The dashed curve is the true sine (known only because this is a simulation).' },
        { s: 5, ph: 'cmp', t: `Step 6 — compare degree ${deg} with degree ${degB} on the same 10 folds`, x: 'Each line joins one fold’s two scores. A paired t-test on the differences decides whether the gap is real. Right: positives per fold, plain vs stratified.', end: true }
      ];
    }
    const box = { x: 55, y: 20, w: 470, h: 330 };
    function scatterAxes(ctx, b = box) { return plot.axes(ctx, b, [0, 1], [-2, 2], { xlabel: 'x', ylabel: 'y', xticks: 5, yticks: 4 }); }
    function fcurve(ctx, A, f, color, w = 2.5, upto = 1, dash, b = box) {
      ctx.save(); ctx.beginPath(); ctx.rect(b.x, b.y, b.w, b.h); ctx.clip();
      const pts = []; for (let i = 0; i <= 200 * upto; i++) { const x = i / 200; pts.push([A.X(x), A.Y(Math.max(-5, Math.min(5, f(x))))]); }
      plot.line(ctx, pts, color, w, dash); ctx.restore();
    }
    const dot = (ctx, A, x, y, color, shape = 'circle', rr = 5, o) => plot.point(ctx, A.X(x), A.Y(y), shape, color, rr, o);
    function draw(i, fr, t) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      head.innerHTML = `<span class="ht-pill">n = 40 (30 train, 10 test)</span><span class="ht-pill b">noise σ = ${r(noise)}</span><span class="ht-pill">k = ${k}</span><span class="ht-pill g">CV choice: degree ${Sel.best}</span>`;
      if (fr.ph === 'split') {
        const A = scatterAxes(ctx), order = ML.shuffle(40, seed + 11), shown = Math.round(t * 40), testSet = new Set(S.test);
        S.xs.forEach((x, j) => { const pos = order.indexOf(j); if (pos >= shown) dot(ctx, A, x, S.ys[j], GREY, 'circle', 5); else if (testSet.has(j)) dot(ctx, A, x, S.ys[j], ORANGE, 'square', 5.5); else dot(ctx, A, x, S.ys[j], BLUE, 'circle', 5); });
        const nt = order.slice(0, shown).filter(j => testSet.has(j)).length, ntr = shown - nt, bx = 600, bw = 360;
        plot.label(ctx, 'All 40 points', bx, 60, { size: 14, weight: 800 });
        ctx.fillStyle = BLUE; ctx.fillRect(bx, 80, bw * ntr / 40, 34); ctx.fillStyle = ORANGE; ctx.fillRect(bx + bw * 30 / 40, 80, bw * nt / 40, 34);
        ctx.strokeStyle = th.axis; ctx.strokeRect(bx, 80, bw, 34);
        plot.label(ctx, `training ${ntr}`, bx + 6, 102, { size: 13, weight: 800, color: '#fff' }); if (nt) plot.label(ctx, `test ${nt}`, bx + bw * 30 / 40 + 6, 102, { size: 13, weight: 800, color: '#fff' });
        if (t > 0.98) { plot.label(ctx, '🔒 test set locked until step 5', bx, 160, { size: 15, weight: 800, color: ORANGE }); plot.label(ctx, 'All fitting, tuning and comparing', bx, 200, { size: 13 }); plot.label(ctx, 'happens inside the 30 blue points.', bx, 222, { size: 13 }); }
        plot.point(ctx, bx + 6, 300, 'circle', BLUE, 5); plot.label(ctx, 'training point', bx + 18, 304, { size: 12 }); plot.point(ctx, bx + 136, 300, 'square', ORANGE, 5.5); plot.label(ctx, 'test point', bx + 148, 304, { size: 12 });
        calc.textContent = 'shuffle first (so the split is random), then split — every later decision uses the training points only';
        return;
      }
      if (fr.ph === 'hold') {
        const H = W.holdout(S, 3), cur = Math.min(7, Math.floor(t * 8)), sh = ML.shuffle(S.tx.length, cur + 1), cut = Math.round(S.tx.length * 0.7), val = new Set(sh.slice(cut));
        const A = scatterAxes(ctx), a = sh.slice(0, cut), f = ML.polyFit(a.map(j => S.tx[j]), a.map(j => S.ty[j]), 3);
        S.tx.forEach((x, j) => dot(ctx, A, x, S.ty[j], val.has(j) ? GREEN : BLUE, val.has(j) ? 'diamond' : 'circle', 5));
        fcurve(ctx, A, f.predict, BLUE, 2.5);
        plot.label(ctx, `split ${cur + 1}: validation MSE ${r(H[cur])}`, box.x + 8, box.y + 18, { size: 13, weight: 800, bg: th.surface });
        const B = plot.axes(ctx, { x: 620, y: 30, w: 340, h: 250 }, [0, 9], [0, 0.35], { xlabel: 'random split', ylabel: 'validation MSE', xticks: 9, yticks: 7, xfmt: v => (v > 0.5 && v < 9 - 0.5 ? String(Math.round(v)) : ''), yfmt: v => r(v) });
        H.forEach((h, j) => { if (j > cur) return; ctx.fillStyle = j === cur ? GREEN : VCS.rgba(GREEN, 0.45); const x0 = B.X(j + 1) - 14; ctx.fillRect(x0, B.Y(h), 28, B.Y(0) - B.Y(h)); });
        if (t > 0.98) { const lo = Math.min(...H), hi = Math.max(...H); plot.label(ctx, `range ${r(lo)} … ${r(hi)} (×${(hi / lo).toFixed(1)})`, 620, 345, { size: 14, weight: 800, color: RED }); }
        plot.point(ctx, 630, 370, 'circle', BLUE, 5); plot.label(ctx, 'fit on 70%', 642, 374, { size: 12 }); plot.point(ctx, 740, 370, 'diamond', GREEN, 5); plot.label(ctx, 'validate on 30%', 752, 374, { size: 12 });
        calc.textContent = 'same data, same model, different luck: a single split can make a model look much better or worse than it is';
        return;
      }
      if (fr.ph === 'kfold') {
        const K = W.kfold(S, deg, k), cur = Math.min(k - 1, Math.floor(t * k * 1.0001)), vf = new Set(K.folds[cur]), foldOf = {};
        K.folds.forEach((F, q) => F.forEach(j => { foldOf[j] = q; }));
        const A = scatterAxes(ctx, { x: 55, y: 20, w: 430, h: 330 }), b2 = { x: 55, y: 20, w: 430, h: 330 }, tr = S.tx.map((_, j) => j).filter(j => !vf.has(j));
        const f = ML.polyFit(tr.map(j => S.tx[j]), tr.map(j => S.ty[j]), deg);
        S.tx.forEach((x, j) => dot(ctx, A, x, S.ty[j], vf.has(j) ? FOLDC[cur % 10] : VCS.rgba(GREY, 0.9), vf.has(j) ? 'diamond' : 'circle', vf.has(j) ? 6.5 : 4.5));
        fcurve(ctx, A, f.predict, th.text, 2.5, 1, null, b2);
        const gx = 540, gy = 40, cw = 12, ch = Math.min(22, 170 / k);
        plot.label(ctx, 'fold assignment (rows = rounds)', gx, gy - 12, { size: 12, weight: 800 });
        for (let q = 0; q < k; q++) {
          for (let j = 0; j < 30; j++) { const isVal = foldOf[j] === q; ctx.fillStyle = isVal ? FOLDC[q % 10] : VCS.rgba(GREY, q <= cur ? 0.45 : 0.18); ctx.fillRect(gx + j * cw, gy + q * ch, cw - 1.5, ch - 2); }
          if (q === cur) { ctx.strokeStyle = th.text; ctx.lineWidth = 2; ctx.strokeRect(gx - 2, gy + q * ch - 1, 30 * cw + 1, ch); }
          if (q <= cur) plot.label(ctx, r(K.scores[q]), gx + 30 * cw + 8, gy + q * ch + ch / 2 + 4, { size: 11, mono: true, weight: 800, color: FOLDC[q % 10] });
        }
        const by = gy + k * ch + 30, mx = Math.max(...K.scores) * 1.1;
        const B = plot.axes(ctx, { x: gx + 30, y: by, w: 330, h: 360 - by }, [0, k + 1], [0, mx], { xticks: k + 1, yticks: 3, xfmt: v => (v > 0.5 && v < k + 0.5 ? String(Math.round(v)) : ''), yfmt: v => r(v), ylabel: 'MSE' });
        K.scores.forEach((s, q) => { if (q > cur) return; ctx.fillStyle = FOLDC[q % 10]; ctx.fillRect(B.X(q + 1) - 9, B.Y(Math.min(s, mx)), 18, B.Y(0) - B.Y(Math.min(s, mx))); });
        if (cur === k - 1 && t > 0.98) { plot.line(ctx, [[B.X(0), B.Y(Math.min(K.mean, mx))], [B.X(k + 1), B.Y(Math.min(K.mean, mx))]], RED, 2, [6, 4]); plot.label(ctx, `mean ${r(K.mean)} ± ${r(K.se)}`, B.X(k + 1) - 4, B.Y(Math.min(K.mean, mx)) - 6, { size: 12, weight: 800, color: RED, align: 'right', bg: th.surface }); }
        calc.textContent = `round ${cur + 1}/${k}: train on ${30 - vf.size} points, validate on ${vf.size} → MSE ${r(K.scores[cur])}` + (t > 0.98 ? `;  CV = mean of ${k} = ${r(K.mean)}, SE = sd/√k = ${r(K.se)}` : '');
        return;
      }
      if (fr.ph === 'select') {
        const R = Sel.rows, L10 = v => Math.log10(Math.max(1e-3, v)), up = 1 + t * 9.0001;
        const A = plot.axes(ctx, { x: 70, y: 20, w: 520, h: 320 }, [0, 11], [-2, 2], { xlabel: 'polynomial degree', ylabel: 'MSE (log scale)', xticks: 11, yticks: 4, xfmt: v => (v > 0.5 && v < 11 - 0.5 ? String(Math.round(v)) : ''), yfmt: v => { const x = 10 ** v; return x >= 1 ? String(Math.round(x)) : String(+x.toPrecision(2)); } });
        ctx.save(); ctx.beginPath(); ctx.rect(70, 20, 520, 320); ctx.clip();
        const vis = R.filter(q => q.d <= up);
        plot.line(ctx, vis.map(q => [A.X(q.d), A.Y(L10(q.train))]), GREY, 3);
        vis.forEach(q => { plot.line(ctx, [[A.X(q.d), A.Y(L10(Math.max(1e-3, q.cv - q.se)))], [A.X(q.d), A.Y(L10(q.cv + q.se))]], VCS.rgba(PURPLE, 0.5), 2); });
        plot.line(ctx, vis.map(q => [A.X(q.d), A.Y(L10(q.cv))]), PURPLE, 3);
        vis.forEach(q => { plot.point(ctx, A.X(q.d), A.Y(L10(q.train)), 'square', GREY, 4.5); plot.point(ctx, A.X(q.d), A.Y(L10(q.cv)), 'circle', q.d === Sel.best && t > 0.98 ? GREEN : PURPLE, q.d === Sel.best && t > 0.98 ? 8 : 5); });
        ctx.restore();
        if (t > 0.98) { const b = R[Sel.best - 1]; plot.line(ctx, [[A.X(0), A.Y(L10(b.cv + b.se))], [A.X(11), A.Y(L10(b.cv + b.se))]], GREEN, 1.5, [4, 4]); plot.label(ctx, 'best + 1 SE', A.X(11) - 6, A.Y(L10(b.cv + b.se)) - 6, { size: 11, color: GREEN, align: 'right', weight: 800 }); }
        const x0 = 640; plot.label(ctx, 'degree   train     CV ± SE', x0, 40, { size: 12, mono: true, weight: 800 });
        R.forEach((q, j) => { if (q.d > up) return; plot.label(ctx, `${String(q.d).padStart(4)}   ${q.train.toFixed(3)}   ${q.cv < 100 ? q.cv.toFixed(3) : q.cv.toFixed(0)} ± ${q.se < 100 ? q.se.toFixed(3) : q.se.toFixed(0)}`, x0, 64 + j * 22, { size: 12, mono: true, color: q.d === Sel.best && t > 0.98 ? GREEN : th.text, weight: q.d === Sel.best ? 800 : 600 }); });
        plot.point(ctx, 650, 300, 'square', GREY, 4.5); plot.label(ctx, 'training error', 662, 304, { size: 12 }); plot.point(ctx, 780, 300, 'circle', PURPLE, 5); plot.label(ctx, `${k}-fold CV error`, 792, 304, { size: 12 });
        calc.textContent = `lowest CV at degree ${Sel.best} (${R[Sel.best - 1].cv}); one-SE rule → degree ${Sel.oneSE}; training error alone would pick degree 10`;
        return;
      }
      if (fr.ph === 'final') {
        const F = W.final(S, Sel.best), A = scatterAxes(ctx);
        fcurve(ctx, A, ML.truth, th.muted, 2, 1, [6, 5]);
        S.tx.forEach((x, j) => dot(ctx, A, x, S.ty[j], BLUE, 'circle', 4.5));
        fcurve(ctx, A, F.f.predict, GREEN, 3.5, t);
        if (t > 0.5) S.ex.forEach((x, j) => { dot(ctx, A, x, S.ey[j], ORANGE, 'square', 6); plot.line(ctx, [[A.X(x), A.Y(S.ey[j])], [A.X(x), A.Y(F.f.predict(x))]], VCS.rgba(ORANGE, 0.8), 1.5); });
        const x0 = 600, rows = [['training MSE', F.train, GREY], [`${k}-fold CV estimate`, Sel.rows[Sel.best - 1].cv, PURPLE], ['test MSE (10 points, once)', F.test, ORANGE], ['true error (sim only)', F.trueErr, th.muted]];
        const B = plot.axes(ctx, { x: x0 + 160, y: 40, w: 200, h: 180 }, [0, Math.max(...rows.map(q => q[1])) * 1.2], [0, 4], { xticks: 3, yticks: 4, xfmt: v => r(v), yfmt: () => '', grid: false });
        rows.forEach((q, j) => { const y = B.Y(3.5 - j), w = (B.X(q[1]) - B.X(0)) * Math.min(1, t * 1.4); ctx.fillStyle = q[2]; ctx.fillRect(B.X(0), y - 12, w, 24); plot.label(ctx, q[0], x0 + 150, y + 4, { size: 12, weight: 800, align: 'right' }); plot.label(ctx, r(q[1]), B.X(0) + w + 6, y + 4, { size: 12, mono: true, weight: 800 }); });
        plot.label(ctx, 'orange lines: test residuals', x0, 270, { size: 12, color: th.muted }); plot.label(ctx, 'dashed: true curve sin(2πx)', x0, 292, { size: 12, color: th.muted });
        calc.textContent = `final model: degree ${Sel.best} refitted on all 30 training points; the test score is reported, never used to change the model`;
        return;
      }
      if (fr.ph === 'cmp') {
        const P = W.paired(S, deg, degB, 10), cap = 0.8, clamp = v => Math.min(cap, v);
        const A = plot.axes(ctx, { x: 70, y: 20, w: 300, h: 320 }, [0, 1], [0, cap], { ylabel: 'fold MSE', xticks: 1, yticks: 4, xfmt: v => (v < 0.5 ? `degree ${deg}` : `degree ${degB}`), yfmt: v => r(v), grid: true });
        const n = Math.ceil(t * 10);
        P.A.forEach((a, j) => { if (j >= n) return; const b = P.B[j], col = b > a ? BLUE : RED; plot.line(ctx, [[A.X(0.08), A.Y(clamp(a))], [A.X(0.92), A.Y(clamp(b))]], col, 2); plot.point(ctx, A.X(0.08), A.Y(clamp(a)), 'circle', col, 4.5); plot.point(ctx, A.X(0.92), A.Y(clamp(b)), 'circle', col, 4.5); });
        const x0 = 400; plot.label(ctx, `blue: degree ${deg} better on that fold`, x0, 40, { size: 12, color: BLUE, weight: 800 }); plot.label(ctx, `red: degree ${degB} better`, x0, 60, { size: 12, color: RED, weight: 800 });
        if (t > 0.98) {
          [[`mean difference d̄ = ${r(P.mean)}`], [`sd of differences = ${r(P.sd)}`], [`t = d̄/(s/√10) = ${r(P.t)}, df = 9`], [`p = ${r(P.p)} → ${P.p < 0.05 ? 'significant' : 'not significant'}`, P.p < 0.05 ? GREEN : RED]].forEach((q, j) => plot.label(ctx, q[0], x0, 100 + j * 24, { size: 13, mono: true, weight: 800, color: q[1] || th.text }));
        }
        const St = W.strat(4, 2), B = plot.axes(ctx, { x: 700, y: 60, w: 260, h: 200 }, [0, 5], [0, 3], { xlabel: 'fold (20 rows, 4 positives)', ylabel: 'positives', xticks: 5, yticks: 3, xfmt: v => (v > 0.5 && v < 5 - 0.5 ? String(Math.round(v)) : ''), yfmt: v => String(Math.round(v)) });
        plot.label(ctx, 'stratification', 700, 44, { size: 13, weight: 800 });
        [St.plain, St.strat].forEach((arr, s) => arr.forEach((c, q) => { const h = c * Math.min(1, t * 1.3); ctx.fillStyle = s ? GREEN : GREY; ctx.fillRect(B.X(q + 1) - 22 + s * 22, B.Y(h), 20, B.Y(0) - B.Y(h)); }));
        ctx.fillStyle = GREY; ctx.fillRect(700, 310, 12, 12); plot.label(ctx, 'plain shuffle', 718, 320, { size: 12 }); ctx.fillStyle = GREEN; ctx.fillRect(820, 310, 12, 12); plot.label(ctx, 'stratified', 838, 320, { size: 12 });
        calc.textContent = `paired on the same folds: ${P.wins}/10 folds favour degree ${deg} over ${degB} by error difference; plain folds can leave a fold with no positives (${St.plain.join(', ')})`;
      }
    }
    function render(i, fr, o) { plot.animate(C, o && o.animate, fr.ph === 'kfold' ? 1700 : fr.ph === 'hold' ? 1600 : 1100, t => draw(i, fr, t)); }
    const row = kit.h('div', { class: 'lp-row' }); ed.appendChild(row);
    row.appendChild(kit.h('span', { class: 'sim-cap' }, 'Data'));
    const nb = kit.h('button', { class: 'btn btn-sm', type: 'button' }, 'New random sample'); nb.addEventListener('click', () => { seed += 1; kit.setFrames(build(), true); }); row.appendChild(nb);
    kit.slider(ctrl, 'folds k', 2, 10, 1, k, v => { k = Math.round(v); kit.setFrames(build(), true); });
    kit.slider(ctrl, 'model degree (steps 3, 6)', 1, 10, 1, deg, v => { deg = Math.round(v); kit.setFrames(build(), true); });
    kit.slider(ctrl, 'rival degree (step 6)', 1, 10, 1, degB, v => { degB = Math.round(v); kit.setFrames(build(), true); });
    kit.slider(ctrl, 'noise σ', 0.05, 0.6, 0.05, noise, v => { noise = v; kit.setFrames(build(), true); });
    return { frames: build(), render };
  });
})();
