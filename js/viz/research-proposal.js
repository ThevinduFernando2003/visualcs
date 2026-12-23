/* VisualCS simulation — research proposal: the seven sections, an abstract checked for its parts, objectives checked for count and “To <verb>” form, significance types, and a Gantt chart with critical path and slack whose implementation duration is a slider (all from VCS.resprop) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('research-proposal', function (kit) {
    const R = VCS.resprop, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'What, why, how — and when');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#475569';
    let impl = 6;
    const a = R.abstractCheck(R.ABSTRACT), o = R.objectivesCheck(R.OBJECTIVES), ob = R.objectivesCheck(R.BAD_OBJ);
    function build() {
      const s = R.withImpl(impl), f = [{ s: 0, ph: 'vs', t: 'Proposal (before) vs thesis (during and after)', x: 'The proposal introduces the problem, its motivation and the plan; reviewers accept or deny the research on it.' }];
      R.SECTIONS.forEach((sec, k) => f.push({ s: 1, ph: 'sec', k, t: `${k + 1}. ${sec[0]}`, x: sec[1] + '.' }));
      f.push({ s: 2, ph: 'abs', t: `Abstract: ${a.words} words, ${a.missing.length ? 'missing ' + a.missing.join(', ') : 'all four parts present'}`, x: 'Standalone, about 300 words: motivation, problem, approach, expected outcomes and a concluding remark.' });
      f.push({ s: 3, ph: 'obj', t: `Objectives: ${o.n}, each “To <verb>” → ${o.ok ? 'good' : 'fix'}`, x: 'Three to five achievable objectives give direction; vague ones (“Make the best model”) cannot be measured.' });
      f.push({ s: 4, ph: 'sig', t: 'Significance: substantive, theoretical or methodological', x: 'Argue how the results refine, revise or extend knowledge — a new policy, a new understanding or a new way of analysing.' });
      f.push({ s: 5, ph: 'gantt', t: `Schedule: ${s.end} weeks; critical path ${s.critical.length} tasks`, x: 'Forward pass gives earliest start and finish; backward pass gives latest; slack = LS − ES. Move the implementation slider: critical tasks move the end date, slack tasks do not.', end: true });
      return f;
    }
    function draw(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), s = R.withImpl(impl);
      head.innerHTML = `<span class="ht-pill">7 sections</span><span class="ht-pill b">${o.n} objectives</span><span class="ht-pill g">${s.end} weeks</span>`;
      if (fr.ph === 'vs') {
        [['Research proposal', ['Before the research', 'Problem + motivation', 'How you will do it', '→ approval'], BLUE], ['Thesis / report', ['During and after', 'Problem + motivation', 'Methods, results, discussion', '→ findings'], GREEN]].forEach(([n, l, c], k) => { const x = 90 + k * 440; ctx.save(); ctx.fillStyle = VCS.rgba(c, 0.85); ctx.fillRect(x, 70, 380, 260); ctx.restore(); plot.label(ctx, n, x + 190, 110, { size: 17, weight: 800, align: 'center', color: '#fff' }); l.forEach((t, q) => plot.label(ctx, t, x + 190, 160 + q * 38, { size: 14, align: 'center', color: '#fff' })); });
        calc.textContent = 'Scope: what is investigated · who/what it involves · in what context'; return;
      }
      if (fr.ph === 'sec') {
        const cols = [SLATE, BLUE, PURPLE, GREEN, AMBER, RED, SLATE];
        R.SECTIONS.forEach(([n, d], k) => { const y = 24 + k * 52, on = k === fr.k; ctx.save(); ctx.fillStyle = VCS.rgba(cols[k], on ? 0.85 : k < fr.k ? 0.35 : 0.1); ctx.fillRect(60, y, 220, 42); ctx.restore(); plot.label(ctx, n, 170, y + 27, { size: 13.5, weight: 800, align: 'center', color: on || k < fr.k ? '#fff' : th.muted }); if (on) plot.label(ctx, d, 300, y + 27, { size: 13 }); });
        calc.textContent = R.SECTIONS[fr.k][1]; return;
      }
      if (fr.ph === 'abs') {
        let ln = '', y = 40; R.ABSTRACT.split(' ').forEach(w => { if ((ln + w).length > 100) { plot.label(ctx, ln, 40, y, { size: 13 }); ln = ''; y += 22; } ln += w + ' '; }); plot.label(ctx, ln, 40, y, { size: 13 });
        Object.entries(a.has).forEach(([k, v], q) => { const x = 60 + q * 225; ctx.save(); ctx.fillStyle = VCS.rgba(v ? GREEN : RED, 0.8); ctx.fillRect(x, 220, 200, 80); ctx.restore(); plot.label(ctx, `${k} ${v ? '✓' : '✗'}`, x + 100, 266, { size: 16, weight: 800, align: 'center', color: '#fff' }); });
        plot.label(ctx, `${a.words} / 300 words`, 500, 345, { size: 14, weight: 800, align: 'center', color: a.ok ? GREEN : RED });
        calc.textContent = `${a.words} words · motivation, problem, approach, outcomes`; return;
      }
      if (fr.ph === 'obj') {
        plot.label(ctx, 'Good', 60, 40, { size: 14, weight: 800, color: GREEN }); R.OBJECTIVES.forEach((t, k) => plot.label(ctx, `✓ ${t}`, 60, 72 + k * 28, { size: 13.5 }));
        plot.label(ctx, 'Weak', 60, 220, { size: 14, weight: 800, color: RED }); R.BAD_OBJ.forEach((t, k) => plot.label(ctx, `✗ ${t}`, 60, 252 + k * 28, { size: 13.5, color: th.muted }));
        plot.label(ctx, `${o.n} objectives (3–5 ✓)`, 940, 72, { size: 13, weight: 800, align: 'right', color: GREEN });
        calc.textContent = `starts with “To” + one of: ${R.VERBS.slice(0, 8).join(', ')}…`; return;
      }
      if (fr.ph === 'sig') {
        R.IMPLICATIONS.forEach((t, k) => { const y = 60 + k * 100, n = R.significance(t), c = [BLUE, PURPLE, GREEN][k]; ctx.save(); ctx.fillStyle = VCS.rgba(c, 0.14); ctx.fillRect(60, y, 880, 76); ctx.restore(); plot.label(ctx, `“${t}”`, 80, y + 32, { size: 13.5 }); plot.label(ctx, n, 920, y + 60, { size: 14, weight: 800, align: 'right', color: c }); });
        calc.textContent = 'substantive = new policy/practice · theoretical = new understanding · methodological = new way of analysing'; return;
      }
      const x0 = 210, wk = 30, rh = 44;
      for (let w = 0; w <= s.end; w += 2) { plot.line(ctx, [[x0 + w * wk, 26], [x0 + w * wk, 26 + 7 * rh]], VCS.rgba(th.axis, 0.25), 1); plot.label(ctx, String(w), x0 + w * wk, 352, { size: 10.5, align: 'center', color: th.muted }); }
      s.tasks.forEach((t, k) => { const y = 30 + k * rh, cr = t.slack === 0; plot.label(ctx, t.n, x0 - 10, y + 22, { size: 12.5, weight: cr ? 800 : 500, align: 'right', color: cr ? RED : th.text }); ctx.save(); ctx.fillStyle = VCS.rgba(cr ? RED : BLUE, 0.8); ctx.fillRect(x0 + t.es * wk, y + 4, t.d * wk, rh - 12); if (t.slack) { ctx.fillStyle = VCS.rgba(SLATE, 0.18); ctx.fillRect(x0 + t.ef * wk, y + 4, t.slack * wk, rh - 12); } ctx.restore(); plot.label(ctx, `${t.d}w`, x0 + t.es * wk + 6, y + 22, { size: 11, weight: 800, color: '#fff' }); if (t.slack) plot.label(ctx, `slack ${t.slack}`, x0 + t.ef * wk + 6, y + 22, { size: 11, color: th.muted }); });
      plot.label(ctx, 'weeks', x0 + s.end * wk, 372, { size: 11, align: 'right', color: th.muted });
      calc.textContent = `critical: ${s.critical.join(' → ')} = ${s.end} weeks`;
    }
    function render(i, fr) { draw(i, fr); }
    kit.slider(ctrl, 'implementation (weeks)', 1, 10, 1, impl, v => { impl = Math.round(v); kit.setFrames(build(), true); }, v => `${Math.round(v)} w`);
    return { frames: build(), render };
  });
})();
