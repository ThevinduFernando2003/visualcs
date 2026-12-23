/* VisualCS simulation — usability heuristics: checkout findings mapped onto Nielsen's ten heuristics, severity ratings averaged across four evaluators and sorted, the Nielsen–Landauer problems-found curve for a chosen λ, and the benefit–cost curve for the number of evaluators (all computed by VCS.heur) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('usability-heuristics', function (kit) {
    const H = VCS.heur, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Heuristic evaluation of a grocery checkout');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    const SC = [GREY, BLUE, AMBER, RED, '#7f1d1d'];
    let lam = 0.31, cost = 2000;
    function build() {
      const be = H.bestEvaluators(40, 1500, 4000, cost, lam);
      return [
        { s: 1, ph: 'map', t: 'Each finding is recorded with the heuristic it violates', x: 'Four evaluators inspected the checkout independently and merged their findings. Every row is a problem, and the marked column is the Nielsen heuristic it breaks. Heuristics 8 and 10 had no violations.' },
        { s: 2, ph: 'sev', t: 'Severity: mean of four 0–4 ratings, highest first', x: 'Ratings weigh frequency, impact and persistence. Averaging four evaluators smooths out individual bias. The 3+ problems (major or catastrophic) are fixed before release.' },
        { s: 3, ph: 'curve', t: `Problems found: ${(H.found(5, lam) * 100).toFixed(0)}% with 5 evaluators (λ = ${lam.toFixed(2)})`, x: `Each evaluator finds a share λ of the problems, so i evaluators find 1 − (1 − λ)^i. With λ = ${lam.toFixed(2)}, reaching 90% needs ${H.evaluatorsFor(0.9, lam)} evaluators. Each extra evaluator adds less than the one before.` },
        { s: 4, ph: 'cost', t: `Best team: ${be.i} evaluators at ${cost} per evaluator`, x: 'Net value = 40 problems × share found × 1 500 per problem − (4 000 fixed + cost × i). The net value peaks where an extra evaluator’s finds stop paying for the evaluator.', end: true }
      ];
    }
    function draw(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      head.innerHTML = `<span class="ht-pill">λ = ${lam.toFixed(2)}</span><span class="ht-pill b">5 evaluators: ${(H.found(5, lam) * 100).toFixed(1)}%</span><span class="ht-pill g">90% needs ${H.evaluatorsFor(0.9, lam)}</span><span class="ht-pill">best team ${H.bestEvaluators(40, 1500, 4000, cost, lam).i}</span>`;
      if (fr.ph === 'map') {
        const x0 = 330, cw = 62, rh = 36, y0 = 70;
        H.NIELSEN.forEach((h, k) => { plot.label(ctx, `H${k + 1}`, x0 + k * cw + cw / 2, y0 - 12, { size: 12, weight: 800, align: 'center' }); });
        H.FINDINGS.forEach(([p, h, r], q) => { const y = y0 + q * rh, mean = r.reduce((a, b) => a + b, 0) / r.length; plot.label(ctx, p, x0 - 10, y + 23, { size: 11.5, align: 'right' }); H.NIELSEN.forEach((_, k) => { ctx.save(); ctx.fillStyle = k === h ? SC[Math.round(mean)] : VCS.rgba(GREY, 0.08); ctx.fillRect(x0 + k * cw + 2, y + 2, cw - 4, rh - 4); ctx.restore(); }); });
        calc.textContent = H.NIELSEN.map((h, k) => `H${k + 1} ${h}`).join(' · '); return;
      }
      if (fr.ph === 'sev') {
        const pr = H.prioritise(), S = 140;
        pr.forEach((f, q) => { const y = 40 + q * 42, c0 = SC[Math.round(f.mean)]; plot.label(ctx, f.p, 380, y + 17, { size: 12, align: 'right' }); plot.label(ctx, f.h, 380, y + 33, { size: 10.5, align: 'right', color: th.muted }); ctx.save(); ctx.fillStyle = c0; ctx.fillRect(395, y + 6, f.mean * S, 26); ctx.restore(); plot.label(ctx, f.mean.toFixed(2), 402 + f.mean * S, y + 24, { size: 12, weight: 800, mono: true }); });
        [0, 1, 2, 3, 4].forEach(v => { plot.line(ctx, [[395 + v * S, 36], [395 + v * S, 380]], VCS.rgba(GREY, 0.3), 1); plot.label(ctx, String(v), 395 + v * S, 395, { size: 11, align: 'center', color: th.muted }); });
        calc.textContent = H.SEVERITY.join(' · '); return;
      }
      const X0 = 80, Y0 = 350, Xs = k => X0 + k * 40;
      if (fr.ph === 'curve') {
        const Ys = p => Y0 - p * 290; plot.line(ctx, [[X0, Y0], [X0 + 820, Y0]], th.axis, 1); plot.line(ctx, [[X0, Y0], [X0, 50]], th.axis, 1);
        [0.5, 0.75, 0.9].forEach(p => { plot.line(ctx, [[X0, Ys(p)], [X0 + 800, Ys(p)]], VCS.rgba(GREY, 0.35), 1, [4, 4]); plot.label(ctx, `${p * 100}%`, X0 - 6, Ys(p) + 4, { size: 11, align: 'right', color: th.muted }); });
        const pts = []; for (let k = 0; k <= 20; k++) pts.push([Xs(k), Ys(H.found(k, lam))]); plot.line(ctx, pts, PURPLE, 3); for (let k = 1; k <= 20; k++) plot.point(ctx, Xs(k), Ys(H.found(k, lam)), 'circle', k === 5 ? GREEN : PURPLE, k === 5 ? 7 : 4);
        const pts2 = []; for (let k = 0; k <= 20; k++) pts2.push([Xs(k), Ys(H.found(k, 0.31))]); if (Math.abs(lam - 0.31) > 1e-9) plot.line(ctx, pts2, GREY, 1.5, [5, 4]);
        [1, 5, 10, 15, 20].forEach(k => plot.label(ctx, String(k), Xs(k), Y0 + 16, { size: 11, align: 'center', color: th.muted })); plot.label(ctx, 'number of evaluators', Xs(10), Y0 + 34, { size: 12, align: 'center', color: th.muted });
        calc.textContent = [1, 2, 3, 5, 10].map(k => `${k}: ${(H.found(k, lam) * 100).toFixed(1)}%`).join(' · ') + (Math.abs(lam - 0.31) > 1e-9 ? ' (dashed: λ = 0.31)' : ''); return;
      }
      const nets = []; for (let k = 1; k <= 20; k++) nets.push(40 * H.found(k, lam) * 1500 - (4000 + cost * k)); const lo = Math.min(0, ...nets), hi = Math.max(...nets), Ys = v => Y0 - (v - lo) / (hi - lo || 1) * 280, be = H.bestEvaluators(40, 1500, 4000, cost, lam);
      plot.line(ctx, [[X0, Ys(0)], [X0 + 820, Ys(0)]], th.axis, 1.5); plot.line(ctx, [[X0, Y0], [X0, 50]], th.axis, 1);
      nets.forEach((v, q) => { const k = q + 1; ctx.save(); ctx.fillStyle = k === be.i ? GREEN : VCS.rgba(v >= 0 ? BLUE : RED, 0.6); const y1 = Ys(Math.max(v, 0)), y2 = Ys(Math.min(v, 0)); ctx.fillRect(Xs(k) - 12, y1, 24, Math.max(1, y2 - y1)); ctx.restore(); });
      [1, 5, 10, 15, 20].forEach(k => plot.label(ctx, String(k), Xs(k), Y0 + 16, { size: 11, align: 'center', color: th.muted })); plot.label(ctx, `best: ${be.i} evaluators, net ${Math.round(be.net)}`, Xs(be.i) + 16, Ys(be.net) - 6, { size: 13, weight: 800, color: GREEN });
      calc.textContent = `net(i) = 40 × (1 − (1 − ${lam.toFixed(2)})^i) × 1500 − (4000 + ${cost}·i) · best i = ${be.i}`;
    }
    function render(i, fr) { draw(i, fr); }
    kit.slider(ctrl, 'λ per evaluator', 0.1, 0.6, 0.01, lam, v => { lam = v; kit.setFrames(build(), true); }, v => v.toFixed(2));
    kit.slider(ctrl, 'cost per evaluator', 500, 6000, 250, cost, v => { cost = v; kit.setFrames(build(), true); }, v => String(v));
    return { frames: build(), render };
  });
})();
