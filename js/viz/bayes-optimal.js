/* VisualCS simulation — natural-frequency Bayes theorem, class densities weighted by priors, posterior and decision regions, Bayes error vs any threshold, cost-shifted threshold and the Bayes optimal vote (all animated) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('bayes-optimal', function (kit) {
    const B = VCS.bdt, plot = VCS.plot, N = VCS.dist.norm;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Bayes theorem as natural frequencies, class densities, posterior, decision regions and Bayes error');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ed = kit.h('div', { class: 'lp-panel' }); kit.below.appendChild(ed);
    const ctrl = kit.h('div', { class: 'sliders' }); kit.below.appendChild(ctrl);
    let P = { ...B.DEF }, thr = 0.6, pre = 'equal';
    const r = v => String(B.r4(v)).replace('-', '−'), pc = v => (Math.round(v * 1e4) / 100) + '%';
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706';
    const XR = [-4, 8];
    function build() {
      return [
        { s: 0, ph: 'test', t: 'Bayes theorem with 1000 people: prevalence 2%, sensitivity 90%, specificity 90%', x: 'Each dot is a person. Red = ill, grey = healthy; a dark ring marks a positive test. Count the ringed dots: most of them are healthy.' },
        { s: 1, ph: 'dens', t: 'Class densities: how the reading x is spread in each class', x: 'f₀ (healthy, blue) and f₁ (ill, red) are the likelihoods p(x | class). They say nothing yet about how common each class is.' },
        { s: 2, ph: 'joint', t: `Weight by priors: π₀ = ${r(1 - P.p1)}, π₁ = ${r(P.p1)}`, x: 'Multiplying each curve by its prior gives π·f(x). The rarer class shrinks. Where the weighted curves cross is the minimum-error threshold.' },
        { s: 3, ph: 'post', t: 'Posterior P(class | x) and the decision regions', x: 'Divide by the total to get posteriors that add to 1. The Bayes rule picks the class whose posterior is above the cost-based line (½ for equal costs).' },
        { s: 4, ph: 'err', t: 'Bayes error: the smallest possible overlap', x: 'Shaded: false alarms (blue area right of the cut) + misses (red area left of it). Move “your threshold”: the error curve on the right is lowest exactly at the Bayes threshold.' },
        { s: 5, ph: 'cost', t: 'Costs move the threshold; the Bayes optimal classifier averages hypotheses', x: 'Raise the miss cost λ₁₀: the cut moves left. Right: three hypotheses vote, weighted by posterior — the most probable one (MAP) is outvoted.', end: true }
      ];
    }
    const grid = (n = 240) => [...Array(n + 1)].map((_, i) => XR[0] + (XR[1] - XR[0]) * i / n);
    function curve(ctx, A, f, color, w = 2.5, upto = Infinity, dash) {
      const pts = grid().filter(x => x <= upto).map(x => [A.X(x), A.Y(f(x))]); plot.line(ctx, pts, color, w, dash);
    }
    function area(ctx, A, f, a, b, color) {
      a = Math.max(a, XR[0]); b = Math.min(b, XR[1]); if (b <= a) return;
      const xs = grid(400).filter(x => x >= a && x <= b); xs.unshift(a); xs.push(b);
      ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(A.X(a), A.Y(0)); xs.forEach(x => ctx.lineTo(A.X(x), A.Y(f(x)))); ctx.lineTo(A.X(b), A.Y(0)); ctx.closePath(); ctx.fill();
    }
    function vline(ctx, A, x, color, label, yr) { if (x < XR[0] || x > XR[1]) return; plot.line(ctx, [[A.X(x), A.Y(yr[0])], [A.X(x), A.Y(yr[1])]], color, 2, [6, 4]); if (label) plot.label(ctx, label, A.X(x) + 5, A.Y(yr[1]) + 16, { size: 12, weight: 800, color, bg: plot.theme().surface }); }
    const box = { x: 60, y: 20, w: 560, h: 320 };
    function info(ctx, lines, x0 = 660, y0 = 40) { lines.forEach((l, k) => plot.label(ctx, l[0], x0, y0 + k * 26, { size: l[2] || 13, mono: !l[3], weight: l[1] ? 800 : 600, color: l[1] || plot.theme().text })); }
    function draw(i, fr, t) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), S = B.bayes(P), cutStr = S.cuts.map(r).join(' and ');
      const f0 = x => N.pdf(x, P.m0, P.s0), f1 = x => N.pdf(x, P.m1, P.s1), j0 = x => (1 - P.p1) * f0(x), j1 = x => P.p1 * f1(x);
      head.innerHTML = `<span class="ht-pill">${B.PRESETS[pre] ? B.PRESETS[pre].name : 'custom'}</span><span class="ht-pill b">π₁ = ${r(P.p1)}</span><span class="ht-pill">x* = ${cutStr || 'none'}</span><span class="ht-pill r">Bayes error ${pc(S.error)}</span>${P.c10 !== 1 ? `<span class="ht-pill g">miss cost ×${r(P.c10)}</span>` : ''}`;
      if (fr.ph === 'test') {
        const T = B.test(), shown = Math.round(t * 1000), cs = 11, x0 = 30, y0 = 40;
        plot.label(ctx, '1000 people', x0, 26, { size: 14, weight: 800 });
        const kind = k => (k < T.tp ? 'tp' : k < T.ill ? 'fn' : k < T.ill + T.fp ? 'fp' : 'tn');
        for (let k = 0; k < shown; k++) {
          const c = k % 40, rr = Math.floor(k / 40), x = x0 + c * cs + cs / 2, y = y0 + rr * cs + cs / 2, kd = kind(k);
          ctx.fillStyle = kd === 'tp' || kd === 'fn' ? RED : VCS.rgba('#94a3b8', 0.75); ctx.beginPath(); ctx.arc(x, y, 3.6, 0, 7); ctx.fill();
          if ((kd === 'tp' || kd === 'fp') && t > 0.55) { ctx.strokeStyle = th.text; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.stroke(); }
        }
        ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(x0 + 6, 346, 4, 0, 7); ctx.fill(); plot.label(ctx, 'ill', x0 + 16, 350, { size: 12 });
        ctx.fillStyle = VCS.rgba('#94a3b8', 0.75); ctx.beginPath(); ctx.arc(x0 + 66, 346, 4, 0, 7); ctx.fill(); plot.label(ctx, 'healthy', x0 + 76, 350, { size: 12 });
        ctx.strokeStyle = th.text; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(x0 + 156, 346, 5, 0, 7); ctx.stroke(); plot.label(ctx, 'tested positive', x0 + 166, 350, { size: 12 });
        const nodes = [[640, 40, '1000 people', th.text], [560, 130, `${T.ill} ill`, RED], [800, 130, `${T.ok} healthy`, th.muted], [510, 220, `${T.tp} test +`, RED], [610, 220, `${T.fn} test −`, RED], [750, 220, `${T.fp} test +`, th.muted], [860, 220, `${T.tn} test −`, th.muted]];
        const edges = [[0, 1, '2%'], [0, 2, '98%'], [1, 3, '90%'], [1, 4, '10%'], [2, 5, '10%'], [2, 6, '90%']];
        const vis = Math.min(1, t * 1.6);
        edges.forEach(([a, b, l], k) => { if (k / edges.length > vis) return; const A = nodes[a], Bn = nodes[b]; plot.line(ctx, [[A[0], A[1] + 8], [Bn[0], Bn[1] - 18]], th.axis, 1.5); plot.label(ctx, l, (A[0] + Bn[0]) / 2 + (Bn[0] > A[0] ? 6 : -30), (A[1] + Bn[1]) / 2, { size: 11, color: th.muted }); });
        nodes.forEach(([x, y, l, c], k) => { if (k / nodes.length <= vis) plot.label(ctx, l, x, y, { size: 13, weight: 800, align: 'center', color: c, bg: th.surface }); });
        if (t > 0.7) {
          const k = Math.min(1, (t - 0.7) / 0.3), bw = 440 * k, x = 520, y = 280, tot = T.tp + T.fp;
          plot.label(ctx, `positives: ${tot}`, x, y - 8, { size: 13, weight: 800 });
          ctx.fillStyle = RED; ctx.fillRect(x, y, bw * T.tp / tot, 30); ctx.fillStyle = VCS.rgba('#94a3b8', 0.75); ctx.fillRect(x + bw * T.tp / tot, y, bw * T.fp / tot, 30);
          plot.label(ctx, `P(ill | +) = ${T.tp} / ${tot} = ${pc(T.ppv)}`, x, y + 60, { size: 16, weight: 800, color: RED });
        }
        calc.textContent = `P(ill | +) = P(+ | ill)P(ill) / P(+) = 0.9 × 0.02 / ${B.r4(T.pPos)} = ${r(T.ppv)} — the 98 false positives come from the much larger healthy group`;
        return;
      }
      const yTop = Math.max(...grid().map(x => Math.max(f0(x), f1(x)))) * 1.12;
      if (fr.ph === 'dens' || fr.ph === 'joint') {
        const A = plot.axes(ctx, box, XR, [0, yTop], { xlabel: 'reading x', ylabel: 'density', xticks: 6, yticks: 4 });
        if (fr.ph === 'dens') {
          const up = XR[0] + (XR[1] - XR[0]) * t;
          curve(ctx, A, f0, BLUE, 3, up); curve(ctx, A, f1, RED, 3, up);
          if (t > 0.98) { plot.label(ctx, 'f₀ = p(x | healthy)', A.X(P.m0) - 60, A.Y(f0(P.m0)) - 10, { size: 13, weight: 800, color: BLUE, bg: th.surface }); plot.label(ctx, 'f₁ = p(x | ill)', A.X(P.m1) - 10, A.Y(f1(P.m1)) - 10, { size: 13, weight: 800, color: RED, bg: th.surface }); }
          info(ctx, [['Class models (likelihoods)', th.text, 14, 1], [`healthy: N(${r(P.m0)}, ${r(P.s0)}²)`, BLUE], [`ill:     N(${r(P.m1)}, ${r(P.s1)}²)`, RED], ['Each curve has area 1.', th.muted, 13, 1], ['Priors not used yet.', th.muted, 13, 1]]);
          calc.textContent = 'likelihood p(x | c): how typical a reading is within each class';
        } else {
          const w0 = 1 + t * (1 - P.p1 - 1), w1 = 1 + t * (P.p1 - 1);
          curve(ctx, A, f0, VCS.rgba(BLUE, 0.25), 1.5, Infinity, [4, 4]); curve(ctx, A, f1, VCS.rgba(RED, 0.25), 1.5, Infinity, [4, 4]);
          area(ctx, A, x => w0 * f0(x), XR[0], XR[1], VCS.rgba(BLUE, 0.12)); area(ctx, A, x => w1 * f1(x), XR[0], XR[1], VCS.rgba(RED, 0.12));
          curve(ctx, A, x => w0 * f0(x), BLUE, 3); curve(ctx, A, x => w1 * f1(x), RED, 3);
          if (t > 0.98) { S.cuts.forEach(c => vline(ctx, A, c, GREEN, 'x* = ' + r(c), [0, yTop])); plot.label(ctx, 'π₀f₀', A.X(P.m0) - 14, A.Y(j0(P.m0)) - 10, { size: 14, weight: 800, color: BLUE }); plot.label(ctx, 'π₁f₁', A.X(P.m1), A.Y(j1(P.m1)) - 10, { size: 14, weight: 800, color: RED }); }
          info(ctx, [['Joint density = prior × likelihood', th.text, 14, 1], [`π₀ = ${r(1 - P.p1)}  π₁ = ${r(P.p1)}`], ['dashed: before weighting', th.muted, 13, 1], [`cross at x* = ${cutStr}`, GREEN], ['Right of x*: π₁f₁ is larger → say “ill”.', th.muted, 13, 1]]);
          calc.textContent = `p(x) = π₀f₀(x) + π₁f₁(x) is the evidence; the larger term wins`;
        }
        return;
      }
      if (fr.ph === 'post') {
        const A = plot.axes(ctx, box, XR, [0, 1], { xlabel: 'reading x', ylabel: 'posterior', xticks: 6, yticks: 4 }), pt = P.c01 / (P.c01 + P.c10), sweep = XR[0] + (XR[1] - XR[0]) * t;
        const sx = Math.min(sweep, XR[1]), band = (a, b2, c) => { a = Math.max(a, XR[0]); b2 = Math.min(b2, sx); if (b2 > a) { ctx.fillStyle = c; ctx.fillRect(A.X(a), box.y, A.X(b2) - A.X(a), box.h); } };
        band(XR[0], XR[1], VCS.rgba(BLUE, 0.1)); S.R.forEach(([a, b2]) => { const lo = a === null ? -Infinity : a, hi = b2 === null ? Infinity : b2; band(lo, hi, th.surface); band(lo, hi, VCS.rgba(RED, 0.14)); });
        plot.axes(ctx, box, XR, [0, 1], { xticks: 6, yticks: 4, grid: false });
        plot.line(ctx, [[A.X(XR[0]), A.Y(pt)], [A.X(XR[1]), A.Y(pt)]], AMBER, 2, [6, 4]); plot.label(ctx, `threshold ${r(pt)}`, A.X(XR[0]) + 6, A.Y(pt) - 6, { size: 12, weight: 800, color: AMBER });
        curve(ctx, A, x => 1 - B.posterior(P, x), BLUE, 3, sweep); curve(ctx, A, x => B.posterior(P, x), RED, 3, sweep);
        if (t > 0.98) S.cuts.forEach(c => vline(ctx, A, c, GREEN, 'x* = ' + r(c), [0, 1]));
        const x5 = 2;
        info(ctx, [['Posterior = joint / evidence', th.text, 14, 1], [`at x = ${x5}: P(ill | x) = ${r(B.posterior(P, x5))}`], ['red curve: P(ill | x)', RED, 13, 1], ['blue curve: P(healthy | x)', BLUE, 13, 1], ['shaded red: decide “ill”', RED, 13, 1], ['shaded blue: decide “healthy”', BLUE, 13, 1], [`posterior line λ₀₁/(λ₀₁+λ₁₀) = ${r(pt)}`, AMBER]]);
        calc.textContent = `P(ill | x) = π₁f₁ / (π₀f₀ + π₁f₁); decide “ill” where it is above ${r(pt)}`;
        return;
      }
      const yJ = Math.max(...grid().map(x => Math.max(j0(x), j1(x)))) * 1.15;
      if (fr.ph === 'err') {
        const A = plot.axes(ctx, { x: 60, y: 20, w: 520, h: 320 }, XR, [0, yJ], { xlabel: 'reading x', ylabel: 'π · f(x)', xticks: 6, yticks: 4 });
        const tc = S.cuts.length === 1 ? S.cuts[0] + (thr - S.cuts[0]) * t : thr, U = B.thresholdRule(P, tc);
        area(ctx, A, j0, tc, XR[1], VCS.rgba(BLUE, 0.35)); area(ctx, A, j1, XR[0], tc, VCS.rgba(RED, 0.35));
        curve(ctx, A, j0, BLUE, 3); curve(ctx, A, j1, RED, 3);
        S.cuts.forEach(c => vline(ctx, A, c, GREEN, 'Bayes x*', [0, yJ])); vline(ctx, A, tc, th.text, 'your cut', [0, yJ * 0.82]);
        const E = plot.axes(ctx, { x: 680, y: 30, w: 290, h: 200 }, [-1, 4], [0, 0.7], { xlabel: 'threshold', ylabel: 'error', xticks: 5, yticks: 4 });
        plot.line(ctx, [...Array(101)].map((_, k) => { const x = -1 + 5 * k / 100; return [E.X(x), E.Y(Math.min(0.7, B.thresholdRule(P, x).error))]; }), th.text, 2);
        if (S.cuts.length === 1) plot.circle(ctx, E.X(S.cuts[0]), E.Y(S.error), 6, GREEN, { fill: GREEN });
        if (tc >= -1 && tc <= 4) plot.circle(ctx, E.X(tc), E.Y(Math.min(0.7, U.error)), 6, th.text, { fill: AMBER });
        plot.label(ctx, `your error ${pc(U.error)} = ${pc(U.fa)} alarms + ${pc(U.miss)} misses`, 600, 300, { size: 13, weight: 800 });
        plot.label(ctx, `Bayes error ${pc(S.error)} (excess ${pc(Math.max(0, U.error - S.error))})`, 600, 326, { size: 13, weight: 800, color: GREEN });
        calc.textContent = `error(t) = π₀P(x > t | 0) + π₁P(x < t | 1); minimum ${r(S.error)} at x* = ${cutStr}${S.cuts.length > 1 ? ' (two cuts: the right panel shows single-cut rules only)' : ''}`;
        return;
      }
      if (fr.ph === 'cost') {
        const c0 = x => P.c01 * j0(x), c1 = x => P.c10 * j1(x), yC = Math.max(...grid().map(x => Math.max(c0(x), c1(x)))) * 1.15;
        const A = plot.axes(ctx, { x: 60, y: 20, w: 520, h: 320 }, XR, [0, yC], { xlabel: 'reading x', ylabel: 'λ · π · f(x)', xticks: 6, yticks: 4 });
        const E = B.bayes({ ...P, c10: 1, c01: 1 });
        curve(ctx, A, c0, BLUE, 3); curve(ctx, A, c1, RED, 3);
        if (P.c10 !== P.c01) E.cuts.forEach(c => vline(ctx, A, c, th.muted, 'equal-cost x*', [0, yC * 0.75])); else plot.label(ctx, 'raise the miss-cost slider to move the cut', 70, 44, { size: 12, color: th.muted, bg: th.surface });
        S.cuts.forEach(c => vline(ctx, A, c, GREEN, 'cost x* = ' + r(c), [0, yC]));
        plot.label(ctx, `risk ${r(S.risk)}  ·  error ${pc(S.error)}`, 70, 380, { size: 13, weight: 800, color: GREEN });
        const O = B.optimal(), bx = 640, by = 50, bw = 260;
        plot.label(ctx, 'Bayes optimal classifier', bx, by - 16, { size: 14, weight: 800 });
        B.HYP.forEach((h, k) => { const y = by + k * 42, w = bw * h.post * Math.min(1, t * 1.5); ctx.fillStyle = h.pred === '+' ? RED : BLUE; ctx.fillRect(bx + 40, y, w, 26); plot.label(ctx, h.h, bx, y + 18, { size: 14, weight: 800 }); plot.label(ctx, `P = ${h.post} → ${h.pred}`, bx + 48 + w, y + 18, { size: 12, weight: 800 }); });
        const tt = Math.max(0, (t - 0.55) / 0.45);
        ['+', '−'].forEach((v, k) => { const y = by + 160 + k * 42, w = bw * O.vote[v] * tt; ctx.fillStyle = v === '+' ? RED : BLUE; ctx.fillRect(bx + 40, y, w, 26); plot.label(ctx, 'vote ' + v, bx - 8, y + 18, { size: 13, weight: 800 }); if (tt > 0) plot.label(ctx, String(O.vote[v]), bx + 48 + w, y + 18, { size: 12, weight: 800 }); });
        if (t > 0.98) { plot.label(ctx, `MAP (${O.map}) predicts ${O.mapPred}`, bx, by + 270, { size: 13, weight: 800, color: RED }); plot.label(ctx, `Bayes optimal predicts ${O.optimal}`, bx, by + 296, { size: 13, weight: 800, color: BLUE }); }
        calc.textContent = `decide “ill” when λ₁₀π₁f₁ > λ₀₁π₀f₀ — with λ₁₀ = ${r(P.c10)} the cut is ${cutStr}; posterior threshold ${r(P.c01 / (P.c01 + P.c10))}`;
      }
    }
    function render(i, fr, o) { plot.animate(C, o && o.animate, fr.ph === 'test' ? 1400 : 1000, t => draw(i, fr, t)); }
    const row = kit.h('div', { class: 'lp-row' }); ed.appendChild(row);
    row.appendChild(kit.h('span', { class: 'sim-cap' }, 'Scenario'));
    const bs = {}, sl = {};
    Object.entries(B.PRESETS).forEach(([key, Pr]) => { const b = kit.h('button', { class: 'btn btn-sm' + (key === pre ? ' on' : ''), type: 'button' }, Pr.name); bs[key] = b; b.addEventListener('click', () => { pre = key; P = { ...Pr.P }; Object.entries(bs).forEach(([j, x]) => x.classList.toggle('on', j === key)); Object.entries(sl).forEach(([k, inp]) => { inp.value = P[k]; inp.nextElementSibling.textContent = P[k]; }); kit.setFrames(build(), true); }); row.appendChild(b); });
    const set = (k, v) => { P[k] = v; pre = ''; Object.values(bs).forEach(x => x.classList.remove('on')); kit.setFrames(build(), true); };
    sl.p1 = kit.slider(ctrl, 'prior π₁ (ill)', 0.02, 0.9, 0.01, P.p1, v => set('p1', v));
    sl.m1 = kit.slider(ctrl, 'mean μ₁', 0.5, 5, 0.1, P.m1, v => set('m1', v));
    sl.s1 = kit.slider(ctrl, 'spread σ₁', 0.5, 3, 0.1, P.s1, v => set('s1', v));
    sl.c10 = kit.slider(ctrl, 'miss cost λ₁₀', 1, 10, 0.5, P.c10, v => set('c10', v));
    kit.slider(ctrl, 'your threshold', -1, 4, 0.05, thr, v => { thr = v; kit.setFrames(build(), true); });
    return { frames: build(), render };
  });
})();
