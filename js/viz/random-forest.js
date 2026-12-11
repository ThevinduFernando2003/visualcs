/* VisualCS simulation — bootstrap samples, diverse trees, voting, ensemble boundary and OOB accuracy */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('random-forest', function (kit) {
    const P = VCS.plot, A = VCS.algo;
    const grid = kit.h('div', { class: 'grid g-3', style: 'gap:.5rem' });
    const big = kit.h('div', { class: 'sim-split', style: 'margin-top:.5rem' });
    kit.stage.append(grid, big);
    const small = [];
    for (let i = 0; i < 6; i++) { const d = kit.h('div', {}, `<div class="sim-cap">Tree ${i + 1}</div>`); grid.appendChild(d); small.push(P.canvas(d, 330, 220, `Decision regions of tree ${i + 1}`)); }
    const bA = kit.h('div', {}, '<div class="sim-cap">Forest (majority vote) · ✚ query point</div>'), bB = kit.h('div', {}, '<div class="sim-cap">Votes for the query point · OOB accuracy vs number of trees</div>');
    big.append(bA, bB);
    const BIG = P.canvas(bA, 520, 330, 'Ensemble decision regions'), VOTE = P.canvas(bB, 480, 330, 'Votes and OOB curve');
    const ctrl = kit.h('div', { class: 'sliders' }); kit.below.appendChild(ctrl);
    let seed = 8, randomFeat = true, nTrees = 6, data = [], trees = [], samples = [], bags = [], query = [6.2, 4.6], oobCurve = [];
    function makeData() { const r = VCS.rng(seed); data = []; for (let i = 0; i < 90; i++) { const x = r.range(0, 10), y = r.range(0, 10); let c = (x - 5) ** 2 + (y - 5) ** 2 < 9 ? 1 : 0; if (r.next() < 0.1) c = 1 - c; data.push([x, y, c]); } }
    function grow(B) {
      const r = VCS.rng(seed * 101); trees = []; samples = []; bags = [];
      for (let b = 0; b < B; b++) {
        const idx = Array.from({ length: data.length }, () => Math.floor(r.next() * data.length));
        samples.push(idx); bags.push(new Set(idx));
        trees.push(A.cart(idx.map(i => data[i]), { maxDepth: 7, minSize: 2, mtry: randomFeat ? 1 : 2, rng: r }));
      }
    }
    const vote = (p, upto) => { let s = 0; for (let b = 0; b < upto; b++) s += A.predictTree(trees[b], p); return s; };
    function oobAcc(upto) {
      let ok = 0, n = 0;
      data.forEach((p, i) => { let v = 0, c = 0; for (let b = 0; b < upto; b++) if (!bags[b].has(i)) { v += A.predictTree(trees[b], p); c++; } if (c) { n++; if ((v * 2 >= c ? 1 : 0) === p[2]) ok++; } });
      return n ? ok / n : 0;
    }
    function build() {
      makeData(); grow(Math.max(nTrees, 6));
      oobCurve = []; for (let k = 1; k <= trees.length; k++) oobCurve.push(oobAcc(k));
      const fr = [{ s: 0, t: 'Training data', x: `${data.length} points (▲ class 1 inside a circle, ● class 0 outside), with about 10% label noise.`, k: 0 }];
      for (let b = 0; b < 6; b++) {
        const uniq = new Set(samples[b]).size;
        fr.push({ s: b === 0 ? 1 : 3, t: `Tree ${b + 1}: bootstrap sample`, x: `${data.length} draws with replacement → ${uniq} unique points (${Math.round(uniq / data.length * 100)}%); the other ${data.length - uniq} are out-of-bag (faded).`, k: b, phase: 'sample' });
        fr.push({ s: b === 0 ? 2 : 3, t: `Tree ${b + 1}: grown ${randomFeat ? 'with a random feature at each split' : 'with both features at each split (plain bagging)'}`, x: 'Each tree draws its own staircase of axis-aligned splits. Look how different the trees are.', k: b + 1 });
      }
      const v = vote(query, trees.length);
      fr.push({ s: 4, t: `Vote for the query point: ${v} of ${trees.length} say class 1`, x: `Majority → class ${v * 2 >= trees.length ? 1 : 0}. Individual trees disagree; the vote is more stable than any single tree.`, k: 6, voteView: true });
      fr.push({ s: 5, t: `Ensemble boundary and OOB accuracy ${(oobCurve[oobCurve.length - 1] * 100).toFixed(1)}%`, x: 'The forest’s regions are smoother than any single tree. OOB accuracy uses only trees that did not see each point.', k: 6, voteView: true, final: true });
      return fr;
    }
    function drawRegions(cv, pred, highlight, faded) {
      const ctx = cv.ctx; cv.clear(); const th = P.theme();
      const ax = P.axes(ctx, { x: 8, y: 6, w: cv.w - 16, h: cv.h - 14 }, [0, 10], [0, 10], { grid: false, xticks: 1, yticks: 1, fmt: () => '' });
      if (pred) for (let px = ax.box.x; px < ax.box.x + ax.box.w; px += 6) for (let py = ax.box.y; py < ax.box.y + ax.box.h; py += 6) { const c = pred([ax.ix(px + 3), ax.iy(py + 3)]); ctx.fillStyle = typeof c === 'number' && c > 0 && c < 1 ? `rgba(225,29,72,${0.04 + 0.2 * c})` : c ? 'rgba(225,29,72,.18)' : 'rgba(37,99,235,.12)'; ctx.fillRect(px, py, 6, 6); }
      data.forEach((p, i) => { const inS = !highlight || highlight.has(i); P.point(ctx, ax.X(p[0]), ax.Y(p[1]), p[2] ? 'tri' : 'circle', p[2] ? '#e11d48' : '#2563eb', inS ? 3.6 : 2.5, { alpha: faded && !inS ? 0.18 : 1 }); });
      return ax;
    }
    function render(i, f) {
      const th = P.theme();
      for (let b = 0; b < 6; b++) {
        if (f.phase === 'sample' && f.k === b) drawRegions(small[b], null, new Set(samples[b]), true);
        else if (b < f.k) drawRegions(small[b], p => A.predictTree(trees[b], p));
        else { small[b].clear(); P.label(small[b].ctx, 'not grown yet', 165, 115, { align: 'center', color: th.faint }); }
      }
      const done = Math.min(f.k, trees.length) || 0;
      const ax = drawRegions(BIG, done ? p => vote(p, f.final ? trees.length : done) / (f.final ? trees.length : done) : null);
      P.point(BIG.ctx, ax.X(query[0]), ax.Y(query[1]), 'cross', '#111827', 9);
      const c = VOTE.ctx; VOTE.clear();
      if (f.voteView) {
        const ones = trees.map(t => A.predictTree(t, query));
        ones.slice(0, 12).forEach((v, b) => { const x = 30 + b * 36; c.fillStyle = v ? '#e11d48' : '#2563eb'; c.fillRect(x, 40, 28, 28); P.label(c, 'T' + (b + 1), x + 14, 86, { align: 'center', size: 10 }); });
        P.label(c, `class 1: ${ones.filter(v => v).length}   class 0: ${ones.filter(v => !v).length}`, 30, 26, { weight: 800 });
        const a2 = P.axes(c, { x: 50, y: 120, w: 400, h: 180 }, [1, trees.length], [0.5, 1], { xticks: Math.min(trees.length - 1, 8), xlabel: 'number of trees', ylabel: 'OOB acc.', fmt: v => +v.toFixed(2) + '' });
        P.line(c, oobCurve.map((v, k) => [a2.X(k + 1), a2.Y(v)]), th.tp, 2.5);
      } else P.label(c, 'Votes appear after the trees are grown', 240, 165, { align: 'center', color: th.faint });
    }
    kit.caption('Options');
    const rf = kit.button('✅ Random features (forest)', () => { randomFeat = !randomFeat; rf.textContent = randomFeat ? '✅ Random features (forest)' : '⬜ Random features off (bagging)'; kit.setFrames(build()); });
    kit.button('🎲 New data', () => { seed++; kit.setFrames(build()); });
    kit.slider(ctrl, 'trees', 6, 60, 1, nTrees, v => { nTrees = v; kit.setFrames(build()); kit.goTo(1e9); });
    BIG.cv.style.cursor = 'crosshair';
    BIG.cv.addEventListener('click', e => { const [mx, my] = BIG.pos(e); query = [((mx - 8) / (BIG.w - 16)) * 10, (1 - (my - 6) / (BIG.h - 14)) * 10]; kit.setFrames(build(), true); });
    return { frames: build(), render };
  });
})();
