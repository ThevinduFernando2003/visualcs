/* VisualCS simulation — information retrieval: tokens and stop words for six documents, the inverted index, a two-pointer postings intersection stepped comparison by comparison, the tf-idf matrix, cosine ranking for a query, and precision/recall at a cut-off k with the precision–recall curve and average precision (all computed by VCS.ir) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('information-retrieval', function (kit) {
    const I = VCS.ir, plot = VCS.plot, M = I.tfidf();
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Inverted index, postings intersection, tf-idf ranking and evaluation');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    const PAIRS = [['data', 'mining'], ['data', 'point'], ['mining', 'document'], ['find', 'data']];
    let pi = 0, cut = 3; const rk = I.rank(I.QUERY), order = rk.order.map(o => o.d), ev = I.evaluate(order, I.RELEVANT);
    function build() {
      const [a, b] = PAIRS[pi], x = I.intersect(a, b);
      return [
        { s: 1, ph: 'tok', t: 'Preprocess: tokens, stop words, stems', x: 'Each document is lower-cased and split into words. Stop words (struck through) are dropped and the rest are stemmed — “patterns” → “pattern”, “applies” → “apply”.' },
        { s: 2, ph: 'idx', t: `Inverted index: ${I.IDX.size} terms`, x: 'Every term points to the sorted list of documents that contain it, with the term frequency. df — the list length — is what idf will use.' },
        ...x.steps.map((st, k) => ({ s: 3, ph: 'and', k, t: `${a} AND ${b}: comparison ${k + 1}`, x: st.act === 'match' ? `Both pointers show D${st.a + 1}: add it to the result and advance both.` : `D${st.a + 1} vs D${st.b + 1}: the smaller id cannot be in both lists, so ${st.act === 'advance A' ? `advance the “${a}” pointer` : `advance the “${b}” pointer`}.` })),
        { s: 4, ph: 'tfidf', t: 'tf-idf weights (normalised)', x: 'Darker = heavier. Terms in many documents (data) get small idf and fade; rare terms (text, pattern, outlier) dominate the documents that contain them.' },
        { s: 4, ph: 'rank', t: `Cosine ranking for “${I.QUERY}”`, x: 'The query becomes a tf-idf vector too. Each score is the dot product of two unit vectors — the cosine of the angle between them.' },
        { s: 5, ph: 'eval', t: `Evaluation at cut-off k = ${cut}`, x: `Relevant documents: D1, D2, D6. Precision@${cut} and recall@${cut} are read off the ranked list; the curve plots precision against recall rank by rank, and AP averages the precision at each relevant document.`, end: true }
      ];
    }
    function draw(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), pk = ev.pts[cut - 1];
      head.innerHTML = `<span class="ht-pill">${I.DOCS.length} documents</span><span class="ht-pill b">${I.IDX.size} terms</span><span class="ht-pill g">top: D${order[0] + 1} (${rk.order[0].s.toFixed(3)})</span><span class="ht-pill">P@${cut} ${pk.P.toFixed(2)} · R@${cut} ${pk.Rc.toFixed(2)} · AP ${ev.AP.toFixed(3)}</span>`;
      if (fr.ph === 'tok') {
        I.DOCS.forEach((d, q) => { const y = 40 + q * 60; plot.label(ctx, `D${q + 1}`, 20, y, { size: 14, weight: 800, color: BLUE }); plot.label(ctx, d, 60, y, { size: 13, color: th.muted }); let x = 60; I.tokens(d).forEach(t => { const s = t.stop ? t.w : t.t, w = s.length * 8 + 14; ctx.save(); ctx.fillStyle = VCS.rgba(t.stop ? GREY : GREEN, t.stop ? 0.12 : 0.18); ctx.fillRect(x, y + 8, w - 4, 22); ctx.restore(); plot.label(ctx, s, x + (w - 4) / 2, y + 24, { size: 12, mono: true, align: 'center', color: t.stop ? th.muted : th.text }); if (t.stop) plot.line(ctx, [[x + 2, y + 19], [x + w - 6, y + 19]], RED, 1.4); x += w; }); });
        calc.textContent = 'stop words: ' + [...I.STOP].join(', '); return;
      }
      if (fr.ph === 'idx') {
        const T = [...I.IDX.entries()], half = Math.ceil(T.length / 2), rowH = 380 / half;
        T.forEach(([t, p], q) => { const col = q < half ? 0 : 1, y = 22 + (q % half) * rowH, x0 = 20 + col * 500; plot.label(ctx, t, x0, y + 4, { size: 12, mono: true, weight: 800 }); plot.label(ctx, `df ${p.length}`, x0 + 110, y + 4, { size: 11, mono: true, color: th.muted }); p.forEach((e, k) => { ctx.save(); ctx.fillStyle = VCS.rgba(BLUE, 0.15 + 0.15 * e.tf); ctx.fillRect(x0 + 160 + k * 52, y - 9, 48, 17); ctx.restore(); plot.label(ctx, `D${e.d + 1}${e.tf > 1 ? '×' + e.tf : ''}`, x0 + 184 + k * 52, y + 4, { size: 11, mono: true, align: 'center' }); }); });
        calc.textContent = 'postings sorted by document id; ×n = term frequency'; return;
      }
      if (fr.ph === 'and') {
        const [a, b] = PAIRS[pi], x = I.intersect(a, b), st = x.steps[fr.k];
        const row = (L, y, lab, ptr, col) => { plot.label(ctx, lab, 40, y + 22, { size: 16, weight: 800, color: col }); L.forEach((d, q) => { const xx = 200 + q * 110, on = q === ptr, inRes = st.out.includes(d); ctx.save(); ctx.fillStyle = VCS.rgba(inRes ? GREEN : col, on ? 0.55 : 0.12); ctx.strokeStyle = col; ctx.lineWidth = on ? 3 : 1; ctx.fillRect(xx, y, 90, 36); ctx.strokeRect(xx, y, 90, 36); ctx.restore(); plot.label(ctx, `D${d + 1}`, xx + 45, y + 24, { size: 15, weight: 800, align: 'center' }); if (on) plot.label(ctx, '▲', xx + 45, y + 56, { size: 16, align: 'center', color: col }); }); };
        row(x.A, 60, a, st.i, BLUE); row(x.B, 170, b, st.j, AMBER);
        plot.label(ctx, `result: ${st.out.map(d => 'D' + (d + 1)).join(', ') || '∅'}`, 40, 300, { size: 16, weight: 800, color: GREEN }); plot.label(ctx, `D${st.a + 1} ${st.a === st.b ? '=' : st.a < st.b ? '<' : '>'} D${st.b + 1} → ${st.act}`, 40, 336, { size: 14, mono: true, color: PURPLE });
        calc.textContent = `${x.steps.length} comparisons for lists of ${x.A.length} and ${x.B.length} — at most ${x.A.length + x.B.length}`; return;
      }
      if (fr.ph === 'tfidf') {
        const T = [...I.IDX.keys()].filter(t => M.D.some(v => (v.get(t) || 0) > 0)), cw = Math.min(30, 860 / T.length), mx = Math.max(...M.D.flatMap(v => [...v.values()]));
        T.forEach((t, q) => { const x = 110 + q * cw; ctx.save(); ctx.translate(x + cw / 2, 120); ctx.rotate(-Math.PI / 3); plot.label(ctx, t, 0, 0, { size: 11, mono: true }); ctx.restore(); M.D.forEach((v, d) => { const w = v.get(t) || 0; ctx.save(); ctx.fillStyle = VCS.rgba(PURPLE, w ? 0.1 + 0.85 * w / mx : 0.03); ctx.fillRect(x, 140 + d * 40, cw - 2, 36); ctx.restore(); }); });
        M.D.forEach((_, d) => plot.label(ctx, `D${d + 1}`, 70, 164 + d * 40, { size: 13, weight: 800 }));
        calc.textContent = `idf: data ${M.idf.get('data').toFixed(3)} (df 5) · mining ${M.idf.get('mining').toFixed(3)} (df 3) · text ${M.idf.get('text').toFixed(3)} (df 1)`; return;
      }
      if (fr.ph === 'rank') {
        const mx = Math.max(...rk.scores.map(s => s.s)) || 1;
        rk.order.forEach((o, q) => { const y = 40 + q * 52, w = o.s / mx * 520, rel = I.RELEVANT.includes(o.d); ctx.save(); ctx.fillStyle = VCS.rgba(rel ? GREEN : GREY, 0.75); ctx.fillRect(200, y, Math.max(2, w), 34); ctx.restore(); plot.label(ctx, `${q + 1}. D${o.d + 1}`, 30, y + 22, { size: 14, weight: 800 }); plot.label(ctx, o.s.toFixed(3), 210 + w, y + 22, { size: 13, mono: true }); });
        plot.label(ctx, 'query vector: ' + [...rk.q.entries()].map(([t, w]) => `${t} ${w.toFixed(3)}`).join(', '), 30, 370, { size: 13, mono: true, color: PURPLE });
        calc.textContent = 'green = judged relevant (D1, D2, D6)'; return;
      }
      ev.pts.forEach((p, q) => { const y = 40 + q * 50, on = q < cut; ctx.save(); ctx.fillStyle = VCS.rgba(p.rel ? GREEN : GREY, on ? 0.35 : 0.08); ctx.fillRect(20, y, 400, 40); ctx.restore(); plot.label(ctx, `${p.k}. D${p.d + 1} ${p.rel ? '✓ relevant' : '·'}`, 32, y + 26, { size: 14, weight: 800, color: on ? th.text : th.muted }); plot.label(ctx, `P=${p.P.toFixed(2)}  R=${p.Rc.toFixed(2)}`, 250, y + 26, { size: 13, mono: true, color: on ? th.text : th.muted }); });
      plot.line(ctx, [[20, 40 + cut * 50 - 5], [420, 40 + cut * 50 - 5]], RED, 2, [6, 4]); plot.label(ctx, `cut-off k = ${cut}`, 425, 40 + cut * 50, { size: 12, weight: 800, color: RED });
      const X = r => 560 + r * 380, Y = p => 350 - p * 290; plot.line(ctx, [[X(0), Y(0)], [X(1), Y(0)]], th.axis, 1); plot.line(ctx, [[X(0), Y(0)], [X(0), Y(1.05)]], th.axis, 1); plot.label(ctx, 'recall', X(1), Y(0) + 18, { size: 12, align: 'right', color: th.muted }); plot.label(ctx, 'precision', X(0) + 6, Y(1.05) - 4, { size: 12, color: th.muted });
      plot.line(ctx, ev.interp.map((p, q) => [X(q / 10), Y(p)]), VCS.rgba(BLUE, 0.5), 2, [5, 4]); plot.line(ctx, ev.pts.map(p => [X(p.Rc), Y(p.P)]), PURPLE, 2.5); ev.pts.forEach((p, q) => plot.circle(ctx, X(p.Rc), Y(p.P), q === cut - 1 ? 7 : 4, PURPLE, { fill: q < cut ? PURPLE : th.bg }));
      plot.label(ctx, `AP = ${ev.AP.toFixed(3)}`, X(0.55), Y(0.25), { size: 16, weight: 800, color: PURPLE }); plot.label(ctx, 'dashed: 11-point interpolated', X(0.45), Y(0.12), { size: 11, color: th.muted });
      calc.textContent = `P@${cut} = ${pk.P.toFixed(3)}, R@${cut} = ${pk.Rc.toFixed(3)}, F1@${cut} = ${(pk.P + pk.Rc ? 2 * pk.P * pk.Rc / (pk.P + pk.Rc) : 0).toFixed(3)}`;
    }
    function render(i, fr) { draw(i, fr); }
    kit.slider(ctrl, 'Boolean query', 0, PAIRS.length - 1, 1, pi, v => { pi = v; kit.setFrames(build(), true); }, v => PAIRS[v].join(' AND '));
    kit.slider(ctrl, 'cut-off k', 1, 6, 1, cut, v => { cut = v; kit.setFrames(build(), true); }, v => String(v));
    return { frames: build(), render };
  });
})();
