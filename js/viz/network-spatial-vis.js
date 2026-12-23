/* VisualCS simulation — network and spatial idioms: a force-directed layout iterating from a random start with crossings counted, an adjacency matrix scrambled and reordered by BFS, slice-and-dice versus squarified treemaps with aspect ratios, and a grid-cartogram choropleth of raw counts versus normalised rates with equal-interval or quantile classes (all computed by VCS.netvis) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('network-spatial-vis', function (kit) {
    const N = VCS.netvis, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Force-directed layout, adjacency matrix, treemaps and choropleths');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    const SEQ = ['#ede9fe', '#a78bfa', '#5b21b6'], ITS = [0, 5, 20, 120];
    let seed = 5, cm = 0, F = N.force(120, seed);
    const grp = v => (v <= 4 ? BLUE : AMBER);
    function build() {
      F = N.force(120, seed);
      const fr = ITS.map((it, q) => ({ s: 1, ph: 'force', it, t: `Force-directed, iteration ${it}: ${N.crossings(F.trace[it])} crossings`, x: q === 0 ? 'Nodes start at random positions, and the 15 links cross each other.' : q === 3 ? 'At equilibrium the springs (links) balance the repulsion between nodes. The two friend groups separate, joined by the long D–G bridge. Change the seed: the picture changes, but the structure stays.' : 'Every node is pushed away from all others (k²/d) and pulled towards its neighbours (d²/k). The step size cools each iteration.' }));
      fr.push({ s: 2, ph: 'mat', ord: N.SCRAMBLED, t: `Adjacency matrix, scrambled order (spread ${N.spread(N.SCRAMBLED)})`, x: 'Each cell marks a link between the row node and the column node. Nothing overlaps, but in this order the structure is invisible.' });
      fr.push({ s: 3, ph: 'mat', ord: N.bfsOrder(), t: `Reordered by breadth-first search (spread ${N.spread(N.bfsOrder())})`, x: 'BFS from A places neighbours next to each other, so the two groups become blocks on the diagonal with a single off-block link (D–G). B’s neighbours are read straight off its row.' });
      fr.push({ s: 4, ph: 'tree', sq: false, t: 'Slice-and-dice treemap', x: 'One level of slicing gives every file a full-height strip. Areas are correct, but the 1 MB config file is a sliver 60 times taller than wide, which is impossible to compare or label.' });
      fr.push({ s: 5, ph: 'tree', sq: true, t: 'Squarified treemap', x: 'Items are added to a row only while the worst aspect ratio improves. The areas stay exactly proportional, and every rectangle is now within a ratio of about 2.8.' });
      fr.push({ s: 6, ph: 'map', norm: false, t: 'Choropleth of raw case counts', x: 'Counts mostly reflect population: populous W looks worst. Region size and population, not risk, drive the picture.' });
      fr.push({ s: 7, ph: 'map', norm: true, t: `Normalised rate per 1 000 people, ${cm ? 'quantile' : 'equal-interval'} classes`, x: cm ? 'Quantile classes put three provinces in each class. The 0.45 and 0.40 provinces fall in the middle class with 0.32, though 0.45 is nearly as high as the top class.' : 'Equal-interval classes split 0.20–0.50 into three equal ranges. The top class holds five provinces, and W (0.30) sits right at a class boundary.', end: true });
      return fr;
    }
    function drawGraph(ctx, P, x0, y0, W, H, th) {
      const X = p => x0 + 20 + p[0] * (W - 40), Y = p => y0 + 20 + p[1] * (H - 40);
      N.EDGES.forEach(([a, b]) => plot.line(ctx, [[X(P[a]), Y(P[a])], [X(P[b]), Y(P[b])]], a === 3 && b === 6 ? RED : th.muted, a === 3 && b === 6 ? 2.5 : 1.6));
      P.forEach((p, i) => { plot.circle(ctx, X(p), Y(p), 14, grp(i), { fill: VCS.rgba(grp(i), 0.85) }); plot.label(ctx, N.NODES[i], X(p), Y(p) + 5, { size: 13, weight: 800, align: 'center', color: '#fff' }); });
    }
    function draw(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), rates = N.PROV.map(N.rate);
      head.innerHTML = `<span class="ht-pill">seed ${seed}: ${N.crossings(F.trace[0])} → ${N.crossings(F.P)} crossings</span><span class="ht-pill b">matrix spread ${N.spread(N.SCRAMBLED)} → ${N.spread(N.bfsOrder())}</span><span class="ht-pill g">worst aspect 60 → ${Math.max(...N.squarify(N.FILES, 0, 0, 1, 0.6).map(N.aspect)).toFixed(1)}</span><span class="ht-pill">classes: ${cm ? 'quantile' : 'equal interval'}</span>`;
      if (fr.ph === 'force') {
        const P = F.trace[fr.it]; ctx.save(); ctx.strokeStyle = th.axis; ctx.strokeRect(20, 20, 560, 360); ctx.restore(); drawGraph(ctx, P, 20, 20, 560, 360, th);
        const cs = ITS.map(it => N.crossings(F.trace[it])), cv = ITS.map(it => N.edgeCV(F.trace[it]));
        plot.table(ctx, 620, 40, [['iteration', 'crossings', 'edge CV'], ...ITS.map((it, q) => [String(it), String(cs[q]), cv[q].toFixed(2)])], { colW: [100, 100, 100], rowH: 32, head: true, size: 13, mono: true, fill: r => (r && ITS[r - 1] === fr.it ? VCS.rgba(PURPLE, 0.18) : null) });
        plot.label(ctx, 'repulsion k²/d between all pairs', 620, 230, { size: 12.5, color: RED }); plot.label(ctx, 'attraction d²/k along links', 620, 254, { size: 12.5, color: GREEN }); plot.label(ctx, 'edge CV: spread of link lengths (lower = more uniform)', 620, 278, { size: 12, color: th.muted });
        calc.textContent = `k = ${F.k.toFixed(3)} · crossings by iteration: ${ITS.map((it, q) => `${it}: ${cs[q]}`).join(', ')}`; return;
      }
      if (fr.ph === 'mat') {
        const ord = fr.ord, M = N.adjacency(ord), cs = 32, x0 = 70, y0 = 40;
        ord.forEach((v, q) => { plot.label(ctx, N.NODES[v], x0 + q * cs + cs / 2, y0 - 8, { size: 12, weight: 800, align: 'center', color: grp(v) }); plot.label(ctx, N.NODES[v], x0 - 8, y0 + q * cs + cs / 2 + 4, { size: 12, weight: 800, align: 'right', color: grp(v) }); });
        M.forEach((row, r) => row.forEach((c, k) => { ctx.save(); ctx.fillStyle = c ? (grp(ord[r]) === grp(ord[k]) ? grp(ord[r]) : RED) : VCS.rgba(GREY, 0.08); ctx.fillRect(x0 + k * cs + 1, y0 + r * cs + 1, cs - 2, cs - 2); ctx.restore(); }));
        const bi = ord.indexOf(1); ctx.save(); ctx.strokeStyle = PURPLE; ctx.lineWidth = 2.5; ctx.strokeRect(x0, y0 + bi * cs, cs * 10, cs); ctx.restore();
        drawGraph(ctx, F.P, 520, 30, 460, 340, th);
        calc.textContent = `order ${ord.map(v => N.NODES[v]).join('')} · spread Σ|pos(a) − pos(b)| = ${N.spread(ord)} · row B (outlined): ${N.neighbours(1).map(v => N.NODES[v]).join(', ')}`; return;
      }
      if (fr.ph === 'tree') {
        const W = 640, H = 340, x0 = 20, y0 = 30, R = fr.sq ? N.squarify(N.FILES, 0, 0, W, H) : N.sliceDice(N.FILES, 0, 0, W, H), cols = [BLUE, GREEN, AMBER, PURPLE, RED, '#0891b2', GREY];
        R.forEach(r => { const q = N.FILES.findIndex(f => f[0] === r.n); ctx.save(); ctx.fillStyle = VCS.rgba(cols[q], 0.75); ctx.fillRect(x0 + r.x + 1, y0 + r.y + 1, r.w - 2, r.h - 2); ctx.restore(); if (r.w > 44 && r.h > 30) { plot.label(ctx, r.n, x0 + r.x + 6, y0 + r.y + 18, { size: 12, weight: 800, color: '#fff' }); plot.label(ctx, `${r.v} MB`, x0 + r.x + 6, y0 + r.y + 34, { size: 11, color: '#fff' }); } });
        plot.table(ctx, 690, 30, [['item', 'MB', 'aspect'], ...R.map(r => [r.n, String(r.v), N.aspect(r).toFixed(1)])], { colW: [110, 50, 70], rowH: 30, head: true, size: 12, mono: true, fill: (r, k) => (r && k === 2 && N.aspect(R[r - 1]) > 4 ? VCS.rgba(RED, 0.2) : null) });
        calc.textContent = `${fr.sq ? 'squarified' : 'slice-and-dice'}: worst aspect ratio ${Math.max(...R.map(N.aspect)).toFixed(2)}; area ∝ size (${R.map(r => (r.w * r.h / (W * H) * 100).toFixed(0) + '%').join(' ')})`; return;
      }
      const vals = fr.norm ? rates : N.PROV.map(p => p[2]), cls = fr.norm ? N.classify(rates, 3, cm ? 'quantile' : 'equal') : N.classify(vals, 3, 'equal'), cs = 112, x0 = 40, y0 = 30;
      N.PROV.forEach((p, q) => { const r = Math.floor(q / 3), c = q % 3, x = x0 + c * cs, y = y0 + r * cs; ctx.save(); ctx.fillStyle = SEQ[cls[q]]; ctx.fillRect(x + 2, y + 2, cs - 4, cs - 4); ctx.restore(); const dark = cls[q] === 2; plot.label(ctx, p[0], x + cs / 2, y + 40, { size: 18, weight: 800, align: 'center', color: dark ? '#fff' : '#111' }); plot.label(ctx, fr.norm ? vals[q].toFixed(2) : String(vals[q]), x + cs / 2, y + 64, { size: 14, mono: true, align: 'center', color: dark ? '#fff' : '#111' }); plot.label(ctx, `pop ${p[1]}k`, x + cs / 2, y + 86, { size: 11, align: 'center', color: dark ? '#ddd' : '#555' }); });
      SEQ.forEach((c0, k) => { ctx.save(); ctx.fillStyle = c0; ctx.fillRect(420, 60 + k * 34, 26, 26); ctx.restore(); const members = N.PROV.filter((_, q) => cls[q] === k).map(p => p[0]); plot.label(ctx, `class ${k + 1}: ${members.join(', ')}`, 456, 78 + k * 34, { size: 13 }); });
      plot.label(ctx, fr.norm ? 'value = cases ÷ population (per 1 000)' : 'value = raw cases (mirrors population)', 420, 200, { size: 13, weight: 800, color: fr.norm ? GREEN : RED });
      if (fr.norm) { const eq = N.classify(rates, 3, 'equal'), qu = N.classify(rates, 3, 'quantile'), diff = N.PROV.filter((_, q) => eq[q] !== qu[q]).map(p => p[0]); plot.label(ctx, `equal vs quantile disagree on: ${diff.join(', ')}`, 420, 230, { size: 12.5, color: AMBER }); }
      calc.textContent = 'grid cartogram (equal cells): ' + N.PROV.map((p, q) => `${p[0]} ${fr.norm ? vals[q].toFixed(2) : vals[q]} → class ${cls[q] + 1}`).join(' · ');
    }
    function render(i, fr) { draw(i, fr); }
    kit.slider(ctrl, 'random seed', 1, 9, 1, seed, v => { seed = v; kit.setFrames(build(), true); }, v => String(v));
    kit.slider(ctrl, 'classing', 0, 1, 1, cm, v => { cm = v; kit.setFrames(build(), true); }, v => (v ? 'quantile' : 'equal interval'));
    return { frames: build(), render };
  });
})();
