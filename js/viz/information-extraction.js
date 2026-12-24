/* VisualCS simulation — information retrieval and extraction: an editable query ranked against three documents by tf-idf cosine with per-term weights, gold vs predicted BIO tags on a sentence with entity spans and exact-match precision / recall / F1, then pattern bootstrapping from one seed pair round by round (slider: rounds) with an optional entity-type constraint that blocks semantic drift; from VCS.nlp */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('information-extraction', function (kit) {
    const N = VCS.nlp, plot = VCS.plot, D = N.DATA;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Retrieval and extraction');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', AMBER = '#d97706', RED = '#dc2626', PURPLE = '#7c3aed';
    const TY = { PER: BLUE, LOC: GREEN, ORG: AMBER, DATE: PURPLE };
    const COUNTRIES = new Set(['Sri Lanka', 'Japan', 'Portugal', 'France', 'Peru']);
    let query = D.ir.q, rounds = 2, typed = false;
    function rank() {
      const dt = D.ir.docs.map(d => N.tokens(d)), qt = N.tokens(query), V = [...new Set(dt.flat().concat(qt))].filter(w => !N.STOP.has(w));
      const M = V.map(w => dt.map(d => d.filter(x => x === w).length)), T = N.tfidf(M), qv = V.map((w, i) => Math.log10(qt.filter(x => x === w).length + 1) * T.idf[i]);
      const score = D.ir.docs.map((_, j) => { const d = T.W.map(r => r[j]); return qv.some(v => v) && d.some(v => v) ? N.cosine(qv, d) : 0; });
      return { V, T, qv, qt, score, order: score.map((_, j) => j).sort((a, b) => score[b] - score[a]) };
    }
    function boot() {
      const sents = typed ? D.boot.sents.filter(s => { const m = [...s.matchAll(/\[\[([^\]]+)\]\]/g)]; return m.length > 1 && COUNTRIES.has(m[1][1]); }) : D.boot.sents;
      return N.bootstrap(sents, D.boot.seeds, rounds);
    }
    function build() {
      const f = [], R = rank(), ner = D.ner, gb = N.bio(ner.words.length, ner.gold), pb = N.bio(ner.words.length, ner.pred), sp = N.spans(pb), s = N.spanPRF(ner.gold, sp);
      f.push({ s: 0, apps: true, t: 'IR returns documents; IE returns facts. Both build on core tasks: POS tagging, WSD, NER, relation extraction.', x: 'Summarisation, QA, MT, sentiment and classification sit on top.' });
      f.push({ s: 1, R, t: `Query “${query}”: ${R.score.map((v, j) => `doc ${j + 1} ${v.toFixed(3)}`).join(', ')} → ranking ${R.order.map(j => j + 1).join(' > ')}`, x: 'Weight = log₁₀(1 + tf) · log₁₀(N / df); words in every document get idf 0.' });
      f.push({ s: 2, ner, gb, pb, t: 'Gold and predicted BIO tags, one per token.', x: 'B- starts an entity, I- continues the same type, O is outside.' });
      f.push({ s: 3, ner, gb, pb, sp, prf: s, t: `Predicted ${sp.length} entities, gold ${ner.gold.length}, exact matches ${s.tp} → P ${s.p.toFixed(2)}, R ${s.r.toFixed(2)}, F1 ${s.f1.toFixed(3)}`, x: 'A truncated name is both a false positive and a false negative.' });
      const B = boot();
      B.hist.forEach((h, k) => f.push({ s: k ? 5 : 4, B, k, t: `Round ${k + 1}: patterns ${h.patterns.length ? h.patterns.map(p => `“${p}”`).join(', ') : '(none new)'} → tuples ${h.tuples.length ? h.tuples.map(t => `(${t[0]}, ${t[1]})`).join(', ') : '(none new)'}`, x: typed ? 'Type constraint on: only sentences whose second argument is a known country are used.' : 'Each round uses the patterns learned so far; one over-general pattern brings in a non-country.', end: k === B.hist.length - 1 }));
      return f;
    }
    function tags(ctx, words, tg, y, lab, th) {
      plot.label(ctx, lab, 20, y, { size: 13, weight: 800, color: th.muted });
      let x = 100; words.forEach((w, i) => { const t = tg[i], ty = t.slice(2), c = TY[ty] || th.muted, wd = Math.max(62, w.length * 10 + 16);
        if (t !== 'O') { ctx.save(); ctx.fillStyle = VCS.rgba(c, t[0] === 'B' ? 0.35 : 0.18); ctx.fillRect(x, y - 30, wd - 4, 48); ctx.restore(); }
        plot.label(ctx, w, x + wd / 2 - 2, y - 10, { size: 14, weight: 800, align: 'center', mono: true }); plot.label(ctx, t, x + wd / 2 - 2, y + 10, { size: 11, weight: 800, align: 'center', mono: true, color: c }); x += wd; });
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.apps) {
        const top = [['Summarisation', BLUE], ['Question answering', BLUE], ['Translation', BLUE], ['Sentiment', BLUE], ['Classification', BLUE], ['Information extraction', GREEN], ['Information retrieval', GREEN]];
        const core = [['POS tagging', PURPLE], ['Morphology', PURPLE], ['WSD', PURPLE], ['NER', AMBER], ['Relation extraction', AMBER]];
        top.forEach(([n, c], k) => plot.label(ctx, n, 30 + k * 138, 90, { size: 13, weight: 800, color: c, bg: VCS.rgba(c, 0.14) }));
        core.forEach(([n, c], k) => plot.label(ctx, n, 80 + k * 180, 260, { size: 14, weight: 800, color: c, bg: VCS.rgba(c, 0.14) }));
        plot.label(ctx, 'applications', 30, 50, { size: 14, weight: 800, color: th.muted }); plot.label(ctx, 'core tasks they are built from', 80, 220, { size: 14, weight: 800, color: th.muted });
        plot.arrow(ctx, 500, 240, 500, 115, th.muted, { w: 2 });
        head.innerHTML = '<span class="ht-pill">APPLICATIONS</span><span class="ht-pill b">IR vs IE</span><span class="ht-pill g">core tasks</span>';
      } else if (fr.R) {
        const R = fr.R, qs = new Set(R.qt);
        fr.R.order.forEach((j, k) => { const y = 50 + k * 110, v = R.score[j]; plot.label(ctx, `#${k + 1} doc ${j + 1}`, 20, y, { size: 14, weight: 800, color: k ? th.muted : GREEN });
          plot.label(ctx, D.ir.docs[j].split(' ').map(w => (qs.has(w.toLowerCase()) ? `[${w}]` : w)).join(' '), 130, y, { size: 14, mono: true });
          ctx.save(); ctx.fillStyle = VCS.rgba(GREEN, 0.7); ctx.fillRect(130, y + 16, v * 600, 24); ctx.restore(); plot.label(ctx, `cos ${v.toFixed(3)}`, 140 + v * 600, y + 33, { size: 13, weight: 800, mono: true }); });
        const used = R.V.map((w, i) => [w, i]).filter(([w]) => qs.has(w));
        plot.label(ctx, `query weights: ${used.map(([w, i]) => `${w} ${R.qv[i].toFixed(3)} (idf ${R.T.idf[i].toFixed(3)})`).join(' · ') || 'no known words'}`, 20, 400, { size: 13, weight: 800, mono: true, color: PURPLE });
        head.innerHTML = `<span class="ht-pill">VECTOR SPACE</span><span class="ht-pill b">tf-idf</span><span class="ht-pill g">cosine</span>`;
      } else if (fr.ner) {
        tags(ctx, fr.ner.words, fr.gb, 90, 'gold', th); tags(ctx, fr.ner.words, fr.pb, 200, 'pred', th);
        Object.entries(TY).forEach(([k, c], q) => plot.label(ctx, `■ ${k}`, 100 + q * 110, 290, { size: 13, weight: 800, color: c }));
        if (fr.prf) {
          const g = new Set(fr.ner.gold.map(x => x.join(','))), pr = new Set(fr.sp.map(x => x.join(',')));
          fr.sp.forEach((x, k) => plot.label(ctx, `${g.has(x.join(',')) ? '✓' : '✗'} ${fr.ner.words.slice(x[0], x[1]).join(' ')} (${x[2]})`, 20 + k * 190, 340, { size: 13, weight: 800, color: g.has(x.join(',')) ? GREEN : RED }));
          fr.ner.gold.filter(x => !pr.has(x.join(','))).forEach((x, k) => plot.label(ctx, `missed: ${fr.ner.words.slice(x[0], x[1]).join(' ')} (${x[2]})`, 20 + k * 260, 372, { size: 13, weight: 800, color: AMBER }));
          plot.label(ctx, `P ${fr.prf.p.toFixed(2)} · R ${fr.prf.r.toFixed(2)} · F1 ${fr.prf.f1.toFixed(3)}`, 20, 410, { size: 16, weight: 800, mono: true, color: PURPLE });
        }
        head.innerHTML = fr.prf ? '<span class="ht-pill">ENTITY F1</span><span class="ht-pill b">exact span + type</span><span class="ht-pill g">3 / 5 correct</span>' : '<span class="ht-pill">NER</span><span class="ht-pill b">BIO tags</span><span class="ht-pill g">gold vs predicted</span>';
      } else if (fr.B) {
        const H = fr.B.hist.slice(0, fr.k + 1), colW = 960 / Math.max(2, fr.B.hist.length + 1);
        plot.label(ctx, 'seed', 20, 30, { size: 13, weight: 800, color: th.muted }); plot.label(ctx, `(${D.boot.seeds[0].join(', ')})`, 20, 60, { size: 14, weight: 800, mono: true, color: BLUE, bg: VCS.rgba(BLUE, 0.14) });
        H.forEach((h, k) => { const x = 20 + (k + 1) * colW; plot.label(ctx, `round ${k + 1}`, x, 30, { size: 13, weight: 800, color: th.muted });
          h.patterns.forEach((p, q) => plot.label(ctx, `“${p}”`, x, 60 + q * 30, { size: 13, weight: 800, mono: true, color: AMBER, bg: VCS.rgba(AMBER, 0.14) }));
          h.tuples.forEach((t, q) => { const bad = !COUNTRIES.has(t[1]); plot.label(ctx, `(${t[0]}, ${t[1]})`, x, 160 + q * 30, { size: 13, weight: 800, mono: true, color: bad ? RED : GREEN, bg: VCS.rgba(bad ? RED : GREEN, 0.14) }); }); });
        plot.label(ctx, 'amber = patterns · green = correct tuples · red = drift', 20, 405, { size: 13, color: th.muted });
        head.innerHTML = `<span class="ht-pill">BOOTSTRAPPING</span><span class="ht-pill b">round ${fr.k + 1}</span><span class="ht-pill g">type check ${typed ? 'on' : 'off'}</span>`;
      }
      calc.textContent = fr.t;
    }
    const lab = kit.h('label', { class: 'sim-field' }, 'query '), inp = kit.h('input', { type: 'text', value: query, size: '22', 'aria-label': 'Search query', style: 'font-family:var(--mono)' }); lab.appendChild(inp); ctrl.appendChild(lab);
    let tm; inp.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(() => { query = inp.value; kit.setFrames(build(), true); }, 300); });
    kit.slider(ctrl, 'bootstrap rounds', 1, 3, 1, rounds, v => { rounds = +v; kit.setFrames(build(), true); });
    const tl = kit.h('label', { class: 'sim-field' }), cb = kit.h('input', { type: 'checkbox', 'aria-label': 'Entity-type constraint' }); tl.appendChild(cb); tl.appendChild(document.createTextNode(' require a country argument')); ctrl.appendChild(tl);
    cb.addEventListener('change', () => { typed = cb.checked; kit.setFrames(build(), true); });
    return { frames: build(), render };
  });
})();
