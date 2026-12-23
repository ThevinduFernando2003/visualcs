/* VisualCS simulation — psychology foundations: the four goals as a staircase, research questions sorted by goal, a least-squares prediction of exam score from study hours with an hours slider, and a timeline from Plato to sociocultural psychology (all from VCS.psyfound) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('psychology-foundations', function (kit) {
    const P = VCS.psyfound, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Describe, explain, predict, influence');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const COLS = ['#2563eb', '#7c3aed', '#d97706', '#16a34a'], RED = '#dc2626';
    let hrs = 10;
    const f0 = P.fit();
    function build() {
      const f = [];
      P.GOALS.forEach(([g, q, aim, m], k) => f.push({ s: k + 1, ph: 'goal', k, t: `Goal ${k + 1}: ${g} — “${q}”`, x: `${aim}. Typical methods: ${m}.` }));
      P.QUESTIONS.forEach((q, k) => f.push({ s: 1 + P.classify(q), ph: 'cls', k, t: `“${q}” → ${P.GOALS[P.classify(q)][0]}`, x: 'The wording reveals the goal: how often / what → describe; why / cause → explain; will / likely → predict; reduce / improve → influence.' }));
      f.push({ s: 3, ph: 'fit', t: `Prediction: ${hrs} study hours → score ≈ ${f0.predict(hrs).toFixed(1)}`, x: `Least squares gives score = ${f0.a.toFixed(1)} + ${f0.b.toFixed(2)} × hours with r = ${f0.r.toFixed(2)}. A good prediction is not an explanation: an experiment would be needed to show that studying causes the higher score.` });
      P.HISTORY.forEach(([y, n, d], k) => f.push({ s: 5, ph: 'hist', k, t: `${n}`, x: d + '.', end: k === P.HISTORY.length - 1 }));
      return f;
    }
    function draw(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      head.innerHTML = `<span class="ht-pill">4 goals</span><span class="ht-pill b">${hrs} h → ${f0.predict(hrs).toFixed(0)}</span><span class="ht-pill g">r = ${f0.r.toFixed(2)}</span>`;
      if (fr.ph === 'goal') {
        P.GOALS.forEach(([g, q, aim, m], k) => { const x = 40 + k * 235, y = 300 - k * 70, on = k === fr.k; ctx.save(); ctx.fillStyle = VCS.rgba(COLS[k], on ? 0.85 : k < fr.k ? 0.35 : 0.1); ctx.fillRect(x, y, 220, 380 - y); ctx.restore(); plot.label(ctx, g, x + 110, y + 30, { size: 17, weight: 800, align: 'center', color: on ? '#fff' : th.text }); plot.label(ctx, q, x + 110, y + 56, { size: 12, align: 'center', color: on ? '#fff' : th.muted }); });
        calc.textContent = `${P.GOALS[fr.k][0]}: ${P.GOALS[fr.k][2]} — ${P.GOALS[fr.k][3]}`; return;
      }
      if (fr.ph === 'cls') {
        P.GOALS.forEach(([g], k) => { ctx.save(); ctx.fillStyle = VCS.rgba(COLS[k], 0.12); ctx.fillRect(30 + k * 240, 230, 220, 150); ctx.restore(); plot.label(ctx, g, 140 + k * 240, 256, { size: 15, weight: 800, align: 'center', color: COLS[k] }); });
        const cnt = [0, 0, 0, 0];
        P.QUESTIONS.slice(0, fr.k + 1).forEach((q, k) => { const g = P.classify(q), on = k === fr.k; plot.label(ctx, (q.length > 34 ? q.slice(0, 33) + '…' : q), 140 + g * 240, 290 + cnt[g]++ * 26, { size: 11.5, weight: on ? 800 : 500, align: 'center', color: on ? RED : th.text }); });
        plot.label(ctx, `“${P.QUESTIONS[fr.k]}”`, 500, 110, { size: 15, weight: 800, align: 'center' });
        plot.arrow(ctx, 500, 130, 140 + P.classify(P.QUESTIONS[fr.k]) * 240, 222, RED, { w: 2 });
        calc.textContent = `cue words → ${P.GOALS[P.classify(P.QUESTIONS[fr.k])][0]}`; return;
      }
      if (fr.ph === 'fit') {
        const X = h => 100 + h / 15 * 800, Y = s => 360 - (s - 30) / 70 * 320;
        plot.line(ctx, [[100, 360], [900, 360]], th.axis, 1.5); plot.line(ctx, [[100, 360], [100, 30]], th.axis, 1.5);
        [0, 3, 6, 9, 12, 15].forEach(h => plot.label(ctx, `${h}`, X(h), 380, { size: 11, align: 'center', color: th.muted })); [40, 60, 80, 100].forEach(s => plot.label(ctx, `${s}`, 92, Y(s) + 4, { size: 11, align: 'right', color: th.muted }));
        plot.label(ctx, 'study hours per week', 900, 396, { size: 12, align: 'right', color: th.muted }); plot.label(ctx, 'exam score', 110, 26, { size: 12, color: th.muted });
        plot.line(ctx, [[X(0), Y(f0.predict(0))], [X(15), Y(f0.predict(15))]], COLS[2], 2.5);
        P.STUDY.forEach(([h, s]) => plot.point(ctx, X(h), Y(s), 'circle', COLS[0], 6));
        const yp = f0.predict(hrs); plot.line(ctx, [[X(hrs), 360], [X(hrs), Y(yp)], [100, Y(yp)]], RED, 1.5, [4, 4]); plot.point(ctx, X(hrs), Y(yp), 'circle', RED, 8); plot.label(ctx, `${hrs} h → ${yp.toFixed(1)}`, X(hrs) + 12, Y(yp) + 20, { size: 13, weight: 800, color: RED });
        calc.textContent = `ŷ = ${f0.a.toFixed(2)} + ${f0.b.toFixed(3)} × ${hrs} = ${yp.toFixed(2)} · r = ${f0.r.toFixed(3)} (prediction, not proof of cause)`; return;
      }
      const X = y => (y < 1600 ? 60 + (y + 450) / 2050 * 220 : 330 + (y - 1600) / 400 * 620);
      plot.line(ctx, [[60, 200], [950, 200]], th.axis, 2); plot.line(ctx, [[300, 185], [310, 215]], th.muted, 2); plot.line(ctx, [[310, 185], [320, 215]], th.muted, 2);
      P.HISTORY.forEach(([y, n], k) => { if (k > fr.k) return; const x = X(y), on = k === fr.k, up = k % 2 === 0; plot.point(ctx, x, 200, 'circle', on ? RED : COLS[k % 4], on ? 9 : 6); plot.line(ctx, [[x, 200], [x, up ? 150 : 250]], th.muted, 1, [2, 3]); plot.label(ctx, n.split(' (')[0].split(' — ')[0], x, up ? 140 - (k % 4 === 0 ? 0 : 22) : 268 + (k % 4 === 1 ? 0 : 22), { size: on ? 13 : 11, weight: on ? 800 : 600, align: 'center', color: on ? RED : th.text }); });
      plot.label(ctx, P.HISTORY[fr.k][2], 500, 360, { size: 13.5, weight: 700, align: 'center', color: RED });
      calc.textContent = `${P.HISTORY[fr.k][1]}: ${P.HISTORY[fr.k][2]}`;
    }
    function render(i, fr) { draw(i, fr); }
    kit.slider(ctrl, 'study hours per week', 0, 15, 0.5, hrs, v => { hrs = v; kit.setFrames(build(), true); }, v => `${v} h`);
    return { frames: build(), render };
  });
})();
