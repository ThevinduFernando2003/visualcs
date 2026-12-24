/* VisualCS simulation — bigram language model: chain-rule factors of a test sentence, the bigram count table built from editable training sentences, the MLE probability table, the zero problem, MLE vs Laplace vs add-k vs Kneser–Ney for each factor (slider: discount d / k), and the perplexity of each model; from VCS.nlp */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('ngram-language-models', function (kit) {
    const N = VCS.nlp, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 420, 'Bigram counts, probabilities and smoothing');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', AMBER = '#d97706', RED = '#dc2626', PURPLE = '#7c3aed';
    const METH = [['mle', 'MLE', BLUE], ['laplace', 'Laplace', AMBER], ['addk', 'add-k', PURPLE], ['kn', 'Kneser–Ney', GREEN]];
    let train = N.DATA.bigramCorpus.join('\n'), test = 'They buy a new house', d = 0.75;
    function build() {
      const S = train.split(/\n+/).map(s => s.trim().split(/\s+/).filter(Boolean)).filter(s => s.length), T = test.trim().split(/\s+/).filter(Boolean), f = [];
      if (!S.length || !T.length) { f.push({ s: 0, empty: true, t: 'Enter at least one training sentence and a test sentence.', x: '', end: true }); return f; }
      const M = N.ngramModel(S, 2), o = { d, k: d }, sp = m => N.sentenceProb(M, T, m, o), mle = sp('mle');
      const ctxs = ['<s>', ...[...M.uni.keys()].filter(w => w !== '</s>')].slice(0, 12), outs = [...M.uni.keys()].slice(0, 12);
      const st = { M, T, ctxs, outs, o };
      f.push({ s: 0, ...st, chain: true, t: `P(${T.join(' ')}) ≈ ${mle.factors.map(x => `P(${x.w}|${x.h})`).join(' · ')}`, x: 'Chain rule plus the Markov assumption: each word conditioned only on the one before.' });
      f.push({ s: 1, ...st, grid: 'count', t: `Bigram counts from ${S.length} training sentences (${M.N} tokens, V = ${M.V} types incl. </s>)`, x: 'Rows: previous word (with <s>). Columns: next word (with </s>).' });
      f.push({ s: 2, ...st, grid: 'mle', t: `MLE: P(w|v) = C(v w)/C(v). P(sentence) = ${mle.p ? mle.p.toPrecision(4) : 0}`, x: 'Each row sums to 1 over the words seen after v.' });
      const zeros = mle.factors.filter(x => !x.p);
      f.push({ s: 3, ...st, bars: ['mle'], t: zeros.length ? `Zero: ${zeros.map(z => `P(${z.w}|${z.h})`).join(', ')} never seen → the whole sentence gets probability 0` : 'Every bigram of the test sentence was seen, so MLE gives a non-zero probability.', x: 'One unseen bigram makes MLE assign probability 0.' });
      f.push({ s: 4, ...st, bars: ['mle', 'laplace', 'addk', 'kn'], t: METH.map(([m, n]) => `${n}: ${sp(m).p.toExponential(2)}`).join(' · '), x: `Laplace adds 1, add-k adds k = ${d}, Kneser–Ney subtracts d = ${d} and backs off to continuation counts.` });
      f.push({ s: 5, ...st, pp: METH.map(([m, n, c]) => [n, c, N.perplexity(M, [T], m, o)]), t: `Perplexity of the test sentence: ${METH.slice(1).map(([m, n]) => `${n} ${N.perplexity(M, [T], m, o).toFixed(2)}`).join(' · ')}`, x: 'PP = P^(−1/N); infinite for MLE when there is a zero. Lower is better.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.empty) { plot.label(ctx, 'No data', 500, 200, { size: 18, align: 'center', color: th.muted }); head.innerHTML = '<span class="ht-pill">LM</span>'; calc.textContent = fr.t; return; }
      const { M, T, o } = fr;
      if (fr.chain) {
        const fs = N.sentenceProb(M, T, 'mle').factors, w = Math.min(150, 900 / fs.length);
        fs.forEach((x, k) => { const cx = 60 + k * w + w / 2, c = x.p ? BLUE : RED; ctx.save(); ctx.fillStyle = VCS.rgba(c, 0.12); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.fillRect(cx - w / 2 + 6, 120, w - 12, 120); ctx.strokeRect(cx - w / 2 + 6, 120, w - 12, 120); ctx.restore(); plot.label(ctx, x.w, cx, 160, { size: 15, weight: 800, mono: true, align: 'center' }); plot.label(ctx, `| ${x.h}`, cx, 188, { size: 12, mono: true, align: 'center', color: th.muted }); plot.label(ctx, x.p.toFixed(3), cx, 222, { size: 14, weight: 800, mono: true, align: 'center', color: c }); if (k) plot.label(ctx, '×', cx - w / 2, 185, { size: 18, weight: 800, align: 'center', color: th.muted }); });
        plot.label(ctx, 'P(w₁…wₙ) = Π P(wₖ | wₖ₋₁)', 500, 80, { size: 18, weight: 800, align: 'center', color: PURPLE });
        head.innerHTML = `<span class="ht-pill">CHAIN RULE</span><span class="ht-pill b">${fs.length} factors</span><span class="ht-pill g">bigram</span>`;
      } else if (fr.grid) {
        const rows = [[fr.grid === 'count' ? 'C(v w)' : 'P(w|v)', ...fr.outs]];
        fr.ctxs.forEach(h => rows.push([h, ...fr.outs.map(w => { const c = M.grams.get(h + '|' + w) || 0; return fr.grid === 'count' ? (c || '·') : (c ? N.ngramProb(M, h, w).toFixed(2) : '·'); })]));
        const tb = new Set(N.sentenceProb(M, T).factors.map(x => x.h + '|' + x.w));
        plot.table(ctx, 20, 20, rows, { colW: [90, ...fr.outs.map(() => Math.min(72, 860 / fr.outs.length))], rowH: Math.min(28, 380 / rows.length), head: true, size: 11, fill: (r, c) => (r && c && tb.has(fr.ctxs[r - 1] + '|' + fr.outs[c - 1]) ? VCS.rgba(fr.grid === 'count' ? BLUE : GREEN, 0.25) : c === 0 && r ? VCS.rgba(PURPLE, 0.1) : null) });
        head.innerHTML = `<span class="ht-pill">${fr.grid === 'count' ? 'COUNTS' : 'MLE'}</span><span class="ht-pill b">V = ${M.V}</span><span class="ht-pill g">test bigrams shaded</span>`;
      } else if (fr.bars) {
        const meth = METH.filter(m => fr.bars.includes(m[0])), F = meth.map(([m]) => N.sentenceProb(M, T, m, o).factors), n = F[0].length, gw = 900 / n, bw = (gw - 16) / meth.length;
        const Y = p => 340 - Math.max(0, (Math.log10(Math.max(p, 1e-6)) + 6) / 6) * 280;
        [1, 0.1, 0.01, 0.001, 1e-4, 1e-5].forEach(p => { plot.line(ctx, [[60, Y(p)], [960, Y(p)]], th.grid, 1); plot.label(ctx, p >= 0.001 ? String(p) : p.toExponential(0), 54, Y(p) + 4, { size: 10, align: 'right', color: th.faint }); });
        F[0].forEach((x, k) => { meth.forEach(([m, nm, c], q) => { const p = F[q][k].p, y = Y(p); ctx.save(); ctx.fillStyle = p ? VCS.rgba(c, 0.75) : 'transparent'; ctx.fillRect(68 + k * gw + q * bw, y, bw - 3, 340 - y); ctx.restore(); if (!p) plot.label(ctx, '0', 68 + k * gw + q * bw + bw / 2, 334, { size: 13, weight: 800, align: 'center', color: RED }); }); plot.label(ctx, `${x.w}|${x.h}`, 60 + k * gw + gw / 2, 362, { size: 11, mono: true, align: 'center', color: th.muted }); });
        meth.forEach(([m, nm, c], q) => plot.label(ctx, `■ ${nm}`, 80 + q * 150, 395, { size: 12, weight: 800, color: c }));
        head.innerHTML = `<span class="ht-pill">${fr.bars.length > 1 ? 'SMOOTHING' : 'ZEROS'}</span><span class="ht-pill b">log scale</span><span class="ht-pill g">d = k = ${o.d}</span>`;
      } else if (fr.pp) {
        const fin = fr.pp.filter(p => isFinite(p[2])), mx = Math.max(...fin.map(p => p[2]), 1);
        fr.pp.forEach(([n, c, v], k) => { const y = 70 + k * 75, inf = !isFinite(v), w = inf ? 760 : v / mx * 640; ctx.save(); ctx.fillStyle = VCS.rgba(inf ? RED : c, inf ? 0.2 : 0.75); ctx.fillRect(200, y, w, 44); ctx.restore(); plot.label(ctx, n, 185, y + 28, { size: 15, weight: 800, align: 'right', color: c }); plot.label(ctx, inf ? '∞ (a zero factor)' : v.toFixed(2), 210 + (inf ? 0 : w), y + 28, { size: 14, weight: 800, mono: true, color: inf ? RED : th.text }); });
        head.innerHTML = '<span class="ht-pill">PERPLEXITY</span><span class="ht-pill b">P^(−1/N)</span><span class="ht-pill g">lower is better</span>';
      }
      calc.textContent = fr.t;
    }
    const ta = kit.h('textarea', { rows: '3', 'aria-label': 'Training sentences, one per line', style: 'width:100%;font-family:var(--mono);font-size:13px' }); ta.value = train; ctrl.appendChild(ta);
    const lab = kit.h('label', { class: 'sim-field' }, 'test sentence '), inp = kit.h('input', { type: 'text', value: test, size: '30', 'aria-label': 'Test sentence', style: 'font-family:var(--mono)' }); lab.appendChild(inp); ctrl.appendChild(lab);
    let tm; const upd = () => { clearTimeout(tm); tm = setTimeout(() => { train = ta.value; test = inp.value; kit.setFrames(build(), true); }, 300); };
    ta.addEventListener('input', upd); inp.addEventListener('input', upd);
    kit.slider(ctrl, 'discount d / k', 0.05, 0.95, 0.05, d, v => { d = Math.round(v * 100) / 100; kit.setFrames(build(), true); }, v => (+v).toFixed(2));
    return { frames: build(), render };
  });
})();
