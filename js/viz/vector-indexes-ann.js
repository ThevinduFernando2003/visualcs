/* VisualCS simulation — vector indexes: a 2-D set searched exactly, by IVF cells with nprobe lists, and by an HNSW graph layer by layer with the greedy route; then the 2 000 × 16-D benchmark's recall-vs-distances curves for IVF and HNSW, product-quantisation memory, and recall recovered by re-ranking (sliders: nprobe, ef), from VCS.ann */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('vector-indexes-ann', function (kit) {
    const N = VCS.ann, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 440, 'Vector indexes');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#64748b';
    const CELL = ['#2563eb', '#16a34a', '#d97706', '#7c3aed', '#db2777', '#0891b2', '#65a30d', '#ea580c'];
    const S = N.make(300, 2, 6, 0.25, 4), H2 = N.hnswBuild(S, 5, 20), I2 = N.ivfBuild(S, 8), K = 10;
    let Q2 = [0, 0], best = -1;
    for (let x = -1.4; x <= 0.9; x += 0.25) for (let y = -1.4; y <= 1.3; y += 0.25) { const m = N.hnswSearch(S, H2, [x, y], K, 10).moves.length; if (m > best) { best = m; Q2 = [x, y]; } }
    const T2 = N.brute(S, Q2, K).ids;
    let np = 2, ef = 10, B = null, curves = null;
    const bench = () => { if (!B) { B = N.bench(); const { X, Q, k, I, H, P } = B; curves = { ivf: [1, 2, 3, 4, 5, 6, 7, 8, 12, 16].map(p => [p, N.evaluate(X, Q, k, q => N.ivfSearch(X, I, q, k, p))]), hnsw: [10, 20, 30, 40, 50, 60, 70, 80].map(e => [e, N.evaluate(X, Q, k, q => N.hnswSearch(X, H, q, k, e))]), pq: [0, 25, 50, 100, 200].map(r => [r, N.evaluate(X, Q, k, q => N.pqSearch(X, P, q, k, r))]) }; } return B; };
    function build() {
      const f = [], iv = N.ivfSearch(S, I2, Q2, K, np), hs = N.hnswSearch(S, H2, Q2, K, ef);
      f.push({ s: 0, kind: 'flat', t: `exact search: ${S.length} distances → the 10 nearest (green) define recall`, x: 'Brute force is the ground truth every approximate index is measured against.' });
      f.push({ s: 1, kind: 'ivf', iv, t: `IVF with 8 k-means cells: probe the ${np} nearest cell${np > 1 ? 's' : ''} → ${iv.dist} distances (8 centroids + ${iv.dist - 8} points), recall@10 = ${N.recall(iv.ids, T2).toFixed(1)}`, x: 'True neighbours just across a cell boundary are missed unless that cell is probed.' });
      for (let L = H2.top; L >= 0; L--) f.push({ s: 2, kind: 'hnsw', L, hs, t: L ? `HNSW layer ${L}: ${H2.levels.filter(v => v >= L).length} nodes · greedy hops ${hs.moves.filter(m => m[0] === L).length}` : `layer 0: beam search with ef = ${ef} → ${hs.dist} distances, recall@10 = ${N.recall(hs.ids, T2).toFixed(1)}`, x: L ? 'Upper layers are sparse long-range shortcuts: hop to the neighbour closest to the query until none is closer, then drop a layer.' : 'On the dense bottom layer a beam of the ef best candidates is expanded until it stops improving.' });
      bench();
      const ci = curves.ivf.find(c => c[0] === np) || curves.ivf[1], ch = curves.hnsw.find(c => c[0] === ef) || curves.hnsw[0];
      f.push({ s: 3, kind: 'curve', t: `2 000 × 16-D, 20 queries: IVF nprobe ${ci[0]} → recall ${ci[1].recall.toFixed(3)} at ${ci[1].dist.toFixed(0)} distances · HNSW ef ${ch[0]} → ${ch[1].recall.toFixed(3)} at ${ch[1].dist.toFixed(0)} (exact: 2 000)`, x: 'Curves further up and to the left are better: more recall for less work.' });
      f.push({ s: 4, kind: 'pq', t: `PQ: 16 floats (${B.P.rawBytes} B) → 4 sub-vectors × 16 centroids = ${B.P.bytes} B per vector (${B.P.rawBytes / B.P.bytes}× smaller)`, x: 'Each 4-D slice is replaced by the id of its nearest sub-centroid; distances come from 4 table lookups.' });
      f.push({ s: 5, kind: 'rerank', t: 'PQ recall@10 by re-ranking depth: ' + curves.pq.map(([r, e]) => `${r}: ${e.recall.toFixed(3)}`).join(' · '), x: 'Approximate distances shortlist candidates; exact distances on the shortlist restore the order.', end: true });
      return f;
    }
    const box = { x: 30, y: 20, w: 560, h: 400 }, PX = p => box.x + (p[0] + 1.7) / 2.8 * box.w, PY = p => box.y + box.h - (p[1] + 1.7) / 3.2 * box.h;
    function scatter(ctx, col, r = 3.5) { S.forEach((p, i) => plot.circle(ctx, PX(p), PY(p), r, col(i), { fill: true })); }
    function query(ctx) { plot.circle(ctx, PX(Q2), PY(Q2), 9, RED, { fill: true }); plot.label(ctx, 'q', PX(Q2), PY(Q2) + 4, { size: 11, weight: 800, align: 'center', color: '#fff' }); }
    function side(ctx, th, lines) { lines.forEach(([s, c, b], j) => plot.label(ctx, s, 630, 50 + j * 30, { size: 14, weight: b ? 800 : 400, color: c || th.text })); }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), truth = new Set(T2);
      if (fr.kind === 'flat') {
        scatter(ctx, i2 => truth.has(i2) ? GREEN : VCS.rgba(SLATE, 0.45)); T2.forEach(t => plot.line(ctx, [[PX(Q2), PY(Q2)], [PX(S[t]), PY(S[t])]], VCS.rgba(GREEN, 0.5), 1)); query(ctx);
        side(ctx, th, [['exact k-NN', GREEN, 1], [`${S.length} vectors compared`], ['green = true 10 nearest'], ['cost grows linearly with N']]);
        head.innerHTML = '<span class="ht-pill">EXACT</span>';
      } else if (fr.kind === 'ivf') {
        const probed = new Set(fr.iv.probed), got = new Set(fr.iv.ids), A = new Map(); I2.lists.forEach((l, j) => l.forEach(p => A.set(p, j)));
        scatter(ctx, k2 => VCS.rgba(CELL[A.get(k2)], probed.has(A.get(k2)) ? 0.9 : 0.18), 3.5);
        I2.C.forEach((c, j) => { plot.circle(ctx, PX(c), PY(c), 8, CELL[j], { fill: false, lw: 3 }); plot.label(ctx, String(j), PX(c), PY(c) + 4, { size: 10, weight: 800, align: 'center', color: CELL[j] }); });
        T2.forEach(t => { if (!got.has(t)) plot.circle(ctx, PX(S[t]), PY(S[t]), 7, RED, { fill: false, lw: 2 }); });
        query(ctx);
        side(ctx, th, [[`IVF · nprobe = ${np}`, BLUE, 1], [`probed cells: ${fr.iv.probed.join(', ')}`], [`distances: ${fr.iv.dist} of ${S.length}`], [`recall@10: ${N.recall(fr.iv.ids, T2).toFixed(1)}`, GREEN, 1], ['red rings = true neighbours missed', RED]]);
        head.innerHTML = `<span class="ht-pill">IVF</span><span class="ht-pill b">nprobe ${np}</span>`;
      } else if (fr.kind === 'hnsw') {
        const L = fr.L, G = H2.G[L] || {}, on = Object.keys(G).map(Number), set = new Set(on);
        scatter(ctx, k2 => set.has(k2) ? (L ? PURPLE : VCS.rgba(PURPLE, 0.6)) : VCS.rgba(SLATE, 0.15), L ? 5 : 3.5);
        on.forEach(a => (G[a] || []).forEach(b => { if (a < b || !(G[b] || []).includes(a)) plot.line(ctx, [[PX(S[a]), PY(S[a])], [PX(S[b]), PY(S[b])]], VCS.rgba(PURPLE, L ? 0.45 : 0.12), L ? 1.5 : 1); }));
        if (L === H2.top) plot.circle(ctx, PX(S[H2.entry]), PY(S[H2.entry]), 10, AMBER, { fill: false, lw: 3 });
        fr.hs.moves.filter(m => m[0] >= L).forEach(([l, a, b]) => plot.arrow(ctx, PX(S[a]), PY(S[a]), PX(S[b]), PY(S[b]), l === L ? RED : VCS.rgba(RED, 0.4), { w: 3, r2: 6 }));
        if (!L) { const got = new Set(fr.hs.ids); fr.hs.visited.forEach(v => plot.circle(ctx, PX(S[v]), PY(S[v]), 5, AMBER, { fill: false, lw: 1.5 })); fr.hs.ids.forEach(v => plot.circle(ctx, PX(S[v]), PY(S[v]), 5, GREEN, { fill: true })); }
        query(ctx);
        side(ctx, th, [[`HNSW layer ${L} of ${H2.top}`, PURPLE, 1], [`${on.length} nodes on this layer`], ['amber ring = entry point / visited', AMBER], ['red arrows = greedy hops', RED], ...(L ? [] : [[`ef = ${ef}: ${fr.hs.dist} distances`], [`recall@10: ${N.recall(fr.hs.ids, T2).toFixed(1)}`, GREEN, 1]])]);
        head.innerHTML = `<span class="ht-pill">HNSW</span><span class="ht-pill b">layer ${L}</span>`;
      } else if (fr.kind === 'curve') {
        const bx = { x: 80, y: 30, w: 600, h: 340 }, X = d => bx.x + Math.log10(d / 50) / Math.log10(2500 / 50) * bx.w, Y = r => bx.y + bx.h - (r - 0.5) / 0.5 * bx.h;
        [0.5, 0.6, 0.7, 0.8, 0.9, 1].forEach(v => { plot.line(ctx, [[bx.x, Y(v)], [bx.x + bx.w, Y(v)]], th.grid, 1); plot.label(ctx, v.toFixed(1), bx.x - 6, Y(v) + 4, { size: 11, align: 'right', color: th.muted }); });
        [50, 100, 200, 500, 1000, 2000].forEach(d => { plot.line(ctx, [[X(d), bx.y], [X(d), bx.y + bx.h]], th.grid, 1); plot.label(ctx, String(d), X(d), bx.y + bx.h + 16, { size: 11, align: 'center', color: th.muted }); });
        plot.label(ctx, 'distance computations per query (log)', bx.x + bx.w / 2, bx.y + bx.h + 34, { size: 12, align: 'center', color: th.muted });
        [['ivf', BLUE, np], ['hnsw', PURPLE, ef]].forEach(([key, c, cur]) => { const pts = curves[key].map(([, e]) => [X(e.dist), Y(Math.max(0.5, e.recall))]); plot.line(ctx, pts, c, 3); curves[key].forEach(([p, e]) => { plot.circle(ctx, X(e.dist), Y(Math.max(0.5, e.recall)), p === cur ? 8 : 4, c, { fill: true }); }); });
        plot.circle(ctx, X(2000), Y(1), 7, SLATE, { fill: true }); plot.label(ctx, 'exact', X(2000) - 10, Y(1) + 20, { size: 12, color: SLATE });
        plot.label(ctx, 'IVF-32 (nprobe 1 … 16)', 710, 80, { size: 14, weight: 800, color: BLUE }); plot.label(ctx, 'HNSW M = 8 (ef 10 … 80)', 710, 110, { size: 14, weight: 800, color: PURPLE });
        head.innerHTML = '<span class="ht-pill">TRADE-OFF</span><span class="ht-pill b">recall@10</span>';
      } else if (fr.kind === 'pq') {
        const v = B.X[0], P = B.P;
        plot.label(ctx, 'one vector, 16 floats = 64 bytes', 40, 50, { size: 14, weight: 800, color: th.text });
        v.forEach((x, j) => { ctx.fillStyle = VCS.rgba(CELL[Math.floor(j / 4)], 0.25 + Math.min(0.6, Math.abs(x) * 0.4)); ctx.fillRect(40 + j * 56, 70, 52, 46); plot.label(ctx, x.toFixed(2), 66 + j * 56, 98, { size: 11, mono: true, align: 'center', color: th.text }); });
        for (let j = 0; j < 4; j++) { plot.arrow(ctx, 40 + j * 224 + 110, 124, 40 + j * 224 + 110, 196, CELL[j], { w: 2 }); ctx.fillStyle = VCS.rgba(CELL[j], 0.35); ctx.fillRect(40 + j * 224 + 70, 204, 80, 50); plot.label(ctx, `code ${P.codes[0][j]}`, 40 + j * 224 + 110, 235, { size: 14, weight: 800, align: 'center', color: CELL[j] }); plot.label(ctx, `nearest of 16 sub-centroids`, 40 + j * 224 + 110, 274, { size: 11, align: 'center', color: th.muted }); }
        [['raw', P.rawBytes, RED], ['PQ codes', P.bytes, GREEN]].forEach(([n, b, c], j) => { ctx.fillStyle = VCS.rgba(c, 0.55); ctx.fillRect(160, 320 + j * 50, b * 10, 34); plot.label(ctx, n, 40, 343 + j * 50, { size: 14, weight: 800, color: c }); plot.label(ctx, `${b} B`, 170 + b * 10, 343 + j * 50, { size: 14, mono: true, color: th.text }); });
        head.innerHTML = '<span class="ht-pill">PQ</span><span class="ht-pill g">32× smaller</span>';
      } else {
        curves.pq.forEach(([r, e], j) => { const y = 60 + j * 70, w = e.recall * 600; ctx.fillStyle = VCS.rgba(r ? GREEN : AMBER, 0.6); ctx.fillRect(220, y, w, 44); plot.label(ctx, r ? `re-rank top ${r}` : 'PQ distances only', 200, y + 28, { size: 14, weight: 800, align: 'right', color: th.text }); plot.label(ctx, e.recall.toFixed(3), 230 + w, y + 28, { size: 14, mono: true, weight: 800, color: th.text }); });
        head.innerHTML = '<span class="ht-pill">RE-RANK</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'IVF nprobe', 1, 8, 1, np, v => { np = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    kit.slider(ctrl, 'HNSW ef', 10, 80, 10, ef, v => { ef = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
