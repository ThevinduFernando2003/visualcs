/* VisualCS simulation — machine translation: SVO vs SOV word-order links, the Vauquois triangle, IBM Model 1 EM on German–English sentence pairs with link thickness = t(e | f) per iteration (slider: iterations), an attention heatmap from a decoder query over encoder states, greedy vs beam search over a toy next-word table (slider: beam width), and BLEU for an editable candidate against two references with clipped n-gram precisions and brevity penalty; from VCS.nlp */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('machine-translation', function (kit) {
    const N = VCS.nlp, plot = VCS.plot, D = N.DATA;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Machine translation');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', AMBER = '#d97706', RED = '#dc2626', PURPLE = '#7c3aed';
    let iters = 3, beamK = 2, cand = D.bleu.cand;
    const refs = D.bleu.refs.map(r => r.split(' ')), nx = s => D.beam[s.join(' ')];
    function build() {
      const f = [], I = N.ibm1(D.ibm, iters);
      f.push({ s: 0, order: true, t: 'English is SVO with prepositions; Sinhala is SOV with postpositions, so the verb moves to the end and “in” follows its noun.', x: 'Word-by-word translation keeps the source order and produces ungrammatical output.' });
      f.push({ s: 1, vq: true, t: 'Vauquois triangle: direct (bottom), transfer (analysis → transfer → generation), interlingua (top).', x: 'Deeper analysis means fewer, more general rules, but a harder analysis step.' });
      for (let k = 0; k <= iters; k++) f.push({ s: 2, I, k, t: `IBM Model 1, iteration ${k}: t(the|das) = ${I.hist[k].das.the.toFixed(3)}, t(house|Haus) = ${I.hist[k].Haus.house.toFixed(3)}, t(book|Buch) = ${I.hist[k].Buch.book.toFixed(3)}, t(a|ein) = ${I.hist[k].ein.a.toFixed(3)}`, x: k ? 'E-step: each English word shares one count among the foreign words in its sentence, in proportion to t. M-step: renormalise per foreign word.' : 'Start uniform: every English word is equally likely for every German word.' });
      const Q = [['the', [1, 0]], ['house', [0, 1]]], K = [[1, 0.2], [0.1, 1]], at = Q.map(([w, q]) => [w, N.attend(q, K)]);
      f.push({ s: 3, at, t: at.map(([w, a]) => `producing “${w}”: α(das) = ${a.a[0].toFixed(3)}, α(Haus) = ${a.a[1].toFixed(3)}`).join(' · '), x: 'Attention scores = decoder state · encoder state, softmaxed; the context vector is the weighted sum.' });
      const g = N.beamSearch(nx, 1, 5), b = N.beamSearch(nx, beamK, 5);
      b.steps.forEach((st, k) => f.push({ s: 4, b, g, k, t: `Step ${k + 1}, beam ${beamK}: keep ${st.keep.map(x => `“${x}”`).join(', ')}`, x: 'Every kept hypothesis is extended by every next word; the k best by log probability survive.' }));
      f.push({ s: 4, b, g, k: b.steps.length - 1, fin: true, t: `Greedy: “${g.best.seq.join(' ')}” p = ${Math.exp(g.best.lp).toFixed(4)} · beam ${beamK}: “${b.best.seq.join(' ')}” p = ${Math.exp(b.best.lp).toFixed(4)}`, x: 'Greedy picks “I have” because “have” is the best second word, then is stuck with “hunger”.' });
      const cw = N.tokens(cand);
      if (!cw.length) { f.push({ s: 5, empty: true, t: 'Type a candidate translation.', x: '', end: true }); return f; }
      const B = N.bleu(cw, refs, 4), B2 = N.bleu(cw, refs, 2);
      f.push({ s: 5, B, B2, cw, t: `${B.prec.map(p => `p${p.n} = ${p.clip}/${p.tot}`).join(', ')} · c = ${B.c}, r = ${B.r}, BP = ${B.bp.toFixed(3)} · BLEU-2 = ${B2.score.toFixed(3)}, BLEU-4 = ${B.score.toFixed(3)}`, x: 'Clipping: an n-gram counts at most as often as it appears in any one reference. BP punishes candidates shorter than the closest reference.', end: true });
      return f;
    }
    function words(ctx, ws, x0, y, gap, opt) { const xs = []; let x = x0; ws.forEach(w => { const wd = Math.max(70, w.length * 11 + 24); xs.push(x + wd / 2); plot.label(ctx, w, x + wd / 2, y, Object.assign({ size: 16, weight: 800, align: 'center', mono: true }, opt)); x += wd + gap; }); return xs; }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.order) {
        const en = ['I', 'eat', 'rice', 'in', 'the', 'house'], si = ['mama', 'gedara', 'æthulē', 'bath', 'kanavā'], gl = ['I', 'house', 'in', 'rice', 'eat'];
        const xe = words(ctx, en, 120, 110, 26, { color: BLUE }), xs = words(ctx, si, 120, 290, 40, { color: GREEN });
        words(ctx, gl, 120, 320, 40, { size: 12, weight: 600, color: th.muted });
        [[0, 0], [1, 4], [2, 3], [3, 2], [5, 1]].forEach(([a, b]) => plot.line(ctx, [[xe[a], 124], [xs[b], 272]], VCS.rgba(PURPLE, 0.7), 2.5));
        plot.label(ctx, 'English (SVO, prepositions)', 60, 60, { size: 14, weight: 800, color: BLUE }); plot.label(ctx, 'Sinhala (SOV, postpositions) with gloss', 60, 370, { size: 14, weight: 800, color: GREEN });
        head.innerHTML = '<span class="ht-pill">DIVERGENCE</span><span class="ht-pill b">SVO vs SOV</span><span class="ht-pill g">crossing links</span>';
      } else if (fr.vq) {
        const P = { s: [120, 380], t: [880, 380], top: [500, 60] };
        plot.line(ctx, [P.s, P.top, P.t], th.muted, 2);
        [[0.25, 'direct', RED], [0.55, 'transfer', AMBER], [0.92, 'interlingua', PURPLE]].forEach(([h, n, c]) => { const y = 380 - h * 320, dx = (380 - y) * (380 / 320); plot.arrow(ctx, 120 + dx, y, 880 - dx, y, c, { w: 3, label: n }); });
        plot.label(ctx, 'source text', 120, 405, { size: 15, weight: 800, align: 'center', color: BLUE }); plot.label(ctx, 'target text', 880, 405, { size: 15, weight: 800, align: 'center', color: GREEN });
        plot.label(ctx, 'analysis ↑', 230, 200, { size: 14, weight: 800, color: th.muted }); plot.label(ctx, '↓ generation', 700, 200, { size: 14, weight: 800, color: th.muted });
        head.innerHTML = '<span class="ht-pill">VAUQUOIS</span><span class="ht-pill b">depth of analysis</span><span class="ht-pill g">3 approaches</span>';
      } else if (fr.I) {
        const t = fr.I.hist[fr.k];
        D.ibm.forEach(([fs, es], p) => {
          const x0 = 40 + p * 320, xf = words(ctx, fs, x0, 70, 20, { color: AMBER }), xe = words(ctx, es, x0, 230, 20, { color: BLUE });
          es.forEach((e, j) => fs.forEach((g, q) => { const v = t[g][e]; plot.line(ctx, [[xf[q], 84], [xe[j], 214]], VCS.rgba(PURPLE, 0.15 + 0.85 * v), 1 + 9 * v); plot.label(ctx, v.toFixed(2), (xf[q] + xe[j]) / 2 + (q === j ? -16 : 16), 150, { size: 11, weight: 800, mono: true, align: 'center', bg: th.bg }); }));
        });
        const F = fr.I.F, E = fr.I.E, rows = [['t(e|f)', ...E], ...F.map(g => [g, ...E.map(e => t[g][e].toFixed(3))])];
        plot.table(ctx, 200, 270, rows, { colW: [120, 120, 120, 120, 120], rowH: 30, head: true, size: 13, fill: (r, c) => (r && c && +rows[r][c] > 0.4 ? VCS.rgba(GREEN, 0.25) : null) });
        head.innerHTML = `<span class="ht-pill">IBM MODEL 1</span><span class="ht-pill b">EM iteration ${fr.k}</span><span class="ht-pill g">link width = t(e|f)</span>`;
      } else if (fr.at) {
        const src = ['das', 'Haus'];
        src.forEach((w, q) => plot.label(ctx, w, 380 + q * 200, 60, { size: 18, weight: 800, align: 'center', mono: true, color: AMBER }));
        fr.at.forEach(([w, a], r) => { plot.label(ctx, w, 260, 140 + r * 130, { size: 18, weight: 800, align: 'right', mono: true, color: BLUE }); a.a.forEach((v, q) => { ctx.save(); ctx.fillStyle = VCS.rgba(PURPLE, 0.1 + 0.85 * v); ctx.fillRect(290 + q * 200, 90 + r * 130, 180, 110); ctx.restore(); plot.label(ctx, v.toFixed(3), 380 + q * 200, 150 + r * 130, { size: 18, weight: 800, mono: true, align: 'center', color: v > 0.5 ? '#fff' : th.text }); }); });
        plot.label(ctx, 'rows: target word being generated · columns: source words · darker = more attention', 500, 380, { size: 13, align: 'center', color: th.muted });
        head.innerHTML = '<span class="ht-pill">ATTENTION</span><span class="ht-pill b">softmax(s·h)</span><span class="ht-pill g">soft alignment</span>';
      } else if (fr.b) {
        const steps = fr.b.steps.slice(0, fr.k + 1), colW = 960 / Math.max(4, fr.b.steps.length);
        const gp = new Set(fr.g.steps.map(s => s.keep[0]));
        steps.forEach((st, c) => {
          const cands = st.cand.slice(0, 7); plot.label(ctx, `step ${c + 1}`, 20 + c * colW, 26, { size: 13, weight: 800, color: th.muted });
          cands.forEach((h, r) => { const sq = h.seq.join(' '), kept = st.keep.includes(sq), y = 56 + r * 48, last = h.seq[h.seq.length - 1];
            plot.label(ctx, `${last}  ${Math.exp(h.lp).toFixed(3)}`, 20 + c * colW, y, { size: 13, weight: kept ? 800 : 500, mono: true, color: kept ? GREEN : th.muted, bg: kept ? VCS.rgba(GREEN, 0.15) : gp.has(sq) ? VCS.rgba(RED, 0.12) : null });
            plot.label(ctx, sq, 20 + c * colW, y + 18, { size: 10, mono: true, color: th.muted }); });
        });
        if (fr.fin) { plot.label(ctx, `greedy → ${fr.g.best.seq.join(' ')} (${Math.exp(fr.g.best.lp).toFixed(4)})`, 20, 400, { size: 15, weight: 800, color: RED }); plot.label(ctx, `beam ${beamK} → ${fr.b.best.seq.join(' ')} (${Math.exp(fr.b.best.lp).toFixed(4)})`, 520, 400, { size: 15, weight: 800, color: GREEN }); }
        head.innerHTML = `<span class="ht-pill">BEAM SEARCH</span><span class="ht-pill b">k = ${beamK}</span><span class="ht-pill g">green = kept · red = greedy path</span>`;
      } else if (fr.B) {
        plot.label(ctx, `candidate: ${fr.cw.join(' ')}`, 40, 36, { size: 15, weight: 800, mono: true, color: PURPLE });
        refs.forEach((r, k) => plot.label(ctx, `reference ${k + 1}: ${r.join(' ')}`, 40, 64 + k * 24, { size: 13, mono: true, color: th.muted }));
        fr.B.prec.forEach((p, k) => { const h = p.p * 200, x = 120 + k * 140; ctx.save(); ctx.fillStyle = VCS.rgba(BLUE, 0.75); ctx.fillRect(x, 340 - h, 90, h); ctx.restore(); plot.label(ctx, `${p.clip}/${p.tot}`, x + 45, 330 - h, { size: 14, weight: 800, align: 'center', mono: true }); plot.label(ctx, `p${p.n}`, x + 45, 362, { size: 15, weight: 800, align: 'center' }); });
        plot.label(ctx, `c = ${fr.B.c}, r = ${fr.B.r}`, 720, 170, { size: 16, weight: 800, mono: true }); plot.label(ctx, `BP = ${fr.B.bp.toFixed(3)}`, 720, 205, { size: 16, weight: 800, mono: true, color: AMBER });
        plot.label(ctx, `BLEU-2 = ${fr.B2.score.toFixed(3)}`, 720, 250, { size: 18, weight: 800, mono: true, color: GREEN }); plot.label(ctx, `BLEU-4 = ${fr.B.score.toFixed(3)}`, 720, 285, { size: 18, weight: 800, mono: true, color: GREEN });
        head.innerHTML = `<span class="ht-pill">BLEU</span><span class="ht-pill b">clipped precision</span><span class="ht-pill g">BP ${fr.B.bp.toFixed(2)}</span>`;
      } else if (fr.empty) { plot.label(ctx, 'Type a candidate', 500, 200, { size: 18, align: 'center', color: th.muted }); head.innerHTML = '<span class="ht-pill">BLEU</span>'; }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'EM iterations', 1, 8, 1, iters, v => { iters = +v; kit.setFrames(build(), true); });
    kit.slider(ctrl, 'beam width', 1, 3, 1, beamK, v => { beamK = +v; kit.setFrames(build(), true); });
    const lab = kit.h('label', { class: 'sim-field' }, 'candidate '), inp = kit.h('input', { type: 'text', value: cand, size: '30', 'aria-label': 'Candidate translation', style: 'font-family:var(--mono)' }); lab.appendChild(inp); ctrl.appendChild(lab);
    let tm; inp.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(() => { cand = inp.value; kit.setFrames(build(), true); }, 300); });
    return { frames: build(), render };
  });
})();
