/* VisualCS simulation — HRD and training: the five components of HRD, ADDIE step by step, pre- vs post-test scores and learning gain, Kirkpatrick's levels as a staircase, and ROI with a cost breakdown (sliders: annual benefit, trainee-time cost), from VCS.hrm */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('hr-development-training', function (kit) {
    const H = VCS.hrm, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'HR development and training');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#94a3b8';
    const CS = [BLUE, PURPLE, AMBER, GREEN, RED];
    let ben = 1500000, tt = 400000;
    const box = (ctx, x, y, w, h, c, t, s, th, a = 0.12) => { ctx.save(); ctx.fillStyle = VCS.rgba(c, a); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h); ctx.restore(); plot.label(ctx, t, x + w / 2, y + (s ? h / 2 - 2 : h / 2 + 5), { size: 13, weight: 800, align: 'center', color: th.text }); if (s) plot.label(ctx, s, x + w / 2, y + h / 2 + 16, { size: 11, align: 'center', color: th.muted }); };
    const fmt = v => v.toLocaleString('en');
    function build() {
      const costs = H.TRAIN_COSTS.map(c => c[0] === 'Trainee time' ? [c[0], tt] : c), cost = costs.reduce((s, c) => s + c[1], 0), r = H.roi(ben, cost), g = H.gain(H.PRE, H.POST), f = [];
      f.push({ s: 0, kind: 'comp', t: 'HRD components: organisational learning, individual learning, blended learning, training and management development', x: 'Strategic HRD aligns them with present and future business needs.' });
      const AD = ['Analyse: needs at organisation, task and person level — agents lack product knowledge and de-escalation skills', 'Design: objectives, content, methods (e-learning + role play + coaching), evaluation criteria', 'Develop: modules, scenarios, schedule, resources', 'Implement: deliver the pilot and monitor', 'Evaluate: Kirkpatrick levels and ROI, then improve'];
      AD.forEach((t, k) => f.push({ s: 2, kind: 'addie', k, t, x: 'The systems approach loops: evaluation feeds the next needs analysis.' }));
      f.push({ s: 3, kind: 'gain', g, t: `Level 2 — learning: mean ${g.pre} → ${g.post}, gain ${g.gain}, normalised ${g.norm}`, x: 'Normalised gain = (post − pre)/(100 − pre).' });
      f.push({ s: 4, kind: 'kirk', t: 'Kirkpatrick: reaction → learning → behaviour → results; each level is harder to measure and more valuable', x: 'Phillips adds a fifth level: ROI.' });
      f.push({ s: 5, kind: 'roi', costs, cost, r, t: `ROI = (${fmt(ben)} − ${fmt(cost)}) / ${fmt(cost)} × 100 = ${r.roi} % · BCR ${r.bcr}`, x: r.roi >= 0 ? 'The programme pays back.' : 'The programme costs more than it returns.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'comp') {
        const D = [['Organisational learning', 'explicit + tacit knowledge'], ['Individual learning', 'self-directed, coaching, mentoring'], ['Blended learning', 'online + classroom + coaching'], ['Training', 'planned instruction'], ['Management development', 'on/off the job, EI']];
        D.forEach(([t, s], k) => box(ctx, 30 + (k % 3) * 320, 40 + Math.floor(k / 3) * 180, 300, 140, CS[k], t, s, th));
        head.innerHTML = '<span class="ht-pill">HRD</span><span class="ht-pill b">5 components</span><span class="ht-pill g">strategic</span>';
      } else if (fr.kind === 'addie') {
        H.ADDIE.forEach((t, k) => { const x = 20 + k * 196, on = k === fr.k; box(ctx, x, 120, 176, 90, CS[k], t, '', th, on ? 0.4 : k < fr.k ? 0.18 : 0.05); if (k < 4) plot.arrow(ctx, x + 178, 165, x + 194, 165, SLATE, { w: 2 }); });
        plot.arrow(ctx, 900, 215, 100, 215, VCS.rgba(SLATE, 0.6), { w: 1.5, dash: [5, 4], label: 'improve' });
        head.innerHTML = `<span class="ht-pill">ADDIE</span><span class="ht-pill b">${fr.k + 1}/5</span><span class="ht-pill g">${H.ADDIE[fr.k]}</span>`;
      } else if (fr.kind === 'gain') {
        const Y = v => 380 - v / 100 * 320;
        plot.line(ctx, [[80, 380], [920, 380]], th.axis, 1.5); [0, 25, 50, 75, 100].forEach(v => plot.label(ctx, String(v), 70, Y(v) + 4, { size: 11, align: 'right', color: th.muted }));
        H.PRE.forEach((p, k) => { const x = 140 + k * 160, q = H.POST[k]; ctx.save(); ctx.fillStyle = VCS.rgba(SLATE, 0.5); ctx.fillRect(x, Y(p), 50, 380 - Y(p)); ctx.fillStyle = VCS.rgba(GREEN, 0.65); ctx.fillRect(x + 56, Y(q), 50, 380 - Y(q)); ctx.restore(); plot.label(ctx, `agent ${k + 1}`, x + 53, 400, { size: 11, align: 'center', color: th.text }); plot.label(ctx, `+${q - p}`, x + 81, Y(q) - 6, { size: 11, weight: 700, align: 'center', color: GREEN }); });
        plot.line(ctx, [[80, Y(fr.g.pre)], [920, Y(fr.g.pre)]], SLATE, 1.5, [5, 4]); plot.line(ctx, [[80, Y(fr.g.post)], [920, Y(fr.g.post)]], GREEN, 1.5, [5, 4]);
        plot.label(ctx, `pre mean ${fr.g.pre}`, 920, Y(fr.g.pre) - 6, { size: 12, align: 'right', color: th.muted }); plot.label(ctx, `post mean ${fr.g.post}`, 920, Y(fr.g.post) - 6, { size: 12, weight: 700, align: 'right', color: GREEN });
        head.innerHTML = `<span class="ht-pill">LEARNING</span><span class="ht-pill b">+${fr.g.gain}</span><span class="ht-pill g">normalised ${fr.g.norm}</span>`;
      } else if (fr.kind === 'kirk') {
        H.KIRK.concat([['ROI', 'Did it pay?', '(benefits − costs)/costs']]).forEach(([t, q, e], k) => { const x = 40 + k * 185, y = 320 - k * 70; box(ctx, x, y, 175, 70, CS[k], `${k + 1}. ${t}`, q, th, 0.2); plot.label(ctx, e, x + 87, y + 88, { size: 10, align: 'center', color: th.muted }); });
        plot.label(ctx, 'harder to measure, more valuable →', 700, 400, { size: 12, align: 'center', color: th.muted });
        head.innerHTML = '<span class="ht-pill">KIRKPATRICK</span><span class="ht-pill b">4 levels</span><span class="ht-pill g">+ ROI</span>';
      } else if (fr.kind === 'roi') {
        const mx = Math.max(ben, fr.cost) * 1.1, Y = v => 360 - v / mx * 300; let y0 = 360;
        fr.costs.forEach(([n, v], k) => { const h = v / mx * 300; ctx.save(); ctx.fillStyle = VCS.rgba(CS[k], 0.55); ctx.fillRect(200, y0 - h, 160, h); ctx.restore(); if (h > 16) plot.label(ctx, `${n} ${fmt(v)}`, 370, y0 - h / 2 + 4, { size: 11, color: th.text }); y0 -= h; });
        plot.label(ctx, `costs ${fmt(fr.cost)}`, 280, Y(fr.cost) - 8, { size: 13, weight: 800, align: 'center', color: RED });
        ctx.save(); ctx.fillStyle = VCS.rgba(GREEN, 0.6); ctx.fillRect(600, Y(ben), 160, 360 - Y(ben)); ctx.restore(); plot.label(ctx, `benefits ${fmt(ben)}`, 680, Y(ben) - 8, { size: 13, weight: 800, align: 'center', color: GREEN });
        plot.label(ctx, `ROI ${fr.r.roi} %`, 880, 200, { size: 22, weight: 800, align: 'center', color: fr.r.roi >= 0 ? GREEN : RED }); plot.label(ctx, `BCR ${fr.r.bcr}`, 880, 230, { size: 14, align: 'center', color: th.text });
        head.innerHTML = `<span class="ht-pill">ROI</span><span class="ht-pill b">${fr.r.roi} %</span><span class="ht-pill g">BCR ${fr.r.bcr}</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'annual benefit', 400000, 3000000, 100000, ben, v => { ben = Math.round(v); kit.setFrames(build(), true); }, v => fmt(Math.round(v)));
    kit.slider(ctrl, 'trainee-time cost', 100000, 1000000, 50000, tt, v => { tt = Math.round(v); kit.setFrames(build(), true); }, v => fmt(Math.round(v)));
    return { frames: build(), render };
  });
})();
