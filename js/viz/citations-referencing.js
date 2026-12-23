/* VisualCS simulation — citations and referencing: three types of statement, IEEE numbering by first appearance (the citation order rotates with a slider), range compression, IEEE vs Harvard reference lists, and the BibTeX entry behind them (all from VCS.citeref) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('citations-referencing', function (kit) {
    const R = VCS.citeref, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Cite where you use it; reference it once');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#475569';
    const TC = { Obvious: SLATE, 'We did it': GREEN, 'They did it': RED };
    const KC = { zobel2014: BLUE, keshav2007: PURPLE, guzman2014: AMBER };
    const strip = s => s.replace(/<[^>]+>/g, '');
    let rot = 0;
    const order = () => R.TEXT_ORDER.slice(rot).concat(R.TEXT_ORDER.slice(0, rot));
    function build() {
      const nb = R.numberCitations(order()), f = [];
      R.STATEMENTS.forEach((s, k) => f.push({ s: 0, ph: 'type', k, t: `“${s}” → ${R.statementType(s)}`, x: R.statementType(s) === 'They did it' ? 'Someone else’s work: cite it.' : R.statementType(s) === 'We did it' ? 'Your own result: no citation, but show the evidence.' : 'Obvious to this audience — but “obvious” depends on who is reading.' }));
      f.push({ s: 1, ph: 'plag', t: 'Plagiarism: presenting another’s work as your own', x: 'Record every source’s details while taking notes, so nothing is accidentally left uncredited.' });
      f.push({ s: 3, ph: 'num', t: `IEEE: citations numbered by first appearance → [${nb.seq.join('], [')}]`, x: 'A source keeps its number every time it is cited, and the reference list follows that order. Move the slider to change which source is cited first.' });
      f.push({ s: 3, ph: 'comp', t: 'Several sources: [1, 2, 6] or [1], [2], [6]; a run: [6]–[15]', x: 'Runs of three or more consecutive numbers compress to a range; plain font, never superscript.' });
      f.push({ s: 3, ph: 'lists', t: 'Same sources, two styles: IEEE (citation order) vs Harvard (alphabetical)', x: 'Choose one style and use it consistently throughout the document.' });
      f.push({ s: 5, ph: 'bib', t: 'BibTeX: store each source once, cite by key', x: '\\cite{keshav2007} in LaTeX produces [n] or (Keshav, 2007) depending on the style file — changing style is one line.', end: true });
      return f;
    }
    function draw(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), nb = R.numberCitations(order());
      head.innerHTML = `<span class="ht-pill">${R.REFS.length} sources</span><span class="ht-pill b">IEEE [${nb.seq.join(',')}]</span><span class="ht-pill g">Harvard: ${R.harvardOrder(R.REFS).map(r => r.authors[0][1]).join(', ')}</span>`;
      if (fr.ph === 'type') {
        Object.keys(TC).forEach((n, k) => { const x = 80 + k * 290; ctx.save(); ctx.fillStyle = VCS.rgba(TC[n], R.statementType(R.STATEMENTS[fr.k]) === n ? 0.9 : 0.15); ctx.fillRect(x, 250, 260, 80); ctx.restore(); plot.label(ctx, n, x + 130, 290, { size: 17, weight: 800, align: 'center', color: R.statementType(R.STATEMENTS[fr.k]) === n ? '#fff' : th.muted }); plot.label(ctx, ['no citation', 'show your evidence', 'cite the source'][k], x + 130, 314, { size: 12, align: 'center', color: R.statementType(R.STATEMENTS[fr.k]) === n ? '#fff' : th.muted }); });
        R.STATEMENTS.forEach((s, k) => { if (k > fr.k) return; plot.label(ctx, `${k === fr.k ? '▶ ' : ''}${s}`, 80, 50 + k * 44, { size: 14, weight: k === fr.k ? 800 : 400, color: k === fr.k ? TC[R.statementType(s)] : th.muted }); });
        calc.textContent = `→ ${R.statementType(R.STATEMENTS[fr.k])}`; return;
      }
      if (fr.ph === 'plag') {
        R.PLAGIARISM.forEach((p, k) => { const y = 26 + k * 58; ctx.save(); ctx.fillStyle = VCS.rgba(RED, 0.12 + 0.04 * k); ctx.fillRect(70, y, 860, 46); ctx.restore(); plot.label(ctx, `✗ ${p}`, 90, y + 29, { size: 14, weight: 700 }); });
        calc.textContent = 'Your ideas must be your own; others’ ideas are welcome if documented and credited'; return;
      }
      if (fr.ph === 'num') {
        const o = order();
        o.forEach((k, q) => { const x = 60 + q * 182, r = R.REFS.find(z => z.key === k); ctx.save(); ctx.fillStyle = VCS.rgba(KC[k], 0.85); ctx.fillRect(x, 70, 164, 80); ctx.restore(); plot.label(ctx, `cite #${q + 1}`, x + 82, 60, { size: 11, align: 'center', color: th.muted }); plot.label(ctx, R.inText(r), x + 82, 102, { size: 13, weight: 800, align: 'center', color: '#fff' }); plot.label(ctx, `[${nb.seq[q]}]`, x + 82, 132, { size: 20, weight: 800, align: 'center', color: '#fff' }); });
        Object.entries(nb.map).forEach(([k, n], q) => { const r = R.REFS.find(z => z.key === k); plot.label(ctx, strip(R.ieee(r, n)).slice(0, 118) + (strip(R.ieee(r, n)).length > 118 ? '…' : ''), 60, 220 + q * 40, { size: 12, color: KC[k] }); });
        plot.label(ctx, 'Reference list (citation order)', 60, 196, { size: 13, weight: 800 });
        calc.textContent = `order ${o.join(' → ')} → ${JSON.stringify(nb.map)}`; return;
      }
      if (fr.ph === 'comp') {
        [[[1, 2, 6], 'separate sources'], [[6, 7, 8, 9, 10, 11, 12, 13, 14, 15], 'a run'], [[1, 2, 3, 6, 9, 10], 'mixed']].forEach(([ns, n], k) => { const y = 50 + k * 110; ns.forEach((v, q) => { ctx.save(); ctx.fillStyle = VCS.rgba(BLUE, 0.75); ctx.fillRect(60 + q * 46, y, 40, 40); ctx.restore(); plot.label(ctx, String(v), 80 + q * 46, y + 26, { size: 13, weight: 800, align: 'center', color: '#fff' }); }); plot.arrow(ctx, 540, y + 20, 600, y + 20, th.axis, { w: 2 }); plot.label(ctx, R.compress(ns), 620, y + 27, { size: 18, weight: 800, color: GREEN }); plot.label(ctx, n, 60, y + 62, { size: 11.5, color: th.muted }); });
        calc.textContent = '“In [3] it was found…” — not “In reference [3]”; plain font, not superscript'; return;
      }
      if (fr.ph === 'lists') {
        plot.label(ctx, 'IEEE — citation order', 40, 36, { size: 14, weight: 800, color: BLUE }); plot.label(ctx, 'Harvard — alphabetical', 520, 36, { size: 14, weight: 800, color: GREEN });
        const wrap = (s, x, y, w, col) => { let ln = '', yy = y; s.split(' ').forEach(t => { if ((ln + t).length > w) { plot.label(ctx, ln, x, yy, { size: 11.5, color: col }); ln = ''; yy += 17; } ln += t + ' '; }); plot.label(ctx, ln, x, yy, { size: 11.5, color: col }); };
        Object.entries(nb.map).sort((a, b) => a[1] - b[1]).forEach(([k, n], q) => wrap(strip(R.ieee(R.REFS.find(z => z.key === k), n)), 40, 70 + q * 100, 60, KC[k]));
        R.harvardOrder(R.REFS).forEach((r, q) => wrap(strip(R.harvard(r)), 520, 70 + q * 100, 62, KC[r.key]));
        calc.textContent = `in text: [${nb.map.keshav2007}] vs ${R.harvardCite(R.REFS[0])} · ${R.harvardCite(R.REFS[2])}`; return;
      }
      const bt = R.bibtex(R.REFS[0]).split('\n');
      ctx.save(); ctx.fillStyle = VCS.rgba(SLATE, 0.1); ctx.fillRect(60, 40, 520, 300); ctx.restore();
      bt.forEach((l, k) => plot.label(ctx, l, 80, 76 + k * 30, { size: 13.5, weight: k === 0 ? 800 : 500, color: k === 0 ? PURPLE : th.text }));
      plot.label(ctx, '\\cite{keshav2007}', 640, 110, { size: 16, weight: 800, color: PURPLE });
      plot.arrow(ctx, 640, 140, 640, 190, th.axis, { w: 2 });
      plot.label(ctx, `IEEE → [${nb.map.keshav2007}]`, 640, 220, { size: 15, weight: 800, color: BLUE }); plot.label(ctx, `Harvard → ${R.harvardCite(R.REFS[0])}`, 640, 256, { size: 15, weight: 800, color: GREEN });
      plot.label(ctx, 'Overleaf · TeXstudio · reference managers export BibTeX', 640, 320, { size: 12, color: th.muted });
      calc.textContent = 'preamble (class, packages) → front matter → body → back matter (bibliography)';
    }
    function render(i, fr) { draw(i, fr); }
    kit.slider(ctrl, 'rotate citation order', 0, 4, 1, rot, v => { rot = Math.round(v); kit.setFrames(build(), true); }, v => `${Math.round(v)}`);
    return { frames: build(), render };
  });
})();
