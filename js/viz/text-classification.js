/* VisualCS simulation — naive Bayes text classification: editable labelled training documents and a test document, word counts per class, add-α likelihoods of each test word (slider: α), prior × likelihood scores in log space and the decision, multinomial vs binary NB with optional negation marking, then a 3-class confusion matrix with per-class precision / recall / F1 and macro vs micro averages; from VCS.nlp */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('text-classification', function (kit) {
    const N = VCS.nlp, plot = VCS.plot, D = N.DATA;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Naive Bayes and evaluation');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', AMBER = '#d97706', RED = '#dc2626', PURPLE = '#7c3aed';
    const CC = [RED, GREEN, BLUE, AMBER, PURPLE];
    let train = D.sentiment.docs.map(d => `${d.c}: ${d.text}`).join('\n'), test = D.sentiment.test, alpha = 1, negOn = false;
    const neg = VCS.nlpNegate || (t => t);
    function parse() { return train.split(/\n+/).map(l => { const m = l.match(/^\s*([^:\t]+)[:\t]\s*(.+)$/); return m ? { c: m[1].trim(), text: negOn ? neg(m[2]) : m[2] } : null; }).filter(Boolean); }
    function build() {
      const docs = parse(), f = [], tt = negOn ? neg(test) : test;
      if (docs.length < 2 || new Set(docs.map(d => d.c)).size < 2) { f.push({ s: 0, empty: true, t: 'Enter at least two labelled lines in two classes, e.g. “pos: great film”.', x: '', end: true }); return f; }
      const nb = N.naiveBayes(docs, tt, { alpha }), bin = N.naiveBayes(docs, tt, { alpha, binary: true });
      f.push({ s: 0, docs, nb, t: `${docs.length} documents, ${nb.classes.length} classes, |V| = ${nb.V}; priors ${nb.rows.map(r => `P(${r.c}) = ${r.prior.toFixed(2)}`).join(', ')}`, x: 'The prior is the fraction of training documents in each class.' });
      f.push({ s: 0, docs, nb, counts: true, t: `Tokens per class: ${nb.rows.map(r => `${r.c} ${r.tokens}`).join(', ')}. Test words ${nb.dropped.length ? `(dropped as unknown: ${nb.dropped.join(', ')})` : '(all known)'}`, x: 'Each class is a bag of words; order is ignored.' });
      f.push({ s: 1, nb, lik: true, t: nb.rows.map(r => `${r.c}: ${r.lik.map(x => `P(${x.w}|${r.c}) = ${x.p.toFixed(3)}`).join(' ')}`).join(' · '), x: `Add-α smoothing: (count + ${alpha}) / (tokens in class + ${alpha}·|V|).` });
      f.push({ s: 2, nb, sc: true, t: `Scores: ${nb.rows.map(r => `${r.c} ${r.score.toExponential(2)} (log ${r.log.toFixed(2)})`).join(' · ')} → ${nb.best}`, x: 'Multiply prior by likelihoods, or add logs to avoid underflow.' });
      f.push({ s: 3, nb, bin, cmp: true, t: `Multinomial → ${nb.best}; binary NB → ${bin.best}${negOn ? ' (with NOT_ negation marking)' : ''}`, x: 'Binary NB counts each word at most once per document; negation marking turns “not fun” into “not NOT_fun”.' });
      const cf = D.confusion, pr = N.prf(cf.C, cf.labels);
      f.push({ s: 4, pr, cf, cm: true, t: pr.per.map(x => `${x.label}: P ${x.p.toFixed(2)} R ${x.r.toFixed(2)} F1 ${x.f1.toFixed(2)}`).join(' · '), x: 'Rows are the system’s output, columns the gold labels; the diagonal is correct.' });
      f.push({ s: 5, pr, avg: true, t: `Macro P ${pr.macroP.toFixed(2)}, R ${pr.macroR.toFixed(2)} · micro P ${pr.microP.toFixed(2)}, R ${pr.microR.toFixed(2)} · accuracy ${pr.accuracy.toFixed(2)}`, x: 'Macro treats classes equally; micro pools all decisions, so the big spam class dominates.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.empty) { plot.label(ctx, 'Need labelled data', 500, 200, { size: 18, align: 'center', color: th.muted }); head.innerHTML = '<span class="ht-pill">NB</span>'; calc.textContent = fr.t; return; }
      if (fr.docs && !fr.counts) {
        const cls = fr.nb.classes; fr.docs.slice(0, 11).forEach((d, k) => { const c = CC[cls.indexOf(d.c) % CC.length]; plot.label(ctx, d.c, 60, 40 + k * 34, { size: 14, weight: 800, color: c, bg: VCS.rgba(c, 0.15) }); plot.label(ctx, d.text, 130, 40 + k * 34, { size: 14, mono: true }); });
        plot.label(ctx, `test: “${test}”`, 60, 410, { size: 15, weight: 800, mono: true, color: PURPLE });
        head.innerHTML = `<span class="ht-pill">TRAINING</span><span class="ht-pill b">${fr.docs.length} docs</span><span class="ht-pill g">|V| = ${fr.nb.V}</span>`;
      } else if (fr.counts) {
        const cls = fr.nb.classes, cnt = {}; cls.forEach(c => { cnt[c] = {}; }); fr.docs.forEach(d => N.tokens(d.text).forEach(w => { cnt[d.c][w] = (cnt[d.c][w] || 0) + 1; }));
        const tw = new Set(N.tokens(negOn ? neg(test) : test)); cls.forEach((c, q) => { const words = Object.entries(cnt[c]).sort((a, b) => b[1] - a[1]); plot.label(ctx, `${c} (${fr.nb.rows[q].tokens} tokens)`, 40 + q * 480, 36, { size: 15, weight: 800, color: CC[q % CC.length] }); words.slice(0, 26).forEach(([w, n], k) => plot.label(ctx, `${w} ${n}`, 40 + q * 480 + (k % 2) * 220, 70 + Math.floor(k / 2) * 26, { size: 13, mono: true, weight: tw.has(w) ? 800 : 600, color: tw.has(w) ? PURPLE : th.text, bg: tw.has(w) ? VCS.rgba(PURPLE, 0.15) : null })); });
        head.innerHTML = '<span class="ht-pill">BAG OF WORDS</span><span class="ht-pill b">counts per class</span><span class="ht-pill g">test words highlighted</span>';
      } else if (fr.lik) {
        const R = fr.nb.rows, words = R[0].lik.map(x => x.w), gw = Math.min(200, 860 / Math.max(1, words.length)), bw = (gw - 20) / R.length, mx = Math.max(...R.flatMap(r => r.lik.map(x => x.p)), 1e-9);
        words.forEach((w, k) => { R.forEach((r, q) => { const p = r.lik[k].p, h = p / mx * 280; ctx.save(); ctx.fillStyle = VCS.rgba(CC[q % CC.length], 0.75); ctx.fillRect(80 + k * gw + q * bw, 340 - h, bw - 4, h); ctx.restore(); plot.label(ctx, p.toFixed(3), 80 + k * gw + q * bw + (bw - 4) / 2, 334 - h, { size: 11, weight: 800, align: 'center' }); }); plot.label(ctx, w, 80 + k * gw + (gw - 20) / 2, 364, { size: 14, weight: 800, mono: true, align: 'center', color: PURPLE }); });
        R.forEach((r, q) => plot.label(ctx, `■ P(w | ${r.c})`, 80 + q * 160, 30, { size: 13, weight: 800, color: CC[q % CC.length] }));
        head.innerHTML = `<span class="ht-pill">LIKELIHOODS</span><span class="ht-pill b">add-α, α = ${alpha}</span><span class="ht-pill g">${words.length} test words</span>`;
      } else if (fr.sc) {
        const R = fr.nb.rows; R.forEach((r, q) => { const y = 60 + q * 120, c = CC[q % CC.length], win = r.c === fr.nb.best; plot.label(ctx, r.c, 60, y + 30, { size: 20, weight: 800, color: c }); plot.label(ctx, `${r.prior.toFixed(2)} × ${r.lik.map(x => x.p.toFixed(3)).join(' × ')} = ${r.score.toExponential(3)}`, 130, y + 20, { size: 15, mono: true, weight: win ? 800 : 600 }); plot.label(ctx, `log: ${Math.log(r.prior).toFixed(2)} ${r.lik.map(x => `+ ${Math.log(x.p).toFixed(2)}`).join(' ')} = ${r.log.toFixed(2)}`, 130, y + 50, { size: 13, mono: true, color: th.muted }); if (win) plot.label(ctx, '✓ chosen', 940, y + 30, { size: 16, weight: 800, align: 'right', color: GREEN }); });
        head.innerHTML = `<span class="ht-pill">DECISION</span><span class="ht-pill b">argmax</span><span class="ht-pill g">${fr.nb.best}</span>`;
      } else if (fr.cmp) {
        [['multinomial', fr.nb], ['binary', fr.bin]].forEach(([n, r], q) => { const y = 60 + q * 170; plot.label(ctx, `${n} NB → ${r.best}`, 60, y, { size: 16, weight: 800, color: q ? AMBER : BLUE }); r.rows.forEach((x, k) => { const w = x.post * 640; ctx.save(); ctx.fillStyle = VCS.rgba(CC[k % CC.length], 0.75); ctx.fillRect(160, y + 24 + k * 46, w, 34); ctx.restore(); plot.label(ctx, x.c, 150, y + 47 + k * 46, { size: 14, weight: 800, align: 'right', color: CC[k % CC.length] }); plot.label(ctx, `${(100 * x.post).toFixed(1)}%`, 170 + w, y + 47 + k * 46, { size: 13, weight: 800, mono: true }); }); });
        head.innerHTML = `<span class="ht-pill">VARIANTS</span><span class="ht-pill b">binary NB</span><span class="ht-pill g">negation ${negOn ? 'on' : 'off'}</span>`;
      } else if (fr.cm) {
        const L = fr.cf.labels, rows = [['system \\ gold', ...L, 'precision'], ...L.map((l, a) => [l, ...fr.cf.C[a].map(String), fr.pr.per[a].p.toFixed(2)]), ['recall', ...fr.pr.per.map(x => x.r.toFixed(2)), '']];
        plot.table(ctx, 120, 60, rows, { colW: [160, 150, 150, 150, 150], rowH: 56, head: true, size: 15, fill: (r, c) => (r >= 1 && r <= 3 && c === r ? VCS.rgba(GREEN, 0.3) : r >= 1 && r <= 3 && c >= 1 && c <= 3 ? VCS.rgba(RED, 0.06) : null) });
        head.innerHTML = '<span class="ht-pill">CONFUSION MATRIX</span><span class="ht-pill b">3 classes</span><span class="ht-pill g">diagonal = correct</span>';
      } else if (fr.avg) {
        const per = fr.pr.per; per.forEach((x, k) => { const y = 50 + k * 64; plot.label(ctx, x.label, 150, y + 26, { size: 15, weight: 800, align: 'right', color: CC[k + 2] || BLUE }); ctx.save(); ctx.fillStyle = VCS.rgba(BLUE, 0.7); ctx.fillRect(170, y + 6, x.p * 600, 22); ctx.fillStyle = VCS.rgba(AMBER, 0.7); ctx.fillRect(170, y + 30, x.r * 600, 22); ctx.restore(); plot.label(ctx, `P ${x.p.toFixed(2)}`, 178 + x.p * 600, y + 22, { size: 12, weight: 800, mono: true }); plot.label(ctx, `R ${x.r.toFixed(2)}`, 178 + x.r * 600, y + 46, { size: 12, weight: 800, mono: true }); });
        [['macro', fr.pr.macroP, fr.pr.macroR, PURPLE], ['micro', fr.pr.microP, fr.pr.microR, GREEN]].forEach(([n, p, r, c], q) => plot.label(ctx, `${n}: P ${p.toFixed(2)} · R ${r.toFixed(2)}`, 170 + q * 340, 300, { size: 17, weight: 800, mono: true, color: c }));
        plot.label(ctx, 'macro = mean of the three bars; micro = ΣTP / (ΣTP + ΣFP) over all decisions', 170, 340, { size: 12, color: th.muted });
        head.innerHTML = '<span class="ht-pill">AVERAGING</span><span class="ht-pill b">macro 0.60</span><span class="ht-pill g">micro 0.73</span>';
      }
      calc.textContent = fr.t;
    }
    const ta = kit.h('textarea', { rows: '4', 'aria-label': 'Training documents, label: text per line', style: 'width:100%;font-family:var(--mono);font-size:13px' }); ta.value = train; ctrl.appendChild(ta);
    const lab = kit.h('label', { class: 'sim-field' }, 'test document '), inp = kit.h('input', { type: 'text', value: test, size: '32', 'aria-label': 'Test document', style: 'font-family:var(--mono)' }); lab.appendChild(inp); ctrl.appendChild(lab);
    const nl = kit.h('label', { class: 'sim-field' }), cb = kit.h('input', { type: 'checkbox', 'aria-label': 'Negation marking' }); nl.appendChild(cb); nl.appendChild(document.createTextNode(' NOT_ negation marking')); ctrl.appendChild(nl);
    let tm; const upd = () => { clearTimeout(tm); tm = setTimeout(() => { train = ta.value; test = inp.value; kit.setFrames(build(), true); }, 300); };
    ta.addEventListener('input', upd); inp.addEventListener('input', upd); cb.addEventListener('change', () => { negOn = cb.checked; kit.setFrames(build(), true); });
    kit.slider(ctrl, 'smoothing α', 0.1, 2, 0.1, alpha, v => { alpha = Math.round(v * 10) / 10; kit.setFrames(build(), true); }, v => (+v).toFixed(1));
    return { frames: build(), render };
  });
})();
