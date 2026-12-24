/* VisualCS simulation — decision analysis: the plant-size payoff table, each criterion under uncertainty highlighting the values it uses and the row it picks (slider: Hurwicz α), the regret table, EMV bars against expected value with perfect information (slider: P(high demand)), Bayesian revision of the market probabilities for a consultant’s report, and the rolled-back decision tree with EVSI; from VCS.aor */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('decision-analysis', function (kit) {
    const A = VCS.aor, D = A.DATA, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Decision analysis');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', AMBER = '#d97706', RED = '#dc2626', PURPLE = '#7c3aed';
    const P = D.projects, I = D.invest, f2 = v => (+(+v).toFixed(2)).toString();
    let alpha = P.alpha, pHigh = P.pr[0];
    const probs = () => { const rest = 1 - pHigh, base = P.pr[1] + P.pr[2]; return [pHigh, rest * P.pr[1] / base, rest * P.pr[2] / base]; };
    function build() {
      const f = [], cr = A.criteria(P.pay, alpha), pr = probs(), em = A.emv(P.pay, pr), ev = A.evsi(I.pay, I.prior, I.like);
      f.push({ s: 0, cr, crit: null, t: 'Payoff table (millions): four alternatives × three demand states.', x: 'Alternatives are under our control; states of nature are not.' });
      [['maximax', 'max', 'Optimist: best of the best cases'], ['maximin', 'min', 'Pessimist: best of the worst cases'], ['laplace', 'avg', 'Equal likelihood: best average'], ['hurwicz', 'hur', `Hurwicz: α·max + (1 − α)·min with α = ${alpha}`]].forEach(([k, col, txt], n) => f.push({ s: 1, cr, crit: k, col, t: `${txt} → ${P.names[cr.pick[k]]} (${cr.rows.map(r => f2(r[col])).join(', ')})`, x: n === 3 ? 'α = 1 gives maximax, α = 0 maximin.' : 'Each criterion summarises a row by one number, then picks the best row.' }));
      f.push({ s: 2, cr, regret: true, t: `Regret = column best (${cr.colMax.join(', ')}) − payoff. Max regrets ${cr.rows.map(r => r.maxReg).join(', ')} → minimax regret picks ${P.names[cr.pick.minimaxRegret]}.`, x: 'Regret is the opportunity loss of not having picked the best alternative for the state that occurred.' });
      f.push({ s: 3, em, pr, t: `P = (${pr.map(f2).join(', ')}): EMV ${em.emv.map(f2).join(', ')} → ${P.names[em.best]}. EVwPI = ${f2(em.evwpi)}, EVPI = ${f2(em.evpi)} = min EOL.`, x: 'EVPI is the most any forecast could be worth.' });
      f.push({ s: 4, ev, t: `Consultant: P(fav | G) = 0.8, P(unfav | D) = 0.7. P(fav) = ${f2(ev.reps[0].pk)}; P(G | fav) = ${f2(ev.reps[0].post[0])}, P(G | unfav) = ${f2(ev.reps[1].post[0])}.`, x: 'Bayes: posterior ∝ likelihood × prior, normalised by P(report).' });
      f.push({ s: 5, ev, t: `Roll back: favourable → ${I.names[ev.reps[0].best]} (${f2(ev.reps[0].value)}), unfavourable → ${I.names[ev.reps[1].best]} (${f2(ev.reps[1].value)}). EVwSI = ${f2(ev.evwsi)}, EVSI = ${f2(ev.evsi)}, efficiency ${(ev.efficiency * 100).toFixed(1)}%.`, x: 'Hire the consultant only if the fee is below the EVSI.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.cr && !fr.regret) {
        const cr = fr.cr, colIdx = { max: null, min: null }, pick = fr.crit ? cr.pick[fr.crit] : -1;
        const rows = [['alternative', ...P.states, fr.col ? { max: 'row max', min: 'row min', avg: 'average', hur: `Hurwicz α=${alpha}` }[fr.col] : ''], ...P.pay.map((r, k) => [P.names[k], ...r, fr.col ? f2(cr.rows[k][fr.col]) : ''])];
        plot.table(ctx, 30, 40, rows, { colW: [190, 130, 130, 130, 170], rowH: 54, head: true, size: 15, fill: (r, c) => { if (r === 0) return null; const k = r - 1, v = P.pay[k][c - 1]; if (k === pick) return VCS.rgba(GREEN, 0.25); if (c >= 1 && c <= 3 && fr.col === 'max' && v === cr.rows[k].max) return VCS.rgba(AMBER, 0.25); if (c >= 1 && c <= 3 && fr.col === 'min' && v === cr.rows[k].min) return VCS.rgba(RED, 0.18); return c >= 1 && c <= 3 ? VCS.rgba(v >= 0 ? BLUE : RED, Math.min(0.25, Math.abs(v) / 700)) : null; } });
        void colIdx;
        if (fr.crit) plot.label(ctx, `${fr.crit} → ${P.names[pick]}`, 30, 380, { size: 20, weight: 800, color: GREEN });
        head.innerHTML = `<span class="ht-pill">${fr.crit ? fr.crit.toUpperCase() : 'PAYOFF TABLE'}</span><span class="ht-pill b">4 × 3</span><span class="ht-pill g">${fr.crit ? P.names[pick] : 'no probabilities'}</span>`;
      } else if (fr.regret) {
        const cr = fr.cr, pick = cr.pick.minimaxRegret;
        plot.table(ctx, 30, 40, [['regret', ...P.states, 'max', 'sum'], ...cr.regret.map((r, k) => [P.names[k], ...r, cr.rows[k].maxReg, cr.rows[k].sumReg])], { colW: [190, 130, 130, 130, 100, 100], rowH: 54, head: true, size: 15, fill: (r, c) => (r > 0 && r - 1 === pick ? VCS.rgba(GREEN, 0.25) : r > 0 && c >= 1 && c <= 3 ? VCS.rgba(AMBER, Math.min(0.35, cr.regret[r - 1][c - 1] / 400)) : null) });
        plot.label(ctx, `column best: ${cr.colMax.join(', ')} → minimax regret picks ${P.names[pick]}`, 30, 380, { size: 16, weight: 800, color: GREEN });
        head.innerHTML = `<span class="ht-pill">REGRET</span><span class="ht-pill b">opportunity loss</span><span class="ht-pill g">${P.names[pick]}</span>`;
      } else if (fr.em) {
        const em = fr.em, L = 120, R = 900, T = 50, B = 340, X = k => L + (k + 0.5) / 4 * (R - L), Y = v => B - v / 100 * (B - T);
        plot.line(ctx, [[L, B], [R, B]], th.muted, 1);
        em.emv.forEach((v, k) => { const best = k === em.best; ctx.save(); ctx.fillStyle = VCS.rgba(best ? GREEN : BLUE, best ? 0.7 : 0.45); ctx.fillRect(X(k) - 50, Y(Math.max(0, v)), 100, Math.abs(Y(v) - B)); ctx.restore(); plot.label(ctx, `EMV ${f2(v)}`, X(k), Y(Math.max(0, v)) - 8, { size: 14, weight: 800, align: 'center' }); plot.label(ctx, P.names[k], X(k), B + 20, { size: 13, weight: 700, align: 'center' }); plot.label(ctx, `EOL ${f2(em.eol[k])}`, X(k), B + 40, { size: 12, align: 'center', color: th.muted }); });
        plot.line(ctx, [[L, Y(em.evwpi)], [R, Y(em.evwpi)]], PURPLE, 2.5, [6, 4]); plot.label(ctx, `EVwPI ${f2(em.evwpi)}`, R, Y(em.evwpi) - 8, { size: 14, weight: 800, align: 'right', color: PURPLE });
        plot.arrow(ctx, X(em.best) + 70, Y(em.emv[em.best]), X(em.best) + 70, Y(em.evwpi), RED, { w: 2.5, label: `EVPI ${f2(em.evpi)}` });
        plot.label(ctx, `P(high, moderate, low) = (${fr.pr.map(f2).join(', ')})`, L, T - 18, { size: 13, color: th.muted });
        head.innerHTML = `<span class="ht-pill">EMV</span><span class="ht-pill b">best ${P.names[em.best]}</span><span class="ht-pill g">EVPI ${f2(em.evpi)}</span>`;
      } else if (fr.s === 4) {
        const ev = fr.ev, x0 = 60, nodes = [];
        I.states.forEach((s, si) => { const y = 110 + si * 200; plot.label(ctx, `${s}  P = ${I.prior[si]}`, x0, y, { size: 15, weight: 800, color: si ? RED : GREEN });
          I.reports.forEach((rep, k) => { const yy = y - 50 + k * 100, lk = I.like[si][k], joint = I.prior[si] * lk; plot.arrow(ctx, x0 + 170, y - 5, x0 + 330, yy - 5, VCS.rgba(th.muted, 0.7), { w: 1.5, label: `${lk}` }); plot.label(ctx, `${rep}: joint ${f2(joint)}`, x0 + 340, yy, { size: 13, weight: 700 }); nodes.push([rep, joint]); }); });
        ev.reps.forEach((r, k) => { const y = 120 + k * 160; plot.label(ctx, `P(${I.reports[k]}) = ${f2(r.pk)}`, 680, y, { size: 15, weight: 800, color: PURPLE }); plot.label(ctx, `P(Growing | ${I.reports[k].toLowerCase()}) = ${f2(r.post[0])}`, 680, y + 26, { size: 13 }); plot.label(ctx, `P(Declining | ${I.reports[k].toLowerCase()}) = ${f2(r.post[1])}`, 680, y + 48, { size: 13 }); });
        head.innerHTML = '<span class="ht-pill">BAYES</span><span class="ht-pill b">prior × likelihood</span><span class="ht-pill g">posteriors</span>';
      } else if (fr.s === 5) {
        const ev = fr.ev, sq = (x, y, c) => { ctx.save(); ctx.fillStyle = VCS.rgba(c, 0.25); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.fillRect(x - 12, y - 12, 24, 24); ctx.strokeRect(x - 12, y - 12, 24, 24); ctx.restore(); }, ci = (x, y, c) => plot.circle(ctx, x, y, 12, c, { fill: VCS.rgba(c, 0.25), lw: 2 });
        sq(50, 215, BLUE); plot.label(ctx, `hire: ${f2(ev.evwsi)}`, 50, 250, { size: 12, weight: 800, align: 'center', color: GREEN });
        ci(240, 120, AMBER); plot.arrow(ctx, 62, 210, 228, 125, GREEN, { w: 3, label: 'hire' });
        sq(240, 350, BLUE); plot.arrow(ctx, 62, 222, 228, 345, VCS.rgba(th.muted, 0.7), { w: 1.5, label: 'no' }); plot.label(ctx, `best prior EMV ${f2(ev.base.emv[ev.base.best])} (${I.names[ev.base.best]})`, 260, 355, { size: 13, weight: 700 });
        ev.reps.forEach((r, k) => { const y = 50 + k * 150; sq(470, y, BLUE); plot.arrow(ctx, 252, 120, 458, y, VCS.rgba(AMBER, 0.8), { w: 2, label: `${I.reports[k]} ${f2(r.pk)}` });
          r.emv.forEach((v, a) => { const yy = y - 40 + a * 40, best = a === r.best; plot.arrow(ctx, 482, y, 640, yy, best ? GREEN : VCS.rgba(th.muted, 0.5), { w: best ? 3 : 1.2 }); plot.label(ctx, `${I.names[a]}: ${f2(v)}`, 650, yy + 4, { size: 13, weight: best ? 800 : 500, color: best ? GREEN : th.text }); });
          plot.label(ctx, f2(r.value), 470, y + 32, { size: 12, weight: 800, align: 'center', color: GREEN }); });
        plot.label(ctx, `EVSI = ${f2(ev.evwsi)} − ${f2(ev.base.emv[ev.base.best])} = ${f2(ev.evsi)} · EVPI = ${f2(ev.base.evpi)} · efficiency ${(ev.efficiency * 100).toFixed(1)}%`, 260, 410, { size: 14, weight: 800, color: PURPLE });
        head.innerHTML = `<span class="ht-pill">DECISION TREE</span><span class="ht-pill b">roll back</span><span class="ht-pill g">EVSI ${f2(ev.evsi)}</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'Hurwicz α (optimism)', 0, 1, 0.05, alpha, v => { alpha = Math.round(v * 100) / 100; kit.setFrames(build(), true); }, v => (+v).toFixed(2));
    kit.slider(ctrl, 'P(high demand)', 0.05, 0.8, 0.05, pHigh, v => { pHigh = Math.round(v * 100) / 100; kit.setFrames(build(), true); }, v => (+v).toFixed(2));
    return { frames: build(), render };
  });
})();
