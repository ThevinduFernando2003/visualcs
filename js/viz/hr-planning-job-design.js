/* VisualCS simulation — HR planning: ratio-trend demand (slider: planned output), Markov supply flowing between grades, gaps with make-or-buy choices, a job description and specification, and the motivating potential score (slider: autonomy), from VCS.hrm */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('hr-planning-job-design', function (kit) {
    const H = VCS.hrm, plot = VCS.plot, G = H.GRADES;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'HR planning and job design');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#94a3b8';
    const GC = [BLUE, PURPLE, AMBER];
    let out = 9000, aut = 5;
    const box = (ctx, x, y, w, h, c, t, s, th, a = 0.12) => { ctx.save(); ctx.fillStyle = VCS.rgba(c, a); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h); ctx.restore(); plot.label(ctx, t, x + w / 2, y + (s ? h / 2 - 2 : h / 2 + 5), { size: 13, weight: 800, align: 'center', color: th.text }); if (s) plot.label(ctx, s, x + w / 2, y + h / 2 + 16, { size: 11, align: 'center', color: th.muted }); };
    function build() {
      const dem = [H.demand(out, 120), H.demand(Math.round(out / 3), 100), Math.max(1, Math.ceil((H.demand(out, 120) + H.demand(Math.round(out / 3), 100)) / 9))], m = H.markov(H.HEADS, H.TRANS), g = H.gaps(dem, m.next), f = [];
      f.push({ s: 0, kind: 'strategy', t: 'HR planning is part of strategic planning: corporate strategy → business strategy → functional strategies, including HR', x: 'Right number, right skills, right place, right time, right cost.' });
      f.push({ s: 1, kind: 'demand', dem, t: `Demand by ratio trend: ⌈${out}/120⌉ = ${dem[0]} engineers, ⌈${Math.round(out / 3)}/100⌉ = ${dem[1]} seniors, ${dem[2]} managers (span ≈ 9)`, x: 'Planned output divided by output per person.' });
      f.push({ s: 2, kind: 'markov', m, step: 0, t: 'This year: 60 engineers, 25 seniors, 10 managers. Each grade splits by the transition matrix', x: 'Rows: stay · promoted · leave.' });
      f.push({ s: 2, kind: 'markov', m, step: 1, t: `Next year’s supply: ${m.next.join(', ')}; ${m.exits} leave`, x: 'seniors = 60 × 0.15 + 25 × 0.75; managers = 25 × 0.10 + 10 × 0.85' });
      f.push({ s: 3, kind: 'gap', dem, m, g, t: `Gap = demand − supply: ${G.map((n, k) => `${n} ${g[k]}`).join(', ')}`, x: g.map((v, k) => `${G[k]}: ${v > 0 ? (k === 0 ? 'buy (hire)' : 'make (promote, train)') : 'surplus → redeploy'}`).join(' · ') });
      f.push({ s: 4, kind: 'jd', t: 'Job analysis gives a job description (the job) and a job specification (the person)', x: 'They feed recruitment, appraisal, training, pay and safety.' });
      const sc = H.mps(5, 4, 6, aut, 4);
      f.push({ s: 5, kind: 'mps', sc, t: `MPS = ((5 + 4 + 6)/3) × autonomy ${aut} × feedback 4 = ${sc}`, x: 'Autonomy and feedback multiply: either at 1 caps motivation.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'strategy') {
        box(ctx, 300, 30, 400, 60, BLUE, 'Corporate strategy', 'which businesses to be in', th);
        box(ctx, 300, 140, 400, 60, PURPLE, 'Business strategy', 'how each unit competes', th);
        ['HR', 'Marketing', 'Finance', 'Operations'].forEach((t, k) => box(ctx, 100 + k * 210, 260, 190, 60, k === 0 ? GREEN : SLATE, t, k === 0 ? 'HR plan' : '', th, k === 0 ? 0.3 : 0.08));
        plot.arrow(ctx, 500, 92, 500, 136, SLATE, { w: 2 }); [195, 405, 615, 825].forEach(x => plot.arrow(ctx, 500, 202, x, 256, SLATE, { w: 1.5 }));
        head.innerHTML = '<span class="ht-pill">STRATEGY</span><span class="ht-pill b">HRP is functional</span><span class="ht-pill g">aligned</span>';
      } else if (fr.kind === 'demand') {
        const mx = Math.max(...fr.dem, 60);
        fr.dem.forEach((d, k) => { const x = 160 + k * 260; ctx.save(); ctx.fillStyle = VCS.rgba(GC[k], 0.6); ctx.fillRect(x, 360 - d / mx * 280, 140, d / mx * 280); ctx.restore(); plot.label(ctx, String(d), x + 70, 350 - d / mx * 280, { size: 16, weight: 800, align: 'center', color: GC[k] }); plot.label(ctx, G[k], x + 70, 385, { size: 13, weight: 700, align: 'center', color: th.text }); });
        plot.label(ctx, `planned output ${out} points`, 500, 30, { size: 14, weight: 800, align: 'center', color: th.text });
        head.innerHTML = `<span class="ht-pill">DEMAND</span><span class="ht-pill b">${out} points</span><span class="ht-pill g">ratio trend</span>`;
      } else if (fr.kind === 'markov') {
        const X = [150, 450, 750], heads = fr.step ? fr.m.next : H.HEADS;
        G.forEach((n, k) => { plot.circle(ctx, X[k], 140, 20 + heads[k] * 0.9, GC[k], { fill: VCS.rgba(GC[k], 0.25), lw: 2.5 }); plot.label(ctx, n, X[k], 136, { size: 13, weight: 800, align: 'center', color: th.text }); plot.label(ctx, String(heads[k]), X[k], 156, { size: 14, weight: 800, align: 'center', color: GC[k] }); });
        H.TRANS.forEach((row, k) => { if (k < 2) plot.arrow(ctx, X[k] + 60, 120, X[k + 1] - 60, 120, GREEN, { w: 2.5, label: `${row[k + 1] * 100} % promoted` }); plot.arrow(ctx, X[k], 210, X[k], 300, RED, { w: 2, label: `${row[3] * 100} % leave` }); plot.label(ctx, `${row[k] * 100} % stay`, X[k], 60, { size: 11, align: 'center', color: th.muted }); });
        if (fr.step) plot.label(ctx, `exits ${fr.m.exits}`, 450, 360, { size: 15, weight: 800, align: 'center', color: RED });
        head.innerHTML = `<span class="ht-pill">SUPPLY</span><span class="ht-pill b">${fr.step ? 'next year' : 'this year'}</span><span class="ht-pill g">Markov</span>`;
      } else if (fr.kind === 'gap') {
        const mx = Math.max(...fr.dem, ...fr.m.next);
        G.forEach((n, k) => { const x = 120 + k * 280, hd = fr.dem[k] / mx * 260, hs = fr.m.next[k] / mx * 260; ctx.save(); ctx.fillStyle = VCS.rgba(GC[k], 0.25); ctx.fillRect(x, 340 - hd, 90, hd); ctx.fillStyle = VCS.rgba(GC[k], 0.7); ctx.fillRect(x + 100, 340 - hs, 90, hs); ctx.restore(); plot.label(ctx, `need ${fr.dem[k]}`, x + 45, 334 - hd, { size: 11, align: 'center', color: th.text }); plot.label(ctx, `have ${fr.m.next[k]}`, x + 145, 334 - hs, { size: 11, align: 'center', color: th.text }); plot.label(ctx, n, x + 95, 362, { size: 13, weight: 800, align: 'center', color: th.text }); const v = fr.g[k]; plot.label(ctx, v > 0 ? `short ${v} → ${k === 0 ? 'BUY' : 'MAKE'}` : `surplus ${-v} → REDEPLOY`, x + 95, 395, { size: 13, weight: 800, align: 'center', color: v > 0 ? RED : GREEN }); });
        head.innerHTML = `<span class="ht-pill">GAP</span><span class="ht-pill b">${fr.g.join(' · ')}</span><span class="ht-pill g">make or buy</span>`;
      } else if (fr.kind === 'jd') {
        box(ctx, 30, 20, 450, 380, BLUE, '', '', th, 0.06); plot.label(ctx, 'JOB DESCRIPTION', 255, 50, { size: 15, weight: 800, align: 'center', color: BLUE });
        ['Title: Software Engineer', 'Department: Product · reports to Team Lead', 'Summary: build and maintain features', 'Duties: design, code, test, review', 'Conditions: hybrid, 40 h/week', 'Tools: IDE, cloud, issue tracker'].forEach((t, k) => plot.label(ctx, t, 50, 95 + k * 44, { size: 13, color: th.text }));
        box(ctx, 520, 20, 450, 380, GREEN, '', '', th, 0.06); plot.label(ctx, 'JOB SPECIFICATION', 745, 50, { size: 15, weight: 800, align: 'center', color: GREEN });
        ['Knowledge: data structures, web stack', 'Skills: coding, testing, communication', 'Abilities: problem solving, learning fast', 'Other: teamwork, integrity', 'Experience: 0–2 years', 'Education: degree in computing'].forEach((t, k) => plot.label(ctx, t, 540, 95 + k * 44, { size: 13, color: th.text }));
        head.innerHTML = '<span class="ht-pill">JOB ANALYSIS</span><span class="ht-pill b">JD: the job</span><span class="ht-pill g">JS: the person</span>';
      } else if (fr.kind === 'mps') {
        const ch = [['Skill variety', 5], ['Task identity', 4], ['Task significance', 6], ['Autonomy', aut], ['Feedback', 4]];
        ch.forEach(([n, v], k) => { const y = 40 + k * 66; plot.label(ctx, n, 220, y + 26, { size: 13, weight: 700, align: 'right', color: th.text }); for (let s = 1; s <= 7; s++) { ctx.save(); ctx.fillStyle = VCS.rgba(k >= 3 ? PURPLE : BLUE, s <= v ? 0.7 : 0.08); ctx.fillRect(240 + (s - 1) * 52, y + 6, 46, 30); ctx.restore(); } plot.label(ctx, String(v), 620, y + 27, { size: 15, weight: 800, color: k >= 3 ? PURPLE : BLUE }); });
        plot.label(ctx, '× (multiplies)', 700, 260, { size: 12, color: PURPLE }); plot.label(ctx, 'averaged', 700, 120, { size: 12, color: BLUE });
        plot.label(ctx, `MPS = ${fr.sc}`, 860, 220, { size: 26, weight: 800, align: 'center', color: fr.sc >= 100 ? GREEN : fr.sc >= 40 ? AMBER : RED }); plot.label(ctx, 'max 343', 860, 250, { size: 11, align: 'center', color: th.muted });
        head.innerHTML = `<span class="ht-pill">JOB DESIGN</span><span class="ht-pill b">autonomy ${aut}</span><span class="ht-pill g">MPS ${fr.sc}</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'planned output', 6000, 12000, 600, out, v => { out = Math.round(v); kit.setFrames(build(), true); }, v => `${Math.round(v)}`);
    kit.slider(ctrl, 'autonomy (1–7)', 1, 7, 1, aut, v => { aut = Math.round(v); kit.setFrames(build(), true); }, v => `${Math.round(v)}`);
    return { frames: build(), render };
  });
})();
