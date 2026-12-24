/* VisualCS simulation — foundations of organisational behaviour: the functions of work and alienation, the three-level OB model, contributing disciplines, the Hawthorne result, the organisational iceberg and workforce metrics with a leavers slider (all from VCS.ob) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('org-behaviour-foundations', function (kit) {
    const O = VCS.ob, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Organisational behaviour foundations');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', PURPLE = '#7c3aed', SLATE = '#475569', GREEN = '#16a34a', AMBER = '#d97706', RED = '#dc2626', CYAN = '#0891b2';
    let leavers = 30;
    const box = (ctx, x, y, w, h, t, sub, c, on = true) => { ctx.save(); ctx.fillStyle = VCS.rgba(c, on ? 0.78 : 0.12); ctx.fillRect(x, y, w, h); ctx.restore(); plot.label(ctx, t, x + w / 2, y + (sub ? h / 2 - 4 : h / 2 + 5), { size: 14, weight: 800, align: 'center', color: on ? '#fff' : c }); if (sub) plot.label(ctx, sub, x + w / 2, y + h / 2 + 16, { size: 11.5, align: 'center', color: on ? '#fff' : c }); };
    const FUN = [['Economic', 'income'], ['Social', 'contact, belonging'], ['Status', 'standing in the community'], ['Identity', 'self-esteem, mastery']];
    const DISC = [['Psychology', 'individual'], ['Sociology', 'groups, systems'], ['Social psychology', 'group influence'], ['Anthropology', 'culture'], ['Political science', 'power']];
    const HAW = { weeks: [0, 2, 4, 6, 8, 10, 12], test: [100, 104, 107, 110, 113, 115, 116], control: [100, 103, 106, 108, 111, 113, 114] };
    function build() {
      const f = [];
      FUN.forEach((x, k) => f.push({ s: 0, ph: 'work', k, t: `Function of work ${k + 1}: ${x[0]} — ${x[1]}`, x: 'Work is activity that produces something of value for others. Take its functions away and people feel powerless, meaningless and normless: alienation.' }));
      [0, 1, 2].forEach(k => f.push({ s: 1, ph: 'levels', k, t: ['Individual level: personality, values, attitudes, emotions, perception', 'Group level: roles, norms, communication, leadership, conflict', 'Organisation level: structure, culture, HR practices, change'][k], x: 'OB studies three determinants of behaviour — individuals, groups and structure — and how inputs become processes and then outcomes.' }));
      f.push({ s: 2, ph: 'disc', t: 'OB is an applied behavioural science built on five disciplines', x: 'Psychology contributes most; sociology, social psychology, anthropology and political science add groups, influence, culture and power.' });
      f.push({ s: 3, ph: 'haw', t: 'Hawthorne (1924–1932): output rose in the test AND the control group', x: 'The lights were not the cause. Attention, feeling important, group pride — and, later analysis showed, pay — raised output. Being studied changes behaviour: the Hawthorne effect.' });
      f.push({ s: 4, ph: 'ice', t: 'The organisational iceberg: the formal tip and the hidden informal mass', x: 'What sinks ships is what sailors cannot see. Attitudes, norms, informal relationships and politics sit below the waterline. Because people differ, OB answers are contingent: x → y under z.' });
      f.push({ s: 5, ph: 'met', t: `Workforce metrics: absenteeism ${O.absenteeism(2875, 250, 230)}%, turnover ${O.turnover(leavers, 240, 260)}% (${leavers} leavers)`, x: 'Managers should use metrics rather than hunches. Turnover = leavers ÷ average headcount; absenteeism = days lost ÷ scheduled days. Move the slider.', end: true });
      return f;
    }
    function draw(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      head.innerHTML = `<span class="ht-pill">3 levels</span><span class="ht-pill b">5 disciplines</span><span class="ht-pill g">turnover ${O.turnover(leavers, 240, 260)}%</span>`;
      if (fr.ph === 'work') {
        FUN.forEach(([n, s], k) => box(ctx, 40 + k * 235, 60, 210, 90, n, s, [BLUE, PURPLE, AMBER, GREEN][k], k <= fr.k));
        plot.arrow(ctx, 500, 165, 500, 225, th.muted, { w: 1.5, label: 'if work provides none of these' });
        ['Powerlessness', 'Meaninglessness', 'Normlessness'].forEach((n, k) => box(ctx, 160 + k * 240, 250, 200, 60, n, '', RED, fr.k === 3));
        plot.label(ctx, 'Alienation', 500, 350, { size: 18, weight: 800, align: 'center', color: fr.k === 3 ? RED : th.muted });
        calc.textContent = `work = producing something of value for others · functions shown: ${FUN.slice(0, fr.k + 1).map(x => x[0]).join(', ')}`; return;
      }
      if (fr.ph === 'levels') {
        const cols = [['Inputs', 60], ['Processes', 380], ['Outcomes', 700]];
        cols.forEach(([n, x]) => plot.label(ctx, n, x + 120, 40, { size: 14, weight: 800, align: 'center', color: th.muted }));
        const rows = [['Individual', 'personality, values', 'emotions, perception', BLUE], ['Group', 'roles, norms', 'communication, leadership', PURPLE], ['Organisation', 'structure, culture', 'HR practices, change', SLATE]];
        rows.forEach(([n, a, b, c], k) => { const y = 60 + k * 100, on = k <= fr.k; box(ctx, 60, y, 240, 80, `${n} inputs`, a, c, on); box(ctx, 380, y, 240, 80, `${n} processes`, b, c, on); if (on) { plot.arrow(ctx, 300, y + 40, 380, y + 40, c, { w: 2 }); plot.arrow(ctx, 620, y + 40, 700, 200, c, { w: 2 }); } });
        box(ctx, 700, 140, 240, 120, 'Outcomes', 'performance · satisfaction · turnover · OCB', GREEN, fr.k === 2);
        calc.textContent = 'inputs → processes → outcomes, at the individual, group and organisation levels'; return;
      }
      if (fr.ph === 'disc') {
        plot.circle(ctx, 500, 215, 70, GREEN, { fill: VCS.rgba(GREEN, 0.8) }); plot.label(ctx, 'OB', 500, 222, { size: 24, weight: 800, align: 'center', color: '#fff' });
        DISC.forEach(([n, s], k) => { const a = -Math.PI / 2 + k * 2 * Math.PI / 5, x = 500 + Math.cos(a) * 270, y = 215 + Math.sin(a) * 160; plot.line(ctx, [[500 + Math.cos(a) * 72, 215 + Math.sin(a) * 72], [x, y]], th.muted, 1.5); box(ctx, x - 95, y - 28, 190, 56, n, s, [BLUE, PURPLE, CYAN, AMBER, RED][k]); });
        calc.textContent = 'psychology (largest) · sociology · social psychology · anthropology · political science (+ neuroscience)'; return;
      }
      if (fr.ph === 'haw') {
        const X = w => 120 + w * 62, Y = v => 380 - (v - 95) * 13;
        plot.line(ctx, [[X(0), Y(95)], [X(12.5), Y(95)]], th.axis, 1.5); plot.line(ctx, [[X(0), Y(95)], [X(0), Y(120)]], th.axis, 1.5);
        [100, 105, 110, 115, 120].forEach(v => plot.label(ctx, String(v), X(0) - 10, Y(v) + 4, { size: 11, align: 'right', color: th.muted }));
        HAW.weeks.forEach(w => plot.label(ctx, `wk ${w}`, X(w), Y(95) + 18, { size: 11, align: 'center', color: th.muted }));
        plot.line(ctx, HAW.weeks.map((w, k) => [X(w), Y(HAW.test[k])]), AMBER, 3); plot.line(ctx, HAW.weeks.map((w, k) => [X(w), Y(HAW.control[k])]), BLUE, 3, [6, 4]);
        plot.label(ctx, 'test group (lighting changed)', X(12), Y(116) - 12, { size: 12, weight: 700, align: 'right', color: AMBER }); plot.label(ctx, 'control group (no change)', X(12), Y(114) + 22, { size: 12, weight: 700, align: 'right', color: BLUE });
        plot.label(ctx, 'output index (illustrative)', X(0), 30, { size: 12, color: th.muted });
        calc.textContent = 'both groups improved → the cause was social: attention, recognition, pride (and pay) — the Hawthorne effect'; return;
      }
      if (fr.ph === 'ice') {
        const wl = 150; ctx.save(); ctx.fillStyle = VCS.rgba(CYAN, 0.12); ctx.fillRect(0, wl, 1000, 280); ctx.restore(); plot.line(ctx, [[0, wl], [1000, wl]], CYAN, 2, [8, 5]); plot.label(ctx, 'waterline', 990, wl - 6, { size: 11, align: 'right', color: CYAN });
        ctx.save(); ctx.fillStyle = VCS.rgba('#94a3b8', 0.55); ctx.beginPath(); ctx.moveTo(420, wl); ctx.lineTo(470, 40); ctx.lineTo(540, 60); ctx.lineTo(590, wl); ctx.lineTo(760, 330); ctx.lineTo(620, 420); ctx.lineTo(360, 420); ctx.lineTo(240, 320); ctx.closePath(); ctx.fill(); ctx.restore();
        ['Goals & strategy', 'Structure', 'Technology', 'Policies'].forEach((n, k) => plot.label(ctx, n, 505, 72 + k * 20, { size: 11.5, weight: 700, align: 'center' }));
        ['Attitudes & values', 'Perceptions & feelings', 'Group norms', 'Informal relationships', 'Power & politics'].forEach((n, k) => plot.label(ctx, n, 500, 200 + k * 36, { size: 14, weight: 800, align: 'center', color: '#1e293b' }));
        plot.label(ctx, 'FORMAL (visible)', 120, 90, { size: 14, weight: 800, color: SLATE }); plot.label(ctx, 'INFORMAL (hidden)', 80, 260, { size: 14, weight: 800, color: RED });
        plot.label(ctx, '🚢', 850, wl - 10, { size: 34 });
        calc.textContent = 'formal tip: goals, structure, technology, policies · hidden mass: attitudes, perceptions, norms, informal relations, politics'; return;
      }
      const abs = O.absenteeism(2875, 250, 230), tov = O.turnover(leavers, 240, 260), cost = +(leavers * 0.6).toFixed(1);
      const bar = (x, v, max, c, n, unit) => { const h = v / max * 260; ctx.save(); ctx.fillStyle = VCS.rgba(c, 0.8); ctx.fillRect(x, 360 - h, 150, h); ctx.restore(); plot.label(ctx, `${v}${unit}`, x + 75, 350 - h, { size: 16, weight: 800, align: 'center' }); plot.label(ctx, n, x + 75, 385, { size: 13, weight: 700, align: 'center' }); };
      plot.line(ctx, [[100, 360], [900, 360]], th.axis, 1.5);
      bar(150, abs, 25, AMBER, 'absenteeism', '%'); bar(420, tov, 25, RED, 'turnover', '%'); bar(690, cost, 40, PURPLE, 'replacement cost', ' M');
      plot.label(ctx, `days lost 2875 ÷ (250 × 230)`, 225, 60, { size: 12, align: 'center', color: th.muted }); plot.label(ctx, `${leavers} ÷ (240 + 260)/2`, 495, 60, { size: 12, align: 'center', color: th.muted }); plot.label(ctx, `${leavers} × Rs 0.6 M`, 765, 60, { size: 12, align: 'center', color: th.muted });
      calc.textContent = `absenteeism ${abs}% · turnover ${tov}% · replacement cost Rs ${cost} M a year`;
    }
    function render(i, fr) { draw(i, fr); }
    kit.slider(ctrl, 'leavers this year', 5, 60, 1, leavers, v => { leavers = Math.round(v); kit.setFrames(build(), true); }, v => `${Math.round(v)}`);
    return { frames: build(), render };
  });
})();
