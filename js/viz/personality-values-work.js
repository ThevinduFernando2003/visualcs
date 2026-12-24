/* VisualCS simulation — personality and values at work: heredity and environment, an MBTI type from four preference scores, a Big Five and Dark Triad profile, situation strength with a slider, Rokeach values, Holland congruence on the RIASEC hexagon for five jobs, and Hofstede profiles (all from VCS.ob) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('personality-values-work', function (kit) {
    const O = VCS.ob, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Personality and values at work');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', PURPLE = '#7c3aed', GREEN = '#16a34a', AMBER = '#d97706', RED = '#dc2626', SLATE = '#475569', CYAN = '#0891b2';
    const HC = { R: RED, I: BLUE, A: PURPLE, S: GREEN, E: AMBER, C: SLATE };
    let sStr = 0.3;
    const MB = [4, -6, 3, -2], BIG5 = [['Extraversion', 3.4], ['Agreeableness', 3.9], ['Conscientiousness', 4.5], ['Emotional stability', 3.1], ['Openness', 4.2]], DARK = [['Machiavellianism', 2.1], ['Narcissism', 2.4], ['Psychopathy', 1.6]];
    function build() {
      const f = [];
      f.push({ s: 0, ph: 'det', t: 'Personality: stable traits shaped by heredity and environment', x: 'A characteristic shown consistently over time and across many situations is a trait. Personality is more changeable in adolescence and more stable in adults.' });
      f.push({ s: 1, ph: 'mbti', t: `MBTI: preference scores → ${O.mbti(MB)}`, x: 'One letter from each of four pairs gives 16 types. Popular for self-insight, but it forces continuous traits into boxes and predicts job performance poorly — not for selection.' });
      f.push({ s: 2, ph: 'big5', t: 'Big Five profile and Dark Triad scores (1–5)', x: 'Conscientiousness predicts performance in almost every job. The Dark Triad — Machiavellianism, narcissism, psychopathy — predicts manipulation, credit-taking and bullying.' });
      f.push({ s: 3, ph: 'sit', t: `Situation strength s = ${sStr}: the two people behave ${O.behaviour(0.9, 0.5, sStr)} and ${O.behaviour(0.2, 0.5, sStr)}`, x: 'behaviour = s·norm + (1 − s)·trait. In weak situations traits show; strong situations make everyone behave alike. Trait activation: some cues (commission pay) bring a trait (extraversion) out. Move the slider.' });
      f.push({ s: 4, ph: 'val', t: 'Rokeach: terminal values (ends) and instrumental values (means)', x: 'Values say what ought to be. People need a balance of end-states and the conduct used to reach them.' });
      O.JOBS.forEach(([n, c], k) => f.push({ s: 4, ph: 'hex', k, t: `${O.PERSON} person vs ${n} (${c}): congruence ${O.congruence(O.PERSON, c).C}/18`, x: 'Holland: adjacent types on the hexagon are similar, opposite types dissimilar. Weight letter matches 3, 2, 1 by 3 − distance.' }));
      f.push({ s: 5, ph: 'hof', t: 'Hofstede’s classic dimensions for five countries', x: 'Values are learned and shared, so national cultures differ in power distance, individualism, masculinity and uncertainty avoidance (plus long-term orientation and indulgence).', end: true });
      return f;
    }
    function hexPos(k, cx, cy, R) { const a = -Math.PI / 2 + k * Math.PI / 3; return [cx + R * Math.cos(a), cy + R * Math.sin(a)]; }
    function draw(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      head.innerHTML = `<span class="ht-pill">${O.mbti(MB)}</span><span class="ht-pill b">s = ${sStr}</span><span class="ht-pill g">${O.PERSON}</span>`;
      if (fr.ph === 'det') {
        [['Heredity', 'temperament, energy, rhythms', BLUE, 80], ['Environment', 'family, culture, experience', AMBER, 300]].forEach(([n, d, c, y]) => { ctx.save(); ctx.fillStyle = VCS.rgba(c, 0.75); ctx.fillRect(40, y - 40, 240, 80); ctx.restore(); plot.label(ctx, n, 160, y - 4, { size: 17, weight: 800, align: 'center', color: '#fff' }); plot.label(ctx, d, 160, y + 20, { size: 11.5, align: 'center', color: '#fff' }); plot.arrow(ctx, 280, y, 380, 190, c, { w: 2 }); });
        plot.circle(ctx, 450, 190, 70, PURPLE, { fill: VCS.rgba(PURPLE, 0.75) }); plot.label(ctx, 'Personality', 450, 196, { size: 15, weight: 800, align: 'center', color: '#fff' });
        const sits = ['meeting', 'deadline', 'lunch', 'client call', 'review', 'training'], rng = VCS.rng(5);
        plot.label(ctx, 'conscientious behaviour across situations', 760, 40, { size: 12, weight: 700, align: 'center', color: th.muted });
        sits.forEach((n, k) => { const y = 70 + k * 52, v = 0.78 + (rng.next() - 0.5) * 0.16; ctx.save(); ctx.fillStyle = VCS.rgba(GREEN, 0.7); ctx.fillRect(640, y, v * 300, 30); ctx.restore(); plot.label(ctx, n, 630, y + 20, { size: 12, align: 'right' }); });
        calc.textContent = 'consistent across situations and over time → a trait'; return;
      }
      if (fr.ph === 'mbti') {
        O.MBTI_PAIRS.forEach(([a, b], k) => { const y = 60 + k * 85, v = MB[k], x0 = 500; plot.label(ctx, a, 180, y + 24, { size: 26, weight: 800, align: 'center', color: v >= 0 ? BLUE : th.muted }); plot.label(ctx, b, 820, y + 24, { size: 26, weight: 800, align: 'center', color: v < 0 ? PURPLE : th.muted }); ctx.save(); ctx.fillStyle = VCS.rgba('#94a3b8', 0.25); ctx.fillRect(220, y, 560, 34); ctx.fillStyle = VCS.rgba(v >= 0 ? BLUE : PURPLE, 0.8); ctx.fillRect(v >= 0 ? x0 - v * 28 : x0, y, Math.abs(v) * 28, 34); ctx.restore(); plot.line(ctx, [[x0, y - 4], [x0, y + 38]], th.text, 2); plot.label(ctx, `${v > 0 ? '+' : ''}${v}`, v >= 0 ? x0 - v * 28 - 10 : x0 + Math.abs(v) * 28 + 10, y + 23, { size: 13, weight: 800, align: v >= 0 ? 'right' : 'left' }); });
        plot.label(ctx, O.mbti(MB), 500, 410, { size: 28, weight: 800, align: 'center', color: GREEN });
        calc.textContent = MB.map((v, k) => `${O.MBTI_PAIRS[k].join('/')} ${v > 0 ? '+' : ''}${v} → ${v >= 0 ? O.MBTI_PAIRS[k][0] : O.MBTI_PAIRS[k][1]}`).join(' · '); return;
      }
      if (fr.ph === 'big5') {
        const bars = (list, x0, c, title) => { plot.label(ctx, title, x0, 40, { size: 14, weight: 800, color: c }); list.forEach(([n, v], k) => { const y = 60 + k * 62; ctx.save(); ctx.fillStyle = VCS.rgba('#94a3b8', 0.2); ctx.fillRect(x0, y + 16, 250, 26); ctx.fillStyle = VCS.rgba(c, 0.8); ctx.fillRect(x0, y + 16, v / 5 * 250, 26); ctx.restore(); plot.label(ctx, n, x0, y + 10, { size: 12.5, weight: 700 }); plot.label(ctx, v.toFixed(1), x0 + v / 5 * 250 + 8, y + 34, { size: 12.5, weight: 800 }); }); };
        bars(BIG5, 80, BLUE, 'Big Five'); bars(DARK, 600, RED, 'Dark Triad');
        plot.label(ctx, 'conscientiousness → performance in almost all jobs', 80, 400, { size: 12.5, weight: 700, color: GREEN });
        calc.textContent = 'MBTI = types · Big Five = continuous traits with the best evidence · Dark Triad = undesirable traits'; return;
      }
      if (fr.ph === 'sit') {
        const X = s => 120 + s * 760, Y = v => 380 - v * 320;
        plot.line(ctx, [[X(0), Y(0)], [X(1), Y(0)]], th.axis, 1.5); plot.line(ctx, [[X(0), Y(0)], [X(0), Y(1)]], th.axis, 1.5);
        plot.label(ctx, 'situation strength s →', X(1), Y(0) + 26, { size: 12, align: 'right', color: th.muted }); plot.label(ctx, 'weak', X(0), Y(0) + 26, { size: 12, color: th.muted }); plot.label(ctx, 'behaviour', X(0) + 6, Y(1) - 6, { size: 12, color: th.muted });
        [[0.9, BLUE, 'high-trait person'], [0.2, AMBER, 'low-trait person']].forEach(([t, c, n]) => { const pts = []; for (let s = 0; s <= 1.0001; s += 0.05) pts.push([X(s), Y(O.behaviour(t, 0.5, s))]); plot.line(ctx, pts, c, 3); plot.label(ctx, n, X(0) + 8, Y(t) - 8, { size: 12, weight: 700, color: c }); plot.circle(ctx, X(sStr), Y(O.behaviour(t, 0.5, sStr)), 7, c, { fill: c }); });
        plot.line(ctx, [[X(sStr), Y(0)], [X(sStr), Y(1)]], GREEN, 2, [6, 4]); plot.label(ctx, `norm 0.5`, X(1) - 4, Y(0.5) - 8, { size: 12, align: 'right', color: th.muted });
        calc.textContent = `behaviour = ${sStr}·0.5 + ${(1 - sStr).toFixed(2)}·trait → ${O.behaviour(0.9, 0.5, sStr)} vs ${O.behaviour(0.2, 0.5, sStr)} (gap ${(O.behaviour(0.9, 0.5, sStr) - O.behaviour(0.2, 0.5, sStr)).toFixed(2)})`; return;
      }
      if (fr.ph === 'val') {
        [[O.TERMINAL, 'Terminal values — end-states', GREEN, 60], [O.INSTRUMENTAL, 'Instrumental values — means', BLUE, 540]].forEach(([list, n, c, x]) => { plot.label(ctx, n, x + 200, 40, { size: 15, weight: 800, align: 'center', color: c }); list.forEach((v, k) => { ctx.save(); ctx.fillStyle = VCS.rgba(c, 0.15); ctx.fillRect(x, 60 + k * 56, 400, 44); ctx.restore(); plot.label(ctx, v, x + 200, 88 + k * 56, { size: 14, weight: 700, align: 'center' }); }); });
        plot.arrow(ctx, 535, 215, 465, 215, th.muted, { w: 2, label: 'reach' });
        calc.textContent = 'terminal: what I want to achieve · instrumental: how I behave to get there'; return;
      }
      if (fr.ph === 'hex') {
        const cx = 260, cy = 220, R = 150, [jn, jc] = O.JOBS[fr.k], cg = O.congruence(O.PERSON, jc);
        O.RIASEC.forEach((L, k) => { const [x, y] = hexPos(k, cx, cy, R), [x2, y2] = hexPos(k + 1, cx, cy, R); plot.line(ctx, [[x, y], [x2, y2]], th.muted, 1.5); });
        O.RIASEC.forEach((L, k) => { const [x, y] = hexPos(k, cx, cy, R), pi = O.PERSON.indexOf(L), ji = jc.indexOf(L); plot.circle(ctx, x, y, 30, HC[L], { fill: VCS.rgba(HC[L], pi === 0 || ji === 0 ? 0.85 : 0.25) }); plot.label(ctx, L, x, y + 6, { size: 18, weight: 800, align: 'center', color: pi === 0 || ji === 0 ? '#fff' : HC[L] }); plot.label(ctx, O.RIASEC_NAME[L], x, y + (y < cy ? -38 : 50), { size: 11, align: 'center', color: th.muted }); });
        [0, 1, 2].forEach(q => { const a = hexPos(O.RIASEC.indexOf(O.PERSON[q]), cx, cy, R - 34), b = hexPos(O.RIASEC.indexOf(jc[q]), cx, cy, R - 34); if (O.PERSON[q] !== jc[q]) plot.arrow(ctx, a[0], a[1], b[0], b[1], [GREEN, AMBER, SLATE][q], { w: 3 - q * 0.7 }); });
        const rows = [['Letter', 'Person', 'Job', 'Distance', 'Score × w'], ...[0, 1, 2].map(q => [String(q + 1), O.PERSON[q], jc[q], String(O.hexDist(O.PERSON[q], jc[q])), `${cg.parts[q]} × ${3 - q}`])];
        plot.table(ctx, 470, 40, rows, { colW: [70, 80, 70, 90, 100], rowH: 36, head: true, size: 13 });
        O.JOBS.forEach(([n, c], k) => { const v = O.congruence(O.PERSON, c).C, y = 210 + k * 40; ctx.save(); ctx.fillStyle = VCS.rgba(k === fr.k ? GREEN : '#94a3b8', k === fr.k ? 0.8 : 0.4); ctx.fillRect(620, y, v * 17, 28); ctx.restore(); plot.label(ctx, `${n} (${c})`, 610, y + 19, { size: 12, weight: k === fr.k ? 800 : 500, align: 'right' }); plot.label(ctx, String(v), 628 + v * 17, y + 19, { size: 12, weight: 800 }); });
        calc.textContent = `C = 3·${cg.parts[0]} + 2·${cg.parts[1]} + 1·${cg.parts[2]} = ${cg.C} / 18`; return;
      }
      const X0 = 90, gw = 210; plot.line(ctx, [[60, 380], [960, 380]], th.axis, 1.5);
      const CC = [BLUE, RED, AMBER, GREEN, PURPLE];
      O.HOFSTEDE_DIMS.forEach((d, j) => { plot.label(ctx, d, X0 + j * gw + 80, 402, { size: 12, weight: 700, align: 'center' }); O.HOFSTEDE.forEach(([n, v], k) => { const h = v[j] * 3, x = X0 + j * gw + k * 33; ctx.save(); ctx.fillStyle = VCS.rgba(CC[k], 0.8); ctx.fillRect(x, 380 - h, 28, h); ctx.restore(); }); });
      O.HOFSTEDE.forEach(([n, v], k) => plot.label(ctx, `■ ${n}${k ? ` (${O.cultureDist(O.HOFSTEDE[0][1], v)} from USA)` : ''}`, 70 + k * 180, 30, { size: 12, weight: 700, color: CC[k] }));
      calc.textContent = O.HOFSTEDE.map(([n, v]) => `${n} ${v.join('/')}`).join(' · ');
    }
    function render(i, fr) { draw(i, fr); }
    kit.slider(ctrl, 'situation strength s', 0, 1, 0.05, sStr, v => { sStr = Math.round(v * 100) / 100; kit.setFrames(build(), true); }, v => `${(+v).toFixed(2)}`);
    return { frames: build(), render };
  });
})();
