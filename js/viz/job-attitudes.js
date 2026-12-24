/* VisualCS simulation — job attitudes: the cognitive–affective–behavioural split of a pay complaint, scoring a five-facet survey with reverse-keyed items, facet scores against expectations with a pay slider, the weighted discrepancy, Cronbach's alpha, and the exit–voice–loyalty–neglect grid (all from VCS.ob) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('job-attitudes', function (kit) {
    const O = VCS.ob, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Job attitudes and satisfaction');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', PURPLE = '#7c3aed', GREEN = '#16a34a', AMBER = '#d97706', RED = '#dc2626', SLATE = '#475569';
    const FC = [BLUE, AMBER, PURPLE, GREEN, '#0891b2'];
    let pay = 2.33;
    const got = () => O.GET.map((g, k) => (k === 1 ? pay : g));
    const ABC = [['Cognition', '“My pay is low.”', 'a belief about how things are', BLUE], ['Affect', '“I am angry about how little I am paid.”', 'the feeling', RED], ['Behaviour', '“I am going to look for a better-paid job.”', 'an intention to act', AMBER]];
    function build() {
      const f = [];
      ABC.forEach((a, k) => f.push({ s: k === 0 ? 0 : 1, ph: 'abc', k, t: `${a[0]}: ${a[1]}`, x: 'An attitude is an evaluation with three parts that are hard to separate. When behaviour and attitude clash (cognitive dissonance), people change one of them to restore consistency.' }));
      f.push({ s: 2, ph: 'survey', t: 'Scoring 15 items: every third item is negatively worded and reverse-keyed (6 − x)', x: 'Mixing positive and negative wording catches careless answering. A 2 on “My job is boring” becomes a 4.' });
      f.push({ s: 2, ph: 'facets', t: `Facet scores vs what she wants — pay ${pay.toFixed(2)} (slider)`, x: 'Satisfaction is best understood as a discrepancy: outcomes that meet or exceed expectations satisfy. Move the pay slider.' });
      f.push({ s: 3, ph: 'gap', t: `Weighted gap Σ w (received − wanted) = ${O.discrepancy(got()).weighted}`, x: 'Weighting each gap by how much the facet matters to her gives one net figure; negative means dissatisfied overall.' });
      f.push({ s: 4, ph: 'alpha', t: `Cronbach’s α for the work-itself items = ${O.cronbach().alpha}`, x: 'Do the three items measure the same thing? α = k/(k − 1)·(1 − Σ item variances / total variance). Above 0.7 is usually acceptable. Other job attitudes — involvement, commitment, POS, engagement — are measured the same way.' });
      O.EVLN_EX.forEach((e, k) => f.push({ s: 5, ph: 'evln', k, t: `${e[0]} → ${O.evln(e[1], e[2])}`, x: 'Dissatisfied employees respond on two axes: active vs passive and constructive vs destructive.', end: k === 3 }));
      return f;
    }
    function draw(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), s = O.summation(), dsc = O.discrepancy(got());
      head.innerHTML = `<span class="ht-pill">total ${(s.total - s.facets[1] + pay).toFixed(2)}/25</span><span class="ht-pill b">gap ${dsc.weighted}</span><span class="ht-pill g">α ${O.cronbach().alpha}</span>`;
      if (fr.ph === 'abc') {
        ABC.forEach(([n, q, d, c], k) => { const y = 50 + k * 120, on = k <= fr.k; ctx.save(); ctx.fillStyle = VCS.rgba(c, on ? 0.8 : 0.1); ctx.fillRect(60, y, 220, 90); ctx.restore(); plot.label(ctx, n, 170, y + 42, { size: 18, weight: 800, align: 'center', color: on ? '#fff' : c }); plot.label(ctx, d, 170, y + 66, { size: 12, align: 'center', color: on ? '#fff' : c }); if (on) plot.label(ctx, q, 320, y + 52, { size: 17, weight: 700 }); if (k < 2 && k < fr.k) plot.arrow(ctx, 170, y + 92, 170, y + 118, th.muted, { w: 1.5 }); });
        calc.textContent = 'attitude = cognition + affect + behaviour · e.g. a missed promotion: “I deserved it” → dislike of the supervisor → complaining'; return;
      }
      if (fr.ph === 'survey') {
        O.ITEMS.forEach((items, k) => items.forEach((q, j) => { const x = 20 + j * 330, y = 40 + k * 72, raw = O.ANSWERS[k][j], rev = O.REV.includes(j), sc = rev ? O.reverse(raw) : raw; ctx.save(); ctx.fillStyle = VCS.rgba(FC[k], rev ? 0.25 : 0.1); ctx.fillRect(x, y, 315, 60); ctx.restore(); plot.label(ctx, q.length > 42 ? q.slice(0, 41) + '…' : q, x + 8, y + 22, { size: 11.5, weight: 600 }); plot.label(ctx, rev ? `answer ${raw} → 6 − ${raw} = ${sc}` : `answer ${raw}`, x + 8, y + 45, { size: 12.5, weight: 800, color: rev ? RED : FC[k] }); }));
        calc.textContent = O.FACETS.map((f, k) => `${f} ${s.facets[k]}`).join(' · '); return;
      }
      if (fr.ph === 'facets') {
        const g = got(), X = k => 110 + k * 170, Y = v => 380 - v * 64;
        plot.line(ctx, [[80, Y(0)], [940, Y(0)]], th.axis, 1.5); [1, 2, 3, 4, 5].forEach(v => { plot.line(ctx, [[80, Y(v)], [940, Y(v)]], VCS.rgba('#94a3b8', 0.3), 1); plot.label(ctx, String(v), 70, Y(v) + 4, { size: 11, align: 'right', color: th.muted }); });
        O.FACETS.forEach((f, k) => { ctx.save(); ctx.fillStyle = VCS.rgba(FC[k], 0.75); ctx.fillRect(X(k), Y(g[k]), 100, Y(0) - Y(g[k])); ctx.restore(); plot.line(ctx, [[X(k) - 10, Y(O.WANT[k])], [X(k) + 110, Y(O.WANT[k])]], RED, 3, [6, 3]); plot.label(ctx, g[k].toFixed(2), X(k) + 50, Y(g[k]) - 8, { size: 13, weight: 800, align: 'center' }); plot.label(ctx, f, X(k) + 50, 400, { size: 12.5, weight: 700, align: 'center' }); });
        plot.label(ctx, '– – wanted', 840, 30, { size: 12, weight: 700, color: RED });
        calc.textContent = `received ${g.map(v => v.toFixed(2)).join(', ')} · wanted ${O.WANT.join(', ')}`; return;
      }
      if (fr.ph === 'gap') {
        const X = k => 110 + k * 170, Y0 = 220, S = 80;
        plot.line(ctx, [[80, Y0], [940, Y0]], th.axis, 1.5);
        O.FACETS.forEach((f, k) => { const gp = dsc.gaps[k], wg = gp * O.IMPORTANCE[k]; ctx.save(); ctx.fillStyle = VCS.rgba(gp >= 0 ? GREEN : RED, 0.3); ctx.fillRect(X(k), Math.min(Y0, Y0 - gp * S), 100, Math.abs(gp * S)); ctx.fillStyle = VCS.rgba(gp >= 0 ? GREEN : RED, 0.85); ctx.fillRect(X(k) + 25, Math.min(Y0, Y0 - wg * S), 50, Math.abs(wg * S)); ctx.restore(); plot.label(ctx, `${gp > 0 ? '+' : ''}${gp} × ${O.IMPORTANCE[k]}`, X(k) + 50, gp >= 0 ? Y0 - gp * S - 8 : Y0 - gp * S + 18, { size: 12, weight: 700, align: 'center' }); plot.label(ctx, f, X(k) + 50, 400, { size: 12.5, weight: 700, align: 'center' }); });
        plot.label(ctx, `net weighted gap = ${dsc.weighted}`, 500, 40, { size: 18, weight: 800, align: 'center', color: dsc.weighted >= 0 ? GREEN : RED });
        calc.textContent = `Σ wᵢ(gotᵢ − wantᵢ) = ${dsc.gaps.map((g, k) => `${O.IMPORTANCE[k]}×${g}`).join(' + ')} = ${dsc.weighted}`; return;
      }
      if (fr.ph === 'alpha') {
        const a = O.cronbach(), rows = [['Respondent', 'Item 1', 'Item 2', 'Item 3 (rev.)', 'Total'], ...O.ALPHA_DATA.map((r, k) => [`#${k + 1}`, ...r.map(String), String(r.reduce((x, y) => x + y, 0))]), ['Variance', ...a.itemVar.map(String), String(a.totVar)]];
        plot.table(ctx, 30, 30, rows, { colW: [110, 90, 90, 110, 80], rowH: 40, head: true, size: 12.5, fill: r => (r === rows.length - 1 ? VCS.rgba(PURPLE, 0.15) : null) });
        const cx = 780, cy = 250, R = 130; ctx.save(); ctx.lineWidth = 22; ctx.strokeStyle = VCS.rgba('#94a3b8', 0.3); ctx.beginPath(); ctx.arc(cx, cy, R, Math.PI, 2 * Math.PI); ctx.stroke(); ctx.strokeStyle = a.alpha >= 0.7 ? GREEN : AMBER; ctx.beginPath(); ctx.arc(cx, cy, R, Math.PI, Math.PI + Math.PI * a.alpha); ctx.stroke(); ctx.restore();
        plot.label(ctx, `α = ${a.alpha}`, cx, cy - 10, { size: 26, weight: 800, align: 'center' }); plot.label(ctx, 'reliable (≥ 0.7)', cx, cy + 20, { size: 13, align: 'center', color: GREEN });
        calc.textContent = `α = 3/2 × (1 − (${a.itemVar.join(' + ')}) / ${a.totVar}) = ${a.alpha}`; return;
      }
      const Q = [['Voice', 'active · constructive', GREEN, 520, 60], ['Exit', 'active · destructive', RED, 520, 240], ['Loyalty', 'passive · constructive', BLUE, 120, 60], ['Neglect', 'passive · destructive', AMBER, 120, 240]];
      Q.forEach(([n, d, c, x, y]) => { const on = O.EVLN_EX.slice(0, fr.k + 1).some(e => O.evln(e[1], e[2]) === n); ctx.save(); ctx.fillStyle = VCS.rgba(c, on ? 0.7 : 0.1); ctx.fillRect(x, y, 380, 160); ctx.restore(); plot.label(ctx, n, x + 190, y + 50, { size: 22, weight: 800, align: 'center', color: on ? '#fff' : c }); plot.label(ctx, d, x + 190, y + 76, { size: 12, align: 'center', color: on ? '#fff' : c }); const ex = O.EVLN_EX.find(e => O.evln(e[1], e[2]) === n); if (on) plot.label(ctx, ex[0], x + 190, y + 120, { size: 12.5, weight: 700, align: 'center', color: '#fff' }); });
      plot.label(ctx, 'PASSIVE', 310, 420, { size: 12, weight: 800, align: 'center', color: th.muted }); plot.label(ctx, 'ACTIVE', 710, 420, { size: 12, weight: 800, align: 'center', color: th.muted }); plot.label(ctx, 'constructive', 110, 140, { size: 12, weight: 800, align: 'right', color: th.muted }); plot.label(ctx, 'destructive', 110, 320, { size: 12, weight: 800, align: 'right', color: th.muted });
      calc.textContent = O.EVLN_EX.slice(0, fr.k + 1).map(e => `${O.evln(e[1], e[2])}: ${e[0]}`).join(' · ');
    }
    function render(i, fr) { draw(i, fr); }
    kit.slider(ctrl, 'pay facet score', 1, 5, 0.1, pay, v => { pay = Math.round(v * 100) / 100; kit.setFrames(build(), true); }, v => `${(+v).toFixed(2)}`);
    return { frames: build(), render };
  });
})();
