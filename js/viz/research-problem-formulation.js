/* VisualCS simulation — formulating a research problem: weighted trait scores for four candidate problems with ethical and researchability gates, what/why/how checks of problem statements, hypothesis kinds, and an elevator-pitch timer with a word-count slider (all from VCS.resprob) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('research-problem-formulation', function (kit) {
    const P = VCS.resprob, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'What, why, how — and is it worth it?');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#475569';
    let words = 120;
    const sc = P.CANDIDATES.map(c => P.score(c[1]));
    function build() {
      const f = [{ s: 1, ph: 'stage', t: 'Set the stage, then state the problem and its motivation', x: 'Background for readers from other fields; the general problem (what) and why it should be solved (why), often written together.' }];
      P.CANDIDATES.forEach((c, k) => f.push({ s: 2, ph: 'score', k, t: `“${c[0]}” → ${(sc[k].pct * 100).toFixed(0)}%${sc[k].reject ? ` — rejected: ${sc[k].reject}` : ''}`, x: 'Each candidate is rated 1–5 on the nine traits; relevance, researchability and manageability weigh 1.5×. Ethics and researchability are gates, not just points.' }));
      P.STATEMENTS.forEach((s, k) => { const c = P.check(s); f.push({ s: 3, ph: 'stmt', k, t: `Statement ${k + 1}: ${['what', 'why', 'how'].filter(x => c[x]).join(' + ') || 'no what, why or how'}`, x: c.what && c.why && c.how ? 'Says what will be done, why it matters and how — a usable problem statement.' : 'Missing parts: rewrite until the paragraph answers what, why and how.' }); });
      f.push({ s: 4, ph: 'hyp', t: 'Sharpen the problem into a hypothesis', x: 'Physical-world hypotheses ask whether something occurs, can be altered predictably or can be predicted; constructive ones propose new technology or theorems.' });
      f.push({ s: 5, ph: 'pitch', t: `Elevator pitch: ${words} words ≈ ${P.pitch(words).toFixed(0)} s at 150 wpm`, x: 'Aim for 30–60 seconds: enough to make the listener want a longer conversation. Move the slider.', end: true });
      return f;
    }
    function draw(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      head.innerHTML = `<span class="ht-pill">9 traits</span><span class="ht-pill b">best: auto-scaling ${(sc[1].pct * 100).toFixed(0)}%</span><span class="ht-pill g">pitch ${P.pitch(words).toFixed(0)} s</span>`;
      if (fr.ph === 'stage') {
        [['Background', 'context for any reader', SLATE], ['Problem (what)', 'the challenge', BLUE], ['Motivation (why)', 'felt need, impact', GREEN]].forEach(([n, d, c], k) => { const x = 70 + k * 300; ctx.save(); ctx.fillStyle = VCS.rgba(c, 0.85); ctx.fillRect(x, 130, 260, 120); ctx.restore(); plot.label(ctx, n, x + 130, 182, { size: 16, weight: 800, align: 'center', color: '#fff' }); plot.label(ctx, d, x + 130, 210, { size: 12.5, align: 'center', color: '#fff' }); if (k < 2) plot.arrow(ctx, x + 264, 190, x + 296, 190, th.axis, { w: 2 }); });
        plot.label(ctx, '“If you clearly understand the problem, half the problem is solved.”', 500, 320, { size: 14, weight: 700, align: 'center', color: th.muted });
        calc.textContent = 'A research problem justifies your contribution and gives focus, direction and goals'; return;
      }
      if (fr.ph === 'score') {
        P.CANDIDATES.forEach((c, k) => { if (k > fr.k) return; const y = 40 + k * 84, s = sc[k], col = s.reject ? RED : k === 1 ? GREEN : BLUE; plot.label(ctx, c[0], 40, y + 14, { size: 12.5, weight: k === fr.k ? 800 : 500 }); c[1].forEach((r, q) => { ctx.save(); ctx.fillStyle = VCS.rgba(q === 8 && r < 3 || q === 4 && r < 2 ? RED : SLATE, 0.15 + r * 0.15); ctx.fillRect(40 + q * 50, y + 24, 44, 34); ctx.restore(); plot.label(ctx, String(r), 62 + q * 50, y + 46, { size: 12, weight: 800, align: 'center' }); }); ctx.save(); ctx.fillStyle = VCS.rgba(col, 0.75); ctx.fillRect(520, y + 24, s.pct * 380, 34); ctx.restore(); plot.label(ctx, s.reject ? `${(s.pct * 100).toFixed(0)}% ✗ ${s.reject}` : `${(s.pct * 100).toFixed(0)}%`, 528, y + 46, { size: 12.5, weight: 800, color: '#fff' }); });
        ['Interest', 'Relevant', 'Clear', 'Focused', 'Research', 'R & D', 'Manage', 'Risk', 'Ethical'].forEach((n, q) => plot.label(ctx, n, 62 + q * 50, 32 + Math.min(P.CANDIDATES.length - 1, fr.k) * 84 + 76, { size: 9.5, align: 'center', color: th.muted }));
        calc.textContent = `ratings × weights [${P.W.join(', ')}] → ${(sc[fr.k].pct * 100).toFixed(0)}%`; return;
      }
      if (fr.ph === 'stmt') {
        const s = P.STATEMENTS[fr.k], c = P.check(s); let ln = '', y = 70; s.split(' ').forEach(w => { if ((ln + w).length > 90) { plot.label(ctx, ln, 500, y, { size: 14, align: 'center' }); ln = ''; y += 24; } ln += w + ' '; }); plot.label(ctx, ln, 500, y, { size: 14, align: 'center' });
        [['What', 'are you planning to do?', 'what'], ['Why', 'is it important?', 'why'], ['How', 'will you do it?', 'how']].forEach(([n, d, key], k) => { const x = 90 + k * 290, ok = c[key]; ctx.save(); ctx.fillStyle = VCS.rgba(ok ? GREEN : RED, 0.75); ctx.fillRect(x, 200, 240, 120); ctx.restore(); plot.label(ctx, `${n} ${ok ? '✓' : '✗'}`, x + 120, 248, { size: 20, weight: 800, align: 'center', color: '#fff' }); plot.label(ctx, d, x + 120, 280, { size: 12.5, align: 'center', color: '#fff' }); });
        calc.textContent = `what ${c.what ? '✓' : '✗'} · why ${c.why ? '✓' : '✗'} · how ${c.how ? '✓' : '✗'}`; return;
      }
      if (fr.ph === 'hyp') {
        P.HYP.forEach(([q, k2], k) => { const y = 40 + k * 66, col = k2 === 'Constructive' ? PURPLE : BLUE; ctx.save(); ctx.fillStyle = VCS.rgba(col, 0.14); ctx.fillRect(80, y, 840, 52); ctx.restore(); plot.label(ctx, q, 100, y + 32, { size: 14, weight: 700 }); plot.label(ctx, k2, 900, y + 32, { size: 13, weight: 800, align: 'right', color: col }); });
        calc.textContent = 'Then identify observable phenomena and the evidence: literature, proof, modelling, simulation, experiments'; return;
      }
      const t = P.pitch(words), X = s => 100 + s * 8;
      ctx.save(); ctx.fillStyle = VCS.rgba(GREEN, 0.15); ctx.fillRect(X(30), 120, X(60) - X(30), 90); ctx.restore();
      plot.line(ctx, [[X(0), 210], [X(100), 210]], th.axis, 2); for (let s = 0; s <= 100; s += 10) plot.label(ctx, `${s}s`, X(s), 232, { size: 11, align: 'center', color: th.muted });
      const ok = t >= 30 && t <= 60; ctx.save(); ctx.fillStyle = VCS.rgba(ok ? GREEN : t < 30 ? AMBER : RED, 0.85); ctx.fillRect(X(0), 140, Math.min(t, 100) * 8, 50); ctx.restore();
      plot.label(ctx, `${words} words → ${t.toFixed(0)} s`, X(0) + 10, 172, { size: 15, weight: 800, color: '#fff' }); plot.label(ctx, '30–60 s target', X(45), 112, { size: 12, weight: 700, align: 'center', color: GREEN });
      plot.label(ctx, ok ? 'Just right: hook them, then stop.' : t < 30 ? 'Too short to explain what, why and how.' : 'Too long: the lift doors have opened.', 500, 300, { size: 15, weight: 800, align: 'center', color: ok ? GREEN : RED });
      calc.textContent = `${words} / 150 × 60 = ${t.toFixed(1)} s`;
    }
    function render(i, fr) { draw(i, fr); }
    kit.slider(ctrl, 'pitch length (words)', 40, 250, 10, words, v => { words = Math.round(v); kit.setFrames(build(), true); }, v => `${Math.round(v)}`);
    return { frames: build(), render };
  });
})();
