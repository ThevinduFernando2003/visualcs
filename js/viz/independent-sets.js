/* VisualCS simulation — independent sets: a star's maximal-but-not-maximum set, the Petersen graph's greedy vs maximum sets, Luby rounds on a random graph (slider seed) with winners and removed neighbours, and first-fit vs balanced colour-class sizes, from VCS.indep */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('independent-sets', function (kit) {
    const I = VCS.indep, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'No two chosen vertices adjacent');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', AMBER = '#d97706', RED = '#dc2626', SLATE = '#94a3b8';
    const PAL = ['#2563eb', '#16a34a', '#d97706', '#7c3aed', '#dc2626', '#0891b2', '#db2777', '#65a30d'];
    let seed = 4;
    const STAR = { n: 7, E: [1, 2, 3, 4, 5, 6].map(v => [0, v]), P: [[500, 210]].concat([0, 1, 2, 3, 4, 5].map(k => [500 + 150 * Math.cos(k * Math.PI / 3), 210 + 150 * Math.sin(k * Math.PI / 3)])) };
    const PET = { n: 10, E: I.PETERSEN, P: [0, 1, 2, 3, 4].map(k => [500 + 170 * Math.cos(-Math.PI / 2 + k * 2 * Math.PI / 5), 210 + 170 * Math.sin(-Math.PI / 2 + k * 2 * Math.PI / 5)]).concat([0, 1, 2, 3, 4].map(k => [500 + 80 * Math.cos(-Math.PI / 2 + k * 2 * Math.PI / 5), 210 + 80 * Math.sin(-Math.PI / 2 + k * 2 * Math.PI / 5)])) };
    function build() {
      const f = [], sa = I.adjOf(7, STAR.E), pa = I.adjOf(10, PET.E);
      f.push({ s: 1, g: STAR, sel: I.greedyMIS(sa, [0, 1, 2, 3, 4, 5, 6]), t: 'Star: {centre} is maximal — every leaf touches it — but has size 1', x: 'Greedy scanning the centre first gets stuck: nothing else can be added. Maximal ≠ maximum.' });
      f.push({ s: 1, g: STAR, sel: I.maximum(sa), t: 'Star: the six leaves form the maximum independent set, α = 6', x: 'Every maximum independent set is maximal, but finding one is NP-hard in general.' });
      const pg = I.greedyMIS(pa, [...Array(10).keys()]), pm = I.maximum(pa);
      f.push({ s: 2, g: PET, sel: pg, t: `Petersen graph: greedy in order 0…9 gives a maximal set of size ${pg.length}`, x: 'Each vertex is added if no neighbour is already chosen — O(V + E) but sequential and order-dependent.' });
      f.push({ s: 2, g: PET, sel: pm, t: `Petersen graph: maximum independent set α = ${pm.length}`, x: 'Exhaustive search over 2¹⁰ subsets; impractical beyond small graphs.' });
      const n = 40, E = I.randomGraph(n, 0.09, seed), adj = I.adjOf(n, E), L = I.luby(adj, seed), P = Array.from({ length: n }, (_, v) => { const a = v * 2.399963, r = 22 * Math.sqrt(v + 0.5); return [500 + r * Math.cos(a) * 1.5, 205 + r * Math.sin(a) * 1.08]; });
      const G = { n, E, P }; let S = [], gone = new Set();
      L.rounds.forEach((rd, k) => { S = S.concat(rd.win); const nb = new Set(); rd.win.forEach(v => adj[v].forEach(u => { if (!S.includes(u)) nb.add(u); })); nb.forEach(u => gone.add(u)); f.push({ s: 3, g: G, sel: S.slice(), gone: new Set(gone), fresh: rd.win, t: `Luby round ${k + 1}: ${rd.win.length} local maxima join; ${rd.left} vertices left`, x: 'Every live vertex draws a random priority; those beating all live neighbours join (no two can be adjacent); they and their neighbours drop out.' }); });
      const big = I.adjOf(300, I.randomGraph(300, 0.02, 5)), ff = I.firstFit(big, [...Array(300).keys()]), bal = I.balanced(big, ff);
      f.push({ s: 5, bars: { ff: I.classes(ff), bal: I.classes(bal) }, t: `300 vertices, ${Math.max(...ff) + 1} colours: first-fit ${I.classes(ff).join('/')} → balanced ${I.classes(bal).join('/')}`, x: 'Colour classes are batches of tasks that can run together. Shuffling vertices into permissible under-full classes equalises the batches without adding colours.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.bars) {
        const { ff, bal } = fr.bars, mx = Math.max(...ff), bw = 54;
        [[ff, 'first-fit', 60], [bal, 'balanced', 540]].forEach(([arr, l, x0]) => { plot.label(ctx, l, x0, 40, { size: 14, weight: 800, color: th.text }); arr.forEach((v, c) => { const h = v / mx * 270; ctx.save(); ctx.fillStyle = VCS.rgba(PAL[c % PAL.length], 0.75); ctx.fillRect(x0 + c * (bw + 12), 340 - h, bw, h); ctx.restore(); plot.label(ctx, String(v), x0 + c * (bw + 12) + bw / 2, 334 - h, { size: 12, weight: 700, align: 'center', color: th.text }); plot.label(ctx, 'c' + (c + 1), x0 + c * (bw + 12) + bw / 2, 360, { size: 11, align: 'center', color: th.muted }); }); });
        head.innerHTML = `<span class="ht-pill">${ff.length} colours</span><span class="ht-pill b">max batch ${Math.max(...ff)} → ${Math.max(...bal)}</span><span class="ht-pill g">min ${Math.min(...ff)} → ${Math.min(...bal)}</span>`;
      } else {
        const g = fr.g, sel = new Set(fr.sel), fresh = new Set(fr.fresh || []), gone = fr.gone || new Set(), r = g.n > 20 ? 9 : 18;
        g.E.forEach(([u, v]) => plot.line(ctx, [g.P[u], g.P[v]], VCS.rgba(th.axis, gone.has(u) || gone.has(v) ? 0.25 : 0.8), 1.3));
        g.P.forEach(([x, y], v) => { const s = sel.has(v), fr2 = fresh.has(v), gn = gone.has(v); const c = s ? (fr2 ? AMBER : GREEN) : gn ? SLATE : BLUE; plot.circle(ctx, x, y, r, c, { fill: VCS.rgba(c, s ? 0.85 : gn ? 0.25 : 0.15), lw: 2 }); if (g.n <= 20) plot.label(ctx, String(v), x, y + 5, { size: 13, weight: 800, align: 'center', color: s ? '#fff' : th.text }); });
        if (fr.gone) { plot.label(ctx, '● joined earlier', 30, 340, { size: 12, weight: 700, color: GREEN }); plot.label(ctx, '● joined this round', 30, 360, { size: 12, weight: 700, color: AMBER }); plot.label(ctx, '● removed (neighbour of S)', 30, 380, { size: 12, weight: 700, color: SLATE }); }
        head.innerHTML = `<span class="ht-pill">n = ${g.n}</span><span class="ht-pill g">|S| = ${sel.size}</span><span class="ht-pill b">independent ${I.isIndependent(I.adjOf(g.n, g.E), fr.sel)}</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'Luby seed', 1, 20, 1, seed, v => { seed = Math.round(v); kit.setFrames(build(), true); }, v => `${Math.round(v)}`);
    return { frames: build(), render };
  });
})();
