/* VisualCS simulation — word sense disambiguation: the senses (glosses) of “pen” or “bank”, simplified Lesk sense by sense with overlapping words highlighted, scores with and without stop words, original Lesk as a sense-pair matrix for “pine cone”, naive Bayes on sense-tagged “bass” sentences, and Yarowsky bootstrapping from two seed collocations; context sentence editable; from VCS.nlp */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('word-sense-disambiguation', function (kit) {
    const N = VCS.nlp, plot = VCS.plot, D = N.DATA;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Lesk overlaps, naive Bayes and bootstrapping');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', AMBER = '#d97706', RED = '#dc2626', PURPLE = '#7c3aed', SLATE = '#94a3b8';
    let ex = 'pen', context = D.pen.context;
    const BASS = VCS.nlpBass || [];
    const UNL = ['the bass were biting early so we went fishing', 'he tuned the bass before the concert', 'a bass took the bait near the boat', 'the drummer and the bass player rehearsed the song', 'grilled sea bass is on the menu tonight', 'she sings while he plays bass in the band'];
    function yarowsky() {
      const seeds = { fish: ['fishing', 'lake', 'bait', 'boat'], music: ['play', 'plays', 'band', 'song'] }, rounds = [], lab = {};
      for (let r = 0; r < 2; r++) {
        const now = []; UNL.forEach((s, i) => { if (lab[i]) return; const w = N.tokens(s); for (const [c, cs] of Object.entries(seeds)) if (w.some(x => cs.includes(x))) { lab[i] = c; now.push([i, c]); break; } });
        const learned = { fish: [], music: [] }; Object.entries(lab).forEach(([i, c]) => N.tokens(UNL[i]).filter(w => !N.STOP.has(w) && w !== 'bass').forEach(w => { const other = c === 'fish' ? 'music' : 'fish'; if (!seeds[c].includes(w) && !seeds[other].includes(w)) { seeds[c].push(w); learned[c].push(w); } }));
        rounds.push({ now, learned, lab: { ...lab } });
      }
      return rounds;
    }
    function build() {
      const S = ex === 'pen' ? D.pen : D.bank, f = [], ctx0 = context;
      const all = N.lesk(ctx0, S.senses, { target: S.target }), ns = N.lesk(ctx0, S.senses, { stop: true, target: S.target }), cw = new Set(N.tokens(ctx0));
      f.push({ s: 0, S, senses: true, t: `${S.senses.length} senses of “${S.target}”; context: “${ctx0}”`, x: 'Glosses (and examples) come from WordNet.' });
      S.senses.forEach((sn, k) => f.push({ s: 1, S, k, L: all, cw, t: `${sn.id}: overlap {${all.rows[k].overlap.join(', ')}} → ${all.rows[k].score}`, x: 'Count distinct words the gloss shares with the context (the target word itself is excluded).' }));
      f.push({ s: 1, S, bars: [all, ns], show: 1, t: `All words: ${all.rows.map(r => `${r.id} ${r.score}`).join(', ')} → ${all.ties.length > 1 ? 'tie ' + all.ties.join(' / ') : all.best}`, x: 'Simplified Lesk picks the highest overlap.' });
      f.push({ s: 2, S, bars: [all, ns], show: 2, t: `Without stop words: ${ns.rows.map(r => `${r.id} ${r.score}`).join(', ')} → ${ns.ties.length > 1 ? 'tie ' + ns.ties.join(' / ') : ns.best}`, x: 'Function words such as “a” and “from” overlap with almost every gloss; removing them shows how much real evidence remains.' });
      const LP = N.leskPair(D.pine, D.cone);
      f.push({ s: 3, LP, t: `Original Lesk on “pine cone”: best pair ${LP[0].a} + ${LP[0].b} with {${LP[0].overlap.join(', ')}}`, x: 'Compare the glosses of the two words with each other, for every sense pair.' });
      const nbs = ['i love the deep bass sound of the band', 'we went fishing and caught bass in the lake'].map(t => [t, N.naiveBayes(BASS, t)]);
      f.push({ s: 4, nbs, t: nbs.map(([t, r]) => `“${t}” → ${r.best} (${(100 * Math.max(...r.rows.map(x => x.post))).toFixed(0)}%)`).join(' · '), x: 'Naive Bayes on six sense-tagged sentences, add-one smoothing, bag-of-words features.' });
      const Y = yarowsky(); Y.forEach((r, k) => f.push({ s: 5, Y, k, t: `Bootstrapping round ${k + 1}: ${r.now.length} new sentences labelled; learned ${['fish', 'music'].map(c => `${c}: ${r.learned[c].slice(0, 4).join(', ') || '—'}`).join(' · ')}`, x: k ? 'New collocations label sentences the seeds missed (one sense per collocation).' : 'Start from seed collocations: fishing, lake, bait, boat → fish; play, band, song → music.', end: k === Y.length - 1 }));
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.senses) {
        fr.S.senses.forEach((s, k) => { const y = 30 + k * (380 / fr.S.senses.length); plot.label(ctx, s.id, 40, y + 22, { size: 15, weight: 800, color: PURPLE }); plot.label(ctx, s.gloss + (s.ex ? ` — e.g. “${s.ex[0]}”` : ''), 130, y + 22, { size: 13, color: th.text }); });
        head.innerHTML = `<span class="ht-pill">SENSES</span><span class="ht-pill b">${fr.S.senses.length} glosses</span><span class="ht-pill g">WordNet</span>`;
      } else if ('k' in fr && fr.L) {
        const s = fr.S.senses[fr.k], ov = new Set(fr.L.rows[fr.k].overlap);
        let x = 60; N.tokens(context).forEach(w => { const hit = ov.has(w.replace(/['’]s$/, '')); ctx.font = '700 17px monospace'; const wd = ctx.measureText(w).width + 14; plot.label(ctx, w, x + wd / 2, 80, { size: 17, weight: hit ? 800 : 600, mono: true, align: 'center', color: hit ? GREEN : th.text, bg: hit ? VCS.rgba(GREEN, 0.18) : null }); x += wd + 6; });
        plot.label(ctx, 'context', 60, 44, { size: 12, color: th.muted });
        x = 60; let y = 220; (s.gloss + (s.ex ? ' ' + s.ex.join(' ') : '')).split(/\s+/).forEach(w => { const norm = w.toLowerCase().replace(/[^a-z'’-]/g, ''), hit = ov.has(norm) || ov.has(norm.replace(/s$/, '')); ctx.font = '700 15px monospace'; const wd = ctx.measureText(w).width + 12; if (x + wd > 960) { x = 60; y += 40; } plot.label(ctx, w, x + wd / 2, y, { size: 15, weight: hit ? 800 : 600, mono: true, align: 'center', color: hit ? GREEN : th.muted, bg: hit ? VCS.rgba(GREEN, 0.18) : null }); x += wd + 4; });
        plot.label(ctx, `${s.id} gloss`, 60, 184, { size: 12, color: PURPLE });
        plot.label(ctx, `overlap = ${fr.L.rows[fr.k].score}`, 940, 390, { size: 18, weight: 800, align: 'right', color: GREEN });
        head.innerHTML = `<span class="ht-pill">SIMPLIFIED LESK</span><span class="ht-pill b">${s.id}</span><span class="ht-pill g">${fr.L.rows[fr.k].score} shared</span>`;
      } else if (fr.bars) {
        const n = fr.S.senses.length, gw = 860 / n;
        fr.bars.slice(0, fr.show).forEach((L, q) => { const best = Math.max(...L.rows.map(r => r.score)); L.rows.forEach((r, k) => { const h = r.score * 70, x = 80 + k * gw + q * (gw / 2 - 6) + 6; ctx.save(); ctx.fillStyle = VCS.rgba(q ? AMBER : BLUE, r.score === best && best > 0 ? 0.85 : 0.4); ctx.fillRect(x, 340 - h, gw / 2 - 14, h); ctx.restore(); plot.label(ctx, String(r.score), x + (gw / 2 - 14) / 2, 332 - h, { size: 14, weight: 800, align: 'center' }); }); });
        fr.S.senses.forEach((s, k) => plot.label(ctx, s.id, 80 + k * gw + gw / 2, 364, { size: 13, weight: 800, align: 'center', color: PURPLE }));
        plot.label(ctx, '■ all words', 80, 30, { size: 13, weight: 800, color: BLUE }); if (fr.show > 1) plot.label(ctx, '■ without stop words', 220, 30, { size: 13, weight: 800, color: AMBER });
        head.innerHTML = `<span class="ht-pill">SCORES</span><span class="ht-pill b">${fr.show > 1 ? 'stop words removed' : 'all words'}</span><span class="ht-pill g">argmax</span>`;
      } else if (fr.LP) {
        const rows = [['', ...D.cone.map(c => c.id)], ...D.pine.map(p => [p.id, ...D.cone.map(c => { const x = fr.LP.find(z => z.a === p.id && z.b === c.id); return x.score ? `${x.score}: ${x.overlap.join(', ')}` : '0'; })])];
        plot.table(ctx, 60, 60, rows, { colW: [100, 260, 260, 260], rowH: 60, head: true, size: 13, fill: (r, c) => (r && c && fr.LP[0].a === D.pine[r - 1].id && fr.LP[0].b === D.cone[c - 1].id ? VCS.rgba(GREEN, 0.3) : null) });
        D.pine.concat(D.cone).forEach((s, k) => plot.label(ctx, `${s.id}: ${s.gloss}`, 60, 280 + k * 26, { size: 12, color: th.muted }));
        head.innerHTML = '<span class="ht-pill">ORIGINAL LESK</span><span class="ht-pill b">gloss × gloss</span><span class="ht-pill g">pine¹ + cone³</span>';
      } else if (fr.nbs) {
        fr.nbs.forEach(([t, r], q) => { const y = 50 + q * 190; plot.label(ctx, `“${t}”`, 60, y, { size: 15, weight: 800, mono: true }); r.rows.forEach((x, k) => { const w = x.post * 600, c = x.c === 'fish' ? BLUE : AMBER; ctx.save(); ctx.fillStyle = VCS.rgba(c, 0.75); ctx.fillRect(160, y + 30 + k * 50, w, 36); ctx.restore(); plot.label(ctx, x.c, 150, y + 54 + k * 50, { size: 14, weight: 800, align: 'right', color: c }); plot.label(ctx, `${(100 * x.post).toFixed(1)}%`, 170 + w, y + 54 + k * 50, { size: 13, weight: 800, mono: true }); }); });
        head.innerHTML = `<span class="ht-pill">NAIVE BAYES</span><span class="ht-pill b">${BASS.length} tagged sentences</span><span class="ht-pill g">add-one</span>`;
      } else if (fr.Y) {
        const lab = fr.Y[fr.k].lab, now = new Set(fr.Y[fr.k].now.map(x => x[0]));
        UNL.forEach((s, k) => { const c = lab[k], col = c === 'fish' ? BLUE : c === 'music' ? AMBER : SLATE, y = 50 + k * 56; plot.label(ctx, c || '?', 60, y, { size: 13, weight: 800, color: col }); plot.label(ctx, s, 140, y, { size: 14, mono: true, weight: now.has(k) ? 800 : 600, color: c ? th.text : th.faint, bg: now.has(k) ? VCS.rgba(col, 0.15) : null }); });
        head.innerHTML = `<span class="ht-pill">YAROWSKY</span><span class="ht-pill b">round ${fr.k + 1}</span><span class="ht-pill g">${Object.keys(lab).length}/${UNL.length} labelled</span>`;
      }
      calc.textContent = fr.t;
    }
    const sel = kit.h('select', { 'aria-label': 'Example word' }, '<option value="pen">pen (exam example)</option><option value="bank">bank (gloss + examples)</option>'); ctrl.appendChild(sel);
    const lab = kit.h('label', { class: 'sim-field' }, 'context '), inp = kit.h('input', { type: 'text', value: context, size: '46', 'aria-label': 'Context sentence' }); lab.appendChild(inp); ctrl.appendChild(lab);
    sel.addEventListener('change', () => { ex = sel.value; context = (ex === 'pen' ? D.pen : D.bank).context; inp.value = context; kit.setFrames(build(), true); });
    let tm; inp.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(() => { context = inp.value; kit.setFrames(build(), true); }, 300); });
    return { frames: build(), render };
  });
})();
