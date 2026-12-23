/* VisualCS simulation — stress management: the fast sympathetic and slower HPA responses, a life-events score building up event by event, Selye's three stages, the Yerkes–Dodson inverted U for simple and complex tasks with an arousal slider, coping styles, and three breathing patterns on a timeline (all from VCS.stressmgmt) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('stress-management', function (kit) {
    const S = VCS.stressmgmt, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Stress: response, measurement and management');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#475569';
    let ar = 0.55;
    const r = S.lcu(S.STUDENT);
    function build() {
      const f = [{ s: 1, ph: 'body', t: 'Two stress systems: fast adrenaline, slower cortisol', x: 'The sympathetic nervous system triggers fight-or-flight in seconds. The HPA axis (hypothalamus → pituitary → adrenal cortex) releases cortisol over minutes. The parasympathetic system calms the body afterwards.' }];
      S.STUDENT.forEach((e, k) => { const sub = S.lcu(S.STUDENT.slice(0, k + 1)); f.push({ s: 3, ph: 'srrs', k, t: `+ ${e} (${S.SRRS.find(s => s[0] === e)[1]}) → ${sub.total} life-change units (${sub.band})`, x: 'Holmes and Rahe weighted life events by the readjustment they demand. A year total of 150–299 is moderate risk and 300+ high risk of stress-related illness.' }); });
      S.GAS.forEach(([n, d], k) => f.push({ s: 2, ph: 'gas', k, t: `Selye’s GAS: ${n}`, x: d + '.' }));
      f.push({ s: 3, ph: 'yd', t: `Yerkes–Dodson: arousal ${ar} → simple task ${(S.performance(ar, 'simple') * 100).toFixed(0)}%, complex task ${(S.performance(ar, 'complex') * 100).toFixed(0)}%`, x: 'Performance rises with arousal to an optimum and then falls. Hard tasks peak at lower arousal than easy ones. Move the slider.' });
      S.COPING.forEach(([c, t], k) => f.push({ s: 4, ph: 'cope', k, t: `“${c}” → ${t}`, x: 'Problem-focused coping changes the situation; emotion-focused coping manages the feelings; avoidance gives short relief but usually makes stress worse.' }));
      f.push({ s: 5, ph: 'breath', t: 'Breathing patterns that switch on the parasympathetic system', x: 'Slow, structured breathing with long exhales lowers heart rate. 4-7-8 gives about 3 breaths a minute, box breathing 3.75, equal breathing 7.5.', end: true });
      return f;
    }
    function draw(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      head.innerHTML = `<span class="ht-pill">LCU ${r.total} (${r.band})</span><span class="ht-pill b">arousal ${ar}</span><span class="ht-pill g">complex task ${(S.performance(ar, 'complex') * 100).toFixed(0)}%</span>`;
      if (fr.ph === 'body') {
        const box = (x, y, w, t, s, c) => { ctx.save(); ctx.fillStyle = VCS.rgba(c, 0.15); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.fillRect(x, y, w, 64); ctx.strokeRect(x, y, w, 64); ctx.restore(); plot.label(ctx, t, x + w / 2, y + 28, { size: 14, weight: 800, align: 'center', color: c }); plot.label(ctx, s, x + w / 2, y + 48, { size: 11.5, align: 'center' }); };
        box(30, 168, 160, 'Stressor', 'exam tomorrow', SLATE); box(250, 168, 170, 'Hypothalamus', 'alarm signal', PURPLE);
        box(500, 60, 200, 'Sympathetic nerves', 'seconds', RED); box(760, 60, 210, 'Adrenaline', '↑ heart, breathing, energy', RED);
        box(500, 270, 200, 'Pituitary → adrenal cortex', 'minutes (HPA axis)', AMBER); box(760, 270, 210, 'Cortisol', 'energised → then exhausted', AMBER);
        plot.arrow(ctx, 190, 200, 250, 200, SLATE, { w: 2 }); plot.arrow(ctx, 420, 190, 500, 95, RED, { w: 2 }); plot.arrow(ctx, 420, 210, 500, 300, AMBER, { w: 2 }); plot.arrow(ctx, 700, 92, 760, 92, RED, { w: 2 }); plot.arrow(ctx, 700, 302, 760, 302, AMBER, { w: 2 });
        plot.label(ctx, 'parasympathetic “rest and digest” restores calm', 735, 200, { size: 13, weight: 800, align: 'center', color: GREEN });
        calc.textContent = 'Physical: racing heart, headaches, poor sleep · Emotional: anxiety, irritability, sadness'; return;
      }
      if (fr.ph === 'srrs') {
        const X = v => 120 + v / 350 * 800; let x0 = 120;
        [[150, 'moderate'], [300, 'high']].forEach(([v, n]) => { plot.line(ctx, [[X(v), 60], [X(v), 250]], th.muted, 1.5, [5, 4]); plot.label(ctx, `${v} — ${n}`, X(v) + 4, 70, { size: 12, weight: 700, color: th.muted }); });
        const cols = [RED, AMBER, GREEN, BLUE, PURPLE, SLATE, '#0891b2', '#db2777', '#65a30d'];
        S.STUDENT.slice(0, fr.k + 1).forEach((e, k) => { const v = S.SRRS.find(s => s[0] === e)[1], w = X(v) - 120; ctx.save(); ctx.fillStyle = VCS.rgba(cols[k], k === fr.k ? 0.9 : 0.55); ctx.fillRect(x0, 120, w, 70); ctx.restore(); plot.label(ctx, String(v), x0 + w / 2, 160, { size: 12, weight: 800, align: 'center', color: '#fff' }); x0 += w; });
        const sub = S.lcu(S.STUDENT.slice(0, fr.k + 1));
        plot.label(ctx, `total ${sub.total} → ${sub.band} risk (≈ ${sub.risk}%)`, 500, 240, { size: 16, weight: 800, align: 'center', color: sub.band === 'high' ? RED : sub.band === 'moderate' ? AMBER : GREEN });
        plot.label(ctx, `latest: ${S.STUDENT[fr.k]}`, 500, 290, { size: 13, align: 'center' });
        calc.textContent = `Σ LCU = ${S.STUDENT.slice(0, fr.k + 1).map(e => S.SRRS.find(s => s[0] === e)[1]).join(' + ')} = ${sub.total}`; return;
      }
      if (fr.ph === 'gas') {
        const X = t => 80 + t / 9 * 840, Y = v => 330 - v / 1.7 * 270;
        plot.line(ctx, [[80, 330], [920, 330]], th.axis, 1.5); plot.line(ctx, [[80, Y(1)], [920, Y(1)]], th.muted, 1, [4, 4]); plot.label(ctx, 'normal resistance', 916, Y(1) - 6, { size: 11.5, align: 'right', color: th.muted });
        [[0, 1, RED], [1, 6, AMBER], [6, 9, PURPLE]].forEach(([a, b, c], k) => { ctx.save(); ctx.fillStyle = VCS.rgba(c, k === fr.k ? 0.16 : 0.04); ctx.fillRect(X(a), 40, X(b) - X(a), 290); ctx.restore(); plot.label(ctx, S.GAS[k][0], (X(a) + X(b)) / 2, 60, { size: 15, weight: 800, align: 'center', color: c }); });
        const pts = []; for (let t = 0; t <= (fr.k === 0 ? 1 : fr.k === 1 ? 6 : 9); t += 0.05) pts.push([X(t), Y(S.gasLevel(t))]); plot.line(ctx, pts, BLUE, 3);
        plot.label(ctx, 'time under continued stress →', 916, 350, { size: 12, align: 'right', color: th.muted }); plot.label(ctx, 'resistance to stress', 90, 34, { size: 12, color: th.muted });
        calc.textContent = `${S.GAS[fr.k][0]}: ${S.GAS[fr.k][1]}`; return;
      }
      if (fr.ph === 'yd') {
        const X = a => 100 + a * 800, Y = p => 340 - p * 280;
        plot.line(ctx, [[100, 340], [900, 340]], th.axis, 1.5); plot.line(ctx, [[100, 340], [100, 40]], th.axis, 1.5);
        plot.label(ctx, 'arousal / stress →', 900, 362, { size: 12, align: 'right', color: th.muted }); plot.label(ctx, 'performance', 110, 34, { size: 12, color: th.muted });
        [['simple', BLUE], ['complex', RED]].forEach(([t, c]) => { const pts = []; for (let a = 0; a <= 1; a += 0.01) pts.push([X(a), Y(S.performance(a, t))]); plot.line(ctx, pts, c, 3); plot.label(ctx, `${t} task (best at ${S.OPT[t]})`, X(S.OPT[t]), Y(1) - 10, { size: 12.5, weight: 800, align: 'center', color: c }); plot.point(ctx, X(ar), Y(S.performance(ar, t)), 'circle', c, 8); });
        plot.line(ctx, [[X(ar), 340], [X(ar), 50]], GREEN, 1.5, [4, 3]); plot.label(ctx, 'bored', X(0.08), 330, { size: 11, color: th.muted }); plot.label(ctx, 'overwhelmed', X(0.92), 330, { size: 11, align: 'center', color: th.muted });
        calc.textContent = `P(a) = exp(−(a − a*)²/(2·0.2²)) · simple ${S.performance(ar, 'simple').toFixed(2)} · complex ${S.performance(ar, 'complex').toFixed(2)} (illustrative curve)`; return;
      }
      if (fr.ph === 'cope') {
        const cols = { 'Problem-focused': BLUE, 'Emotion-focused': GREEN, 'Avoidance (maladaptive)': RED }, xs = { 'Problem-focused': 40, 'Emotion-focused': 360, 'Avoidance (maladaptive)': 680 };
        Object.keys(cols).forEach(n => { ctx.save(); ctx.fillStyle = VCS.rgba(cols[n], 0.1); ctx.fillRect(xs[n], 60, 290, 300); ctx.restore(); plot.label(ctx, n, xs[n] + 145, 90, { size: 15, weight: 800, align: 'center', color: cols[n] }); });
        const cnt = {}; S.COPING.slice(0, fr.k + 1).forEach(([c, t], k) => { cnt[t] = (cnt[t] || 0) + 1; plot.label(ctx, c, xs[t] + 145, 110 + cnt[t] * 40, { size: 12.5, weight: k === fr.k ? 800 : 500, align: 'center', color: k === fr.k ? cols[t] : th.text }); });
        calc.textContent = `${S.COPING[fr.k][0]} → ${S.COPING[fr.k][1]}`; return;
      }
      const X = t => 200 + t / 38 * 740, PC = { inhale: BLUE, hold: AMBER, exhale: GREEN };
      S.BREATHING.forEach(([n, ph], k) => { const y = 70 + k * 100; plot.label(ctx, n, 190, y + 26, { size: 13, weight: 800, align: 'right' }); plot.label(ctx, `${S.perMinute(ph).toFixed(2)} breaths/min`, 190, y + 46, { size: 11.5, align: 'right', color: th.muted }); let t = 0; for (let rep = 0; t < 38; rep++) { ph.forEach(([p, d]) => { if (t >= 38) return; const w = Math.min(d, 38 - t); ctx.save(); ctx.fillStyle = VCS.rgba(PC[p], 0.6); ctx.fillRect(X(t), y, X(t + w) - X(t) - 1, 44); ctx.restore(); if (w >= 3) plot.label(ctx, `${p} ${d}`, X(t + w / 2), y + 27, { size: 10.5, weight: 700, align: 'center', color: '#fff' }); t += w; }); } });
      [0, 10, 20, 30].forEach(t => plot.label(ctx, `${t} s`, X(t), 380, { size: 11, align: 'center', color: th.muted }));
      calc.textContent = S.BREATHING.map(([n, ph]) => `${n}: 60/${ph.reduce((a, p) => a + p[1], 0)} = ${S.perMinute(ph).toFixed(2)}/min`).join(' · ');
    }
    function render(i, fr) { draw(i, fr); }
    kit.slider(ctrl, 'arousal', 0, 1, 0.05, ar, v => { ar = Math.round(v * 100) / 100; kit.setFrames(build(), true); }, v => `${v}`);
    return { frames: build(), render };
  });
})();
