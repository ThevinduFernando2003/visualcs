/* VisualCS simulation — research methodology: the scientific-method cycle, natures of research, quantitative vs qualitative, choosing a method for five questions, and a sample-size curve (Cochran with finite-population correction) driven by a margin-of-error slider (all from VCS.resmeth) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('research-methodology', function (kit) {
    const M = VCS.resmeth, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Match the method to the question');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#475569';
    const MC = { Experiment: GREEN, Survey: AMBER, 'Case study': RED, 'Action research': PURPLE };
    let e = 0.05; const N = 2000, RATE = 0.3;
    function build() {
      const s = M.sampleSize(e, { N }), f = [];
      M.SCI.forEach((st, k) => f.push({ s: 1, ph: 'sci', k, t: `Scientific method ${k + 1}: ${st}`, x: 'Steps 2–4 repeat with modifications until results reach consistent agreement; only then are findings published.' }));
      f.push({ s: 2, ph: 'nature', t: 'Classify by area, approach and nature', x: 'Area: the field (caching, AI, cryptography). Approach: the methods (case study, experiment, proof). Nature: one of eight aims below.' });
      f.push({ s: 3, ph: 'qq', t: 'Quantitative vs qualitative', x: 'Quantitative measures and tests hypotheses (consistency, accuracy, reproducibility); qualitative seeks understanding from words and cases; mixed methods combine them.' });
      M.QUESTIONS.forEach((q, k) => f.push({ s: 4, ph: 'pick', k, t: `“${q}” → ${M.methodFor(q)}`, x: M.METHODS.find(m => m[0] === M.methodFor(q))[1] + '.' }));
      f.push({ s: 5, ph: 'size', t: `Survey of ${N} staff at ±${(e * 100).toFixed(1)}%: ${s.need} responses, ${M.invites(s.need, RATE)} invitations`, x: 'Cochran n₀ = z²p(1−p)/e², corrected for the finite population, then divided by the 30% response rate. Move the margin slider.', end: true });
      return f;
    }
    function draw(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), s = M.sampleSize(e, { N });
      head.innerHTML = `<span class="ht-pill">4 methods</span><span class="ht-pill b">±${(e * 100).toFixed(1)}%</span><span class="ht-pill g">n = ${s.need}</span>`;
      if (fr.ph === 'sci') {
        const cx = 500, cy = 200, r = 140;
        M.SCI.forEach((st, k) => { const a = -Math.PI / 2 + k * 2 * Math.PI / 6, x = cx + r * Math.cos(a) * 1.9, y = cy + r * Math.sin(a), on = k === fr.k; ctx.save(); ctx.fillStyle = VCS.rgba(k >= 1 && k <= 4 ? BLUE : SLATE, on ? 0.9 : 0.2); ctx.fillRect(x - 120, y - 24, 240, 48); ctx.restore(); const w = st.split(' '), h = Math.ceil(w.length / 2); plot.label(ctx, w.slice(0, h).join(' '), x, y - 3, { size: 11.5, weight: 700, align: 'center', color: on ? '#fff' : th.text }); plot.label(ctx, w.slice(h).join(' '), x, y + 13, { size: 11.5, weight: 700, align: 'center', color: on ? '#fff' : th.text }); });
        plot.label(ctx, '↻ repeat 2–4', cx, cy + 5, { size: 15, weight: 800, align: 'center', color: BLUE });
        calc.textContent = `step ${fr.k + 1}/6: ${M.SCI[fr.k]}`; return;
      }
      if (fr.ph === 'nature') {
        M.NATURE.forEach(([n, d], k) => { const col = k % 2, row = k >> 1, x = 40 + col * 470, y = 30 + row * 86; ctx.save(); ctx.fillStyle = VCS.rgba(PURPLE, 0.12 + 0.08 * row); ctx.fillRect(x, y, 450, 72); ctx.restore(); plot.label(ctx, n, x + 16, y + 28, { size: 14, weight: 800, color: PURPLE }); plot.label(ctx, d, x + 16, y + 52, { size: 12 }); });
        calc.textContent = 'area · approach · nature'; return;
      }
      if (fr.ph === 'qq') {
        [['Quantitative', ['Measurement', 'From the natural sciences', 'Tests hypotheses', 'Consistency and accuracy', 'Reproducible'], BLUE], ['Qualitative', ['Words, cases, observation', 'Case studies and interviews', 'Builds understanding', 'Context and complexity', 'Hard to repeat'], GREEN]].forEach(([n, l, c], k) => { const x = 80 + k * 440; ctx.save(); ctx.fillStyle = VCS.rgba(c, 0.85); ctx.fillRect(x, 40, 400, 290); ctx.restore(); plot.label(ctx, n, x + 200, 80, { size: 18, weight: 800, align: 'center', color: '#fff' }); l.forEach((t, q) => plot.label(ctx, t, x + 200, 130 + q * 40, { size: 14, align: 'center', color: '#fff' })); });
        plot.label(ctx, 'mixed methods', 500, 370, { size: 14, weight: 800, align: 'center', color: AMBER });
        calc.textContent = 'confirm or test (quantitative) · understand (qualitative)'; return;
      }
      if (fr.ph === 'pick') {
        Object.keys(MC).forEach((m, k) => { const x = 60 + k * 230; ctx.save(); ctx.fillStyle = VCS.rgba(MC[m], M.methodFor(M.QUESTIONS[fr.k]) === m ? 0.9 : 0.18); ctx.fillRect(x, 250, 210, 70); ctx.restore(); plot.label(ctx, m, x + 105, 291, { size: 15, weight: 800, align: 'center', color: M.methodFor(M.QUESTIONS[fr.k]) === m ? '#fff' : th.muted }); });
        M.QUESTIONS.forEach((q, k) => { if (k > fr.k) return; plot.label(ctx, `${k === fr.k ? '▶ ' : ''}${q}`, 60, 40 + k * 36, { size: 13, weight: k === fr.k ? 800 : 400, color: k === fr.k ? MC[M.methodFor(q)] : th.muted }); });
        calc.textContent = `→ ${M.methodFor(M.QUESTIONS[fr.k])}`; return;
      }
      const X = m => 100 + (m - 0.01) / 0.09 * 820, Y = n => 340 - n / 2000 * 300;
      plot.line(ctx, [[100, 340], [920, 340]], th.axis, 1.5); plot.line(ctx, [[100, 340], [100, 30]], th.axis, 1.5);
      [0.01, 0.03, 0.05, 0.07, 0.1].forEach(m => plot.label(ctx, `±${Math.round(m * 100)}%`, X(m), 360, { size: 11, align: 'center', color: th.muted })); [0, 500, 1000, 1500, 2000].forEach(n => plot.label(ctx, String(n), 92, Y(n) + 4, { size: 11, align: 'right', color: th.muted }));
      const pts = [], ptsInf = []; for (let m = 0.012; m <= 0.1; m += 0.002) { pts.push([X(m), Y(M.sampleSize(m, { N }).n)]); ptsInf.push([X(m), Y(Math.min(M.sampleSize(m).n, 2000))]); }
      plot.line(ctx, ptsInf, SLATE, 1.5, [5, 4]); plot.line(ctx, pts, BLUE, 3);
      plot.point(ctx, X(e), Y(s.n), 'circle', RED, 8); plot.label(ctx, `n = ${s.need}`, X(e) + 12, Y(s.n) - 10, { size: 14, weight: 800, color: RED });
      plot.label(ctx, `N = ${N} (corrected)`, 900, 60, { size: 12, weight: 700, align: 'right', color: BLUE }); plot.label(ctx, 'infinite population', 900, 80, { size: 12, align: 'right', color: SLATE });
      plot.label(ctx, 'responses', 108, 26, { size: 11.5, color: th.muted }); plot.label(ctx, 'margin of error →', 920, 384, { size: 11.5, align: 'right', color: th.muted });
      calc.textContent = `n₀ = 1.96²×0.25/${e.toFixed(3)}² = ${s.n0.toFixed(1)} → n = ${s.n.toFixed(1)} → ${s.need} responses → ${M.invites(s.need, RATE)} invitations at 30%`;
    }
    function render(i, fr) { draw(i, fr); }
    kit.slider(ctrl, 'margin of error', 0.015, 0.1, 0.005, e, v => { e = Math.round(v * 1000) / 1000; kit.setFrames(build(), true); }, v => `±${(v * 100).toFixed(1)}%`);
    return { frames: build(), render };
  });
})();
