/* VisualCS simulation — Spark ML pipelines: a DataFrame of six lyrics gaining columns stage by stage (Tokenizer, StopWordsRemover, CountVectorizer with slider: vocabulary size), HashingTF buckets, StandardScaler, naive Bayes fit and predict, CrossValidator fits (slider: folds) and ALS factorisation, from VCS.bda */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('spark-mllib-pipelines', function (kit) {
    const B = VCS.bda, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Spark ML pipelines');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#94a3b8';
    let vs = 8, folds = 3;
    const STAGES = [['Tokenizer', BLUE, 'T'], ['StopWordsRemover', BLUE, 'T'], ['CountVectorizer', PURPLE, 'E'], ['NaiveBayes', GREEN, 'E']];
    const cut = (s, n) => s.length > n ? s.slice(0, n - 1) + '…' : s;
    function build() {
      const raw = B.DOCS.map(d => B.tokenize(d[0])), tk = raw.map(B.removeStop), cv = B.countVectorizer(tk, vs), y = B.DOCS.map(d => d[1]), nb = B.naiveBayes(cv.vecs, y), vec = ws => cv.vocab.map(w => ws.filter(x => x === w).length);
      const tests = ['dance under the stars tonight', 'dusty trains at night', 'lonely love'].map(s => [s, nb.predict(vec(B.removeStop(B.tokenize(s))))]);
      const f = [], base = { raw, tk, cv, y };
      f.push({ s: 0, kind: 'df', cols: 2, ...base, t: 'Training DataFrame: a text column and a genre label. Every stage reads columns and appends new ones', x: 'DataFrames are distributed across the cluster in partitions.' });
      f.push({ s: 0, kind: 'df', cols: 3, ...base, stage: 0, t: 'Tokenizer (transformer): text → words', x: 'No learning: transform only.' });
      f.push({ s: 1, kind: 'df', cols: 4, ...base, stage: 1, t: 'StopWordsRemover (transformer): words → filtered (drops “the”, “and”, “all”, …)', x: 'Still no learning.' });
      f.push({ s: 1, kind: 'df', cols: 5, ...base, stage: 2, t: `CountVectorizer.fit (estimator): learns the ${vs} most frequent terms, then transforms filtered → count vector`, x: `Vocabulary: ${cv.vocab.join(', ')}` });
      f.push({ s: 1, kind: 'hash', tk, t: 'Alternative: HashingTF (transformer) puts each word in bucket hash(word) mod 8: no vocabulary to fit, but words can collide', x: 'Collisions merge unrelated words into one feature.' });
      f.push({ s: 2, kind: 'scale', t: 'VectorAssembler joins numeric columns into one features vector; StandardScaler.fit learns μ and σ, then z = (x − μ)/σ', x: 'Learned on training data only, reused at scoring time.' });
      f.push({ s: 3, kind: 'nb', ...base, nb, tests, t: `NaiveBayes.fit learns P(word | genre). The PipelineModel predicts: ${tests.map(([s, p]) => `“${s}” → ${p}`).join('; ')}`, x: 'transform(test) replays Tokenizer → Remover → learned vocabulary → learned probabilities.' });
      f.push({ s: 4, kind: 'cv', t: `CrossValidator: ${folds} folds × grid 3 vocab sizes × 2 smoothing values = ${folds * 6} fits + 1 refit = ${B.cvFits(folds, [3, 2])}`, x: 'Each fit trains the whole pipeline on k − 1 folds and scores the held-out fold.' });
      f.push({ s: 5, kind: 'als', t: 'ALS: factorise the sparse ratings R ≈ U·Vᵀ by fixing V and solving U, then fixing U and solving V, in parallel per user and per item', x: 'Missing cells are predicted from the factors.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'df') {
        STAGES.forEach(([n, c, k], j) => { const on = fr.stage === j, done = fr.stage != null && j < fr.stage; ctx.save(); ctx.fillStyle = VCS.rgba(c, on ? 0.35 : done ? 0.15 : 0.05); ctx.strokeStyle = c; ctx.lineWidth = on ? 3 : 1.5; ctx.fillRect(20 + j * 245, 10, 225, 36); ctx.strokeRect(20 + j * 245, 10, 225, 36); ctx.restore(); plot.label(ctx, `${n} (${k === 'T' ? 'transformer' : 'estimator'})`, 132 + j * 245, 33, { size: 11, weight: 800, align: 'center', color: th.text }); });
        const cols = [['genre', 90], ['text', 230], ['words', 200], ['filtered', 170], ['features', 230]].slice(0, fr.cols), order = fr.cols >= 2 ? [cols[1], cols[0], ...cols.slice(2)] : cols;
        let x = 20; const xs = order.map(([n, w]) => { const r = x; x += w; return r; });
        order.forEach(([n, w], j) => { const fresh = j === order.length - 1 && fr.cols > 2; ctx.save(); ctx.fillStyle = VCS.rgba(fresh ? GREEN : SLATE, fresh ? 0.25 : 0.12); ctx.fillRect(xs[j], 60, w - 4, 28); ctx.restore(); plot.label(ctx, n, xs[j] + 8, 79, { size: 12, weight: 800, color: th.text }); });
        B.DOCS.forEach((d, r) => { const y = 112 + r * 48; order.forEach(([n, w], j) => { let v = ''; if (n === 'text') v = cut(d[0], 26); else if (n === 'genre') v = d[1]; else if (n === 'words') v = cut(fr.raw[r].join(','), 24); else if (n === 'filtered') v = cut(fr.tk[r].join(','), 20); else if (n === 'features') v = `[${fr.cv.vecs[r].join(' ')}]`; plot.label(ctx, v, xs[j] + 8, y, { size: 11, color: n === 'genre' ? (v === 'pop' ? PURPLE : AMBER) : th.text }); }); });
        head.innerHTML = `<span class="ht-pill">DATAFRAME</span><span class="ht-pill b">${fr.cols} columns</span><span class="ht-pill g">${fr.stage == null ? 'input' : STAGES[fr.stage][0]}</span>`;
      } else if (fr.kind === 'hash') {
        const bk = Array.from({ length: 8 }, () => new Set()); fr.tk.forEach(t => t.forEach(w => bk[B.hash(w, 8)].add(w)));
        bk.forEach((s, b) => { const x = 30 + b * 120; ctx.save(); ctx.fillStyle = VCS.rgba(s.size > 1 ? RED : BLUE, 0.12); ctx.strokeStyle = s.size > 1 ? RED : BLUE; ctx.fillRect(x, 70, 110, 300); ctx.strokeRect(x, 70, 110, 300); ctx.restore(); plot.label(ctx, `bucket ${b}`, x + 55, 60, { size: 12, weight: 800, align: 'center', color: th.text }); [...s].sort().forEach((w, k) => plot.label(ctx, w, x + 55, 100 + k * 20, { size: 11, align: 'center', color: th.text })); if (s.size > 1) plot.label(ctx, 'collision', x + 55, 392, { size: 11, weight: 700, align: 'center', color: RED }); });
        head.innerHTML = '<span class="ht-pill">HASHINGTF</span><span class="ht-pill b">8 buckets</span><span class="ht-pill g">no fit</span>';
      } else if (fr.kind === 'scale') {
        const M = [[1, 10], [2, 20], [3, 60]], s = B.standardize(M), A = B.assemble([[1], [2], [3]], [[10], [20], [60]]);
        plot.label(ctx, 'age, visits → VectorAssembler → features', 60, 50, { size: 14, weight: 800, color: BLUE });
        A.forEach((r, k) => plot.label(ctx, `[${r.join(', ')}]`, 80, 90 + k * 30, { size: 13, color: th.text }));
        plot.label(ctx, `StandardScaler.fit: μ = [${s.mu.join(', ')}], σ = [${s.sd.join(', ')}]`, 60, 220, { size: 14, weight: 800, color: PURPLE });
        s.Z.forEach((r, k) => plot.label(ctx, `[${r.join(', ')}]`, 80, 260 + k * 30, { size: 13, color: th.text }));
        plot.arrow(ctx, 250, 130, 250, 200, SLATE, { w: 2 });
        head.innerHTML = '<span class="ht-pill">ASSEMBLE + SCALE</span><span class="ht-pill b">z = (x − μ)/σ</span><span class="ht-pill g">fit once</span>';
      } else if (fr.kind === 'nb') {
        const V = fr.cv.vocab, bw = Math.min(100, 860 / V.length), mx = Math.max(...fr.nb.cls.flatMap(c => fr.nb.like[c]));
        V.forEach((w, j) => { const x = 80 + j * bw; fr.nb.cls.forEach((c, k) => { const v = fr.nb.like[c][j], h = v / mx * 200, col = c === 'pop' ? PURPLE : AMBER; ctx.save(); ctx.fillStyle = VCS.rgba(col, 0.65); ctx.fillRect(x + 6 + k * (bw / 2 - 6), 250 - h, bw / 2 - 8, h); ctx.restore(); }); plot.label(ctx, w, x + bw / 2, 270, { size: 11, align: 'center', color: th.text }); });
        plot.label(ctx, 'P(word | pop)', 80, 30, { size: 12, weight: 800, color: PURPLE }); plot.label(ctx, 'P(word | country)', 220, 30, { size: 12, weight: 800, color: AMBER });
        fr.tests.forEach(([s, p], k) => plot.label(ctx, `“${s}” → ${p}`, 80, 320 + k * 28, { size: 14, weight: 800, color: p === 'pop' ? PURPLE : AMBER }));
        head.innerHTML = `<span class="ht-pill">FIT + PREDICT</span><span class="ht-pill b">PipelineModel</span><span class="ht-pill g">vocab ${V.length}</span>`;
      } else if (fr.kind === 'cv') {
        const grid = [[4, 0.5], [4, 1], [6, 0.5], [6, 1], [8, 0.5], [8, 1]], cw = 860 / folds;
        grid.forEach(([v, a], g) => { const y = 40 + g * 52; plot.label(ctx, `vocab ${v}, α ${a}`, 120, y + 24, { size: 12, align: 'right', color: th.text }); for (let k = 0; k < folds; k++) for (let j = 0; j < folds; j++) { ctx.save(); ctx.fillStyle = VCS.rgba(j === k ? AMBER : BLUE, j === k ? 0.6 : 0.25); ctx.fillRect(130 + k * cw + j * (cw - 10) / folds, y + 6, (cw - 10) / folds - 2, 28); ctx.restore(); } });
        plot.label(ctx, `amber = held-out fold · ${folds * 6} fits + 1 refit on all data = ${B.cvFits(folds, [3, 2])}`, 560, 380, { size: 13, weight: 800, align: 'center', color: th.text });
        head.innerHTML = `<span class="ht-pill">CROSSVALIDATOR</span><span class="ht-pill b">${folds} folds × 6</span><span class="ht-pill g">${B.cvFits(folds, [3, 2])} fits</span>`;
      } else if (fr.kind === 'als') {
        const R = [[5, '', 3, ''], ['', 4, '', 1], [4, '', '', 2], ['', 5, 4, '']];
        plot.label(ctx, 'R (users × songs)', 150, 50, { size: 13, weight: 800, align: 'center', color: th.text });
        R.forEach((r, a) => r.forEach((v, b) => { ctx.save(); ctx.fillStyle = VCS.rgba(v === '' ? SLATE : BLUE, v === '' ? 0.08 : 0.3); ctx.strokeStyle = SLATE; ctx.fillRect(60 + b * 45, 70 + a * 45, 43, 43); ctx.strokeRect(60 + b * 45, 70 + a * 45, 43, 43); ctx.restore(); plot.label(ctx, v === '' ? '?' : String(v), 82 + b * 45, 97 + a * 45, { size: 13, weight: 700, align: 'center', color: th.text }); }));
        plot.label(ctx, '≈', 300, 160, { size: 30, weight: 800, align: 'center', color: th.text });
        [[340, 'U (users × k)', 4, 2, GREEN], [500, 'Vᵀ (k × songs)', 2, 4, PURPLE]].forEach(([x0, t, rr, cc, c]) => { plot.label(ctx, t, x0 + cc * 22, 50, { size: 13, weight: 800, align: 'center', color: c }); for (let a = 0; a < rr; a++) for (let b = 0; b < cc; b++) { ctx.save(); ctx.fillStyle = VCS.rgba(c, 0.3); ctx.fillRect(x0 + b * 45, 70 + a * 45, 43, 43); ctx.restore(); } });
        [['1. fix V, solve each user row of U', GREEN], ['2. fix U, solve each song column of V', PURPLE], ['repeat until the error stops falling', th.text]].forEach(([t, c], k) => plot.label(ctx, t, 720, 110 + k * 40, { size: 13, weight: 700, color: c }));
        head.innerHTML = '<span class="ht-pill">ALS</span><span class="ht-pill b">R ≈ U·Vᵀ</span><span class="ht-pill g">parallel solves</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'vocabulary size', 3, 12, 1, vs, v => { vs = Math.round(v); kit.setFrames(build(), true); }, v => `${Math.round(v)}`);
    kit.slider(ctrl, 'folds', 2, 10, 1, folds, v => { folds = Math.round(v); kit.setFrames(build(), true); }, v => `${Math.round(v)}`);
    return { frames: build(), render };
  });
})();
