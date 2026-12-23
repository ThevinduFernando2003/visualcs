/* VisualCS simulation — literature synthesis: the citation tree, a concept matrix with coverage and the uncombined pair highlighted, the three kinds of synthesis, and a forest plot whose pooled estimate responds to Study 4's standard error (all from VCS.litsyn) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('literature-synthesis', function (kit) {
    const L = VCS.litsyn, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'From papers to a gap');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', PURPLE = '#7c3aed', GREEN = '#16a34a', RED = '#dc2626', SLATE = '#475569', AMBER = '#d97706';
    let se4 = 0.5;
    const studies = () => L.STUDIES.map((s, k) => k === 3 ? { ...s, se: se4 } : s);
    function build() {
      const m = L.meta(studies()), g = L.gaps(), f = [];
      f.push({ s: 1, ph: 'tree', t: 'Collect: follow the citation tree from a seed paper', x: 'References of references lead back to core concepts and seminal work; recent citing papers lead forward to the state of the art.' });
      L.MATRIX.forEach((r, k) => f.push({ s: 2, ph: 'matrix', k, t: `Concept matrix: ${r[0]} covers ${r[1].map((v, c) => v ? L.CONCEPTS[c] : null).filter(Boolean).join(', ')}`, x: 'Narrative synthesis tabulates how each paper addresses each issue.' }));
      f.push({ s: 2, ph: 'gap', t: `Gap: no paper combines ${g.map(p => p.join(' with ')).join('; ')}`, x: 'Every concept is covered by someone, but this pair is never studied together — a candidate research problem, once you have checked why.' });
      f.push({ s: 4, ph: 'types', t: 'Three ways to synthesise', x: 'Narrative tables, quantitative pooling, qualitative integration of text findings.' });
      L.STUDIES.forEach((s, k) => f.push({ s: 3, ph: 'forest', k, t: `Forest plot: ${s.name} reports ${s.d} points (SE ${k === 3 ? se4 : s.se})`, x: 'Each square is a study’s effect, sized by its weight 1/SE²; the line is its 95% interval.' }));
      f.push({ s: 3, ph: 'forest', k: 4, t: `Pooled: ${m.pooled.toFixed(2)} points (95% CI ${m.lo.toFixed(2)}–${m.hi.toFixed(2)}), I² = ${(m.I2 * 100).toFixed(0)}%`, x: 'The diamond is the inverse-variance pooled effect. Change Study 4’s standard error with the slider and watch how much it drags the pooled estimate.' });
      f.push({ s: 5, ph: 'story', t: 'Write the review as a story, then pinpoint the problem', x: 'Vision → key enablers → applications; compare and contrast; conflicts explained. Then sources of exact problems: own needs, stated future work, benchmarks, reading between the lines.', end: true });
      return f;
    }
    function draw(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), m = L.meta(studies());
      head.innerHTML = `<span class="ht-pill">5 papers × 4 concepts</span><span class="ht-pill b">pooled ${m.pooled.toFixed(2)}</span><span class="ht-pill g">I² ${(m.I2 * 100).toFixed(0)}%</span>`;
      if (fr.ph === 'tree') {
        const N = [[500, 200, 'Seed paper', BLUE], [250, 90, 'Reference', SLATE], [250, 310, 'Reference', SLATE], [80, 50, 'Seminal', PURPLE], [80, 140, 'Core theory', PURPLE], [80, 300, 'Method', PURPLE], [80, 360, 'Dataset', PURPLE], [750, 110, 'Citing paper', GREEN], [750, 290, 'Citing paper', GREEN], [920, 200, 'State of the art', GREEN]];
        [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [2, 6], [7, 0], [8, 0], [9, 7], [9, 8]].forEach(([a, b]) => plot.line(ctx, [[N[a][0], N[a][1]], [N[b][0], N[b][1]]], VCS.rgba(th.axis, 0.7), 1.5));
        N.forEach(([x, y, t, c]) => { ctx.save(); ctx.fillStyle = VCS.rgba(c, 0.85); ctx.fillRect(x - 70, y - 18, 140, 36); ctx.restore(); plot.label(ctx, t, x, y + 5, { size: 12, weight: 800, align: 'center', color: '#fff' }); });
        plot.label(ctx, '← backward: references of references', 250, 30, { size: 12, align: 'center', color: th.muted }); plot.label(ctx, 'forward: who cites it →', 820, 30, { size: 12, align: 'center', color: th.muted });
        calc.textContent = 'Also: competing groups · supporting and opposing evidence · interdisciplinary work'; return;
      }
      if (fr.ph === 'matrix' || fr.ph === 'gap') {
        const x0 = 200, y0 = 70, cw = 180, rh = 46, cv = L.coverage(), g = L.gaps()[0], gi = g.map(n => L.CONCEPTS.indexOf(n));
        L.CONCEPTS.forEach((c, j) => { const on = fr.ph === 'gap' && gi.includes(j); plot.label(ctx, c, x0 + j * cw + cw / 2, y0 - 16, { size: 12, weight: 800, align: 'center', color: on ? RED : th.text }); });
        L.MATRIX.forEach(([p, v], r) => { if (fr.ph === 'matrix' && r > fr.k) return; plot.label(ctx, p, x0 - 14, y0 + r * rh + 28, { size: 13, weight: 700, align: 'right' }); v.forEach((b, j) => { const on = fr.ph === 'gap' && gi.includes(j); ctx.save(); ctx.fillStyle = b ? VCS.rgba(on ? RED : BLUE, on ? 0.55 : 0.7) : VCS.rgba(SLATE, 0.08); ctx.fillRect(x0 + j * cw + 4, y0 + r * rh + 4, cw - 8, rh - 8); ctx.restore(); if (b) plot.label(ctx, '✓', x0 + j * cw + cw / 2, y0 + r * rh + 30, { size: 16, weight: 800, align: 'center', color: '#fff' }); }); });
        if (fr.ph === 'gap') { cv.forEach((n, j) => plot.label(ctx, `${n} papers`, x0 + j * cw + cw / 2, y0 + 5 * rh + 22, { size: 12, align: 'center', color: th.muted })); plot.label(ctx, `no row has both ${g[0]} and ${g[1]}`, 500, 370, { size: 14, weight: 800, align: 'center', color: RED }); }
        calc.textContent = fr.ph === 'gap' ? `uncombined pairs: ${L.gaps().map(p => p.join(' × ')).join('; ')}` : `coverage so far: ${L.CONCEPTS.map((c, j) => L.MATRIX.slice(0, fr.k + 1).filter(r => r[1][j]).length).join(', ')}`; return;
      }
      if (fr.ph === 'types') {
        const cols = [BLUE, PURPLE, GREEN];
        L.SYNTH.forEach(([n, d], k) => { const x = 50 + k * 310; ctx.save(); ctx.fillStyle = VCS.rgba(cols[k], 0.8); ctx.fillRect(x, 90, 280, 220); ctx.restore(); plot.label(ctx, n, x + 140, 130, { size: 16, weight: 800, align: 'center', color: '#fff' }); let ln = '', y = 170; d.split(' ').forEach(w => { if ((ln + w).length > 30) { plot.label(ctx, ln, x + 140, y, { size: 12, align: 'center', color: '#fff' }); ln = ''; y += 19; } ln += w + ' '; }); plot.label(ctx, ln, x + 140, y, { size: 12, align: 'center', color: '#fff' }); });
        calc.textContent = 'Kitchenham (2007): narrative · quantitative · qualitative'; return;
      }
      if (fr.ph === 'forest') {
        const X = v => 340 + v * 110, st = studies();
        plot.line(ctx, [[X(0), 40], [X(0), 340]], th.axis, 1.5, [4, 4]); for (let v = -1; v <= 5; v++) plot.label(ctx, String(v), X(v), 362, { size: 11, align: 'center', color: th.muted });
        plot.label(ctx, 'accuracy gain of A over B (points)', X(2), 386, { size: 11.5, align: 'center', color: th.muted });
        st.forEach((s, k) => { if (k > fr.k) return; const y = 60 + k * 56; plot.label(ctx, `${s.name}  ${s.d} ± ${(1.96 * s.se).toFixed(2)}`, 300, y + 5, { size: 12.5, align: 'right', weight: k === fr.k ? 800 : 400 }); plot.line(ctx, [[X(s.d - 1.96 * s.se), y], [X(s.d + 1.96 * s.se), y]], SLATE, 2); const sz = 6 + 14 * m.share[k]; ctx.save(); ctx.fillStyle = BLUE; ctx.fillRect(X(s.d) - sz, y - sz, 2 * sz, 2 * sz); ctx.restore(); plot.label(ctx, `${(m.share[k] * 100).toFixed(0)}%`, 940, y + 5, { size: 12, align: 'right', color: th.muted }); });
        if (fr.k === 4) { const y = 300; ctx.save(); ctx.fillStyle = RED; ctx.beginPath(); ctx.moveTo(X(m.lo), y); ctx.lineTo(X(m.pooled), y - 12); ctx.lineTo(X(m.hi), y); ctx.lineTo(X(m.pooled), y + 12); ctx.closePath(); ctx.fill(); ctx.restore(); plot.label(ctx, `Pooled ${m.pooled.toFixed(2)}`, 300, y + 5, { size: 13, weight: 800, align: 'right', color: RED }); }
        plot.label(ctx, 'weight', 940, 34, { size: 11.5, align: 'right', color: th.muted });
        calc.textContent = `w = 1/SE² → ${m.w.map(x => x.toFixed(2)).join(', ')} · pooled ${m.pooled.toFixed(3)} · Q ${m.Q.toFixed(2)} · I² ${(m.I2 * 100).toFixed(0)}%`; return;
      }
      L.FLOWS[0].forEach((n, k) => { const x = 80 + k * 300; ctx.save(); ctx.fillStyle = VCS.rgba([PURPLE, BLUE, GREEN][k], 0.85); ctx.fillRect(x, 50, 240, 60); ctx.restore(); n.split(' / ').forEach((t, q, arr) => plot.label(ctx, t, x + 120, 86 + (q - (arr.length - 1) / 2) * 18, { size: 13, weight: 800, align: 'center', color: '#fff' })); if (k < 2) plot.arrow(ctx, x + 244, 80, x + 296, 80, th.axis, { w: 2 }); });
      L.PINPOINT.forEach((p, k) => { ctx.save(); ctx.fillStyle = VCS.rgba(AMBER, 0.14); ctx.fillRect(80, 150 + k * 52, 840, 42); ctx.restore(); plot.label(ctx, `${k + 1}. ${p}`, 96, 176 + k * 52, { size: 13, weight: 700 }); });
      calc.textContent = '“To the best of our knowledge, this has not been done before” — after a careful search';
    }
    function render(i, fr) { draw(i, fr); }
    kit.slider(ctrl, 'Study 4 standard error', 0.3, 3, 0.1, se4, v => { se4 = Math.round(v * 10) / 10; kit.setFrames(build(), true); }, v => v.toFixed(1));
    return { frames: build(), render };
  });
})();
