/* VisualCS simulation — HMM part-of-speech tagging: possible tags per word, the transition table A as a heat map, the emission table B, the Viterbi trellis filled column by column with the best incoming edge of every cell, the backtrace, and the “race” comparison; the HMM is the textbook one for “Janet will back the bill” or is trained from editable word/TAG text; from VCS.nlp */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('pos-tagging-hmm', function (kit) {
    const N = VCS.nlp, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'HMM tables and the Viterbi trellis');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', AMBER = '#d97706', RED = '#dc2626', PURPLE = '#7c3aed', SLATE = '#94a3b8';
    let mode = 'book', corpus = 'the/DT dog/NN can/MD run/VB\nthe/DT can/NN is/VBZ red/JJ\nI/PRP can/MD see/VB the/DT dog/NN\nthey/PRP run/VB to/TO the/DT race/NN\nwe/PRP want/VB to/TO race/VB\nthe/DT red/JJ dog/NN can/MD race/VB', sent = 'the dog can race';
    const e = x => x === 0 ? '0' : x.toExponential(2);
    function model() {
      if (mode === 'book') { const H = N.DATA.hmm; return { tags: H.tags, pi: H.pi, A: H.A, B: H.B, words: H.words }; }
      const tagged = corpus.split(/\n+/).map(l => l.trim().split(/\s+/).map(t => { const k = t.lastIndexOf('/'); return k > 0 ? [t.slice(0, k).toLowerCase(), t.slice(k + 1)] : null; }).filter(Boolean)).filter(s => s.length);
      if (!tagged.length) return null;
      const H = N.hmmTrain(tagged), words = sent.toLowerCase().split(/\s+/).filter(Boolean).slice(0, 8);
      const B = {}; H.tags.forEach(t => { B[t] = {}; words.forEach(w => { B[t][w] = (H.B[t][w] || 0) || 1e-6; }); });
      const A = {}; H.tags.forEach(t => { A[t] = {}; H.tags.forEach(u => { A[t][u] = H.A[t][u] || 1e-4; }); });
      const pi = {}; H.tags.forEach(t => { pi[t] = H.pi[t] || 1e-4; });
      return { tags: H.tags, pi, A, B, words };
    }
    function build() {
      const M = model(), f = [];
      if (!M || !M.words.length) { f.push({ s: 0, empty: true, t: 'Enter tagged training text (word/TAG) and a sentence.', x: '', end: true }); return f; }
      const V = N.viterbi(M.words, M.tags, M.pi, M.A, M.B), st = { M, V };
      f.push({ s: 0, ...st, lex: true, t: `Possible tags (non-zero emissions): ${M.words.map(w => `${w}: ${M.tags.filter(t => M.B[t][w] > 1e-6).join('/') || '?'}`).join(' · ')}`, x: 'Most common words are ambiguous; the tagger must choose one tag each.' });
      f.push({ s: 1, ...st, tabA: true, t: 'Transition probabilities A = P(column tag | row tag); darker = more likely', x: 'Estimated by counting tag bigrams: C(t_i, t_j) / C(t_i).' });
      f.push({ s: 2, ...st, tabB: true, t: 'Emission probabilities B = P(word | tag) for the words of the sentence', x: 'Estimated by counting word–tag pairs: C(t, w) / C(t).' });
      M.words.forEach((w, k) => f.push({ s: 3, ...st, col: k, t: k === 0 ? `Column 1 “${w}”: v₁(j) = π(j) · P(${w} | j)` : `Column ${k + 1} “${w}”: v(j) = max over i of v(i) · P(j | i) · P(${w} | j); arrows mark the best i`, x: k === M.words.length - 1 ? 'Every cell keeps only its best incoming path and a backpointer.' : 'Zero-probability cells (grey) are impossible tags for this word.' }));
      f.push({ s: 4, ...st, col: M.words.length - 1, back: true, t: `Backtrace: ${M.words.map((w, k) => `${w}/${V.path[k]}`).join(' ')} (P = ${e(V.prob)})`, x: 'Start at the best cell of the last column and follow the backpointers.' });
      f.push({ s: 5, race: true, t: 'race after “to”: VB path 0.83 × 0.00012 × 0.0027 = 2.7e−7 vs NN path 0.00047 × 0.00057 × 0.0012 = 3.2e−10', x: 'The transition from TO outweighs the emission, which slightly prefers NN.', end: true });
      return f;
    }
    function trellis(ctx, th, fr) {
      const { M, V } = fr, T = M.tags, W = M.words, n = W.length, cw = Math.min(170, 880 / n), rh = Math.min(48, 360 / T.length), x0 = 90, y0 = 50;
      const X = k => x0 + k * cw + cw / 2, Y = j => y0 + j * rh + rh / 2, onPath = new Set(fr.back ? V.path.map((t, k) => `${k},${T.indexOf(t)}`) : []);
      W.forEach((w, k) => plot.label(ctx, w, X(k), 30, { size: 14, weight: 800, mono: true, align: 'center', color: k <= fr.col ? BLUE : th.faint }));
      T.forEach((t, j) => plot.label(ctx, t, 60, Y(j) + 4, { size: 12, weight: 800, mono: true, align: 'right', color: PURPLE }));
      for (let k = 1; k <= fr.col; k++) T.forEach((t, j) => { if (!V.V[k][j]) return; const b = V.BP[k][j], on = onPath.has(`${k},${j}`) && onPath.has(`${k - 1},${b}`); plot.arrow(ctx, X(k - 1) + 34, Y(b), X(k) - 36, Y(j), on ? GREEN : VCS.rgba(SLATE, 0.6), { w: on ? 3 : 1.2 }); });
      for (let k = 0; k <= fr.col; k++) T.forEach((t, j) => { const v = V.V[k][j], on = onPath.has(`${k},${j}`), best = v > 0 && v === Math.max(...V.V[k]); ctx.save(); ctx.fillStyle = v ? VCS.rgba(on ? GREEN : best ? AMBER : BLUE, 0.16) : VCS.rgba(SLATE, 0.08); ctx.strokeStyle = v ? (on ? GREEN : best ? AMBER : BLUE) : VCS.rgba(SLATE, 0.4); ctx.lineWidth = on ? 3 : 1.4; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(X(k) - 34, Y(j) - rh / 2 + 4, 68, rh - 8, 8); else ctx.rect(X(k) - 34, Y(j) - rh / 2 + 4, 68, rh - 8); ctx.fill(); ctx.stroke(); ctx.restore(); plot.label(ctx, e(v), X(k), Y(j) + 4, { size: 10, weight: 700, mono: true, align: 'center', color: v ? th.text : th.faint }); });
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.empty) { plot.label(ctx, 'No model yet', 500, 200, { size: 18, align: 'center', color: th.muted }); head.innerHTML = '<span class="ht-pill">HMM</span>'; calc.textContent = fr.t; return; }
      if (fr.lex) {
        const { M } = fr, w = 900 / M.words.length;
        M.words.forEach((wd, k) => { const tg = M.tags.filter(t => M.B[t][wd] > 1e-6); plot.label(ctx, wd, 60 + k * w + w / 2, 70, { size: 18, weight: 800, mono: true, align: 'center' }); tg.forEach((t, q) => { plot.label(ctx, t, 60 + k * w + w / 2, 120 + q * 34, { size: 14, weight: 800, mono: true, align: 'center', color: tg.length > 1 ? AMBER : GREEN, bg: VCS.rgba(tg.length > 1 ? AMBER : GREEN, 0.15) }); }); });
        plot.label(ctx, 'amber = ambiguous word', 60, 400, { size: 12, color: th.muted });
        head.innerHTML = `<span class="ht-pill">LEXICON</span><span class="ht-pill b">${fr.M.tags.length} tags</span><span class="ht-pill g">${fr.M.words.length} words</span>`;
      } else if (fr.tabA) {
        const T = fr.M.tags.slice(0, 10), mx = Math.max(...T.flatMap(a => T.map(b => fr.M.A[a][b])));
        const rows = [['A', ...T], ...T.map(a => [a, ...T.map(b => fr.M.A[a][b] >= 1e-3 ? fr.M.A[a][b].toFixed(3) : fr.M.A[a][b] > 1e-4 ? fr.M.A[a][b].toFixed(4) : '·')])];
        plot.table(ctx, 30, 20, rows, { colW: [70, ...T.map(() => Math.min(88, 880 / T.length))], rowH: Math.min(34, 390 / rows.length), head: true, size: 11, fill: (r, c) => (r && c ? VCS.rgba(PURPLE, 0.05 + 0.6 * Math.sqrt(fr.M.A[T[r - 1]][T[c - 1]] / mx)) : null) });
        head.innerHTML = '<span class="ht-pill">TRANSITIONS</span><span class="ht-pill b">P(tag | prev)</span><span class="ht-pill g">rows sum ≈ 1</span>';
      } else if (fr.tabB) {
        const T = fr.M.tags.slice(0, 10), W = fr.M.words, rows = [['B', ...W], ...T.map(t => [t, ...W.map(w => fr.M.B[t][w] > 1e-6 ? fr.M.B[t][w].toPrecision(3) : '0')])];
        plot.table(ctx, 30, 20, rows, { colW: [70, ...W.map(() => Math.min(150, 880 / W.length))], rowH: Math.min(34, 390 / rows.length), head: true, size: 12, fill: (r, c) => (r && c && fr.M.B[T[r - 1]][W[c - 1]] > 1e-6 ? VCS.rgba(BLUE, 0.22) : null) });
        head.innerHTML = '<span class="ht-pill">EMISSIONS</span><span class="ht-pill b">P(word | tag)</span><span class="ht-pill g">shaded = possible</span>';
      } else if (fr.race) {
        [['to/TO → race/VB → tomorrow/NR', [['P(VB|TO)', 0.83], ['P(race|VB)', 0.00012], ['P(NR|VB)', 0.0027]], GREEN], ['to/TO → race/NN → tomorrow/NR', [['P(NN|TO)', 0.00047], ['P(race|NN)', 0.00057], ['P(NR|NN)', 0.0012]], RED]].forEach(([lab, fs, c], q) => { const y = 60 + q * 170, p = fs.reduce((a, b) => a * b[1], 1); plot.label(ctx, lab, 60, y, { size: 16, weight: 800, mono: true, color: c }); fs.forEach(([n, v], k) => { plot.label(ctx, `${n} = ${v}`, 80 + k * 280, y + 50, { size: 14, mono: true, bg: VCS.rgba(c, 0.12) }); }); plot.label(ctx, `product = ${p.toExponential(2)}`, 80, y + 100, { size: 15, weight: 800, color: c }); });
        head.innerHTML = '<span class="ht-pill">RACE</span><span class="ht-pill b">context wins</span><span class="ht-pill g">VB ≈ 840× NN</span>';
      } else {
        trellis(ctx, th, fr);
        head.innerHTML = `<span class="ht-pill">${fr.back ? 'BACKTRACE' : 'VITERBI'}</span><span class="ht-pill b">column ${fr.col + 1}/${fr.M.words.length}</span><span class="ht-pill g">${fr.back ? fr.V.path.join(' ') : 'max · a · b'}</span>`;
      }
      calc.textContent = fr.t;
    }
    const sel = kit.h('select', { 'aria-label': 'HMM' }, '<option value="book">Textbook HMM: Janet will back the bill</option><option value="own">Train from my tagged text</option>'); ctrl.appendChild(sel);
    const ta = kit.h('textarea', { rows: '3', 'aria-label': 'Tagged training text, word/TAG', style: 'width:100%;font-family:var(--mono);font-size:13px;display:none' }); ta.value = corpus; ctrl.appendChild(ta);
    const lab = kit.h('label', { class: 'sim-field', style: 'display:none' }, 'sentence '), inp = kit.h('input', { type: 'text', value: sent, size: '28', 'aria-label': 'Sentence to tag', style: 'font-family:var(--mono)' }); lab.appendChild(inp); ctrl.appendChild(lab);
    sel.addEventListener('change', () => { mode = sel.value; ta.style.display = lab.style.display = mode === 'own' ? '' : 'none'; kit.setFrames(build(), true); });
    let tm; const upd = () => { clearTimeout(tm); tm = setTimeout(() => { corpus = ta.value; sent = inp.value; kit.setFrames(build(), true); }, 300); };
    ta.addEventListener('input', upd); inp.addEventListener('input', upd);
    return { frames: build(), render };
  });
})();
