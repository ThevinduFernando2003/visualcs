/* VisualCS simulation — work teams: group vs team synergy, the five team types and a multiteam system with boundary spanners, the team effectiveness model with a trust slider, personality composition and the minimum-agreeableness effect, the team-size curve, the task-conflict inverted U, and the three tests for using a team (all from VCS.ob) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('work-teams', function (kit) {
    const O = VCS.ob, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Work teams');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', PURPLE = '#7c3aed', GREEN = '#16a34a', AMBER = '#d97706', RED = '#dc2626', SLATE = '#475569', CYAN = '#0891b2';
    let trust = 0.5;
    const tem = () => ({ ...O.TEM, context: O.TEM.context.map(([n, v]) => [n, n === 'Climate of trust' ? trust : v]) });
    const TESTS = [['Launch an app (needs engineering, design, marketing)', [true, true, true]], ['Each rep sells in their own region', [false, false, false]], ['Write a routine weekly report', [false, true, false]]];
    function build() {
      const f = [], e = O.effectiveness(tem());
      f.push({ s: 0, ph: 'gvt', t: 'Work group: performance = sum of inputs · work team: positive synergy', x: 'A team works interdependently towards a shared goal with mutual accountability and complementary skills, so the whole can exceed the sum of the parts.' });
      O.TEAM_TYPES.forEach((tt, k) => f.push({ s: 1, ph: 'types', k, t: `${tt[0]}: ${tt[1]} — ${tt[2]}`, x: k === 4 ? 'A multiteam system is a team of teams with a shared higher goal; boundary spanners coordinate the sub-teams so everyone else need not.' : 'Choose the team form that fits the task: suggestions, autonomy, cross-disciplinary work or distance.' }));
      f.push({ s: 2, ph: 'tem', t: `Team effectiveness model: context ${e.context}, composition ${e.composition}, process ${e.process} → ${e.overall} (weakest: ${e.weakest})`, x: 'Context (resources, leadership, trust, rewards), composition (who is on the team) and process (how they work) together decide effectiveness. Move the trust slider.' });
      f.push({ s: 3, ph: 'comp', bad: false, t: 'Composition: mean conscientiousness and openness, and the MINIMUM agreeableness', x: 'Teams with higher average conscientiousness and openness do better; one highly disagreeable member drags everyone down through emotional contagion.' });
      f.push({ s: 3, ph: 'comp', bad: true, t: 'Swap in one disagreeable analyst (A = 2.0): the averages barely move, the floor collapses', x: 'Averages hide weak links. Put the most able, experienced and conscientious people in the central roles.' });
      f.push({ s: 3, ph: 'size', t: 'Team size: output peaks at about seven members (toy model)', x: 'Each extra member adds hands but costs coordination and loafing. Most effective teams have five to nine members — use the smallest number that can do the job.' });
      f.push({ s: 4, ph: 'conf', t: 'Task conflict: moderate is best; relationship conflict always hurts', x: 'Debating the work (task conflict) stimulates critical thinking on non-routine tasks; too little breeds complacency, too much paralysis. Personal animosity is dysfunctional.' });
      TESTS.forEach(([d, t], k) => f.push({ s: 5, ph: 'tests', k, t: `${d} → ${O.useTeam(...t) ? 'use a team' : 'leave it to individuals'}`, x: 'Three tests: is the work done better by more than one person? does it create a common purpose? are members interdependent? Then select, train and reward team players.', end: k === TESTS.length - 1 }));
      return f;
    }
    function draw(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), e = O.effectiveness(tem());
      head.innerHTML = `<span class="ht-pill">trust ${trust}</span><span class="ht-pill b">effectiveness ${e.overall}</span><span class="ht-pill g">weakest ${e.weakest}</span>`;
      if (fr.ph === 'gvt') {
        const stack = (x, vals, total, c, n, extra) => { let y = 360; vals.forEach((v, k) => { ctx.save(); ctx.fillStyle = VCS.rgba(c, 0.45 + k * 0.1); ctx.fillRect(x, y - v * 60, 160, v * 60 - 2); ctx.restore(); y -= v * 60; }); if (extra) { ctx.save(); ctx.fillStyle = VCS.rgba(GREEN, 0.85); ctx.fillRect(x, y - extra * 60, 160, extra * 60); ctx.restore(); plot.label(ctx, 'synergy', x + 80, y - extra * 30 + 5, { size: 13, weight: 800, align: 'center', color: '#fff' }); } plot.label(ctx, `${total}`, x + 80, 360 - total * 60 - 10, { size: 18, weight: 800, align: 'center' }); plot.label(ctx, n, x + 80, 390, { size: 14, weight: 800, align: 'center' }); };
        plot.line(ctx, [[150, 360], [850, 360]], th.axis, 1.5);
        stack(250, [1, 1, 1, 1], 4, SLATE, 'Work group: Σ inputs'); stack(590, [1, 1, 1, 1], 5, BLUE, 'Work team: > Σ inputs', 1);
        calc.textContent = 'group: share information, individual accountability · team: collective goal, mutual accountability, complementary skills'; return;
      }
      if (fr.ph === 'types') {
        if (fr.k === 4) {
          [['Ambulance crew', 120], ['Emergency room', 420], ['Recovery ward', 720]].forEach(([n, x], k) => { for (let m = 0; m < 4; m++) plot.circle(ctx, x + 40 + (m % 2) * 60, 230 + Math.floor(m / 2) * 60, 16, [RED, BLUE, GREEN][k], { fill: VCS.rgba([RED, BLUE, GREEN][k], 0.7) }); plot.label(ctx, n, x + 70, 340, { size: 14, weight: 800, align: 'center' }); });
          [[260, 400], [560, 700]].forEach(([a, b]) => { plot.circle(ctx, (a + b) / 2, 260, 14, AMBER, { fill: AMBER }); plot.line(ctx, [[a, 260], [b, 260]], AMBER, 2.5, [6, 3]); });
          plot.label(ctx, 'boundary spanners', 480, 220, { size: 12.5, weight: 800, align: 'center', color: AMBER });
          ctx.save(); ctx.fillStyle = VCS.rgba(PURPLE, 0.8); ctx.fillRect(330, 50, 340, 60); ctx.restore(); plot.label(ctx, 'Shared goal: save the patient', 500, 86, { size: 16, weight: 800, align: 'center', color: '#fff' });
          calc.textContent = 'multiteam system = interdependent teams + a superordinate goal'; return;
        }
        O.TEAM_TYPES.slice(0, 4).forEach(([n, m, d], k) => { const x = 20 + k * 245, on = k === fr.k; ctx.save(); ctx.fillStyle = VCS.rgba([BLUE, GREEN, PURPLE, CYAN][k], on ? 0.8 : 0.12); ctx.fillRect(x, 80, 225, 260); ctx.restore(); plot.label(ctx, n, x + 112, 120, { size: 16, weight: 800, align: 'center', color: on ? '#fff' : th.text }); [m, d].forEach((s, q) => { const words = s.split(' '), lines = []; let cur = ''; words.forEach(w => { if ((cur + ' ' + w).length > 28) { lines.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w; }); lines.push(cur); lines.forEach((l, r) => plot.label(ctx, l, x + 112, 170 + q * 80 + r * 18, { size: 12, weight: q ? 500 : 700, align: 'center', color: on ? '#fff' : th.muted })); }); });
        calc.textContent = `${O.TEAM_TYPES[fr.k][0]}: ${O.TEAM_TYPES[fr.k][2]}`; return;
      }
      if (fr.ph === 'tem') {
        const T = tem(), cols = [['context', 'Context', BLUE, 20], ['composition', 'Composition', PURPLE, 345], ['process', 'Process', AMBER, 670]];
        cols.forEach(([key, n, c, x]) => { plot.label(ctx, `${n} — ${e[key]}`, x + 150, 30, { size: 15, weight: 800, align: 'center', color: e.weakest === key ? RED : c }); T[key].forEach(([f, v], k) => { const y = 46 + k * 50; ctx.save(); ctx.fillStyle = VCS.rgba('#94a3b8', 0.2); ctx.fillRect(x + 140, y + 10, 160, 26); ctx.fillStyle = VCS.rgba(c, 0.8); ctx.fillRect(x + 140, y + 10, v * 160, 26); ctx.restore(); plot.label(ctx, f, x + 132, y + 28, { size: 11.5, weight: 700, align: 'right' }); plot.label(ctx, String(v), x + 146 + v * 160, y + 28, { size: 11.5, weight: 800 }); }); });
        plot.label(ctx, `effectiveness = 0.3·${e.context} + 0.3·${e.composition} + 0.4·${e.process} = ${e.overall}`, 500, 400, { size: 15, weight: 800, align: 'center', color: GREEN });
        calc.textContent = `weakest category: ${e.weakest} — fix it first`; return;
      }
      if (fr.ph === 'comp') {
        const team = fr.bad ? O.TEAM.map((m, k) => (k === 0 ? [m[0], m[1], m[2], 2.0] : m)) : O.TEAM, c = O.composition(team);
        team.forEach(([n, Cn, Op, A], k) => { const x = 60 + k * 120; [[Cn, BLUE], [Op, PURPLE], [A, A < 3 ? RED : GREEN]].forEach(([v, col], q) => { ctx.save(); ctx.fillStyle = VCS.rgba(col, 0.8); ctx.fillRect(x + q * 30, 340 - v * 55, 26, v * 55); ctx.restore(); }); plot.label(ctx, n, x + 42, 362, { size: 12, weight: 700, align: 'center' }); });
        plot.line(ctx, [[40, 340 - c.minA * 55], [780, 340 - c.minA * 55]], RED, 2, [6, 4]); plot.label(ctx, `min A = ${c.minA}`, 790, 344 - c.minA * 55, { size: 13, weight: 800, color: RED });
        plot.label(ctx, `■ C mean ${c.C}`, 60, 30, { size: 13, weight: 800, color: BLUE }); plot.label(ctx, `■ O mean ${c.O}`, 230, 30, { size: 13, weight: 800, color: PURPLE }); plot.label(ctx, '■ agreeableness', 400, 30, { size: 13, weight: 800, color: GREEN });
        calc.textContent = `mean conscientiousness ${c.C} · mean openness ${c.O} · minimum agreeableness ${c.minA}`; return;
      }
      if (fr.ph === 'size') {
        const X = n => 90 + (n - 1) * 70, Y = v => 380 - v * 80;
        plot.line(ctx, [[X(1), Y(0)], [X(13), Y(0)]], th.axis, 1.5);
        ctx.save(); ctx.fillStyle = VCS.rgba(GREEN, 0.12); ctx.fillRect(X(5), Y(4.2), X(9) - X(5), Y(0) - Y(4.2)); ctx.restore(); plot.label(ctx, '5–9 members', (X(5) + X(9)) / 2, Y(4.2) + 18, { size: 12.5, weight: 800, align: 'center', color: GREEN });
        const pts = []; for (let n = 1; n <= 13; n++) pts.push([X(n), Y(O.teamOutput(n))]); plot.line(ctx, pts, BLUE, 3.5);
        for (let n = 1; n <= 13; n++) { plot.circle(ctx, X(n), Y(O.teamOutput(n)), n === 7 ? 8 : 4, n === 7 ? RED : BLUE, { fill: n === 7 ? RED : BLUE }); plot.label(ctx, String(n), X(n), Y(0) + 18, { size: 11.5, align: 'center', color: th.muted }); }
        plot.label(ctx, `peak n = 7 → ${O.teamOutput(7)}`, X(7) + 12, Y(O.teamOutput(7)) - 10, { size: 13, weight: 800, color: RED });
        calc.textContent = `output(n) = n(1.075 − 0.075n): 5 → ${O.teamOutput(5)}, 7 → ${O.teamOutput(7)}, 9 → ${O.teamOutput(9)}, 12 → ${O.teamOutput(12)}`; return;
      }
      if (fr.ph === 'conf') {
        const X = c => 100 + c * 800, Y = v => 380 - v * 300;
        plot.line(ctx, [[X(0), Y(0)], [X(1), Y(0)]], th.axis, 1.5);
        const pts = []; for (let c = 0; c <= 1.0001; c += 0.02) pts.push([X(c), Y(O.conflictPerf(c))]); plot.line(ctx, pts, GREEN, 3.5);
        [0.2, 0.5, 0.8].forEach(c => { plot.circle(ctx, X(c), Y(O.conflictPerf(c)), 7, c === 0.5 ? GREEN : AMBER, { fill: c === 0.5 ? GREEN : AMBER }); plot.label(ctx, `${O.conflictPerf(c)}`, X(c), Y(O.conflictPerf(c)) - 12, { size: 13, weight: 800, align: 'center' }); });
        plot.label(ctx, 'too little: complacency', X(0.02), Y(0.2), { size: 12.5, weight: 700, color: AMBER }); plot.label(ctx, 'too much: paralysis', X(0.98), Y(0.2), { size: 12.5, weight: 700, align: 'right', color: AMBER });
        plot.label(ctx, 'task conflict →', X(1), Y(0) + 22, { size: 12, align: 'right', color: th.muted }); plot.label(ctx, 'relationship conflict: harmful at any level', 500, 40, { size: 13, weight: 800, align: 'center', color: RED });
        calc.textContent = 'perf(c) = 1 − ((c − 0.5)/0.5)² — resolve conflict by discussing issues, not personalities'; return;
      }
      const Q = ['Better done by more than one person?', 'Creates a common purpose?', 'Members interdependent?'];
      TESTS.slice(0, fr.k + 1).forEach(([d, t], k) => { const y = 40 + k * 125, ok = O.useTeam(...t); plot.label(ctx, d, 30, y + 16, { size: 14, weight: 800 }); Q.forEach((q, j) => { const x = 30 + j * 268, y2 = y; ctx.save(); ctx.fillStyle = VCS.rgba(t[j] ? GREEN : RED, 0.2); ctx.fillRect(x, y2 + 28, 258, 44); ctx.restore(); plot.label(ctx, `${t[j] ? '✔' : '✘'} ${q}`, x + 8, y2 + 56, { size: 12, weight: 700, color: t[j] ? GREEN : RED }); }); plot.label(ctx, ok ? 'TEAM' : 'INDIVIDUALS', 960, y + 56, { size: 15, weight: 800, align: 'right', color: ok ? GREEN : SLATE }); });
      calc.textContent = 'all three tests must pass · then select, train and reward team players';
    }
    function render(i, fr) { draw(i, fr); }
    kit.slider(ctrl, 'climate of trust', 0, 1, 0.05, trust, v => { trust = Math.round(v * 100) / 100; kit.setFrames(build(), true); }, v => `${(+v).toFixed(2)}`);
    return { frames: build(), render };
  });
})();
