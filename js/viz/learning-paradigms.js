/* VisualCS simulation — learning paradigms: self-training on a 1-D line (centroids and pseudo-labels per round, the wrong one highlighted), active learning's binary-search queries vs random labelling on a threshold, and MAML on three quadratic task losses: the inner gradient step from a shared start, the meta-initialisation vs the pre-training average, loss before vs after adaptation, and the outer-loop path (slider: inner step α); from VCS.aml */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('learning-paradigms', function (kit) {
    const A = VCS.aml, plot = VCS.plot, D = A.DATA;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Learning paradigms');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', AMBER = '#d97706', RED = '#dc2626', PURPLE = '#7c3aed', TC = [RED, AMBER, BLUE];
    const PTS = [[0.1, 0], [0.2, 0], [0.3, 0], [0.35, 0], [0.45, 0], [0.55, 1], [0.62, 1], [0.7, 1], [0.8, 1], [0.9, 1], [0.5, 0], [0.52, 1]];
    let alpha = D.maml.alpha;
    function build() {
      const f = [], st = A.selfTrain(PTS, [0, 9], 4, 3), al = A.activeThreshold(), m = A.mamlQuadratic(D.maml.tasks, alpha);
      f.push({ s: 1, st, r: 0, t: 'Two labelled points (0.10 → class 0, 0.90 → class 1) and ten unlabelled ones; true classes shown as rings.', x: 'Self-training: fit, pseudo-label the most confident points, refit.' });
      st.hist.forEach((h, k) => f.push({ s: 1, st, r: k + 1, t: `Round ${h.round}: centroids ${h.cen.map(v => v.toFixed(2)).join(' / ')} → pseudo-label ${h.added.map(a => `${PTS[a.i][0]}→${a.y}${a.y === PTS[a.i][1] ? '' : ' ✗'}`).join(', ')}`, x: h.correct < h.added.length ? 'Confirmation bias: a borderline point gets the wrong label, and later rounds would build on it.' : 'Confident points far from the boundary are labelled correctly.' }));
      for (let q = 1; q <= al.act.length; q++) f.push({ s: 2, al, q, t: `Active query ${q}: x = ${al.act[q - 1].x.toFixed(3)} → label ${al.act[q - 1].y}; threshold now known to lie in (${al.act[q - 1].lo.toFixed(3)}, ${al.act[q - 1].hi.toFixed(3)}]`, x: 'Uncertainty sampling on a threshold = always ask in the middle of the unresolved interval (binary search).' });
      f.push({ s: 2, al, q: al.act.length, rnd: true, t: `Active learning: ${al.act.length} labels; random labelling needed ${al.rnd.length} labels to pin the same boundary (${al.boundary.map(v => v.toFixed(3)).join('–')})`, x: 'log₂ 64 = 6.' });
      f.push({ s: 3, m, inner: 'pre', t: `Pre-training init θ = ${m.wPre.toFixed(3)} (weighted by h): one inner step per task → mean loss ${m.postPre.toFixed(3)}`, x: `Inner loop θ′ = θ − α h (θ − w*) with α = ${alpha}.` });
      f.push({ s: 4, m, inner: 'maml', t: `MAML init θ = ${m.wMaml.toFixed(3)} (weights h(1 − αh)²): before adaptation ${m.preMaml.toFixed(3)} (vs ${m.prePre.toFixed(3)}), after one step ${m.postMaml.toFixed(3)} (vs ${m.postPre.toFixed(3)})`, x: 'MAML optimises the loss after adaptation, so it may look worse before it.' });
      f.push({ s: 4, m, inner: 'maml', path: true, t: `Outer loop from θ = 0 (β = 0.5): ${m.path.filter((_, k) => k % 5 === 0).map(p => p.w.toFixed(2)).join(' → ')}`, x: 'Each outer step uses the gradient of the post-adaptation loss summed over tasks.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.st) {
        const L = 80, R = 920, Y = 200, X = v => L + v * (R - L);
        plot.line(ctx, [[L, Y], [R, Y]], th.muted, 2);
        const lab = new Map([[0, { y: 0, pseudo: false }], [9, { y: 1, pseudo: false }]]); fr.st.hist.slice(0, fr.r).forEach(h => h.added.forEach(a => lab.set(a.i, { y: a.y, pseudo: true })));
        const last = fr.r ? fr.st.hist[fr.r - 1] : null;
        if (last) last.cen.forEach((c, k) => { plot.line(ctx, [[X(c), Y - 70], [X(c), Y + 70]], k ? GREEN : RED, 2, [5, 4]); plot.label(ctx, `centroid ${k}`, X(c), Y - 78, { size: 12, weight: 800, align: 'center', color: k ? GREEN : RED }); });
        PTS.forEach(([x, y], q) => { const l = lab.get(q), c = l ? (l.y ? GREEN : RED) : th.muted, wrong = l && l.y !== y; plot.circle(ctx, X(x), Y, 13, y ? GREEN : RED, { lw: 2 }); plot.circle(ctx, X(x), Y, 9, c, { fill: l ? VCS.rgba(c, l.pseudo ? 0.55 : 0.95) : 'transparent' }); if (wrong) plot.label(ctx, '✗', X(x), Y + 40, { size: 20, weight: 800, align: 'center', color: RED }); if (last && last.added.some(a => a.i === q)) plot.label(ctx, 'new', X(x), Y - 26, { size: 11, weight: 800, align: 'center', color: PURPLE }); plot.label(ctx, x.toFixed(2), X(x), Y + 28 + (q % 2) * 12, { size: 10, align: 'center', mono: true, color: th.muted }); });
        plot.label(ctx, 'ring = true class · fill = given / pseudo label (paler = pseudo) · grey = unlabelled', L, 380, { size: 12, color: th.muted });
        head.innerHTML = `<span class="ht-pill">SELF-TRAINING</span><span class="ht-pill b">round ${fr.r}</span><span class="ht-pill g">${lab.size} labelled</span>`;
      } else if (fr.al) {
        const L = 80, R = 920, X = v => L + v * (R - L), al = fr.al;
        [['active (uncertainty)', 130, al.act.slice(0, fr.q), PURPLE], ['random', 290, fr.rnd ? al.rnd : [], AMBER]].forEach(([n, y, qs, c]) => {
          plot.line(ctx, [[L, y], [R, y]], th.muted, 1.5); plot.label(ctx, `${n}: ${qs.length} labels`, L, y - 40, { size: 14, weight: 800, color: c });
          al.xs.forEach(x => plot.circle(ctx, X(x), y, 2.5, th.muted, { fill: th.muted }));
          qs.forEach((q, k) => { plot.circle(ctx, X(q.x), y, 7, q.y ? GREEN : RED, { fill: VCS.rgba(q.y ? GREEN : RED, 0.85) }); if (c === PURPLE) plot.label(ctx, String(k + 1), X(q.x), y - 14, { size: 11, weight: 800, align: 'center', color: PURPLE }); });
          plot.line(ctx, [[X(al.theta), y - 30], [X(al.theta), y + 30]], BLUE, 2, [4, 3]);
        });
        plot.label(ctx, `true threshold ${al.theta}`, X(al.theta) + 6, 360, { size: 12, weight: 800, color: BLUE });
        head.innerHTML = '<span class="ht-pill">ACTIVE LEARNING</span><span class="ht-pill b">binary search</span><span class="ht-pill g">log₂ 64 = 6</span>';
      } else if (fr.m) {
        const m = fr.m, T = D.maml.tasks, bx = 70, by = 30, bw = 560, bh = 340, X = w => bx + (w + 0.5) / 6.5 * bw, Y = v => by + bh - Math.min(1, v / 14) * bh;
        ctx.save(); ctx.strokeStyle = th.grid; ctx.strokeRect(bx, by, bw, bh); ctx.restore();
        T.forEach(([wt, h], k) => { const pts = []; for (let w = -0.5; w <= 6; w += 0.05) pts.push([X(w), Y(0.5 * h * (w - wt) ** 2)]); plot.line(ctx, pts, TC[k], 2.5); plot.label(ctx, `task ${k + 1}: w* = ${wt}, h = ${h}`, X(wt), by + 14 + k * 16, { size: 12, weight: 800, color: TC[k], align: 'center' }); });
        const th0 = fr.inner === 'maml' ? m.wMaml : m.wPre, ad = fr.inner === 'maml' ? m.adaptMaml : m.adaptPre;
        plot.line(ctx, [[X(th0), by], [X(th0), by + bh]], PURPLE, 2.5, [6, 4]); plot.label(ctx, `θ ${fr.inner === 'maml' ? 'MAML' : 'pre-train'} = ${th0.toFixed(2)}`, X(th0) + 6, by + bh - 10, { size: 13, weight: 800, color: PURPLE });
        ad.forEach((a, k) => { plot.arrow(ctx, X(th0), Y(a.before), X(a.w1), Y(a.after), TC[k], { w: 2.5 }); plot.circle(ctx, X(a.w1), Y(a.after), 5, TC[k], { fill: TC[k] }); });
        if (fr.path) m.path.forEach((p, k) => { if (k) plot.line(ctx, [[X(m.path[k - 1].w), by + bh + 14], [X(p.w), by + bh + 14]], PURPLE, 3); });
        const rows = [['init', 'θ', 'loss before', 'after 1 step'], ['pre-train', m.wPre.toFixed(3), m.prePre.toFixed(3), m.postPre.toFixed(3)], ['MAML', m.wMaml.toFixed(3), m.preMaml.toFixed(3), m.postMaml.toFixed(3)]];
        plot.table(ctx, 660, 80, rows, { colW: [90, 70, 90, 90], rowH: 40, head: true, size: 13, fill: (r, c) => (r === 2 && c === 3 ? VCS.rgba(GREEN, 0.3) : r === 1 && c === 2 ? VCS.rgba(GREEN, 0.15) : null) });
        plot.label(ctx, `inner step α = ${alpha}`, 660, 230, { size: 14, weight: 800, mono: true }); plot.label(ctx, 'arrows: one gradient step per task', 660, 256, { size: 12, color: th.muted });
        head.innerHTML = `<span class="ht-pill">MAML</span><span class="ht-pill b">${fr.inner === 'maml' ? 'meta-init' : 'pre-train init'}</span><span class="ht-pill g">α = ${alpha}</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'MAML inner step α', 0.02, 0.3, 0.01, alpha, v => { alpha = Math.round(v * 100) / 100; kit.setFrames(build(), true); }, v => (+v).toFixed(2));
    return { frames: build(), render };
  });
})();
