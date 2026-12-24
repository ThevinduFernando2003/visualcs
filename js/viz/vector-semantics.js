/* VisualCS simulation — vector semantics: a word–context count table (exam beer/milk/jungle/vodka or the apricot/digital/information example), joint and marginal probabilities, PMI, PPMI as a heat map (slider: context exponent α), the cosine-similarity matrix of PPMI rows, tf-idf on a Shakespeare term–document matrix with plays plotted as vectors, and skip-gram negative-sampling training of 2-D embeddings snapshot by snapshot; from VCS.nlp */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('vector-semantics', function (kit) {
    const N = VCS.nlp, plot = VCS.plot, D = N.DATA;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Counts, PPMI, cosine and word2vec');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', AMBER = '#d97706', RED = '#dc2626', PURPLE = '#7c3aed';
    let tab = 'ppmiExam', alpha = 1;
    const sg = N.trainSGNS(D.sgnsCorpus.map(s => s.split(' ')), D.sgnsOpts);
    function build() {
      const T = D[tab], P = N.ppmi(T.M, alpha), f = [], R = T.rows, K = T.cols;
      const cosM = R.map((_, i) => R.map((__, j) => N.cosine(P.PPMI[i], P.PPMI[j])));
      const st = { T, P, R, K, cosM };
      f.push({ s: 0, ...st, grid: 'count', t: `Co-occurrence counts: ${R.length} words × ${K.length} contexts, total ${P.tot}`, x: 'Raw counts are dominated by frequent contexts.' });
      f.push({ s: 1, ...st, grid: 'joint', t: `P(w, c) = count / ${P.tot}; row sums give P(w), column sums give P(c)${alpha !== 1 ? ` (context counts raised to α = ${alpha})` : ''}`, x: 'Joint and marginal probabilities.' });
      f.push({ s: 2, ...st, grid: 'pmi', t: 'PMI = log₂ P(w, c) / (P(w) P(c)); − marks a zero count (−∞)', x: 'Positive: more often than chance; negative: less often.' });
      const best = R.map((r, i) => { const j = P.PPMI[i].indexOf(Math.max(...P.PPMI[i])); return `${r}–${K[j]} ${P.PPMI[i][j].toFixed(2)}`; });
      f.push({ s: 2, ...st, grid: 'ppmi', t: `PPMI = max(PMI, 0). Strongest associations: ${best.join(', ')}`, x: 'Negative PMI is unreliable without huge corpora, so it is clipped to 0.' });
      f.push({ s: 3, ...st, grid: 'cos', t: `Cosine on PPMI rows: ${R[0]}–${R[R.length - 1]} ${cosM[0][R.length - 1].toFixed(2)}, ${R[1]}–${R[R.length - 1]} ${cosM[1][R.length - 1].toFixed(2)}`, x: 'cos = v·w / |v||w|: 1 = same direction, 0 = no shared positive context.' });
      const S = D.shakespeare, tf = N.tfidf(S.M);
      f.push({ s: 4, tfidf: tf, t: `tf-idf: idf(battle) = log₁₀(4/3) = ${tf.idf[0].toFixed(3)}; good, fool and wit occur in all 4 plays → idf 0`, x: 'tf = log₁₀(count + 1); idf = log₁₀(N / df). Words in every document carry no weight.' });
      f.push({ s: 4, docs: true, t: 'Plays as vectors in (battle, fool) space: Julius Caesar and Henry V point one way, the comedies another', x: 'Document similarity is the cosine between columns.' });
      sg.snaps.forEach((sn, k) => f.push({ s: 5, sn, t: `Skip-gram epoch ${sn.epoch}: cos(cat, dog) = ${N.cosine(sn.W[sg.vocab.indexOf('cat')], sn.W[sg.vocab.indexOf('dog')]).toFixed(2)}, cos(car, truck) = ${N.cosine(sn.W[sg.vocab.indexOf('car')], sn.W[sg.vocab.indexOf('truck')]).toFixed(2)}, cos(cat, car) = ${N.cosine(sn.W[sg.vocab.indexOf('cat')], sn.W[sg.vocab.indexOf('car')]).toFixed(2)}`, x: k === sg.snaps.length - 1 ? 'Words that predict the same contexts end up pointing the same way.' : 'Each update pulls a word towards a real context vector and pushes it away from k = 2 random ones.', end: k === sg.snaps.length - 1 }));
      return f;
    }
    function heat(ctx, th, fr) {
      const { R, K, P, T, cosM } = fr, g = fr.grid, cols = g === 'cos' ? R : K, cw = Math.min(150, 760 / (cols.length + 1)), rh = 50, x0 = 140, y0 = 60;
      const val = (i, j) => g === 'count' ? T.M[i][j] : g === 'joint' ? P.P[i][j] : g === 'pmi' ? P.PMI[i][j] : g === 'ppmi' ? P.PPMI[i][j] : cosM[i][j];
      const all = R.flatMap((_, i) => cols.map((__, j) => val(i, j))).filter(isFinite), mx = Math.max(...all.map(Math.abs), 1e-9);
      cols.forEach((c, j) => plot.label(ctx, c, x0 + j * cw + cw / 2, y0 - 14, { size: 13, weight: 800, align: 'center', color: PURPLE }));
      R.forEach((r, i) => { plot.label(ctx, r, x0 - 10, y0 + i * rh + rh / 2 + 5, { size: 14, weight: 800, align: 'right', color: BLUE }); cols.forEach((c, j) => { const v = val(i, j), a = isFinite(v) ? Math.abs(v) / mx : 0, col = v < 0 ? RED : g === 'cos' ? GREEN : AMBER; ctx.save(); ctx.fillStyle = VCS.rgba(col, 0.08 + 0.7 * a); ctx.fillRect(x0 + j * cw + 2, y0 + i * rh + 2, cw - 4, rh - 4); ctx.restore(); plot.label(ctx, !isFinite(v) ? '−' : g === 'count' ? String(v) : g === 'joint' ? v.toFixed(3) : v.toFixed(2), x0 + j * cw + cw / 2, y0 + i * rh + rh / 2 + 5, { size: 14, weight: 700, mono: true, align: 'center' }); }); });
      if (g === 'joint') { R.forEach((r, i) => plot.label(ctx, `P(w) ${P.pw[i].toFixed(3)}`, x0 + cols.length * cw + 16, y0 + i * rh + rh / 2 + 5, { size: 12, mono: true, color: BLUE })); cols.forEach((c, j) => plot.label(ctx, P.pc[j].toFixed(3), x0 + j * cw + cw / 2, y0 + R.length * rh + 22, { size: 12, mono: true, align: 'center', color: PURPLE })); plot.label(ctx, 'P(c)', x0 - 10, y0 + R.length * rh + 22, { size: 12, align: 'right', color: PURPLE }); }
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.grid) {
        heat(ctx, th, fr);
        head.innerHTML = `<span class="ht-pill">${{ count: 'COUNTS', joint: 'P(w, c)', pmi: 'PMI', ppmi: 'PPMI', cos: 'COSINE' }[fr.grid]}</span><span class="ht-pill b">${fr.R.length} words</span><span class="ht-pill g">α = ${alpha}</span>`;
      } else if (fr.tfidf) {
        const S = D.shakespeare, rows = [['', ...S.cols.map(c => c.split(' ').map(w => w[0]).join(''))], ...S.rows.map((r, i) => [r, ...S.M[i].map(String)])], rows2 = [['tf-idf', ...S.cols.map(c => c.split(' ').map(w => w[0]).join(''))], ...S.rows.map((r, i) => [r, ...fr.tfidf.W[i].map(v => v.toFixed(3))])];
        plot.table(ctx, 40, 40, rows, { colW: [80, 90, 90, 90, 90], rowH: 36, head: true, size: 13 });
        plot.table(ctx, 520, 40, rows2, { colW: [80, 90, 90, 90, 90], rowH: 36, head: true, size: 13, fill: (r, c) => (r && c && fr.tfidf.W[r - 1][c - 1] > 0 ? VCS.rgba(GREEN, 0.25) : null) });
        plot.label(ctx, 'raw counts', 40, 26, { size: 12, weight: 800, color: th.muted }); plot.label(ctx, 'tf × idf', 520, 26, { size: 12, weight: 800, color: GREEN });
        plot.label(ctx, `idf: ${S.rows.map((r, i) => `${r} ${fr.tfidf.idf[i].toFixed(3)}`).join('  ·  ')}`, 40, 260, { size: 13, mono: true });
        plot.label(ctx, 'AYLI = As You Like It, TN = Twelfth Night, JC = Julius Caesar, HV = Henry V', 40, 300, { size: 12, color: th.muted });
        head.innerHTML = '<span class="ht-pill">TF-IDF</span><span class="ht-pill b">N = 4 plays</span><span class="ht-pill g">common words → 0</span>';
      } else if (fr.docs) {
        const S = D.shakespeare, A = plot.axes(ctx, { x: 90, y: 30, w: 600, h: 340 }, [0, 60], [0, 15], { xlabel: 'count of “fool”', ylabel: 'count of “battle”' });
        S.cols.forEach((c, j) => { const x = S.M[2][j], y = S.M[0][j], col = plot.pal[j]; plot.arrow(ctx, A.X(0), A.Y(0), A.X(x), A.Y(y), col, { w: 2.5 }); plot.label(ctx, c, A.X(x) + 6, A.Y(y) - 6, { size: 12, weight: 800, color: col }); });
        const cs = (a, b) => N.cosine([S.M[0][a], S.M[2][a]], [S.M[0][b], S.M[2][b]]);
        [['JC–HV', cs(2, 3)], ['AYLI–TN', cs(0, 1)], ['AYLI–HV', cs(0, 3)]].forEach(([n, v], k) => plot.label(ctx, `cos(${n}) = ${v.toFixed(2)}`, 730, 80 + k * 34, { size: 14, weight: 800, mono: true }));
        head.innerHTML = '<span class="ht-pill">DOCUMENT VECTORS</span><span class="ht-pill b">2 dimensions</span><span class="ht-pill g">cosine</span>';
      } else if (fr.sn) {
        const W = fr.sn.W, xs = W.map(v => v[0]), ys = W.map(v => v[1]), m = Math.max(0.5, ...xs.map(Math.abs), ...ys.map(Math.abs)) * 1.15;
        const A = plot.axes(ctx, { x: 260, y: 20, w: 480, h: 380 }, [-m, m], [-m, m], { grid: true, xticks: 4, yticks: 4 });
        const animal = new Set(['cat', 'dog', 'mouse', 'fish', 'meat', 'milk', 'water']), vehicle = new Set(['car', 'truck', 'fuel', 'road', 'people', 'goods']);
        sg.vocab.forEach((w, k) => { const c = animal.has(w) ? BLUE : vehicle.has(w) ? AMBER : PURPLE, big = ['cat', 'dog', 'car', 'truck'].includes(w); plot.line(ctx, [[A.X(0), A.Y(0)], [A.X(W[k][0]), A.Y(W[k][1])]], VCS.rgba(c, big ? 0.7 : 0.25), big ? 2 : 1); plot.point(ctx, A.X(W[k][0]), A.Y(W[k][1]), 'circle', c, big ? 6 : 4); plot.label(ctx, w, A.X(W[k][0]) + 7, A.Y(W[k][1]) - 5, { size: big ? 13 : 11, weight: big ? 800 : 600, color: c }); });
        plot.label(ctx, '● animals and their contexts', 20, 60, { size: 12, weight: 800, color: BLUE }); plot.label(ctx, '● vehicles and their contexts', 20, 84, { size: 12, weight: 800, color: AMBER }); plot.label(ctx, '● verbs', 20, 108, { size: 12, weight: 800, color: PURPLE });
        head.innerHTML = `<span class="ht-pill">SKIP-GRAM</span><span class="ht-pill b">epoch ${fr.sn.epoch}</span><span class="ht-pill g">2-D, k = 2 negatives</span>`;
      }
      calc.textContent = fr.t;
    }
    const sel = kit.h('select', { 'aria-label': 'Count table' }, '<option value="ppmiExam">beer, milk, jungle, vodka</option><option value="ppmiJM">apricot, pineapple, digital, information</option>'); ctrl.appendChild(sel);
    sel.addEventListener('change', () => { tab = sel.value; kit.setFrames(build(), true); });
    kit.slider(ctrl, 'context exponent α', 0.5, 1, 0.05, alpha, v => { alpha = Math.round(v * 100) / 100; kit.setFrames(build(), true); }, v => (+v).toFixed(2));
    return { frames: build(), render };
  });
})();
