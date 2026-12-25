/* VisualCS simulation — Solr search: analysing six job titles, the inverted index, BM25 scoring of "android engineer" (slider: b), the fq filter and sort/start/rows/fl paging (slider: rows), facet counts, and two shards' local top-k merged by a coordinator, from VCS.bda */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('search-engines-solr', function (kit) {
    const B = VCS.bda, plot = VCS.plot, J = B.JOBS;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Search engines: Solr');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#94a3b8';
    const CITYC = { Colombo: BLUE, Kandy: PURPLE, Galle: AMBER };
    const Q = 'android engineer';
    let b = 0.75, rows = 2;
    function build() {
      const ix = B.index(J), sc = B.bm25(ix, Q, 1.2, b), f = [];
      const filtered = sc.filter(([d]) => J[d - 1].city === 'Colombo'), sorted = filtered.map(([d, s]) => ({ ...J[d - 1], score: s })).sort((x, y) => y.rating - x.rating || x.id - y.id);
      f.push({ s: 0, kind: 'analyse', t: 'Analyse each title: tokenize, lower-case, drop stop words, stem (engineers → engineer, engineering → engineer, streaming → stream)', x: 'The query goes through the same analyser.' });
      f.push({ s: 1, kind: 'index', ix, t: `Inverted index: ${Object.keys(ix.inv).length} terms, each with a postings list of (document, tf). Average title length ${Math.round(ix.avg * 100) / 100} terms`, x: 'q = android engineer → look up two postings lists.' });
      f.push({ s: 2, kind: 'bm25', sc, t: `BM25 (k₁ = 1.2, b = ${b}): ${sc.map(([d, s]) => `#${d} ${s}`).join(' · ')}`, x: 'Rare “android” (df 3) outweighs common “engineer” (df 5).' });
      f.push({ s: 3, kind: 'fq', sc, t: `fq=city:Colombo intersects the matches with a cached bitset: ${filtered.length} remain, scores unchanged`, x: 'Filters belong in fq, relevance words in q.' });
      f.push({ s: 3, kind: 'page', sorted, t: `sort=rating desc&start=0&rows=${rows}&fl=id,title,rating → ${sorted.slice(0, rows).map(d => `#${d.id}`).join(', ')} of numFound ${sorted.length}`, x: 'Next page: start = rows.' });
      f.push({ s: 4, kind: 'facet', sc, t: `facet.field=city over all ${sc.length} matches of q: ${B.facet(J, 'city', sc.map(x => x[0])).map(([c, n]) => `${c} (${n})`).join(' · ')}`, x: 'The sidebar counts tell users what each filter would leave.' });
      f.push({ s: 5, kind: 'shard', sh: B.shardedTopK([[[1, 3.2], [2, 1.1], [3, 2.5]], [[4, 2.9], [5, 0.4], [6, 3.0]]], 2), t: 'SolrCloud: the query fans out to both shards; each returns its local top 2; the coordinator merges them into the global top 2', x: 'Exact: a document in the global top k is in its own shard’s top k.', end: true });
      return f;
    }
    function row(ctx, th, y, d, extra, dim) {
      ctx.save(); ctx.globalAlpha = dim ? 0.3 : 1; ctx.fillStyle = VCS.rgba(CITYC[d.city], 0.1); ctx.strokeStyle = CITYC[d.city]; ctx.fillRect(30, y, 560, 44); ctx.strokeRect(30, y, 560, 44);
      plot.label(ctx, `#${d.id}  ${d.title}`, 42, y + 20, { size: 13, weight: 700, color: th.text }); plot.label(ctx, `${d.city} · ★ ${d.rating}`, 42, y + 37, { size: 11, color: th.muted }); if (extra) plot.label(ctx, extra, 580, y + 28, { size: 13, weight: 800, align: 'right', color: GREEN }); ctx.restore();
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'analyse') {
        J.forEach((d, k) => { const y = 20 + k * 66; plot.label(ctx, `“${d.title}”`, 30, y + 22, { size: 13, weight: 700, color: th.text }); plot.arrow(ctx, 360, y + 17, 410, y + 17, SLATE, { w: 1.5 }); B.analyze(d.title).forEach((t, j) => { const x = 420 + j * 130; ctx.save(); ctx.fillStyle = VCS.rgba(t === 'android' || t === 'engineer' ? GREEN : BLUE, 0.2); ctx.fillRect(x, y + 2, 120, 28); ctx.restore(); plot.label(ctx, t, x + 60, y + 21, { size: 12, weight: 700, align: 'center', color: th.text }); }); });
        head.innerHTML = '<span class="ht-pill">ANALYSE</span><span class="ht-pill b">tokenize → filter → stem</span><span class="ht-pill g">same at query time</span>';
      } else if (fr.kind === 'index') {
        const terms = Object.keys(fr.ix.inv).sort(), half = Math.ceil(terms.length / 2);
        terms.forEach((t, k) => { const col = k < half ? 0 : 1, y = 24 + (k % half) * 38, x = 30 + col * 490, hot = t === 'android' || t === 'engineer'; plot.label(ctx, t, x, y + 18, { size: 13, weight: 800, color: hot ? GREEN : th.text }); Object.entries(fr.ix.inv[t]).forEach(([d, tf], j) => { ctx.save(); ctx.fillStyle = VCS.rgba(hot ? GREEN : SLATE, 0.25); ctx.fillRect(x + 120 + j * 62, y + 2, 56, 24); ctx.restore(); plot.label(ctx, `${d}:${tf}`, x + 148 + j * 62, y + 19, { size: 11, align: 'center', color: th.text }); }); });
        head.innerHTML = `<span class="ht-pill">INVERTED INDEX</span><span class="ht-pill b">${Object.keys(fr.ix.inv).length} terms</span><span class="ht-pill g">term → postings</span>`;
      } else if (fr.kind === 'bm25') {
        const mx = fr.sc[0][1];
        fr.sc.forEach(([d, s], k) => { const y = 20 + k * 66; row(ctx, th, y, J[d - 1], '', false); ctx.save(); ctx.fillStyle = VCS.rgba(GREEN, 0.6); ctx.fillRect(620, y + 8, s / mx * 280, 28); ctx.restore(); plot.label(ctx, String(s), 630 + s / mx * 280, y + 28, { size: 12, weight: 800, color: GREEN }); });
        head.innerHTML = `<span class="ht-pill">BM25</span><span class="ht-pill b">b = ${b}</span><span class="ht-pill g">${fr.sc.length} matches</span>`;
      } else if (fr.kind === 'fq') {
        fr.sc.forEach(([d, s], k) => { const doc = J[d - 1], keep = doc.city === 'Colombo'; row(ctx, th, 20 + k * 66, doc, keep ? String(s) : 'filtered out', !keep); plot.label(ctx, keep ? '1' : '0', 640, 48 + k * 66, { size: 16, weight: 800, color: keep ? GREEN : RED }); });
        plot.label(ctx, 'fq bitset', 640, 14, { size: 12, weight: 800, align: 'center', color: th.muted }); plot.label(ctx, '(cached)', 720, 14, { size: 11, color: th.muted });
        head.innerHTML = '<span class="ht-pill">FILTER</span><span class="ht-pill b">fq=city:Colombo</span><span class="ht-pill g">unscored, cached</span>';
      } else if (fr.kind === 'page') {
        fr.sorted.forEach((d, k) => { const on = k < rows; row(ctx, th, 20 + k * 66, d, on ? `page 1 · ${d.score}` : 'page 2', !on); });
        plot.label(ctx, 'response (fl=id,title,rating):', 640, 60, { size: 13, weight: 800, color: th.text });
        fr.sorted.slice(0, rows).forEach((d, k) => plot.label(ctx, `{id: ${d.id}, title: "${d.title.length > 18 ? d.title.slice(0, 17) + '…' : d.title}", rating: ${d.rating}}`, 640, 90 + k * 24, { size: 11, color: th.text }));
        plot.label(ctx, `numFound: ${fr.sorted.length}`, 640, 90 + rows * 24 + 10, { size: 12, weight: 700, color: GREEN });
        head.innerHTML = `<span class="ht-pill">SORT + PAGE</span><span class="ht-pill b">rows=${rows}</span><span class="ht-pill g">fl=id,title,rating</span>`;
      } else if (fr.kind === 'facet') {
        const fc = B.facet(J, 'city', fr.sc.map(x => x[0])), mx = fc[0][1];
        fc.forEach(([c, n], k) => { const y = 80 + k * 90; ctx.save(); ctx.fillStyle = VCS.rgba(CITYC[c], 0.6); ctx.fillRect(220, y, n / mx * 500, 50); ctx.restore(); plot.label(ctx, `☐ ${c}`, 200, y + 32, { size: 15, weight: 800, align: 'right', color: th.text }); plot.label(ctx, `(${n})`, 230 + n / mx * 500, y + 32, { size: 15, weight: 800, color: CITYC[c] }); });
        head.innerHTML = '<span class="ht-pill">FACETS</span><span class="ht-pill b">facet.field=city</span><span class="ht-pill g">sidebar counts</span>';
      } else if (fr.kind === 'shard') {
        const S = [[[1, 3.2], [2, 1.1], [3, 2.5]], [[4, 2.9], [5, 0.4], [6, 3.0]]];
        S.forEach((l, k) => { const x = 60 + k * 330; ctx.save(); ctx.strokeStyle = PURPLE; ctx.lineWidth = 2; ctx.strokeRect(x, 40, 280, 220); ctx.restore(); plot.label(ctx, `shard ${k + 1}`, x + 140, 30, { size: 13, weight: 800, align: 'center', color: PURPLE }); l.forEach(([d, s], j) => { const top = fr.sh.local[k].some(([e]) => e === d); plot.label(ctx, `#${d}  score ${s}`, x + 20, 80 + j * 50, { size: 14, weight: top ? 800 : 400, color: top ? BLUE : th.muted }); }); plot.arrow(ctx, x + 140, 262, 820, 290, SLATE, { w: 2, label: 'local top 2' }); });
        ctx.save(); ctx.strokeStyle = GREEN; ctx.lineWidth = 2.5; ctx.strokeRect(720, 290, 220, 110); ctx.restore(); plot.label(ctx, 'coordinator', 830, 312, { size: 13, weight: 800, align: 'center', color: GREEN });
        fr.sh.merged.forEach(([d, s], j) => plot.label(ctx, `${j + 1}. #${d}  ${s}`, 760, 345 + j * 26, { size: 14, weight: 800, color: GREEN }));
        head.innerHTML = '<span class="ht-pill">SOLRCLOUD</span><span class="ht-pill b">2 shards</span><span class="ht-pill g">merge top k</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'BM25 b', 0, 1, 0.05, b, v => { b = Math.round(v * 100) / 100; kit.setFrames(build(), true); }, v => v.toFixed(2));
    kit.slider(ctrl, 'rows per page', 1, 3, 1, rows, v => { rows = Math.round(v); kit.setFrames(build(), true); }, v => `${Math.round(v)}`);
    return { frames: build(), render };
  });
})();
