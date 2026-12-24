/* VisualCS simulation — minimum edit distance: the edits for a pair of words, the dynamic-programming table filled row by row (inputs: source, target; slider: substitution cost), the backtrace path and alignment, non-word vs real-word errors, one-edit candidates for “acress” with their edit types, and noisy-channel scores P(x|w)·P(w); from VCS.nlp */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('edit-distance-spelling', function (kit) {
    const N = VCS.nlp, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 420, 'Edit distance table and noisy channel');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', AMBER = '#d97706', RED = '#dc2626', PURPLE = '#7c3aed';
    const OPC = { match: GREEN, sub: AMBER, del: RED, ins: BLUE };
    let src = 'intention', tgt = 'execution', sub = 2;
    function build() {
      const s = src.slice(0, 12), t = tgt.slice(0, 12), E = N.editDistance(s, t, sub), f = [];
      f.push({ s: 0, E, s0: s, t0: t, ops: true, t: `Turn “${s}” into “${t}” with insertions, deletions and substitutions (substitution costs ${sub}).`, x: 'Each cell D[i][j] will hold the cheapest way to turn the first i letters into the first j.' });
      for (let r = 0; r <= s.length; r++) f.push({ s: 1, E, s0: s, t0: t, upto: r, t: r === 0 ? `Row 0: D[0][j] = j (insert j letters)` : `Row ${r} (“${s.slice(0, r)}”): each cell = min(above + 1, left + 1, diagonal + ${sub === 1 ? '0/1' : '0/2'})`, x: r === s.length ? `D[${s.length}][${t.length}] = ${E.dist}` : 'Left = insertion, up = deletion, diagonal = match or substitution.' });
      f.push({ s: 2, E, s0: s, t0: t, upto: s.length, path: true, t: `Backtrace from the corner: ${E.ops.map(o => ({ match: '·', sub: 's', del: 'd', ins: 'i' })[o.op]).join(' ')} → distance ${E.dist}`, x: 'Following the pointers gives an alignment: which letters matched, which were substituted, deleted or inserted.' });
      f.push({ s: 3, errs: true, t: 'Non-word errors (“graffe”) fail a dictionary lookup; real-word errors (“a peace of cake”) need context.', x: 'About 80% of misspellings are within one edit of the intended word.' });
      const nc = N.noisyChannel('acress', N.DATA.acress);
      f.push({ s: 4, nc, cands: true, t: 'Six dictionary words are one Damerau edit from “acress”: edit distance alone cannot choose.', x: 'Candidate generation: insert, delete, substitute or transpose one letter.' });
      f.push({ s: 5, nc, chan: true, t: `Noisy channel: across ${(nc.rows[4].score * 1e9).toFixed(2)} × 10⁻⁹ narrowly beats actress ${(nc.rows[0].score * 1e9).toFixed(2)} × 10⁻⁹ → “${nc.best.w}”`, x: 'Channel P(x|w) from confusion matrices × prior P(w) from word counts. Context (a language model) should break such a close call.', end: true });
      return f;
    }
    function table(ctx, th, fr) {
      const { E, s0, t0 } = fr, n = s0.length, m = t0.length, cw = Math.min(56, 860 / (m + 2)), ch = Math.min(28, 360 / (n + 2)), x0 = 60, y0 = 30;
      const onPath = new Set(); if (fr.path) { let i = n, j = m; onPath.add(`${i},${j}`); E.ops.slice().reverse().forEach(o => { if (o.op === 'match' || o.op === 'sub') { i--; j--; } else if (o.op === 'del') i--; else j--; onPath.add(`${i},${j}`); }); }
      for (let j = 0; j <= m; j++) plot.label(ctx, j ? t0[j - 1] : '#', x0 + (j + 1.5) * cw, y0 + ch * 0.7, { size: 14, weight: 800, mono: true, align: 'center', color: BLUE });
      for (let i = 0; i <= n; i++) {
        plot.label(ctx, i ? s0[i - 1] : '#', x0 + cw * 0.5, y0 + (i + 1.7) * ch, { size: 14, weight: 800, mono: true, align: 'center', color: RED });
        for (let j = 0; j <= m; j++) {
          const x = x0 + (j + 1) * cw, y = y0 + (i + 1) * ch, on = onPath.has(`${i},${j}`), show = i <= fr.upto, b = E.B[i][j];
          ctx.save(); ctx.fillStyle = on ? VCS.rgba(OPC[b] || GREEN, 0.35) : i === fr.upto && !fr.path ? VCS.rgba(PURPLE, 0.12) : 'transparent'; ctx.fillRect(x, y, cw, ch); ctx.strokeStyle = th.grid; ctx.strokeRect(x + 0.5, y + 0.5, cw, ch); ctx.restore();
          if (show) plot.label(ctx, String(E.D[i][j]), x + cw / 2, y + ch * 0.68, { size: 13, weight: on ? 800 : 600, mono: true, align: 'center', color: i === n && j === m ? GREEN : th.text });
        }
      }
      if (fr.path) { const yA = y0 + (n + 2.4) * ch; ['a', 'b'].forEach((k, r) => E.ops.forEach((o, q) => plot.label(ctx, o[k], x0 + 20 + q * 26, Math.min(yA, 330) + r * 22 + 40, { size: 15, weight: 800, mono: true, align: 'center', color: OPC[o.op] }))); }
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.ops) {
        const k = N.editDistance(fr.s0, fr.t0, sub); let y = 60;
        plot.label(ctx, `${fr.s0}  →  ${fr.t0}`, 500, y, { size: 22, weight: 800, mono: true, align: 'center' });
        [['deletion', 'remove a source letter (↑)', RED], ['insertion', 'add a target letter (←)', BLUE], ['substitution', `replace a letter (↖, cost ${sub})`, AMBER], ['match', 'same letter (↖, cost 0)', GREEN]].forEach(([n, d, c], q) => { plot.circle(ctx, 200, 130 + q * 55, 10, c, { fill: VCS.rgba(c, 0.3), lw: 2 }); plot.label(ctx, n, 225, 135 + q * 55, { size: 15, weight: 800, color: c }); plot.label(ctx, d, 380, 135 + q * 55, { size: 13, color: th.muted }); });
        plot.label(ctx, `minimum cost: ${k.dist}`, 500, 380, { size: 16, weight: 800, align: 'center', color: GREEN });
        head.innerHTML = `<span class="ht-pill">EDITS</span><span class="ht-pill b">sub = ${sub}</span><span class="ht-pill g">distance ${k.dist}</span>`;
      } else if (fr.E) {
        table(ctx, th, fr);
        head.innerHTML = `<span class="ht-pill">${fr.path ? 'BACKTRACE' : 'DP TABLE'}</span><span class="ht-pill b">${fr.s0.length + 1} × ${fr.t0.length + 1}</span><span class="ht-pill g">D = ${fr.E.dist}</span>`;
      } else if (fr.errs) {
        [['Non-word error', '“the graffe ate leaves”', 'graffe ∉ dictionary → flag, then correct', RED], ['Real-word error', '“a peace of cake”', 'peace is a word → needs context: P(piece of cake) ≫ P(peace of cake)', AMBER]].forEach(([n, e, d, c], q) => { const y = 60 + q * 160; ctx.save(); ctx.fillStyle = VCS.rgba(c, 0.1); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.fillRect(80, y, 840, 130); ctx.strokeRect(80, y, 840, 130); ctx.restore(); plot.label(ctx, n, 110, y + 34, { size: 17, weight: 800, color: c }); plot.label(ctx, e, 110, y + 72, { size: 18, mono: true }); plot.label(ctx, d, 110, y + 106, { size: 13, color: th.muted }); });
        head.innerHTML = '<span class="ht-pill">ERRORS</span><span class="ht-pill b">detect</span><span class="ht-pill g">correct</span>';
      } else if (fr.cands) {
        plot.label(ctx, 'acress', 500, 50, { size: 24, weight: 800, mono: true, align: 'center', color: RED });
        fr.nc.rows.forEach((r, q) => { const x = 90 + (q % 3) * 290, y = 110 + Math.floor(q / 3) * 140; plot.arrow(ctx, 500, 62, x + 110, y - 6, VCS.rgba(PURPLE, 0.5)); ctx.save(); ctx.fillStyle = VCS.rgba(BLUE, 0.1); ctx.strokeStyle = BLUE; ctx.lineWidth = 1.5; ctx.fillRect(x, y, 220, 100); ctx.strokeRect(x, y, 220, 100); ctx.restore(); plot.label(ctx, r.w, x + 110, y + 36, { size: 18, weight: 800, mono: true, align: 'center' }); plot.label(ctx, r.edit.type, x + 110, y + 62, { size: 13, weight: 700, align: 'center', color: AMBER }); plot.label(ctx, r.edit.detail, x + 110, y + 84, { size: 12, mono: true, align: 'center', color: th.muted }); });
        head.innerHTML = '<span class="ht-pill">CANDIDATES</span><span class="ht-pill b">6 words</span><span class="ht-pill g">1 edit each</span>';
      } else if (fr.chan) {
        const rows = fr.nc.rows, mx = Math.max(...rows.map(r => r.score));
        rows.forEach((r, q) => { const y = 50 + q * 55, w = r.score / mx * 560, best = r.w === fr.nc.best.w; plot.label(ctx, r.w, 150, y + 24, { size: 15, weight: 800, mono: true, align: 'right', color: best ? GREEN : th.text }); ctx.save(); ctx.fillStyle = VCS.rgba(best ? GREEN : BLUE, 0.7); ctx.fillRect(165, y + 6, Math.max(2, w), 26); ctx.restore(); plot.label(ctx, `${r.pxw.toExponential(1)} × ${r.pw.toExponential(1)} = ${(r.score * 1e9).toFixed(4)}e−9`, 175 + Math.max(2, w), y + 24, { size: 12, mono: true, color: th.muted }); });
        head.innerHTML = `<span class="ht-pill">NOISY CHANNEL</span><span class="ht-pill b">P(x|w)·P(w)</span><span class="ht-pill g">ŵ = ${fr.nc.best.w}</span>`;
      }
      calc.textContent = fr.t;
    }
    const mk = (label, val, set) => { const w = kit.h('label', { class: 'sim-field' }, `${label} `); const inp = kit.h('input', { type: 'text', value: val, maxlength: '12', size: '10', 'aria-label': label, style: 'font-family:var(--mono)' }); w.appendChild(inp); ctrl.appendChild(w); inp.addEventListener('input', () => { set(inp.value.toLowerCase().replace(/\s+/g, '')); kit.setFrames(build(), true); }); };
    mk('source', src, v => { src = v; }); mk('target', tgt, v => { tgt = v; });
    kit.slider(ctrl, 'substitution cost', 1, 2, 1, sub, v => { sub = Math.round(v); kit.setFrames(build(), true); }, v => `${Math.round(v)}`);
    return { frames: build(), render };
  });
})();
