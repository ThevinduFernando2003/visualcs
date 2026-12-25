/* VisualCS simulation — HRM foundations: KSAOs, the five-objective cycle, the vertical-fit cascade, hard vs soft HRM, a commitment index from adopted practices (sliders: commitment and control practices adopted) and Ulrich's role grid, from VCS.hrm */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('hrm-foundations', function (kit) {
    const H = VCS.hrm, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'HRM foundations');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#94a3b8';
    const COMMIT = H.PRACTICES.filter(p => p[1] > 0).map(p => p[0]), CONTROL = H.PRACTICES.filter(p => p[1] < 0).map(p => p[0]);
    let nc = 3, nx = 2;
    const box = (ctx, x, y, w, h, c, t, s, th, a = 0.12) => { ctx.save(); ctx.fillStyle = VCS.rgba(c, a); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h); ctx.restore(); plot.label(ctx, t, x + w / 2, y + (s ? h / 2 - 2 : h / 2 + 5), { size: 13, weight: 800, align: 'center', color: th.text }); if (s) plot.label(ctx, s, x + w / 2, y + h / 2 + 16, { size: 11, align: 'center', color: th.muted }); };
    function build() {
      const adopted = COMMIT.slice(0, nc).concat(CONTROL.slice(0, nx)), c = H.commitment(adopted), f = [];
      f.push({ s: 0, kind: 'ksao', t: 'Human capital = Knowledge + Skills + Abilities + Other characteristics (KSAOs) of the workforce', x: 'Job specifications list the KSAOs a role needs.' });
      for (let k = 0; k < 5; k++) f.push({ s: 1, kind: 'cycle', k, t: `Objective ${k + 1} of 5 — ${H.OBJECTIVES[k][0]}: ${H.OBJECTIVES[k][1]}`, x: 'The objectives form a cycle: retention problems feed back into planning.' });
      f.push({ s: 2, kind: 'hardsoft', t: 'Hard HRM sees people as a cost to control; soft HRM sees them as an asset to develop. Best fit adapts to context; best practice adopts proven bundles', x: 'Real firms sit somewhere between the poles.' });
      f.push({ s: 3, kind: 'cascade', t: 'Vertical fit: business objectives → business strategy → HR strategy → HR policies → HR practices. Horizontal fit: practices reinforce each other', x: 'Example: a quality strategy → commitment HR strategy → training policy → multi-skill training.' });
      f.push({ s: 4, kind: 'index', c, adopted, t: `Adopted ${nc} commitment and ${nx} control practices → commitment index ${c.commit}/${c.commit + c.control} = ${c.index}`, x: c.index >= 0.7 ? 'Mostly commitment: participation, training and variable pay.' : c.index <= 0.3 ? 'Mostly control: hierarchy, fixed pay, narrow jobs.' : 'Mixed bundle: watch for practices that contradict each other.' });
      f.push({ s: 5, kind: 'ulrich', t: 'Ulrich’s HR roles: strategic partner and change agent (future focus), administrative expert and employee champion (day-to-day focus)', x: 'Processes vs people on the other axis.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'ksao') {
        H.KSAO.forEach(([t, q, e], k) => { const x = 30 + (k % 2) * 480, y = 30 + Math.floor(k / 2) * 190; box(ctx, x, y, 450, 160, [BLUE, PURPLE, AMBER, GREEN][k], t, '', th); plot.label(ctx, q, x + 225, y + 110, { size: 13, align: 'center', color: th.text }); plot.label(ctx, e, x + 225, y + 132, { size: 12, align: 'center', color: th.muted }); });
        head.innerHTML = '<span class="ht-pill">HUMAN CAPITAL</span><span class="ht-pill b">KSAOs</span><span class="ht-pill g">what people bring</span>';
      } else if (fr.kind === 'cycle') {
        const cx = 500, cy = 215, R = 150;
        H.OBJECTIVES.forEach(([t, s], k) => { const a = -Math.PI / 2 + k * 2 * Math.PI / 5, x = cx + R * Math.cos(a), y = cy + R * Math.sin(a), on = k === fr.k, c = [BLUE, PURPLE, AMBER, GREEN, RED][k]; plot.circle(ctx, x, y, on ? 52 : 42, c, { fill: VCS.rgba(c, on ? 0.35 : 0.12), lw: on ? 4 : 2 }); plot.label(ctx, t, x, y + 5, { size: on ? 14 : 12, weight: 800, align: 'center', color: th.text });
          const a2 = -Math.PI / 2 + (k + 1) * 2 * Math.PI / 5, mx = a + 0.38, mx2 = a2 - 0.38; plot.arrow(ctx, cx + R * Math.cos(mx), cy + R * Math.sin(mx), cx + R * Math.cos(mx2), cy + R * Math.sin(mx2), SLATE, { w: 2 }); });
        plot.label(ctx, 'human', cx, cy - 4, { size: 14, weight: 800, align: 'center', color: th.text }); plot.label(ctx, 'capital', cx, cy + 16, { size: 14, weight: 800, align: 'center', color: th.text });
        plot.label(ctx, H.OBJECTIVES[fr.k][1], 500, 415, { size: 13, weight: 700, align: 'center', color: [BLUE, PURPLE, AMBER, GREEN, RED][fr.k] });
        head.innerHTML = `<span class="ht-pill">OBJECTIVES</span><span class="ht-pill b">${fr.k + 1}/5</span><span class="ht-pill g">${H.OBJECTIVES[fr.k][0]}</span>`;
      } else if (fr.kind === 'hardsoft') {
        plot.arrow(ctx, 120, 120, 880, 120, SLATE, { w: 3 }); plot.arrow(ctx, 880, 120, 120, 120, SLATE, { w: 3 });
        plot.label(ctx, 'HARD: people as cost', 120, 90, { size: 14, weight: 800, color: RED }); plot.label(ctx, 'SOFT: people as asset', 880, 90, { size: 14, weight: 800, align: 'right', color: GREEN });
        [['task focus', 'engagement'], ['minimum wages', 'competitive pay'], ['cost control', 'job satisfaction'], ['efficiency', 'development']].forEach(([a, b], k) => { plot.label(ctx, a, 140, 160 + k * 24, { size: 12, color: th.text }); plot.label(ctx, b, 860, 160 + k * 24, { size: 12, align: 'right', color: th.text }); });
        box(ctx, 120, 290, 340, 100, BLUE, 'Best fit', 'no one size fits all: match context and stage', th); box(ctx, 540, 290, 340, 100, PURPLE, 'Best practice', 'bundles of good practices raise performance', th);
        head.innerHTML = '<span class="ht-pill">APPROACHES</span><span class="ht-pill b">hard ↔ soft</span><span class="ht-pill g">fit vs practice</span>';
      } else if (fr.kind === 'cascade') {
        const L = ['Business objectives', 'Business strategy', 'HR strategy', 'HR policies', 'HR practices'], ex = ['high-quality exports', 'differentiate on quality', 'commitment', 'train every operator', 'multi-skill training, quality bonus'];
        L.forEach((t, k) => { box(ctx, 80 + k * 40, 20 + k * 78, 440 - k * 40, 58, [BLUE, PURPLE, AMBER, GREEN, RED][k], t, '', th); plot.label(ctx, ex[k], 560, 54 + k * 78, { size: 12, color: th.muted }); if (k < 4) plot.arrow(ctx, 300, 78 + k * 78, 300, 96 + k * 78, SLATE, { w: 2 }); });
        plot.label(ctx, 'vertical fit ↓', 850, 200, { size: 14, weight: 800, align: 'center', color: BLUE });
        ['hiring', 'training', 'pay'].forEach((t, k) => box(ctx, 620 + k * 120, 360, 110, 40, GREEN, t, '', th, 0.25)); plot.label(ctx, '↔ horizontal fit', 800, 345, { size: 12, weight: 700, align: 'center', color: GREEN });
        head.innerHTML = '<span class="ht-pill">FIT</span><span class="ht-pill b">vertical</span><span class="ht-pill g">horizontal</span>';
      } else if (fr.kind === 'index') {
        COMMIT.forEach((p, k) => { const on = fr.adopted.includes(p); box(ctx, 30, 20 + k * 52, 300, 42, GREEN, `${on ? '☑' : '☐'} ${p}`, '', th, on ? 0.3 : 0.04); });
        CONTROL.forEach((p, k) => { const on = fr.adopted.includes(p); box(ctx, 360, 20 + k * 52, 300, 42, RED, `${on ? '☑' : '☐'} ${p}`, '', th, on ? 0.3 : 0.04); });
        const X = v => 700 + v * 260; plot.line(ctx, [[700, 250], [960, 250]], th.axis, 2);
        plot.label(ctx, 'control', 700, 280, { size: 11, align: 'center', color: RED }); plot.label(ctx, 'commitment', 960, 280, { size: 11, align: 'center', color: GREEN });
        plot.circle(ctx, X(fr.c.index), 250, 12, PURPLE, { fill: PURPLE }); plot.label(ctx, `index ${fr.c.index}`, X(fr.c.index), 225, { size: 15, weight: 800, align: 'center', color: PURPLE });
        head.innerHTML = `<span class="ht-pill">STRATEGY</span><span class="ht-pill b">${fr.c.commit} commit · ${fr.c.control} control</span><span class="ht-pill g">${fr.c.index}</span>`;
      } else if (fr.kind === 'ulrich') {
        plot.line(ctx, [[200, 50], [200, 390]], th.axis, 2); plot.line(ctx, [[200, 390], [920, 390]], th.axis, 2);
        plot.label(ctx, 'future / strategic', 190, 60, { size: 11, align: 'right', color: th.muted }); plot.label(ctx, 'day-to-day / operational', 190, 380, { size: 11, align: 'right', color: th.muted });
        plot.label(ctx, 'processes', 380, 412, { size: 12, align: 'center', color: th.muted }); plot.label(ctx, 'people', 740, 412, { size: 12, align: 'center', color: th.muted });
        [[BLUE, 'Strategic partner', 'align HR with strategy', 220, 60], [PURPLE, 'Change agent', 'transform culture', 580, 60], [AMBER, 'Administrative expert', 'efficient HR processes', 220, 225], [GREEN, 'Employee champion', 'listen and advocate', 580, 225]].forEach(([c, t, s, x, y]) => box(ctx, x, y, 330, 150, c, t, s, th));
        head.innerHTML = '<span class="ht-pill">ULRICH</span><span class="ht-pill b">4 roles</span><span class="ht-pill g">strategy × people</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'commitment practices adopted', 0, COMMIT.length, 1, nc, v => { nc = Math.round(v); kit.setFrames(build(), true); }, v => `${Math.round(v)}`);
    kit.slider(ctrl, 'control practices adopted', 0, CONTROL.length, 1, nx, v => { nx = Math.round(v); kit.setFrames(build(), true); }, v => `${Math.round(v)}`);
    return { frames: build(), render };
  });
})();
