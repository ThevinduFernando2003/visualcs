/* VisualCS simulation — interaction models: Norman's seven-stage cycle drawn as a loop with each support ticket placed on the stage where it fails, the matching Abowd–Beale translation highlighted, gulf counts, and thermostat controls arranged by functional, sequential or frequency rules (all computed by VCS.imodels) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('interaction-models', function (kit) {
    const M = VCS.imodels, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Norman’s cycle, the two gulfs and the interaction framework');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    const RULES = ['functional', 'sequential', 'frequency']; let ri = 2;
    const GC = { goal: GREY, execution: AMBER, evaluation: GREEN };
    function build() {
      const fr = M.PROBLEMS.map((p, q) => ({ s: 1, ph: 'ticket', q, t: `Ticket ${q + 1}: stage ${p[1]} — gulf of ${M.gulfOf(p[1])}`, x: `“${p[0]}.” The cycle breaks at “${M.STAGES[p[1] - 1][0]}” (${p[2].toLowerCase()} in Abowd and Beale’s terms). Fix: ${p[3]}` }));
      const g = M.gulfs(); fr.push({ s: 2, ph: 'sum', t: `Gulf of execution: ${g.execution} tickets · gulf of evaluation: ${g.evaluation}`, x: 'Execution problems need visible controls, clear mappings and easier input. Evaluation problems need feedback and meaningful presentation of the state.' });
      fr.push({ s: 3, ph: 'layout', t: `Ergonomics: ${RULES[ri]} arrangement of the wall thermostat`, x: ri === 2 ? 'Frequency: Temp + and − are used more than ten times as often as Schedule, so they go first and largest.' : ri === 1 ? 'Sequential: controls follow the order of use: power, mode, adjust, schedule, save.' : 'Functional: related controls sit together: adjust, setup and system groups.', end: true });
      return fr;
    }
    function cycle(ctx, th, hi) {
      const cx = 280, cy = 205, R = 150;
      M.STAGES.forEach(([name, gulf], k) => { const a = -Math.PI / 2 + k * 2 * Math.PI / 7, x = cx + R * Math.cos(a), y = cy + R * Math.sin(a), on = hi === k + 1; plot.circle(ctx, x, y, on ? 30 : 24, GC[gulf], { fill: VCS.rgba(GC[gulf], on ? 0.9 : 0.25), lw: on ? 3 : 1.5 }); plot.label(ctx, String(k + 1), x, y + 5, { size: 14, weight: 800, align: 'center', color: on ? '#fff' : th.text }); const lx = cx + (R + 34) * Math.cos(a), ly = cy + (R + 40) * Math.sin(a); plot.label(ctx, name.replace('Specify the action sequence', 'Specify actions').replace('Evaluate the state against the goal', 'Evaluate vs goal').replace('Interpret the system state', 'Interpret state'), lx, ly + 4, { size: 11, weight: on ? 800 : 500, align: Math.cos(a) > 0.2 ? 'left' : Math.cos(a) < -0.2 ? 'right' : 'center', color: on ? th.text : th.muted }); });
      plot.label(ctx, 'execution', cx + 70, cy - 10, { size: 13, weight: 800, color: AMBER }); plot.label(ctx, 'evaluation', cx - 100, cy + 10, { size: 13, weight: 800, color: GREEN });
    }
    function framework(ctx, th, tr) {
      const box = { User: [560, 160], Input: [700, 60], System: [860, 160], Output: [700, 260] }, T = { Articulation: ['User', 'Input'], Performance: ['Input', 'System'], Presentation: ['System', 'Output'], Observation: ['Output', 'User'] };
      Object.entries(T).forEach(([n, [a, b]]) => { const on = n === tr, A = box[a], B = box[b]; plot.arrow(ctx, A[0] + 40, A[1] + 18, B[0] + 40, B[1] + 18, on ? RED : GREY, { w: on ? 3.5 : 1.5 }); plot.label(ctx, n, (A[0] + B[0]) / 2 + 40, (A[1] + B[1]) / 2 + 12, { size: 11.5, weight: on ? 800 : 500, align: 'center', color: on ? RED : th.muted, bg: true }); });
      Object.entries(box).forEach(([n, [x, y]]) => { ctx.save(); ctx.fillStyle = VCS.rgba(PURPLE, 0.15); ctx.strokeStyle = PURPLE; ctx.fillRect(x, y, 80, 36); ctx.strokeRect(x, y, 80, 36); ctx.restore(); plot.label(ctx, n, x + 40, y + 23, { size: 13, weight: 800, align: 'center' }); });
    }
    function draw(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), g = M.gulfs();
      head.innerHTML = `<span class="ht-pill">7 stages</span><span class="ht-pill b">execution ${g.execution}</span><span class="ht-pill g">evaluation ${g.evaluation}</span><span class="ht-pill">layout: ${RULES[ri]}</span>`;
      if (fr.ph === 'ticket') {
        const p = M.PROBLEMS[fr.q]; cycle(ctx, th, p[1]); framework(ctx, th, p[2]);
        plot.label(ctx, `“${p[0]}”`, 540, 340, { size: 13, weight: 800 }); plot.label(ctx, `fix: ${p[3]}`, 540, 362, { size: 11.5, color: th.muted });
        calc.textContent = `stage ${p[1]} (${M.STAGES[p[1] - 1][0]}) → gulf of ${M.gulfOf(p[1])} → ${p[2]}`; return;
      }
      if (fr.ph === 'sum') {
        cycle(ctx, th, 0);
        M.PROBLEMS.forEach((p, q) => { const gl = M.gulfOf(p[1]), y = 50 + q * 52; ctx.save(); ctx.fillStyle = VCS.rgba(GC[gl], 0.15); ctx.fillRect(540, y, 440, 44); ctx.restore(); plot.label(ctx, `${p[1]}`, 556, y + 28, { size: 16, weight: 800, color: GC[gl] }); plot.label(ctx, p[0], 580, y + 20, { size: 11.5, weight: 800 }); plot.label(ctx, `${gl} · ${p[2]}`, 580, y + 37, { size: 11, color: th.muted }); });
        calc.textContent = `execution: ${g.execution} · evaluation: ${g.evaluation}`; return;
      }
      const order = M.arrange(M.CONTROLS, RULES[ri]), byName = n => M.CONTROLS.find(c => c.name === n), GCOL = { adjust: BLUE, setup: AMBER, system: PURPLE };
      ctx.save(); ctx.fillStyle = VCS.rgba(GREY, 0.12); ctx.fillRect(60, 60, 560, 280); ctx.restore(); plot.label(ctx, '21.0 °C', 340, 120, { size: 34, weight: 800, align: 'center' });
      order.forEach((n, k) => { const c = byName(n), x = 80 + k * 88, big = ri === 2 && k < 2, w = big ? 82 : 74, h = big ? 90 : 60, y = 300 - h; ctx.save(); ctx.fillStyle = VCS.rgba(GCOL[c.group], 0.8); ctx.fillRect(x, y, w, h); ctx.restore(); plot.label(ctx, n, x + w / 2, y + h / 2 + 5, { size: 12.5, weight: 800, align: 'center', color: '#fff' }); plot.label(ctx, `×${c.freq}`, x + w / 2, 322, { size: 11, align: 'center', color: th.muted }); });
      M.ARRANGE.forEach(([n, d], q) => plot.label(ctx, `${n}: ${d}`, 660, 120 + q * 40, { size: 13, weight: RULES[ri] === n.toLowerCase() ? 800 : 500, color: RULES[ri] === n.toLowerCase() ? GREEN : th.muted }));
      Object.entries(GCOL).forEach(([n, c0], q) => { ctx.save(); ctx.fillStyle = c0; ctx.fillRect(660, 260 + q * 24, 14, 14); ctx.restore(); plot.label(ctx, n + ' group', 680, 272 + q * 24, { size: 12 }); });
      calc.textContent = `${RULES[ri]} order: ${order.join(', ')} (×n = uses per week)`;
    }
    function render(i, fr) { draw(i, fr); }
    kit.slider(ctrl, 'layout rule', 0, 2, 1, ri, v => { ri = v; kit.setFrames(build(), true); }, v => RULES[v]);
    return { frames: build(), render };
  });
})();
