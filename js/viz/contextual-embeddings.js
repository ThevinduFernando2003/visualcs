/* VisualCS simulation — contextual embeddings: byte-pair encoding merge by merge on a word list (slider: merges) with segmentation of a typed word, the self-attention weight matrix for two sentences containing “bank”, static vs contextual vectors of “bank” with cosines, BERT-style masking of a typed sentence (15%, 80/10/10), and encoder / decoder attention patterns; from VCS.nlp */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('contextual-embeddings', function (kit) {
    const N = VCS.nlp, plot = VCS.plot, D = N.DATA, X = D.ctx;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Subwords, self-attention and masked language modelling');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', AMBER = '#d97706', RED = '#dc2626', PURPLE = '#7c3aed', SLATE = '#94a3b8';
    let k = 8, word = 'lowest', sent = 'the student who was taught by the professor won the prize for the best thesis in the department this year';
    function build() {
      const B = N.bpeLearn(D.bpe, k), f = [];
      f.push({ s: 0, stat: true, t: 'Static embeddings: “bank” gets the same vector in “deposit money at the bank” and “fish by the river bank”.', x: 'One vector per word type blends all senses.' });
      for (let m = 0; m <= B.merges.length; m++) { const mm = B.merges.slice(0, m); f.push({ s: 1, B, m, mm, t: m ? `Merge ${m}: ${mm[m - 1].a} + ${mm[m - 1].b} → ${mm[m - 1].ab} (pair occurs ${mm[m - 1].count} times). “${word}” → ${N.bpeSegment(word, mm).join(' + ')}` : `Start from characters plus the end marker _. “${word}” → ${N.bpeSegment(word, mm).join(' + ')}`, x: m === B.merges.length ? 'New words are segmented by replaying the merges in order: no unknown words.' : 'Count every adjacent pair, weighted by word frequency; merge the most frequent.' }); }
      const A = N.selfAttention(X.a.map(w => X.E[w])), Bb = N.selfAttention(X.b.map(w => X.E[w]));
      f.push({ s: 2, att: [A, X.a], t: `Self-attention in “${X.a.join(' ')}”: row = query, column = key; “bank” attends to money ${A.W[4][1].toFixed(2)}, deposit ${A.W[4][0].toFixed(2)}`, x: 'α = softmax(q·k / √d); each output is the α-weighted average of the values.' });
      f.push({ s: 2, att: [Bb, X.b], t: `Self-attention in “${X.b.join(' ')}”: “bank” attends to river ${Bb.W[4][3].toFixed(2)}, fish ${Bb.W[4][0].toFixed(2)}`, x: 'Same word, different neighbours, different weights.' });
      f.push({ s: 3, vec: [X.E.bank, A.Y[4], Bb.Y[4]], t: `cos(bank₁, bank₂) = ${N.cosine(A.Y[4], Bb.Y[4]).toFixed(2)} (static: 1.00); cos(bank₁, money) ${N.cosine(X.E.bank, X.E.money).toFixed(2)} → ${N.cosine(A.Y[4], X.E.money).toFixed(2)}`, x: 'After one attention layer the two “bank” tokens point towards their own topics.' });
      const toks = sent.toLowerCase().split(/\s+/).filter(Boolean).slice(0, 30), mk = toks.length ? N.maskTokens(toks, { vocab: toks }) : { out: [], pick: [], how: {} };
      f.push({ s: 4, mk, toks, t: toks.length ? `Masked LM: ${mk.pick.length} of ${toks.length} tokens chosen (15%); the model must predict ${mk.pick.map(i => `“${toks[i]}”`).join(', ')}` : 'Type a sentence to mask.', x: 'Of the chosen tokens 80% become [MASK], 10% a random word and 10% stay the same.' });
      f.push({ s: 5, fam: true, t: 'Encoder (BERT): every token attends to every token. Decoder (GPT): each token attends only to earlier tokens. Encoder–decoder (T5, BART): the decoder also attends to the encoder.', x: 'Pretrain once on unlabeled text, then fine-tune or prompt for a task.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.stat) {
        [[X.a, 80], [X.b, 260]].forEach(([s, y]) => s.forEach((w, q) => plot.label(ctx, w, 120 + q * 160, y, { size: 18, weight: 800, mono: true, align: 'center', color: w === 'bank' ? RED : th.text, bg: w === 'bank' ? VCS.rgba(RED, 0.12) : null })));
        plot.arrow(ctx, 760, 92, 840, 160, RED, { w: 2 }); plot.arrow(ctx, 760, 248, 840, 182, RED, { w: 2 });
        plot.label(ctx, `bank = [${X.E.bank.join(', ')}]`, 850, 176, { size: 14, weight: 800, mono: true, color: RED });
        plot.label(ctx, `dimensions: ${X.dims.join(', ')}`, 120, 370, { size: 12, color: th.muted });
        head.innerHTML = '<span class="ht-pill">STATIC</span><span class="ht-pill b">one vector per type</span><span class="ht-pill g">senses blended</span>';
      } else if (fr.B) {
        const words = Object.entries(D.bpe);
        words.forEach(([w, c], q) => { const seg = N.bpeSegment(w, fr.mm), y = 50 + q * 50; plot.label(ctx, `${w} ×${c}`, 160, y + 6, { size: 14, weight: 800, mono: true, align: 'right', color: th.muted }); let x = 180; seg.forEach(p => { ctx.font = '800 15px monospace'; const wd = Math.max(26, ctx.measureText(p).width + 14), fresh = fr.m && p === fr.mm[fr.m - 1].ab; ctx.save(); ctx.fillStyle = VCS.rgba(fresh ? GREEN : p.length > 1 ? PURPLE : BLUE, 0.2); ctx.strokeStyle = fresh ? GREEN : p.length > 1 ? PURPLE : BLUE; ctx.lineWidth = fresh ? 2.5 : 1.2; ctx.fillRect(x, y - 16, wd, 30); ctx.strokeRect(x, y - 16, wd, 30); ctx.restore(); plot.label(ctx, p, x + wd / 2, y + 5, { size: 15, weight: 800, mono: true, align: 'center' }); x += wd + 3; }); });
        const seg = N.bpeSegment(word, fr.mm); plot.label(ctx, `“${word}” →`, 160, 340, { size: 15, weight: 800, mono: true, align: 'right', color: AMBER }); plot.label(ctx, seg.join(' + '), 180, 340, { size: 16, weight: 800, mono: true, color: AMBER });
        plot.label(ctx, `vocabulary: ${fr.B.vocab.slice(0, 10 + fr.m).join(' ')}`, 40, 395, { size: 12, mono: true, color: th.muted });
        head.innerHTML = `<span class="ht-pill">BPE</span><span class="ht-pill b">${fr.m} merges</span><span class="ht-pill g">${seg.length} tokens</span>`;
      } else if (fr.att) {
        const [A, s] = fr.att, n = s.length, cw = 110, x0 = 300, y0 = 60;
        s.forEach((w, q) => { plot.label(ctx, w, x0 + q * cw + cw / 2, y0 - 12, { size: 13, weight: 800, mono: true, align: 'center', color: PURPLE }); plot.label(ctx, w, x0 - 12, y0 + q * 62 + 36, { size: 13, weight: 800, mono: true, align: 'right', color: BLUE }); });
        A.W.forEach((r, q) => r.forEach((v, j) => { ctx.save(); ctx.fillStyle = VCS.rgba(q === n - 1 ? GREEN : AMBER, 0.08 + v * 1.6); ctx.fillRect(x0 + j * cw + 2, y0 + q * 62 + 2, cw - 4, 58); ctx.restore(); plot.label(ctx, v.toFixed(2), x0 + j * cw + cw / 2, y0 + q * 62 + 37, { size: 14, weight: q === n - 1 ? 800 : 600, mono: true, align: 'center' }); }));
        plot.label(ctx, 'query ↓  key →', 40, 40, { size: 12, color: th.muted }); plot.label(ctx, 'rows sum to 1', 40, 64, { size: 12, color: th.muted });
        head.innerHTML = '<span class="ht-pill">SELF-ATTENTION</span><span class="ht-pill b">softmax(q·k/√d)</span><span class="ht-pill g">bank row highlighted</span>';
      } else if (fr.vec) {
        const labs = ['static bank', 'bank in money sentence', 'bank in river sentence'], cols = [SLATE, BLUE, GREEN], bw = 60;
        fr.vec.forEach((v, q) => { const x0 = 80 + q * 300; plot.label(ctx, labs[q], x0 + 90, 40, { size: 13, weight: 800, align: 'center', color: cols[q] }); v.forEach((x, d) => { const h = x * 140; ctx.save(); ctx.fillStyle = VCS.rgba(cols[q], 0.75); ctx.fillRect(x0 + d * (bw + 4), 300 - h, bw, h); ctx.restore(); plot.label(ctx, x.toFixed(2), x0 + d * (bw + 4) + bw / 2, 294 - h, { size: 12, weight: 800, align: 'center' }); plot.label(ctx, X.dims[d], x0 + d * (bw + 4) + bw / 2, 320, { size: 11, align: 'center', color: th.muted }); }); });
        plot.label(ctx, `cos(bank₁, bank₂) = ${N.cosine(fr.vec[1], fr.vec[2]).toFixed(3)}`, 500, 380, { size: 16, weight: 800, mono: true, align: 'center', color: AMBER });
        head.innerHTML = '<span class="ht-pill">CONTEXTUAL</span><span class="ht-pill b">one vector per token</span><span class="ht-pill g">senses separated</span>';
      } else if (fr.mk) {
        let x = 40, y = 60; fr.mk.out.forEach((w, q) => { const how = fr.mk.how[q], c = how === 'mask' ? RED : how === 'random' ? AMBER : how === 'keep' ? PURPLE : SLATE; ctx.font = '700 15px monospace'; const wd = ctx.measureText(w).width + 16; if (x + wd > 960) { x = 40; y += 56; } ctx.save(); ctx.fillStyle = VCS.rgba(c, how ? 0.2 : 0.07); ctx.fillRect(x, y - 20, wd, 34); ctx.restore(); plot.label(ctx, w, x + wd / 2, y + 3, { size: 15, weight: how ? 800 : 600, mono: true, align: 'center', color: how ? c : th.text }); if (how) plot.label(ctx, fr.toks[q], x + wd / 2, y + 30, { size: 11, mono: true, align: 'center', color: GREEN }); x += wd + 6; });
        plot.label(ctx, 'red = [MASK]   amber = random word   purple = unchanged but predicted   green = target', 40, 400, { size: 12, color: th.muted });
        head.innerHTML = `<span class="ht-pill">MASKED LM</span><span class="ht-pill b">${fr.mk.pick.length} targets</span><span class="ht-pill g">15%: 80/10/10</span>`;
      } else if (fr.fam) {
        const box = (x, y, w, h, t, c) => { ctx.save(); ctx.fillStyle = VCS.rgba(c, 0.1); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h); ctx.restore(); plot.label(ctx, t, x + w / 2, y + 22, { size: 14, weight: 800, align: 'center', color: c }); };
        const toks = (x0, y, c) => { for (let q = 0; q < 4; q++) plot.circle(ctx, x0 + q * 60, y, 14, c, { fill: VCS.rgba(c, 0.25), lw: 2 }); };
        box(30, 60, 290, 300, 'Encoder (BERT)', BLUE); toks(85, 300, BLUE); for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) if (a !== b) plot.line(ctx, [[85 + a * 60, 286], [85 + b * 60, 160]], VCS.rgba(BLUE, 0.35), 1.2); toks(85, 150, BLUE);
        box(355, 60, 290, 300, 'Decoder (GPT)', AMBER); toks(410, 300, AMBER); for (let a = 0; a < 4; a++) for (let b = a; b < 4; b++) plot.line(ctx, [[410 + a * 60, 286], [410 + b * 60, 160]], VCS.rgba(AMBER, 0.5), 1.2); toks(410, 150, AMBER);
        box(680, 60, 290, 300, 'Encoder–decoder (T5, BART)', GREEN); toks(735, 300, BLUE); toks(735, 150, AMBER); for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) plot.line(ctx, [[735 + a * 60, 286], [735 + b * 60, 164]], VCS.rgba(GREEN, 0.3), 1);
        plot.label(ctx, 'bidirectional', 175, 345, { size: 12, align: 'center', color: th.muted }); plot.label(ctx, 'causal: only earlier tokens', 500, 345, { size: 12, align: 'center', color: th.muted }); plot.label(ctx, 'cross-attention to the input', 825, 345, { size: 12, align: 'center', color: th.muted });
        head.innerHTML = '<span class="ht-pill">MODEL FAMILIES</span><span class="ht-pill b">encoder / decoder</span><span class="ht-pill g">pretrain → fine-tune</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'BPE merges', 1, 10, 1, k, v => { k = Math.round(v); kit.setFrames(build(), true); }, v => `${Math.round(v)}`);
    const mk = (label, val, size, set) => { const w = kit.h('label', { class: 'sim-field' }, `${label} `), inp = kit.h('input', { type: 'text', value: val, size, 'aria-label': label, style: 'font-family:var(--mono)' }); w.appendChild(inp); ctrl.appendChild(w); let tm; inp.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(() => { set(inp.value); kit.setFrames(build(), true); }, 300); }); };
    mk('word to segment', word, '12', v => { word = v.toLowerCase().replace(/[^a-z]/g, '') || 'lowest'; });
    mk('sentence to mask', sent, '40', v => { sent = v; });
    return { frames: build(), render };
  });
})();
