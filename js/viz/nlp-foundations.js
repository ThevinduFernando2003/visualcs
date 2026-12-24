/* VisualCS simulation — NLP foundations: the levels of linguistic representation, ambiguity at each level (two readings side by side), words split into morphemes, then a pasted text tokenised and counted (frequency bars), Zipf's law on log–log axes with a fitted line, frequency of frequencies and Heaps' vocabulary growth; from VCS.nlp */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('nlp-foundations', function (kit) {
    const N = VCS.nlp, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Language levels, ambiguity and word statistics');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', PURPLE = '#7c3aed', GREEN = '#16a34a', AMBER = '#d97706', RED = '#dc2626', SLATE = '#94a3b8';
    let text = N.DATA.zipfText;
    const LEVELS = [['Phonology', 'sounds → phonemes', '/aɪ sɔː hɜː dʌk/', BLUE], ['Morphology', 'words → morphemes', 'saw = see + PAST', BLUE], ['Lexical', 'POS and senses', 'duck: noun or verb?', PURPLE], ['Syntax', 'structure', '[I [saw [her duck]]] or [I [saw [her] [duck]]]', PURPLE], ['Semantics', 'meaning', 'see(I, bird) or see(I, lower-head(her))', GREEN], ['Pragmatics', 'intent in context', 'a warning? a story?', AMBER], ['Discourse', 'across sentences', '“She laughed.” → she = her', AMBER]];
    const AMB = [
      ['Acoustic', 'It is easy to recognise speech', 'It is easy to wreck a nice beach', 'same sounds, different words'],
      ['Lexical', 'I went to the bank to deposit money', 'I went to the bank to catch fish', 'bank: institution or river side'],
      ['Syntactic (attachment)', 'I saw [the man with the telescope]', 'I [saw the man] [with the telescope]', 'who holds the telescope?'],
      ['Anaphoric', 'Students liked the presentations', 'Lecturers liked the students', '“They liked them.”']
    ];
    const MORPH = [[['un', 'b'], ['kind', 'f'], ['ness', 'b']], [['un', 'b'], ['faith', 'f'], ['ful', 'b'], ['ness', 'b']], [['walk', 'f'], ['ed', 'b']], [['cat', 'f'], ['s', 'b']], [['uygar', 'f'], ['laş', 'b'], ['tır', 'b'], ['ama', 'b'], ['dık', 'b'], ['lar', 'b'], ['ımız', 'b'], ['dan', 'b'], ['mış', 'b'], ['sınız', 'b'], ['casına', 'b']]];
    function build() {
      const toks = N.tokens(text), fr = N.freq(toks), ff = N.freqOfFreq(fr), z = fr.length > 1 ? N.zipfFit(fr) : { s: 0, C: 1 }, hp = N.heaps(toks), f = [];
      const st = { toks, fr, ff, z, hp };
      f.push({ s: 0, lv: true, t: 'Analysis climbs from sounds to discourse; generation comes back down. “I saw her duck” is ambiguous at several levels at once.', x: 'Each level has its own units and its own ambiguities.' });
      AMB.forEach((a, k) => f.push({ s: 1, amb: a, t: `${a[0]} ambiguity: ${a[3]}`, x: k === AMB.length - 1 ? 'People resolve these with context and world knowledge; programs need structure and statistics.' : 'Two readings of one input.' }));
      f.push({ s: 2, morph: true, t: 'Free morphemes (blue) stand alone; bound morphemes (amber) must attach. Turkish packs a whole clause into one word.', x: '“uygarlaştıramadıklarımızdanmışsınızcasına”: as if you are among those whom we could not civilise.' });
      if (!toks.length) { f.push({ s: 3, empty: true, t: 'Type some text below to count its words.', x: '', end: true }); return f; }
      f.push({ s: 3, ...st, bars: true, t: `${toks.length} tokens, ${fr.length} types (type–token ratio ${(fr.length / toks.length).toFixed(3)}). Top word “${fr[0].w}” = ${fr[0].f}.`, x: 'A token is one occurrence; a type is a distinct word.' });
      f.push({ s: 4, ...st, zipf: true, t: `Zipf fit: log f = log ${z.C.toFixed(2)} − ${z.s.toFixed(3)}·log r. f × r for the top 4: ${fr.slice(0, 4).map(x => x.f * x.rank).join(', ')}`, x: 'On log–log axes rank and frequency fall on a line of slope about −1.' });
      const hap = (ff.find(x => x[0] === 1) || [0, 0])[1];
      f.push({ s: 5, ...st, fof: true, t: `Frequency of frequencies: N₁ = ${hap} hapaxes (${(100 * hap / fr.length).toFixed(0)}% of types). Vocabulary grows to ${fr.length} types after ${toks.length} tokens.`, x: 'Most types are rare, and new ones keep arriving: Heaps’ law V ≈ K·N^β.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.lv) {
        LEVELS.forEach(([n, d, ex, c], k) => { const y = 360 - k * 50; ctx.save(); ctx.fillStyle = VCS.rgba(c, 0.13); ctx.strokeStyle = c; ctx.lineWidth = 1.5; ctx.fillRect(40, y - 30, 920, 42); ctx.strokeRect(40, y - 30, 920, 42); ctx.restore(); plot.label(ctx, n, 60, y - 4, { size: 14, weight: 800, color: c }); plot.label(ctx, d, 210, y - 4, { size: 12, color: th.muted }); plot.label(ctx, ex, 420, y - 4, { size: 13, mono: true, color: th.text }); });
        plot.arrow(ctx, 20, 370, 20, 40, GREEN, { w: 2 }); plot.label(ctx, 'analysis', 10, 30, { size: 11, color: GREEN });
        head.innerHTML = '<span class="ht-pill">LEVELS</span><span class="ht-pill b">NLU ↑</span><span class="ht-pill g">NLG ↓</span>';
      } else if (fr.amb) {
        const [kind, r1, r2, note] = fr.amb;
        plot.label(ctx, kind, 500, 60, { size: 20, weight: 800, align: 'center', color: PURPLE });
        [[r1, BLUE, 120], [r2, AMBER, 230]].forEach(([r, c, y], k) => { ctx.save(); ctx.fillStyle = VCS.rgba(c, 0.12); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.fillRect(100, y, 800, 70); ctx.strokeRect(100, y, 800, 70); ctx.restore(); plot.label(ctx, `reading ${k + 1}`, 120, y + 24, { size: 11, color: th.muted }); plot.label(ctx, r, 500, y + 48, { size: 17, weight: 700, align: 'center', color: th.text }); });
        plot.label(ctx, note, 500, 350, { size: 14, align: 'center', color: th.muted });
        head.innerHTML = `<span class="ht-pill">AMBIGUITY</span><span class="ht-pill b">${kind}</span><span class="ht-pill g">2 readings</span>`;
      } else if (fr.morph) {
        MORPH.forEach((w, r) => { let x = 60; const y = 40 + r * 70; ctx.font = '700 16px monospace'; w.forEach(([m, k]) => { const c = k === 'f' ? BLUE : AMBER, wd = Math.max(34, ctx.measureText(m).width + 18); ctx.save(); ctx.fillStyle = VCS.rgba(c, 0.18); ctx.strokeStyle = c; ctx.lineWidth = 1.5; ctx.fillRect(x, y, wd, 40); ctx.strokeRect(x, y, wd, 40); ctx.restore(); plot.label(ctx, m, x + wd / 2, y + 26, { size: 15, weight: 800, mono: true, align: 'center', color: th.text }); x += wd + 4; }); plot.label(ctx, `${w.length} morphemes`, 960, y + 26, { size: 12, align: 'right', color: th.muted }); });
        head.innerHTML = '<span class="ht-pill">MORPHOLOGY</span><span class="ht-pill b">free</span><span class="ht-pill g">bound</span>';
      } else if (fr.empty) {
        plot.label(ctx, 'No tokens yet', 500, 200, { size: 18, align: 'center', color: th.muted });
        head.innerHTML = '<span class="ht-pill">TOKENS</span>';
      } else if (fr.bars) {
        const top = fr.fr.slice(0, 16), mx = top[0].f, bw = 880 / top.length;
        top.forEach((x, k) => { const h = x.f / mx * 280; ctx.save(); ctx.fillStyle = VCS.rgba(k < 3 ? BLUE : PURPLE, 0.7); ctx.fillRect(70 + k * bw + 4, 330 - h, bw - 8, h); ctx.restore(); plot.label(ctx, String(x.f), 70 + k * bw + bw / 2, 324 - h, { size: 11, weight: 800, align: 'center' }); plot.label(ctx, x.w.length > 8 ? x.w.slice(0, 7) + '…' : x.w, 70 + k * bw + bw / 2, 350, { size: 11, align: 'center', mono: true, color: th.muted }); plot.label(ctx, `r${x.rank}`, 70 + k * bw + bw / 2, 366, { size: 10, align: 'center', color: th.faint }); });
        head.innerHTML = `<span class="ht-pill">FREQUENCIES</span><span class="ht-pill b">${fr.toks.length} tokens</span><span class="ht-pill g">${fr.fr.length} types</span>`;
      } else if (fr.zipf) {
        const mr = Math.log10(fr.fr.length) || 1, mf = Math.log10(fr.fr[0].f) || 1;
        const A = plot.axes(ctx, { x: 90, y: 30, w: 860, h: 300 }, [0, Math.max(0.5, mr)], [0, Math.max(0.5, mf * 1.1)], { xlabel: 'log₁₀ rank', ylabel: 'log₁₀ frequency' });
        fr.fr.forEach(x => plot.point(ctx, A.X(Math.log10(x.rank)), A.Y(Math.log10(x.f)), 'circle', BLUE, 4));
        const lc = Math.log10(fr.z.C); plot.line(ctx, [[A.X(0), A.Y(lc)], [A.X(Math.max(0.5, mr)), A.Y(lc - fr.z.s * Math.max(0.5, mr))]], RED, 2.5, [6, 4]);
        plot.label(ctx, `slope −${fr.z.s.toFixed(2)}`, 800, 60, { size: 14, weight: 800, color: RED });
        head.innerHTML = `<span class="ht-pill">ZIPF</span><span class="ht-pill b">f ≈ C / r^s</span><span class="ht-pill g">s = ${fr.z.s.toFixed(2)}</span>`;
      } else if (fr.fof) {
        const ff = fr.ff.slice(0, 10), mx = Math.max(...ff.map(x => x[1])), bw = 380 / ff.length;
        plot.label(ctx, 'frequency of frequencies N_c', 60, 30, { size: 13, weight: 800, color: AMBER });
        ff.forEach(([c, n], k) => { const h = n / mx * 260; ctx.save(); ctx.fillStyle = VCS.rgba(AMBER, 0.75); ctx.fillRect(60 + k * bw + 3, 320 - h, bw - 6, h); ctx.restore(); plot.label(ctx, String(n), 60 + k * bw + bw / 2, 314 - h, { size: 11, weight: 800, align: 'center' }); plot.label(ctx, `c=${c}`, 60 + k * bw + bw / 2, 340, { size: 11, align: 'center', color: th.muted }); });
        const A = plot.axes(ctx, { x: 540, y: 40, w: 420, h: 280 }, [0, fr.toks.length], [0, fr.fr.length], { xlabel: 'tokens N', ylabel: 'types V', xticks: 4, yticks: 4 });
        plot.line(ctx, fr.hp.map((v, k) => [A.X(k + 1), A.Y(v)]), GREEN, 2.5);
        plot.label(ctx, 'Heaps: V(N)', 560, 30, { size: 13, weight: 800, color: GREEN });
        head.innerHTML = `<span class="ht-pill">SPARSITY</span><span class="ht-pill b">N₁ = ${(fr.ff.find(x => x[0] === 1) || [0, 0])[1]}</span><span class="ht-pill g">V = ${fr.fr.length}</span>`;
      }
      calc.textContent = fr.t;
    }
    const ta = kit.h('textarea', { rows: '3', 'aria-label': 'Text to count', style: 'width:100%;font-family:var(--mono);font-size:13px' }); ta.value = text; ctrl.appendChild(ta);
    let tm; ta.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(() => { text = ta.value; kit.setFrames(build(), true); }, 300); });
    return { frames: build(), render };
  });
})();
