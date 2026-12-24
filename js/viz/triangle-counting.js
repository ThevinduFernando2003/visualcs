/* VisualCS simulation — triangle counting: the five-node example with open wedges, its five triangles, global and local clustering coefficients and the diagonal of A³, then the work done by the matrix method, node iterator and forward algorithm on a random graph (slider n) and the clustering of random vs lattice graphs, from VCS.tri */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('triangle-counting', function (kit) {
    const T = VCS.tri, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Do your friends know each other?');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', RED = '#dc2626';
    const POS = [[110, 200], [260, 90], [450, 90], [450, 310], [260, 310]];
    const TC = ['#2563eb', '#16a34a', '#7c3aed', '#db2777', '#0891b2'];
    let n = 300;
    function build() {
      const adj = T.adjOf(5, T.EX), tris = T.listTriangles(adj), cl = T.clustering(adj), M = T.matrix(5, T.EX), f = [];
      const wedges = []; adj.forEach((nb, v) => { const a = [...nb]; for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) if (!adj[a[i]].has(a[j])) wedges.push([a[i], v, a[j]]); });
      f.push({ s: 0, ex: true, wedges, t: `Triplets: Σ k(k − 1)/2 = ${cl.triplets}; ${cl.open} are open wedges (dashed)`, x: 'A triplet is a centre node plus two of its neighbours. If those two neighbours are linked it is closed, otherwise it is a wedge.' });
      tris.forEach((tr, k) => f.push({ s: 1, ex: true, tris: tris.slice(0, k + 1), t: `Triangle ${k + 1}: ${tr.map(v => T.NAMES[v]).join('–')}`, x: 'Each triangle contains three closed triplets, one centred on each of its corners.' }));
      f.push({ s: 2, ex: true, tris, showC: cl, t: `Global C = closed / all = ${cl.closed}/${cl.triplets} = ${cl.global.toFixed(3)}`, x: `${tris.length} triangles × 3 = ${cl.closed} closed triplets; ${cl.open} wedges stay open.` });
      f.push({ s: 3, ex: true, local: cl.local, t: `Local Cᵢ = 2eᵢ / (kᵢ(kᵢ − 1)): ${cl.local.map((c, i) => T.NAMES[i] + ' ' + c.toFixed(2)).join(', ')}`, x: 'B and E each have 4 neighbours with 4 of the 6 possible links among them; A, C and D sit in fully linked neighbourhoods.' });
      f.push({ s: 4, ex: true, diag: M.diag, t: `diag(A³) = ${M.diag.join(', ')}; trace ${M.trace} / 6 = ${M.tri} triangles`, x: '(A³)ᵢᵢ counts closed walks of length 3 from i: each triangle through i in two directions. Summing over 3 corners counts each triangle 6 times.' });
      const g = T.gnp(n, 0.03, 11), ga = T.adjOf(n, g), ni = T.nodeIterator(ga), fw = T.forward(ga), gc = T.clustering(ga).global, rc = T.clustering(T.adjOf(n, T.ring(n, 12))).global;
      f.push({ s: 5, cmp: { ni: ni.ops, fw: fw.ops, mx: 2 * n ** 3, tri: fw.tri, m: g.length, gc, rc }, t: `G(${n}, 0.03): ${g.length} edges, ${fw.tri} triangles — node iterator ${ni.ops} checks, forward ${fw.ops}`, x: `Orienting edges by degree means each triangle is found once and hubs are never scanned in full. Clustering: random graph ${gc.toFixed(3)} (≈ p) vs ring lattice ${rc.toFixed(3)}.`, end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.ex) {
        (fr.tris || []).forEach((tr, k) => { ctx.save(); ctx.fillStyle = VCS.rgba(TC[k], 0.14); ctx.beginPath(); tr.forEach((v, j) => j ? ctx.lineTo(...POS[v]) : ctx.moveTo(...POS[v])); ctx.closePath(); ctx.fill(); ctx.restore(); });
        T.EX.forEach(([u, v]) => plot.line(ctx, [POS[u], POS[v]], VCS.rgba(th.axis, 0.9), 2));
        (fr.wedges || []).forEach(([a, c, b]) => plot.line(ctx, [POS[a], POS[b]], AMBER, 2, [6, 5]));
        POS.forEach(([x, y], v) => { plot.circle(ctx, x, y, 22, BLUE, { fill: VCS.rgba(BLUE, 0.15), lw: 2 }); plot.label(ctx, T.NAMES[v], x, y + 5, { size: 15, weight: 800, align: 'center', color: th.text }); if (fr.local) plot.label(ctx, 'C=' + fr.local[v].toFixed(2), x, y - 30, { size: 13, weight: 800, align: 'center', color: PURPLE }); if (fr.diag) plot.label(ctx, '(A³)=' + fr.diag[v], x, y + 42, { size: 12, weight: 700, align: 'center', color: GREEN }); });
        const tx = 600; let y = 80;
        if (fr.wedges) { plot.label(ctx, 'open wedges (centre in middle):', tx, y, { size: 13, weight: 700, color: AMBER }); fr.wedges.forEach(w => { y += 26; plot.label(ctx, w.map(v => T.NAMES[v]).join('–'), tx + 10, y, { size: 14, weight: 700, color: th.text }); }); }
        if (fr.tris) { plot.label(ctx, 'triangles:', tx, y, { size: 13, weight: 700, color: th.muted }); fr.tris.forEach((tr, k) => { y += 26; plot.label(ctx, tr.map(v => T.NAMES[v]).join('–'), tx + 10, y, { size: 14, weight: 800, color: TC[k] }); }); }
        if (fr.showC) plot.label(ctx, `C = 15 / 19 = ${fr.showC.global.toFixed(3)}`, tx, y + 50, { size: 18, weight: 800, color: GREEN });
        head.innerHTML = `<span class="ht-pill">5 nodes, 8 edges</span><span class="ht-pill b">${(fr.tris || []).length} triangles shown</span><span class="ht-pill g">19 triplets</span>`;
      } else {
        const c = fr.cmp, rows = [['matrix 2n³', c.mx, RED], ['node iterator', c.ni, AMBER], ['forward', c.fw, GREEN]], mx = Math.log10(c.mx);
        plot.label(ctx, 'work (log scale)', 60, 40, { size: 13, weight: 700, color: th.muted });
        rows.forEach(([l, v, col], k) => { const w = Math.log10(v) / mx * 600; ctx.save(); ctx.fillStyle = VCS.rgba(col, 0.7); ctx.fillRect(220, 70 + k * 60, w, 40); ctx.restore(); plot.label(ctx, l, 60, 96 + k * 60, { size: 14, weight: 700, color: th.text }); plot.label(ctx, v.toLocaleString(), 230 + w, 96 + k * 60, { size: 13, weight: 700, color: th.text }); });
        [[c.gc, 'random G(n, 0.03)', BLUE], [c.rc, 'ring lattice k = 12', PURPLE]].forEach(([v, l, col], k) => { const w = v * 500; ctx.save(); ctx.fillStyle = VCS.rgba(col, 0.6); ctx.fillRect(220, 290 + k * 46, w, 32); ctx.restore(); plot.label(ctx, l, 60, 311 + k * 46, { size: 13, weight: 700, color: th.text }); plot.label(ctx, 'C = ' + v.toFixed(3), 230 + w, 311 + k * 46, { size: 13, weight: 700, color: th.text }); });
        head.innerHTML = `<span class="ht-pill">n = ${n}</span><span class="ht-pill b">${c.m} edges</span><span class="ht-pill g">${c.tri} triangles</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'random graph n', 100, 600, 50, n, v => { n = Math.round(v); kit.setFrames(build(), true); }, v => `${Math.round(v)}`);
    return { frames: build(), render };
  });
})();
