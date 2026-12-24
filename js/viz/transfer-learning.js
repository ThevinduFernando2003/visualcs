/* VisualCS simulation — transfer learning: a 10-unit tanh network pretrained on y = sin x, then three ways to learn the target 1.3 sin x + 0.4 from a few points (from scratch, frozen body + new head, full fine-tuning) drawn against the true target with test errors, then zero-shot classification of an unseen animal by cosine similarity of attribute vectors; sliders: number of target points and how far right they reach; from VCS.aml */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('transfer-learning', function (kit) {
    const A = VCS.aml, plot = VCS.plot, D = A.DATA;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Transfer learning');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', AMBER = '#d97706', RED = '#dc2626', PURPLE = '#7c3aed';
    let nT = 5, right = 0;
    const COL = { src: BLUE, scratch: RED, frozen: AMBER, fine: GREEN }, NAME = { src: 'pretrained (no adaptation)', scratch: 'from scratch', frozen: 'frozen body + new head', fine: 'fine-tune all' };
    function build() {
      const T = A.transferExperiment({ nT, span: [-3, right] }), Z = A.zeroShot(D.zsl.classes, D.zsl.pred), f = [];
      f.push({ s: 2, T, show: ['src'], src: true, t: `Pretrained on y = sin x (source MSE ${T.srcOnSource.toFixed(4)}); applied to the target unchanged: test MSE ${T.src.test.toFixed(3)}`, x: 'The source model has learned sine-shaped hidden features.' });
      f.push({ s: 3, T, show: ['scratch'], t: `From scratch on ${nT} target points: train ${T.scratch.train.toFixed(4)}, test ${T.scratch.test.toFixed(3)}`, x: 'Nothing constrains the curve where there is no target data.' });
      f.push({ s: 3, T, show: ['frozen'], t: `Frozen body, new head: train ${T.frozen.train.toFixed(4)}, test ${T.frozen.test.toFixed(3)}`, x: 'Only the output weights change: the old features are rescaled and shifted.' });
      f.push({ s: 3, T, show: ['fine'], t: `Fine-tune all at a small learning rate: train ${T.fine.train.toFixed(4)}, test ${T.fine.test.toFixed(3)}`, x: 'Conservative training: start from the source weights and move them a little.' });
      f.push({ s: 3, T, show: ['scratch', 'frozen', 'fine'], cmp: true, t: `Test MSE: scratch ${T.scratch.test.toFixed(3)} · frozen ${T.frozen.test.toFixed(3)} · fine-tune ${T.fine.test.toFixed(3)}`, x: 'All three fit the training points; they differ where there is no target data.' });
      f.push({ s: 5, Z, t: `Zero-shot: ${Z.scores.map(s => `${s.name} ${s.s.toFixed(3)}`).join(', ')} → ${Z.best}`, x: 'Predict attributes from the image, then choose the class whose attribute description is most similar.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.T) {
        const T = fr.T, bx = 70, by = 30, bw = 620, bh = 360, X = x => bx + (x + 3) / 6 * bw, Y = y => by + bh - (y + 1.6) / 3.8 * bh;
        ctx.save(); ctx.strokeStyle = th.grid; ctx.strokeRect(bx, by, bw, bh); ctx.restore();
        plot.line(ctx, [[X(-3), Y(0)], [X(3), Y(0)]], VCS.rgba(th.muted, 0.4), 1);
        if (fr.src) plot.line(ctx, T.xs.map((x, k) => [X(x), Y(T.ys[k])]), VCS.rgba(BLUE, 0.35), 6);
        plot.line(ctx, T.xtest.map((x, k) => [X(x), Y(T.ytest[k])]), th.text, 2, [6, 5]);
        fr.show.forEach(key => plot.line(ctx, T.xtest.map((x, k) => [X(x), Y(Math.max(-1.6, Math.min(2.2, T[key].curve[k])))]), COL[key], 3));
        T.xt.forEach((x, k) => plot.circle(ctx, X(x), Y(T.yt[k]), 7, PURPLE, { fill: VCS.rgba(PURPLE, 0.85) }));
        const lg = [['true target 1.3 sin x + 0.4', th.text], ['target training points', PURPLE]].concat(fr.src ? [['source y = sin x', BLUE]] : []).concat(fr.show.map(k => [NAME[k], COL[k]]));
        lg.forEach(([n, c], q) => plot.label(ctx, `■ ${n}`, 720, 50 + q * 26, { size: 13, weight: 800, color: c }));
        if (fr.cmp) ['scratch', 'frozen', 'fine'].forEach((k, q) => { const v = T[k].test, w = Math.min(1, v / Math.max(T.scratch.test, T.frozen.test, T.fine.test)) * 220; ctx.save(); ctx.fillStyle = VCS.rgba(COL[k], 0.8); ctx.fillRect(720, 250 + q * 44, w, 30); ctx.restore(); plot.label(ctx, `${v.toFixed(3)}`, 726 + w, 270 + q * 44, { size: 13, weight: 800, mono: true }); });
        if (fr.cmp) plot.label(ctx, 'test MSE', 720, 236, { size: 13, weight: 800, color: th.muted });
        head.innerHTML = `<span class="ht-pill">${fr.src ? 'PRETRAINED' : fr.cmp ? 'COMPARE' : NAME[fr.show[0]].toUpperCase()}</span><span class="ht-pill b">${nT} target points</span><span class="ht-pill g">x ∈ [−3, ${right}]</span>`;
      } else if (fr.Z) {
        const attrs = D.zsl.attrs, cls = D.zsl.classes, pred = D.zsl.pred, rows = [['', ...attrs, 'cosine'], ['predicted', ...pred.map(v => v.toFixed(2)), ''], ...cls.map((c, q) => [c.name, ...c.attr.map(String), fr.Z.scores[q].s.toFixed(3)])];
        plot.table(ctx, 60, 40, rows, { colW: [120, 100, 100, 100, 100, 100, 100, 110], rowH: 44, head: true, size: 14, fill: (r, c) => (r === 1 ? VCS.rgba(PURPLE, 0.15) : r > 1 && rows[r][0] === fr.Z.best ? VCS.rgba(GREEN, 0.25) : null) });
        plot.label(ctx, `no zebra was in the training data: the class is reached through its description → ${fr.Z.best}`, 60, 400, { size: 14, weight: 800, color: GREEN });
        head.innerHTML = '<span class="ht-pill">ZERO-SHOT</span><span class="ht-pill b">attribute vectors</span><span class="ht-pill g">cosine similarity</span>';
      }
      calc.textContent = fr.t;
    }
    let tm; const upd = () => { clearTimeout(tm); tm = setTimeout(() => kit.setFrames(build(), true), 150); };
    kit.slider(ctrl, 'target points', 3, 20, 1, nT, v => { nT = +v; upd(); });
    kit.slider(ctrl, 'target points reach x =', -1.5, 3, 0.5, right, v => { right = +v; upd(); }, v => (+v).toFixed(1));
    return { frames: build(), render };
  });
})();
