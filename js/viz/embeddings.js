/* VisualCS simulation — embedding space, cosine top-k, brute force vs IVF approximate search */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('embeddings', function (kit) {
    const P = VCS.plot, V = VCS.vec, f3 = x => VCS.fmt(x, 3);
    const split = kit.h('div', { class: 'sim-split' });
    const lw = kit.h('div', {}, '<div class="sim-cap">Embedding space (2-D picture) · ● cooking ▲ sports ■ finance · ✚ query</div>');
    const rw = kit.h('div', {}, '<div class="sim-cap">Ranked results</div>');
    split.append(lw, rw); kit.stage.appendChild(split);
    const L = P.canvas(lw, 520, 460, 'Embedding space with documents and query');
    const right = kit.h('div', { style: 'padding:.2rem' }); rw.appendChild(right);
    const ctrl = kit.h('div', { class: 'sliders' }); kit.below.appendChild(ctrl);
    const topics = ['cooking', 'sports', 'finance'];
    let qText = 'How do I bake bread at home?', k = 3, nprobe = 1;
    const docs = V.docs.map(d => ({ t: d[0], c: topics.indexOf(d[1]), v: d[2] }));
    // IVF: centroids = normalised mean of each topic region (K-Means with k = 3 would find these)
    const cents = topics.map((_, c) => { const m = docs.filter(d => d.c === c); const s = [m.reduce((a, d) => a + d.v[0], 0), m.reduce((a, d) => a + d.v[1], 0)]; const n = Math.hypot(...s); return [s[0] / n, s[1] / n]; });
    const cellOf = v => { let b = 0, bs = -2; cents.forEach((c, i) => { const s = V.cos(v, c); if (s > bs) { bs = s; b = i; } }); return b; };
    docs.forEach(d => { d.cell = cellOf(d.v); });
    function build() {
      return [
        { s: 0, t: 'Documents are embedded', x: 'An embedding model turned each of the 18 sentences into a vector. Here each is drawn as an arrow from the origin (real models use hundreds of dimensions).', v: 'docs' },
        { s: 1, t: 'Similar meaning → similar direction', x: 'Cooking sentences point one way, sports another, finance a third — the model learned this from data; nobody labelled the directions.', v: 'clusters' },
        { s: 2, t: 'Embed the query with the same model', x: `“${qText}” → q = (${V.queries[qText].join(', ')}).`, v: 'query' },
        { s: 3, t: 'Cosine similarity with every document', x: 'Brute force: compare q with all 18 vectors. Larger cosine = smaller angle = closer meaning.', v: 'cos' },
        { s: 4, t: `Top-${k} results`, x: 'Sort by similarity and return the best k.', v: 'topk' },
        { s: 5, t: `Approximate search: IVF with ${nprobe} probe${nprobe > 1 ? 's' : ''}`, x: `The space is pre-partitioned into 3 cells (K-Means centroids ◆). The query is compared only with vectors in its ${nprobe} nearest cell(s) — ${docs.filter(d => probed().includes(d.cell)).length} of 18 comparisons. Faster, but a true neighbour in another cell can be missed.`, v: 'ivf' }
      ];
    }
    function probed() { const q = V.queries[qText]; return cents.map((c, i) => [i, V.cos(q, c)]).sort((a, b) => b[1] - a[1]).slice(0, nprobe).map(x => x[0]); }
    function render(i, fr) {
      const th = P.theme(), ctx = L.ctx; L.clear();
      const ax = P.axes(ctx, { x: 30, y: 10, w: 460, h: 420 }, [-1.15, 1.15], [-1.15, 1.15], { grid: false, xticks: 2, yticks: 2, fmt: v => +v.toFixed(1) + '' });
      P.circle(ctx, ax.X(0), ax.Y(0), ax.box.w / 2.3, th.grid, { dash: [3, 4] });
      const q = V.queries[qText];
      const sims = docs.map(d => V.cos(q, d.v));
      const order = docs.map((_, j) => j).sort((a, b) => sims[b] - sims[a]);
      const pr = probed();
      if (fr.v === 'ivf') {
        // shade cells
        for (let px = ax.box.x; px < ax.box.x + ax.box.w; px += 8) for (let py = ax.box.y; py < ax.box.y + ax.box.h; py += 8) { const c = cellOf([ax.ix(px + 4), ax.iy(py + 4)]); ctx.fillStyle = VCS.rgba(P.pal[c], pr.includes(c) ? 0.14 : 0.03); ctx.fillRect(px, py, 8, 8); }
        cents.forEach((c, ci) => P.point(ctx, ax.X(c[0]), ax.Y(c[1]), 'diamond', P.pal[ci], 8, { stroke: th.text }));
      }
      docs.forEach((d, j) => {
        const show = fr.v !== 'docs' || true;
        const col = fr.v === 'docs' ? th.faint : P.pal[d.c];
        const dim = fr.v === 'ivf' && !pr.includes(d.cell);
        if (show) P.line(ctx, [[ax.X(0), ax.Y(0)], [ax.X(d.v[0]), ax.Y(d.v[1])]], VCS.rgba(fr.v === 'docs' ? '#94a3b8' : P.pal[d.c], dim ? 0.08 : 0.25), 1);
        P.point(ctx, ax.X(d.v[0]), ax.Y(d.v[1]), P.shapes[d.c], col, 5, { alpha: dim ? 0.2 : 1 });
        if ((fr.v === 'topk' || fr.v === 'ivf') && order.indexOf(j) < k) P.point(ctx, ax.X(d.v[0]), ax.Y(d.v[1]), 'circle', th.tp, 10, { hollow: true, lw: 2.5 });
      });
      if (fr.v !== 'docs' && fr.v !== 'clusters') {
        P.line(ctx, [[ax.X(0), ax.Y(0)], [ax.X(q[0]), ax.Y(q[1])]], th.tp, 3);
        P.point(ctx, ax.X(q[0]), ax.Y(q[1]), 'cross', '#111827', 9);
        P.label(ctx, 'query', ax.X(q[0]) + 10, ax.Y(q[1]) - 10, { weight: 800, bg: th.surface });
      }
      if (fr.v === 'clusters') topics.forEach((t, c) => { const m = cents[c]; P.label(ctx, t, ax.X(m[0] * 0.55), ax.Y(m[1] * 0.55), { align: 'center', weight: 800, color: P.pal[c], bg: th.surface, size: 13 }); });
      // right panel
      if (['cos', 'topk', 'ivf'].includes(fr.v)) {
        const ivfOrder = order.filter(j => pr.includes(docs[j].cell));
        const list = fr.v === 'ivf' ? ivfOrder : order;
        const exactTop = new Set(order.slice(0, k));
        const recall = fr.v === 'ivf' ? ivfOrder.slice(0, k).filter(j => exactTop.has(j)).length / k : 1;
        right.innerHTML = `<div class="table-wrap"><table class="data"><thead><tr><th>#</th><th>document</th><th class="num">cos</th></tr></thead><tbody>${list.slice(0, fr.v === 'cos' ? 18 : 8).map((j, r) => `<tr class="${r < k && fr.v !== 'cos' ? 'hl' : ''}"><td>${r + 1}</td><td>${P.glyph[docs[j].c]} ${docs[j].t}</td><td class="num">${f3(sims[j])}</td></tr>`).join('')}</tbody></table></div>
          ${fr.v === 'ivf' ? `<div class="result-box"><b>IVF:</b> ${ivfOrder.length} of 18 vectors compared · recall@${k} = <b>${f3(recall)}</b>${recall < 1 ? ' — a true top-k neighbour sits in a cell that was not probed.' : ''}</div>` : ''}`;
      } else right.innerHTML = `<div class="table-wrap"><table class="data"><tbody>${docs.map(d => `<tr><td>${P.glyph[d.c]}</td><td>${d.t}</td><td class="mono" style="font-size:.8rem">(${d.v.join(', ')})</td></tr>`).join('')}</tbody></table></div>`;
    }
    kit.caption('Query');
    const sel = kit.h('select', { 'aria-label': 'Choose a query', style: 'padding:.35rem .5rem;border-radius:8px;border:1px solid var(--border);background:var(--surface)' }, Object.keys(V.queries).map(q => `<option>${q}</option>`).join(''));
    sel.addEventListener('change', () => { qText = sel.value; kit.setFrames(build(), true); });
    kit.tools.appendChild(sel);
    kit.slider(ctrl, 'top-k', 1, 8, 1, k, v => { k = v; kit.setFrames(build(), true); });
    kit.slider(ctrl, 'IVF probes', 1, 3, 1, nprobe, v => { nprobe = v; kit.setFrames(build(), true); });
    return { frames: build(), render };
  });
})();
