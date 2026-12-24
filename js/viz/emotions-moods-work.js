/* VisualCS simulation — emotions and moods at work: emotion, feeling and mood time scales, a short PANAS score, daily and weekly patterns of positive affect, a day of affective events building a mood (λ slider), surface vs deep acting over a shift with emotional dissonance (k slider), and regulation strategies (all from VCS.ob) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('emotions-moods-work', function (kit) {
    const O = VCS.ob, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Emotions and moods at work');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', PURPLE = '#7c3aed', GREEN = '#16a34a', AMBER = '#d97706', RED = '#dc2626', SLATE = '#475569';
    let lambda = 0.7, kDeep = 0.6;
    const DAY = [[6, 0.15], [8, 0.3], [10, 0.5], [12, 0.6], [14, 0.62], [16, 0.66], [18, 0.72], [20, 0.75], [22, 0.6]];
    const WEEK = [['Mon', 0.45], ['Tue', 0.5], ['Wed', 0.52], ['Thu', 0.55], ['Fri', 0.66], ['Sat', 0.72], ['Sun', 0.7]];
    function build() {
      const f = [], m = O.moodTrace(lambda), s = O.labour('surface'), d = O.labour('deep', kDeep);
      f.push({ s: 0, ph: 'time', t: 'Emotion (≈ 6 s) → feeling (minutes) → mood (hours to days)', x: 'An emotion is an intense reaction to a trigger; a feeling is the emotion being processed; a mood is weaker, longer and needs no specific cause. Affect covers all three.' });
      f.push({ s: 1, ph: 'panas', t: `Short PANAS: positive affect ${O.panas().pa}/25, negative affect ${O.panas().na}/25`, x: 'Positive and negative affect are separate dimensions: high PA is enthusiasm, low PA boredom; high NA is anxiety, low NA calm.' });
      f.push({ s: 2, ph: 'src', t: 'Sources: positive affect rises through the day and peaks at the weekend', x: 'Who you are (personality, affect intensity, age, gender) and your circumstances (time, day, stress, sleep, exercise, social activity, blood sugar) shape moods. Weather matters little for most people. Patterns are illustrative.' });
      O.EVENTS.forEach((e, k) => f.push({ s: 3, ph: 'aet', k, t: `${e[0]} ${e[1]}: emotion ${e[2] > 0 ? '+' : ''}${e[2]} → mood ${m[k]}`, x: `Affective events theory: events trigger emotions, which accumulate into a mood that affects performance and satisfaction. mₜ = ${lambda}·mₜ₋₁ + ${(1 - lambda).toFixed(2)}·eₜ. Move λ for more or less inertia.` }));
      f.push({ s: 4, ph: 'lab', mode: 'surface', t: `Surface acting: felt emotion unchanged, total dissonance ${s.total}`, x: 'The display rule is a warm +0.6 on every call. Faking it leaves the gap between felt and displayed emotion — emotional dissonance — which builds towards exhaustion.' });
      f.push({ s: 4, ph: 'lab', mode: 'deep', t: `Deep acting (k = ${kDeep}): felt emotion moves towards the display, total dissonance ${d.total}`, x: 'Reappraising the caller’s anger changes the feeling itself, so the gap shrinks. Move k for how far deep acting shifts felt emotion.' });
      f.push({ s: 5, ph: 'reg', t: 'Regulating emotions: personal strategies and organisational support', x: 'Mindfulness, reappraisal, journaling, breathing, exercise, social support, boundaries, self-compassion and problem-solving; organisations add EI training, coaching, feedback, open communication and leadership modelling.', end: true });
      return f;
    }
    function draw(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), m = O.moodTrace(lambda);
      head.innerHTML = `<span class="ht-pill">λ ${lambda}</span><span class="ht-pill b">k ${kDeep}</span><span class="ht-pill g">mood ${m[m.length - 1]}</span>`;
      if (fr.ph === 'time') {
        const X = t => 90 + t * 8.4, Y = v => 340 - v * 260;
        plot.line(ctx, [[X(0), Y(0)], [X(100), Y(0)]], th.axis, 1.5);
        const em = [], fe = [], mo = []; for (let t = 0; t <= 100; t += 0.5) { em.push([X(t), Y(t >= 5 && t < 6.5 ? 1 : t >= 6.5 ? Math.max(0, 1 - (t - 6.5) * 2) : 0)]); fe.push([X(t), Y(t >= 5 ? 0.65 * Math.exp(-(t - 5) / 12) * Math.min(1, (t - 5) / 2) : 0)]); mo.push([X(t), Y(t >= 5 ? 0.35 * Math.min(1, (t - 5) / 15) * Math.exp(-Math.max(0, t - 40) / 60) : 0)]); }
        plot.line(ctx, em, RED, 3); plot.line(ctx, fe, AMBER, 3); plot.line(ctx, mo, BLUE, 4);
        plot.label(ctx, 'emotion: intense, ~6 seconds', X(9), Y(0.95), { size: 13, weight: 800, color: RED }); plot.label(ctx, 'feeling: processed, minutes', X(18), Y(0.55), { size: 13, weight: 800, color: AMBER }); plot.label(ctx, 'mood: weak, hours to days', X(50), Y(0.4), { size: 13, weight: 800, color: BLUE });
        plot.arrow(ctx, X(5), Y(0) + 40, X(5), Y(0) + 4, th.text, { w: 1.5 }); plot.label(ctx, 'trigger (a rude email)', X(5), Y(0) + 56, { size: 12, align: 'center' }); plot.label(ctx, 'time →', X(100), Y(0) + 24, { size: 12, align: 'right', color: th.muted });
        calc.textContent = 'emotions come first, feelings follow as the chemicals act, moods build from many feelings'; return;
      }
      if (fr.ph === 'panas') {
        const p = O.panas();
        [[O.PA_ITEMS, O.PANAS.pa, GREEN, 70, 'Positive affect'], [O.NA_ITEMS, O.PANAS.na, RED, 540, 'Negative affect']].forEach(([items, vals, c, x, n]) => { plot.label(ctx, `${n}: ${vals.reduce((a, b) => a + b, 0)} / 25`, x, 40, { size: 16, weight: 800, color: c }); items.forEach((w, k) => { const y = 64 + k * 62; ctx.save(); ctx.fillStyle = VCS.rgba('#94a3b8', 0.2); ctx.fillRect(x + 110, y, 250, 36); ctx.fillStyle = VCS.rgba(c, 0.8); ctx.fillRect(x + 110, y, vals[k] / 5 * 250, 36); ctx.restore(); plot.label(ctx, w, x + 100, y + 24, { size: 13, weight: 700, align: 'right' }); plot.label(ctx, String(vals[k]), x + 118 + vals[k] / 5 * 250, y + 24, { size: 13, weight: 800 }); }); });
        plot.label(ctx, `affect balance PA − NA = ${p.balance}`, 500, 400, { size: 16, weight: 800, align: 'center', color: BLUE });
        calc.textContent = `PA = ${O.PANAS.pa.join(' + ')} = ${p.pa} · NA = ${O.PANAS.na.join(' + ')} = ${p.na}`; return;
      }
      if (fr.ph === 'src') {
        const X = h => 70 + (h - 6) * 24, Y = v => 360 - v * 300;
        plot.line(ctx, [[X(6), Y(0)], [X(22), Y(0)]], th.axis, 1.5); plot.line(ctx, DAY.map(([h, v]) => [X(h), Y(v)]), GREEN, 3); DAY.forEach(([h, v]) => { plot.circle(ctx, X(h), Y(v), 4, GREEN, { fill: GREEN }); plot.label(ctx, `${h}:00`, X(h), Y(0) + 18, { size: 11, align: 'center', color: th.muted }); });
        plot.label(ctx, 'positive affect over a day', X(6), 40, { size: 13, weight: 800, color: GREEN });
        WEEK.forEach(([d, v], k) => { const x = 560 + k * 60, h = v * 300; ctx.save(); ctx.fillStyle = VCS.rgba(k >= 4 ? AMBER : BLUE, 0.75); ctx.fillRect(x, 360 - h, 44, h); ctx.restore(); plot.label(ctx, d, x + 22, 378, { size: 12, weight: 700, align: 'center' }); });
        plot.label(ctx, 'positive affect by day of week', 560, 40, { size: 13, weight: 800, color: AMBER });
        calc.textContent = 'lowest early morning and on Monday · highest later in the day and at the weekend (illustrative shape)'; return;
      }
      if (fr.ph === 'aet') {
        const n = O.EVENTS.length, X = k => 100 + k * 100, Y = v => 220 - v * 170;
        plot.line(ctx, [[60, Y(0)], [960, Y(0)]], th.axis, 1.5);
        O.EVENTS.forEach(([t, name, e], k) => { const on = k <= fr.k; plot.label(ctx, t, X(k), 410, { size: 11.5, align: 'center', color: th.muted }); if (!on) return; plot.line(ctx, [[X(k), Y(0)], [X(k), Y(e)]], e >= 0 ? GREEN : RED, 6); plot.label(ctx, name.length > 18 ? name.slice(0, 17) + '…' : name, X(k), e >= 0 ? Y(e) - 10 : Y(e) + 20, { size: 10.5, weight: k === fr.k ? 800 : 500, align: 'center' }); });
        const pts = m.slice(0, fr.k + 1).map((v, k) => [X(k), Y(v)]); plot.line(ctx, [[X(0) - 60, Y(0)], ...pts], BLUE, 3.5); pts.forEach(([x, y]) => plot.circle(ctx, x, y, 5, BLUE, { fill: BLUE }));
        plot.label(ctx, '| emotion (event)', 70, 40, { size: 12, weight: 800, color: SLATE }); plot.label(ctx, '— mood', 210, 40, { size: 12, weight: 800, color: BLUE });
        { const ev = O.EVENTS[fr.k][2]; calc.textContent = `m = ${lambda}·${fr.k ? m[fr.k - 1] : 0} + ${(1 - lambda).toFixed(2)}·${ev < 0 ? `(${ev})` : ev} = ${m[fr.k]}`; } return;
      }
      if (fr.ph === 'lab') {
        const L = O.labour(fr.mode, kDeep), X = k => 110 + k * 105, Y = v => 220 - v * 160;
        plot.line(ctx, [[70, Y(0)], [950, Y(0)]], th.axis, 1.5); plot.line(ctx, [[70, Y(O.DISPLAY)], [950, Y(O.DISPLAY)]], GREEN, 2.5, [8, 4]); plot.label(ctx, 'display rule +0.6', 945, Y(O.DISPLAY) - 8, { size: 12, weight: 700, align: 'right', color: GREEN });
        O.FELT.forEach((f0, k) => { const f1 = L.felt[k]; ctx.save(); ctx.fillStyle = VCS.rgba(RED, 0.18); ctx.fillRect(X(k) - 18, Math.min(Y(f1), Y(O.DISPLAY)), 36, Math.abs(Y(f1) - Y(O.DISPLAY))); ctx.restore(); if (fr.mode === 'deep') { plot.circle(ctx, X(k), Y(f0), 6, th.muted, { fill: VCS.rgba('#94a3b8', 0.6) }); plot.arrow(ctx, X(k), Y(f0), X(k), Y(f1) + (f1 > f0 ? 8 : -8), PURPLE, { w: 1.5 }); } plot.circle(ctx, X(k), Y(f1), 8, PURPLE, { fill: PURPLE }); plot.label(ctx, L.d[k].toFixed(2), X(k), 400, { size: 12, weight: 700, align: 'center', color: RED }); plot.label(ctx, `call ${k + 1}`, X(k), 380, { size: 11, align: 'center', color: th.muted }); });
        plot.label(ctx, `${fr.mode === 'deep' ? 'Deep' : 'Surface'} acting — total dissonance ${L.total}`, 500, 36, { size: 17, weight: 800, align: 'center', color: fr.mode === 'deep' ? GREEN : RED });
        calc.textContent = `dissonance = |0.6 − felt| per call → Σ = ${L.total} (surface ${O.labour('surface').total} vs deep ${O.labour('deep', kDeep).total})`; return;
      }
      const P = ['Mindfulness', 'Cognitive reappraisal', 'Journaling', 'Breathing', 'Physical activity', 'Social support', 'Boundaries', 'Self-compassion', 'Problem-solving'], Q = ['EI training', 'Coaching & mentoring', 'Feedback loops', 'Open communication', 'Mindfulness programmes', 'Team-building', 'Leaders model EI', 'Conflict-resolution training'];
      plot.label(ctx, 'Personal strategies', 250, 36, { size: 15, weight: 800, align: 'center', color: PURPLE }); plot.label(ctx, 'Organisational support', 750, 36, { size: 15, weight: 800, align: 'center', color: BLUE });
      P.forEach((n, k) => { const x = 40 + (k % 2) * 215, y = 56 + Math.floor(k / 2) * 66; ctx.save(); ctx.fillStyle = VCS.rgba(PURPLE, 0.16); ctx.fillRect(x, y, 200, 52); ctx.restore(); plot.label(ctx, n, x + 100, y + 31, { size: 13, weight: 700, align: 'center' }); });
      Q.forEach((n, k) => { const x = 540 + (k % 2) * 215, y = 56 + Math.floor(k / 2) * 66; ctx.save(); ctx.fillStyle = VCS.rgba(BLUE, 0.16); ctx.fillRect(x, y, 200, 52); ctx.restore(); plot.label(ctx, n, x + 100, y + 31, { size: 13, weight: 700, align: 'center' }); });
      calc.textContent = 'emotional intelligence: perceive, understand and regulate emotions — your own and others’';
    }
    function render(i, fr) { draw(i, fr); }
    kit.slider(ctrl, 'mood inertia λ', 0.3, 0.95, 0.05, lambda, v => { lambda = Math.round(v * 100) / 100; kit.setFrames(build(), true); }, v => `${(+v).toFixed(2)}`);
    kit.slider(ctrl, 'deep-acting shift k', 0, 1, 0.1, kDeep, v => { kDeep = Math.round(v * 10) / 10; kit.setFrames(build(), true); }, v => `${(+v).toFixed(1)}`);
    return { frames: build(), render };
  });
})();
