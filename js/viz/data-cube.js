/* VisualCS simulation — data cube technology: the lattice of cuboids for n dimensions, cuboid counts with concept hierarchies, the full cube of a small sales table, an iceberg cube with a min_sup slider, multiway array aggregation memory for every dimension order, and choosing the cuboid that answers a query (all computed by VCS.cube) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('data-cube', function (kit) {
    const Q = VCS.cube, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Cuboid lattice, iceberg cube, multiway aggregation and query answering');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    let n = 4, minsup = 3; const full = Q.cube(), ORD = Q.orders({ A: 40, B: 400, C: 4000 }, 4), r = v => Math.round(v).toLocaleString('en');
    function build() {
      return [
        { s: 1, ph: 'lat', t: `Lattice of cuboids: ${n} dimensions → ${2 ** n} cuboids`, x: `Each node is one group-by. The bottom node (all ${n} dimensions) is the base cuboid; the top (no dimensions) is the apex. Level k holds C(${n}, k) cuboids; an edge joins cuboids that differ by one dimension — the coarser one can be computed from the finer one.` },
        { s: 2, ph: 'hier', t: 'Concept hierarchies multiply the count', x: 'Each hierarchy level of a dimension can be grouped on, plus the level “all”. Four dimensions with 4, 3, 4 and 2 levels give 5 × 4 × 5 × 3 = 300 cuboids instead of 16.' },
        { s: 3, ph: 'full', t: 'Full cube of 30 sales', x: 'Every one of the 8 group-bys, computed from the fact table. Coarse cuboids are tiny; the base cuboid holds most of the cells — 19 of the 36 possible combinations actually occur.' },
        { s: 3, ph: 'ice', t: `Iceberg cube: count ≥ ${minsup}`, x: 'Only cells backed by at least min_sup sales are stored. If a cell fails, every more specific cell below it fails too, so BUC can prune whole branches.' },
        { s: 4, ph: 'multi', t: 'Multiway array aggregation: memory by dimension order', x: 'A 40 × 400 × 4 000 array in 4 × 4 × 4 chunks. Scanning the first-listed dimension fastest, the plane missing it needs one chunk, the next one row of chunks, and the plane missing the slowest dimension must be held whole. Smallest-fastest wins.' },
        { s: 5, ph: 'query', t: 'Which stored cuboid answers the query?', x: 'Query: sales by brand and province for 2010. A cuboid can answer it only if it holds item at brand level or finer and location at province level or finer. Among those, the smallest is cheapest.', end: true }
      ];
    }
    function draw(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      head.innerHTML = `<span class="ht-pill">${n}-D: ${2 ** n} cuboids</span><span class="ht-pill b">hierarchies: ${Q.cuboidsWithHierarchies()} cuboids</span><span class="ht-pill g">iceberg ≥ ${minsup}: ${Q.cube(Q.FACTS, Q.DIMS, minsup).reduce((s, c) => s + c.kept.length, 0)} cells</span><span class="ht-pill">multiway best ${r(ORD[0].total)}</span>`;
      if (fr.ph === 'lat') {
        const D = 'ABCDE'.slice(0, n).split(''), L = Q.lattice(D), pos = new Map();
        for (let k = 0; k <= n; k++) { const lv = L.filter(c => c.length === k), y = 40 + (n - k) * (330 / n); lv.forEach((c, q) => pos.set(c.join(''), [500 + (q - (lv.length - 1) / 2) * Math.min(120, 900 / lv.length), y])); }
        L.forEach(c => D.filter(d => !c.includes(d)).forEach(d => { const sup = [...c, d].sort().join(''); plot.line(ctx, [pos.get(c.join('')), pos.get(sup)], VCS.rgba(GREY, 0.45), 1); }));
        L.forEach(c => { const [x, y] = pos.get(c.join('')), k = c.length, col = k === 0 ? RED : k === n ? BLUE : k === n - 1 ? AMBER : PURPLE; ctx.save(); ctx.fillStyle = VCS.rgba(col, 0.15); ctx.strokeStyle = col; ctx.lineWidth = 1.5; const w = Math.max(30, 10 + 11 * Math.max(1, k)); ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x - w / 2, y - 12, w, 24, 6) : ctx.rect(x - w / 2, y - 12, w, 24); ctx.fill(); ctx.stroke(); ctx.restore(); plot.label(ctx, c.join('') || 'all', x, y + 4, { size: 11, weight: 800, align: 'center' }); });
        for (let k = 0; k <= n; k++) plot.label(ctx, `${k}-D: ${Q.binom(n, k)}`, 20, 44 + (n - k) * (330 / n), { size: 12, weight: 800, color: k === n - 1 ? AMBER : th.muted });
        calc.textContent = `cuboids per level: ${[...Array(n + 1).keys()].map(k => Q.binom(n, k)).join(' + ')} = ${2 ** n}`; return;
      }
      if (fr.ph === 'hier') {
        const rows = [['dimension', 'hierarchy levels', 'L', 'L + 1'], ...Q.HIER.map(([d, L]) => [d, L.join(' < '), String(L.length), String(L.length + 1)]), ['', 'product Π(L + 1)', '', String(Q.cuboidsWithHierarchies())]];
        plot.table(ctx, 60, 40, rows, { colW: [130, 420, 80, 100], rowH: 46, head: true, size: 13, fill: q => (q === rows.length - 1 ? VCS.rgba(GREEN, 0.15) : null) });
        calc.textContent = 'without hierarchies the same 4 dimensions give 2⁴ = 16 cuboids'; return;
      }
      if (fr.ph === 'full' || fr.ph === 'ice') {
        const ice = Q.cube(Q.FACTS, Q.DIMS, minsup), mx = Math.max(...full.map(c => c.cells.length)), bw = 56, Yb = v => 330 - v / mx * 270;
        full.forEach((c, q) => { const x = 40 + q * 66, tot = c.cells.length, kept = ice[q].kept.length; ctx.save(); ctx.fillStyle = VCS.rgba(fr.ph === 'ice' ? GREY : BLUE, fr.ph === 'ice' ? 0.35 : 0.7); ctx.fillRect(x, Yb(tot), bw, 330 - Yb(tot)); if (fr.ph === 'ice') { ctx.fillStyle = VCS.rgba(GREEN, 0.8); ctx.fillRect(x, Yb(kept), bw, 330 - Yb(kept)); } ctx.restore(); plot.label(ctx, fr.ph === 'ice' ? `${kept}/${tot}` : String(tot), x + bw / 2, Yb(tot) - 6, { size: 12, weight: 800, align: 'center' }); plot.label(ctx, c.dims.map(d => d[0].toUpperCase()).join('') || 'all', x + bw / 2, 350, { size: 12, weight: 800, align: 'center' }); });
        plot.line(ctx, [[34, 330], [570, 330]], th.axis, 1); plot.label(ctx, 'C = city, I = item, Q = quarter', 40, 380, { size: 11, color: th.muted });
        const ci = (fr.ph === 'ice' ? ice : full)[4], rows = [['city', 'item', 'count', 'sales'], ...full[4].cells.map(c => [c.key[0], c.key[1], String(c.count), String(c.sales)])];
        plot.table(ctx, 610, 26, rows, { colW: [90, 80, 70, 80], rowH: Math.min(36, 340 / rows.length), head: true, size: 12, mono: true, fill: q => (q && fr.ph === 'ice' ? (full[4].cells[q - 1].count >= minsup ? VCS.rgba(GREEN, 0.15) : VCS.rgba(RED, 0.08)) : null), color: q => (q && fr.ph === 'ice' && full[4].cells[q - 1].count < minsup ? th.muted : th.text) });
        const tot = full.reduce((s, c) => s + c.cells.length, 0), kept = ice.reduce((s, c) => s + c.kept.length, 0);
        calc.textContent = fr.ph === 'ice' ? `kept ${kept} of ${tot} cells (${ci.kept.length} of ${full[4].cells.length} in the city × item cuboid shown)` : `${tot} cells in 8 cuboids; every cuboid sums to the same total sales ${full[0].cells[0].sales}`; return;
      }
      if (fr.ph === 'multi') {
        const mx = ORD[ORD.length - 1].total, Xb = v => 160 + v / mx * 640, COLS = { AB: BLUE, AC: AMBER, BC: PURPLE };
        ORD.forEach((o, q) => { const y = 40 + q * 52; plot.label(ctx, `${o.order.join(' → ')}`, 20, y + 20, { size: 13, weight: 800, mono: true, color: q === 0 ? GREEN : th.text }); let x0 = 0; o.planes.forEach(p => { ctx.save(); ctx.fillStyle = VCS.rgba(COLS[p.plane], 0.75); ctx.fillRect(Xb(x0), y, Math.max(1, Xb(x0 + p.mem) - Xb(x0)), 30); ctx.restore(); x0 += p.mem; }); plot.label(ctx, r(o.total), Xb(o.total) + 8, y + 20, { size: 12, weight: 800, mono: true }); });
        Object.entries(COLS).forEach(([k, col], q) => plot.label(ctx, `■ ${k} plane`, 820, 330 + q * 20 - 40, { size: 12, weight: 800, color: col }));
        plot.label(ctx, 'scan order: first dimension fastest', 20, 370, { size: 12, color: th.muted });
        calc.textContent = `best ${ORD[0].order.join('')}: ${ORD[0].planes.map(p => `${p.plane} ${r(p.mem)}`).join(' + ')} = ${r(ORD[0].total)} · worst ${ORD[ORD.length - 1].order.join('')}: ${r(ORD[ORD.length - 1].total)}`; return;
      }
      const ch = Q.chooseCuboid(), rows = [['cuboid', 'time', 'item', 'location', 'cells', 'answers?'], ...Q.CANDIDATES.map(c => [String(c.id), c.selYear ? '(2010 only)' : c.dims.time || '—', c.dims.item, c.dims.location, r(c.cells), Q.canAnswer(c) ? 'yes' : 'no — too coarse'])];
      plot.table(ctx, 30, 40, rows, { colW: [80, 120, 120, 120, 120, 170], rowH: 48, head: true, size: 13, fill: q => (!q ? null : Q.CANDIDATES[q - 1].id === ch.best.id ? VCS.rgba(GREEN, 0.2) : !Q.canAnswer(Q.CANDIDATES[q - 1]) ? VCS.rgba(RED, 0.1) : null) });
      plot.label(ctx, 'query: SELECT brand, province, SUM(sales) … WHERE year = 2010', 30, 310, { size: 13, mono: true, color: PURPLE }); plot.label(ctx, `levels: item_name < brand < type · street < city < province < country`, 30, 336, { size: 12, color: th.muted });
      calc.textContent = `answerable: ${ch.ok.map(c => c.id).join(', ')} → cheapest is cuboid ${ch.best.id} (${r(ch.best.cells)} cells)`;
    }
    function render(i, fr) { draw(i, fr); }
    kit.slider(ctrl, 'dimensions n', 2, 5, 1, n, v => { n = v; kit.setFrames(build(), true); }, v => String(v));
    kit.slider(ctrl, 'iceberg min_sup', 1, 6, 1, minsup, v => { minsup = v; kit.setFrames(build(), true); }, v => String(v));
    return { frames: build(), render };
  });
})();
