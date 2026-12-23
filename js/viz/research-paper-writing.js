/* VisualCS simulation — writing a research paper: the section skeleton filling in, the introduction's anchor questions, wordy vs concise rewrites as word-count bars, claims checked for evidence, and Flesch reading ease against a sentence-length slider (all from VCS.paperw) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('research-paper-writing', function (kit) {
    const P = VCS.paperw, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Structure sells; evidence and concision persuade');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#475569';
    let L = 20; const SYL = 1.5;
    const fre = l => 206.835 - 1.015 * l - 84.6 * SYL;
    const ex = P.concise(P.WORDY_EG);
    function build() {
      const f = [];
      P.STRUCTURE.forEach((s, k) => f.push({ s: 1, ph: 'struct', k, t: `${s[0]}`, x: s[1] + '.' }));
      f.push({ s: 2, ph: 'intro', t: 'By the end of the introduction the reader must know…', x: 'Reviewers form their view on the first page. Answer these six and finish with a summary of contributions.' });
      f.push({ s: 5, ph: 'cut', t: `Concise: “${ex.text}” (${ex.before} → ${ex.after} words)`, x: 'Fillers and inflated phrases waste the reader’s time without adding meaning. “Write to illuminate, not to impress.”' });
      P.CLAIMS.forEach((c, k) => f.push({ s: 4, ph: 'claim', k, t: `${P.supported(c) ? '✓ supported' : '✗ unsupported'}: “${c}”`, x: 'Every statement needs support: a reference, a section of your own results, or numbers. Distinguish fact from possibility.' }));
      f.push({ s: 5, ph: 'read', t: `Average sentence of ${L} words → Flesch ${fre(L).toFixed(0)}`, x: 'Longer sentences and longer words lower reading ease. Scientific prose often sits at 30–50; shorter sentences help. Move the slider.', end: true });
      return f;
    }
    function draw(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      head.innerHTML = `<span class="ht-pill">${P.STRUCTURE.length} sections</span><span class="ht-pill b">${ex.before} → ${ex.after} words</span><span class="ht-pill g">Flesch ${fre(L).toFixed(0)}</span>`;
      if (fr.ph === 'struct') {
        const cols = [SLATE, SLATE, BLUE, PURPLE, AMBER, GREEN, RED, SLATE, SLATE];
        ctx.save(); ctx.strokeStyle = th.axis; ctx.strokeRect(60, 16, 300, 378); ctx.restore();
        P.STRUCTURE.forEach(([n], k) => { const h = [26, 20, 44, 56, 44, 70, 36, 20, 30][k], y = 20 + [0, 29, 52, 99, 158, 205, 278, 317, 340][k]; const on = k === fr.k; ctx.save(); ctx.fillStyle = VCS.rgba(cols[k], k <= fr.k ? (on ? 0.9 : 0.45) : 0.08); ctx.fillRect(66, y, 288, h); ctx.restore(); plot.label(ctx, n, 210, y + h / 2 + 5, { size: 12.5, weight: 800, align: 'center', color: k <= fr.k ? '#fff' : th.muted }); });
        let ln = '', y = 120; P.STRUCTURE[fr.k][1].split(' ').forEach(w => { if ((ln + w).length > 46) { plot.label(ctx, ln, 400, y, { size: 14 }); ln = ''; y += 24; } ln += w + ' '; }); plot.label(ctx, ln, 400, y, { size: 14 });
        plot.label(ctx, P.STRUCTURE[fr.k][0], 400, 84, { size: 18, weight: 800, color: cols[fr.k] });
        calc.textContent = `${fr.k + 1}/${P.STRUCTURE.length}: ${P.STRUCTURE[fr.k][0]}`; return;
      }
      if (fr.ph === 'intro') {
        P.INTRO_Q.forEach((q, k) => { const y = 30 + k * 58; ctx.save(); ctx.fillStyle = VCS.rgba(PURPLE, k === 5 ? 0.85 : 0.14); ctx.fillRect(80, y, 840, 46); ctx.restore(); plot.label(ctx, `${k + 1}. ${q}`, 100, y + 29, { size: 14.5, weight: 700, color: k === 5 ? '#fff' : th.text }); });
        calc.textContent = '“Reviewers make an initial impression on the first page and don’t change it 80% of the time.”'; return;
      }
      if (fr.ph === 'cut') {
        const rows = [[P.WORDY_EG, ex.text], ...P.PAIRS], sc = 24;
        rows.forEach(([a, b], k) => { const y = 30 + k * 118, wa = P.wc(a), wb = P.wc(b); ctx.save(); ctx.fillStyle = VCS.rgba(RED, 0.7); ctx.fillRect(140, y, wa * sc, 34); ctx.fillStyle = VCS.rgba(GREEN, 0.8); ctx.fillRect(140, y + 44, wb * sc, 34); ctx.restore(); plot.label(ctx, 'wordy', 130, y + 22, { size: 11.5, align: 'right', color: RED }); plot.label(ctx, 'concise', 130, y + 66, { size: 11.5, align: 'right', color: GREEN }); plot.label(ctx, `${wa} words`, 148, y + 22, { size: 12, weight: 800, color: '#fff' }); plot.label(ctx, `${wb} — “${b.length > 52 ? b.slice(0, 50) + '…' : b}”`, 148, y + 66, { size: 12, weight: 800, color: '#fff' }); plot.label(ctx, `−${Math.round(100 * (1 - wb / wa))}%`, 160 + wa * sc, y + 22, { size: 13, weight: 800, color: GREEN }); });
        calc.textContent = `removed: ${ex.hits.join(' · ')}`; return;
      }
      if (fr.ph === 'claim') {
        P.CLAIMS.forEach((c, k) => { if (k > fr.k) return; const y = 40 + k * 82, ok = P.supported(c); ctx.save(); ctx.fillStyle = VCS.rgba(ok ? GREEN : RED, k === fr.k ? 0.85 : 0.3); ctx.fillRect(60, y, 880, 62); ctx.restore(); plot.label(ctx, `${ok ? '✓' : '✗'}  ${c}`, 80, y + 38, { size: 14.5, weight: 700, color: '#fff' }); });
        calc.textContent = ['possibility, no support', 'concrete reference', 'shows the numbers', 'opinion without evidence'][fr.k]; return;
      }
      const X = l => 100 + (l - 5) / 40 * 820, Y = s => 350 - (s - -20) / 120 * 310;
      plot.line(ctx, [[100, 350], [920, 350]], th.axis, 1.5); plot.line(ctx, [[100, 350], [100, 30]], th.axis, 1.5);
      [[90, 'very easy', GREEN], [60, 'plain English', BLUE], [30, 'difficult (academic)', AMBER], [0, 'very difficult', RED]].forEach(([s, n, c]) => { plot.line(ctx, [[100, Y(s)], [920, Y(s)]], VCS.rgba(c, 0.35), 1, [4, 4]); plot.label(ctx, `${s} ${n}`, 915, Y(s) - 5, { size: 11, align: 'right', color: c }); });
      const pts = []; for (let l = 5; l <= 45; l++) pts.push([X(l), Y(fre(l))]); plot.line(ctx, pts, PURPLE, 3);
      plot.point(ctx, X(L), Y(fre(L)), 'circle', RED, 9); plot.label(ctx, `${L} words/sentence → ${fre(L).toFixed(0)}`, X(L) + 14, Y(fre(L)) - 10, { size: 14, weight: 800, color: RED });
      [5, 15, 25, 35, 45].forEach(l => plot.label(ctx, String(l), X(l), 370, { size: 11, align: 'center', color: th.muted }));
      plot.label(ctx, 'words per sentence (1.5 syllables/word) →', 920, 390, { size: 11.5, align: 'right', color: th.muted });
      calc.textContent = `206.835 − 1.015×${L} − 84.6×${SYL} = ${fre(L).toFixed(1)}`;
    }
    function render(i, fr) { draw(i, fr); }
    kit.slider(ctrl, 'words per sentence', 5, 45, 1, L, v => { L = Math.round(v); kit.setFrames(build(), true); }, v => `${Math.round(v)}`);
    return { frames: build(), render };
  });
})();
