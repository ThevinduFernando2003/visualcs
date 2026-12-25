/* VisualCS simulation — performance management: AMO, the plan–monitor–review–reward cycle, four raters' rating distributions with error flags, paired comparisons (slider: employees), a weighted 360-degree score (slider: manager weight) and an MBO score, from VCS.hrm */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('performance-management', function (kit) {
    const H = VCS.hrm, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Performance management');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#94a3b8';
    const RC = [RED, AMBER, GREEN, PURPLE];
    let n = 6, wm = 40;
    const box = (ctx, x, y, w, h, c, t, s, th, a = 0.12) => { ctx.save(); ctx.fillStyle = VCS.rgba(c, a); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h); ctx.restore(); plot.label(ctx, t, x + w / 2, y + (s ? h / 2 - 2 : h / 2 + 5), { size: 13, weight: 800, align: 'center', color: th.text }); if (s) plot.label(ctx, s, x + w / 2, y + h / 2 + 16, { size: 11, align: 'center', color: th.muted }); };
    function build() {
      const f = [], rs = H.RATERS.map(r => H.rater(r[1]));
      f.push({ s: 0, kind: 'amo', t: 'AMO: performance needs Ability (can do), Motivation (will do) and Opportunity (allowed to do). Remove any one and performance collapses', x: 'Discretionary behaviour — extra effort, care, ideas — is what PM tries to encourage.' });
      for (let k = 0; k < 4; k++) f.push({ s: 1, kind: 'cycle', k, t: ['Plan: cascade goals into individual objectives, set metrics, choose method and evaluator', 'Monitor: interim check-ins, spot obstacles, coach', 'Review: appraise with the right method, avoid rater errors, record results', 'Reward: feedback, recognition and incentives; training for under-performers'][k], x: 'Performance management is continuous; appraisal is the review step.' });
      f.push({ s: 2, kind: 'pairs', t: `Paired comparison of ${n} employees: every pair compared once → ${n}(${n} − 1)/2 = ${H.pairs(n)} comparisons`, x: 'Count wins per person to rank them; the work grows with n².' });
      const src = H.SOURCES.map((s, k) => k === 0 ? [s[0], s[1], wm] : s), d = H.deg360(src.map(s => s[1]), src.map(s => s[2]));
      f.push({ s: 3, kind: 'deg', src, d, t: `360-degree score with manager weight ${wm}: ${d} (self-rating 4.8)`, x: 'Others’ views pull the score below the self-rating.' });
      f.push({ s: 3, kind: 'mbo', m: H.mbo(H.OBJS), t: `MBO: Σ weight × actual/target = ${H.mbo(H.OBJS)} %`, x: 'Achievement is capped at 120 % per objective so one windfall cannot carry the score.' });
      f.push({ s: 4, kind: 'raters', rs, t: `Rater statistics: ${H.RATERS.map((r, k) => `${r[0]} ${rs[k].mean}/${rs[k].sd} ${rs[k].flag}`).join(' · ')}`, x: 'High mean → leniency; low mean → strictness; tiny spread → central tendency.' });
      f.push({ s: 5, kind: 'meeting', t: 'Review meetings: prepare, structure, two-way, praise, discuss performance not personality, no surprises, agree measurable objectives', x: 'Under-performance: agree the problem, find the cause, agree and resource the action, monitor.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'amo') {
        [['Ability', 'skills, knowledge', BLUE, 330, 160], ['Motivation', 'rewards, recognition', PURPLE, 670, 160], ['Opportunity', 'tools, empowerment', AMBER, 500, 300]].forEach(([t, s, c, x, y]) => { plot.circle(ctx, x, y, 130, c, { fill: VCS.rgba(c, 0.15), lw: 2.5 }); plot.label(ctx, t, x + (x < 500 ? -50 : x > 500 ? 50 : 0), y + (y > 200 ? 60 : -40), { size: 15, weight: 800, align: 'center', color: th.text }); plot.label(ctx, s, x + (x < 500 ? -50 : x > 500 ? 50 : 0), y + (y > 200 ? 80 : -20), { size: 11, align: 'center', color: th.muted }); });
        plot.label(ctx, 'performance', 500, 215, { size: 14, weight: 800, align: 'center', color: GREEN });
        head.innerHTML = '<span class="ht-pill">AMO</span><span class="ht-pill b">A × M × O</span><span class="ht-pill g">design the system</span>';
      } else if (fr.kind === 'cycle') {
        const P = [[500, 70], [800, 215], [500, 360], [200, 215]], N = ['Plan', 'Monitor', 'Review', 'Reward'], cs = [BLUE, PURPLE, AMBER, GREEN];
        P.forEach(([x, y], k) => { const on = k === fr.k; box(ctx, x - 100, y - 35, 200, 70, cs[k], N[k], '', th, on ? 0.4 : 0.08); const [x2, y2] = P[(k + 1) % 4]; plot.arrow(ctx, x + (x2 - x) * 0.35, y + (y2 - y) * 0.35, x + (x2 - x) * 0.65, y + (y2 - y) * 0.65, SLATE, { w: 2.5 }); });
        plot.label(ctx, 'appraisal = review step', 500, 225, { size: 12, align: 'center', color: th.muted });
        head.innerHTML = `<span class="ht-pill">PM CYCLE</span><span class="ht-pill b">${N[fr.k]}</span><span class="ht-pill g">continuous</span>`;
      } else if (fr.kind === 'pairs') {
        const R = 150, cx = 300, cy = 215, pos = Array.from({ length: n }, (_, k) => [cx + R * Math.cos(2 * Math.PI * k / n - Math.PI / 2), cy + R * Math.sin(2 * Math.PI * k / n - Math.PI / 2)]);
        for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) plot.line(ctx, [pos[a], pos[b]], VCS.rgba(BLUE, 0.35), 1.5);
        pos.forEach(([x, y], k) => { plot.circle(ctx, x, y, 18, PURPLE, { fill: VCS.rgba(PURPLE, 0.25), lw: 2 }); plot.label(ctx, String.fromCharCode(65 + k), x, y + 5, { size: 12, weight: 800, align: 'center', color: th.text }); });
        plot.label(ctx, `${H.pairs(n)} comparisons`, 750, 180, { size: 26, weight: 800, align: 'center', color: BLUE }); plot.label(ctx, `n(n − 1)/2 with n = ${n}`, 750, 215, { size: 14, align: 'center', color: th.muted });
        head.innerHTML = `<span class="ht-pill">PAIRED COMPARISON</span><span class="ht-pill b">${n} people</span><span class="ht-pill g">${H.pairs(n)} pairs</span>`;
      } else if (fr.kind === 'deg') {
        const tw = fr.src.reduce((s, v) => s + v[2], 0);
        fr.src.forEach(([nm, v, w], k) => { const y = 30 + k * 66; plot.label(ctx, `${nm} (${w})`, 190, y + 28, { size: 13, weight: 700, align: 'right', color: th.text }); ctx.save(); ctx.fillStyle = VCS.rgba([BLUE, PURPLE, AMBER, RED, GREEN][k], 0.6); ctx.fillRect(210, y + 8, v / 5 * 500, 30); ctx.restore(); plot.label(ctx, String(v), 220 + v / 5 * 500, y + 29, { size: 13, weight: 800, color: th.text }); ctx.save(); ctx.fillStyle = VCS.rgba(SLATE, 0.5); ctx.fillRect(800, y + 8, w / tw * 160, 30); ctx.restore(); });
        plot.label(ctx, 'weight share', 880, 22, { size: 11, align: 'center', color: th.muted });
        plot.label(ctx, `360 score = ${fr.d}`, 500, 400, { size: 18, weight: 800, align: 'center', color: GREEN });
        head.innerHTML = `<span class="ht-pill">360°</span><span class="ht-pill b">manager ${wm}</span><span class="ht-pill g">${fr.d}</span>`;
      } else if (fr.kind === 'mbo') {
        const N = ['Revenue', 'Qualified leads', 'Customer NPS', 'Projects delivered'];
        H.OBJS.forEach(([w, t, a], k) => { const y = 40 + k * 80, pc = Math.min(1.2, a / t); plot.label(ctx, `${N[k]} (${w} %)`, 230, y + 28, { size: 13, weight: 700, align: 'right', color: th.text }); ctx.save(); ctx.strokeStyle = SLATE; ctx.strokeRect(250, y + 8, 500, 30); ctx.fillStyle = VCS.rgba(pc >= 1 ? GREEN : pc >= 0.8 ? AMBER : RED, 0.6); ctx.fillRect(250, y + 8, Math.min(1.2, pc) / 1.2 * 500, 30); ctx.restore(); plot.line(ctx, [[250 + 500 / 1.2, y + 2], [250 + 500 / 1.2, y + 44]], th.text, 2, [4, 3]); plot.label(ctx, `${a}/${t} = ${Math.round(pc * 1000) / 10} %`, 770, y + 29, { size: 12, weight: 700, color: th.text }); });
        plot.label(ctx, 'target', 250 + 500 / 1.2, 30, { size: 11, align: 'center', color: th.muted });
        plot.label(ctx, `MBO score ${fr.m} %`, 500, 390, { size: 18, weight: 800, align: 'center', color: PURPLE });
        head.innerHTML = `<span class="ht-pill">MBO</span><span class="ht-pill b">4 objectives</span><span class="ht-pill g">${fr.m} %</span>`;
      } else if (fr.kind === 'raters') {
        H.RATERS.forEach(([nm, r], k) => { const x = 30 + k * 245, cnt = [1, 2, 3, 4, 5].map(v => r.filter(x2 => x2 === v).length); plot.label(ctx, nm, x + 110, 30, { size: 14, weight: 800, align: 'center', color: RC[k] }); cnt.forEach((c, v) => { ctx.save(); ctx.fillStyle = VCS.rgba(RC[k], 0.6); ctx.fillRect(x + 10 + v * 42, 300 - c * 40, 36, c * 40); ctx.restore(); plot.label(ctx, String(v + 1), x + 28 + v * 42, 320, { size: 11, align: 'center', color: th.muted }); }); plot.label(ctx, `mean ${fr.rs[k].mean} · sd ${fr.rs[k].sd}`, x + 110, 350, { size: 12, align: 'center', color: th.text }); plot.label(ctx, fr.rs[k].flag, x + 110, 380, { size: 14, weight: 800, align: 'center', color: fr.rs[k].flag === 'none' ? GREEN : RED }); });
        head.innerHTML = '<span class="ht-pill">RATER ERRORS</span><span class="ht-pill b">mean & spread</span><span class="ht-pill g">calibrate</span>';
      } else if (fr.kind === 'meeting') {
        ['Be prepared', 'Clear structure', 'Right atmosphere', 'Good feedback', 'Use time well', 'Use praise', 'Let them talk', 'Invite self-assessment', 'Performance, not personality', 'Analyse performance', 'No surprise criticism', 'Agree measurable objectives'].forEach((t, k) => box(ctx, 30 + (k % 3) * 320, 20 + Math.floor(k / 3) * 98, 300, 80, [BLUE, PURPLE, GREEN][k % 3], `${k + 1}. ${t}`, '', th, 0.12));
        head.innerHTML = '<span class="ht-pill">REVIEW</span><span class="ht-pill b">12 golden rules</span><span class="ht-pill g">two-way</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'employees to rank', 2, 12, 1, n, v => { n = Math.round(v); kit.setFrames(build(), true); }, v => `${Math.round(v)}`);
    kit.slider(ctrl, '360 manager weight', 10, 70, 5, wm, v => { wm = Math.round(v); kit.setFrames(build(), true); }, v => `${Math.round(v)}`);
    return { frames: build(), render };
  });
})();
