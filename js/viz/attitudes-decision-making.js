/* VisualCS simulation — attitudes and decision making: statements sorted into the ABC components, Festinger and Carlsmith's $1/$20 result, the elaboration likelihood routes, a weighted decision matrix with a salary-weight slider, satisficing vs optimising, and a group's Borda count vs plurality (all from VCS.attdec) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('attitudes-decision-making', function (kit) {
    const D = VCS.attdec, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'From attitudes to decisions');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#475569';
    const OC = [BLUE, PURPLE, GREEN, AMBER], ABCC = { Affective: RED, Behavioural: AMBER, Cognitive: BLUE };
    let ws = 0.35;
    function build() {
      const W = D.weighted(D.withSalary(ws)), f = [];
      D.STATEMENTS.forEach((s, k) => f.push({ s: 0, ph: 'abc', k, t: `“${s}” → ${D.abc(s)}`, x: 'Attitudes have three parts: what we feel (affective), what we do or intend (behavioural) and what we believe (cognitive).' }));
      f.push({ s: 1, ph: 'fest', t: 'Cognitive dissonance: $1 liars liked the boring task more than $20 liars', x: 'Saying a dull task was fun conflicts with knowing it was dull. $20 justified the lie; $1 did not, so those participants reduced the dissonance by changing their attitude.' });
      [[true, true], [false, true], [true, false]].forEach(([m, a], k) => f.push({ s: 2, ph: 'elm', m, a, t: `Motivated: ${m ? 'yes' : 'no'}, able: ${a ? 'yes' : 'no'} → ${D.route(m, a).split(' — ')[0]}`, x: D.route(m, a).split(' — ')[1] + '.' }));
      f.push({ s: 3, ph: 'matrix', t: `Weighted matrix with salary weight ${ws}: ${D.OPTIONS[W.best][0]} wins (${W.sc[W.best].toFixed(2)})`, x: 'The rational model scores every option on every criterion, multiplies by the weights and picks the maximum. Move the salary weight; the other weights share the rest in their original proportions.' });
      f.push({ s: 4, ph: 'sat', t: `Satisficing stops at the ${D.OPTIONS[D.satisfice([0, 3, 1, 2], [7, 6, 0, 0])][0]}; optimising (default weights) picks the ${D.OPTIONS[D.weighted().best][0]}`, x: 'Bounded rationality: with limited time, take the first option that meets every aspiration level (salary ≥ 7, learning ≥ 6), in the order you happen to consider them.' });
      f.push({ s: 5, ph: 'borda', t: 'Group decision: Borda count and plurality both choose the start-up', x: 'Each member’s ranking gives 3, 2, 1 and 0 points. Aggregation rules can disagree; devil’s advocates and anonymous feedback protect against groupthink.', end: true });
      return f;
    }
    function draw(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), W = D.weighted(D.withSalary(ws));
      head.innerHTML = `<span class="ht-pill">salary weight ${ws}</span><span class="ht-pill b">best: ${D.OPTIONS[W.best][0]}</span><span class="ht-pill g">${W.sc[W.best].toFixed(2)}</span>`;
      if (fr.ph === 'abc') {
        ['Affective', 'Behavioural', 'Cognitive'].forEach((n, q) => { const x = 40 + q * 320; ctx.save(); ctx.fillStyle = VCS.rgba(ABCC[n], 0.12); ctx.fillRect(x, 200, 300, 170); ctx.restore(); plot.label(ctx, n, x + 150, 230, { size: 16, weight: 800, align: 'center', color: ABCC[n] }); plot.label(ctx, ['feelings', 'actions', 'beliefs'][q], x + 150, 252, { size: 12, align: 'center', color: th.muted }); });
        D.STATEMENTS.slice(0, fr.k + 1).forEach((s, k) => { const q = ['Affective', 'Behavioural', 'Cognitive'].indexOf(D.abc(s)); plot.label(ctx, s.length > 40 ? s.slice(0, 39) + '…' : s, 190 + q * 320, 300, { size: 12, weight: k === fr.k ? 800 : 500, align: 'center' }); });
        plot.label(ctx, `“${D.STATEMENTS[fr.k]}”`, 500, 100, { size: 16, weight: 800, align: 'center' });
        calc.textContent = `${D.STATEMENTS[fr.k]} → ${D.abc(D.STATEMENTS[fr.k])}`; return;
      }
      if (fr.ph === 'fest') {
        const Y = v => 210 - v * 80; plot.line(ctx, [[150, Y(0)], [850, Y(0)]], th.axis, 1.5);
        D.FESTINGER.forEach(([n, v], k) => { const x = 220 + k * 220; ctx.save(); ctx.fillStyle = VCS.rgba([SLATE, GREEN, AMBER][k], 0.75); ctx.fillRect(x, Math.min(Y(0), Y(v)), 140, Math.abs(Y(v) - Y(0))); ctx.restore(); plot.label(ctx, (v > 0 ? '+' : '') + v, x + 70, v >= 0 ? Y(v) - 8 : Y(v) + 20, { size: 14, weight: 800, align: 'center' }); plot.label(ctx, n, x + 70, 350, { size: 13, weight: 700, align: 'center' }); });
        plot.label(ctx, 'how enjoyable was the task? (−5 … +5)', 160, 40, { size: 12, color: th.muted });
        calc.textContent = `dissonance = D/(D + C): 3 dissonant, 1 consonant → ${D.dissonance(3, 1)}; add justifications → falls`; return;
      }
      if (fr.ph === 'elm') {
        const box = (x, y, w, t, c, on) => { ctx.save(); ctx.fillStyle = VCS.rgba(c, on ? 0.75 : 0.1); ctx.fillRect(x, y, w, 60); ctx.restore(); plot.label(ctx, t, x + w / 2, y + 36, { size: 13.5, weight: 800, align: 'center', color: on ? '#fff' : c }); };
        const central = fr.m && fr.a;
        box(30, 170, 180, 'Message', SLATE, true); box(260, 80, 200, `Motivated? ${fr.m ? 'yes' : 'no'}`, BLUE, true); box(260, 260, 200, `Able? ${fr.a ? 'yes' : 'no'}`, BLUE, true);
        box(540, 80, 220, 'Central route: arguments', GREEN, central); box(540, 260, 220, 'Peripheral route: cues', AMBER, !central);
        box(800, 80, 180, 'Lasting change', GREEN, central); box(800, 260, 180, 'Short-lived change', AMBER, !central);
        plot.arrow(ctx, 210, 200, 260, 110, th.text, { w: 1.5 }); plot.arrow(ctx, 210, 200, 260, 290, th.text, { w: 1.5 }); plot.arrow(ctx, 460, 110, 540, 110, GREEN, { w: 2 }); plot.arrow(ctx, 460, 290, 540, 290, AMBER, { w: 2 }); plot.arrow(ctx, 760, 110, 800, 110, GREEN, { w: 2 }); plot.arrow(ctx, 760, 290, 800, 290, AMBER, { w: 2 });
        calc.textContent = `central route only if motivated AND able → ${D.route(fr.m, fr.a)}`; return;
      }
      if (fr.ph === 'matrix') {
        const w = D.withSalary(ws), rows = [['Option', ...D.CRITERIA.map((c, k) => `${c} (${w[k].toFixed(2)})`), 'Score'], ...D.OPTIONS.map(([n, s], k) => [n, ...s.map(String), W.sc[k].toFixed(2)])];
        plot.table(ctx, 40, 30, rows, { colW: [150, 150, 160, 160, 190, 110], rowH: 44, head: true, size: 12.5, fill: (r) => (r - 1 === W.best ? VCS.rgba(GREEN, 0.18) : null) });
        D.OPTIONS.forEach(([n], k) => { const x = 160 + k * 200, h = W.sc[k] * 14; ctx.save(); ctx.fillStyle = VCS.rgba(OC[k], k === W.best ? 0.85 : 0.4); ctx.fillRect(x, 385 - h, 120, h); ctx.restore(); });
        calc.textContent = `S = Σ wⱼ xⱼ · ${D.OPTIONS.map(([n], k) => `${n} ${W.sc[k].toFixed(2)}`).join(' · ')}`; return;
      }
      if (fr.ph === 'sat') {
        const order = [0, 3, 1, 2], pick = D.satisfice(order, [7, 6, 0, 0]), best = D.weighted().best;
        order.forEach((k, q) => { const [n, s] = D.OPTIONS[k], ok = s[0] >= 7 && s[1] >= 6, x = 60 + q * 230; ctx.save(); ctx.fillStyle = VCS.rgba(k === pick ? GREEN : q > order.indexOf(pick) ? '#94a3b8' : RED, k === pick ? 0.7 : 0.15); ctx.fillRect(x, 90, 200, 150); ctx.restore(); plot.label(ctx, `${q + 1}. ${n}`, x + 100, 124, { size: 14, weight: 800, align: 'center', color: k === pick ? '#fff' : th.text }); plot.label(ctx, `salary ${s[0]} · learning ${s[1]}`, x + 100, 156, { size: 12, align: 'center', color: k === pick ? '#fff' : th.text }); plot.label(ctx, q > order.indexOf(pick) ? 'never considered' : ok ? 'good enough → stop' : 'fails a minimum', x + 100, 190, { size: 12, weight: 700, align: 'center', color: k === pick ? '#fff' : th.muted }); if (k === best) plot.label(ctx, '★ optimal by weighted score', x + 100, 270, { size: 12.5, weight: 800, align: 'center', color: BLUE }); });
        calc.textContent = `satisficing → ${D.OPTIONS[pick][0]} · optimising → ${D.OPTIONS[best][0]} (${D.weighted().sc[best].toFixed(2)})`; return;
      }
      const b = D.borda(), pl = D.plurality();
      D.RANKS.forEach((r, m) => { plot.label(ctx, `Member ${m + 1}`, 30, 60 + m * 44, { size: 12.5, weight: 700 }); r.forEach((opt, pos) => { const x = 130 + pos * 110; ctx.save(); ctx.fillStyle = VCS.rgba(OC[opt], 0.6); ctx.fillRect(x, 40 + m * 44, 100, 32); ctx.restore(); plot.label(ctx, `${D.OPTIONS[opt][0].split(' ')[0]} +${3 - pos}`, x + 50, 61 + m * 44, { size: 11.5, weight: 700, align: 'center', color: '#fff' }); }); });
      D.OPTIONS.forEach(([n], k) => { const y = 50 + k * 70; ctx.save(); ctx.fillStyle = VCS.rgba(OC[k], 0.75); ctx.fillRect(640, y, b[k] * 24, 40); ctx.restore(); plot.label(ctx, n, 630, y + 26, { size: 12.5, weight: 800, align: 'right' }); plot.label(ctx, `Borda ${b[k]} · first choices ${pl[k]}`, 648 + b[k] * 24, y + 26, { size: 12, weight: 700 }); });
      calc.textContent = `Borda: ${D.OPTIONS.map(([n], k) => `${n} ${b[k]}`).join(', ')} · plurality: ${pl.join(', ')}`;
    }
    function render(i, fr) { draw(i, fr); }
    kit.slider(ctrl, 'weight on salary', 0, 0.8, 0.05, ws, v => { ws = Math.round(v * 100) / 100; kit.setFrames(build(), true); }, v => `${v}`);
    return { frames: build(), render };
  });
})();
